"""Things for the book Rex läheb lasteaeda: the kindergarten outside and inside, the picture board of the day, the box somebody hides in,
and the new people: Mama (Rex's mum) and Luulu (a singing child, Para's kind in other colours). Teacher Maie, Vips, Tilda and Nupsu are
spino, raptor, turtle and pachy from friends.py."""
import inspect
from kit import *
from dinos import CREAM, DARK, WHITE, TONGUE, S2, LR, eyes, mouth, cheeks, spots, bands, floor, chain
import friends
from friends import legs2, arms2, tummy, chin
from props import union, cutf, ground, lump
from stories import ell_mask, wave

UP = rot(rx=90)  # turns an upright disc or ring towards the reader


def disc(c, r, h, edge=0.015):
    return cyl(c, r, h, edge, UP)


def heart(x, y, r, z, h):
    """a flat heart facing the reader"""
    return union(disc((x - r * .46, y + r * .3, z), r * .56, h), disc((x + r * .46, y + r * .3, z), r * .56, h),
                 poly([(x - r * .98, y + r * .12), (x, y - r * .98), (x + r * .98, y + r * .12), (x, y + r * .45)], "z", z, h, 0.012), k=0.02)


# ------------------------------------------------------------------ people
def mama():
    """Rex's mum: the same family, but grown up: taller, a longer snout, eyelashes, a string of beads and a flower. 3 high"""
    main, dark, belly = "#58bd72", "#2f8a5c", "#fff0b0"
    t, s = Toy("mama"), Skin(main, k=0.2, vox=0.028)
    b = {"root": (None, (0, 0, 0)), "hips": ("root", (0, 1.0, 0)), "spine": ("hips", (0, 1.4, 0)), "neck1": ("spine", (0, 1.85, 0.1)), "head": ("neck1", (0, 2.2, 0.18))}
    s.add(ell((0, 1.18, -0.02), (0.6, 0.62, 0.58)), "hips")
    s.add(ell((0, 1.68, 0.05), (0.46, 0.5, 0.44)), "spine")
    s.add(cap((0, 1.85, 0.08), (0, 2.3, 0.2), 0.33, 0.3), "neck1", 0.2)
    s.add(ell((0, 2.55, 0.24), (0.5, 0.43, 0.47)), "head")
    s.add(ell((0, 2.4, 0.72), (0.36, 0.26, 0.42)), "head", 0.2)
    chain(b, s, [(0, 1.0, -0.36), (0, 0.72, -0.92), (0, 0.54, -1.46), (0, 0.62, -2.0)], [0.44, 0.3, 0.18, 0.06], "hips")
    legs2(t, s, b, 0.4, 0.86, (0.76, 0.02, (0.29, 0.43, 0.36)), (0.21, 0.19, 0.0), ((0.25, 0.16, 0.38), 0.16), (0.062, 0.125))
    later = arms2(t, s, b, (0.42, 1.66, 0.24), (0.57, 1.46, 0.46), (0.53, 1.45, 0.62), 0.11, main)
    mouth(s, b, 1.18, 0.4, 2.27, 0.18, 0.035)
    floor(s)
    s.paint(dark, lambda p: 0.4 * step(0.02, -0.5, p[:, 2]))
    tummy(s, (0, 1.35, 0.44), (0.44, 0.74, 0.38), belly, "#f0c978", 4.6)
    later()
    chin(s, belly, 1.18, 0.4, 2.27, 0.18, 2.06)
    spots(s, "#3fa35c", [(0.54, 1.4, -0.26, 0.1), (0.5, 1.08, -0.46, 0.085), (0.46, 2.62, -0.06, 0.08), (0.4, 1.8, -0.22, 0.075), (0.27, 0.78, -0.94, 0.07), (0.62, 0.76, -0.05, 0.08), (0.36, 2.86, 0.0, 0.055)])
    cheeks(s, 0.43, 2.4, 0.58, 0.13)
    t.skin(s)
    eyes(t, b, 0.225, 2.72, 0.61, 0.16, main, dark, "#c9822b")
    for q in S2:
        n = "head"
        for a in (0.0, 0.36, 0.72):  # three lashes at the outer corner of each eye
            d = V(q * math.cos(a), math.sin(a), 0.15)
            c = V(q * 0.235, 2.72, 0.64)
            t.tube([c + d * 0.158, c + d * 0.2 + V(0, .008, .012), c + d * 0.235 + V(0, 0.028, 0.02)], 0.013, DARK, n, seg=6, r1=0.005)
        t.ball((q * 0.11, 2.53, 1.08), (0.032, 0.024, 0.022), dark, n, seg=8)
        for z in (1.0, 0.86, 0.72):
            x = 0.33 * math.sqrt(max(0, 1 - ((z - 0.72) / 0.42) ** 2)) + 0.012
            t.ball((q * x, 2.29 + 0.18 * ((1.18 - z) / 0.78) ** 2, z), (0.028, 0.04, 0.028), WHITE, n, 1, seg=12)
    t.ball((0, 2.27, 0.78), (0.17, 0.035, 0.28), TONGUE, "jaw", seg=14)
    for y, z, r, a, bn in [(2.98, 0.14, .11, -5, "head"), (2.86, -0.13, .13, -42, "head"), (2.5, -0.23, .13, -74, "head"), (2.08, -0.22, .125, -72, "neck1"), (1.76, -0.38, .14, -66, "spine"),
                           (1.42, -0.56, .15, -58, "hips"), (1.1, -0.84, .14, -40, "tail1"), (0.88, -1.16, .12, -26, "tail2"), (0.76, -1.5, .095, -8, "tail3")]:
        R = rot(rx=a)
        u = R @ V(0, 1, 0)
        c = V(0, y, z)
        t.shape(cap(c - u * 0.03, c + u * r * 1.15, r, r * 0.25), dark, bn, vox=0.024, near=(c, 0.5))
    beads = ("#ff5c8a", "#ffcf3f", "#4ba9f0", "#ffffff", "#a874ff")
    for i in range(16):  # the beads lie where the neck meets the chest
        a = 2 * math.pi * i / 16
        d = V(math.sin(a), 0, math.cos(a))
        c = V(0, 2.02 - 0.12 * math.cos(a), 0.12)
        lo, hi = 0.1, 0.9
        for _ in range(18):
            m = (lo + hi) / 2
            lo, hi = (m, hi) if s.d((c + d * m)[None])[0] < 0 else (lo, m)
        t.ball(c + d * (hi + 0.025), 0.06, beads[i % 5], "neck1", 1, seg=12)
    c = V(0.34, 2.93, 0.26)  # a flower at the side of the head
    for i in range(6):
        a = 2 * math.pi * i / 6
        t.ball(c + V(math.cos(a) * 0.095, math.sin(a) * 0.09, 0.03 - math.cos(a) * 0.05), (0.062, 0.062, 0.03), "#ff8fc0", "head", seg=12)
    t.ball(c + V(0, 0, 0.05), (0.055, 0.055, 0.035), "#ffd84a", "head", seg=12)
    return t.build(b)


