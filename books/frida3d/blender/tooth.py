"""Printsess Frida ja logisev hammas: Frida's mouth with its teeth (loose pieces, so that one can wobble, fall out and grow again),
the tooth fairy, the mouse behind the stove, the tiled stove, the box with the coin, the kindergarten and the bathroom with the big mirror.

The mouth is drawn flat, half its width = 1, middle of the upper lip at y 0.12, looking towards +z. src/tooth.js bends it onto the face
(table HEADS there) and also shows it big in a round bubble."""
import kit
from girl import *
import frida as F_
import rooms as R_
from rooms import lathe, bx, slab, relief, ring_path, turn, bowlet, bud, leaf, mould, little_crown, pillow, shell, Polys, wall, on_wall, wallpaper, shell_common, boards, WALLS, BACK, in_window, shaded, plate, spoon

CREAM, RED, BLUE, GREEN, YELLOW, LILAC = "#fff6e4", "#ff5c7a", "#6fb7f5", "#7fd07a", "#ffd447", "#b48cf0"
ENAMEL, ENAMEL2 = "#ffffff", "#dbe6f3"
UPR = rot(rx=-90)  # lays an outline (x, y) flat on the floor, +y away from the reader


# ================================================================ the mouth
def lip_line(u, v=1.0, k=1.0):
    """an open, friendly smile: flat above, round below, the corners a little up"""
    x, s = np.cos(u * TAU), np.sin(u * TAU)
    y = np.where(s > 0, 0.12 * s, 0.94 * np.sign(s) * np.abs(s) ** 0.92) * v + 0.17 * (x * v) ** 2
    return x * v * k, y * k


top_line = lambda x: 0.12 * np.sqrt(np.clip(1 - x * x, 0, 1)) + 0.17 * x * x


def rounded(P, r=0.35, n=6):
    """corners of a polygon rounded off: r = how much of each side goes"""
    P = np.asarray(P, dtype=F)
    out = []
    for i in range(len(P)):
        a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]
        p, q = b + (a - b) * r, b + (c - b) * r
        for k in np.linspace(0, 1, n):
            out.append(p * (1 - k) ** 2 + b * 2 * k * (1 - k) + q * k * k)
    return np.array(out, dtype=F)


def mouth():
    t = Toy("toothMouth")
    def cave(u, v):
        x, y = lip_line(u, 0.02 + 0.98 * v)
        return np.stack([x, y, 0 * x + 0.02], 1)
    t.grid(cave, 56, 7, lambda u, v, p: mix("#8a2a3c", "#a53c50", step(0.0, -0.9, p[:, 1])), None, "satin", closed=True, centre=(0, 0, -9))
    a = np.arange(72) / 72
    x, y = lip_line(a)
    t.tube(np.stack([x, y, 0 * x + 0.05], 1), 0.052, S.mouth["colour"], seg=10, mat="satin", closed=True)
    k = np.linspace(-0.86, 0.86, 30)
    t.tube(np.stack([k, top_line(k) - 0.10, 0 * k + 0.08], 1), [0.03 + 0.075 * (1 - (abs(q) / 0.86) ** 6) for q in k], "#ff9fb2", seg=10, mat="satin")
    for s in S2:  # the teeth at the sides are one smooth piece
        e = np.linspace(0.37, 0.83, 12)
        low = top_line(e) - 0.17 - 0.25 * (1 - 0.62 * ((e - 0.37) / 0.46) ** 1.6)
        A = np.concatenate([np.stack([e, top_line(e) - 0.08], 1), np.stack([e, low], 1)[::-1]])
        A = rounded(A[[0, 11, 13, 17, 21, 23]], 0.36, 5)
        t.puffy(A * V(s, 1) if s > 0 else (A * V(s, 1))[::-1], (0, 0, 0.045), 1.0, ENAMEL, thick=0.085, mat="gloss", tip=ENAMEL2)
    return t.build()


def tongue():
    t = Toy("toothTongue")
    f = lambda p: smin(ell((-0.17, 0, 0), (0.34, 0.27, 0.13))(p), ell((0.17, 0, 0), (0.34, 0.27, 0.13))(p), 0.12)
    t.shape(lambda p: smax(f(p), -p[:, 2] - 0.02, 0.02), "#ff8b93", vox=0.028, mat="satin", near=((0, 0, 0), 0.6), adapt=0.2, paint=[("#f27088", lambda p: 0.7 * step(0.05, 0.0, np.abs(p[:, 0])) * step(-0.2, 0.0, p[:, 1]) * step(0.2, 0.1, p[:, 1]))])
    return t.build()


FRONT = rounded([(-0.135, 0.06), (0.135, 0.06), (0.165, -0.40), (-0.165, -0.40)], 0.40, 7)


def front_tooth():
    """a front tooth hanging from its root: the hinge is at 0, 0"""
    t = Toy("toothFront")
    t.puffy(FRONT, (0, 0, 0.05), 1.0, ENAMEL, thick=0.10, mat="gloss", tip=ENAMEL2)
    t.ball((-0.055, -0.16, 0.142), (0.026, 0.055, 0.008), WHITE, None, "glow", rot(rz=-6), seg=8)
    return t.build()


def new_tooth():
    """the big new tooth, its edge still a little wavy"""
    t = Toy("toothNew")
    x = np.linspace(-0.175, 0.175, 19)
    low = np.stack([x, -0.225 + 0.05 * (np.abs(x) / 0.175) ** 6 - 0.018 * np.abs(np.sin((x / 0.35 + 0.5) * 3 * math.pi))], 1)
    t.puffy(np.concatenate([V((0.165, 0.07), (-0.165, 0.07)), low]), (0, 0, 0.05), 1.0, ENAMEL, thick=0.105, mat="gloss", tip=ENAMEL2)
    t.ball((-0.08, -0.12, 0.146), (0.024, 0.032, 0.008), WHITE, None, "glow", seg=8)
    return t.build()


def tooth_d(p):
    """a small round milk tooth, 0.19 high, the middle at 0"""
    d = box((0, 0.028, 0), (0.066, 0.058, 0.050), 0.044)(p)
    for s in S2:
        d = smin(d, ell((s * 0.031, 0.072, 0), (0.037, 0.027, 0.040))(p), 0.02)
        d = smin(d, cap((s * 0.031, 0, 0), (s * 0.036, -0.066, 0), 0.034, 0.017)(p), 0.024)
    return d


def loose(name, color=ENAMEL, low="#cdd8f4", mat="gloss", face=False):
    def f():
        t = Toy(name)
        t.shape(tooth_d, color, vox=0.0068, mat=mat, near=((0, 0, 0), 0.115), adapt=0.05, paint=[(low, lambda p: step(0.02, -0.08, p[:, 1]))])
        if face:
            for s in S2:
                q, n = onto(tooth_d, s * 0.027, 0.045)
                t.ball(q, (0.0092, 0.0125, 0.004), "#4a2b3a", None, "gloss", face_to(n), seg=12)
                t.ball(q + V(0.002, 0.005, 0.004), 0.0032, WHITE, None, "glow", seg=6)
                q, n = onto(tooth_d, s * 0.044, 0.023)
                t.ball(q, (0.0115, 0.0085, 0.002), "#ffa9bd", None, "satin", face_to(n), seg=10)
            t.tube([onto(tooth_d, x, 0.016 + 26 * x * x)[0] + V(0, 0, 0.001) for x in np.linspace(-0.017, 0.017, 9)], 0.0026, "#d8486c", seg=6, mat="satin")
        return t.build()
    return f


# ================================================================ round close-up pictures ("bubbles"), radius 1
def bubble():
    t = Toy("toothBubble")
    t.tube(ring_path(1.03, 1.03, 72), 0.085, "#ffc3dc", seg=10, mat="pearl", closed=True)
    for r, w, z in ((0.955, 0.016, 0.055), (1.115, 0.016, 0.03)):
        t.tube(ring_path(r, r, 72, (0, 0, z)), w, GOLD, seg=6, mat="metal", closed=True)
    t.beads(ring_path(1.03, 1.03, 72, (0, 0, 0.09)), 0.026, 0.34, PEARL, None, "pearl", closed=True, seg=8)
    bowlet(t, (0, -1.06, 0.12), 0.26, LILAC, knot=GOLD, tails=0.8)
    relief(t, outline("round", 48), (0, 0, -0.03), 1.05, "#ffe9f2", R=rot(ry=180), mat="skin")
    return t.build()


def disc(t, color, dome=0.0, mat="skin"):
    t.grid(lambda u, v: np.stack([np.cos(u * TAU) * (0.02 + 0.98 * v), np.sin(u * TAU) * (0.02 + 0.98 * v), dome * (1 - v * v)], 1), 56, 10, color, None, mat, closed=True, centre=(0, 0, -20))


def bubble_face():
    """skin, a button nose and two rosy cheeks: the mouth is put on it"""
    t = Toy("toothFace")
    def col(u, v, p):
        c = np.tile(hexc("#ffd9c2"), (len(u), 1))
        for s in S2:
            m = 0.75 * (1 - step(0.10, 0.34, np.hypot(p[:, 0] - s * 0.70, p[:, 1] - 0.20)))[:, None]
            c = c * (1 - m) + hexc("#ff97a4") * m
        return c * (1 - 0.10 * step(0.7, 1.0, v))[:, None]
    t.grid(lambda u, v: np.stack([np.cos(u * TAU) * (0.01 + 0.99 * v), np.sin(u * TAU) * (0.01 + 0.99 * v), 0.0 * u], 1), 60, 26, col, None, "skin", closed=True, centre=(0, 0, -20))
    t.ball((0, 0.52, 0.0), (0.115, 0.095, 0.10), "#ffc9b3", None, "skin", seg=20)
    t.ball((-0.035, 0.555, 0.085), (0.030, 0.022, 0.012), "#fff1e8", None, "satin", seg=8)
    return t.build()


def bubble_sky():
    """a warm background with little stars for everything else"""
    t = Toy("toothSky")
    disc(t, lambda u, v, p: mix("#fffaf0", "#ffe3bd", v), 0.0)
    for i in range(11):
        a, r = i * 2.4, 0.42 + 0.42 * ((i * 0.618) % 1)
        relief(t, outline("star", 10), (math.cos(a) * r, math.sin(a) * r, 0.004), 0.045 + 0.02 * (i % 3), ("#ffd98a", "#ffc4dc", "#d8c4ff")[i % 3], rot(rz=i * 25), 0.01, "satin")
    return t.build()


def gum():
    """how it looks inside: baby teeth stand in the gum, in a warm hollow under the middle one the big tooth waits"""
    t = Toy("toothGum")
    disc(t, lambda u, v, p: mix("#dff2ff", "#bfe2fb", step(-0.2, 0.9, p[:, 1])))
    edge = lambda x: 0.10 + 0.05 * np.cos(x * 9.5)
    def g(u, v):
        x = (u * 2 - 1) * 0.985
        low = -np.sqrt(np.clip(0.985 ** 2 - x * x, 0, 1))
        y = low + (np.maximum(edge(x), low) - low) * v
        return np.stack([x, y, 0.10 + 0.05 * np.sin(np.clip(v, 0, 1) * math.pi)], 1)
    t.grid(g, 60, 10, lambda u, v, p: mix("#f77f98", "#ffa6b8", step(-0.7, 0.05, p[:, 1])), None, "satin", centre=(0, 0, -9))
    x = np.linspace(-0.95, 0.95, 50)
    t.tube(np.stack([x, edge(x) - 0.02, 0 * x + 0.10], 1), 0.055, "#ffb7c6", seg=8, mat="satin")
    hollow = outline("oval", 30) * V(0.42, 0.36) + V(0, -0.43)
    relief(t, hollow, (0, 0, 0.156), 1, "#c94f70", mat="satin", mid=(0, -0.43))
    t.tube(np.concatenate([hollow, np.full((30, 1), 0.155)], 1), 0.03, "#ffb7c6", seg=8, mat="satin", closed=True)
    for s in S2:  # little arrows: up!
        for k in (0,):
            relief(t, V((-0.5, 0), (0.5, 0), (0, 0.8)), (s * 0.56, -0.46, 0.17), 0.17, "#fff2a8", None, 0.02, "satin", (0, 0.27))
    return t.build()


