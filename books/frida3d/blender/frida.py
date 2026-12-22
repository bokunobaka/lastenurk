"""Frida: long brown hair, pink bodice, purple skirt, gold trim, a gold crown with three big jewels."""
from girl import *

PINK, LILAC, PURPLE, YELLOW = "#ff7fb4", "#b98bff", "#8a45e6", "#ffcf3d"
H, H2, HSHINE = "#6f4226", "#9a6238", "#d89b62"
J = ("#ff3f96", "#8b35ff", "#ffb800")


def hair(t, b, night=False, hat=None):
    night = night or bool(hat)
    hair_cap(t, H, front=1.535, dark="#3f2414")
    b |= {"hairB1": ("head", (0, 1.14, -0.27)), "hairB2": ("hairB1", (0, 0.92, -0.29)), "hairB3": ("hairB2", (0, 0.72, -0.28)),
          "hairL1": ("head", (0.29, 1.12, 0.03)), "hairL2": ("hairL1", (0.28, 0.93, 0.04)), "hairR1": ("head", (-0.29, 1.12, 0.03)), "hairR2": ("hairR1", (-0.28, 0.93, 0.04))}
    back = hair_w(["hairB1", "hairB2", "hairB3"], [1.12, 0.92, 0.73])
    rnd = np.random.default_rng(2)
    # long waves down the back, two layers
    for layer, (n, spread, w, low, rad) in enumerate([(14, 100, 0.047, 0.62, 1.0), (19, 114, 0.034, 0.67, 1.07)]):
        for i in range(n):
            k = (i / (n - 1)) * 2 - 1
            az = 180 + k * spread
            top = scalp(az, 62, 1.0 - 0.09 * abs(k) ** 3)
            mid = scalp(az, 8, 1.03 * rad)
            d = V(math.sin(math.radians(az)), 0, math.cos(math.radians(az)))
            wave = lambda y: V(math.cos(math.radians(az)), 0, -math.sin(math.radians(az))) * 0.03 * math.sin(y * 17 + i * 0.35 + layer * 1.6)
            e = low + 0.09 * abs(k) ** 2 + rnd.uniform(-0.03, 0.03)
            pts = [top, scalp(az, 35, 1.02 * rad), mid]
            for y in np.linspace(1.12, e, 10):
                g = 0.325 - 0.03 * float(step(1.1, 0.85, y))
                pts.append(V(d[0] * g * 1.02, y, d[2] * g * 0.98 - 0.015) * V(1 - 0.16 * (1.12 - y), 1, 1) + wave(y) * float(step(1.12, 0.95, y)))
            t.lock(pts, w * rnd.uniform(0.9, 1.1), H if (i + layer) % 3 else "#7d4b2b", back, tip=H2, shine=HSHINE, thick=0.42)
    # hair parted in the middle, swept over the forehead to the ears
    for s in S2:
        side = hair_w([f"hair{LR[s]}1", f"hair{LR[s]}2"], [1.13, 0.94])
        for j in range(8):
            k = j / 7
            el, az1, w = 82 - 40 * k, 26 + 24 * k, 0.034 - 0.006 * k
            p = [scalp(s * 2.5, el, 0.93 + 0.045 * k), scalp(s * az1 * 0.62, el - 9 - 3 * k, 0.985 + 0.06 * min(1, k * 1.6) + 0.012 * (j % 2)), scalp(s * (az1 + 18), 36 - 11 * k, 1.06 + 0.014 * (j % 2)), scalp(s * 76, 16 - 20 * k, 1.065 + 0.014 * (j % 2)), scalp(s * 92, -4 - 26 * k, 1.05)]
            t.lock(p, w, (H, "#7d4b2b", "#64391f")[j % 3], "head", tip=H, shine=HSHINE, thick=0.42)
        # locks in front of the ears, over the shoulders
        for j, (x, z, e, w) in enumerate([(0.318, 0.075, 0.70, 0.030), (0.325, 0.02, 0.64, 0.036), (0.30, 0.115, 0.80, 0.019), (0.335, 0.05, 0.67, 0.022), (0.31, 0.095, 0.75, 0.016)]):
            p = [scalp(s * (70 - 6 * j), 60, 0.90), scalp(s * (74 - 6 * j), 32, 1.05), scalp(s * (80 - 6 * j), 4, 1.06)] + [V(s * (x - 0.10 * (1.15 - y) + 0.017 * math.sin(y * 17 + j) * float(step(1.15, 1.0, y))), y, z + 0.07 * (1.15 - y) + 0.018 * math.cos(y * 17 + j)) for y in np.linspace(1.15, e, 9)]
            t.lock(p, w, H if j else "#7d4b2b", side, out=lambda q, s=s: q * V(1, 0, 1) * V(1, 0, 1) - V(0, 0, -0.1), tip=H2, shine=HSHINE)
        if hat:
            continue
        # thin plaits from the temples round to the back
        t.braid([scalp(s * a, e, k) for a, e, k in ((34, 50, 1.0), (52, 40, 1.1), (80, 30, 1.13), (110, 20, 1.13), (145, 12, 1.13), (172, 8, 1.13))], 0.024, "#7d4b2b", "head", tip=H)
        for a, e, c in ((74, 32, "#ff9ccb"), (98, 24, "#ffe27a"), (124, 16.5, "#d6b8ff")):  # tiny flowers in the plaits
            if night:
                break
            q = scalp(s * a, e, 1.21)
            R = face_to(q - HEAD)
            t.puffy("flower", q, 0.024, c, "head", R, 0.22, "satin", n=20)
            t.ball(q + R @ V(0, 0, 0.006), 0.006, PEARL, "head", "pearl", seg=6)
    if hat:
        hat(t)
    q = scalp(180, 4, 1.17)
    if not night:
        t.bow(q, 0.105, PINK, "head", face_to(V(0, 0.1, -1)), tails=1.5, edge=YELLOW, knot="gem:" + J[1])