def luulu():
    """a child of Para's kind: blue, with a short yellow and white crest"""
    src = inspect.getsource(friends.para).replace("def para(", "def _luulu(")
    for a, c in (("#ffd550", "#7fb0f7"), ("#dd9f26", "#4577cf"), ("#ec5c80", "#ffb52e"), ("#fff6d2", "#eef5ff"), ("#ffdf9a", "#bcd6ff"), ("#7a57c9", "#2f8f6f")):
        src = src.replace(a, c)
    space = dict(vars(friends))
    exec(src, space)
    return space["_luulu"]("luulu", 1.1)


def glasses():
    """teacher Maie's round glasses, in the measures of spino's head bone"""
    t = Toy("glasses")
    for q in S2:
        R = rot(rx=90, ry=q * 10)
        t.shape(torus((q * 0.215, 0.44, 0.52), 0.175, 0.018, R), "#c2367a", vox=0.0095, gloss=1, adapt=0.1, near=((q * 0.215, 0.44, 0.52), .22))
        t.tube([(q * 0.38, 0.46, 0.48), (q * 0.44, 0.47, 0.34), (q * 0.45, 0.45, 0.16)], 0.015, "#c2367a", gloss=1, seg=6)
    t.tube([(-0.05, 0.47, 0.55), (0, 0.49, 0.56), (0.05, 0.47, 0.55)], 0.017, "#c2367a", gloss=1, seg=6)
    return t.build()


