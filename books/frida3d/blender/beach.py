"""The beach book (Printsess Frida rannas): the family in beach clothes, a red crab, a cheeky seagull, a sandcastle in pieces,
the kiosk and everything one takes along. Sand colours match the ground in src/beach.js."""
from family import *
import frida as F_
from rooms import lathe, bx, slab, ring_path, turn, relief
from outing import ice_cream

SAND, SAND2, SAND3, WET = "#f6dca9", "#dfb878", "#fff3d8", "#c0925a"
SEA, CORAL, SUNNY = "#41b8e8", "#ff6f61", "#ffd447"


# ================================================================ beach clothes
def bare_feet(tone):
    """soft little feet with five round toes"""
    def f(t, b):
        for i, (p, fc, c, w, m, n, uv) in enumerate(t.pieces):  # paler knees than under a long dress
            if m == "skin" and w and ("shinL" in w or "shinR" in w):
                t.pieces[i] = (p, fc, c + (hexc(tone) - c) * 0.6, w, m, n, uv)
        for s in S2:
            x = s * 0.08
            R = rot(ry=s * 7)
            toes = [ell(V(x + s * 0.007, 0, 0.07) + R @ V(s * (-0.036 + 0.0185 * i), 0.026 - 0.0015 * i, (0.062, 0.066, 0.061, 0.052, 0.040)[i]), (0.0135 - 0.0011 * i,) * 3) for i in range(5)]
            def g(p, s=s, toes=toes):
                d = foot(s, p)
                for q in toes:
                    d = smin(d, q(p), 0.012)
                return smax(d, 0.004 - p[:, 1], 0.006)
            t.shape(g, tone, foot_w(s), vox=0.0075, adapt=0.0, lo=(x - 0.09, 0, -0.09), hi=(x + 0.09, 0.14, 0.17), paint=[("#ff9d92", lambda p: 0.30 * step(0.10, 0.15, p[:, 2]))])
    return f


def tee(t, color, prof, *, grow=0.022, sleeve=0.021, short=0.175, broad=0.0, neck=0.978, tip=None, folds=7, amp=0.005, trim=None, stripes=None, mat="satin"):
    """a T-shirt (or the top of a swimsuit) with short sleeves over a small skirt `prof`; gives back (its skirt, f)"""
    sh = top_shape(grow, sleeve, 0.0, broad)
    if stripes:
        sh.paint(stripes[0], lambda p: step(-0.5, 0.5, np.sin(p[:, 1] * stripes[1])))
    for s in S2:  # only the arm, not the side of the body below it
        sh.cut(lambda p, s=s: np.where(p[:, 0] * s > 0.150 + broad, ((WR - SH) @ ARM - short) - (p * m1(s) - SH) @ ARM, 1.0), 0.004)
    S, f = coat(t, color, prof, sh, mat=mat, neck=neck, folds=folds, amp=amp, tip=tip, low=-0.3)
    if trim:
        t.tube(ring_neck(0.080 + 0.3 * grow, neck + 0.002), 0.0115, trim, "chest", seg=10, mat="satin", closed=True)
        k = 1 - short / float(np.linalg.norm(WR - SH))
        for s in S2:
            t.tube(arm_ring(s, k, 0.0645 if sleeve > 0.02 else 0.06), 0.0085, trim, "arm" + LR[s], seg=8, mat="satin", closed=True)
    return S, f


def frida_swim():
    """a whole swimsuit with short sleeves, small shorts and a ruffled skirt down to the middle of the thigh"""
    P1, P2, L1 = "#ff7fb4", "#ffb0d2", "#a86cf2"
    prof = [(0.672, 0.112), (0.655, 0.130), (0.61, 0.160), (0.53, 0.200)]
    def suit(t, b):
        S, f = tee(t, P1, prof, grow=0.013, sleeve=0.014, short=0.185, neck=0.972, tip=P2, folds=10, amp=0.008, trim=SUNNY, mat="satin")
        trousers(t, "#8f55e0", 0.012, 0.415, "satin", cuff=SUNNY)
        S3 = Skirt([(0.672, 0.112), (0.655, 0.132), (0.60, 0.176), (0.50, 0.236), (0.425, 0.262)], folds=12, amp=0.012)
        for v0, w, c, c2, k, o in ((0.62, 0.115, L1, "#cda8ff", 0.0, 0.42), (0.34, 0.100, P1, "#ffc2dc", 0.006, 0.72), (0.08, 0.085, SUNNY, "#fff0b0", 0.010, 0.95)):  # three ruffles
            path = S3.path(v0, k, 200)
            t.ruffle(path, lambda p, o=o: unit(p * V(1, 0, 1)) * o + V(0, -1, 0), w, c, skirt_w, waves=26, amp=0.013, tip=c2, per=6)
            t.beads(S3.path(v0, k + 0.004, 200), 0.0045, 0.0165, PEARL, skirt_w, closed=True, seg=6)
        S3.cloth(t, P1, v1=0.8, lift=-0.004, nv=6)
        belt(t, 0.672, L1, 0.011, 0.015, f=f, off=0.001, buckle=None, mat="satin")
        for y, us in ((0.86, (0.12, 0.88, 0.38, 0.62)), (0.79, (0.19, 0.81, 0.32, 0.68, 0.5)), (0.72, (0.09, 0.91, 0.27, 0.73, 0.42, 0.58))):
            for i, u in enumerate(us):
                q, R = on_body(u, y, 0.013)
                t.puffy("star" if i % 2 else "round", q, 0.0125 if i % 2 else 0.009, "#ffffff" if i % 2 else SUNNY, torso_w, R, 0.25, "satin")
        q, R = on_body(0.0, 0.80, 0.0135)  # a golden shell on the chest
        scallop(t, q, 0.040, R @ rot(rz=180), (GOLD, "#ffe28a"), "chest", "metal", 7, 0.3)
        t.ball(q + R @ V(0, -0.022, 0.013), 0.0085, PEARL, "chest", "pearl", seg=10)
        q, R = on_body(0.0, 0.905, 0.016)
        t.bow(q, 0.034, L1, "chest", R, tails=0.8, knot=GOLD)
        t.bow(V(0, 0.675, -0.118), 0.085, SUNNY, "hips", face_to(V(0, 0.2, -1)), tails=1.5, edge="#fff0b0", knot=L1, droop=0.1)
        for s in S2:
            t.beads(arm_ring(s, 0.95, 0.0355), 0.0068, 0.0145, "#7fe0e8", "fore" + LR[s], closed=True, seg=7, every=(3, 0.0078, "#ff8fc4", "gloss"))
            a = np.arange(26) / 26 * TAU  # an anklet
            t.beads(np.stack([s * 0.0795 + np.sin(a) * 0.043, np.full(26, 0.105), np.cos(a) * 0.043], 1), 0.0055, 0.013, SUNNY if s > 0 else "#7fe0e8", "shin" + LR[s], closed=True, seg=6)
    return girl("fridaSwim", hair=F_.hair, dress=suit, shoes=bare_feet("#ffd9c2"), iris="#7a4a22", brow="#8a5a38", skirt=True, legs=True)


def straw_hat(color="#f2cf86", dark="#d9a859", ribbon="#ff7fb4", brim=0.66, front=1.50, sides=1.45, back=1.37):
    """a wide straw hat: rings of plaited straw, a ribbon with a bow and a flower. (velvet: it throws no shadow on the face)"""
    def hat(t):
        top = HATC[1] + HR[1] * 1.12
        weave = lambda u, v, n, m: (0.88 + 0.12 * np.sign(np.sin(u * TAU * n + np.floor(v * m) * math.pi)) * np.sin(v * m * math.pi) ** 2)[:, None]
        def dome(u, v):
            a = u * TAU
            y0 = hat_line(a, front, sides, back) - 0.01
            q = hat_at(a, y0 + (top - y0) * np.sin(v * math.pi / 2), 1.16, 1.16)
            return q
        t.grid(dome, 120, 22, lambda u, v, p: mix(dark, color, 0.5 + 0.5 * np.sin(v * 13 * TAU)) * weave(u, v, 44, 13), "head", "velvet", closed=True, centre=HATC)
        k = np.array([1.12, 1.25, 1.4, 1.55, 1.7, 1.82, 1.86, 1.80]) * (brim / 0.63)
        dy = np.array([0.0, 0.004, 0.0, -0.012, -0.034, -0.062, -0.078, -0.080])
        def rim(u, v):
            a = u * TAU
            i = np.linspace(0, 1, 8)
            r = np.interp(v, i, k) if True else 0
            y = hat_line(a, front, sides, back) + np.interp(v, i, dy) * (1.0 - 0.75 * np.cos(a)) + 0.02 * np.sin(3 * a + 1) * v ** 2
            return np.stack([np.sin(a) * HR[0] * r, y, np.cos(a) * HR[2] * r], 1) + V(0, 0, HATC[2])
        t.grid(rim, 120, 20, lambda u, v, p: mix(dark, color, 0.5 + 0.5 * np.sin(v * 11 * TAU)) * weave(u, v, 60, 11), "head", "velvet", closed=True, centre=lambda p: p - V(0, 1, 0))
        t.grid(lambda u, v: rim(u, v) - V(0, 0.008, 0), 72, 8, lambda u, v, p: hexc(dark) * np.ones((len(u), 1), dtype=F) * 0.9, "head", "velvet", closed=True, centre=lambda p: p + V(0, 1, 0))
        a = np.arange(120) / 120 * TAU
        def band(u, v):
            q = hat_at(u * TAU, hat_line(u * TAU, front, sides, back) + 0.008 + 0.062 * v, 1.185, 1.17)
            return q
        t.grid(band, 96, 5, lambda u, v, p: hexc(ribbon) * (0.86 + 0.14 * np.cos(v * 15))[:, None], "head", "velvet", closed=True, centre=HATC)
        for h in (0.008, 0.070):
            t.tube(hat_at(a, hat_line(a, front, sides, back) + h, 1.195, 1.18), 0.006, GOLD, "head", seg=6, mat="metal", closed=True)
        sc = V(1 / KX * 0.7, 1 / KY * 0.7, 1 / KZ * 0.7)
        q = hat_at(np.array([0.75]), np.array([hat_line(np.array([0.75]), front, sides, back)[0] + 0.05]), 1.24, 1.18)[0]
        R = face_to(unit((q - HATC) * V(1, 0.3, 1)))
        for i, (dx, dy_, c, c2) in enumerate(((0, 0.0, "#ffffff", "#ffd447"), (0.085, -0.02, "#ffb3d4", "#fff0a8"), (-0.075, -0.022, "#ffd447", "#ff8a3d"))):
            c0 = q + R @ V(dx, dy_, 0.012 * (i == 0))
            t.puffy("flower", c0, 0.062 - 0.012 * (i > 0), c, "head", R, 0.24, "velvet"); t.ball(c0 + R @ V(0, 0, 0.014), 0.015, c2, "head", "gloss", seg=10)
        for x in (-0.13, 0.14):
            t.puffy("leaf", q + R @ V(x, -0.035, -0.004), 0.05, "#6fbf73", "head", R @ rot(rz=-90 if x > 0 else 90), 0.16, "velvet")
    return hat


