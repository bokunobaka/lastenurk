"""Printsess Frida arsti juures: Doctor Liis, Frida's own teddy (with joints), the waiting room, the doctor's room and what is in them,
the playground and the clinic from outside. Everything soft, round and in friendly colours: this book takes away the fear of the doctor."""
from girl import *
import frida as F_
from family import top_shape, coat, front_line, ring_neck, hat_line, belt
from rooms import (lathe, bx, slab, relief, mould, ring_path, pillow, bowlet, bud, turn, again, shaded, Polys, wall, wallpaper, checks, boards, shell_common, on_wall, in_window,
                   WALLS, BACK, LEFT, RIGHT, X0, ZB, FRIEZE, FLOWER)
import outdoors as O_

GOLD, WHITE, PEARLY = "#ffc83d", "#ffffff", "#fff6ee"
AQUA, AQUA2, MINT, MINT2 = "#5fc6d8", "#b9ecf2", "#8fdcc0", "#d3f4e6"
PINK, ROSY, LILAC, SUN, SKYB = "#ff8fc0", "#ff5c8a", "#b48cf0", "#ffd447", "#6cbcf5"
STEEL, WOOD, WOOD2 = "#dfe7f2", "#e8b577", "#c98a4a"
RAINBOW = ("#ff6f8f", "#ffa64d", "#ffdc4f", "#7fd68a", "#6cbcf5", "#b48cf0")


def rr(w, h, r, n=4):
    """the outline of a rounded rectangle, half sizes w and h"""
    return V(*[(sx * (w - r) + math.cos(a) * r, sy * (h - r) + math.sin(a) * r)
               for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, n + 1))])


def star5(n=30, deep=0.52, soft=0.75):
    """a star with round points"""
    a = np.arange(n) / n * TAU + math.pi / 2
    k = np.abs(((np.arange(n) / n * 5 + 0.5) % 1) - 0.5) * 2
    r = deep + (1 - deep) * k ** (1 / soft)
    return np.stack([np.cos(a) * r, np.sin(a) * r], 1).astype(F)


# ================================================================== Doctor Liis
LIIS_H = ("#a04c22", "#b65e2c", "#cf7d43", "#f3b683")


def liis_hair(t, b):
    """swept to both sides from a soft parting, a braided bun high at the back"""
    H, H1, H2, SH_ = LIIS_H
    hair_cap(t, H, front=1.50, dark="#6d2f13")
    knot = scalp(180, 50, 1.10)
    for s in S2:
        for i in range(13):
            k = i / 12
            az, el = 6 + 78 * k ** 0.9, 46 - 54 * k ** 1.3
            p = [scalp(s * az, el, 0.975), scalp(s * (az + 20), el + 9 - 4 * k, 1.055), scalp(s * (az + (178 - az) * 0.55), el + (52 - el) * 0.55 + 4, 1.075), scalp(s * 160, 48, 1.07), knot]
            t.lock(p, 0.038, (H, H1)[i % 2], "head", tip=H, shine=SH_, thick=0.42)
        for j in range(6):
            t.lock([scalp(s * (92 + 17 * j), -25, 1.0), scalp(s * (116 + 12 * j), 12, 1.055), knot], 0.042, (H1, H)[j % 2], "head", tip=H, shine=SH_, thick=0.36)
        # a soft fringe over the forehead's side and one loose curl before the ear
        t.lock([scalp(s * 4, 52, 1.02), scalp(s * 24, 40, 1.10), scalp(s * 46, 22, 1.11), scalp(s * 66, 6, 1.10), scalp(s * 78, -6, 1.12)], 0.036, H1, "head", tip=H2, shine=SH_, thick=0.45)
        t.lock([scalp(s * 60, 20, 1.04), scalp(s * 74, 0, 1.10), V(s * 0.355, 1.20, 0.10), V(s * 0.330, 1.12, 0.125), V(s * 0.356, 1.06, 0.105), V(s * 0.338, 1.02, 0.118)], 0.017, H1, "head", tip=H2, shine=SH_)
    c = knot + V(0, 0.035, -0.045)
    n = unit(V(0, 0.75, -1))
    R = face_to(n, (0, 1, 0))
    t.ball(c, (0.085, 0.085, 0.07), H, "head", "hair", R=R, seg=16)
    t.braid(np.array([c + R @ V(math.cos(a) * 0.082, math.sin(a) * 0.082, 0.006 - 0.012 * a) for a in np.linspace(0, TAU * 1.04, 30)]), 0.047, H1, "head", tip=H2, shine=SH_)
    t.braid(np.array([c + R @ V(math.cos(a) * 0.042, math.sin(a) * 0.042, 0.055) for a in np.linspace(0, TAU, 22)]), 0.034, H, "head", tip=H1, shine=SH_)
    t.tube([knot + R @ V(math.cos(a) * 0.092, math.sin(a) * 0.092, -0.028) for a in np.arange(24) / 24 * TAU], 0.013, AQUA, "head", seg=8, mat="satin", closed=True)
    # a hair clip: two daisies over her left ear
    for az, el, r, col in ((60, 36, 0.05, WHITE), (75, 25, 0.038, "#ffb3d2")):
        q = scalp(az, el, 1.155)
        Q = face_to(unit(q - HEAD))
        t.puffy(FLOWER, q, r, col, "head", Q, 0.25, "satin", tip="#fff0f6")
        t.ball(q + Q @ V(0, 0, r * 0.24), (r * 0.3, r * 0.3, r * 0.18), SUN, "head", "gloss", R=Q, seg=10)


def glasses(t, b=None):
    """round glasses with a thin rosy frame"""
    C = "#ff6f98"
    P = {}
    for s in S2:
        c, _ = eye_at_[s]
        q = c + V(s * 0.0015, -0.001, 0.036)
        R = face_to(unit(V(s * 0.20, -0.02, 1)))
        A = np.arange(40) / 40 * TAU
        t.tube([q + R @ V(math.cos(a) * 0.0590, math.sin(a) * 0.0600, 0) for a in A], 0.0042, C, "head", seg=8, mat="gloss", closed=True)
        P[s] = (q, R)
        out = q + R @ V(s * 0.0590, 0.012, 0)
        t.tube(spline([out, out + V(s * 0.022, 0.0, -0.028), V(s * 0.207, 1.226, 0.08), V(s * 0.219, 1.220, 0.0)], 16), 0.0038, C, "head", seg=6, mat="gloss")
        t.ball(out + V(s * 0.004, 0, -0.002), 0.0065, SUN, "head", "metal", seg=8)
    a, b_ = (P[s][0] + P[s][1] @ V(-s * 0.0590, 0.012, 0) for s in (-1, 1))
    t.tube(spline([a, (a + b_) / 2 + V(0, 0.007, 0.010), b_], 10), 0.0042, C, "head", seg=8, mat="gloss")


def disc_piece(t, c, R, bone=None, r=0.034, color=ROSY):
    """the part of a stethoscope that listens: +z of R is the side that touches"""
    lathe_ = [(0, -0.017), (0.012, -0.017), (0.014, -0.010), (r * 0.8, -0.006), (r, -0.001), (r, 0.006), (r * 0.94, 0.0095), (r * 0.8, 0.0095), (0, 0.0085)]
    k = len(t.pieces)
    lathe(t, lathe_, (STEEL, STEEL, STEEL, STEEL, color, color, color, WHITE, WHITE), (0, 0, 0), 24, "gloss", R=R @ rot(rx=90))
    turn(t, k, None, c)
    t.ball(V(*c) + R @ V(0, 0, -0.018), (0.013, 0.013, 0.006), STEEL, bone, "metal", R=R, seg=10)
    if bone:
        for i in range(k, len(t.pieces)):
            p = list(t.pieces[i])
            p[3] = {bone: np.ones(len(p[0]), dtype=F)}
            t.pieces[i] = tuple(p)


def liis_clothes(t, b):
    W, W2, BLUE, PALE = "#ffffff", "#eef6fb", "#5fb8e0", "#bfe9f8"
    # the dress under the coat: sky blue with little daisies and a frill
    D = Skirt([(0.672, 0.10), (0.655, 0.12), (0.60, 0.148), (0.48, 0.198), (0.36, 0.236), (0.262, 0.262)], folds=12, amp=0.012)
    D.cloth(t, BLUE, v0=0.45, tip=PALE, nv=8, deep=0.68)
    t.ruffle(D.path(0.98, 0.0, 240), lambda p: p * V(1, 0, 1) * 0.5 + V(0, -1, 0), 0.042, "#ffffff", skirt_w, waves=44, amp=0.009, nv=2, per=4, tip="#ffd3e4")
    t.tube(D.path(0.98, 0.004), 0.0055, PINK, skirt_w, seg=6, mat="satin", closed=True)
    for i in range(18):
        q, R = D.spot((i + 0.5) / 18, 0.86 + 0.05 * (i % 2), 0.002)
        t.puffy(FLOWER, q, 0.0155, WHITE, skirt_w, R, 0.22, "satin")
        t.ball(q + R @ V(0, 0, 0.003), (0.005, 0.005, 0.003), SUN, skirt_w, "gloss", R=R, seg=6)
    # the white coat, open at the neck
    sh = top_shape(0.026, 0.019)
    lapel = lambda y: 0.012 + 0.075 * step(0.775, 0.975, y)
    sh.paint(BLUE, lambda p: step(0.004, -0.004, np.abs(p[:, 0]) - lapel(p[:, 1])) * (p[:, 2] > 0) * step(0.772, 0.784, p[:, 1]))
    sh.paint("#d5e6f0", lambda p: 0.7 * step(0.03, 0.0, np.abs(np.abs(p[:, 0]) - 0.135)) * step(0.84, 0.78, p[:, 1]))  # soft shadow under the arms
    prof = [(0.676, 0.122), (0.655, 0.146), (0.61, 0.163), (0.54, 0.192), (0.45, 0.222), (0.375, 0.244)]
    S, f = coat(t, W, prof, sh, mat="satin", neck=0.985, folds=9, amp=0.009, tip=W, deep=0.86)
    t.tube(S.path(0.985, 0.002), 0.006, AQUA2, skirt_w, seg=6, mat="satin", closed=True)
    L = np.array([onto(f, 0.0, y)[0] + V(0, 0, 0.002) for y in np.linspace(0.775, 0.665, 6)] + [S.at([0.0], [v], 0.004)[0] for v in np.linspace(0.1, 0.985, 8)])
    t.tube(L, 0.0036, "#cfe0ec", lambda p: skirt_or(p), seg=6, mat="satin")
    for y in (0.755, 0.705):
        q, nn = onto(f, 0.018, y)
        t.puffy("round", q + nn * 0.001, 0.0125, AQUA, torso_w, face_to(nn), 0.4, "gloss")
    for v in (0.24, 0.5):
        q, R = S.spot(0.016, v, 0.003)
        t.puffy("round", q, 0.0125, AQUA, skirt_w, R, 0.4, "gloss")
    # the back: a half belt with two buttons and a pleat with a little bow
    U = np.linspace(0.37, 0.63, 22)
    for v0, r in ((0.05, 0.0125), (0.095, 0.0125)):
        t.tube(S.at(U, np.full(22, v0), 0.004), r, W2, skirt_w, seg=8, mat="satin")
    t.tube(S.at(U, np.full(22, 0.135), 0.013), 0.0036, AQUA, skirt_w, seg=5, mat="satin")
    t.tube(S.at(U, np.full(22, 0.01), 0.013), 0.0036, AQUA, skirt_w, seg=5, mat="satin")
    for u in (0.385, 0.615):
        q, R = S.spot(u, 0.072, 0.018)
        t.puffy("round", q, 0.0125, AQUA, skirt_w, R, 0.4, "gloss")
    t.tube(S.at(np.full(12, 0.5), np.linspace(0.16, 0.985, 12), 0.003), 0.0036, "#cfe0ec", skirt_w, seg=6, mat="satin")
    q, R = S.spot(0.5, 0.072, 0.02)
    k = len(t.pieces)
    t.bow(tuple(q), 0.05, AQUA2, "hips" if "hips" in b else "chest", R, tails=0.8, edge="#ffffff", knot=AQUA)
    weigh(t, k, skirt_w)
    for s in S2:  # the turned-down collar: a flat band that follows the opening
        ys = np.linspace(0.776, 0.985, 12)
        inner = np.array([onto(f, s * float(lapel(np.array([y]))[0]), y)[0] for y in ys])
        def lap(u, v, s=s, inner=inner, ys=ys):
            p = np.stack([np.interp(u, np.linspace(0, 1, 12), inner[:, i]) for i in range(3)], 1)
            w = 0.006 + 0.052 * np.interp(u, [0, 0.25, 0.62, 0.66, 0.78, 1], [0.0, 0.45, 1.0, 0.55, 0.95, 0.8])
            y = np.interp(u, np.linspace(0, 1, 12), ys)
            q = np.array([onto(f, float(a), float(c))[0] for a, c in zip(p[:, 0] + s * w * v, y - 0.004 * v)])
            return q + V(0, 0, 1) * (0.006 + 0.004 * np.sin(v * math.pi))[:, None]
        t.grid(lap, 22, 4, lambda u, v, p: shaded(W2, 0.94 + 0.06 * np.sin(v * math.pi)), "chest", "satin", centre=lambda p: p - V(0, 0, 1))
        t.tube(lap(np.linspace(0, 1, 24), np.ones(24)), 0.003, "#c4dcea", "chest", seg=5, mat="satin")
        c = arm_ring(s, 0.915, 0.0505)
        t.tube(c, 0.0125, W2, "fore" + LR[s], seg=10, mat="satin", closed=True)
        t.tube(arm_ring(s, 0.873, 0.0515), 0.0042, AQUA, "fore" + LR[s], seg=6, mat="satin", closed=True)
        # big pockets
        q, R = S.spot((s * 0.12) % 1, 0.47, 0.005)
        k = len(t.pieces)
        slab(t, rr(0.050, 0.047, 0.016), 0.009, W2, q, R, "satin", 0.004)
        t.tube([q + R @ V(x, 0.036, 0.007) for x in (-0.047, 0, 0.047)], 0.0045, AQUA, skirt_w, seg=6, mat="satin")
        t.puffy("heart", q + R @ V(0, -0.006, 0.004), 0.016, "#ffa9c8" if s < 0 else SUN, skirt_w, R, 0.3, "satin")
        weigh(t, k, skirt_w)
        earring(t, s, "#ffd447", "round", 0.012)
    # her blouse: a round neck with a string of beads
    N = around(0.955, 0.03, 60)
    necklace(t, y=0.945, drop=0.004, r=0.0056, gap=0.0128, every=(4, 0.0066, "#5fc6d8", "gloss"))
    # breast pocket with two pens and a little torch; the badge with a heart
    q, nn = onto(f, -0.088, 0.812)
    R = face_to(nn)
    k = len(t.pieces)
    slab(t, rr(0.030, 0.029, 0.009), 0.007, W2, q + nn * 0.002, R, "satin", 0.003)
    for x, c, h in ((-0.014, SKYB, 0.030), (0.0, PINK, 0.036), (0.014, "#7fd68a", 0.028)):
        a = q + R @ V(x, 0.012, 0.001)
        t.tube([a, a + R @ V(0, h, 0.001)], 0.0045, c, "chest", seg=8, mat="gloss")
        t.ball(a + R @ V(0, h, 0.001), 0.0052, WHITE, "chest", "gloss", seg=8)
    weigh(t, k, "chest")
    q, nn = onto(f, 0.092, 0.822)
    R = face_to(nn)
    k = len(t.pieces)
    slab(t, rr(0.036, 0.026, 0.009), 0.007, "#fff3f8", q + nn * 0.003, R, "gloss", 0.003)
    t.tube([q + R @ V(*p, 0.008) for p in rr(0.036, 0.026, 0.009)], 0.0028, PINK, "chest", seg=5, mat="gloss", closed=True)
    t.puffy("heart", q + R @ V(-0.014, 0, 0.007), 0.0135, ROSY, "chest", R, 0.35, "gloss")
    for y in (0.007, -0.003):
        t.tube([q + R @ V(0.006, y, 0.008), q + R @ V(0.027, y, 0.008)], 0.0018, "#8fa7bd", "chest", seg=5)
    weigh(t, k, "chest")
    # the stethoscope round her neck: its own bone, so that it can vanish while she uses another one
    b["steth"] = ("chest", (0, 0.95, 0))
    g = lambda p: torso_d(p, False) - 0.034
    on = lambda x, y, k=0.010: onto(g, x, y)[0] + V(0, 0, k)
    for s in S2:
        P = [V(0, 1.006, -0.082), V(s * 0.062, 1.000, -0.064), V(s * 0.098, 0.985, 0.0), on(s * 0.088, 0.935), on(s * 0.060, 0.87, 0.013), on(s * 0.026, 0.80, 0.015), on(0, 0.765, 0.015)]
        t.tube(spline(P, 34), 0.0074, "#ff6f98", "steth", seg=8, mat="gloss")
    t.ball(on(0, 0.765, 0.015), 0.0115, STEEL, "steth", "metal", seg=10)
    q = on(0.026, 0.655, 0.040)
    t.tube(spline([on(0, 0.765, 0.015), on(0.008, 0.735, 0.017), on(0.022, 0.70, 0.022), q - V(0, 0, 0.012)], 14), 0.0074, "#ff6f98", "steth", seg=8, mat="gloss")
    disc_piece(t, q, face_to(V(0.1, 0.05, 1)), "steth", 0.030, "#ff6f98")
    # stockings
    for s in S2:
        k = Skin("#fff0e6", k=0.02, vox=0.012, wsoft=0.02)
        k.add(cap((s * 0.07, 0.56, 0), (s * 0.078, 0.3, 0.004), 0.068, 0.052), "leg" + LR[s]).add(cap((s * 0.078, 0.3, 0.004), (s * 0.08, 0.075, 0), 0.052, 0.038), "shin" + LR[s])
        t.skin(k, (s * 0.08 - 0.09, 0, -0.1), (s * 0.08 + 0.09, 0.5, 0.1), ao=False, mat="velvet")