# ------------------------------------------------------------------ outside
def house():
    """the kindergarten: a big round house with a crayon-red roof, an open door and two windows. 9 wide, 5.6 high, the door looks at +z"""
    t = Toy("kinderHouse")
    out = lambda p: smax(ell((0, 0.4, 0), (4.5, 4.7, 3.2))(p), -p[:, 1], 0.05)
    door = lambda p: np.maximum(union(box((0, 1.2, 3.0), (1.15, 1.6, 1.5), 0.02), cyl((0, 2.5, 3.0), 1.15, 1.5, 0.02, UP), k=0.05)(p), -0.2 - p[:, 1])
    wins = [(-2.6, 1.95, 0.62), (2.6, 1.95, 0.62)]
    holes = [ell((x, y, 2.7), (r, r, 0.9)) for x, y, r in wins]
    f = out
    for h, k in [(door, 0.08)] + [(h, 0.05) for h in holes]:
        f = cutf(f, h, k)
    zf = lambda p: p[:, 1] - 3.45 - 0.13 * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 14)
    t.shape(f, "#ffe9b8", vox=0.068, adapt=0.0, lo=(-4.8, -.1, -3.5), hi=(4.8, 5.4, 3.5),
            paint=[("#8fd6c4", lambda p: 1 - step(0.55, 0.62, p[:, 1])), ("#ff7a66", lambda p: step(-0.05, 0.05, zf(p))), ("#ff9d86", lambda p: 0.6 * step(4.2, 5.2, p[:, 1])),
                   ("#ffcf7a", lambda p: 1 - step(0.0, 0.08, door(p))), ("#9fdcf5", lambda p: 1 - step(0.0, 0.05, np.minimum(holes[0](p), holes[1](p))))])
    at = lambda x, y: 3.2 * math.sqrt(max(0, 1 - (x / 4.5) ** 2 - ((y - 0.4) / 4.7) ** 2))
    arch = [(1.2, 0.0), (1.2, 1.2)] + [(1.2 * math.cos(a), 2.5 + 1.2 * math.sin(a)) for a in np.linspace(0, math.pi, 13)] + [(-1.2, 1.2), (-1.2, 0.0)]
    t.tube([(x, y, at(x, y) + 0.04) for x, y in arch], 0.13, "#4ba9f0", seg=10)
    for x, y, r in wins:
        ring = [(x + math.cos(a) * r, y + math.sin(a) * r) for a in np.linspace(0, 2 * math.pi, 25)]
        t.tube([(u, v, at(u, v) + 0.03) for u, v in ring], 0.1, "#ffffff", seg=8)
        for a, c in (((x - r, y), (x + r, y)), ((x, y - r), (x, y + r))):
            t.tube([(a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, at(a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k) + 0.0) for k in (0, .33, .66, 1)], 0.05, "#ffffff", seg=6)
    # the sign above the door: a hatching egg
    t.shape(disc((0, 4.35, 2.0), 0.56, 0.36, 0.04), "#ffffff", vox=0.04, adapt=0.1, near=((0, 4.35, 2.0), .75))
    z = 2.3
    t.shape(lambda p: smax(ell((0, 4.32, z + 0.08), (0.3, 0.38, 0.1))(p), z - p[:, 2], 0.01), "#ffcf3f", vox=0.026, adapt=0.1, near=((0, 4.32, z + .08), .45), paint=[("#ff5c8a", lambda p: wave(np.sin(p[:, 1] * 24)))])
    t.tube([(0, 5.0, 0), (0, 6.1, 0)], 0.05, "#fff3d6", seg=8)
    t.shape(poly([(0.03, 6.08), (0.03, 5.52), (0.85, 5.8)], "z", 0, 0.03, 0.025), "#4ba9f0", vox=0.035, near=((.45, 5.8, 0), .55))
    return t.build()


def fence():
    """a piece of fence made of big crayons, 2 long (x from -1 to 1), 1.25 high"""
    t = Toy("crayonFence")
    for y in (0.35, 0.78):
        t.tube([(-1, y, -0.06), (1, y, -0.06)], 0.05, "#fff3d6", seg=8)
    for i, c in enumerate(("#ff5c7a", "#ffcf3f", "#4ba9f0", "#5fcf7a", "#a874ff")):
        x = -0.8 + 0.4 * i
        t.shape(union(cyl((x, 0.48, 0), 0.115, 0.48, 0.02), cyl((x, 1.06, 0), 0.105, 0.11, 0.01, top=0.045), cap((x, 1.17, 0), (x, 1.22, 0), 0.04, 0.03), k=0.01), c, vox=0.026, adapt=0.2, near=((x, .6, 0), .72),
                paint=[("#fff3d6", lambda p: step(0.93, 0.95, p[:, 1]) * (1 - step(1.09, 1.11, p[:, 1]))), ("#ffffff", lambda p: 0.55 * (step(0.76, 0.77, p[:, 1]) - step(0.82, 0.83, p[:, 1])))])
    return t.build()


def slide():
    """a slide for small dinosaurs: the ladder at the back, the way down along +z. The top is at y 1.75; the middle of the way: SLIDE in kinder.js"""
    t = Toy("kinderSlide")
    way = lambda z: 1.6 * (1 - step(-0.5, 2.5, z)) + 0.15
    chute = lambda p: smax(smax(np.abs(p[:, 0]) - 0.56, np.abs(p[:, 1] - way(p[:, 2]) - 0.5 * np.clip(np.abs(p[:, 0]) - 0.3, 0, 1)) - 0.06, 0.05), np.maximum(-1.15 - p[:, 2], p[:, 2] - 2.9), 0.05) * 0.75
    t.shape(chute, "#4bb9f0", vox=0.05, gloss=1, adapt=0.1, lo=(-.75, -.05, -1.3), hi=(.75, 2.2, 3.05))
    for s in S2:
        t.tube([(s * 0.56, float(way(np.array([z]))[0]) + 0.17, z) for z in np.linspace(-1.15, 2.9, 18)], 0.075, "#ffcf3f", gloss=1, seg=10)
        t.tube([(s * 0.56, 0, -1.6), (s * 0.56, 1.75, -1.1), (s * 0.56, 2.45, -0.98), (s * 0.56, 2.5, -0.7), (s * 0.56, 1.8, -0.4)], 0.065, "#ff5c7a", seg=10)
        t.tube([(s * 0.5, 0, 0.35), (s * 0.5, 1.35, 0.35)], 0.06, "#ff5c7a", seg=8)
        t.tube([(s * 0.5, 0, 2.2), (s * 0.5, 0.2, 2.2)], 0.06, "#ff5c7a", seg=8)
    for i in range(4):
        y = 0.3 + 0.4 * i
        t.tube([(-0.56, y, -1.6 + 0.5 * y / 1.75), (0.56, y, -1.6 + 0.5 * y / 1.75)], 0.06, "#ffcf3f", seg=8)
    return t.build()


