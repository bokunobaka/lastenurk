"""Things for the two books of adventures: Rex ja suur muna (the egg, its cracks and shells) and Rex ja imelik hääl (the camping night)."""
from kit import *
from props import union, cutf, ground, lump, shade

PI2 = 2 * math.pi
wave = lambda n, w=0.12: step(-w, w, n)

# ------------------------------------------------------------------ eggs
H = 0.46
SPOTS = [(1.35, .62, .085), (2.15, .36, .1), (0.7, .3, .075), (1.6, .17, .06), (2.7, .64, .06), (0.25, .56, .09), (5.6, .3, .09), (4.7, .58, .1), (3.9, .3, .085), (3.4, .55, .065), (5.2, .78, .05), (1.9, .82, .05), (3.0, .16, .06)]


def shell(p):
    k = 1 + 0.32 * np.clip(p[:, 1] - H, 0, 1)
    return ell((0, H, 0), (0.33, 0.45, 0.33))(p * np.stack([k, np.ones(len(p)), k], 1))


def on_shell(a, y, out=0.0):
    """the point of the shell in direction a at height y"""
    d = V(math.cos(a), 0, math.sin(a))
    r = 0.33 * math.sqrt(max(0, 1 - ((y - H) / 0.45) ** 2))
    for _ in range(12):
        r -= float(shell((d * r + V(0, y, 0))[None])[0])
    return d * (r + out) + V(0, y, 0)


def dot(c, r):
    return lambda p: 1 - step(r - 0.007, r + 0.007, np.linalg.norm(p - V(*c), axis=1))


def spots(col="#ec5c80", rim="#ffd550"):
    out = []
    for i, (a, y, r) in enumerate(SPOTS):
        c = on_shell(a, y)
        out += [(rim, dot(c, r * 1.28)), (col, dot(c, r))] if i % 3 == 0 else [(col if i % 3 == 1 else rim, dot(c, r))]
    return out


TEETH = 9
edge = lambda a: 0.52 + 0.05 * (np.abs(((a / PI2 * TEETH) % 1) * 2 - 1) * 2 - 1)  # where the shell will break


def egg(name, col, paint):
    t = Toy(name)
    t.shape(shell, col, vox=0.017, adapt=0, near=((0, H, 0), .52), paint=paint)
    return t.build()


def broken(name, top):
    t = Toy(name)
    cut = lambda p: (p[:, 1] - edge(np.arctan2(p[:, 2], p[:, 0]))) * 0.6
    t.shape(lambda p: smax(smax(shell(p), -(shell(p) + 0.028), 0.008), cut(p) * (-1 if top else 1), 0.008), "#fff4d8", vox=0.0145, adapt=0, near=((0, H, 0), .52),
            paint=spots() + [("#fffaf0", lambda p: 1 - step(-0.022, -0.012, shell(p)))])
    return t.build()


def crack(name, a0, a1, more=()):
    """a dark broken line on the shell, along the edge where it opens"""
    t = Toy(name)
    n = round((a1 - a0) / PI2 * TEETH * 8)
    t.tube([on_shell(a0 + (a1 - a0) * i / n, float(edge(a0 + (a1 - a0) * i / n)), 0.002) for i in range(n + 1)], 0.0105, "#8a4f45", seg=5)
    for path in more:
        t.tube([on_shell(a, y, 0.002) for a, y in path], 0.009, "#8a4f45", seg=5, r1=0.003)
    return t.build()


