"""Scenery, food and things for all the Rex books. Every prop stands on y = 0 at the origin."""
from kit import *

rnd = np.random.default_rng(5)


def lump(f, amp, freq, seed=0):
    """a gentle uneven surface"""
    o = np.random.default_rng(seed).uniform(0, 6.28, 6)
    def g(p):
        n = np.sin(p[:, 0] * freq + o[0]) * np.sin(p[:, 1] * freq * 1.1 + o[1]) * np.sin(p[:, 2] * freq + o[2])
        n += 0.5 * np.sin(p[:, 0] * freq * 2.1 + o[3]) * np.sin(p[:, 1] * freq * 1.9 + o[4]) * np.sin(p[:, 2] * freq * 2.2 + o[5])
        return f(p) + amp * n
    return g


def union(*fs, k=0.05):
    def g(p):
        d = fs[0](p)
        for f in fs[1:]:
            d = smin(d, f(p), k)
        return d
    return g


def cutf(f, g, k=0.02):
    return lambda p: smax(f(p), -g(p), k)


def ground(f, k=0.04):
    return lambda p: smax(f(p), -p[:, 1], k)


def shade(top, y0, y1):
    """lighter towards the top"""
    return [(top, lambda p: step(y0, y1, p[:, 1]))]


# ------------------------------------------------------------------ plants and landscape
def tree():
    t = Toy("tree")
    t.shape(ground(union(cap((0, 0, 0), (0.05, 1.3, 0), 0.2, 0.13), cap((0.03, 0.95, 0), (0.42, 1.45, 0.05), 0.08, 0.06), ell((0, 0, 0), (0.33, 0.12, 0.33)), k=0.2)), "#a8704a", vox=0.04, adapt=0.4)
    blobs = [((0, 2.05, 0), 0.78), ((-0.55, 1.75, 0.12), 0.52), ((0.6, 1.72, 0.05), 0.55), ((0.1, 2.6, -0.05), 0.5), ((0.1, 1.7, 0.45), 0.45)]
    t.shape(union(*[ell(c, r) for c, r in blobs], k=0.18), "#4fb35a", vox=0.05, adapt=0.25, paint=shade("#86d96a", 1.5, 3.0))
    return t.build()


def palm():
    t = Toy("palm")
    path = [(0.0 + 0.5 * (i / 9) ** 2, 2.7 * i / 9, 0) for i in range(10)]
    for i in range(9):
        a, b = path[i], path[i + 1]
        t.shape(cap(a, b, 0.17 - 0.008 * i, 0.135 - 0.008 * i), "#b98452" if i % 2 else "#a57144", vox=0.035, adapt=0.4, near=((V(*a) + V(*b)) / 2, 0.45))
    top = V(0.5, 2.7, 0)
    for i in range(8):
        a = 2 * math.pi * i / 8 + 0.2
        d = V(math.cos(a), 0, math.sin(a))
        side = V(-d[2], 0, d[0])
        L = 1.25 + 0.15 * (i % 2)
        def leaf(p, d=d, side=side, L=L):
            q = p - top
            u, w = q @ d, q @ side
            h = 0.28 * np.sin(np.clip(u / L, 0, 1.2) * 2.2) - 0.75 * np.clip(u / L, 0, 1.3) ** 2.2
            width = 0.25 * np.sqrt(np.clip(np.sin(np.clip(u / L, 0, 1) * math.pi * 0.94 + 0.12), 0, 1))
            e = np.maximum(np.abs(w) - width, np.maximum(-u - 0.02, u - L))
            return np.maximum(np.abs(q[:, 1] - h + 0.35 * np.abs(w)) - 0.032, e) * 0.6
        t.shape(leaf, "#4caf57" if i % 2 else "#63c463", vox=0.032, adapt=0.3, lo=top - V(1.6, 1.3, 1.6), hi=top + V(1.6, 0.6, 1.6))
    for a in (0.3, 2.2, 4.3):
        t.ball(top + V(math.cos(a) * 0.17, -0.12, math.sin(a) * 0.17), 0.12, "#8a5a36", seg=14)
    return t.build()


def bush():
    t = Toy("bush")
    bl = [((0, 0.42, 0), 0.55), ((-0.62, 0.32, 0.05), 0.42), ((0.62, 0.34, 0), 0.44), ((0.25, 0.68, -0.05), 0.4), ((-0.3, 0.6, 0.02), 0.4)]
    t.shape(ground(union(*[ell(c, r) for c, r in bl], k=0.12)), "#3f9f55", vox=0.045, adapt=0.25, paint=shade("#7fd06a", 0.1, 1.05))
    for x, y, z in [(-0.6, 0.55, 0.38), (0.15, 0.5, 0.55), (0.65, 0.6, 0.33), (-0.15, 0.88, 0.3), (0.35, 0.9, 0.25)]:
        t.ball((x, y, z), 0.06, "#ff6f8f", seg=12)
    return t.build()


def fern():
    t = Toy("fern")
    for i in range(7):
        a = 2 * math.pi * i / 7
        L = 0.72 + 0.12 * (i % 2)
        path = [(math.cos(a) * L * u, 0.02 + 0.75 * math.sin(u * 2.1) * (0.8 + .2 * (i % 2)), math.sin(a) * L * u) for u in np.linspace(0, 1, 9)]
        t.tube(path, 0.022, "#3f9f4f", seg=6, r1=0.008)
        for j in range(2, 9):
            p = V(*path[j])
            for s in (-1, 1):
                d = V(-math.sin(a) * s, 0.12, math.cos(a) * s)
                r = 0.17 * math.sin(math.pi * (j / 9.5)) + 0.03
                R = np.stack([d / np.linalg.norm(d), V(0, 1, 0), np.cross(d / np.linalg.norm(d), V(0, 1, 0))], 1)
                t.ball(p + d * r * 0.8, (r, 0.02, 0.075), "#5fc05e" if j % 2 else "#4fb052", R=R, seg=8)
    return t.build()


