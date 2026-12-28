"""Rex ja Frida: the little glowing door between two worlds, the tea things, and the keepsakes. Everybody else comes from the other packs."""
from kit import *
from rooms import lathe, bx, slab, ring_path, bud, leaf

W, H = 0.68, 1.05  # the opening: half its width, and how high the straight sides are; the arch above is a half circle


def arch(w, h, n=26, y0=0.0):
    """outline of the opening, anticlockwise from the bottom right"""
    a = np.linspace(0, math.pi, n)
    return np.concatenate([[(w, y0)], np.stack([np.cos(a) * w, h + np.sin(a) * w], 1), [(-w, y0)]]).astype(F)


def door_frame():
    """an arch of old stones: roses climb up the left side (Frida's world), ferns and mushrooms grow on the right (Rex's). The opening is
    1.36 wide and 1.73 high, the step lies on y 0"""
    t = Toy("meetDoorFrame")
    tones = ("#cdbfe0", "#b9aad2", "#d9cdea", "#c2b4d8")
    r, d = W + 0.15, 0.2
    k = 0
    for s in S2:
        for i in range(4):
            bx(t, (s * r, 0.13 + i * 0.262, 0), (0.15 + 0.012 * (i % 2), 0.123, d - 0.012 * (k % 3)), tones[k % 4], 0.045, "skin", rot(rz=2.0 * ((k % 3) - 1)))
            k += 1
    n = 9
    for i in range(n):
        a = math.pi * (i + 0.5) / n
        key = i == n // 2
        bx(t, (math.cos(a) * r, H + math.sin(a) * r, 0), (0.18 if key else 0.15, 0.142, d + (0.03 if key else 0)), "#f0e6ff" if key else tones[(i * 3) % 4], 0.045, "skin", rot(rz=math.degrees(a)))
    bx(t, (0, 0.025, 0.06), (W + 0.36, 0.04, 0.36), "#bcaed4", 0.03, "skin")
    # a golden star in the keystone
    t.puffy("star", (0, H + r, d + 0.035), 0.125, "#ffc83d", None, None, 0.3, "metal")
    t.ball((0, H + r, d + 0.07), 0.035, "#ff7fc0", mat="gem", seg=12)
    # moss on top of the stones
    rnd = np.random.default_rng(3)
    for i in range(22):
        a = 0.35 + 2.45 * rnd.random()
        q = V(math.cos(a) * (r + 0.13), H + math.sin(a) * (r + 0.13), (rnd.random() - 0.5) * 0.3)
        t.ball(q, (0.07 + 0.05 * rnd.random(), 0.035, 0.06), ("#8fcf6a", "#74bd5a", "#a5dc7c")[i % 3], seg=8, R=rot(rz=math.degrees(a) - 90))
    # roses on the left
    P = spline([(-r - 0.16, 0.0, 0.2), (-r + 0.08, 0.35, 0.25), (-r - 0.12, 0.75, 0.24), (-r + 0.04, 1.12, 0.25), (-r * 0.86 - 0.03, 1.48, 0.25), (-r * 0.52, 1.80, 0.24), (-0.22, 1.93, 0.24)], 60)
    t.tube(P, 0.02, "#5f9a4f", seg=6, r1=0.008)
    for i, k_ in enumerate(np.linspace(0.06, 1, 13)):
        q = along(P, [k_])[0]
        a = i * 2.3
        o = V(math.cos(a) * 0.09, math.sin(a) * 0.07, 0.03)
        if i % 2:
            bud(t, q + o, 0.085 + 0.02 * (i % 3), ("#ff8fc4", "#ff6fae", "#ffd9ec")[i % 3], "#ffe6f3")
        for j in range(3):
            leaf(t, q, 0.13, "#6cb85a", rot(rz=math.degrees(a) + 120 * j, rx=-15))
    # ferns and mushrooms on the right
    for i in range(6):
        a = 0.2 + i * 0.5
        L = 0.5 + 0.12 * (i % 2)
        c = V(r + 0.13, 0.03, 0.24)
        path = [c + V(math.cos(a) * L * 0.62 * u, 0.75 * L * math.sin(u * 2.0), math.sin(a) * L * 0.35 * u) for u in np.linspace(0, 1, 8)]
        t.tube(path, 0.012, "#3f9f4f", seg=5, r1=0.004)
        for j in range(1, 8):
            tan = unit(path[min(7, j + 1)] - path[j - 1])
            for s in S2:
                side = unit(np.cross(tan, V(0, 0, 1))) * s
                w = 0.1 * math.sin(math.pi * (j + 0.6) / 8.8) + 0.012
                t.ball(path[j] + side * w * 0.8, (w, 0.03, 0.01), "#5fc05e" if j % 2 else "#79d06f", R=np.stack([side, tan, np.cross(side, tan)], 1), seg=6)
    for x, y, z, s in ((r + 0.05, 0.0, 0.36, 1.0), (r - 0.14, 0.0, 0.42, 0.65)):
        lathe(t, [(0.045 * s, y), (0.03 * s, y + 0.09 * s), (0.03 * s, y + 0.12 * s)], "#fff3d8", (x, 0, z), seg=12, mat="skin")
        lathe(t, [(0.03 * s, y + 0.105 * s), (0.105 * s, y + 0.1 * s), (0.11 * s, y + 0.125 * s), (0.075 * s, y + 0.185 * s), (0.0, y + 0.21 * s)], "#ff8a5c", (x, 0, z), seg=16, mat="gloss")
        for a in (0.6, 2.4, 4.2, 5.4):
            t.ball((x + math.sin(a) * 0.075 * s, y + 0.165 * s, z + math.cos(a) * 0.075 * s), 0.014 * s, "#fff8e2", seg=6)
    return t.build()


