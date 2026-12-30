"""Things for the book Rex on vihane: the little volcano that grows on an angry head, the dandelion one breathes with, Tipi's kite and the parts of the castle."""
from kit import *
from props import union, cutf, ground

PI2 = 2 * math.pi


def head_volcano():
    """1 high, 1 wide at the foot, which is as green as the skin it grows out of; it goes 0.16 below y = 0, into the head. The pages stretch it"""
    t = Toy("headVolcano")
    ang = lambda p: np.arctan2(p[:, 2], p[:, 0])
    def cone(p):
        r, y = np.hypot(p[:, 0], p[:, 2]), p[:, 1]
        prof = 0.2 + 0.32 * np.clip(1 - y, 0, 1.2) ** 1.5 + 0.014 * np.sin(ang(p) * 6 + 3 * y) * np.clip(1.1 - y, 0, 1)
        d = smax((r - prof) * 0.75, y - 0.97, 0.09)
        return smax(smax(d, -(np.hypot(r / 0.145, (y - 1.0) / 0.13) - 1) * 0.12, 0.04), -0.16 - y, 0.02)
    t.shape(cone, "#a8657a", vox=0.02, adapt=0.1, lo=(-.7, -.2, -.7), hi=(.7, 1.1, .7), paint=[("#c98a8f", lambda p: step(0.5, 0.95, p[:, 1])), ("#6fcb5c", lambda p: 1 - step(0.02, 0.24, p[:, 1] - 0.05 * np.sin(ang(p) * 5)))])
    t.shape(ell((0, 0.915, 0), (0.17, 0.045, 0.17)), "#ffa02e", vox=0.012, gloss=2, near=((0, .92, 0), .22))
    for a, L in ((1.35, 0.42), (2.35, 0.24), (0.3, 0.3), (3.6, 0.36), (5.0, 0.3)):  # lava runs down; the first two in front
        def lava(p, a=a, L=L):
            r = np.hypot(p[:, 0], p[:, 2])
            da = np.abs((ang(p) - a + math.pi) % PI2 - math.pi) * r
            low = 0.96 - L
            w = 0.045 + 0.018 * np.exp(-((p[:, 1] - low) / 0.06) ** 2)
            return smax(smax(np.abs(cone(p)) - 0.02, np.hypot(da, np.maximum(low - p[:, 1], 0)) - w, 0.02), 0.11 - r, 0.02)
        t.shape(lava, "#ff6a2b", vox=0.012, gloss=2, near=(V(math.cos(a) * 0.26, 0.8, math.sin(a) * 0.26), 0.36))
    return t.build()


def dandelion():
    """the stalk with two leaves and the green heart in the middle of the ball; the seeds are put on by the page. 0.8 high, the heart at the top"""
    t = Toy("dandyStem")
    t.tube([(0, 0, 0), (0.02, 0.25, 0.01), (-0.01, 0.55, 0), (0, 0.8, 0)], 0.02, "#7cc65c", seg=8, r1=0.016)
    t.ball((0, 0.8, 0), (0.055, 0.045, 0.055), "#a9c98a", seg=12)
    t = t.build()
    s = Toy("dandySeed")  # from the heart outwards along +y, 0.3 long
    s.ball((0, 0.05, 0), (0.008, 0.026, 0.008), "#a5764c", seg=6)
    s.tube([(0, 0.06, 0), (0, 0.24, 0)], 0.0035, "#f3f0e4", seg=4)
    for i in range(7):
        a = PI2 * i / 7
        s.tube([(0, 0.235, 0), (math.cos(a) * 0.04, 0.27, math.sin(a) * 0.04), (math.cos(a) * 0.09, 0.285, math.sin(a) * 0.09)], 0.006, "#ffffff", seg=4, r1=0.003)
    s.build()
    y = Toy("dandyYellow")
    y.tube([(0, 0, 0), (0.01, 0.14, 0), (0, 0.27, 0.02)], 0.014, "#7cc65c", seg=6)
    R = rot(rx=38)
    for n, r, up, c in ((11, 0.1, 0, "#ffc21f"), (8, 0.062, 0.022, "#ffd53d")):
        for i in range(n):
            a = PI2 * i / n
            y.ball(V(0, 0.28 + up, 0.03) + R @ V(math.cos(a) * r, 0, math.sin(a) * r), (0.042, 0.018, 0.042), c, R=R, seg=8)
    y.ball((0, 0.31, 0.045), (0.04, 0.03, 0.04), "#ffb400", R=R, seg=8)
    return y.build()


