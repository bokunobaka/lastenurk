"""Princess Frida's castle: four room shells, their curtains and all the furniture. Pink, violet, gold and cream."""
from kit import *

GOLD, PEARL, WHITE, CREAM = "#ffc83d", "#fff6ee", "#fffafc", "#fff3df"
PINK, PALE, ROSE, DEEP = "#ff8fc0", "#ffdbe9", "#ff5c9f", "#c23a78"
LILAC, VIOLET, PURPLE = "#dcc6ff", "#a678f0", "#8a45e6"
GREEN, GREEN2 = "#6fbf73", "#9bd98a"
SKY, BLUE = "#d3ecff", "#7fbdf2"
I3 = np.eye(3, dtype=F)
pw = lambda a, e: np.maximum(a, 0) ** e  # a tiny negative number must not become a hole
_fl = [(math.radians(72 * i + 90 + d), q) for i in range(5) for d, q in ((-36, .5), (-21, .95), (0, 1.04), (21, .95))]
FLOWER = V(*[(math.cos(a) * q, math.sin(a) * q) for a, q in _fl])  # five round petals
CROWN = V((-.85, -.6), (.85, -.6), (1.05, .45), (.5, 0), (0, .8), (-.5, 0), (-1.05, .45))


# ================================================================== light shapes the kit does not have
def turn(t, i0, R=None, c=(0, 0, 0), s=(1, 1, 1)):
    """turns / moves / mirrors every piece from number i0 on"""
    R = I3 if R is None else R
    for i in range(i0, len(t.pieces)):
        p = list(t.pieces[i])
        p[0] = ((p[0] * V(*s)) @ R.T + V(*c)).astype(F)
        p[5] = unit((p[5] / V(*s)) @ R.T)
        t.pieces[i] = tuple(p)
    return t


def again(t, i0, i1, R=None, c=(0, 0, 0), s=(1, 1, 1)):
    """a copy of the pieces i0..i1, turned / moved / mirrored"""
    k = len(t.pieces)
    t.pieces += t.pieces[i0:i1]
    return turn(t, k, R, c, s)


def shaded(color, k):
    return np.clip(hexc(color)[None] * np.asarray(k, dtype=F)[:, None], 0, 1).astype(F)


def bx(t, c, half, color, r=0.015, mat="skin", R=None, low=None):
    """a box with soft edges, 44 triangles. low = colour at its bottom"""
    h, at, P, N = V(*half), {}, [], []
    r = min(r, float(h.min()) * 0.95)
    sg = [(a, b, d) for a in S2 for b in S2 for d in S2]
    for s in sg:
        for k in range(3):
            q = V(*s) * (h - r)
            q[k] = s[k] * h[k]
            n = V(0, 0, 0)
            n[k] = s[k]
            at[s, k] = len(P)
            P.append(q); N.append(n)
    fs = []
    for k in range(3):
        a, b = [i for i in range(3) if i != k]
        def sig(sk, sa, sb):
            s = [0, 0, 0]
            s[k], s[a], s[b] = sk, sa, sb
            return tuple(s)
        for sk in S2:
            fs.append(tuple(at[sig(sk, *q), k] for q in ((-1, -1), (1, -1), (1, 1), (-1, 1))))
        for sa in S2:  # edges running along k
            for sb in S2:
                fs.append((at[sig(-1, sa, sb), a], at[sig(1, sa, sb), a], at[sig(1, sa, sb), b], at[sig(-1, sa, sb), b]))
    fs += [tuple(at[s, k] for k in range(3)) for s in sg]
    P, N = np.array(P), np.array(N)
    col = color if low is None else mix(low, color, (P[:, 1] / h[1] + 1) / 2)
    R = I3 if R is None else R
    return t._put(P @ R.T + V(*c), fs, col, None, mat, N @ R.T)


def lathe(t, prof, color, c=(0, 0, 0), seg=20, mat="gloss", smooth=0, R=None, sq=(1, 1), sharp=False):
    """turned on a lathe: prof = [(radius, y)...] from the bottom up the outside (and on, down the inside).
    color: hex, or a list with one per point, or f(k 0..1, angle) -> (N, 3)"""
    A = np.array(prof, dtype=F)
    cols = np.array([hexc(x) for x in color]) if isinstance(color, (list, tuple)) else None
    if smooth:
        B = spline(np.concatenate([A, 0 * A[:, :1]], 1), smooth)[:, :2]
        if cols is not None:
            cols = np.stack([np.interp(np.linspace(0, 1, smooth), np.linspace(0, 1, len(A)), cols[:, i]) for i in range(3)], 1)
        A = np.stack([np.maximum(B[:, 0], 0), B[:, 1]], 1)
    skip = set()
    if sharp:
        d = np.repeat(np.diff(A, axis=0), 2, 0)
        A = np.repeat(A, 2, 0)[1:-1]
        cols = None if cols is None else np.repeat(cols, 2, 0)[1:-1]
        skip = set(range(1, len(A) - 1, 2))
    else:
        d = np.gradient(A, axis=0)
    n = unit(np.stack([d[:, 1], -d[:, 0]], 1))
    m = len(A)
    a = np.arange(seg) / seg * TAU
    s, k = np.sin(a), np.cos(a)
    P = np.stack([A[:, :1] * s * sq[0], np.repeat(A[:, 1:], seg, 1), A[:, :1] * k * sq[1]], 2).reshape(-1, 3)
    N = unit(np.stack([n[:, :1] * s / sq[0], np.repeat(n[:, 1:], seg, 1), n[:, :1] * k / sq[1]], 2).reshape(-1, 3))
    fs = []
    for i in range(m - 1):
        if i in skip:
            continue
        for j in range(seg):
            q = (i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j)
            if A[i, 0] < 1e-5:
                q = (q[0], q[2], q[3])
            elif A[i + 1, 0] < 1e-5:
                q = q[:3]
            fs.append(q)
    if callable(color):
        col = color(np.repeat(np.linspace(0, 1, m), seg), np.tile(a, m))
    else:
        col = color if cols is None else np.repeat(cols, seg, 0)
    R = I3 if R is None else R
    return t._put(P @ R.T + V(*c), fs, col, None, mat, N @ R.T)


def relief(t, A, c, r, color, R=None, h=0.0, mat="skin", mid=(0, 0), inset=0.84):
    """a flat outline glued onto a surface; h > 0 makes it a raised plate with a slanted rim"""
    A = (outline(A) if isinstance(A, str) else np.asarray(A, dtype=F)) * r
    n, mid = len(A), V(*mid) * r
    z = lambda Q, y: np.concatenate([Q, np.full((len(Q), 1), y, dtype=F)], 1)
    T = mid + (A - mid) * (inset if h else 1)
    P = [z(T, h), z(mid[None], h)]
    N = [np.tile(V(0, 0, 1), (n + 1, 1))]
    fs = [(i, (i + 1) % n, n) for i in range(n)]
    if h:
        P.append(z(A, 0)); N.append(unit(z(A - mid, r * 0.35)))
        fs += [(i, (i + 1) % n, n + 1 + (i + 1) % n, n + 1 + i) for i in range(n)]
    P, N = np.concatenate(P), np.concatenate(N)
    R = I3 if R is None else R
    return t._put(P @ R.T + V(*c), fs, color, None, mat, N @ R.T)


def slab(t, A, depth, color, c=(0, 0, 0), R=None, mat="gloss", bevel=0.012, mid=(0, 0), side=None, hole=None):
    """a board in the shape of an outline, thickness depth (middle at z = 0), soft edges. hole: an inner outline with as many points"""
    A = np.asarray(A, dtype=F)
    n, d, mid = len(A), depth / 2, V(*mid)
    z = lambda Q, y: np.concatenate([Q, np.full((n, 1), y, dtype=F)], 1)
    def normals(Q):
        e = np.roll(Q, -1, 0) - np.roll(Q, 1, 0)
        return unit(np.stack([e[:, 1], -e[:, 0]], 1))
    P, N, fs, C = [], [], [], []
    def ring(Q, y, nn, col):
        P.append(z(Q, y)); N.append(np.asarray(nn, dtype=F)); C.append(np.tile(hexc(col), (n, 1)))
        return (len(P) - 1) * n
    def join(a, b):
        for i in range(n):
            j = (i + 1) % n
            fs.append((a + i, a + j, b + j, b + i))
    def rim(Q, sign):
        m = normals(Q) * sign
        In = Q - m * bevel
        up = np.tile(V(0, 0, 1), (n, 1))
        a, b = ring(In, d, up, color), ring(Q, d - bevel, z(m, 0), side or color)
        e, f = ring(Q, -d + bevel, z(m, 0), side or color), ring(In, -d, -up, color)
        join(a, b); join(b, e); join(e, f)
        return a, f
    a, f = rim(A, 1)
    if hole is not None:
        a2, f2 = rim(np.asarray(hole, dtype=F), -1)
        join(a, a2); join(f, f2)
    P, N, C = np.concatenate(P), np.concatenate(N), np.concatenate(C)
    if hole is None:
        k = len(P)
        P = np.concatenate([P, V((*mid, d), (*mid, -d))]); N = np.concatenate([N, V((0, 0, 1), (0, 0, -1))]); C = np.concatenate([C, C[:2]])
        fs += [(a + i, a + (i + 1) % n, k) for i in range(n)] + [(f + i, f + (i + 1) % n, k + 1) for i in range(n)]
    R = I3 if R is None else R
    return t._put(P @ R.T + V(*c), fs, C, None, mat, N @ R.T)


def mould(t, path, prof, color, up=(0, 1, 0), closed=False, mat="skin", round_=False):
    """a moulding: prof = [(out, up)...] drawn along a flat path with mitred corners; out = path direction x up.
    color: hex, or a list with one per strip of the profile"""
    P, U, A = np.asarray(path, dtype=F), V(*up), np.asarray(prof, dtype=F)
    n = len(P)
    D = unit(np.roll(P, -1, 0) - P)
    O = np.cross(D, U)
    if closed:
        a, b = np.roll(O, 1, 0), O
    else:
        O[-1] = O[-2]
        a, b = np.concatenate([O[:1], O[:-1]]), O
    M = unit(a + b)
    M = M / np.maximum((M * b).sum(1, keepdims=True), 0.3)
    d = np.diff(A, axis=0)
    for k in range(len(A) - 1):
        nn = unit(V(d[k][1], -d[k][0]))
        pts, nor, fs = [], [], []
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            for q, m in ((P[i], M[i]), (P[j], M[j])):
                for y in (A[k], A[k + 1]):
                    pts.append(q + m * y[0] + U * y[1])
            if round_:
                for m in (unit(M[i]), unit(M[j])):
                    nor += [unit(m * nn[0] + U * nn[1])] * 2
            else:
                nor += [unit(O[i] * nn[0] + U * nn[1])] * 4
            b_ = len(pts) - 4
            fs.append((b_, b_ + 2, b_ + 3, b_ + 1))
        t._put(np.array(pts), fs, color if isinstance(color, str) else color[k], None, mat, np.array(nor))
    return t


def bud(t, c, r, color=ROSE, tip="#ffc4dd", R=None, leaves=None):
    """a small rose, 130 triangles (170 with leaves)"""
    R = I3 if R is None else R
    for ring, (n, rad, lean) in enumerate(((5, 0.72, 0.5), (4, 0.36, 0.15))):
        for i in range(n):
            a = TAU * i / n + ring * 0.6
            def petal(u, v, a=a):
                b = a + (u - 0.5) * (1.75 if ring == 0 else 2.3)
                q = rad * (0.4 + 0.6 * v) + 0.2 * v * v * lean - 0.08 * (2 * u - 1) ** 2 * v
                h = 0.08 + v * (0.6 - lean * 0.55) + ring * 0.08 - 0.14 * (2 * u - 1) ** 2 * v
                return (np.stack([np.cos(b) * q, np.sin(b) * q, h], 1) * r) @ R.T + V(*c)
            t.grid(petal, 3, 2, lambda u, v, p: mix(color, tip, v) * (0.6 + 0.4 * v)[:, None], None, "satin", flip=True)
    t.ball(V(*c) + R @ V(0, 0, 0.35 * r), 0.2 * r, color, None, "satin", seg=5)
    for a in (0.5, 2.7, 4.4)[:3 if leaves else 0]:
        leaf(t, V(*c) + R @ (V(math.cos(a), math.sin(a), 0) * r * 0.7), r * 0.95, leaves, R @ rot(rz=math.degrees(a) - 90))
    return t


def leaf(t, c, L, color=GREEN, R=None, w=0.3):
    """a folded leaf from c towards +y of R, 6 triangles"""
    R = I3 if R is None else R
    P = V((0, 0, 0.02), (-w, .45, .1), (0, .5, 0.03), (w, .45, .1), (0, 1, .06)) * L
    N = unit(V((0, 0, 1), (.45, 0, 1), (0, 0, 1), (-.45, 0, 1), (0, .3, 1)))
    col = mix(color, "#d8f5b0", V(0, .1, .25, .1, .4))
    return t._put(P @ R.T + V(*c), [(0, 2, 1), (0, 3, 2), (1, 2, 4), (2, 3, 4)], col, None, "satin", N @ R.T)


def bowlet(t, c, r, color=PINK, R=None, knot=None, tails=1.0, mat="satin"):
    """a small bow, about 170 triangles"""
    R = I3 if R is None else R
    for s in S2:
        def loop(u, v, s=s):
            x = u
            w = 0.12 + 0.42 * np.sin(np.clip(x, 0, 1) * 2.2) ** 1.2
            y = (v * 2 - 1) * w + 0.05 * x
            z = 0.06 + 0.24 * np.sin(x * math.pi * 0.95) * (1 - 0.55 * (v * 2 - 1) ** 2) + 0.03 * np.cos((v - .5) * 14)
            return (np.stack([s * x, y, z], 1) * r) @ R.T + V(*c)
        t.grid(loop, 6, 4, lambda u, v, p: shaded(color, 0.68 + 0.36 * np.sin(np.clip(u, 0, 1) * 2.6)), None, mat, centre=lambda p: p - V(0, 0, 1) @ R.T)
        if tails:
            def tail(u, v, s=s):
                w = 0.07 + 0.12 * u
                x = s * (0.05 + 0.36 * u) + (v * 2 - 1) * w
                y = -u * tails + 0.12 * (v * 2 - 1) * s * u
                return (np.stack([x, y, 0.03 + 0.05 * np.sin(u * 6)], 1) * r) @ R.T + V(*c)
            t.grid(tail, 4, 1, lambda u, v, p: shaded(color, 0.72 + 0.28 * u), None, mat, centre=lambda p: p - V(0, 0, 1) @ R.T)
    t.ball(V(*c) + R @ V(0, 0, 0.12 * r), (r * .15, r * .19, r * .14), knot or color, None, "metal" if knot == GOLD else mat, R=R, seg=8)
    return t


def shell(t, c, r, color, R=None, tip=WHITE, n=9, nu=27, nv=5, mat="pearl", feet=8):
    """a scallop shell, fan upwards, 0.3 r thick"""
    R = I3 if R is None else R
    def fn(u, v):
        a = (u - 0.5) * 2.75
        rib = np.abs(np.sin(u * math.pi * n))
        q = v * (1.0 - 0.14 * (2 * u - 1) ** 2) * (0.94 + 0.06 * rib)
        z = 0.34 * np.sin(np.clip(v, 0, 1) ** 0.8 * 2.75) * (1 - 0.7 * (2 * u - 1) ** 2) + 0.07 * rib * v + 0.02
        return (np.stack([np.sin(a) * q * 1.05, np.cos(a) * q - 0.35, z], 1) * r) @ R.T + V(*c)
    t.grid(fn, nu, nv, lambda u, v, p: mix(color, tip, step(.45, 1, v)) * (0.74 + 0.26 * np.abs(np.sin(u * math.pi * n)))[:, None], None, mat, centre=lambda p: p - V(0, 0, 1) @ R.T)
    for s in S2 if feet else ():
        t.ball(V(*c) + R @ (V(s * .17, -.38, .06) * r), V(.2, .11, .09) * r, color, None, mat, R=R, seg=feet)
    return t


def tufted(t, place, w, y0, top, color, nx, ny, dx, dy, thick=0.05, puff=0.035, button=GOLD, br=0.013, mat="satin", bmat="metal", deep=0.62):
    """buttoned upholstery. place(x, y, h) -> points; x -w..w, y from y0 to top(x), h = how far it stands out"""
    top_ = top if callable(top) else (lambda x: 0 * x + top)
    def height(x, y, u, v):
        e = np.sqrt(np.clip((1 - np.abs(2 * u - 1) ** 7) * (1 - np.abs(2 * v - 1) ** 7), 0, 1))
        a, b = x / dx, (y - y0) / dy
        D = np.sqrt(np.abs(np.sin(math.pi * (a + b)) * np.sin(math.pi * (a - b))))
        return thick * e + puff * D * e, D
    def fn(u, v):
        x = (2 * u - 1) * w
        y = y0 + (top_(x) - y0) * v
        return place(x, y, height(x, y, u, v)[0])
    def col(u, v, p):
        x = (2 * u - 1) * w
        return shaded(color, deep + (1.04 - deep) * height(x, y0 + (top_(x) - y0) * v, u, v)[1] ** 0.6)
    t.grid(fn, nx, ny, col, None, mat, centre=lambda p: p - (place(V(0), V(0), V(1)) - place(V(0), V(0), V(0))))
    for j in range(1, int((float(np.max(top_(np.linspace(-w, w, 40)))) - y0) / dy * 2) + 1):
        for i in range(-int(2 * w / dx) - 1, int(2 * w / dx) + 2):
            if (i + j) % 2 == 0:
                x, y = i * dx / 2, y0 + j * dy / 2
                if abs(x) < w - 0.05 and y < float(top_(V(x))[0]) - 0.05:
                    t.ball(place(V(x), V(y), V(thick + 0.004))[0], br, button, None, bmat, seg=6)
    return t


def pillow(t, c, half, color, R=None, lace=0.0, dent=0.0, n=14, mat="satin", trim=None):
    """a stuffed cushion lying flat (y = thickness)"""
    R, h = I3 if R is None else R, V(*half)
    sq = lambda a: np.sign(a) * (1 - (1 - np.abs(a)) ** 1.35)
    out = lambda q: q @ R.T + V(*c)
    pinch = lambda a, b: 1 - 0.075 * (1 - b * b)
    for s in S2:
        def fn(u, v, s=s):
            a, b = sq(2 * u - 1), sq(2 * v - 1)
            y = np.sqrt(np.clip((1 - np.abs(a) ** 2.6) * (1 - np.abs(b) ** 2.6), 0, 1)) ** 0.9
            d = dent * np.exp(-(a / 0.6) ** 2 - (b / 0.6) ** 2) if s > 0 else 0
            return out(np.stack([a * h[0] * pinch(a, b), s * y * h[1] - d, b * h[2] * pinch(b, a)], 1))
        t.grid(fn, n, n, color, None, mat, centre=out(np.zeros((1, 3), dtype=F))[0])
    e = np.linspace(-1, 1, 9)[:-1]
    E = np.concatenate([np.stack([e, 0 * e - 1], 1), np.stack([0 * e + 1, e], 1), np.stack([-e, 0 * e + 1], 1), np.stack([0 * e - 1, -e], 1)])
    Q = out(np.stack([E[:, 0] * h[0] * pinch(E[:, 0], E[:, 1]), 0 * e.repeat(4), E[:, 1] * h[2] * pinch(E[:, 1], E[:, 0])], 1))
    if lace:
        t.lace(Q, lambda p: p - V(*c), lace, "#ffffff", closed=True)
    if trim:
        t.tube(Q, 0.007, trim, seg=5, mat="satin", closed=True)
    return t


def ring_path(rx, ry, n=48, c=(0, 0, 0), plane="xy", a0=0.0):
    a = np.arange(n) / n * TAU + a0
    q = np.zeros((n, 3), dtype=F)
    i, j = "xyz".index(plane[0]), "xyz".index(plane[1])
    q[:, i], q[:, j] = np.cos(a) * rx, np.sin(a) * ry
    return q + V(*c)


def tassel(t, c, L, color=GOLD, seg=8):
    """hangs down from c"""
    t.ball(V(*c) - V(0, L * .1, 0), L * .13, color, None, "metal", seg=8)
    lathe(t, [(0, -L), (L * .21, -L), (L * .17, -L * .6), (L * .1, -L * .3), (0, -L * .2)], ["#c98a1c", GOLD, "#e2a12a", "#ffe08a", GOLD], c, seg, "satin")
    return t


def candle(t, c, h, r=0.018, color="#fff6e6"):
    """stands on c; gives back where the flame belongs"""
    c = V(*c)
    lathe(t, [(r, 0), (r, h * .93), (r * .8, h), (0, h * .97)], color, c, 10, "satin")
    t.tube([c + V(0, h * .96, 0), c + V(0, h + .014, 0)], 0.0028, "#4a3428", seg=4)
    return c + V(0, h + 0.014, 0)


