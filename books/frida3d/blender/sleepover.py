"""Printsess Frida ööbib Mia juures: the suitcase, Mia's mum, Nurru the cat, the blanket fort, the two windows that blink to each other, Mia's rooms
(Frida's furniture with the pinks turned to sky blue: `blue()`) and small things. Everybody else is picked from the other packs (pack_meet.mjs)."""
from girl import *
import colorsys
import frida as F_
import rooms as R_
import doctor as D_
from family import belt, dark2
from rooms import lathe, bx, slab, relief, mould, ring_path, pillow, turn, bud, Polys, wall, wallpaper, boards, shell_common, on_wall, in_window, BACK, WALLS

GOLD, WHITE = "#ffc83d", "#fffafc"
SKYB, SEA, DEEPB, PALEB = "#8fd3ff", "#52aaf2", "#2f6fd0", "#dff2ff"
ROSY = "#ff7fb4"


# ================================================================== Frida's furniture in Mia's colours
def blue(name, f):
    """the model f makes, under another name, with every pink and violet turned to blues; gold, wood and white stay"""
    def g():
        old = Toy.build
        def build(t, bones=None):
            t.name = name
            for i, p in enumerate(t.pieces):
                c = np.array(p[2], dtype=F)
                u, back = np.unique(np.round(c, 3), axis=0, return_inverse=True)
                out = u.copy()
                for j, q in enumerate(u):
                    h, s, v = colorsys.rgb_to_hsv(*[float(x) for x in np.clip(q, 0, 1)])
                    if s > 0.03 and 0.70 < h <= 1.0:
                        out[j] = colorsys.hsv_to_rgb(0.565 + 0.05 * (h - 0.85), s, v)
                q = list(p); q[2] = out[back.ravel()].astype(F); t.pieces[i] = tuple(q)
            return old(t, bones)
        Toy.build = build
        try:
            return f()
        finally:
            Toy.build = old
    return g