def palm():
    """an open hand, seen from above; something small can lie on it at (0, -0.05, 0.12). About 1.5 high"""
    t = Toy("toothPalm")
    h = Skin("#ffd9c2", k=0.10, vox=0.03)
    h.add(ell((0, -0.16, 0), (0.42, 0.40, 0.13)), None)
    for i, (x, L, a) in enumerate(((-0.30, 0.40, 9), (-0.10, 0.50, 3), (0.11, 0.49, -3), (0.31, 0.38, -10))):
        d = V(-math.sin(math.radians(a)), math.cos(math.radians(a)), 0)
        o = V(x, 0.08, 0)
        h.add(cap(o, o + d * L, 0.098, 0.082), None, 0.05)
    h.add(cap((-0.34, -0.26, 0.02), (-0.64, 0.02, 0.06), 0.115, 0.088), None, 0.10)
    h.add(cap((0, -0.45, -0.02), (0, -0.95, -0.04), 0.23, 0.21), None, 0.12)
    h.cut(ell((0, -0.14, 0.24), (0.30, 0.27, 0.16)), 0.10)
    h.paint("#ffb3a8", lambda p: 0.55 * (1 - step(0.12, 0.40, np.hypot(p[:, 0], p[:, 1] + 0.14))) * step(0, 0.08, p[:, 2]))
    t.skin(h, (-0.8, -1.05, -0.25), (0.55, 0.72, 0.3), ao=True)
    t.tube([(-0.26, -0.30, 0.125), (-0.16, -0.40, 0.125), (0.02, -0.44, 0.118)], 0.008, "#f2ab98", seg=5)
    return t.build()


# ================================================================ the tooth fairy
FH = ("#ffe08c", "#ffd06a", "#ffb9dc", "#fffbe0")


def fairy_hair(t, b):
    hair_cap(t, FH[0], front=1.50, dark="#e0a24a")
    knot = scalp(180, 74, 1.12)
    for s in S2:
        for i in range(12):
            k = i / 11
            az, el = 8 + 78 * k ** 0.9, 42 - 48 * k ** 1.3
            t.lock([scalp(s * az, el, 0.975), scalp(s * (az + 10), el + 16, 1.07), scalp(s * (az + 26 * k + 8), 62 - 6 * k, 1.11), knot + V(s * 0.03, 0, 0)], 0.040, FH[i % 2], "head", tip=FH[0], shine=FH[3], thick=0.42)
        for j in range(7):
            az = 96 + 13 * j
            t.lock([scalp(s * az, -22, 1.0), scalp(s * az, 8, 1.06), scalp(s * (az + 3), 42, 1.08), knot], 0.046, FH[(j + 1) % 2], "head", tip=FH[0], shine=FH[3], thick=0.4)
        n = f"hair{LR[s]}1"  # a curl in front of each ear
        b[n] = ("head", tuple(scalp(s * 76, 0, 1.06)))
        P = [scalp(s * 66, 30, 1.05), scalp(s * 74, 6, 1.09)] + [V(s * (0.335 + 0.022 * math.sin(k * 9)), 1.27 - 0.36 * k, 0.085 + 0.028 * math.cos(k * 9)) for k in np.linspace(0, 1, 9)]
        t.lock(P, 0.026, FH[1], hair_w([n], [1.26]), tip=FH[2], shine=FH[3])
    c = knot + V(0, 0.10, -0.01)  # the bun: a swirl like whipped cream
    a = np.linspace(0, TAU * 3.1, 60)
    k = a / a[-1]
    P = np.stack([np.sin(a) * 0.125 * (1 - k) ** 0.7, 0.23 * k - 0.07, np.cos(a) * 0.125 * (1 - k) ** 0.7], 1) + c
    t.tube(P, [0.080 * (1 - 0.6 * q) for q in k], FH[0], "head", seg=12, mat="hair")
    q = list(t.pieces[-1])
    kk = np.repeat(np.linspace(0, 1, len(q[0]) // fine(12, 4)), fine(12, 4))
    q[2] = mix(FH[1], FH[2], step(0.1, 1.0, kk)).astype(F)
    t.pieces[-1] = tuple(q)
    # a silver band with stars and a small pearl tooth
    arc = [scalp(x, 40 - 0.0009 * x * x, 1.13) for x in np.linspace(-92, 92, 30)]
    t.tube(arc, 0.011, SILVER, "head", seg=8, mat="metal")
    t.beads([scalp(x, 43.5 - 0.0009 * x * x, 1.125) for x in np.linspace(-80, 80, 24)], 0.010, 0.036, PEARL, "head", seg=6)
    for x in (-52, -27, 27, 52):
        q = scalp(x, 46 - 0.0009 * x * x, 1.15)
        t.puffy("star", q, 0.034 if abs(x) < 40 else 0.027, GOLD, "head", face_to(q - HEAD), 0.4, "metal")
    q = scalp(0, 47, 1.17)
    R = face_to(q - HEAD + V(0, -0.1, 0.05))
    t.puffy(TOOTH2D, q, 0.068, WHITE, "head", R, 0.45, "pearl")


TOOTH2D = rounded([(-0.85, 0.75), (-0.35, 0.95), (0, 0.72), (0.35, 0.95), (0.85, 0.75), (0.78, 0.0), (0.55, -0.95), (0.18, -0.9), (0, -0.25), (-0.18, -0.9), (-0.55, -0.95), (-0.78, 0.0)][::-1], 0.4, 3)


def fairy_dress(t, b):
    neck = lambda u: 0.878 - 0.022 * np.exp(-((np.minimum(u, 1 - u)) / 0.05) ** 2) + 0.03 * step(0.3, 0.5, np.minimum(u, 1 - u))
    bodice(t, "#dff6ff", neck, mat="satin", paint=[("#c9b0ff", lambda p: step(0.80, 0.66, p[:, 1]) * 0.9)])
    prof = [(0.668, 0.092), (0.655, 0.120), (0.60, 0.185), (0.52, 0.255), (0.455, 0.300)]
    S = Skirt(prof, folds=12, amp=0.016)
    S.cloth(t, "#cdb6ff", tip="#eafcff", nv=9, deep=0.62)
    O = Skirt([(y, r + 0.016) for y, r in prof], folds=12, amp=0.012)
    t.ruffle(S.path(0.985, 0.002), lambda p: p * V(1, 0, 1) + V(0, -0.35, 0), 0.05, "#ffffff", skirt_w, waves=44, amp=0.010, mat="tulle", tip="#ffc9e8")
    n = 8  # petals with a pearl at every tip
    for ring, (v1, w, col, tip, mat, lift) in enumerate(((1.10, 0.58, "#9fe6ea", "#e6ffff", "satin", 0.012), (0.72, 0.56, "#ffb8e2", "#fff0fa", "glitter", 0.026))):
        for i in range(n):
            u0 = (i + 0.5 * ring) / n
            def petal(u, v, u0=u0, v1=v1, w=w, lift=lift):
                x = (u * 2 - 1) * w / n * np.clip(np.sin(np.clip(0.30 + 0.70 * v, 0, 1) * math.pi), 0, 1) ** 0.6
                return O.at(u0 + x, 0.02 + v * (v1 - 0.02), lift + 0.012 * v - 0.022 * (u * 2 - 1) ** 2 * v + 0.035 * v ** 3)
            t.grid(petal, 6, 9, lambda u, v, p, col=col, tip=tip: mix(col, tip, step(0.25, 1.0, v)) * (0.86 + 0.14 * (1 - np.abs(u * 2 - 1)))[:, None], skirt_w, mat, centre=lambda p: p * V(0, 1, 0))
            t.ball(petal(np.array([0.5]), np.array([1.0]))[0] + V(0, -0.006, 0), 0.0125 if ring == 0 else 0.010, PEARL, skirt_w, "pearl", seg=8)
    W = around(0.668, 0.016, 60)
    t.tube(W, 0.012, SILVER, torso_w, seg=8, mat="metal", closed=True)
    t.beads(W + V(0, 0.017, 0), 0.0062, 0.0135, PEARL, torso_w, closed=True, seg=6)
    q, R = on_body(0, 0.672, 0.024)
    t.puffy(TOOTH2D, q, 0.036, WHITE, torso_w, R, 0.5, "pearl")
    q, R = on_body(0, 0.79, 0.013)
    t.puffy("star", q, 0.030, GOLD, "chest", R, 0.35, "metal")
    for s in S2:
        c = puff_sleeve(t, s, "#ffd9f0", r=0.074, L=0.082, folds=8, tip="#ffffff")
        t.beads(c, 0.0062, 0.015, PEARL, "arm" + LR[s], closed=True, seg=6)
        t.tube(arm_ring(s, 0.94), 0.0065, GOLD, "fore" + LR[s], seg=8, mat="metal", closed=True)
    necklace(t, y=0.93)


def fairy_shoes(t, b):
    for s in S2:
        P, f = shoe(t, s, "#e4d6ff", sole="#ffffff", heel=0.012)
        t.tube(P, 0.0042, SILVER, "foot" + LR[s], seg=6, mat="metal", closed=True)
        q, R = shoe_strap(t, s, f, 0.058, "#ffc4e4", rise=0.002)
        t.puffy("star", q + V(0, 0.012, 0.004), 0.026, GOLD, "foot" + LR[s], R, 0.4, "metal")


def fairy_wings(t, b):
    for s in S2:
        for part, a0, L, w, o in (("A", 40, 0.66, 0.29, V(s * 0.028, 0.875, -0.105)), ("B", -24, 0.46, 0.21, V(s * 0.028, 0.845, -0.105))):
            n = f"wing{part}{LR[s]}"
            b[n] = ("chest", tuple(o))
            a = math.radians(a0)
            U, W = unit(V(s * math.cos(a), math.sin(a), -0.20)), V(-s * math.sin(a), math.cos(a), 0)
            def edge(u, k=1.0):
                q = u * TAU
                x = 0.5 - 0.5 * np.cos(q)
                y = np.sin(q) * (0.18 + 0.82 * x ** 0.8) * (1 + 0.05 * np.cos(q * 7))
                return x * k, y * k
            def wing(u, v):
                x, y = edge(u)
                x, y = 0.45 + (x - 0.45) * (0.02 + 0.98 * v), y * (0.02 + 0.98 * v)
                return o + np.outer(x * L, U) + np.outer(y * w, W) + np.outer(0.03 * np.sin(x * 3) * (1 - v * v), V(0, 0, -1))
            t.grid(wing, 44, 7, lambda u, v, p: mix("#ffffff", "#a6ecff" if part == "A" else "#ffc0ee", step(0.25, 1.0, v)), n, "tulle", closed=True, centre=lambda p: p - V(0, 0, 1))
            at = lambda x, y, z=0.0: o + U * x * L + W * y * w + V(0, 0, z)
            x, y = edge(np.arange(56) / 56)
            t.tube([at(p, q) for p, q in zip(x, y)], 0.0052, "#e9f6ff", n, seg=6, mat="pearl", closed=True)
            for ye in (0.62, 0.22, -0.2, -0.6):  # veins
                t.filigree([at(0.02, 0), at(0.35, ye * 0.45), at(0.78, ye * 0.85)], 0.0030, SILVER, n, n=12, seg=5)
            for i, (px, py, r) in enumerate(((0.90, 0.0, 0.020), (0.84, 0.42, 0.015), (0.84, -0.42, 0.015), (0.62, 0.68, 0.011))):
                t.gem(at(px, py, 0.003), r, ("#7fe0ff", "#ffb3ea", "#d5baff", "#fff0a0")[i], n, None, "drop" if i == 0 else "round")


def hambahaldjas():
    return girl("hambahaldjas", tone="#ffe2d0", iris="#3f8fd8", brow="#c99a4a", hair=fairy_hair, dress=fairy_dress, shoes=fairy_shoes, extra=fairy_wings, skirt=True, legs=True, head=1.16, drop=0.02, blush="#ff9db0")


def wand():
    """the grip at 0, the top at y 0.40"""
    t = Toy("toothWand")
    t.tube([(0, y, 0) for y in np.linspace(-0.10, 0.30, 9)], 0.0095, "#fff4fb", seg=8, mat="pearl")
    a = np.linspace(0, TAU * 6, 70)
    t.tube(np.stack([np.sin(a) * 0.0105, -0.09 + 0.37 * a / a[-1], np.cos(a) * 0.0105], 1), 0.0028, GOLD, seg=5, mat="metal")
    t.ball((0, -0.105, 0), 0.016, PEARL, None, "pearl", seg=10)
    c = V(0, 0.375, 0)
    A = outline("star", 10) * V(0.098, 0.098)
    t.tube(np.concatenate([A, np.zeros((10, 1), dtype=F)], 1) + c, 0.0088, GOLD, seg=8, mat="metal", closed=True)
    for s in S2:
        t.puffy(TOOTH2D[::1], c, 0.052, WHITE, None, face_to(V(0, 0, s)), 0.42, "pearl")
    for i in range(5):
        t.ball(np.append(A[2 * i], 0) + c, 0.013, PEARL, None, "pearl", seg=8)
    bowlet(t, (0, 0.265, 0.014), 0.062, "#ffb3dd", knot=GOLD, tails=1.4)
    return t.build()


# ================================================================ the mouse behind the stove
def hiir():
    """0.33 high, sitting up, facing +z"""
    t = Toy("hiir")
    G, G2, P_, IN = "#c2bcd8", "#fff3ee", "#ffaec2", "#ffc4d3"
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.05, 0)), "head": ("body", (0, 0.185, 0.01)), "tail1": ("root", (0, 0.035, -0.07)), "tail2": ("tail1", (0.07, 0.02, -0.14)), "tail3": ("tail2", (0.17, 0.02, -0.13))}
    B = Skin(G, k=0.03, vox=0.0078, wsoft=0.02)
    B.add(ell((0, 0.098, 0), (0.077, 0.094, 0.072)), "body").add(ell((0, 0.155, 0.006), (0.052, 0.055, 0.05)), "body", 0.03)
    B.blob(G2, ell((0, 0.095, 0.062), (0.050, 0.068, 0.04)), 0.016)
    t.skin(B, (-0.1, -0.01, -0.1), (0.1, 0.22, 0.1), ao=False, mat="velvet")
    head = lambda p: smin(smin(ell((0, 0.238, 0.012), (0.076, 0.066, 0.070))(p), ell((0, 0.219, 0.072), (0.036, 0.028, 0.034))(p), 0.035), smin(ell((0.042, 0.216, 0.045), (0.032, 0.028, 0.030))(p), ell((-0.042, 0.216, 0.045), (0.032, 0.028, 0.030))(p), 0.01), 0.03)
    H = Skin(G, k=0, vox=0.0068).add(head, "head").blob(G2, ell((0, 0.205, 0.085), (0.052, 0.026, 0.05)), 0.014)
    t.skin(H, (-0.1, 0.15, -0.08), (0.1, 0.33, 0.13), ao=False, mat="velvet")
    for s in S2:
        n = LR[s]
        b["ear" + n] = ("head", (s * 0.050, 0.285, -0.004)); b["arm" + n] = ("body", (s * 0.052, 0.152, 0.022)); b["leg" + n] = ("root", (s * 0.045, 0.03, 0.02))
        R = rot(ry=s * 14, rz=-s * 24)
        c = V(s * 0.076, 0.318, -0.008)
        t.ball(c, (0.052, 0.054, 0.013), G, "ear" + n, "velvet", R, seg=22)
        t.ball(c + R @ V(0, -0.003, 0.0085), (0.037, 0.039, 0.0075), IN, "ear" + n, "satin", R, seg=18)
        q, nn = onto(head, s * 0.0335, 0.252)
        E = face_to(unit(nn + V(0, 0, 0.8)))
        t.ball(q - nn * 0.001, (0.0135, 0.0175, 0.0065), "#3a2536", "head", "gloss", E, seg=16)
        t.ball(q + V(0.0035, 0.0065, 0.0058), 0.0045, WHITE, "head", "glow", seg=8)
        t.ball(q + V(-0.004, -0.006, 0.0058), 0.0022, WHITE, "head", "glow", seg=6)
        q, nn = onto(head, s * 0.052, 0.222)
        t.ball(q, (0.013, 0.010, 0.002), "#ff9db5", "head", "satin", face_to(nn), seg=10)
        for j in (-1, 0, 1):
            o = onto(head, s * 0.030, 0.215 + 0.005 * j)[0]
            t.tube(spline([o, o + V(s * 0.045, 0.006 + 0.012 * j, 0.006), o + V(s * 0.088, 0.004 + 0.020 * j, -0.008)], 8), 0.0015, "#fbf8ff", "head", seg=5, r1=0.0006)
        a, e, w = V(s * 0.052, 0.150, 0.022), V(s * 0.066, 0.112, 0.055), V(s * 0.030, 0.106, 0.086)
        t.tube(spline([a, e, w], 9), 0.0165, G, "arm" + n, seg=10, r1=0.012, mat="velvet")
        t.ball(w + V(-s * 0.004, 0, 0.004), (0.015, 0.013, 0.013), P_, "arm" + n, seg=12)
        t.ball((s * 0.052, 0.018, 0.048), (0.023, 0.018, 0.044), P_, "leg" + n, R=rot(ry=s * 14), seg=14)
        for j in (-1, 0, 1):
            t.ball(V(s * 0.052, 0.018, 0.048) + rot(ry=s * 14) @ V(j * 0.013, 0.001, 0.040), 0.0088, P_, "leg" + n, seg=8)
        t.ball((s * 0.050, 0.045, 0.015), (0.036, 0.042, 0.046), G, "leg" + n, "velvet", seg=14)
        t.tube([onto(head, s * x, y)[0] + V(0, 0, 0.0012) for x, y in ((0.0, 0.2085), (0.006, 0.2035), (0.014, 0.2045), (0.019, 0.2095))], 0.0020, "#a8486a", "head", seg=5)
    t.ball((0, 0.2275, 0.106), (0.0125, 0.0098, 0.009), "#ff7f9f", "head", "gloss", seg=12)
    t.ball((-0.003, 0.231, 0.1135), 0.0028, WHITE, "head", "glow", seg=6)
    T = spline([(0, 0.035, -0.06), (0.03, 0.018, -0.12), (0.09, 0.016, -0.15), (0.16, 0.018, -0.13), (0.205, 0.045, -0.09), (0.20, 0.090, -0.075), (0.17, 0.098, -0.075)], 34)
    def tail(p):
        k = np.linspace(0, 1, len(T))[np.argmin(((p[:, None] - T[None]) ** 2).sum(2), 1)]
        u, v = step(0.15, 0.38, k), step(0.45, 0.68, k)
        return {"tail1": 1 - u, "tail2": u * (1 - v), "tail3": u * v}
    t.tube(T, 0.0098, P_, tail, seg=9, r1=0.0045)
    # a small red scarf
    a = np.arange(36) / 36 * TAU
    t.tube(np.stack([np.sin(a) * 0.058, 0.178 - 0.006 * np.cos(a), 0.012 + np.cos(a) * 0.054], 1), 0.0145, RED, "body", seg=9, mat="velvet", closed=True)
    for x, y in ((0.026, 0.108), (0.044, 0.118)):
        t.tube(spline([(0.020, 0.172, 0.066), (x, 0.145, 0.080), (x + 0.004, y, 0.082)], 8), 0.0115, RED, "body", seg=8, mat="velvet", flat=0.5, up=(0, 0, 1))
        t.ball((x + 0.004, y - 0.004, 0.083), (0.0125, 0.0075, 0.007), "#fff3ee", "body", "velvet", seg=8)
    return t.build(b)