def ema_swim():
    """a summer dress with flowers, down over the knees, and a straw hat"""
    A, B = "#35bdb0", "#a5ece2"
    prof = [(0.672, 0.098), (0.655, 0.120), (0.60, 0.165), (0.50, 0.215), (0.38, 0.262), (0.275, 0.295)]
    def dress(t, b):
        S = Skirt(prof, folds=13, amp=0.015)
        S.cloth(t, A, tip=B, nv=14, deep=0.6)
        S.cloth(t, "#1d8278", v0=0.4, lift=-0.008, nv=4)
        rnd = np.random.default_rng(3)
        for i in range(46):  # a print of flowers
            v = 0.16 + 0.68 * ((i * 0.618) % 1)
            q, R = S.spot((i * 0.3819 + rnd.uniform(-0.01, 0.01)) % 1, v, 0.0025)
            r = 0.021 if i % 3 else 0.029
            t.puffy("flower", q, r, ("#ffffff", "#ffd447", "#ff9cc6")[i % 3], skirt_w, R @ rot(rz=i * 50), 0.14, "satin", n=20)
            t.ball(q + R @ V(0, 0, r * 0.12), r * 0.26, ("#ffd447", "#ff8a3d", "#ffffff")[i % 3], skirt_w, "gloss", seg=7)
        t.ruffle(S.path(0.94, 0.0, 220), lambda p: p * V(1, 0, 1) * 1.2 + V(0, -1, 0), 0.05, "#ffffff", skirt_w, waves=34, amp=0.011, per=6, tip="#d9f7f2")
        t.tube(S.path(0.94, 0.004), 0.0062, SUNNY, skirt_w, seg=6, mat="satin", closed=True)
        neck = lambda u: 0.892 - 0.028 * np.exp(-((np.minimum(u, 1 - u)) / 0.08) ** 2) + 0.02 * step(0.3, 0.5, np.minimum(u, 1 - u))
        bodice(t, A, neck, off=0.014)
        N = around(neck, 0.0155, 120)
        t.ruffle(N, lambda p: p * V(1, 0, 1) * 9 + V(0, -0.55, 0), 0.036, "#ffffff", "chest", waves=24, amp=0.006, per=6, nv=2, tip="#d9f7f2")
        t.tube(N, 0.0065, SUNNY, "chest", seg=8, mat="satin", closed=True)
        for i, (u, y) in enumerate(((0.07, 0.80), (0.93, 0.76), (0.16, 0.73), (0.84, 0.82), (0.4, 0.8), (0.6, 0.76), (0.5, 0.72), (0.30, 0.74))):
            q, R = on_body(u, y, 0.0155)
            t.puffy("flower", q, 0.0165, ("#ffffff", "#ffd447", "#ff9cc6")[i % 3], torso_w, R, 0.18, "satin", n=20); t.ball(q + R @ V(0, 0, 0.003), 0.0045, ("#ffd447", "#ff8a3d", "#ffffff")[i % 3], torso_w, "gloss", seg=6)
        for s in S2:
            c = puff_sleeve(t, s, A, r=0.08, L=0.10, tip=B)
            t.tube(c, 0.0075, SUNNY, "arm" + LR[s], seg=8, mat="satin", closed=True)
            t.ruffle(c, lambda p, s=s: (p - p.mean(0)) * 10 + ARM * m1(s), 0.026, "#ffffff", "arm" + LR[s], waves=12, amp=0.005, per=5, nv=2)
            t.beads(arm_ring(s, 0.95, 0.0345), 0.0066, 0.0142, SUNNY, "fore" + LR[s], "gloss", closed=True, seg=7, every=(2, 0.0066, "#ffffff", "gloss"))
        belt(t, 0.672, SUNNY, 0.012, 0.016, off=0.012, buckle=None, mat="satin")
        t.bow(V(0.0, 0.672, -0.12), 0.10, SUNNY, "hips", face_to(V(0, 0.2, -1)), tails=1.9, edge="#fff0b0", knot="#ff7fb4", droop=0.12)
        q, R = necklace(t, color="#fff0dc", every=(4, 0.0078, CORAL, "gloss"))
        scallop(t, q + V(0, -0.012, 0.006), 0.019, R @ rot(rz=180), ("#ffb3cd", "#fff0f5"), "chest", "pearl", 5, 0.4)
    return girl("emaSwim", hair=lambda t, b: ema_hair(t, b, straw_hat()), dress=dress, shoes=bare_feet("#ffd8c0"), skirt=True, legs=True, **EMA)


def isa_swim():
    """T-shirt with an anchor, long swimming shorts with fish"""
    def clothes(t, b):
        prof = [(0.676, 0.124), (0.655, 0.152), (0.62, 0.172), (0.55, 0.188), (0.505, 0.193)]
        S, f = tee(t, "#ffffff", prof, grow=0.026, sleeve=0.024, short=0.155, broad=0.03, tip="#ffffff", trim="#2f62c9", stripes=("#5b9cf0", 88))
        for v in (0.30, 0.86):
            t.tube(S.path(v, 0.002), 0.0085, "#5b9cf0", skirt_w, seg=6, mat="satin", closed=True)
        t.tube(S.path(1.0, 0.0), 0.009, "#2f62c9", skirt_w, seg=6, mat="satin", closed=True)
        trousers(t, "#2f62c9", 0.034, 0.275, "satin", cuff=SUNNY, stripe="#ffffff")
        g = lambda p: np.minimum(cap((0.068, 0.57, 0), (0.078, 0.3, 0.004), 0.100, 0.084)(p), cap((-0.068, 0.57, 0), (-0.078, 0.3, 0.004), 0.100, 0.084)(p))
        for x, y, c in ((0.10, 0.45, SUNNY), (0.06, 0.36, "#ff8f7a"), (0.12, 0.33, "#ffffff"), (-0.10, 0.42, "#ff8f7a"), (-0.06, 0.35, SUNNY), (-0.125, 0.335, "#ffffff"), (0.05, 0.47, "#ffffff"), (-0.055, 0.475, SUNNY)):
            for back in (False, True):
                q, nn = onto(g, x, y, back=back)
                R = face_to(nn)
                w = ("leg" if y > 0.31 else "shin") + LR[1 if x > 0 else -1]
                t.puffy("oval", q, 0.017, c, w, R @ rot(rz=90), 0.25, "satin", stretch=(0.8, 1)); t.puffy([(-0.7, -0.7), (0, -0.25), (0.7, -0.7), (0.35, 0.5), (-0.35, 0.5)], q + R @ V(-0.021, 0, 0), 0.010, c, w, R @ rot(rz=-90), 0.25, "satin")
                t.ball(q + R @ V(0.008, 0.003, 0.004), 0.0026, "#23305e", w, "gloss", seg=6)
        # an anchor on the chest
        q, nn = onto(f, 0, 0.80)
        R = face_to(nn)
        at = lambda x, y: onto(f, x, 0.80 + y)[0] + V(0, 0, 0.006)
        t.puffy("round", q + nn * 0.001, 0.062, "#ffffff", "chest", R, 0.06, "satin", n=28)
        t.tube([at(0, y) for y in np.linspace(-0.036, 0.024, 6)], 0.0062, "#d8344f", "chest", seg=8, mat="gloss")
        t.tube([at(x, -0.018 - 0.018 * math.cos(x / 0.032 * math.pi / 2)) for x in np.linspace(-0.032, 0.032, 11)], 0.0058, "#d8344f", "chest", seg=8, mat="gloss")
        t.tube([at(x, 0.012) for x in np.linspace(-0.018, 0.018, 5)], 0.005, "#d8344f", "chest", seg=8, mat="gloss")
        t.tube([at(0.009 * math.sin(a), 0.033 + 0.009 * math.cos(a)) for a in np.arange(14) / 14 * TAU], 0.0036, "#d8344f", "chest", seg=6, mat="gloss", closed=True)
        for s in S2:
            t.ball(at(s * 0.033, -0.016), 0.0085, "#d8344f", "chest", "gloss", seg=8)
    return girl("isaSwim", hair=isa_hair, dress=clothes, shoes=bare_feet("#fbcfb2"), skirt=True, legs=True, extra=isa_beard, **ISA)


def goggles(t):
    """swimming goggles pushed up on the hair"""
    a = np.arange(80) / 80 * TAU
    line = lambda a: 1.525 - 0.10 * (0.5 - 0.5 * np.cos(a))
    P = hat_at(a, line(a), 1.115, 1.15)
    t.tube(P, 0.0165, "#2f8fe0", "head", seg=8, mat="gloss", closed=True, flat=0.6)
    for s in S2:
        q = hat_at(np.array([s * 0.36]), np.array([1.545]), 1.215, 1.2)[0]
        R = face_to(unit((q - HATC) * V(1, 0.45, 1)))
        E = np.stack([np.cos(a[::3]) * 0.098, np.sin(a[::3]) * 0.066, 0 * a[::3]], 1) @ R.T + q
        t.tube(E, 0.020, SUNNY, "head", seg=8, mat="gloss", closed=True)
        t.ball(q - R @ V(0, 0, 0.004), (0.094, 0.063, 0.022), "#6fd3f5", "head", "gloss", R=R, seg=16)
        t.ball(q + R @ V(-0.03, 0.022, 0.016), (0.026, 0.011, 0.005), "#ffffff", "head", "glow", R=R @ rot(rz=25), seg=8)
    q = hat_at(np.array([0.0]), np.array([1.54]), 1.24, 1.2)[0]
    t.tube([q + V(-0.045, 0, -0.004), q + V(0, 0.006, 0.004), q + V(0.045, 0, -0.004)], 0.013, SUNNY, "head", seg=8, mat="gloss")


def uku_swim():
    """a sunny swimming shirt with a crab on it and shorts; goggles on his head"""
    def clothes(t, b):
        prof = [(0.676, 0.112), (0.655, 0.136), (0.61, 0.162), (0.56, 0.176), (0.515, 0.182)]
        S, f = tee(t, "#ffb347", prof, grow=0.019, sleeve=0.020, short=0.160, neck=0.974, tip="#ffc46b", trim="#ffffff", stripes=("#ffd27f", 95))
        t.tube(S.path(1.0, 0.0), 0.009, "#ffffff", skirt_w, seg=6, mat="satin", closed=True)
        trousers(t, "#3f8ce8", 0.024, 0.315, "satin", cuff="#ffffff", stripe=SUNNY)
        q, nn = onto(f, 0, 0.80)
        R = face_to(nn)
        t.puffy("round", q + nn * 0.001, 0.056, "#ffffff", "chest", R, 0.06, "satin", n=28)
        t.puffy("oval", q + nn * 0.006, 0.027, CORAL, "chest", R @ rot(rz=90), 0.35, "gloss")
        for s in S2:
            t.puffy("heart", q + R @ V(s * 0.031, 0.020, 0.006), 0.0115, CORAL, "chest", R @ rot(rz=-s * 20), 0.35, "gloss")
            t.ball(q + R @ V(s * 0.009, 0.021, 0.008), 0.0062, "#ffffff", "chest", "gloss", seg=8); t.ball(q + R @ V(s * 0.009, 0.021, 0.0135), 0.003, DARK, "chest", "gloss", seg=6)
            for k in range(3):
                a = R @ V(s * (0.012 + 0.008 * k), -0.013 + 0.003 * k, 0.008); c = R @ V(s * (0.020 + 0.010 * k), -0.027 + 0.005 * k, 0.006)
                t.tube([q + a, q + c], 0.0026, CORAL, "chest", seg=5, mat="gloss")
    return girl("ukuSwim", hair=lambda t, b: (uku_hair(t, b, hat=lambda t: goggles(t))), dress=clothes, shoes=bare_feet("#ffdac4"), skirt=True, legs=True, **UKU)