def skirt_or(p):
    a, b = torso_w(p), skirt_w(p)
    k = step(0.645, 0.60, p[:, 1])
    out = {n: w * (1 - k) for n, w in a.items()}
    for n, w in b.items():
        out[n] = out.get(n, 0) + w * k
    return out


def weigh(t, k, bone):
    """every piece from number k on hangs on a bone (or weights)"""
    for i in range(k, len(t.pieces)):
        p = list(t.pieces[i])
        p[3] = bone(p[0]) if callable(bone) else {bone: np.ones(len(p[0]), dtype=F)}
        t.pieces[i] = tuple(p)


def liis_shoes(t, b):
    for s in S2:
        rim, f = shoe(t, s, "#5fc6d8", sole="#ffffff", heel=0.012, off=0.011)
        t.tube(rim, 0.0055, WHITE, "foot" + LR[s], seg=6, mat="satin", closed=True)
        q, R = shoe_strap(t, s, f, 0.04, "#3fa9bd", w=0.009)
        c, nn = F_.onto_top(f, s * 0.085, 0.088)
        t.puffy("heart", c, 0.017, WHITE, "foot" + LR[s], face_to(unit(nn), (0, 0.5, -1)), 0.3, "gloss")


def liis():
    return girl("liis", tone="#ffd9c2", iris="#3f8a5a", brow="#8a4420", lips="#e8697f", head=0.87, hair=liis_hair, dress=liis_clothes, shoes=liis_shoes, extra=glasses, skirt=True, legs=False)


# ================================================================== Frida's teddy, with joints
def bear():
    """sits on y 0, looks to +z, 0.41 high. Bones: head, armL, armR, legL, legR, smile, mouth (open), eyeL, eyeR"""
    t = Toy("bear")
    M, L, D = "#c08246", "#f3d5a8", "#7a4a24"
    B = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.02, -0.01)), "head": ("body", (0, 0.212, 0)), "smile": ("head", (0, 0.257, 0.11)), "mouth": ("head", (0, 0.250, 0.112))}
    s = Skin(M, k=0.02, vox=0.0105, wsoft=0.012)
    s.add(ell((0, 0.13, -0.01), (0.098, 0.115, 0.088)), "body")
    s.add(ell((0, 0.29, 0.005), (0.104, 0.094, 0.092)), "head", 0.018); s.add(ell((0, 0.27, 0.082), (0.047, 0.038, 0.036)), "head", 0.012)
    for q in S2:
        n = LR[q]
        B |= {"arm" + n: ("body", (q * 0.088, 0.186, 0.0)), "leg" + n: ("body", (q * 0.062, 0.05, 0.02))}
        s.add(ell((q * 0.08, 0.374, -0.002), (0.041, 0.043, 0.022)), "head", 0.012)
        s.add(cap((q * 0.088, 0.185, 0.0), (q * 0.145, 0.098, 0.045), 0.034, 0.036), "arm" + n, 0.008)
        s.add(cap((q * 0.062, 0.05, 0.03), (q * 0.095, 0.046, 0.125), 0.043, 0.041), "leg" + n, 0.012)
        s.add(ell((q * 0.1, 0.056, 0.15), (0.041, 0.052, 0.026), rot(ry=q * 12)), "leg" + n, 0.015)
    s.blob(L, ell((0, 0.27, 0.105), (0.044, 0.036, 0.034)), 0.006)
    for q in S2:
        s.blob(L, ell((q * 0.08, 0.374, 0.025), (0.026, 0.028, 0.016)), 0.006)
        s.blob("#ff9fb0", ell((q * 0.077, 0.268, 0.07), 0.018), 0.012)
        s.blob(L, ell((q * 0.146, 0.092, 0.075), (0.02, 0.022, 0.018)), 0.008)
    s.blob("#dba566", ell((0, 0.135, 0.075), (0.066, 0.08, 0.03)), 0.012)
    d = s.d
    s.d = lambda p: d(p) + 0.0016 * np.sin(p[:, 0] * 210) * np.sin(p[:, 1] * 230 + 1) * np.sin(p[:, 2] * 220)
    t.skin(s, (-0.21, -0.02, -0.12), (0.21, 0.44, 0.2), ao=False, mat="velvet")
    for q in S2:
        p, n = onto(d, q * 0.042, 0.312)
        B["eye" + LR[q]] = ("head", tuple(p))
        e = "eye" + LR[q]
        t.ball(p, (0.0145, 0.0155, 0.009), "#2b1d2e", e, "eye", face_to(n), seg=14)
        t.ball(p + n * 0.0062 + V(0.004, 0.005, 0), (0.004, 0.004, 0.002), WHITE, e, "glow", seg=6)
        t.tube([onto(d, q * (0.042 + 0.014 * k), 0.338 + 0.004 * (1 - k * k))[0] for k in np.linspace(-1, 1, 5)], 0.0025, D, "head", seg=5)
        c = V(q * 0.1055, 0.058, 0.1735)
        R = rot(ry=q * 12)
        t.ball(c, (0.029, 0.037, 0.005), L, "leg" + LR[q], "velvet", R, seg=14)
        t.puffy("heart", c + V(0, 0, 0.004), 0.017, "#ff7fb4", "leg" + LR[q], R, 0.25, n=14)
    p, n = onto(d, 0, 0.286)
    t.puffy("heart", p, 0.0165, "#5a2f1c", "head", face_to(n), 0.5, "gloss", n=16, stretch=(1.2, 0.95))
    st = lambda P, bone, col=D, r=0.0024: t.tube([onto(d, x, y)[0] + onto(d, x, y)[1] * 0.001 for x, y in P], r, col, bone, seg=5)
    st([(0, 0.274), (0, 0.262)], "head")
    for q in S2:
        st([(0, 0.260), (q * 0.008, 0.2525), (q * 0.018, 0.2535), (q * 0.028, 0.261)], "smile")
    p, n = onto(d, 0, 0.250)  # "aaa"
    R = face_to(n)
    t.ball(p, (0.0185, 0.0165, 0.004), "#7d2a3d", "mouth", "skin", R, seg=16)
    t.ball(p + R @ V(0, -0.007, 0.0022), (0.0115, 0.0068, 0.003), "#ff8f9c", "mouth", "satin", R, seg=12)
    t.tube([p + R @ V(math.cos(a) * 0.0185, math.sin(a) * 0.0165, 0.001) for a in np.arange(20) / 20 * TAU], 0.0024, D, "mouth", seg=5, closed=True)
    for y in np.linspace(0.335, 0.368, 5):
        st([(-0.006, y), (0.006, y + 0.003)], "head", "#e3b277", 0.0019)
    p, n = onto(d, 0.034, 0.145)
    R = face_to(n) @ rot(rz=-8)
    t.puffy("heart", p + n * 0.001, 0.034, "#ff5f9f", "body", R, 0.2, "satin", tip="#ff8cc0")
    ring = [V(math.sin(a) * 0.076, 0.214 - 0.008 * math.cos(a), math.cos(a) * 0.072 + 0.002) for a in np.linspace(0, TAU, 25)[:-1]]
    t.tube(ring, 0.0125, "#b48cff", "body", seg=6, mat="satin", closed=True)
    t.bow((0.0, 0.208, 0.086), 0.062, "#c7a2ff", "body", rot(rx=8), tails=0.85, edge="#ffd84f", knot="#ffd84f")
    return t.build(B)


# ================================================================== the doctor's things
def steth_piece():
    """origin = the side that touches (looks to +z); the tube starts at (0, 0.035, -0.02)"""
    t = Toy("stethPiece")
    disc_piece(t, (0, 0, -0.0095), I3_, None, 0.036, "#ff6f98")
    t.tube(spline([(0, 0, -0.028), (0, 0.012, -0.032), (0, 0.04, -0.026)], 8), 0.0065, STEEL, seg=8, mat="metal")
    t.puffy("heart", (0, 0, -0.033), 0.012, SUN, None, rot(ry=180), 0.3, "gloss")
    return t.build()


I3_ = np.eye(3, dtype=F)


def steth_ears():
    """hangs from both ears under the chin, in the head bone's place (0, 1.03, 0); the tube goes on from (0, -0.115, 0.205)"""
    t = Toy("stethEars")
    for s in S2:
        P = spline([(s * 0.226, 0.166, 0.004), (s * 0.248, 0.120, 0.032), (s * 0.222, 0.035, 0.105), (s * 0.120, -0.055, 0.185), (s * 0.022, -0.100, 0.205)], 26)
        t.tube(P, 0.0062, STEEL, seg=8, mat="metal")
        t.ball((s * 0.223, 0.168, 0.002), (0.013, 0.015, 0.015), "#ff6f98", None, "gloss", seg=12)
    t.tube([(-0.03, -0.098, 0.205), (0.03, -0.098, 0.205)], 0.010, "#ff6f98", seg=8, mat="gloss")
    t.tube([(0, -0.098, 0.205), (0, -0.12, 0.205)], 0.009, "#ff6f98", seg=8, mat="gloss")
    return t.build()


def otoscope():
    """a little lamp for ears and throats: held at y 0, the light comes out at (0, 0.105, 0.075) towards +z"""
    t = Toy("otoscope")
    lathe(t, [(0, -0.075), (0.014, -0.074), (0.017, -0.06), (0.0165, 0.03), (0.0145, 0.075), (0.0, 0.078)], ("#ff7fb0", "#ff7fb0", PINK, PINK, WHITE, WHITE), seg=16)
    for y in (-0.035, -0.02, -0.005):
        t.tube(ring_path(0.0172, 0.0172, 18, (0, y, 0), "zx"), 0.0022, AQUA, seg=5, mat="gloss", closed=True)
    t.ball((0, 0.103, 0.0), (0.026, 0.030, 0.026), WHITE, None, "gloss", seg=16)
    k = len(t.pieces)
    lathe(t, [(0.024, 0.0), (0.021, 0.02), (0.012, 0.062), (0.0125, 0.068)], (SUN, SUN, "#ffe58a", "#ffe58a"), seg=18, R=rot(rx=90), c=(0, 0.105, 0.008))
    t.ball((0, 0.105, 0.074), (0.011, 0.011, 0.004), "#fffbd8", None, "glow", seg=12)
    t.puffy("star", (0.0, 0.106, -0.024), 0.014, SUN, None, rot(ry=180), 0.3, "gloss")
    return t.build()


def hammer():
    """the soft knee hammer: held at y 0, the pink head at y 0.17, it knocks with its -z edge and its +z edge"""
    t = Toy("hammerKnee")
    t.tube(spline([(0, -0.07, 0), (0, 0.03, 0), (0, 0.165, 0)], 10), [0.0105, 0.0115, 0.011, 0.0095, 0.008, 0.0075, 0.0075, 0.0075, 0.0075, 0.0075], STEEL, seg=10, mat="metal")
    lathe(t, [(0, -0.082), (0.012, -0.08), (0.0155, -0.06), (0.014, 0.0), (0.0105, 0.012)], (AQUA, AQUA, "#8fe0ea", "#8fe0ea", AQUA), seg=14)
    A = V((-0.072, -0.012), (0.072, -0.012), (0.080, 0.002), (0.074, 0.014), (0.026, 0.046), (0.0, 0.052), (-0.026, 0.046), (-0.074, 0.014), (-0.080, 0.002))
    slab(t, A, 0.044, PINK, (0, 0.165, 0), rot(ry=90), "satin", 0.009, mid=(0, 0.016), side="#ffb3d2")
    for s in S2:
        t.puffy("heart", (s * 0.0215, 0.181, 0), 0.016, WHITE, None, rot(ry=90 * s), 0.25, "gloss")
    return t.build()


def syringe():
    """a friendly little one, 0.15 long, the soft tip at the origin looking to -y: sky blue with a star, a pink plunger with a heart"""
    t = Toy("syringeToy")
    lathe(t, [(0.0022, 0.0), (0.0045, 0.004), (0.0065, 0.016), (0.008, 0.022)], WHITE, seg=10)
    lathe(t, [(0.0, 0.021), (0.013, 0.022), (0.0195, 0.029), (0.0195, 0.094), (0.026, 0.096), (0.026, 0.102), (0.0, 0.102)], ("#a9def5", "#a9def5", "#c9eefb", "#c9eefb", WHITE, WHITE, WHITE), seg=20)
    lathe(t, [(0.0085, 0.10), (0.0085, 0.127), (0.024, 0.130), (0.025, 0.137), (0.0, 0.139)], PINK, seg=18)
    t.puffy("star", (0, 0.062, 0.0185), 0.0155, SUN, None, None, 0.3, "gloss")
    for y in (0.041, 0.083):
        t.tube(ring_path(0.0198, 0.0198, 18, (0, y, 0), "zx"), 0.0016, SKYB, seg=5, mat="gloss", closed=True)
    t.puffy("heart", (0, 0.139, 0), 0.013, WHITE, None, rot(rx=-90), 0.25, "gloss")
    return t.build()