NECK = lambda u: 0.868 - 0.018 * np.exp(-((np.minimum(u, 1 - u)) / 0.035) ** 2) + 0.012 * np.exp(-((np.minimum(u, 1 - u) - 0.09) / 0.05) ** 2) + 0.03 * step(0.3, 0.5, np.minimum(u, 1 - u))
SKIRT = [(0.668, 0.092), (0.655, 0.125), (0.60, 0.215), (0.51, 0.30), (0.42, 0.365), (0.33, 0.41), (0.262, 0.432)]


def dress_pieces(t, w=skirt_w):
    S = Skirt(SKIRT, folds=12, amp=0.016)
    # petticoat: a tulle frill and lace that peep out under the hem
    under = Skirt([(y, r - 0.02) for y, r in SKIRT], folds=12, amp=0.012)
    t.ruffle(under.path(0.84), lambda p: p * V(1, 0, 1) * 0.9 + V(0, -1, 0), 0.09, "#fff0fb", skirt_w, waves=44, amp=0.011, mat="tulle", nv=2, per=4)
    # purple satin with gold stars
    S.cloth(t, PURPLE, tip=LILAC, nv=14, deep=0.55)
    S.cloth(t, "#5a2aa8", v0=0.3, lift=-0.007, nv=4)
    row = [(0.60, 12, 0.013, 0.0), (0.72, 12, 0.019, 0.5), (0.845, 12, 0.014, 0.0)]
    for v, n, r, o in row:
        for i in range(n):
            q, R = S.spot((i + o) / n, v, 0.003)
            t.puffy("star", q, r, GOLD, skirt_w, R @ rot(rz=(i * 37) % 40 - 20), 0.32, "metal")
    for i in range(24):  # small pearls between the stars
        q, R = S.spot((i + 0.5) / 24, 0.66 + 0.12 * (i % 2), 0.002)
        t.ball(q, 0.0048, PEARL, skirt_w, "pearl", seg=6)
    # the hem: a gold band between two rows of beads, lace below
    S.cloth(t, YELLOW, v0=0.915, v1=0.985, lift=0.004, mat="glitter", nv=2, deep=0.75)
    for v in (0.912, 0.988):
        t.tube(S.path(v, 0.005), 0.0042, GOLD, skirt_w, seg=6, mat="metal", closed=True)
    t.beads(S.path(0.95, 0.007, 240), 0.0062, 0.0245, PEARL, skirt_w, closed=True, seg=7)
    t.lace(S.path(0.985, 0.0, 240), lambda p: p * V(1, 0, 1) * 0.6 + V(0, -1, 0), 0.052, "#ffffff", skirt_w, repeat=60)
    # pink overskirt caught up into eight swags, each held by a rose
    n = 8
    edge = lambda u: 0.42 + 0.17 * np.abs(np.sin(u * TAU * n / 2)) ** 0.75
    S2_ = Skirt([(y, r + 0.012) for y, r in SKIRT], folds=24, amp=0.006)
    def swag(u, v, p):
        k = np.abs(np.sin(u * TAU * n / 2))
        folds = 0.5 + 0.5 * np.cos((v / np.maximum(edge(u), 0.1)) * 15 * k + 1.5)
        return mix(PINK, "#ffb6d6", step(0.05, 0.5, v)) * (0.72 + 0.28 * folds)[:, None]
    fn = lambda u, v: S2_.at(u, edge(u) * v, 0.010 * np.sin(v * math.pi) * np.abs(np.sin(u * TAU * n / 2)) + 0.005 * np.cos(v * 15 * np.abs(np.sin(u * TAU * n / 2))) * v)
    t.grid(fn, 192, 22, swag, skirt_w, "satin", closed=True, centre=lambda p: p * V(0, 1, 0))
    rim = S2_.path(edge, 0.004, 256)
    t.lace(rim, lambda p: p * V(1, 0, 1) * 0.35 + V(0, -1, 0), 0.03, "#fff6d8", skirt_w, repeat=72)
    t.beads(rim, 0.0052, 0.0135, GOLD, skirt_w, "metal", closed=True, seg=6)
    for i in range(n):
        q, R = S2_.spot(i / n, 0.43, 0.012)
        if i == 0:
            t.jewel(q, 0.026, J[0], skirt_w, R, "heart", beaded=True)
        else:
            t.rose(q, 0.029, "#ff5c9f" if i % 2 else YELLOW, skirt_w, R, tip="#ffc4dd" if i % 2 else "#fff0a8", leaves="#7bc47a")