def grass():
    t = Toy("grass")
    for i, (x, z, h, lean) in enumerate([(0, 0, .26, .02), (.05, .02, .2, .09), (-.05, .01, .21, -.09), (.02, -.04, .17, .05), (-.03, .04, .16, -.05)]):
        t.tube([(x, 0, z), (x + lean * .4, h * .55, z), (x + lean, h, z)], 0.02, "#7fd05f" if i % 2 else "#6cc052", seg=5, r1=0.003)
    return t.build()


def flower(name, col):
    t = Toy(name)
    t.tube([(0, 0, 0), (0.01, 0.15, 0), (0, 0.3, 0.02)], 0.014, "#57b255", seg=6)
    R = rot(rx=55)
    for i in range(6):
        a = 2 * math.pi * i / 6
        t.ball(V(0, 0.31, 0.03) + R @ V(math.cos(a) * 0.075, 0, math.sin(a) * 0.075), (0.052, 0.024, 0.052), col, R=R, seg=10)
    t.ball((0, 0.325, 0.045), 0.04, "#ffd84d", seg=10)
    return t.build()


def rock():
    t = Toy("rock")
    t.shape(ground(lump(union(ell((0, 0.2, 0), (0.5, 0.36, 0.4)), ell((0.32, 0.12, 0.1), (0.3, 0.22, 0.28)), k=0.08), 0.03, 6, 1)), "#a7a3b5", vox=0.04, adapt=0.25, paint=shade("#cfcbdb", 0.1, 0.6))
    return t.build()


def volcano():
    """1 unit high; the book scales it up"""
    t = Toy("volcano")
    def cone(p):
        r = np.hypot(p[:, 0], p[:, 2])
        a = np.arctan2(p[:, 2], p[:, 0])
        prof = 0.2 + 0.95 * np.clip(1 - p[:, 1], 0, 1) ** 1.7 + 0.02 * np.sin(a * 7 + 3 * p[:, 1]) * np.clip(1.1 - p[:, 1], 0, 1)
        d = (r - prof) * 0.62
        d = smax(d, p[:, 1] - 1.0, 0.06)
        return smax(d, -(np.hypot(r / 0.15, (p[:, 1] - 1.03) / 0.14) - 1) * 0.13, 0.04)
    t.shape(ground(cone), "#8d6f7f", vox=0.026, adapt=0.2, lo=(-1.3, 0, -1.3), hi=(1.3, 1.1, 1.3), paint=[("#b08a93", lambda p: step(0.35, 0.95, p[:, 1])), ("#7fb56a", lambda p: 1 - step(0.04, 0.2, p[:, 1]))])
    t.shape(ell((0, 0.965, 0), (0.165, 0.035, 0.165)), "#ff8a2b", vox=0.014, gloss=2, near=((0, .96, 0), .2))
    for a, L in ((1.2, 0.34), (1.9, 0.2), (0.4, 0.22), (2.8, 0.3), (4.4, 0.3)):
        def lava(p, a=a, L=L):
            r = np.hypot(p[:, 0], p[:, 2])
            da = np.abs((np.arctan2(p[:, 2], p[:, 0]) - a + math.pi) % (2 * math.pi) - math.pi) * r
            y = 1.0 - L
            w = 0.045 + 0.012 * np.sin(p[:, 1] * 30)
            e = np.hypot(da, np.maximum(y - p[:, 1], 0)) - w
            return smax(smax(np.abs(cone(p)) - 0.014, e, 0.02), 0.1 - r, 0.02)
        c = V(math.cos(a) * 0.28, 0.85, math.sin(a) * 0.28)
        t.shape(lava, "#ff7a2b", vox=0.012, gloss=2, near=(c, 0.32))
    return t.build()


def cloud():
    t = Toy("cloud")
    bl = [((0, 0.1, 0), 0.55), ((-0.6, 0, 0), 0.38), ((0.62, 0, 0), 0.42), ((0.28, 0.3, 0), 0.4), ((-0.25, 0.28, 0.05), 0.36)]
    t.shape(lambda p: smax(union(*[ell(c, r) for c, r in bl], k=0.12)(p), -p[:, 1] - 0.22, 0.12), "#ffffff", vox=0.05, adapt=0.25)
    return t.build()


def cave():
    """Rex's home: a round room seen from the front, with a window on the right"""
    t = Toy("cave")
    out, inn = ell((0, 1.2, -0.6), (6.4, 5.0, 4.6)), lump(ell((0, 1.2, -0.4), (5.2, 3.9, 3.9)), 0.07, 1.7, 3)
    win = ell((2.5, 2.35, -4.0), (0.95, 1.05, 3.0))
    def f(p):
        q = p.copy()  # in front of the middle the room is stretched towards the reader, like a wide tunnel
        q[:, 2] = np.where(p[:, 2] > -0.4, -0.4 + (p[:, 2] + 0.4) * 0.3, p[:, 2])
        d = smax(out(q), -inn(q), 0.1)
        d = smax(d, -win(p), 0.25)
        d = np.maximum(d, p[:, 2] - 5.0)
        return np.maximum(d, -p[:, 1] - 0.3)
    t.shape(f, "#b9886b", vox=0.15, adapt=0.0, lo=(-6.6, -0.4, -5.4), hi=(6.6, 6.4, 5.1), paint=[("#d8a783", lambda p: step(0.3, 3.5, p[:, 1])), ("#e9c39c", lambda p: 1 - step(0.0, 0.25, win(p)))])
    t.shape(lambda p: np.maximum(cyl((0, -0.2, 0.6), 7.4, 0.2, 0.05)(p), ell((0, 1.2, -0.6), (6.1, 4.7, 4.4))(p) * (p[:, 2] < 0) - 1e-3), "#d9b48c", vox=0.12, adapt=0.3, lo=(-7.6, -0.5, -5.5), hi=(7.6, 0.2, 8.2))
    return t.build()