# ================================================================ the tiled stove
def stove():
    """1.36 wide, 0.95 deep, 2.95 high; the fire is at (0, 0.72, 0.50)"""
    t = Toy("toothStove")
    TILE, PAINT, PAINT2, WARM = "#fffdf6", "#4f8fdc", "#8fbdf0", "#f0e2c8"
    hx, hz = 0.60, 0.40
    bx(t, (0, 0.08, 0), (hx + 0.09, 0.08, hz + 0.09), "#d8c2a4", 0.03, "skin")
    bx(t, (0, 0.19, 0), (hx + 0.05, 0.05, hz + 0.05), "#f4ead6", 0.025, "gloss")
    bx(t, (0, 1.34, 0), (hx - 0.004, 1.12, hz - 0.004), "#e3d4ba", 0.01, "skin")
    rect = lambda y, g=0.0: V((hx + g, y, hz + g), (hx + g, y, -hz - g), (-hx - g, y, -hz - g), (-hx - g, y, hz + g))
    prof = [(0, 0), (0.02, 0.005), (0.035, 0.03), (0.035, 0.05), (0.075, 0.075), (0.095, 0.11), (0.095, 0.14), (0.0, 0.15)]
    for y, k in ((1.335, 0.62), (2.40, 1.35)):
        i0 = len(t.pieces)
        mould(t, rect(0), [(a * k, b * k) for a, b in prof], [TILE, TILE, PAINT2, TILE, TILE, TILE, TILE], closed=True, mat="gloss")
        turn(t, i0, None, (0, y, 0))
        t.tube(np.array([q + V(0, 0, 0) for q in rect(y + 0.045 * k, 0.045 * k)]), 0.008, GOLD, seg=6, mat="metal", closed=True)
    bx(t, (0, 2.59, 0), (hx + 0.10, 0.02, hz + 0.10), TILE, 0.012, "gloss")
    def tile(c, R, w, h, kind):
        q = rounded(V((-w, -h), (w, -h), (w, h), (-w, h)), 0.12, 3)
        i0 = len(t.pieces)
        relief(t, q, (0, 0, 0), 1, TILE, None, 0.026, "gloss", inset=0.90)
        relief(t, q * 0.84, (0, 0, 0.0265), 1, PAINT2, mat="gloss")
        relief(t, q * 0.79, (0, 0, 0.0275), 1, TILE, mat="gloss")
        r = min(w, h)
        if kind == 0:  # a cornflower
            for a in range(8):
                relief(t, outline("leaf", 8), rot(rz=45 * a) @ V(0, r * 0.34, 0) + V(0, 0, 0.029), r * 0.26, PAINT if a % 2 == 0 else PAINT2, rot(rz=45 * a), 0.004, "gloss")
            relief(t, outline("round", 10), (0, 0, 0.030), r * 0.13, YELLOW, None, 0.006, "gloss")
        elif kind == 1:  # a heart with leaves
            relief(t, outline("heart", 20), (0, r * 0.06, 0.029), r * 0.36, "#ff8fae", None, 0.006, "gloss")
            for a in (-62, 62, 118, -118):
                leaf(t, rot(rz=a) @ V(0, r * 0.36, 0) + V(0, 0, 0.028), r * 0.34, PAINT, rot(rz=a), 0.24)
        else:  # a star
            relief(t, outline("star", 10), (0, 0, 0.029), r * 0.46, PAINT, None, 0.006, "gloss")
            relief(t, outline("round", 10), (0, 0, 0.034), r * 0.14, WHITE, None, 0.004, "gloss")
        for a in range(4):
            relief(t, V((-0.5, -0.5), (0.5, -0.5), (0.5, 0.5)), (V(1, 1, 0) * V(w, h, 0) * 0.66 * V((1, -1, -1, 1)[a], (-1, -1, 1, 1)[a], 1)) + V(0, 0, 0.029), r * 0.13, PAINT2, rot(rz=-90 * a), mat="gloss", mid=(0.16, -0.16))
        turn(t, i0, R, c)
    nx, nz = 4, 3
    w, d = 2 * hx / nx, 2 * hz / nz
    rows = [(0.25, 1.33, 4), (1.44, 2.40, 4)]
    for y0, y1, n in rows:
        h = (y1 - y0) / n
        for j in range(n):
            y = y0 + (j + 0.5) * h
            for i in range(nx):
                x = -hx + (i + 0.5) * w
                if y1 < 1.4 and 0 < i < 3 and j in (1, 2):
                    continue  # the fire door is here
                tile(V(x, y, hz), None, w / 2 - 0.005, h / 2 - 0.005, (i + j) % 2 if y0 > 1.4 else 0 if (i + j) % 2 else 2)
            for s in S2:
                for i in range(nz):
                    tile(V(s * hx, y, -hz + (i + 0.5) * d), rot(ry=90 * s), d / 2 - 0.005, h / 2 - 0.005, (i + j) % 3)
    # the fire: a glowing arch with logs, a brass frame, an open pair of iron doors
    y0, wx = 0.54, 0.235
    arch_ = np.concatenate([V((-wx, 0), (wx, 0)), np.stack([wx * np.cos(np.linspace(0, math.pi, 15)), 0.26 + 0.18 * np.sin(np.linspace(0, math.pi, 15))], 1)])
    bx(t, (0, 0.79, hz + 0.004), (0.295, 0.262, 0.014), TILE, 0.012, "gloss")
    P = np.concatenate([arch_, np.zeros((len(arch_), 1), dtype=F)], 1) + V(0, y0, hz + 0.02)
    t._put(np.concatenate([P, V((0, y0 + 0.10, hz + 0.02), )]), [(i, (i + 1) % len(P), len(P)) for i in range(len(P))], mix("#6a1f12", "#ffb13d", np.concatenate([np.clip(1.15 - (P[:, 1] - y0) * 2.6, 0, 1) * 0.55, V(1.0)])), None, "glow", np.tile(V(0, 0, 1), (len(P) + 1, 1)))
    t.tube(P + V(0, 0, 0.012), 0.024, "#d99a2c", seg=8, mat="metal", closed=True)
    for x, a, y in ((-0.07, 12, 0.035), (0.08, -9, 0.035), (0.0, 4, 0.085)):
        dd = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0) * 0.13
        c = V(x, y0 + y, hz + 0.045)
        t.tube([c - dd, c + dd], 0.028, "#8a5230", seg=9)
        for s in S2:
            t.ball(c + dd * s, (0.008, 0.026, 0.026), "#ffcf96", None, "skin", rot(rz=a), seg=9)
    for i in range(7):
        t.ball((-0.17 + 0.057 * i, y0 + 0.012, hz + 0.06 + 0.01 * (i % 2)), 0.017, ("#ff7a2a", "#ffc24a")[i % 2], None, "glow", seg=7)
    for s in S2:
        i0 = len(t.pieces)
        A = rounded(V((0, 0), (wx, 0), (wx, 0.27), (0.10, 0.42), (0, 0.44)), 0.12, 3)
        relief(t, A, (0, 0, 0), 1, "#5b5570", None, 0.018, "gloss", (0.12, 0.2), 0.94)
        relief(t, outline("heart", 18), (0.12, 0.20, 0.018), 0.06, GOLD, None, 0.012, "metal")
        for y in (0.07, 0.31):
            t.tube([(0.012, y, 0.02), (0.10, y, 0.022)], 0.010, GOLD, seg=6, mat="metal")
        t.ball((0.205, 0.17, 0.035), 0.019, GOLD, None, "metal", seg=8)
        turn(t, i0, rot(ry=-22), (0, 0, 0), (1, 1, 1))
        if s < 0:
            turn(t, i0, None, (0, 0, 0), (-1, 1, 1))
        turn(t, i0, None, (s * (wx + 0.035), y0 - 0.005, hz + 0.03))
    # below: the ash door; above: a round brass damper; in the upper half a warm niche with a jug
    bx(t, (0, 0.40, hz + 0.028), (0.16, 0.055, 0.012), "#5b5570", 0.01, "gloss")
    t.ball((0, 0.40, hz + 0.052), (0.045, 0.014, 0.014), GOLD, None, "metal", seg=10)
    lathe(t, [(0.055, 0), (0.055, 0.012), (0.035, 0.022), (0, 0.026)], GOLD, (0.45, 1.24, hz + 0.028), 16, "metal", R=rot(rx=90))
    # the top: a scalloped crest with a crown and two urns
    x = np.linspace(-hx - 0.06, hx + 0.06, 41)
    crest = 0.10 + 0.24 * np.exp(-(x / 0.24) ** 2) + 0.012 * np.abs(np.sin((x / (hx + 0.06)) * math.pi * 3.5))
    A = np.concatenate([V((x[-1], 0), ), np.stack([x, crest], 1)[::-1], V((x[0], 0), )])
    slab(t, A, 0.07, TILE, (0, 2.60, hz + 0.02), mid=(0, 0.01), bevel=0.012)
    t.tube(np.stack([x, 2.60 + crest, 0 * x + hz + 0.02], 1), 0.016, PAINT2, seg=6, mat="gloss")
    relief(t, outline("heart", 28), (0, 2.76, hz + 0.056), 0.095, "#ff8fae", None, 0.02, "gloss")
    for s in S2:
        relief(t, FLOWER_, (s * 0.32, 2.68, hz + 0.056), 0.055, PAINT, None, 0.012, "gloss"); relief(t, outline("round", 10), (s * 0.32, 2.68, hz + 0.068), 0.018, YELLOW, None, 0.006, "gloss")
        lathe(t, [(0.0, 0), (0.05, 0), (0.05, 0.015), (0.022, 0.035), (0.055, 0.10), (0.05, 0.14), (0.028, 0.16), (0.036, 0.175), (0.014, 0.20), (0, 0.225)], [TILE, TILE, PAINT2, TILE, TILE, PAINT2, TILE, GOLD, TILE, TILE], (s * (hx + 0.02), 2.61, 0.30), 14)
    little_crown(t, (0, 2.955, hz + 0.02), 0.055, 0.065, n=6)
    return t.build()