def eggs():
    egg("bigEgg", "#fff4d8", spots())
    ang = lambda p: np.arctan2(p[:, 2], p[:, 0])
    zig = lambda y, h, w: lambda p: 1 - step(w - 0.008, w + 0.008, np.abs(p[:, 1] - y - h * (np.abs(((ang(p) / PI2 * 8) % 1) * 2 - 1) * 2 - 1)))
    egg("eggBlue", "#8ecbf7", [("#ffffff", zig(0.42, 0.05, 0.035)), ("#4ba3df", zig(0.66, 0.035, 0.02)), ("#4ba3df", zig(0.2, 0.035, 0.02))])
    egg("eggStripe", "#d9c8ff", [("#9b7ae0", lambda p: wave(np.sin(ang(p) * 5 + p[:, 1] * 9)))])
    egg("eggAnki", "#ffcf96", [("#e08a3c", dot(on_shell(a, y), 0.05)) for a, y in ((1.2, .6), (2.0, .35), (0.4, .4), (1.4, .25), (3.0, .55), (4.1, .4), (5.2, .55), (5.8, .25), (3.6, .22), (4.6, .72), (0.6, .74), (2.3, .76))])
    broken("bigEggLow", False); broken("bigEggTop", True)
    f = math.pi / 2  # the front
    crack("crackA", f - 0.35, f + 0.7)
    crack("crackB", f - 1.4, f + 1.4, [[(f - .35, .56), (f - .3, .65), (f - .42, .7), (f - .33, .79)], [(f + .35, .48), (f + .3, .39), (f + .45, .32)]])
    crack("crackC", 0, PI2, [[(f + .75, .55), (f + .8, .64), (f + .68, .7)], [(f - .7, .48), (f - .8, .38), (f - .68, .3), (f - .78, .22)]])


# ------------------------------------------------------------------ the camp
RED, CREAM = "#ff7a5c", "#fff1d6"


def tent():
    """3.3 wide, 2.4 long, 2.2 high, the door looks at +z"""
    t = Toy("tent")
    prof = lambda p: np.abs(p[:, 0]) * 0.80 + p[:, 1] * 0.60 - 1.30 + 0.07 * np.sin(np.clip(p[:, 1] / 2.2, 0, 1) * math.pi)
    out = lambda p: smax(smax(prof(p), np.abs(p[:, 2]) - 1.2 + 0.1 * p[:, 1], 0.12), p[:, 1] - 2.16, 0.1)
    inn = lambda p: np.maximum(prof(p) + 0.1, np.maximum(-1.05 - p[:, 2], p[:, 2] - 2))
    door = lambda p: np.maximum(np.abs(p[:, 0]) * 0.92 + p[:, 1] * 0.42 - 0.72, -p[:, 2])
    keep = lambda p: smax(smax(out(p), -np.maximum(inn(p), -p[:, 2] - 1.05), 0.03), -smax(door(p), -p[:, 2], 0.02), 0.03)
    t.shape(ground(keep), RED, vox=0.045, adapt=0, lo=(-1.9, -.05, -1.4), hi=(1.9, 2.4, 1.4),
            paint=[(CREAM, lambda p: wave(np.sin(p[:, 2] * 7.8)) * (np.abs(p[:, 2]) < 1.12 - 0.1 * p[:, 1])), ("#ffcf5c", lambda p: 1 - step(0.05, 0.09, np.abs(door(p)) + 9 * (p[:, 2] < 0.6))), ("#7a4a5c", lambda p: (1 - step(-0.07, -0.03, prof(p))) * (np.abs(p[:, 2]) < 1.03))])
    for s in (-1, 1):
        for z in (1.18, -1.18):
            t.tube([(s * 1.64, 0.0, z), (s * 0.1, 2.34, z * 0.87)], 0.05, "#b5794f", seg=8)
        t.ball((s * 0.1, 2.36, 1.02), 0.065, "#e8bd84", seg=8)
    t.tube([(0, 2.1, 1.0), (0, 2.8, 1.0)], 0.025, "#b5794f", seg=6)
    t.shape(poly([(0.02, 2.78), (0.02, 2.48), (0.46, 2.63)], "z", 1.0, 0.02, 0.018), "#ffe066", vox=0.025, near=((.22, 2.63, 1), .3))
    return t.build()