# ================================================================ shells
def scallop(t, c, r, R=None, cols=("#ff8fbd", "#ffe3ee"), bone=None, mat="pearl", ribs=9, deep=0.45):
    """a fan shell: hinge at -y of R, bulging towards +z"""
    R = np.eye(3, dtype=F) if R is None else R
    nu, nv = ribs * 5, 9
    def fn(u, v):
        a = (u - 0.5) * 2.55
        w = 0.5 + 0.5 * np.cos((u - 0.5) * ribs * TAU)
        rr = v * (1 + 0.055 * w * v) * (1 - 0.16 * (np.abs(u - 0.5) * 2) ** 3)
        z = deep * np.sin(np.clip(v, 0, 1) * math.pi * 0.62 + 0.18) * (1 - 0.45 * (np.abs(u - 0.5) * 2) ** 2) * np.clip(v * 5, 0, 1) + 0.055 * w * v - deep * 0.55 * v ** 3
        return (np.stack([np.sin(a) * rr * 1.05, np.cos(a) * rr * 1.25 - 0.55, z], 1) * r) @ R.T + V(*c)
    def col(u, v, p):
        w = 0.5 + 0.5 * np.cos((u - 0.5) * ribs * TAU)
        k = np.clip(0.55 + 0.45 * np.sin(v * 13) * 0.6 - 0.35 * v + 0.25 * (1 - w), 0, 1)
        return mix(cols[1], cols[0], k) * (0.80 + 0.20 * w)[:, None]
    back = lambda p: V(*c) - (R @ V(0, 0, r)) + 0 * p
    t.grid(fn, nu, nv, col, bone, mat, centre=back)
    t.grid(lambda u, v: fn(u, v) - (R @ V(0, 0, r * 0.05)), nu // 2, 4, lambda u, v, p: mix(cols[1], "#ffffff", 0.4) * np.ones((len(u), 1), dtype=F), bone, mat, centre=lambda p: p + (R @ V(0, 0, r)))
    for s in S2:
        t.ball(V(*c) + R @ (V(s * 0.17, -0.52, 0.04) * r), (0.17 * r, 0.10 * r, 0.09 * r), cols[0], bone, mat, R=R, seg=10)
    return t


def shell(name, cols, r=0.1, ribs=11):
    """lying on the sand, its back up, the fan towards -z"""
    def f():
        t = Toy(name)
        scallop(t, (0, r * 0.08, 0), r, rot(rx=-82), cols, None, "pearl", ribs, 0.5)
        return t.build()
    return f


def conch(name, cols):
    """a spiral shell lying on its side, 0.24 long, the tip to -x"""
    def f():
        t = Toy(name)
        n = 210
        k = np.linspace(0.2, 1, n)
        a = k * TAU * 5.2
        R0 = 0.003 + 0.052 * k ** 1.5
        P = np.stack([-0.13 + 0.175 * k ** 0.85, 0.062 + np.sin(a) * R0 * 0.85, np.cos(a) * R0 * 0.85], 1)
        t.tube(P, 0.004 + 0.036 * k ** 1.35, cols[0], None, seg=12, mat="pearl")
        p = list(t.pieces[-1]); kk = np.repeat(k, len(p[0]) // n)
        p[2] = (mix(cols[1], cols[0], 0.5 + 0.5 * np.sin(kk * 60)) * (0.9 + 0.1 * np.sin(kk * 130))[:, None]).astype(F); t.pieces[-1] = tuple(p)
        for i in range(9):  # little knobs
            j = int(n * (0.62 + 0.042 * i))
            o = unit(P[j] - V(P[j][0], 0.062, 0))
            t.ball(P[j] + o * (0.004 + 0.036 * k[j] ** 1.35), 0.009, cols[1], None, "pearl", seg=8)
        t.ball((0.055, 0.052, 0.035), (0.050, 0.040, 0.026), "#ffd9d0", None, "pearl", R=rot(ry=25), seg=14)
        t.ball(V(0.055, 0.052, 0.035) + rot(ry=25) @ V(0.004, 0, 0.0185), (0.032, 0.024, 0.013), "#f3a9a2", None, "pearl", R=rot(ry=25), seg=16)
        t.ball(P[0], 0.0105, cols[1], None, "pearl", seg=10)
        return t.build()
    return f


def starfish():
    t = Toy("seaStar")
    def f(p):
        a = np.arctan2(p[:, 0], p[:, 2]); q = np.hypot(p[:, 0], p[:, 2])
        k = np.abs(((a / TAU * 5) % 1) - 0.5) * 2  # 1 in the middle of an arm
        R = 0.045 + 0.095 * k ** 2.2
        return np.maximum((q - R) * 0.5, 0) + (p[:, 1] - 0.032 * np.sqrt(np.clip(1 - (q / 0.16) ** 1.3, 0, 1))) * 0.5
    t.shape(lambda p: smax(f(p), 0.0 - p[:, 1], 0.006), "#ff9a4a", vox=0.008, mat="velvet", adapt=0.0, lo=(-0.17, -0.01, -0.17), hi=(0.17, 0.06, 0.17), paint=[("#ffc27a", lambda p: step(0.02, 0.035, p[:, 1]) * 0.8)])
    top = lambda r: 0.032 * math.sqrt(max(0, 1 - (r / 0.16) ** 1.3))
    for i in range(5):
        a = i / 5 * TAU
        for j in range(5):
            r = 0.036 + 0.021 * j
            if i == 0 and j < 2: continue  # the face is here
            t.ball((math.sin(a) * r, top(r) + 0.001, math.cos(a) * r), 0.0072 - 0.0008 * j, "#fff0cf", None, "gloss", seg=7)
    for s in S2:
        t.ball((s * 0.017, 0.033, 0.018), 0.0085, DARK, None, "eye", seg=10); t.ball((s * 0.017 + 0.002, 0.0405, 0.0205), 0.0026, "#ffffff", None, "glow", seg=6)
    t.tube(spline([(-0.014, 0.0275, 0.036), (0, 0.0245, 0.046), (0.014, 0.0275, 0.036)], 7), 0.0026, "#b8442a", None, seg=6)
    return t.build()


def pebble(name, c, c2, sq):
    def f():
        t = Toy(name)
        t.ball((0, sq[1] * 0.8, 0), sq, c, None, "gloss", seg=16)
        p = list(t.pieces[-1]); q = p[0]
        p[2] = mix(c, c2, step(0.2, 0.9, np.sin(q[:, 0] * 90 + q[:, 1] * 160 + 2 * np.sin(q[:, 2] * 50)))).astype(F); t.pieces[-1] = tuple(p)
        return t.build()
    return f


# ================================================================ animals
def crab():
    """friendly, red; faces +z, about 0.62 wide. Bones: body, eye L/R, claw L/R (+ pinch), leg L/R 1..3, mouths smile / open"""
    t = Toy("crab")
    RED, LIGHT, BELLY = "#f2463a", "#ff7a5c", "#ffd2b0"
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.13, 0))}
    shape = lambda p: smin(ell((0, 0.15, 0), (0.165, 0.092, 0.118))(p), ell((0, 0.165, -0.01), (0.12, 0.10, 0.10))(p), 0.05)
    t.shape(shape, RED, "body", vox=0.0095, mat="gloss", adapt=0.0, lo=(-0.19, 0.03, -0.15), hi=(0.19, 0.29, 0.15),
            paint=[(LIGHT, lambda p: 0.8 * step(0.17, 0.25, p[:, 1])), (BELLY, lambda p: step(0.125, 0.09, p[:, 1]))])
    for x, z, r in ((-0.09, -0.04, 0.02), (0.085, -0.05, 0.017), (0.0, -0.075, 0.022), (-0.045, 0.0, 0.012), (0.05, 0.005, 0.013), (0.12, 0.01, 0.011), (-0.125, 0.015, 0.012)):
        p = V(x, 0.4, z)[None]
        for _ in range(60):
            p = p - V(0, 1, 0) * shape(p)[:, None] * 0.8
        n = grad(shape, p)[0]
        t.puffy("round", p[0] - n * 0.001, r, "#ffc59a", "body", face_to(n), 0.18, "gloss")
    # face: rosy cheeks and a big smile
    for s in S2:
        q, n = onto(shape, s * 0.085, 0.142)
        t.puffy("round", q, 0.019, "#ff9d9d", "body", face_to(n), 0.14, "satin")
    on = lambda x, y, k: (lambda q: q[0] + q[1] * k)(onto(shape, x, y))
    b["smile"] = b["laugh"] = ("body", (0, 0.142, 0.11))
    t.tube([on(x, 0.137 + 0.020 * (x / 0.048) ** 2, 0.002) for x in np.linspace(-0.048, 0.048, 13)], 0.0048, "#8c1f22", "smile", seg=7, mat="satin")
    def mouth(u, v):
        out = []
        for a, q in zip(u * TAU, v):
            out.append(on(math.cos(a) * 0.045 * q, 0.150 + min(0.0, math.sin(a)) * 0.036 * q + max(0, math.sin(a)) * 0.004 * q, 0.003))
        return np.array(out)
    t.grid(mouth, 26, 4, "#7d1d2b", "laugh", "satin", closed=True, centre=(0, 0.14, 0))
    t.ball(on(0, 0.1255, 0.002), (0.022, 0.009, 0.005), "#ff8f9a", "laugh", "satin", seg=10)
    for s in S2:
        n = LR[s]
        e = V(s * 0.052, 0.335, 0.055)
        b["eye" + n] = ("body", (s * 0.05, 0.22, 0.04))
        t.tube(spline([(s * 0.046, 0.215, 0.035), (s * 0.053, 0.265, 0.047), e], 8), 0.013, RED, "eye" + n, seg=9, mat="gloss")
        t.ball(e, 0.0415, "#ffffff", "eye" + n, "eye", seg=20)
        g = unit(V(s * -0.10, -0.06, 1))
        G = face_to(g)
        t.ball(e + g * 0.0330, (0.0245, 0.0265, 0.0115), "#33201c", "eye" + n, "eye", R=G, seg=16)
        t.ball(e + G @ V(-0.009, 0.011, 0.0425), (0.0085, 0.0085, 0.004), "#ffffff", "eye" + n, "glow", R=G, seg=8)
        t.ball(e + G @ V(0.009, -0.009, 0.0425), (0.0042, 0.0042, 0.003), "#ffffff", "eye" + n, "glow", R=G, seg=6)
        t.shape(lambda p, e=e: np.maximum(np.maximum(np.linalg.norm(p - e, axis=1) - 0.0455, 0.040 - np.linalg.norm(p - e, axis=1)), (e[1] + 0.017 - p[:, 1]) + 0.25 * (p[:, 2] - e[2])), LIGHT, "eye" + n, vox=0.0055, mat="gloss", adapt=0.0, near=(e, 0.05))
        # claws
        b["claw" + n] = ("body", (s * 0.14, 0.15, 0.05)); b["pinch" + n] = ("claw" + n, (s * 0.262, 0.222, 0.115))
        t.tube(spline([(s * 0.135, 0.145, 0.045), (s * 0.21, 0.135, 0.085), (s * 0.247, 0.19, 0.11)], 10), [0.022] * 3 + [0.024] * 4 + [0.021] * 3, RED, "claw" + n, seg=10, mat="gloss")
        c = V(s * 0.268, 0.255, 0.12)
        t.shape(lambda p, c=c, s=s: smax(ell(c, (0.055, 0.068, 0.036), rot(rz=-s * 12))(p), -ell(c + V(-s * 0.018, 0.062, 0), (0.017, 0.048, 0.06), rot(rz=s * 12))(p), 0.008), RED, "claw" + n, vox=0.0075, mat="gloss", adapt=0.0, near=(c, 0.085), paint=[(LIGHT, lambda p: 0.7 * step(0.26, 0.31, p[:, 1]))])
        t.shape(ell(c + V(-s * 0.044, 0.030, 0.004), (0.0165, 0.040, 0.020), rot(rz=-s * 22)), LIGHT, "pinch" + n, vox=0.0065, mat="gloss", adapt=0.0, near=(c + V(-s * 0.044, 0.030, 0), 0.055))
        for i in range(3):
            z = -0.075 + 0.055 * i
            b[f"leg{n}{i + 1}"] = ("body", (s * 0.12, 0.115, z))
            d = 0.55 * (i - 1.3)
            P = spline([(s * 0.12, 0.118, z), (s * 0.205, 0.175, z + 0.035 * d), (s * 0.262, 0.10, z + 0.07 * d), (s * 0.288, 0.004, z + 0.09 * d)], 14)
            t.tube(P, np.linspace(0.0185, 0.0065, 14), RED, f"leg{n}{i + 1}", seg=8, mat="gloss")
            t.ball(P[-1] + V(0, 0.012, 0), (0.008, 0.016, 0.008), "#a82424", f"leg{n}{i + 1}", "gloss", seg=7)
    return t.build(b)


def gull():
    """a cheeky, round seagull; stands on y 0, faces +z, 0.5 high. Bones: body, neck, head, jaw, legs, `fold` L/R = wings laid on the back,
    `wing`+`tip` L/R = spread out (the page shows one pair or the other)"""
    t = Toy("gull")
    W, G, G2, O = "#ffffff", "#a9b7cc", "#8798b4", "#ffa21f"
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.24, 0)), "head": ("body", (0, 0.335, 0.08)), "jaw": ("head", (0, 0.405, 0.155)), "tail": ("body", (0, 0.25, -0.17))}
    body_ = lambda p: smin(smin(ell((0, 0.235, -0.01), (0.108, 0.098, 0.168), rot(rx=-14))(p), ell((0, 0.255, 0.055), (0.092, 0.09, 0.09))(p), 0.05), cap((0, 0.30, 0.075), (0, 0.375, 0.095), 0.068, 0.06)(p), 0.05)
    t.shape(body_, W, lambda p: {"head": step(0.30, 0.36, p[:, 1]) * step(0.0, 0.05, p[:, 2]), "body": 1 - step(0.30, 0.36, p[:, 1]) * step(0.0, 0.05, p[:, 2])}, vox=0.0095, mat="velvet", adapt=0.0, lo=(-0.14, 0.1, -0.22), hi=(0.14, 0.46, 0.2), paint=[("#dfe6f2", lambda p: step(0.18, 0.14, p[:, 1]) * 0.8)])
    hd = ell((0, 0.418, 0.105), (0.082, 0.078, 0.083))
    t.shape(hd, W, "head", vox=0.0085, mat="velvet", adapt=0.0, near=((0, 0.418, 0.105), 0.1))
    for s in S2:
        n = LR[s]
        q, nn = onto(hd, s * 0.036, 0.437)
        R = face_to(unit(nn * V(0.55, 0.5, 1)))
        t.ball(q - nn * 0.004, (0.0185, 0.0215, 0.010), DARK, "head", "eye", R=R, seg=14)
        t.ball(q + R @ V(-0.005, 0.008, 0.0065), (0.0058, 0.0058, 0.003), "#ffffff", "head", "glow", R=R, seg=8)
        q2, n2 = onto(hd, s * 0.058, 0.404)
        t.puffy("round", q2, 0.014, "#ffb7c2", "head", face_to(n2), 0.12, "satin")
        # orange legs with webbed feet
        x = s * 0.045
        b["leg" + n] = ("body", (x, 0.16, 0.0))
        t.tube(spline([(x, 0.17, 0.0), (x, 0.09, -0.012), (x, 0.003, 0.004)], 8), 0.0095, O, "leg" + n, seg=8, mat="gloss")
        t.puffy([(-0.35, -0.5), (0.35, -0.5), (1.0, 0.75), (0.55, 0.62), (0, 1.0), (-0.55, 0.62), (-1.0, 0.75)], (x, 0.004, 0.022), 0.042, O, "leg" + n, rot(rx=90) @ rot(rz=180) if False else np.stack([V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)], 1), 0.16, "gloss")
        # folded wing
        b["fold" + n] = ("body", (s * 0.09, 0.275, 0.05))
        for i, (dy, dz, L, w, c) in enumerate(((0.0, 0.0, 0.17, 0.062, G), (-0.022, -0.05, 0.165, 0.047, G2), (-0.034, -0.105, 0.15, 0.030, "#3d4660"))):
            t.ball((s * (0.098 - 0.012 * i), 0.262 + dy, -0.035 + dz), (0.018, w, L * 0.62), c, "fold" + n, "satin", R=rot(rx=-15, ry=s * 7), seg=16)
        for i in range(4):
            t.ball((s * 0.074, 0.224 - 0.007 * i, -0.17 - 0.017 * i), (0.008, 0.010, 0.05), "#3d4660" if i % 2 else "#ffffff", "fold" + n, "satin", R=rot(rx=-15), seg=8)
        # spread wing: grey above, white edge, dark tips
        b["wing" + n] = ("body", (s * 0.075, 0.29, 0.03)); b["tip" + n] = ("wing" + n, (s * 0.36, 0.325, 0.045))
        def wing(u, v, s=s):
            x = 0.055 + 0.66 * u
            lead = 0.10 + 0.045 * np.sin(np.clip(u * 1.5, 0, 1) * math.pi) - 0.17 * u ** 2.2
            ch = 0.235 * (1 - 0.35 * u) * np.sqrt(np.clip(1.02 - u ** 4, 0.0, 1)) + 0.014 * np.abs(np.sin(u * 26)) * v
            z = lead - ch * v
            y = 0.29 + 0.045 * np.sin(u * math.pi * 0.75) + 0.030 * np.sin(v * math.pi) * (1 - 0.6 * u) - 0.02 * u
            return np.stack([s * x, y, z], 1)
        ww = lambda p, s=s: {"tip" + LR[s]: step(0.30, 0.42, p[:, 0] * s), "wing" + LR[s]: 1 - step(0.30, 0.42, p[:, 0] * s)}
        def wc(u, v, p):
            c = mix(G, "#ffffff", step(0.62, 0.8, v))
            c = mix_(c, hexc(G2), 0.35 * (0.5 + 0.5 * np.sin(u * 52)) * step(0.3, 0.6, v))
            return mix_(c, hexc("#3d4660"), step(0.80, 0.88, u + 0.05 * v))
        t.grid(wing, 40, 10, wc, ww, "satin", centre=lambda p: p - V(0, 1, 0))
        t.grid(lambda u, v, s=s: wing(u, v, s) - V(0, 1, 0) * (0.010 + 0.022 * np.sin(np.clip(v, 0, 1) * math.pi) * (1 - 0.7 * u))[:, None], 24, 6, lambda u, v, p: mix_(np.tile(hexc("#f6f9ff"), (len(u), 1)), hexc("#59637d"), step(0.82, 0.9, u)), ww, "satin", centre=lambda p: p + V(0, 1, 0))
        t.tube([wing(np.array([k]), np.array([0.0]))[0] - V(0, 0.004, 0) for k in np.linspace(0, 0.98, 16)], np.linspace(0.021, 0.006, 16), "#ffffff", ww, seg=8, mat="satin")
    # beak: the upper half with a little hook, the lower one opens
    up = lambda p: smax(smin(cap((0, 0.412, 0.165), (0, 0.405, 0.245), 0.026, 0.012)(p), ell((0, 0.396, 0.254), (0.009, 0.016, 0.010))(p), 0.012), 0.399 - p[:, 1] - 0.4 * np.maximum(p[:, 2] - 0.238, 0), 0.003)
    t.shape(up, O, "head", vox=0.0055, mat="gloss", adapt=0.0, lo=(-0.04, 0.37, 0.13), hi=(0.04, 0.45, 0.28))
    t.shape(lambda p: smax(cap((0, 0.402, 0.16), (0, 0.396, 0.226), 0.021, 0.010)(p), p[:, 1] - 0.3985, 0.003), "#ff8a1a", "jaw", vox=0.0055, mat="gloss", adapt=0.0, lo=(-0.04, 0.37, 0.13), hi=(0.04, 0.42, 0.25), paint=[("#e2452e", lambda p: step(0.20, 0.215, p[:, 2]) * step(0.392, 0.386, p[:, 1]))])
    for i in range(5):  # tail
        k = (i - 2) / 2
        t.ball((k * 0.05, 0.215, -0.215), (0.021, 0.007, 0.065), W if i % 2 == 0 else "#e3e9f3", "tail", "satin", R=rot(rx=-12, ry=k * -16), seg=10)
    for i in range(3):  # a tuft that stands up
        t.lock([(0.008 * (i - 1), 0.49, 0.10), (0.014 * (i - 1), 0.515, 0.095), (0.022 * (i - 1), 0.53 + 0.008 * (i == 1), 0.07)], 0.008, "#ffffff", "head", out=lambda q: V(0, 0, 1) + 0 * q, mat="velvet")
    return t.build(b)