def kite():
    """Tipi's kite: 1.1 high, facing the reader, middle at the origin; the tail hangs from (0, -0.62)"""
    t = Toy("kite")
    pts = [(0, 0.5), (0.4, 0.1), (0, -0.62), (-0.4, 0.1)]
    side = lambda p: (p[:, 0] > 0) ^ (p[:, 1] > 0.1)
    t.shape(poly(pts, "z", 0, 0.016, 0.014), "#ff9fd0", vox=0.02, adapt=0.05, near=((0, -.05, 0), .7), paint=[("#8fd0ff", lambda p: side(p).astype(F)), ("#ffffff", lambda p: 1 - step(0.012, 0.02, np.minimum(np.abs(p[:, 0]), np.abs(p[:, 1] - 0.1))))])
    for q in (-1, 1):
        t.ball((q * 0.12, 0.2, 0.016), (0.035, 0.05, 0.012), "#4a3f86", seg=10)
    t.tube([(0.13 * math.cos(a), 0.04 - 0.1 * math.sin(a), 0.018) for a in np.linspace(0.1, math.pi - 0.1, 9)], 0.014, "#c2456f", seg=6)
    t.build()
    b = Toy("kiteBow")
    for q in (-1, 1):
        b.shape(poly([(0, 0), (q * 0.13, 0.075), (q * 0.13, -0.075)], "z", 0, 0.014, 0.012), "#ffd23f", vox=0.012, adapt=0.1, near=((q * .07, 0, 0), .12))
    b.ball((0, 0, 0), 0.03, "#ff7a3c", seg=8)
    return b.build()


def castle():
    """the wide gate (3.0 wide, 2.1 high, the way through 1.9 wide and 1.55 high) and a pointed roof, 0.75 high, for towers one block wide"""
    t = Toy("castleGate")
    hole = lambda p: np.minimum(box((0, 0.2, 0), (0.95, 0.45, 1), 0.02)(p), cyl((0, 0.62, 0), 0.95, 1, 0.02, rot(rx=90))(p))
    out = lambda p: smin(box((0, 0.8, 0), (1.5, 0.8, 0.25), 0.05)(p), cyl((0, 0.65, 0), 1.45, 0.25, 0.05, rot(rx=90))(p), 0.05)
    t.shape(ground(cutf(out, hole, 0.03)), "#ffd86b", vox=0.036, adapt=0.1, lo=(-1.7, -.1, -.4), hi=(1.7, 2.3, .4), paint=[("#ff9a5c", lambda p: 1 - step(0.13, 0.15, hole(p)))])
    for i, a in enumerate(np.linspace(0.25, math.pi - 0.25, 6)):
        t.ball((1.27 * math.cos(a), 0.62 + 1.27 * math.sin(a), 0.255), (0.075, 0.075, 0.018), ("#ff6a70", "#4ba9f0", "#63cb78")[i % 3], seg=14)
    t.build()
    r = Toy("castleRoof")
    r.shape(cyl((0, 0.3, 0), 0.33, 0.3, 0.02, top=0.03), "#8f6cf0", vox=0.024, adapt=0.1, near=((0, .3, 0), .5), paint=[("#b79cff", lambda p: step(-0.2, 0.2, np.sin(p[:, 1] * 32 + 0.6)))])
    r.ball((0, 0.62, 0), 0.055, "#ffd23f", gloss=1, seg=12)
    return r.build()


def all_angry():
    for f in (head_volcano, dandelion, kite, castle):
        f()