def sandpit():
    """a round sand box, 2 in radius x 1.45 deep, with a wooden rim"""
    t = Toy("sandpit")
    t.shape(lambda p: smax(lump(ell((0, -0.1, 0), (1.98, 0.27, 1.43)), 0.03, 4, 4)(p), -p[:, 1], 0.02), "#f6dc9a", vox=0.05, adapt=0.1, lo=(-2.2, -.05, -1.6), hi=(2.2, .4, 1.6))
    n = 16
    for i in range(n):
        a = 2 * math.pi * (i + 0.5) / n
        c = (math.cos(a) * 2.0, 0.09, math.sin(a) * 1.45)
        yaw = math.degrees(math.atan2(-math.cos(a) * 1.45, -math.sin(a) * 2.0))
        t.shape(box(c, (0.36, 0.11, 0.12), 0.07, rot(ry=yaw)), ("#ff7a66", "#ffcf3f", "#5fcf7a", "#4ba9f0")[i % 4], vox=0.036, adapt=0.15, near=(c, .5))
    return t.build()


def bucket():
    t = Toy("bucket")
    t.shape(cutf(cyl((0, 0.2, 0), 0.17, 0.2, 0.02, top=0.23), cyl((0, 0.28, 0), 0.15, 0.24, 0.02, top=0.21), 0.01), "#ff5c7a", vox=0.017, gloss=1, adapt=0.1, near=((0, .2, 0), .36), paint=[("#ffcf3f", lambda p: step(0.33, 0.34, p[:, 1]))])
    t.tube([(math.cos(a) * 0.23, 0.38 + math.sin(a) * 0.2, 0.04) for a in np.linspace(0, math.pi, 11)], 0.015, "#ffffff", seg=6)
    return t.build()


# ------------------------------------------------------------------ inside
def room():
    """the playroom seen from the front, like the cave: 15 wide; the back wall at z = -4 with two windows on the left and the open door on the right"""
    t = Toy("kinderRoom")
    W, B, H = 7.4, -4.0, 6.6
    door = lambda p: np.maximum(union(box((4.5, 1.3, B), (1.2, 1.55, 1), 0.02), cyl((4.5, 2.6, B), 1.2, 1, 0.02, UP), k=0.05)(p), -0.3 - p[:, 1])
    wins = [box((x, 2.75, B), (0.95, 0.95, 1), 0.3) for x in (-4.9, -2.45)]
    inside = lambda p: smin(W - np.abs(p[:, 0]), p[:, 2] - B, 0.9)  # > 0 in the room
    f = lambda p: np.maximum(np.maximum(np.maximum(inside(p), -inside(p) - 0.32), np.maximum(p[:, 2] - 5.4, p[:, 1] - H)), -p[:, 1] - 0.1)
    for h in [door] + wins:
        f = cutf(f, h, 0.07)
    edge = lambda p: p[:, 1] - 1.12
    t.shape(f, "#ffefc4", vox=0.1, adapt=0.0, lo=(-7.9, -.2, -4.5), hi=(7.9, 6.8, 5.6),
            paint=[("#fff8e2", lambda p: step(2.5, 5, p[:, 1])), ("#9fdccb", lambda p: 1 - step(-0.05, 0.05, edge(p))), ("#fffaf0", lambda p: 1 - step(0.02, 0.1, np.minimum(np.minimum(door(p), wins[0](p)), wins[1](p))))])
    t.shape(box((0, -0.1, 0.8), (8.2, 0.1, 5.4), 0.03), "#eec48c", vox=0.1, adapt=0.1, lo=(-8.4, -.3, -4.8), hi=(8.4, .1, 6.4),
            paint=[("#e2b278", lambda p: (1 - step(0.02, 0.05, np.abs((p[:, 2] / 0.85) % 1 - 0.5) * 0.85)) * 0.8)])
    for x in (-4.9, -2.45):
        t.tube([(x - 0.95, 2.75, B - 0.12), (x + 0.95, 2.75, B - 0.12)], 0.05, "#ffffff", seg=8)
        t.tube([(x, 1.8, B - 0.12), (x, 3.7, B - 0.12)], 0.05, "#ffffff", seg=8)
        t.shape(box((x, 1.7, B + 0.12), (1.12, 0.07, 0.24), 0.05), "#ffffff", vox=0.05, adapt=0.2, near=((x, 1.7, B + .1), 1.3))
    c = 0.264  # a rail between the two colours of the wall; the corners are round
    t.tube([(-W + 0.02, 1.13, 5.3), (-W + 0.02, 1.13, B + 0.9), (-W + c, 1.13, B + c), (-W + 0.9, 1.13, B + 0.02), (3.25, 1.13, B + 0.02)], 0.06, "#ffffff", seg=8)
    t.tube([(5.75, 1.13, B + 0.02), (W - 0.9, 1.13, B + 0.02), (W - c, 1.13, B + c), (W - 0.02, 1.13, B + 0.9), (W - 0.02, 1.13, 5.3)], 0.06, "#ffffff", seg=8)
    arch = [(4.5 + 1.28, 0.0), (4.5 + 1.28, 1.3)] + [(4.5 + 1.28 * math.cos(a), 2.6 + 1.28 * math.sin(a)) for a in np.linspace(0, math.pi, 13)] + [(4.5 - 1.28, 1.3), (4.5 - 1.28, 0.0)]
    t.tube([(x, y, B + 0.05) for x, y in arch], 0.12, "#ff8a72", seg=10)
    return t.build()