def room_mia():
    """her bedroom: stripes like the sky, little clouds and golden stars, boards like driftwood"""
    t = Toy("soRoom")
    for w, x, i in wallpaper(t, "#d9f0ff", "#c4e6ff", .46, .9, "#ffffff"):
        for k in range(4):
            y = 1.32 + k * .62 + (.31 if i % 2 else 0)
            if y > 3.3 or (w is BACK and in_window(x, y, .26)):
                continue
            q, R = on_wall(w, x, y)
            if (i // 2 + k) % 2:
                for j, (dx, dy, r) in enumerate(((-.055, 0, .042), (.0, .02, .058), (.058, 0, .04))):
                    relief(t, "round", q + R @ V(dx, dy, 0), r, "#ffffff", R, .005 + .003 * j, "satin")
            else:
                relief(t, outline("star", 10), q, .052, GOLD, R, .008, "metal", inset=.6)
    P = Polys()
    for w in WALLS:
        wall(P, w, w[2], w[3], 3.42, 3.62, "#7cc4f7", .003)
        wall(P, w, w[2], w[3], 3.41, 3.425, GOLD, .006)
    P.put(t, "skin")
    shell_common(t, dado=(.2, .95, "#f3faff", "#ffffff"), groove="#9fbfd8")
    boards(t, "#e9d3b2", "#dcc09a")
    return t.build()


# ================================================================== the suitcase
CW, CD, CH = 0.56, 0.40, 0.36  # half width, half depth, height of the lower half
PINKC, PINKD, LILC = "#ff8fc4", "#e2609f", "#a873ea"


def rrect(w, d, r, n=6):
    P = []
    for cx, cz, a0 in ((w - r, d - r, 0), (-w + r, d - r, 90), (-w + r, -d + r, 180), (w - r, -d + r, 270)):
        P += [(cx + r * math.cos(math.radians(a0 + 90 * i / n)), cz + r * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
    return np.array(P, dtype=F)


def shell_half(t, h, inside):
    """an open box with round corners and ribs: outside wall, inside wall, bottom, rim. y 0..h"""
    A = rrect(CW, CD, 0.11)
    n = len(A)
    ring = lambda k, y: np.stack([A[:, 0] * k, np.full(n, y), A[:, 1] * (1 - (1 - k) * CW / CD)], 1)
    def band(prof, col, mat, centre):
        Q = [ring(k, y) for k, y in prof]
        def fn(u, v):
            i = (u % 1.0) * n; a = np.floor(i).astype(int) % n; b = (a + 1) % n; f = (i - np.floor(i))[:, None]
            j = v * (len(Q) - 1); c = np.minimum(np.floor(j).astype(int), len(Q) - 2); g = (j - c)[:, None]
            S = np.array(Q)
            lo = S[c, a] * (1 - f) + S[c, b] * f; hi = S[c + 1, a] * (1 - f) + S[c + 1, b] * f
            return lo * (1 - g) + hi * g
        t.grid(fn, n, (len(Q) - 1), col, None, mat, closed=True, centre=centre)
    ribs = [(0.90, 0.0), (0.975, 0.012), (1.0, 0.05)]
    for i in range(4):
        y = 0.07 + i * (h - 0.12) / 4
        d = (h - 0.12) / 4
        ribs += [(1.0, y), (1.0, y + d * 0.55), (0.985, y + d * 0.7), (0.985, y + d * 0.9)]
    ribs += [(1.0, h - 0.04), (1.0, h)]
    band(ribs, PINKC, "gloss", (0, h / 2, 0))
    band([(0.95, h), (0.95, 0.03)], inside, "satin", lambda p: p * V(3, 1, 3))
    band([(1.0, h), (0.95, h)], PINKD, "gloss", (0, -5, 0))
    a = ring(0.95, 0.03); b = ring(0.90, 0.0)
    t._put(np.concatenate([a, [(0, 0.03, 0)]]), [(i, (i + 1) % n, n) for i in range(n)], inside, None, "satin", np.tile(V(0, 1, 0), (n + 1, 1)))
    t._put(np.concatenate([b, [(0, 0.0, 0)]]), [(i, (i + 1) % n, n) for i in range(n)], PINKC, None, "gloss", np.tile(V(0, -1, 0), (n + 1, 1)))
    t.tube(ring(1.003, h - 0.012), 0.011, GOLD, seg=6, mat="metal", closed=True)


def case():
    """the lower half, open upwards, lying on its back: 1.12 wide, 0.8 deep, 0.36 high. The wheels are at the -x end, the handle at +x"""
    t = Toy("soCase")
    shell_half(t, CH, "#fff0f7")
    for s in S2:
        for y in (0.07, CH - 0.03):
            k = len(t.pieces)
            lathe(t, [(0, -0.022), (0.045, -0.022), (0.052, 0), (0.045, 0.022), (0, 0.022)], "#5a4a6a", seg=16, mat="gloss")
            lathe(t, [(0, 0.024), (0.02, 0.022)], GOLD, seg=10, mat="metal")
            turn(t, k, rot(rx=90), (-CW - 0.035, y, s * 0.28))
        t.tube(spline([(CW - 0.01, 0.17, s * 0.13), (CW + 0.10, 0.17, s * 0.13), (CW + 0.34, 0.17, s * 0.13)], 6), 0.011, "#dfe7f2", seg=8, mat="metal")
        slab(t, [(-0.035, -0.045), (0.035, -0.045), (0.035, 0.045), (-0.035, 0.045)], 0.02, GOLD, (s * 0.3, CH - 0.03, CD + 0.008), mat="metal", bevel=0.005)
    t.tube(spline([(CW + 0.34, 0.17, -0.13), (CW + 0.375, 0.17, -0.07), (CW + 0.38, 0.17, 0), (CW + 0.375, 0.17, 0.07), (CW + 0.34, 0.17, 0.13)], 14), 0.022, LILC, seg=10, mat="gloss")
    # stickers on the front side
    t.puffy("star", (-0.22, 0.17, CD + 0.002), 0.075, "#ffd84a", None, rot(rz=12), 0.12, "gloss")
    t.puffy("heart", (0.02, 0.16, CD + 0.002), 0.065, "#ff4f8f", None, rot(rz=-8), 0.12, "gloss")
    t.puffy(R_.FLOWER, (0.24, 0.17, CD + 0.002), 0.07, "#8fd3ff", None, None, 0.12, "gloss"); t.ball((0.24, 0.17, CD + 0.012), (0.02, 0.02, 0.01), "#ffd84a", None, "gloss", seg=10)
    return t.build()


def case_lid():
    """the upper half; its hinge is the x axis through 0, 0, 0: shut it covers z 0..0.8 and reaches up 0.2"""
    t = Toy("soLid")
    shell_half(t, 0.20, "#ffe3f1")
    k = len(t.pieces)
    # crown on the outside
    relief(t, R_.CROWN, (0, -0.004, 0), 0.17, GOLD, face_to(V(0, -1, 0), (0, 0, 1)), 0.02, "metal", (0, -0.25))
    for x, z in ((-0.17, 0.09), (0, 0.15), (0.17, 0.09)):
        t.ball((x, -0.016, z), 0.02, "#fff6ee", None, "pearl", seg=8)
    # inside: crossed ribbons with a bow
    for s in S2:
        t.tube([(-0.5, 0.05, -s * 0.32), (0, 0.075, 0), (0.5, 0.05, s * 0.32)], 0.018, LILC, seg=6, mat="satin", flat=0.3, up=(0, 1, 0))
    t.bow((0, 0.085, 0), 0.11, LILC, None, face_to(V(0, 1, 0), (0, 0, 1)), tails=0.8, edge=GOLD)
    turn(t, 0, rot(rx=180), (0, 0.20, CD), (1, 1, 1))
    return t.build()


def folded():
    """folded pyjamas with a ribbon round them, 0.42 wide"""
    t = Toy("soFolded")
    for i, (c, w) in enumerate((("#ffd3e8", 0.21), ("#ffc2de", 0.205), ("#ffd3e8", 0.195))):
        t.shape(box((0, 0.028 + i * 0.05, 0), (w, 0.026, 0.15), 0.024), c, vox=0.014, mat="velvet", adapt=0.0, lo=(-0.25, -0.01, -0.2), hi=(0.25, 0.2, 0.2))
    for x, z, k in ((-0.12, 0.05, "heart"), (0.11, -0.04, "heart"), (0.1, 0.09, "star"), (-0.09, -0.08, "star")):
        t.puffy(k, (x, 0.153, z), 0.026, "#b98bff" if k == "heart" else GOLD, None, face_to(V(0, 1, 0), (0, 0, -1)), 0.2, "satin")
    t.bow((0, 0.165, 0.0), 0.09, "#b98bff", None, face_to(V(0, 1, 0.3), (0, 0, -1)), tails=0.6, edge=GOLD)
    return t.build()


def slippers_pair():
    """Frida's bunny slippers, side by side"""
    from pyjamas import slippers
    t = Toy("soSlippers")
    slippers("#ff9fcb")(t, {})
    t.pieces = [(p, f, c, None, m, n, uv) for p, f, c, w, m, n, uv in t.pieces]
    return t.build()


# ================================================================== Mia's mum
MUM_H = ("#e2b552", "#eec56c", "#f9dd98", "#fff3cc")


def mum_hair(t, b):
    old, D_.LIIS_H = D_.LIIS_H, MUM_H
    try:
        D_.liis_hair(t, b)
    finally:
        D_.LIIS_H = old


MUM_NECK = lambda u: 0.90 - 0.03 * np.exp(-((np.minimum(u, 1 - u)) / 0.07) ** 2) + 0.02 * step(0.3, 0.5, np.minimum(u, 1 - u))


def mum_dress(t, b):
    """a soft blue house dress with white dots and an apron"""
    S = Skirt([(0.668, 0.096), (0.655, 0.12), (0.60, 0.17), (0.50, 0.225), (0.38, 0.275), (0.25, 0.318), (0.20, 0.33)], folds=12, amp=0.014)
    S.cloth(t, "#4f9fe6", tip="#7fc4f7", nv=14, deep=0.6)
    S.cloth(t, "#2f6fb8", v0=0.4, lift=-0.008, nv=4)
    t.ruffle(S.path(0.985, 0.0, 240), lambda p: p * V(1, 0, 1) * 0.45 + V(0, -1, 0), 0.05, "#ffffff", skirt_w, waves=44, amp=0.01, nv=2, per=4, tip="#cfeaff")
    t.tube(S.path(0.985, 0.004), 0.006, "#ffd84a", skirt_w, seg=6, mat="satin", closed=True)
    for j, v in enumerate((0.45, 0.62, 0.79)):
        for i in range(16):
            u = (i + 0.5 * (j % 2)) / 16
            if min(u, 1 - u) < 0.17:
                continue
            q, R = S.spot(u, v, 0.002)
            t.puffy("round", q, 0.0125, "#ffffff", skirt_w, R, 0.2, "satin", n=10)
    bodice(t, "#4f9fe6", MUM_NECK, off=0.013)
    N = around(MUM_NECK, 0.0155, 120)
    t.lace(N + V(0, 0.004, 0), lambda p: p * V(1, 0, 1) * 1.2 + V(0, -1, 0), 0.034, "#ffffff", "chest", repeat=30)
    for s in S2:
        c = puff_sleeve(t, s, "#4f9fe6", r=0.074, L=0.10, tip="#7fc4f7")
        t.tube(c, 0.0085, "#ffffff", "arm" + LR[s], seg=8, mat="satin", closed=True)
        earring(t, s, "#8fd3ff", "round", 0.012)
    # the apron: a bib and a round front with a frill and a pocket
    A = Skirt([(0.668, 0.111), (0.655, 0.137), (0.60, 0.190), (0.50, 0.249), (0.38, 0.301), (0.25, 0.345), (0.20, 0.357)], folds=12, amp=0.012)
    def low(a):
        return 0.80 - 0.42 * np.abs(a) ** 3
    def apron(u, v):
        a = 2 * u - 1
        return A.at((a * 0.155) % 1.0, 0.03 + (low(a) - 0.03) * v, 0.003)
    t.grid(apron, 40, 14, lambda u, v, p: shaded_("#fffdfb", 0.93 + 0.07 * np.cos(u * 40)), skirt_w, "satin", centre=lambda p: p * V(0, 1, 0))
    E = apron(np.linspace(0, 1, 60), np.ones(60))
    t.ruffle(E, lambda p: p * V(1, 0, 1) * 0.4 + V(0, -1, 0), 0.034, "#cfeaff", skirt_w, waves=18, amp=0.008, closed=False, nv=2, per=4, tip="#ffffff")
    ys = np.linspace(0.675, 0.83, 9)
    f = lambda p: torso_d(p, False) - 0.017
    bib = lambda u, v: np.array([onto(f, float((2 * a - 1) * (0.062 + 0.012 * c)), float(0.675 + 0.155 * c))[0] + V(0, 0, 0.004) for a, c in zip(u, v)])
    t.grid(bib, 12, 10, "#fffdfb", torso_w, "satin", centre=lambda p: p * V(1, 1, 0))
    t.lace(bib(np.linspace(0, 1, 20), np.ones(20)), lambda p: 0 * p + V(0, 1, 0.1), 0.02, "#ffffff", "chest", closed=False, repeat=8)
    q, nn = onto(f, 0, 0.765)
    t.puffy("heart", q + nn * 0.006, 0.027, "#ff7fb4", "chest", face_to(nn), 0.25, "satin")
    q, R = A.spot(0.05, 0.42, 0.006)
    t.puffy([(-1, 0.8), (-1, -0.4), (-0.6, -0.9), (0.6, -0.9), (1, -0.4), (1, 0.8)], q, 0.042, "#8fd3ff", skirt_w, R, 0.12, "satin")
    belt(t, 0.672, "#ffffff", 0.012, 0.015, off=0.013, buckle=None, mat="satin")
    t.bow(V(0, 0.672, -0.135), 0.10, "#ffffff", "hips", face_to(V(0, 0.25, -1)), tails=2.0, edge="#8fd3ff", droop=0.1)
    # stockings
    for s in S2:
        k = Skin("#fff0e6", k=0.02, vox=0.012, wsoft=0.02)
        k.add(cap((s * 0.07, 0.56, 0), (s * 0.078, 0.3, 0.004), 0.068, 0.052), "leg" + LR[s]).add(cap((s * 0.078, 0.3, 0.004), (s * 0.08, 0.075, 0), 0.052, 0.038), "shin" + LR[s])
        t.skin(k, (s * 0.08 - 0.09, 0, -0.1), (s * 0.08 + 0.09, 0.5, 0.1), ao=False, mat="velvet")


def shaded_(c, k):
    return np.clip(hexc(c)[None] * np.asarray(k, dtype=F)[:, None], 0, 1)


def mum_shoes(t, b):
    for s in S2:
        rim, f = shoe(t, s, "#ff9fc4", sole="#ffffff", heel=0.012, off=0.011)
        t.tube(rim, 0.006, WHITE, "foot" + LR[s], seg=6, mat="satin", closed=True)
        c, nn = F_.onto_top(f, s * 0.085, 0.088)
        t.puffy("flower", c, 0.018, WHITE, "foot" + LR[s], face_to(unit(nn), (0, 0.5, -1)), 0.3, "satin")


def mia_ema():
    return girl("miaEma", iris="#2f7fd6", brow="#b98f3c", tone="#ffdcc8", head=0.87, hair=mum_hair, dress=mum_dress, shoes=mum_shoes, skirt=True, legs=False)


# ================================================================== Nurru, Mia's little cat
FUR_, FUR2, BELLY, INNER = "#ffb260", "#e8863a", "#fff4e4", "#ffb9c6"


def cat_paint(sk, dark):
    sk.blob(BELLY, ell((0, 0.13, 0.12), (0.062, 0.11, 0.06)), 0.02)
    sk.paint(FUR2, lambda p: 0.75 * step(0.55, 0.85, np.sin(p[:, 1] * 62 + 0.6)) * step(0.0, 0.05, np.abs(p[:, 0]) - 0.03) * step(0.08, 0.0, p[:, 2]))
    return sk


def cat_head(t, head, c, bone=None, open_=True, R=None):
    """eyes, nose, whiskers, mouth, on the head shape `head` with its middle at c (looks towards +z)"""
    x0, y0, z0 = c
    for s in S2:
        q, nn = onto(head, x0 + s * 0.043, y0 + 0.012)
        E = face_to(unit(nn + V(0, 0, 1.2)))
        if open_:
            t.ball(q - nn * 0.002, (0.021, 0.025, 0.009), "#3d8f5a", bone, "gloss", E, seg=16)
            t.ball(q + E @ V(0, 0, 0.0045), (0.0125, 0.021, 0.006), "#2a1d2c", bone, "gloss", E, seg=14)
            t.ball(q + E @ V(0.005, 0.010, 0.009), (0.0055, 0.0055, 0.003), "#ffffff", bone, "glow", E, seg=8); t.ball(q + E @ V(-0.005, -0.009, 0.009), (0.0028, 0.0028, 0.002), "#ffffff", bone, "glow", E, seg=6)
        else:
            P = [onto(head, x0 + s * (0.043 + dx), y0 + 0.008 - 0.012 * math.cos(dx / 0.022 * 1.4))[0] + V(0, 0, 0.002) for dx in np.linspace(-0.022, 0.022, 7)]
            t.tube(P, 0.0032, "#5a3320", bone, seg=6)
        for j in (-1, 0, 1):
            o = onto(head, x0 + s * 0.034, y0 - 0.026 + 0.007 * j)[0]
            t.tube(spline([o, o + V(s * 0.05, 0.004 + 0.012 * j, 0.004), o + V(s * 0.098, -0.002 + 0.022 * j, -0.012)], 8), 0.0016, "#ffffff", bone, seg=5, r1=0.0006)
        t.tube([onto(head, x0 + s * x, y0 + y)[0] + V(0, 0, 0.0014) for x, y in ((0.0, -0.031), (0.004, -0.038), (0.013, -0.041), (0.021, -0.036))], 0.0024, "#a2452f", bone, seg=5)
        q, nn = onto(head, x0 + s * 0.066, y0 - 0.020)
        t.ball(q, (0.013, 0.009, 0.002), "#ff9db0", bone, "satin", face_to(nn), seg=10)
    q, nn = onto(head, x0, y0 - 0.022)
    t.ball(q + V(0, 0, 0.002), (0.0105, 0.0075, 0.007), "#ff7f96", bone, "gloss", seg=12)


def cat_head_shape(c):
    x, y, z = c
    return lambda p: smin(smin(ell((x, y, z), (0.093, 0.078, 0.078))(p), ell((x + 0.024, y - 0.030, z + 0.055), (0.032, 0.025, 0.030))(p), 0.022), ell((x - 0.024, y - 0.030, z + 0.055), (0.032, 0.025, 0.030))(p), 0.022)


def cat_ears(t, c, bone, tilt=0):
    x, y, z = c
    for s in S2:
        R = rot(rz=-s * 20, ry=s * 12)
        t.puffy([(-0.62, -0.7), (0.62, -0.7), (0.5, 0.0), (0.1, 0.95), (-0.1, 0.95), (-0.5, 0.0)], V(x + s * 0.056, y + 0.082, z - 0.008), 0.052, FUR_, bone(s), R, 0.30, "velvet")
        t.puffy([(-0.62, -0.7), (0.62, -0.7), (0.5, 0.0), (0.1, 0.95), (-0.1, 0.95), (-0.5, 0.0)], V(x + s * 0.056, y + 0.082, z - 0.002), 0.052, FUR_, bone(s), R @ rot(ry=180), 0.20, "velvet")
        t.puffy([(-0.6, -0.7), (0.6, -0.7), (0.0, 0.8)], V(x + s * 0.056, y + 0.079, z + 0.006), 0.034, INNER, bone(s), R, 0.12, "satin")


def nurru():
    """sits, 0.42 high, looks towards +z; bones for the head, ears, front paws and tail"""
    t = Toy("nurru")
    c = V(0, 0.285, 0.055)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.04, 0)), "head": ("body", (0, 0.225, 0.03)), "tail1": ("root", (0, 0.035, -0.09)), "tail2": ("tail1", (0.10, 0.03, -0.17)), "tail3": ("tail2", (0.20, 0.06, -0.12))}
    B = Skin(FUR_, k=0.035, vox=0.0085, wsoft=0.02)
    B.add(ell((0, 0.095, -0.02), (0.098, 0.095, 0.105)), "body").add(ell((0, 0.175, 0.022), (0.066, 0.085, 0.066)), "body", 0.05)
    cat_paint(B, FUR2)
    t.skin(B, (-0.13, -0.01, -0.15), (0.13, 0.28, 0.13), ao=False, mat="velvet")
    f = cat_head_shape(c)
    H = Skin(FUR_, k=0, vox=0.0075).add(f, "head").blob(BELLY, ell(c + V(0, -0.040, 0.062), (0.055, 0.028, 0.045)), 0.012)
    H.paint(FUR2, lambda p: 0.8 * step(0.012, 0.004, np.abs(np.abs(p[:, 0]) - 0.022 * (np.abs(p[:, 0]) > 0.011))) * step(c[1] + 0.045, c[1] + 0.055, p[:, 1]) * step(-0.02, 0.02, p[:, 2]))
    t.skin(H, c - 0.12, c + 0.13, ao=False, mat="velvet")
    cat_head(t, f, c, "head")
    cat_ears(t, c, lambda s: "ear" + LR[s])
    for s in S2:
        n = LR[s]
        b["ear" + n] = ("head", (s * 0.05, 0.34, 0.045)); b["arm" + n] = ("body", (s * 0.045, 0.15, 0.06))
        t.tube(spline([(s * 0.045, 0.155, 0.058), (s * 0.046, 0.08, 0.088), (s * 0.044, 0.024, 0.098)], 10), 0.027, FUR_, "arm" + n, seg=12, r1=0.023, mat="velvet")
        t.ball((s * 0.045, 0.155, 0.058), 0.028, FUR_, "arm" + n, "velvet", seg=12)
        t.ball((s * 0.044, 0.020, 0.112), (0.028, 0.020, 0.034), BELLY, "arm" + n, "velvet", seg=12)
        t.ball((s * 0.082, 0.055, 0.0), (0.045, 0.055, 0.07), FUR_, "root", "velvet", seg=14)
        t.ball((s * 0.088, 0.018, 0.075), (0.026, 0.018, 0.042), BELLY, "root", "velvet", seg=12)
    T = spline([(0, 0.04, -0.09), (0.05, 0.026, -0.155), (0.13, 0.026, -0.17), (0.20, 0.06, -0.12), (0.225, 0.13, -0.08), (0.205, 0.19, -0.075)], 34)
    def tail(p):
        k = np.linspace(0, 1, len(T))[np.argmin(((p[:, None] - T[None]) ** 2).sum(2), 1)]
        u, v = step(0.2, 0.42, k), step(0.52, 0.74, k)
        return {"tail1": 1 - u, "tail2": u * (1 - v), "tail3": u * v}
    t.tube(T, list(np.linspace(0.020, 0.025, 34)), FUR_, tail, seg=11, mat="velvet")
    t.ball(T[-1], (0.027, 0.034, 0.026), BELLY, "tail3", "velvet", seg=12)
    a = np.arange(36) / 36 * TAU  # a blue ribbon with a bell
    t.tube(np.stack([np.sin(a) * 0.060, 0.222 - 0.010 * np.cos(a), 0.034 + np.cos(a) * 0.055], 1), 0.0095, SEA, "body", seg=8, mat="satin", closed=True)
    t.ball((0, 0.203, 0.096), 0.016, GOLD, "body", "metal", seg=12)
    return t.build(b)


