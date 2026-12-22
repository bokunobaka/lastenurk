"""The world of the Dino day game (games/dino-day): plants, rocks, food, toys, party and camp things, in the look of the Rex books.

Sizes are the game's (a grown dinosaur is about 2 units high), every model stands on y = 0 at the origin.
Materials beyond the books' skin / gloss / glow, understood by games/dino-day/src/scenery.js:
  tint, tint2, tintGloss, crystal = nearly white here, multiplied by a colour in the game;  leaf, tintLeaf = sway in the wind.
BUDGET = most triangles per model, used by pack_world.mjs.
"""
from kit import *
from props import union, cutf, ground, lump

GLOSS.update({3: ("tint", 0.60, 0.0), 4: ("tint2", 0.61, 0.0), 5: ("tintGloss", 0.13, 0.0), 6: ("leaf", 0.64, 0.0), 7: ("tintLeaf", 0.65, 0.0), 8: ("crystal", 0.11, 0.0)})
SKIN, SHINY, GLOW, TINT, TINT2, TINTG, LEAF, TLEAF, CRYSTAL = range(9)
BUDGET = {}
PI2 = 2 * math.pi
BROWN, DARKBROWN, WOOD, CREAM = "#a8704a", "#8a5a3c", "#d9a870", "#fff3d8"


def smooth_normals(P, faces):
    N = np.zeros_like(P)
    for t in faces:
        a, b, c = P[t[0]], P[t[1]], P[t[2]]
        n = np.cross(b - a, c - a)
        for i in t:
            N[i] += n
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


class Prop(Toy):
    """a Toy with painted, softly shaded pieces"""

    def soft(self, f, color, mat=SKIN, vox=0.04, near=None, lo=None, hi=None, size=3.0, paint=(), npaint=(), ao=0.35, floor=True, scene=None, k=1.0):
        """paint = [(colour, mask(p))], npaint = [(colour, mask(p, n))]; ao = how far the soft shade reaches; scene = what else shades it"""
        if near is not None:
            c, r = V(*near[0]), near[1]
            lo, hi = c - r, c + r
        elif lo is None:
            lo, hi = bounds(f, size, c=(0, size * 0.6, 0))
        pts, faces = mesh_sdf(f, lo, hi, vox, 0)
        n = grad(f, pts)
        if floor:  # nobody sees the underside
            low = (pts[:, 1] < vox * 0.35) & (n[:, 1] < -0.6)
            faces = [t for t in faces if not all(low[i] for i in t)]
        col = np.tile(hexc(color), (len(pts), 1))
        for c2, mask in paint:
            m = mask(pts)[:, None]
            col = col * (1 - m) + hexc(c2) * m
        for c2, mask in npaint:
            m = mask(pts, n)[:, None]
            col = col * (1 - m) + hexc(c2) * m
        if ao:
            g = scene or f
            h = (lambda p: np.minimum(g(p), p[:, 1] + 0.02)) if floor else g
            o = np.zeros(len(pts), dtype=F)
            for i in range(1, 5):
                e = ao * i / 4
                o += np.maximum(e - h(pts + n * e), 0) / e * (0.6 ** i)
            a = np.clip(1 - 0.62 * k * o, 0.4, 1)[:, None]
            col = col * (a + (1 - a) * np.array([0.42, 0.25, 0.3], dtype=F) * 0.6)
        self._put(pts, faces, col, None, mat, n)
        return self

    def blade(self, path, width, color, mid=None, tip=None, thick=0.03, fold=0.3, m=4, mat=LEAF, base=None):
        """a leaf along a path: thin lens, folded along the middle. width = list, one per point"""
        P = np.array(path, dtype=F)
        T = np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1, keepdims=True)
        d = P[-1] - P[0]
        d = V(d[0], 0, d[2]) if math.hypot(d[0], d[2]) > 0.02 else V(0, 0, 1)
        d /= np.linalg.norm(d)
        S = V(-d[2], 0, d[0])
        pts, nor, col, faces = [], [], [], []
        c0, cm, ct, cb = hexc(color), hexc(mid or color), hexc(tip or color), hexc(base or color)
        for i, (q, t) in enumerate(zip(P, T)):
            U = np.cross(S, t)
            if U[1] < 0:
                U = -U
            u = i / (len(P) - 1)
            for j in range(m):
                a = PI2 * j / m
                c, s = math.cos(a), math.sin(a)
                pts.append(q + S * width[i] * c + U * (thick * s - fold * width[i] * abs(c)))
                n = S * c * 0.8 + U * (s if abs(s) > 0.1 else 0.55)
                nor.append(n / np.linalg.norm(n))
                k = c0 * abs(c) + cm * (1 - abs(c))
                k = k * (1 - u * u) + ct * u * u
                b = max(0.0, 1 - u * 3.0)
                col.append((k * (1 - b) + cb * b) * (1.0 if s > -0.1 else 0.72))
            if i:
                for j in range(m):
                    a0, a1 = (i - 1) * m + j, (i - 1) * m + (j + 1) % m
                    faces.append((a0, a1, a1 + m, a0 + m))
        faces += [tuple(range(m))[::-1], tuple(range(len(pts) - m, len(pts)))]
        self._put(np.array(pts, dtype=F), faces, np.array(col, dtype=F), None, mat, np.array(nor, dtype=F))
        return self

    def lathe(self, prof, color, mat=SKIN, seg=20, c=(0, 0, 0), R=None, paint=(), sharp=False):
        """a turned shape: prof = [(radius, height)] from the bottom to the top"""
        pts, faces = [], []
        prof = list(prof)
        if sharp:  # double the rings, so that every band keeps its own light
            prof = [prof[0]] + [q for q in prof[1:-1] for _ in (0, 1)] + [prof[-1]]
        for r, y in prof:
            pts += [(r * math.cos(PI2 * j / seg), y, r * math.sin(PI2 * j / seg)) for j in range(seg)]
        for i in range(1, len(prof)):
            if sharp and i % 2 == 0:
                continue
            for j in range(seg):
                a, b = (i - 1) * seg + j, (i - 1) * seg + (j + 1) % seg
                faces.append((a, a + seg, b + seg, b))
        P = np.array(pts, dtype=F)
        N = smooth_normals(P, faces)
        col = np.tile(hexc(color), (len(P), 1))
        for c2, mask in paint:
            m = mask(P)[:, None]
            col = col * (1 - m) + hexc(c2) * m
        if R is not None:
            P, N = P @ R.T, N @ R.T
        self._put(P + V(*c), faces, col, None, mat, N)
        return self

    def dot(self, c, r, color, mat=SKIN, seg=8, R=None):
        return self.ball(c, r, color, gloss=mat, seg=seg, R=R)

    def rod(self, path, r, color, r1=None, mat=SKIN, seg=7):
        return self.tube(path, r, color, seg=seg, r1=r1, gloss=mat)

    def done(self, tris):
        BUDGET[self.name] = tris
        return self.build()


# ------------------------------------------------------------------ masks and little helpers
def up(y0, y1):
    return lambda p: step(y0, y1, p[:, 1])


def down(y0, y1):
    return lambda p: 1 - step(y0, y1, p[:, 1])


def inside(f, s=0.02):
    return lambda p: 1 - step(-s, s, f(p))


def ang(p):
    return np.arctan2(p[:, 2], p[:, 0])


def around(n, r, y=0.0, a0=0.0):
    return [(PI2 * i / n + a0, (r * math.cos(PI2 * i / n + a0), y, r * math.sin(PI2 * i / n + a0))) for i in range(n)]


def chain(pts, rs, bump=0.0, freq=0.0):
    """a trunk through points, with rings"""
    parts = [cap(pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)]
    f = union(*parts, k=0.05)
    return (lambda p: f(p) - bump * np.sin(p[:, 1] * freq)) if bump else f


def face(p_, y, z, s=1.0, x=0.0, gap=0.16):
    """a sleepy little smile, for things that want one"""
    for q in (-1, 1):
        p_.dot((x + q * gap * s, y, z), (0.035 * s, 0.05 * s, 0.02 * s), "#3a2f3f", SHINY, 10)
        p_.dot((x + q * (gap + 0.1) * s, y - 0.06 * s, z - 0.01), (0.045 * s, 0.03 * s, 0.015 * s), "#ff9ab0", seg=8)
    p_.rod([(x + 0.06 * s * k, y - 0.05 * s - 0.035 * s * (1 - k * k), z + 0.005) for k in (-1, -0.5, 0, 0.5, 1)], 0.012 * s, "#3a2f3f", seg=5)


# ------------------------------------------------------------------ trees (palms 4.5 high, conifers 6, leafy trees 5)
def frond(t, top, a, L, w, lift, drop, c, mid, n=10):
    d = (math.cos(a), math.sin(a))
    path, ws = [], []
    for i in range(n):
        u = i / (n - 1)
        r = L * u * (1 - 0.12 * u)
        path.append((top[0] + d[0] * r, top[1] + lift * math.sin(u * 2.1) - drop * u ** 2.3, top[2] + d[1] * r))
        ws.append(max(0.012, w * math.sqrt(max(0.0, math.sin(math.pi * (0.07 + 0.92 * u)))) * (1.0 if i % 2 else 0.74)))
    t.blade(path, ws, c, mid, "#a6e06a", thick=0.05, fold=0.42)


def palms():
    t = Prop("palmA")
    pts = [(0.0 + 0.75 * (i / 7) ** 1.8, 4.45 * i / 7, 0.06 * math.sin(i)) for i in range(8)]
    t.soft(ground(union(chain(pts, [0.3, 0.26, 0.235, 0.215, 0.2, 0.185, 0.175, 0.165], 0.022, 10.5), ell((0, 0, 0), (0.46, 0.2, 0.46)), k=0.2)), "#c08a58", vox=0.065, lo=(-.6, -.05, -.6), hi=(1.1, 4.7, .6),
           paint=[("#93603c", lambda p: 0.75 * step(-0.2, 0.7, np.sin(p[:, 1] * 10.5 + 2.6)))])
    for i in range(9):
        frond(t, pts[-1], PI2 * i / 9 + 0.2, 2.25 + 0.25 * (i % 2), 0.36, 0.62 + 0.25 * (i % 2), 1.75 - 0.35 * (i % 2), "#43a957" if i % 2 else "#5dc062", "#8bd86c")
    for a in (0.4, 2.4, 4.4):
        t.dot((pts[-1][0] + math.cos(a) * 0.24, 4.26, math.sin(a) * 0.24), 0.19, "#8a5836", seg=10)
    t.done(1150)

    t = Prop("palmB")  # a stout cycad, trunk like a pineapple
    trunk = lambda p: (np.hypot(p[:, 0], p[:, 2]) - (0.33 + 0.15 * np.sin(np.clip(p[:, 1] / 2.9, 0, 1) * 2.7) + 0.2 * np.clip(1 - p[:, 1] / 0.45, 0, 1) ** 2) - 0.035 * np.sin(ang(p) * 7 + p[:, 1] * 5.5) * np.sin(ang(p) * 7 - p[:, 1] * 5.5)) * 0.85
    t.soft(ground(lambda p: smax(trunk(p), p[:, 1] - 2.75, 0.4)), "#a06c46", vox=0.075, lo=(-.85, -.05, -.85), hi=(.85, 2.95, .85),
           paint=[("#d6a26c", lambda p: step(0.1, 0.8, np.sin(ang(p) * 7 + p[:, 1] * 5.5) * np.sin(ang(p) * 7 - p[:, 1] * 5.5)))])
    for i in range(11):
        k = i % 2
        frond(t, (0, 2.62, 0), PI2 * i / 11, 2.15 - 0.45 * k, 0.21, 1.25 + 0.5 * k, 1.5 - 0.8 * k, "#3f9f5a" if k else "#54b866", "#93dd72")
    t.dot((0, 2.95, 0), (0.24, 0.36, 0.24), "#ffb43f", seg=10)
    t.done(1200)

    t = Prop("palmC")  # two friends leaning apart
    for s, H, L in ((1, 4.4, 1.0), (-1, 3.2, 0.95)):
        q = [(s * (0.1 + L * (i / 6) ** 1.6), H * i / 6, 0.12 * s * math.sin(i * 0.8)) for i in range(7)]
        t.soft(ground(chain(q, [0.24, 0.215, 0.2, 0.185, 0.17, 0.16, 0.15], 0.018, 11)), "#c79262", vox=0.065, lo=(-1.4, -.05, -.5), hi=(1.4, 4.6, .5),
               paint=[("#9a6742", lambda p: 0.7 * step(-0.2, 0.7, np.sin(p[:, 1] * 11 + 2.6)))])
        for i in range(7):
            frond(t, q[-1], PI2 * i / 7 + s, 1.75 + 0.2 * (i % 2), 0.31, 0.5 + 0.2 * (i % 2), 1.35, "#4db35c" if i % 2 else "#69c867", "#a2e27a", n=9)
    t.done(1300)


def skirt(y0, y1, R, k, tw=0.0):
    """one layer of a fir: a rounded cone with a wavy hem"""
    def f(p):
        a, r = ang(p), np.hypot(p[:, 0], p[:, 2])
        u = np.clip((p[:, 1] - y0) / (y1 - y0), -0.2, 1)
        hem = y0 + 0.11 * R * np.cos(a * k + tw)
        d = (r - R * (1 - u) ** 0.82 * (1 + 0.05 * np.cos(a * k + tw)) - 0.03) * 0.66
        return smax(smax(d, (hem - p[:, 1]) * 0.8, 0.16), p[:, 1] - y1, 0.1)
    return f


def fir(name, tiers, snow, tris, trunk="#a06c46"):
    t = Prop(name)
    t.soft(ground(union(cap((0, 0, 0), (0, 1.7, 0), 0.24, 0.18), ell((0, 0, 0), (0.42, 0.16, 0.42)), k=0.2)), trunk, vox=0.07, near=((0, 0.8, 0), 1.0))
    f = union(*[skirt(*q) for q in tiers], k=0.06)
    H = tiers[-1][1]
    rim = lambda p: step(0.55, 1.0, np.max(np.stack([np.where((p[:, 1] > y0 - 0.2) & (p[:, 1] < y0 + 0.5), np.hypot(p[:, 0], p[:, 2]) / R, 0) for y0, _, R, *_ in tiers], 1), axis=1))
    if snow:
        t.soft(f, "#3f9a78", LEAF, vox=0.075, lo=(-1.9, .6, -1.9), hi=(1.9, H + .1, 1.9), floor=False, ao=0.5,
               npaint=[("#ffffff", lambda p, n: step(0.26, 0.44, n[:, 1] + 0.12 * np.sin(ang(p) * 5 + p[:, 1] * 3)))])
    else:
        t.soft(f, "#c3cfcb", TLEAF, vox=0.075, lo=(-1.9, .6, -1.9), hi=(1.9, H + .1, 1.9), floor=False, ao=0.5, paint=[("#ffffff", rim), ("#fffbd8", lambda p: 0.8 * step(H * 0.55, H, p[:, 1]))])
    t.done(tris)


def conifers():
    fir("coniferA", [(1.15, 3.2, 1.55, 9), (2.35, 4.4, 1.28, 8, 1), (3.5, 5.4, 0.98, 7, 2), (4.55, 6.2, 0.66, 6)], False, 900)
    fir("coniferB", [(1.0, 2.6, 1.15, 8), (1.9, 3.5, 1.05, 7, 1), (2.8, 4.4, 0.9, 7, 2), (3.7, 5.25, 0.72, 6), (4.55, 6.15, 0.52, 5, 1)], False, 900)
    fir("snowTreeA", [(0.8, 2.9, 1.5, 8), (2.05, 4.0, 1.2, 7, 1), (3.2, 5.05, 0.85, 6, 2)], True, 850)
    fir("snowTreeB", [(0.75, 2.3, 1.2, 8), (1.6, 3.1, 1.05, 7, 1), (2.5, 4.0, 0.86, 6, 2), (3.35, 5.0, 0.6, 5)], True, 850)

    t = Prop("coniferC")  # monkey puzzle: a tall trunk and an umbrella of puffs
    t.soft(ground(union(chain([(0, 0, 0), (0.05, 1.5, 0), (-0.04, 3, 0), (0, 4.9, 0)], [0.27, 0.22, 0.19, 0.13], 0.014, 12), ell((0, 0, 0), (0.44, 0.17, 0.44)), k=0.2)), "#a9744d", vox=0.065, lo=(-.5, -.05, -.5), hi=(.5, 5.1, .5),
           paint=[("#8a5a3c", lambda p: 0.6 * step(0.1, 0.8, np.sin(p[:, 1] * 12 + 2.6)))])
    puffs = [ell((0, 5.75, 0), (0.62, 0.42, 0.62))]
    for n, r, y, s, a0 in ((6, 1.12, 5.2, 0.52, 0.0), (7, 1.42, 4.35, 0.5, 0.4), (4, 0.95, 3.3, 0.36, 0.2)):
        for a, c in around(n, r, y, a0):
            puffs.append(ell(c, (s, s * 0.62, s)))
            t.rod([(0, y - 0.55, 0), (c[0] * 0.55, y - 0.35, c[2] * 0.55), (c[0] * 0.95, y - 0.1, c[2] * 0.95)], 0.07, "#a9744d", r1=0.045, seg=5)
    f = union(*puffs, k=0.12)
    t.soft(f, "#d0dad4", TLEAF, vox=0.08, lo=(-2.1, 2.9, -2.1), hi=(2.1, 6.3, 2.1), floor=False, ao=0.5, npaint=[("#ffffff", lambda p, n: step(0.0, 0.7, n[:, 1]))])
    t.done(1250)


def leafy():
    def crown(t, blobs, k=0.2, vox=0.085, **kw):
        f = lump(union(*[ell(c, r) for c, r in blobs], k=k), 0.025, 5.5, 3)
        t.soft(f, "#c2d2b6", TLEAF, vox=vox, floor=False, ao=0.6, npaint=[("#ffffff", lambda p, n: step(-0.25, 0.75, n[:, 1])), ("#fffbc4", lambda p, n: 0.8 * step(0.45, 1.0, n[:, 1]))], size=3.4, **kw)
        return f
    t = Prop("treeA")
    t.soft(ground(union(cap((0, 0, 0), (0.08, 2.5, 0), 0.32, 0.2), cap((0.05, 1.6, 0), (0.8, 2.6, 0.1), 0.13, 0.1), cap((0.03, 1.8, 0), (-0.7, 2.7, -0.1), 0.12, 0.09), *[cap((0, 0.12, 0), c, 0.15, 0.08) for _, c in around(5, 0.55, 0.03)], k=0.22)), BROWN, vox=0.07, near=((0, 1.4, 0), 1.6))
    crown(t, [((0, 3.75, 0), 1.2), ((-0.95, 3.05, 0.2), 0.82), ((1.0, 3.05, 0.1), 0.86), ((0.2, 4.4, -0.1), 0.72), ((0.15, 2.95, 0.8), 0.7), ((-0.1, 3.0, -0.85), 0.72)])
    t.done(1000)

    t = Prop("treeB")  # an umbrella tree
    t.soft(ground(union(chain([(0, 0, 0), (0.1, 1.2, 0), (0, 2.2, 0)], [0.3, 0.22, 0.22]), cap((0, 2.1, 0), (1.25, 3.6, 0.2), 0.16, 0.1), cap((0, 2.1, 0), (-1.2, 3.35, 0.3), 0.15, 0.1), cap((0, 2.1, 0), (0.1, 3.9, -0.7), 0.15, 0.09), ell((0, 0, 0), (0.5, 0.18, 0.5)), k=0.2)), "#b5794f", vox=0.07, lo=(-1.4, -.05, -1), hi=(1.5, 4.1, .8))
    crown(t, [((1.2, 3.85, 0.2), (1.05, 0.55, 0.95)), ((-1.2, 3.6, 0.35), (1.0, 0.52, 0.9)), ((0.05, 4.4, -0.5), (1.25, 0.6, 1.1)), ((0.1, 3.75, 0.95), (0.8, 0.42, 0.7))], k=0.12)
    t.done(1000)

    t = Prop("treeC")  # a round one full of fruit
    t.soft(ground(union(cap((0, 0, 0), (0, 2.1, 0), 0.34, 0.24), *[cap((0, 0.12, 0), c, 0.15, 0.08) for _, c in around(5, 0.55, 0.03, 0.5)], k=0.22)), BROWN, vox=0.07, near=((0, 1.1, 0), 1.3))
    f = crown(t, [((0, 3.3, 0), (1.5, 1.45, 1.45)), ((-0.75, 2.6, 0.5), 0.75), ((0.8, 2.65, 0.4), 0.75), ((0.1, 2.6, -0.8), 0.75), ((0, 4.35, 0), 0.75)], k=0.35)
    for i, (a, y) in enumerate([(0.3, 2.7), (1.1, 3.6), (1.9, 2.9), (2.7, 3.7), (3.6, 2.8), (4.4, 3.5), (5.1, 2.75), (5.8, 3.8)]):
        d = V(math.cos(a), 0, math.sin(a))
        for r in np.linspace(2.2, 0.6, 60):
            q = V(0, y, 0) + d * r
            if f(q[None])[0] < 0.02:
                break
        t.dot(q, 0.15, "#ff6a5c", SHINY, 10)
        t.dot(q + V(0, 0.15, 0), (0.07, 0.03, 0.07), "#4f9f45", seg=6)
    t.done(1300)


# ------------------------------------------------------------------ small plants
def ferns():
    for name, n, seed in (("fernA", 9, 0), ("fernB", 8, 1)):
        t = Prop(name)
        for i in range(n):
            a = PI2 * i / n + seed
            k = i % 2
            L, h = 1.12 - 0.16 * k, 0.72 + 0.32 * k
            m = 9
            path = [(math.cos(a) * L * u * (1 - 0.1 * u), 0.03 + h * math.sin(u * 2.35), math.sin(a) * L * u * (1 - 0.1 * u)) for u in np.linspace(0, 1, m)]
            ws = [0.03] + [(0.135 * math.sin(math.pi * (0.2 + 0.76 * j / m)) + 0.015) * (1.0 if j % 2 else 0.62) for j in range(1, m)]
            ws[-1] = 0.012
            t.blade(path, ws, "#4fb457" if k else "#3da04f", "#7fd063", "#a8e573", thick=0.018, fold=0.4, base="#2f7f45")
        if seed:  # a curled young shoot
            t.rod([(0, 0, 0), (0.02, 0.35, 0), (0.0, 0.62, 0.02), (0.08, 0.76, 0.03), (0.2, 0.74, 0.03), (0.2, 0.63, 0.03), (0.13, 0.62, 0.03)], 0.04, "#b7e97c", r1=0.022, mat=LEAF, seg=5)
        t.done(720)