def top_pieces(t):
    bodice(t, PINK, NECK, paint=[("#ffa9cd", lambda p: step(0.74, 0.86, p[:, 1]) * 0.8)])
    # a panel in front with crossed gold ribbon and pearls
    ys = np.linspace(0.70, 0.835, 5)
    f = lambda p: torso_d(p, False)
    for i in range(4):
        for s in S2:
            a, _ = on_body((s * 0.052) % 1, ys[i], 0.0145); c, _ = on_body((-s * 0.052) % 1, ys[i + 1], 0.0145)
            m, _ = on_body(0.0, (ys[i] + ys[i + 1]) / 2, 0.0165)
            t.tube(spline([a, m, c], 8), 0.0034, GOLD, "chest" if i > 1 else torso_w, seg=6, mat="metal")
    for i, y in enumerate(ys):
        for s in S2:
            q, R = on_body((s * 0.052) % 1, y, 0.0145)
            t.ball(q, 0.0072, PEARL, torso_w, "pearl", seg=8)
    for s in S2:  # piping down both sides of the panel
        P = np.array([on_body((s * (0.066 + 0.05 * k)) % 1, 0.668 + 0.185 * k, 0.012)[0] for k in np.linspace(0, 1, 10)])
        t.tube(P, 0.0036, YELLOW, torso_w, seg=6, mat="satin")
        for k in (0.3, 0.62):
            q, R = on_body((s * 0.17) % 1, 0.68 + 0.16 * k, 0.012)
            t.puffy("star", q, 0.012, GOLD, torso_w, R, 0.32, "metal")
    # neckline: lace standing up, beads below it
    N = around(NECK, 0.0125, 120)
    t.lace(N + V(0, -0.006, 0), lambda p: p * V(1, 0, 1) * 1.2 + V(0, 1, 0), 0.024, "#ffffff", "chest", repeat=34)
    t.beads(N, 0.0048, 0.0115, GOLD, "chest", "metal", closed=True, seg=6)
    q, R = on_body(0.0, 0.846, 0.016)
    t.bow(q, 0.034, YELLOW, "chest", R, tails=0.9, knot="gem:" + J[1])
    # puffed sleeves with a gold cuff
    for s in S2:
        c = puff_sleeve(t, s, PINK, r=0.09, L=0.112, tip="#ffb6d6")
        n = "arm" + LR[s]
        t.tube(c, 0.0085, YELLOW, n, seg=8, mat="satin", closed=True)
        t.beads(c + unit(c - c.mean(0)) * 0.007, 0.0042, 0.0125, GOLD, n, "metal", closed=True, seg=6)
        t.lace(c, lambda p, s=s: (p - p.mean(0)) * 9 + ARM * m1(s), 0.028, "#ffffff", n, repeat=14)
        q = (SH + V(0.035, 0.058, 0.042)) * m1(s)
        t.bow(q, 0.03, YELLOW, sleeve_w(s), face_to(V(s * 0.6, 0.5, 0.75)), tails=0.8, knot=GOLD)
    # sash and the big bow at the back
    w0 = around(0.672, 0.0135, 96)
    def sash(u, v):
        y = 0.652 + 0.04 * v
        i = (u % 1.0) * 96
        p = np.stack([np.interp(i, np.arange(97), np.append(w0[:, k], w0[0, k])) for k in (0, 1, 2)], 1)
        return p * V(1, 0, 1) * (1 + 0.05 * np.sin(v * math.pi) + 0.02 * np.cos(v * 19))[:, None] + V(0, 1, 0) * y[:, None]
    t.grid(sash, 64, 8, lambda u, v, p: hexc(YELLOW) * (0.8 + 0.2 * np.cos(v * 19))[:, None], torso_w, "satin", closed=True, centre=(0, 0.67, 0))
    t.jewel(V(0, 0.672, w0[0][2] + 0.004), 0.024, J[1], "hips", face_to(V(0, 0.15, 1)), "oval", beaded=True)
    for s in S2:
        t.jewel(V(s * 0.046, 0.672, w0[0][2] - 0.004), 0.0105, J[0] if s < 0 else J[2], "hips", face_to(V(s * 0.45, 0.1, 1)), claws=0)