def nurru_curl():
    """asleep, rolled up like a bun, 0.4 across, 0.16 high"""
    t = Toy("nurruCurl")
    S = Skin(FUR_, k=0.05, vox=0.009)
    a = np.linspace(0.2, 5.0, 9)
    for i, x in enumerate(a):
        S.add(ell((math.sin(x) * 0.095, 0.070 + 0.008 * math.sin(i), math.cos(x) * 0.080), 0.074 - 0.002 * i))
    S.paint(FUR2, lambda p: 0.75 * step(0.55, 0.85, np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7)) * step(0.07, 0.11, p[:, 1]))
    t.skin(S, (-0.2, -0.02, -0.2), (0.2, 0.2, 0.2), ao=False, mat="velvet")
    c = V(0.03, 0.105, 0.115)
    f = cat_head_shape(c)
    H = Skin(FUR_, k=0, vox=0.0075).add(f).blob(BELLY, ell(c + V(0, -0.040, 0.062), (0.055, 0.028, 0.045)), 0.012)
    k = len(t.pieces)
    t.skin(H, c - 0.12, c + 0.13, ao=False, mat="velvet")
    cat_head(t, f, c, None, False)
    cat_ears(t, c, lambda s: None)
    turn(t, k, rot(rz=-14, rx=14), V(-0.01, 0.0, 0.02) + c - rot(rz=-14, rx=14) @ c)
    T = spline([(-0.12, 0.05, -0.06), (-0.175, 0.045, 0.02), (-0.15, 0.04, 0.115), (-0.06, 0.035, 0.175)], 24)
    t.tube(T, 0.024, FUR_, seg=11, mat="velvet"); t.ball(T[-1], (0.032, 0.026, 0.027), BELLY, None, "velvet", seg=12)
    return t.build()