# ------------------------------------------------------------------ home things
def nest():
    t = Toy("nest")
    t.shape(ground(lump(torus((0, 0.2, 0), 0.92, 0.27, squash=0.85), 0.03, 9, 2)), "#b07a48", vox=0.045, adapt=0.2)
    t.shape(ground(ell((0, 0.08, 0), (0.95, 0.2, 0.95))), "#8fce66", vox=0.05, adapt=0.4)
    r = np.random.default_rng(3)
    for i in range(46):
        a, h = r.uniform(0, 6.28), r.uniform(-1, 1)
        R0, y = 0.92 + 0.26 * math.cos(h * 1.5), 0.22 + 0.24 * math.sin(h * 1.5)
        L = r.uniform(0.2, 0.42)
        up = r.uniform(-0.06, 0.06)
        path = [(math.cos(a + k * L) * R0, max(0.03, y + up * k), math.sin(a + k * L) * R0) for k in (-1, -0.3, 0.3, 1)]
        t.tube(path, 0.024, ["#c8935a", "#94632f", "#ddb073"][i % 3], seg=5, r1=0.016)
    for i in range(9):
        a = 6.28 * i / 9 + 0.3
        t.ball((math.cos(a) * 0.72, 0.31, math.sin(a) * 0.72), (0.2, 0.03, 0.1), "#6fbf55" if i % 2 else "#a4dc72", R=rot(ry=-math.degrees(a), rz=20), seg=10)
    return t.build()


def egg():
    t = Toy("egg")
    f = lambda p: ell((0, 0.24, 0), (0.18, 0.24, 0.18))(p * V(1, 1, 1) * (1 + 0.0))
    t.shape(f, "#fff6e0", vox=0.018, near=((0, .24, 0), .3))
    for i, (a, y, c) in enumerate([(0.3, .3, "#7cc4f0"), (1.5, .2, "#ff9fc8"), (2.6, .34, "#ffd36b"), (3.8, .18, "#7cc4f0"), (5, .3, "#ff9fc8"), (1.0, .4, "#ffd36b")]):
        r = 0.18 * math.sqrt(max(0, 1 - ((y - .24) / .24) ** 2))
        t.ball((math.cos(a) * r, y, math.sin(a) * r), (0.038, 0.038, 0.038), c, seg=12)
    return t.build()


# ------------------------------------------------------------------ party things
def hat(name, c1, c2):
    t = Toy(name)
    H = 0.42
    def cone(p):
        y = np.clip(p[:, 1] / H, 0, 1)
        return np.maximum((np.hypot(p[:, 0], p[:, 2]) - 0.21 * (1 - y) - 0.012) * 0.88, np.maximum(-p[:, 1], p[:, 1] - H))
    swirl = lambda p: step(-0.12, 0.12, np.sin(np.arctan2(p[:, 2], p[:, 0]) + p[:, 1] * 26))
    t.shape(cone, c1, vox=0.013, adapt=0, near=((0, .21, 0), .3), paint=[(c2, swirl)])
    for i in range(12):
        a = 6.28 * i / 12
        t.ball((math.cos(a) * 0.215, 0.015, math.sin(a) * 0.215), 0.045, "#ffffff", seg=8)
    t.ball((0, H + 0.02, 0), 0.075, "#ffd84d", seg=14)
    return t.build()


def cake():
    t = Toy("cake")
    t.shape(cyl((0, 0.03, 0), 1.02, 0.03, 0.03), "#ffffff", vox=0.03, adapt=0.3)
    t.shape(cyl((0, 0.32, 0), 0.8, 0.27, 0.05), "#f3c27c", vox=0.03, adapt=0.3)
    t.shape(cyl((0, 0.31, 0), 0.815, 0.05, 0.03), "#fff4e6", vox=0.025, adapt=0.3)
    def icing(c, R, y, seed, n):
        o = np.random.default_rng(seed).uniform(0, 1, n)
        def f(p):
            q = p - V(*c)
            r, a = np.hypot(q[:, 0], q[:, 2]), (np.arctan2(q[:, 2], q[:, 0]) / 6.2832 % 1) * n
            i = np.floor(a).astype(int) % n
            d = np.abs(a - np.floor(a) - 0.5) * 6.2832 / n * R  # distance from the middle of the drip
            top = cyl((c[0], y, c[2]), R + 0.045, 0.06, 0.055)(p)
            low = y - 0.1 - 0.17 * o[i]
            drip = np.hypot(np.hypot(d, np.maximum(np.maximum(low - p[:, 1], p[:, 1] - y), 0)), r - R - 0.005) - 0.055
            return smin(top, drip, 0.07)
        return f
    t.shape(icing((0, 0, 0), 0.8, 0.6, 4, 16), "#ff8fbf", vox=0.022, adapt=0.15)
    t.shape(cyl((0, 0.86, 0), 0.5, 0.22, 0.05), "#a9744a", vox=0.028, adapt=0.3)
    t.shape(icing((0, 0, 0), 0.5, 1.09, 9, 11), "#fff6ea", vox=0.022, adapt=0.15)
    r = np.random.default_rng(8)
    for i in range(70):  # sprinkles
        a, R0 = r.uniform(0, 6.28), r.uniform(0.6, 0.78)
        t.ball((math.cos(a) * R0, 0.665, math.sin(a) * R0), (0.032, 0.013, 0.013), ["#ffe14d", "#7cc4f0", "#ffffff", "#8fdc6a", "#a66cff"][i % 5], R=rot(ry=r.uniform(0, 180)), seg=6)
    for i in range(10):  # strawberries round the lower tier
        a = 6.28 * (i + 0.5) / 10
        c = V(math.cos(a) * 0.68, 0.0, math.sin(a) * 0.68)
        t.ball(c + V(0, 0.73, 0), (0.075, 0.095, 0.075), "#f0364f", gloss=0, seg=14)
        t.ball(c + V(0, 0.82, 0), (0.05, 0.016, 0.05), "#58b84f", seg=8)
    return t.build()