def little_crown(t, c, r, h, metal=GOLD, stones=(ROSE, VIOLET), n=8, R=None):
    """an open crown standing on c"""
    k = len(t.pieces)
    def fn(u, v):
        a = u * TAU
        e = 0.42 + 0.58 * np.abs(np.cos(a * n / 2)) ** 1.6
        q = r * (1 + 0.22 * v)
        return np.stack([np.sin(a) * q, h * e * v, np.cos(a) * q], 1)
    for lift in (0, 1):
        t.grid(fn, n * 6, 2, metal if not lift else "#dd9c22", None, "metal", closed=True, centre=(lambda p: p * V(0, 1, 0)) if not lift else (lambda p: p * 2))
    t.tube(ring_path(r, r, n * 3, (0, 0.0, 0), "zx"), r * 0.075, metal, seg=5, mat="metal", closed=True)
    for i in range(n):
        a = TAU * i / n
        d = V(math.sin(a), 0, math.cos(a))
        t.ball(d * r * 1.23 + V(0, h * 1.06, 0), r * 0.12, PEARL, None, "pearl", seg=6)
        t.gem(d * r * 1.05 + V(0, h * 0.24, 0), r * 0.14, stones[i % len(stones)], None, face_to(d), "square", seed=i)
    return turn(t, k, R, c)


class Polys:
    """many flat coloured polygons -> one piece"""
    def __init__(self):
        self.p, self.f, self.c, self.n = [], [], [], []

    def add(self, pts, normal, color):
        k = len(self.p)
        self.p += list(pts); self.f.append(tuple(range(k, k + len(pts))))
        self.n += [normal] * len(pts)
        self.c += list(color) if getattr(color, "ndim", 1) == 2 else [color] * len(pts)

    def put(self, t, mat):
        return t._put(np.array(self.p), self.f, np.array(self.c), None, mat, np.array(self.n)) if self.p else t


# ================================================================== the rooms
X0, ZB, ZF, HH, ZS = 4.6, -2.6, 5.0, 3.9, 2.5
WX, WW, WY0, WSP = 2.5, 0.75, 1.25, 2.30  # window: middle, half width, sill, where the arch starts
BACK = (I3, V(0, 0, ZB), -X0, X0)
LEFT = (V((0, 0, 1), (0, 1, 0), (-1, 0, 0)), V(-X0, 0, 0), -ZS, -ZB)
RIGHT = (V((0, 0, -1), (0, 1, 0), (1, 0, 0)), V(X0, 0, 0), ZB, ZS)
WALLS = (BACK, LEFT, RIGHT)
arch = lambda x, g=0.0: WSP + math.sqrt(max((WW + g) ** 2 - (x - WX) ** 2, 0))
in_window = lambda x, y, g=0.12: abs(x - WX) < WW + g and WY0 - g < y < arch(x, g)


def corner_shade(w, x, y):
    """soft shadow in the corners and under the cornice"""
    return (1 - 0.13 * np.exp(-(x - w[2]) / 0.35) * (w is not LEFT) - 0.13 * np.exp(-(w[3] - x) / 0.35) * (w is not RIGHT)
            - 0.12 * np.exp(-(3.62 - np.minimum(y, 3.62)) / 0.22))


def wall(P, w, x0, x1, y0, y1, color, off=0.0, rows=1):
    """a patch of wall w into Polys P, cut out round the window"""
    R, c, a, b = w
    x0, x1 = max(x0, a), min(x1, b)
    if x1 - x0 < 1e-3:
        return
    cuts = [x0, x1]
    if w is BACK:
        cuts += [x for x in [WX - WW * math.cos(math.pi * k / 16) for k in range(17)] if x0 + 1e-3 < x < x1 - 1e-3]
    cuts = sorted(cuts)
    col = hexc(color) if isinstance(color, str) else color
    n = R @ V(0, 0, 1)
    def quad(p):  # drop corners that fall together
        q = [p[i] for i in range(4) if np.linalg.norm(p[i] - p[i - 1]) > 1e-4]
        if len(q) > 2:
            q = np.array(q, dtype=F)
            P.add(q @ R.T + c + n * off, n, shaded_rgb(col, corner_shade(w, q[:, 0], q[:, 1])))
    for l, r in zip(cuts[:-1], cuts[1:]):
        hole = w is BACK and WX - WW < (l + r) / 2 < WX + WW and y1 > WY0
        if hole:
            if y0 < WY0:
                quad(V((l, y0, 0), (r, y0, 0), (r, min(y1, WY0), 0), (l, min(y1, WY0), 0)))
            a_, b_ = min(max(arch(l), y0), y1), min(max(arch(r), y0), y1)
            quad(V((l, a_, 0), (r, b_, 0), (r, y1, 0), (l, y1, 0)))
        else:
            ys = np.linspace(y0, y1, rows + 1)
            for u, v in zip(ys[:-1], ys[1:]):
                quad(V((l, u, 0), (r, u, 0), (r, v, 0), (l, v, 0)))


def shaded_rgb(c, k):
    return np.clip(c[None] * np.asarray(k, dtype=F)[:, None], 0, 1)


def on_wall(w, x, y, off=0.003):
    """(point, rotation) on a wall"""
    return w[0] @ V(x, y, off) + w[1], w[0]


def floor_poly(P, pts, color, y=0.0):
    """a floor polygon [(x, z)...], cut off at the walls"""
    pts = [tuple(p) for p in pts]
    for ax, lim, s in ((0, -X0, 1), (0, X0, -1), (1, ZB, 1), (1, ZF, -1)):
        out = []
        for i in range(len(pts)):
            a, b = pts[i - 1], pts[i]
            da, db = (a[ax] - lim) * s, (b[ax] - lim) * s
            if (da < 0) != (db < 0):
                k = da / (da - db)
                out.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
            if db >= 0:
                out.append(b)
        pts = out
        if len(pts) < 3:
            return
    q = V(*[(x, y, z) for x, z in pts])
    if len(q) < 3:
        return
    m = 1 - 0.22 * np.exp(-(q[:, 2] - ZB) / 0.3) - 0.14 * np.exp(-(X0 - np.abs(q[:, 0])) / 0.3)
    P.add(q, V(0, 1, 0), shaded_rgb(hexc(color) if isinstance(color, str) else color, m))


FRIEZE = 3.62
ROUND = [(-X0, 0, ZS), (-X0, 0, ZB), (X0, 0, ZB), (X0, 0, ZS)]  # along the walls, inside on the right hand


def shell_common(t, trim=WHITE, dado=None, metal=GOLD, groove="#c79aa8"):
    """what all rooms share: skirting, rail, cornice, window, panelling, the ends of the side walls"""
    up = lambda y: V(*ROUND) + V(0, y, 0)
    mould(t, up(0), [(.055, 0), (.055, .13), (.035, .16), (.03, .19), (0, .2)], trim)
    mould(t, up(.135), [(.0555, 0), (.062, .008), (.0555, .016)], metal, mat="metal")
    # cornice: cove, gold line, dentils, top board
    mould(t, up(FRIEZE), [(0, 0), (.02, 0), (.03, .02), (.03, .05), (.06, .07), (.085, .11), (.13, .15), (.15, .17), (.15, .23), (.19, .25), (.19, .28), (0, .28)], trim)
    mould(t, up(FRIEZE + .012), [(.03, 0), (.04, .008), (.04, .02), (.03, .028)], metal, mat="metal")
    mould(t, up(FRIEZE + .235), [(.151, 0), (.198, .015), (.198, .035), (.19, .045)], metal, mat="metal")
    for w in WALLS:
        n = int((w[3] - w[2]) / 0.2)
        for i in range(n):
            q, R = on_wall(w, w[2] + (i + .5) * (w[3] - w[2]) / n, FRIEZE + .125, .115)
            relief(t, V((-1, -.75), (1, -.75), (1, .75), (-1, .75)), q, .035, metal, R @ rot(rx=32), .02, "metal")
    if dado:  # panelling below the rail
        y0, y1, col, panel = dado
        P = Polys()
        for w in WALLS:
            wall(P, w, w[2], w[3], 0, y1, col, .012)
        P.put(t, "skin")
        mould(t, up(y1 - .05), [(.012, 0), (.03, .01), (.035, .03), (.06, .045), (.06, .07), (.03, .085), (0, .09)], trim)
        mould(t, up(y1 - .012), [(.0605, 0), (.068, .008), (.0605, .016)], metal, mat="metal")
        for w in WALLS:
            n = round((w[3] - w[2]) / 0.77)
            s = (w[3] - w[2]) / n
            for i in range(n):
                x, h = w[2] + (i + .5) * s, s / 2 - .07
                ym, hy = (y0 + y1) / 2 + .01, (y1 - y0) / 2 - .06
                k = .07
                q = [(x - h, ym - hy + k), (x - h + k, ym - hy), (x + h - k, ym - hy), (x + h, ym - hy + k), (x + h, ym + hy - k), (x + h - k, ym + hy), (x - h + k, ym + hy), (x - h, ym + hy - k)]
                path = np.array([w[0] @ V(a, b, .012) + w[1] for a, b in q])
                nn = w[0] @ V(0, 0, 1)
                mould(t, path, [(.026, 0), (.018, .018), (.004, .016), (0, .004)], [trim, trim, groove], nn, True)
                q0, R = on_wall(w, x, ym, .014)
                relief(t, (np.array(q) - V(x, ym)) * V(.86, .84), q0, 1.0, panel, R, .008, inset=.94)
    # window: frame, reveal, bars, sill, a crown above
    A = [(WX - WW, WY0), (WX + WW, WY0)] + [(WX + WW * math.cos(a), WSP + WW * math.sin(a)) for a in np.linspace(0, math.pi, 19)]
    path = V(*[(x, y, ZB) for x, y in A])
    mould(t, path, [(.13, 0), (.12, .045), (.1, .045), (.085, .03), (.035, .035), (.02, .055), (0, .05), (0, 0)], [trim, trim, trim, trim, metal, trim, trim], (0, 0, 1), True, round_=False)
    mould(t, path, [(.0, -.24), (.0, .0)][::-1], "#f1dfe6", (0, 0, 1), True)
    mould(t, path - V(0, 0, .13), [(0, .03), (-.045, .03), (-.045, -.03)], trim, (0, 0, 1), True)
    zb = ZB - .13
    bx(t, (WX, (WY0 + WSP + WW) / 2, zb), (.022, .9, .025), trim, .008)
    bx(t, (WX, WSP - .1, zb), (WW, .022, .025), trim, .008)
    o = V(WX, WSP - .1, zb)  # rays in the arch
    t.tube([o + V(math.cos(a), math.sin(a), 0) * .33 for a in np.linspace(0, math.pi, 13)], .015, trim, seg=5)
    for a in (math.radians(42), math.radians(138)):
        t.tube([o + V(math.cos(a), math.sin(a), 0) * .33, o + V(math.cos(a), math.sin(a), 0) * .81], .015, trim, seg=5)
    t.jewel((WX, WSP - .1, zb + .026), .04, PINK, cut="heart", claws=0)
    bx(t, (WX, WY0 - .045, ZB + .05), (WW + .2, .035, .09), trim, .015)
    bx(t, (WX, WY0 - .085, ZB + .04), (WW + .15, .012, .07), metal, .006, "metal")
    q = V(WX, WSP + WW + .12, ZB + .045)
    relief(t, CROWN * V(1, .85), q + V(0, .06, 0), .13, metal, None, .035, "metal", (0, -.25))
    for x, y in ((-.137, .12), (0, .165), (.137, .12)):
        t.ball(q + V(x, y, .015), .02, PEARL, None, "pearl", seg=6)
    t.gem(q + V(0, .03, .036), .03, ROSE, cut="heart")
    # the front ends of the side walls: slim pillars
    for s in S2:
        c = V(s * (X0 - .02), 0, ZS)
        bx(t, c + V(0, 1.85, 0), (.075, 1.85, .075), trim, .02)
        bx(t, c + V(0, .13, 0), (.1, .13, .1), trim, .02)
        bx(t, c + V(0, 3.75, 0), (.13, .15, .13), trim, .03)
        for y in (.28, 3.58):
            bx(t, c + V(0, y, 0), (.09, .02, .09), metal, .01, "metal")
        for y in (1.2, 1.9, 2.6):
            relief(t, "heart" if y == 1.9 else "square", c + V(0, y, .075), .035, metal, None, .012, "metal")
    # what is behind the holes and gaps
    P = Polys()
    P.add(V((-X0, -.006, ZB), (X0, -.006, ZB), (X0, -.006, ZF), (-X0, -.006, ZF)), V(0, 1, 0), hexc("#b58a78"))
    P.put(t, "skin")
    return t


def boards(t, a, b, size=.27, L=1.9, mat="satin"):
    P, rnd = Polys(), np.random.default_rng(3)
    n = round(2 * X0 / size)
    w = 2 * X0 / n
    for i in range(n):
        x, z = -X0 + i * w, ZB - rnd.uniform(0, 1) * L
        while z < ZF:
            floor_poly(P, [(x + .004, z + .004), (x + w - .004, z + .004), (x + w - .004, z + L - .004), (x + .004, z + L - .004)], mix(a, b, rnd.uniform()))
            z += L
    return P.put(t, mat)


def parquet(t, a, b, w=.46, h=.13, mat="satin"):
    """French chevrons"""
    P, rnd = Polys(), np.random.default_rng(5)
    for i in range(20):
        x, s = -X0 + i * w, 1 if i % 2 else -1
        for k in range(-5, 62):
            z = ZB + k * h
            e = lambda q: z + (q - x if s > 0 else x + w - q) * .8
            l, r = x + .003, x + w - .003
            floor_poly(P, [(l, e(l) + .003), (r, e(r) + .003), (r, e(r) + h - .003), (l, e(l) + h - .003)], mix(a, b, rnd.uniform() * .7 + .3 * (i % 2)))
    return P.put(t, mat)


def checks(t, a, b, size, inset=None, mat="gloss"):
    """diamond checks; inset = colour of small stones at the corners"""
    P, rnd, d = Polys(), np.random.default_rng(7), size / math.sqrt(2)
    for i in range(-30, 31):
        for j in range(-30, 31):
            if (i + j) % 2:
                continue
            x, z = i * d, j * d + 1.2
            if abs(x) > X0 + d or not ZB - d < z < ZF + d:
                continue
            g, k = d - .006, d * .74 if inset else None
            c = hexc(a if j % 2 else b) * rnd.uniform(.95, 1.0)
            e = d - k if inset else 0
            pts = [(x - g, z), (x, z - g), (x + g, z), (x, z + g)] if not inset else [(x - g + e, z - e + .004), (x - e, z - g + e), (x + e, z - g + e), (x + g - e, z - e + .004), (x + g - e, z + e - .004), (x + e, z + g - e), (x - e, z + g - e), (x - g + e, z + e - .004)]
            floor_poly(P, pts, c)
            if inset:
                m = e * .86
                for q in ((x + d, z), (x, z + d)):
                    floor_poly(P, [(q[0] - m, q[1] - m), (q[0] + m, q[1] - m), (q[0] + m, q[1] + m), (q[0] - m, q[1] + m)], inset)
    return P.put(t, mat)


def wallpaper(t, a, b, width, y0, line=None):
    """stripes; gives back the middle of every stripe: [(wall, x, number)]"""
    P, mids = Polys(), []
    for w in WALLS:
        n = round((w[3] - w[2]) / width)
        s = (w[3] - w[2]) / n
        for i in range(n):
            x = w[2] + i * s
            wall(P, w, x, x + s, y0, FRIEZE, a if i % 2 else b, rows=3)
            if line and i:
                wall(P, w, x - .012, x - .004, y0, FRIEZE, line, .002)
                wall(P, w, x + .004, x + .012, y0, FRIEZE, line, .002)
            mids.append((w, x + s / 2, i))
    P.put(t, "skin")
    return mids