def mix_(a, b, k):
    return a + (b - a) * np.asarray(k, dtype=F)[:, None]


# ================================================================ sand
def grain(p):
    """cheap random speckles, the same everywhere"""
    h = np.sin(p[:, 0] * 912.7 + p[:, 1] * 431.3 + p[:, 2] * 769.1) * 43758.5
    return h - np.floor(h)


def lumpy(p, k=1.0):
    return k * (0.0035 * np.sin(p[:, 0] * 41 + 2 * np.sin(p[:, 2] * 23)) * np.sin(p[:, 1] * 37 + p[:, 2] * 31) + 0.002 * np.sin(p[:, 0] * 97 + p[:, 1] * 83) * np.sin(p[:, 2] * 89))


def sandy(t, f, lo, hi, vox=0.016, wet=None, layers=0.0, lump=1.0):
    """a thing of sand: speckled, a little lumpy. wet = height below which it is dark and damp"""
    paint = [(SAND2, lambda p: 0.75 * step(0.45, 1.0, grain(p))), (SAND3, lambda p: 0.7 * step(0.75, 1.0, grain(p * 1.7 + 3)))]
    if layers:
        paint.append((SAND2, lambda p: 0.55 * step(0.2, 0.9, np.sin(p[:, 1] / layers * TAU + 0.8 * np.sin(p[:, 0] * 9)))))
    if wet:
        paint.append((WET, lambda p: 0.85 * step(wet + 0.05, wet - 0.05, p[:, 1] + 0.02 * np.sin(p[:, 0] * 19 + p[:, 2] * 13))))
    return t.shape(lambda p: f(p) + lumpy(p, lump), SAND, vox=vox, mat="velvet", adapt=0.0, lo=lo, hi=hi, paint=paint)


def crenels(t, r, y, n, size=(0.042, 0.045, 0.03), c=(0, 0)):
    for i in range(n):
        a = (i + 0.5) / n * TAU
        bx(t, (c[0] + math.sin(a) * r, y + size[1] * 0.9, c[1] + math.cos(a) * r), size, "#f3d59c" if i % 2 else SAND, 0.012, "velvet", rot(ry=math.degrees(a)), low=SAND2)


def slit(t, a, r, y, w=0.028, h=0.055):
    """a dark window on a round tower"""
    A = [(-w, -h), (w, -h), (w, h * 0.4), (w * 0.7, h * 0.85), (0, h), (-w * 0.7, h * 0.85), (-w, h * 0.4)]
    R = rot(ry=math.degrees(a))
    P = np.array(A, dtype=F)
    relief(t, P * 1.32, V(math.sin(a) * r, y, math.cos(a) * r), 1.0, SAND3, R, 0.010, "velvet")
    relief(t, P, V(math.sin(a) * (r + 0.012), y, math.cos(a) * (r + 0.012)), 1.0, "#8d6236", R, 0.0, "velvet")


def sand_tower(name, cone=False, seed=0):
    """a corner tower from a bucket: radius 0.17, 0.62 high (with a cone 0.80)"""
    def f():
        t = Toy(name)
        g = lambda p: smin(cyl((0, 0.27, 0), 0.185, 0.30, 0.02, top=0.142)(p), cyl((0, 0.565, 0), 0.158, 0.028, 0.012, top=0.166)(p), 0.01)
        sandy(t, lambda p: smin(g(p), ell((0, 0.0, 0), (0.235, 0.045, 0.235))(p), 0.03), (-0.26, 0, -0.26), (0.26, 0.62, 0.26), 0.0165, 0.06, 0.12)
        if cone:
            sandy(t, lambda p: cap((0, 0.60, 0), (0.008, 0.80, 0), 0.128, 0.020)(p) + 0.010 * np.sin(p[:, 1] * 95 + np.arctan2(p[:, 0], p[:, 2]) * 2), (-0.16, 0.56, -0.16), (0.16, 0.84, 0.16), 0.013)
            scallop(t, (0, 0.50, 0.150), 0.042, rot(rz=0, rx=-6), ("#ff8fbd", "#ffe3ee"), None, "pearl", 7, 0.4)
        else:
            crenels(t, 0.135, 0.59, 7)
        for a in (0.0, 1.9, -1.9):
            slit(t, a + 0.25 * seed, 0.158, 0.36, 0.026, 0.05)
        for i in range(12):  # little pebbles round the top edge
            a = i / 12 * TAU
            t.ball((math.sin(a) * 0.168, 0.548, math.cos(a) * 0.168), 0.011, ("#ffffff", "#9fd3e8", "#ffc1a8")[i % 3], None, "gloss", seg=7)
        return t.build()
    return f


def sand_keep():
    """the tallest tower: three steps, 1.22 high; the flag's pole goes in at y 1.20"""
    t = Toy("sandKeep")
    g = lambda p: smin(smin(cyl((0, 0.28, 0), 0.30, 0.30, 0.02, top=0.255)(p), cyl((0, 0.70, 0), 0.215, 0.20, 0.018, top=0.18)(p), 0.02), cyl((0, 1.0, 0), 0.142, 0.14, 0.014, top=0.122)(p), 0.02)
    sandy(t, lambda p: smin(g(p), ell((0, 0, 0), (0.36, 0.06, 0.36))(p), 0.04), (-0.38, 0, -0.38), (0.38, 1.17, 0.38), 0.0195, 0.07, 0.13)
    crenels(t, 0.232, 0.565, 11); crenels(t, 0.160, 0.885, 8)
    sandy(t, lambda p: cap((0, 1.13, 0), (0, 1.235, 0), 0.115, 0.022)(p) + 0.008 * np.sin(p[:, 1] * 100 + np.arctan2(p[:, 0], p[:, 2])), (-0.14, 1.08, -0.14), (0.14, 1.27, 0.14), 0.0125)
    slit(t, 0, 0.274, 0.36, 0.045, 0.085); slit(t, 1.2, 0.274, 0.38, 0.03, 0.055); slit(t, -1.2, 0.274, 0.38, 0.03, 0.055)
    slit(t, 0.45, 0.196, 0.74, 0.027, 0.05); slit(t, -0.45, 0.196, 0.74, 0.027, 0.05); slit(t, 0, 0.128, 1.0, 0.024, 0.045); slit(t, 2.2, 0.196, 0.74, 0.027, 0.05)
    scallop(t, (0, 0.565, 0.262), 0.062, rot(rx=-4), ("#ff8fbd", "#ffe3ee"), None, "pearl", 9, 0.4)
    for i in range(18):
        a = i / 18 * TAU
        t.ball((math.sin(a) * 0.206, 0.645, math.cos(a) * 0.206), 0.012, ("#ffffff", "#9fd3e8", "#ffc1a8")[i % 3], None, "gloss", seg=7)
    return t.build()


W0, D0 = 0.68, 0.50  # half size of the walls (middle line)


def sand_wall():
    """four walls 0.34 high with an arched gate in front; the corner towers stand at (+-0.68, +-0.50)"""
    t = Toy("sandWall")
    walls = [box((0, 0.17, -D0), (W0, 0.17, 0.062), 0.016), box((-W0, 0.17, 0), (0.062, 0.17, D0), 0.016), box((W0, 0.17, 0), (0.062, 0.17, D0), 0.016), box((0, 0.17, D0), (W0, 0.17, 0.062), 0.016), box((0, 0.24, D0 + 0.02), (0.20, 0.24, 0.085), 0.02)]
    gate = lambda p: np.where(p[:, 1] < 0.16, np.abs(p[:, 0]) - 0.092, np.hypot(p[:, 0], p[:, 1] - 0.16) - 0.092)
    def g(p):
        d = walls[0](p)
        for w in walls[1:]:
            d = smin(d, w(p), 0.012)
        return smax(d, -np.maximum(gate(p), 0.34 - p[:, 2]), 0.012)
    sandy(t, g, (-0.8, 0, -0.62), (0.8, 0.5, 0.64), 0.019, 0.05, 0.115)
    for k in (-1, 1):
        for i in range(7):
            x = -0.48 + 0.16 * i
            if k < 0 or abs(x) > 0.22:
                bx(t, (x, 0.37, k * D0), (0.042, 0.038, 0.036), SAND, 0.01, "velvet", low=SAND2)
        for i in range(4):
            bx(t, (k * W0, 0.37, -0.27 + 0.18 * i), (0.036, 0.038, 0.042), SAND, 0.01, "velvet", low=SAND2)
    for x in (-0.15, -0.05, 0.05, 0.15):
        bx(t, (x, 0.51, D0 + 0.02), (0.030, 0.034, 0.05), SAND, 0.01, "velvet", low=SAND2)
    # the gate: little sticks, a drawbridge of driftwood, shells on the walls
    for i in range(5):
        t.tube([(-0.07 + 0.035 * i, 0.0, D0 - 0.05), (-0.07 + 0.035 * i, 0.235 - 0.016 * (i - 2) ** 2, D0 - 0.05)], 0.010, "#9a6a3e", None, seg=6)
    for i in range(6):
        t.tube([(-0.115 + 0.004 * (i % 2), 0.048, D0 + 0.12 + 0.05 * i), (0.115 - 0.005 * (i % 3), 0.048, D0 + 0.12 + 0.05 * i + 0.006 * (i % 2))], 0.019, "#b98552" if i % 2 else "#a06f40", None, seg=7)
    for i, (x, c) in enumerate(((-0.44, "#fff1dc"), (-0.30, "#ffb9a0"), (0.31, "#c9b3f2"), (0.45, "#fff1dc"))):
        scallop(t, (x, 0.17, D0 + 0.062), 0.045, None, (c, "#ffffff"), None, "pearl", 7, 0.35)
    scallop(t, (0, 0.36, D0 + 0.107), 0.062, None, ("#ff8fbd", "#ffe3ee"), None, "pearl", 9, 0.4)
    return t.build()