def tent_flat():
    """the tent has fallen down on somebody"""
    t = Toy("tentFlat")
    f = lump(union(ell((0, 0, 0), (2.2, 0.42, 1.4)), ell((0.45, 0.35, 0.05), (0.85, 0.72, 0.75)), ell((-0.8, 0.2, 0.1), (0.75, 0.5, 0.62)), k=0.35), 0.035, 4.5, 6)
    t.shape(ground(f), RED, vox=0.05, adapt=0, lo=(-2.5, -.05, -1.8), hi=(2.5, 1.5, 1.8), paint=[(CREAM, lambda p: wave(np.sin(p[:, 0] * 6.5 + 1.1 * np.sin(p[:, 2] * 2)))), ("#d95f45", lambda p: 1 - step(0.02, 0.1, p[:, 1]))])
    for a, b in (((-2.4, .06, .9), (-1.2, .35, 1.0)), ((1.6, .3, 1.0), (2.5, .05, 1.3))):
        t.tube([a, b], 0.05, "#b5794f", seg=8)
    return t.build()


def tent_room():
    """the inside of the tent seen from the front, like the cave: bigger than any tent really is"""
    t = Toy("tentRoom")
    inn = lambda p: np.maximum(np.abs(p[:, 0]) * 0.72 + p[:, 1] * 0.69 - 3.75 + 0.16 * np.sin(np.clip(p[:, 1] / 5.2, 0, 1) * math.pi), -3.3 - p[:, 2])
    f = lambda p: np.maximum(np.maximum(smax(inn(p) - 0.16, -inn(p), 0.03), p[:, 2] - 5.0), -p[:, 1] - 0.15)
    back = lambda p: p[:, 2] < -3.22
    t.shape(f, "#ff9a78", vox=0.12, adapt=0.0, lo=(-5.8, -.3, -3.7), hi=(5.8, 6.0, 5.2),
            paint=[("#ffe6c4", lambda p: np.where(back(p), wave(np.sin(p[:, 0] * 4.2)), wave(np.sin(p[:, 2] * 4.2 + 0.6))))])
    t.shape(box((0, -0.06, 0.8), (6.6, 0.06, 4.6), 0.03), "#7fb7d9", vox=0.11, adapt=0.2, lo=(-6.8, -.3, -4), hi=(6.8, .15, 5.6), paint=[("#a5d3ec", lambda p: wave(np.sin(p[:, 0] * 3.2)))])
    for s in (-1, 1):  # piping along the seams at the back
        t.tube([(s * (3.75 - 0.16 * math.sin(math.pi * y / 5.2) - 0.69 * y) / 0.72, y, -3.24) for y in np.linspace(0, 5.3, 14)], 0.085, "#ffcf5c", seg=8)
    t.tube([(0, 5.33, -3.3), (0, 5.33, 5)], 0.09, "#b5794f", seg=8)
    return t.build()


def campfire():
    t = Toy("campfire")
    for i in range(9):
        a = PI2 * i / 9
        c = (math.cos(a) * 0.8, 0.09, math.sin(a) * 0.8)
        t.shape(ground(lump(ell(c, (0.24, 0.19, 0.21), rot(ry=90 - math.degrees(a))), 0.015, 9, i)), ["#aaa6b8", "#c3bfcf", "#948fa4"][i % 3], vox=0.034, adapt=0.2, near=(c, .32))
    t.ball((0, 0.0, 0), (0.6, 0.05, 0.6), "#5b4a4e", seg=20)
    for i in range(6):
        a = PI2 * i / 6 + 0.3
        t.shape(cap((math.cos(a) * 0.5, 0.08, math.sin(a) * 0.5), (-math.cos(a) * 0.07, 0.55, -math.sin(a) * 0.07), 0.085, 0.07), "#8a5a3a" if i % 2 else "#a36d46", vox=0.026, adapt=0.3, near=((math.cos(a) * 0.22, .3, math.sin(a) * 0.22), .55))
    return t.build()