def candle(name, c1, c2):
    t = Toy(name)
    t.shape(cyl((0, 0.15, 0), 0.034, 0.15, 0.012), c1, vox=0.009, adapt=0, near=((0, .15, 0), .19), paint=[(c2, lambda p: step(-0.15, 0.15, np.sin(np.arctan2(p[:, 2], p[:, 0]) + p[:, 1] * 50)))])
    t.tube([(0, 0.3, 0), (0.004, 0.325, 0), (0, 0.345, 0)], 0.007, "#4a3a3a", seg=5)
    return t.build()


def flame():
    t = Toy("flame")
    drop = lambda s: lambda p: (np.hypot(np.hypot(p[:, 0], p[:, 2]), 0) - s * 0.055 * np.sqrt(np.clip(np.sin(np.clip(p[:, 1] / (s * 0.17), 0, 1) ** 0.62 * math.pi), 0, 1))) * 0.6
    t.shape(lambda p: np.maximum(drop(1)(p), np.maximum(-p[:, 1], p[:, 1] - 0.17)), "#ffb02e", vox=0.007, gloss=2, adapt=0, near=((0, .085, 0), .1), paint=[("#fff3a8", lambda p: 1 - step(0.02, 0.1, p[:, 1]))])
    return t.build()


def table():
    t = Toy("table")
    t.shape(lump(cyl((0, 0.62, 0), 1.75, 0.09, 0.07), 0.012, 5, 4), "#c98f5a", vox=0.05, adapt=0.2, lo=(-1.9, .4, -1.9), hi=(1.9, .85, 1.9),
            paint=[("#e8bd84", lambda p: step(0.69, 0.7, p[:, 1]) * (1 - step(1.6, 1.64, np.hypot(p[:, 0], p[:, 2]))))])
    foot = lump(cap((0, 0, 0), (0, 0.55, 0), 0.55, 0.45), 0.03, 7, 5)
    t.shape(ground(lambda p: smax(foot(p), p[:, 1] - 0.6, 0.02)), "#a8704a", vox=0.05, adapt=0.3, lo=(-.7, 0, -.7), hi=(.7, .62, .7))
    for R0 in (0.5, 0.9, 1.3):
        t.tube([(math.cos(a) * R0, 0.709, math.sin(a) * R0) for a in np.linspace(0, 6.2832, 48)], 0.012, "#d8a86c", seg=4)
    return t.build()


def balloon(name, col):
    t = Toy(name)
    f = lambda p: ell((0, 0, 0), (0.36, 0.43, 0.36))(p * np.stack([1 + 0.28 * np.clip(-p[:, 1], 0, 1), np.ones(len(p)), 1 + 0.28 * np.clip(-p[:, 1], 0, 1)], 1))
    t.shape(f, col, vox=0.035, adapt=0, gloss=1, near=((0, 0, 0), .52))
    t.ball((0, -0.45, 0), (0.05, 0.035, 0.05), col, gloss=1, seg=10)
    t.tube([(0.02 * math.sin(i * 1.1), -0.47 - 0.11 * i, 0.02 * math.cos(i)) for i in range(10)], 0.007, "#ffffff", seg=4)
    return t.build()


def gift(name, col, rib):
    """box and lid are separate so that the lid can fly off"""
    t = Toy(name)
    b = box((0, 0.26, 0), (0.34, 0.26, 0.34), 0.03)
    t.shape(cutf(b, box((0, 0.36, 0), (0.29, 0.3, 0.29), 0.02)), col, vox=0.022, adapt=0.3)
    for ax in (0, 1):
        h = (0.352, 0.255, 0.06) if ax else (0.06, 0.255, 0.352)
        t.shape(cutf(box((0, 0.262, 0), h, 0.02), box((0, 0.36, 0), (0.3, 0.4, 0.3), 0.02)), rib, vox=0.02, adapt=0.3)
    t.build()
    l = Toy(name + "Lid")
    l.shape(box((0, 0.05, 0), (0.38, 0.06, 0.38), 0.03), col, vox=0.022, adapt=0.3, paint=[("#ffffff", lambda p: 0.18 * np.ones(len(p)))])
    for h in ((0.39, 0.068, 0.065), (0.065, 0.068, 0.39)):
        l.shape(box((0, 0.05, 0), h, 0.02), rib, vox=0.02, adapt=0.3)
    for s in (-1, 1):
        l.shape(torus((s * 0.13, 0.19, 0), 0.105, 0.042, rot(rx=90, rz=s * 25)), rib, vox=0.016, adapt=0.1, near=((s * .13, .19, 0), .2))
        l.shape(cap((0, 0.13, 0.02), (s * 0.18, 0.13, 0.22), 0.045, 0.035), rib, vox=0.018, adapt=0.1, near=((s * .09, .13, .1), .24))
    l.ball((0, 0.16, 0), (0.07, 0.06, 0.07), rib, seg=12)
    return l.build()


def ball_():
    t = Toy("ball")
    cols = ["#ff5c7a", "#ffffff", "#ffd84d", "#ffffff", "#3fa9e8", "#ffffff"]
    paint = [(c, (lambda i: lambda p: (np.floor((np.arctan2(p[:, 2], p[:, 0]) / 6.2832 % 1) * 6).astype(int) == i).astype(F))(i)) for i, c in enumerate(cols)]
    t.shape(ell((0, 0.3, 0), 0.3), "#ffffff", vox=0.018, gloss=1, adapt=0, near=((0, .3, 0), .36), paint=paint)
    for y in (0.0, 0.6):
        t.ball((0, y, 0), (0.07, 0.02, 0.07), "#ffffff", gloss=1, seg=12)
    return t.build()