def sand_ring(k, x0, z0, n=96):
    a = np.arange(n) / n * TAU
    e = 0.62
    return np.stack([np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e * x0, np.full(n, k), np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e * z0], 1).astype(F)


def sand_moat():
    """the ground under the castle and the bank round the moat (its water is a prop of its own)"""
    t = Toy("sandMoat")
    sq = lambda p, x, z: (np.power(np.power(np.abs(p[:, 0]) / x, 3.2) + np.power(np.abs(p[:, 2]) / z, 3.2) + 1e-9, 1 / 3.2) - 1) * min(x, z) * 0.9
    bank = lambda p: np.hypot(sq(p, 1.34, 1.12), (p[:, 1] + 0.01) * 0.9) - 0.095 - 0.018 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 11) * np.sin(p[:, 0] * 7)
    plate = lambda p: smax(sq(p, 0.96, 0.74), p[:, 1] - 0.045, 0.05)
    sandy(t, lambda p: smax(np.minimum(bank(p), plate(p)), -0.01 - p[:, 1], 0.002), (-1.52, -0.01, -1.32), (1.52, 0.14, 1.32), 0.026, 0.02)
    rnd = np.random.default_rng(4)
    for i, q in enumerate(sand_ring(0.075, 1.34, 1.12, 34)):  # pebbles on the bank
        t.ball(q + V(rnd.uniform(-0.03, 0.03), 0.004, rnd.uniform(-0.03, 0.03)), (0.030 + 0.012 * rnd.random(), 0.020, 0.026), ("#ffffff", "#9fd3e8", "#ffc1a8", "#cdb6f2", "#d9d2c6")[i % 5], None, "gloss", seg=9)
    return t.build()


def moat_water():
    t = Toy("moatWater")
    O, I = sand_ring(0.024, 1.30, 1.08), sand_ring(0.024, 0.93, 0.71)
    it = lambda A, u: np.stack([np.interp((u % 1) * 96, np.arange(97), np.append(A[:, i], A[0, i])) for i in (0, 1, 2)], 1)
    t.grid(lambda u, v: it(O, u) * (1 - v)[:, None] + it(I, u) * v[:, None] + V(0, 1, 0) * (0.006 * np.sin(u * TAU * 14) * np.sin(v * math.pi))[:, None], 96, 5, lambda u, v, p: mix("#4cc3ee", "#c4f2ff", np.abs(v * 2 - 1) ** 3 * 0.8 + 0.2 * (np.sin(u * TAU * 22 + v * 5) > 0.7)), None, "gloss", closed=True, centre=lambda p: p - V(0, 1, 0))
    return t.build()


def sand_flag():
    """a stick with a pink pennant, 0.42 high"""
    t = Toy("sandFlag")
    t.tube([(0, -0.08, 0), (0, 0.42, 0)], 0.0105, "#b98552", None, seg=7)
    t.ball((0, 0.43, 0), 0.02, GOLD, None, "metal", seg=10)
    fl = lambda u, v: np.stack([0.008 + 0.30 * u, 0.325 + (v - 0.5) * 0.17 * (1 - u), 0.022 * np.sin(u * 8) * u], 1)
    t.grid(fl, 18, 4, lambda u, v, p: mix("#ff4f9a", "#ffa3cb", 0.5 + 0.5 * np.sin(u * 8)), None, "satin", centre=lambda p: p - V(0, 0, 1))
    for s in S2:
        t.puffy("star", (0.075, 0.325, 0.012 * s + 0.003), 0.030, SUNNY, None, rot(ry=0 if s > 0 else 180), 0.15, "satin")
    return t.build()


def sand_slump():
    """what the wave leaves of the castle: soft wet heaps"""
    t = Toy("sandSlump")
    def g(p):
        q = p.copy()
        q[:, 1] = q[:, 1] + 0.022 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 13 + p[:, 1] * 9)  # runnels
        d = ell((0, 0, 0), (1.04, 0.15, 0.80))(q)
        for c, r in (((0.02, 0.10, 0.0), (0.36, 0.40, 0.33)), ((-0.66, 0.05, 0.44), (0.25, 0.24, 0.22)), ((0.68, 0.05, 0.42), (0.27, 0.19, 0.23)), ((-0.64, 0.05, -0.46), (0.24, 0.30, 0.22)), ((0.66, 0.05, -0.44), (0.23, 0.33, 0.22)), ((0.0, 0.03, 0.52), (0.62, 0.12, 0.13)), ((0.12, 0.35, 0.0), (0.16, 0.20, 0.15))):
            d = smin(d, ell(c, r)(q), 0.11)
        return smax(d, -0.01 - p[:, 1], 0.004)
    sandy(t, g, (-1.12, -0.01, -0.9), (1.12, 0.62, 0.9), 0.026, 0.13, lump=1.6)
    scallop(t, (0.20, 0.30, 0.28), 0.062, rot(rx=-48, rz=25), ("#ff8fbd", "#ffe3ee"), None, "pearl", 9, 0.4)
    scallop(t, (-0.42, 0.135, 0.60), 0.045, rot(rx=-60, rz=-40), ("#fff1dc", "#ffffff"), None, "pearl", 7, 0.4)
    for x, z in ((-0.25, 0.66), (0.5, 0.62), (0.84, 0.1), (-0.8, 0.1)):
        t.ball((x, 0.115, z), (0.032, 0.02, 0.026), "#9fd3e8", None, "gloss", seg=9)
    return t.build()


def sand_blanket():
    """sand heaped over somebody lying along x (head at x -0.55, feet at +0.75), decorated with shells"""
    t = Toy("sandBlanket")
    def g(p):
        d = ell((0.16, 0.02, 0.0), (0.86, 0.30, 0.46))(p)
        d = smin(d, ell((-0.32, 0.03, 0), (0.42, 0.27, 0.50))(p), 0.10)
        d = smin(d, ell((0.86, 0.03, 0), (0.28, 0.30, 0.30))(p), 0.08)
        d = smin(d, ell((0.2, 0, 0), (1.35, 0.07, 0.72))(p), 0.12)
        return smax(d, -0.01 - p[:, 1], 0.004)
    sandy(t, g, (-1.25, -0.01, -0.78), (1.65, 0.40, 0.78), 0.026, None, lump=1.7)
    top = lambda x, z: F_.onto_top(g, x, z, 0.8)
    for i in range(5):  # buttons of shells, a belt of pebbles
        q, n = top(-0.36 + 0.17 * i, 0.03 * math.sin(i * 2))
        scallop(t, q + n * 0.006, 0.048, face_to(n, (-1, 0, 0)), (("#ff8fbd", "#ffe3ee"), ("#fff1dc", "#ffffff"), ("#ffb9a0", "#fff1e8"))[i % 3], None, "pearl", 7, 0.4)
    for i in range(13):
        q, n = top(0.50, -0.34 + 0.057 * i)
        t.ball(q, (0.024, 0.017, 0.022), ("#9fd3e8", "#ffffff", "#cdb6f2")[i % 3], None, "gloss", R=face_to(n) @ rot(rx=90), seg=8)
    return t.build()


def sand_pie():
    """turned out of the bucket, 0.17 high"""
    t = Toy("sandPie")
    sandy(t, lambda p: smin(cyl((0, 0.08, 0), 0.125 + 0.006 * 0, 0.088, 0.014, top=0.095)(p) + 0.005 * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 9), ell((0, 0, 0), (0.17, 0.03, 0.17))(p), 0.02), (-0.18, 0, -0.18), (0.18, 0.19, 0.18), 0.0125, 0.03, 0.09)
    t.puffy("star", (0, 0.168, 0), 0.045, SAND3, None, rot(rx=-90), 0.25, "velvet")
    return t.build()


def sand_heap(name, w=0.5, h=0.16):
    def f():
        t = Toy(name)
        sandy(t, lambda p: smax(smin(ell((0, -0.01, 0), (w, h, w * 0.75))(p), ell((w * 0.35, 0, 0.1), (w * 0.6, h * 0.7, w * 0.5))(p), 0.08), -0.01 - p[:, 1], 0.003), (-w * 1.2, -0.01, -w), (w * 1.2, h * 1.3, w), 0.022)
        return t.build()
    return f


# ================================================================ things to take along
def spade(name, blade, stick="#ffd447"):
    """0.55 long: the grip at the top (y 0.55), the blade's tip at y 0; the hand holds it at y 0.40"""
    def f():
        t = Toy(name)
        def bl(u, v):
            x = (u - 0.5) * 2
            w = 0.082 * (1 - 0.55 * np.clip(v - 0.62, 0, 1) ** 1.6 * 2.6 * 0.6)
            y = 0.20 - 0.20 * v * (1 - 0.18 * x * x * step(0.6, 1, v))
            return np.stack([x * w, y, 0.030 * (x * x) - 0.018 * np.cos(v * 1.6)], 1)
        t.grid(bl, 14, 12, lambda u, v, p: mix(blade, "#ffffff", 0.22 * np.exp(-(((u - 0.3) / 0.12) ** 2))), None, "gloss", centre=lambda p: p - V(0, 0, 1))
        t.grid(lambda u, v: bl(u, v) - V(0, 0, 0.010), 14, 12, blade, None, "gloss", centre=lambda p: p + V(0, 0, 1))
        E = [bl(np.array([a]), np.array([b]))[0] - V(0, 0, 0.005) for a, b in [(0, k) for k in np.linspace(0, 1, 8)] + [(k, 1) for k in np.linspace(0.12, 0.88, 7)] + [(1, k) for k in np.linspace(1, 0, 8)]]
        t.tube(E, 0.0085, blade, None, seg=7, mat="gloss")
        t.tube([(0, 0.10, -0.022), (0, 0.18, -0.018), (0, 0.24, -0.006), (0, 0.45, 0)], [0.012, 0.018, 0.0155, 0.0145], stick, None, seg=10, mat="gloss")
        a = np.arange(28) / 28 * TAU
        t.tube(np.stack([np.sin(a) * 0.055, 0.497 + np.cos(a) * 0.045 - 0.008 * np.cos(a * 2), 0 * a], 1), 0.0145, blade, None, seg=9, mat="gloss", closed=True)
        t.puffy("star", (0, 0.115, 0.002), 0.026, "#ffffff", None, None, 0.2, "gloss")
        return t.build()
    return f


def bucket(name, color, deco, sand=False):
    """0.26 high, the handle up to 0.40; stands on y 0"""
    def f():
        t = Toy(name)
        lathe(t, [(0.0, 0.0), (0.092, 0.0), (0.098, 0.010), (0.128, 0.235), (0.140, 0.243), (0.140, 0.262), (0.126, 0.262), (0.120, 0.235), (0.092, 0.02), (0.0, 0.015)], color, seg=28, mat="gloss")
        lathe(t, [(0.1105, 0.085), (0.1135, 0.09), (0.1165, 0.105), (0.1155, 0.112)], "#ffffff", seg=28, mat="gloss"); lathe(t, [(0.121, 0.18), (0.1245, 0.185), (0.1262, 0.198), (0.1245, 0.205)], "#ffffff", seg=28, mat="gloss")
        for i in range(5):
            a = i / 5 * TAU
            q = V(math.sin(a) * 0.122, 0.147, math.cos(a) * 0.122)
            t.puffy(deco[0], q, 0.028, deco[1], None, face_to(unit(V(math.sin(a), -0.13, math.cos(a)))), 0.25, "gloss")
        P = spline([(-0.137, 0.235, 0), (-0.125, 0.33, -0.02), (0, 0.40, -0.03), (0.125, 0.33, -0.02), (0.137, 0.235, 0)], 24)
        t.tube(P, 0.0072, "#ffffff", None, seg=7, mat="gloss"); t.tube(P[9:15], 0.0155, SUNNY, None, seg=9, mat="gloss")
        for s in S2:
            t.ball((s * 0.139, 0.236, 0), 0.0165, SUNNY, None, "gloss", seg=10)
        if sand:
            sandy(t, lambda p: smax(ell((0, 0.225, 0), (0.125, 0.082, 0.125))(p), 0.20 - p[:, 1], 0.004), (-0.13, 0.19, -0.13), (0.13, 0.32, 0.13), 0.013)
        return t.build()
    return f