def mallow(name, col, top):
    """a marshmallow; the stick is `roastStick`, whose tip is at the origin"""
    t = Toy(name)
    t.shape(cyl((0, 0, 0), 0.12, 0.105, 0.05), col, vox=0.013, adapt=0.1, near=((0, 0, 0), .2), paint=[(top, lambda p: 0.85 * step(0.2, 0.9, np.sin(p[:, 0] * 14 + 1) * np.sin(p[:, 1] * 15 + 2) + 0.5 * np.sin(p[:, 2] * 12)))])
    return t.build()


def roast_stick():
    t = Toy("roastStick")
    t.tube([(0, 0.1, 0), (0.01, -0.4, 0.01), (-0.01, -0.9, 0), (0, -1.35, 0)], 0.016, "#a8704a", seg=7, r1=0.03)
    return t.build()


def flashlight():
    """shines along +z; the hand holds the origin"""
    t = Toy("flashlight")
    R = rot(rx=90)
    t.shape(cyl((0, 0, 0), 0.062, 0.2, 0.02, R), "#4ba9f0", vox=0.013, gloss=1, adapt=0.1, near=((0, 0, 0), .26))
    t.shape(union(cap((0, 0, 0.17), (0, 0, 0.27), 0.062, 0.105), cyl((0, 0, 0.31), 0.125, 0.05, 0.02, R), k=0.03), "#ffcf3f", vox=0.013, gloss=1, adapt=0.1, near=((0, 0, .26), .2))
    t.ball((0, 0, 0.355), (0.1, 0.1, 0.02), "#fffbe0", gloss=2, seg=18)
    t.ball((0, 0.065, 0.03), (0.022, 0.018, 0.035), "#ff5c7a", seg=10)
    return t.build()


def backpack():
    """0.95 high, open at the top"""
    t = Toy("backpack")
    b = lambda p: smax(ell((0, 0.45, 0), (0.45, 0.56, 0.32))(p), p[:, 1] - 0.82, 0.05)
    t.shape(ground(cutf(b, ell((0, 0.75, 0), (0.33, 0.42, 0.2)), 0.02)), "#4ba9f0", vox=0.028, adapt=0.15, near=((0, .42, 0), .62), paint=[("#2f7fc0", lambda p: 1 - step(0.02, 0.12, p[:, 1])), ("#ffcf3f", lambda p: step(0.74, 0.76, p[:, 1]))])
    t.shape(box((0, 0.3, 0.29), (0.25, 0.17, 0.08), 0.06), "#ff7a5c", vox=0.024, adapt=0.1, near=((0, .3, .29), .36))
    t.shape(box((0, 0.42, 0.32), (0.26, 0.055, 0.075), 0.045), "#ffcf3f", vox=0.02, adapt=0.1, near=((0, .42, .32), .34))
    t.ball((0, 0.39, 0.4), 0.03, "#ffffff", gloss=1, seg=10)
    for s in (-1, 1):
        t.tube([(s * 0.3, 0.76, -0.1), (s * 0.46, 0.68, -0.24), (s * 0.48, 0.4, -0.3), (s * 0.36, 0.14, -0.18)], 0.035, "#ffcf3f", seg=8)
    return t.build()


def pillow(name, c1, c2):
    t = Toy(name)
    f = lambda p: ((np.abs(p[:, 0] / 0.5) ** 3.2 + np.abs(p[:, 2] / 0.33) ** 3.2) ** (1 / 1.6) + np.abs((p[:, 1] - 0.13) / 0.14) ** 2 - 1) * 0.1
    t.shape(f, c1, vox=0.022, adapt=0.1, lo=(-.56, -.04, -.4), hi=(.56, .32, .4), paint=[(c2, lambda p: wave(np.sin(p[:, 0] * 22)))])
    for x in (-1, 1):
        for z in (-1, 1):
            t.ball((x * 0.46, 0.13, z * 0.3), 0.035, c2, seg=10)
    return t.build()


def mat():
    """to sleep on: 1.5 x 2.3"""
    t = Toy("mat")
    t.shape(box((0, 0.05, 0), (0.75, 0.05, 1.15), 0.045), "#b295f0", vox=0.045, adapt=0.2, paint=[("#d9c8ff", lambda p: wave(np.sin(p[:, 2] * 8)))])
    return t.build()