def bushes():
    for name, bl in (("bushA", [((0, 0.42, 0), (0.62, 0.55, 0.6)), ((-0.55, 0.34, 0.08), 0.42), ((0.55, 0.36, 0.05), 0.44), ((0.2, 0.72, -0.08), 0.38), ((-0.25, 0.62, 0.12), 0.36), ((0.05, 0.3, 0.5), 0.36), ((0, 0.3, -0.5), 0.36)]),
                     ("bushB", [((0, 0.36, 0), (0.8, 0.42, 0.62)), ((-0.42, 0.6, 0), 0.4), ((0.35, 0.68, -0.05), 0.42), ((0.75, 0.28, 0.1), 0.3), ((-0.15, 0.32, 0.45), 0.36), ((0.1, 0.32, -0.42), 0.36)])):
        t = Prop(name)
        f = lump(union(*[ell(c, r) for c, r in bl], k=0.1), 0.012, 9, 2)
        t.soft(ground(f), "#3d9d55", LEAF, vox=0.05, size=1.3, npaint=[("#6cc963", lambda p, n: step(-0.2, 0.7, n[:, 1])), ("#a4e272", lambda p, n: 0.7 * step(0.55, 1.0, n[:, 1]))])
        for i in range(11):
            a, y = i * 2.4 + 0.3, 0.34 + 0.055 * i
            d = V(math.cos(a), 0, math.sin(a))
            for r in np.linspace(1.4, 0, 90):
                q = V(0, y, 0) + d * r
                if f(q[None])[0] < 0.015:
                    break
            t.dot(q, 0.085, "#ffffff", TINTG, 8)
        t.done(900)
    t = Prop("bushFlower")  # the same kind of bush in bloom
    f = lump(union(ell((0, 0.4, 0), (0.8, 0.5, 0.7)), ell((-0.35, 0.62, 0.1), 0.42), ell((0.4, 0.55, -0.05), 0.42), k=0.12), 0.012, 9, 4)
    t.soft(ground(f), "#3d9d55", LEAF, vox=0.05, size=1.3, npaint=[("#74ce66", lambda p, n: step(-0.2, 0.8, n[:, 1]))])
    for i in range(9):
        a, y = i * 2.4, 0.36 + 0.07 * i
        d = V(math.cos(a), 0, math.sin(a))
        for r in np.linspace(1.4, 0, 90):
            q = V(0, y, 0) + d * r
            if f(q[None])[0] < 0.0:
                break
        n = grad(f, q[None])[0]
        s = np.cross(n, V(0, 1, 0.1)); s /= np.linalg.norm(s)
        b = np.cross(s, n)
        R = np.stack([s, n, b], 1)
        for j in range(5):
            w = PI2 * j / 5
            t.dot(q + n * 0.03 + s * math.cos(w) * 0.085 + b * math.sin(w) * 0.085, (0.07, 0.03, 0.07), "#ffffff", TINT, 6, R)
        t.dot(q + n * 0.055, 0.045, "#ffd84d", seg=6)
    t.done(1100)


def bigleaf(t, stem, c, r, tilt, turn, col, mid, n=7):
    """one huge heart-shaped jungle leaf on a stem that ends at c"""
    t.rod(stem, 0.055, "#6fc25c", r1=0.035, mat=LEAF, seg=5)
    d = V(math.cos(turn), 0, math.sin(turn))
    path, ws = [], []
    for i in range(n):
        u = i / (n - 1)
        x = (u - 0.22) * 2 * r
        path.append(V(*c) + d * x * math.cos(tilt * (0.5 + u)) - V(0, 1, 0) * x * math.sin(tilt * (0.5 + u)))
        ws.append(max(0.02, r * 0.74 * math.sin(math.pi * min(1, 0.13 + 0.87 * u)) ** 0.7 * (1 - 0.25 * u)))
    t.blade(path, ws, col, mid, None, thick=0.045, fold=0.22, m=6)


def jungle():
    t = Prop("bigLeaf")  # elephant ears
    for i, (a, h, L, r) in enumerate([(0.2, 1.75, 0.55, 0.62), (1.5, 1.35, 0.8, 0.6), (2.7, 1.9, 0.5, 0.6), (3.9, 1.25, 0.85, 0.62), (5.0, 1.55, 0.7, 0.66), (0.9, 0.7, 0.95, 0.5), (3.3, 0.65, 1.0, 0.48)]):
        c = (math.cos(a) * L, h, math.sin(a) * L)
        bigleaf(t, [(math.cos(a) * 0.05, 0, math.sin(a) * 0.05), (c[0] * 0.45, h * 0.65, c[2] * 0.45), c], c, r, 0.75, a, "#2f9355" if i % 2 else "#3fa95d", "#9be07c")
    t.done(620)

    t = Prop("banana")  # tall paddles and a bunch of bananas
    t.soft(ground(cap((0, 0, 0), (0, 1.5, 0), 0.24, 0.15)), "#a8c46a", vox=0.06, near=((0, .8, 0), 1.0), paint=[("#86a552", lambda p: 0.6 * step(0, 0.7, np.sin(p[:, 1] * 9)))])
    for i in range(7):
        a, k = PI2 * i / 7, i % 2
        L, lift = 1.85, 1.75 + 0.5 * k
        path = [(math.cos(a) * L * u ** 1.15, 1.35 + lift * math.sin(u * 2.0) - 0.55 * u ** 3, math.sin(a) * L * u ** 1.15) for u in np.linspace(0, 1, 9)]
        ws = [0.03, 0.04] + [0.37 * math.sin(math.pi * (0.2 + 0.78 * j / 7)) ** 0.6 for j in range(1, 7)] + [0.03]
        t.blade(path, ws, "#4cb35c" if k else "#62c566", "#c3ee88", "#b9e66f", thick=0.04, fold=0.3)
    for i in range(9):
        a = i * 0.7
        y = 1.55 - 0.055 * i
        t.rod([(0.2 + 0.1 * math.cos(a), y, 0.22 + 0.1 * math.sin(a)), (0.2 + 0.2 * math.cos(a), y - 0.1, 0.22 + 0.2 * math.sin(a)), (0.2 + 0.21 * math.cos(a), y + 0.06, 0.22 + 0.21 * math.sin(a))], 0.045, "#ffd84a", r1=0.03, seg=5)
    t.done(1000)

    t = Prop("bamboo")
    for i, (x, z, h) in enumerate([(0, 0, 5), (0.35, 0.15, 4.2), (-0.3, 0.2, 4.6), (0.1, -0.35, 3.7)]):
        lean = 0.35 * (1 if x >= 0 else -1)
        q = [(x + lean * (y / 5) ** 2, y, z) for y in np.linspace(0, h, 7)]
        prof = []
        for j in range(6):
            t.rod([V(*q[j]) + V(0, 0.02, 0), V(*q[j + 1])], 0.1 - 0.008 * j, "#a9d468" if (i + j) % 2 else "#93c45c", r1=0.09 - 0.008 * j, mat=LEAF, seg=7)
        for j in range(5):
            b, y = i + j * 2.3, h * (0.5 + 0.12 * j)
            o = V(x + lean * (y / 5) ** 2, y, z)
            t.blade([o + V(math.cos(b) * L, 0.12 - 0.5 * L * L, math.sin(b) * L) for L in (0, 0.2, 0.42, 0.68)], [0.02, 0.1, 0.085, 0.01], "#5dbb5a", "#a9e37a", thick=0.02)
    t.done(750)

    t = Prop("vine")  # hangs down from y = 0, 4 long
    q = [(0.12 * math.sin(i * 0.9), -4.0 * i / 9, 0.1 * math.cos(i * 1.2)) for i in range(10)]
    t.rod(q, 0.045, "#3f8f4c", r1=0.025, seg=5)
    for i in range(1, 10):
        a = i * 2.1
        o = V(*q[i])
        t.blade([o + V(math.cos(a) * L, 0.06 - 0.6 * L, math.sin(a) * L) for L in (0, 0.13, 0.28, 0.42)], [0.02, 0.14, 0.12, 0.012], "#4db35a", "#97dd76", thick=0.02, mat=SKIN)
    for i in (3, 6, 9):
        o = V(*q[i])
        for j in range(5):
            w = PI2 * j / 5
            t.dot(o + V(math.cos(w) * 0.09, 0.02 * j, 0.1 + math.sin(w) * 0.09 * 0.4), (0.07, 0.07, 0.035), "#ff8fc0", seg=6)
        t.dot(o + V(0, 0.03, 0.15), 0.04, "#ffe066", seg=6)
    t.done(620)

    t = Prop("jungleFlowerLeaves")  # leaves under the giant flower
    for i in range(6):
        a = PI2 * i / 6 + 0.3
        t.blade([(math.cos(a) * L, 0.04 + 0.45 * math.sin(L * 2.1), math.sin(a) * L) for L in (0.05, 0.3, 0.6, 0.95, 1.2)], [0.08, 0.25, 0.3, 0.18, 0.02], "#3a9d56", "#8bd772", thick=0.03, m=6)
    t.done(300)
    t = Prop("jungleFlower")  # five fat petals round a yellow middle, opens and closes in the game
    for i in range(6):
        a = PI2 * i / 6
        R = rot(rz=24) if False else None
        t.blade([(math.cos(a) * L, 0.16 + 0.34 * math.sin(L * 1.9), math.sin(a) * L) for L in (0.12, 0.35, 0.6, 0.85, 1.02)], [0.16, 0.3, 0.36, 0.26, 0.05], "#ffffff", "#ffd9e6", thick=0.07, fold=-0.12, m=6, mat=TINT)
    t.soft(lump(ell((0, 0.3, 0), (0.27, 0.22, 0.27)), 0.02, 26, 1), "#ffcf3f", vox=0.035, near=((0, .3, 0), .4), floor=False, paint=[("#ff9f3a", down(0.2, 0.4))])
    t.done(620)

    t = Prop("reeds")  # bulrushes for the edge of a pond
    for i, (x, z, h) in enumerate([(0, 0, 1.5), (0.18, 0.1, 1.2), (-0.16, 0.08, 1.35), (0.05, -0.16, 1.05)]):
        t.rod([(x, 0, z), (x * 1.3, h * 0.6, z * 1.3), (x * 1.6, h, z * 1.6)], 0.022, "#7fbf5a", mat=LEAF, seg=5)
        t.dot((x * 1.6, h + 0.05, z * 1.6), (0.065, 0.2, 0.065), "#9a6238", LEAF, 8)
    for i in range(7):
        a = i * 0.9
        t.blade([(math.cos(a) * (0.08 + 0.35 * u * u), 1.25 * u, math.sin(a) * (0.08 + 0.35 * u * u)) for u in (0, 0.35, 0.7, 1)], [0.05, 0.065, 0.05, 0.008], "#5bb45a", "#8bd46e", "#b5e67c", thick=0.015)
    t.done(420)

    t = Prop("lily")  # a lily pad with a flower
    pad = lambda p: smax(smax(np.hypot(p[:, 0], p[:, 2]) - 0.62, np.abs(p[:, 1] - 0.05 - 0.07 * step(0.45, 0.62, np.hypot(p[:, 0], p[:, 2]))) - 0.03, 0.03), 0.09 - np.abs(((ang(p) - 0.7 + math.pi) % PI2) - math.pi) * np.hypot(p[:, 0], p[:, 2]) * 0.8 - (np.hypot(p[:, 0], p[:, 2]) < 0.1) * 0.0, 0.02)
    t.soft(pad, "#4fae5c", vox=0.03, near=((0, .05, 0), .72), floor=False, paint=[("#8fdc74", lambda p: 0.8 * step(0.4, 0.6, np.hypot(p[:, 0], p[:, 2])))])
    for ring, n, r, y, h in ((0, 7, 0.17, 0.12, 0.13), (1, 5, 0.09, 0.17, 0.16)):
        for a, c in around(n, r, y, ring * 0.4):
            t.dot(V(*c) + V(-0.12, 0, -0.1), (0.06, h, 0.04), "#ffb3d6" if ring == 0 else "#ffe0ee", seg=7, R=rot(ry=90 - math.degrees(a)) @ rot(rx=42 - 18 * ring))
    t.dot((-0.12, 0.2, -0.1), 0.05, "#ffd84d", seg=7)
    t.done(620)


def meadow():
    t = Prop("grassTuft")
    for i, (a, L, h) in enumerate([(0, .1, .42), (0.9, .2, .34), (1.9, .16, .38), (2.8, .22, .3), (3.7, .14, .4), (4.6, .22, .3), (5.5, .18, .34)]):
        t.blade([(math.cos(a) * L * (0.25 + u * u), h * u, math.sin(a) * L * (0.25 + u * u)) for u in (0, 0.5, 1)], [0.035, 0.032, 0.005], "#6cc152" if i % 2 else "#58ad4c", "#8bd765", "#b5e974", thick=0.014)
    t.done(200)
    for name, petals, pr, h in (("flowerDaisy", 8, (0.1, 0.03, 0.055), 0.5), ("flowerRound", 5, (0.095, 0.035, 0.09), 0.42)):
        t = Prop(name)
        for i, (x, z, k) in enumerate([(0, 0, 1.0), (0.2, 0.12, 0.72), (-0.16, 0.16, 0.6)]):
            H = h * k
            t.rod([(x * 0.5, 0, z * 0.5), (x * 0.9, H * 0.6, z * 0.9), (x, H, z)], 0.017, "#57b255", mat=LEAF, seg=5)
            R = rot(rx=28 - 10 * i, rz=-14 * (i - 1))
            for a, c in around(petals, 0.11 * k + 0.02, 0):
                t.dot(V(x, H, z) + R @ V(*c), tuple(q * k for q in pr), "#ffffff", TLEAF, 6, R @ rot(ry=-math.degrees(a)))
            t.dot(V(x, H, z) + R @ V(0, 0.025, 0), (0.06 * k, 0.04 * k, 0.06 * k), "#ffd23f", LEAF, 7)
        for a in (0.6, 2.8, 4.6):
            t.blade([(math.cos(a) * L, 0.22 * math.sin(L * 9), math.sin(a) * L) for L in (0.0, 0.1, 0.22)], [0.02, 0.05, 0.006], "#5bb857", "#96db72", thick=0.012)
        t.done(620)
    t = Prop("tulip")
    t.rod([(0, 0, 0), (0.02, 0.25, 0), (0, 0.48, 0)], 0.022, "#57b255", mat=LEAF, seg=6)
    cupf = lambda p: smax(ell((0, 0.6, 0), (0.13, 0.17, 0.13))(p), p[:, 1] - 0.66 - 0.05 * np.cos(ang(p) * 6), 0.02)
    t.soft(cupf, "#e2e2e6", TLEAF, vox=0.028, near=((0, .58, 0), .22), floor=False, ao=0.1, paint=[("#ffffff", up(0.45, 0.62))])
    for a in (0.4, 3.4):
        t.blade([(math.cos(a) * (0.02 + 0.16 * u), 0.4 * u, math.sin(a) * (0.02 + 0.16 * u)) for u in (0, 0.35, 0.7, 1)], [0.03, 0.065, 0.05, 0.006], "#4fae58", "#8fd873", thick=0.014)
    t.done(320)


def mushrooms():
    t = Prop("shroom")  # 0.62 high, cap 0.6 wide
    t.soft(ground(union(cap((0, 0.04, 0), (0, 0.36, 0), 0.105, 0.075), ell((0, 0.03, 0), (0.15, 0.07, 0.15)), k=0.05)), CREAM, vox=0.03, near=((0, .2, 0), .28), ao=0.15)
    capf = lambda p: smax(smax(ell((0, 0.36, 0), (0.3, 0.27, 0.3))(p), -ell((0, 0.28, 0), (0.25, 0.1, 0.25))(p), 0.04), 0.31 - p[:, 1], 0.04)
    t.soft(capf, "#ffffff", TINTG, vox=0.03, near=((0, .45, 0), .36), floor=False, ao=0.12, npaint=[("#fff0d8", lambda p, n: step(0.1, 0.5, -n[:, 1])), ("#ddd5e2", lambda p, n: 0.6 * (1 - step(0.32, 0.42, p[:, 1])))])
    for a, h, r in ((0.5, 0.5, 0.05), (1.8, 0.46, 0.04), (2.9, 0.52, 0.055), (4.2, 0.47, 0.045), (5.4, 0.49, 0.04), (0, 0.625, 0.055)):
        d = 0.3 * math.sqrt(max(0, 1 - ((h - 0.36) / 0.27) ** 2))
        n = V(math.cos(a) * d / 0.09, (h - 0.36) / 0.073, math.sin(a) * d / 0.09); n /= np.linalg.norm(n)
        s = np.cross(n, V(0.1, 0, 1)); s /= np.linalg.norm(s)
        t.dot((math.cos(a) * d, h, math.sin(a) * d), (r, r * 0.4, r), "#fffaf0", SHINY, 7, np.stack([s, n, np.cross(s, n)], 1))
    t.done(460)

    t = Prop("bounceStem")  # the trampoline mushroom: 1.5 high, the cap is separate and squashes
    t.soft(ground(union(cap((0, 0.1, 0), (0, 0.95, 0), 0.42, 0.34), ell((0, 0.05, 0), (0.62, 0.22, 0.62)), k=0.2)), CREAM, vox=0.06, near=((0, .5, 0), .75), paint=[("#f2d9b4", down(0.05, 0.6))])
    face(t, 0.56, 0.41, 1.25)
    for a, c in around(7, 0.78, 0.0, 0.3):
        t.dot(c, (0.13, 0.1, 0.12), "#8fd16a" if int(a * 3) % 2 else "#6fbf5c", seg=7)
    t.done(700)
    t = Prop("bounceCap")  # origin where it sits on the stem (y = 0.85 in the game)
    capf = lambda p: smax(smax(ell((0, 0.05, 0), (1.25, 0.68, 1.25))(p), -ell((0, -0.08, 0), (1.05, 0.24, 1.05))(p), 0.1), -0.06 - p[:, 1], 0.12)
    t.soft(capf, "#ffffff", TINTG, vox=0.075, near=((0, .2, 0), 1.35), floor=False, ao=0.3, npaint=[("#ffe9cc", lambda p, n: step(0.1, 0.5, -n[:, 1]))])
    for a, h, r in ((0.5, 0.4, 0.2), (1.7, 0.3, 0.16), (2.8, 0.44, 0.22), (4.0, 0.3, 0.18), (5.2, 0.42, 0.17), (0, 0.72, 0.22)):
        d = 1.25 * math.sqrt(max(0, 1 - ((h - 0.05) / 0.68) ** 2))
        n = V(math.cos(a) * d / 1.56, (h - 0.05) / 0.46, math.sin(a) * d / 1.56); n /= np.linalg.norm(n)
        s = np.cross(n, V(0.1, 0, 1)); s /= np.linalg.norm(s)
        t.dot((math.cos(a) * d, h, math.sin(a) * d), (r, r * 0.3, r), "#fffaf0", SHINY, 12, np.stack([s, n, np.cross(s, n)], 1))
    t.done(1100)


# ------------------------------------------------------------------ rocks, mountains
def rocks():
    pat = [("#ffffff", lambda p, n: step(0.0, 0.8, n[:, 1]))]
    for name, parts, seed in (
        ("rockA", [ell((0, 0.4, 0), (0.78, 0.56, 0.66)), ell((0.35, 0.3, 0.2), (0.45, 0.4, 0.42))], 1),
        ("rockB", [ell((-0.12, 0.45, 0), (0.62, 0.6, 0.6)), ell((0.45, 0.22, 0.1), (0.42, 0.34, 0.4))], 2),
        ("rockC", [ell((0, 0.28, 0), (0.88, 0.42, 0.6)), ell((-0.3, 0.42, -0.1), (0.42, 0.4, 0.4))], 5)):
        t = Prop(name)
        o = np.random.default_rng(seed)
        planes = []
        for _ in range(9):  # softly cut corners
            n = o.normal(size=3); n[1] = abs(n[1]) * 0.8; n /= np.linalg.norm(n)
            planes.append((n.astype(F), 0.5 + 0.08 * o.random()))
        f = union(*parts, k=0.12)
        def g(p, planes=planes, f=f):
            d = f(p)
            for n, h in planes:
                d = smax(d, (p - V(0, 0.36, 0)) @ n - h, 0.09)
            return d
        t.soft(ground(g), "#c9c6d2", TINT, vox=0.06, near=((0, .45, 0), 1.0), ao=0.4, npaint=pat)
        t.done(210)
    t = Prop("boulder")  # radius 1, 1.75 high
    f = lump(union(ell((0, 0.78, 0), (1.0, 0.92, 0.98)), ell((0.5, 1.28, 0.2), (0.5, 0.44, 0.48)), ell((-0.6, 0.3, 0.4), (0.5, 0.4, 0.5)), k=0.14), 0.03, 4, 6)
    t.soft(ground(f), "#c4c0cf", TINT, vox=0.08, near=((0, .85, 0), 1.25), npaint=pat)
    t.done(420)
    t = Prop("mossCap")  # a soft green top for the boulder
    t.soft(lambda p: smax(f(p) - 0.05, (1.12 + 0.12 * np.sin(ang(p) * 5) - p[:, 1]) * 0.8, 0.08), "#6fc25a", vox=0.07, near=((0, 1.2, 0), 1.2), floor=False, npaint=[("#a5e070", lambda p, n: step(0.3, 0.9, n[:, 1]))])
    t.done(260)

    t = Prop("arch")  # a stone gate, 5 wide, 4.2 high, opening 2.6
    ring = lambda p: (np.hypot(np.hypot(p[:, 0] / 1.0, np.maximum(p[:, 1] - 1.6, 0)) - 1.9, p[:, 2] * 0.9) - 0.62 - 0.1 * np.sin(p[:, 1] * 2 + p[:, 0]))
    f = lump(union(ring, ell((-2, 0, 0.2), (1.0, 0.8, 0.95)), ell((2.1, 0, 0), (1.05, 0.6, 1.0)), k=0.3), 0.06, 2.6, 7)
    t.soft(ground(f), "#c4c0cf", TINT, vox=0.13, lo=(-3.3, -.1, -1.2), hi=(3.3, 4.5, 1.3), npaint=pat)
    t.soft(lambda p: smax(f(p) - 0.06, (3.35 + 0.2 * np.sin(p[:, 0] * 4) - p[:, 1]) * 0.8, 0.1), "#6fc25a", vox=0.12, lo=(-2.6, 2.9, -1.2), hi=(2.6, 4.6, 1.3), floor=False, npaint=[("#a5e070", lambda p, n: step(0.3, 0.9, n[:, 1]))])
    t.done(1300)

    t = Prop("mesa")  # striped desert table, radius 1, height 1: scale it
    prof = lambda p: 0.72 + 0.28 * np.clip(1 - p[:, 1], 0, 1) ** 1.5 + 0.03 * np.sin(p[:, 1] * 34) + 0.05 * np.sin(ang(p) * 5) + 0.03 * np.sin(ang(p) * 11 + 1)
    f = lambda p: smax((np.hypot(p[:, 0], p[:, 2]) - prof(p)) * 0.75, p[:, 1] - 1.0, 0.09)
    band = lambda y, w: (lambda p: 1 - step(w * 0.7, w, np.abs(p[:, 1] + 0.015 * np.sin(ang(p) * 4) - y)))
    t.soft(ground(f), "#d58858", vox=0.055, near=((0, .5, 0), 1.2), ao=0.2, paint=[("#f0c18d", band(0.3, 0.07)), ("#c06f49", band(0.5, 0.06)), ("#f5d3a3", band(0.72, 0.06)), ("#e9a872", up(0.93, 0.99))])
    t.done(700)
    t = Prop("stalagmite")  # radius 0.5, height 1
    t.soft(ground(lambda p: (np.hypot(p[:, 0], p[:, 2]) - 0.05 - 0.42 * np.clip(1 - p[:, 1], 0, 1) ** 1.6 - 0.025 * np.sin(p[:, 1] * 17)) * 0.7 if False else smax((np.hypot(p[:, 0], p[:, 2]) - 0.05 - 0.42 * np.clip(1 - p[:, 1], 0, 1) ** 1.6 - 0.025 * np.sin(p[:, 1] * 17)) * 0.7, p[:, 1] - 1.0, 0.06)), "#c9c2cc", TINT, vox=0.05, near=((0, .5, 0), .62), paint=[("#ffffff", up(0.3, 1.0))])
    t.done(260)
    t = Prop("caveWall")  # a tall soft rock for rings of cave wall: radius 1, height 1.4
    t.soft(ground(lump(union(ell((0, 0.4, 0), (1.0, 1.0, 0.95)), ell((0.45, 0.2, 0.35), (0.6, 0.7, 0.6)), ell((-0.4, 0.3, 0.3), (0.6, 0.8, 0.6)), k=0.12), 0.05, 4.5, 3)), "#bdb6c4", TINT, vox=0.085, near=((0, .6, 0), 1.3), paint=[("#ffffff", up(0.2, 1.3))])
    t.done(330)