def door_leaf():
    """the door itself: its hinge is the y axis, it reaches to x 1.34, closed it lies in z 0; the front looks towards +z"""
    t = Toy("meetDoorLeaf")
    A = arch(W - 0.012, H, 24, 0.075)
    c = (W, 0, 0)
    slab(t, A, 0.07, "#b06fd6", c, None, "satin", 0.014, mid=(0, 0.8), side="#8a4fb0")
    for i in range(5):  # planks
        x0, x1, r = -0.66 + i * 0.266, -0.66 + (i + 0.95) * 0.266, W - 0.035
        xs = np.linspace(x1, x0, 9)
        A = np.array([(x0, 0.1), (x1, 0.1)] + [(x, H + math.sqrt(max(0, r * r - x * x))) for x in xs])
        A[:, 0] = np.clip(A[:, 0], -r, r)
        for z in S2:
            slab(t, A, 0.026, ("#c98be8", "#bd7be0", "#d29bee")[i % 3], (W, 0, z * 0.038), None, "satin", 0.008, mid=((x0 + x1) / 2, 0.7))
    for y in (0.36, 1.02):  # golden hinges on both sides
        for z in S2:
            t.tube(spline([(0.02, y, z * 0.06), (0.3, y, z * 0.062), (0.55, y + 0.0, z * 0.062)], 12), 0.026, "#ffc83d", seg=8, mat="metal", flat=0.6, up=(0, 0, 1))
            for s in S2:
                t.tube(spline([(0.5, y, z * 0.062), (0.62, y + s * 0.03, z * 0.062), (0.66, y + s * 0.095, z * 0.062), (0.6, y + s * 0.115, z * 0.062)], 12), 0.018, "#ffc83d", seg=7, r1=0.01, mat="metal")
    for z in S2:  # a window like a star, and a round knob
        R = None if z > 0 else rot(ry=180)
        t.puffy("star", (W, 1.3, z * 0.05), 0.2, "#ffc83d", None, R, 0.12, "metal")
        t.puffy("star", (W, 1.3, z * 0.062), 0.15, "#fff3b0", None, R, 0.14, "glow")
        t.ball((2 * W - 0.17, 0.78, z * 0.1), 0.055, "#ffc83d", mat="metal", seg=18)
        t.tube([(2 * W - 0.17, 0.78, z * 0.04), (2 * W - 0.17, 0.78, z * 0.09)], 0.025, "#e0a020", seg=10, mat="metal")
    return t.build()


def tea_table():
    """a round garden table with a cloth, 1.16 across, its top at y 0.66"""
    t = Toy("meetTable")
    for i in range(3):
        a = i * TAU / 3 + 0.5
        t.tube(spline([(0, 0.42, 0), (math.sin(a) * 0.12, 0.2, math.cos(a) * 0.12), (math.sin(a) * 0.3, 0.03, math.cos(a) * 0.3)], 10), 0.03, "#ffffff", seg=8, mat="gloss")
    lathe(t, [(0.05, 0.3), (0.04, 0.5), (0.1, 0.62)], "#ffffff", seg=16)
    lathe(t, [(0.0, 0.625), (0.565, 0.625), (0.58, 0.64), (0.565, 0.66), (0.0, 0.66)], "#ffe3f1", seg=48, mat="satin")
    def cloth(u, v):
        a = u * TAU
        r = 0.585 + v * (0.035 + 0.045 * np.sin(a * 10))
        return np.stack([np.sin(a) * r, 0.655 - 0.26 * v + 0.02 * np.cos(a * 10) * v, np.cos(a) * r], 1)
    t.grid(cloth, 120, 5, lambda u, v, p: mix("#ffc2de", "#ff9cc9", v) * (0.86 + 0.14 * np.sin(u * TAU * 10))[:, None], closed=True, mat="satin", centre=lambda p: p * V(0, 1, 0))
    ring = cloth(np.linspace(0, 1, 121)[:-1], np.ones(120))
    t.lace(ring, lambda p: np.tile(V(0, -1, 0), (len(p), 1)), 0.07, closed=True)
    t.beads(ring_path(0.583, 0.583, 60, (0, 0.65, 0), "xz"), 0.012, 0.055, closed=True, seg=6)
    return t.build()