def tent_roll():
    """the tent on the way: a striped roll with two belts, lying along x"""
    t = Toy("tentRoll")
    R = rot(rz=90)
    t.shape(cyl((0, 0.24, 0), 0.24, 0.75, 0.06, R), RED, vox=0.035, adapt=0, paint=[(CREAM, lambda p: wave(np.sin(p[:, 0] * 13)))], lo=(-.9, -.05, -.3), hi=(.9, .55, .3))
    for x in (-0.42, 0.42):
        t.shape(cyl((x, 0.24, 0), 0.26, 0.045, 0.02, R), "#8a5a3c", vox=0.022, adapt=0.2, near=((x, .24, 0), .34))
    return t.build()


def firewood():
    t = Toy("firewood")
    for i, (y, z) in enumerate(((0.12, -0.13), (0.12, 0.13), (0.34, 0.0))):
        t.shape(lump(cyl((0.04 * (i - 1), y, z), 0.125, 0.5, 0.02, rot(rz=90)), 0.006, 14, i), "#9a6641", vox=0.024, adapt=0.15, near=((0, y, z), .62), paint=[("#f0c88e", lambda p, i=i: step(0.47, 0.485, np.abs(p[:, 0] - 0.04 * (i - 1))))])
    t.shape(lambda p: np.maximum(np.abs(union(cyl((0, 0.12, -0.13), 0.13, 1, 0.01, rot(rz=90)), cyl((0, 0.12, 0.13), 0.13, 1, 0.01, rot(rz=90)), cyl((0, 0.34, 0), 0.13, 1, 0.01, rot(rz=90)), k=0.16)(p) - 0.01) - 0.014, np.abs(p[:, 0]) - 0.03), "#ffcf3f", vox=0.014, adapt=0.2, near=((0, .2, 0), .36))
    return t.build()


def koll():
    """the monster of their fancy: far too silly to be afraid of. 1.6 high"""
    t = Toy("koll")
    f = lump(union(ell((0, 0.78, 0), (0.72, 0.72, 0.6)), ell((0, 0.4, 0.05), (0.66, 0.4, 0.55)), k=0.2), 0.03, 17, 3)
    mouthf = ell((0, 0.6, 0.62), (0.36, 0.17, 0.3))
    t.shape(ground(cutf(f, mouthf, 0.03)), "#9a6be0", vox=0.034, adapt=0, near=((0, .75, 0), .92), paint=[("#c9a5ff", ell_mask((0, 0.42, 0.5), (0.42, 0.34, 0.35))), ("#6b2f8f", lambda p: 1 - step(0.0, 0.03, mouthf(p)))] + [("#5fd0c0", dot3(c, r)) for c, r in (((-.55, .95, .25), .1), ((.58, .7, .25), .12), ((.45, 1.2, .22), .08), ((-.62, .5, .2), .09))])
    for x, y, r in ((-0.33, 1.12, 0.155), (0, 1.25, 0.2), (0.34, 1.12, 0.155)):
        z = 0.42 if x else 0.4
        t.ball((x, y, z), r, "#ffffff", gloss=1, seg=22)
        t.ball((x * 0.93, y - 0.02, z + r * 0.86), (r * 0.5, r * 0.5, r * 0.2), "#2b1d3a", gloss=1, seg=16)
        t.ball((x * 0.93 + r * 0.15, y + r * 0.15, z + r * 1.03), (r * 0.15, r * 0.15, r * 0.07), "#ffffff", gloss=2, seg=8)
    for x, s in ((-0.13, 1), (0.16, 0.75)):
        t.shape(box((x, 0.7, 0.55), (0.06 * s, 0.075 * s, 0.03), 0.028), "#fffbe8", vox=0.013, gloss=1, near=((x, .7, .55), .13))
    for s in (-1, 1):
        t.shape(union(cap((s * 0.35, 1.38, 0), (s * 0.5, 1.6, 0), 0.09, 0.06), cap((s * 0.5, 1.6, 0), (s * 0.45, 1.75, 0), 0.06, 0.025), k=0.04), "#ffcf5c", vox=0.02, near=((s * .45, 1.55, 0), .32))
        t.shape(ground(ell((s * 0.33, 0.06, 0.3), (0.24, 0.13, 0.3))), "#7d50c4", vox=0.028, near=((s * .33, .08, .3), .36))
        t.shape(lump(union(cap((s * 0.68, 0.85, 0.1), (s * 0.95, 1.1, 0.2), 0.11, 0.1), ell((s * 1.0, 1.18, 0.22), 0.15), k=0.06), 0.015, 18, 2), "#9a6be0", vox=0.028, near=((s * .87, 1.03, .16), .42))
    return t.build()


