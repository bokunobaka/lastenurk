"""Small things that several of the outings (zoo, beach, funfair, doctor, tooth) need."""
from kit import *
from rooms import lathe, bx, slab, ring_path

WAFER, WAFER2, WOOD, WOOD2 = "#f0b766", "#c98238", "#c98a4a", "#8a5a2c"


def ice_cream(name, scoops, sauce, n=1):
    """a cone: the tip at y 0, the hand holds it at y 0.07, the top about 0.3; its `scoops` are colours from the bottom up"""
    def f():
        t = Toy(name)
        lathe(t, [(0.004, 0), (0.012, 0.004), (0.056, 0.15), (0.06, 0.158), (0.052, 0.16), (0.0, 0.15)], WAFER, seg=22, mat="satin")
        for s in S2:  # the waffle pattern
            for i in range(7):
                k = np.linspace(0.06, 0.98, 14)
                a = i / 7 * TAU + s * k * 2.4
                r = 0.0125 + 0.0445 * k
                t.tube(np.stack([np.sin(a) * r, 0.003 + 0.15 * k, np.cos(a) * r], 1), 0.0022, WAFER2, seg=4, caps=False)
        t.tube(ring_path(0.058, 0.058, 26, (0, 0.158, 0), "zx"), 0.006, WAFER2, seg=6, closed=True)
        y = 0.185
        for i, c in enumerate(scoops):
            r = 0.066 - 0.008 * i
            wob = lambda p, y=y, r=r: np.linalg.norm((p - V(0, y, 0)) * V(1, 1.08, 1), axis=1) - r + 0.0025 * np.sin(p[:, 0] * 150) * np.sin(p[:, 2] * 140 + p[:, 1] * 90)
            t.shape(lambda p, y=y, r=r, w=wob: smin(w(p), torus((0, y - r * 0.55, 0), r * 0.86, 0.012)(p) + 0.003 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9), 0.012), c, vox=0.009, mat="velvet", near=((0, y, 0), r * 1.35))
            y += r * 1.25
        y -= (0.066 - 0.008 * (len(scoops) - 1)) * 1.25
        r = 0.066 - 0.008 * (len(scoops) - 1)
        rnd = np.random.default_rng(n)
        for i in range(16):
            a, h = i * 2.4, 0.25 + 0.65 * rnd.random()
            d = unit(V(math.sin(a) * math.cos(h), math.sin(h) + 0.15, math.cos(a) * math.cos(h)))
            x = unit(np.cross(d, V(rnd.random() - 0.5, 0.3, rnd.random() - 0.5)))
            q = V(0, y, 0) + d * (r * 0.99)
            t.tube([q - x * 0.007, q + x * 0.007], 0.0026, ("#ff5c9a", "#ffd23f", "#5fb8ff", "#7fd46a", "#ffffff")[i % 5], seg=5, mat="gloss")
        t.ball((0, y + r + 0.008, 0), 0.017, sauce, mat="gloss", seg=14)
        t.tube(spline([(0, y + r + 0.02, 0), (0.008, y + r + 0.038, 0), (0.022, y + r + 0.05, 0)], 8), 0.0022, "#5f9a3f", seg=5)
        return t.build()
    return f


def sandwich():
    """a triangle sandwich lying on y 0, 0.17 wide, 0.06 high, its cut side towards +z"""
    t = Toy("sandwich")
    T = [(-0.085, 0.045), (0.085, 0.045), (0, -0.075)]
    R = rot(rx=90)
    for y, c, d, k, m in ((0.01, "#f6dcae", 0.018, 1, "skin"), (0.0225, "#8ed65a", 0.005, 1.07, "gloss"), (0.029, "#ffd34a", 0.006, 1.02, "gloss"), (0.0355, "#ff7a6a", 0.005, 0.98, "gloss"), (0.049, "#f6dcae", 0.018, 1, "skin")):
        slab(t, np.concatenate([np.linspace(T[i], T[(i + 1) % 3], 9)[:-1] for i in range(3)]) * k, d, c, (0, y, 0), R, m, 0.004, side="#d9a05a" if m == "skin" else None)
    return t.build()


def blanket_picnic():
    """a checked blanket, 3.0 x 2.0, lying on the ground"""
    t = Toy("picnicBlanket")
    n = 12
    def fn(u, v):
        x, z = (u - 0.5) * 3.0, (v - 0.5) * 2.0
        return np.stack([x, 0.022 + 0.008 * np.sin(x * 5 + z * 3) + 0.006 * np.sin(z * 7 - x * 2), z], 1)
    def col(u, v, p):
        a, b = np.floor(u * n * 1.5) % 2, np.floor(v * n) % 2
        c = np.where((a + b == 2)[:, None], hexc("#ff5c8a"), np.where((a + b == 1)[:, None], hexc("#ffb3cb"), hexc("#fff6fa")))
        return c
    t.grid(fn, 72, 48, col, mat="satin", centre=lambda p: p * V(1, 0, 1) - V(0, 1, 0))
    E = [(-1.5, -1), (1.5, -1), (1.5, 1), (-1.5, 1)]
    for i in range(4):
        P = np.linspace(E[i], E[(i + 1) % 4], 60)
        t.tube([(x, 0.024 + 0.008 * math.sin(x * 5 + z * 3) + 0.006 * math.sin(z * 7 - x * 2), z) for x, z in P], 0.012, "#ff5c8a", seg=6, mat="satin")
    return t.build()