def swim_ring():
    """a big inflatable ring standing... lying flat: middle at y 0, inner radius 0.25, outer 0.55; pink and white with stars, two handles"""
    t = Toy("swimRing")
    Rm, r = 0.40, 0.150
    def fn(u, v):
        a, b_ = u * TAU, v * TAU
        rr = r * (1 + 0.035 * np.abs(np.cos(a * 6)) ** 0.5 - 0.02)
        return np.stack([np.sin(a) * (Rm + rr * np.cos(b_)), rr * 0.92 * np.sin(b_), np.cos(a) * (Rm + rr * np.cos(b_))], 1)
    def col(u, v, p):
        k = np.floor(u * 12 + 0.5) % 2
        c = np.where((k == 0)[:, None], hexc("#ff6fa8"), hexc("#ffffff"))
        return c * (0.93 + 0.07 * np.abs(np.cos(u * TAU * 6)))[:, None]
    t.grid(fn, 144, 20, col, None, "gloss", closed=True, centre=lambda p: unit(p * V(1, 0, 1)) * Rm)
    for i in range(12):
        a = i / 12 * TAU
        q = V(math.sin(a) * (Rm + 0.01), r * 0.925, math.cos(a) * (Rm + 0.01))
        t.puffy("star" if i % 2 else "heart", q, 0.060, SUNNY if i % 2 == 0 else "#a86cf2", None, face_to(V(0, 1, 0), (math.sin(a), 0, math.cos(a))), 0.09, "gloss")
        q = V(math.sin(a) * (Rm + r * 0.80), r * 0.50, math.cos(a) * (Rm + r * 0.80))
        t.puffy("round", q, 0.026, "#5fc8f0" if i % 2 else "#ffffff", None, face_to(V(math.sin(a), 0.62, math.cos(a))), 0.1, "gloss")
    for s in S2:  # handles
        P = [V(s * (Rm + 0.105 + 0.05 * math.sin(k * math.pi)), 0.090 + 0.028 * math.sin(k * math.pi), -0.13 + 0.26 * k) for k in np.linspace(0, 1, 10)]
        t.tube(P, 0.0145, "#a86cf2", None, seg=8, mat="gloss")
        for q in (P[0], P[-1]):
            t.ball(q, (0.030, 0.018, 0.034), "#a86cf2", None, "gloss", R=rot(rz=-s * 40), seg=10)
    t.tube([(0.10, 0.0, Rm - r * 0.95), (0.10, 0.0, Rm - r * 1.22)], 0.018, "#5fc8f0", None, seg=8, mat="gloss")
    return t.build()


def towel(name, cols):
    """1.05 x 1.9 lying on the sand (long along z), soft folds, fringes"""
    def f():
        t = Toy(name)
        h = lambda x, z: 0.020 + 0.010 * np.sin(x * 6 + z * 2.4) * np.sin(z * 4.4 - x) + 0.010 * np.exp(-((z - 0.35 - 0.2 * x) / 0.05) ** 2)
        def fn(u, v):
            x, z = (u - 0.5) * 1.05, (v - 0.5) * 1.9
            return np.stack([x, h(x, z), z], 1)
        def col(u, v, p):
            k = np.floor(v * 19).astype(int) % 6
            C = np.array([hexc(cols[i]) for i in (0, 1, 0, 2, 0, 1)])
            return C[k] * (0.94 + 0.06 * (grain(p)))[:, None]
        t.grid(fn, 26, 114, col, None, "velvet", centre=lambda p: p - V(0, 1, 0))
        for s in S2:
            for i in range(26):
                x = (i / 25 - 0.5) * 1.03
                t.tube([(x, h(x, s * 0.95), s * 0.945), (x + 0.004 * math.sin(i * 5), 0.012, s * 0.985), (x + 0.012 * math.sin(i * 7), 0.008, s * 1.02)], 0.0075, cols[1] if i % 2 else cols[0], None, seg=4, mat="velvet")
        return t.build()
    return f


def towel_roll(name, cols):
    """rolled up, lying along x, 0.42 long, radius 0.075; its middle at y 0.075"""
    def f():
        t = Toy(name)
        C = np.array([hexc(c) for c in cols])
        lathe(t, [(0.0, -0.205), (0.055, -0.21), (0.075, -0.195), (0.078, 0), (0.075, 0.195), (0.055, 0.21), (0.0, 0.205)], cols[0], (0, 0.075, 0), 24, "velvet", smooth=30, R=rot(rz=90))
        p = list(t.pieces[-1]); k = np.floor((p[0][:, 0] + 0.21) / 0.42 * 9).astype(int) % len(cols)
        p[2] = C[k].astype(F); t.pieces[-1] = tuple(p)
        for s in S2:
            a = np.linspace(0.3, TAU * 2.6, 46)
            P = np.stack([np.full(46, s * 0.209), 0.075 + np.sin(a) * a / a[-1] * 0.058, np.cos(a) * a / a[-1] * 0.058], 1)
            t.tube(P, 0.0065, cols[1], None, seg=5, mat="velvet")
        for x in (-0.09, 0.09):
            a = np.arange(26) / 26 * TAU
            t.tube(np.stack([np.full(26, x), 0.075 + np.sin(a) * 0.081, np.cos(a) * 0.081], 1), 0.0085, SUNNY, None, seg=6, mat="satin", closed=True)
        return t.build()
    return f


def beach_bag():
    """a big straw bag, 0.62 wide, 0.42 high, handles up to 0.72, open at the top (things stand in it at y 0.25)"""
    t = Toy("beachBag")
    A = lambda a, k: (0.24 + 0.075 * k + 0.012 * np.sin(k * math.pi), 0.135 + 0.04 * k)
    def fn(u, v):
        a = u * TAU
        x, z = A(a, v)
        w = 0.004 * np.sin(u * TAU * 40 + np.floor(v * 14) * math.pi)
        return np.stack([np.sin(a) * (x + w), 0.42 * v, np.cos(a) * (z + w)], 1)
    def col(u, v, p):
        c = mix("#d9a95c", "#f6d999", 0.5 + 0.5 * np.sin(v * 14 * TAU))
        z = (np.abs(((u * 18) % 1) - 0.5) * 2 - (np.abs(v - 0.55) / 0.13)) > 0
        c = np.where((z & (np.abs(v - 0.55) < 0.13))[:, None], hexc("#ff7fb4"), c)
        c = np.where((np.abs(np.abs(v - 0.55) - 0.165) < 0.018)[:, None], hexc("#35bdb0"), c)
        return c * (0.90 + 0.10 * np.sign(np.sin(u * TAU * 40 + np.floor(v * 14) * math.pi)))[:, None]
    t.grid(fn, 160, 42, col, None, "satin", closed=True, centre=lambda p: p * V(0, 1, 0))
    slab(t, ring_path(0.245, 0.14, 32)[:, :2], 0.02, "#d9a95c", (0, 0.012, 0), rot(rx=90), "satin")
    slab(t, ring_path(0.288, 0.158, 32)[:, :2], 0.01, "#8a5a2c", (0, 0.24, 0), rot(rx=90), "satin")
    a = np.arange(60) / 60 * TAU
    t.tube(np.stack([np.sin(a) * 0.318, np.full(60, 0.42), np.cos(a) * 0.178], 1), 0.0155, "#ff7fb4", None, seg=8, mat="satin", closed=True)
    for s in S2:
        t.tube(spline([(-0.15, 0.34, s * 0.167), (-0.14, 0.52, s * 0.165), (0, 0.72, s * 0.10), (0.14, 0.52, s * 0.165), (0.15, 0.34, s * 0.167)], 26), 0.0165, "#b5713a", None, seg=8, mat="satin")
        for x in (-0.15, 0.15):
            t.ball((x, 0.345, s * 0.174), 0.022, GOLD, None, "metal", seg=10)
    q = V(0.0, 0.40, 0.19)
    t.puffy("flower", q, 0.055, "#ffffff", None, None, 0.25, "satin"); t.ball(q + V(0, 0, 0.014), 0.016, SUNNY, None, "gloss", seg=10)
    for i, c in enumerate(("#ff7fb4", "#35bdb0", "#ffd447")):  # a tassel
        t.tube([q + V(0.03 * (i - 1), -0.03, 0.01), q + V(0.04 * (i - 1), -0.15, 0.006)], 0.011, c, None, seg=6, r1=0.016, mat="velvet")
    return t.build()


def suncream():
    """a yellow bottle, 0.26 high; the cap is up. The hand holds it at y 0.10"""
    t = Toy("suncream")
    sq = (1, 0.62)
    lathe(t, [(0, 0), (0.052, 0.0), (0.060, 0.010), (0.062, 0.10), (0.058, 0.155), (0.036, 0.185), (0.024, 0.19)], "#ffc933", seg=26, mat="gloss", sq=sq)
    lathe(t, [(0.024, 0.188), (0.031, 0.192), (0.031, 0.238), (0.022, 0.250), (0, 0.252)], "#ff8a3d", seg=20, mat="gloss")
    for s in S2:
        R = rot(ry=0 if s > 0 else 180)
        relief(t, "round", (0, 0.09, 0.0375 * s), 0.040, "#ffffff", R, 0.002, "gloss")
        t.puffy("round", (0, 0.09, 0.0385 * s), 0.018, "#ff8a3d", None, R, 0.2, "gloss")
        for i in range(8):
            a = i / 8 * TAU
            t.puffy("oval", V(0, 0.09, 0.0385 * s) + R @ V(math.sin(a) * 0.027, math.cos(a) * 0.027, 0), 0.0065, "#ff8a3d", None, R @ rot(rz=-math.degrees(a)), 0.2, "gloss", n=8)
    lathe(t, [(0.0605, 0.020), (0.0628, 0.022), (0.0630, 0.034), (0.0612, 0.036)], "#ff8a3d", seg=26, mat="gloss", sq=sq); lathe(t, [(0.0615, 0.143), (0.0620, 0.145), (0.0600, 0.156), (0.0585, 0.157)], "#ff8a3d", seg=26, mat="gloss", sq=sq)
    return t.build()


def cream_dab():
    """a blob of sun cream for the tip of a nose, about 0.05 wide, sticking out to +z"""
    t = Toy("creamDab")
    t.shape(lambda p: smin(ell((0, 0, 0), (0.024, 0.021, 0.013))(p), cap((0.002, 0.004, 0.008), (0.006, 0.013, 0.024), 0.010, 0.002)(p), 0.012), "#ffffff", vox=0.0035, mat="gloss", adapt=0.0, near=((0, 0, 0.005), 0.034))
    return t.build()


def ball():
    """beach ball, radius 0.24, its middle at y 0.24"""
    t = Toy("beachBall")
    r = 0.24
    C = ("#ff5f8f", "#ffffff", "#ffd447", "#ffffff", "#41b8e8", "#ffffff")
    fn = lambda u, v: np.stack([np.sin(u * TAU) * np.sin(v * math.pi), np.cos(v * math.pi), np.cos(u * TAU) * np.sin(v * math.pi)], 1) * r + V(0, r, 0)
    CC = np.array([hexc(c) for c in C])
    t.grid(fn, 48, 18, lambda u, v, p: CC[np.floor((u % 1) * 6 + 0.01).astype(int) % 6], None, "gloss", closed=True, centre=(0, r, 0))
    for y in (0, 2 * r):
        t.ball((0, y, 0), (0.05, 0.008, 0.05), "#a86cf2", None, "gloss", seg=14)
    t.pieces = [((p - V(0, r, 0)) @ rot(rx=28, rz=22).T + V(0, r, 0), f, c, w, m, n @ rot(rx=28, rz=22).T, uv) for p, f, c, w, m, n, uv in t.pieces]
    return t.build()


# ================================================================ big things
def sunshade(name, c1, c2):
    """2.5 high, the roof 1.45 in radius from y 1.95 to 2.45, scalloped with fringes; its pole stands on the origin"""
    def f():
        t = Toy(name)
        n = 8
        R0 = 1.45
        def roof(u, v, k=0.0):
            a = u * TAU
            w = np.abs(np.sin(a * n / 2))  # 0 at the ribs, 1 between them
            r = R0 * v * (1 - 0.05 * w * v ** 2)
            y = 2.46 - 0.44 * v ** 1.75 - 0.045 * w * v ** 2 - k
            return np.stack([np.sin(a) * r, y, np.cos(a) * r], 1)
        CC = np.array([hexc(c1), hexc(c2)])
        cols = lambda u, v, p: CC[np.floor((u % 1) * n + 1e-4).astype(int) % 2] * (0.88 + 0.12 * np.abs(np.sin(u * TAU * n / 2)))[:, None]
        t.grid(roof, 128, 14, cols, None, "satin", closed=True, centre=(0, 1.0, 0))
        t.grid(lambda u, v: roof(u, v, 0.012), 64, 8, lambda u, v, p: cols(u, v, p) * 0.80, None, "satin", closed=True, centre=lambda p: p + V(0, 3, 0))
        def val(u, v):  # the valance
            q = roof(u, np.ones(len(u)))
            w = np.abs(np.sin(u * TAU * n * 1.5))
            return q - V(0, 1, 0) * (v * (0.10 + 0.075 * w ** 0.7))[:, None] + q * V(1, 0, 1) * (0.012 * np.sin(v * 3))[:, None]
        t.grid(val, 192, 3, lambda u, v, p: mix_(cols(u, v, p), hexc("#ffffff"), 0.0 * v), None, "satin", closed=True, centre=lambda p: p * V(0, 1, 0))
        u = np.arange(192) / 192
        t.tube(val(u, np.ones(192)), 0.012, SUNNY, None, seg=5, mat="satin", closed=True)
        t.tube(roof(u, np.ones(192)), 0.013, SUNNY, None, seg=5, mat="satin", closed=True)
        for i in range(n):  # ribs and tassels
            a = i / n
            P = roof(np.full(9, a), np.linspace(0.04, 1, 9), 0.03)
            t.tube(P, 0.011, "#e9d8b8", None, seg=6)
            q = roof(np.array([a]), np.array([1.0]))[0] - V(0, 0.11, 0)
            t.ball(q, 0.030, SUNNY, None, "gloss", seg=10); t.tube([q - V(0, 0.02, 0), q - V(0, 0.12, 0)], 0.014, c1, None, seg=7, r1=0.030, mat="velvet")
        t.tube([(0, y, 0) for y in np.linspace(-0.1, 2.5, 6)], 0.033, "#fff6e4", None, seg=14, mat="gloss")
        a = np.linspace(0, TAU * 5, 90)
        t.tube(np.stack([np.sin(a) * 0.035, 0.35 + a / a[-1] * 1.35, np.cos(a) * 0.035], 1), 0.0105, c1, None, seg=5, mat="satin")
        t.ball((0, 2.54, 0), 0.055, SUNNY, None, "gloss", seg=16); t.ball((0, 1.93, 0), 0.05, "#e9d8b8", None, "gloss", seg=12)
        sandy(t, lambda p: smax(ell((0, 0, 0), (0.24, 0.12, 0.22))(p), -0.01 - p[:, 1], 0.003), (-0.27, -0.01, -0.25), (0.27, 0.14, 0.25), 0.022)
        return t.build()
    return f