def rug():
    """a round rug like a rainbow, 2.5 in radius"""
    t = Toy("rug")
    r = lambda p: np.hypot(p[:, 0], p[:, 2])
    t.shape(cyl((0, 0.02, 0), 2.5, 0.035, 0.03), "#ff8fa8", vox=0.05, adapt=0.0, lo=(-2.6, -.05, -2.6), hi=(2.6, .1, 2.6),
            paint=[(c, lambda p, k=k: 1 - step(k - 0.02, k + 0.02, r(p))) for c, k in (("#ffb46b", 2.08), ("#ffe07a", 1.66), ("#9fdd8f", 1.24), ("#8fcdf5", 0.82), ("#c5acf5", 0.4))])
    return t.build()


def hooks():
    """the coat rack: five round pictures with a hook under each, x = -2.4, -1.2, 0, 1.2, 2.4. The board hangs with its middle at the origin"""
    t = Toy("hooks")
    t.shape(box((0, 0, 0), (3.05, 0.62, 0.06), 0.05), "#ffffff", vox=0.05, adapt=0.2, paint=[("#4ba9f0", lambda p: 1 - step(-0.37, -0.35, p[:, 1]))])
    cols = ("#ffd86b", "#a9dcff", "#ff9fc8", "#b9ecb0", "#d3bcff")
    for i, c in enumerate(cols):
        x = -2.4 + 1.2 * i
        t.shape(disc((x, 0.14, 0.08), 0.4, 0.035), c, vox=0.024, adapt=0.0, near=((x, .14, .08), .5))
        t.tube([(x, -0.46, 0.05), (x, -0.52, 0.2), (x, -0.44, 0.28), (x, -0.36, 0.27)], 0.035, "#ffcf3f", gloss=1, seg=8)
        t.ball((x, -0.35, 0.27), 0.055, "#ff5c7a", gloss=1, seg=12)
    X = lambda i: -2.4 + 1.2 * i
    t.shape(poly([(X(0) + a, 0.14 + b) for a, b in ((0.06, .3), (-0.16, -0.03), (-0.02, -0.03), (-0.08, -0.3), (0.16, 0.06), (0.02, 0.06))], "z", 0.13, 0.03, 0.015), "#ff7a3c", vox=0.017, near=((X(0), .14, .13), .36))  # Vips: lightning
    x = X(1)  # Luulu: a note
    for dx, dy in ((-0.13, -0.06), (0.13, 0.0)):
        t.ball((x + dx, 0.0 + dy, 0.13), (0.085, 0.068, 0.035), "#2f5fc0", seg=14)
        t.tube([(x + dx + 0.07, dy, 0.13), (x + dx + 0.07, 0.33 + dy, 0.13)], 0.022, "#2f5fc0", seg=6)
    t.tube([(x - 0.06, 0.27, 0.13), (x + 0.2, 0.33, 0.13)], 0.038, "#2f5fc0", seg=6)
    x = X(2)  # Rex: an egg like the one he sleeps with
    t.ball((x, 0.13, 0.12), (0.19, 0.25, 0.05), "#fff6e0", seg=20)
    for dx, dy, c in ((-0.07, 0.1, "#7cc4f0"), (0.08, 0.04, "#ff9fc8"), (0.02, 0.17, "#ffd36b"), (-0.05, -0.08, "#ffd36b"), (0.08, -0.1, "#7cc4f0")):
        t.ball((x + dx, 0.13 + dy, 0.155), (0.036, 0.036, 0.018), c, seg=10)
    x = X(3)  # Tilda: a snail
    t.tube([(x - 0.24, -0.06, 0.13), (x, -0.08, 0.13), (x + 0.2, -0.05, 0.13), (x + 0.24, 0.12, 0.13)], 0.05, "#e9a35c", seg=8)
    t.ball((x - 0.04, 0.12, 0.12), (0.17, 0.17, 0.05), "#8f5fc4", seg=18)
    t.tube([(x - 0.04 + math.cos(a) * a * 0.021, 0.12 + math.sin(a) * a * 0.021, 0.165) for a in np.linspace(0.5, 6.6, 18)], 0.014, "#f3e6ff", seg=5)
    for dx in (0.21, 0.28):
        t.tube([(x + 0.24, 0.14, 0.13), (x + dx, 0.26, 0.13)], 0.013, "#e9a35c", seg=5)
    x = X(4)  # Nupsu: a mountain
    t.shape(poly([(x - 0.29, -0.08), (x - 0.08, 0.3), (x + 0.03, 0.14), (x + 0.11, 0.22), (x + 0.29, -0.08)], "z", 0.13, 0.03, 0.02), "#6d56b8", vox=0.017, near=((x, .1, .13), .38), paint=[("#ffffff", lambda p, x=x: step(0.17, 0.185, p[:, 1] + 0.02 * np.sin(p[:, 0] * 60)))])
    return t.build()