def dress(t, b):
    dress_pieces(t)
    top_pieces(t)
    b |= {"sash": ("hips", (0, 0.665, -0.13))}
    t.bow(V(0, 0.675, -0.135), 0.125, YELLOW, "hips", face_to(V(0, 0.25, -1)), tails=2.2, edge="#ffe9a0", knot="gem:" + J[0], tailbone="sash", droop=0.12)
    q, R = necklace(t, every=(6, 0.0085, GOLD, "metal"))
    t.jewel(q + V(0, -0.017, 0.006), 0.0155, J[0], "chest", R, "heart", claws=0, beaded=True)
    for s in S2:
        earring(t, s, J[1])
        t.beads(arm_ring(s, 0.95, 0.0355), 0.0062, 0.0135, PEARL, "fore" + LR[s], closed=True, seg=7, every=(4, 0.0075, J[s > 0], "gloss"))


def shoes(t, b):
    for s in S2:
        n = "foot" + LR[s]
        sock(t, s, "#fff7fc", 0.165, "#ffffff")
        rim, f = shoe(t, s, PURPLE, sole=GOLD, paint=[("#c07bff", lambda p: step(0.03, 0.15, p[:, 2]) * 0.6)])
        t.beads(rim, 0.0042, 0.0098, GOLD, n, "metal", closed=True, seg=6)
        q, R = shoe_strap(t, s, f, 0.018, "#ff8fc4", w=0.0095)
        t.jewel(q + V(s * 0.03, -0.012, 0.0), 0.0085, J[2], n, face_to(V(s, 0.8, 0.2)), claws=0)
        c, nn = onto_top(f, s * 0.083, 0.076)
        t.bow(c + V(0, 0.006, 0), 0.036, PINK, n, face_to(unit(nn + V(0, 0.1, 0.3)), (0, 0.5, -1)), tails=0.7, edge=YELLOW, knot="gem:" + J[2])
        for a in np.linspace(-1.9, 1.9, 9):  # a row of tiny crystals round the toe
            q = V(s * 0.087 + math.sin(a) * 0.075, 0.045, 0.075 + math.cos(a) * 0.09)
            for _ in range(40):
                d = unit((q - V(s * 0.087, q[1], 0.06)) * V(1, 0, 1)); q = q - d * f(q[None])[0] * 0.8
            t.gem(q, 0.0068, "#ffe9ff", n, face_to(grad(f, q[None])[0]), seed=int(a * 10) + 30)