# ================================================================== the blanket fort
def fort():
    """blankets over a rope: open to the front (+z). 3.5 wide, ridge at y 2.05 along x, the back sheet at z -0.95; two broom poles hold it"""
    t = Toy("soFort")
    W, Hh, Zb, Zf = 1.75, 2.05, -0.95, 0.35
    sheet = lambda a, b, n, k: lambda u, v, p: mix(a, b, step(0.42, 0.58, np.sin(u * TAU * n) * 0.5 + 0.5)) * (0.86 + 0.14 * np.cos(u * TAU * k))[:, None]
    def back(u, v):  # from the ridge down to the back
        x = (2 * u - 1) * W
        z = -0.25 + (Zb + 0.25) * (v ** 0.65)
        y = Hh * (1 - v) + 0.02 - 0.10 * np.cos(x / W * math.pi / 2) * (1 - v)
        return np.stack([x, y, z + 0.022 * np.sin(u * TAU * 7) * v], 1)
    t.grid(back, 70, 10, lambda u, v, p: shaded_("#fff0dc", 0.93 + 0.07 * np.sin(u * TAU * 7) * v), None, "satin", centre=(0, 0.5, -8), flip=False)
    def front(u, v):  # a short awning to the front
        x = (2 * u - 1) * W
        y = Hh - 0.10 * np.cos(x / W * math.pi / 2) - 0.34 * v - 0.035 * np.abs(np.sin(u * TAU * 3.5)) * v
        return np.stack([x, y + 0.02, -0.25 + 0.62 * v], 1)
    t.grid(front, 84, 6, sheet("#8fd3ff", "#ffffff", 7, 0), None, "satin", centre=(0, 0, 0))
    E = front(np.linspace(0, 1, 90), np.ones(90))
    t.tube(E, 0.012, GOLD, seg=5, mat="satin")
    for i in range(8):
        t.ball(E[int(i * 89 / 7)] - V(0, 0.03, 0), 0.028, ("#ff8fc0", "#ffd84a", "#8fd3ff")[i % 3], None, "velvet", seg=10)
    for s in S2:  # the sides: another blanket, pulled apart like a curtain
        def side(u, v, s=s):
            z = Zb + (Zf + 0.25 - Zb) * u
            top = Hh - 0.09 - 0.36 * np.clip((z + 0.25) / 0.62, 0, 1) - (Hh - 0.6) * np.clip((-0.25 - z) / 0.70, 0, 1) ** 1.6
            x = s * (W + 0.03 + 0.10 * v + 0.03 * np.sin(u * 26) * (0.3 + v))
            return np.stack([x, top * (1 - v) + 0.01, z], 1)
        t.grid(side, 40, 8, lambda u, v, p: mix("#ffb3d6", "#ff8fc0", step(0.4, 0.6, np.sin(u * 26) * 0.5 + 0.5)), None, "satin", centre=(0, 1, 0), flip=False)
        t.tube([(s * (W + 0.02), 0, 0.36), (s * (W + 0.02), Hh - 0.25, 0.34)], 0.022, "#d9a868", seg=8, mat="gloss")
        t.ball((s * (W + 0.02), Hh - 0.22, 0.34), 0.045, "#ffd84a", None, "gloss", seg=12)
    # fairy lights along the edge
    P = np.array([V(x, 1.80 - 0.07 * abs(math.sin((x / W) * math.pi * 1.5)), 0.30) for x in np.linspace(-W, W, 40)])
    t.tube(P, 0.006, "#7a8fb8", seg=4)
    for i in range(13):
        t.ball(P[int(1.5 + i * 3)] - V(0, 0.03, 0), (0.022, 0.030, 0.022), ("#fff0a8", "#ffc4e0", "#c4ecff")[i % 3], None, "glow", seg=8)
    # the floor: a thick quilt with cushions
    slab(t, rrect(1.72, 0.92, 0.2), 0.10, "#cdb6f7", (0, 0.05, -0.05), rot(rx=-90), "satin", 0.045, side="#b69af0")
    for i in range(9):
        for j in range(4):
            if (i + j) % 2 == 0:
                t.puffy("star" if i % 2 else "heart", (-1.4 + i * 0.35, 0.101, -0.65 + j * 0.42), 0.05, "#fff3b0" if i % 2 else "#ffd3e8", None, face_to(V(0, 1, 0), (0, 0, -1)), 0.12, "satin")
    pillow(t, (-1.38, 0.24, -0.55), (0.26, 0.10, 0.22), "#ffd84a", rot(rx=55, ry=20), trim="#ffffff", n=10)
    pillow(t, (1.36, 0.24, -0.55), (0.26, 0.10, 0.22), "#8fe0c8", rot(rx=55, ry=-20), trim="#ffffff", n=10)
    return t.build()