def deck_chair():
    """a striped deck chair looking to +z, 0.75 wide, the back up to 1.15"""
    t = Toy("deckChair")
    WD, WD2 = "#d99b5a", "#b9793f"
    line = lambda pts, r=0.022, c=WD: t.tube(np.array(pts, dtype=F), r, c, None, seg=8)
    for s in S2:
        x = s * 0.35
        line([(x, 0.03, 0.62), (x, 1.12, -0.52)]); line([(x * 0.92, 0.03, -0.55), (x * 0.92, 0.52, 0.45)], c=WD2); line([(x * 1.05, 0.62, -0.30), (x * 1.05, 0.58, 0.28)], 0.02); line([(x * 1.05, 0.58, 0.20), (x * 0.92, 0.30, 0.02)], 0.016, WD2)
        bx(t, (x * 1.05, 0.625, 0.0), (0.040, 0.013, 0.30), WD, 0.01, "gloss", rot(rx=4))
    for y, z, w in ((1.12, -0.52, 0.38), (0.05, 0.60, 0.38), (0.50, 0.42, 0.35), (0.05, -0.53, 0.35)):
        line([(-w, y, z), (w, y, z)], 0.021)
    P = spline([(0, 1.13, -0.50), (0, 0.88, -0.34), (0, 0.55, -0.18), (0, 0.35, 0.02), (0, 0.38, 0.25), (0, 0.51, 0.43)], 26)
    CC = np.array([hexc(c) for c in ("#41b8e8", "#ffffff", "#ffd447", "#ffffff")])
    cl = lambda u, v: np.stack([(u - 0.5) * 0.60, 0 * u, 0 * u], 1) + along(P, v) + V(0, -1, 0) * (0.02 * np.cos((u - 0.5) * math.pi) * np.sin(v * math.pi))[:, None]
    cc = lambda u, v, p: CC[np.minimum(np.floor(u * 9).astype(int), 8) % 4]
    t.grid(cl, 36, 24, cc, None, "satin", centre=lambda p: p - V(0, 1, 1)); t.grid(lambda u, v: cl(u, v) - V(0, 0.01, 0.008), 18, 12, lambda u, v, p: cc(u, v, p) * 0.85, None, "satin", centre=lambda p: p + V(0, 1, 1))
    t.ball((0, 1.0, -0.38), (0.21, 0.075, 0.05), "#ff7fb4", None, "velvet", R=rot(rx=-32), seg=18)
    return t.build()


def kiosk():
    """the beach kiosk: 3.0 wide, 1.5 deep, stands on z 0 with its counter to +z (counter top y 0.92, its edge z 0.98), roof up to 3.0, a big ice cream on top"""
    t = Toy("beachKiosk")
    CR, PK, TQ = "#fff6e4", "#ff7fb4", "#52cabd"
    for i in range(15):  # planks in front, below the counter
        x = -1.4 + 0.2 * i
        bx(t, (x, 0.44, 0.62), (0.097, 0.44, 0.03), CR if i % 2 else "#bff0e8", 0.012, "skin")
    for s in S2:
        for i in range(7):
            bx(t, (s * 1.47, 1.2, -0.6 + 0.2 * i), (0.03, 1.2, 0.097), CR if i % 2 else "#bff0e8", 0.012, "skin")
        bx(t, (s * 1.42, 1.2, 0.60), (0.075, 1.2, 0.075), "#ffffff", 0.02, "gloss")
    bx(t, (0, 1.2, -0.72), (1.45, 1.2, 0.03), "#ffe6f0", 0.012, "skin")
    bx(t, (0, 0.05, 0.0), (1.56, 0.05, 0.80), "#c98a4a", 0.02, "skin"); bx(t, (0, 2.38, 0.0), (1.52, 0.05, 0.75), "#ffffff", 0.02, "gloss")
    bx(t, (0, 0.92, 0.72), (1.55, 0.035, 0.27), "#e5a765", 0.018, "gloss"); bx(t, (0, 0.865, 0.95), (1.50, 0.02, 0.03), PK, 0.01, "gloss")
    # shelves behind, with bottles and cones
    for y in (1.35, 1.80):
        bx(t, (0, y, -0.60), (1.25, 0.02, 0.10), "#e5a765", 0.01, "gloss")
        for i in range(12):
            x = -1.12 + 0.205 * i
            c = ("#ff8f7a", "#ffd447", "#7fd46a", "#c78bff", "#5fc8f0", "#ff7fb4")[(i + int(y * 10)) % 6]
            if (i + int(y * 10)) % 3:
                lathe(t, [(0.0, 0), (0.045, 0.0), (0.05, 0.01), (0.05, 0.13), (0.02, 0.19), (0.02, 0.235), (0, 0.24)], c, (x, y + 0.02, -0.60), 12, "gloss")
            else:
                lathe(t, [(0.0, 0), (0.05, 0.0), (0.075, 0.09), (0.08, 0.10)], "#ffffff", (x, y + 0.02, -0.60), 14, "gloss"); t.ball((x, y + 0.14, -0.60), (0.075, 0.06, 0.075), c, None, "velvet", seg=12)
    # glass case with tubs of ice cream
    bx(t, (0.55, 1.00, 0.55), (0.62, 0.05, 0.20), "#ffffff", 0.015, "gloss")
    for i, c in enumerate(("#ff9cc8", "#fff0c8", "#8a5230", "#a4ecc8", "#ffd08a")):
        x = 0.07 + 0.24 * i
        bx(t, (x, 1.05, 0.55), (0.105, 0.045, 0.16), "#d5e4f0", 0.012, "metal")
        t.shape(lambda p, x=x: smin(ell((x, 1.095, 0.55), (0.095, 0.045, 0.15))(p), ell((x + 0.02, 1.125, 0.50), (0.06, 0.045, 0.07))(p), 0.03) + 0.006 * np.sin(p[:, 0] * 70 + p[:, 2] * 40), c, vox=0.017, mat="velvet", near=((x, 1.10, 0.55), 0.19))
    # awning: striped, scalloped
    CC = np.array([hexc(PK), hexc("#ffffff")])
    n = 14
    aw = lambda u, v: np.stack([(u - 0.5) * 3.25, 2.36 - 0.42 * v - 0.05 * np.sin(v * math.pi) * 0, 0.66 + 0.78 * v], 1)
    stripe = lambda u, v, p: CC[np.minimum(np.floor(u * n).astype(int), n - 1) % 2] * (0.92 + 0.08 * np.abs(np.sin(u * n * math.pi)))[:, None]
    t.grid(aw, n * 6, 5, stripe, None, "satin", centre=lambda p: p - V(0, 1, 0)); t.grid(lambda u, v: aw(u, v) - V(0, 0.014, 0), n * 2, 2, lambda u, v, p: stripe(u, v, p) * 0.8, None, "satin", centre=lambda p: p + V(0, 1, 0))
    va = lambda u, v: aw(u, np.ones(len(u))) - V(0, 1, 0) * (v * (0.09 + 0.10 * np.sqrt(np.clip(np.sin((u * n % 1) * math.pi), 0, 1))))[:, None] + V(0, 0, 1) * (0.01 * v)[:, None]
    t.grid(va, n * 10, 3, stripe, None, "satin", centre=lambda p: p - V(0, 0, 1))
    k = np.linspace(0, 1, n * 10 + 1)
    t.tube(va(k, np.ones(len(k))), 0.012, SUNNY, None, seg=5, mat="satin"); t.tube(aw(np.linspace(0, 1, 4), np.ones(4)), 0.018, "#ffffff", None, seg=8, mat="gloss")
    for s in S2:
        t.tube([(s * 1.55, 1.94, 1.42), (s * 1.46, 1.55, 0.62)], 0.016, "#ffffff", None, seg=7, mat="gloss")
    # the sign: a board with cones, and the giant ice cream on the roof
    bx(t, (0, 2.62, 0.62), (0.95, 0.20, 0.035), TQ, 0.03, "gloss"); bx(t, (0, 2.62, 0.655), (0.88, 0.145, 0.012), "#ffffff", 0.01, "gloss")
    icon = lambda x, y, z, s, c: (lathe(t, [(0.004, 0), (0.05, 0.13), (0.055, 0.14), (0, 0.14)], "#f0b766", (x, y, z), 14, "satin", sq=(1, 0.5)), t.ball((x, y + 0.17, z), (0.06, 0.055, 0.032), c, None, "gloss", seg=14)) if s else None
    for i, c in enumerate(("#ff9cc8", "#ffd447", "#a4ecc8", "#8a5230", "#c78bff", "#ff8f7a", "#ff9cc8")):
        icon(-0.72 + 0.24 * i, 2.50, 0.685, 1, c)
    i0 = len(t.pieces)
    ic = Toy("x")
    lathe(ic, [(0.004, 0), (0.05, 0.01), (0.26, 0.62), (0.275, 0.65), (0.24, 0.66), (0, 0.62)], "#f0b766", seg=26, mat="satin")
    for s in S2:
        for i in range(9):
            kk = np.linspace(0.05, 0.98, 16); a = i / 9 * TAU + s * kk * 2.3; r = 0.03 + 0.232 * kk
            ic.tube(np.stack([np.sin(a) * r, 0.62 * kk, np.cos(a) * r], 1), 0.010, "#c98238", None, seg=4, caps=False)
    for y, r, c in ((0.78, 0.30, "#ff9cc8"), (1.10, 0.255, "#fff0c8"), (1.36, 0.20, "#a4ecc8")):
        ic.shape(lambda p, y=y, r=r: smin(np.linalg.norm(p - V(0, y, 0), axis=1) - r + 0.008 * np.sin(p[:, 0] * 34) * np.sin(p[:, 2] * 31 + p[:, 1] * 20), torus((0, y - r * 0.55, 0), r * 0.86, 0.05)(p) + 0.012 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9), 0.05), c, vox=0.034, mat="velvet", near=((0, y, 0), r * 1.35))
    ic.ball((0, 1.60, 0), 0.075, "#e0283f", None, "gloss", seg=16)
    t.pieces += ic.pieces
    turn(t, i0, rot(rz=-8), (-0.95, 2.42, 0.1), (0.72, 0.72, 0.72))
    # bunting and a flower box
    for i in range(13):
        x = -1.35 + 0.225 * i
        y = 2.16 - 0.08 * math.sin((i % 6.5) / 6.5 * math.pi)
    for s in S2:
        bx(t, (s * 1.12, 0.60, 0.70), (0.26, 0.075, 0.07), "#ffffff", 0.02, "gloss")
        for i in range(7):
            q = V(s * 1.12 - 0.21 + 0.07 * i, 0.71 + 0.02 * (i % 2), 0.72 + 0.02 * (i % 3))
            t.puffy("flower", q, 0.045, ("#ff7fb4", "#ffd447", "#ffffff")[i % 3], None, rot(rx=-30), 0.25, "satin"); t.ball(q + V(0, 0.006, 0.012), 0.011, "#ffb02e", None, "gloss", seg=8)
            t.puffy("leaf", q + V(0.03, -0.03, 0), 0.04, "#6fbf73", None, rot(rz=60 * (i % 3 - 1)), 0.2, "satin", n=10)
    t.puffy("heart", (0, 0.50, 0.655), 0.13, PK, None, None, 0.16, "gloss")
    return t.build()