def plaster():
    """bent round an arm that runs along y (radius 0.046); its middle at (0, 0, 0.046) looks to +z"""
    t = Toy("plasterStar")
    r = 0.0465
    def fn(u, v, k=0.0, half=0.98, h=0.0225):
        a = (2 * u - 1) * half
        e = np.sqrt(np.clip(1 - np.clip((np.abs(2 * u - 1) - 0.78) / 0.22, 0, 1) ** 2, 0, 1))
        z = 0.0035 * np.sin(np.clip(v, 0, 1) * math.pi) ** 0.3 + k
        return np.stack([np.sin(a) * (r + z), (2 * v - 1) * h * (0.45 + 0.55 * e), np.cos(a) * (r + z)], 1)
    t.grid(fn, 36, 8, "#ff4f97", None, "satin", centre=lambda p: p * V(0, 1, 0))
    t.grid(lambda u, v: fn(u, v, 0.002, 0.40, 0.0215), 14, 8, "#ff86b8", None, "satin", centre=lambda p: p * V(0, 1, 0))
    for a, c, q in ((0.0, SUN, 0.019), (0.66, "#ffffff", 0.0105), (-0.66, "#ffffff", 0.0105)):
        t.puffy(star5(), (math.sin(a) * (r + 0.005), 0, math.cos(a) * (r + 0.005)), q, c, None, rot(ry=math.degrees(a)), 0.22, "gloss")
    return t.build()


def sticker(name, kind, color, rim=WHITE):
    """a sticker with a smile, 0.1 wide, flat on z 0, looks to +z"""
    def f():
        t = Toy(name)
        A = star5() if kind == "star" else outline(kind, 28)
        slab(t, A * 0.056, 0.004, rim, (0, 0, 0.002), None, "gloss", 0.0015)
        t.puffy(A, (0, 0, 0.004), 0.045, color, None, None, 0.14, "gloss")
        y = 0.006 if kind == "heart" else 0.0
        for s in S2:
            t.ball((s * 0.0115, y + 0.003, 0.0105), (0.0032, 0.0042, 0.0016), "#4a2a3a", None, "eye", seg=8)
            t.ball((s * 0.0185, y - 0.005, 0.0095), (0.0036, 0.0026, 0.0012), "#ff8fa8", None, "satin", seg=8)
        t.tube([(x, y - 0.0070 + 62 * x * x, 0.0108) for x in np.linspace(-0.0085, 0.0085, 7)], 0.0011, "#4a2a3a", seg=5)
        return t.build()
    return f