def ell_mask(c, r):
    f = ell(c, r)
    return lambda p: 1 - step(-0.02, 0.03, f(p))


def dot3(c, r):
    return lambda p: 1 - step(r - 0.02, r + 0.02, np.linalg.norm(p - V(*c), axis=1))


def old_tree():
    """a bare old tree that looks like somebody in the dark: two arms with fingers and a round hollow. 4.2 high"""
    t = Toy("oldTree")
    parts = [cap((0, 0, 0), (0.08, 1.6, 0), 0.5, 0.36), cap((0.08, 1.6, 0), (-0.05, 2.9, 0), 0.36, 0.24)]
    for a in (0.5, 1.7, 2.9, 4.2, 5.3):
        parts.append(cap((math.cos(a) * 0.25, 0.25, math.sin(a) * 0.25), (math.cos(a) * 0.85, 0.02, math.sin(a) * 0.7), 0.2, 0.08))
    for s, y in ((-1, 2.15), (1, 1.95)):
        e, h = (s * 1.15, y + 0.35, 0.15), (s * 1.75, y + 1.05, 0.3)
        parts += [cap((s * 0.1, y, 0), e, 0.2, 0.14), cap(e, h, 0.14, 0.1)]
        parts += [cap(h, (h[0] + s * dx, h[1] + dy, 0.35 + dz), 0.075, 0.03) for dx, dy, dz in ((0.5, 0.25, 0.1), (0.3, 0.55, 0), (-0.05, 0.62, 0.05), (0.45, -0.08, 0.15))]
    parts += [cap((-0.05, 2.8, 0), (-0.45, 3.9, -0.05), 0.2, 0.05), cap((-0.05, 2.8, 0), (0.4, 4.1, 0.05), 0.18, 0.05), cap((0.2, 3.4, 0), (0.75, 3.75, 0.1), 0.09, 0.03)]
    f = lambda p: union(*parts, k=0.13)(p) + 0.016 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 9 + 1.3 * np.sin(p[:, 1] * 3))
    hole = ell((0.05, 1.45, 0.5), (0.2, 0.26, 0.35))
    t.shape(ground(cutf(f, hole, 0.06)), "#8f6a55", vox=0.052, adapt=0.1, lo=(-2.7, -.05, -1), hi=(2.7, 4.3, 1.1), paint=[("#b58c70", lambda p: 0.7 * step(1.0, 3.6, p[:, 1])), ("#4a3038", lambda p: 1 - step(0.0, 0.06, hole(p)))])
    return t.build()


def all_story_props():
    eggs()
    for f in (tent, tent_flat, tent_room, campfire, roast_stick, flashlight, backpack, mat, tent_roll, firewood, koll, old_tree):
        f()
    mallow("mallow", "#ffffff", "#fff3e0"); mallow("mallowDone", "#ffdca0", "#b9703a")
    pillow("pillowPink", "#ff9fc8", "#ffffff"); pillow("pillowBlue", "#7cc4f0", "#ffffff"); pillow("pillowYellow", "#ffd86b", "#fff6d8")