def cushion(name, color, trim):
    """a round thick floor cushion, 0.62 across, its top at y 0.2"""
    def f():
        t = Toy(name)
        lathe(t, [(0, 0), (0.22, 0.0), (0.30, 0.05), (0.31, 0.10), (0.27, 0.17), (0.14, 0.20), (0.0, 0.185)], color, seg=32, mat="satin", smooth=16)
        t.tube(ring_path(0.313, 0.313, 40, (0, 0.10, 0), "xz"), 0.012, trim, seg=6, mat="satin", closed=True)
        for i in range(8):
            a = TAU * i / 8
            t.puffy("heart", (math.sin(a) * 0.2, 0.183, math.cos(a) * 0.2), 0.028, trim, None, face_to(V(0, 1, 0), (0, 0, -1)), 0.15, "satin")
        return t.build()
    return f


def bed_low():
    """a mattress on the floor for a guest: 2.5 long, its top at y 0.17, the pillow at -x; like the bed 0.42 lower"""
    t = Toy("soMattress")
    slab(t, rrect(1.26, 0.67, 0.1), 0.16, "#e6f4ff", (0, 0.09, 0), rot(rx=-90), "satin", 0.05, side="#bfe2fb")
    for z in S2:
        for y in (0.05, 0.13):
            t.tube([(-1.2, y, z * 0.672), (1.2, y, z * 0.672)], 0.007, SEA, seg=5, mat="satin")
    pillow(t, (-.87, .215, 0), (.29, .10, .47), "#fffdfe", rot(rz=-5), .07, .035, n=12)
    return t.build()