def sticker_sheet():
    """a card with six stickers, 0.24 x 0.30, held at its lower edge"""
    t = Toy("stickerSheet")
    slab(t, rr(0.12, 0.15, 0.02), 0.006, "#ffffff", (0, 0.13, 0), None, "gloss", 0.002)
    t.tube([V(*p, 0.004) + V(0, 0.13, 0) for p in rr(0.112, 0.142, 0.016)], 0.0022, "#ffb3d2", seg=5, closed=True)
    for i, (k, c) in enumerate((("star", SUN), ("heart", ROSY), ("flower", LILAC), ("star", SKYB), ("heart", "#ffa64d"), ("star", "#7fd68a"))):
        q = V(((i % 2) - 0.5) * 0.105, 0.215 - (i // 2) * 0.088, 0.003)
        t.puffy(star5() if k == "star" else k, q, 0.037, c, None, None, 0.14, "gloss")
        for s in S2:
            t.ball(q + V(s * 0.009, 0.003, 0.0055), (0.0026, 0.0034, 0.0014), "#4a2a3a", None, "eye", seg=6)
        t.tube([q + V(x, -0.0062 + 75 * x * x, 0.0058) for x in np.linspace(-0.007, 0.007, 5)], 0.001, "#4a2a3a", seg=4)
    return t.build()


def toy_steth_piece():
    t = Toy("toyStethPiece")
    t.puffy("heart", (0, 0, -0.012), 0.044, "#b48cf0", None, None, 0.3, "gloss", tip="#cdb0ff")
    t.puffy("heart", (0, 0, -0.012), 0.044, "#b48cf0", None, rot(ry=180), 0.3, "gloss", tip="#cdb0ff")
    t.puffy(star5(), (0, 0.001, -0.026), 0.017, SUN, None, rot(ry=180), 0.3, "gloss")
    return t.build()


def bag_ema():
    """a handbag, handle at y 0, the bag hangs below: 0.30 wide"""
    t = Toy("bagEma")
    f = lambda p: smax(ell((0, -0.24, 0), (0.165, 0.115, 0.07))(p), p[:, 1] + 0.165, 0.02)
    t.shape(f, "#ff9cc6", None, vox=0.011, mat="satin", near=((0, -0.24, 0), 0.2), paint=[("#ff7fb4", lambda p: step(-0.27, -0.33, p[:, 1]))])
    t.tube([(math.cos(a) * 0.155 * 0.92, -0.168, math.sin(a) * 0.058) for a in np.arange(30) / 30 * TAU], 0.0095, GOLD, seg=8, mat="metal", closed=True)
    t.tube(spline([(-0.115, -0.17, 0), (-0.09, -0.05, 0), (0, 0.0, 0), (0.09, -0.05, 0), (0.115, -0.17, 0)], 22), 0.0095, "#c23a78", seg=8, mat="satin")
    t.bow((0, -0.215, 0.066), 0.06, WHITE, None, rot(rx=-12), tails=0.8, edge="#ffd3e4", knot=GOLD)
    return t.build()


# ================================================================== toys of the waiting room
from xmas import STROKES
DIGITS = {"0": [[(-0.6, 0.5), (-0.35, 0.95), (0.35, 0.95), (0.6, 0.5), (0.6, -0.5), (0.35, -0.95), (-0.35, -0.95), (-0.6, -0.5), (-0.6, 0.5)]], "1": [[(-0.45, 0.5), (0.1, 0.95), (0.1, -0.95)]],
          "2": [[(-0.6, 0.55), (-0.3, 0.95), (0.35, 0.95), (0.6, 0.5), (0.3, 0.0), (-0.6, -0.95), (0.65, -0.95)]], "3": [[(-0.55, 0.75), (0, 0.95), (0.5, 0.6), (0, 0.05), (0.6, -0.45), (0, -0.95), (-0.6, -0.7)]],
          "4": [[(0.35, -0.95), (0.35, 0.95), (-0.6, -0.35), (0.65, -0.35)]],
          "9": [[(0.55, 0.45), (0.2, 0.0), (-0.4, 0.1), (-0.55, 0.55), (-0.2, 0.95), (0.35, 0.9), (0.55, 0.45), (0.45, -0.5), (0.0, -0.95), (-0.45, -0.8)]],
          "8": [[(0, 0.05), (-0.5, 0.4), (-0.3, 0.9), (0.3, 0.9), (0.5, 0.4), (0, 0.05), (-0.6, -0.4), (-0.3, -0.95), (0.3, -0.95), (0.6, -0.4), (0, 0.05)]]}


def cube(name, c1, c2, pic):
    """a building block, 0.25 high, a picture on every side"""
    def f():
        t = Toy(name)
        h = 0.125
        bx(t, (0, h, 0), (h, h, h), c1, 0.018, "gloss")
        for R in (rot(), rot(ry=90), rot(ry=180), rot(ry=-90), rot(rx=-90)):
            c = V(0, h, 0) + R @ V(0, 0, h)
            t.tube([c + R @ V(x, y, 0.0005) for x, y in rr(0.098, 0.098, 0.02, 2)], 0.006, c2, seg=5, mat="gloss", closed=True)
            t.puffy(star5() if pic == "star" else FLOWER if pic == "flower" else pic, c, 0.064, WHITE, None, R, 0.16, "gloss", tip="#fff6e0")
        return t.build()
    return f


def bead_maze():
    """the toy every waiting room has: a low table with bent wires and wooden beads. Table top at y 0.42"""
    t = Toy("beadMaze")
    slab(t, ring_path(0.46, 0.34, 32)[:, :2], 0.05, "#ffd98a", (0, 0.40, 0), rot(rx=-90), "gloss", 0.014, side="#ffb84d")
    for x in S2:
        for z in S2:
            t.tube([(x * 0.27, 0.38, z * 0.19), (x * 0.33, 0.0, z * 0.24)], 0.026, RAINBOW[(x + 1) + (z + 1) // 2], seg=10, mat="gloss", r1=0.019)
    W = [(RAINBOW[0], [(-0.36, 0.42, 0.05), (-0.30, 0.72, 0.0), (-0.12, 0.60, 0.05), (0.0, 0.82, 0.02), (0.16, 0.66, -0.05), (0.30, 0.74, 0.0), (0.36, 0.42, 0.02)]),
         (RAINBOW[4], [(-0.26, 0.42, -0.16), (-0.24, 0.62, -0.14), (-0.05, 0.92, -0.10), (0.10, 0.62, -0.15), (0.22, 0.86, -0.12), (0.27, 0.42, -0.16)]),
         (RAINBOW[3], [(-0.24, 0.42, 0.2), (-0.16, 0.58, 0.2), (0.0, 0.50, 0.16), (0.10, 0.66, 0.2), (0.24, 0.42, 0.19)])]
    for i, (c, P) in enumerate(W):
        Q = spline(P, 44)
        t.tube(Q, 0.0085, c, seg=7, mat="gloss")
        for j, k in enumerate((0.10, 0.165, 0.42, 0.485, 0.80) if i != 2 else (0.2, 0.32, 0.72)):
            q = along(Q, [k])[0]
            d = unit(along(Q, [k + 0.01])[0] - q)
            col = RAINBOW[(i * 2 + j + 1) % 6]
            if j % 2:
                t.ball(q, 0.034, col, None, "gloss", seg=12)
            else:
                lathe(t, [(0, -0.028), (0.026, -0.026), (0.034, -0.015), (0.034, 0.015), (0.026, 0.026), (0, 0.028)], col, q, 14, R=face_to(d) @ rot(rx=90))
    return t.build()


def little_chair(name, c, c2, deco):
    """a chair for children: seat at y 0.44, 0.52 wide, looks to +z"""
    def f():
        t = Toy(name)
        for x in S2:
            for z in S2:
                t.tube([(x * 0.19, 0.40, z * 0.17), (x * 0.225, 0.0, z * 0.205)], 0.028, WHITE, seg=10, mat="gloss", r1=0.02)
                t.ball((x * 0.225, 0.012, z * 0.205), (0.026, 0.014, 0.026), c2, None, "gloss", seg=8)
        slab(t, rr(0.26, 0.235, 0.09), 0.05, c2, (0, 0.395, 0), rot(rx=-90), "gloss", 0.012)
        pillow(t, (0, 0.425, 0.0), (0.245, 0.032, 0.22), c, trim=WHITE, n=12)
        A = V(*[(-0.25, -0.07), (0.25, -0.07)] + [(math.cos(a) * 0.25, 0.27 + math.sin(a) * 0.17) for a in np.linspace(0, math.pi, 13)])
        slab(t, A, 0.05, c, (0, 0.46, -0.215), rot(rx=-8), "gloss", 0.016, mid=(0, 0.2), side=c2)
        t.puffy(star5() if deco == "star" else FLOWER if deco == "flower" else deco, V(0, 0.46, -0.215) + rot(rx=-8) @ V(0, 0.24, 0.026), 0.095, WHITE, None, rot(rx=-8), 0.18, "gloss", tip="#fff2d8")
        return t.build()
    return f


def bench_wait():
    """a soft sofa for grown-ups: seat y 0.52, 1.0 wide"""
    t = Toy("sofaWait")
    bx(t, (0, 0.22, 0), (0.52, 0.12, 0.33), "#8b6bd8", 0.05, "satin")
    pillow(t, (0, 0.40, 0.03), (0.47, 0.13, 0.33), "#b99cf5", trim="#dcccff", n=14)
    k = len(t.pieces)
    pillow(t, (0, 0, 0), (0.50, 0.13, 0.34), "#a985ef", trim="#dcccff", n=14)
    turn(t, k, rot(rx=78), (0, 0.73, -0.26))
    for s in S2:
        t.shape(cap((s * 0.52, 0.52, -0.22), (s * 0.52, 0.50, 0.26), 0.085), "#a985ef", None, vox=0.016, mat="satin", near=((s * 0.52, 0.5, 0), 0.42))
        bx(t, (s * 0.52, 0.27, 0.02), (0.075, 0.23, 0.29), "#9a78e6", 0.04, "satin")
        t.puffy("heart", (s * 0.52, 0.50, 0.345), 0.045, SUN, None, None, 0.25, "satin")
        for z in S2:
            t.ball((s * 0.45, 0.05, z * 0.26), (0.04, 0.05, 0.04), GOLD, None, "metal", seg=10)
    pillow(t, (0.31, 0.68, 0.0), (0.15, 0.06, 0.15), "#ffd98a", rot(rx=62, rz=-10), trim=WHITE, n=8)
    return t.build()


def book_(t, c, w, h, d, color, R=None, page=WHITE):
    R = I3_ if R is None else R
    P = lambda *q: V(*c) + R @ V(*q)
    bx(t, P(0, 0, 0), (w * 0.93, h * 0.94, d * 0.72), page, 0.003, "skin", R)
    for s in S2:
        bx(t, P(0, 0, s * d * 0.85), (w, h, d * 0.15), color, 0.003, "gloss", R)
    bx(t, P(-w * 0.97, 0, 0), (w * 0.06, h, d), color, 0.004, "gloss", R)


def book_box():
    """a low rack with picture books, 1.0 wide, 0.62 high, open to the front"""
    t = Toy("bookRack")
    bx(t, (0, 0.03, 0), (0.52, 0.03, 0.2), WHITE, 0.012, "gloss")
    for s in S2:
        slab(t, V((-0.2, 0), (0.2, 0), (0.2, 0.22), (0.1, 0.34), (-0.05, 0.60), (-0.12, 0.66), (-0.2, 0.62)), 0.04, MINT, (s * 0.52, 0, 0), rot(ry=-90), "gloss", 0.01, mid=(-0.03, 0.25), side="#6cc7a6")
    for j, (y, z) in enumerate(((0.10, 0.10), (0.30, -0.02))):
        bx(t, (0, y, z), (0.5, 0.012, 0.075), WHITE, 0.006, "gloss")
        bx(t, (0, y + 0.03, z + 0.075), (0.5, 0.03, 0.01), "#ffd98a", 0.005, "gloss")
        for i in range(4):
            c = RAINBOW[(i * 2 + j * 3) % 6]
            q, R = V(-0.36 + 0.24 * i, y + 0.145, z - 0.012), rot(rx=-20)
            book_(t, q, 0.095, 0.125, 0.016, c, R)
            t.puffy((star5(), "heart", FLOWER, "round")[(i + j) % 4], q + R @ V(0, 0.01, 0.0165), 0.045, WHITE if i % 2 else SUN, None, R, 0.15, "gloss")
            t.tube([q + R @ V(-0.05, -0.075, 0.0165), q + R @ V(0.05, -0.075, 0.0165)], 0.005, WHITE, seg=5)
    return t.build()


def fish_tank():
    """an aquarium on a white cupboard, 1.7 wide; water from y 0.74 to 1.52 (fish swim at x -0.68..0.68, z -0.1..0.1)"""
    t = Toy("fishTank")
    bx(t, (0, 0.34, 0), (0.88, 0.30, 0.27), WHITE, 0.03, "gloss", low="#e6f3f8")
    for s in S2:
        slab(t, rr(0.36, 0.22, 0.04), 0.02, "#d9f3f8", (s * 0.42, 0.34, 0.275), None, "gloss", 0.008)
        t.puffy("heart", (s * 0.10, 0.36, 0.292), 0.032, PINK, None, None, 0.4, "gloss")
        for z in S2:
            t.ball((s * 0.76, 0.03, z * 0.18), (0.05, 0.035, 0.05), GOLD, None, "metal", seg=10)
    bx(t, (0, 0.67, 0), (0.92, 0.035, 0.30), AQUA, 0.02, "gloss")
    # inside: a blue back wall that gets lighter upwards, sand, stones, weeds, a castle, a treasure
    t.grid(lambda u, v: np.stack([(u - 0.5) * 1.70, 0.71 + 0.84 * v, 0 * u - 0.235], 1), 12, 8, lambda u, v, p: mix("#3fa9dc", "#c4f0ff", v), None, "skin", centre=(0, 1.1, -9))
    sand = lambda x, z: 0.755 + 0.035 * np.sin(x * 5 + 1) + 0.015 * np.sin(x * 13 + z * 9)
    t.grid(lambda u, v: np.stack([(u - 0.5) * 1.70, sand((u - 0.5) * 1.7, v), -0.23 + 0.46 * v], 1), 40, 5, lambda u, v, p: mix("#ffe3a6", "#fff3cf", 0.5 + 0.5 * np.sin(p[:, 0] * 40) * np.sin(p[:, 2] * 50)), None, "skin", centre=(0, -5, 0))
    t.grid(lambda u, v: np.stack([(u - 0.5) * 1.70, 0.70 + (sand((u - 0.5) * 1.7, 1.0) - 0.70) * v, 0 * u + 0.23], 1), 40, 1, "#ffe3a6", None, "skin", centre=(0, 0.7, -3))
    rnd = np.random.default_rng(4)
    for i in range(16):
        x, z = rnd.uniform(-0.78, 0.78), rnd.uniform(-0.05, 0.19)
        t.ball((x, float(sand(x, 0.5)) + 0.01, z), (0.03 + 0.02 * rnd.random(), 0.02, 0.026), ("#ffb3d2", "#c9b6ff", "#ffffff", "#a9e6d2")[i % 4], None, "gloss", seg=8)
    for i, x in enumerate((-0.74, -0.62, -0.50, 0.30, 0.66, 0.76)):
        for j in range(3):
            H = 0.30 + 0.32 * rnd.random()
            k = np.linspace(0, 1, 9)
            t.lock(np.stack([x + 0.04 * (j - 1) + 0.035 * np.sin(k * 6 + i + j), 0.76 + H * k, np.full(9, -0.12 + 0.05 * j) + 0.02 * np.sin(k * 5)], 1), 0.024, ("#4fbf7a", "#8fdc6a", "#2fa88a")[(i + j) % 3], None, out=lambda p: 0 * p + V(0, 0, 1), tip="#c6f08a", thick=0.3, mat="satin")
    for x, w, h, c, r in ((-0.02, 0.055, 0.20, "#ffc4dc", LILAC), (0.10, 0.045, 0.14, "#ffd9ea", ROSY), (-0.13, 0.042, 0.13, "#ffd9ea", ROSY)):
        lathe(t, [(w, 0), (w, h), (w * 1.2, h), (w * 1.2, h + 0.02), (w * 1.0, h + 0.02)], c, (x, 0.75, -0.13), 14)
        lathe(t, [(w * 1.25, h + 0.02), (w * 0.5, h + 0.07), (0.0, h + 0.13)], r, (x, 0.75, -0.13), 14)
        t.ball((x, 0.75 + h * 0.55, -0.13 + w), (w * 0.35, w * 0.5, 0.006), "#8a5fa8", None, "skin", seg=10)
    # glass: only its edges and two bright streaks; a lid with a lamp
    for x in S2:
        for z in S2:
            bx(t, (x * 0.862, 1.12, z * 0.245), (0.014, 0.42, 0.014), WHITE, 0.006, "gloss")
    for y in (0.715, 1.555):
        t.tube([V(x * 0.862, y, z * 0.245) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 0.016, WHITE, seg=6, mat="gloss", closed=True)
    bx(t, (0, 1.595, 0), (0.90, 0.035, 0.28), AQUA, 0.025, "gloss")
    t.tube([(-0.74, 1.548, 0.02), (0.74, 1.548, 0.02)], 0.018, "#fffbe0", seg=8, mat="glow")
    t.grid(lambda u, v: np.stack([(u - 0.5) * 1.70, 0.74 + 0.78 * v, 0 * u + 0.236], 1), 2, 2, "#d9f6ff", None, "tulle", centre=(0, 1.1, -9))
    for i, x in enumerate((-0.6, 0.05, 0.6)):
        t.puffy((star5(), "heart", star5())[i], (x, 1.595, 0.28), 0.03, (SUN, PINK, SUN)[i], None, None, 0.3, "gloss")
    return t.build()


def fish(name, c, c2, stripes):
    """a round little fish, 0.2 long, swims to +x"""
    def f():
        t = Toy(name)
        s = Skin(c, k=0.02, vox=0.009)
        s.add(ell((0, 0, 0), (0.075, 0.056, 0.034))).add(ell((0.045, -0.002, 0), (0.038, 0.034, 0.026)))
        if stripes:
            s.paint(c2, lambda p: step(0.010, 0.004, np.abs(np.abs(p[:, 0] - 0.0) - 0.022)))
        else:
            s.paint(c2, lambda p: step(0.0, -0.03, p[:, 1]))
        t.skin(s, (-0.1, -0.08, -0.06), (0.1, 0.08, 0.06), ao=False, mat="gloss")
        for A, q in ((V((0, 0), (-0.055, 0.05), (-0.075, 0.03), (-0.055, 0), (-0.075, -0.03), (-0.055, -0.05)), (-0.062, 0, 0)), (V((0.03, 0), (0.0, 0.045), (-0.035, 0.04), (-0.04, 0)), (0, 0.046, 0)), (V((0.02, 0), (-0.03, 0), (-0.03, -0.028)), (0, -0.046, 0))):
            slab(t, A, 0.008, c2, q, None, "satin", 0.003, mid=tuple(A.mean(0)))
        for z in S2:
            t.ball((0.044, 0.014, z * 0.029), (0.015, 0.016, 0.007), WHITE, None, "gloss", seg=12)
            t.ball((0.048, 0.014, z * 0.0345), (0.0085, 0.0095, 0.004), "#2b1d2e", None, "eye", seg=10)
            t.ball((0.050, 0.018, z * 0.0375), (0.003, 0.003, 0.0015), WHITE, None, "glow", seg=5)
            t.tube([(0.062 + 0.008 * math.cos(a), -0.012 + 0.008 * math.sin(a), z * 0.021) for a in np.linspace(-2.6, -0.6, 6)], 0.0018, "#b8405a", seg=5)
        return t.build()
    return f


# ------------------------------------------------ friendly animal faces, for pictures on the wall
def animal(t, kind, c, r, R=None):
    R = I3_ if R is None else R
    P = lambda x, y, z=0.0: V(*c) + R @ (V(x, y, z) * r)
    b = lambda x, y, z, rx, ry, rz, col, mat="satin", rz_=0, seg=16: t.ball(P(x, y, z), (rx * r, ry * r, rz * r), col, None, mat, R=R @ rot(rz=rz_), seg=seg)
    col, inn, muz = {"bunny": ("#fff4f8", "#ffb3d2", "#ffffff"), "elephant": ("#a9c4ee", "#ffc4dc", "#a9c4ee"), "lion": ("#ffcf6a", "#ff9c4a", "#fff0cf"), "frog": ("#8fdc7a", "#c9f2a8", "#c9f2a8"), "cat": ("#ffb877", "#ffd9e6", "#fff3e2"),
                     "bear": ("#d79a5c", "#ffd9b0", "#ffe9c9"), "giraffe": ("#ffd97a", "#f0a04c", "#fff0cf")}[kind]
    if kind == "bunny":
        for s in S2:
            b(s * 0.34, 0.92, 0, 0.19, 0.52, 0.1, col, rz_=-s * 8); b(s * 0.34, 0.92, 0.07, 0.10, 0.38, 0.06, inn, rz_=-s * 8)
    if kind == "elephant":
        for s in S2:
            b(s * 0.86, 0.12, -0.05, 0.42, 0.52, 0.1, col); b(s * 0.86, 0.12, 0.03, 0.28, 0.36, 0.06, inn)
    if kind == "lion":
        for i in range(14):
            a = TAU * i / 14
            b(math.cos(a) * 0.74, math.sin(a) * 0.74, -0.06, 0.26, 0.24, 0.12, "#f08a3c" if i % 2 else "#ffa552", seg=10)
    if kind == "frog":
        for s in S2:
            b(s * 0.42, 0.62, 0.02, 0.27, 0.27, 0.2, col)
    if kind in ("cat",):
        for s in S2:
            slab(t, V((-0.24, -0.1), (0.24, -0.1), (0.08, 0.42), (-0.02, 0.44)) * r, 0.1 * r, col, P(s * 0.48, 0.62), R @ rot(rz=-s * 18), "satin", 0.03 * r)
            slab(t, V((-0.13, -0.05), (0.13, -0.05), (0.04, 0.26), (-0.01, 0.27)) * r, 0.12 * r, inn, P(s * 0.48, 0.62), R @ rot(rz=-s * 18), "satin", 0.02 * r)
    if kind in ("bear", "lion"):
        for s in S2:
            b(s * 0.58, 0.60, 0.05, 0.25, 0.25, 0.1, col); b(s * 0.58, 0.60, 0.12, 0.14, 0.14, 0.06, inn)
    if kind == "giraffe":
        for s in S2:
            t.tube([P(s * 0.22, 0.6), P(s * 0.27, 1.02)], 0.055 * r, "#e8a34e", seg=8); b(s * 0.27, 1.06, 0, 0.10, 0.10, 0.1, "#a8642c")
            b(s * 0.72, 0.42, -0.02, 0.27, 0.13, 0.08, col, rz_=s * 18); b(s * 0.72, 0.42, 0.04, 0.16, 0.07, 0.05, inn, rz_=s * 18)
    b(0, 0, 0, 0.76 if kind != "giraffe" else 0.58, 0.70 if kind != "giraffe" else 0.76, 0.20, col, seg=24)
    if kind == "giraffe":
        for x, y in ((-0.36, 0.42), (0.38, 0.2), (0.12, 0.58), (-0.42, -0.02)):
            b(x, y, 0.13, 0.11, 0.09, 0.05, inn, seg=8)
        b(0, -0.42, 0.08, 0.50, 0.34, 0.20, muz)
    elif kind == "elephant":
        t.tube([P(*q) for q in spline([(0, -0.02, 0.2), (0.0, -0.40, 0.27), (0.04, -0.72, 0.24), (0.22, -0.92, 0.22), (0.38, -0.80, 0.22)], 16)], [0.20 * r - 0.09 * r * k for k in np.linspace(0, 1, 16)], col, seg=12, mat="satin")
    elif kind != "frog":
        b(0, -0.24, 0.12, 0.34, 0.25, 0.16, muz)
    ey, ex = (0.66, 0.42) if kind == "frog" else (0.14, 0.30)
    for s in S2:
        z = 0.21 if kind == "frog" else 0.155
        b(s * ex, ey, z, 0.085, 0.10, 0.05, "#3a2638", "eye", seg=12); b(s * ex + 0.025, ey + 0.035, z + 0.05, 0.026, 0.026, 0.012, WHITE, "glow", seg=6)
        b(s * 0.50, -0.14, 0.11, 0.13, 0.09, 0.05, "#ff9fb8")
    y0 = -0.44 if kind == "giraffe" else -0.24
    if kind == "frog":
        t.tube([P(x, -0.12 + 0.55 * x * x - 0.10, 0.20 - 0.12 * x * x) for x in np.linspace(-0.42, 0.42, 11)], 0.026 * r, "#4a8a3c", seg=6)
    elif kind != "elephant":
        b(0, y0 + 0.13, 0.27, 0.085, 0.06, 0.04, "#ff8fb0" if kind in ("bunny", "cat") else "#7a4630", "gloss", seg=10)
        for s in S2:
            t.tube([P(s * 0.13 * (1 - math.cos(a)) / 1.0, y0 + 0.06 - 0.09 * math.sin(a), 0.285) for a in np.linspace(0, math.pi * 0.62, 7)], 0.02 * r, "#7a4630", seg=5)


def framed(t, c, w, h, R, frame, back, kind):
    """a picture: a rounded frame, a coloured ground and a face"""
    P = lambda *q: V(*c) + R @ V(*q)
    slab(t, rr(w, h, 0.05), 0.03, back, P(0, 0, 0.015), R, "skin", 0.004)
    t.tube([P(*q, 0.03) for q in rr(w, h, 0.05, 6)], 0.026, frame, seg=8, mat="gloss", closed=True)
    for i, (x, y) in enumerate(((-0.75, 0.78), (0.78, 0.7), (-0.8, -0.72), (0.76, -0.78))):
        t.puffy(star5() if i % 2 else FLOWER, P(x * w * 0.93, y * h * 0.93, 0.030), 0.028, WHITE, None, R, 0.2, "satin")
    animal(t, kind, P(0, -h * 0.10, 0.045), min(w, h) * 0.60, R)


# ================================================================== the two rooms
def cloud_flat(t, q, R, r, color=WHITE):
    for i, (x, y, k) in enumerate(((-0.95, -0.1, 0.55), (-0.35, 0.2, 0.75), (0.35, 0.28, 0.72), (0.95, -0.08, 0.55), (0, -0.18, 0.75), (0.55, -0.2, 0.6), (-0.6, -0.22, 0.6))):
        relief(t, "round", V(*q) + R @ V(x * r, y * r, 0.0014 * i), k * r, color, R, 0.006, inset=0.94)


def room_wait():
    """the waiting room: sky-coloured walls with clouds, a rainbow, pictures of animals"""
    t = Toy("roomWait")
    mids = wallpaper(t, "#d3f0f7", "#c6eaf4", .46, .9)
    for w, x, i in mids:
        for k in range(4):
            y = 1.35 + k * .62 + (.31 if i % 2 else 0)
            if y > 3.4 or (w is BACK and (in_window(x, y, .25) or -4.0 < x < 1.5 and y < 3.25)):
                continue
            q, R = on_wall(w, x, y)
            if (i + k) % 3 == 0:
                cloud_flat(t, q, R, .11)
            else:
                relief(t, star5(20) if (i + k) % 3 == 1 else outline("heart", 14), q, .042, ("#ffe27a", "#ffc4dc")[(i + k) % 3 - 1], R, .006)
    # the rainbow over the chairs
    P = Polys()
    cx, cy, r0 = -2.35, 1.42, 1.52
    for j, c in enumerate(RAINBOW):
        a = np.linspace(0, math.pi, 41)
        r1, r2 = r0 - .115 * j, r0 - .115 * (j + 1)
        for u, v in zip(a[:-1], a[1:]):
            P.add(V(*[(cx + math.cos(b) * r, cy + math.sin(b) * r, ZB + .006) for b, r in ((u, r1), (v, r1), (v, r2), (u, r2))]), V(0, 0, 1), hexc(c) * 0.55 + 0.45 * hexc("#ffffff"))
    P.put(t, "skin")
    for s in S2:
        cloud_flat(t, (cx + s * (r0 - .34), cy - .03, ZB + .012), I3_, .36)
    # animals
    framed(t, (cx, 1.88, ZB + .01), .30, .30, I3_, SUN, "#ffeaf3", "elephant")
    framed(t, (-0.35, 2.45, ZB + .01), .26, .30, I3_, "#ff8fc0", "#e6f7d9", "giraffe")
    framed(t, (0.52, 2.32, ZB + .01), .26, .26, I3_, MINT, "#fff3cf", "bunny")
    R = LEFT[0]
    for x, k, f, b in ((-1.7, "lion", SKYB, "#fff3cf"), (-0.4, "frog", "#ffa64d", "#dff3ff"), (0.9, "cat", LILAC, "#e2f6e2")):
        q, R = on_wall(LEFT, x, 2.15, .01)
        framed(t, q, .34, .34, R, f, b, k)
    for x, k, f, b in ((1.3, "bear", PINK, "#e2f3ff"), (0.0, "elephant", SUN, "#ffe6f0")):
        q, R = on_wall(RIGHT, x, 2.15, .01)
        framed(t, q, .34, .34, R, f, b, k)
    P = Polys()
    for w in WALLS:
        wall(P, w, w[2], w[3], 3.5, 3.62, "#ffd98a", .003)
    P.put(t, "skin")
    shell_common(t, WHITE, (.2, .95, "#fff4dc", "#fffaf0"), groove="#e6c79a")
    checks(t, "#fff6e6", "#bfead9", .62, "#ffb3d2")
    return t.build()


def room_doctor():
    """the doctor's room: mint and cream, a border of hearts and daisies"""
    t = Toy("roomDoctor")
    mids = wallpaper(t, "#bde6d5", "#a9dcc8", .46, .9)
    for w, x, i in mids:
        for k in range(4):
            y = 1.28 + k * .56 + (.28 if i % 2 else 0)
            if y > 3.2 or (w is BACK and in_window(x, y, .25)):
                continue
            q, R = on_wall(w, x, y)
            if (i + k) % 2:
                relief(t, FLOWER, q, .048, WHITE, R, .006); relief(t, outline("round", 8), q + R @ V(0, 0, .007), .015, "#ffd95c", R)
            else:
                relief(t, outline("heart", 14), q, .034, "#ffc0d6", R, .006)
    P = Polys()
    for w in WALLS:
        wall(P, w, w[2], w[3], 3.40, 3.62, "#ffd9e6", .003); wall(P, w, w[2], w[3], 3.385, 3.405, WHITE, .006)
    P.put(t, "skin")
    for w in WALLS:
        n = round((w[3] - w[2]) / .3)
        for i in range(n):
            x = w[2] + (i + .5) * (w[3] - w[2]) / n
            if w is BACK and in_window(x, 3.5, .3):
                continue
            q, R = on_wall(w, x, 3.505, .005)
            relief(t, star5(20) if i % 2 else outline("heart", 14), q, .048, "#ffd447" if i % 2 else "#ff7fa8", R, .008)
    shell_common(t, WHITE, (.2, .95, "#ffd9c4", "#ffe9da"), groove="#eeb498")
    boards(t, "#f6d9ae", "#eec793")
    return t.build()


# ================================================================== furniture of the doctor's room
def couch():
    """the examination couch: seat at y 0.66, x -1.05..1.05, z -0.40..0.40; pillow at -x, a strip of paper, a blanket with stars over its middle"""
    t = Toy("couchDoc")
    for x in S2:
        for z in S2:
            t.tube([(x * 0.80, 0.50, z * 0.27), (x * 0.86, 0.04, z * 0.30)], 0.036, WHITE, seg=12, mat="gloss", r1=0.026)
            t.ball((x * 0.863, 0.032, z * 0.302), (0.045, 0.032, 0.045), AQUA, None, "gloss", seg=12)
        t.tube([(x * 0.84, 0.17, -0.29), (x * 0.84, 0.17, 0.29)], 0.017, WHITE, seg=8, mat="gloss")
    t.tube([(-0.84, 0.17, 0), (0.84, 0.17, 0)], 0.017, WHITE, seg=8, mat="gloss")
    bx(t, (0, 0.50, 0), (1.02, 0.035, 0.37), WHITE, 0.02, "gloss", low="#d9e8ee")
    slab(t, rr(1.05, 0.40, 0.09, 6), 0.13, "#7fd6dd", (0, 0.590, 0), rot(rx=-90), "satin", 0.045, side="#5fc0cc")
    t.tube([V(x, 0.592, z) for x, z in rr(1.052, 0.402, 0.09, 6)], 0.009, WHITE, seg=6, mat="satin", closed=True)
    # paper from the roll at the head end
    def paper(u, v):
        x = -1.055 + 2.04 * u
        return np.stack([x, 0.6575 + 0.004 * np.sin(x * 23) * np.sin(v * 7) + 0.002, (v - 0.5) * 0.56], 1)
    t.grid(paper, 60, 6, lambda u, v, p: shaded("#ffffff", 0.95 + 0.05 * np.sin(p[:, 0] * 23) * np.sin(v * 7)), None, "skin", centre=(0, -9, 0))
    for s in S2:
        t.tube([(-1.10, 0.62, s * 0.33), (-1.03, 0.55, s * 0.33)], 0.012, STEEL, seg=6, mat="metal")
    t.tube([(-1.115, 0.60, -0.29), (-1.115, 0.60, 0.29)], 0.062, "#ffffff", seg=20)
    t.tube([(-1.115, 0.60, -0.35), (-1.115, 0.60, 0.35)], 0.012, STEEL, seg=8, mat="metal")
    pillow(t, (-0.76, 0.735, 0), (0.20, 0.085, 0.31), "#ffffff", rot(rz=-8), trim="#ffb3d2", dent=0.02, n=14)
    for z in (-0.16, 0, 0.16):
        t.puffy("heart", (-0.70, 0.812, z), 0.028, "#ffb3d2", None, rot(rx=-90) @ rot(rz=0), 0.15, "satin")
    # the star blanket, over the edge in front
    L = 0.36
    def cover(u, v, k=0.0):
        x = -0.50 + 1.20 * u + 0.01 * np.sin(v * 9)
        s = v * (0.70 + L)
        r = 0.035
        z = np.where(s < 0.70, -0.27 + s, 0.43 + 0.012 * np.sin(u * TAU * 5) * np.clip((s - 0.7) * 5, 0, 1))
        y = np.where(s < 0.70, 0.669, 0.669 - (s - 0.70))
        c = np.clip((s - (0.70 - r)) / (2 * r), 0, 1) * math.pi / 2  # round over the edge
        on = (s > 0.70 - r) & (s < 0.70 + r)
        z, y = np.where(on, 0.43 - r + r * np.sin(c) - 0.0, z), np.where(on, 0.669 - r + r * np.cos(c), y)
        q = np.where(s < 0.70, 1, 0)
        puff = 0.010 * np.abs(np.sin(u * math.pi * 6) * np.sin(s / (0.70 + L) * math.pi * 5)) ** 0.6 + k
        return np.stack([x, y + puff * q, z + puff * (1 - q)], 1)
    t.grid(cover, 60, 56, lambda u, v, p: shaded("#a98af0", 0.84 + 0.16 * np.abs(np.sin(u * math.pi * 6) * np.sin(v * math.pi * 5)) ** 0.5), None, "satin", centre=(0.1, 0.4, 0))
    for i in range(6):
        for j in range(5):
            u, v = (i + 0.5) / 6, (j + 0.5) / 5
            q = cover(V(u), V(v), 0.001)[0]
            s = v * (0.70 + L)
            t.puffy(star5(), q, 0.040 if (i + j) % 2 else 0.026, SUN if (i + j) % 2 else "#ffffff", None, rot(rx=-90) if s < 0.68 else I3_, 0.14, "satin")
    e = np.linspace(0, 1, 40)
    t.ruffle(cover(e, 0 * e + 1), lambda p: 0 * p + V(0, -1, 0), 0.045, "#fff3c4", waves=26, amp=0.009, closed=False, nv=2, per=4)
    for u in (0.0, 1.0):
        t.tube(cover(0 * e + u, e), 0.009, "#d9c6ff", seg=6, mat="satin")
    t.tube(cover(e, 0 * e + 1), 0.009, "#d9c6ff", seg=6, mat="satin")
    return t.build()


def step_stool():
    """two steps, 0.5 wide, 0.32 high"""
    t = Toy("stepDoc")
    for s in S2:
        slab(t, V((-0.24, 0), (0.24, 0), (0.24, 0.15), (0.03, 0.17), (0.02, 0.29), (-0.24, 0.30)), 0.035, "#ffd98a", (s * 0.235, 0, 0), rot(ry=-90), "gloss", 0.01, mid=(-0.06, 0.13), side="#ffb84d")
    for y, z in ((0.165, 0.125), (0.305, -0.11)):
        bx(t, (0, y, z), (0.27, 0.018, 0.13), WHITE, 0.012, "gloss")
        for x in (-0.13, 0, 0.13):
            t.puffy(star5(), (x, y + 0.018, z), 0.04, PINK if x else AQUA, None, rot(rx=-90), 0.08, "gloss")
    return t.build()


def giraffe_chart():
    """a wooden giraffe on the wall that shows how tall you are: 10 cm = 0.133, so 110 cm is at y 1.463. The ruler is at x 0.16"""
    t = Toy("giraffeChart")
    Y, S, D = "#ffd469", "#e8963c", "#a8642c"
    G = lambda pts, n=60: spline([(x, y, 0) for x, y in pts], n, True)[:, :2]
    # the long neck and a body with legs: one board
    A = G([(-0.40, 0.10), (-0.41, 0.42), (-0.34, 0.62), (-0.18, 0.70), (-0.145, 1.10), (-0.14, 1.70), (-0.10, 1.95), (0.06, 1.95), (0.075, 1.70), (0.08, 1.10), (0.14, 0.62), (0.13, 0.36), (0.13, 0.10), (0.03, 0.05), (0.0, 0.26), (-0.15, 0.30), (-0.24, 0.26), (-0.27, 0.05)], 84)
    slab(t, A, 0.045, Y, (0, 0, 0.03), None, "gloss", 0.012, mid=(-0.05, 0.5), side="#f0b54a")
    rnd = np.random.default_rng(2)
    for x, y, r in ((-0.32, 0.50, .055), (-0.21, 0.42, .05), (-0.09, 0.53, .06), (0.04, 0.44, .05), (-0.30, 0.36, .04), (-0.06, 0.75, .05), (0.035, 0.90, .042), (-0.085, 0.99, .046), (0.02, 1.14, .046), (-0.09, 1.27, .044), (0.02, 1.40, .046), (-0.08, 1.52, .042), (0.015, 1.66, .042), (-0.075, 1.78, .036)):
        t.puffy(np.stack([np.cos(a := np.arange(14) / 14 * TAU) * (1 + .12 * np.cos(3 * a + x * 40)), np.sin(a) * (1 + .12 * np.sin(2 * a + y * 30))], 1).astype(F), (x, y, .052), r, S, None, None, .1, "gloss")
    for x in (-0.335, 0.07):
        bx(t, (x, 0.06, .035), (.062, .05, .03), D, .02, "gloss")
    t.tube(spline([(-0.40, 0.52, .03), (-0.50, 0.42, .04), (-0.49, 0.28, .05)], 12), .013, Y, seg=8, mat="gloss"); t.ball((-0.49, 0.25, .05), (.03, .045, .025), D, None, "satin", seg=10)
    for y in np.linspace(0.72, 1.80, 12):  # mane
        t.ball((-0.158, y, .03), (.028, .05, .022), "#f08a3c", None, "satin", seg=10)
    animal(t, "giraffe", (-0.03, 2.12, .06), .235)
    t.bow((-0.03, 1.80, .06), .10, PINK, None, None, tails=.7, edge="#ffe0ec", knot=SUN)
    # the ruler
    bx(t, (.20, 1.05, .022), (.085, .92, .018), WHITE, .012, "gloss")
    t.tube([V(x + .20, y + 1.05, .042) for x, y in rr(.085, .92, .02)], .008, AQUA, seg=6, mat="gloss", closed=True)
    for cm in range(20, 145, 5):
        y = cm * .0133
        if not .16 < y < 1.93:
            continue
        big = cm % 10 == 0
        t.tube([(.122, y, .043), (.122 + (.05 if big else .028), y, .043)], .0055 if big else .004, ROSY if big else "#7f9fc0", seg=5, mat="gloss")
        if big and cm >= 80:
            for j, d in enumerate(str(cm)):
                for st in DIGITS.get(d, []):
                    t.tube([(.192 + .030 * j + a * .0105, y + b * .019, .043) for a, b in st], .0036, "#4a6aa0", seg=5, mat="gloss")
        elif big:
            t.puffy((star5(), "heart", FLOWER)[(cm // 10) % 3], (.225, y, .041), .022, RAINBOW[(cm // 10) % 6], None, None, .2, "gloss")
    return t.build()


def measure_bar():
    """slides down the ruler until it touches the head: the underside at y 0, sticks out to z 0.42"""
    t = Toy("measureBar")
    bx(t, (0.0, 0.022, 0.20), (0.15, 0.020, 0.20), PINK, 0.014, "gloss")
    bx(t, (0.12, 0.05, 0.03), (0.10, 0.06, 0.03), "#ff5c9f", 0.016, "gloss")
    t.puffy("heart", (0.12, 0.05, 0.058), 0.04, WHITE, None, None, 0.25, "gloss")
    t.puffy(star5(), (0, 0.040, 0.24), 0.075, SUN, None, rot(rx=-90), 0.14, "gloss")
    return t.build()


def mark(name, c):
    """a little flag on the ruler that shows how tall she was / is: points to -x"""
    def f():
        t = Toy(name)
        slab(t, V((-0.10, 0), (-0.055, 0.036), (0.10, 0.036), (0.10, -0.036), (-0.055, -0.036)), 0.012, c, (0, 0, 0.006), None, "gloss", 0.004)
        t.puffy("heart" if name.endswith("New") else star5(), (0.035, 0, 0.012), 0.024, WHITE, None, None, 0.2, "gloss")
        return t.build()
    return f


def scales():
    """step on it: the platform's top is at y 0.09; the dial stands beside it, its middle at (0.46, 1.16, 0.03), radius 0.2 (scalesPointer turns there)"""
    t = Toy("scalesDoc")
    slab(t, rr(0.32, 0.26, 0.09, 6), 0.07, "#ffb3d2", (0, 0.047, 0), rot(rx=-90), "gloss", 0.02, side=PINK)
    slab(t, rr(0.26, 0.20, 0.06, 6), 0.012, "#fff3f8", (0, 0.086, 0), rot(rx=-90), "satin", 0.004)
    for s in S2:
        t.puffy("oval", (s * 0.10, 0.092, 0.02), 0.085, "#ffd3e4", None, rot(rx=-90) @ rot(rz=-s * 8), 0.04, "satin")
    bx(t, (0.40, 0.045, 0), (0.10, 0.035, 0.09), PINK, 0.02, "gloss")
    t.tube([(0.46, 0.05, 0), (0.46, 0.98, 0)], 0.030, WHITE, seg=14, mat="gloss")
    for y in (0.12, 0.90):
        t.tube(ring_path(0.034, 0.034, 20, (0.46, y, 0), "zx"), 0.010, GOLD, seg=6, mat="metal", closed=True)
    c = V(0.46, 1.16, 0)
    k = len(t.pieces)
    lathe(t, [(0, -0.05), (0.20, -0.05), (0.235, -0.03), (0.24, 0.02), (0.225, 0.038), (0.205, 0.03), (0.20, 0.018), (0, 0.018)], (MINT, MINT, MINT, MINT, "#6cc7a6", "#6cc7a6", WHITE, WHITE), (0, 0, 0), 36, R=rot(rx=90))
    turn(t, k, None, c)
    for i in range(11):
        a = math.radians(210 - 24 * i)
        d = V(math.cos(a), math.sin(a), 0)
        t.tube([c + d * 0.155 + V(0, 0, 0.02), c + d * (0.185 if i % 2 else 0.19) + V(0, 0, 0.02)], 0.0055 if i % 2 == 0 else 0.0035, ROSY if i % 2 == 0 else "#7f9fc0", seg=5, mat="gloss")
    for a, q in ((150, "heart"), (90, star5()), (30, FLOWER)):
        d = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
        t.puffy(q, c + d * 0.118 + V(0, 0, 0.018), 0.024, {150: PINK, 90: SUN, 30: LILAC}[a], None, None, 0.15, "gloss")
    for s in S2:  # the dial is a cat: two ears; a smile below
        t.puffy(V((-0.6, -0.5), (0.6, -0.5), (0.25, 0.75), (-0.1, 0.8)), c + V(s * 0.155, 0.205, -0.02), 0.085, "#8fdcc0", None, rot(rz=-s * 36), 0.3, "gloss")
        t.ball(c + V(s * 0.10, -0.085, 0.02), (0.018, 0.012, 0.004), "#ffb3c8", None, "satin", seg=8)
    t.tube([c + V(x, -0.098 + 5 * x * x, 0.021) for x in np.linspace(-0.045, 0.045, 9)], 0.005, "#5a8a78", seg=5)
    return t.build()


def scales_pointer():
    t = Toy("scalesPointer")
    slab(t, V((-0.012, -0.03), (0.012, -0.03), (0.010, 0.10), (0, 0.155), (-0.010, 0.10)), 0.008, ROSY, (0, 0, 0.008), None, "gloss", 0.002)
    t.ball((0, 0, 0.010), (0.02, 0.02, 0.012), SUN, None, "gloss", seg=12)
    return t.build()


def tiny_teddy(t, c, r, col="#d79a5c", R=None):
    R = I3_ if R is None else R
    b = lambda x, y, z, rx, ry, rz, cc, m="velvet", seg=10: t.ball(V(*c) + R @ (V(x, y, z) * r), (rx * r, ry * r, rz * r), cc, None, m, R=R, seg=seg)
    b(0, 0.42, 0, 0.40, 0.44, 0.34, col, seg=14); b(0, 1.08, 0.02, 0.42, 0.38, 0.36, col, seg=14); b(0, 0.42, 0.24, 0.24, 0.27, 0.13, "#ffe3bd"); b(0, 0.98, 0.32, 0.18, 0.14, 0.12, "#ffe3bd")
    for s in S2:
        b(s * 0.34, 1.40, 0, 0.16, 0.16, 0.09, col); b(s * 0.28, 0.12, 0.34, 0.17, 0.17, 0.24, col); b(s * 0.42, 0.52, 0.16, 0.13, 0.26, 0.14, col); b(s * 0.28, 0.13, 0.56, 0.11, 0.12, 0.03, "#ffe3bd")
        b(s * 0.15, 1.16, 0.35, 0.045, 0.055, 0.03, "#2b1d2e", "eye", 8)
    b(0, 1.03, 0.43, 0.06, 0.045, 0.03, "#5a2f1c", "gloss", 8)


def cupboard():
    """a white cupboard with a teddy, jars and boxes on its shelves: 1.04 wide, 1.95 high, 0.42 deep, stands on z -0.21..0.21"""
    t = Toy("cupboardDoc")
    W, D = 0.52, 0.21
    bx(t, (0, 0.40, 0), (W, 0.34, D), WHITE, 0.02, "gloss", low="#e3f3ec")
    bx(t, (0, 1.32, -D + 0.02), (W, 0.60, 0.02), MINT2, 0.008, "skin")
    for s in S2:
        bx(t, (s * (W - 0.02), 1.32, 0), (0.022, 0.60, D), WHITE, 0.01, "gloss")
        slab(t, rr(0.225, 0.27, 0.03), 0.02, "#e9faf3", (s * 0.255, 0.40, D + 0.004), None, "gloss", 0.008)
        t.tube([V(x + s * 0.255, y + 0.40, D + 0.015) for x, y in rr(0.19, 0.235, 0.03)], 0.006, MINT, seg=5, mat="gloss", closed=True)
        t.puffy("heart", (s * 0.075, 0.42, D + 0.016), 0.03, PINK, None, None, 0.4, "gloss")
        t.ball((s * 0.42, 0.035, 0.1), (0.05, 0.04, 0.05), MINT, None, "gloss", seg=10); t.ball((s * 0.42, 0.035, -0.1), (0.05, 0.04, 0.05), MINT, None, "gloss", seg=10)
    for y in (0.75, 1.13, 1.50, 1.92):
        bx(t, (0, y, 0.0), (W + (0.03 if y in (0.75, 1.92) else -0.03), 0.018, D + (0.02 if y in (0.75, 1.92) else -0.005)), WHITE if y < 1.9 else MINT, 0.01, "gloss")
    slab(t, V(*[(-0.5, 0.0), (0.5, 0.0)] + [(0.5 * math.cos(a), 0.02 + 0.15 * math.sin(a)) for a in np.linspace(0.05, math.pi - 0.05, 15)]), 0.04, MINT, (0, 1.935, 0.17), None, "gloss", 0.012, mid=(0, 0.06))
    t.puffy("heart", (0, 2.01, 0.19), 0.055, ROSY, None, None, 0.3, "gloss")
    tiny_teddy(t, (-0.24, 0.768, 0.03), 0.185); t.bow((-0.24, 0.90, 0.10), 0.05, PINK, None, None, tails=0.6)
    # jars: cotton balls, stickers, little sticks
    def jar(x, y, r, h, lid, fill):
        lathe(t, [(0, 0), (r * 0.95, 0.0), (r, 0.01), (r, h), (r * 0.9, h + 0.005)], "#dff6fb", (x, y, 0.04), 18, "gloss")
        lathe(t, [(r * 1.05, h), (r * 1.08, h + 0.008), (r * 1.05, h + 0.03), (0.0, h + 0.045)], lid, (x, y, 0.04), 18, "gloss"); t.ball((x, y + h + 0.052, 0.04), 0.017, SUN, None, "metal", seg=8)
        for i in range(12):
            a = i * 2.4
            t.ball((x + math.sin(a) * r * 0.93, y + 0.03 + (h - 0.05) * ((i * 0.37) % 1), 0.04 + abs(math.cos(a)) * r * 0.93), (0.021,) * 3, fill[i % len(fill)], None, "satin", seg=8)
    jar(0.10, 0.768, 0.075, 0.17, PINK, (WHITE, "#fff0f6")); jar(0.32, 0.768, 0.085, 0.13, LILAC, (SUN, ROSY, SKYB, "#7fd68a"))
    for i, (x, w, h, c) in enumerate(((-0.33, 0.085, 0.09, "#ffd98a"), (-0.13, 0.075, 0.12, "#ffb3d2"), (0.05, 0.07, 0.08, AQUA2))):
        bx(t, (x, 1.148 + h, 0.03), (w, h, 0.09), c, 0.01, "satin")
        t.puffy(("heart", star5(), FLOWER)[i], (x, 1.148 + h, 0.12), 0.042, WHITE, None, None, 0.2, "gloss")
    for i, (x, h, c) in enumerate(((0.20, 0.13, ROSY), (0.30, 0.17, SKYB), (0.40, 0.11, "#7fd68a"))):
        lathe(t, [(0, 0), (0.038, 0), (0.042, 0.012), (0.042, h), (0.018, h + 0.03), (0.018, h + 0.045)], c, (x, 1.148, 0.05), 14); lathe(t, [(0.024, h + 0.045), (0.024, h + 0.08), (0, h + 0.085)], WHITE, (x, 1.148, 0.05), 12)
        t.puffy("round", (x, 1.148 + h * 0.5, 0.092), 0.026, WHITE, None, None, 0.12, "gloss", n=14)
    for i in range(6):
        c = RAINBOW[i]
        h = 0.13 + 0.03 * ((i * 7) % 3)
        book_(t, (-0.40 + 0.058 * i, 1.518 + h, 0.02), 0.10, h, 0.024, c, rot(ry=90))
    lathe(t, [(0, 0), (0.07, 0), (0.095, 0.10), (0.10, 0.12), (0.085, 0.12), (0, 0.10)], "#ffa64d", (0.25, 1.518, 0.03), 16)  # a little plant
    for i in range(9):
        a = i * 2.4
        o = V(math.sin(a), 0, math.cos(a))
        q = V(0.25, 1.62, 0.03)
        t.lock([q, q + o * 0.05 + V(0, 0.10, 0), q + o * 0.12 + V(0, 0.13 - 0.02 * (i % 3), 0)], 0.028, ("#5fbf73", "#8fdc7a")[i % 2], None, out=lambda p: 0 * p + V(0, 1, 0.3), tip="#c6f08a", thick=0.3, mat="satin")
    return t.build()


def desk():
    """a desk 1.35 wide, its top at y 0.76, looks to +z: a computer with a heart, papers, pens, a drawing"""
    t = Toy("deskDoc")
    bx(t, (0, 0.74, 0), (0.70, 0.022, 0.33), "#f3c98a", 0.014, "gloss")
    bx(t, (0.42, 0.38, 0), (0.24, 0.335, 0.29), WHITE, 0.018, "gloss", low="#e6f3f0")
    for i, y in enumerate((0.60, 0.40, 0.18)):
        slab(t, rr(0.205, 0.085 if i < 2 else 0.115, 0.02), 0.02, (AQUA2, "#ffd3e4", "#fff0b8")[i], (0.42, y, 0.292), None, "gloss", 0.007); t.puffy("heart", (0.42, y, 0.305), 0.024, (AQUA, PINK, "#ffb84d")[i], None, None, 0.4, "gloss")
    for z in S2:
        t.tube([(-0.62, 0.73, z * 0.26), (-0.64, 0.0, z * 0.28)], 0.030, WHITE, seg=12, mat="gloss", r1=0.022)
    k = len(t.pieces)
    slab(t, rr(0.25, 0.165, 0.03), 0.02, WHITE, (0, 0.18, 0), None, "gloss", 0.007); slab(t, rr(0.225, 0.14, 0.02), 0.006, "#bfe9fb", (0, 0.18, 0.012), None, "gloss", 0.002)
    t.puffy("heart", (0, 0.18, 0.015), 0.07, ROSY, None, None, 0.15, "gloss"); t.tube([V(x, y + 0.18, 0.017) for x, y in ((-0.2, 0), (-0.12, 0), (-0.095, 0.04))], 0.004, WHITE, seg=5); t.tube([V(x, y + 0.18, 0.017) for x, y in ((0.095, 0.04), (0.12, 0), (0.2, 0))], 0.004, WHITE, seg=5)
    turn(t, k, rot(rx=-10, ry=18), (-0.12, 0.765, -0.10)); bx(t, (-0.12, 0.768, -0.10), (0.12, 0.008, 0.07), WHITE, 0.006, "gloss")
    lathe(t, [(0, 0), (0.05, 0), (0.055, 0.12), (0.048, 0.12), (0, 0.10)], PINK, (0.30, 0.762, -0.12), 16)
    for i in range(6):
        a = i * 1.1
        q = V(0.30, 0.86, -0.12)
        t.tube([q, q + V(math.sin(a) * 0.035, 0.12 + 0.02 * (i % 3), math.cos(a) * 0.035)], 0.008, RAINBOW[i], seg=7, mat="gloss")
    slab(t, rr(0.10, 0.14, 0.008), 0.006, "#fffef6", (0.06, 0.766, 0.15), rot(rx=-90) @ rot(rz=10), "skin", 0.002)
    for i in range(4):
        t.tube([V(0.06, 0.770, 0.15) + rot(ry=10) @ V(-0.07, 0, -0.08 + 0.045 * i), V(0.06, 0.770, 0.15) + rot(ry=10) @ V(0.06 - 0.03 * (i % 2), 0, -0.08 + 0.045 * i)], 0.003, SKYB, seg=4)
    lathe(t, [(0, 0.0), (0.03, 0.0), (0.05, 0.03), (0.052, 0.06), (0.035, 0.085), (0.008, 0.078)], "#ff5c5c", (0.54, 0.762, 0.08), 16, smooth=14); t.tube([(0.54, 0.84, 0.08), (0.55, 0.872, 0.08)], 0.005, WOOD2, seg=5); t.puffy("leaf", (0.57, 0.865, 0.08), 0.028, "#7fd68a", None, rot(rz=-60), 0.2)
    return t.build()


def doc_stool():
    """the doctor's round stool on wheels: seat y 0.58"""
    t = Toy("stoolDoc")
    lathe(t, [(0, 0.48), (0.20, 0.48), (0.235, 0.505), (0.235, 0.545), (0.20, 0.578), (0, 0.585)], (WHITE, WHITE, "#ff9cc6", "#ff9cc6", "#ffb3d2", "#ffc4dc"), seg=30, mat="satin")
    t.tube(ring_path(0.236, 0.236, 36, (0, 0.525, 0), "zx"), 0.009, WHITE, seg=6, mat="satin", closed=True)
    lathe(t, [(0.05, 0.10), (0.032, 0.16), (0.024, 0.30), (0.024, 0.48)], STEEL, seg=14, mat="metal")
    for i in range(5):
        a = TAU * i / 5
        d = V(math.sin(a), 0, math.cos(a))
        t.tube([V(0, 0.115, 0), d * 0.21 + V(0, 0.085, 0)], 0.022, WHITE, seg=8, mat="gloss", r1=0.015)
        t.ball(d * 0.215 + V(0, 0.034, 0), (0.034, 0.034, 0.034), AQUA, None, "gloss", seg=10)
    return t.build()


def eye_chart():
    """a chart of pictures that get smaller, 0.62 x 0.86, its middle at the origin, hangs on a bow"""
    t = Toy("eyeChart")
    slab(t, rr(0.31, 0.43, 0.04), 0.024, "#ffffff", (0, 0, 0.012), None, "gloss", 0.006)
    t.tube([V(*p, 0.022) for p in rr(0.31, 0.43, 0.04, 6)], 0.018, "#ffb84d", seg=8, mat="gloss", closed=True)
    K = {"s": star5(), "h": "heart", "f": FLOWER, "m": np.concatenate([np.stack([np.cos(a := np.linspace(0.9, TAU - 0.9, 16)), np.sin(a)], 1), np.stack([0.42 + 0.72 * np.cos(a := np.linspace(TAU - 1.65, 1.65, 12)), 0.86 * np.sin(a)], 1)]).astype(F) - V(0.2, 0), "a": V((-0.9, -0.8), (0.9, -0.8), (0.9, 0.05), (0, 0.95), (-0.9, 0.05)), "d": "drop"}
    for j, (row, r, y) in enumerate((("s", 0.11, 0.27), ("hm", 0.078, 0.07), ("fas", 0.056, -0.085), ("mhfd", 0.042, -0.21), ("sfahs", 0.029, -0.315))):
        for i, q in enumerate(row):
            x = (i - (len(row) - 1) / 2) * r * 2.75
            t.puffy(K[q], (x, y, 0.024), r, RAINBOW[(i * 2 + j * 3) % 6], None, None, 0.12, "gloss")
    t.tube([(-0.16, 0.44, 0.012), (0, 0.60, 0.012), (0.16, 0.44, 0.012)], 0.007, PINK, seg=6, mat="satin"); t.bow((0, 0.60, 0.02), 0.075, PINK, None, None, tails=0.8, edge=WHITE, knot=SUN)
    return t.build()


def lamp_doc():
    """a tall lamp with a bent neck; the light comes from (0.42, 1.62, 0.1)"""
    t = Toy("lampDoc")
    lathe(t, [(0, 0), (0.19, 0), (0.20, 0.02), (0.17, 0.05), (0.04, 0.07), (0.022, 0.10)], MINT, seg=26)
    t.tube(spline([(0, 0.08, 0), (0, 0.9, 0), (0, 1.55, 0), (0.08, 1.84, 0.02), (0.27, 1.90, 0.06), (0.39, 1.78, 0.09)], 40), 0.017, WHITE, seg=10, mat="gloss")
    R = rot(rx=-12, rz=-28)
    lathe(t, [(0.03, 0.10), (0.05, 0.09), (0.09, 0.05), (0.155, -0.05), (0.165, -0.06), (0.15, -0.05), (0.08, 0.04), (0.0, 0.06)], ("#ffd447", "#ffd447", "#ffe27a", "#ffe27a", WHITE, "#fff6d0", "#fff6d0", "#fff6d0"), (0.415, 1.70, 0.095), 26, R=R @ rot(rz=8))
    t.ball(V(0.42, 1.675, 0.1), 0.055, "#fffbe0", None, "glow", seg=14)
    for y in (0.5, 1.1):
        t.ball((0, y, 0), (0.028, 0.022, 0.028), PINK, None, "gloss", seg=10)
    return t.build()


def clock():
    """a wall clock like a sun, radius 0.24; the hands (clockHand) turn round (0, 0, 0.05)"""
    t = Toy("clockDoc")
    for i in range(12):
        a = TAU * i / 12
        t.puffy("drop", (math.sin(a) * 0.235, math.cos(a) * 0.235, 0.01), 0.075, SUN if i % 2 else "#ffa64d", None, rot(rz=-math.degrees(a)), 0.25, "gloss", n=12)
    k = len(t.pieces)
    lathe(t, [(0, 0), (0.20, 0), (0.215, 0.02), (0.205, 0.045), (0.185, 0.04), (0.18, 0.03), (0, 0.03)], (SUN, SUN, SUN, "#ffe27a", "#ffe27a", WHITE, WHITE), (0, 0, 0), 32, R=rot(rx=90))
    for i in range(12):
        a = TAU * i / 12
        t.ball((math.sin(a) * 0.15, math.cos(a) * 0.15, 0.031), (0.012 if i % 3 == 0 else 0.007,) * 2 + (0.004,), ROSY if i % 3 == 0 else SKYB, None, "gloss", seg=8)
    return t.build()


def clock_hand():
    t = Toy("clockHand")
    t.tube([(0, -0.02, 0), (0, 0.11, 0)], 0.007, "#6a4fb0", seg=6, mat="gloss", r1=0.005); t.puffy("heart", (0, 0.118, -0.003), 0.018, ROSY, None, None, 0.3, "gloss"); t.ball((0, 0, 0), (0.014, 0.014, 0.008), SUN, None, "gloss", seg=8)
    return t.build()


def cart():
    """a little table on wheels for the doctor's things: top at y 0.72, 0.6 x 0.42"""
    t = Toy("cartDoc")
    for y, c in ((0.70, "#ffd3e4"), (0.30, AQUA2)):
        slab(t, rr(0.31, 0.21, 0.05), 0.03, c, (0, y, 0), rot(rx=-90), "gloss", 0.01, side=WHITE)
        t.tube([V(x, y + 0.03, z) for x, z in rr(0.305, 0.205, 0.05)], 0.010, WHITE, seg=6, mat="gloss", closed=True)
    for x in S2:
        for z in S2:
            t.tube([(x * 0.275, 0.72, z * 0.175), (x * 0.275, 0.06, z * 0.175)], 0.014, STEEL, seg=8, mat="metal"); t.ball((x * 0.275, 0.034, z * 0.175), 0.034, PINK, None, "gloss", seg=10)
    # below: folded towels; on top: a box of plasters and a bowl of cotton balls
    for i, c in enumerate(("#ffffff", "#ffd3e4", "#d3f4e6")):
        bx(t, (-0.08, 0.335 + 0.04 * i, 0), (0.15, 0.020, 0.13), c, 0.018, "velvet")
    bx(t, (-0.17, 0.76, -0.05), (0.09, 0.045, 0.06), "#fff0b8", 0.008, "satin"); t.puffy(star5(), (-0.17, 0.762, 0.011), 0.032, ROSY, None, None, 0.2, "gloss")
    lathe(t, [(0, 0.002), (0.05, 0), (0.085, 0.05), (0.078, 0.05), (0, 0.02)], AQUA, (0.14, 0.717, -0.05), 20)
    for i in range(7):
        a = i * 2.4
        t.ball((0.14 + math.sin(a) * 0.035 * (i > 0), 0.767 + 0.012 * (i == 0), -0.05 + math.cos(a) * 0.035 * (i > 0)), 0.026, WHITE, None, "velvet", seg=10)
    return t.build()


# ================================================================== the playground
def swing_frame():
    """a swing for two: the beam at y 2.15, 2.5 wide; seats (swingSeat) hang from (-0.6, 2.12, 0) and (0.6, 2.12, 0)"""
    t = Toy("swingFrame")
    for s in S2:
        for z in S2:
            t.tube([(s * 1.22, 2.16, 0), (s * 1.34, 0.0, z * 0.72)], 0.050, (ROSY, SKYB)[(s + 1) // 2], seg=12, mat="gloss"); t.ball((s * 1.34, 0.03, z * 0.72), (0.08, 0.05, 0.08), SUN, None, "gloss", seg=10)
        t.tube([(s * 1.285, 0.95, -0.40), (s * 1.285, 0.95, 0.40)], 0.032, SUN, seg=10, mat="gloss")
        t.puffy(star5(), (s * 1.30, 2.30, 0.0), 0.15, SUN, None, None, 0.25, "gloss"); t.puffy(star5(), (s * 1.30, 2.30, 0.0), 0.15, SUN, None, rot(ry=180), 0.25, "gloss")
    t.tube([(-1.27, 2.15, 0), (1.27, 2.15, 0)], 0.055, LILAC, seg=14, mat="gloss")
    for x in (-0.86, -0.34, 0.34, 0.86):
        t.tube(ring_path(0.062, 0.062, 16, (x, 2.15, 0), "yz"), 0.014, GOLD, seg=6, mat="metal", closed=True)
    O_.bunting(t, (-1.2, 2.12, 0.04), (1.2, 2.12, 0.04), 0.13, 11, RAINBOW, 0.10)
    return t.build()


def swing_seat():
    """hangs from y 0 down to the seat, its top at y -1.55, ropes at x +-0.26"""
    t = Toy("swingSeat")
    bx(t, (0, -1.575, 0), (0.30, 0.025, 0.14), "#ffb84d", 0.018, "gloss")
    for s in S2:
        P = [(s * 0.26, y, 0) for y in np.linspace(0, -1.56, 14)]
        t.tube(P, 0.014, "#f3d9a4", seg=7, mat="satin")
        for y in (-1.53, -0.06):
            t.ball((s * 0.26, y, 0), (0.026, 0.03, 0.026), ROSY, None, "gloss", seg=8)
    return t.build()


def slide():
    """a slide with a little house on top. She sits at the top at (0.35, 1.32, 0) and comes down along +x: SLIDE_PLAY in src/doctor.js"""
    t = Toy("slidePlay")
    for x in (-0.38, 0.38):
        for z in S2:
            t.tube([(x, 0, z * 0.38), (x, 2.12, z * 0.38)], 0.042, WHITE, seg=10, mat="gloss"); t.ball((x, 0.03, z * 0.38), (0.07, 0.05, 0.07), SUN, None, "gloss", seg=8)
    bx(t, (0, 1.26, 0), (0.44, 0.035, 0.42), "#ffb84d", 0.016, "gloss")
    for z in S2:
        bx(t, (0, 1.56, z * 0.40), (0.38, 0.17, 0.018), "#8fdcc0", 0.012, "gloss")
        t.puffy("heart", (0, 1.56, z * 0.418), 0.10, WHITE, None, rot(ry=0 if z > 0 else 180), 0.2, "gloss")
        # roof
        k = 38
        bx(t, (0, 2.29, z * 0.235), (0.52, 0.022, 0.31), ROSY, 0.012, "gloss", rot(rx=z * k))
        for i in range(4):
            q = V(0, 2.29, z * 0.235) + rot(rx=z * k) @ V(0, 0.022, z * (-0.21 + 0.15 * i))
            t.tube([q - V(0.52, 0, 0), q + V(0.52, 0, 0)], 0.018, "#ff8fb0", seg=6, mat="gloss")
    t.tube([(-0.54, 2.475, 0), (0.54, 2.475, 0)], 0.032, WHITE, seg=8, mat="gloss")
    for s in S2:
        t.ball((s * 0.55, 2.475, 0), 0.05, SUN, None, "gloss", seg=10)
    # ladder on the -x side
    for z in S2:
        t.tube([(-0.44, 1.60, z * 0.24), (-0.95, 0.0, z * 0.24)], 0.030, SKYB, seg=10, mat="gloss")
    for i in range(5):
        k = (i + 1) / 6
        t.tube([(-0.95 + 0.42 * k, 1.30 * k, -0.24), (-0.95 + 0.42 * k, 1.30 * k, 0.24)], 0.024, RAINBOW[i], seg=8, mat="gloss")
    # the chute: a trough
    P = spline([(0.40, 1.285, 0), (0.62, 1.25, 0), (1.00, 0.95, 0), (1.45, 0.58, 0), (1.95, 0.30, 0), (2.35, 0.235, 0), (2.60, 0.235, 0)], 44)
    T = unit(np.gradient(P, axis=0))
    N = unit(np.cross(V(0, 0, 1), T))
    at_ = lambda A, u: np.stack([np.interp(u, np.linspace(0, 1, 44), A[:, i]) for i in range(3)], 1)
    def trough(u, v, k=0.0):
        a = (v * 2 - 1)
        return at_(P, u) + V(0, 0, 1) * (a * 0.275)[:, None] + at_(N, u) * (0.17 * np.abs(a) ** 5 + k)[:, None]
    t.grid(trough, 60, 14, lambda u, v, p: mix("#ffe27a", "#ffc93d", np.abs(v * 2 - 1)), None, "gloss", centre=lambda p: p - V(0.3, 1, 0))
    t.grid(lambda u, v: trough(u, v, -0.035), 60, 14, "#ffa64d", None, "gloss", centre=lambda p: p + V(0.3, 1, 0))
    e = np.linspace(0, 1, 40)
    for v in (0.0, 1.0):
        t.tube(trough(e, 0 * e + v, -0.01), 0.030, "#ff8fc0", seg=10, mat="gloss")
    for x, y in ((1.45, 0.55), (2.35, 0.20)):
        for z in S2:
            t.tube([(x, y, z * 0.2), (x + 0.02, 0.0, z * 0.28)], 0.026, WHITE, seg=8, mat="gloss")
    return t.build()


def sandpit():
    """a round sandpit, radius 0.95, with a sand castle, a bucket, a spade and moulds"""
    t = Toy("sandpit")
    n = 10
    for i in range(n):
        a = TAU * (i + 0.5) / n
        R = rot(ry=math.degrees(a))
        c = V(math.sin(a) * 0.93, 0.09, math.cos(a) * 0.93)
        bx(t, c, (0.31, 0.09, 0.075), RAINBOW[i % 5], 0.03, "gloss", R)
        bx(t, c + V(0, 0.105, 0), (0.30, 0.018, 0.10), "#fff3dc", 0.014, "gloss", R)
    hill = lambda x, z: 0.09 + 0.05 * np.sin(x * 4 + 1) * np.sin(z * 5) + 0.10 * np.exp(-((x + 0.15) ** 2 + (z + 0.2) ** 2) / 0.10)
    def sand(u, v):
        a, r = u * TAU, v * 0.92
        x, z = np.sin(a) * r, np.cos(a) * r
        return np.stack([x, hill(x, z), z], 1)
    t.grid(sand, 48, 14, lambda u, v, p: mix("#f3cf8c", "#ffe9b8", 0.5 + 0.5 * np.sin(p[:, 0] * 31) * np.sin(p[:, 2] * 29)), None, "skin", closed=True, centre=(0, -9, 0))
    S1, S3 = "#f0c87c", "#fbdda0"
    y = float(hill(-0.15, -0.2)) - 0.03
    for x, z, w, h in ((-0.15, -0.2, 0.13, 0.20), (-0.34, -0.14, 0.085, 0.16), (0.04, -0.14, 0.085, 0.16), (-0.25, -0.38, 0.08, 0.19), (-0.05, -0.38, 0.08, 0.19)):
        lathe(t, [(w * 1.15, 0), (w, h), (w * 0.92, h), (0, h)], S3, (x, y, z), 16, "skin")
        for i in range(6):
            a = TAU * i / 6
            bx(t, (x + math.sin(a) * w * 0.82, y + h + 0.014, z + math.cos(a) * w * 0.82), (0.018, 0.018, 0.014), S1, 0.006, "skin", rot(ry=math.degrees(a)))
    t.ball((-0.15, y + 0.06, -0.07), (0.04, 0.06, 0.02), "#c99a55", None, "skin", seg=12)
    t.tube([(-0.15, y + 0.2, -0.2), (-0.15, y + 0.40, -0.2)], 0.007, WHITE, seg=5); slab(t, V((0, 0), (0.12, 0.035), (0, 0.075)), 0.008, ROSY, (-0.147, y + 0.32, -0.2), None, "satin", 0.002, mid=(0.04, 0.036))
    q = (0.42, 0.10, 0.18)
    lathe(t, [(0, 0.0), (0.085, 0), (0.125, 0.19), (0.132, 0.20), (0.115, 0.19), (0.0, 0.165)], (SKYB, SKYB, SKYB, WHITE, S1, S3), q, 22); t.puffy(star5(), V(*q) + V(0, 0.10, 0.107), 0.045, SUN, None, rot(rx=-12), 0.2, "gloss")
    t.tube(spline([V(*q) + V(-0.128, 0.19, 0), V(*q) + V(-0.10, 0.31, 0.04), V(*q) + V(0.10, 0.31, 0.04), V(*q) + V(0.128, 0.19, 0)], 16), 0.008, WHITE, seg=6, mat="gloss")
    k = len(t.pieces)
    t.tube([(0, 0, 0), (0, 0.26, 0)], 0.014, PINK, seg=8, mat="gloss"); t.tube([(-0.05, 0.27, 0), (0.05, 0.27, 0)], 0.015, PINK, seg=8, mat="gloss"); slab(t, V((-0.055, 0.02), (0.055, 0.02), (0.06, -0.07), (0, -0.14), (-0.06, -0.07)), 0.014, PINK, (0, 0, 0), None, "gloss", 0.004, mid=(0, -0.05))
    turn(t, k, rot(rx=-24, rz=14, ry=-20), (0.10, 0.25, 0.42))
    for x, z, m, c in ((-0.45, 0.35, star5(), "#ff8fc0"), (-0.18, 0.52, "heart", LILAC)):
        t.puffy(m, (x, float(hill(x, z)) + 0.004, z), 0.09, c, None, rot(rx=-84), 0.35, "gloss")
    return t.build()


def climb():
    """a round climbing frame of coloured bars, radius 1.0, 1.15 high, with a ball on top"""
    t = Toy("climbFrame")
    r, h, n = 1.0, 1.15, 8
    P = lambda a, e: V(math.sin(a) * math.cos(e) * r, math.sin(e) * h, math.cos(a) * math.cos(e) * r)
    E = [0.0, 0.42, 0.83, 1.2]
    for j, e in enumerate(E):
        if j:
            t.tube([P(a, e) for a in np.arange(40) / 40 * TAU], 0.028, RAINBOW[j], seg=8, mat="gloss", closed=True)
    for i in range(n):
        a = TAU * i / n
        t.tube([P(a, e) for e in np.linspace(0, math.pi / 2, 14)], 0.030, RAINBOW[(i * 2) % 6], seg=8, mat="gloss")
        t.ball(P(a, 0) + V(0, 0.02, 0), (0.06, 0.04, 0.06), WHITE, None, "gloss", seg=8)
        for j, e in enumerate(E[1:]):
            t.ball(P(a, e), 0.045, WHITE if j % 2 else SUN, None, "gloss", seg=8)
    t.ball((0, h + 0.05, 0), 0.10, ROSY, None, "gloss", seg=16)
    t.puffy(star5(), (0, h + 0.05, 0.085), 0.06, WHITE, None, None, 0.3, "gloss")
    return t.build()


def springer():
    """a duck on a spring to rock on: origin at the spring's foot, the seat at y 0.62"""
    t = Toy("springDuck")
    k = np.linspace(0, 1, 60)
    t.tube(np.stack([np.sin(k * TAU * 5) * 0.10, 0.03 + 0.30 * k, np.cos(k * TAU * 5) * 0.10], 1), 0.018, SKYB, seg=7, mat="gloss")
    lathe(t, [(0, 0), (0.18, 0), (0.18, 0.03), (0, 0.045)], WHITE, seg=20)
    s = Skin("#ffdc4f", k=0.06, vox=0.022)
    s.add(ell((0, 0.52, 0), (0.22, 0.19, 0.36))).add(ell((0, 0.62, -0.30), (0.10, 0.10, 0.13), rot(rx=40))).add(cap((0, 0.62, 0.22), (0, 0.86, 0.30), 0.11, 0.12)).add(ell((0, 0.94, 0.31), (0.165, 0.155, 0.17)))
    s.cut(ell((0, 0.80, -0.03), (0.24, 0.17, 0.17)), 0.05)
    t.skin(s, (-0.3, 0.28, -0.5), (0.3, 1.15, 0.55), ao=False, mat="gloss")
    t.ball((0, 0.90, 0.49), (0.085, 0.032, 0.075), "#ff9a3d", None, "gloss", seg=14)
    t.tube([(-0.24, 0.80, 0.20), (0.24, 0.80, 0.20)], 0.022, ROSY, seg=8, mat="gloss")
    for x in S2:
        t.ball((x * 0.085, 0.99, 0.445), (0.024, 0.030, 0.016), "#2b1d2e", None, "eye", seg=10); t.ball((x * 0.080, 1.0, 0.461), 0.008, WHITE, None, "glow", seg=6)
        t.ball((x * 0.115, 0.925, 0.43), (0.032, 0.022, 0.014), "#ff9fb0", None, "satin", seg=8)
        t.ball((x * 0.21, 0.53, -0.02), (0.045, 0.11, 0.19), "#ffc93d", None, "gloss", R=rot(rx=15), seg=14); t.ball((x * 0.24, 0.80, 0.20), 0.035, WHITE, None, "gloss", seg=8)
    t.bow((0, 0.74, 0.395), 0.09, SKYB, None, rot(rx=-10), tails=0.6, edge=WHITE)
    return t.build()


# ================================================================== the clinic from outside
def clinic():
    """4.6 wide, 2.7 high, its front at z 0.9; the round sign for the big heart (clinicHeart) is at (0, 2.58, 1.13)"""
    t = Toy("clinic")
    W, H, D = 2.3, 2.05, 0.9
    I = np.eye(3, dtype=F)
    O_.rbox(t, (0, H / 2, 0), (W, H / 2, D), lambda p: mix("#ffe9d2", "#fffaf0", step(0.0, 1.2, p[:, 1])), 0.05)
    O_.rbox(t, (0, 0.10, 0), (W + 0.05, 0.10, D + 0.05), "#bfe6dd", 0.035)
    for x in (-W + 0.02, W - 0.02, -0.72, 0.72):
        bx(t, (x, H / 2, D + 0.02), (0.06, H / 2, 0.035), WHITE, 0.015, "gloss")
    # roof: rows of round tiles, a gable in the middle with the sign
    for s in S2:
        P, DD, SS, NN = [], [], [], []
        top, low = V(0, 2.72, 0), V(0, 2.0, s * 1.14)
        d = unit(low - top)
        nn = unit(V(0, 1.14, 0.72 * s))
        L = np.linalg.norm(low - top)
        for i in range(7):
            m = 21 if i % 2 else 20
            for j in range(m):
                P.append(top + d * (L * i / 7 - 0.02) + V((j - (m - 1) / 2) * 2 * (W + 0.18) / 21, 0, 0)); DD.append(d); SS.append(V(1, 0, 0)); NN.append(nn)
        O_.tiles(t, P, DD, SS, NN, (W + 0.18) / 21 * 1.04, L / 7 * 1.3, (hexc("#4fbfc4"), hexc("#8fe3dc")), 3 + s, "skin", 0.05)
        t.grid(lambda u, v, s=s: np.stack([(u * 2 - 1) * (W + 0.16), 2.70 - 0.72 * v, s * 1.12 * v], 1), 1, 1, "#3a9aa0", None, "satin", centre=(0, 0.5, 0))
        slab(t, V((-D, 1.98), (D, 1.98), (0, 2.68)), 0.05, "#fff3e2", (s * (W - 0.05), 0, 0), rot(ry=90 * s), "skin", 0.01, mid=(0, 2.2))
        for e in S2:
            t.tube([V(e * (W + 0.18), 2.73, 0), V(e * (W + 0.18), 2.0, s * 1.16)], 0.045, WHITE, seg=8, mat="gloss")
        t.tube([V(-W - 0.18, 1.995, s * 1.16), V(W + 0.18, 1.995, s * 1.16)], 0.04, WHITE, seg=8, mat="gloss")
    t.tube([(-W - 0.2, 2.74, 0), (W + 0.2, 2.74, 0)], 0.06, WHITE, seg=8, mat="gloss")
    slab(t, V(*[(-0.78, 0.0), (0.78, 0.0), (0.78, 2.50)] + [(0.78 * math.cos(a), 2.50 + 0.62 * math.sin(a)) for a in np.linspace(0.15, math.pi - 0.15, 13)] + [(-0.78, 2.50)]), 0.30, "#fff3e2", (0, 0, 0.92), None, "skin", 0.02, mid=(0, 1.4))
    t.tube([(0.80 * math.cos(a), 2.50 + 0.64 * math.sin(a), 1.08) for a in np.linspace(0, math.pi, 21)], 0.05, AQUA, seg=8, mat="gloss")
    k = len(t.pieces)
    lathe(t, [(0, 0), (0.44, 0), (0.47, 0.03), (0.46, 0.07), (0.405, 0.08), (0.39, 0.06), (0, 0.06)], (PINK, PINK, PINK, "#ffb3d2", "#ffb3d2", WHITE, WHITE), (0, 0, 0), 40, R=rot(rx=90))
    turn(t, k, None, (0, 2.58, 1.06))
    # door: sky blue with a heart window, steps, an awning
    zf = 1.07
    for i, (w, z) in enumerate(((0.80, 0.34), (0.66, 0.20))):
        bx(t, (0, 0.05 + 0.09 * i, zf + z * 0.5), (w, 0.05, z * 0.62), "#fbe6ef", 0.02, "gloss")
    A = O_.arch(0.86, 1.42, 10, 0.18)
    slab(t, A, 0.06, SKYB, (0, 0, zf), None, "gloss", 0.015, mid=(0, 0.8)) if len(A) else None
    t.tube(O_.flat3(O_.edge(A), zf + 0.03), 0.05, WHITE, seg=8, mat="gloss")
    t.puffy("heart", (0, 1.16, zf + 0.03), 0.17, "#e2f7ff", None, None, 0.12, "gloss"); t.tube([V(*p, 0) * 0.175 + V(0, 1.16, zf + 0.045) for p in np.concatenate([outline("heart", 28), np.zeros((28, 1))], 1)[:, :2]], 0.018, SUN, seg=6, mat="gloss", closed=True)
    t.ball((0.30, 0.78, zf + 0.07), 0.045, GOLD, None, "metal", seg=10)
    for i in range(3):
        bx(t, (0, 0.42 + 0.14 * i, zf + 0.034), (0.24, 0.04, 0.008), "#a9dcfb", 0.006, "gloss")
    for i, x in enumerate((-1.52, 1.52)):
        O_.window(t, (x, 0.72, D), I, 0.86, 0.88, 5 + i, shutter="#8fdcc0", r=0.035, n=8)
        t.puffy(star5(), (x, 1.80, D + 0.01), 0.09, SUN, None, None, 0.25, "gloss")
    for s in S2:  # round trees in pots by the door
        lathe(t, [(0, 0), (0.13, 0), (0.17, 0.24), (0.18, 0.26), (0, 0.24)], "#ffa64d", (s * 1.02, 0, 1.28), 16); t.tube([(s * 1.02, 0.24, 1.28), (s * 1.02, 0.52, 1.28)], 0.03, WOOD2, seg=8)
        t.shape(lambda p, s=s: np.linalg.norm(p - V(s * 1.02, 0.74, 1.28), axis=1) - 0.24 - 0.02 * np.sin(p[:, 0] * 26) * np.sin(p[:, 1] * 24) * np.sin(p[:, 2] * 25), "#6cc76a", None, vox=0.026, mat="velvet", near=((s * 1.02, 0.74, 1.28), 0.3))
        for i in range(9):
            a, e = i * 2.4, -0.4 + 0.18 * i
            d = V(math.sin(a) * math.cos(e), math.sin(e), abs(math.cos(a) * math.cos(e)))
            t.puffy(FLOWER, V(s * 1.02, 0.74, 1.28) + d * 0.25, 0.045, (WHITE, "#ffb3d2", SUN)[i % 3], None, face_to(d), 0.2, "satin")
    return t.build()


def heart_sign():
    t = Toy("clinicHeart")
    for a in (0, 180):
        t.puffy("heart", (0, 0, 0), 1.0, "#ff5c8a", None, rot(ry=a), 0.32, "gloss", n=44, tip="#ff86a8")
    t.ball((-0.42, 0.42, 0.24), (0.15, 0.10, 0.05), "#ffd3e0", None, "gloss", R=rot(rz=35), seg=12)
    return t.build()


CAST = {"liis": liis, "bear": bear}
CROWNS = {}
PROPS = {f.__name__: f for f in ()}
PROPS |= {
    "roomWait": room_wait, "roomDoctor": room_doctor, "stethPiece": steth_piece, "stethEars": steth_ears, "toyStethPiece": toy_steth_piece, "otoscope": otoscope, "hammerKnee": hammer, "syringeToy": syringe, "plasterStar": plaster,
    "stickerStar": sticker("stickerStar", "star", "#ffd447"), "stickerHeart": sticker("stickerHeart", "heart", "#ff6f98"), "stickerFlower": sticker("stickerFlower", "flower", "#b48cf0"), "stickerSheet": sticker_sheet, "bagEma": bag_ema,
    "cubePink": cube("cubePink", "#ff7fa8", "#ffd3e0", "heart"), "cubeYellow": cube("cubeYellow", "#ffd03f", "#fff0b8", "star"), "cubeBlue": cube("cubeBlue", "#5fb4f5", "#cfeaff", "flower"), "cubeGreen": cube("cubeGreen", "#6fcf8a", "#d3f4dc", "heart"), "cubeLilac": cube("cubeLilac", "#a985ef", "#e2d3ff", "star"),
    "beadMaze": bead_maze, "chairPink": little_chair("chairPink", "#ff9cc6", "#ff7fb4", "heart"), "chairYellow": little_chair("chairYellow", "#ffd95c", "#ffbe3d", "star"), "chairBlue": little_chair("chairBlue", "#7fc8f5", "#5fb0ea", "flower"),
    "sofaWait": bench_wait, "bookRack": book_box, "fishTank": fish_tank, "fishOrange": fish("fishOrange", "#ff9a3d", "#ffffff", True), "fishPink": fish("fishPink", "#ff7fa8", "#ffc4d8", False), "fishBlue": fish("fishBlue", "#5f9cf5", "#ffe27a", False),
    "couchDoc": couch, "stepDoc": step_stool, "giraffeChart": giraffe_chart, "measureBar": measure_bar, "markOld": mark("markOld", "#6cbcf5"), "markNew": mark("markNew", "#ff5c8a"), "scalesDoc": scales, "scalesPointer": scales_pointer,
    "cupboardDoc": cupboard, "deskDoc": desk, "stoolDoc": doc_stool, "eyeChart": eye_chart, "lampDoc": lamp_doc, "clockDoc": clock, "clockHand": clock_hand, "cartDoc": cart,
    "swingFrame": swing_frame, "swingSeat": swing_seat, "slidePlay": slide, "sandpit": sandpit, "climbFrame": climb, "springDuck": springer, "clinic": clinic, "clinicHeart": heart_sign,
}