FLOWER_ = R_.FLOWER


def logs():
    """birch wood for the stove, 0.75 wide"""
    t = Toy("toothLogs")
    k = 0
    for row, n in enumerate((4, 3, 2)):
        for i in range(n):
            x, y = (i - (n - 1) / 2) * 0.155, 0.075 + row * 0.132
            z = 0.02 * ((k * 5) % 3 - 1)
            t.tube([(x, y, z - 0.24), (x, y, z + 0.24)], 0.074, "#f7f1ea", seg=14)
            for q in S2:
                relief(t, outline("round", 14), (x, y, z + q * 0.2405), 0.070, "#ffd9a0", rot(ry=0 if q > 0 else 180), mat="skin")
                for r in (0.045, 0.022):
                    t.tube(ring_path(r, r, 14, (x, y, z + q * 0.2415)), 0.003, "#e0a45e", seg=4, closed=True)
            for j in range(4):
                a = 0.5 + j * 1.1 + k
                t.ball((x + math.sin(a) * 0.073, y + math.cos(a) * 0.073, z - 0.16 + 0.1 * j), (0.022, 0.022, 0.006), "#7a675e", None, seg=6) if y + math.cos(a) * 0.07 > 0.03 else None
            k += 1
    return t.build()


# ================================================================ the box, the coin, the note
def box_():
    """a heart-shaped box, 0.2 wide; things lie in it at y 0.07"""
    t = Toy("toothBox")
    H_ = outline("heart", 36) * 0.10
    slab(t, H_, 0.066, "#ff8fc0", (0, 0.033, 0), UPR, "gloss", 0.008)
    slab(t, H_ * 1.05, 0.012, GOLD, (0, 0.008, 0), UPR, "metal", 0.004)
    t.tube((np.concatenate([H_ * 1.0, 0 * H_[:, :1]], 1)) @ UPR.T + V(0, 0.066, 0), 0.006, GOLD, seg=6, mat="metal", closed=True)
    t.puffy(H_ * 0.9 / 0.09, (0, 0.062, 0), 0.09, "#fff0f7", None, UPR, 0.10, "velvet", tip="#ffc9de")
    for i in range(9):
        q = H_[(i * 4 + 2) % 36] * 1.02
        n = unit(V(q[0], 0, -q[1]) + V(0, 0, 0.0))
        t.puffy("star" if i % 2 else "heart", V(q[0], 0.036, -q[1]), 0.0125, "#fff6b8" if i % 2 else "#ffffff", None, face_to(n), 0.35, "gloss")
    return t.build()


def box_lid():
    """turns round x at the back of the box: put it at (0, 0.069, -0.07)"""
    t = Toy("toothLid")
    H_ = outline("heart", 36) * 0.103
    o = V(0, 0, 0.07)
    slab(t, H_, 0.026, "#ff7ab2", o + V(0, 0.015, 0), UPR, "gloss", 0.009)
    t.tube((np.concatenate([H_, 0 * H_[:, :1]], 1)) @ UPR.T + o + V(0, 0.004, 0), 0.006, GOLD, seg=6, mat="metal", closed=True)
    t.puffy(H_ * 0.82 / 0.09, o + V(0, 0.026, 0), 0.09, "#ff9cc6", None, UPR, 0.16, "satin", tip="#ff7ab2")
    t.puffy(TOOTH2D, o + V(0, 0.040, 0.006), 0.036, WHITE, None, UPR, 0.4, "pearl")
    t.beads((np.concatenate([H_ * 0.86, 0 * H_[:, :1]], 1)) @ UPR.T + o + V(0, 0.031, 0), 0.0042, 0.016, PEARL, closed=True, seg=6)
    return t.build()


def coin():
    """a gold coin facing +z, radius 0.07"""
    t = Toy("toothCoin")
    C, C2 = "#ffcf45", "#ffe07a"
    lathe(t, [(0, -0.008), (0.060, -0.008), (0.062, -0.011), (0.070, -0.011), (0.072, -0.007), (0.072, 0.007), (0.070, 0.011), (0.062, 0.011), (0.060, 0.008), (0, 0.008)], C, seg=40, mat="metal", R=rot(rx=90), sharp=False)
    for s in S2:
        R = face_to(V(0, 0, s))
        relief(t, R_.CROWN, R @ V(0, 0.006, 0.008), 0.028, C2, R, 0.006, "metal", (0, -0.25))
        t.puffy("heart", R @ V(0, -0.026, 0.008), 0.014, "#ff7a9f", None, R, 0.35, "gloss")
        for i in range(16):
            a = i / 16 * TAU
            t.ball(R @ V(math.cos(a) * 0.052, math.sin(a) * 0.052, 0.008), 0.0026, C2, None, "metal", seg=5)
    return t.build()


def note():
    """a tiny letter: hearts and scribbles. 0.19 x 0.24, facing +z"""
    t = Toy("toothNote")
    bend = lambda x, y: 0.014 * np.cos(np.asarray(y) * 13) + 0.05 * np.asarray(x) ** 2 * 10
    for k, c, z in ((1.0, "#ffb8d6", 0.0), (0.92, "#fffdf4", 0.0012)):
        g = lambda u, v, k=k, z=z: np.stack([(u - 0.5) * 0.19 * k, (v - 0.5) * 0.24 * k, bend((u - 0.5) * 0.19 * k, (v - 0.5) * 0.24 * k) + z], 1)
        t.grid(g, 12, 14, c, None, "satin", centre=lambda p: p - V(0, 0, 1))
    at = lambda x, y, z=0.003: V(x, y, float(bend(x, y)) + z)
    for i, w in enumerate((0.125, 0.105, 0.12)):
        y = 0.030 - i * 0.026
        t.tube([at(-0.062 + w * k, y + 0.0045 * math.sin(k * 30 + i)) for k in np.linspace(0, 1, 30)], 0.0022, "#8f6fd8", seg=5)
    t.puffy(TOOTH2D, at(-0.045, 0.078), 0.021, "#f4f8ff", None, None, 0.3, "gloss", tip="#a9c6ec")
    for x, y, r, c in ((0.0, 0.079, 0.016, "#ff5c8a"), (0.045, 0.078, 0.021, "#ff8fb8"), (-0.045, -0.068, 0.019, "#ff8fb8"), (0.0, -0.076, 0.024, "#ff5c8a"), (0.046, -0.068, 0.019, "#ffb03d")):
        t.puffy("heart" if c != "#ffb03d" else "star", at(x, y), r, c, None, None, 0.22, "satin")
    return t.build()