def mountains():
    def ridge(peaks, seed):
        o = np.random.default_rng(seed).uniform(0, 6.28, 4)
        def f(p):
            d = None
            for x, z, h, R in peaks:
                q = np.hypot(p[:, 0] - x, p[:, 2] - z)
                a = np.arctan2(p[:, 2] - z, p[:, 0] - x)
                u = np.clip(p[:, 1] / h, 0, 1)
                w = R * (1 - u) ** 0.86 * (1 + (0.09 * np.sin(a * 5 + o[0]) + 0.05 * np.sin(a * 9 + o[1])) * (1 - 0.6 * u)) + 0.02
                e = smax((q - w) * 0.6, p[:, 1] - h, 0.08)
                d = e if d is None else smin(d, e, 0.1)
            return d
        return f
    # radius about 1, height 1: scale it. Forest feet, blue-green rock, snow on top
    for name, peaks, seed in (("mountainA", [(0, 0, 1.0, 0.95), (0.55, 0.15, 0.55, 0.6)], 1), ("mountainB", [(-0.22, 0, 0.85, 0.75), (0.38, 0.05, 1.0, 0.72), (0, 0.4, 0.45, 0.6)], 2), ("mountainC", [(0, 0, 0.8, 1.05), (-0.5, 0.2, 0.5, 0.6)], 3)):
        t = Prop(name)
        f = ridge(peaks, seed)
        snow = lambda p: step(0.0, 0.05, p[:, 1] - 0.68 - 0.06 * np.sin(ang(p) * 6 + seed) - 0.03 * np.sin(ang(p) * 13))
        t.soft(ground(f), "#8fa9b8", vox=0.05, lo=(-1.4, 0, -1.4), hi=(1.4, 1.1, 1.4), ao=0.35,
               paint=[("#7fb98a", down(0.12, 0.5)), ("#6fb56a", down(0.0, 0.25))], npaint=[("#b7cad4", lambda p, n: 0.6 * step(0.35, 0.6, p[:, 1]) * step(0.2, 0.7, n[:, 0])), ("#ffffff", lambda p, n: snow(p))])
        t.done(700)