def satchel(name, col, dark):
    """a small bag that hangs on a hook: the origin is where it hangs"""
    t = Toy(name)
    t.shape(box((0, -0.5, 0.0), (0.27, 0.27, 0.13), 0.09), col, vox=0.028, adapt=0.15, near=((0, -.5, 0), .46))
    t.shape(box((0, -0.42, 0.08), (0.28, 0.17, 0.085), 0.06), dark, vox=0.024, adapt=0.15, near=((0, -.42, .08), .4))
    t.ball((0, -0.54, 0.17), 0.03, "#ffffff", gloss=1, seg=10)
    t.tube([(-0.12, -0.26, 0), (-0.09, -0.06, 0), (0, 0.0, 0), (0.09, -0.06, 0), (0.12, -0.26, 0)], 0.028, dark, seg=8)
    return t.build()


def day_board():
    """what happens today, in five pictures. The frame; the cards are props of their own, at x = -1.9 .. 1.9 (every 0.95)"""
    t = Toy("dayBoard")
    t.shape(box((0, 0, 0), (2.6, 0.78, 0.05), 0.045), "#ffb46b", vox=0.05, adapt=0.2, paint=[("#fff3d0", lambda p: (1 - step(-0.1, -0.08, np.maximum(np.abs(p[:, 0]) - 2.56, np.abs(p[:, 1]) - 0.74))) * (p[:, 2] > 0))])
    t.tube([(-2.0, 0.76, 0), (0, 1.25, -0.03), (2.0, 0.76, 0)], 0.022, "#c98f5a", seg=6)
    t.ball((0, 1.26, 0.0), 0.06, "#ff5c7a", gloss=1, seg=12)
    return t.build()


def card(name, col, draw):
    t = Toy(name)
    t.shape(box((0, 0, 0), (0.42, 0.52, 0.03), 0.028), "#ffffff", vox=0.026, adapt=0.15, near=((0, 0, 0), .7), paint=[(col, lambda p: (1 - step(-0.045, -0.035, box((0, 0, 0), (0.42, 0.52, 9), 0.05)(p))) * (p[:, 2] > 0))])
    draw(t)
    return t.build()