def cup():
    """a tiny tea cup on its saucer, 0.15 across, 0.1 high; the handle points to +x"""
    t = Toy("meetCup")
    lathe(t, [(0.0, 0.004), (0.035, 0.0), (0.075, 0.014), (0.078, 0.018), (0.036, 0.01), (0.0, 0.01)], "#ffffff", seg=24)
    t.tube(ring_path(0.077, 0.077, 30, (0, 0.017, 0), "xz"), 0.003, "#ffc83d", seg=5, mat="metal", closed=True)
    lathe(t, [(0.0, 0.012), (0.024, 0.012), (0.026, 0.02), (0.045, 0.045), (0.053, 0.086), (0.049, 0.086), (0.04, 0.05), (0.0, 0.045)], ["#ffd9ec", "#ffd9ec", "#ffd9ec", "#ffb3d6", "#ffffff", "#ffffff", "#ffffff", "#ffffff"], seg=24)
    lathe(t, [(0.0, 0.074), (0.0455, 0.074)], "#c98238", seg=20)
    t.tube(ring_path(0.0515, 0.0515, 26, (0, 0.087, 0), "xz"), 0.003, "#ffc83d", seg=5, mat="metal", closed=True)
    t.tube(spline([(0.048, 0.075, 0), (0.075, 0.078, 0), (0.08, 0.05, 0), (0.042, 0.035, 0)], 12), 0.005, "#ffc83d", seg=6, mat="metal")
    t.puffy("heart", (0, 0.056, 0.047), 0.015, "#ff5c9a", None, rot(rx=-14), 0.2, "gloss")
    return t.build()


def pot():
    """a round tea pot, 0.3 high; the spout points to -x, the handle to +x"""
    t = Toy("meetPot")
    lathe(t, [(0.0, 0.0), (0.07, 0.0), (0.075, 0.012), (0.12, 0.05), (0.142, 0.11), (0.125, 0.17), (0.075, 0.205), (0.07, 0.212)], ["#ffffff", "#ffffff", "#ffffff", "#e9dcff", "#cdb0ff", "#cdb0ff", "#e9dcff", "#ffffff"], seg=32)
    lathe(t, [(0.078, 0.208), (0.076, 0.216), (0.045, 0.24), (0.0, 0.248)], "#cdb0ff", seg=28)
    t.tube(ring_path(0.077, 0.077, 30, (0, 0.21, 0), "xz"), 0.005, "#ffc83d", seg=6, mat="metal", closed=True)
    t.ball((0, 0.262, 0), 0.02, "#ffc83d", mat="metal", seg=14)
    t.tube(spline([(-0.11, 0.075, 0), (-0.175, 0.095, 0), (-0.195, 0.155, 0), (-0.235, 0.205, 0)], 16), list(np.linspace(0.036, 0.015, 16)), "#e9dcff", seg=12, mat="gloss")
    t.tube([(-0.229, 0.2, 0), (-0.238, 0.208, 0)], 0.018, "#ffc83d", seg=12, mat="metal")
    t.tube(spline([(0.118, 0.165, 0), (0.2, 0.185, 0), (0.215, 0.11, 0), (0.128, 0.07, 0)], 18), 0.012, "#ffc83d", seg=8, mat="metal")
    for z in S2:
        t.puffy("flower", (0, 0.115, z * 0.136), 0.05, "#ff9cc9", None, None if z > 0 else rot(ry=180), 0.2, "gloss", tip="#ffffff")
        t.ball((0, 0.115, z * 0.146), 0.012, "#ffd23f", mat="gloss", seg=8)
    return t.build()