def drum():
    t = Toy("drum")
    t.shape(cyl((0, 0.24, 0), 0.36, 0.2, 0.02), "#ff5c7a", vox=0.025, adapt=0.2)
    for y in (0.05, 0.43):
        t.shape(torus((0, y, 0), 0.365, 0.045), "#ffd84d", vox=0.02, adapt=0.1, near=((0, y, 0), .46))
    t.shape(cyl((0, 0.455, 0), 0.34, 0.02, 0.012), "#fff6e6", vox=0.02, adapt=0.3)
    for i in range(12):
        a, b = 6.2832 * i / 12, 6.2832 * (i + 0.5) / 12
        for u, v in ((a, b), (b, a + 6.2832 / 12)):
            y0, y1 = (0.08, 0.4) if u == a else (0.4, 0.08)
            t.tube([(math.cos(u) * 0.368, y0, math.sin(u) * 0.368), (math.cos(v) * 0.368, y1, math.sin(v) * 0.368)], 0.012, "#ffffff", seg=5)
    return t.build()


def stone():
    """Anki's present: the most beautiful stone in the world"""
    t = Toy("stone")
    def heart(p):
        x, y, z = np.abs(p[:, 0]), p[:, 1] - 0.2, p[:, 2]
        return smin(ell((0.095, 0.07, 0), (0.135, 0.13, 0.11))(np.stack([x, y, z], 1)), cap((0.08, 0.03, 0), (0, -0.13, 0), 0.105, 0.05)(np.stack([x, y, z], 1)), 0.05)
    t.shape(heart, "#9fb4d8", vox=0.014, gloss=1, adapt=0, near=((0, .2, 0), .32), paint=[("#e3d3ff", lambda p: step(0.1, 0.36, p[:, 1])), ("#ffffff", lambda p: 0.8 * step(0.82, 0.9, np.sin(p[:, 0] * 14 + p[:, 1] * 22 + 2 * np.sin(p[:, 0] * 9))))])
    return t.build()


def flag(name, col):
    t = Toy(name)
    t.shape(poly([(-0.2, 0), (0.2, 0), (0, -0.42)], "z", 0, 0.014, 0.012), col, vox=0.012, adapt=0.3, near=((0, -.2, 0), .32))
    t.ball((0, -0.14, 0.012), (0.055, 0.055, 0.012), "#ffffff", seg=12)
    return t.build()


def slice_():
    t = Toy("slice")
    t.shape(cyl((0, 0.02, 0), 0.3, 0.02, 0.018), "#ffffff", vox=0.018, adapt=0.3)
    tri = [(0.2, -0.13), (0.2, 0.13), (-0.2, 0.0)]
    P = lambda y, h: poly([(x, z) for x, z in tri], "y", y, h, 0.02)
    t.shape(P(0.13, 0.09), "#f3c27c", vox=0.014, adapt=0.2, near=((0, .12, 0), .28))
    t.shape(poly([(x * 1.02, z * 1.03) for x, z in tri], "y", 0.13, 0.018, 0.012), "#fff4e6", vox=0.012, adapt=0.2, near=((0, .12, 0), .28))
    t.shape(poly([(x * 1.05, z * 1.1) for x, z in tri], "y", 0.235, 0.028, 0.026), "#ff8fbf", vox=0.014, adapt=0.2, near=((0, .2, 0), .28))
    t.ball((0.1, 0.32, 0), (0.06, 0.075, 0.06), "#f0364f", seg=12)
    t.ball((0.1, 0.392, 0), (0.04, 0.013, 0.04), "#58b84f", seg=8)
    return t.build()


def bowl():
    t = Toy("bowl")
    o = ell((0, 0.5, 0), (0.55, 0.5, 0.55))
    t.shape(ground(lambda p: smax(smax(o(p), -ell((0, 0.52, 0), (0.48, 0.44, 0.48))(p), 0.02), p[:, 1] - 0.5, 0.03)), "#7cc4f0", vox=0.024, adapt=0.15, lo=(-.6, 0, -.6), hi=(.6, .55, .6))
    t.shape(lump(cyl((0, 0.38, 0), 0.47, 0.03, 0.03), 0.012, 11, 2), "#ffe2a6", vox=0.024, adapt=0.2)
    return t.build()


def strawberry():
    t = Toy("strawberry")
    t.ball((0, 0.11, 0), (0.09, 0.115, 0.09), "#f0364f", seg=16)
    for i in range(14):
        a, y = i * 2.4, 0.05 + 0.011 * i
        r = 0.09 * math.sqrt(max(0, 1 - ((y - .11) / .115) ** 2))
        t.ball((math.cos(a) * r, y, math.sin(a) * r), 0.008, "#ffe9a0", seg=6)
    t.ball((0, 0.22, 0), (0.06, 0.018, 0.06), "#58b84f", seg=8)
    return t.build()


def print_():
    """a three-toed footprint pressed into the path"""
    t = Toy("print")
    fs = [ell((0, 0, 0.05), (0.13, 0.012, 0.15))] + [ell((x, 0, z), (0.05, 0.012, 0.1), rot(ry=a)) for x, z, a in ((-0.12, -0.16, 28), (0, -0.21, 0), (0.12, -0.16, -28))]
    t.shape(union(*fs, k=0.02), "#a87d4e", vox=0.012, adapt=0.3, near=((0, 0, -.05), .32))
    return t.build()


def star():
    t = Toy("star")
    pts = [(math.sin(math.pi * i / 5) * (0.3 if i % 2 == 0 else 0.15), math.cos(math.pi * i / 5) * (0.3 if i % 2 == 0 else 0.15)) for i in range(10)]
    t.shape(poly(pts, "z", 0, 0.05, 0.045), "#ffe66d", vox=0.018, gloss=2, adapt=0.2, near=((0, 0, 0), .4))
    return t.build()