# ================================================================ food
def apple(name, bites=0):
    """0.17 high, the middle at 0; the bites are towards +z"""
    def f():
        t = Toy(name)
        r = 0.078
        def d(p):
            q = np.hypot(p[:, 0], p[:, 2])
            a = ell((0, 0, 0), (r, r * 0.93, r))(p)
            a = smax(a, -ell((0, r * 1.02, 0), (0.030, 0.026, 0.030))(p), 0.03)
            return smax(a, -ell((0, -r * 1.02, 0), (0.024, 0.016, 0.024))(p), 0.02) + 0.02 * np.clip(-p[:, 1], 0, 1) * np.clip(q, 0, 1) * 6
        s = Skin("#f2384f", k=0, vox=0.0062).add(d)
        s.paint("#ff8a5a", lambda p: 0.55 * step(0.02, 0.08, p[:, 1]) * step(0.06, 0.02, np.hypot(p[:, 0], p[:, 2])))
        s.paint("#ffd76a", lambda p: 0.5 * step(0.45, 0.95, np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9 + p[:, 1] * 12)) * step(-0.06, 0.06, p[:, 1]))
        for i in range(bites):
            c = V((-0.030, 0.026, 0.0, -0.05)[i], (0.022, 0.014, -0.030, -0.03)[i], 0.080)
            for k in range(3):
                s.cut(ell(c + V((k - 1) * 0.019, -0.004 * abs(k - 1), 0), 0.024), 0.004, "#fff3cf")
        t.skin(s, (-0.1, -0.1, -0.1), (0.1, 0.1, 0.1), ao=False, mat="gloss")
        t.tube(spline([(0, 0.050, 0), (0.003, 0.082, 0), (0.014, 0.104, 0.002)], 8), 0.0045, "#8a5a34", seg=6)
        leaf(t, (0.006, 0.084, 0), 0.058, "#5fbf5a", rot(ry=30, rz=-62), 0.3)
        leaf(t, (0.006, 0.084, 0), 0.058, "#5fbf5a", rot(ry=210, rz=62), 0.3)
        return t.build()
    return f


def apple_bowl():
    t = Toy("toothApples")
    lathe(t, [(0.0, 0.0), (0.09, 0.0), (0.095, 0.015), (0.07, 0.03), (0.15, 0.07), (0.205, 0.13), (0.215, 0.135), (0.20, 0.13), (0.12, 0.07), (0, 0.055)], ["#7fbdf2"] * 4 + ["#bfe2fb", WHITE, GOLD, "#eaf6ff", "#cfe6fb", "#cfe6fb"], seg=32)
    for i in range(10):
        a = i / 10 * TAU
        t.puffy("heart", (math.sin(a) * 0.176, 0.094, math.cos(a) * 0.176), 0.017, "#ff8fb0", None, face_to(V(math.sin(a), -0.7, math.cos(a))), 0.3, "gloss")
    for i, (x, z, y, c) in enumerate(((-0.085, 0.045, 0.135, "#f2384f"), (0.08, 0.05, 0.135, "#ffc93d"), (0.0, -0.085, 0.135, "#f2384f"), (0.0, 0.02, 0.235, "#8fd05a"))):
        d = lambda p, x=x, y=y, z=z: smax(ell((x, y, z), (0.076, 0.070, 0.076))(p), -ell((x, y + 0.078, z), (0.028, 0.024, 0.028))(p), 0.028)
        t.shape(d, c, vox=0.012, mat="gloss", near=((x, y, z), 0.095), adapt=0.05)
        t.tube([(x, y + 0.05, z), (x + 0.008, y + 0.095, z)], 0.0045, "#8a5a34", seg=5)
        leaf(t, (x + 0.004, y + 0.075, z), 0.06, "#5fbf5a", rot(ry=70 * i, rz=-60), 0.3)
    return t.build()


def carrot(name, bite=False):
    """along y: the tip (or the bite) at y 0.17, the green from 0 down"""
    def f():
        t = Toy(name)
        L = 0.17 if not bite else 0.10
        k = np.linspace(0, L / 0.17, 16)
        rr = [0.029 * (1 - q) ** 0.62 * (1 + 0.045 * math.sin(q * 46)) + 0.0025 for q in k]
        t.tube([(0, 0.17 * q, 0) for q in k], rr, "#ff8a2a", seg=14, mat="gloss")
        t.ball((0, 0.002, 0), (0.0305, 0.012, 0.0305), "#ff8a2a", None, "gloss", seg=14)
        for i in range(6):
            a = i * 2.4
            t.tube(ring_path(rr[2 + i % 8] + 0.0004, rr[2 + i % 8] + 0.0004, 20, (0, 0.17 * k[2 + i % 8], 0), "zx", a)[:7], 0.0014, "#e06a14", seg=4)
        if bite:
            for i in range(5):
                a = i / 5 * TAU
                t.ball((math.sin(a) * 0.008, L - 0.002, math.cos(a) * 0.008), (0.0085, 0.006 + 0.002 * (i % 2), 0.0085), "#ffc27a", None, "satin", seg=8)
        for i in range(9):
            a = i * 2.4
            o = 0.012 + 0.030 * (i / 9)
            P = spline([(0, 0, 0), (math.sin(a) * o * 0.5, -0.04, math.cos(a) * o * 0.5), (math.sin(a) * o * 1.6, -0.095 - 0.012 * (i % 3), math.cos(a) * o * 1.6)], 7)
            t.tube(P, 0.0038, "#4faa4a", seg=5, r1=0.002)
            for j in (2, 4, 6):
                leaf(t, P[j], 0.034, "#63c05a", face_to(V(math.sin(a), 0.3, math.cos(a)), (math.sin(a) * 0.4, -1, math.cos(a) * 0.4)), 0.42)
        return t.build()
    return f


def carrot_plate():
    """a lunch plate: carrot sticks, peas, a little bowl of dip"""
    t = Toy("toothLunch")
    plate(t, 0.155, "#ffb8d4")
    for i, (x, z, a) in enumerate(((-0.055, 0.03, 10), (-0.02, 0.045, -4), (0.02, 0.05, 6), (-0.04, 0.02, 24))):
        R = rot(ry=a)
        c = V(x, 0.030 + (0.022 if i == 3 else 0), z)
        t.tube([c + R @ V(-0.05, 0, 0), c + R @ V(0.055, 0, 0)], 0.013, ("#ff8a2a", "#ff9c42")[i % 2], seg=8, r1=0.008, mat="gloss")
    lathe(t, [(0, 0.012), (0.03, 0.012), (0.045, 0.045), (0.042, 0.047), (0.030, 0.036), (0, 0.036)], ["#8fd0ff"] * 3 + [WHITE, "#fff8ea", "#fff8ea"], (0.062, 0, -0.045), 16)
    rnd = np.random.default_rng(4)
    for i in range(13):
        a, r = i * 2.4, 0.010 * math.sqrt(i)
        t.ball((-0.060 + math.sin(a) * r * 1.15, 0.026 + 0.010 * (i < 4), -0.052 + math.cos(a) * r * 1.15), 0.0115, ("#7fd05a", "#6cc04a")[i % 2], None, "gloss", seg=8)
    return t.build()


def porridge(name, c, c2):
    def f():
        t = Toy(name)
        lathe(t, [(0, 0), (0.05, 0), (0.052, 0.012), (0.09, 0.035), (0.118, 0.080), (0.121, 0.084), (0.113, 0.080), (0.10, 0.064), (0, 0.066)], [c, c, c, c, c2, WHITE, "#fff6e0", "#fff1cf", "#fff6de"], seg=28)
        t.tube(ring_path(0.117, 0.117, 32, (0, 0.082, 0), "zx"), 0.0045, GOLD, seg=5, mat="metal", closed=True)
        for i, (x, z) in enumerate(((0.0, 0.0), (0.03, 0.02), (-0.028, 0.024), (0.005, -0.034), (-0.035, -0.014), (0.036, -0.016))):
            t.ball((x, 0.071, z), 0.0135, ("#e8375c", "#5f6fd8")[i % 2], None, "gloss", seg=9)
        for i in range(8):
            a = i / 8 * TAU
            t.ball((math.sin(a) * 0.108, 0.057, math.cos(a) * 0.108), 0.0085, WHITE, None, "gloss", seg=7)
        return t.build()
    return f


# ================================================================ kitchen: jars and a clock
def jars():
    """a shelf on the wall with jars, 1.5 wide; the board at y 0"""
    t = Toy("toothJars")
    bx(t, (0, -0.022, 0.13), (0.78, 0.022, 0.14), "#fff3f8", 0.014, "gloss")
    bx(t, (0, -0.05, 0.12), (0.74, 0.010, 0.12), GOLD, 0.005, "metal")
    for s in S2:
        t.tube(spline([(s * 0.6, -0.05, 0.22), (s * 0.6, -0.10, 0.10), (s * 0.6, -0.22, 0.015)], 10), 0.014, GOLD, seg=6, mat="metal")
    t.lace([(-0.76, -0.045, 0.272), (0.76, -0.045, 0.272)], lambda p: 0 * p + V(0, -1, 0), 0.06, closed=False, repeat=22)
    for i, (x, c, l, h) in enumerate(((-0.58, "#ff8f9f", "#ff5c8a", 0.20), (-0.34, "#ffd65c", "#7fbdf2", 0.25), (-0.09, "#9bd98a", "#b48cf0", 0.18), (0.40, "#c9a2f8", "#ffc83d", 0.24), (0.61, "#ffb27a", "#ff8fc0", 0.19))):
        o = V(x, 0, 0.13)
        lathe(t, [(0, 0), (0.078, 0), (0.085, 0.012), (0.085, h * 0.8), (0.070, h * 0.92), (0.070, h)], ["#ffffff", c, c, c, "#ffffff", "#ffffff"], o, 20)
        lathe(t, [(0.078, h), (0.080, h + 0.008), (0.072, h + 0.03), (0.03, h + 0.04), (0, h + 0.042)], l, o, 20, "satin")
        t.ball(o + V(0, h + 0.05, 0), 0.016, GOLD, None, "metal", seg=8)
        t.puffy("heart" if i % 2 else "star", o + V(0, h * 0.42, 0.084), 0.036, "#ffffff", None, None, 0.2, "gloss")
    lathe(t, [(0, 0), (0.045, 0), (0.06, 0.03), (0.055, 0.08), (0.035, 0.11), (0.045, 0.13), (0, 0.12)], "#8fd0ff", (0.16, 0, 0.13), 16)
    for i in range(5):
        a = i * 2.4
        q = V(0.16 + math.sin(a) * 0.05, 0.22 + 0.03 * (i % 2), 0.13 + math.cos(a) * 0.04)
        t.tube([(0.16, 0.11, 0.13), q], 0.004, "#5fae5a", seg=5)
        t.puffy(FLOWER_, q, 0.036, ("#ff8fc0", "#fff3b0", "#c9a2f8")[i % 3], None, face_to(V(math.sin(a) * 0.4, 0.3, 1)), 0.3, "satin")
        t.ball(q + V(0, 0, 0.012), 0.010, YELLOW, None, "satin", seg=6)
    return t.build()