def cakes():
    """three little cakes on a stand, 0.44 across, about 0.3 high"""
    t = Toy("meetCakes")
    lathe(t, [(0.0, 0.0), (0.085, 0.0), (0.05, 0.02), (0.02, 0.05), (0.02, 0.1), (0.05, 0.115), (0.21, 0.125), (0.222, 0.14), (0.205, 0.135), (0.0, 0.13)], "#ffffff", seg=36)
    t.tube(ring_path(0.221, 0.221, 44, (0, 0.14, 0), "xz"), 0.005, "#ffc83d", seg=5, mat="metal", closed=True)
    for i, (c1, c2, c3) in enumerate((("#ff9cc9", "#ffd3e8", "#e0283f"), ("#b79cff", "#e3d6ff", "#ffd23f"), ("#8fe0b8", "#d6f7e6", "#ff5c9a"))):
        a = i * TAU / 3 + 0.4
        x, z = math.sin(a) * 0.115, math.cos(a) * 0.115
        lathe(t, [(0.0, 0.135), (0.045, 0.135), (0.062, 0.195), (0.0, 0.195)], "#f0b766", (x, 0, z), seg=18, mat="satin")
        for j, (r, y) in enumerate(((0.06, 0.2), (0.047, 0.222), (0.032, 0.243), (0.015, 0.26))):
            t.tube(ring_path(r * 0.62, r * 0.62, 18, (x, y, z), "xz"), r * 0.42, c1 if j % 2 == 0 else c2, seg=8, mat="satin", closed=True)
        t.ball((x, 0.278, z), 0.018, c3, mat="gloss", seg=12)
    return t.build()


def stone():
    """Rex's keepsake: a green stone like a heart, 0.24 wide, its middle in 0, 0, 0"""
    t = Toy("meetStone")
    for z in S2:
        t.puffy("heart", (0, 0, 0), 0.12, "#3fd68a", None, None if z > 0 else rot(ry=180), 0.42, "gem", 36, tip="#1fae74")
    for x, y, r in ((-0.04, 0.035, 0.014), (0.05, 0.0, 0.01), (0.005, -0.05, 0.009)):
        t.ball((x, y, 0.047), (r, r, 0.004), "#d8ffe8", mat="gloss", seg=10)
    return t.build()


def ribbon():
    """Frida's keepsake: a big pink bow, 0.5 wide; it is tied at its middle and looks towards +z"""
    t = Toy("meetBow")
    t.bow((0, 0, 0), 0.25, "#ff7fb8", None, None, tails=0.95, edge="#ffe08a", knot="gem:#ffd23f")
    return t.build()


def fern_tail():
    """a dinosaur's tail for a princess: fern leaves in a row, tied at 0, 0, 0 with a ribbon of grass; it hangs back (-z) and curls up"""
    t = Toy("meetTail")
    P = spline([(0, 0.02, 0.0), (0, -0.05, -0.2), (0, -0.16, -0.42), (0, -0.14, -0.66), (0, 0.04, -0.84), (0, 0.24, -0.88)], 30)
    t.tube(P, 0.035, "#4c9f4a", seg=8, r1=0.008)
    for i in range(1, 29):
        k = i / 29
        tan = unit(P[min(29, i + 1)] - P[i - 1])
        w = 0.17 * math.sin(math.pi * min(1, 0.16 + k * 0.86)) ** 0.8 + 0.02
        for s in S2:
            d = unit(V(s, 0.0, 0) + tan * 0.45)
            n = unit(np.cross(d, tan))
            t.ball(P[i] + d * w * 0.75, (w, 0.034, 0.012), ("#5fc05e", "#79d06f", "#4fb052")[i % 3], R=np.stack([d, np.cross(n, d), n], 1), seg=8, mat="satin")
    for i in range(7):  # plates along the top, like Stella has
        k = 0.12 + i * 0.125
        q, tan = along(P, [k])[0], unit(along(P, [k + 0.03])[0] - along(P, [k - 0.03])[0])
        up = unit(np.cross(tan, V(1, 0, 0)))
        up = up if up[1] > 0 or i > 4 else -up
        s = 0.1 * math.sin(math.pi * (0.25 + 0.65 * i / 6)) + 0.02
        for z in S2:
            t.puffy("leaf", q + up * (0.02 + s * 0.8), s, ("#ff9f5c", "#ffc24d")[i % 2], None, np.stack([tan * z, up, np.cross(tan * z, up)], 1), 0.12, "satin", stretch=(1.6, 1))
    t.tube(ring_path(0.045, 0.045, 16, (0, 0.0, -0.05), "xy"), 0.018, "#ff7fb8", seg=6, closed=True, mat="satin")
    return t.build()


CAST, CROWNS = {}, {}
PROPS = {"meetDoorFrame": door_frame, "meetDoorLeaf": door_leaf, "meetTable": tea_table, "meetCup": cup, "meetPot": pot, "meetCakes": cakes, "meetStone": stone, "meetBow": ribbon, "meetTail": fern_tail}