def volcano():
    """height 1, foot radius 1.15: the game scales it. lava apart, so that it can glow or be left out"""
    n = lambda p: np.sin(ang(p) * 6 + 2.5 * p[:, 1]) + 0.5 * np.sin(ang(p) * 13 - 3 * p[:, 1])
    LAVA = [(1.35, 0.78, 0.055), (2.15, 0.4, 0.04), (0.55, 0.5, 0.045), (3.3, 0.6, 0.05), (4.5, 0.7, 0.05), (5.5, 0.35, 0.04)]
    def path(p, a, y1, w):
        """distance to a lava stream: winding, wider at its round end"""
        r = np.hypot(p[:, 0], p[:, 2])
        c = a + 0.13 * np.sin((1 - p[:, 1]) * 9 + a * 3)
        da = np.abs((ang(p) - c + math.pi) % PI2 - math.pi) * r
        y = 1 - y1
        return np.hypot(da, np.maximum(y - p[:, 1], 0) * 0.8) - w * (0.75 + 0.7 * (1 - p[:, 1])) - 0.008 * np.sin(p[:, 1] * 40)
    def cone(p):
        r = np.hypot(p[:, 0], p[:, 2])
        u = np.clip(1 - p[:, 1], 0, 1)
        d = (r - 0.235 - 0.93 * u ** 1.75 - 0.018 * n(p) * np.clip(u * 3, 0.3, 1)) * 0.62
        d = smax(d, p[:, 1] - 1.0 - 0.018 * np.sin(ang(p) * 5), 0.07)
        return smax(d, -(np.hypot(r / 0.18, (p[:, 1] - 1.05) / 0.2) - 1) * 0.16, 0.05)
    bed = lambda p: np.min(np.stack([path(p, *q) for q in LAVA], 1), 1)
    body = lambda p: cone(p) + 0.012 * (1 - step(-0.01, 0.035, bed(p)))
    t = Prop("volcano")
    t.soft(ground(body), "#8a6677", vox=0.027, lo=(-1.35, 0, -1.35), hi=(1.35, 1.12, 1.35), ao=0.16,
           paint=[("#a98091", lambda p: 0.8 * step(0.2, 0.9, n(p) * 0.6)), ("#c49a92", lambda p: 0.7 * step(0.55, 0.98, p[:, 1])), ("#5f4152", lambda p: 1 - step(0.0, 0.05, bed(p))), ("#ff9a54", lambda p: 0.85 * step(0.9, 1.0, p[:, 1]) * (1 - step(0.18, 0.25, np.hypot(p[:, 0], p[:, 2])))),
                  ("#6fb562", lambda p: 1 - step(0.05, 0.13, p[:, 1] + 0.035 * np.sin(ang(p) * 9) + 0.02 * np.sin(ang(p) * 21))), ("#8fcf6c", lambda p: 1 - step(0.0, 0.05, p[:, 1]))])
    for i in range(34):  # tiny round woods at the foot, in groups
        a = (i // 4) * 0.74 + (i % 4) * 0.06
        r = 1.0 + 0.045 * (i % 3) + 0.05 * math.sin(i // 4 * 3)
        s = 0.013 + 0.005 * (i % 3)
        t.dot((math.cos(a) * r, 0.035 + s * 0.5, math.sin(a) * r), (s, s * 1.15, s), ["#4fa556", "#62b85c", "#3f9350"][i % 3], seg=6)
    t.done(3000)
    t = Prop("lava")
    t.soft(lambda p: smax(np.hypot(p[:, 0], p[:, 2]) - 0.19, np.abs(p[:, 1] - 0.945 - 0.012 * np.sin(p[:, 0] * 30) * np.sin(p[:, 2] * 30)) - 0.02, 0.02), "#ff8a2b", GLOW, vox=0.022, near=((0, .945, 0), .25), floor=False, ao=0, paint=[("#ffe27a", lambda p: 1 - step(0.03, 0.15, np.hypot(p[:, 0], p[:, 2]) + 0.03 * np.sin(ang(p) * 5)))])
    skin = lambda p: smax(smax(np.abs(cone(p)) - 0.016, bed(p), 0.02), 0.08 - np.hypot(p[:, 0], p[:, 2]), 0.02)
    t.soft(skin, "#ff6a24", GLOW, vox=0.022, lo=(-1.2, .15, -1.2), hi=(1.2, 1.1, 1.2), floor=False, ao=0, paint=[("#ffc84a", lambda p: 1 - step(-0.05, -0.005, bed(p)))])
    t.done(1500)


def sky():
    for name, bl in (("cloud", [((0, 0.1, 0), 1.0), ((-1.15, -0.1, 0.1), 0.7), ((1.2, -0.08, 0), 0.75), ((0.5, 0.55, -0.1), 0.72), ((-0.5, 0.5, 0.05), 0.66), ((2.0, -0.25, 0), 0.42), ((-1.95, -0.28, 0), 0.4)]), ("cloudB", [((-0.35, 0.15, 0), 0.9), ((0.75, 0, 0.1), 0.75), ((-1.3, -0.15, 0), 0.6), ((0.2, 0.6, -0.1), 0.6), ((1.5, -0.22, 0), 0.45)])):
        t = Prop(name)
        t.soft(lambda p: smax(union(*[ell(c, r) for c, r in bl], k=0.15)(p), -p[:, 1] - 0.45, 0.25), "#e9f2ff", vox=0.09, lo=(-2.6, -.7, -1.3), hi=(2.6, 1.6, 1.3), floor=False, ao=0.4, k=0.5, npaint=[("#ffffff", lambda p, n: step(-0.5, 0.3, n[:, 1]))])
        t.done(520)


# ------------------------------------------------------------------ crystals, eggs, nests, bones
def crystals():
    def shard(c, h, r, lean, turn):
        R = rot(rz=lean, ry=0) if turn is None else rot(ry=turn) @ rot(rz=lean)
        def f(p):
            q = (p - V(*c)) @ R
            d = np.full(len(p), -1e9, dtype=F)
            for i in range(6):
                a = PI2 * i / 6
                m = q[:, 0] * math.cos(a) + q[:, 2] * math.sin(a)
                d = np.maximum(d, np.maximum(m - r, m * 0.82 + (q[:, 1] - h) * 0.57 + 0.0))
            return smax(d, -q[:, 1], 0.0) + 0.0
        return f
    t = Prop("crystals")  # five in a bunch, 1.05 high
    for c, h, r, lean, turn in (((0, -0.05, 0), 1.08, 0.2, 0, 10), ((0.24, -0.05, 0.08), 0.72, 0.15, -24, 0), ((-0.22, -0.05, 0.1), 0.62, 0.14, 26, 10), ((0.04, -0.05, 0.27), 0.46, 0.12, 24, 80), ((-0.06, -0.05, -0.24), 0.56, 0.13, 22, -80)):
        f = shard(c, h, r, lean, turn)
        t.soft(ground(f, 0.0), "#dfe3ff", CRYSTAL, vox=0.03, near=((0, .5, 0), .75), ao=0.25, k=0.6, scene=f, paint=[("#ffffff", lambda p, h=h: step(0.1, h, p[:, 1]))])
    t.soft(ground(lump(ell((0, 0, 0.02), (0.5, 0.13, 0.46)), 0.02, 9, 2)), "#8f8798", vox=0.05, near=((0, .05, 0), .62), ao=0.1)
    t.done(420)
    t = Prop("amber")  # a drop of amber with a leaf asleep inside
    drop = lambda p: ell((0, 0.52, 0), (0.33, 0.43, 0.29))(p * np.stack([1 + 0.35 * np.clip(p[:, 1] - 0.5, 0, 1), np.ones(len(p)), 1 + 0.35 * np.clip(p[:, 1] - 0.5, 0, 1)], 1))
    leafm = lambda p: (np.abs(p[:, 0]) - 0.115 * np.sin(np.clip((p[:, 1] - 0.36) / 0.36, 0, 1) * math.pi)) 
    t.soft(drop, "#ffd9a8", CRYSTAL, vox=0.035, near=((0, .52, 0), .55), floor=False, ao=0, paint=[("#ffffff", up(0.35, 0.85)), ("#a8743a", lambda p: (1 - step(0.0, 0.02, leafm(p))) * (p[:, 1] > 0.36) * (p[:, 1] < 0.72) * (1 - 0.8 * (1 - step(0.008, 0.02, np.abs(p[:, 0])))))])
    t.done(420)


def eggs():
    H = 0.35
    egg = lambda p: ell((0, H, 0), (0.262, 0.345, 0.262))(p * np.stack([1 + 0.32 * np.clip(p[:, 1] - H, 0, 1), np.ones(len(p)), 1 + 0.32 * np.clip(p[:, 1] - H, 0, 1)], 1))
    def at(a, y):
        """point and outward direction on the shell"""
        d = V(math.cos(a), 0, math.sin(a))
        r = 0.262 * math.sqrt(max(0, 1 - ((y - H) / 0.345) ** 2))
        for _ in range(12):
            q = d * r + V(0, y, 0)
            r -= float(egg(q[None])[0])
        q = d * r + V(0, y, 0)
        return q, grad(egg, q[None])[0]
    def spot(t, a, y, r):
        q, n = at(a, y)
        s = np.cross(n, V(0, 1, 0.01)); s /= np.linalg.norm(s)
        t.dot(q, (r, 0.014, r), "#ffffff", TINT2, 12, np.stack([s, n, np.cross(s, n)], 1))
    def band(t, pts, r):
        P = [at(a, y)[0] for a, y in pts]
        t.rod(P, r, "#ffffff", mat=TINT2, seg=4)
    def dots(t):
        for a, y, r in ((0.7, .42, .085), (1.75, .27, .06), (2.2, .53, .05), (2.9, .36, .085), (3.9, .2, .06), (4.1, .5, .07), (5.0, .35, .075), (5.9, .22, .065), (6.0, .55, .045), (1.3, .58, .04), (1.2, .14, .05), (3.1, .13, .045)):
            spot(t, a, y, r)
    def zig(t):
        for y, h, r in ((0.35, 0.05, 0.027), (0.52, 0.035, 0.017), (0.17, 0.035, 0.017)):
            band(t, [(PI2 * i / 14, y + h * (1 if i % 2 else -1)) for i in range(15)], r)
        for i in range(7):
            spot(t, PI2 * (i + 0.0) / 7, 0.43, 0.024)
    def swirl(t):
        for i in range(5):
            band(t, [(PI2 * i / 5 + 2.6 * u, 0.09 + 0.53 * u) for u in np.linspace(0, 1, 11)], 0.03)
    for name, pat in (("eggDots", dots), ("eggZig", zig), ("eggSwirl", swirl)):
        t = Prop(name)
        t.soft(egg, "#e6e0ea", TINTG, vox=0.034, near=((0, H, 0), .42), floor=False, ao=0, paint=[("#ffffff", up(0.02, 0.4))])
        pat(t)
        t.done(1000)


def nests():
    for name, R0, r, n in (("nestS", 1.07, 0.2, 40), ("nestL", 1.86, 0.27, 60)):
        t = Prop(name)
        t.soft(ground(lump(union(torus((0, 0.18, 0), R0, r, squash=1.05), cyl((0, 0.08, 0), R0, 0.08, 0.04), k=0.05), 0.02, 9, 2)), "#a06c42", vox=0.085, lo=(-R0 - .35, -.05, -R0 - .35), hi=(R0 + .35, .6, R0 + .35), ao=0.2)
        t.soft(lump(ell((0, 0.15, 0), (R0 * 0.94, 0.1, R0 * 0.94)), 0.02, 8, 1), "#ecd08a", vox=0.085, lo=(-R0, 0, -R0), hi=(R0, .32, R0), floor=False, ao=0.2, scene=torus((0, 0.18, 0), R0, r), paint=[("#d9b468", lambda p: 0.6 * step(0, 0.8, np.sin(p[:, 0] * 14 + 3 * np.sin(p[:, 2] * 5))))])
        o = np.random.default_rng(3)
        for i in range(n):
            a, h = PI2 * i / n + o.uniform(-.1, .1), o.uniform(-1.1, 1.25)
            q, y = R0 + r * 1.02 * math.cos(h * 1.45), 0.19 + r * 1.08 * math.sin(h * 1.45)
            L, tw = o.uniform(0.26, 0.42) / R0, o.uniform(-0.07, 0.09)
            t.rod([(math.cos(a + k * L) * (q + 0.02 * abs(k)), max(0.04, y + tw * k), math.sin(a + k * L) * (q + 0.02 * abs(k))) for k in (-1, 0, 1)], 0.045, ["#cf9a60", "#8f5e34", "#e3bb7c"][i % 3], r1=0.03, seg=5)
        for i in range(9 if R0 < 1.5 else 14):
            a = PI2 * i / (9 if R0 < 1.5 else 14) + 0.3
            t.dot((math.cos(a) * (R0 - r * 0.7), 0.35 if R0 < 1.5 else 0.42, math.sin(a) * (R0 - r * 0.7)), (0.2, 0.035, 0.1), "#6fbf55" if i % 2 else "#a4dc72", seg=7, R=rot(ry=-math.degrees(a)) @ rot(rz=-24))
        t.done(1500 if R0 < 1.5 else 2100)


def bones():
    t = Prop("bone")  # lies along x, 0.8 long
    t.soft(union(cap((-0.36, 0.12, 0), (0.36, 0.12, 0), 0.062), *[ell((s * 0.41, 0.12, z), 0.088) for s in (-1, 1) for z in (-0.062, 0.062)], k=0.05), "#ffffff", TINT, vox=0.035, near=((0, .12, 0), .55), floor=False, ao=0.12)
    t.done(260)
    t = Prop("skull")  # a friendly long-snouted skull looking at +z
    head = union(ell((0, 0.58, -0.05), (0.46, 0.4, 0.5)), ell((0, 0.44, 0.55), (0.31, 0.24, 0.44)), cap((-0.32, 0.36, 0), (-0.3, 0.24, 0.3), 0.13, 0.09), cap((0.32, 0.36, 0), (0.3, 0.24, 0.3), 0.13, 0.09), k=0.14)
    eye = union(ell((-0.25, 0.65, 0.3), (0.15, 0.17, 0.2)), ell((0.25, 0.65, 0.3), (0.15, 0.17, 0.2)), k=0)
    nos = union(ell((-0.1, 0.62, 0.9), (0.055, 0.045, 0.09)), ell((0.1, 0.62, 0.9), (0.055, 0.045, 0.09)), k=0)
    t.soft(cutf(cutf(head, eye, 0.05), nos, 0.03), "#ffffff", TINT, vox=0.05, near=((0, .5, 0.2), .95), ao=0.25, paint=[("#4a3a44", lambda p: 1 - step(-0.01, 0.03, np.minimum(eye(p), nos(p))))])
    jaw = union(cap((-0.26, 0.2, 0.05), (-0.13, 0.12, 0.82), 0.075), cap((0.26, 0.2, 0.05), (0.13, 0.12, 0.82), 0.075), ell((0, 0.13, 0.82), (0.19, 0.075, 0.12)), k=0.06)
    t.soft(jaw, "#ffffff", TINT, vox=0.045, near=((0, .2, .4), .65), ao=0.15)
    for s in (-1, 1):
        for i in range(4):
            t.dot((s * (0.265 - 0.045 * i), 0.27, 0.42 + 0.15 * i), (0.042, 0.075, 0.042), "#ffffff", SHINY, 6)
    t.done(1100)
    def arcs(t, n, z0, dz, y, R, r, h=0.72):
        for i in range(n):
            k = 1 - 0.13 * abs(i - (n - 1) / 2) ** 1.3 / 1.2
            for s in (-1, 1):
                t.rod([(s * R * k * math.sin(a), y - h * k * (1 - math.cos(a)) * 0.62, z0 + i * dz + 0.05 * math.sin(a)) for a in np.linspace(0, 2.45, 8)], r, "#ffffff", r1=r * 0.55, mat=TINT, seg=6)
        for i in range(n * 2 + 1):
            t.dot((0, y, z0 - dz / 2 + i * dz / 2), (r * 1.7, r * 2.1, dz * 0.27), "#ffffff", TINT, 7)
    t = Prop("ribs")  # spine at 1.0, ribs down to the ground
    arcs(t, 6, -0.7, 0.28, 1.0, 0.44, 0.052)
    t.done(1100)
    t = Prop("skelBody")  # the rest of a standing dinosaur skeleton (skull apart): faces +z, hips at 2.1
    arcs(t, 6, -0.35, 0.3, 2.3, 0.6, 0.065, 1.05)
    for i in range(4):
        t.dot((0, 2.36 + 0.1 * i, 1.4 + 0.16 * i), (0.12, 0.14, 0.09), "#ffffff", TINT, 8)
    for s in (-1, 1):
        t.rod([(s * 0.45, 1.75, 1.2), (s * 0.55, 1.45, 1.35), (s * 0.5, 1.3, 1.62)], 0.055, "#ffffff", r1=0.045, mat=TINT, seg=6)
        t.dot((s * 0.5, 1.28, 1.68), (0.06, 0.06, 0.09), "#ffffff", TINT, 6)
    t.done(1300)
    t = Prop("skelTail")
    for i in range(10):
        k = i / 9
        t.dot((0, 2.25 - 1.15 * k + 0.35 * k * k, -0.85 - 3.2 * k), (0.17 - 0.12 * k, 0.19 - 0.13 * k, 0.15 - 0.05 * k), "#ffffff", TINT, 8)
        if i < 9:
            t.rod([(0, 2.25 - 1.15 * k, -0.9 - 3.2 * k), (0, 2.17 - 1.15 * k, -1.2 - 3.2 * k)], 0.06 - 0.03 * k, "#ffffff", mat=TINT, seg=5)
    t.done(900)
    t = Prop("skelLegs")
    for s in (-1, 1):
        t.soft(union(cap((s * 0.35, 2.0, -0.3), (s * 0.62, 1.1, 0.12), 0.13, 0.1), ell((s * 0.62, 1.05, 0.12), 0.15), cap((s * 0.62, 1.05, 0.12), (s * 0.62, 0.3, -0.18), 0.1, 0.075), cap((s * 0.62, 0.3, -0.18), (s * 0.62, 0.1, 0.05), 0.085), *[cap((s * 0.62, 0.09, 0.05), (s * 0.62 + x, 0.07, 0.42), 0.075, 0.05) for x in (-0.17, 0, 0.17)], ell((s * 0.3, 2.1, -0.35), (0.22, 0.28, 0.36)), k=0.05), "#ffffff", TINT, vox=0.06, lo=(-1, 0, -.9), hi=(1, 2.5, .6), ao=0.2)
    t.done(1100)
    t = Prop("print")  # a three-toed footprint, 1 long, flat
    f = union(ell((0, 0, -0.2), (0.33, 0.05, 0.38)), *[ell((x, 0, z), (0.13, 0.05, 0.27), rot(ry=a)) for x, z, a in ((-0.29, 0.36, -24), (0, 0.52, 0), (0.29, 0.36, 24))], k=0.03)
    t.soft(ground(f, 0.0), "#ffffff", TINT, vox=0.04, near=((0, .02, .1), .85), ao=0)
    t.done(150)


# ------------------------------------------------------------------ food
def food():
    t = Prop("leafBundle")  # a posy of fern leaves, 0.62 high
    for i in range(5):
        a = (i - 2) * 0.34
        t.blade([(math.sin(a) * L, 0.06 + math.cos(a) * L, 0.05 * math.sin(L * 5 + i)) for L in (0, 0.14, 0.28, 0.42, 0.56)], [0.03, 0.075, 0.1, 0.075, 0.01], "#43a957" if i % 2 else "#66c763", "#b0e884", thick=0.022, mat=SKIN)
    t.lathe([(0.05, 0.02), (0.075, 0.05), (0.06, 0.1), (0.075, 0.15), (0.05, 0.17)], "#e0a35c", seg=10)
    t.done(420)
    t = Prop("berries")
    for x, y, z, r in ((0, 0.11, 0, 0.115), (0.16, 0.1, 0.07, 0.1), (-0.13, 0.1, 0.1, 0.1), (0.02, 0.24, 0.05, 0.1)):
        t.dot((x, y, z), r, "#ffffff", TINTG, 12)
        t.dot((x + r * 0.3, y + r * 0.62, z + r * 0.62), (r * 0.2, r * 0.2, r * 0.12), "#ffffff", SHINY, 6)
    for s in (-1, 1):
        t.dot((s * 0.08, 0.345, 0.04), (0.09, 0.018, 0.045), "#5cc05a", seg=7, R=rot(rz=-s * 18))
    t.done(560)
    t = Prop("fish")  # looks at +z, 0.62 long
    body = lambda p: ell((0, 0.15, 0.03), (0.105, 0.145, 0.27))(p)
    tail = union(cap((0, 0.15, -0.2), (0, 0.27, -0.36), 0.03, 0.035), cap((0, 0.15, -0.2), (0, 0.04, -0.36), 0.03, 0.035), k=0.05)
    t.soft(union(body, tail, cap((0, 0.27, 0.05), (0, 0.32, -0.08), 0.022), k=0.05), "#ffffff", TINTG, vox=0.027, near=((0, .16, -.03), .4), floor=False, ao=0, npaint=[("#fffbe8", lambda p, n: step(0.2, 0.8, -n[:, 1])), ("#cfd6e6", lambda p, n: 0.7 * step(0.3, 0.9, np.sin(p[:, 2] * 34)) * (p[:, 2] < 0.1) * (p[:, 2] > -0.17))])
    for s in (-1, 1):
        t.dot((s * 0.083, 0.19, 0.19), (0.022, 0.042, 0.042), "#ffffff", SHINY, 10)
        t.dot((s * 0.101, 0.19, 0.2), (0.012, 0.025, 0.025), "#2b2236", SHINY, 8)
        t.dot((s * 0.12, 0.12, 0.02), (0.012, 0.035, 0.07), "#ffd23f", seg=7, R=rot(ry=s * 20))
    t.done(560)
    t = Prop("bowl")  # 0.55 wide, 0.19 high, filled up to 0.16 by the game
    t.lathe([(0.0, 0.0), (0.13, 0.0), (0.15, 0.025), (0.225, 0.08), (0.262, 0.16), (0.27, 0.19), (0.25, 0.195), (0.235, 0.16), (0.2, 0.09), (0.1, 0.05), (0, 0.05)], "#ffffff", TINT, 20, paint=[("#fff3d8", lambda p: 0.0 * p[:, 1])])
    for a, c in around(8, 0.243, 0.115):
        t.dot(c, (0.026, 0.026, 0.026), "#ffffff", SHINY, 6)
    t.done(620)
    t = Prop("coconut")  # with a straw and a flower, 0.8 high
    t.soft(cutf(lump(ell((0, 0.22, 0), (0.25, 0.235, 0.25)), 0.006, 30, 1), box((0, 0.5, 0), (0.4, 0.13, 0.4), 0.0), 0.02), "#8a5836", vox=0.034, near=((0, .22, 0), .3), paint=[("#fff6e4", lambda p: step(0.345, 0.36, p[:, 1])), ("#a46d44", lambda p: 0.7 * step(0.2, 0.8, np.sin(ang(p) * 14 + p[:, 1] * 9)) * (p[:, 1] < 0.34))])
    t.lathe([(0.0, 0.375), (0.13, 0.376), (0.155, 0.37)], "#cfeefa", SHINY, 14)
    t.rod([(0.02, 0.32, 0), (0.09, 0.62, 0), (0.12, 0.7, 0), (0.24, 0.75, 0)], 0.024, "#ff5fae", seg=7)
    for a, c in around(5, 0.055, 0):
        t.dot(V(-0.14, 0.4, 0.09) + V(c[0], 0.012, c[2]), (0.045, 0.018, 0.045), "#ff9fd0", seg=7)
    t.dot((-0.14, 0.425, 0.09), 0.026, "#ffe066", seg=6)
    t.done(620)
    t = Prop("watermelon")  # half a melon, 0.7 wide
    half = lambda p: smax(ell((0, 0.37, 0), (0.345, 0.35, 0.345))(p), p[:, 1] - 0.37, 0.02)
    t.soft(half, "#2f8f4c", vox=0.036, near=((0, .2, 0), .42), paint=[("#79cf62", lambda p: 0.9 * step(0.1, 0.5, np.sin(ang(p) * 9 + 1.6 * np.sin(p[:, 1] * 16)))), ("#f3ffe0", lambda p: step(0.35, 0.365, p[:, 1])), ("#ff5a6e", lambda p: step(0.35, 0.365, p[:, 1]) * (1 - step(0.285, 0.3, np.hypot(p[:, 0], p[:, 2]))))], ao=0.1)
    for i in range(9):
        a, r = i * 2.4, 0.07 + 0.02 * i
        t.dot((math.cos(a) * r, 0.37, math.sin(a) * r), (0.016, 0.014, 0.028), "#3a2530", SHINY, 6, rot(ry=90 - math.degrees(a)))
    t.done(560)
    t = Prop("juice")  # an orange drink with a slice, 0.72 high
    t.lathe([(0, 0.0), (0.115, 0.0), (0.12, 0.02), (0.165, 0.39), (0.165, 0.4), (0.15, 0.4), (0.0, 0.36)], "#ff9a2e", SHINY, 16, paint=[("#ffc94d", down(0.02, 0.2)), ("#fff6e4", lambda p: step(0.375, 0.39, p[:, 1])), ("#ffb03f", lambda p: (np.hypot(p[:, 0], p[:, 2]) < 0.08) * 1.0)])
    t.rod([(-0.02, 0.36, 0), (0.06, 0.62, 0), (0.09, 0.69, 0), (0.18, 0.72, 0)], 0.02, "#4bb9f0", seg=6)
    t.soft(cyl((-0.12, 0.43, 0.05), 0.105, 0.016, 0.012, rot(rx=90, ry=20)), "#ffb02e", vox=0.018, near=((-.12, .43, .05), .14), floor=False, ao=0, paint=[("#fff1b8", lambda p: 1 - step(0.004, 0.012, np.abs(np.linalg.norm(p - V(-0.12, 0.43, 0.05), axis=1) - 0.08)))])
    t.done(480)
    t = Prop("pot")  # the soup pot, 1.12 high, 1.6 wide; the soup itself is a disc in the game
    wall = lambda p: smax(smax(ell((0, 0.68, 0), (0.8, 0.6, 0.8))(p), -ell((0, 0.78, 0), (0.7, 0.58, 0.7))(p), 0.03), p[:, 1] - 1.06, 0.04)
    t.soft(union(wall, torus((0, 1.06, 0), 0.68, 0.075), *[cap((math.cos(a) * 0.42, 0.28, math.sin(a) * 0.42), (math.cos(a) * 0.52, -0.03, math.sin(a) * 0.52), 0.12, 0.09) for a in (0.5, 2.6, 4.7)], k=0.05), "#6f7a96", vox=0.055, lo=(-.95, -.15, -.95), hi=(.95, 1.2, .95), floor=False, ao=0.25, paint=[("#95a2bf", up(0.95, 1.08)), ("#8794b3", lambda p: 0.6 * step(0.3, 0.9, p[:, 1]))])
    for s in (-1, 1):
        t.rod([(s * 0.74, 0.95, -0.14), (s * 0.92, 0.93, -0.1), (s * 0.95, 0.92, 0), (s * 0.92, 0.93, 0.1), (s * 0.74, 0.95, 0.14)], 0.045, "#e8b04a", mat=SHINY, seg=7)
    for a, c in around(6, 0.775, 0.76, 1.05):  # a row of painted footprints, well, dots
        t.dot(c, (0.06, 0.06, 0.06), "#ffd76a", seg=8)
    t.done(1100)


# ------------------------------------------------------------------ fire and light
def fire():
    t = Prop("campfire")  # stones 1 wide, a little tent of logs
    for i, (a, c) in enumerate(around(8, 0.84, 0.0)):
        t.soft(ground(lump(ell((c[0], 0.08, c[2]), (0.25, 0.19, 0.21), rot(ry=-math.degrees(a) + 90)), 0.015, 9, i)), ["#aaa6b8", "#c3bfcf", "#948fa4"][i % 3], vox=0.06, near=((c[0], .1, c[2]), .34), ao=0.15)
    t.dot((0, 0.0, 0), (0.62, 0.05, 0.62), "#5b4a4e", seg=16)
    for i, (a, c) in enumerate(around(6, 0.52, 0.09, 0.3)):
        top = (-math.cos(a) * 0.07, 0.62, -math.sin(a) * 0.07)
        t.rod([c, (c[0] * 0.5, 0.36, c[2] * 0.5), top], 0.085, "#8a5a3a" if i % 2 else "#a36d46", r1=0.07, seg=7)
        t.dot(top, (0.066, 0.02, 0.066), "#e8bd84", seg=7)
        t.dot(V(*c) * V(1.06, 1, 1.06), (0.05, 0.08, 0.08), "#e8bd84", seg=7, R=rot(ry=-math.degrees(a)))
    t.done(1000)
    t = Prop("torch")  # bowl top at 1.72
    t.soft(ground(union(cap((0, 0, 0), (0, 1.5, 0), 0.085, 0.07), ell((0, 0, 0), (0.2, 0.12, 0.2)), k=0.1)), "#a36d46", vox=0.045, near=((0, .78, 0), .85), paint=[("#7f5136", lambda p: 0.7 * step(0.2, 0.8, np.sin(p[:, 1] * 9 + ang(p))))])
    t.lathe([(0.06, 1.44), (0.12, 1.5), (0.19, 1.62), (0.2, 1.72), (0.17, 1.73), (0.12, 1.66), (0, 1.64)], "#6f7a96", seg=14, paint=[("#95a2bf", up(1.66, 1.72)), ("#4a3d4a", lambda p: (np.hypot(p[:, 0], p[:, 2]) < 0.13) * step(1.6, 1.64, p[:, 1]))])
    for y in (1.36, 1.42):
        t.lathe([(0.07, y - 0.03), (0.1, y), (0.07, y + 0.03)], "#ffd23f", SHINY, 10)
    t.done(420)
    t = Prop("lanternGlass")  # hangs from y = 0: a round paper lantern, tint
    t.soft(lambda p: ell((0, -0.42, 0), (0.32, 0.3, 0.32))(p) + 0.012 * np.cos(ang(p) * 12), "#fff3d8", CRYSTAL, vox=0.042, near=((0, -.42, 0), .4), floor=False, ao=0, paint=[("#ffffff", lambda p: 1 - step(0.05, 0.25, np.abs(p[:, 1] + 0.42)))])
    t.done(320)
    t = Prop("lanternFrame")
    t.rod([(0, 0, 0), (0, -0.1, 0)], 0.016, "#8a5a3c", seg=5)
    for y in (-0.12, -0.72):
        t.lathe([(0.05, y - 0.03), (0.15, y - 0.025), (0.15, y + 0.025), (0.05, y + 0.03)], "#ffcf3f", SHINY, 14)
    for x in (-0.05, 0, 0.05):
        t.rod([(x, -0.74, 0), (x * 1.5, -0.95, 0.01)], 0.014, "#ff7aa8", seg=5)
    t.done(320)


# ------------------------------------------------------------------ party
def party():
    t = Prop("balloon")  # string from the ground to 1.33, the balloon's middle at 1.95
    f = lambda p: ell((0, 1.95, 0), (0.5, 0.6, 0.5))((p - V(0, 1.95, 0)) * np.stack([1 + 0.25 * np.clip(1.95 - p[:, 1], 0, 1), np.ones(len(p)), 1 + 0.25 * np.clip(1.95 - p[:, 1], 0, 1)], 1) + V(0, 1.95, 0))
    t.soft(f, "#ffffff", TINTG, vox=0.07, near=((0, 1.95, 0), .72), floor=False, ao=0, paint=[("#d8d0e4", down(1.4, 1.75))])
    t.lathe([(0.0, 1.38), (0.04, 1.36), (0.085, 1.29), (0.0, 1.31)], "#ffffff", TINTG, 9)
    t.rod([(0.05 * math.sin(i * 1.2), 1.32 * (1 - i / 7), 0.05 * math.cos(i) - 0.05) for i in range(8)], 0.012, "#ffffff", seg=4)
    t.done(380)
    t = Prop("present")  # 0.5 box, 0.62 high with its bow
    t.soft(box((0, 0.22, 0), (0.25, 0.22, 0.25), 0.03), "#ffffff", TINT, vox=0.034, near=((0, .22, 0), .36), ao=0.1)
    t.soft(box((0, 0.44, 0), (0.27, 0.06, 0.27), 0.025), "#ffffff", TINT, vox=0.034, near=((0, .44, 0), .34), floor=False, ao=0)
    for h in ((0.262, 0.226, 0.052), (0.052, 0.226, 0.262)):
        t.soft(box((0, 0.225, 0), h, 0.012), "#ffffff", TINT2, vox=0.026, near=((0, .22, 0), .34), ao=0)
        t.soft(box((0, 0.445, 0), (h[0] + (0.02 if h[0] > 0.1 else 0.004), 0.067, h[2] + (0.02 if h[2] > 0.1 else 0.004)), 0.012), "#ffffff", TINT2, vox=0.026, near=((0, .44, 0), .34), floor=False, ao=0)
    for s in (-1, 1):
        t.soft(torus((s * 0.115, 0.575, 0), 0.072, 0.036, rot(rx=90, rz=s * 24)), "#ffffff", TINT2, vox=0.026, near=((s * .115, .575, 0), .15), floor=False, ao=0.06)
        t.rod([(0, 0.52, 0.02), (s * 0.12, 0.53, 0.14), (s * 0.17, 0.515, 0.22)], 0.032, "#ffffff", r1=0.022, mat=TINT2, seg=6)
    t.dot((0, 0.55, 0), (0.05, 0.045, 0.05), "#ffffff", TINT2, 10)
    t.done(820)

    t = Prop("cake")  # two tiers; plate 2 wide; the candles stand on y = 1.03
    t.lathe([(0, 0.0), (0.5, 0.0), (0.98, 0.05), (1.0, 0.075), (0.96, 0.08), (0, 0.06)], "#ffffff", SHINY, 28)
    def icing(R, y, seed, n):
        o = np.random.default_rng(seed).uniform(0, 1, n)
        def f(p):
            r, a = np.hypot(p[:, 0], p[:, 2]), (ang(p) / PI2 % 1) * n
            i = np.floor(a).astype(int) % n
            d = np.abs(a - np.floor(a) - 0.5) * PI2 / n * R
            top = cyl((0, y, 0), R + 0.04, 0.055, 0.05)(p)
            low = y - 0.08 - 0.13 * o[i]
            drip = np.hypot(np.hypot(d, np.maximum(np.maximum(low - p[:, 1], p[:, 1] - y), 0)), r - R - 0.005) - 0.05
            return smin(top, drip, 0.06)
        return f
    t.lathe([(0.76, 0.07), (0.785, 0.1), (0.785, 0.46), (0.7, 0.5)], "#ffdf9f", seg=28, paint=[("#ff8fb0", lambda p: (np.abs(p[:, 1] - 0.28) < 0.05) * 0.0)])
    t.lathe([(0.785, 0.22), (0.81, 0.24), (0.81, 0.3), (0.785, 0.32)], "#fff8ec", seg=28)
    t.soft(icing(0.78, 0.5, 4, 14), "#ff8fc7", vox=0.045, lo=(-1, .2, -1), hi=(1, .62, 1), floor=False, ao=0.12)
    t.lathe([(0.5, 0.52), (0.52, 0.56), (0.52, 0.92), (0.45, 0.95)], "#b07a50", seg=24)
    t.soft(icing(0.51, 0.965, 9, 10), "#fff6ea", vox=0.04, lo=(-.7, .7, -.7), hi=(.7, 1.1, .7), floor=False, ao=0.12)
    o = np.random.default_rng(8)
    for i in range(26):
        a, r = o.uniform(0, 6.28), o.uniform(0.6, 0.78)
        t.dot((math.cos(a) * r, 0.558, math.sin(a) * r), (0.036, 0.016, 0.016), ["#ffe14d", "#7cc4f0", "#ffffff", "#8fdc6a", "#a66cff"][i % 5], seg=6, R=rot(ry=o.uniform(0, 180)))
    for a, c in around(8, 0.69, 0.0, 0.3):
        t.dot((c[0], 0.62, c[2]), (0.075, 0.09, 0.075), "#f0364f", SHINY, 9)
        t.dot((c[0], 0.705, c[2]), (0.05, 0.016, 0.05), "#58b84f", seg=6)
    for i, (a, c) in enumerate(around(4, 0.3, 0, 0.4)):
        t.lathe([(0.038, 1.0), (0.04, 1.02), (0.04, 1.2), (0.03, 1.225), (0, 1.23)], ["#ff5fae", "#4bb9f0", "#ffe35a", "#a874ff"][i], seg=8, c=(c[0], 0, c[2]), paint=[("#ffffff", lambda p: (np.sin(p[:, 1] * 60) > 0) * 0.0)])
    t.dot((0, 1.09, 0), (0.1, 0.11, 0.1), "#f0364f", SHINY, 10)
    t.dot((0, 1.19, 0), (0.07, 0.02, 0.07), "#58b84f", seg=7)
    t.done(3000)
    t = Prop("pennant")  # one flag of a banner: hangs from y = 0, 0.46 wide, 0.52 long
    t.soft(poly([(-0.23, 0.0), (0.23, 0.0), (0.0, -0.52)], "z", 0, 0.018, 0.016), "#ffffff", TINT, vox=0.03, near=((0, -.25, 0), .36), floor=False, ao=0)
    t.done(90)
    for name, pts in (("starShape", 5),):
        t = Prop(name)  # a fat star, 0.6 high, standing in the air round its own middle
        q = [(math.sin(math.pi * i / 5) * (0.3 if i % 2 == 0 else 0.155), math.cos(math.pi * i / 5) * (0.3 if i % 2 == 0 else 0.155)) for i in range(10)]
        t.soft(poly(q, "z", 0, 0.075, 0.07), "#ffffff", CRYSTAL, vox=0.03, near=((0, 0, 0), .4), floor=False, ao=0)
        t.done(260)


# ------------------------------------------------------------------ music
def music():
    t = Prop("drumBody")  # 1 wide, 0.8 high
    t.lathe([(0.0, 0.0), (0.46, 0.0), (0.49, 0.03), (0.49, 0.78)], "#ffffff", TINT, 24)
    for y in (0.07, 0.76):
        t.lathe([(0.48, y - 0.06), (0.535, y - 0.035), (0.535, y + 0.035), (0.48, y + 0.06)], "#ffcf3f", SHINY, 24)
    for i in range(8):
        a, b, c = PI2 * i / 8, PI2 * (i + 0.5) / 8, PI2 * (i + 1) / 8
        for u, v, y0, y1 in ((a, b, 0.12, 0.7), (b, c, 0.7, 0.12)):
            t.rod([(math.cos(u) * 0.5, y0, math.sin(u) * 0.5), (math.cos(v) * 0.5, y1, math.sin(v) * 0.5)], 0.018, "#fff8ec", seg=4)
    t.done(760)
    t = Prop("drumTop")
    t.lathe([(0.49, 0.78), (0.48, 0.815), (0.3, 0.83), (0, 0.835)], "#fff3dc", seg=24, paint=[("#ffe0b0", lambda p: 1 - step(0.1, 0.35, np.hypot(p[:, 0], p[:, 2])))])
    t.done(160)
    t = Prop("horn")  # a golden horn lying along x, bell to the right, 0.2 above the ground
    prof = [(-0.5, 0.05), (-0.45, 0.075), (-0.4, 0.05), (-0.2, 0.05), (0.05, 0.065), (0.25, 0.1), (0.42, 0.18), (0.52, 0.29), (0.55, 0.3), (0.53, 0.26), (0.4, 0.14), (0.3, 0.05)]
    t.lathe([(r, x) for x, r in prof], "#ffcc33", SHINY, 18, c=(0, 0.3, 0), R=rot(rz=-90), paint=[("#e8932a", lambda p: step(0.13, 0.2, p[:, 1] - 0.18) * (np.hypot(p[:, 0], p[:, 2]) < 0.2) * 0.5)])
    t.rod([(-0.2, 0.3, 0), (-0.12, 0.16, 0.0), (0.02, 0.12, 0), (0.14, 0.18, 0), (0.12, 0.3, 0)], 0.035, "#ffd95e", mat=SHINY, seg=7)
    for x in (-0.13, -0.04, 0.05):
        t.dot((x, 0.385, 0), (0.024, 0.045, 0.024), "#ff7aa8", SHINY, 7)
    t.done(620)
    t = Prop("maraca")  # stands on its handle, 0.84 high
    t.soft(lambda p: ell((0, 0.58, 0), (0.22, 0.27, 0.22))(p), "#ff5fae", SHINY, vox=0.034, near=((0, .58, 0), .32), floor=False, ao=0, paint=[("#ffd23f", lambda p: 1 - step(0.03, 0.045, np.abs(p[:, 1] - 0.58 - 0.03 * np.sin(ang(p) * 6)))), ("#ffffff", lambda p: step(0.76, 0.775, p[:, 1]))])
    t.soft(union(cap((0, 0.05, 0), (0, 0.36, 0), 0.05, 0.045), ell((0, 0.04, 0), 0.075), k=0.04), WOOD, vox=0.03, near=((0, .2, 0), .26), ao=0)
    for a, c in around(6, 0.21, 0.47):
        t.dot(c, 0.026, "#6ad7ff", SHINY, 6)
    t.done(520)
    t = Prop("xyloBar")  # one bone key of a xylophone: along z, 1 long
    t.soft(union(cap((0, 0, -0.4), (0, 0, 0.4), 0.075), *[ell((x, 0, s * 0.45), 0.1) for s in (-1, 1) for x in (-0.06, 0.06)], k=0.05), "#ffffff", TINT, vox=0.045, near=((0, 0, 0), .65), floor=False, ao=0.1)
    t.done(200)
    t = Prop("xyloFrame")  # 2.2 wide; the keys lie on y = 0.5
    for s, z in ((-1, 0.36), (1, 0.36)):
        t.rod([(-1.15, 0.42, s * z), (0, 0.4, s * z * 0.85), (1.15, 0.42, s * z * 0.65)], 0.07, "#b5794f", seg=8)
    for x in (-1.0, 1.0):
        for s in (-1, 1):
            t.rod([(x, 0.0, s * 0.42), (x, 0.42, s * (0.36 if x < 0 else 0.25))], 0.075, "#a06c46", seg=7)
    t.done(260)


# ------------------------------------------------------------------ sea
def sea():
    def ridged(p, y0, H):
        """a scallop, hinge at z = -0.42, seen from above"""
        q = p - V(0, y0, -0.42)
        a = np.arctan2(q[:, 0], q[:, 2] + 0.12)
        return ell((0, y0, 0), (0.52 + 0.0, H, 0.44))(p) + 0.014 * np.cos(a * 15) * step(0.1, 0.5, q[:, 2])
    cream = [("#fff1f4", None)]
    t = Prop("clamBottom")
    out = lambda p: ridged(p, 0.2, 0.2)
    inn = ell((0, 0.27, 0.0), (0.44, 0.19, 0.36))
    t.soft(lambda p: smax(smax(out(p), -inn(p), 0.02), p[:, 1] - 0.215, 0.015), "#e8dfe6", TINT, vox=0.034, near=((0, .12, 0), .6), floor=False, ao=0.12, paint=[("#ffffff", lambda p: step(0.03, 0.15, np.hypot(p[:, 0] / 1.2, p[:, 2]) * 0.4 + 0 * p[:, 1])), ("#fffafc", lambda p: 1 - step(0.0, 0.02, inn(p)))])
    t.done(520)
    t = Prop("clamLid")  # origin = the hinge
    o = V(0, 0.22, -0.35)
    lid = lambda p: smax(smax(ridged(p + o, 0.22, 0.23), -ell((0, 0.17, 0), (0.44, 0.2, 0.36))(p + o), 0.02), 0.0 - p[:, 1], 0.015)
    t.soft(lid, "#f1e8ef", TINT, vox=0.034, near=((0, .08, .35), .6), floor=False, ao=0.1, paint=[("#ffffff", lambda p: step(-0.2, 0.6, np.cos(np.arctan2(p[:, 0], p[:, 2] + 0.05) * 15)))])
    t.done(520)
    t = Prop("ammonite")  # stands on its edge, the middle of the spiral at the origin
    n = 34
    parts = []
    for i in range(n):
        k = i / (n - 1)
        a, R0 = 5.3 - i * 0.36, 0.05 + 0.36 * k ** 1.3
        parts.append(ell((math.cos(a) * R0, math.sin(a) * R0, 0), (0.05 + 0.15 * k ** 1.2)))
    f = union(*parts, k=0.03)
    t.soft(lambda p: f(p) + 0.012 * np.cos(ang(p[:, [0, 2, 1]]) * 16), "#ffffff", TINT, vox=0.038, near=((0, 0, 0), .68), floor=False, ao=0.12, paint=[("#d6b59a", lambda p: 0.75 * step(0.0, 0.8, np.sin(ang(p[:, [0, 2, 1]]) * 9)))])
    t.done(620)
    t = Prop("coralA")  # fingers, 1.1 high
    o = np.random.default_rng(4)
    parts = [ell((0, 0.02, 0), (0.3, 0.12, 0.3))]
    tips = []
    for i, (a, c) in enumerate(around(6, 0.34, 0, 0.3)):
        h = 0.62 + 0.42 * o.random()
        m = V(c[0] * 0.55, h * 0.5, c[2] * 0.55); e = V(c[0] * 0.95, h, c[2] * 0.95)
        parts += [cap((0, 0.05, 0), m, 0.12, 0.09), cap(m, e, 0.09, 0.085)]
        b = m + V(math.cos(a + 1.2) * 0.2, h * 0.3, math.sin(a + 1.2) * 0.2)
        parts.append(cap(m, b, 0.075, 0.075)); tips += [e, b]
    parts += [cap((0, 0.1, 0), (0.03, 1.0, 0), 0.12, 0.09)]
    tips.append(V(0.03, 1.0, 0))
    tipd = lambda p: np.min(np.stack([np.linalg.norm(p - q, axis=1) for q in tips], 1), 1)
    t.soft(ground(union(*parts, k=0.06)), "#e3dbe8", TINT, vox=0.055, near=((0, .55, 0), .75), paint=[("#ffffff", up(0.2, 0.8)), ("#fff6ee", lambda p: 1 - step(0.09, 0.15, tipd(p)))])
    t.done(620)
    t = Prop("coralB")  # a fan
    parts = [cap((0, 0, 0), (0, 0.4, 0), 0.1, 0.07)]
    def grow(a0, p0, L, r, d):
        e = p0 + V(math.sin(a0) * L, math.cos(a0) * L, 0.03 * math.sin(a0 * 7))
        parts.append(cap(p0, e, r, r * 0.85))
        if d:
            grow(a0 - 0.42, e, L * 0.82, r * 0.85, d - 1); grow(a0 + 0.42, e, L * 0.82, r * 0.85, d - 1)
    for a in (-0.75, 0.0, 0.75):
        grow(a, V(0, 0.3, 0), 0.32, 0.07, 2)
    t.soft(ground(union(*parts, k=0.05)), "#dcd4e4", TINT, vox=0.05, near=((0, .6, 0), .95), paint=[("#ffffff", up(0.3, 0.95))])
    t.done(720)
    t = Prop("coralC")  # tubes
    parts = []
    for i, (x, z, h, r) in enumerate([(0, 0, 0.95, 0.15), (0.24, 0.06, 0.66, 0.13), (-0.22, 0.1, 0.74, 0.13), (0.05, -0.23, 0.55, 0.12), (0.02, 0.25, 0.42, 0.12)]):
        b = V(x * 1.35, h, z * 1.35)
        tube = lambda p, a=V(x * 0.5, 0, z * 0.5), b=b, r=r: smax(smax(cap(a, b, r * 0.8, r)(p), -cap(b - V(0, 0.12, 0), b + V(0, 0.3, 0), r * 0.62)(p), 0.02), (p[:, 1] - b[1]), 0.03)
        parts.append(tube)
    t.soft(ground(union(*parts, k=0.03)), "#e3dbe8", TINT, vox=0.045, near=((0, .5, 0), .7), paint=[("#ffffff", up(0.3, 0.8))], ao=0.2)
    t.done(720)
    t = Prop("anemone")  # a cushion of soft fingers, 0.6 high
    t.soft(ground(ell((0, 0.08, 0), (0.42, 0.2, 0.42))), "#f0e2ea", TINT2, vox=0.06, near=((0, .1, 0), .52))
    for n, r, h in ((9, 0.3, 0.42), (6, 0.15, 0.55), (1, 0.0, 0.6)):
        for a, c in around(n, r, 0.18, r * 9):
            e = V(c[0] * 1.5, h, c[2] * 1.5)
            t.rod([c, (V(*c) + e) / 2 + V(0, 0.04, 0), e], 0.05, "#ffffff", r1=0.045, mat=TLEAF, seg=5)
            t.dot(e, 0.066, "#fff6d8", TLEAF, 6)
    t.done(760)
    t = Prop("kelp")  # 1.8 high, three ribbons, sways
    for i, (x, z, h, a) in enumerate([(0, 0, 1.8, 0.3), (0.13, 0.05, 1.35, 2.2), (-0.11, 0.08, 1.05, 4.3)]):
        n = 11
        path = [(x + 0.09 * math.sin(j * 1.05 + a) + 0.001 * j, h * j / (n - 1), z + 0.05 * math.cos(j * 1.05 + a)) for j in range(n)]
        t.blade(path, [0.05] + [0.12 * math.sin(math.pi * (0.25 + 0.74 * j / (n - 1))) * (1.0 if j % 2 else 0.72) for j in range(1, n - 1)] + [0.01], ["#2fae72", "#4cc47f", "#259a6c"][i], "#86e39a", "#9fe88e", thick=0.03, fold=0.1)
    for j, (y, x) in enumerate(((0.5, 0.1), (0.95, -0.09), (1.3, 0.1))):
        t.dot((x, y, 0.04), 0.045, "#b9ec7c", LEAF, 6)
    t.done(300)
    t = Prop("starfish")
    f = lambda p: smax(poly([(math.sin(math.pi * i / 5) * (0.42 if i % 2 == 0 else 0.17), math.cos(math.pi * i / 5) * (0.42 if i % 2 == 0 else 0.17)) for i in range(10)], "y", 0.02, 0.09, 0.085)(p), -p[:, 1], 0.01)
    t.soft(f, "#ffffff", TINT, vox=0.045, near=((0, .05, 0), .5), ao=0)
    for i in range(5):
        for L in (0.1, 0.2, 0.29):
            a = PI2 * i / 5
            t.dot((math.sin(a) * L, 0.108 - 0.05 * L, math.cos(a) * L), 0.026 - 0.03 * L * 0.5, "#fff3dc", seg=6)
    t.done(420)

    t = Prop("chest")  # 1.6 x 0.9 x 1, open at the top, full of treasure
    shell_ = cutf(box((0, 0.46, 0), (0.8, 0.46, 0.5), 0.05), box((0, 0.82, 0), (0.7, 0.5, 0.4), 0.05), 0.03)
    plank = lambda p: 0.55 * (1 - step(0.008, 0.026, np.abs(((p[:, 1] + 0.02) % 0.225) - 0.112)))
    t.soft(ground(shell_), "#9a62dd", vox=0.055, lo=(-.95, -.05, -.65), hi=(.95, 1.0, .65), ao=0.2, paint=[("#6a3da8", plank), ("#5a3a80", lambda p: (np.maximum(np.abs(p[:, 0]) - 0.71, np.abs(p[:, 2]) - 0.41) < 0) * 1.0)])
    for x in (-0.55, 0.55):
        t.soft(cutf(box((x, 0.46, 0), (0.085, 0.475, 0.525), 0.03), box((x, 0.72, 0), (0.2, 0.5, 0.42), 0.02), 0.01), "#ffcf3f", SHINY, vox=0.045, near=((x, .46, 0), .75), ao=0)
    o = np.random.default_rng(2)
    t.soft(lump(ell((0, 0.6, 0), (0.72, 0.26, 0.4)), 0.02, 16, 3), "#ffc52e", SHINY, vox=0.06, near=((0, .6, 0), .8), floor=False, ao=0)
    for i in range(16):
        x, z = o.uniform(-0.55, 0.55), o.uniform(-0.25, 0.28)
        y = 0.6 + 0.25 * math.sqrt(max(0, 1 - (x / 0.72) ** 2 - (z / 0.4) ** 2))
        if i % 3 == 0:
            t.dot((x, y + 0.03, z), 0.075, ["#ff5fae", "#5ad1ff", "#7be37a", "#ffffff", "#c79bff", "#ff7a5a"][i // 3], SHINY, 8)
        else:
            t.dot((x, y, z), (0.095, 0.022, 0.095), "#ffdf5e", SHINY, 9, rot(rx=o.uniform(-50, 50), rz=o.uniform(-50, 50)))
    t.done(2000)
    t = Prop("chestLid")  # origin = the hinge at the back edge
    lid = lambda p: smax(np.hypot(np.maximum(np.abs(p[:, 0]) - 0.77, 0) + 0 * p[:, 1], np.maximum(np.hypot(p[:, 1] * 1.08, p[:, 2] - 0.5) - 0.46, 0)) - 0.045, -p[:, 1], 0.02)
    hollow = lambda p: np.maximum(np.hypot(p[:, 1] * 1.08, p[:, 2] - 0.5) - 0.41, np.abs(p[:, 0]) - 0.71)
    t.soft(cutf(lid, hollow, 0.02), "#b07ef0", vox=0.055, lo=(-.95, -.05, -.1), hi=(.95, .65, 1.1), floor=False, ao=0.15, paint=[("#7d4fc0", lambda p: 0.6 * (1 - step(0.015, 0.045, np.abs(((np.arctan2(p[:, 1], p[:, 2] - 0.5) + 0.2) % 0.52) - 0.26) * 0.5)))])
    for x in (-0.55, 0.55):
        t.rod([(x, max(0.02, 0.495 * math.sin(a)), 0.5 + 0.525 * math.cos(a)) for a in np.linspace(0.02, math.pi - 0.02, 11)], 0.055, "#ffcf3f", mat=SHINY, seg=6)
    t.soft(box((0, 0.0, 1.04), (0.14, 0.17, 0.045), 0.04), "#ffcf3f", SHINY, vox=0.035, near=((0, 0, 1.04), .24), floor=False, ao=0)
    t.dot((0, 0.02, 1.085), (0.035, 0.035, 0.012), "#5a3a80", seg=8)
    t.dot((0, -0.04, 1.085), (0.016, 0.05, 0.012), "#5a3a80", seg=6)
    t.done(1100)


# ------------------------------------------------------------------ camp, circus, playground
def camp():
    t = Prop("tentCloth")  # 3.3 wide, 2.4 long, 2.2 high, the door looks at +z
    prof = lambda p: (np.abs(p[:, 0]) * 0.80 + p[:, 1] * 0.60 - 1.30 - 0.07 * np.sin(np.clip(p[:, 1] / 2.2, 0, 1) * math.pi) * -1)
    out = lambda p: smax(smax(prof(p), np.abs(p[:, 2]) - 1.2 + 0.1 * p[:, 1], 0.12), p[:, 1] - 2.16, 0.1)
    inn = lambda p: np.maximum(prof(p) + 0.1, np.maximum(-1.05 - p[:, 2], p[:, 2] - 2))
    door = lambda p: np.maximum(np.abs(p[:, 0]) * 0.92 + p[:, 1] * 0.42 - 0.72, -p[:, 2])
    keep = lambda p: smax(smax(out(p), -np.maximum(inn(p), -p[:, 2] - 1.05), 0.03), -smax(door(p), -p[:, 2], 0.02), 0.03)
    stripes = lambda p: step(-0.12, 0.12, np.sin(p[:, 2] * 7.8)) * (np.abs(p[:, 2]) < 1.16 - 0.1 * p[:, 1])
    t.soft(ground(keep), "#ffffff", TINT, vox=0.07, lo=(-1.9, -.05, -1.4), hi=(1.9, 2.4, 1.4), ao=0.25, npaint=[("#6b5a70", lambda p, n: (1 - step(-0.06, 0.0, prof(p) + 0.05)) * (np.abs(p[:, 2]) < 1.05))])
    t.done(1500)
    t = Prop("tentStripe")
    t.soft(lambda p: smax(smax(np.abs(prof(p)) - 0.03, (np.abs(((p[:, 2] / 0.8 + 0.5) % 1) - 0.5) - 0.22) * 0.8, 0.01), np.maximum(np.abs(p[:, 2]) - 1.13 + 0.1 * p[:, 1], np.maximum(p[:, 1] - 2.04, 0.02 - p[:, 1])), 0.02), "#ffffff", TINT, vox=0.05, lo=(-1.9, 0, -1.3), hi=(1.9, 2.3, 1.3), floor=False, ao=0)
    t.done(500)
    t = Prop("tentBits")  # poles, pegs, a flag, a rug with a pillow
    for s in (-1, 1):
        t.rod([(s * 1.62, 0.0, 1.18), (s * 0.1, 2.32, 1.02)], 0.05, "#b5794f", seg=7)
        t.rod([(s * 1.62, 0.0, -1.18), (s * 0.1, 2.32, -1.02)], 0.05, "#b5794f", seg=7)
        t.dot((s * 0.1, 2.34, 1.02), 0.065, "#e8bd84", seg=7)
    t.rod([(0, 2.1, 1.0), (0, 2.75, 1.0)], 0.025, "#b5794f", seg=6)
    t.soft(poly([(0.02, 2.73), (0.02, 2.47), (0.42, 2.6)], "z", 1.0, 0.02, 0.018), "#ffe066", vox=0.03, near=((.2, 2.6, 1), .28), floor=False, ao=0)
    t.soft(box((0, 0.05, 0.1), (0.62, 0.05, 0.95), 0.04), "#7cc4f0", vox=0.06, near=((0, .05, .1), 1.05), ao=0, paint=[("#ffffff", lambda p: step(0.0, 0.3, np.sin(p[:, 2] * 12)))])
    t.soft(box((0, 0.17, -0.55), (0.36, 0.1, 0.2), 0.09), "#fff3d8", vox=0.05, near=((0, .17, -.55), .45), ao=0)
    t.done(560)
    t = Prop("log")  # lies along x, 0.9 long
    bark = lambda p: 0.006 * np.sin(np.arctan2(p[:, 1] - 0.12, p[:, 2]) * 9 + 2 * np.sin(p[:, 0] * 6))
    t.soft(lambda p: cyl((0, 0.125, 0), 0.128, 0.45, 0.018, rot(rz=90))(p) + bark(p), "#9a6641", vox=0.035, near=((0, .12, 0), .52), floor=False, ao=0, paint=[("#74492f", lambda p: 0.6 * step(0.3, 0.9, bark(p) * 160)), ("#f0c88e", lambda p: step(0.43, 0.44, np.abs(p[:, 0]))), ("#c9935c", lambda p: step(0.43, 0.44, np.abs(p[:, 0])) * step(0.3, 0.8, np.sin(np.hypot(p[:, 1] - 0.125, p[:, 2]) * 130)))])
    t.rod([(0.12, 0.2, 0.05), (0.17, 0.32, 0.1)], 0.035, "#9a6641", seg=6)
    t.dot((0.172, 0.325, 0.103), (0.032, 0.014, 0.032), "#f0c88e", seg=6)
    t.done(420)
    t = Prop("bridgeLog")  # 7 long, the top at 0.9
    t.soft(lambda p: cyl((0, 0.35, 0), 0.55, 3.5, 0.06, rot(rz=90))(p) + 0.022 * np.sin(np.arctan2(p[:, 1] - 0.35, p[:, 2]) * 11 + 1.6 * np.sin(p[:, 0] * 2)), "#9a6641", vox=0.085, lo=(-3.7, -.35, -.75), hi=(3.7, 1.1, .75), floor=False, ao=0,
           paint=[("#74492f", lambda p: 0.55 * step(0.2, 0.9, -np.sin(np.arctan2(p[:, 1] - 0.35, p[:, 2]) * 11 + 1.6 * np.sin(p[:, 0] * 2)))), ("#f0c88e", lambda p: step(3.42, 3.45, np.abs(p[:, 0]))), ("#c9935c", lambda p: step(3.42, 3.45, np.abs(p[:, 0])) * step(0.3, 0.8, np.sin(np.hypot(p[:, 1] - 0.35, p[:, 2]) * 36)))],
           npaint=[("#7cc85f", lambda p, n: step(0.55, 0.8, n[:, 1] + 0.3 * np.sin(p[:, 0] * 2.2) * np.sin(p[:, 0] * 0.9 + p[:, 2] * 3)))])
    t.rod([(2.2, 0.6, 0.3), (2.4, 0.95, 0.62)], 0.12, "#9a6641", r1=0.09, seg=8)
    t.done(1100)
    t = Prop("fence")  # 2.2 long
    for x in (-1.1, 1.1):
        t.soft(ground(cap((x, 0, 0), (x + 0.02, 1.0, 0), 0.12, 0.1)), "#a36d46", vox=0.055, near=((x, .5, 0), .68), ao=0.15, paint=[("#c98f5a", up(0.7, 1.05))])
        t.lathe([(0.12, 0.6), (0.135, 0.63), (0.12, 0.66)], "#e8d3a2", seg=9, c=(x, 0.18, 0))
        t.lathe([(0.12, 0.2), (0.135, 0.23), (0.12, 0.26)], "#e8d3a2", seg=9, c=(x, 0.18, 0))
    for y, b in ((0.4, 0.03), (0.8, -0.03)):
        t.rod([(-1.12, y, 0), (-0.4, y + b, 0.01), (0.4, y - b, -0.01), (1.12, y, 0)], 0.075, "#c0885a", r1=0.065, seg=7)
    t.done(420)
    t = Prop("signPost")  # 2.6 high, three empty arrow boards to hang pictures on
    t.soft(ground(union(cap((0, 0, 0), (0.03, 2.5, 0), 0.13, 0.1), ell((0, 0, 0), (0.32, 0.12, 0.32)), k=0.12)), "#a36d46", vox=0.06, near=((0, 1.25, 0), 1.45))
    for y, s, c in ((2.2, 1, "#ff9a4d"), (1.72, -1, "#5ac8f5"), (1.24, 1, "#ffd23f")):
        t.soft(poly([(-0.42 * s, y - 0.19), (0.6 * s, y - 0.19), (0.88 * s, y), (0.6 * s, y + 0.19), (-0.42 * s, y + 0.19)], "z", 0.13, 0.05, 0.04), c, vox=0.045, near=((.2 * s, y, .13), .8), floor=False, ao=0)
        t.dot((0, y + 0.02, 0.19), (0.03, 0.03, 0.02), "#fff3d8", seg=6)
    t.done(720)
    t = Prop("signBoard")  # a plain board on two legs, 1.6 wide, 1.5 high
    for x in (-0.55, 0.55):
        t.rod([(x, 0, 0), (x, 1.0, 0)], 0.075, "#a36d46", seg=8)
    t.soft(box((0, 1.05, 0.04), (0.82, 0.46, 0.06), 0.05), "#c98f5a", vox=0.05, near=((0, 1.05, 0), 1.0), floor=False, ao=0)
    t.soft(box((0, 1.05, 0.09), (0.72, 0.36, 0.03), 0.025), "#fff3d8", vox=0.04, near=((0, 1.05, .09), .85), floor=False, ao=0)
    t.done(420)
    t = Prop("hoopRing")  # a big ring to jump through, its middle at 2.4, on two feet
    t.soft(lambda p: torus((0, 2.4, 0), 1.4, 0.135, rot(rx=90))(p), "#ffffff", TINTG, vox=0.07, lo=(-1.7, .8, -.3), hi=(1.7, 4, .3), floor=False, ao=0)
    for i in range(12):
        a = PI2 * i / 12
        if i % 2:
            t.lathe([(0.142, -0.12), (0.158, -0.1), (0.158, 0.1), (0.142, 0.12)], "#ffffff", SHINY, 10, c=(math.cos(a) * 1.4, 2.4 + math.sin(a) * 1.4, 0), R=rot(rz=math.degrees(a)))
    t.done(1000)
    t = Prop("hoopFoot")
    t.soft(ground(union(cap((0, 0.1, 0), (0, 0.95, 0), 0.13, 0.11), cap((-0.75, 0.05, 0), (0.75, 0.05, 0), 0.12), cap((0, 0.06, -0.5), (0, 0.06, 0.5), 0.12), k=0.12)), "#a36d46", vox=0.065, near=((0, .4, 0), .95))
    t.lathe([(0.14, 0.86), (0.2, 0.9), (0.2, 1.0), (0.14, 1.04)], "#ffcf3f", SHINY, 12)
    t.done(420)
    t = Prop("ball")  # a circus ball, radius 0.3
    for i in range(6):  # six panels, coloured and white in turn
        rings, P, fs = 9, [], []
        for j in range(rings + 1):
            for k in range(4):
                u, w = math.pi * j / rings, PI2 * (i + k / 3) / 6
                P.append((math.sin(u) * math.cos(w), math.cos(u), math.sin(u) * math.sin(w)))
        for j in range(rings):
            fs += [(j * 4 + k, j * 4 + k + 1, j * 4 + k + 5, j * 4 + k + 4) for k in range(3)]
        n = np.array(P, dtype=F)
        t._put(n * 0.3 + V(0, 0.3, 0), fs, np.tile(hexc("#ffffff"), (len(P), 1)), None, SHINY if i % 2 else TINTG, n)
    for y in (0.005, 0.595):
        t.dot((0, y, 0), (0.09, 0.018, 0.09), "#ffd23f", SHINY, 10)
    t.done(520)


def playground():
    t = Prop("slide")  # a long smooth slide down a rock: steps at the back, 2.6 high, runs along +z
    way = lambda z: 2.25 * (1 - step(-1.0, 2.6, z)) + 0.18
    chute = lambda p: smax(smax(np.abs(p[:, 0]) - 0.72, np.abs(p[:, 1] - way(p[:, 2]) - 0.5 * np.clip(np.abs(p[:, 0]) - 0.35, 0, 1)) - 0.09, 0.07), np.maximum(-1.45 - p[:, 2], p[:, 2] - 3.1), 0.06) * 0.7
    t.soft(chute, "#4bb9f0", SHINY, vox=0.085, lo=(-1, -.1, -1.7), hi=(1, 3, 3.3), floor=False, ao=0)
    for s in (-1, 1):  # round yellow rims
        t.rod([(s * 0.7, float(way(np.array([z]))[0]) + 0.2, z) for z in np.linspace(-1.5, 3.12, 16)], 0.12, "#ffe066", mat=SHINY, seg=8)
    t.soft(ground(lump(union(ell((0, 0.5, -1.9), (1.1, 1.75, 1.0)), ell((0.1, 0, -0.9), (1.15, 1.4, 1.2)), ell((0, 0.2, 0.6), (0.6, 0.55, 0.8)), k=0.3), 0.05, 3, 2)), "#a9a4b8", vox=0.12, lo=(-1.5, -.1, -3.2), hi=(1.5, 2.6, 1.6), npaint=[("#cfcbdb", lambda p, n: step(0, 0.8, n[:, 1])), ("#7cc85f", lambda p, n: step(1.9, 2.05, p[:, 1]) * step(0.5, 0.8, n[:, 1]))])
    for i in range(5):
        t.soft(box((0, 0.2 + 0.42 * i, -3.05 + 0.27 * i), (0.55, 0.12, 0.26), 0.08), "#e8bd84", vox=0.07, near=((0, .2 + .42 * i, -3.05 + .27 * i), .7), floor=False, ao=0)
    t.done(2000)
    t = Prop("seesawFoot")
    t.soft(ground(lump(ell((0, 0.05, 0), (0.55, 0.5, 0.5)), 0.03, 6, 2)), "#b7b2c4", vox=0.07, near=((0, .2, 0), .7), npaint=[("#d8d4e2", lambda p, n: step(0.2, 0.9, n[:, 1]))])
    t.done(260)
    t = Prop("seesawPlank")  # turns round its own origin, 4.4 long along x
    t.soft(union(box((0, 0.04, 0), (2.2, 0.075, 0.36), 0.06), *[ell((s * 1.95, 0.12, 0), (0.33, 0.1, 0.34)) for s in (-1, 1)], k=0.04), "#e0a35c", vox=0.08, lo=(-2.4, -.2, -.6), hi=(2.4, .4, .6), floor=False, ao=0, paint=[("#ff7a8a", lambda p: 1 - step(-2.3, -1.55, p[:, 0])), ("#5ac8f5", lambda p: step(1.55, 1.6, p[:, 0])), ("#ff7a8a", lambda p: 1 - step(-1.6, -1.55, p[:, 0])), ("#c98f5a", lambda p: 0.4 * (np.abs(p[:, 0]) < 1.5) * step(0.4, 0.9, np.sin(p[:, 2] * 30)))])
    for s in (-1, 1):
        t.rod([(s * 1.45, 0.08, -0.2), (s * 1.45, 0.45, -0.16), (s * 1.45, 0.48, 0.16), (s * 1.45, 0.08, 0.2)], 0.045, "#ffcf3f", mat=SHINY, seg=7)
    t.done(700)
    t = Prop("swingFrame")  # 3 wide, 3 high
    for s in (-1, 1):
        for z in (-0.75, 0.75):
            t.rod([(s * 1.6, 0, z), (s * 1.35, 2.95, 0)], 0.1, "#b5794f", r1=0.085, seg=8)
        t.dot((s * 1.36, 2.98, 0), 0.14, "#ffcf3f", SHINY, 9)
    t.rod([(-1.45, 2.92, 0), (0, 2.86, 0), (1.45, 2.92, 0)], 0.095, "#c98f5a", seg=9)
    for x, a in ((-1.2, 0.3), (-0.9, 2.0), (1.15, 1.0)):
        t.blade([(x + math.cos(a) * L, 2.98 - L * L, math.sin(a) * L) for L in (0, 0.15, 0.32, 0.45)], [0.03, 0.12, 0.1, 0.01], "#5dbb5a", "#a9e37a", thick=0.02, mat=SKIN)
    t.done(520)
    t = Prop("swingSeat")  # hangs from its origin (y = 2.87 in the game)
    for s in (-1, 1):
        t.rod([(s * 0.5, 0, 0), (s * 0.52, -2.1, 0)], 0.035, "#e8d3a2", seg=6)
    t.soft(box((0, -2.15, 0), (0.68, 0.07, 0.28), 0.06), "#ff7a8a", vox=0.05, near=((0, -2.15, 0), .8), floor=False, ao=0)
    t.done(300)
    t = Prop("puddle")  # 2.6 wide, flat; tint = the water or the mud
    pts = [((1.2 + 0.16 * math.sin(a * 3 + 1) + 0.08 * math.sin(a * 5)) * math.cos(a), (0.85 + 0.1 * math.sin(a * 2)) * math.sin(a)) for a in np.linspace(0, PI2, 40, endpoint=False)]
    t.soft(ground(poly([(x * 1.09, z * 1.12) for x, z in pts], "y", 0.0, 0.045, 0.04)), "#c79a68", vox=0.075, lo=(-1.7, -.1, -1.3), hi=(1.7, .1, 1.3), ao=0)
    t.soft(ground(poly(pts, "y", 0.02, 0.04, 0.03)), "#ffffff", TINTG, vox=0.075, lo=(-1.6, -.1, -1.2), hi=(1.6, .1, 1.2), ao=0)
    t.done(420)
    t = Prop("hay")  # a round-edged bale, 1.3 x 0.8 x 0.8
    t.soft(ground(lump(box((0, 0.4, 0), (0.65, 0.4, 0.4), 0.12), 0.012, 14, 3)), "#eec765", vox=0.07, near=((0, .4, 0), .85), ao=0.2, paint=[("#cf9f45", lambda p: 0.55 * step(0.3, 0.9, np.sin(p[:, 1] * 30 + 3 * np.sin(p[:, 0] * 6) + p[:, 2] * 9)))])
    for x in (-0.3, 0.3):
        t.soft(lambda p, x=x: smax(np.abs(box((0, 0.4, 0), (0.66, 0.41, 0.41), 0.12)(p)) - 0.02, np.abs(p[:, 0] - x) - 0.04, 0.02), "#e8637a", vox=0.05, near=((x, .4, 0), .7), ao=0)
    o = np.random.default_rng(1)
    for i in range(12):
        x, z, a = o.uniform(-.6, .6), o.uniform(-.35, .35), o.uniform(0, 6.28)
        t.rod([(x, 0.76, z), (x + 0.12 * math.cos(a), 0.92, z + 0.12 * math.sin(a))], 0.018, "#f7dc8c", r1=0.008, seg=4)
    t.done(620)
    t = Prop("hayBed")  # a round straw bed, radius 1.7, 0.4 high at the rim
    t.soft(ground(lump(union(torus((0, 0.14, 0), 1.42, 0.24), cyl((0, 0.08, 0), 1.4, 0.09, 0.05), k=0.15), 0.02, 9, 3)), "#ecc566", vox=0.1, lo=(-1.9, -.05, -1.9), hi=(1.9, .6, 1.9), ao=0.2, paint=[("#cf9f45", lambda p: 0.5 * step(0.2, 0.9, np.sin(ang(p) * 34 + p[:, 1] * 22 + np.hypot(p[:, 0], p[:, 2]) * 5)))])
    for i in range(34):
        a, r = o.uniform(0, 6.28), o.uniform(1.2, 1.65)
        b = a + o.uniform(0.9, 2.2)
        t.rod([(math.cos(a) * r, 0.3, math.sin(a) * r), (math.cos(a) * r + 0.3 * math.cos(b), 0.42, math.sin(a) * r + 0.3 * math.sin(b))], 0.028, ["#f9e096", "#dcae52"][i % 2], r1=0.012, seg=4)
    t.done(1200)
    t = Prop("basket")  # 1 wide, 0.95 high with its handle
    weave = lambda p: 0.022 * np.sin(ang(p) * 16) * np.sin(p[:, 1] * 38)
    wall = lambda p: smax(cyl((0, 0.27, 0), 0.38, 0.27, 0.05, top=0.5)(p) + weave(p), -cyl((0, 0.36, 0), 0.32, 0.29, 0.03, top=0.44)(p), 0.02)
    t.soft(wall, "#c98f52", vox=0.045, near=((0, .27, 0), .62), ao=0.15, paint=[("#e8bd7c", lambda p: step(-0.2, 0.6, weave(p) * 45 * -1))])
    t.soft(torus((0, 0.53, 0), 0.47, 0.055), "#b0733f", vox=0.05, near=((0, .53, 0), .6), floor=False, ao=0)
    t.rod([(0.47 * math.cos(a), 0.53 + 0.5 * math.sin(a), 0) for a in np.linspace(0, math.pi, 12)], 0.045, "#b0733f", seg=7)
    t.done(1300)
    t = Prop("telescopeFoot")
    for a, c in around(3, 0.5, 0.0, 0.5):
        t.rod([c, (0, 1.12, 0)], 0.06, "#b5794f", r1=0.05, seg=7)
        t.dot(c, (0.08, 0.05, 0.08), "#8a5a3c", seg=7)
    t.dot((0, 1.15, 0), 0.13, "#ffcf3f", SHINY, 10)
    t.done(300)
    t = Prop("telescope")  # looks along +z from its joint (y = 1.25 in the game)
    for z0, z1, r, c, m in ((-0.62, -0.05, 0.1, "#ffcf3f", SHINY), (-0.1, 0.45, 0.135, "#7a5cd6", SKIN), (0.4, 0.85, 0.17, "#8f6ff0", SKIN)):
        t.lathe([(r * 0.8, z0), (r, z0 + 0.02), (r, z1 - 0.02), (r * 0.8, z1)], c, m, 16, R=rot(rx=90))
    for z, r in ((0.4, 0.185), (0.84, 0.195), (-0.62, 0.12)):
        t.lathe([(r * 0.9, z - 0.04), (r, z - 0.025), (r, z + 0.025), (r * 0.9, z + 0.04)], "#ffcf3f", SHINY, 16, R=rot(rx=90))
    t.dot((0, 0, 0.85), (0.16, 0.16, 0.03), "#bff0ff", SHINY, 14)
    for a, z in ((0.6, 0.55), (2.2, 0.68), (4, 0.6), (1.4, 0.2), (3, 0.25)):
        t.dot((math.cos(a) * (0.17 if z > 0.4 else 0.135), math.sin(a) * (0.17 if z > 0.4 else 0.135), z), 0.03, "#ffe98a", seg=6)
    t.done(720)
    t = Prop("pinwheelStick")
    t.rod([(0, 0, 0), (0, 1.5, 0)], 0.045, "#fff3d8", seg=7)
    t.done(60)
    t = Prop("pinwheel")  # turns round z, radius 0.55 (y = 1.5 in the game)
    for i in range(6):
        a = PI2 * i / 6
        c, s = math.cos(a), math.sin(a)
        R = np.stack([V(c, s, 0), V(-s, c, 0), V(0, 0, 1)], 1)
        t.soft(lambda p, R=R: ell((0.3, 0.09, 0.03), (0.27, 0.14, 0.05))(p @ R), ["#ff5c7a", "#ffcf3f", "#5fcf7a", "#4bb9f0", "#a874ff", "#ff9a4d"][i], vox=0.05, near=((c * .3, s * .3, 0), .4), floor=False, ao=0)
    t.dot((0, 0, 0.07), 0.075, "#ffffff", SHINY, 9)
    t.done(560)
    t = Prop("sandcastle")
    tower = lambda x, z, r, h: union(cyl((x, h / 2, z), r * 1.12, h / 2, 0.04, top=r * 0.92), *[box((x + math.cos(a) * r * 0.8, h, z + math.sin(a) * r * 0.8), (0.055, 0.08, 0.055), 0.02) for a, _ in around(6, 1)], k=0.03)
    t.soft(ground(union(tower(0, 0, 0.34, 1.15), tower(-0.62, 0.35, 0.25, 0.72), tower(0.62, 0.35, 0.25, 0.72), box((0, 0.25, 0.4), (0.6, 0.25, 0.1), 0.04), ell((0, 0, 0.1), (1.15, 0.14, 0.9)), k=0.04)), "#f0d08e", vox=0.065, near=((0, .5, .1), 1.3), paint=[("#8a6040", inside(union(cap((0, 0.1, 0.5), (0, 0.24, 0.5), 0.12), ell((0, 0.75, 0.33), (0.08, 0.11, 0.08)), k=0), 0.02)), ("#dcb670", down(0.0, 0.25))])
    t.rod([(0, 1.15, 0), (0, 1.62, 0)], 0.022, "#b5794f", seg=5)
    t.soft(poly([(0.01, 1.6), (0.01, 1.38), (0.32, 1.49)], "z", 0, 0.018, 0.016), "#ff5c7a", vox=0.03, near=((.15, 1.5, 0), .24), floor=False, ao=0)
    t.done(1100)


# ------------------------------------------------------------------ the home valley
def home():
    t = Prop("caveHome")  # Rex's cave seen from outside: 13 wide, 8 high, door 3.4 wide, looks at +z
    hill = lump(union(ell((0, 1.2, -1), (5.2, 6.2, 4.6)), ell((-4.2, 0.4, 0), (2.9, 3.6, 3.0)), ell((4.4, 0.4, 0), (2.8, 4.2, 3.1)), ell((1.6, 5.6, -1.4), (2.2, 2.0, 2.0)), k=1.0), 0.14, 1.1, 4)
    door = lambda p: smax(np.hypot(p[:, 0], p[:, 1] - np.clip(p[:, 1], 0.4, 1.9)) - 1.72, 0.2 - p[:, 2], 0.4)
    t.soft(ground(cutf(hill, door, 0.3)), "#a78f9a", vox=0.19, lo=(-7.6, -.2, -6), hi=(7.6, 8.4, 4.6), ao=1.2, paint=[("#c9b2b0", lambda p: 0.8 * step(1, 6, p[:, 1])), ("#ecd0ac", lambda p: 1 - step(0.0, 0.34, door(p))), ("#4d3644", lambda p: (1 - step(-0.05, 0.12, door(p))) * (1 - step(0.4, 3.0, p[:, 2])))],
           npaint=[("#74c25d", lambda p, n: step(0.45, 0.7, n[:, 1]) * step(3.2, 4.2, p[:, 1] + 0.7 * np.sin(p[:, 0] * 1.7))), ("#a5e070", lambda p, n: 0.7 * step(0.8, 1.0, n[:, 1]) * step(3.8, 5.2, p[:, 1]))])
    for i, (x, y, z, s) in enumerate([(-2.3, 0.3, 3.4, 0.6), (2.4, 0.25, 3.5, 0.55), (3.1, 0.2, 3.3, 0.4), (-3.1, 0.2, 3.2, 0.42)]):
        t.dot((x, y, z), (s, s * 0.8, s * 0.9), ["#bdb3c4", "#a79db2"][i % 2], seg=10)
    t.done(2400)
    t = Prop("den")  # a snug little home for the pet, 3 wide, 2 high, door 1.2
    hill = lump(union(ell((0, 0.5, -0.1), (1.35, 1.35, 1.2)), ell((-0.85, 0.2, 0), (0.75, 0.8, 0.8)), ell((0.9, 0.2, 0.05), (0.7, 0.65, 0.75)), k=0.3), 0.04, 3.5, 4)
    door = lambda p: smax(np.hypot(p[:, 0], p[:, 1] - np.clip(p[:, 1], 0.1, 0.55)) - 0.52, 0.1 - p[:, 2], 0.12)
    t.soft(ground(cutf(hill, door, 0.1)), "#b098a0", vox=0.085, lo=(-1.8, -.1, -1.5), hi=(1.8, 2.1, 1.3), ao=0.4, paint=[("#f0d6b2", lambda p: 1 - step(0.0, 0.11, door(p))), ("#5a4050", lambda p: (1 - step(-0.02, 0.05, door(p))) * (1 - step(0.0, 0.9, p[:, 2])))],
           npaint=[("#74c25d", lambda p, n: step(0.35, 0.6, n[:, 1]) * step(1.05, 1.35, p[:, 1] + 0.15 * np.sin(p[:, 0] * 6))), ("#a5e070", lambda p, n: 0.7 * step(0.8, 1.0, n[:, 1]) * step(1.2, 1.5, p[:, 1]))])
    t.soft(union(cap((-0.2, 1.42, 0.98), (0.2, 1.42, 0.98), 0.07), *[ell((s * 0.24, y, 0.98), 0.085) for s in (-1, 1) for y in (1.37, 1.47)], k=0.03), "#fff8e8", vox=0.045, near=((0, 1.42, .98), .42), floor=False, ao=0)
    for a, x, z in ((0.3, -1.25, 0.95), (1.1, 1.2, 0.95), (2, 1.45, 0.75)):
        for b, c in around(5, 0.07):
            t.dot((x + c[0], 0.24 + 0.05 * math.sin(b), z + c[2]), (0.055, 0.03, 0.055), "#ffd23f" if x < 0 else "#ff9fd0", seg=6)
        t.rod([(x, 0, z), (x, 0.23, z)], 0.02, "#57b255", seg=4)
        t.dot((x, 0.26, z), 0.035, "#ffffff", seg=6)
    t.done(1300)
    t = Prop("pondRing")  # stones round a pool: inner radius 1.05, tint nothing; the water is a disc in the game
    for i, (a, c) in enumerate(around(13, 1.24, 0.0)):
        s = 1 + 0.22 * math.sin(i * 2.7)
        t.soft(ground(lump(ell((c[0], 0.08, c[2]), (0.31 * s, 0.24 * s, 0.25), rot(ry=90 - math.degrees(a))), 0.015, 8, i)), ["#b7b2c4", "#cfcbdb", "#a39db2"][i % 3], vox=0.075, near=((c[0], .1, c[2]), .42), ao=0.15)
    t.done(900)
    t = Prop("perch")  # a rock table for the pterosaur: top at 3.7, radius 1.6
    t.soft(ground(lump(union(cyl((0, 1.6, 0), 1.35, 1.7, 0.2, top=0.95), cyl((0, 3.4, 0), 1.6, 0.3, 0.2), ell((0.9, 0.2, 0.5), (0.8, 0.7, 0.8)), k=0.35), 0.06, 2.6, 5)), "#ab9ba6", vox=0.13, lo=(-2.1, -.1, -2.1), hi=(2.1, 4, 2.1), ao=0.6, paint=[("#c9b9bd", lambda p: 0.7 * step(0.3, 0.9, np.sin(p[:, 1] * 4.2)))], npaint=[("#74c25d", lambda p, n: step(3.3, 3.55, p[:, 1]) * step(0.1, 0.5, n[:, 1]))])
    t.done(800)
    t = Prop("lectern")  # a stone desk with an open fossil book, 1.75 high
    t.soft(ground(lump(union(cap((0, 0.1, 0), (0, 1.2, 0), 0.36, 0.26), ell((0, 0.05, 0), (0.62, 0.22, 0.55)), k=0.2), 0.02, 6, 3)), "#aaa0b0", vox=0.075, near=((0, .6, 0), .9))
    R = rot(rx=22)
    P = lambda y, z=0.0: tuple(V(0, 1.38, 0) + R @ V(0, y, z))
    t.soft(box(P(0), (0.78, 0.09, 0.55), 0.06, R), "#c9c2cf", vox=0.065, near=((0, 1.38, 0), 1.0), floor=False, ao=0)
    t.soft(box(P(0.13), (0.68, 0.045, 0.46), 0.03, R), "#2fae6a", vox=0.05, near=((0, 1.5, 0), .9), floor=False, ao=0)
    for s in (-1, 1):
        c = V(0, 1.38, 0) + R @ V(s * 0.31, 0.2, 0)
        t.soft(box(c, (0.31, 0.04, 0.41), 0.035, R @ rot(rz=s * 5)), "#fff8e8", vox=0.04, near=(c, .55), floor=False, ao=0)
    b = lambda x, z: tuple(V(0, 1.38, 0) + R @ V(x, 0.25, z))
    t.rod([b(-0.42, 0.12), b(-0.2, -0.1)], 0.028, "#c49a6a", seg=6)
    for q in (b(-0.45, 0.09), b(-0.38, 0.15), b(-0.23, -0.13), b(-0.16, -0.07)):
        t.dot(q, 0.042, "#c49a6a", seg=7)
    for i in range(3):
        t.rod([b(0.12, -0.2 + 0.14 * i), b(0.5 - 0.1 * (i == 2), -0.2 + 0.14 * i)], 0.013, "#c8bcd2", seg=4)
    t.done(1000)
    t = Prop("camera")  # a friendly camera on three legs, looks at +z, 1.85 high
    for a, c in around(3, 0.42, 0.0, 0.5):
        t.rod([c, (0, 1.2, 0)], 0.045, "#b5794f", r1=0.04, seg=6)
    t.soft(union(box((0, 1.48, 0), (0.42, 0.28, 0.2), 0.09), box((0.12, 1.78, 0), (0.14, 0.07, 0.12), 0.04), k=0.05), "#ff7a8a", vox=0.05, near=((0, 1.55, 0), .62), floor=False, ao=0, paint=[("#fff3d8", lambda p: 1 - step(0.09, 0.11, np.abs(p[:, 1] - 1.42)))])
    for r, z0, z1, c, m in ((0.23, 0.18, 0.34, "#5b4a6a", SKIN), (0.18, 0.3, 0.42, "#ffcf3f", SHINY)):
        t.lathe([(r * 0.9, z0), (r, z0 + 0.02), (r, z1 - 0.02), (r * 0.85, z1)], c, m, 16, c=(0, 1.46, 0), R=rot(rx=90))
    t.dot((0, 1.46, 0.39), (0.15, 0.15, 0.05), "#7fd6ff", SHINY, 14)
    t.dot((-0.05, 1.52, 0.435), (0.035, 0.035, 0.012), "#ffffff", SHINY, 7)
    t.dot((-0.26, 1.78, 0), (0.07, 0.045, 0.07), "#ffcf3f", SHINY, 9)
    t.done(700)
    t = Prop("stump")  # 0.5 high, 1.4 wide
    t.soft(ground(union(cyl((0, 0.25, 0), 0.68, 0.26, 0.04, top=0.6), *[cap((0, 0.16, 0), c, 0.18, 0.07) for _, c in around(6, 0.92, 0.0, 0.2)], k=0.14)), "#a36d46", vox=0.065, near=((0, .2, 0), 1.1), ao=0.2, paint=[("#f0c88e", lambda p: step(0.47, 0.49, p[:, 1]) * (1 - step(0.55, 0.57, np.hypot(p[:, 0], p[:, 2])))), ("#cf9a62", lambda p: step(0.47, 0.49, p[:, 1]) * (1 - step(0.03, 0.06, np.abs(np.hypot(p[:, 0], p[:, 2]) - 0.3))) * 0.8)])
    t.done(620)
    t = Prop("stoneTable")  # round, top at 1.04, radius 2.45
    t.soft(ground(lump(union(cyl((0, 0.45, 0), 1.5, 0.45, 0.1, top=1.3), ell((0, 0, 0), (1.9, 0.25, 1.9)), k=0.2), 0.03, 3, 2)), "#a59aab", vox=0.14, lo=(-2.2, -.1, -2.2), hi=(2.2, 1.0, 2.2), ao=0.5)
    t.soft(lump(cyl((0, 0.93, 0), 2.45, 0.115, 0.1), 0.012, 4, 5), "#d8cdd2", vox=0.11, lo=(-2.7, .7, -2.7), hi=(2.7, 1.2, 2.7), floor=False, ao=0, paint=[("#c4b6c0", down(0.86, 0.95))])
    t.done(900)
    t = Prop("woodTable")  # 5.6 x 2.2, top at 0.65
    t.soft(box((0, 0.56, 0), (2.8, 0.1, 1.1), 0.07), "#d9a870", vox=0.1, lo=(-3, .3, -1.3), hi=(3, .8, 1.3), floor=False, ao=0, paint=[("#b07c4a", lambda p: 0.8 * (1 - step(0.015, 0.05, np.abs(((p[:, 2] + 1.1) % 0.55) - 0.0)))), ("#c9935c", lambda p: 0.4 * step(0.5, 0.95, np.sin(p[:, 0] * 2.5 + 6 * np.sin(p[:, 2] * 5))))])
    for x in (-2.4, 2.4):
        for z in (-0.8, 0.8):
            t.rod([(x * 1.04, 0, z * 1.05), (x, 0.5, z)], 0.14, "#a36d46", r1=0.12, seg=8)
    t.done(700)
    t = Prop("throne")
    t.soft(ground(lump(union(box((0, 0.35, 0.05), (0.65, 0.35, 0.55), 0.1), box((0, 1.2, -0.42), (0.62, 1.1, 0.16), 0.14), box((-0.6, 0.72, 0.05), (0.13, 0.15, 0.5), 0.09), box((0.6, 0.72, 0.05), (0.13, 0.15, 0.5), 0.09), k=0.08), 0.015, 5, 2)), "#aaa6b8", vox=0.08, near=((0, 1.1, 0), 1.5), npaint=[("#cfcbdb", lambda p, n: step(0, 0.9, n[:, 1]))])
    t.soft(box((0, 0.76, 0.08), (0.44, 0.08, 0.42), 0.07), "#ff7a8a", vox=0.06, near=((0, .76, .08), .6), floor=False, ao=0)
    for x in (-0.42, 0, 0.42):
        t.dot((x, 2.32 + (0.08 if x == 0 else 0), -0.42), 0.12, "#ffcf3f", SHINY, 10)
    t.done(800)
    t = Prop("stage")  # 7 x 4, floor at 0.62: scale it
    t.soft(ground(box((0, 0.3, 0), (3.5, 0.3, 2), 0.08)), "#c98f5a", vox=0.13, lo=(-3.8, -.1, -2.3), hi=(3.8, .8, 2.3), ao=0, paint=[("#a36d46", lambda p: 0.7 * (p[:, 1] < 0.54) * (1 - step(0.02, 0.06, np.abs((p[:, 0] % 0.5) - 0.25))))])
    t.soft(box((0, 0.61, 0), (3.3, 0.04, 1.8), 0.03), "#e8506a", vox=0.11, lo=(-3.5, .4, -2), hi=(3.5, .8, 2), floor=False, ao=0)
    for i in range(9):
        t.dot((-3.0 + 0.75 * i, 0.36, 2.0), (0.11, 0.11, 0.05), "#ffe066", SHINY, 8)
    for s in (-1, 1):
        t.rod([(s * 3.7, 0, -2), (s * 3.7, 4.4, -2)], 0.14, "#b5794f", seg=9)
        t.dot((s * 3.7, 4.45, -2), 0.22, "#ffcf3f", SHINY, 10)
    n = 9
    t.soft(lambda p: smax(np.abs(p[:, 2] + 2) - 0.12 - 0.05 * np.sin(p[:, 0] * 11), smax(np.abs(p[:, 0]) - 3.75, np.maximum(p[:, 1] - 4.45, 3.95 - 0.14 * np.abs(np.sin(p[:, 0] * PI2 / 1.5)) - p[:, 1]), 0.03), 0.05) * 0.8, "#ff6f94", vox=0.09, lo=(-4, 3.6, -2.4), hi=(4, 4.6, -1.6), floor=False, ao=0, paint=[("#ffcf3f", lambda p: 1 - step(0.02, 0.05, np.abs(p[:, 1] - 4.03 + 0.14 * np.abs(np.sin(p[:, 0] * PI2 / 1.5)))))])
    t.done(1700)


# ------------------------------------------------------------------ water toys, snow
def water():
    t = Prop("duckBody")  # a bath duck, 1.1 high, looks at +z
    t.soft(union(ell((0, 0.33, -0.02), (0.44, 0.33, 0.52)), cap((0, 0.45, -0.42), (0, 0.6, -0.6), 0.14, 0.06), ell((0, 0.82, 0.27), 0.29), ell((-0.4, 0.42, -0.08), (0.11, 0.2, 0.3), rot(rz=-12)), ell((0.4, 0.42, -0.08), (0.11, 0.2, 0.3), rot(rz=12)), k=0.07), "#ffffff", TINTG, vox=0.055, near=((0, .55, 0), .85), floor=False, ao=0.2, paint=[("#f1e2c8", down(0.0, 0.3))])
    t.done(620)
    t = Prop("duckBeak")
    t.soft(union(ell((0, 0.78, 0.55), (0.15, 0.05, 0.14)), ell((0, 0.72, 0.52), (0.11, 0.035, 0.1)), k=0.03), "#ffffff", TINTG, vox=0.035, near=((0, .75, .55), .24), floor=False, ao=0)
    t.done(120)
    t = Prop("duckEyes")
    for s in (-1, 1):
        t.dot((s * 0.125, 0.9, 0.515), (0.036, 0.05, 0.03), "#ffffff", TINTG, 9)
    t.done(200)
    t = Prop("swimRing")  # 1.35 wide
    seg = lambda p: np.sin(ang(p) * 4)
    t.soft(torus((0, 0.2, 0), 0.48, 0.195), "#ff4d6d", SHINY, vox=0.055, near=((0, .2, 0), .75), floor=False, ao=0.12, paint=[("#ffffff", lambda p: step(-0.12, 0.12, seg(p)))])
    t.done(620)
    t = Prop("beachBall")
    cols = ["#ff4d6d", "#ffffff", "#ffd84d", "#ffffff", "#4dc9ff", "#ffffff"]
    t.soft(ell((0, 0.5, 0), 0.5), "#ffffff", SHINY, vox=0.045, near=((0, .5, 0), .6), floor=False, ao=0, paint=[(c, (lambda i: lambda p: (np.floor((ang(p) / PI2 % 1) * 6).astype(int) == i).astype(F))(i)) for i, c in enumerate(cols)])
    t.dot((0, 0.995, 0), (0.1, 0.02, 0.1), "#7be37a", SHINY, 10)
    t.done(620)
    t = Prop("raft")  # logs and a sail, 2.4 long along z
    for i in range(5):
        x = (i - 2) * 0.32
        t.soft(cyl((x, 0.16, 0), 0.165, 1.2 - 0.06 * abs(i - 2), 0.05, rot(rx=90)), "#b5794f" if i % 2 else "#c98f5a", vox=0.06, near=((x, .16, 0), 1.3), floor=False, ao=0, paint=[("#f0c88e", lambda p, i=i: step(1.14 - 0.06 * abs(i - 2), 1.16 - 0.06 * abs(i - 2), np.abs(p[:, 2])))])
    for z in (-0.7, 0.7):
        t.rod([(-0.82, 0.3, z), (0, 0.345, z), (0.82, 0.3, z)], 0.045, "#e8d3a2", seg=6)
    t.rod([(0, 0.2, 0), (0, 2.1, 0)], 0.06, "#a36d46", seg=7)
    t.soft(lambda p: smax(np.abs(p[:, 2] - 0.22 + 0.5 * p[:, 0] ** 2 * 0.4 + 0.25 * (p[:, 1] - 1.35) ** 2) - 0.035, box((0, 1.35, 0.1), (0.72, 0.58, 0.5), 0.06)(p), 0.03), "#fff3d8", vox=0.06, near=((0, 1.35, .1), .95), floor=False, ao=0, paint=[("#ff7a8a", lambda p: step(0.0, 0.25, np.sin(p[:, 1] * 11)))])
    t.done(1300)


def snow():
    WHITE, BLUE = "#ffffff", "#d3e6fb"
    top = [(WHITE, lambda p, n: step(-0.4, 0.3, n[:, 1]))]
    t = Prop("snowPile")  # 1.7 wide, 0.68 high
    t.soft(ground(lump(union(ell((0, 0.22, 0), (0.78, 0.45, 0.68)), ell((0.5, 0.12, 0.2), (0.4, 0.34, 0.38)), ell((-0.5, 0.1, 0.12), (0.36, 0.26, 0.34)), k=0.16), 0.015, 7, 2)), BLUE, vox=0.065, near=((0, .25, 0), 1.0), npaint=top)
    t.done(420)
    t = Prop("snowball")
    t.soft(lump(ell((0, 0.4, 0), 0.4), 0.012, 9, 4), BLUE, vox=0.06, near=((0, .4, 0), .5), floor=False, ao=0, npaint=top)
    t.done(260)
    t = Prop("snowBody")
    legs = [cap((sx * 0.68, 0.75, sz * 0.82), (sx * 0.72, 0.22, sz * 0.86), 0.4, 0.36) for sx in (-1, 1) for sz in (-1, 1)]
    t.soft(ground(lump(union(ell((0, 1.18, 0), (1.18, 1.0, 1.62)), *legs, cap((0, 1.5, 1.1), (0, 1.85, 1.5), 0.62, 0.6), k=0.16), 0.03, 3.4, 1)), BLUE, vox=0.13, lo=(-1.6, -.1, -2), hi=(1.6, 2.7, 2.3), npaint=top)
    for i in range(5):  # icicle plates along the back
        z = 0.75 - 0.5 * i
        t.soft(lambda p, z=z, i=i: ell((0, 2.18 - 0.09 * (i - 2) ** 2, z), (0.09, 0.36, 0.26))(p), "#9bd4f7", SHINY, vox=0.065, near=((0, 2.18 - .09 * (i - 2) ** 2, z), .45), floor=False, ao=0)
    for z in (0.95, 0.5):
        pass
    t.done(1500)
    t = Prop("snowHead")
    t.soft(lump(union(ell((0, 2.28, 1.62), (0.8, 0.76, 0.76)), ell((0, 2.05, 2.25), (0.54, 0.42, 0.52)), k=0.2), 0.02, 4, 2), BLUE, vox=0.1, near=((0, 2.2, 1.9), 1.15), floor=False, ao=0.2, npaint=top)
    t.rod([(-0.28, 1.98, 2.66), (-0.14, 1.88, 2.73), (0, 1.85, 2.76), (0.14, 1.88, 2.73), (0.28, 1.98, 2.66)], 0.032, "#4a5a78", seg=6)
    t.done(620)
    t = Prop("snowTail")
    t.soft(ground(lump(union(ell((0, 0.92, -1.7), (0.68, 0.6, 0.62)), ell((0, 0.78, -2.4), 0.5), ell((0, 0.68, -2.98), 0.36), ell((0, 0.72, -3.42), 0.24), k=0.14), 0.02, 4, 3)), BLUE, vox=0.1, lo=(-.9, 0, -3.9), hi=(.9, 1.7, -.9), npaint=top)
    t.done(420)
    t = Prop("snowScarf")
    R = rot(rx=62)
    ribbed = lambda p: 0.02 * np.sin(np.arctan2(p[:, 2] - 1.32, p[:, 0]) * 20)
    t.soft(lambda p: torus((0, 1.78, 1.32), 0.68, 0.17, rot(rx=32), squash=1.15)(p) + ribbed(p), "#ff4d6d", vox=0.075, near=((0, 1.78, 1.32), 1.05), floor=False, ao=0.15, paint=[("#ffffff", lambda p: step(0.2, 0.5, np.sin(np.arctan2(p[:, 2] - 1.32, p[:, 0]) * 7)))])
    t.soft(union(cap((0.42, 1.5, 1.98), (0.52, 0.95, 2.14), 0.14, 0.17), k=0) if False else lambda p: box((0.5, 1.12, 2.02), (0.19, 0.45, 0.07), 0.06, rot(rx=-14, rz=8))(p), "#ff4d6d", vox=0.06, near=((.5, 1.12, 2.02), .6), floor=False, ao=0, paint=[("#ffffff", lambda p: step(0.2, 0.5, np.sin(p[:, 1] * 13)))])
    t.done(900)
    t = Prop("snowHat")  # a knitted hat with a bobble
    t.soft(lambda p: smax(ell((0, 2.86, 1.5), (0.62, 0.78, 0.6))(p) + 0.012 * np.cos(np.arctan2(p[:, 2] - 1.5, p[:, 0]) * 14), 2.86 - p[:, 1], 0.05), "#4a78ff", vox=0.08, near=((0, 3.2, 1.5), .95), floor=False, ao=0, paint=[("#ffe35a", lambda p: 1 - step(0.05, 0.09, np.abs(p[:, 1] - 3.22 - 0.05 * np.sin(np.arctan2(p[:, 2] - 1.5, p[:, 0]) * 8))))])
    t.soft(lambda p: torus((0, 2.88, 1.5), 0.58, 0.13, squash=1.2)(p) + 0.015 * np.cos(np.arctan2(p[:, 2] - 1.5, p[:, 0]) * 18), "#ffffff", vox=0.075, near=((0, 2.88, 1.5), .85), floor=False, ao=0)
    t.soft(lump(ell((0, 3.72, 1.5), 0.2), 0.02, 22, 1), "#ffe35a", vox=0.05, near=((0, 3.72, 1.5), .28), floor=False, ao=0)
    t.done(900)
    t = Prop("snowEyes")
    for s in (-1, 1):
        t.dot((s * 0.36, 2.5, 2.2), (0.17, 0.2, 0.14), "#ffffff", SHINY, 14)
        t.dot((s * 0.35, 2.5, 2.31), (0.1, 0.13, 0.07), "#2b2236", SHINY, 12)
        t.dot((s * 0.31, 2.56, 2.37), (0.035, 0.04, 0.025), "#ffffff", SHINY, 7)
        t.dot((s * 0.55, 2.2, 2.2), (0.13, 0.09, 0.08), "#ffb3c8", seg=9)
    t.soft(cap((0, 2.2, 2.7), (0, 2.18, 3.1), 0.13, 0.035), "#ff8a2e", vox=0.045, near=((0, 2.2, 2.88), .36), floor=False, ao=0, paint=[("#e86f1c", lambda p: 0.5 * step(0.5, 0.9, np.sin(p[:, 2] * 45)))])
    t.done(620)
    t = Prop("flake")  # a fat snowflake, radius 0.5, flat in z
    arms = []
    for i in range(6):
        a = PI2 * i / 6 + math.pi / 2
        d, s = V(math.cos(a), math.sin(a), 0), V(-math.sin(a), math.cos(a), 0)
        arms.append(cap((0, 0, 0), d * 0.47, 0.055, 0.05))
        for q in (-1, 1):
            arms.append(cap(d * 0.27, d * 0.4 + s * q * 0.13, 0.042))
    t.soft(union(*arms, ell((0, 0, 0), (0.13, 0.13, 0.08)), k=0.03), "#ffffff", CRYSTAL, vox=0.036, near=((0, 0, 0), .6), floor=False, ao=0)
    t.done(720)
    t = Prop("igloo")  # radius 1.9, door at +z
    dome = lambda p: smax(ell((0, 0, 0), (1.9, 1.75, 1.9))(p), -ell((0, 0, 0), (1.6, 1.45, 1.6))(p), 0.03)
    tun = lambda p: smax(np.maximum(cap((0, 0.25, 1.2), (0, 0.25, 2.5), 0.88)(p), p[:, 2] - 2.4), -cap((0, 0.2, 0), (0, 0.2, 4), 0.62)(p), 0.05)
    allf = lambda p: smax(smin(dome(p), tun(p), 0.08), -cap((0, 0.2, 0.5), (0, 0.2, 4), 0.62)(p), 0.05)
    brick = lambda p: np.minimum(np.abs((p[:, 1] % 0.42) - 0.21), 0.5 * np.abs(((ang(p) * 1.9 + 0.5 * np.floor(p[:, 1] / 0.42)) % 1) - 0.5) + 0.0)
    t.soft(ground(lambda p: allf(p)), "#eef7ff", vox=0.11, lo=(-2.1, -.1, -2.1), hi=(2.1, 2, 2.7), paint=[("#b4d6f2", lambda p: 0.8 * (1 - step(0.02, 0.05, np.abs((p[:, 1] % 0.42) - 0.21)))), ("#6f93c4", lambda p: (1 - step(0.0, 0.05, ell((0, 0, 0), (1.63, 1.48, 1.63))(p))) * 0.8)], npaint=[(WHITE, lambda p, n: 0.7 * step(0.6, 0.95, n[:, 1]))])
    t.done(1500)


# ------------------------------------------------------------------ big sights of the places: circus, farm, kitchen, stage, cave, home
def sheet(t, grid, color, mat=SKIN):
    """a piece of cloth: grid[i][j] = points, color(i, j) = colour"""
    P = np.array(grid, dtype=F)
    h, w = P.shape[:2]
    faces = [(i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1) for i in range(h - 1) for j in range(w - 1)]
    P = P.reshape(-1, 3)
    col = np.array([hexc(color(i, j)) for i in range(h) for j in range(w)], dtype=F)
    t._put(P, faces, col, None, mat, smooth_normals(P, faces))


def places():
    RED, WHITE, GOLD_ = "#f0485a", "#fff6ea", "#ffcf3f"
    t = Prop("bigTop")  # the circus tent: 19 wide, 10 high, the door looks at +z
    n = 24
    for i in range(n):
        us = np.linspace(0, 1, 5)
        a = lambda u: PI2 * (i + u) / n
        put = lambda rows, c: sheet(t, [[(r * (1 + k * math.sin(math.pi * u)) * math.cos(a(u)), y - d * math.sin(math.pi * u), r * (1 + k * math.sin(math.pi * u)) * math.sin(a(u))) for u in us] for r, y, k, d in rows], c)
        c1, c2 = (RED, WHITE) if i % 2 else (WHITE, RED)
        put([(9.05, 0, 0.012, 0), (8.95, 2, 0.02, 0), (8.9, 4.1, 0.012, 0)], lambda *_: c1)
        put([(9.62, 3.62, 0.0, 0.42), (9.64, 3.72, 0.0, 0.42), (9.6, 4.25, 0.004, 0)], lambda r, j: GOLD_ if r == 0 else c2)
        roof = [(9.6, 4.25, 0.004, 0.02), (8.0, 4.72, 0.004, 0.1), (6.2, 5.42, 0.004, 0.14), (4.4, 6.35, 0.004, 0.13), (3.0, 7.25, 0.004, 0.07), (2.1, 8.0, 0, 0)]
        put(roof, lambda *_: c1)
        if i % 2 == 0:
            t.dot((9.66 * math.cos(a(0)), 4.22, 9.66 * math.sin(a(0))), 0.16, GOLD_, SHINY, 6)
    for i in range(12):
        us = np.linspace(0, 1, 4)
        a = lambda u: PI2 * (i + u) / 12
        c1 = RED if i % 2 else WHITE
        sheet(t, [[(r * math.cos(a(u)), y - d * math.sin(math.pi * u), r * math.sin(a(u))) for u in us] for r, y, d in ((2.55, 8.2, 0.22), (2.5, 8.5, 0), (1.5, 9.0, 0.03), (0.6, 9.7, 0.02), (0.1, 10.3, 0))], lambda r, j: GOLD_ if r == 0 else c1)
    t.lathe([(2.1, 7.95), (2.1, 8.5)], "#ffb84d", seg=16)
    t.rod([(0, 10.1, 0), (0, 11.5, 0)], 0.09, "#fff3d8", seg=6)
    t.dot((0, 10.35, 0), 0.3, GOLD_, SHINY, 10)
    sheet(t, [[(x, y0 + 0.08 * math.sin(x * 5), 0.12 * math.sin(x * 4)) for x in np.linspace(0, 1.7, 7)] for y0 in (11.45, 11.1, 10.75)], lambda *_: "#4bb9f0")
    sheet(t, [[(x, y0 + 0.08 * math.sin(x * 5), 0.12 * math.sin(x * 4)) for x in np.linspace(0, 1.7, 7)] for y0 in (10.75, 11.1, 11.45)], lambda *_: "#4bb9f0")
    arch = [(1.7 * math.cos(b), 1.75 + 1.6 * math.sin(b)) for b in np.linspace(0, math.pi, 11)]
    t.soft(poly([(-1.7, 0)][:0] + [(1.7, -0.2)] + arch + [(-1.7, -0.2)], "z", 9.0, 0.25, 0.08), "#59304a", vox=0.16, lo=(-2.1, -.1, 8.5), hi=(2.1, 3.7, 9.5), ao=0, paint=[("#ffb46b", lambda p: 0.75 * (1 - step(0.2, 2.2, np.hypot(p[:, 0], p[:, 1] - 0.4))))])
    t.rod([(1.8, 0, 9.2)] + [(x * 1.06, y * 1.03, 9.2) for x, y in arch] + [(-1.8, 0, 9.2)], 0.15, GOLD_, mat=SHINY, seg=7)
    for sx in (-1, 1):  # curtains tied back
        w = [(0, 1.0), (0.35, 0.8), (0.55, 0.42), (0.7, 0.5), (1, 0.75)]
        g = []
        for v in np.linspace(0, 1, 9):
            y = 3.05 * (1 - v)
            ww = np.interp(v, [q[0] for q in w], [q[1] for q in w])
            row = [(sx * (1.72 - ww * u * 1.35), y, 9.3 + 0.07 * math.sin(u * 14)) for u in np.linspace(0, 1, 9)]
            g.append(row if sx < 0 else row[::-1])
        sheet(t, g, lambda *_: "#4bb9f0")
        t.dot((sx * 1.45, 1.38, 9.4), (0.36, 0.12, 0.14), GOLD_, SHINY, 8)
    t.soft(lambda p: poly([((0.95 if k % 2 == 0 else 0.45) * math.sin(PI2 * k / 10), 4.45 + (0.95 if k % 2 == 0 else 0.45) * math.cos(PI2 * k / 10)) for k in range(10)], "z", 9.75, 0.1, 0.08)(p), GOLD_, SHINY, vox=0.1, near=((0, 4.45, 9.75), 1.15), floor=False, ao=0)
    t.done(6000)
    t = Prop("podium")  # a circus drum to stand on: 2 wide, 0.62 high
    t.lathe([(1.0, 0), (1.0, 0.1), (0.97, 0.13), (0.86, 0.5), (0.88, 0.54), (0.88, 0.62), (0.82, 0.64), (0, 0.64)], "#ffffff", TINT, 20, sharp=True, paint=[("#fff3c8", lambda p: ((p[:, 1] < 0.115) | (p[:, 1] > 0.53)) * 1.0)])
    for k in range(5):
        a = PI2 * k / 5 + math.pi / 2
        t.dot((0.93 * math.cos(a), 0.31, 0.93 * math.sin(a)), (0.12, 0.12, 0.05), GOLD_, SHINY, 7, R=rot(ry=90 - math.degrees(a)))
    t.done(420)
    t = Prop("curb")  # one soft block of a ring: 1.5 along x
    t.soft(ground(box((0, 0.2, 0), (0.74, 0.24, 0.26), 0.16)), "#ffffff", TINT, vox=0.1, lo=(-.9, -.1, -.4), hi=(.9, .6, .4), ao=0.1)
    t.done(130)

    t = Prop("windmill")  # 6.2 high to the top of its cap; the sails turn at (0, 4.75, 1.75)
    tower = cyl((0, 2.2, 0), 1.75, 2.4, 0.15, top=1.2)
    door = cap((0, 0.2, 1.9), (0, 1.0, 1.9), 0.56)
    t.soft(ground(cutf(tower, lambda p: door(p), 0.05)), "#fff0d6", vox=0.13, lo=(-2.1, -.1, -2.1), hi=(2.1, 5, 2.1), ao=0.4, paint=[("#e2bd92", lambda p: 1 - step(0.55, 0.75, p[:, 1] + 0.08 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 9))), ("#7a4f3c", lambda p: 1 - step(0.0, 0.07, door(p)))])
    t.rod([(-0.62, 0, 1.72), (-0.62, 1.0, 1.62), (-0.36, 1.5, 1.52), (0, 1.68, 1.48), (0.36, 1.5, 1.52), (0.62, 1.0, 1.62), (0.62, 0, 1.72)], 0.1, "#c0885a", seg=6)
    for x, y, z in ((0, 2.75, 1.4),):
        t.dot((x, y, z), (0.36, 0.36, 0.14), "#6cc4ea", SHINY, 10)
        t.soft(torus((x, y, z + 0.05), 0.38, 0.075, rot(rx=90)), "#c0885a", vox=0.06, near=((x, y, z), .6), floor=False, ao=0)
    t.soft(lump(lambda p: smax(cyl((0, 5.3, 0), 1.62, 0.95, 0.25, top=0.22)(p), 4.45 - p[:, 1], 0.1), 0.03, 5, 2), "#f0735a", vox=0.13, lo=(-1.9, 4.2, -1.9), hi=(1.9, 6.6, 1.9), floor=False, ao=0.2, paint=[("#d9553f", lambda p: 0.8 * step(0.2, 0.9, np.sin(p[:, 1] * 13)))])
    t.dot((0, 6.35, 0), 0.2, GOLD_, SHINY, 8)
    t.rod([(0, 4.75, 1.1), (0, 4.75, 1.85)], 0.17, "#8a5a3c", seg=8)
    for a, x, z in ((0, -1.5, 1.5), (1, 1.55, 1.35), (2, 1.9, 0.9)):
        t.soft(ground(ell((x, 0.1, z), (0.42, 0.42, 0.36))), "#66bf57", vox=0.11, near=((x, .2, z), .6))
        for b, c in around(4, 0.26):
            t.dot((x + c[0], 0.42, z + c[2]), 0.08, ["#ff8fc0", "#ffe066", "#ffffff"][a], seg=5)
    t.done(2600)
    t = Prop("sails")  # turn round z, radius 2.7
    for k, c in enumerate(("#ff7a8a", "#ffd23f", "#5ac8f5", "#8ad86a")):
        R = rot(rz=90 * k)
        q = lambda *v: tuple(np.array(v, dtype=F) @ R.T)
        t.rod([q(0, 0, 0), q(0, 2.75, 0)], 0.075, "#a36d46", seg=6)
        f = box((0.36, 1.68, 0.02), (0.36, 0.95, 0.03), 0.03)
        t.soft(lambda p: f(p @ R), c, vox=0.09, near=(q(0.36, 1.68, 0.02), 1.15), floor=False, ao=0, paint=[("#ffffff", lambda p: 0.75 * (np.abs(((p @ R)[:, 1] % 0.62) - 0.31) < 0.09))])
        t.rod([q(0.74, 0.7, 0.02), q(0.74, 2.66, 0.02)], 0.045, "#c0885a", seg=5)
    t.dot((0, 0, 0.08), (0.27, 0.27, 0.2), GOLD_, SHINY, 9)
    t.done(1000)
    t = Prop("trough")  # a hollow log full of good things, 2.6 long along x
    t.soft(ground(cutf(cap((-1.25, 0.42, 0), (1.25, 0.42, 0), 0.46), box((0, 0.95, 0), (1.32, 0.45, 0.34), 0.1), 0.05)), "#9c6a48", vox=0.085, lo=(-1.9, -.1, -.7), hi=(1.9, 1.1, .7), ao=0.2, paint=[("#e8c592", lambda p: 1.0 * (p[:, 1] > 0.5) * (np.abs(p[:, 2]) < 0.4))])
    o = np.random.default_rng(4)
    for i in range(16):
        x, z = -1.1 + 2.2 * (i / 15), o.uniform(-0.17, 0.17)
        t.dot((x, 0.62 + o.uniform(0, 0.12), z), (0.2, 0.13, 0.15), ["#ff9a3f", "#8ad06a", "#f0485a", "#6fbf57", "#ffd75a"][i % 5], SHINY if i % 2 else SKIN, 7)
    t.done(720)

    t = Prop("oven")  # a big round clay oven: 4.4 wide, 5 high with its chimney, fire inside, faces +z
    mouth = lambda p: smax(np.hypot(p[:, 0], p[:, 1] - np.clip(p[:, 1], 0.95, 1.35)) - 0.8, 0.1 - p[:, 2], 0.1)
    body = union(ell((0, 1.1, 0), (2.0, 1.95, 1.7)), cyl((0, 0.25, 0.15), 2.15, 0.27, 0.12), cap((0.5, 2.4, -0.4), (0.62, 4.5, -0.4), 0.5, 0.36), k=0.3)
    t.soft(ground(cutf(lump(body, 0.04, 3, 3), mouth, 0.1)), "#e8a27a", vox=0.13, lo=(-2.5, -.1, -2), hi=(2.5, 5.2, 2.5), ao=0.5, paint=[("#b9aebf", lambda p: 1 - step(0.45, 0.6, p[:, 1])), ("#fff0d6", lambda p: (1 - step(0.13, 0.26, mouth(p))) * (p[:, 1] > 0.5)), ("#5a3040", lambda p: 1 - step(-0.03, 0.05, mouth(p)))])
    t.lathe([(0.38, 4.45), (0.55, 4.5), (0.55, 4.72), (0.36, 4.76), (0.3, 4.6), (0, 4.4)], "#c9694f", seg=12, c=(0.62, 0, -0.4))
    for k in range(9):
        a = math.pi * k / 8
        t.dot((1.02 * math.cos(a), 1.35 + 1.02 * math.sin(a), 1.66 - 0.32 * math.sin(a)), (0.2, 0.17, 0.16), ["#c9694f", "#f0b08a"][k % 2], seg=7)
    t.dot((0, 0.95, 0.35), (0.62, 0.55, 0.2), "#ff8a2e", GLOW, 10)
    t.dot((0.05, 0.85, 0.5), (0.36, 0.36, 0.16), "#ffe07a", GLOW, 9)
    for x, a in ((-0.35, 20), (0.3, -25)):
        t.rod([(x - 0.4, 0.62, 0.8), (x + 0.4, 0.66, 0.72)], 0.12, "#8a5a3c", seg=6)
    t.done(2600)
    t = Prop("shelf")  # 3 wide, 2.7 high, full of jars and pots, faces +z
    for x in (-1.45, 1.45):
        t.rod([(x, 0, 0), (x * 0.98, 2.7, 0)], 0.12, "#a36d46", seg=7)
        t.dot((x * 0.98, 2.74, 0), 0.17, GOLD_, SHINY, 8)
    for y in (0.55, 1.35, 2.15):
        t.soft(box((0, y, 0.05), (1.62, 0.06, 0.34), 0.05), "#d9a870", vox=0.12, lo=(-1.8, y - .2, -.5), hi=(1.8, y + .2, .6), floor=False, ao=0)
    cs = ["#ff8a8a", "#ffd75a", "#8ad86a", "#6cc4ea", "#c49cff", "#ff9a4d"]
    for i, (x, y) in enumerate([(-1.0, 0.6), (-0.1, 0.6), (0.85, 0.6), (-1.05, 1.4), (-0.45, 1.4), (0.2, 1.4), (0.95, 1.4), (-0.9, 2.2), (0.05, 2.2), (0.95, 2.2)]):
        c = cs[i % 6]
        if i % 3 == 1:
            t.dot((x, y + 0.24, 0.05), (0.3, 0.25, 0.28), "#ff9a3f", seg=9)
            t.rod([(x, y + 0.45, 0.05), (x + 0.04, y + 0.58, 0.05)], 0.04, "#5a9a4a", seg=5)
        else:
            t.lathe([(0.17, y), (0.25, y + 0.1), (0.25, y + 0.32), (0.17, y + 0.42)], c, SHINY, 10, c=(x, 0, 0.05))
            t.lathe([(0.2, y + 0.4), (0.21, y + 0.5), (0, y + 0.53)], "#fff3d8", SKIN, 10, c=(x, 0, 0.05))
    t.done(1300)

    t = Prop("theatre")  # the open-air stage: 9.6 wide, floor 0.85, 7.2 high in the middle; the curtains hang at z = 0.3 (game: curtain)
    t.soft(ground(box((0, 0.36, 0.1), (4.9, 0.38, 2.7), 0.12)), "#c98f5a", vox=0.2, lo=(-5.2, -.1, -3), hi=(5.2, 1.1, 3.1), ao=0, paint=[("#a36d46", lambda p: 0.7 * (p[:, 1] < 0.7) * (1 - step(0.03, 0.08, np.abs((p[:, 0] % 0.6) - 0.3))))])
    t.soft(box((0, 0.8, 0.1), (4.6, 0.055, 2.45), 0.04), "#e8506a", vox=0.18, lo=(-4.9, .6, -2.6), hi=(4.9, 1, 2.8), floor=False, ao=0)
    for i in range(11):
        t.dot((-4.3 + 0.86 * i, 0.5, 2.82), (0.14, 0.14, 0.06), "#ffe99a", GLOW, 7)
    for h, d in ((0.3, 0.28), (0.16, 0.5)):  # two steps
        t.soft(ground(box((0, 0.14, 3.1), (1.3, h, d), 0.1)), "#e0a868", vox=0.12, lo=(-1.6, -.1, 2.5), hi=(1.6, .7, 3.8), ao=0)
    g = [[(x, y, -2.25 + 0.06 * math.sin(x * 5)) for x in np.linspace(-4.5, 4.5, 37)] for y in (5.7, 4.2, 2.6, 0.8)]
    sheet(t, g, lambda i, j: ["#4a3f9a", "#6a58c0", "#a06cc8", "#ff9ab8"][i])
    for i, (x, y, r) in enumerate([(-3.4, 4.6, .2), (-2.3, 3.6, .13), (-1.2, 4.9, .15), (0.2, 4.1, .11), (1.2, 5.0, .17), (3.6, 3.3, .14), (-3.8, 3.0, .12), (0.9, 3.0, .1)]):
        t.dot((x, y, -2.12), (r, r, 0.05), "#fff1a8", GLOW, 5)
    t.dot((2.6, 4.4, -2.1), (0.62, 0.62, 0.1), "#fff3c4", GLOW, 14)
    for s in (-1, 1):
        t.lathe([(0.5, 0), (0.5, 0.3), (0.34, 0.42), (0.3, 5.3), (0.44, 5.42), (0.44, 5.7), (0.3, 5.8)], "#fff0d6", SKIN, 14, c=(s * 4.95, 0, 0.75), paint=[("#ffcf3f", lambda p: ((p[:, 1] < 0.35) | (p[:, 1] > 5.38)) * 1.0)])
        path = [(s * 4.95 + 0.33 * math.cos(a), 0.6 + 4.6 * a / (PI2 * 3), 0.75 + 0.33 * math.sin(a)) for a in np.linspace(0, PI2 * 3, 30)]
        t.rod(path, 0.09, "#ff7aa8", seg=5)
        t.dot((s * 4.95, 6.02, 0.75), 0.32, GOLD_, SHINY, 10)
        t.rod([(s * 4.6, 5.6, 0.4), (s * 4.6, 5.6, -2.3), (s * 4.6, 0.6, -2.3)], 0.09, "#a36d46", seg=6)
    top = lambda x: 5.75 + 0.95 * math.cos(min(1, abs(x) / 4.7) * math.pi / 2)
    for i in range(6):  # swags
        x0 = -4.7 + 9.4 * i / 6
        g = [[(x0 + 9.4 / 6 * u, (1 - v) * top(x0 + 9.4 / 6 * u) + v * (4.95 - 0.42 * math.sin(math.pi * u)), 0.85 + 0.12 * math.sin(math.pi * u) + 0.05 * math.sin(v * 16)) for u in np.linspace(0, 1, 7)] for v in (0, .2, .4, .6, .8, .92, 1)]
        sheet(t, g, lambda r, j: GOLD_ if r >= 5 else "#f0486e" if i % 2 else "#ff6a8c")
        if i:
            t.dot((x0, 4.88, 0.95), 0.13, GOLD_, SHINY, 7)
    t.rod([(x, top(x) + 0.05, 0.86) for x in np.linspace(-4.8, 4.8, 17)], 0.14, GOLD_, mat=SHINY, seg=7)
    t.soft(poly([((0.8 if k % 2 == 0 else 0.4) * math.sin(PI2 * k / 10), 6.75 + (0.8 if k % 2 == 0 else 0.4) * math.cos(PI2 * k / 10)) for k in range(10)], "z", 0.98, 0.12, 0.08), "#ffe066", SHINY, vox=0.09, near=((0, 6.75, .98), 1.0), floor=False, ao=0)
    t.done(6000)
    t = Prop("curtain")  # one half of the curtain, 4.6 x 5.2, its middle at the origin
    xs = np.linspace(-2.3, 2.3, 47)
    fold = lambda x, v: 0.13 * (0.6 + 0.6 * v) * math.sin(x * PI2 / 0.575) + 0.03 * math.sin(x * 3 + v * 4)
    ys = [2.6, 1.2, -0.6, -2.0, -2.02, -2.3, -2.32, -2.6]
    sheet(t, [[(x, y, fold(x, (2.6 - y) / 5.2)) for x in xs] for y in ys], lambda i, j: "#ffcf3f" if i in (4, 5) else ["#d93a66", "#ff6a92", "#ff86a6", "#ff6a92"][j % 4 if i else 0])
    t.done(800)
    t = Prop("speaker")  # 1.3 wide, 2 high, faces +z
    t.soft(ground(box((0, 1.0, 0), (0.62, 1.0, 0.45), 0.16)), "#7a62c8", vox=0.12, near=((0, 1, 0), 1.35), ao=0.1)
    for y, r in ((0.7, 0.46), (1.52, 0.28)):
        t.lathe([(r * 1.15, 0.0), (r * 1.15, 0.09), (r, 0.1), (r * 0.45, -0.06), (0, 0.06)], "#ffd75a", SHINY, 14, c=(0, y, 0.42), R=rot(rx=90), paint=[("#3d3358", lambda p: (np.hypot(p[:, 0], p[:, 2]) < r * 1.02) * 1.0)])
        t.dot((0, y, 0.45), r * 0.33, "#ff8fc0", SHINY, 8)
    t.done(520)

    t = Prop("cloth")  # a round table under a pink tablecloth: top at 0.95, radius 2.4
    n, us = 72, np.linspace(0, PI2, 73)
    rows = [(0.0, .95, 0), (1.6, .95, 0), (2.3, .95, 0), (2.4, .9, .01), (2.43, .7, .05), (2.46, .42, .09), (2.47, .4, .09), (2.5, .22, .11)]
    sheet(t, [[((r + w * math.cos(a * 18)) * math.cos(a), y - (0.05 * math.cos(a * 18) if i == 7 else 0), (r + w * math.cos(a * 18)) * math.sin(a)) for a in us] for i, (r, y, w) in list(enumerate(rows))[::-1]], lambda i, j: "#fff6ea" if i <= 1 else "#ff7aa8" if j % 8 < 4 or i > 4 else "#ff97bb")
    for a, c in around(18, 2.42, 0.92):
        t.dot(tuple(c), 0.09, "#ffffff", SHINY, 6)
    t.done(1500)
    t = Prop("blanket")  # a picnic blanket, 6 x 4.6
    for i in range(12):
        for j in range(9):
            f = lambda a, b: (-3 + 6 * a / 12, 0.05 + 0.03 * math.sin(a * 1.3) * math.sin(b * 1.1), -2.3 + 4.6 * b / 9)
            sheet(t, [[f(i, j), f(i + 1, j)], [f(i, j + 1), f(i + 1, j + 1)]], lambda *_: ["#fff6ea", "#ff9aa8", "#f0485a"][(i % 2) + (j % 2)])
    t.rod([(-3, .05, -2.3), (3, .05, -2.3), (3, .05, 2.3), (-3, .05, 2.3), (-3, .05, -2.3)], 0.05, "#fff6ea", seg=5)
    t.done(500)

    t = Prop("photoFrame")  # a frame for a picture 6 x 4.5 with its middle at 2.6, and a rug in front of it
    for x in (-3.1, 3.1):
        t.rod([(x, 0, 0), (x, 5.05, 0)], 0.2, "#b5794f", r1=0.17, seg=9)
        t.dot((x, 5.15, 0), 0.3, GOLD_, SHINY, 10)
    t.rod([(-3.2, 4.95, 0), (0, 5.12, 0), (3.2, 4.95, 0)], 0.19, "#c98f5a", seg=9)
    t.rod([(-3.1, 0.3, 0), (3.1, 0.3, 0)], 0.14, "#c98f5a", seg=8)
    for sx in (-1, 1):
        for k, a in enumerate((0.1, 0.9, 1.7, 2.6, 3.4)):
            t.blade([(sx * 2.8 + math.cos(a) * L, 4.95 + math.sin(a) * L * 0.75, 0.12 + 0.25 * L) for L in (0.05, 0.3, 0.6, 0.85)], [0.05, 0.17, 0.14, 0.02], "#5dbb5a", "#a9e37a", thick=0.02, mat=SKIN)
        for k, (x, y, c) in enumerate(((2.8, 4.9, "#ff8fc0"), (2.35, 5.05, "#ffe066"), (3.05, 4.5, "#ffffff"))):
            for b in range(5):
                t.dot((sx * x + 0.13 * math.cos(PI2 * b / 5), y + 0.13 * math.sin(PI2 * b / 5), 0.3), (0.09, 0.09, 0.05), c, seg=6)
            t.dot((sx * x, y, 0.34), 0.07, "#ffb347", seg=6)
    t.soft(ground(box((0, 0.03, 2.3), (2.95, 0.05, 2.1), 0.045)), "#ffd9a0", vox=0.14, lo=(-3.2, -.1, 0), hi=(3.2, .3, 4.6), ao=0, paint=[("#ff9a8a", lambda p: (np.maximum(np.abs(p[:, 0]) / 2.95, np.abs(p[:, 2] - 2.3) / 2.1) > 0.86) * 1.0)])
    t.done(1700)
    t = Prop("danceFloor")  # a round stone floor, radius 3.5, top at 0.13
    t.lathe([(3.55, -0.05), (3.55, 0.08), (3.45, 0.13), (2.95, 0.13), (2.9, 0.115), (0.95, 0.115), (0.9, 0.13), (0, 0.13)], "#e9d2ae", SKIN, 44, sharp=True, paint=[("#ffb8a0", lambda p: (np.hypot(p[:, 0], p[:, 2]) > 2.92) * 1.0), ("#fff3d8", lambda p: (np.hypot(p[:, 0], p[:, 2]) < 0.93) * 1.0)])
    for k, (a, c) in enumerate(around(24, 3.2, 0.13)):
        t.dot(tuple(c), (0.13, 0.05, 0.13), ["#ff8fc0", "#ffe066", "#7fd8ff", "#9be37a"][k % 4], GLOW, 7)
    t.done(1100)
    t = Prop("flagPole")  # 3 high, the flag flies to +x; tint = the flag
    t.soft(ground(union(cap((0, 0, 0), (0, 2.8, 0), 0.13, 0.09), ell((0, 0, 0), (0.3, 0.14, 0.3)), k=0.1)), "#b5794f", vox=0.085, near=((0, 1.4, 0), 1.6))
    t.dot((0, 2.92, 0), 0.18, GOLD_, SHINY, 8)
    P = lambda s: [[(0.06 + 0.95 * u, 2.72 - (0.32 + s * (0.3 * (1 - u))) + 0.03 * math.sin(u * 6), 0.09 * math.sin(u * 6)) for u in np.linspace(0, 1, 6)] for s in ((-1, 0, 1))]
    sheet(t, P(1), lambda *_: "#ffffff", TINT)
    sheet(t, P(1)[::-1], lambda *_: "#ffffff", TINT)
    t.done(340)
    t = Prop("slab")  # a smooth standing stone to paint on: 5 x 3.4, flat at z = 0.25
    t.soft(ground(lump(lambda p: smax(union(box((0, 1.5, 0), (2.3, 1.75, 0.3), 0.3), ell((-0.6, 2.6, 0), (1.7, 1.0, 0.42)), k=0.4)(p), p[:, 2] - 0.25, 0.08), 0.03, 2, 3)), "#e6c79c", vox=0.14, lo=(-2.9, -.1, -.8), hi=(2.9, 4, .7), ao=0.2, paint=[("#b99a86", lambda p: 1 - step(0.0, 0.2, p[:, 2]))])
    t.done(700)


ALL = (palms, conifers, leafy, ferns, bushes, jungle, meadow, mushrooms, rocks, mountains, volcano, sky, crystals, eggs, nests, bones, food, fire, party, music, sea, camp, playground, home, water, snow, places)


def all_gameprops(only=None):
    for f in ALL:
        if not only or f.__name__ in only:
            f()