# ================================================================ the kindergarten
def paper(t, w, x, y, tilt, bg, draw, k=1.0):
    """a child's drawing on the wall: a sheet with a coloured edge, two pins, and flat shapes"""
    q, R = on_wall(w, x, y, 0.006)
    R = R @ rot(rz=tilt)
    S = V((-0.30, -0.22), (0.30, -0.22), (0.30, 0.22), (-0.30, 0.22)) * k
    relief(t, S * 1.09, q, 1, WHITE, R, 0.008, "satin", inset=0.98)
    relief(t, S * 1.0, q + R @ V(0, 0, 0.009), 1, bg, R, mat="satin")
    for s in S2:
        t.ball(q + R @ V(s * 0.28 * k, 0.20 * k, 0.014), 0.016, (RED, BLUE)[s > 0], None, "gloss", seg=8)
    put = lambda kind, c, r, col, a=0, z=0.012, n=None: relief(t, outline(kind, n) if isinstance(kind, str) else V(*kind), q + R @ V(c[0] * k, c[1] * k, z), r * k, col, R @ rot(rz=a), 0.004, "satin")
    line = lambda pts, r, col: t.tube([q + R @ V(a * k, b * k, 0.013) for a, b in pts], r * k, col, seg=5, mat="satin")
    draw(put, line)


SQ = ((-1, -1), (1, -1), (1, 1), (-1, 1))


def d_sun(put, line):
    put(((-6, -1.2), (6, -1.2), (6, 0.6), (0, 1.3), (-6, 0.6)), (0, -0.155), 0.048, "#8fd67a")
    put("round", (0.12, 0.07), 0.075, YELLOW)
    for i in range(8):
        a = i / 8 * TAU
        line([(0.12 + math.cos(a) * 0.09, 0.07 + math.sin(a) * 0.09), (0.12 + math.cos(a) * 0.125, 0.07 + math.sin(a) * 0.125)], 0.006, "#ffb02e")
    for x, c in ((-0.18, RED), (-0.08, LILAC)):
        line([(x, -0.15), (x, -0.03)], 0.006, "#4faa4a")
        put(tuple(map(tuple, FLOWER_)), (x, -0.01), 0.045, c); put("round", (x, -0.01), 0.016, YELLOW, z=0.017)


def d_house(put, line):
    put(SQ, (0, -0.06), 0.085, "#ffb0a0"); put(((-1.35, 0), (1.35, 0), (0, 1.0)), (0, 0.025), 0.088, "#ff6f5c")
    put(((-1, -1.6), (1, -1.6), (1, 1.4), (-1, 1.4)), (0, -0.09), 0.024, "#8a5bd0", z=0.017)
    for s in S2:
        put(SQ, (s * 0.052, -0.03), 0.018, "#cfeaff", z=0.017)
    put("round", (-0.20, 0.13), 0.04, YELLOW); line([(-0.29, -0.15), (0.29, -0.15)], 0.009, "#6cc05a")


def d_tooth(put, line):
    put(tuple(map(tuple, TOOTH2D)), (0, 0.0), 0.15, "#9fc3ee"); put(tuple(map(tuple, TOOTH2D)), (0, 0.0), 0.135, WHITE, z=0.016)
    for s in S2:
        put("oval", (s * 0.042, 0.045), 0.015, "#4a2b3a", z=0.021); put("round", (s * 0.075, 0.01), 0.018, "#ffb0c2", z=0.021)
    line([(-0.03, 0.005), (0, -0.018), (0.03, 0.005)], 0.0045, "#d8486c") ; line([(-0.03, 0.006), (0, -0.017), (0.03, 0.006)], 0.011, "#d8486c")
    for x, y, c in ((-0.21, 0.12, YELLOW), (0.21, 0.10, RED), (0.20, -0.13, LILAC), (-0.21, -0.12, GREEN)):
        put("star", (x, y), 0.035, c)


def d_rainbow(put, line):
    for i, c in enumerate(("#ff5c7a", "#ffa03d", "#ffd93d", "#6fd07a", "#5fb0f5", "#a77cf0")):
        r = 0.21 - 0.022 * i
        line([(math.cos(a) * r, math.sin(a) * r - 0.11) for a in np.linspace(0, math.pi, 17)], 0.0125, c)
    for s in S2:
        for x, y, r in ((0, 0, 0.04), (0.035, 0.01, 0.034), (-0.032, 0.005, 0.03)):
            put("round", (s * 0.16 + x, -0.125 + y), r, WHITE, z=0.024)


def d_cat(put, line):
    put("oval", (0, -0.08), 0.10, "#ffb45e"); put("round", (0, 0.06), 0.078, "#ffb45e", z=0.014)
    for s in S2:
        put(((-1, 0), (1, 0), (0, 1.5)), (s * 0.05, 0.115), 0.034, "#ffb45e", -s * 18, z=0.014); put("round", (s * 0.028, 0.07), 0.011, "#4a2b3a", z=0.020)
        for j in S2:
            line([(s * 0.03, 0.04), (s * 0.12, 0.04 + 0.014 * j)], 0.003, "#8a5a34")
    put("heart", (0, 0.042), 0.012, "#ff6f8f", z=0.020); line([(0.09, -0.13), (0.17, -0.10), (0.16, -0.02)], 0.013, "#ffb45e")


def room_kindergarten():
    t = Toy("toothRoom")
    mids = wallpaper(t, "#fdeeb8", "#f9e5a0", 0.57, 0.9)
    for w, x, i in mids:  # dots
        for k in range(5):
            y = 1.15 + k * 0.5 + (0.25 if i % 2 else 0)
            if y < 3.2 and not (w is BACK and in_window(x, y, 0.2)):
                q, R = on_wall(w, x, y)
                relief(t, outline("round", 10), q, 0.032, ("#ffc7d9", "#bfe4ff", "#c9efc0")[(i + k) % 3], R)
    shell_common(t, WHITE, (0.2, 0.95, "#c9ecf4", "#e4f8fb"), groove="#8fc4d0")
    boards(t, "#f2cf9c", "#e6bb84")
    paper(t, BACK, -3.55, 2.32, 4, "#cfeaff", d_sun, 1.12)
    paper(t, BACK, -2.62, 1.86, -5, "#e8f9d8", d_house, 1.12)
    paper(t, BACK, -1.70, 2.36, 3, "#ffe3ef", d_tooth, 1.25)
    paper(t, BACK, -0.72, 1.90, -3, "#e6f3ff", d_rainbow, 1.12)
    paper(t, BACK, 0.24, 2.34, 5, "#eaffea", d_cat, 1.12)
    paper(t, R_.LEFT, -0.9, 1.95, -4, "#fff0d8", d_house, 1.2); paper(t, R_.RIGHT, 0.4, 1.95, 4, "#e6f3ff", d_sun, 1.2)
    # bunting under the cornice
    C = ("#ff7f9f", "#ffc93d", "#6fc7f5", "#8fd67a", "#b48cf0")
    for w in WALLS:
        n = max(1, round((w[3] - w[2]) / 1.55))
        s = (w[3] - w[2]) / n
        for i in range(n):
            f = lambda u: w[0] @ V(w[2] + (i + u) * s, 3.52 - 0.24 * math.sin(math.pi * u), 0.05) + w[1]
            t.tube([f(u) for u in np.linspace(0, 1, 11)], 0.008, WHITE, seg=5, caps=False)
            for j in range(7):
                u = (j + 0.5) / 7
                d = f(u + 0.02) - f(u - 0.02)
                a = math.degrees(math.atan2(d[1], np.linalg.norm(d * V(1, 0, 1))))
                relief(t, V((-0.5, 0), (0, -1.15), (0.5, 0)), f(u) + w[0] @ V(0, 0, 0.004), 0.155, C[(i * 7 + j) % 5], w[0] @ rot(rz=a), 0.008, "satin", (0, -0.4))
    return t.build()


def kids_table():
    """a long low table: 4.3 x 0.9, its top at y 0.545"""
    t = Toy("toothTable")
    slab(t, rounded(V((-2.15, -0.45), (2.15, -0.45), (2.15, 0.45), (-2.15, 0.45)), 0.07, 7), 0.05, "#ffd65c", (0, 0.52, 0), UPR, "gloss", 0.018)
    slab(t, rounded(V((-2.10, -0.40), (2.10, -0.40), (2.10, 0.40), (-2.10, 0.40)), 0.07, 7), 0.012, "#fff6dc", (0, 0.541, 0), UPR, "satin", 0.004)
    bx(t, (0, 0.455, 0.36), (1.95, 0.04, 0.018), WHITE, 0.012, "gloss")
    for i in range(9):  # hearts and stars along the front
        x = -1.76 + i * 0.44
        t.puffy("heart" if i % 2 else "star", (x, 0.455, 0.378), 0.045, ("#ff7f9f", "#6fb7f5", "#7fd07a", "#b48cf0")[i % 4], None, None, 0.25, "gloss")
    for x in (-1.95, 0, 1.95):
        for z in S2:
            c = V(x, 0, z * 0.32)
            lathe(t, [(0.0, 0), (0.05, 0), (0.055, 0.03), (0.042, 0.06), (0.036, 0.30), (0.045, 0.50)], ["#ff7f9f", "#ff7f9f", "#ff7f9f", WHITE, WHITE, WHITE], c, 12)
    return t.build()


def kids_chair(name, c, c2):
    """a small chair, the seat at y 0.33"""
    def f():
        t = Toy(name)
        slab(t, rounded(V((-0.19, -0.18), (0.19, -0.18), (0.19, 0.18), (-0.19, 0.18)), 0.2, 5), 0.035, c, (0, 0.312, 0), UPR, "gloss", 0.012)
        A = rounded(V((-0.19, 0), (0.19, 0), (0.20, 0.26), (0, 0.34), (-0.20, 0.26)), 0.22, 5)
        slab(t, A, 0.03, c, (0, 0.44, -0.195), rot(rx=-7), "gloss", 0.01, mid=(0, 0.15))
        relief(t, outline("heart", 24), (0, 0.59, -0.196), 0.075, c2, rot(rx=-7), 0.012, "gloss")
        relief(t, outline("heart", 24), (0, 0.59, -0.232), 0.075, c2, rot(ry=180) @ rot(rx=7), 0.012, "gloss")
        for x in S2:
            t.tube([(x * 0.165, 0.30, -0.165), (x * 0.165, 0.50, -0.188)], 0.017, WHITE, seg=8, mat="gloss")
            for z in S2:
                t.tube([(x * 0.155, 0.30, z * 0.145), (x * 0.18, 0.0, z * 0.17)], 0.018, WHITE, seg=8, mat="gloss")
                t.ball((x * 0.18, 0.012, z * 0.17), (0.024, 0.014, 0.024), c2, None, "gloss", seg=8)
        return t.build()
    return f