def rock():
    """a big smooth stone, about 1.1 x 0.55 x 0.7, hollow under its front left corner (the crab lives there)"""
    t = Toy("beachRock")
    g = lambda p: smax(smin(smin(ell((0, 0.12, 0), (0.56, 0.44, 0.40), rot(rz=7))(p), ell((-0.34, 0.08, 0.06), (0.36, 0.30, 0.32))(p), 0.12), ell((0.40, 0.05, 0.14), (0.28, 0.22, 0.26))(p), 0.08) + 0.012 * np.sin(p[:, 0] * 9 + 2 * np.sin(p[:, 2] * 7)) * np.sin(p[:, 1] * 11), -0.02 - p[:, 1], 0.004)
    hole = ell((-0.22, 0.0, 0.36), (0.25, 0.17, 0.26))
    t.shape(lambda p: smax(g(p), -hole(p), 0.03), "#b3a9b8", vox=0.021, mat="skin", adapt=0.0, lo=(-0.8, -0.02, -0.5), hi=(0.8, 0.64, 0.5),
            paint=[("#d8cfd8", lambda p: 0.75 * step(0.3, 0.55, p[:, 1])), ("#8f8597", lambda p: 0.8 * step(0.12, 0.0, p[:, 1])), ("#5a4a52", lambda p: step(0.03, 0.0, hole(p))), ("#cfc6d2", lambda p: 0.5 * step(0.8, 1.0, grain(p)))])
    rnd = np.random.default_rng(5)
    for i in range(40):  # soft green moss, tiny barnacles
        a, r = rnd.uniform(0, TAU), rnd.uniform(0, 1) ** 0.5
        x, z = 0.1 + math.cos(a) * r * 0.34, -0.05 + math.sin(a) * r * 0.24
        q, n = F_.onto_top(g, x, z, 0.9)
        t.ball(q, (0.040, 0.016, 0.036), ("#8fcf6a", "#a8dd80", "#7fbf5c")[i % 3], None, "velvet", R=face_to(n) @ rot(rx=90), seg=8)
    for x, y in ((0.42, 0.14), (0.50, 0.12), (0.38, 0.08), (0.46, 0.06), (0.10, 0.10), (0.17, 0.07)):
        q, n = onto(g, x, y)
        t.puffy("round", q, 0.024, "#fff1dc", None, face_to(n), 0.7, "skin", n=8)
    return t.build()


def dune_grass(name, seed, h=0.55, n=26):
    def f():
        t = Toy(name)
        rnd = np.random.default_rng(seed)
        for i in range(n):
            a = rnd.uniform(0, TAU); r = rnd.uniform(0, 0.10); H = h * rnd.uniform(0.6, 1.1); b_ = rnd.uniform(0.12, 0.42) * H
            d = V(math.cos(a), 0, math.sin(a))
            P = np.array([d * r, d * (r + b_ * 0.15) + V(0, H * 0.5, 0), d * (r + b_ * 0.55) + V(0, H * 0.86, 0), d * (r + b_ * 1.15) + V(0, H * 0.94, 0)], dtype=F)
            side = V(-d[2], 0, d[0])
            c0, c1 = hexc("#8fae5a"), hexc("#d6d98a")
            w = (0.010, 0.0115, 0.007, 0.001)
            pts = np.concatenate([[p - side * k, p + side * k] for p, k in zip(P, w)])
            nn = unit(d * -0.4 + V(0, 1, 0.3))
            t._put(pts, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(3)], np.repeat(np.array([c0 * 0.8, mix(c0, c1, 0.4), mix(c0, c1, 0.8), c1]), 2, 0), None, "satin", np.tile(nn, (8, 1)))
        return t.build()
    return f


def sailboat():
    """2.6 long, the mast up to 3.3; floats with y 0 at the waterline, sails towards +x"""
    t = Toy("sailboat")
    def hull(u, v):
        a = (v - 0.5) * math.pi
        x = (u - 0.5) * 2.6
        w = 0.46 * np.clip(1 - np.clip((u - 0.45) / 0.55, 0, 1) ** 2.2, 0, 1) * np.clip(0.62 + u, 0, 1)
        return np.stack([x + 0.10 * (np.cos(a) - 0.0) * -np.sign(u - 0.5) * 0, 0.36 + 0.10 * np.clip(u - 0.5, 0, 1) - np.cos(a) * 0.56 * (0.55 + 0.45 * w / 0.46), np.sin(a) * w], 1)
    t.grid(hull, 30, 14, lambda u, v, p: np.where((p[:, 1] > 0.24)[:, None], hexc("#ffffff"), np.where((p[:, 1] > 0.16)[:, None], hexc(SUNNY), hexc("#ff5f8f"))), None, "gloss", centre=lambda p: p * V(1, 0, 0) + V(0, 0.5, 0))
    t.grid(lambda u, v: hull(u, np.where(v > 0.5, 1.0, 0.0)) * V(1, 1, 0) + hull(u, np.ones(len(u))) * V(0, 0, 1) * (v * 2 - 1)[:, None] - V(0, 0.05, 0), 24, 2, "#e5a765", None, "skin", centre=lambda p: p - V(0, 1, 0))
    t.tube([(0.15, 0.2, 0), (0.15, 3.25, 0)], 0.035, "#e5a765", None, seg=8); t.tube([(0.15, 0.72, 0), (-1.2, 0.66, 0)], 0.026, "#e5a765", None, seg=8)
    CC = np.array([hexc("#ff7fb4"), hexc("#ffffff")])
    main = lambda u, v: np.stack([0.10 - 1.25 * u * (1 - v), 0.78 + 2.35 * v, 0.20 * np.sin(u * math.pi) * (1 - v) + 0.02], 1)
    jib = lambda u, v: np.stack([0.24 + 1.0 * u * (1 - v), 0.62 + 2.1 * v, 0.16 * np.sin(u * math.pi) * (1 - v) + 0.02], 1)
    for k in S2:
        t.grid(lambda u, v, k=k: main(u, v) + V(0, 0, 0.006 * k), 12, 24, lambda u, v, p: CC[(np.floor(v * 7 + 1e-4).astype(int)) % 2], None, "satin", centre=lambda p, k=k: p - V(0, 0, k))
        t.grid(lambda u, v, k=k: jib(u, v) + V(0, 0, 0.006 * k), 10, 16, "#ffe27a", None, "satin", centre=lambda p, k=k: p - V(0, 0, k))
    fl = lambda u, v: np.stack([0.15 - 0.34 * u, 3.17 + (v - 0.5) * 0.2 * (1 - 0.9 * u), 0.03 * np.sin(u * 7)], 1)
    t.grid(fl, 8, 2, "#8a45e6", None, "satin", centre=lambda p: p - V(0, 0, 1)); t.ball((0.15, 3.28, 0), 0.05, GOLD, None, "metal", seg=10)
    return t.build()


def lighthouse():
    """6.4 high, red and white, on a small rock"""
    t = Toy("lighthouse")
    wide = lambda y: float(np.interp(y, [0, 1.0, 2.2, 3.4, 4.4], [0.95, 0.80, 0.68, 0.60, 0.55]))
    Y = np.linspace(0, 4.4, 7)
    for i in range(6):  # every stripe a piece of its own: clean edges
        lathe(t, [(wide(y), float(y)) for y in np.linspace(Y[i], Y[i + 1], 3)], "#ffffff" if i % 2 == 0 else "#f0506a", seg=28, mat="gloss")
    lathe(t, [(0.55, 4.38), (0.78, 4.42), (0.78, 4.52), (0.0, 4.54)], "#5b4a8a", seg=26, mat="gloss")
    for i in range(14):
        a = i / 14 * TAU
        t.tube([(math.sin(a) * 0.72, 4.5, math.cos(a) * 0.72), (math.sin(a) * 0.72, 4.85, math.cos(a) * 0.72)], 0.018, "#ffffff", None, seg=5, mat="gloss")
    t.tube(ring_path(0.72, 0.72, 30, (0, 4.85, 0), "zx"), 0.024, "#ffffff", None, seg=6, mat="gloss", closed=True)
    lathe(t, [(0.42, 4.52), (0.42, 5.3), (0.0, 5.3)], "#ffe88a", seg=18, mat="glow")
    for i in range(8):
        a = i / 8 * TAU
        t.tube([(math.sin(a) * 0.43, 4.52, math.cos(a) * 0.43), (math.sin(a) * 0.43, 5.32, math.cos(a) * 0.43)], 0.022, "#ffffff", None, seg=5, mat="gloss")
    lathe(t, [(0.62, 5.28), (0.60, 5.36), (0.30, 5.72), (0.06, 6.0), (0, 6.02)], "#f0506a", seg=24, mat="gloss"); t.ball((0, 6.1, 0), 0.10, GOLD, None, "metal", seg=14)
    for y, a in ((1.3, 0.2), (2.6, -0.2), (3.7, 0.2)):
        r = np.interp(y, [0, 1, 2.2, 3.4, 4.4], [0.95, 0.80, 0.68, 0.60, 0.55])
        t.puffy("round", (math.sin(a) * r, y, math.cos(a) * r), 0.16, "#7ec8f5", None, rot(ry=math.degrees(a)), 0.1, "gloss"); t.tube(np.stack([math.sin(a) * r + np.cos(np.arange(20) / 20 * TAU) * 0.16, y + np.sin(np.arange(20) / 20 * TAU) * 0.16, np.full(20, math.cos(a) * r + 0.02)], 1), 0.03, "#ffffff", None, seg=6, mat="gloss", closed=True)
    A = [(-0.24, 0), (0.24, 0), (0.24, 0.5), (0.15, 0.68), (0, 0.75), (-0.15, 0.68), (-0.24, 0.5)]
    slab(t, A, 0.08, "#5b4a8a", (0, 0.02, 0.92), None, "gloss", 0.02, (0, 0.35))
    t.shape(lambda p: smax(smin(ell((0, -0.1, 0), (1.7, 0.5, 1.4))(p), ell((0.8, 0, 0.6), (0.8, 0.4, 0.6))(p), 0.2) + 0.05 * np.sin(p[:, 0] * 4 + 1) * np.sin(p[:, 2] * 5), -0.5 - p[:, 1], 0.01), "#a99fb0", vox=0.075, mat="skin", adapt=0.2, lo=(-2, -0.55, -1.8), hi=(2, 0.7, 1.8), paint=[("#d8cfd8", lambda p: step(0.1, 0.4, p[:, 1]) * 0.7)])
    return t.build()


def buoy():
    t = Toy("buoy")
    lathe(t, [(0.0, -0.2), (0.25, -0.15), (0.34, 0.05), (0.30, 0.2), (0.272, 0.27)], "#ff6f3d", seg=20, mat="gloss")
    lathe(t, [(0.272, 0.27), (0.21, 0.41)], "#ffffff", seg=20, mat="gloss")
    lathe(t, [(0.21, 0.41), (0.12, 0.62), (0.05, 0.70), (0.0, 0.7)], "#ff6f3d", seg=20, mat="gloss")
    t.ball((0, 0.76, 0), 0.07, "#ffe88a", None, "glow", seg=12)
    return t.build()


CAST = {"fridaSwim": frida_swim, "emaSwim": ema_swim, "isaSwim": isa_swim, "ukuSwim": uku_swim, "crab": crab, "gull": gull}
CROWNS = {}
PROPS = {
    "shellPink": shell("shellPink", ("#ff6fa8", "#ffe0ec"), 0.11, 11), "shellCream": shell("shellCream", ("#f3d2ac", "#fffaf0"), 0.075, 7), "shellPeach": shell("shellPeach", ("#ffa07f", "#ffeadd"), 0.07, 7), "shellLilac": shell("shellLilac", ("#a98be0", "#f1e8ff"), 0.07, 7),
    "seaConch": conch("seaConch", ("#fff0dc", "#e5a06a")), "seaStar": starfish,
    "pebbleGrey": pebble("pebbleGrey", "#a9b3c4", "#d5dbe6", (0.055, 0.030, 0.042)), "pebbleRose": pebble("pebbleRose", "#e9a99c", "#f6d3c8", (0.046, 0.026, 0.038)), "pebbleWhite": pebble("pebbleWhite", "#fbf6ec", "#e2dccf", (0.040, 0.025, 0.046)), "pebbleBlue": pebble("pebbleBlue", "#7fa9c4", "#b9d6e6", (0.036, 0.022, 0.030)),
    "sandTower": sand_tower("sandTower"), "sandTowerCone": sand_tower("sandTowerCone", True, 1), "sandKeep": sand_keep, "sandWall": sand_wall, "sandMoat": sand_moat, "moatWater": moat_water, "sandFlag": sand_flag, "sandSlump": sand_slump,
    "sandBlanket": sand_blanket, "sandPie": sand_pie, "sandHeap": sand_heap("sandHeap"), 
    "spadePink": spade("spadePink", "#ff5f8f"), "spadeBlue": spade("spadeBlue", "#3f9cf0", "#ff8a3d"), "bucketPink": bucket("bucketPink", "#ff7fb4", ("star", SUNNY)), "bucketBlue": bucket("bucketBlue", "#3f9cf0", ("star", "#ffffff"), True),
    "swimRing": swim_ring, "towelPink": towel("towelPink", ("#ff9cc6", "#ffffff", SUNNY)), "towelBlue": towel("towelBlue", ("#6cc4f2", "#ffffff", "#ffb347")), "towelRollPink": towel_roll("towelRollPink", ("#ff9cc6", "#ffffff", SUNNY)), "towelRollBlue": towel_roll("towelRollBlue", ("#6cc4f2", "#ffffff", "#ffb347")),
    "beachBag": beach_bag, "suncream": suncream, "creamDab": cream_dab, "beachBall": ball, "beachShade": sunshade("beachShade", "#ff6f9f", "#fff6ee"), "beachShadeBlue": sunshade("beachShadeBlue", "#4fb4ea", "#fff3c8"), "deckChair": deck_chair, "beachKiosk": kiosk, "beachRock": rock,
    "duneGrass": dune_grass("duneGrass", 2), "sailboat": sailboat, "lighthouse": lighthouse, "buoy": buoy,
}