def picnic_basket():
    """a wicker basket with a cloth, 0.62 wide, 0.34 high, the handle up to 0.66"""
    t = Toy("picnicBasket")
    for i in range(9):
        k = i / 8
        t.tube(ring_path(0.25 + 0.05 * k, 0.17 + 0.04 * k, 40, (0, 0.02 + 0.28 * k, 0), "xz") + np.stack([np.zeros(40), 0.004 * np.cos(np.arange(40) * math.pi + i * math.pi), np.zeros(40)], 1), 0.019, WOOD if i % 2 else "#dba35e", seg=6, closed=True)
    slab(t, ring_path(0.26, 0.18, 32)[:, :2], 0.02, WOOD2, (0, 0.015, 0), rot(rx=90))
    t.tube(ring_path(0.31, 0.22, 44, (0, 0.32, 0), "xz"), 0.026, WOOD2, seg=8, closed=True)
    H = spline([(-0.31, 0.3, 0), (-0.27, 0.52, 0), (0, 0.66, 0), (0.27, 0.52, 0), (0.31, 0.3, 0)], 30)
    t.tube(H, 0.022, WOOD, seg=8)
    t.tube(H + V(0, 0.004, 0.018), 0.01, WOOD2, seg=6)
    def cloth(u, v):
        a = u * TAU
        r = 1 - v
        return np.stack([np.sin(a) * (0.30 * r), 0.335 + 0.05 * (1 - r * r) + 0.012 * np.sin(a * 7) * r, np.cos(a) * (0.21 * r)], 1)
    t.grid(cloth, 48, 8, lambda u, v, p: np.where(((np.floor(p[:, 0] * 22) + np.floor(p[:, 2] * 22)) % 2 == 0)[:, None], hexc("#ffffff"), hexc("#8fc8ff")), closed=True, mat="satin", centre=(0, 0, 0))
    t.bow((0, 0.31, 0.235), 0.075, "#ff7fb4", None, face_to(V(0, 0, 1)), tails=1.1)
    return t.build()


def bench():
    """a park bench, 1.7 wide; the seat is at y 0.45, its middle at z 0.02 (figures that `sit` stand their group on y 0.45)"""
    t = Toy("bench")
    for s in S2:
        P = lambda *q: t.tube(spline([(s * 0.72, y, z) for y, z in q], 22), 0.024, "#5b4a8a", seg=8, mat="gloss")
        P((0.0, 0.26), (0.1, 0.2), (0.28, 0.2), (0.41, 0.24)); P((0.0, -0.3), (0.12, -0.22), (0.42, -0.2), (0.7, -0.27), (0.98, -0.34)); P((0.41, 0.24), (0.41, 0.0), (0.41, -0.2)); P((0.62, -0.24), (0.68, -0.05), (0.66, 0.16), (0.56, 0.22), (0.44, 0.22))
        t.ball((s * 0.72, 0.995, -0.345), 0.036, "#ffc83d", mat="metal", seg=12)
    for z in (-0.15, -0.035, 0.08, 0.195):
        bx(t, (0, 0.435, z), (0.85, 0.017, 0.05), "#ff9cc6", 0.012, "gloss")
    for y, z in ((0.6, -0.225), (0.74, -0.262), (0.88, -0.30)):
        bx(t, (0, y, z), (0.85, 0.055, 0.016), "#ff9cc6", 0.012, "gloss", rot(rx=-14))
    t.puffy("heart", (0, 0.745, -0.235), 0.06, "#ffffff", None, rot(rx=-14), 0.16, "gloss")
    return t.build()


CAST, CROWNS = {}, {}
PROPS = {"icePink": ice_cream("icePink", ("#ff9cc8", "#fff3dc"), "#e0283f"), "iceVanilla": ice_cream("iceVanilla", ("#fff0c8",), "#e0283f", 2), "iceChoco": ice_cream("iceChoco", ("#8a5230", "#ffb8d4"), "#ffd23f", 3), "iceMint": ice_cream("iceMint", ("#a4ecc8",), "#6a3a20", 4),
         "sandwich": sandwich, "picnicBlanket": blanket_picnic, "picnicBasket": picnic_basket, "bench": bench}