def toy_shelf():
    """low open shelves with toys and books, 1.9 wide, 0.95 high"""
    t = Toy("toothShelf")
    W, H, D = 0.95, 0.92, 0.20
    bx(t, (0, H / 2, -D + 0.01), (W, H / 2, 0.012), "#fff0dc", 0.006, "satin")
    for y in (0.05, 0.47, H):
        bx(t, (0, y, 0), (W + (0.03 if y > 0.9 else 0), 0.022, D + (0.02 if y > 0.9 else 0)), WHITE if y < 0.9 else "#ffb8d0", 0.012, "gloss")
    for x in (-W, -W / 3, W / 3, W):
        bx(t, (x, H / 2, 0), (0.02, H / 2, D), WHITE, 0.012, "gloss")
    rnd = np.random.default_rng(3)
    cols = ("#ff7f9f", "#6fb7f5", "#ffd65c", "#8fd67a", "#b48cf0", "#ffa35c")
    for cx, y in ((-0.633, 0.49), (0.633, 0.07)):  # books
        x = cx - 0.25
        for i in range(9):
            h, w = 0.24 + 0.09 * rnd.random(), 0.020 + 0.010 * rnd.random()
            if x + 2 * w > cx + 0.27:
                break
            bx(t, (x + w, y + h / 2, 0.02), (w * 0.94, h / 2, 0.13), cols[i % 6], 0.006, "satin", rot(rz=0))
            bx(t, (x + w, y + h * 0.75, 0.152), (w * 0.95, 0.010, 0.002), "#fff6d8", 0.001, "satin")
            x += 2 * w
    for cx, y, c in ((-0.633, 0.07, "#8fd0ff"), (0.0, 0.07, "#ffc4dc")):  # boxes with a label
        bx(t, (cx, y + 0.13, 0.02), (0.25, 0.13, 0.16), c, 0.025, "satin")
        t.puffy("star" if cx else "heart", (cx, y + 0.13, 0.181), 0.06, WHITE, None, None, 0.2, "satin")
    for i, (x, z, c) in enumerate(((-0.10, 0.0, "#ffd65c"), (0.08, 0.02, "#ff7f9f"), (-0.01, 0.05, "#7fd07a"))):  # building blocks
        bx(t, (x, 0.56 + (0.14 if i == 2 else 0), z), (0.068, 0.068, 0.068), c, 0.014, "gloss", rot(ry=12 * i - 8))
        t.puffy(("star", "heart", "flower")[i], V(x, 0.56 + (0.14 if i == 2 else 0), z) + rot(ry=12 * i - 8) @ V(0, 0, 0.068), 0.036, WHITE, None, rot(ry=12 * i - 8), 0.2, "gloss")
    for i in range(5):  # a stacking ring toy
        t.tube(ring_path(0.095 - 0.014 * i, 0.095 - 0.014 * i, 22, (0.633, 0.53 + 0.045 * i, 0.02), "zx"), 0.026, cols[i], seg=8, mat="gloss", closed=True)
    t.ball((0.633, 0.77, 0.02), 0.032, RED, None, "gloss", seg=12)
    # on top: a globe, a pot of pencils
    t.ball((-0.62, 1.12, 0), 0.115, "#7cc6f8", None, "gloss", seg=20)
    for a, e, r in ((0.2, 0.3, 0.05), (0.9, -0.2, 0.045), (-0.6, 0.1, 0.055), (-0.2, -0.5, 0.04)):
        d = V(math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e))
        t.puffy("flower", V(-0.62, 1.12, 0) + d * 0.111, r, "#8fd67a", None, face_to(d), 0.12, "gloss", n=14)
    t.tube([V(-0.62, 1.12, 0) + rot(rz=20) @ V(math.cos(a) * 0.135, math.sin(a) * 0.135, 0) for a in np.linspace(-1.6, 1.6, 16)], 0.008, GOLD, seg=6, mat="metal")
    lathe(t, [(0, 0), (0.08, 0), (0.08, 0.015), (0.02, 0.03), (0.014, 0.05)], GOLD, (-0.62, 0.945, 0), 16, "metal")
    lathe(t, [(0, 0), (0.055, 0), (0.062, 0.13), (0.055, 0.13), (0.05, 0.03), (0, 0.03)], "#b48cf0", (0.42, 0.943, 0.02), 16)
    for i in range(6):
        a = i / 6 * TAU
        o, q = V(0.42, 0.97, 0.02), V(0.42 + math.sin(a) * 0.06, 1.17 + 0.02 * (i % 2), 0.02 + math.cos(a) * 0.05)
        t.tube([o, q], 0.0095, cols[i], seg=6, mat="gloss")
        t.tube([q, q + unit(q - o) * 0.035], 0.0095, "#ffe3bd", seg=6, r1=0.001)
    return t.build()


def rug_():
    """a round rug like a sun, radius 1.5"""
    t = Toy("toothRug")
    for i, (r, c) in enumerate(((1.5, "#ff9fb8"), (1.36, "#fff6e0"), (1.28, "#ffd65c"), (1.02, "#fff6e0"), (0.94, "#9fdcf5"), (0.68, "#fff6e0"), (0.60, "#a9e09a"), (0.34, "#fff6e0"))):
        relief(t, outline("round", 56), (0, 0.002 + 0.0022 * i, 0), r, c, UPR, 0.012 if i == 0 else 0, "velvet", inset=0.985)
    for i in range(12):
        a = i / 12 * TAU
        d = V(math.sin(a), 0, math.cos(a))
        relief(t, outline("heart" if i % 2 else "star", None), d * 1.15 + V(0, 0.022, 0), 0.085, ("#ff7f9f", "#fffaf0")[i % 2], rot(ry=math.degrees(a)) @ UPR, 0.008, "velvet")
        relief(t, outline("round", 10), d * 0.81 + V(0, 0.022, 0), 0.05, "#fffaf0", UPR, 0.006, "velvet")
    relief(t, outline("flower", 30), (0, 0.022, 0), 0.24, "#ff9fb8", UPR, 0.010, "velvet"); relief(t, outline("round", 16), (0, 0.033, 0), 0.08, "#ffd65c", UPR, 0.006, "velvet")
    return t.build()


def house():
    """the kindergarten: 5.4 wide, 3.9 high, the front at z 1.4"""
    t = Toy("toothHouse")
    W, D, H = 2.5, 1.4, 1.95
    bx(t, (0, 0.10, 0), (W + 0.08, 0.10, D + 0.08), "#e8d8f0", 0.03)
    bx(t, (0, H / 2 + 0.1, 0), (W, H / 2, D), "#ffe9a3", 0.03, low="#ffd98a")
    ridge, eave, y1, y2 = 1.55, 0.32, H + 0.06, H + 1.15
    E = [V(-W - eave, y1, D + eave), V(W + eave, y1, D + eave), V(W + eave, y1, -D - eave), V(-W - eave, y1, -D - eave)]
    A, B = V(-ridge, y2, 0), V(ridge, y2, 0)
    for quad in ((E[0], E[1], B, A), (E[2], E[3], A, B), (E[1], E[2], B, B), (E[3], E[0], A, A)):
        a, b, c, d = map(np.array, quad)
        n = unit(np.cross(b - a, d - a) if np.linalg.norm(np.cross(b - a, d - a)) > 1e-3 else np.cross(b - a, c - a))
        rows = 7
        for j in range(rows):  # rows of scalloped tiles
            v0, v1 = j / rows, (j + 1.18) / rows
            m = max(3, round(np.linalg.norm((b - a) * (1 - v0) + (c - d) * v0) / 0.34))
            def f(u, v, v0=v0, v1=v1, m=m, j=j):
                w = np.minimum(1, v0 + (v1 - v0) * v - 0.022 * np.abs(np.cos((u * m + 0.5 * (j % 2)) * math.pi)) * (1 - v) * -1)
                return (a + np.outer(u, b - a)) * (1 - w)[:, None] + (d + np.outer(u, c - d)) * w[:, None] + n * (0.045 * (1 - v))[:, None]
            t.grid(f, m * 4, 2, lambda u, v, p, m=m, j=j: mix("#f0683c", "#ff9a5c", 0.35 + 0.65 * np.abs(np.sin((u * m + 0.5 * (j % 2)) * math.pi)) * (1 - 0.6 * v)), None, "satin", centre=lambda p, n=n: p - n)
    t.tube([A, B], 0.07, WHITE, seg=8)
    for p, q in ((E[0], A), (E[1], B), (E[2], B), (E[3], A)):
        t.tube([p, q], 0.055, WHITE, seg=8)
    t.tube(np.array(E), 0.06, WHITE, seg=8, closed=True)
    # a gable over the door with a smiling sun
    G = V((-0.85, 0), (0.85, 0), (0, 0.95))
    slab(t, G, 0.24, "#fff6dc", (0, y1 - 0.02, D + 0.20), mid=(0, 0.3), bevel=0.02)
    for s in S2:
        t.tube([(s * 0.95, y1 - 0.06, D + 0.33), (0, y1 + 1.02, D + 0.33)], 0.06, WHITE, seg=8)
    c = V(0, y1 + 0.33, D + 0.325)
    for i in range(12):
        t.puffy(V((-0.5, 0), (0.5, 0), (0, 1.1)), c + rot(rz=30 * i) @ V(0, 0.20, 0), 0.10, "#ff9f3d", None, rot(rz=30 * i), 0.3, "gloss")
    t.puffy("round", c, 0.20, "#ffd23f", None, None, 0.25, "gloss", n=28)
    for s in S2:
        t.ball(c + V(s * 0.065, 0.035, 0.048), (0.017, 0.024, 0.008), "#5a3220", None, "gloss", seg=10); t.ball(c + V(s * 0.11, -0.015, 0.042), (0.028, 0.019, 0.006), "#ff9a6a", None, "satin", seg=8)
    t.tube([c + V(x, -0.055 + 5 * x * x, 0.052) for x in np.linspace(-0.055, 0.055, 9)], 0.009, "#c2452a", seg=6)
    # the door
    da = np.concatenate([V((-0.38, 0), (0.38, 0)), np.stack([0.38 * np.cos(np.linspace(0, math.pi, 15)), 0.85 + 0.38 * np.sin(np.linspace(0, math.pi, 15))], 1)])
    bx(t, (0, 0.10, D + 0.30), (0.75, 0.06, 0.26), "#f4e6f4", 0.03); bx(t, (0, 0.04, D + 0.42), (0.95, 0.04, 0.34), "#e6d4ea", 0.03)
    slab(t, da, 0.06, "#5fbf7a", (0, 0.16, D + 0.02), mid=(0, 0.55), bevel=0.015)
    t.tube(np.concatenate([da, np.zeros((len(da), 1), dtype=F)], 1) + V(0, 0.16, D + 0.05), 0.045, WHITE, seg=8, closed=True)
    t.puffy("heart", (0, 1.05, D + 0.055), 0.14, "#d8f3ff", None, None, 0.2, "gloss"); t.ball((0.26, 0.68, D + 0.09), 0.04, GOLD, None, "metal", seg=10)
    # windows with coloured frames and flower boxes
    for i, x in enumerate((-1.85, -1.02, 1.02, 1.85)):
        col = ("#ff7f9f", "#6fb7f5", "#b48cf0", "#6cc77a")[i]
        o = V(x, 1.18, D)
        bx(t, o, (0.29, 0.36, 0.02), "#bfe6ff", 0.01, "gloss", low="#eefaff")
        t.tube([o + V(a * 0.30, b * 0.37, 0.02) for a, b in SQ], 0.042, col, seg=8, mat="gloss", closed=True)
        t.tube([o + V(0, -0.36, 0.02), o + V(0, 0.36, 0.02)], 0.018, WHITE, seg=6); t.tube([o + V(-0.29, 0.06, 0.02), o + V(0.29, 0.06, 0.02)], 0.018, WHITE, seg=6)
        bx(t, o + V(0, -0.47, 0.09), (0.33, 0.065, 0.08), WHITE, 0.02)
        for j in range(5):
            q = o + V(-0.25 + 0.125 * j, -0.34 + 0.03 * (j % 2), 0.11)
            t.ball(q - V(0, 0.04, 0.01), (0.075, 0.055, 0.06), "#6cc05a", None, "satin", seg=8)
            t.puffy(FLOWER_, q + V(0, 0.01, 0.05), 0.055, ("#ff8fc0", "#fff3b0", "#ffb03d")[(i + j) % 3], None, face_to(V(0, 0.4, 1)), 0.3, "satin")
        relief(t, outline("heart", 16), (x, 1.78, D + 0.002), 0.09, col, None, 0.02, "gloss")
    # bunting
    for s in S2:
        P = [V(s * (0.95 + 1.6 * u), 1.93 - 0.17 * math.sin(math.pi * u), D + 0.14) for u in np.linspace(0, 1, 13)]
        t.tube(P, 0.010, WHITE, seg=5)
        for j in range(6):
            q = along(np.array(P), [(j + 0.5) / 6])[0]
            relief(t, V((-0.5, 0), (0, -1.1), (0.5, 0)), q, 0.17, ("#ff7f9f", "#6fb7f5", "#ffd23f", "#7fd07a", "#b48cf0")[j % 5], None, 0.012, "satin", (0, -0.4))
    bx(t, (1.2, y2 - 0.15, -0.35), (0.17, 0.42, 0.17), "#ffd9c4", 0.03); bx(t, (1.2, y2 + 0.28, -0.35), (0.22, 0.05, 0.22), WHITE, 0.025)
    return t.build()