def cards():
    Z = 0.045

    def song(t):
        for dx, dy in ((-0.17, -0.18), (0.15, -0.12)):
            t.ball((dx, dy, Z), (0.105, 0.085, 0.035), "#ffffff", seg=16)
            t.tube([(dx + 0.085, dy, Z), (dx + 0.085, dy + 0.42, Z)], 0.026, "#ffffff", seg=6)
        t.tube([(-0.085, 0.24, Z), (0.235, 0.3, Z)], 0.048, "#ffffff", seg=8)

    def sand(t):
        t.shape(poly([(-0.27, 0.05), (0.09, 0.05), (0.04, -0.33), (-0.22, -0.33)], "z", Z, 0.03, 0.03), "#ff5c7a", vox=0.018, near=((-.09, -.14, Z), .32), paint=[("#ffffff", lambda p: step(-0.03, -0.02, p[:, 1]))])
        t.tube([(-0.09 + math.cos(a) * 0.17, 0.05 + math.sin(a) * 0.2, Z) for a in np.linspace(0, math.pi, 9)], 0.018, "#ffffff", seg=6)
        t.tube([(0.22, 0.32, Z), (0.22, -0.08, Z)], 0.03, "#4ba9f0", seg=8)
        t.ball((0.22, -0.2, Z), (0.085, 0.14, 0.03), "#4ba9f0", seg=14)
        t.tube([(0.14, 0.33, Z), (0.3, 0.33, Z)], 0.03, "#4ba9f0", seg=8)

    def food(t):
        t.shape(lambda p: smax(smax(disc((0, -0.02, Z), 0.3, 0.03)(p), p[:, 1] + 0.02, 0.02), -0.27 - p[:, 1], 0.02), "#ffffff", vox=0.016, near=((0, -.12, Z), .36))
        t.tube([(-0.3, -0.01, Z), (0.3, -0.01, Z)], 0.035, "#ff8f2e", seg=8)
        for x in (-0.14, 0, 0.14):
            t.tube([(x, 0.1, Z), (x + 0.04, 0.18, Z), (x - 0.03, 0.26, Z), (x + 0.02, 0.34, Z)], 0.02, "#ffffff", seg=6)

    def nap(t):
        t.shape(cutf(disc((-0.03, 0.0, Z), 0.28, 0.03), disc((0.12, 0.08, Z), 0.24, 0.2), 0.02), "#ffe37a", vox=0.016, near=((0, 0, Z), .38))
        for x, y, r in ((0.2, 0.2, .05), (0.13, -0.02, .035), (0.26, -0.02, .03)):
            t.ball((x, y, Z), (r, r, 0.02), "#ffffff", seg=10)

    def mum(t):
        g, d = "#58bd72", "#2f8a5c"
        t.shape(union(disc((0, 0.03, Z), 0.22, 0.03), disc((0, -0.12, Z + 0.01), 0.2, 0.035), k=0.05), g, vox=0.016, near=((0, -.03, Z), .36), paint=[("#fff0b0", ell_mask((0, -0.24, Z), (0.19, 0.09, 0.2)))])
        for q in S2:
            t.ball((q * 0.1, 0.13, Z + 0.03), (0.065, 0.07, 0.03), "#ffffff", gloss=1, seg=14)
            t.ball((q * 0.095, 0.125, Z + 0.055), (0.036, 0.042, 0.018), DARK, gloss=1, seg=12)
            t.ball((q * 0.06, -0.05, Z + 0.04), (0.018, 0.014, 0.012), d, seg=8)
        t.tube([(-0.11, -0.15, Z + 0.045), (0, -0.185, Z + 0.05), (0.11, -0.15, Z + 0.045)], 0.013, d, seg=6)
        t.shape(heart(0.23, 0.3, 0.12, Z + 0.02, 0.025), "#ff4f7f", vox=0.014, near=((.23, .3, Z), .18))
        t.ball((-0.18, 0.24, Z + 0.02), (0.05, 0.05, 0.025), "#ff8fc0", seg=10)

    card("cardSong", "#b58cf2", song); card("cardSand", "#7fd08c", sand); card("cardFood", "#6fc0f2", food); card("cardNap", "#4a55a8", nap); card("cardMum", "#ffd0dc", mum)


def kid_table():
    """a low table, 5 x 1.5, the top at 0.62"""
    t = Toy("kidTable")
    t.shape(box((0, 0.56, 0), (2.5, 0.06, 0.75), 0.055), "#ffe3a8", vox=0.05, adapt=0.2, lo=(-2.6, .4, -.9), hi=(2.6, .7, .9), paint=[("#ff9d86", lambda p: step(-0.07, -0.06, box((0, 0.56, 0), (2.5, 9, 0.75), 0.05)(p)))])
    for x in (-2.15, 2.15):
        for z in (-0.5, 0.5):
            t.shape(cyl((x, 0.26, z), 0.1, 0.26, 0.03, top=0.12), "#4ba9f0", vox=0.035, adapt=0.2, near=((x, .26, z), .36))
    return t.build()


def cardbox():
    """the box with a tail: open below, a slot to look out in front. 1.5 wide, 1.4 high, 1.4 deep"""
    t = Toy("cardbox")
    out, inn = box((0, 0.7, 0), (0.76, 0.7, 0.7), 0.035), box((0, 0.6, 0), (0.71, 0.75, 0.65), 0.02)
    slot = box((0, 0.93, 0.75), (0.42, 0.17, 0.3), 0.12)
    back = ell((0, 0.2, -0.7), (0.24, 0.32, 0.3))
    side = ell((0.76, 0.16, -0.36), (0.3, 0.42, 0.24)) # here her tail sticks out
    t.shape(cutf(cutf(cutf(np_max(out, inn), slot, 0.012), back, 0.02), side, 0.02), "#d9a566", vox=0.027, adapt=0.0, near=((0, .7, 0), 1.1),
            paint=[("#c48c4c", lambda p: 0.35 * (1 - step(0.0, 0.25, p[:, 1]))), ("#8a5c34", lambda p: 1 - step(-0.004, 0.008, inn(p))),
                   ("#f2d9a8", lambda p: (1 - step(0.1, 0.11, np.abs(p[:, 0]))) * step(1.38, 1.39, p[:, 1])), ("#f2d9a8", lambda p: (1 - step(0.1, 0.11, np.abs(p[:, 0]))) * step(1.16, 1.18, p[:, 1]) * (np.abs(p[:, 2]) > 0.68))])
    # a flower somebody drew on it, and a crayon heart on the side
    for i in range(5):
        a = 2 * math.pi * i / 5
        t.ball((0.47 + math.cos(a) * 0.075, 0.42 + math.sin(a) * 0.075, 0.7), (0.045, 0.045, 0.012), "#ff7fb4", seg=10)
    t.ball((0.47, 0.42, 0.705), (0.04, 0.04, 0.014), "#ffd84a", seg=10)
    t.tube([(0.47, 0.33, 0.7), (0.45, 0.2, 0.702), (0.47, 0.1, 0.7)], 0.013, "#5fbf4f", seg=5)
    t.shape(heart(-0.45, 0.35, 0.14, 0.7, 0.014), "#ff5c7a", vox=0.014, near=((-.45, .35, .7), .2))
    return t.build()