def onto_top(f, x, z, y0=0.3):
    """straight down onto a shape: (point, normal)"""
    p = V(x, y0, z)[None]
    for _ in range(80):
        p = p - V(0, 1, 0) * f(p)[:, None] * 0.9
    return p[0], grad(f, p)[0]


def crown():
    """gold filigree, three big jewels in front, pearls on the tips. Stands on y = 0, radius 0.19, front +z"""
    t = Toy("crownFrida")
    r0, r1 = 0.185, 0.215
    ring = lambda u, y, k=0.0: np.stack([np.sin(u * TAU) * (r0 + (r1 - r0) * y / 0.12 + k), 0 * u + y, np.cos(u * TAU) * (r0 + (r1 - r0) * y / 0.12 + k)], 1).astype(F)
    U = np.arange(120) / 120
    t.grid(lambda u, v: ring(u, 0.0 + 0.042 * v, 0.003 * np.sin(v * math.pi)), 72, 4, GOLD, None, "metal", closed=True, centre=(0, 0.02, 0))
    t.grid(lambda u, v: ring(u, 0.0 + 0.042 * v, -0.006), 72, 1, "#e8a92a", None, "metal", closed=True, centre=lambda p: p * 2)
    for y in (0.0, 0.042):
        t.tube(ring(U, y), 0.0065, GOLD, None, seg=8, mat="metal", closed=True)
        t.beads(ring(U, y, 0.007), 0.0042, 0.0125, "#ffe08a", None, "metal", closed=True, seg=6)
    n = 8
    hs = [0.2, 0.158, 0.13, 0.13, 0.13, 0.13, 0.13, 0.158]
    for i in range(n):
        u0, h, w = i / n, hs[i], 0.5 / n
        P = lambda x, y, k=0.0: ring(np.array([u0 + x * w]), y, k)[0]
        for s in S2:
            t.filigree([P(s * 0.98, 0.044), P(s * 0.8, 0.044 + (h - 0.044) * 0.28), P(s * 0.34, 0.044 + (h - 0.044) * 0.6), P(0, h)], 0.0062, ends=False, n=24)
            t.filigree([P(s * 0.86, 0.05), P(s * 0.42, 0.06), P(s * 0.3, 0.085 if h > .15 else .075), P(s * 0.55, 0.092 if h > .15 else .082), P(s * 0.6, 0.074), P(s * 0.47, 0.072)], 0.0038, n=30, seg=5)
        out = face_to(ring(np.array([u0]), 0)[0])
        tip = P(0, h)
        t.puffy("flower", tip + V(0, -0.004, 0), 0.019, GOLD, None, out, 0.25, "metal", n=20)
        t.ball(tip + V(0, 0.016, 0), 0.0155 if i in (0, 1, 7) else 0.0125, PEARL, None, "pearl", seg=12)
        t.beads([P(0, h, 0.006)] , 0.004, 1, PEARL, None) if False else None
        # low point between two peaks
        q = ring(np.array([u0 + 1 / n / 2]), 0.066)[0]
        t.ball(q, 0.0092, "#ffe08a", None, "metal", seg=8)
        t.gem(ring(np.array([u0 + 1 / n / 2]), 0.022, 0.004)[0], 0.0125, ["#ffd9f0", "#e6d4ff"][i % 2], None, face_to(ring(np.array([u0 + 1 / n / 2]), 0)[0]), "square", seed=i)
        if i == 0:
            t.jewel(P(0, 0.098, 0.004), 0.040, J[1], None, out, "oval", beaded=True, claws=6)
            t.gem(P(0, 0.158, 0.004), 0.0125, "#ffd9f0", None, out, "round")
        elif i in (1, 7):
            t.jewel(P(0, 0.082, 0.004), 0.032, J[0] if i == 7 else J[2], None, out, "heart" if i == 7 else "round", beaded=True)
        else:
            t.jewel(P(0, 0.078, 0.002), 0.017, [J[0], J[1], J[2]][i % 3], None, out, "drop", claws=0)
        t.gem(ring(np.array([u0]), 0.022, 0.004)[0], 0.015, J[(i + 1) % 3], None, out, "round", seed=i + 9)
    # soft cap inside
    t.shape(lambda p: smax(ell((0, 0.012, 0), (0.178, 0.075, 0.178))(p), 0.012 - p[:, 1], 0.01), "#ff8fc0", None, vox=0.012, mat="velvet", near=((0, 0.05, 0), 0.2))
    return t.build()