def room_bed():
    t = Toy("roomBed")
    for w, x, i in wallpaper(t, "#ffe9f1", "#ffd6e5", .46, .9, "#e3b8ee"):
        for k in range(4):
            y = 1.32 + k * .62 + (.31 if i % 2 else 0)
            if y > 3.3 or (w is BACK and in_window(x, y, .26)):
                continue
            q, R = on_wall(w, x, y)
            g = (i // 2 + k) % 2 == 0
            c = GOLD if g else "#b48cf0"
            relief(t, CROWN, q, .062, c, R, .007, "metal" if g else "satin", (0, -.25))
            for dx, dy in ((-.067, .04), (0, .064), (.067, .04)):
                relief(t, "square", q + R @ V(dx, dy, .002), .013, PINK if g else GOLD, R)
    P = Polys()
    for w in WALLS:
        wall(P, w, w[2], w[3], 3.42, 3.62, "#cdaef5", .003)
        wall(P, w, w[2], w[3], 3.41, 3.425, GOLD, .006)
    P.put(t, "skin")
    for w in WALLS:
        n = round((w[3] - w[2]) / .46)
        for i in range(n):
            x = w[2] + (i + .5) * (w[3] - w[2]) / n
            if not (w is BACK and in_window(x, 3.52, .3)):
                q, R = on_wall(w, x, 3.515, .005)
                relief(t, outline("heart", 12), q, .045, "#fff3fa", R, .008)
    shell_common(t, dado=(.2, .95, "#fff4f8", "#fffafd"))
    boards(t, "#f0c795", "#e2b07c")
    return t.build()


def room_bath():
    t = Toy("roomBath")
    P, rnd, s = Polys(), np.random.default_rng(11), .3
    tiles = []
    for w in WALLS:
        base = WX - WW if w is BACK else w[2]
        for i in range(-25, 32):
            x = base + i * s
            if x + s < w[2] + .01 or x > w[3] - .01:
                continue
            for j in range(12):
                y = .05 + j * s
                if y > 3.6:
                    continue
                y1 = min(y + s, 3.63)
                k = (i + j) % 2
                if j < 3:
                    c = mix("#8cc8f5", "#a5d5f8", rnd.uniform())
                elif j == 3:
                    c = hexc("#fdfeff")
                else:
                    c = mix("#cfe9fc", "#e2f3ff", rnd.uniform())
                wall(P, w, x + .004, x + s - .004, y + .004, y1 - .004, c)
                if x > w[2] - .01 and x + s < w[3] + .01:
                    tiles.append((w, x + s / 2, y + s / 2, i, j))
    P.put(t, "gloss")
    G = Polys()
    for w in WALLS:
        wall(G, w, w[2], w[3], 0, 3.65, "#f4fbff", -.003)
    G.put(t, "skin")
    for w, x, y, i, j in tiles:
        if w is BACK and in_window(x, y, .3) or y > 3.5:
            continue
        q, R = on_wall(w, x, y, .002)
        if j == 3:  # the border: shells and flowers by turns
            if i % 2:
                shell(t, q, .085, "#ff9cc8", R, n=5, nu=10, nv=2, feet=0)
            else:
                relief(t, FLOWER, q, .09, "#8f7bee", R, .008, "gloss")
                relief(t, "round", q + R @ V(0, 0, .008), .028, GOLD, R, .008, "metal")
        elif j > 4 and i % 4 == 0 and j % 3 == (i // 4) % 3:
            for a in range(4):
                relief(t, outline("leaf", 8), q + R @ rot(rz=90 * a) @ V(0, .062, 0), .055, "#7fb4f0", R @ rot(rz=90 * a), .005, "gloss")
            relief(t, "square", q, .022, PINK, R, .008, "gloss")
        elif j == 1 and i % 2 == 0:
            relief(t, outline("star", 10), q, .06, "#ffffff", R, .006, "gloss", inset=.8)
    up = lambda y: V(*ROUND) + V(0, y, 0)
    for y in (.95, 1.25):
        mould(t, up(y - .014), [(0, 0), (.018, .004), (.024, .014), (.018, .024), (0, .028)], "#ffffff", mat="gloss")
    shell_common(t)
    checks(t, "#ffffff", "#9fd0f6", .46)
    return t.build()


def room_living():
    t = Toy("roomLiving")
    mids = wallpaper(t, "#ffe8d2", "#ffe2ca", .46, .9)
    for w, x, i in mids:
        for k in range(5):
            y = 1.2 + k * .52 + (.26 if i % 2 else 0)
            if y > 3.42 or (w is BACK and in_window(x, y, .2)):
                continue
            q, R = on_wall(w, x, y)
            c = ("#ff9fb8", "#ffb27a", "#c9a2f0")[(i + k) % 3]
            for a in (35, 145):
                R2 = R @ rot(rz=-a if a < 90 else a - 35)
                leaf(t, q, .085, GREEN2, R @ rot(rz=(-125 if a < 90 else 125)), .22)
            relief(t, FLOWER, q + R @ V(0, 0, .004), .055, c, R)
            relief(t, outline("round", 6), q + R @ V(0, 0, .006), .018, "#ffe27a", R)
    P = Polys()
    for w in WALLS:
        wall(P, w, w[2], w[3], 3.5, 3.62, "#ffc6b0", .003)
        wall(P, w, w[2], w[3], 3.49, 3.503, GOLD, .005)
    P.put(t, "skin")
    shell_common(t, CREAM, (.2, .95, "#fff2e2", "#fff9ef"), groove="#d3ab8c")
    parquet(t, "#d99a62", "#c17f4a")
    return t.build()


def room_dining():
    t = Toy("roomDining")
    mids = wallpaper(t, "#fff7d3", "#fff0b9", .57, .9)
    for w, x, i in mids:
        for k in range(4):
            y = 1.3 + k * .6 + (.3 if i % 2 else 0)
            if y > 3.0 or k == 3 or (w is BACK and in_window(x, y, .2)):
                continue
            q, R = on_wall(w, x, y)
            relief(t, V((0, -1), (.6, 0), (0, 1), (-.6, 0)), q, .06, "#ffd76a", R)
            relief(t, V((0, -1), (.6, 0), (0, 1), (-.6, 0)), q + R @ V(0, 0, .002), .03, "#ffffff", R)
    for w in WALLS:  # garlands under the cornice
        n = round((w[3] - w[2]) / 1.2)
        s = (w[3] - w[2]) / n
        for i in range(n):
            a = w[2] + i * s
            f = lambda u: V(a + s * u, 3.53 - .2 * math.sin(math.pi * u), .03)
            pts = [w[0] @ f(u) + w[1] for u in np.linspace(0, 1, 9)]
            t.tube(pts, .012, GREEN, seg=4, caps=False)
            for j in range(11):
                u = (j + .5) / 11
                leaf(t, w[0] @ (f(u) + V(0, 0, .008)) + w[1], .11, GREEN if j % 2 else GREEN2, w[0] @ rot(rz=(-60 if j % 2 else -120) - 12 * math.cos(math.pi * u)), .25)
            for u, c, r in ((.5, ROSE, .07), (.24, "#ffa9cd", .045), (.76, "#ffa9cd", .045)):
                if u == .5:
                    bud(t, w[0] @ (f(u) + V(0, 0, .015)) + w[1], r, c, R=w[0])
                else:
                    relief(t, FLOWER, w[0] @ (f(u) + V(0, 0, .03)) + w[1], r, c, w[0])
                    relief(t, outline("round", 6), w[0] @ (f(u) + V(0, 0, .032)) + w[1], .015, "#fff0a0", w[0])
            if i:
                bowlet(t, w[0] @ V(a, 3.52, .04) + w[1], .1, "#b48cf0", w[0], tails=1.3, knot=GOLD)
    shell_common(t, WHITE, (.2, .95, "#fffaf0", "#fffdf6"), groove="#d9bd88")
    checks(t, "#fff4dc", "#eebb6a", .62, "#c98a4a")
    return t.build()


# ================================================================== curtains
CZ = ZB + .20


def drape(t, left, right, y0, y1, z, folds, amp, color, nu, nv, tie=None, mat="satin", phase=0.0):
    """hanging cloth: left(v), right(v) = its edges at height v (0 top .. 1 bottom)"""
    am = lambda v: amp * (0.75 + .5 * v) if tie is None else amp * (1 - .55 * np.exp(-((v - tie) / .07) ** 2))
    def fn(u, v):
        x = left(v) + (right(v) - left(v)) * u
        return np.stack([x + .012 * np.sin(u * folds * TAU * 1 + 1.0 + phase), y0 + (y1 - y0) * v, z + am(v) * np.sin(u * folds * TAU + phase)], 1)
    return t.grid(fn, nu, nv, lambda u, v, p: shaded(color,   .86 + .14 * np.sin(u * folds * TAU + phase)), None, mat, centre=lambda p: p - V(0, 0, 1))


def rail_and_valance(t):
    y = 3.36
    t.tube([(WX - 1.12, y, CZ), (WX + 1.12, y, CZ)], .022, GOLD, seg=8, mat="metal")
    for s in S2:
        c = V(WX + s * 1.12, y, CZ)
        t.ball(c + V(s * .03, 0, 0), .042, GOLD, None, "metal", seg=10)
        t.puffy(outline("heart", 14), c + V(s * .1, 0, 0), .045, GOLD, None, None, .4, "metal")
        t.tube([(WX + s * 1.0, y, ZB), (WX + s * 1.0, y, CZ)], .014, GOLD, seg=5, mat="metal")
    n = 4  # valance with scallops
    x0, W = WX - 1.06, 2.12
    low = lambda u: .16 + .13 * np.abs(np.sin(u * math.pi * n)) ** .8
    def fn(u, v):
        k = np.abs(np.sin(u * math.pi * n))
        return np.stack([x0 + W * u, y + .02 - (low(u) + .02) * v, CZ + .06 + .012 * np.sin(v * 13 * k) * k + .008 * np.sin(u * 60) * (1 - k)], 1)
    t.grid(fn, 48, 5, lambda u, v, p: shaded("#ffffff", .84 + .16 * np.cos(v * 13 * np.abs(np.sin(u * math.pi * n)))), None, "satin", centre=lambda p: p - V(0, 0, 1))
    u = np.linspace(0, 1, 49)
    edge = fn(u, 0 * u + 1) + V(0, 0, .004)
    t.tube(edge, .008, GOLD, seg=4, mat="metal")
    t.lace(edge, lambda p: 0 * p + V(0, -1, 0), .05, "#ffffff", closed=False, repeat=26, n=52)
    for i in range(n + 1):
        q = V(x0 + W * i / n, y - .13, CZ + .085)
        tassel(t, q, .13, seg=6)


def curtains():
    t = Toy("curtains")
    for s in S2:
        k = lambda v: np.where(v < .56, .16 + .82 * np.clip(1 - v / .56, 0, 1) ** 1.7, .16 + .24 * step(.56, .95, v))
        out = WX + s * 1.04
        drape(t, lambda v: out + 0 * v - s * .05 * np.exp(-((v - .56) / .1) ** 2), lambda v: out - s * k(v), 3.34, .05, CZ, 4, .035, "#ffffff", 32, 16, .56)
        y = 3.34 - (3.34 - .05) * .56
        c = V(out - s * .11, y, CZ)
        a = ring_path(.115, .06, 14, c, "xz")
        a[:, 1] += .03 * np.cos(np.linspace(0, TAU, 14, endpoint=False)) * s
        t.tube(a, .017, GOLD, seg=5, mat="satin", closed=True)
        tassel(t, c + V(-s * .03, 0, .075), .2)
        tassel(t, c + V(s * .03, .01, .072), .16)
        bud(t, c + V(0, .01, .075), .05, "#ffe08a", "#fff4c8")
    rail_and_valance(t)
    return t.build()


def curtains_closed():
    t = Toy("curtainsClosed")
    for s in S2:
        e = (WX - 1.04, WX + .015) if s < 0 else (WX - .015, WX + 1.04)
        drape(t, lambda v: e[0] + 0 * v, lambda v: e[1] + 0 * v, 3.34, .05, CZ + s * .006, 6, .035, "#ffffff", 48, 4)
        x = np.linspace(e[0], e[1], 30)
        z = CZ + s * .006 + .045 * np.sin((x - e[0]) / 1.055 * 6 * TAU) + .012
        t.tube(np.stack([x, 0 * x + .16, z], 1), .008, GOLD, seg=4, mat="metal")
    rail_and_valance(t)
    return t.build()


# ================================================================== the bedroom
def bed():
    t = Toy("bed")
    top = lambda x: 1.27 + .29 * np.exp(-(np.abs(x) / .2) ** 2.4) + .13 * np.exp(-((np.abs(x) - .6) / .17) ** 2)
    # headboard, built facing +z, then turned to look at the foot of the bed
    def board(w, y0, top, nx, ny, stones, z0=.03):
        x = np.linspace(-w, w, nx + 1)
        Y = top(x)
        for s in S2:
            if s > 0:
                tufted(t, lambda x, y, h: np.stack([x, y, z0 + h], 1), w - .03, y0, lambda x: top(x) - .03, "#ff9cc6", nx, ny, .24, .24, .04, .03, PEARL, .014, bmat="pearl")
            else:
                t.grid(lambda u, v: np.stack([(2 * u - 1) * w, y0 + (top((2 * u - 1) * w) - y0) * v, 0 * u - z0], 1), nx, 2, "#f7a9cb", None, "satin", centre=lambda p: p + V(0, 0, 1))
        P = np.concatenate([[(-w, y0, 0)], np.stack([x, Y, 0 * x], 1), [(w, y0, 0)]])
        t.tube(P, .034, GOLD, seg=8, mat="metal", flat=1.35, up=(0, 0, 1))
        t.beads(np.stack([x, Y - .045, 0 * x + z0 + .045], 1), .010, .06, "#ffe08a", None, "metal", seg=5)
        for px, r, c, cut in stones:
            for s in S2 if ny < 20 else (1,):
                t.jewel(V(px, float(top(V(px))[0]) - .0, s * .035), r, c, None, face_to(V(0, 0, s)), cut, claws=0)
            t.ball(V(px, float(top(V(px))[0]) + .05, 0), .022, PEARL, None, "pearl", seg=8)
    k = len(t.pieces)
    board(.655, .3, top, 40, 27, ((-.56, .04, VIOLET, "round"), (.56, .04, VIOLET, "round"), (0, .062, ROSE, "heart")))
    turn(t, k, face_to(V(1, 0, 0)), (-1.3, 0, 0), (1, 1.06, 1))
    k = len(t.pieces)
    low = lambda x: .66 + .1 * np.exp(-(x / .3) ** 2)
    board(.655, .25, low, 28, 12, ((0, .04, "#ffb800", "round"),))
    turn(t, k, face_to(V(1, 0, 0)), (1.3, 0, 0))
    # posts: slim, with rings, beads and golden feet
    for x, h in ((-1.3, 2.3), (1.3, 1.02)):
        for z in (-.69, .69):
            c = V(x, 0, z)
            lathe(t, [(0, 0), (.035, 0), (.055, .03), (.05, .07), (.03, .1), (.045, .13), (.045, .16), (.024, .19)], GOLD, c, 10, "metal")
            lathe(t, [(.021, .18), (.021, h)], WHITE, c, 8, "gloss")
            n = 20 if h > 2 else 10
            a = np.linspace(0, TAU * (4.5 if h > 2 else 2), n)
            t.tube(np.stack([x + np.cos(a) * .021, np.linspace(.62, h - .05, n), z + np.sin(a) * .021], 1), .006, GOLD, seg=4, mat="metal")
            for y in (.58, h):
                t.ball(c + V(0, y, 0), (.034, .02, .034), GOLD, None, "metal", seg=8)
            t.ball(c + V(0, h + .05, 0), .037, "#ffb3d6", None, "pearl", seg=10)
            t.ball(c + V(0, h + .095, 0), .014, GOLD, None, "metal", seg=6)
    # frame, mattress, sheet
    bx(t, (0, .28, 0), (1.27, .06, .64), WHITE, .02, "gloss")
    bx(t, (0, .44, 0), (1.25, .11, .64), "#fff5fa", .05, "satin")
    for y in (.365, .51):
        r = [(-1.23, y, .636), (1.23, y, .636)]
        t.tube(r, .009, "#ffb3d2", seg=5, mat="satin")
    # skirt: frills in two layers with swags of gold beads
    rect = lambda g, y: np.concatenate([np.linspace(a, b, 12, endpoint=False) for a, b in zip(V((-1.24, y, .64 + g), (1.24, y, .64 + g), (1.24, y, -.64 - g), (-1.24, y, -.64 - g)), V((1.24, y, .64 + g), (1.24, y, -.64 - g), (-1.24, y, -.64 - g), (-1.24, y, .64 + g)))])
    down = lambda p: 0 * p + V(0, -1, 0)
    t.ruffle(rect(.012, .37), down, .28, "#ffb6d5", waves=66, amp=.017, nv=2, per=4, tip="#ff9cc6")
    t.lace(rect(.03, .13), down, .07, repeat=96)
    t.ruffle(rect(.03, .375), down, .12, "#fff3f9", waves=66, amp=.014, nv=1, per=4)
    t.tube(rect(.036, .375), .01, GOLD, seg=5, mat="metal", closed=True)
    for i in range(5):
        x = -1.0 + i * .5
        if i < 4:
            t.beads([V(x + .5 * u, .245 - .075 * math.sin(math.pi * u), .70) for u in np.linspace(0, 1, 9)], .0085, .042, GOLD, None, "metal", seg=5)
        bowlet(t, (x, .255, .7), .06, VIOLET, knot=GOLD)
    # pillows
    pillow(t, (-.87, .635, 0), (.29, .10, .47), "#fffdfe", rot(rz=-5), .07, .035, n=12)
    pillow(t, (-1.13, .82, -.3), (.2, .075, .2), LILAC, rot(rz=-64), .045, n=8)
    pillow(t, (-1.13, .80, .33), (.17, .07, .17), "#ffb3d2", rot(rz=-64), .045, n=8)
    # half canopy over the headboard: a gold frame, tulle behind, short frill in front
    y = 2.32
    F4 = V((-1.3, y, .69), (-.86, y + .05, .5), (-.76, y + .06, 0), (-.86, y + .05, -.5), (-1.3, y, -.69))
    rim = spline(F4, 26)
    t.tube(rim, .02, GOLD, seg=6, mat="metal")
    t.tube([F4[0], F4[-1]], .016, GOLD, seg=6, mat="metal")
    t.ruffle(rim, down, .17, "#ffe3f1", waves=20, amp=.018, mat="tulle", closed=False, nv=2, per=5, tip="#ffc4e0")
    t.lace(rim + V(0, -.165, 0), down, .05, closed=False, repeat=26, n=52)
    peak = V(-1.18, 2.62, 0)
    def roof(u, v):
        q = np.stack([np.interp(u, np.linspace(0, 1, 26), rim[:, i]) for i in range(3)], 1)
        w = np.sin(u * TAU * 12) * .012 * v
        r = peak + (q - peak) * (v ** .8)[:, None]
        return r + V(0, 1, 0) * (-.09 * np.sin(v * math.pi) + w)[:, None]
    t.grid(roof, 48, 5, lambda u, v, p: mix("#ffd3e8", "#fff2fa", v), None, "tulle", centre=(-1.2, 1.9, 0))
    def fall(u, v):
        k = np.abs(2 * u - 1)
        z = (2 * u - 1) * (.66 + .02 * np.sin(v * 9))
        return np.stack([-1.375 + .02 * np.sin(u * TAU * 11) + .0 * k, y - (y - .22) * v, z], 1)
    t.grid(fall, 66, 3, lambda u, v, p: shaded("#ffdcee", .85 + .15 * np.sin(u * TAU * 11)), None, "tulle", centre=lambda p: p + V(1, 0, 0))
    little_crown(t, peak - V(0, .03, 0), .085, .13, n=6)
    for z in (-.69, .69):
        bud(t, (-1.28, y - .02, z + .03 * (z > 0)), .07, ROSE, R=face_to(V(.5, 0, 1 if z > 0 else -1)), leaves=GREEN2)
        bowlet(t, (-1.27, y - .11, z + .03 * (z > 0)), .1, "#ffb3d2", face_to(V(.4, 0, 1 if z > 0 else -1)), GOLD, 1.8)
    return t.build()


def blanket():
    t = Toy("blanket")
    xa, xb = -.45, 1.25
    # cross-section from the back edge over the top and down in front
    def section(x, v):
        k = step(1.32, .95, x) * (.72 + .28 * step(1.0, .1, x))
        s = np.interp(v, [0, .1, .78, 1], [0, .0, 1, 1])
        z = -.665 + 1.345 * np.interp(v, [0, .08, .76, .84, 1], [0, .0, .985, 1.02, 1.045])
        flat = .60 + .32 * k * np.exp(-(z / .3) ** 4 * .55 - (z / .42) ** 2 * .55)
        side = np.interp(v, [0, .08], [.17, 0]) + np.interp(v, [.74, .8, 1], [0, .035, .345])
        return z, flat - side
    def quilt(u, v):
        a, b = u * 5, v * 6
        return np.abs(np.sin(math.pi * (a + b)) * np.sin(math.pi * (a - b))) ** .75
    def fn(u, v, lift=0.0):
        x = xa + (xb - xa) * u
        z, y = section(x, v)
        q = (.022 * quilt(u, v) + lift) * np.minimum(1, 6 * np.minimum(u, 1 - u) + .3)
        front = step(.72, .84, v)
        wav = .016 * np.sin(u * TAU * 7) * step(.8, 1, v)
        return np.stack([x, y + q * (1 - front), z + q * front + wav], 1)
    t.grid(fn, 50, 32, lambda u, v, p: shaded("#ffffff", .84 + .16 * quilt(u, v) ** .7), None, "satin", centre=(.4, .3, 0))
    def spot(u, v, lift=.02):
        p, a, b = (fn(V(x), V(y))[0] for x, y in ((u, v), (u + .01, v), (u, v + .01)))
        n = unit(np.cross(b - p, a - p))
        return fn(V(u), V(v), 0.0)[0] + n * .001, face_to(n, (0, 1, 0) if abs(n[1]) < .8 else (0, 0, -1))
    for i in range(1, 10):  # a golden star in the middle of every diamond
        for j in range(1, 12):
            u, v = i / 10, j / 12
            if (i + j) % 2 and u > .14 and v > .22:
                q, R = spot(u, v)
                relief(t, outline("star", 10), q, .036, GOLD, R @ rot(rz=(i * 40) % 72), .014, "metal", inset=.6)
            elif (i + j) % 2 == 0 and u > .14 and v > .22:
                q, R = spot(u, v)
                t.ball(q, .011, PEARL, None, "pearl", seg=5)
    v = np.linspace(0, 1, 30)
    u = np.linspace(0, 1, 40)
    front, foot, head = fn(u, 0 * u + 1), fn(0 * v + 1, v), fn(0 * v, v)
    t.ruffle(front, lambda p: 0 * p + V(0, -1, 0), .07, "#ffffff", waves=30, amp=.012, closed=False, nv=2, per=4)
    t.tube(front + V(0, 0, .004), .009, GOLD, seg=5, mat="metal")
    t.tube(foot, .012, "#fff2d0", seg=5, mat="satin")
    # the sheet turned back at the top, with lace
    t.grid(lambda a, b: fn(a * .11 - .012, b, .012) + V(0, .012, .006), 5, 30, "#fffdf6", None, "satin", centre=(.4, .3, 0))
    e = fn(0 * v + .1, v, .012) + V(.0, .012, .006)
    t.lace(e, lambda p: 0 * p + V(1, 0, 0), .05, closed=False, repeat=26, n=52)
    t.tube(e, .006, GOLD, seg=4, mat="metal")
    t.tube(fn(0 * v, v, .008) + V(0, .006, .003), .016, "#fffdf6", seg=6, mat="satin")
    return t.build()


def cabriole(t, c, h, r, d, mat="metal", color=GOLD):
    """a small curved leg: c = top, d = outward direction"""
    c, d = V(*c), unit(V(*d))
    t.tube(spline([c, c + d * r * .9 - V(0, h * .3, 0), c + d * r * .1 - V(0, h * .75, 0), c + d * r * .8 - V(0, h * .97, 0)], 8), np.linspace(r, r * .5, 8), color, seg=6, mat=mat)
    t.ball(c + d * r * .8 - V(0, h - r * .5, 0), r * .6, color, None, mat, seg=8)


def nightstand():
    t = Toy("nightstand")
    bx(t, (0, .345, 0), (.27, .215, .21), "#fff1f7", .025, "gloss", low="#ffd7e7")
    bx(t, (0, .595, 0), (.31, .025, .25), WHITE, .018, "gloss")
    bx(t, (0, .565, 0), (.29, .012, .23), GOLD, .008, "metal")
    bx(t, (0, .14, 0), (.285, .015, .225), GOLD, .008, "metal")
    for y, h in ((.46, .075), (.265, .095)):
        q = V((-.22, y - h, .21), (.22, y - h, .21), (.22, y + h, .21), (-.22, y + h, .21))
        bx(t, (0, y, .212), (.222, h, .008), "#ffc4dc", .006, "gloss")
        mould(t, q, [(0, 0), (0, .016), (-.014, .02), (-.02, .006)], GOLD, (0, 0, 1), True, "metal")
    t.puffy(outline("heart", 18), (0, .46, .226), .035, ROSE, thick=.5, mat="gloss")
    t.puffy(outline("heart", 18), (0, .265, .226), .035, ROSE, thick=.5, mat="gloss")
    for s in S2:
        bud(t, (s * .14, .265, .222), .035, "#ff9cc6")
        for a in (60, -60):
            leaf(t, (s * .14, .265, .222), .06, GREEN2, rot(rz=a))
        for z in S2:
            cabriole(t, (s * .25, .135, z * .19), .135, .026, (s, 0, z))
    # lace runner on top
    P = V((-.31, .622, .1), (-.31, .622, -.1))
    bx(t, (0, .6215, 0), (.3, .002, .11), "#ffffff", .001, "satin")
    for s in S2:
        t.lace([(-.3, .6235, s * .11), (.3, .6235, s * .11)], lambda p, s=s: 0 * p + V(0, 0, s), .05, closed=False, repeat=12)
    return t.build()


def lamp_bed():
    t = Toy("lampBed")
    lathe(t, [(0, 0), (.095, 0), (.1, .012), (.085, .028), (.04, .045), (.025, .065)], GOLD, seg=18, mat="metal")
    lathe(t, [(.02, .06), (.055, .1), (.068, .14), (.05, .185), (.022, .215)], ["#ff9cc6", "#ffb3d2", "#ffd3e5", "#ffb3d2", "#ff9cc6"], seg=18, smooth=12)
    t.tube([(0, .2, 0), (0, .33, 0)], .01, GOLD, seg=6, mat="metal")
    t.beads(ring_path(.068, .068, 18, (0, .14, 0), "zx"), .0095, .03, PEARL, closed=True, seg=6)
    t.beads(ring_path(.09, .09, 18, (0, .03, 0), "zx"), .007, .03, PEARL, closed=True, seg=6)
    bowlet(t, (0, .195, .035), .045, VIOLET, knot=GOLD)
    n = 28
    def fn(u, v):
        a = u * TAU
        r = (.185 - .095 * v + .012 * np.sin(v * math.pi)) * (1 + .035 * np.sin(a * n))
        return np.stack([np.sin(a) * r, .27 + .23 * v, np.cos(a) * r], 1)
    t.grid(fn, n * 4, 4, lambda u, v, p: mix("#ffd9a6", "#fff3dc", np.sin(v * 3)) * (.86 + .14 * np.sin(u * TAU * n))[:, None], None, "glow", closed=True, centre=lambda p: p * V(0, 1, 0))
    t.grid(lambda u, v: fn(u, v) * V(.97, 1, .97), 28, 1, "#fff6e0", None, "glow", closed=True, centre=lambda p: p * 2 - V(0, .4, 0))
    t.tube(ring_path(.187, .187, 32, (0, .27, 0), "zx"), .007, PINK, seg=5, mat="satin", closed=True)
    t.tube(ring_path(.092, .092, 20, (0, .5, 0), "zx"), .006, PINK, seg=5, mat="satin", closed=True)
    t.beads(ring_path(.187, .187, 32, (0, .255, 0), "zx"), .0075, .032, PEARL, closed=True, seg=5)
    t.ball((0, .52, 0), .017, GOLD, None, "metal", seg=8)
    t.ball((0, .541, 0), .009, PEARL, None, "pearl", seg=6)
    return t.build()


def slipper(t, c, s, color, trim, ry=0.0):
    """a tiny shoe, 0.17 long, toe towards +z"""
    k = len(t.pieces)
    f = lambda p: smax(smin(ell((0, .034, .045), (.031, .034, .052))(p), ell((0, .046, -.045), (.028, .042, .036))(p), .05), -ell((0, .082, -.03), (.022, .045, .055))(p), .006)
    t.shape(lambda p: smax(f(p), .014 - p[:, 1], .004), color, vox=.0105, mat="gloss", near=((0, .04, .01), .11), adapt=.6)
    bx(t, (0, .009, .03), (.024, .006, .055), GOLD, .005, "metal")
    lathe(t, [(.012, 0), (.018, .03)], GOLD, (0, 0, -.052), 6, "metal")
    bowlet(t, (0, .064, .055), .026, trim, face_to(V(0, .8, .6)), GOLD, .5)
    return turn(t, k, rot(ry=ry), c, (s, s, s))


def hatbox(t, c, r, h, color, stripe, ribbon):
    lathe(t, [(0, 0), (r, 0), (r, h * .72)], lambda k, a: np.where((np.floor(a / TAU * 24) % 2 == 0)[:, None], hexc(color), hexc(stripe)), c, 24, "satin", sharp=True)
    lathe(t, [(r * 1.05, h * .7), (r * 1.05, h), (0, h)], color, c, 24, "satin", sharp=True)
    t.tube(ring_path(r * 1.05, r * 1.05, 20, V(*c) + V(0, h * .7, 0), "zx"), .006, GOLD, seg=4, mat="metal", closed=True)
    bowlet(t, V(*c) + V(0, h * .5, r * 1.04), r * .5, ribbon, knot=GOLD, tails=.7)


def wardrobe():
    t = Toy("wardrobe")
    IN, IN2, O = "#8e3a62", "#a34a74", "#fff0f6"
    bx(t, (0, 1.32, -.355), (.83, 1.12, .02), IN, .005, "satin", low="#743050")
    bx(t, (0, .275, 0), (.85, .025, .37), IN2, .008, "satin")
    for s in S2:
        bx(t, (s * .818, 1.33, 0), (.032, 1.13, .37), O, .012, "gloss")
        bx(t, (s * .784, 1.33, -.0), (.003, 1.12, .355), IN2, .001, "satin")
        # carved corner posts in front
        lathe(t, [(.03, .3), (.036, .34), (.026, .4), (.026, 2.3), (.036, 2.36), (.03, 2.4)], WHITE, (s * .825, 0, .372), 8, "gloss")
        a = np.linspace(0, TAU * 5, 36)
        t.tube(np.stack([s * .825 + np.cos(a) * .026, np.linspace(.42, 2.28, 36), .372 + np.sin(a) * .026], 1), .006, GOLD, seg=4, mat="metal")
        for z in S2:
            cabriole(t, (s * .78, .16, z * .31), .16, .04, (s, 0, z))
    bx(t, (0, .205, .0), (.87, .05, .385), O, .015, "gloss")
    bx(t, (0, .245, .0), (.88, .01, .395), GOLD, .006, "metal")
    # top with crown moulding, a pediment and a crown
    bx(t, (0, 2.45, 0), (.85, .035, .375), O, .01, "gloss")
    Q = [(-.85, 2.44, -.37), (-.85, 2.44, .375), (.85, 2.44, .375), (.85, 2.44, -.37)]
    mould(t, Q, [(0, 0), (.015, .01), (.02, .035), (.05, .06), (.06, .085), (.06, .11), (0, .11)], [GOLD, WHITE, WHITE, WHITE, GOLD, WHITE], mat="gloss")
    x = np.linspace(-1, 1, 33)
    ped = np.concatenate([np.stack([x * .86, 0 * x], 1)[[0, -1]], np.stack([x * .86, .02 + .13 * np.exp(-(x / .32) ** 2) + .035 * np.cos(x * 9.4) ** 2], 1)[::-1]])
    slab(t, ped, .05, O, (0, 2.545, .36), mid=(0, .01))
    t.tube(np.stack([x * .86, 2.567 + .13 * np.exp(-(x / .32) ** 2) + .035 * np.cos(x * 9.4) ** 2, 0 * x + .365], 1), .013, GOLD, seg=6, mat="metal")
    relief(t, CROWN, (0, 2.625, .386), .055, GOLD, None, .02, "metal", (0, -.25))
    t.gem((0, 2.61, .406), .016, ROSE, cut="heart")
    for s in S2:
        for i, k in enumerate((.2, .33)):
            bud(t, (s * k, 2.60 - .02 * i, .39), .04 - .006 * i, ROSE if i else "#ff9cc6", leaves=GREEN2)
    bx(t, (0, 2.545, 0), (.9, .006, .42), WHITE, .004, "gloss")
    # the rail
    t.tube([(-.785, 2.1, 0), (.785, 2.1, 0)], .017, GOLD, seg=8, mat="metal")
    for s in S2:
        t.ball((s * .775, 2.1, 0), (.012, .04, .04), GOLD, None, "metal", seg=10)
    # shelf with shoes, hat boxes below
    bx(t, (0, .66, -.02), (.785, .015, .33), "#ffd9e8", .008, "gloss")
    t.lace([(-.78, .655, .314), (.78, .655, .314)], lambda p: 0 * p + V(0, -1, 0), .05, closed=False, repeat=26, n=52)
    for i, (c, b) in enumerate(((ROSE, "#ffe27a"), (VIOLET, "#ffb3d2"), ("#ffcf4d", ROSE))):
        for s in S2:
            slipper(t, (-.5 + i * .5 + s * .062, .675, .11), 1.35, c, b, s * 6)
    hatbox(t, (-.5, .3, 0), .2, .27, "#ffc4dc", "#fff5fa", VIOLET)
    hatbox(t, (.02, .3, .04), .18, .2, "#cdb2fa", "#efe4ff", ROSE)
    hatbox(t, (.52, .3, 0), .2, .28, "#ffe59a", "#fff8e0", PINK)
    return t.build()


def wardrobe_door(s):
    """s = 1: the left door, extends to +x; s = -1: the right one, to -x. Hinge at x = z = 0, bottom at y = 0"""
    t = Toy("wardrobeDoorL" if s > 0 else "wardrobeDoorR")
    w, h = .782, 2.09
    m = s * w / 2
    bx(t, (m, h / 2, 0), (w / 2 - .003, h / 2, .02), "#fff0f6", .008, "gloss")
    top = lambda x: 1.83 + .1 * np.sin(np.clip((x - .1) / (w - .2), 0, 1) * math.pi)
    for y0, y1 in ((.92, None), (.12, .82)):
        a, b = .1, w - .1
        P = [(a, y0), (b, y0)] + ([(b, y1), (a, y1)] if y1 else [(x, float(top(V(x))[0])) for x in np.linspace(b, a, 9)])
        P = np.array(P)
        A = np.array([(s * x, y) for x, y in (P if s > 0 else P[::-1])])
        mid = V(m, (y0 + (y1 or 1.85)) / 2)
        for f in S2:
            q = A if f > 0 else A[::-1]
            mould(t, np.concatenate([q, np.full((len(q), 1), f * .02)], 1), [(0, 0), (0, .012), (-.014, .016), (-.022, .003)], GOLD, (0, 0, f), True, "metal")
        relief(t, (A - mid) * .95, (*mid, .0205), 1, "#ffc8de" if y1 else "#ffd6e6", None, .004, "satin", inset=.98)
        relief(t, (A - mid)[::-1] * V(-.95, .95), (*mid, -.0205), 1, "#ffc8de", rot(ry=180), .004, "satin", inset=.98)
    # a painted bouquet, tied with a ribbon
    c = V(m, 1.38, .026)
    for a in (-55, -28, 0, 28, 55):
        leaf(t, c + V(0, -.05, .002), .27, GREEN2 if a % 28 else GREEN, rot(rz=a), .13)
    for x, y, r, col in ((0, .1, .062, ROSE), (-.085, .03, .05, "#ff9cc6"), (.085, .03, .05, "#c9a2f8")):
        bud(t, c + V(x, y, .004), r, col)
    bowlet(t, c + V(0, -.075, .01), .08, VIOLET, knot=GOLD, tails=1.4)
    relief(t, CROWN, (m, .47, .025), .1, GOLD, None, .012, "metal", (0, -.25))
    for x, y in ((-.107, .058), (0, .092), (.107, .058)):
        t.ball((m + x, .47 + y, .03), .014, PEARL, None, "pearl", seg=6)
    for y in (1.15, ):
        t.puffy(outline("heart", 14), (s * (w - .05), y, .022), .032, ROSE, thick=.6, mat="gloss")
    t.tube([(s * (w - .05), 1.08, .03), (s * (w - .05), 1.0, .03)], .005, GOLD, seg=4, mat="metal")
    tassel(t, (s * (w - .05), 1.02, .03), .1, seg=6)
    return t.build()


def mirror_tall():
    t = Toy("mirrorTall")
    cy, rx, ry = 1.22, .46, .8
    c = V(0, cy, 0)
    a = np.arange(40) / 40 * TAU
    el = np.stack([np.cos(a) * rx, np.sin(a) * ry], 1)
    relief(t, el, c + V(0, 0, .012), 1, "#d6ecfb", mat="gloss")
    slab(t, el * 1.03, .02, "#ffb3d2", c - V(0, 0, .012), mat="satin", bevel=.004)
    t.tube(ring_path(rx + .03, ry + .03, 48, c), .04, GOLD, seg=8, mat="metal", closed=True)
    t.tube(ring_path(rx - .004, ry - .004, 40, c + V(0, 0, .024)), .008, "#fff0c0", seg=5, mat="metal", closed=True)
    t.beads(ring_path(rx + .03, ry + .03, 60, c + V(0, 0, .041)), .011, .085, PEARL, closed=True, seg=5)
    # crown and roses on top, roses at the sides, scrolls
    little_crown(t, (0, cy + ry + .055, 0), .085, .1, n=6)
    for s in S2:
        t.filigree([(0, cy + ry + .09, .01), (s * .13, cy + ry + .1, .01), (s * .26, cy + ry + .02, .01), (s * .33, cy + ry - .08, .01), (s * .28, cy + ry - .05, .01), (s * .25, cy + ry - .02, .01)], .012, n=20, seg=5)
        for x, y, r, col in ((.13, ry + .02, .05, ROSE), (.235, ry - .04, .042, "#ff9cc6")):
            bud(t, (s * x, cy + y, .045), r, col, leaves=GREEN2)
        bud(t, (s * (rx + .03), cy + .0, .045), .045, "#c9a2f8", "#f0e4ff", leaves=GREEN2)
        # stand: a post on each side, with curved feet
        X = s * (rx + .12)
        lathe(t, [(.026, .1), (.032, .14), (.018, .2), (.018, cy - .06), (.032, cy), (.018, cy + .06), (.016, cy + .3), (.028, cy + .34), (0, cy + .39)], GOLD, (X, 0, -.01), 8, "metal")
        t.tube([(X, cy, -.01), (s * (rx + .04), cy, 0)], .014, GOLD, seg=6, mat="metal")
        t.ball((X, cy + .42, -.01), .03, "#ffb3d2", None, "pearl", seg=8)
        for z in S2:
            t.tube(spline([(X, .16, 0), (X, .13, z * .1), (X, .05, z * .2), (X, .022, z * .26)], 8), .02, GOLD, seg=6, mat="metal")
    t.tube(spline([(-rx - .12, .22, -.01), (-.2, .3, -.01), (0, .26, -.01), (.2, .3, -.01), (rx + .12, .22, -.01)], 16), .014, GOLD, seg=6, mat="metal")
    t.jewel((0, cy - ry - .03, .04), .042, ROSE, cut="heart", claws=0)
    return t.build()


def rug():
    t = Toy("rug")
    n, R0 = 20, 1.5
    U = rot(rx=-90)
    a = np.arange(n * 4) / (n * 4) * TAU
    sc = 1.40 + .10 * np.abs(np.sin(a * n / 2)) ** .6
    A = np.stack([np.cos(a) * sc, np.sin(a) * sc], 1)
    relief(t, A, (0, 0, 0), 1, "#ffb6d3", U, .02, "velvet", inset=.985)
    for r, c, y in ((1.36, "#fff3f8", .0215), (1.27, "#d9c0ff", .023), (1.22, "#ffdbe9", .0245), (.62, "#fff3f8", .026), (.57, "#ff9cc6", .0275)):
        relief(t, outline("round", 48), (0, y, 0), r, c, U, mat="velvet")
    for i in range(12):
        b = TAU * i / 12
        d = V(math.cos(b), 0, -math.sin(b))
        q = d * .92 + V(0, .0255, 0)
        for k in (-52, 52):
            leaf(t, q - V(0, .003, 0), .24, GREEN2, U @ rot(rz=math.degrees(b) - 90 + k + 90), .2)
        relief(t, FLOWER, q + V(0, .013, 0), .13 if i % 2 else .16, "#ff8fbc" if i % 2 else "#a678f0", U @ rot(rz=i * 20), .012, "velvet")
        relief(t, outline("round", 8), q + V(0, .026, 0), .045, "#ffe27a", U, mat="velvet")
        relief(t, outline("heart", 14), d * 1.315 + V(0, .0235, 0), .04, ROSE, U @ rot(rz=math.degrees(b) - 90), mat="velvet")
    for i in range(6):
        relief(t, outline("leaf", 10), rot(ry=60 * i) @ V(0, .0285, -.27), .24, "#fff3f8", rot(ry=60 * i) @ U, .012, "velvet", inset=.8)
    relief(t, outline("flower", 25), (0, .034, 0), .17, "#ffd65c", U, .014, "velvet")
    relief(t, "round", (0, .049, 0), .06, "#ffffff", U, mat="velvet")
    return t.build()


def stool():
    t = Toy("stool")
    lathe(t, [(0, .27), (.24, .27), (.255, .29), (.255, .325), (.24, .34)], WHITE, seg=24)
    t.tube(ring_path(.257, .257, 28, (0, .308, 0), "zx"), .011, GOLD, seg=5, mat="metal", closed=True)
    def fn(u, v):
        a, r = u * TAU, .255 * np.sin(v * math.pi / 2) ** .9
        D = np.sqrt(np.abs(np.sin(a * 4 + v * 4) * np.sin(a * 4 - v * 4)))
        return np.stack([np.sin(a) * r, .335 + .1 * pw(np.cos(v * math.pi / 2), .6) + .018 * D * np.sin(v * math.pi), np.cos(a) * r], 1)
    t.grid(fn, 40, 9, lambda u, v, p: shaded("#ff9cc6", .72 + .3 * np.sqrt(np.abs(np.sin(u * TAU * 4 + v * 4) * np.sin(u * TAU * 4 - v * 4)))), None, "satin", closed=True, centre=(0, .3, 0))
    t.ball((0, .437, 0), (.026, .014, .026), GOLD, None, "metal", seg=10)
    t.ruffle(ring_path(.25, .25, 32, (0, .3, 0), "zx"), lambda p: p * V(1, 0, 1) * .5 + V(0, -.14, 0), .09, "#fff3f9", waves=20, amp=.012, nv=1, per=4, tip="#ffc4dc")
    t.lace(ring_path(.262, .262, 32, (0, .295, 0), "zx"), lambda p: 0 * p + V(0, -1, 0), .05, repeat=26)
    for i in range(4):
        a = TAU * (i + .5) / 4
        d = V(math.sin(a), 0, math.cos(a))
        cabriole(t, d * .18 + V(0, .28, 0), .28, .034, d)
    return t.build()


def toybox():
    t = Toy("toybox")
    bx(t, (0, .27, 0), (.45, .2, .27), "#ffc4dc", .025, "gloss", low="#ff9cc6")
    bx(t, (0, .07, 0), (.47, .035, .29), WHITE, .015, "gloss")
    for s in S2:
        for z in S2:
            t.ball((s * .4, .025, z * .22), .035, GOLD, None, "metal", seg=8)
            bx(t, (s * .44, .29, z * .26), (.028, .19, .028), WHITE, .01, "gloss")
    t.tube(V((-.46, .47, .28), (.46, .47, .28), (.46, .47, -.28), (-.46, .47, -.28)), .014, GOLD, seg=5, mat="metal", closed=True)
    # lid leaning open behind, and toys looking out
    k = len(t.pieces)
    def lid(u, v):
        a = (v - .5) * math.pi
        return np.stack([(2 * u - 1) * .47, .1 * np.cos(a), .28 * np.sin(a)], 1)
    t.grid(lid, 2, 10, lambda u, v, p: hexc(LILAC) * (.85 + .15 * np.cos((v - .5) * 3))[:, None], None, "satin", centre=(0, -1, 0))
    bx(t, (0, -.004, 0), (.47, .012, .28), "#fff3f9", .008, "satin")
    for x in (-.4, 0, .4):
        t.tube([(x, .1 * math.cos(a), .28 * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 9)], .01, GOLD, seg=4, mat="metal")
    turn(t, k, rot(rx=-78), (0, .76, -.33))
    relief(t, outline("heart", 20), (0, .29, .27), .1, "#fff3f9", None, .015, "gloss")
    relief(t, CROWN, (0, .285, .285), .055, GOLD, None, .012, "metal", (0, -.25))
    for s in S2:
        relief(t, outline("star", 10), (s * .26, .29, .27), .06, "#ffe27a", rot(rz=s * 12), .015, "gloss")
    t.ball((-.24, .52, .05), .14, "#ff6fae", None, "gloss", seg=16)
    for y in (.52,):
        t.tube(ring_path(.141, .141, 20, (-.24, y, .05), "zx"), .012, "#ffe27a", seg=4, mat="gloss", closed=True)
    f, ear = "#f2d3b0", "#ffb3c8"  # a teddy
    t.ball((.13, .57, .02), (.115, .105, .1), f, None, "velvet", seg=14)
    t.ball((.13, .545, .11), (.05, .038, .035), "#fff0de", None, "velvet", seg=8)
    t.ball((.13, .56, .143), .013, "#6b3f2d", None, "gloss", seg=6)
    for s in S2:
        t.ball((.13 + s * .085, .66, .01), (.042, .042, .025), f, None, "velvet", seg=8)
        t.ball((.13 + s * .085, .66, .03), (.024, .024, .012), ear, None, "velvet", seg=6)
        t.ball((.13 + s * .042, .59, .108), .012, "#3a241c", None, "gloss", seg=6)
        t.ball((.13 + s * .11, .475, .13), (.035, .045, .05), f, None, "velvet", seg=8)
    bowlet(t, (.13, .478, .12), .06, VIOLET, knot=GOLD, tails=0)
    for i, c in enumerate((ROSE, "#7fbdf2", "#ffd65c")):
        lathe(t, [(.06 - .013 * i, 0), (.06 - .013 * i, .035), (0, .036)], c, (.36, .45 + i * .036, .1), 12, sharp=False)
    return t.build()


# ================================================================== the bathroom
def basin():
    t = Toy("basin")
    # a body with a rounded front, seen from the reader's side
    n = 40
    def plan(k, y=0, g=0.0):  # k 0..1 from the left back corner round the front to the right back corner
        a = (k - .5) * math.pi
        e = lambda s, p: np.sign(s) * np.abs(s) ** p
        return np.stack([e(np.sin(a), .5) * (.88 + g), 0 * k + y, -.26 + e(np.cos(a), .42) * (.50 + g)], 1)
    k = np.linspace(0, 1, n + 1)
    pan = lambda u: np.abs(np.sin(u * math.pi * 5)) ** .35
    t.grid(lambda u, v: plan(u, 0, .012 * pan(u) * pw(np.sin(np.clip(v, 0, 1) * math.pi), .3) - .02 * (1 - v)) + V(0, 1, 0) * (.13 + .46 * v)[:, None], 60, 6,
           lambda u, v, p: mix("#ffc6de", "#fff3f8", .35 + .65 * v) * (.8 + .2 * pan(u))[:, None], None, "gloss", centre=(0, .4, -.2))
    bx(t, (0, .36, -.25), (.85, .23, .012), "#ffe3ee", .005, "gloss")
    for y, r in ((.13, .02), (.59, .016)):
        t.tube(plan(k, y, .012), r, GOLD, seg=6, mat="metal")
    # the marble top
    q = lambda y, g: plan(k, y, g)
    P, m = [q(.61, .03), q(.635, .055), q(.655, .05), q(.665, .03)], n + 1
    t._put(np.concatenate(P), [(i * m + j, i * m + j + 1, i * m + m + j + 1, i * m + m + j) for i in range(3) for j in range(n)], "#fff6fa", None, "gloss",
           np.concatenate([unit((p - V(0, p[0][1], -.2)) * V(1, 0, 1) + V(0, h, 0)) for p, h in zip(P, (-.6, 0, .5, 1.5))]))
    top = np.concatenate([P[3], V((0, .665, -.05), )])
    t._put(top, [(i, i + 1, m) for i in range(n)] + [(n, 0, m)], "#fffafc", None, "gloss", np.tile(V(0, 1, 0), (m + 1, 1)))
    # the bowl, let into the top, a scalloped golden rim
    c = V(0, 0, -.03)
    lathe(t, [(.40, .66), (.425, .69), (.432, .712), (.42, .72), (.40, .712), (.36, .70), (.2, .672), (0, .668)], ["#ffd9e8", "#fff3f8", WHITE, WHITE, "#eaf6ff", "#d5ecfb", "#c5e5fa", "#bfe2fa"], c, 36, "gloss", sq=(1, .47))
    lathe(t, [(.385, .7035), (0, .7035)], "#a9dcfa", c, 28, "gloss", sq=(1, .47))
    for r, y in ((.2, .7045), (.29, .7045)):
        t.tube(ring_path(r, r * .47, 28, c + V(.05, y, 0), "xz"), .0025, "#ffffff", seg=4, mat="gloss", closed=True)
    t.beads(ring_path(.436, .436 * .475, 60, c + V(0, .70, 0), "xz"), .0085, .036, GOLD, None, "metal", closed=True, seg=5)
    for i, (x, z, r) in enumerate(((-.27, .03, .028), (-.31, -.02, .02), (-.22, .07, .022), (-.25, -.03, .015), (.24, .08, .02), (.28, .05, .014))):
        t.ball(c + V(x, .708, z), r, "#f4fcff", None, "pearl", seg=8)
    # golden swan: its neck is the tap
    b = V(.62, .665, -.03)
    lathe(t, [(.075, 0), (.07, .015), (.045, .025), (.035, .04)], GOLD, b, 12, "metal")
    neck = spline([b + V(*q) for q in ((0, .03, 0), (.05, .12, 0), (.035, .23, 0), (-.05, .31, 0), (-.15, .33, 0), (-.215, .285, 0))], 20)
    t.tube(neck, np.interp(np.linspace(0, 1, 20), [0, .2, .8, 1], [.034, .026, .021, .025]), GOLD, seg=8, mat="metal")
    t.ball(b + V(-.215, .285, 0), (.043, .034, .032), GOLD, None, "metal", rot(rz=35), seg=10)
    t.tube([b + V(-.235, .27, 0), b + V(-.275, .215, 0)], .013, "#ff9f3d", seg=6, r1=.009, mat="gloss")
    for s in S2:
        t.ball(b + V(-.225, .298, s * .029), .0065, "#3a241c", None, "gloss", seg=5)
        for i in range(3):
            leaf(t, b + V(.01, .035 + .012 * i, s * .035), .15 - .03 * i, "#ffe08a", face_to(V(-.15, .1, s), (.75, .7 + .25 * i, 0)), .25)
        lathe(t, [(.026, 0), (.02, .02), (.014, .05)], GOLD, b + V(-.01, 0, s * .13), 8, "metal")
        t.puffy(FLOWER, b + V(-.01, .062, s * .13), .036, (ROSE, "#6fb7f5")[s > 0], R=rot(rx=-90), thick=.5, mat="gloss")
    little_crown(t, b + V(-.2, .316, 0), .02, .026, stones=(ROSE,), n=5, R=rot(rz=25))
    # shells, pearls and ribbons in front
    fr = lambda x, y, g=0.0: V(x, y, float(np.interp(abs(x), *(lambda Q: (Q[:, 0], Q[:, 2]))(plan(np.linspace(.5, 1, 60), 0, .012 + g)))))
    shell(t, fr(0, .40, .008), .15, "#ff8fc0", n=9)
    for i, (x, r, col) in enumerate(((.36, .085, "#b48cf0"), (.70, .075, "#ff9cc6"))):
        for s in S2:
            shell(t, fr(s * x, .43, .008), r, col, n=7, nu=14, nv=4)
    for s in S2:
        for a, b_, d in ((.0, .36, .10), (.36, .70, .08)):
            t.beads([fr(s * (a + (b_ - a) * u),   .53 - d * math.sin(math.pi * u) * 1.2, .02) for u in np.linspace(0, 1, 12)], .0115, .036, PEARL, seg=5)
    for x in (0, .36, .70, -.36, -.70):
        bowlet(t, fr(x, .545, .012), .055 if x else .075, "#c9a2f8" if x else ROSE, knot=GOLD, tails=.8)
    for x in (-.53, -.18, .18, .53):
        bud(t, fr(x, .24, .004), .038, "#ff9cc6")
        for a in (70, -70):
            leaf(t, fr(x, .24, .004), .065, GREEN2, rot(rz=a))
    for x, z in ((-.76, .1), (.76, .1), (-.3, .215), (.3, .215), (-.76, -.2), (.76, -.2)):
        cabriole(t, (x, .13, z), .13, .036, (x * .6, 0, z))
    # a towel ring's worth of soap: a heart on a small dish
    lathe(t, [(.03, 0), (.075, .02), (.07, .024), (0, .014)], WHITE, (-.62, .666, 0), 14)
    t.puffy(outline("heart", 16), (-.62, .688, 0), .045, "#ff9cc6", R=rot(rx=-90), thick=.55, mat="gloss")
    return t.build()


def mirror_wall():
    t = Toy("mirrorWall")
    rx, ry = .60, .78
    a = np.arange(40) / 40 * TAU
    el = np.stack([np.cos(a) * rx, np.sin(a) * ry], 1)
    slab(t, el * V(1.13, 1.1), .03, "#ffb3d2", (0, 0, .015), bevel=.01)
    relief(t, el * 1.02, (0, 0, .034), 1, "#d6ecfb", mat="gloss")
    t.tube(ring_path(rx + .045, ry + .045, 48, (0, 0, .04)), .042, "#ffd0e3", seg=8, mat="gloss", closed=True)
    for g, r in ((-.0, .012), (.092, .014)):
        t.tube(ring_path(rx + g, ry + g, 48, (0, 0, .045)), r, GOLD, seg=6, mat="metal", closed=True)
    n = 12
    for i in range(n):
        b = TAU * i / n + math.pi / 2
        big = i == 0
        d = unit(V(math.cos(b) / rx, math.sin(b) / ry, 0))
        q = V(math.cos(b) * (rx + .055), math.sin(b) * (ry + .055), .06)
        if big:
            shell(t, q + V(0, .045, .02), .17, "#ff8fc0", n=9)
        else:
            shell(t, q, .085, ("#ffb3d2", "#c9a2f8")[i % 2], face_to(V(0, 0, 1), d), n=5, nu=10, nv=3, feet=0)
        e = b + TAU / n / 2
        t.ball((math.cos(e) * (rx + .045), math.sin(e) * (ry + .045), .083), .022, PEARL, None, "pearl", seg=8)
    for s in S2:
        t.filigree([(s * .16, ry + .10, .04), (s * .27, ry + .11, .04), (s * .36, ry + .01, .04), (s * .29, ry - .0, .055)], .012, n=14, seg=5)
    little_crown(t, (0, ry + .19, .07), .05, .06, n=6)
    bowlet(t, (0, -ry - .06, .085), .13, VIOLET, knot=GOLD, tails=.35)
    return t.build()


def toothbrush():
    t = Toy("toothbrush")
    x = np.linspace(0, .285, 14)
    r = np.interp(x, [0, .02, .08, .13, .19, .235, .285], [.006, .0115, .0095, .0115, .006, .0085, .007])
    t.tube(np.stack([x, .003 * np.sin(x * 22), 0 * x], 1), r, PINK, seg=8, mat="gloss", flat=.72, up=(0, 1, 0))
    for i in range(4):
        for z in (-.0045, .0045):
            bx(t, (.236 + i * .0135, .020, z), (.0052, .0145, .0036), ("#ffffff", "#c9a2f8")[i % 2], .001, "satin", low="#ffe3ee")
    relief(t, CROWN, (.10, .0085, 0), .0095, GOLD, rot(rx=-90), .003, "metal", (0, -.25))
    for d in (.05, .15):
        t.tube(ring_path(.0085, .0112, 8, (d, .003 * math.sin(d * 22), 0), "yz"), .0016, GOLD, seg=4, mat="metal", closed=True)
    return t.build()


def toothmug():
    t = Toy("toothmug")
    lathe(t, [(0, 0), (.045, 0), (.05, .01), (.05, .10), (.054, .112), (.049, .112), (.045, .10), (.044, .02), (0, .018)], ["#ffc4dc", "#ffc4dc", "#ffc4dc", "#fff3f9", WHITE, WHITE, "#ffe3ee", "#ffc4dc", "#ffc4dc"], seg=20)
    t.tube(ring_path(.052, .052, 20, (0, .11, 0), "zx"), .004, GOLD, seg=5, mat="metal", closed=True)
    t.tube(ring_path(.05, .05, 20, (0, .008, 0), "zx"), .004, GOLD, seg=5, mat="metal", closed=True)
    t.tube(spline([(.048, .085, 0), (.085, .085, 0), (.09, .05, 0), (.05, .028, 0)], 12), .0065, GOLD, seg=6, mat="metal")
    t.puffy(outline("heart", 16), (0, .058, .049), .024, ROSE, thick=.35, mat="gloss")
    for x in (-.03, .03):
        t.puffy(outline("star", 10), (x, .066, .0385), .0095, GOLD, R=rot(ry=x * 1200), thick=.4, mat="metal")
    # the tube of toothpaste leans in the mug, cap up
    k = len(t.pieces)
    def fn(u, v):
        a = u * TAU
        w = .026 + .004 * (1 - v)
        d = .019 * v ** .7 + .002
        return np.stack([np.sin(a) * w, .12 * v, np.cos(a) * d], 1)
    t.grid(fn, 16, 6, lambda u, v, p: np.where(((v > .42) & (v < .62))[:, None], hexc("#ff8fc0"), hexc("#dff2ff")), None, "gloss", closed=True, centre=lambda p: p * V(0, 1, 0))
    lathe(t, [(.026, .119), (.010, .13), (.010, .136)], "#dff2ff", seg=12, sq=(1, .8))
    lathe(t, [(.0135, .134), (.012, .162), (0, .163)], VIOLET, seg=10)
    turn(t, k, rot(rz=14, ry=20), (-.004, .022, -.012))
    return t.build()


def towel_rail():
    """0.9 wide, 1.0 high, stands on the floor"""
    t = Toy("towelRail")
    for s in S2:
        lathe(t, [(.018, .05), (.024, .1), (.014, .15), (.014, .86), (.024, .92), (.014, .95)], GOLD, (s * .43, 0, 0), 8, "metal")
        t.ball((s * .43, .98, 0), .032, "#ffb3d2", None, "pearl", seg=10)
        t.tube(spline([(s * .43, .1, 0), (s * .43, .07, .08), (s * .43, .02, .16)], 6), .014, GOLD, seg=6, mat="metal")
        t.tube(spline([(s * .43, .1, 0), (s * .43, .07, -.08), (s * .43, .02, -.16)], 6), .014, GOLD, seg=6, mat="metal")
    for y in (.86, .4):
        t.tube([(-.43, y, 0), (.43, y, 0)], .012, GOLD, seg=6, mat="metal")
    def towel(x0, w, col, tip, y=.86, front=.48, back=.3, emb=None):
        def fn(u, v):
            L = np.array([back, back + .05, back + .05 + front])
            s = v * L[2]
            wob = .008 * np.sin(u * 9 + 1) * np.clip(np.abs(v - .42) * 3, 0, 1)
            yy = np.where(s < L[0], y - (L[0] - s), np.where(s < L[1], y + .014 * np.sin((s - L[0]) / .05 * math.pi) + .003, y - (s - L[1])))
            zz = np.interp(s, [0, L[0], L[1], L[2]], [-.024, -.018, .018, .03])
            return np.stack([x0 + (u - .5) * w * (1 + .02 * np.cos(v * 6)), yy, zz + wob], 1)
        t.grid(fn, 11, 14, lambda u, v, p: np.where(((v > .84) & (v < .93))[:, None], hexc(tip), hexc(col)) * (.92 + .08 * np.sin(u * 9 + 1))[:, None], None, "velvet", centre=lambda p: np.stack([p[:, 0], p[:, 1], 0 * p[:, 2]], 1) - V(0, .03, 0))
        e = fn(np.linspace(0, 1, 12), np.ones(12, dtype=F))
        t.lace(e, lambda p: 0 * p + V(0, -1, 0), .045, closed=False, repeat=8)
        if emb is not None:
            relief(t, emb, (x0, y - front * .55, .036), .055, GOLD, None, .008, "metal", (0, -.25) if emb is CROWN else (0, 0))
    towel(-.2, .34, "#ffc4dc", "#ffffff", emb=CROWN)
    towel(.21, .3, "#fff7fb", "#c9a2f8", front=.36, emb=outline("heart", 18))
    return t.build()


def duck():
    t = Toy("duck")
    Y, Y2 = "#ffd33d", "#ffe680"
    f = lambda p: smin(smin(ell((0, .06, -.005), (.075, .058, .092))(p), ell((0, .145, .035), (.052, .05, .05))(p), .035), cap((0, .085, -.075), (0, .115, -.105), .026, .008)(p), .03)
    t.shape(lambda p: smax(f(p), .004 - p[:, 1], .01), Y, vox=.0135, mat="gloss", near=((0, .1, 0), .15), adapt=.5, paint=[(Y2, lambda p: step(.1, .02, p[:, 1]) * .5)])
    for s in S2:
        t.ball((s * .068, .072, -.012), (.018, .032, .05), Y2, None, "gloss", rot(rx=-18, ry=s * 8), seg=10)
        t.ball((s * .024, .158, .076), (.0085, .0115, .006), "#35231c", None, "gloss", rot(ry=s * 20), seg=8)
        t.ball((s * .0215, .163, .0815), .0032, "#ffffff", None, "glow", seg=5)
        t.ball((s * .037, .138, .068), (.009, .007, .004), "#ff9fb0", None, "satin", rot(ry=s * 30), seg=6)
    t.ball((0, .143, .088), (.022, .007, .022), "#ff8a2b", None, "gloss", rot(rx=-14), seg=10)
    t.ball((0, .134, .083), (.017, .006, .017), "#f0741a", None, "gloss", rot(rx=12), seg=8)
    little_crown(t, (0, .188, .032), .026, .028, n=6, R=rot(rx=6))
    bowlet(t, (0, .10, .074), .034, ROSE, face_to(V(0, .15, 1)), GOLD, .5)
    return t.build()


def bathmat():
    """1.3 x 0.8, lies on the floor"""
    t = Toy("bathmat")
    a = np.arange(48) / 48 * TAU
    e = lambda s, p: np.sign(s) * np.abs(s) ** p
    A = np.stack([e(np.cos(a), .55) * .62, e(np.sin(a), .55) * .37], 1)
    U = rot(rx=-90)
    relief(t, A, (0, 0, 0), 1, "#fff3f9", U, .022, "velvet", inset=.96)
    relief(t, A * V(.86, .78), (0, .0235, 0), 1, "#bfe2fb", U, mat="velvet")
    relief(t, A * V(.82, .72), (0, .025, 0), 1, "#ffd6e6", U, mat="velvet")
    t.lace(np.stack([A[:, 0], 0 * a + .008, -A[:, 1]], 1), lambda p: p * V(1, 0, 1), .05, repeat=36)
    relief(t, outline("heart", 28), (0, .026, 0), .19, "#ff9cc6", U, .012, "velvet")
    relief(t, CROWN, (0, .039, -.015), .09, "#ffe27a", U, .008, "velvet", (0, -.25))
    for s in S2:
        relief(t, outline("flower", 25), (s * .36, .026, 0), .085, "#c9a2f8", U, .012, "velvet")
        relief(t, outline("round", 10), (s * .36, .039, 0), .028, "#ffe27a", U, mat="velvet")
    return t.build()


# ================================================================== the living room
def armchair():
    t = Toy("armchair")
    C, D = "#ff9cc6", "#f783b4"
    # base and arms: rounded boxes blended softly
    for s in S2:
        x = s * .62
        def arm(u, v, x=x, s=s):  # an oval roll on top of an upright side, front to back
            a = u * TAU
            r = .115 + .012 * np.sin(v * math.pi)
            return np.stack([x + s * .02 + np.sin(a) * r * 1.05, .74 + np.cos(a) * r, -.36 + .78 * v], 1)
        t.grid(arm, 20, 6, lambda u, v, p: shaded(C, .86 + .14 * np.clip(np.cos(u * TAU), -1, 1)), None, "satin", closed=True, centre=lambda p, x=x: p * V(0, 0, 1) + V(x, .74, 0))
        bx(t, (x + s * .01, .43, .02), (.10, .27, .385), D, .05, "satin", low="#e56fa3")
        q = V(x + s * .02, .74, .42)
        t.puffy(outline("round", 18), q, .122, C, thick=.28)
        t.tube(ring_path(.122, .116, 22, q), .011, GOLD, seg=6, mat="metal", closed=True)
        bud(t, q + V(0, 0, .03), .058, ROSE, leaves=GREEN2)
        for y in np.linspace(.24, .57, 6):
            t.ball((x + s * .01, y, .407), .011, GOLD, None, "metal", seg=5)
        # lace antimacassar over the arm
        aa = np.linspace(-1.25, 1.25, 9)
        def lay(u, v, x=x, s=s):
            a = (u - .5) * 2.7
            return np.stack([x + s * .02 + np.sin(a) * .137, .74 + np.cos(a) * .131, .02 + .28 * v], 1)
        t.grid(lay, 10, 3, "#fffdfb", None, "satin", centre=(x, .6, .15))
        for v, d in ((0, -1), (1, 1)):
            t.lace(lay(np.linspace(0, 1, 12), 0 * np.linspace(0, 1, 12) + v), lambda p, d=d: 0 * p + V(0, 0, d), .05, closed=False, repeat=7)
        for u, d in ((0, -1), (1, 1)):
            t.lace(lay(0 * np.linspace(0, 1, 6) + u, np.linspace(0, 1, 6)), lambda p: 0 * p + V(0, -1, 0), .045, closed=False, repeat=5)
    bx(t, (0, .29, .02), (.53, .09, .38), D, .03, "satin", low="#e56fa3")
    pillow(t, (0, .435, .035), (.52, .095, .40), "#ffaacd", trim=GOLD, n=16)
    # frill under the seat
    path = np.concatenate([np.linspace(a, b, 8, endpoint=False) for a, b in zip(V((-.73, .24, .41), (.73, .24, .41), (.73, .24, -.38)), V((.73, .24, .41), (.73, .24, -.38), (-.73, .24, -.38)))] + [V((-.73, .24, -.38), (-.73, .24, .41))])
    t.ruffle(path, lambda p: 0 * p + V(0, -1, 0), .11, "#ffd6e6", waves=46, amp=.013, closed=False, nv=1, per=4, tip="#ffffff")
    t.tube(path[:9], .011, GOLD, seg=5, mat="metal")
    # the back: buttoned, rounded like a heart, with a golden frame and a crown
    top = lambda x: 1.32 + .12 * np.exp(-(x / .2) ** 2) + .075 * np.exp(-((np.abs(x) - .40) / .16) ** 2) - .10 * np.clip((np.abs(x) - .5) / .17, 0, 1) ** 2
    lean = lambda y: -.33 - .13 * (y - .5)
    tufted(t, lambda x, y, h: np.stack([x, y, lean(y) + h], 1), .64, .46, lambda x: top(x) - .02, C, 40, 30, .27, .27, .10, .045, PEARL, .016, bmat="pearl")
    t.grid(lambda u, v: np.stack([(2 * u - 1) * .65, .25 + (top((2 * u - 1) * .65) - .25) * v, lean(.25 + (top((2 * u - 1) * .65) - .25) * v) - .07], 1), 20, 3, D, None, "satin", centre=lambda p: p + V(0, 0, 1))
    x = np.linspace(-.65, .65, 34)
    y = top(x)
    rim = np.concatenate([[(-.66, .7, lean(.7))], np.stack([x, y, lean(y)], 1), [(.66, .7, lean(.7))]])
    t.tube(rim, .042, GOLD, seg=8, mat="metal", flat=1.3, up=(0, .1, 1))
    t.beads(rim[2:-2] + V(0, 0, .055), .010, .055, PEARL, seg=5)
    z = lean(1.44)
    little_crown(t, (0, 1.475, z), .085, .10)
    t.jewel((0, 1.41, z + .06), .045, ROSE, cut="heart", claws=0)
    for s in S2:
        bud(t, (s * .13, 1.40, z + .06), .045, "#c9a2f8", "#f0e4ff", leaves=GREEN2)
    # lace over the top of the back
    e = np.linspace(-.24, .24, 12)
    def anti(u, v):
        x = (u - .5) * .44
        y = 1.335 - (.10 + .09 * np.sin(np.clip(u, 0, 1) * math.pi)) * v
        return np.stack([x, y, lean(y) + .152 + 0 * u], 1)
    t.grid(anti, 10, 2, "#fffdfb", None, "satin", centre=lambda p: p - V(0, 0, 1))
    u = np.linspace(0, 1, 12)
    t.lace(anti(u, 0 * u + 1), lambda p: 0 * p + V(0, -1, 0), .07, closed=False, repeat=7)
    t.lace(anti(u, 0 * u), lambda p: 0 * p + V(0, 1, 0), .04, closed=False, repeat=10)
    for q, d in ((0, -1), (1, 1)):
        t.lace(anti(0 * u + q, u), lambda p, d=d: 0 * p + V(d, 0, 0), .05, closed=False, repeat=5)
    relief(t, outline("heart", 16), (0, 1.245, lean(1.245) + .154), .042, "#ff8fc0", rot(rx=-7), .006)
    for s in S2:
        bud(t, (s * .1, 1.265, lean(1.265) + .154), .024, "#c9a2f8", "#f0e4ff", leaves=GREEN2)
        for zz in (.36, -.33):
            cabriole(t, (s * .6, .22, zz), .22, .05, (s, 0, 1 if zz > 0 else -1))
    return t.build()


def bookcase():
    t = Toy("bookcase")
    W, IN = "#fff3f8", "#f3b5cf"
    bx(t, (0, 1.37, -.185), (.96, 1.17, .012), IN, .004, "satin")
    for s in S2:
        bx(t, (s * .965, 1.36, 0), (.035, 1.18, .2), W, .012, "gloss")
        lathe(t, [(.03, .2), (.036, .24), (.024, .3), (.024, 2.36), (.036, 2.42), (.03, 2.46)], WHITE, (s * .965, 0, .195), 8)
        for y in (.34, .92, 1.62, 2.3):
            t.ball((s * .965, y, .195), (.034, .016, .034), GOLD, None, "metal", seg=8)
        for z in S2:
            cabriole(t, (s * .9, .12, z * .14), .12, .036, (s, 0, z))
    bx(t, (0, .17, 0), (1.0, .055, .2), W, .015, "gloss")
    bx(t, (0, .222, 0), (1.005, .008, .205), GOLD, .005, "metal")
    for i, x in enumerate(np.linspace(-.7, .7, 5)):
        relief(t, outline("heart", 14) if i % 2 else FLOWER, (x, .17, .2), .032, GOLD, None, .012, "metal")
    shelves = [.23, .97, 1.68]
    for y in shelves[1:]:
        bx(t, (0, y - .016, .0), (.93, .016, .185), W, .008, "gloss")
        t.lace([(-.93, y - .02, .188), (.93, y - .02, .188)], lambda p: 0 * p + V(0, -1, 0), .045, closed=False, repeat=30)
    bx(t, (0, 2.49, 0), (1.0, .035, .2), W, .012, "gloss")
    mould(t, [(-1.0, 2.5, -.2), (-1.0, 2.5, .2), (1.0, 2.5, .2), (1.0, 2.5, -.2)], [(0, 0), (.012, .01), (.02, .03), (.04, .05), (.045, .08), (0, .08)], [GOLD, WHITE, WHITE, WHITE, WHITE], mat="gloss")
    x = np.linspace(-1, 1, 25)
    yy = .02 + .10 * np.exp(-(x / .3) ** 2) + .03 * np.cos(x * 9.4) ** 2
    slab(t, np.concatenate([V((-1, 0), (1, 0)), np.stack([x, yy], 1)[::-1]]), .04, W, (0, 2.57, .19), mid=(0, .01))
    t.tube(np.stack([x, 2.57 + yy, 0 * x + .195], 1), .012, GOLD, seg=5, mat="metal")
    relief(t, CROWN, (0, 2.635, .212), .05, GOLD, None, .016, "metal", (0, -.25))
    for s in S2:
        bud(t, (s * .13, 2.61, .215), .04, ROSE, leaves=GREEN2)
    bx(t, (0, 2.575, 0), (1.03, .006, .225), W, .004, "gloss")
    # the books
    rnd = np.random.default_rng(12)
    cols = ["#ff7fb0", "#a678f0", "#ffd15c", "#7cc7f2", "#8ed39a", "#ff9f7a", "#f5e6ff", "#d9548f", "#6f8fe8", "#ffb8d4", "#5fbfb8"]
    def book(x, y, w, h, d, c, lean=0.0, flat=False):
        k = len(t.pieces)
        bx(t, (w / 2, h / 2, 0), (w / 2, h / 2, d), c, .006, "satin")
        g = GOLD if c not in ("#ffd15c",) else "#c95a92"
        z = d + .0015
        for yy in (.14, .86):
            relief(t, V((-1, -1), (1, -1), (1, 1), (-1, 1)) * V(w * .46, .007), (w / 2, h * yy, z), 1, g, mat="metal" if g == GOLD else "satin")
        q = rnd.integers(0, 4)
        A = [outline("heart", 10), outline("star", 10), V((0, -1.3), (.7, 0), (0, 1.3), (-.7, 0)), CROWN][q]
        relief(t, A, (w / 2, h * .5, z), min(w * .32, .024), g, mat="metal" if g == GOLD else "satin")
        turn(t, k, rot(rz=lean), (x, y, .02))
    def row(x, x1, y, hmax, last=True):
        i = rnd.integers(0, 11)
        while True:
            w = rnd.uniform(.038, .08)
            if x + w > x1:
                break
            book(x, y, w, hmax * rnd.uniform(.72, 1.0), rnd.uniform(.115, .14), cols[i % 11])
            x += w + .003
            i += rnd.integers(1, 5)
        return x
    y = shelves[2]
    row(-.92, -.36, y, .62)
    row(.36, .92, y, .60)
    y = shelves[1]
    e = row(-.92, -.52, y, .52)
    book(e + .012, y, .055, .46, .125, "#7cc7f2", -8)
    row(-.08, .40, y, .54)
    y = shelves[0]
    row(-.45, .32, y, .58)
    for i, (w, c) in enumerate(((.3, "#a678f0"), (.27, "#ffb8d4"), (.28, "#8ed39a"), (.23, "#ffd15c"))):
        bx(t, (.68, y + .03 + i * .058, .02), (w / 2 + .03, .0275, .13), c, .006, "satin")
        bx(t, (.68, y + .03 + i * .058, .022), (w / 2 + .024, .020, .1305), "#fffaf0", .004, "satin")
    # a globe on the top shelf
    c = V(0, shelves[2], .02)
    lathe(t, [(.09, 0), (.095, .015), (.03, .035), (.014, .07), (.014, .10)], GOLD, c, 12, "metal")
    lathe(t, [(.0, -.145), (.08, -.121), (.127, -.07), (.145, 0), (.127, .07), (.08, .121), (0, .145)], lambda k, a: np.where(((np.sin(a * 2 + 1) + np.cos(a * 3 + k * 7) * .8 + np.sin(k * 9)) > .35)[:, None], hexc("#8ed98f"), hexc("#7cc7f2")), c + V(0, .26, 0), 24, "gloss", smooth=13, R=rot(rz=-20))
    aa = np.linspace(-1.9, 1.9, 18)
    t.tube(np.stack([-np.cos(aa) * .168 * -1, .26 + np.sin(aa) * .168, 0 * aa], 1) @ rot(rz=-20).T * 1 + c * V(1, 1, 1) + V(0, 0, 0) - V(0, 0, 0), .007, GOLD, seg=5, mat="metal")
    # a music box with a dancer, middle shelf
    c = V(-.27, shelves[1], .02)
    lathe(t, [(.0, 0), (.115, 0), (.12, .015), (.105, .03), (.105, .09), (.12, .105), (.12, .12), (0, .121)], ["#ffb3d2", GOLD, GOLD, "#ffb3d2", "#ffb3d2", GOLD, WHITE, WHITE], c, 20)
    for i in range(8):
        a = TAU * i / 8
        d = V(math.sin(a), 0, math.cos(a))
        relief(t, outline("heart", 10), c + d * .106 + V(0, .06, 0), .02, ROSE, face_to(d), .006, "gloss")
    lathe(t, [(.055, .21), (.075, .19), (.012, .235), (.018, .27), (.012, .292)], ["#ffffff", "#ffd3e6", "#ff8fc0", "#ff8fc0", "#ffd9c2"], c, 12, "satin")
    t.tube([c + V(0, .12, 0), c + V(0, .21, 0)], .006, "#ffd9c2", seg=4)
    t.ball(c + V(0, .315, 0), .024, "#ffd9c2", None, "skin", seg=8)
    t.ball(c + V(0, .333, -.004), (.021, .016, .022), "#6f4226", None, "hair", seg=8)
    for s in S2:
        t.tube(spline([c + V(s * .012, .275, 0), c + V(s * .05, .31, 0), c + V(s * .015, .37, 0)], 6), .005, "#ffd9c2", seg=4)
    # a plush rabbit
    c, f = V(.66, shelves[1], .03), "#fff0f6"
    t.ball(c + V(0, .11, 0), (.095, .115, .08), f, None, "velvet", seg=12)
    t.ball(c + V(0, .275, .01), (.085, .078, .072), f, None, "velvet", seg=12)
    for s in S2:
        t.ball(c + V(s * .045, .40, 0), (.026, .085, .016), f, None, "velvet", rot(rz=-s * 10), seg=8)
        t.ball(c + V(s * .046, .40, .013), (.014, .062, .008), "#ffb3cc", None, "velvet", rot(rz=-s * 10), seg=6)
        t.ball(c + V(s * .032, .288, .074), .0105, "#4a2f3a", None, "gloss", seg=6)
        t.ball(c + V(s * .055, .035, .075), (.032, .03, .045), f, None, "velvet", seg=8)
        t.ball(c + V(s * .085, .14, .035), (.024, .05, .026), f, None, "velvet", rot(rz=s * 25), seg=6)
    t.ball(c + V(0, .262, .083), (.012, .008, .007), "#ff8fb4", None, "satin", seg=6)
    bowlet(t, c + V(0, .20, .072), .055, VIOLET, knot=GOLD)
    # a jar of flowers, bottom shelf
    c = V(-.68, shelves[0], .03)
    lathe(t, [(0, 0), (.06, 0), (.10, .06), (.09, .13), (.05, .18), (.065, .21), (.05, .205)], ["#cdb2fa"] * 3 + ["#e6d6ff"] * 2 + [GOLD, GOLD], c, 16, smooth=12)
    for i, (a, b) in enumerate(((-.09, .31), (0, .37), (.09, .32), (.03, .28))):
        t.tube([c + V(0, .18, 0), c + V(a, b, 0)], .005, GREEN, seg=4)
        bud(t, c + V(a, b, .01), .05, (ROSE, "#ffd15c", "#ff9cc6", "#ffffff")[i], R=face_to(V(a * 3, .5, 1)), leaves=GREEN if i < 3 else None)
    return t.build()


BOOKW, BOOKD = .31, .20
page_y = lambda x: .014 + .026 * pw(np.sin(np.clip(np.abs(x) / .30, 0, 1) ** .55 * math.pi), .8) * (1 - .25 * np.abs(x) / .3)


def on_page(t, x0, x1, z0, z1, color, nx=2, lift=.0008, f=page_y, mat="skin"):
    t.grid(lambda u, v: np.stack([x0 + (x1 - x0) * u, f(x0 + (x1 - x0) * u) + lift, z0 + (z1 - z0) * v], 1), nx, 1, color, None, mat, centre=lambda p: p - V(0, 1, 0))


def picture_on(t, A, c, r, color, f=page_y, lift=.0014, n=3):
    """a flat shape laid on a curved page; +y of the outline = away from the reader"""
    A = (outline(A) if isinstance(A, str) else np.asarray(A, dtype=F)) * r
    P = np.concatenate([A * .001, A * .5, A]) + V(*c)
    m = len(A)
    q = np.stack([P[:, 0], f(P[:, 0]) + lift, P[:, 1]], 1)
    q[:, 2] = c[1] - (P[:, 1] - c[1])
    fs = [(i * m + j, i * m + (j + 1) % m, i * m + m + (j + 1) % m, i * m + m + j) for i in (1,) for j in range(m)] + [(0, m + j, m + (j + 1) % m) for j in range(m)]
    return t._put(q, fs, color, None, "skin", np.tile(V(0, 1, 0), (len(q), 1)))


def castle_on(t, x, z, k, f, lift=.0012):
    """a little castle in a book: x, z = middle of its foot, k = scale"""
    sq = lambda w, h: V((-w, 0), (w, 0), (w, h), (-w, h))
    for i, (dx, w, h, c) in enumerate(((0, .05, .05, "#f3dcff"), (-.05, .017, .085, "#ffc4dc"), (.05, .017, .085, "#ffc4dc"), (0, .02, .1, "#ffd6e6"))):
        picture_on(t, sq(w, h) * k, (x + dx * k, z), 1, c, f, lift + i * .0002)
        if i:
            picture_on(t, V((-w * 1.4, h), (w * 1.4, h), (0, h + .045)) * k, (x + dx * k, z), 1, "#a678f0" if i < 3 else ROSE, f, lift + .0009)
    picture_on(t, V((-.011, 0), (.011, 0), (.011, .02), (0, .03), (-.011, .02)) * k, (x, z), 1, "#9a5b3a", f, lift + .0012)


def book_open():
    t = Toy("bookOpen")
    for s in S2:
        bx(t, (s * .156, .0035, 0), (.154, .0035, BOOKD), "#ff6fae", .003, "gloss")
        for x in S2:
            relief(t, V((-1, -1), (1, -1), (1, 1), (-1, 1)), (s * .156 + x * .145, .0075, 0), .001, GOLD, rot(rx=-90))
        f = lambda u, v, s=s: np.stack([s * .298 * u, page_y(.298 * u), (v * 2 - 1) * (BOOKD - .01)], 1)
        t.grid(f, 14, 1, lambda u, v, p: shaded("#fffaf0", .80 + .2 * step(0, .16, u)), None, "skin", centre=lambda p: p - V(0, 1, 0))
        # the edges of the pages
        for v in (0, 1):
            t.grid(lambda u, w, s=s, v=v: np.stack([s * .298 * u, .006 + (page_y(.298 * u) - .006) * w, 0 * u + (v * 2 - 1) * (BOOKD - .01)], 1), 14, 1, "#f1dfc4", None, "skin", centre=(s * .1, .01, 0))
        t.grid(lambda u, w, s=s: np.stack([0 * u + s * .298, .006 + (page_y(V(.298)) - .006) * w, (u * 2 - 1) * (BOOKD - .01)], 1), 2, 1, "#f1dfc4", None, "skin", centre=(0, 0, 0))
    # left: a big picture; right: a smaller one and lines to read
    on_page(t, -.275, -.035, -.165, .06, "#cdeaff", 8)
    on_page(t, -.275, -.035, .0, .06, "#a9e09a", 8, .0011)
    castle_on(t, -.155, .02, 1.25, page_y, .0016)
    picture_on(t, outline("round", 12), (-.075, -.13), .022, "#ffd65c")
    for x, z in ((-.245, .04), (-.09, .045), (-.215, .05)):
        picture_on(t, FLOWER, (x, z), .012, "#ff7fb0", lift=.003)
    for i, w in enumerate((.22, .19)):
        on_page(t, -.265, -.265 + w, .09 + i * .035, .1 + i * .035, "#8a7690", 6)
    on_page(t, .04, .27, -.165, -.02, "#ffe3ee", 8)
    picture_on(t, "heart", (.155, -.085), .05, "#ff6fae")
    picture_on(t, CROWN, (.155, -.088), .028, "#ffcf3d", lift=.002)
    for s in S2:
        picture_on(t, outline("star", 10), (.155 + s * .085, -.10), .018, "#a678f0")
    for i, w in enumerate((.21, .23, .2, .22, .13)):
        on_page(t, .045, .045 + w, .012 + i * .034, .022 + i * .034, "#8a7690", 6)
    # a ribbon to mark the page
    on_page(t, -.004, .006, -.195, .19, VIOLET, 1, .003, lambda x: 0 * x + page_y(V(0))[0])
    t.puffy(outline("heart", 12), (.002, .016, .212), .014, ROSE, R=rot(rx=-90), thick=.3)
    return t.build()


def book_page():
    t = Toy("bookPage")
    f = lambda x: .012 * pw(np.sin(np.clip(x / .29, 0, 1) * math.pi), .9)
    z = BOOKD - .012
    t.grid(lambda u, v: np.stack([.29 * u, f(.29 * u), (2 * v - 1) * z], 1), 8, 1, "#fffaf0", None, "satin", centre=lambda p: p - V(0, 1, 0))
    k = len(t.pieces)
    on_page(t, .035, .265, -.16, -.03, "#e3d2ff", 5, f=f)
    picture_on(t, FLOWER, (.15, -.095), .045, "#ff7fb0", f)
    picture_on(t, outline("round", 8), (.15, -.095), .016, "#ffd65c", f, .002)
    for i, w in enumerate((.21, .23, .16)):
        on_page(t, .04, .04 + w, .005 + i * .045, .017 + i * .045, "#8a7690", 5, f=f)
    # the other side
    for x0, x1, z0, z1, c in ((.03, .265, -.16, .05, "#d3ecff"), (.03, .24, .085, .097, "#8a7690"), (.03, .20, .125, .137, "#8a7690")):
        t.grid(lambda u, v: np.stack([x0 + (x1 - x0) * u, f(x0 + (x1 - x0) * u) - .0012, z0 + (z1 - z0) * v], 1), 5, 1, c, None, "skin", centre=lambda p: p + V(0, 1, 0))
    A = outline("heart", 14) * .05
    P = np.concatenate([A, V((0, 0), )]) * V(1, -1) + V(.148, -.055)
    t._put(np.stack([P[:, 0], f(P[:, 0]) - .0022, P[:, 1]], 1), [(i, (i + 1) % 14, 14) for i in range(14)], ROSE, None, "skin", np.tile(V(0, -1, 0), (15, 1)))
    return t.build()


def book_story():
    """0.3 wide, 0.4 deep, 0.05 thick, lying, its cover up"""
    t = Toy("bookStory")
    for y in (.004, .046):
        bx(t, (0, y, 0), (.15, .004, .2), "#ff6fae", .003, "gloss")
    bx(t, (.004, .025, 0), (.141, .018, .19), "#fff6e4", .003)
    a = np.linspace(-math.pi / 2, math.pi / 2, 8)
    t.grid(lambda u, v: np.stack([-.148 - .012 * np.cos((v - .5) * math.pi), .025 + .025 * np.sin((v - .5) * math.pi), (2 * u - 1) * .2], 1), 2, 6, "#ff6fae", None, "gloss", centre=(0, .025, 0))
    U = rot(rx=-90)
    q = V((-.125, .0503, .175), (.13, .0503, .175), (.13, .0503, -.175), (-.125, .0503, -.175))
    t.tube(q, .0025, GOLD, seg=4, mat="metal", closed=True)
    t.puffy(outline("star", 10), (.002, .05, -.02), .075, GOLD, R=U, thick=.16, mat="metal")
    t.gem((.002, .061, -.02), .02, ROSE, R=U)
    relief(t, CROWN, (.002, .0505, .12), .03, GOLD, U, .004, "metal", (0, -.25))
    for x in S2:
        for z in S2:
            bx(t, (.0 + x * .135, .025, z * .186), (.017, .026, .016), GOLD, .003, "metal")
        relief(t, FLOWER, (.002 + x * .085, .0505, -.13), .018, "#ffffff", U, .003)
        relief(t, outline("heart", 14), (.002 + x * .085, .0505, .075), .016, "#ffffff", U, .003)
    t.tube([(.05, .02, .19), (.055, .012, .23)], .006, VIOLET, seg=4, mat="satin")
    return t.build()


def fireplace():
    t = Toy("fireplace")
    M, M2 = "#fffafb", "#f3e6f0"
    # inside: dark bricks
    Pn = Polys()
    rnd = np.random.default_rng(4)
    def bricks(o, ax, w, h):
        o, ax = V(*o), V(*ax)
        n = np.cross(ax, V(0, 1, 0))
        for j in range(int(h / .085) + 1):
            x = -.1 * (j % 2)
            while x < w:
                a, b = max(x, 0) + .004, min(x + .2, w) - .004
                y0, y1 = j * .085 + .004, min((j + 1) * .085, h) - .004
                if b > a and y1 > y0:
                    Pn.add(np.array([o + ax * a + V(0, y0, 0), o + ax * b + V(0, y0, 0), o + ax * b + V(0, y1, 0), o + ax * a + V(0, y1, 0)]), n, mix("#7a4a52", "#96606a", rnd.uniform()) * (.75 + .25 * (j < 6)))
                x += .2
    bricks((-.44, .1, -.2), (1, 0, 0), .88, .92)
    bricks((-.44, .1, .16), (0, 0, -1), .36, .92)
    bricks((.44, .1, -.2), (0, 0, 1), .36, .92)
    Pn.put(t, "skin")
    bx(t, (0, .56, -.225), (.46, .48, .015), "#4a2c34", .004)
    bx(t, (0, .115, -.02), (.45, .015, .2), "#5e3a42", .005)
    # marble: plinth, sides, lintel, mantel
    bx(t, (0, .05, .04), (.85, .05, .30), M, .015, "gloss", low=M2)
    bx(t, (0, .105, .04), (.853, .006, .303), GOLD, .004, "metal")
    for s in S2:
        x = s * .64
        bx(t, (x, .65, -.03), (.19, .55, .21), M, .015, "gloss", low=M2)
        bx(t, (x, .18, -.01), (.2, .07, .225), M, .015, "gloss")
        bx(t, (x, 1.13, -.01), (.2, .06, .225), M, .015, "gloss")
        for y in (.255, 1.065):
            bx(t, (x, y, -.01), (.195, .008, .218), GOLD, .005, "metal")
        lathe(t, [(.055, .26), (.045, .30), (.042, .66), (.045, 1.0), (.06, 1.06)], M, (x, 0, .20), 12, "gloss")
        a = np.linspace(0, TAU * 3, 34)
        t.tube(np.stack([x + np.sin(a) * .049, np.linspace(.32, .98, 34), .20 + np.cos(a) * .049], 1), .008, GREEN, seg=4, mat="satin")
        for i in range(9):
            b = TAU * 3 * (i + .4) / 9
            if math.cos(b) > -.2:
                d = V(math.sin(b), 0, math.cos(b))
                bud(t, V(x, .32 + .66 * (i + .4) / 9, .20) + d * .05, .028, (ROSE, "#ffc4dc")[i % 2], R=face_to(d))
                leaf(t, V(x, .33 + .66 * (i + .4) / 9, .20) + d * .05, .06, GREEN2, face_to(d) @ rot(rz=50))
    bx(t, (0, 1.12, -.03), (.46, .13, .21), M, .012, "gloss")
    # round-topped edge of the opening in gold
    e = [(-.45, .11, .185), (-.45, .86, .185)] + [(-.45 * math.cos(a), .86 + .13 * math.sin(a), .185) for a in np.linspace(.2, math.pi - .2, 10)] + [(.45, .86, .185), (.45, .11, .185)]
    A = np.array([(p[0], p[1]) for p in e[1:-1]])
    F_ = np.concatenate([A, V((.45, 1.0), (-.45, 1.0))])
    for i in range(len(A) - 1):
        q = V((*A[i], .184), (*A[i + 1], .184), (A[i + 1][0], 1.0, .184), (A[i][0], 1.0, .184))
        t._put(q, [(0, 1, 2, 3)], M, None, "gloss", np.tile(V(0, 0, 1), (4, 1)))
    t.tube(e, .014, GOLD, seg=6, mat="metal")
    bx(t, (0, 1.27, -.01), (.80, .035, .25), M, .015, "gloss")
    bx(t, (0, 1.312, -.01), (.815, .01, .262), GOLD, .006, "metal")
    bx(t, (0, 1.35, -.0), (.85, .03, .285), M, .02, "gloss")
    relief(t, CROWN, (0, 1.15, .182), .06, GOLD, None, .02, "metal", (0, -.25))
    t.gem((0, 1.135, .202), .018, ROSE, cut="heart")
    # rose garland along the mantel
    f = lambda u: V(-.78 + 1.56 * u, 1.36 - .17 * abs(math.sin(math.pi * u * 2)), .305 - .02 * abs(math.sin(math.pi * u * 2)))
    t.tube([f(u) for u in np.linspace(0, 1, 29)], .012, GREEN, seg=4, mat="satin")
    for i in range(34):
        u = (i + .5) / 34
        leaf(t, f(u), .085, GREEN if i % 2 else GREEN2, rot(rz=(-50 if i % 2 else -130) + 40 * math.cos(TAU * u * 2) * -1), .27)
    for i, u in enumerate((0, .13, .25, .37, .5, .63, .75, .87, 1)):
        bud(t, f(u) + V(0, 0, .015), .058 if i % 2 == 0 else .045, (ROSE, "#ff9cc6", "#fff0f6", "#c9a2f8")[i % 4])
    bowlet(t, f(.5) + V(0, -.05, .02), .10, VIOLET, knot=GOLD, tails=1.2)
    # two vases with a rose, and a clock, 1.38 .. 1.5 high
    for s in S2:
        lathe(t, [(0, 0), (.035, 0), (.05, .04), (.022, .08), (.03, .10)], ["#c9a2f8"] * 3 + [GOLD, GOLD], (s * .66, 1.38, 0), 10)
        bud(t, (s * .66, 1.485, .01), .045, "#ff9cc6", R=face_to(V(0, .5, 1)), leaves=GREEN2)
    slab(t, outline("heart", 24) * .072, .05, "#ff9cc6", (0, 1.453, .02), bevel=.01)
    relief(t, outline("round", 14), (0, 1.457, .046), .038, WHITE, mat="gloss")
    t.tube([(0, 1.483, .049), (0, 1.457, .049), (.018, 1.449, .049)], .0025, "#6b3f5a", seg=4)
    # logs on golden fire dogs, a fender
    for i, (x, y, z, a) in enumerate(((0, .175, .03, 4), (0, .175, -.07, -5), (.0, .245, -.02, 12))):
        d = V(math.cos(math.radians(a)), 0, math.sin(math.radians(a))) * (.27 - .04 * (i == 2))
        c = V(x, y, z)
        t.tube([c - d, c - d * .3 + V(0, .005, 0), c + d * .4, c + d], .042, "#a56b45", seg=8, mat="skin", caps=False)
        for s in S2:
            relief(t, outline("round", 8), c + d * s, .042, "#f0cd9c", face_to(d * s), .003)
            relief(t, outline("round", 8), c + d * s * 1.014, .022, "#d9a56c", face_to(d * s))
    for s in S2:
        t.tube([(s * .2, .14, -.12), (s * .2, .14, .1), (s * .2, .26, .12)], .011, GOLD, seg=5, mat="metal")
        t.ball((s * .2, .28, .12), .02, GOLD, None, "metal", seg=8)
    t.tube([(-.4, .17, .2), (-.4, .17, .29), (.4, .17, .29), (.4, .17, .2)], .009, GOLD, seg=5, mat="metal")
    for x in np.linspace(-.36, .36, 9):
        t.filigree([(x - .04, .11, .29), (x, .165, .29), (x + .04, .11, .29)], .005, n=5, seg=4, ends=False)
    return t.build()


def plant():
    t = Toy("plant")
    lathe(t, [(0, 0), (.13, 0), (.14, .015), (.17, .20), (.19, .215), (.19, .26), (.165, .26), (.16, .235), (0, .235)], ["#ffb3d2"] * 3 + ["#ffd6e6", GOLD, "#ffd6e6", "#ffb3d2", "#7b5140", "#7b5140"], seg=20)
    t.tube(ring_path(.19, .19, 24, (0, .237, 0), "zx"), .01, GOLD, seg=5, mat="metal", closed=True)
    relief(t, CROWN, (0, .12, .160), .045, GOLD, rot(rx=-9), .012, "metal", (0, -.25))
    for s in S2:
        a = s * .75
        relief(t, outline("heart", 12), (math.sin(a) * .158, .12, math.cos(a) * .158), .032, "#ffffff", face_to(V(math.sin(a), -.15, math.cos(a))), .008, "gloss")
    t.tube(spline([(0, .22, 0), (.025, .4, 0), (-.012, .55, 0), (0, .72, 0)], 8), .02, "#a06b48", seg=6)
    bowlet(t, (.012, .52, .026), .085, VIOLET, knot=GOLD, tails=1.4)
    c = V(0, .93, 0)
    t.ball(c, .20, "#4f9f5a", None, "satin", seg=12)
    n, g = 78, math.pi * (3 - math.sqrt(5))
    for i in range(n):
        y = 1 - 2 * (i + .5) / n
        r = math.sqrt(1 - y * y)
        d = V(math.cos(i * g) * r, y, math.sin(i * g) * r)
        R = face_to(d) @ rot(rz=i * 77)
        leaf(t, c + d * .195 - R @ V(0, .05, 0), .13, (GREEN, GREEN2, "#5bb068")[i % 3], R @ rot(rx=22), .32)
    n = 11
    for i in range(n):
        y = 1 - 2 * (i + .5) / n
        r = math.sqrt(1 - y * y)
        a = i * g + 1.2
        d = V(math.cos(a) * r, y, math.sin(a) * r)
        bud(t, c + d * .235, .062, (ROSE, "#ff9cc6", "#fff0f6")[i % 3], R=face_to(d))
    return t.build()


# ================================================================== the dining room
def table_dining():
    t = Toy("tableDining")
    n = 144
    hx, hz, rc = 1.4, .55, .13  # a rectangle with round corners, in even steps; u = 0 front middle, towards +x
    pts, nor = [], []
    for sx, sz, a0 in ((1, 1, 90), (1, -1, 0), (-1, -1, -90), (-1, 1, -180)):
        for q in np.radians(np.linspace(a0, a0 - 90, 24)):
            pts.append((sx * (hx - rc) + math.cos(q) * rc, 0, sz * (hz - rc) + math.sin(q) * rc)); nor.append((math.cos(q), 0, math.sin(q)))
    pts, nor = V((0, 0, hz), *pts, (0, 0, hz)), V((0, 0, 1), *nor, (0, 0, 1))
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    per = s[-1]
    pick = lambda A, u: np.stack([np.interp((np.asarray(u) % 1.0) * per, s, A[:, i]) for i in range(3)], 1)
    rim = lambda u, g=0.0: pick(pts, u) + pick(nor, u) * np.reshape(g, (-1, 1))
    at = lambda u: u
    low = lambda u: .30 + 0 * u
    def cloth(u, v, lift=0.0):
        w = np.cos(u * TAU * 34) * .5 + .5 * np.cos(u * TAU * 21 + 1)
        out = .004 + .035 * v ** .8 + .02 * w * v + lift
        y = .74 - .012 * (1 - np.clip(v * 14, 0, 1)) * 0 - v * (.74 - low(u))
        return rim(at(u), out) + V(0, 1, 0) * y[:, None]
    t.grid(cloth, n, 5, lambda u, v, p: shaded("#ffffff", .87 + .10 * (np.cos(u * TAU * 34) * .5 + .5 * np.cos(u * TAU * 21 + 1)) * v), None, "satin", closed=True, centre=lambda p: p * V(.9, 1, 0))
    k = np.arange(n) / n
    top = rim(at(k), .004) + V(0, .74, 0)
    t._put(np.concatenate([top, V((0, .74, 0), )]), [(i, (i + 1) % n, n) for i in range(n)], "#fffdfd", None, "satin", np.tile(V(0, 1, 0), (n + 1, 1)))
    hem = cloth(k, 0 * k + 1)
    t.lace(hem, lambda p: 0 * p + V(0, -1, 0), .11, repeat=64)
    t.tube(hem, .007, GOLD, seg=4, mat="metal", closed=True)
    # a lilac runner with gold edges and lace ends
    for hz, c, y in ((.19, GOLD, .7412), (.175, "#e4d2ff", .7424)):
        relief(t, V((-1.4, -hz), (1.4, -hz), (1.4, hz), (-1.4, hz)), (0, y, 0), 1, c, rot(rx=-90), mat="satin")
    for i in range(9):
        x = -1.2 + i * .3
        relief(t, FLOWER, (x, .7435, 0), .05, "#ff9cc6" if i % 2 else "#ffffff", rot(rx=-90), mat="satin")
        relief(t, outline("round", 6), (x, .744, 0), .016, GOLD, rot(rx=-90), mat="satin")
    # pink ribbon swags with bows
    Uf = np.linspace(0, 1, 2001)
    Pp = rim(Uf)
    out_at = lambda x, z: float(Uf[int(np.argmin(np.linalg.norm(Pp - V(x, 0, z), axis=1)))])
    marks = [out_at(x, .55) for x in (.27, .8, 1.36)] + [out_at(1.4, 0)] + [out_at(x, -.55) for x in (1.36, .44, -.44, -1.36)] + [out_at(-1.4, 0)] + [out_at(x, .55) for x in (-1.36, -.8, -.27)]
    for a, b in zip(marks, marks[1:] + marks[:1]):
        b = b + 1 if b < a else b
        def sw(u, v):
            d = .05 + .15 * np.sin(u * math.pi)
            h = .022 + .024 * np.sin(u * math.pi)
            q = cloth(a + (b - a) * u, (d + (v - .5) * 2 * h) / (.74 - .30), .012)
            return q
        t.grid(sw, 11, 2, lambda u, v, p: shaded("#ff8fc0", .80 + .2 * np.sin(v * math.pi)), None, "satin", centre=lambda p: p * V(.8, 1, 0))
    for i, m in enumerate(marks):
        q = cloth(V(m), V(.1), .025)[0]
        d = unit((rim(at(V(m)), .1) - rim(at(V(m)), 0))[0])
        bowlet(t, q, .085, ROSE if i % 2 else "#ff8fc0", face_to(d), GOLD, 1.5)
    for i, x in enumerate((-1.06, -.53, 0, .53, 1.06)):  # embroidery between the bows
        u = out_at(x, .55)
        q = cloth(V(u), V(.74), .014)[0]
        bud(t, q, .036, "#c9a2f8", "#f0e4ff", leaves=GREEN2)
    for sx in S2:
        for sz in S2:
            lathe(t, [(0, 0), (.035, 0), (.045, .03), (.02, .07), (.03, .16), (.045, .3), (.04, .5)], GOLD, (sx * 1.18, 0, sz * .36), 10, "metal")
    return t.build()


def chair_royal():
    t = Toy("chairRoyal")
    W = "#fff3f8"
    # seat
    bx(t, (0, .41, 0), (.25, .035, .23), W, .015, "gloss")
    bx(t, (0, .375, 0), (.255, .01, .235), GOLD, .006, "metal")
    pillow(t, (0, .455, .005), (.255, .05, .235), "#ff9cc6", trim=GOLD, n=12)
    t.ball((0, .497, .005), (.016, .008, .016), GOLD, None, "metal", seg=8)
    # back with a heart cut out
    n = 48
    H_ = outline("heart", 400) * .135
    a = np.arange(n) / n * TAU - math.pi / 2
    c, s = np.cos(a), np.sin(a)
    h = np.array([H_[np.argmax(H_ @ V(math.cos(q), math.sin(q)) - 40 * np.abs(H_ @ V(-math.sin(q), math.cos(q))))] for q in a])
    R = .255 / np.maximum(np.maximum(np.abs(c), np.abs(s) * .62), 1e-3)
    A = np.stack([c * R, s * R], 1)
    A[:, 1] = np.where(A[:, 1] > .2, A[:, 1] * 1 + .10 * np.exp(-(A[:, 0] / .09) ** 2) + .02 * np.cos(A[:, 0] * 25) , A[:, 1])
    A[:, 1] = np.clip(A[:, 1], -.36, None)
    Rb = rot(rx=-6)
    k = len(t.pieces)
    slab(t, A, .045, W, hole=h, bevel=.01)
    for z in S2:
        t.tube(np.concatenate([h * 1.05, 0 * h[:, :1] + z * .024], 1)[::1], .011, GOLD, seg=5, mat="metal", closed=True)
    E = np.concatenate([A * V(1.0, 1.0), 0 * A[:, :1]], 1)
    t.tube(E[::1], .02, GOLD, seg=6, mat="metal", closed=True)
    for sx in S2:
        bud(t, (sx * .185, .20, .026), .036, ROSE, leaves=GREEN2)
        relief(t, outline("star", 10), (sx * .19, -.21, .023), .032, GOLD, None, .01, "metal")
        relief(t, outline("heart", 12), (sx * .205, 0, .023), .022, "#c9a2f8", None, .008, "gloss")
    t.jewel((0, .245, .026), .034, VIOLET, cut="oval", claws=0)
    little_crown(t, (0, .435, 0), .05, .055, n=6)
    bowlet(t, (0, -.21, .03), .07, "#c9a2f8", knot=GOLD)
    turn(t, k, Rb, (0, .86, -.245))
    # legs
    for sx in S2:
        cabriole(t, (sx * .215, .37, .19), .37, .036, (sx, 0, 1))
        t.tube([(sx * .21, .46, -.21), (sx * .21, .37, -.2), (sx * .215, 0, -.25)], .022, GOLD, seg=6, mat="metal")
        t.tube([(sx * .23, .5, -.215), (sx * .235, .56, -.222)], .02, GOLD, seg=6, mat="metal")
    t.lace([(-.25, .38, .237), (.25, .38, .237)], lambda p: 0 * p + V(0, -1, 0), .05, closed=False, repeat=10)
    return t.build()


def plate(t, r, blue="#7fa9f0", c=(0, 0, 0)):
    lathe(t, [(0, .004), (r * .6, 0), (r * .66, .006), (r, .02), (r * .99, .025), (r * .66, .012), (0, .011)], [WHITE] * 5 + ["#f4f8ff"] * 2, c, 28)
    lathe(t, [(r * .97, .0252), (r * .86, .0215)], blue, c, 28)
    for i in range(14):
        a = TAU * i / 14
        relief(t, outline("heart", 8), V(*c) + V(math.sin(a) * r * .78, .0188, math.cos(a) * r * .78), r * .055, "#ff8fc0", rot(ry=math.degrees(a)) @ rot(rx=-83))
    t.tube(ring_path(r, r, 30, V(*c) + V(0, .0225, 0), "zx"), .0028, GOLD, seg=4, mat="metal", closed=True)


def soup_bowl():
    """0.34 across, 0.11 high; the soup's surface is at y = 0.087"""
    t = Toy("soupBowl")
    plate(t, .17)
    B = "#7fa9f0"
    lathe(t, [(.045, .012), (.05, .025), (.085, .045), (.112, .08), (.12, .105), (.115, .106), (.107, .082), (.09, .06)], [WHITE, WHITE, WHITE, "#eef4ff", WHITE, WHITE, WHITE, WHITE], seg=28)
    t.tube(ring_path(.1175, .1175, 30, (0, .105, 0), "zx"), .004, GOLD, seg=5, mat="metal", closed=True)
    for i in range(12):
        a = TAU * i / 12
        d = V(math.sin(a), -.55, math.cos(a))
        relief(t, outline("flower", 10) if i % 2 else outline("heart", 8), V(math.sin(a) * .1015, .066, math.cos(a) * .1015), .0145, B, face_to(d), .002, "gloss")
    for s in S2:
        t.tube(spline([(s * .108, .092, 0), (s * .145, .10, 0), (s * .145, .078, 0), (s * .102, .068, 0)], 8), .007, B, seg=6, mat="gloss")
    lathe(t, [(.109, .086), (.08, .0875), (.04, .087), (0, .088)], ["#f28a2e", "#ff9d3c", "#ffa94d", "#ffa94d"], seg=26, mat="gloss")
    # carrots, peas, dill, a swirl of cream in a heart
    rnd = np.random.default_rng(3)
    for i in range(6):
        a = i * 1.05 + .3
        r = .078 + .008 * (i % 2)
        relief(t, outline("flower", 10) if i % 2 else outline("star", 10), (math.cos(a) * r, .0855, math.sin(a) * r), .0165, "#ff6f1f", rot(rx=-84, rz=i * 30), .006, "gloss")
    for i in range(8):
        a = i * .785 + .75
        t.ball((math.cos(a) * (.05 + .035 * (i % 2)), .088, math.sin(a) * (.05 + .035 * (i % 2))), .0075, "#79c653", None, "gloss", seg=6)
    t.puffy(outline("heart", 18), (0, .0865, .0), .03, "#fff8ea", R=rot(rx=-90), thick=.12, mat="gloss")
    for i in range(5):
        leaf(t, (rnd.uniform(-.03, .03), .0905, rnd.uniform(-.03, .03)), .026, "#4fa33f", rot(rx=-88) @ rot(rz=i * 80), .2)
    return t.build()


def mash_plate():
    t = Toy("mashPlate")
    plate(t, .19)
    def fn(u, v):
        a = u * TAU
        r = .115 * np.sin(v * math.pi / 2) ** .8
        sw = np.sin(a * 2 + v * 17) * .006 * np.sin(np.clip(v * 1.1, 0, 1) * math.pi)
        dip = -.022 * np.exp(-(v / .25) ** 2)
        return np.stack([np.sin(a) * (r + sw), .012 + .088 * pw(np.cos(v * math.pi / 2), .75) + sw + dip, np.cos(a) * (r + sw)], 1)
    t.grid(fn, 36, 16, lambda u, v, p: shaded("#ffeeb0", .90 + .10 * np.sin(u * TAU * 2 + v * 17)), None, "satin", closed=True, centre=(0, 0, 0))
    # butter: a melting pat in a small golden lake that runs down
    lathe(t, [(.036, .083), (.03, .087), (0, .0875)], "#ffc21f", seg=16)
    for a, L in ((.4, .055), (-.7, .045), (2.6, .05)):
        v = np.linspace(.22, .22 + L * 9, 7)
        t.tube(fn(0 * v + a / TAU, v) + V(0, .001, 0), .0085, "#ffc832", seg=6, r1=.0095, mat="gloss")
        t.ball(fn(V(a / TAU), v[-1:])[0] + V(0, .001, 0), .011, "#ffc832", None, "gloss", seg=6)
    bx(t, (.002, .097, 0), (.017, .009, .014), "#ffe680", .005, "gloss", rot(ry=25, rz=6))
    for i in range(9):  # dill
        a = i * 2.4
        q = fn(V((a / TAU) % 1), V(.30 + .045 * (i % 5)))[0]
        n = unit(q - V(0, -.02, 0))
        for b in (-38, 0, 38):
            leaf(t, q + n * .002, .026, "#4fa33f", face_to(n) @ rot(rz=i * 50 + b), .1)
    for i in range(9):
        a = .15 + i * .13 + (i % 3) * .02
        r = .128 + .012 * (i % 2)
        t.ball((math.cos(a) * r, .021, math.sin(a) * r), .0105, ("#7cc956", "#8fd968")[i % 2], None, "gloss", seg=6)
    for i in range(6):
        a = 1.75 + i * .24
        relief(t, outline("star", 10), (math.cos(a) * .135, .015 + .003 * (i % 2), math.sin(a) * .135), .023, "#ff8a2b", rot(rx=-80, rz=i * 25), .008, "gloss", inset=.75)
    return t.build()


def spoon():
    """along +x: bowl at 0, end of the handle at 0.21"""
    t = Toy("spoon")
    for s, k in ((1, 1), (-1, .85)):
        def fn(u, v):
            a, r = u * TAU, v
            return np.stack([np.cos(a) * r * .028 * (1 + .12 * np.cos(a)) + .0, .0005 * s + .004 - .009 * (1 - v ** 2) * k, np.sin(a) * r * .019], 1)
        t.grid(fn, 14, 3, "#eef1f8" if s > 0 else "#d5dae6", None, "metal", closed=True, centre=lambda p, s=s: p - V(0, s, 0))
    x = np.linspace(.027, .2, 9)
    t.tube(np.stack([x, .004 + .012 * np.sin((x - .027) / .173 * math.pi) , 0 * x], 1), np.interp(x, [.027, .05, .15, .2], [.004, .003, .004, .0065]), "#e6eaf3", seg=6, mat="metal", flat=.55, up=(0, 1, 0))
    t.puffy(outline("heart", 12), (.205, .005, 0), .013, "#f3f5fb", R=rot(rx=-90) @ rot(rz=90), thick=.3, mat="metal")
    t.ball((.205, .010, 0), .0038, ROSE, None, "gem", seg=6)
    return t.build()


def glass(name, drink, foam, fruit):
    t = Toy(name)
    G = "#e4f3ff"
    lathe(t, [(.0, .0), (.05, 0), (.052, .006), (.016, .016), (.010, .03), (.011, .055), (.03, .075), (.05, .10)], G, seg=16, mat="gloss")
    lathe(t, [(.048, .098), (.054, .13), (.056, .20), (0, .203)], [drink, drink, foam, foam], seg=18, mat="gloss")
    lathe(t, [(.051, .10), (.058, .13), (.061, .19), (.063, .24), (.060, .24)], G, seg=18, mat="tulle")
    t.tube(ring_path(.0615, .0615, 20, (0, .24, 0), "zx"), .0032, GOLD, seg=5, mat="metal", closed=True)
    t.ball((0, .045, 0), (.016, .008, .016), GOLD, None, "metal", seg=8)
    for i in range(5):
        a = TAU * i / 5
        d = V(math.sin(a), 0, math.cos(a))
        relief(t, outline("heart", 10), d * .0608 + V(0, .15, 0), .013, "#ff8fc0", face_to(d), .003, "gloss")
    t.tube([(.0, .11, -.01), (-.035, .235, -.012), (-.05, .265, -.012), (-.075, .272, -.012)], .0055, "#ff6fae", seg=6, mat="gloss")
    if fruit:
        lathe(t, [(.0, -.004), (.026, -.004), (.026, .004), (0, .004)], ["#ffd98a", "#ff9d2e", "#ff9d2e", "#ffd98a"], (.062, .245, .0), 12, R=rot(rx=90, ry=20), sharp=True)
    return t.build()


def bread_basket():
    t = Toy("breadBasket")
    n = 22
    prof = lambda v: .135 + .05 * v ** .8
    for j in range(7):  # woven: rows that go in and out
        v = j / 6
        a = np.arange(n * 2) / (n * 2) * TAU
        r = prof(v) + .006 * np.cos(a * n / 1) * (1 if j % 2 else -1)
        t.tube(np.stack([np.sin(a) * r * 1.2, 0 * a + .014 + .088 * v, np.cos(a) * r * .85], 1), .0085, "#e0a75e" if j % 2 else "#d09450", seg=4, mat="satin", closed=True)
    lathe(t, [(0, .004), (.13, .004), (.14, .02)], "#c98d4c", seg=20, sq=(1.2, .85), mat="satin")
    lathe(t, [(0, .02), (.13, .02), (.172, .10)][::1], "#c98d4c", seg=20, sq=(1.2, .85), mat="satin")
    e = np.stack([np.sin(TAU * k / 40) * .19 * 1.2 for k in range(40)]), np.stack([np.cos(TAU * k / 40) * .19 * .85 for k in range(40)])
    rim = np.stack([e[0], 0 * e[0] + .108, e[1]], 1).astype(F)
    t.ruffle(rim * V(.93, 1.04, .93), lambda p: p * V(1, 0, 1) + V(0, -.05, 0), .06, "#ffd6e6", waves=20, amp=.007, nv=2, per=4, tip="#ffffff", curl=-.02)
    # rolls, a heart-shaped bun, a plait and a slice
    def roll(c, r, R=None):
        t.ball(c, r, "#e6a14f", None, "satin", R, seg=12)
        k = len(t.pieces) - 1
        p = list(t.pieces[k]); y = (p[0][:, 1] - c[1]) / max(r[1], .01)
        p[2] = mix("#f3cd8a", "#cf7f33", step(-.4, .9, y)).astype(F)
        t.pieces[k] = tuple(p)
    roll((-.105, .125, .055), (.07, .052, .058)); roll((.105, .125, .06), (.068, .05, .056)); roll((0, .13, .075), (.062, .05, .05))
    roll((-.06, .14, -.05), (.07, .055, .06)); roll((.07, .14, -.05), (.066, .055, .058)); roll((0, .19, .01), (.07, .05, .058))
    for c in ((-.105, .172, .075), (.105, .17, .08), (0, .235, .02)):
        for i in range(-1, 2):
            t.ball(V(*c) + V(i * .024, -.004 * abs(i), .006 * i), (.006, .0028, .011), "#fff0cc", None, "satin", rot(ry=30), seg=5)
    t.puffy(outline("heart", 20), (.02, .182, .062), .052, "#dd9443", R=rot(rx=-22), thick=.5, tip="#f0c179")
    P = []
    for s in S2:
        a = np.linspace(-math.pi * .5, math.pi * .5, 2)
    aa = np.linspace(0, math.pi, 14)
    t.tube(np.stack([np.cos(aa) * .215, .10 + np.sin(aa) * .20, 0 * aa], 1), .011, "#d09450", seg=6, mat="satin")
    t.tube(np.stack([np.cos(aa) * .215, .10 + np.sin(aa) * .20, .012 * np.sin(aa * 14)], 1), .006, "#ff9cc6", seg=4, mat="satin")
    bowlet(t, (0, .30, .012), .07, ROSE, knot=GOLD)
    bowlet(t, (0, .06, .15), .055, "#c9a2f8", knot=GOLD, tails=.8)
    return t.build()


CANDLES3 = [(-.17, .36, 0), (0, .44, 0), (.17, .36, 0)]


def candlestick():
    t = Toy("candlestick")
    lathe(t, [(0, 0), (.085, 0), (.09, .012), (.075, .025), (.03, .04), (.018, .06), (.032, .09), (.018, .12), (.014, .20), (.026, .225), (.014, .25)], GOLD, seg=16, mat="metal")
    t.beads(ring_path(.08, .08, 18, (0, .028, 0), "zx"), .007, .036, PEARL, closed=True, seg=5)
    t.ball((0, .09, 0), (.036, .012, .036), "#ff8fc0", None, "gloss", seg=10)
    out = []
    for x, y, z in CANDLES3:
        b = y - .115
        if x:
            t.tube(spline([(0, .15, 0), (x * .5, .12, 0), (x * .98, .15, 0), (x, b - .015, 0)], 14), .0085, GOLD, seg=6, mat="metal")
            t.filigree([(x * .15, .205, 0), (x * .5, .21, 0), (x * .62, .165, 0), (x * .42, .16, 0)], .005, n=10, seg=4)
            bud(t, (x * .5, .128, .012), .028, ROSE)
        lathe(t, [(.008, -.025), (.034, -.006), (.038, .002), (.018, .002), (.021, .022), (.018, .022)], GOLD, (x, b, 0), 12, "metal")
        out.append(candle(t, (x, b + .008, 0), .093, .0145, "#ffe3ee" if x else "#fff6e6"))
        for a in (-.8, .8):
            t.gem((x + math.sin(a) * .03, b - .033, math.cos(a) * .03), .011, "#ffd9f0", cut="square")
    bowlet(t, (0, .19, .022), .05, VIOLET, knot=GOLD, tails=1.2)
    print("  candlestick wicks:", [tuple(round(float(q), 3) for q in p) for p in out])
    return t.build()


def picture():
    t = Toy("picture")
    w, h = .475, .375
    Q = V((-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0))
    mould(t, Q, [(0, 0), (.0, .02), (-.015, .04), (-.04, .045), (-.055, .03), (-.075, .035), (-.09, .012)], GOLD, (0, 0, 1), True, "metal")
    n = [0]
    def flat(A, c, r, col):
        n[0] += 1
        relief(t, A, (*c, .006 + n[0] * .00045), r, col, mid=(outline(A) if isinstance(A, str) else np.asarray(A)).mean(0))
    sq = lambda x0, y0, x1, y1: V((x0, y0), (x1, y0), (x1, y1), (x0, y1))
    a, b = w - .085, h - .085
    for i in range(6):  # sky
        flat(sq(-a, -b + 2 * b * i / 6, a, -b + 2 * b * (i + 1) / 6), (0, 0), 1, tuple_hex(mix("#ffe3ee", "#9fd3fa", i / 5)))
    flat(outline("round", 18), (.27, .19), .05, "#ffe27a")
    for x, y in ((-.25, .2), (-.19, .21), (-.22, .225)):
        flat(outline("round", 12), (x, y), .035, "#ffffff")
    hill = lambda x0, x1, y, h_: np.stack([np.linspace(x1, x0, 13), y + h_ * np.sin(np.linspace(0, math.pi, 13))], 1)
    flat(np.concatenate([V((-a, -b), (a, -b)), np.stack([np.linspace(a, -a, 13), -.10 + .05 * np.sin(np.linspace(0, 6, 13))], 1)]), (0, 0), 1, "#a9dfa0")
    for i, (x, w_, y1, c, rf) in enumerate(((0, .13, .03, "#fff0f6", None), (-.13, .035, .09, "#ffd6e6", "#a678f0"), (.13, .035, .09, "#ffd6e6", "#a678f0"), (-.055, .03, .12, "#ffe6f0", ROSE), (.055, .03, .12, "#ffe6f0", ROSE), (0, .035, .16, "#fff6fa", "#8a45e6"))):
        flat(sq(x - w_, -.1, x + w_, y1), (0, 0), 1, c)
        if rf:
            flat(V((x - w_ * 1.3, y1), (x + w_ * 1.3, y1), (x, y1 + .085)), (0, 0), 1, rf)
            flat(V((x, y1 + .08), (x + .035, y1 + .095), (x, y1 + .11)), (0, 0), 1, "#ffc83d")
            flat(outline("round", 8) * V(.7, 1), (x, y1 - .035), .013, "#8fb8ee")
    flat(np.concatenate([V((-.03, 0), (.03, 0)), outline("round", 16)[[13, 14, 15, 0, 1, 2, 3]] * V(.03, .03) + V(0, .035)]), (0, -.1), 1, "#a5673f")
    flat(V((-.03, -.1), (.03, -.1), (.09, -b), (-.09, -b)), (0, 0), 1, "#ffe6bd")
    flat(np.concatenate([V((-a, -b), (-.1, -b)), np.stack([np.linspace(-.1, -a, 9), -.2 + .06 * np.sin(np.linspace(0, 2.4, 9))], 1)]), (0, 0), 1, "#7fcf86")
    flat(np.concatenate([V((.1, -b), (a, -b)), np.stack([np.linspace(a, .1, 9), -.2 + .06 * np.sin(np.linspace(.8, math.pi, 9))], 1)]), (0, 0), 1, "#7fcf86")
    for i, (x, y) in enumerate(((-.33, -.2), (-.25, -.23), (-.17, -.25), (.2, -.24), (.28, -.21), (.34, -.23))):
        flat(FLOWER, (x, y), .02, (ROSE, "#ffffff", "#ffd15c")[i % 3])
        flat(outline("round", 6), (x, y), .007, "#ffb03d")
    # carved corners, roses, a crown on top
    for sx in S2:
        for sy in S2:
            c = V(sx * (w - .04), sy * (h - .04), .045)
            shell(t, c, .075, "#ffe08a", face_to(V(0, 0, 1), (sx, sy, 0)), "#ffc83d", n=5, nu=10, nv=3, mat="metal")
    for sx in S2:
        t.puffy(outline("heart", 14), (sx * (w - .04), 0, .044), .03, "#ff8fc0", thick=.4, mat="gloss")
    relief(t, CROWN, (0, h + .01, .045), .075, GOLD, None, .02, "metal", (0, -.25))
    t.gem((0, h - .003, .066), .02, ROSE, cut="heart")
    for sx in S2:
        bud(t, (sx * .11, h - .03, .045), .036, "#ff9cc6", leaves=GREEN2)
    bowlet(t, (0, -h + .04, .05), .07, VIOLET, knot=GOLD, tails=.6)
    return t.build()


def tuple_hex(c):
    """linear rgb -> '#hex'"""
    c = np.clip(np.asarray(c, dtype=float), 0, 1)
    s = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
    return "#" + "".join(f"{int(round(x * 255)):02x}" for x in s)


def chandelier():
    t = Toy("chandelier")
    t.tube([(0, 0, 0), (0, -.42, 0)], .009, GOLD, seg=6, mat="metal")
    lathe(t, [(0, -.05), (.03, -.045), (.075, -.012), (.08, 0)], GOLD, seg=16, mat="metal")
    t.beads([(0, -.08, 0), (0, -.36, 0)], .017, .055, "#ffe08a", None, "metal", seg=6)
    lathe(t, [(.0, -.98), (.02, -.96), (.055, -.91), (.06, -.88), (.025, -.84), (.02, -.76), (.05, -.70), (.05, -.66), (.02, -.6), (.016, -.5), (.035, -.46), (.012, -.42)], GOLD, seg=14, mat="metal")
    little_crown(t, (0, -.47, 0), .085, .09)
    t.ball((0, -.68, 0), (.056, .028, .056), "#ff8fc0", None, "gloss", seg=10)
    out, n, C = [], 6, "#e6f3ff"
    for i in range(n):
        a = TAU * (i + .5) / n
        d = V(math.sin(a), 0, math.cos(a))
        P = lambda r, y: d * r + V(0, y, 0)
        t.tube(spline([P(.03, -.72), P(.14, -.83), P(.30, -.85), P(.42, -.76), P(.44, -.665)], 14), .0125, GOLD, seg=6, mat="metal")
        t.filigree([P(.05, -.62), P(.16, -.60), P(.25, -.70), P(.2, -.76), P(.155, -.72)], .007, n=14, seg=4)
        lathe(t, [(.012, -.03), (.055, -.008), (.062, .004), (.028, .004), (.03, .03), (.024, .03)], GOLD, P(.44, -.655), 14, "metal")
        out.append(candle(t, P(.44, -.645), .15, .019, "#fff6e6"))
        # crystal strings from the crown to the arms, drops under the cups
        Q = [P(.09 + .33 * u, -.44 - .20 * u - .13 * math.sin(math.pi * u) * (1 - .2 * u)) for u in np.linspace(0, 1, 9)]
        for q in along(Q, np.linspace(.08, .92, 8)):
            t.ball(q, .0115, C, None, "gem", seg=5)
        Rm = face_to(d)
        for b in (-.9, 0, .9):
            t.gem(P(.44, -.655) + Rm @ V(math.sin(b) * .055, -.045, math.cos(b) * .055), .024, C, None, Rm @ rot(ry=math.degrees(b)), "drop", seed=i)
            t.tube([P(.44, -.655) + Rm @ V(math.sin(b) * .055, -.002, math.cos(b) * .055), P(.44, -.655) + Rm @ V(math.sin(b) * .055, -.02, math.cos(b) * .055)], .0025, GOLD, seg=4, mat="metal")
        a2 = a + TAU / n / 2
        for u in np.linspace(.1, .9, 7):  # and from arm to arm
            an = a + TAU / n * u
            t.ball(V(math.sin(an) * .40, -.72 - .07 * math.sin(math.pi * u), math.cos(an) * .40), .0105, C, None, "gem", seg=5)
        t.gem(V(math.sin(a2) * .40, -.835, math.cos(a2) * .40), .03, ("#ffd1e6", "#e2d0ff")[i % 2], None, face_to(V(math.sin(a2), 0, math.cos(a2))), "drop", seed=i + 9)
        bud(t, P(.29, -.86) + V(0, .0, 0), .036, ROSE, R=face_to(d * .6 + V(0, -.5, 0)))
    for s in S2:
        t.gem((0, -1.035, s * .002), .05, "#ff9cd0", None, face_to(V(0, 0, s)), "drop", seed=5)
    for i in range(8):
        a = TAU * i / 8
        d = V(math.sin(a), 0, math.cos(a))
        t.gem(d * .062 + V(0, -.925, 0), .024, C, None, face_to(d), "drop", seed=i)
    print("  chandelier candle tips:", [tuple(round(float(q), 3) for q in p) for p in out])
    return t.build()


def vase():
    """0.5 high with its roses"""
    t = Toy("vase")
    lathe(t, [(0, 0), (.05, 0), (.052, .012), (.035, .03), (.075, .09), (.082, .13), (.055, .19), (.035, .215), (.055, .25), (.045, .248)], ["#c9a2f8", GOLD, GOLD, "#c9a2f8", "#d9c0ff", "#eadcff", "#d9c0ff", GOLD, "#eadcff", "#c9a2f8"], seg=18, smooth=16)
    t.tube(ring_path(.054, .054, 18, (0, .25, 0), "zx"), .005, GOLD, seg=5, mat="metal", closed=True)
    t.puffy(outline("heart", 16), (0, .12, .079), .032, ROSE, thick=.35, mat="gloss")
    for s in S2:
        t.filigree([(s * .04, .215, 0), (s * .10, .21, 0), (s * .11, .15, 0), (s * .08, .12, 0)], .006, n=10, seg=5)
    for i, (x, y, z) in enumerate(((0, .43, 0), (-.085, .38, .03), (.085, .385, .025), (-.03, .345, .075), (.045, .34, .072), (-.05, .40, -.06), (.055, .405, -.06))):
        d = V(x, .10, z)
        t.tube([(0, .24, 0), (x * .8, y - .02, z * .8)], .0045, GREEN, seg=4)
        bud(t, (x, y, z), .058, (ROSE, "#ffd15c", "#ff9cc6", "#fff0f6")[i % 4], (None, "#fff0c0", None, "#ffffff")[i % 4] or "#ffc4dd", face_to(d + V(0, 0, .03)), leaves=GREEN2 if i < 5 else None)
    for a in range(0, 360, 60):
        leaf(t, (0, .25, 0), .15, GREEN, rot(ry=a) @ rot(rx=-48), .2)
    return t.build()


PROPS = {
    "roomBed": room_bed, "roomBath": room_bath, "roomLiving": room_living, "roomDining": room_dining, "curtains": curtains, "curtainsClosed": curtains_closed,
    "bed": bed, "blanket": blanket, "nightstand": nightstand, "lampBed": lamp_bed, "wardrobe": wardrobe,
    "wardrobeDoorL": lambda: wardrobe_door(1), "wardrobeDoorR": lambda: wardrobe_door(-1), "mirrorTall": mirror_tall, "rug": rug, "stool": stool, "toybox": toybox,
    "basin": basin, "mirrorWall": mirror_wall, "toothbrush": toothbrush, "toothmug": toothmug, "towelRail": towel_rail, "duck": duck, "bathmat": bathmat,
    "armchair": armchair, "bookcase": bookcase, "bookOpen": book_open, "bookPage": book_page, "bookStory": book_story, "fireplace": fireplace, "plant": plant,
    "tableDining": table_dining, "chairRoyal": chair_royal, "soupBowl": soup_bowl, "mashPlate": mash_plate, "spoon": spoon,
    "glassMilk": lambda: glass("glassMilk", "#fffdf8", "#ffffff", False), "glassJuice": lambda: glass("glassJuice", "#ff9a2e", "#ffc46b", True),
    "breadBasket": bread_basket, "candlestick": candlestick, "picture": picture, "chandelier": chandelier, "vase": vase,
}