def np_max(a, b):
    """a hollowed by b"""
    return lambda p: smax(a(p), -b(p), 0.01)


def block(name, col, mark, kind):
    """a toy block, 0.5 in each direction, standing on y = 0"""
    t = Toy(name)
    t.shape(box((0, 0.25, 0), (0.25, 0.25, 0.25), 0.035), col, vox=0.026, adapt=0.2, near=((0, .25, 0), .46))
    for q in S2:
        z = q * 0.25
        if kind == "o":
            t.ball((0, 0.25, z), (0.13, 0.13, 0.014), mark, seg=20)
        elif kind == "heart":
            t.shape(heart(0, 0.26, 0.15, z, 0.013), mark, vox=0.013, near=((0, .25, z), .2))
        elif kind == "star":
            pts = [(math.sin(math.pi * i / 5) * (0.17 if i % 2 == 0 else 0.08), 0.25 + math.cos(math.pi * i / 5) * (0.17 if i % 2 == 0 else 0.08)) for i in range(10)]
            t.shape(poly(pts, "z", z, 0.014, 0.012), mark, vox=0.012, near=((0, .25, z), .2))
        else:
            t.shape(poly([(-.14, .13), (.14, .13), (0, .38)], "z", z, 0.014, 0.012), mark, vox=0.012, near=((0, .25, z), .2))
        t.ball((q * 0.25, 0.25, 0), (0.014, 0.12, 0.12), mark, seg=16)
    return t.build()


def block_roof():
    t = Toy("blockRoof")
    t.shape(poly([(-0.3, 0.0), (0.3, 0.0), (0, 0.42)], "z", 0, 0.25, 0.03), "#ff5c7a", vox=0.024, adapt=0.2, near=((0, .2, 0), .5))
    return t.build()


def butterfly(name, col, tip):
    """one wing (hinged at the origin, lying flat towards +x) and the body are two props"""
    t = Toy(name)
    f = union(ell((0.17, 0, 0.1), (0.17, 0.022, 0.14)), ell((0.13, 0, -0.11), (0.12, 0.022, 0.11)), k=0.03)
    t.shape(f, col, vox=0.012, adapt=0.1, near=((.15, 0, 0), .32), paint=[(tip, lambda p: step(0.2, 0.25, np.hypot(p[:, 0], p[:, 2]))), ("#ffffff", lambda p: 1 - step(0.035, 0.045, np.hypot(p[:, 0] - 0.2, p[:, 2] - 0.12)))])
    return t.build()


def butterfly_body():
    t = Toy("bflyBody")
    t.ball((0, 0, 0), (0.025, 0.025, 0.13), "#6b4a7a", seg=10)
    t.ball((0, 0.01, 0.14), 0.035, "#6b4a7a", seg=10)
    for q in S2:
        t.tube([(0, 0.02, 0.16), (q * 0.05, 0.06, 0.24)], 0.006, "#6b4a7a", seg=5)
    return t.build()


def slippers():
    """indoor shoes: a pair, side by side"""
    t = Toy("slippers")
    for q in S2:
        x = q * 0.17
        t.shape(ground(cutf(ell((x, 0.09, 0), (0.13, 0.13, 0.25)), ell((x, 0.2, -0.09), (0.085, 0.13, 0.13)), 0.015)), "#ff7a5c", vox=0.016, adapt=0.1, near=((x, .08, 0), .3), paint=[("#ffffff", lambda p: 1 - step(0.035, 0.045, p[:, 1])), ("#ffd86b", lambda p, x=x: 1 - step(-0.004, 0.006, ell((x, 0.2, -0.09), (0.09, 0.135, 0.135))(p)))])
        t.ball((x, 0.215, 0.12), 0.04, "#ffffff", seg=10)
    return t.build()


def all_kinder():
    for f in (glasses, house, fence, slide, sandpit, bucket, room, rug, hooks, day_board, cards, kid_table, cardbox, block_roof, butterfly_body, slippers, mama, luulu):
        f()
    satchel("satchelRed", "#ff8a72", "#e2543f"); satchel("satchelYellow", "#ffd86b", "#f0a53a"); satchel("satchelGreen", "#8fd6a0", "#46a86a")
    for n, c, m, k in (("blockRed", "#ff6a70", "#ffffff", "heart"), ("blockYellow", "#ffcf3f", "#ff7a3c", "star"), ("blockBlue", "#4ba9f0", "#ffffff", "o"), ("blockGreen", "#63cb78", "#ffe066", "tri")):
        block(n, c, m, k)
    butterfly("bflyPink", "#ff9fd0", "#ff5c9a"); butterfly("bflyBlue", "#8fd0ff", "#3f8fe0"); butterfly("bflyYellow", "#ffe07a", "#ff9d3c")