def frida():
    return girl("frida", hair=hair, dress=dress, shoes=shoes, iris="#7a4a22", brow="#74492f")


def wand():
    """a white wand with a spiral of gold and a jewelled star; held at y = 0, the star at y 0.42"""
    t = Toy("wandFrida")
    star_wand(t, J[0], "#ffd9ee", PINK)
    return t.build()


def star_wand(t, stone, stick, ribbon, metal=GOLD, kind="star"):
    t.tube([(0, y, 0) for y in np.linspace(-0.1, 0.405, 8)], 0.0125, stick, None, seg=10, mat="gloss")
    a = np.linspace(0, 5 * TAU, 70)
    t.tube(np.stack([np.cos(a) * 0.0135, -0.06 + a / a[-1] * 0.36, np.sin(a) * 0.0135], 1), 0.0035, metal, None, seg=5, mat="metal")
    t.ball((0, -0.105, 0), 0.021, metal, None, "metal", seg=12)
    t.ball((0, 0.335, 0), 0.018, PEARL, None, "pearl", seg=12)
    for k in S2:
        R = rot(ry=0 if k > 0 else 180)
        t.puffy(kind, (0, 0.43, 0), 0.098, metal, None, R, 0.26, "metal")
        t.puffy(kind, V(0, 0.43, 0.014 * k), 0.072, stick, None, R, 0.26, "glitter")
        t.jewel((0, 0.425, 0.034 * k), 0.026, stone, None, R, "round", metal)
    t.bow((0, 0.325, 0.014), 0.06, ribbon, None, tails=2.0, edge=metal, knot="gem:" + stone)


CAST = {"frida": frida}
PROPS = {"wandFrida": wand}
CROWNS = {"frida": crown}
