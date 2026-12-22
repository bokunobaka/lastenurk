"""Toy-modelling kit for the 3D party book (runs inside Blender).

Shapes are signed distance functions, blended together softly and turned into meshes with OpenVDB, so everything
looks like one family of rounded vinyl toys. Coordinates here are the book's (three.js) ones: x right, y up,
z towards the reader; they are turned into Blender's only when a mesh is made. Colours go into the vertices.
"""
import bpy, math
import numpy as np
import openvdb

F = np.float32


def V(*a):
    return np.array(a, dtype=F)


def hexc(h):
    """'#rrggbb' -> linear rgb"""
    h = h.lstrip("#")
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=F)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(F)


def rot(rx=0, ry=0, rz=0):
    """rotation matrix from degrees, x then y then z"""
    x, y, z = map(math.radians, (rx, ry, rz))
    X = np.array([[1, 0, 0], [0, math.cos(x), -math.sin(x)], [0, math.sin(x), math.cos(x)]])
    Y = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]])
    Z = np.array([[math.cos(z), -math.sin(z), 0], [math.sin(z), math.cos(z), 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(F)


# ---------------------------------------------------------------- distance functions: p is (N, 3)
def _loc(p, c, R):
    q = p - V(*c)
    return q if R is None else q @ R  # q @ R == R^T q


def ell(c, r, R=None):
    r = V(*(r if hasattr(r, "__len__") else (r, r, r)))
    def f(p):
        q = _loc(p, c, R)
        k0 = np.linalg.norm(q / r, axis=1)
        k1 = np.linalg.norm(q / (r * r), axis=1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f


def cap(a, b, ra, rb=None):
    a, b = V(*a), V(*b)
    rb = ra if rb is None else rb
    ba = b - a
    L2 = float(ba @ ba)
    def f(p):
        pa = p - a
        h = np.clip(pa @ ba / L2, 0, 1)
        return np.linalg.norm(pa - h[:, None] * ba, axis=1) - (ra + (rb - ra) * h)
    return f


def box(c, half, r=0.03, R=None):
    half = V(*half) - r
    def f(p):
        q = np.abs(_loc(p, c, R)) - half
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r
    return f


def cyl(c, rad, h, r=0.03, R=None, top=None):
    """upright cylinder: radius (top radius optional), half height, rounded edge"""
    top = rad if top is None else top
    def f(p):
        q = _loc(p, c, R)
        t = np.clip((q[:, 1] + h) / (2 * h), 0, 1)
        d = np.stack([np.hypot(q[:, 0], q[:, 2]) - (rad + (top - rad) * t) + r, np.abs(q[:, 1]) - h + r], 1)
        return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(axis=1), 0) - r
    return f


def torus(c, Rm, r, R=None, squash=1.0):
    def f(p):
        q = _loc(p, c, R)
        return np.hypot(np.hypot(q[:, 0], q[:, 2]) - Rm, q[:, 1] / squash) - r
    return f


def poly(points, axis, at, thick, r=0.02):
    """flat rounded polygon (2D points), extruded along `axis` ('x','y','z') around `at`"""
    P = np.array(points, dtype=F)
    ax = "xyz".index(axis)
    o = {0: (2, 1), 1: (0, 2), 2: (0, 1)}[ax]
    def f(p):
        q = p[:, o]
        d = np.full(len(p), 1e9, dtype=F)
        s = np.ones(len(p), dtype=F)
        n = len(P)
        for i in range(n):
            a, b = P[i], P[i - 1]
            e, w = b - a, q - a
            t = np.clip(w @ e / max(float(e @ e), 1e-9), 0, 1)
            d = np.minimum(d, ((w - t[:, None] * e) ** 2).sum(1))
            c1, c2 = q[:, 1] >= a[1], q[:, 1] < b[1]
            c3 = e[0] * w[:, 1] > e[1] * w[:, 0]
            s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
        d2 = s * np.sqrt(d)
        w = np.stack([d2, np.abs(p[:, ax] - at) - thick + r], 1)
        return np.linalg.norm(np.maximum(w, 0), axis=1) + np.minimum(w.max(axis=1), 0) - r
    return f


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def step(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- a blended skin
class Skin:
    """A soft union of parts. Every part belongs to a bone; colours are painted afterwards by functions."""

    def __init__(self, color, k=0.12, vox=0.026, wsoft=0.05):
        self.color, self.k, self.vox, self.wsoft = hexc(color), k, vox, wsoft
        self.parts, self.paints, self.cuts, self.wfix = [], [], [], []

    def add(self, f, bone=None, k=None):
        self.parts.append((f, bone, self.k if k is None else k))
        return self

    def paint(self, color, mask):
        """mask(p) -> 0..1"""
        self.paints.append((hexc(color), mask))
        return self

    def blob(self, color, f, soft=0.03):
        """paint wherever the distance function f is inside"""
        return self.paint(color, lambda p: 1 - step(-soft, soft, f(p)))

    def cut(self, f, k=0.02, color=None):
        self.cuts.append((f, k, None if color is None else hexc(color)))
        return self

    def d(self, p):
        out = None
        for f, _, k in self.parts:
            v = f(p)
            out = v if out is None else smin(out, v, k)
        for f, k, _ in self.cuts:
            out = smax(out, -f(p), k)
        return out

    def colors(self, p):
        c = np.tile(self.color, (len(p), 1))
        for col, mask in self.paints:
            m = mask(p)[:, None]
            c = c * (1 - m) + col * m
        for f, k, col in self.cuts:
            if col is not None:
                m = (1 - step(0.0, 0.014, f(p)))[:, None]
                c = c * (1 - m) + col * m
        return c

    def weights(self, p):
        bones = [b for b in dict.fromkeys(b for _, b, _ in self.parts) if b]
        if not bones:
            return None
        D = np.stack([f(p) for f, _, _ in self.parts], 1)
        W = np.exp(-(D - D.min(1, keepdims=True)) / self.wsoft)
        out = {b: np.zeros(len(p), dtype=F) for b in bones}
        for i, (_, b, _) in enumerate(self.parts):
            out[b] += W[:, i]
        tot = sum(out.values())
        out = {b: w / tot for b, w in out.items()}
        for bone, mask, src in self.wfix:  # e.g. the jaw takes over part of the head
            m = mask(p) * out[src]
            out[src] = out[src] - m
            out[bone] = out.get(bone, 0) + m
        return out

    def occlusion(self, p, n, reach=0.28):
        """cheap ambient occlusion: how close the shape comes again along the normal"""
        o = np.zeros(len(p), dtype=F)
        for i in range(1, 5):
            h = reach * i / 4
            o += np.maximum(h - self.d(p + n * h), 0) / h * (0.6 ** i)
        return np.clip(1 - 0.75 * o, 0.35, 1)


def mesh_sdf(f, lo, hi, vox, adapt=0.0):
    lo, hi = V(*lo) - vox * 3, V(*hi) + vox * 3
    n = np.ceil((hi - lo) / vox).astype(int) + 1
    ax = [lo[i] + np.arange(n[i], dtype=F) * vox for i in range(3)]
    G = np.empty(n, dtype=F)
    YZ = np.stack(np.meshgrid(ax[1], ax[2], indexing="ij"), -1).reshape(-1, 2)
    step_ = max(1, 400000 // len(YZ))
    for i in range(0, n[0], step_):
        xs = ax[0][i:i + step_]
        P = np.empty((len(xs), len(YZ), 3), dtype=F)
        P[..., 0] = xs[:, None]
        P[..., 1:] = YZ
        G[i:i + step_] = f(P.reshape(-1, 3)).reshape(len(xs), n[1], n[2])
    grid = openvdb.FloatGrid(1e3)
    grid.copyFromArray(np.clip(G, -4 * vox, 4 * vox))
    pts, tris, quads = grid.convertToPolygons(0.0, adapt)
    pts = (lo + np.asarray(pts, dtype=F) * vox).astype(F)
    faces = [tuple(int(i) for i in t) for t in tris] + [tuple(int(i) for i in q) for q in quads]
    return pts, faces


def bounds(f, size=4.0, res=48, c=(0, 1, 0)):
    g = np.linspace(-size, size, res * 2, dtype=F)
    P = np.stack(np.meshgrid(g, g, g, indexing="ij"), -1).reshape(-1, 3) + V(*c)
    m = P[f(P) < 2 * size / res]
    pad = size / res
    return m.min(0) - pad, m.max(0) + pad


def grad(f, p, e=0.004):
    n = np.stack([f(p + V(*(e * (i == j) for j in range(3)))) - f(p - V(*(e * (i == j) for j in range(3)))) for i in range(3)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


# ---------------------------------------------------------------- pieces -> one Blender object
S2 = (-1, 1)
LR = {-1: "R", 1: "L"}
TAU = 2 * math.pi
LOD = 1.0  # < 1 while the light version of a princess is built (for pages with everybody): fewer rows, fewer sides
fine = lambda n, lowest: max(lowest, int(round(n * LOD)))


def unit(v):
    v = np.asarray(v, dtype=F)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def face_to(n, up=(0, 1, 0)):
    """rotation matrix that turns +z towards n and keeps +y close to `up`: for sewing things onto a surface"""
    z = unit(n)
    x = np.cross(V(*up), z)
    x = unit(x) if np.linalg.norm(x) > 1e-4 else V(1, 0, 0)
    return np.stack([x, np.cross(z, x), z], 1).astype(F)


def mix(a, b, k):
    a, b = hexc(a) if isinstance(a, str) else a, hexc(b) if isinstance(b, str) else b
    k = np.asarray(k, dtype=F)
    return a + (b - a) * (k[..., None] if k.ndim else k)


def spline(points, n=24, closed=False):
    """smooth curve (Catmull-Rom) through points -> (n, 3)"""
    P = np.array(points, dtype=F)
    m = len(P)
    t = np.linspace(0, m if closed else m - 1, n, endpoint=not closed)
    i = np.minimum(t.astype(int), m - 1 if closed else m - 2)
    u = (t - i)[:, None]
    g = (lambda k: P[k % m]) if closed else (lambda k: np.where((k < 0)[:, None], 2 * P[0] - P[1], np.where((k >= m)[:, None], 2 * P[-1] - P[-2], P[np.clip(k, 0, m - 1)])))
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
    return (0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)).astype(F)


def along(path, k):
    """points at fractions k (0..1) of a path's length"""
    P = np.asarray(path, dtype=F)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    k = np.asarray(k) * s[-1]
    return np.stack([np.interp(k, s, P[:, i]) for i in range(3)], -1).astype(F)


def length(path):
    return float(np.linalg.norm(np.diff(np.asarray(path), axis=0), axis=1).sum())


def onto(f, x, y, z0=1.0, back=False):
    """where a ray along -z (from the front; back=True: from behind) meets the shape f: (point, normal)"""
    s = -1.0 if back else 1.0
    p = V(x, y, z0 * s)[None]
    for _ in range(80):
        d = f(p)
        p = p - V(0, 0, s) * d[:, None] * 0.9
        if abs(d[0]) < 1e-4:
            break
    return p[0], grad(f, p)[0]


def outline(kind, n=None):
    """2D outlines of radius ~1, anticlockwise: round, oval, heart, drop, star, flower, leaf, square, butterfly"""
    n = n or {"star": 10, "heart": 28, "flower": 40, "leaf": 16, "drop": 20, "square": 8, "round": 16, "oval": 18}[kind]
    a = np.arange(n) / n * TAU + math.pi / 2
    if kind in ("round", "oval"):
        P = np.stack([np.cos(a) * (0.75 if kind == "oval" else 1), np.sin(a)], 1)
    elif kind == "square":
        P = np.stack([np.cos(a + math.pi / 8), np.sin(a + math.pi / 8)], 1)
    elif kind == "star":
        r = np.where(np.arange(n) % 2 == 0, 1, 0.5)
        P = np.stack([np.cos(a) * r, np.sin(a) * r], 1)
    elif kind == "heart":
        t = np.arange(n) / n * TAU
        P = np.stack([-16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t) + 2.5], 1) / 16
    elif kind == "drop":
        P = np.stack([np.cos(a) * 0.7 * (1 - 0.5 * (np.sin(a) + 1) / 2) ** 0.9 * (1 - np.clip(np.sin(a), 0, 1) ** 3), np.where(np.sin(a) > 0, np.sin(a) * 1.25, np.sin(a)) - 0.1], 1)
    elif kind == "flower":
        r = 0.62 + 0.38 * np.abs(np.cos(2.5 * (a - math.pi / 2))) ** 0.7
        P = np.stack([np.cos(a) * r, np.sin(a) * r], 1)
    elif kind == "leaf":
        P = np.stack([np.cos(a) * 0.42 * (1 - 0.35 * np.sin(a)), np.sin(a)], 1)
        P[:, 0] *= 1 - np.abs(np.sin(a)) ** 6
    return P.astype(F)


class Toy:
    """Collects pieces (vertices, faces, colour, bone weights, material) and makes one object out of them.

    Everywhere: `color` = "#hex" (or a function where noted), `mat` = one of MATS ("skin", "satin", "metal", "gem", ...),
    `bone` = a bone's name, None, or a function points -> {bone: weights}. `R` = 3x3 rotation (rot(), face_to())."""

    def __init__(self, name):
        self.name, self.pieces = name + ("Lo" if LOD < 1 else ""), []

    def _put(self, pts, faces, col, w, mat, n, uv=None):
        pts = np.asarray(pts, dtype=F)
        if callable(w):
            w = w(pts)
        elif isinstance(w, str):
            w = {w: np.ones(len(pts), dtype=F)}
        if isinstance(col, str):
            col = np.tile(hexc(col), (len(pts), 1))
        assert mat in MATS, mat
        self.pieces.append((pts, faces, np.asarray(col, dtype=F), w, mat, np.asarray(n, dtype=F), uv))
        return self

    # ------------------------------------------------ soft shapes (distance functions)
    def skin(self, s, lo=None, hi=None, adapt=0.0, ao=True, size=4.0, mat="skin", c=(0, 1, 0)):
        """a blended Skin with painted colours and bones per part"""
        if lo is None:
            lo, hi = bounds(s.d, size, c=c)
        pts, faces = mesh_sdf(s.d, lo, hi, s.vox, adapt)
        n = grad(s.d, pts)
        col = s.colors(pts)
        if ao:
            a = s.occlusion(pts, n)[:, None]
            col = col * (a + (1 - a) * np.array([0.42, 0.25, 0.3], dtype=F) * 0.6)
        return self._put(pts, faces, col, s.weights(pts), mat, n)

    def shape(self, f, color, bone=None, vox=0.02, mat="skin", adapt=0.3, lo=None, hi=None, size=4.0, paint=None, near=None):
        """one piece in one colour (+ paint=[(colour, mask(p)->0..1)]). near=(centre, radius) says where to look (faster and finer)"""
        if near is not None:
            c, r = V(*near[0]), near[1]
            lo, hi = c - r, c + r
        elif lo is None:
            lo, hi = bounds(f, size)
        pts, faces = mesh_sdf(f, lo, hi, vox, adapt)
        col = np.tile(hexc(color), (len(pts), 1))
        for c2, mask in paint or []:
            m = mask(pts)[:, None]
            col = col * (1 - m) + hexc(c2) * m
        return self._put(pts, faces, col, bone, mat, grad(f, pts))

    # ------------------------------------------------ surfaces
    def grid(self, fn, nu, nv, color, bone=None, mat="satin", closed=False, uv=(1, 1), centre=None, flip=False):
        """a surface fn(u, v) -> (N, 3), u and v 0..1 (arrays). closed: u goes round. color: hex or f(u, v, p) -> (N, 3).
        centre: a point (or f(p) -> points) the outside looks away from; without it the outside is d/du x d/dv (flip turns it)."""
        nu, nv = (nu, nv) if nu < 12 else (fine(nu, 10), fine(nv, 1))
        U, W = np.meshgrid(np.arange(nu + 1) / nu, np.linspace(0, 1, nv + 1), indexing="ij")
        u, v = U.ravel().astype(F), W.ravel().astype(F)
        P = np.asarray(fn(u, v), dtype=F)
        e = 1e-3
        du = np.asarray(fn(u + e, v)) - np.asarray(fn(u - e, v)) if closed else np.asarray(fn(np.minimum(u + e, 1), v)) - np.asarray(fn(np.maximum(u - e, 0), v))
        dv = np.asarray(fn(u, np.minimum(v + e, 1))) - np.asarray(fn(u, np.maximum(v - e, 0)))
        n = np.cross(du, dv)
        bad = np.linalg.norm(n, axis=1) < 1e-12
        n = unit(n)
        if bad.any():
            n[bad] = unit(n[~bad].mean(0))
        if centre is not None:
            c = centre(P) if callable(centre) else V(*centre)
            if ((P - c) * n).sum(1).mean() < 0:
                n = -n
        elif flip:
            n = -n
        ix = lambda i, j: i * (nv + 1) + j
        faces = [(ix(i, j), ix(i + 1, j), ix(i + 1, j + 1), ix(i, j + 1)) for i in range(nu) for j in range(nv)]
        col = color(u, v, P) if callable(color) else color
        return self._put(P, faces, col, bone, mat, n, np.stack([u * uv[0], v * uv[1]], 1).astype(F))

    def ruffle(self, path, out, width, color, bone=None, waves=30, amp=0.02, mat="satin", closed=True, nv=3, per=6, tip=None, curl=0.0):
        """a gathered frill hanging from a path (N, 3). out: f(points) -> direction it hangs/sticks in (N, 3), amp: how wavy.
        tip: colour at the free edge. curl: bends outwards towards the edge"""
        P = np.asarray(path, dtype=F)
        if closed:
            P = np.concatenate([P, P[:1]])
        O = unit(out(P))
        T = unit(np.gradient(P, axis=0))
        if closed:
            T[0] = T[-1] = unit(P[1] - P[-2])
        N = unit(np.cross(T, O))
        k = np.linspace(0, 1, len(P))
        it = lambda A, u: np.stack([np.interp(u % 1.0 if closed else np.clip(u, 0, 1), k, A[:, i]) for i in range(3)], 1)
        def fn(u, v):
            w = np.sin(u * TAU * waves) * amp * (0.15 + 0.85 * v)
            return it(P, u) + it(O, u) * (width * v)[:, None] + it(N, u) * (w + curl * v * v)[:, None]
        def col(u, v, p):
            c = mix(color, tip or color, step(0.55, 0.95, v))
            return c * (0.8 + 0.2 * np.sin(u * TAU * waves) * v + 0.1 * v)[:, None].clip(0, 1.1)
        return self.grid(fn, waves * per, nv, col, bone, mat, closed=closed, uv=(waves, 1))

    def lace(self, path, out, width, color="#ffffff", bone=None, repeat=None, closed=True, lift=0.0, n=None):
        """a strip of lace (picture with holes, tools: lace.png) along a path: straight edge on the path, scallops at the free edge"""
        P = np.asarray(path, dtype=F)
        if closed:
            P = np.concatenate([P, P[:1]])
        O = unit(out(P))
        L = length(P)
        repeat = repeat or max(1, round(L / width))
        k = np.linspace(0, 1, len(P))
        T = unit(np.gradient(P, axis=0))
        N = unit(np.cross(T, O))
        it = lambda A, u: np.stack([np.interp(u % 1.0 if closed else np.clip(u, 0, 1), k, A[:, i]) for i in range(3)], 1)
        return self.grid(lambda u, v: it(P, u) + it(O, u) * (width * v)[:, None] + it(N, u) * lift * v[:, None], n or max(24, repeat * 3), 1, color, bone, "lace", closed=closed, uv=(repeat, 1))

    def ball(self, c, r, color, bone=None, mat="skin", R=None, seg=20, rings=None):
        """ellipsoid as a plain UV sphere: light. Pearls: seg=8"""
        r = V(*(r if hasattr(r, "__len__") else (r, r, r)))
        seg = fine(seg, 5)
        rings = rings or max(4 if LOD == 1 else 3, seg // 2)
        pts, faces = [(0, 1, 0)], []
        for i in range(1, rings):
            a = math.pi * i / rings
            pts += [(math.sin(a) * math.cos(TAU * j / seg), math.cos(a), math.sin(a) * math.sin(TAU * j / seg)) for j in range(seg)]
        pts.append((0, -1, 0))
        ix = lambda i, j: 1 + (i - 1) * seg + j % seg
        for j in range(seg):
            faces.append((0, ix(1, j + 1), ix(1, j)))
            faces.append((len(pts) - 1, ix(rings - 1, j), ix(rings - 1, j + 1)))
            for i in range(1, rings - 1):
                faces.append((ix(i, j), ix(i, j + 1), ix(i + 1, j + 1), ix(i + 1, j)))
        u = np.array(pts, dtype=F)
        p, n = u * r, unit(u / r)
        if R is not None:
            p, n = p @ R.T, n @ R.T
        return self._put((p + V(*c)).astype(F), faces, color, bone, mat, n)

    def beads(self, path, r, gap, color="#fff6ee", bone=None, mat="pearl", closed=False, seg=8, every=None):
        """a string of pearls along a path; gap = distance between middles; every=(n, r2, color2, mat2): each n-th is different"""
        P = np.asarray(path, dtype=F)
        if closed:
            P = np.concatenate([P, P[:1]])
        n = max(1, round(length(P) / gap))
        for i, q in enumerate(along(P, (np.arange(n) / n) if closed else np.linspace(0, 1, n + 1))):
            if every and i % every[0] == 0:
                self.ball(q, every[1], every[2], bone, every[3], seg=seg)
            else:
                self.ball(q, r, color, bone, mat, seg=seg)
        return self

    def tube(self, path, r, color, bone=None, seg=10, r1=None, mat="skin", flat=1.0, up=None, closed=False, caps=True):
        """round tube along points. r: number, or a list (one per point); r1 = radius at the end. flat < 1: flattened along `up`"""
        P, seg = np.array(path, dtype=F), fine(seg, 4)
        n = len(P)
        rr = np.array(r, dtype=F) if hasattr(r, "__len__") else np.linspace(r, r if r1 is None else r1, n)
        T = np.gradient(P, axis=0)
        if closed:
            T = np.roll(P, -1, 0) - np.roll(P, 1, 0)
        T = unit(T)
        if LOD < 1 and n > 24:  # every other point
            keep = np.arange(0, n, 2) if closed or n % 2 else np.append(np.arange(0, n - 1, 2), n - 1)
            P, rr, T, n = P[keep], rr[keep], T[keep], len(keep)
        u = V(*up) if up is not None else (V(0, 0, 1) if abs(T[0][1]) > 0.8 else V(0, 1, 0))
        pts, nor, faces = [], [], []
        for i, (q, t) in enumerate(zip(P, T)):
            if up is not None:
                u = V(*up)
            s = unit(np.cross(u, t))
            u = np.cross(t, s)
            for j in range(seg):
                a = TAU * j / seg
                pts.append(q + (s * math.cos(a) + u * math.sin(a) * flat) * rr[i])
                nor.append(unit(s * math.cos(a) * flat + u * math.sin(a)))
            if i or closed:
                b = (i - 1) % n
                for j in range(seg):
                    faces.append((b * seg + j, b * seg + (j + 1) % seg, i * seg + (j + 1) % seg, i * seg + j))
        if caps and not closed:
            faces += [tuple(range(seg))[::-1], tuple(range((n - 1) * seg, n * seg))]
        return self._put(pts, faces, color, bone, mat, nor)

    def lock(self, path, w, color, bone=None, out=None, thick=0.45, seg=8, tip=None, shine=None, ridges=2, mat="hair"):
        """a lock of hair: a flattened tapering tube with ridges like strands. path (few points, smoothed here), w = half width in
        the middle, out = f(points) -> outside direction (N, 3), default away from the head and, lower down, from her back. tip / shine: colours"""
        P = spline(path, max(fine(12, 8), int(3.4 * LOD * len(path)))) if len(path) < 24 else np.asarray(path, dtype=F)
        n = len(P)
        k = np.linspace(0, 1, n)
        ww = w * (np.clip(k * 6, 0.03, 1) ** 0.6) * np.clip((1 - k) * 2.6, 0.02, 1) ** 0.6
        T = unit(np.gradient(P, axis=0))
        O = unit(out(P)) if out else unit(P - np.stack([0 * P[:, 0], np.minimum(P[:, 1], 1.34), 0 * P[:, 0]], 1))
        S = unit(np.cross(O, T))
        O = np.cross(T, S)
        a = np.arange(seg) / seg * TAU
        rid = 1 + 0.13 * np.cos(a * ridges * 2)
        C, D = np.cos(a) * rid, np.sin(a) * rid * thick
        pts = P[:, None] + (S[:, None] * C[None, :, None] + O[:, None] * D[None, :, None]) * ww[:, None, None]
        nor = unit(S[:, None] * (np.cos(a) * thick)[None, :, None] + O[:, None] * np.sin(a)[None, :, None])
        c0, c1 = hexc(color), hexc(tip or color)
        col = c0 + (c1 - c0) * (step(0.45, 1.0, k))[:, None, None]
        col = np.repeat(col, seg, 1) if col.shape[1] == 1 else col
        groove = (0.82 + 0.2 * (rid - 0.87) / 0.26)[None, :, None]
        col = col * groove
        if shine:
            m = np.exp(-((k - 0.28) / 0.1) ** 2)[:, None, None] * np.clip(np.sin(a), 0, 1)[None, :, None] * 0.55
            col = col * (1 - m) + hexc(shine) * m
        faces = [((i - 1) * seg + j, (i - 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg, i * seg + j) for i in range(1, n) for j in range(seg)]
        faces += [tuple(range(seg))[::-1], tuple(range((n - 1) * seg, n * seg))]
        return self._put(pts.reshape(-1, 3), faces, col.reshape(-1, 3), bone, mat, nor.reshape(-1, 3))

    def braid(self, path, w, color, bone=None, turns=None, tip=None, shine=None):
        """a plait along a path, w = half its width"""
        P = spline(path, 60)
        L = length(P)
        turns = turns or L / (w * 3.4)
        T = unit(np.gradient(P, axis=0))
        S = unit(np.cross(V(0, 0, 1), T))
        O = np.cross(T, S)
        k = np.linspace(0, 1, 60)
        slim = np.clip((1 - k) * 4, 0.45, 1) ** 0.6
        for i in range(3):
            f = k * turns * TAU + i * TAU / 3
            Q = P + S * (np.sin(f) * w * 0.55 * slim)[:, None] + O * (np.sin(2 * f) * w * 0.32 * slim)[:, None]
            self.tube(Q, w * 0.56 * slim, color, bone, seg=8, mat="hair", flat=0.85)
            p = list(self.pieces[-1])
            sides = fine(8, 4)
            kk = np.linspace(0, 1, len(p[0]) // sides)
            c = mix(color, tip or color, step(0.4, 1, kk)) * (0.84 + 0.2 * np.cos(2 * (kk * turns * TAU + i * TAU / 3)))[:, None]
            p[2] = np.repeat(c, sides, 0).astype(F)
            self.pieces[-1] = tuple(p)
        return self

    # ------------------------------------------------ finery
    def gem(self, c, r, color, bone=None, R=None, cut="round", height=0.45, seed=0, mat="gem"):
        """a cut stone: flat table, two rows of facets, every facet its own shade. c = middle of its back, +z of R = where it looks"""
        A = outline(cut, {"round": 12, "oval": 12, "drop": 14, "heart": 16, "star": 10, "square": 8, "flower": 20}[cut]) * r
        n = len(A)
        rnd = np.random.default_rng(seed + n)
        mid = A.mean(0)
        B = mid + (0.5 * A + 0.5 * np.roll(A, -1, 0) - mid) * 0.82
        C = mid + (A - mid) * 0.55
        z = lambda Q, h: np.concatenate([Q, np.full((len(Q), 1), h * r, dtype=F)], 1)
        A, B, C, M = z(A, 0.0), z(B, height * 0.6), z(C, height), z(mid[None], height)[0]
        D = A * V(1, 1, 0) - V(0, 0, r * 0.12)
        tri = []
        for i in range(n):
            j = (i + 1) % n
            tri += [(A[i], A[j], B[i]), (A[j], B[j], C[j]), (A[j], C[j], B[i]), (B[i], C[j], C[i]), (M, C[i], C[j]), (D[i], D[j], A[j]), (D[i], A[j], A[i])]
        P = np.array(tri, dtype=F)
        N = unit(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]))
        base = hexc(color)
        k = rnd.uniform(0.55, 1.25, len(P))
        k[4::7] = 1.05
        white = np.clip(rnd.uniform(-0.9, 0.55, len(P)), 0, 1) * (np.arange(len(P)) % 7 != 4)
        col = np.clip(base * k[:, None], 0, 1)
        col = col + (1 - col) * white[:, None] * 0.6
        P, N, col = P.reshape(-1, 3), np.repeat(N, 3, 0), np.repeat(col, 3, 0)
        if R is not None:
            P, N = P @ R.T, N @ R.T
        return self._put(P + V(*c), [(i, i + 1, i + 2) for i in range(0, len(P), 3)], col, bone, mat, N)

    def jewel(self, c, r, color, bone=None, R=None, cut="round", metal="#ffc83d", claws=4, beaded=False, height=0.45, seed=0):
        """a gem in a metal setting, with claws or a ring of tiny beads round it"""
        R = np.eye(3, dtype=F) if R is None else R
        A = outline(cut) * r * 1.06
        ring = np.concatenate([A, np.zeros((len(A), 1), dtype=F)], 1) @ R.T + V(*c)
        self.tube(ring, r * 0.13, metal, bone, seg=6, mat="metal", closed=True)
        self.gem(c, r, color, bone, R, cut, height, seed)
        if beaded:
            A2 = np.concatenate([A * 1.22, np.zeros((len(A), 1), dtype=F)], 1) @ R.T + V(*c)
            self.beads(A2, r * 0.13, r * 0.3, metal, bone, "metal", closed=True, seg=6)
        for i in range(claws):
            q = A[int(len(A) * (i + 0.5) / claws) % len(A)] * 0.93
            self.ball(R @ V(q[0], q[1], r * 0.16) + V(*c), (r * 0.12, r * 0.12, r * 0.12), metal, bone, "metal", seg=6)
        return self

    def puffy(self, kind, c, r, color, bone=None, R=None, thick=0.3, mat="satin", n=None, tip=None, stretch=(1, 1)):
        """a little cushion in the shape of an outline (star, heart, flower, leaf...): applique, enamel, petals. tip: colour at the rim"""
        A = (outline(kind, n) if isinstance(kind, str) else np.asarray(kind, dtype=F)) * V(*stretch)
        m, mid = len(A), (A.mean(0) if not isinstance(kind, str) or kind != "drop" else V(0, -0.2))
        rows = [(1.0, 0.0), (0.93, 0.45), (0.66, 0.85), (0.3, 1.0)]
        P = [np.concatenate([mid + (A - mid) * s, np.full((m, 1), h * thick, dtype=F)], 1) for s, h in rows]
        P = np.concatenate(P + [np.array([[*mid, thick]], dtype=F)]) * r
        faces = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(3) for j in range(m)]
        faces += [(3 * m + j, 3 * m + (j + 1) % m, 4 * m) for j in range(m)]
        E = np.concatenate([A - mid, np.zeros((m, 1), dtype=F)], 1)
        E = unit(E)
        N = np.concatenate([unit(E * a + V(0, 0, b)) for a, b in ((1, 0.25), (0.8, 0.7), (0.35, 1), (0.1, 1))] + [np.array([[0, 0, 1]], dtype=F)])
        col = np.concatenate([np.tile(mix(color, tip or color, V(k)[0]), (m, 1)) for k in (1, 0.8, 0.25, 0)] + [hexc(color)[None]])
        R = np.eye(3, dtype=F) if R is None else R
        return self._put(P @ R.T + V(*c), faces, col, bone, mat, N @ R.T)

    def bow(self, c, r, color, bone=None, R=None, tails=1.0, mat="satin", edge=None, knot=None, droop=0.0, tailbone=None):
        """a real ribbon bow, r = half its width: two loops with folds, a knot (knot = colour; or a "gem:#hex"), two tails.
        edge: colour of the ribbon's border"""
        R = np.eye(3, dtype=F) if R is None else R
        put = lambda q: (q * r) @ R.T + V(*c)
        rib = lambda u, v, p: mix(color, edge or color, step(0.72, 0.82, np.abs(v * 2 - 1))) * (0.86 + 0.14 * np.cos((v - 0.5) * 9) ** 2)[:, None]
        for s in S2:
            def loop(u, v, s=s):
                a = u * TAU
                x = 0.5 * (1 - np.cos(a)) * (1 + 0.0 * v)
                z = np.sin(a) * 0.17 * (0.35 + x)
                w = 0.13 + 0.31 * x ** 0.8
                pinch = np.exp(-((x) / 0.25) ** 2) * 0.05 * np.cos((v - 0.5) * 16)
                y = (v * 2 - 1) * w - droop * x
                return put(np.stack([s * x, y + 0.03 * np.sin(a * 2) * x, z + pinch + 0.06], 1))
            self.grid(loop, 22, 6, rib, bone, mat, centre=lambda p, s=s: put(np.tile(V(s * 0.55, -droop * 0.5, 0.06), (len(p), 1))))
            if tails:
                def tail(u, v, s=s):
                    w = 0.08 + 0.13 * u
                    y = -u * tails * 1.05 + 0.1 * np.abs(v * 2 - 1) * np.clip(u * 6 - 5, 0, 1) * -1
                    x = s * (0.05 + 0.34 * u * (1 - 0.25 * u)) + (v * 2 - 1) * w
                    return put(np.stack([x, y, 0.03 + 0.05 * np.sin(u * 7 + s) * u + 0.03 * np.cos((v - 0.5) * 8)], 1))
                self.grid(tail, 12, 4, rib, tailbone or bone, mat, centre=lambda p: p - (V(0, 0, 1) @ R.T))
        if knot and knot.startswith("gem:"):
            self.jewel(put(V(0, 0, 0.17)), r * 0.17, knot[4:], bone, R)
        else:
            self.ball(put(V(0, 0, 0.09)), (r * 0.13, r * 0.17, r * 0.12), knot or edge or color, bone, mat, R=R, seg=12)
        return self

    def rose(self, c, r, color, bone=None, R=None, tip=None, mat="satin", leaves=None):
        """a ribbon rose (radius r); leaves = colour of two leaves behind it"""
        R = np.eye(3, dtype=F) if R is None else R
        for ring, (n, rad, lean, size) in enumerate([(5, 0.62, 0.75, 0.5), (4, 0.36, 0.45, 0.42), (3, 0.13, 0.15, 0.3)]):
            for i in range(n):
                a = TAU * i / n + ring * 0.7
                def petal(u, v, a=a, rad=rad, lean=lean, size=size):
                    b = a + (u - 0.5) * 2 * size / max(rad, 0.25) * (0.75 + 0.25 * v)
                    q = rad * (0.45 + 0.55 * v) + lean * 0.35 * v * v - 0.1 * (2 * u - 1) ** 2 * v
                    h = 0.1 + v * (0.62 - 0.4 * lean) + ring * 0.04 - 0.16 * (2 * u - 1) ** 2 * v
                    return (np.stack([np.cos(b) * q, np.sin(b) * q, h], 1) * r) @ R.T + V(*c)
                self.grid(petal, 6, 3, lambda u, v, p: mix(color, tip or color, v) * (0.62 + 0.38 * v)[:, None], bone, mat, flip=True)
        self.ball(V(*c) + R @ V(0, 0, 0.3 * r), (0.16 * r, 0.16 * r, 0.24 * r), color, bone, mat, R=R, seg=8)
        if leaves:
            for a in (0.6, 3.6):
                q = V(math.cos(a), math.sin(a), 0)
                self.puffy("leaf", V(*c) + R @ (q * r * 0.95), r * 0.55, leaves, bone, R @ rot(rz=math.degrees(a) - 90), 0.15, mat, n=10)
        return self

    def filigree(self, pts, r, color="#ffc83d", bone=None, mat="metal", n=40, seg=6, ends=True):
        """a bent wire through points, with a small bead at each end: crown scrolls"""
        P = spline(pts, n)
        self.tube(P, r, color, bone, seg=seg, mat=mat)
        if ends:
            for q in (P[0], P[-1]):
                self.ball(q, r * 1.7, color, bone, mat, seg=8)
        return self

    # ------------------------------------------------ done
    def build(self, bones=None):
        """bones: {name: (parent, (x, y, z))}. All bones stand straight up, so in three.js every joint starts unrotated."""
        used = [m for m in MATS if any(p[4] == m for p in self.pieces)]
        pts, faces, cols, nor, uvs, mats, off = [], [], [], [], [], [], 0
        groups = {}
        for p, f, c, w, mat, n, uv in self.pieces:
            pts.append(p); cols.append(c); nor.append(n)
            uvs.append(np.zeros((len(p), 2), dtype=F) if uv is None else uv)
            faces += [tuple(i + off for i in t) for t in f]
            mats += [used.index(mat)] * len(f)
            for b, ww in (w or {}).items():
                groups.setdefault(b, []).append((off, ww))
            off += len(p)
        P, C, N, UV = np.concatenate(pts), np.concatenate(cols), np.concatenate(nor), np.concatenate(uvs)
        B = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
        Pb, Nb = B(P), B(N)
        # make sure faces point the same way as their normals
        T = np.array([t[:3] for t in faces])
        good = (np.cross(Pb[T[:, 1]] - Pb[T[:, 0]], Pb[T[:, 2]] - Pb[T[:, 0]]) * (Nb[T].sum(1))).sum(1) >= 0
        faces = [t if g else t[::-1] for t, g in zip(faces, good)]
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(Pb.tolist(), [], faces)
        for g in used:
            me.materials.append(material(g))
        me.polygons.foreach_set("material_index", mats)
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        col = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        col.data.foreach_set("color", np.concatenate([np.clip(C, 0, 1), np.ones((len(C), 1), dtype=F)], 1).ravel())
        me.color_attributes.active_color = col
        li = np.empty(len(me.loops), dtype=np.int32)
        me.loops.foreach_get("vertex_index", li)
        me.uv_layers.new(name="UV").data.foreach_set("uv", UV[li].ravel())
        me.update()
        me.normals_split_custom_set_from_vertices(Nb.tolist())
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        tris = sum(len(t) - 2 for t in faces)
        by = {g: 0 for g in used}
        for t, m in zip(faces, mats):
            by[used[m]] += len(t) - 2
        note = f"{self.name}: {tris} triangles " + " ".join(f"{k}={v}" for k, v in by.items())
        if not bones:
            assert not groups, f"{self.name}: weights but no bones"
            print(note)
            return ob
        arm = bpy.data.armatures.new(self.name + "Rig")
        rig = bpy.data.objects.new(self.name + "Rig", arm)
        bpy.context.scene.collection.objects.link(rig)
        bpy.context.view_layer.objects.active = rig
        bpy.ops.object.mode_set(mode="EDIT")
        for b, (parent, at) in bones.items():
            e = arm.edit_bones.new(b)
            e.head = (at[0], -at[2], at[1])
            e.tail = (at[0], -at[2], at[1] + 0.05)
            e.roll = 0
            if parent:
                e.parent = arm.edit_bones[parent]
        bpy.ops.object.mode_set(mode="OBJECT")
        missing = set(groups) - set(bones)
        assert not missing, f"{self.name}: no such bones {missing}"
        for b, lst in groups.items():
            vg = ob.vertex_groups.new(name=b)
            for o, ww in lst:
                q = np.round(np.where(ww < 0.02, 0, ww), 2)
                for val in np.unique(q):
                    if val > 0:
                        vg.add([int(i) for i in np.nonzero(q == val)[0] + o], float(val), "REPLACE")
        ob.parent = rig
        ob.modifiers.new("Rig", "ARMATURE").object = rig
        print(note, f"{len(bones)} bones")
        return rig


# name -> how Cycles shows it; src/models.js has the same names for the browser
MATS = {
    "skin": dict(rough=0.55),
    "hair": dict(rough=0.42, spec=0.6),
    "eye": dict(rough=0.08),
    "gloss": dict(rough=0.12),
    "satin": dict(rough=0.36, sheen=0.5, two=True),
    "velvet": dict(rough=0.8, sheen=1.0),
    "glitter": dict(rough=0.3, metal=0.35, two=True, glitter=True),
    "metal": dict(rough=0.2, metal=1.0),
    "gem": dict(rough=0.04, spec=1.0, glow=0.25),
    "pearl": dict(rough=0.18, sheen=0.6, coat=1.0),
    "glow": dict(rough=0.6, glow=1.0),
    "lace": dict(rough=0.7, lace=True, two=True),
    "tulle": dict(rough=0.6, alpha=0.38, two=True),
}
LACE = __file__.rsplit("/", 2)[0] + "/lace.png"


def material(g):
    m = bpy.data.materials.get(g)
    if m:
        return m
    o = MATS[g]
    m = bpy.data.materials.new(g)
    m.use_nodes = True
    m.use_backface_culling = not o.get("two")
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    link = lambda a, b: nt.links.new(vc.outputs["Color"] if a is None else a, bsdf.inputs[b])
    link(None, "Base Color")
    put = lambda k, v: k in bsdf.inputs and setattr(bsdf.inputs[k], "default_value", v)
    put("Roughness", o["rough"]); put("Metallic", o.get("metal", 0)); put("Sheen Weight", o.get("sheen", 0)); put("Coat Weight", o.get("coat", 0))
    if "alpha" in o:
        put("Alpha", o["alpha"])
    if o.get("glow"):
        link(None, "Emission Color")
        put("Emission Strength", o["glow"])
    if o.get("lace"):
        im = nt.nodes.new("ShaderNodeTexImage")
        im.image = bpy.data.images.load(LACE, check_existing=True)
        im.image.colorspace_settings.name = "Non-Color"
        link(im.outputs["Color"], "Alpha")
    if o.get("glitter"):  # preview only: random flakes; the browser has its own twinkling shader
        vo, geo = nt.nodes.new("ShaderNodeTexVoronoi"), nt.nodes.new("ShaderNodeTexCoord")
        vo.inputs["Scale"].default_value = 140
        nm = nt.nodes.new("ShaderNodeVectorMath"); nm.operation = "SUBTRACT"; nm.inputs[1].default_value = (0.5, 0.5, 0.5)
        ad = nt.nodes.new("ShaderNodeVectorMath"); ad.operation = "ADD"
        g2 = nt.nodes.new("ShaderNodeNewGeometry")
        nt.links.new(geo.outputs["Object"], vo.inputs["Vector"]); nt.links.new(vo.outputs["Color"], nm.inputs[0])
        nt.links.new(nm.outputs[0], ad.inputs[0]); nt.links.new(g2.outputs["Normal"], ad.inputs[1]); link(ad.outputs[0], "Normal")
    return m


def lace_picture(path=LACE, n=256):
    """one repeat of the lace, white = thread. Straight edge at v = 0 (bottom row), scallop at v = 1"""
    s = 3
    N = n * s
    u, v = np.meshgrid((np.arange(N) + 0.5) / N, (np.arange(N) + 0.5) / N)
    x = np.abs(u - 0.5)
    line = lambda d, w: np.abs(d) < w
    a = v < 0.1
    edge = 0.98 - 0.42 * (x / 0.5) ** 2.2
    a |= line(v - edge + 0.03, 0.035)
    a |= line(v - edge + 0.13, 0.014) & (v > 0.1)
    c = np.hypot(u - 0.5, v - 0.47)
    th = np.arctan2(v - 0.47, u - 0.5)
    a |= c < 0.05
    a |= line(c - (0.17 + 0.05 * np.abs(np.cos(3 * th))), 0.016)
    a |= line(c - 0.085, 0.011)
    a |= (np.abs(np.sin(3 * th)) * c < 0.012) & (c < 0.18)
    for k in range(9):  # little holes and picots along the scallop
        xx = (k + 0.5) / 9
        yy = 0.98 - 0.42 * (abs(xx - 0.5) / 0.5) ** 2.2 - 0.08
        a |= line(np.hypot(u - xx, v - yy) - 0.026, 0.009)
    d = np.hypot(np.minimum(u, 1 - u), v - 0.24)
    a |= line(d - 0.075, 0.015) | (d < 0.028)
    net = (line((u * 16 + v * 16) % 1 - 0.5, 0.09) | line((u * 16 - v * 16) % 1 - 0.5, 0.09)) & (v < edge) & (c > 0.2) & (d > 0.08)
    a |= net
    a &= v < edge + 0.006
    im = a.reshape(n, s, n, s).mean((1, 3))
    img = bpy.data.images.new("laceNew", n, n, alpha=False)
    img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(np.stack([im, im, im, np.ones_like(im)], -1).astype(F).ravel())
    img.filepath_raw, img.file_format = path, "PNG"
    img.save()
    bpy.data.images.remove(img)


def clear():
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.armatures, bpy.data.materials):
        for x in list(coll):
            coll.remove(x)