def bag():
    """Ema's bag; the hand holds it at 0"""
    t = Toy("toothBag")
    A = rounded(V((-0.13, -0.42), (0.13, -0.42), (0.155, -0.20), (-0.155, -0.20)), 0.25, 5)
    slab(t, A, 0.09, "#ff8fbf", mid=(0, -0.3), bevel=0.02, mat="satin")
    t.tube(spline([(-0.10, -0.21, 0), (-0.085, -0.05, 0), (0, 0, 0), (0.085, -0.05, 0), (0.10, -0.21, 0)], 20), 0.012, GOLD, seg=7, mat="metal")
    t.puffy(FLOWER_, (0, -0.31, 0.045), 0.055, "#fff3b0", None, None, 0.25, "satin"); t.ball((0, -0.31, 0.062), 0.016, RED, None, "gloss", seg=8)
    return t.build()


# ================================================================ the bathroom
def renamed(name, f):
    def g():
        o = f()
        o.name = name; o.data.name = name
        return o
    return g


def blue_brush():
    old = R_.PINK
    R_.PINK = "#5fb0f5"
    try:
        return R_.toothbrush()
    finally:
        R_.PINK = old


MIRROR = (0, 1.52, 0.98, 1.08)  # middle x, y, half width, half height


def mirror_wall():
    """a tiled wall across the room with an open oval mirror in it: what one sees "in the mirror" stands behind. Middle of the wall at z 0"""
    t = Toy("toothMirrorWall")
    cx, cy, rx, ry = MIRROR
    P, G, rnd = Polys(), Polys(), np.random.default_rng(5)
    s, inside = 0.3, lambda x, y, g=0.0: ((x - cx) / (rx + g)) ** 2 + ((y - cy) / (ry + g)) ** 2 < 1
    n = V(0, 0, 1)
    for i in range(-16, 16):
        for j in range(12):
            x0, y0 = i * s, 0.05 + j * s
            c = mix("#8cc8f5", "#a5d5f8", rnd.uniform()) if j < 3 else hexc("#fdfeff") if j == 3 else mix("#cfe9fc", "#e2f3ff", rnd.uniform())
            near = any(inside(x0 + a * s, y0 + b * s, 0.02) for a in (0, 0.5, 1) for b in (0, 0.5, 1))
            m = 4 if near else 1
            for a in range(m):
                for b in range(m):
                    x, y, h = x0 + a * s / m, y0 + b * s / m, s / m
                    if inside(x + h / 2, y + h / 2, 0.05):
                        continue
                    g0, g1 = 0.004 * (a == 0), 0.004 * (a == m - 1)
                    k0, k1 = 0.004 * (b == 0), 0.004 * (b == m - 1)
                    P.add(V((x + g0, y + k0, 0.004), (x + h - g1, y + k0, 0.004), (x + h - g1, y + h - k1, 0.004), (x + g0, y + h - k1, 0.004)), n, c)
                    G.add(V((x, y, 0), (x + h, y, 0), (x + h, y + h, 0), (x, y + h, 0)), n, hexc("#f4fbff"))
            if near:
                continue
            q = V(x0 + s / 2, y0 + s / 2, 0.006)
            if j == 3:
                if i % 2:
                    shell(t, q, 0.085, "#ff9cc8", n=5, nu=10, nv=2, feet=0)
                else:
                    relief(t, FLOWER_, q, 0.09, "#8f7bee", None, 0.008, "gloss"); relief(t, "round", q + V(0, 0, 0.008), 0.028, GOLD, None, 0.008, "metal")
            elif j > 4 and i % 3 == 0 and j % 3 == (i // 3) % 3:
                for a in range(4):
                    relief(t, outline("leaf", 8), q + rot(rz=90 * a) @ V(0, 0.062, 0), 0.055, "#7fb4f0", rot(rz=90 * a), 0.005, "gloss")
                relief(t, "square", q, 0.022, "#ff8fc0", None, 0.008, "gloss")
            elif j == 1 and i % 2 == 0:
                relief(t, outline("star", 10), q, 0.06, WHITE, None, 0.006, "gloss", inset=0.8)
    P.put(t, "gloss"); G.put(t, "skin")
    bx(t, (0, 0.08, 0.03), (4.8, 0.08, 0.03), WHITE, 0.015, "gloss")
    el = lambda g, z, m=80: ring_path(rx + g, ry + g, m, (cx, cy, z))
    t.tube(el(0.085, 0.03), 0.10, "#ffc6de", seg=12, mat="gloss", closed=True)
    for g, r, z in ((-0.012, 0.018, 0.075), (0.185, 0.020, 0.05)):
        t.tube(el(g, z), r, GOLD, seg=7, mat="metal", closed=True)
    k = 14
    for i in range(k):
        a = TAU * i / k + math.pi / 2
        d = unit(V(math.cos(a) / rx, math.sin(a) / ry, 0))
        q = V(cx + math.cos(a) * (rx + 0.085), cy + math.sin(a) * (ry + 0.085), 0.12)
        if i:
            shell(t, q, 0.105, ("#ffb3d2", "#c9a2f8")[i % 2], face_to(V(0, 0, 1), d), n=5, nu=12, nv=3, feet=0)
        e = a + TAU / k / 2
        t.ball((cx + math.cos(e) * (rx + 0.085), cy + math.sin(e) * (ry + 0.085), 0.128), 0.028, PEARL, None, "pearl", seg=10)
    shell(t, (cx, cy + ry + 0.13, 0.15), 0.20, "#ff8fc0", n=9)
    little_crown(t, (cx, cy + ry + 0.29, 0.13), 0.07, 0.085, n=6)
    for q in S2:
        t.filigree([(cx + q * 0.18, cy + ry + 0.15, 0.06), (cx + q * 0.34, cy + ry + 0.17, 0.06), (cx + q * 0.46, cy + ry + 0.05, 0.06), (cx + q * 0.37, cy + ry + 0.03, 0.07)], 0.014, n=16, seg=6)
    for a, b in ((-0.62, 0.11), (-0.40, 0.045)):  # the shine of the glass
        o = V(cx + a * rx, cy + 0.50 * ry, 0.01)
        d = unit(V(0.55, 1, 0))
        t._put(np.array([o - d * 0.26 - V(b, 0, 0) / 2, o - d * 0.26 + V(b, 0, 0) / 2, o + d * 0.26 + V(b, 0, 0) / 2, o + d * 0.26 - V(b, 0, 0) / 2]), [(0, 1, 2, 3)], "#ffffff", None, "tulle", np.tile(V(0, 0, 1), (4, 1)))
    return t.build()


def soft_pillow():
    """a loose pillow with hearts, 0.62 x 0.44: it lies on the box"""
    t = Toy("toothPillow")
    pillow(t, (0, 0, 0), (0.29, 0.075, 0.20), "#fff4fa", lace=0.045, dent=0.02)
    for x, z, r, c in ((-0.15, 0.06, 0.034, "#ff9cc6"), (0.02, 0.10, 0.028, "#c9a2f8"), (0.16, 0.04, 0.032, "#ffb3d2")):
        relief(t, outline("heart", 18), (x, 0.066, z), r, c, UPR @ rot(rz=8), 0.006, "satin")
    return t.build()


def foam():
    """toothpaste foam, about 0.06 wide"""
    t = Toy("toothFoam")
    rnd = np.random.default_rng(6)
    for i in range(16):
        a, r = i * 2.4, 0.0075 * math.sqrt(i)
        t.ball((math.cos(a) * r * 1.3, math.sin(a) * r * 0.8, 0.006 * rnd.random() + 0.008 - 0.25 * r), 0.0075 + 0.0045 * rnd.random(), WHITE, None, "satin", seg=8)
    return t.build()


def hand_mirror():
    """a small mirror with a handle: the hand holds it at 0, the glass (radius 0.1) faces +z"""
    t = Toy("toothHandMirror")
    c = V(0, 0.20, 0)
    el = ring_path(0.095, 0.112, 40)[:, :2]
    slab(t, el * 1.10, 0.022, "#ff9cc6", c, bevel=0.007, mat="gloss")
    relief(t, el * 0.97, c + V(0, 0, 0.0125), 1, "#d4f0ff", mat="gloss")
    t.tube(ring_path(0.099, 0.116, 44, c + V(0, 0, 0.010)), 0.0095, GOLD, seg=8, mat="metal", closed=True)
    t.beads(ring_path(0.099, 0.116, 44, c + V(0, 0, 0.0195)), 0.0045, 0.04, PEARL, closed=True, seg=6)
    lathe(t, [(0, -0.10), (0.014, -0.095), (0.012, -0.07), (0.0165, -0.03), (0.013, 0.03), (0.018, 0.07), (0.024, 0.085)], "#ffb3d2", seg=12)
    t.ball((0, -0.105, 0), 0.014, PEARL, None, "pearl", seg=8)
    t.jewel((0, 0.085, 0.022), 0.016, "#a65cf5", cut="heart", claws=0)
    little_crown(t, (0, 0.322, 0), 0.022, 0.028, n=5)
    t.puffy("heart", c + V(0, 0, -0.012), 0.05, "#fff0f7", None, rot(ry=180), 0.2, "gloss")
    return t.build()


def lighter(name, f, lod):
    """fewer triangles, but under its own name: she is only a hand high"""
    def g():
        old, kit.LOD = kit.LOD, lod
        try:
            o = f()
        finally:
            kit.LOD = old
        for c in o.children:
            c.name = c.data.name = name
        o.name = name + "Rig"
        return o
    return g


CAST = {"hambahaldjas": lighter("hambahaldjas", hambahaldjas, 0.6), "hiir": hiir}
PROPS = {
    "toothMouth": mouth, "toothTongue": tongue, "toothFront": front_tooth, "toothNew": new_tooth,
    "toothBaby": loose("toothBaby"), "toothHappy": loose("toothHappy", face=True), "toothIron": loose("toothIron", "#cfd8e8", "#aab4cc", "metal"),
    "toothBubble": bubble, "toothFace": bubble_face, "toothSky": bubble_sky, "toothGum": gum, "toothPalm": palm,
    "toothWand": wand, "toothStove": stove, "toothLogs": logs, "toothBox": box_, "toothLid": box_lid, "toothCoin": coin, "toothNote": note,
    "toothApple0": apple("toothApple0"), "toothApple1": apple("toothApple1", 1), "toothApple2": apple("toothApple2", 3), "toothApples": apple_bowl,
    "toothCarrot": carrot("toothCarrot"), "toothCarrotBit": carrot("toothCarrotBit", True), "toothLunch": carrot_plate,
    "toothBowlBlue": porridge("toothBowlBlue", "#5fb0f5", "#bfe2fb"), "toothBowlPink": porridge("toothBowlPink", "#ff8fc0", "#ffd3e6"), "toothJars": jars,
    "toothRoom": room_kindergarten, "toothTable": kids_table, "toothChairA": kids_chair("toothChairA", "#ff9fbb", "#fff0a8"), "toothChairB": kids_chair("toothChairB", "#8fcdf8", "#ffffff"), "toothChairC": kids_chair("toothChairC", "#a9e09a", "#ff8fae"),
    "toothShelf": toy_shelf, "toothRug": rug_, "toothHouse": house, "toothBag": bag,
    "toothBath": renamed("toothBath", R_.room_bath), "toothBasin": renamed("toothBasin", R_.basin), "toothMug": renamed("toothMug", R_.toothmug), "toothTowels": renamed("toothTowels", R_.towel_rail),
    "toothMat": renamed("toothMat", R_.bathmat), "toothDuck": renamed("toothDuck", R_.duck), "toothBrushPink": renamed("toothBrushPink", R_.toothbrush), "toothBrushBlue": renamed("toothBrushBlue", blue_brush), "toothMirrorWall": mirror_wall, "toothFoam": foam, "toothPillow": soft_pillow, "toothHandMirror": hand_mirror, "toothSpoon": renamed("toothSpoon", R_.spoon),
}