# ================================================================== the two windows
def outside(name, c1, c2, mortar, curtain, half, *, box_=True, stones=False, side=None, trim="#fffafc"):
    """a wall from outside, front at z = 0, with a real window hole x -0.95..0.95, y 1.25..2.6 and a lit room behind. half = how wide it is on
    both sides. side: also the wall round the corner at -x"""
    def f():
        t = Toy(name)
        W, y0, h, top = 0.95, 1.25, 1.35, 4.6
        rnd = np.random.default_rng(1)
        if stones:
            bh = 0.27
            for r in range(17):
                y, x = r * bh + bh / 2, -half - (r % 2) * 0.3
                while x < half:
                    a, b = max(x, -half), min(x + 0.6, half)
                    x += 0.6
                    parts = [(a, b)]
                    if y0 - 0.02 < y < y0 + h + 0.02 and a < W and b > -W:
                        parts = ([(a, -W)] if a < -W else []) + ([(W, b)] if b > W else [])
                    for p, q in parts:
                        if q - p > 0.05:
                            bx(t, ((p + q) / 2, y, -0.1), ((q - p) / 2 - 0.012, bh / 2 - 0.012, 0.1), dark2(c1, c2, rnd.uniform(0, 1)), 0.025, "skin")
        else:  # painted boards
            n = 23
            bh = top / n
            for r in range(n):
                y = (r + 0.5) * bh
                parts = [(-half, half)] if not (y0 - 0.02 < y < y0 + h + 0.02) else [(-half, -W), (W, half)]
                for p, q in parts:
                    bx(t, ((p + q) / 2, y, -0.05), ((q - p) / 2, bh / 2 - 0.004, 0.05), dark2(c1, c2, 0.15 + 0.6 * rnd.uniform(0, 1)), 0.016, "skin")
        for x0, x1, a, b in ((-half, -W, 0, top), (W, half, 0, top), (-W, W, 0, y0), (-W, W, y0 + h, top)):
            t.grid(lambda u, v, x0=x0, x1=x1, a=a, b=b: np.stack([x0 + (x1 - x0) * u, a + (b - a) * v, 0 * u - 0.06], 1), 1, 1, mortar, None, "skin", centre=(0, 1, -3))
        if side:
            for r in range(17 if stones else 23):
                bh = top / (17 if stones else 23)
                bx(t, (-half - 0.02, (r + 0.5) * bh, -side / 2), (0.05, bh / 2 - 0.004, side / 2), dark2(c1, c2, 0.5 + 0.5 * rnd.uniform(0, 1)), 0.016, "skin")
            bx(t, (-half, top / 2, 0.0), (0.09, top / 2, 0.09), trim, 0.02, "gloss")
        P = V((-W, y0, 0), (W, y0, 0), (W, y0 + h, 0), (-W, y0 + h, 0))
        mould(t, P, [(0.15, 0), (0.14, 0.05), (0.05, 0.065), (0.03, 0.045), (0, 0.045), (0, -0.2)], [trim, trim, trim, GOLD, trim, trim], (0, 0, 1), True)
        for s in S2:  # the window stands open: shutters with hearts
            k = len(t.pieces)
            slab(t, [(0, 0), (0.62, 0), (0.62, h), (0, h)], 0.05, curtain, (0, 0, 0), None, "gloss", 0.012, mid=(0.31, h / 2))
            for yy in (0.33, 1.0):
                t.tube(V((0.08, yy - 0.24, 0.028), (0.54, yy - 0.24, 0.028), (0.54, yy + 0.24, 0.028), (0.08, yy + 0.24, 0.028)), 0.011, trim, seg=5, mat="gloss", closed=True)
                t.puffy("heart", (0.31, yy, 0.022), 0.075, trim, None, None, 0.15, "gloss")
            turn(t, k, rot(ry=-14 if s > 0 else 14), (s * (W + 0.10), y0, 0.05), (s, 1, 1))
        for s in S2:
            t.grid(lambda u, v, s=s: np.stack([s * (W + 0.1 - (0.34 + 0.14 * np.cos(v * 3.0)) * u), y0 - 0.05 + v * (h + 0.15), -0.30 + 0.035 * np.cos(u * 26)], 1), 40, 8, lambda u, v, p: shaded_(curtain, 0.80 + 0.2 * np.cos(u * 26)), None, "satin", centre=(0, 2, -4))
        t.grid(lambda u, v: np.stack([(u - 0.5) * 3.4, 0.9 + v * 2.1, 0 * u - 1.6], 1), 12, 8, lambda u, v, p: mix("#d98f4a", "#ffdf98", np.exp(-((u - 0.5) ** 2 + (v - 0.55) ** 2) * 5)), None, "glow", centre=(0, 1, -5))
        bx(t, (0, y0 - 0.05, 0.08), (W + 0.2, 0.04, 0.13), trim, 0.015, "gloss")
        if box_:  # a flower box
            bx(t, (0, y0 - 0.20, 0.20), (W + 0.05, 0.11, 0.12), curtain, 0.03, "gloss")
            for i in range(19):
                x = -0.94 + i * 0.104
                t.ball((x, y0 - 0.085, 0.20 + 0.05 * math.sin(i * 2.1)), (0.075, 0.05, 0.07), ("#5fae5c", "#7cc673")[i % 2], None, "satin", seg=8)
                if i % 2 == 0:
                    bud(t, (x, y0 - 0.055 + 0.02 * math.sin(i), 0.27), 0.055, ("#ff8fc0", "#ffffff", "#ffd84a")[i // 2 % 3], "#fff3f8")
        return t.build()
    return f


# ================================================================== small things
def torch():
    """a torch, 0.26 long, shines towards +z, held in the middle"""
    t = Toy("soTorch")
    k = len(t.pieces)
    lathe(t, [(0, -0.12), (0.024, -0.12), (0.028, -0.11), (0.028, 0.05), (0.034, 0.065), (0.052, 0.10), (0.055, 0.125), (0.049, 0.128)], ["#ffd84a", "#ffd84a", "#ffd84a", "#ffd84a", SEA, SEA, SEA, SEA], seg=20, mat="gloss")
    lathe(t, [(0.050, 0.120), (0.0, 0.112)], "#fff8d8", seg=20, mat="glow")
    turn(t, k, rot(rx=90))
    t.ball((0, 0.03, 0.02), (0.009, 0.007, 0.016), "#ff5c8a", None, "gloss", seg=10)
    return t.build()


def feather():
    t = Toy("soFeather")
    P = spline([(0, -0.07, 0), (0.004, 0, 0.010), (0, 0.07, 0.0)], 9)
    def fn(u, v):
        c = along(P, u)
        w = 0.026 * np.sin(np.clip(u, 0.02, 0.98) * math.pi) ** 0.6
        return c + V(1, 0, 0) * ((2 * v - 1) * w)[:, None] + V(0, 0, 1) * (0.012 * np.abs(2 * v - 1) ** 2)[:, None]
    t.grid(fn, 8, 4, "#ffffff", None, "satin")
    t.tube(P - V(0, 0.012, 0), 0.0016, "#e6eef6", seg=4)
    return t.build()


def loose_pillow(name, c, c2, kind):
    """a pillow to throw: 0.6 wide, standing on nothing, its middle at 0"""
    def f():
        t = Toy(name)
        k = len(t.pieces)
        pillow(t, (0, 0, 0), (0.30, 0.095, 0.22), c, n=14, trim=c2)
        for i, (x, z) in enumerate(((-0.13, 0.06), (0.03, -0.07), (0.15, 0.06))):
            for s in S2:
                t.puffy(kind, (x, s * 0.080, z), 0.035, c2, None, face_to(V(0, s, 0), (0, 0, -1)), 0.2, "satin")
        turn(t, k, rot(rx=90))
        return t.build()
    return f


def spaghetti():
    """a big plate of spaghetti with tomato sauce, 0.42 across"""
    t = Toy("soNoodles")
    lathe(t, [(0, 0), (0.12, 0), (0.17, 0.02), (0.215, 0.05), (0.21, 0.056), (0.16, 0.028), (0, 0.016)], [WHITE, WHITE, WHITE, SEA, SEA, WHITE, WHITE], seg=36)
    rnd = np.random.default_rng(4)
    for i in range(34):
        a, r, y = rnd.uniform(0, TAU), rnd.uniform(0.03, 0.13), rnd.uniform(0.02, 0.085)
        P = [V(math.cos(a + k * 0.9) * r * (1 + 0.25 * math.sin(k * 2 + i)), max(0.028, y + 0.018 * math.sin(k * 1.7 + i) - r * 0.18), math.sin(a + k * 0.9) * r * (1 + 0.2 * math.cos(k * 1.6 + i))) for k in range(6)]
        t.tube(spline(P, 22), 0.0062, ("#ffe08a", "#ffd56c", "#ffe9a6")[i % 3], seg=6, mat="gloss")
    t.shape(lambda p: ell((0, 0.088, 0), (0.085, 0.026, 0.08))(p) + 0.006 * np.sin(p[:, 0] * 90) * np.sin(p[:, 2] * 80), "#e2452f", vox=0.009, mat="gloss", adapt=0.0, near=((0, 0.09, 0), 0.12))
    for x, z in ((-0.03, 0.02), (0.035, -0.01), (0.0, 0.045)):
        t.ball((x, 0.118, z), 0.024, "#a8562f", None, "gloss", seg=12)
    for a in (0.4, 2.2):
        t.puffy("leaf", (0.02 * math.cos(a), 0.142, 0.02 * math.sin(a)), 0.03, "#4fae4f", None, face_to(V(0, 1, 0.2), (math.cos(a), 0, math.sin(a))), 0.15, "satin")
    return t.build()


def pancake():
    """0.34 across, its middle at 0"""
    t = Toy("soPancake")
    lathe(t, [(0, -0.012), (0.15, -0.012), (0.168, 0.0), (0.158, 0.012), (0.12, 0.013), (0, 0.013)], ["#e0983f", "#e0983f", "#ffd98a", "#e8a94e", "#d18a34", "#dd9a42"], seg=30, mat="satin")
    for i in range(9):
        a = i * 2.4
        t.ball((math.cos(a) * 0.035 * math.sqrt(i + 0.5), 0.0125, math.sin(a) * 0.035 * math.sqrt(i + 0.5)), (0.012, 0.002, 0.010), "#c47a2a", None, "satin", seg=8)
    return t.build()


def stack():
    """a plate with a stack of pancakes, jam and strawberries, 0.4 across, 0.24 high"""
    t = Toy("soStack")
    lathe(t, [(0, 0), (0.11, 0), (0.17, 0.018), (0.205, 0.035), (0.20, 0.041), (0.15, 0.024), (0, 0.014)], [WHITE, WHITE, WHITE, SEA, SEA, WHITE, WHITE], seg=36)
    for i in range(6):
        y, dx, dz = 0.032 + i * 0.026, 0.012 * math.sin(i * 2.2), 0.012 * math.cos(i * 1.7)
        lathe(t, [(0, y - 0.012), (0.145, y - 0.012), (0.158, y), (0.148, y + 0.012), (0, y + 0.013)], ["#e0983f", "#e0983f", "#ffd98a", "#e8a94e", "#dd9a42"], (dx, 0, dz), 28, "satin")
    t.shape(lambda p: smin(ell((0, 0.180, 0), (0.09, 0.012, 0.085))(p), smin(cap((0.07, 0.178, 0.03), (0.150, 0.10, 0.07), 0.014, 0.018)(p), cap((-0.03, 0.178, 0.07), (-0.05, 0.11, 0.152), 0.014, 0.018)(p), 0.02), 0.02), "#d8304a", vox=0.008, mat="gloss", adapt=0.0, near=((0.03, 0.14, 0.05), 0.2))
    for x, z in ((-0.02, 0.0), (0.03, 0.02), (0.005, -0.035)):
        t.ball((x, 0.208, z), (0.024, 0.028, 0.024), "#ff3f5a", None, "gloss", seg=12); t.puffy("flower", (x, 0.234, z), 0.016, "#55b95c", None, face_to(V(0, 1, 0), (0, 0, -1)), 0.2, "satin", n=20)
    return t.build()


def pan():
    """a frying pan, 0.42 across, the handle points to -z, its inside bottom at y 0.012"""
    t = Toy("soPan")
    lathe(t, [(0, 0), (0.17, 0), (0.205, 0.045), (0.21, 0.05), (0.20, 0.05), (0.165, 0.012), (0, 0.012)], ["#4a4258"] * 3 + ["#8a80a0"] + ["#5a5068"] * 3, seg=32, mat="gloss")
    t.tube(spline([(0, 0.035, -0.20), (0, 0.055, -0.27), (0, 0.065, -0.44)], 10), 0.020, "#ff7fb4", seg=10, mat="gloss", flat=0.7)
    return t.build()


def fish_basin():
    """Mia's wash basin: a shell on a foot, 0.9 wide, its edge at y 0.78; the tap is a golden fish, water comes out of its mouth at (0, 1.03, 0.10)"""
    t = Toy("soBasin")
    lathe(t, [(0.0, 0.0), (0.20, 0.0), (0.18, 0.05), (0.09, 0.12), (0.075, 0.35), (0.12, 0.55), (0.20, 0.62)], "#f3fbff", (0, 0, 0), 28, "gloss", smooth=24)
    n = 13
    def bowl(u, v):
        a = u * TAU
        r = (0.18 + 0.28 * np.sin(np.clip(v, 0, 1) * math.pi / 2)) * (1 + 0.035 * np.cos(a * n) * v)
        return np.stack([np.sin(a) * r * 1.0, 0.58 + 0.20 * v ** 1.6, np.cos(a) * r * 0.78], 1)
    t.grid(bowl, n * 8, 8, lambda u, v, p: mix("#8fd3ff", "#ffffff", np.clip(0.45 + 0.4 * np.cos(u * TAU * n), 0, 1)), None, "gloss", closed=True, centre=lambda p: p * V(0, 1, 0))
    t.grid(lambda u, v: bowl(u, v) * V(0.955, 1, 0.955) + V(0, 0.012, 0), n * 8, 8, "#f8fdff", None, "gloss", closed=True, centre=lambda p: p * V(3, 1, 3) + V(0, -0.2, 0))
    t.tube(bowl(np.arange(130) / 130, np.ones(130)) * V(0.978, 1, 0.978) + V(0, 0.006, 0), 0.016, "#ffffff", seg=8, mat="gloss", closed=True)
    # the fish stands on its tail behind the bowl and spits
    bx(t, (0, 0.80, -0.33), (0.16, 0.03, 0.07), "#f3fbff", 0.02, "gloss")
    B = Skin("#ffc23f", k=0.03, vox=0.0085)
    P = spline([(0, 0.84, -0.33), (0, 0.95, -0.36), (0, 1.07, -0.30), (0, 1.12, -0.18), (0, 1.08, -0.06)], 9)
    for i, r in enumerate((0.030, 0.045, 0.062, 0.074, 0.080, 0.082, 0.076, 0.062, 0.044)):
        B.add(ell(P[i], r))
    B.cut(ell((0, 1.063, -0.02), (0.024, 0.024, 0.035)), 0.006, "#c4503f")
    B.paint("#ff9a3d", lambda p: 0.6 * step(0.3, 0.8, np.sin(p[:, 1] * 85) * np.sin(p[:, 0] * 90 + 1.5)))
    t.skin(B, (-0.13, 0.78, -0.48), (0.13, 1.24, 0.03), ao=False, mat="gloss")
    t.tube(ring_path(0.029, 0.026, 18, (0, 1.066, -0.020), "xy"), 0.011, "#ff7f6a", seg=7, mat="gloss", closed=True)
    for s in S2:
        q = V(s * 0.062, 1.135, -0.105)
        t.ball(q, (0.022, 0.030, 0.030), "#ffffff", None, "gloss", seg=14); t.ball(q + V(s * 0.012, 0.0, 0.012), (0.012, 0.018, 0.018), "#2a1d2c", None, "gloss", seg=12); t.ball(q + V(s * 0.022, 0.008, 0.022), 0.005, "#ffffff", None, "glow", seg=6)
        t.puffy("leaf", (s * 0.105, 1.045, -0.21), 0.075, "#ff9a3d", None, rot(ry=s * 65, rz=s * 60), 0.2, "gloss")  # fins
        t.puffy("leaf", (s * 0.055, 0.85, -0.355), 0.085, "#ff9a3d", None, rot(rz=s * 70), 0.2, "gloss")  # tail
        R_.shell(t, (s * 0.20, 0.85, -0.31), 0.055, "#ff9cc8", rot(rx=-20), n=5, nu=12, nv=3, feet=0)  # two shells to turn the water on
    t.puffy("leaf", (0, 1.215, -0.235), 0.075, "#ff9a3d", None, rot(ry=90, rz=35), 0.25, "gloss")
    return t.build()


def bedhead(name, cols, seed):
    """hair after a night: tufts that stand up all over; hangs on the head bone (origin = the joint of the head, as for crowns)"""
    def f():
        t = Toy(name)
        rnd = np.random.default_rng(seed)
        for i in range(9):
            az = (i / 9) * 360 + rnd.uniform(-14, 14)
            el = rnd.uniform(48, 74)
            a, e = math.radians(az), math.radians(el)
            d = V(math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e))
            c = V(0, 0.235, 0.0)
            r = 0.215
            side = unit(np.cross(d, V(0.2, 1, 0.1))) * rnd.choice((-1, 1))
            L = rnd.uniform(0.09, 0.17)
            t.lock([c + d * r, c + d * (r + L * 0.45) + side * L * 0.12, c + d * (r + L * 0.8) + side * L * 0.45, c + d * (r + L * 0.86) + side * L * 0.85], 0.021, cols[i % 2], None, out=lambda q, d=d: np.tile(d, (len(q), 1)), tip=cols[2], shine=cols[3], thick=0.6)
        return t.build()
    return f


CAST = {"miaEma": mia_ema, "nurru": nurru}
CROWNS = {}
PROPS = {"soRoom": room_mia, "soKitchen": blue("soKitchen", R_.room_dining), "soBed": blue("soBed", R_.bed), "soNight": blue("soNight", R_.nightstand), "soRug": blue("soRug", R_.rug), "soTable": blue("soTable", R_.table_dining),
         "soCase": case, "soLid": case_lid, "soFolded": folded, "soSlippers": slippers_pair, "nurruCurl": nurru_curl, "soFort": fort, "soCushA": cushion("soCushA", "#ffb3d6", "#ffffff"), "soCushB": cushion("soCushB", "#8fd3ff", "#ffffff"),
         "soMattress": bed_low, "soWallMia": outside("soWallMia", "#cfeaff", "#b4dcf9", "#a8cfec", "#52aaf2", 2.6, side=3.2), "soWallCastle": outside("soWallCastle", "#f3bcd8", "#e8a3c8", "#c986ad", "#b06fe0", 3.6, stones=True, side=3.2),
         "soTorch": torch, "soFeather": feather, "soPillowA": loose_pillow("soPillowA", "#ffe3f1", "#ff8fc0", "heart"), "soPillowB": loose_pillow("soPillowB", "#d9efff", "#ffd84a", "star"),
         "soNoodles": spaghetti, "soPancake": pancake, "soStack": stack, "soPan": pan, "soBasin": fish_basin,
         "soHeadFrida": bedhead("soHeadFrida", ("#6a3f24", "#7a4b2c", "#935e38", "#c98f5c"), 3), "soHeadMia": bedhead("soHeadMia", ("#e6bd5e", "#ecc76a", "#f9dd98", "#fff3cc"), 8)}