def spoon():
    t = Toy("spoon")
    t.shape(union(cap((0, 0.1, 0), (0, 0.95, 0), 0.028, 0.034), ell((0, 0.02, 0), (0.09, 0.13, 0.04)), k=0.06), "#c98f5a", vox=0.018, adapt=0.2, near=((0, .45, 0), .65))
    return t.build()


# ------------------------------------------------------------------ the new tooth book
def tooth():
    """Rex's old tooth: a round white crown with two little bumps, on two short roots"""
    t = Toy("tooth")
    f = union(ell((0, 0.26, 0), (0.15, 0.115, 0.115)), ell((-0.07, 0.31, 0), (0.078, 0.07, 0.09)), ell((0.07, 0.31, 0), (0.078, 0.07, 0.09)),
              cap((-0.075, 0.2, 0), (-0.088, 0.045, 0), 0.068, 0.036), cap((0.075, 0.2, 0), (0.088, 0.045, 0), 0.068, 0.036), k=0.035)
    t.shape(ground(f, 0.02), "#ffffff", vox=0.011, gloss=1, adapt=0, near=((0, .2, 0), .27), paint=[("#fff0cf", lambda p: 0.8 * (1 - step(0.04, 0.2, p[:, 1])))])
    return t.build()


def toothbrush():
    """bristles at the origin, looking along +z; the handle hangs down"""
    t = Toy("toothbrush")
    t.shape(union(cap((0, 0.1, -0.09), (0, -0.12, -0.09), 0.06), cap((0, -0.12, -0.09), (0, -0.4, -0.1), 0.03), cap((0, -0.45, -0.1), (0, -0.95, -0.08), 0.05, 0.06), k=0.06), "#3fa9e8", vox=0.016, gloss=1, adapt=0.1, near=((0, -.42, -.08), .7))
    for i in range(4):
        for x in (-0.03, 0.03):
            t.shape(cyl((x, 0.1 - i * 0.065, -0.01), 0.03, 0.055, 0.01, rot(rx=90)), "#ffffff" if i % 2 else "#ff9fd0", vox=0.011, near=((x, .1 - i * .065, -.01), .09))
    return t.build()


def cup():
    t = Toy("cup")
    t.shape(cutf(cyl((0, 0.2, 0), 0.15, 0.2, 0.025, top=0.18), cyl((0, 0.27, 0), 0.125, 0.2, 0.02, top=0.155)), "#ff8fbf", vox=0.014, adapt=0.1, near=((0, .2, 0), .28))
    t.shape(torus((0.2, 0.21, 0), 0.085, 0.024, rot(rx=90)), "#ff8fbf", vox=0.012, adapt=0.1, near=((.2, .21, 0), .14))
    t.shape(cyl((0, 0.32, 0), 0.155, 0.012, 0.005), "#a5defa", vox=0.012, gloss=1, near=((0, .32, 0), .2))
    return t.build()


def _apple(name, bite):
    t = Toy(name)
    s = Skin("#e8323f", k=0.1, vox=0.016)
    s.add(lambda p: ell((0, 0.3, 0), (0.34, 0.3, 0.34))(p * V(1, 1, 1)))
    s.cut(cap((0, 0.7, 0), (0, 0.56, 0), 0.09, 0.03), 0.12)
    s.paint("#ffb03a", lambda p: 0.55 * step(0.05, 0.3, p[:, 0] * 0.6 + p[:, 1] - 0.22 - 0.1 * np.sin(p[:, 0] * 9)))
    if bite:  # one big bite with a scalloped edge, out of the side that looks at +z
        for x, y in ((-0.12, 0.35), (0.12, 0.35), (0.0, 0.27), (0.0, 0.4)):
            s.cut(ell((x, y, 0.37), (0.13, 0.13, 0.17)), 0.02, "#ffdf94")
    t.skin(s, lo=(-.4, -.05, -.4), hi=(.4, .7, .4))
    t.tube([(0, 0.52, 0), (0.01, 0.62, 0), (0.05, 0.7, 0)], 0.018, "#7a4d2b", seg=8)
    t.ball((0.13, 0.67, 0.0), (0.12, 0.02, 0.055), "#6ccf5a", R=rot(rz=18, ry=20), seg=14)
    return t.build()


def shell():
    """a shiny snail shell, the mouse's thank-you"""
    t = Toy("shell")
    parts = []
    for i in range(46):
        a, k = i * 0.36, i / 45
        R0, r = 0.2 * (1 - k) ** 1.15, 0.13 * (1 - k) ** 0.95 + 0.016
        parts.append(ell((math.cos(a) * R0, 0.21 + math.sin(a) * R0, 0.12 * k), r))
    f = union(*parts, k=0.012)
    band = lambda p: step(-0.3, 0.3, np.sin(np.arctan2(p[:, 1] - 0.21, p[:, 0]) * 7 + np.hypot(p[:, 0], p[:, 1] - 0.21) * 10))
    t.shape(f, "#ff9ccb", vox=0.012, gloss=1, adapt=0, near=((0.02, .2, .03), .4), paint=[("#ffeaa6", band), ("#8fbcff", lambda p: 0.6 * step(0.0, 0.2, p[:, 2]))])
    return t.build()


BALLOONS = {"balloonRed": "#ff4f64", "balloonYellow": "#ffd23f", "balloonBlue": "#3fa9f5", "balloonGreen": "#5fcf6a", "balloonPurple": "#a874ff"}


# ------------------------------------------------------------------ Little Rex's Day
def den():
    """a dinosaur home seen from outside: a rock mound with a round doorway"""
    t = Toy("den")
    hill = lump(union(ell((0, 0.6, -0.5), (2.3, 2.5, 1.9)), ell((-1.5, 0.3, -0.3), (1.2, 1.3, 1.3)), ell((1.6, 0.2, -0.4), (1.1, 1.0, 1.2)), k=0.5), 0.07, 2.3, 4)
    door = union(cap((0, 0.2, -0.6), (0, 1.15, -0.6), 0.86), cap((0, 0.2, 2.0), (0, 1.15, 2.0), 0.86), box((0, 0.7, 0.7), (0.85, 1.2, 1.4), 0.2), k=0.1)
    t.shape(ground(cutf(hill, door, 0.16)), "#a98a80", vox=0.06, adapt=0.15, lo=(-3.2, -.1, -2.9), hi=(3.2, 3.6, 2.2),
            paint=[("#c9aa9a", lambda p: step(0.6, 2.8, p[:, 1])), ("#8fce66", lambda p: step(2.45, 2.8, p[:, 1])), ("#e2c4a6", lambda p: 1 - step(0.0, 0.14, door(p))), ("#5a3d45", lambda p: (1 - step(-0.02, 0.06, door(p))) * (1 - step(0.1, 0.9, p[:, 2])))])
    return t.build()


def leaf():
    """a leaf as big as a plate, a little hollow"""
    t = Toy("leaf")
    pts = [(0.95 * math.cos(a) * (1 + 0.12 * math.cos(a)), 0.55 * math.sin(a) * (1 - 0.25 * math.cos(a))) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)]
    f = poly(pts, "y", 0.05, 0.03, 0.028)
    t.shape(lambda p: f(p - np.stack([p[:, 0] * 0, 0.10 * p[:, 0] ** 2 + 0.22 * p[:, 2] ** 2, p[:, 0] * 0], 1)), "#58b84f", vox=0.03, adapt=0.15, lo=(-1.2, -.05, -.8), hi=(1.3, .35, .8), paint=[("#8fdc6c", lambda p: 1 - step(0.02, 0.05, np.abs(p[:, 2])))])
    t.tube([(-0.85, 0.12, 0), (-1.1, 0.16, 0.03), (-1.3, 0.24, 0.05)], 0.035, "#4a9f43", seg=8)
    return t.build()


def berry(name, col, top):
    t = Toy(name)
    t.ball((0, 0.12, 0), 0.12, col, gloss=1, seg=20)
    t.ball((0, 0.235, 0), (0.055, 0.016, 0.055), top, seg=8)
    return t.build()


def carrot():
    """lies on its side, green end to the left"""
    t = Toy("carrot")
    t.shape(lambda p: cap((-0.22, 0.1, 0), (0.3, 0.07, 0), 0.1, 0.03)(p) + 0.006 * np.sin(p[:, 0] * 48), "#ff8f2e", vox=0.014, gloss=1, near=((0.04, .09, 0), .45))
    for a in (-0.5, 0.0, 0.5):
        t.shape(cap((-0.3, 0.12, 0), (-0.52, 0.17 + 0.05 * math.cos(a), a * 0.25), 0.02, 0.05), "#5fbf4f", vox=0.014, near=((-.42, .15, a * .12), .2))
    return t.build()


def broccoli():
    t = Toy("broccoli")
    t.shape(union(cap((0, 0.03, 0), (0, 0.22, 0), 0.075, 0.06), cap((0, 0.16, 0), (-0.13, 0.28, 0), 0.04), cap((0, 0.16, 0), (0.13, 0.28, 0), 0.04), k=0.03), "#b7e08a", vox=0.016, near=((0, .16, 0), .28))
    t.shape(lump(union(ell((0, 0.4, 0), 0.15), ell((-0.15, 0.33, 0.02), 0.115), ell((0.15, 0.33, 0.02), 0.115), ell((0, 0.33, 0.12), 0.115), ell((0, 0.33, -0.12), 0.11), k=0.02), 0.014, 42, 5), "#3f9f45", vox=0.014, adapt=0.1, near=((0, .36, 0), .34), paint=[("#62c25a", lambda p: step(0.32, 0.5, p[:, 1]))])
    return t.build()


def soup():
    t = Toy("soup")
    o = ell((0, 0.42, 0), (0.55, 0.42, 0.55))
    t.shape(ground(lambda p: smax(smax(o(p), -ell((0, 0.44, 0), (0.48, 0.36, 0.48))(p), 0.02), p[:, 1] - 0.42, 0.03)), "#3fa9e8", vox=0.024, adapt=0.15, lo=(-.6, 0, -.6), hi=(.6, .5, .6), paint=[("#ffffff", lambda p: step(0.36, 0.38, p[:, 1]))])
    t.shape(cyl((0, 0.33, 0), 0.47, 0.02, 0.015), "#ff9d3c", vox=0.022, gloss=1, adapt=0.2)
    r = np.random.default_rng(7)
    for i in range(12):
        a, d = i * 2.4, 0.09 + 0.03 * i
        t.ball((math.cos(a) * d, 0.355, math.sin(a) * d), (0.055, 0.03, 0.055), ("#ff6f2e", "#62c25a", "#ffe08a")[i % 3], gloss=1, seg=10)
    return t.build()


def book_open():
    """a big open book lying flat; things can stand on its pages"""
    t = Toy("bookOpen")
    for q in (-1, 1):
        t.shape(box((q * 0.62, 0.04, 0), (0.64, 0.03, 0.55), 0.02, rot(rz=q * 2)), "#e8435f", vox=0.025, adapt=0.3)
        t.shape(box((q * 0.58, 0.1, 0), (0.56, 0.045, 0.49), 0.03, rot(rz=q * 3)), "#fffaf0", vox=0.022, adapt=0.3)
        for i in range(3):
            t.tube([(q * 0.3 - 0.12, 0.165 - 0.0, 0.28 + i * 0.07), (q * 0.3 + (0.62 if q > 0 else -0.5) * (1 if i < 2 else 0.6), 0.165 + 0.02 * q * 0 + 0.02, 0.28 + i * 0.07)], 0.009, "#b7a8c4", seg=5)
    return t.build()


def book(name, col, mark):
    """a closed story book standing up, cover towards the reader"""
    t = Toy(name)
    t.shape(box((0, 0.4, 0), (0.3, 0.4, 0.075), 0.025), col, vox=0.018, adapt=0.2)
    t.shape(box((0.03, 0.4, 0), (0.29, 0.37, 0.052), 0.01), "#fffaf0", vox=0.016, adapt=0.2)
    pts = [(math.sin(math.pi * i / 5) * (0.17 if i % 2 == 0 else 0.085), 0.46 + math.cos(math.pi * i / 5) * (0.17 if i % 2 == 0 else 0.085)) for i in range(10)]
    t.shape(poly(pts, "z", 0.078, 0.016, 0.014), mark, vox=0.012, near=((0, .46, .08), .24))
    t.shape(box((0, 0.17, 0.076), (0.17, 0.022, 0.012), 0.01), mark, vox=0.01, near=((0, .17, .076), .2))
    return t.build()


def egg_half(name, top):
    """a hatched egg: the bottom, and the cap that baby wears as a hat"""
    t = Toy(name)
    zig = lambda p: p[:, 1] - 0.24 - 0.045 * np.abs(((np.arctan2(p[:, 2], p[:, 0]) / 6.2832 * 7) % 1) * 2 - 1)
    o, i = ell((0, 0.24, 0), (0.2, 0.24, 0.2)), ell((0, 0.24, 0), (0.175, 0.215, 0.175))
    t.shape(lambda p: smax(smax(o(p), -i(p), 0.01), zig(p) * (-0.7 if top else 0.7), 0.008), "#fff6e0", vox=0.011, adapt=0, near=((0, .24, 0), .3))
    for k, (a, y, c) in enumerate([(0.9, .4 if top else .13, "#7cc4f0"), (1.9, .36 if top else .17, "#ff9fc8"), (3.4, .38 if top else .12, "#ffd36b"), (5.0, .37 if top else .15, "#7cc4f0")]):
        r = 0.2 * math.sqrt(max(0, 1 - ((y - .24) / .24) ** 2))
        t.ball((math.cos(a) * r, y, math.sin(a) * r), 0.03, c, seg=10)
    return t.build()


def mushroom():
    """Rex's night lamp"""
    t = Toy("mushroom")
    t.shape(ground(union(cap((0, 0.05, 0), (0, 0.55, 0), 0.13, 0.09), ell((0, 0.05, 0), (0.18, 0.1, 0.18)), k=0.06)), "#fff3d8", vox=0.02, adapt=0.1)
    t.shape(lambda p: smax(ell((0, 0.55, 0), (0.42, 0.34, 0.42))(p), 0.53 - p[:, 1], 0.05), "#ffcf5c", vox=0.02, gloss=1, adapt=0.1, near=((0, .68, 0), .5))
    for a, h in ((0.5, 0.78), (1.7, 0.7), (2.7, 0.76), (4.2, 0.72), (5.4, 0.72)):
        d = 0.42 * math.sqrt(max(0, 1 - ((h - .55) / .34) ** 2))
        t.ball((math.cos(a) * d, h, math.sin(a) * d), 0.05, "#fff8e2", gloss=1, seg=12)
    return t.build()


def puddle():
    t = Toy("puddle")
    pts = [((1.25 + 0.16 * math.sin(a * 3 + 1) + 0.08 * math.sin(a * 5)) * math.cos(a), (0.72 + 0.1 * math.sin(a * 2)) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
    t.shape(poly([(x * 1.08, z * 1.1) for x, z in pts], "y", 0.0, 0.035, 0.03), "#a9784c", vox=0.04, adapt=0.2, lo=(-1.7, -.1, -1.1), hi=(1.7, .1, 1.1))
    t.shape(poly(pts, "y", 0.02, 0.035, 0.03), "#7d4f30", vox=0.035, gloss=1, adapt=0.2, lo=(-1.6, -.1, -1), hi=(1.6, .1, 1))
    return t.build()


def all_props():
    for f in (tree, palm, bush, fern, grass, rock, volcano, cloud, cave, nest, egg, cake, flame, table, ball_, drum, stone, slice_, bowl, strawberry, print_, star, spoon, tooth, toothbrush, cup, shell, den, leaf, carrot, broccoli, soup, book_open, mushroom, puddle):
        f()
    berry("berryRed", "#f0364f", "#58b84f"); berry("berryBlue", "#4f62d8", "#34408f"); egg_half("eggLow", False); egg_half("eggTop", True)
    book("bookBlue", "#4ba9f0", "#ffe14d"); book("bookPink", "#ff7fb4", "#ffffff"); book("bookGreen", "#5fc35a", "#ffe14d")
    _apple("apple", False); _apple("appleBite", True)
    flower("flowerPink", "#ff8fc0"); flower("flowerWhite", "#ffffff"); flower("flowerBlue", "#8fb4ff")
    hat("hatRed", "#ff5c7a", "#ffe14d"); hat("hatBlue", "#3fa9e8", "#ffffff"); hat("hatPurple", "#a66cff", "#ffc4de")
    candle("candlePink", "#ff6fa8", "#ffffff"); candle("candleBlue", "#3fa9e8", "#ffffff"); candle("candleGreen", "#5fc35a", "#ffffff")
    for n, c in BALLOONS.items():
        balloon(n, c)
    gift("giftRed", "#ff5c7a", "#ffe14d"); gift("giftBlue", "#4ba9f0", "#ffffff"); gift("giftGreen", "#5fcf7a", "#a66cff")
    for n, c in (("flagRed", "#ff5c7a"), ("flagYellow", "#ffcf3f"), ("flagBlue", "#4ba9f0"), ("flagGreen", "#5fcf7a"), ("flagPurple", "#a874ff")):
        flag(n, c)
