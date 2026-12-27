"""Seven more dinosaurs for the Dino day game, in the same family as dinos.py: raptor, para, spino, pachy (on two legs) and the
swimmers plesio, ichthyo, turtle (lying on y = 0; front flippers finFL/finFR, back ones finBL/finBR)."""
from kit import *
from dinos import CREAM, DARK, WHITE, MOUTH, TONGUE, S2, LR, eyes, mouth, nails, cheeks, spots, bands, floor, chain

# main, dark (= accent), belly, related tints, hat [x, y, z, lean, size] from the head bone (see build_game_cast.py)
PALETTE = {
    "raptor": ("#ff8264", "#5a4fa3", "#ffe8cc", {"#d9573f": "main", "#8f83da": "dark", "#ffc894": "belly"}, [0.15, 0.58, 0.1, -0.3, 0.7]),
    "para": ("#ffd550", "#ec5c80", "#fff6d2", {"#dd9f26": "main", "#ff9db0": "dark", "#ffdf9a": "belly"}, [0.16, 0.62, 0.14, -0.35, 0.8]),
    "spino": ("#45c2b8", "#ff8458", "#dcf8ee", {"#23877f": "main", "#33a89f": "main", "#ffb66e": "dark", "#a8e6d5": "belly"}, [0.17, 0.6, 0.1, -0.3, 0.8]),
    "pachy": ("#ea86cb", "#ffcb52", "#ffe9f6", {"#b04f95": "main", "#d66bb5": "main", "#ffe9a3": "dark", "#ffbfe4": "belly"}, [0, 0.98, -0.12, 0, 0.8]),
    "plesio": ("#58d3d6", "#2b93bd", "#e4fbf4", {"#23809f": "main", "#38b2c4": "main", "#a9ecdf": "belly"}, [0, 0.45, 0.06, 0, 0.7]),
    "ichthyo": ("#5b98f2", "#ffd04a", "#eef6ff", {"#2f63bd": "main", "#4682e0": "main", "#ffe48f": "dark"}, [0, 0.4, 0.12, 0, 0.85]),
    "turtle": ("#93d47c", "#c98a4f", "#fbf5cf", {"#4f9a4f": "main", "#74bd62": "main", "#e9bf82": "dark", "#9a6233": "dark", "#ecdf9f": "belly"}, [0, 0.42, 0.04, 0, 0.75]),
}


def legs2(t, s, b, x, hip, thigh, shin, foot, nail=(0.045, 0.09)):
    """two legs like Rex's: thigh = (y, z, radii), shin = (radius up, radius down, z), foot = (radii, z)"""
    for q in S2:
        n = LR[q]
        ty, tz, tr = thigh
        r0, r1, sz = shin
        fr, fz = foot
        b["leg" + n] = ("root", (q * x, hip, tz))
        b["shin" + n] = ("leg" + n, (q * x, hip * 0.53, tz + 0.02))
        s.add(ell((q * x, ty, tz), tr), "leg" + n, 0.1)
        s.add(cap((q * (x + .01), hip * 0.53, sz), (q * (x + .01), fr[1], sz), r0, r1), "shin" + n, 0.08)
        s.add(ell((q * (x + .02), fr[1] * 0.68, fz), fr), "shin" + n, 0.08)
        nails(t, (q * (x + .02), fr[1] * 0.6, fz + fr[2] * 0.93), "shin" + n, *nail)


def arms2(t, s, b, sh, el, ha, r, color, parent="spine"):
    """shoulder, elbow, hand (for the left arm; mirrored). The arms keep the body colour where they lie on the tummy"""
    m = lambda q, p: (q * p[0], p[1], p[2])
    for q in S2:
        n = LR[q]
        b["arm" + n] = (parent, m(q, sh))
        b["hand" + n] = ("arm" + n, m(q, el))
        s.add(cap(m(q, sh), m(q, el), r * 1.1, r * 0.95), "arm" + n, 0.06)
        s.add(cap(m(q, el), m(q, ha), r * 0.95, r), "hand" + n, 0.04)
        for k in S2:
            t.ball((q * ha[0] + k * r * 0.5, ha[1] - 0.012, ha[2] + r * 0.98), r * 0.38, CREAM, "hand" + n, seg=8)
    def later():
        for q in S2:
            s.blob(color, cap(m(q, (sh[0] + .03, sh[1] - .02, sh[2] + .02)), m(q, el), r * 1.2, r * 1.15), 0.02)
            s.blob(color, cap(m(q, el), m(q, ha), r * 1.15), 0.02)
    return later


def tummy(s, c, r, color, stripe, n=7.2):
    f = ell(c, r)
    s.blob(color, f, 0.03)
    bands(s, stripe, f, n)


def chin(s, color, zf, zh, y0, rise, low, side=0.06):
    """the lower jaw in the belly colour: everything on the head below the mouth line"""
    s.paint(color, lambda p: (p[:, 1] < y0 + rise * np.clip((zf - p[:, 2]) / (zf - zh), 0, 2) ** 2) * step(zh + .02, zh + .3, p[:, 2]) * step(low, low + 0.04, p[:, 1]))


def turn_piece(t, bone, about, R, dy=0.0):
    """turns what hangs on one bone a little (a cheeky eyebrow)"""
    for i, (p, f, c, w, g, n) in enumerate(t.pieces):
        if w and list(w) == [bone]:
            t.pieces[i] = ((p - V(*about)) @ R.T + V(*about) + V(0, dy, 0), f, c, w, g, n @ R.T)


def feather(t, a, c, r, color, bone, tip=None, bend=(0, 0, 0)):
    """a soft curved leaf: thin root, widest past the middle, small round end"""
    a, c = V(*a), V(*c)
    L = float(np.linalg.norm(c - a))
    m = a + (c - a) * 0.58 + V(*bend)
    k = Skin(color, k=0.08, vox=max(0.012, r * 0.24))
    k.add(cap(a, m, r * 0.5, r), bone).add(cap(m, c, r, r * 0.42), bone)
    if tip:
        k.paint(tip, lambda p: step(0.6, 0.7, (p - a) @ (c - a) / (L * L)))
    pts = np.stack([a, m, c])
    t.skin(k, lo=pts.min(0) - r * 1.3, hi=pts.max(0) + r * 1.3, ao=False)


def raptor():
    """quick and cheeky: feathers standing up, one eyebrow raised, one tooth sticking out"""
    main, deep, plume, tip, belly = "#ff8264", "#d9573f", "#5a4fa3", "#8f83da", "#ffe8cc"
    t, s = Toy("raptor"), Skin(main, k=0.14, vox=0.021)
    b = {"root": (None, (0, 0, 0)), "hips": ("root", (0, 0.66, -0.06)), "spine": ("hips", (0, 0.86, 0.06)), "neck1": ("spine", (0, 1.08, 0.18)), "head": ("neck1", (0, 1.34, 0.28))}
    s.add(ell((0, 0.76, -0.1), (0.3, 0.3, 0.38)), "hips")
    s.add(ell((0, 0.95, 0.1), (0.27, 0.29, 0.28)), "spine")
    s.add(cap((0, 1.08, 0.16), (0, 1.38, 0.28), 0.19, 0.18), "neck1", 0.12)
    s.add(ell((0, 1.62, 0.3), (0.4, 0.36, 0.38)), "head")
    s.add(ell((0, 1.48, 0.68), (0.25, 0.185, 0.34)), "head", 0.18)
    chain(b, s, [(0, 0.78, -0.36), (0, 0.8, -0.74), (0, 0.88, -1.1), (0, 1.02, -1.42)], [0.23, 0.15, 0.095, 0.055], "hips")
    legs2(t, s, b, 0.22, 0.58, (0.5, 0.0, (0.155, 0.25, 0.21)), (0.105, 0.09, -0.02), ((0.135, 0.095, 0.23), 0.1), (0.036, 0.075))
    later = arms2(t, s, b, (0.23, 0.98, 0.24), (0.34, 0.87, 0.36), (0.31, 0.9, 0.48), 0.062, main)
    mouth(s, b, 1.02, 0.36, 1.385, 0.2, 0.03)
    floor(s)
    s.paint(deep, lambda p: 0.3 * step(0.0, -0.4, p[:, 2]))
    # stripes over the back and the tail, thin towards the tummy
    def stripe(p):
        side = step(0.6, 0.85, p[:, 1] + 0.25 * np.clip(-0.3 - p[:, 2], 0, 1)) * (1 - step(0.02, 0.12, p[:, 2]))
        wave = np.cos((p[:, 2] + 0.35 * np.abs(p[:, 0])) * 2 * math.pi / 0.245)
        return side * step(0.35, 0.55, wave - 0.5 * (1 - side))
    s.paint(plume, stripe)
    tummy(s, (0, 0.82, 0.3), (0.24, 0.42, 0.26), belly, "#ffc894")
    later()
    chin(s, belly, 1.02, 0.36, 1.385, 0.2, 1.2)
    for q in S2:  # three freckles on each side of the nose, dark socks
        s.paint(plume, lambda p, q=q: 0.9 * (1 - step(0.13, 0.165, p[:, 1])) * (np.sign(p[:, 0]) == q) * (p[:, 2] > -.4))
        for y, z in ((1.6, 0.8), (1.555, 0.86), (1.57, 0.74)):
            s.blob(deep, ell((q * 0.19, y, z), 0.022), 0.008)
    cheeks(s, 0.345, 1.49, 0.56, 0.11)
    t.skin(s)
    eyes(t, b, 0.19, 1.77, 0.595, 0.15, main, plume, "#2fa58a", yaw=12)
    turn_piece(t, "browL", b["browL"][1], rot(rz=17), 0.035)
    turn_piece(t, "browR", b["browR"][1], rot(rz=9), -0.012)
    t.ball((0, 1.4, 0.72), (0.12, 0.028, 0.2), TONGUE, "jaw", seg=14)
    t.ball((0.165, 1.392, 0.86), (0.026, 0.046, 0.026), WHITE, "head", 1, seg=12)
    for q in S2:
        t.ball((q * 0.075, 1.56, 0.985), (0.021, 0.017, 0.015), deep, "head", seg=8)
        # a fan of feathers on each arm and a round claw on each foot
        for i, (dx, dy, dz) in enumerate(((0.12, -0.02, -0.13), (0.1, -0.1, -0.15), (0.05, -0.16, -0.14))):
            feather(t, (q * 0.345, 0.885 - i * .012, 0.36), (q * (0.345 + dx), 0.885 + dy, 0.36 + dz * 1.15), 0.05, plume, "hand" + LR[q], tip)
    # the crest: a quiff of feathers sweeping back
    for x, y, z, r, c in ((0, 0.4, 0.0, .078, plume), (0.13, 0.33, -0.08, .066, tip), (-0.13, 0.33, -0.08, .066, tip), (0.04, 0.34, -0.24, .072, plume), (-0.05, 0.2, -0.36, .064, tip)):
        feather(t, (x * 0.3, 1.9, 0.26 + z * 0.35), (x * 1.4, 1.93 + y, 0.16 + z * 1.25), r, c, "head", plume if c == tip else tip, bend=(x * .2, 0.05, 0.075))
    for i, (x, dy) in enumerate(((0, 0.17), (0.12, 0.08), (-0.12, 0.08))):
        feather(t, (x * .2, 1.0, -1.38), (x * 1.3, 1.07 + dy, -1.74 + abs(x) * .5), 0.068, plume if i == 0 else tip, "tail3", tip if i == 0 else plume, bend=(x * .3, -0.02, 0))
    return t.build(b)


def para(name="para", crest=1.9):
    """gentle and musical: a long striped crest like a trombone, a soft duck's bill. crest = how far it reaches (radians)"""
    main, deep, red, belly = "#ffd550", "#dd9f26", "#ec5c80", "#fff6d2"
    t, s = Toy(name), Skin(main, k=0.16, vox=0.023)
    b = {"root": (None, (0, 0, 0)), "hips": ("root", (0, 0.66, 0)), "spine": ("hips", (0, 0.96, 0.02)), "neck1": ("spine", (0, 1.24, 0.12)), "head": ("neck1", (0, 1.54, 0.22))}
    s.add(ell((0, 0.82, -0.02), (0.42, 0.46, 0.43)), "hips")
    s.add(ell((0, 1.12, 0.05), (0.33, 0.35, 0.32)), "spine")
    s.add(cap((0, 1.26, 0.1), (0, 1.6, 0.22), 0.23, 0.2), "neck1", 0.14)
    s.add(ell((0, 1.86, 0.26), (0.43, 0.38, 0.41)), "head")
    s.add(ell((0, 1.7, 0.66), (0.26, 0.17, 0.3)), "head", 0.18)
    s.add(ell((0, 1.67, 0.84), (0.27, 0.115, 0.17)), "head", 0.1)
    chain(b, s, [(0, 0.72, -0.26), (0, 0.55, -0.68), (0, 0.48, -1.08), (0, 0.56, -1.46)], [0.31, 0.2, 0.125, 0.05], "hips")
    legs2(t, s, b, 0.27, 0.6, (0.5, 0.02, (0.2, 0.29, 0.25)), (0.145, 0.135, 0.0), ((0.175, 0.12, 0.26), 0.12), (0.045, 0.088))
    later = arms2(t, s, b, (0.29, 1.14, 0.18), (0.4, 0.98, 0.32), (0.37, 0.97, 0.45), 0.08, main)
    mouth(s, b, 1.0, 0.4, 1.625, 0.17, 0.033)
    floor(s)
    s.paint(deep, lambda p: 0.34 * step(0.02, -0.42, p[:, 2]))
    tummy(s, (0, 0.92, 0.33), (0.31, 0.52, 0.29), belly, "#ffdf9a")
    later()
    chin(s, belly, 1.0, 0.4, 1.625, 0.17, 1.44)
    s.blob("#ff9db0", ell((0, 1.72, 1.02), (0.3, 0.09, 0.12)), 0.02)  # a rosy bill
    spots(s, red, [(0.36, 1.02, -0.22, 0.062), (0.41, 0.82, -0.2, 0.05), (0.3, 0.86, -0.38, 0.055), (0.26, 1.18, -0.2, 0.045), (0.2, 0.66, -0.66, 0.05), (0.14, 0.55, -0.98, 0.04)])
    cheeks(s, 0.38, 1.72, 0.54, 0.12)
    t.skin(s)
    # the crest: one smooth curve with stripes, a little trumpet bell at the end
    C = [V(0, 2.0 + 0.46 * math.sin(a * 1.15), 0.16 - 1.02 * a / 1.9) + V(0, 0, 0) for a in np.linspace(0, crest, 9)]
    cr = Skin(red, k=0.05, vox=0.022)
    for i in range(8):
        r = [0.17, 0.155, 0.14, 0.128, 0.118, 0.11, 0.108, 0.112, 0.125][i:i + 2]
        cr.add(cap(C[i], C[i + 1], *r), "head")
    cr.paint("#fff6d2", lambda p: step(0.45, 0.8, np.cos((p[:, 2] - 0.02) * 2 * math.pi / 0.235)) * step(0.12, 0.05, p[:, 2]))
    t.skin(cr, ao=False)
    eyes(t, b, 0.205, 2.0, 0.565, 0.155, main, deep, "#7a57c9")
    t.ball((0, 1.63, 0.74), (0.15, 0.03, 0.2), TONGUE, "jaw", seg=14)
    for q in S2:
        t.ball((q * 0.085, 1.775, 0.94), (0.026, 0.02, 0.018), red, "head", seg=8)
    return t.build(b)


def piu():
    """Para's baby in the book Rex ja suur muna: only the beginning of a crest (dino.js gives the baby its big head)"""
    return para("piu", 0.55)


def spino():
    """a proud show-off: a big scalloped sail and a long snout"""
    main, deep, dots, sail, sun, belly = "#45c2b8", "#23877f", "#33a89f", "#ff8458", "#ffb66e", "#dcf8ee"
    t, s = Toy("spino"), Skin(main, k=0.16, vox=0.023)
    b = {"root": (None, (0, 0, 0)), "hips": ("root", (0, 0.64, 0)), "spine": ("hips", (0, 0.92, 0.02)), "neck1": ("spine", (0, 1.16, 0.14)), "head": ("neck1", (0, 1.4, 0.24))}
    s.add(ell((0, 0.8, -0.06), (0.41, 0.44, 0.45)), "hips")
    s.add(ell((0, 1.08, 0.06), (0.34, 0.35, 0.34)), "spine")
    s.add(cap((0, 1.18, 0.12), (0, 1.46, 0.24), 0.24, 0.22), "neck1", 0.14)
    s.add(ell((0, 1.7, 0.28), (0.42, 0.37, 0.4)), "head")
    s.add(ell((0, 1.55, 0.74), (0.25, 0.19, 0.42)), "head", 0.18)
    s.add(ell((0, 1.545, 1.06), (0.2, 0.16, 0.17)), "head", 0.1)
    chain(b, s, [(0, 0.7, -0.28), (0, 0.5, -0.72), (0, 0.4, -1.14), (0, 0.48, -1.54)], [0.32, 0.21, 0.13, 0.05], "hips")
    legs2(t, s, b, 0.28, 0.58, (0.49, 0.02, (0.205, 0.29, 0.255)), (0.15, 0.14, 0.0), ((0.18, 0.12, 0.27), 0.12))
    later = arms2(t, s, b, (0.3, 1.1, 0.2), (0.41, 0.95, 0.35), (0.38, 0.95, 0.48), 0.082, main)
    mouth(s, b, 1.22, 0.42, 1.455, 0.2, 0.032)
    floor(s)
    s.paint(deep, lambda p: 0.36 * step(0.02, -0.42, p[:, 2]))
    spots(s, dots, [(0.38, 0.95, -0.22, 0.075), (0.42, 0.72, -0.24, 0.055), (0.3, 0.72, -0.44, 0.06), (0.2, 0.6, -0.72, 0.055), (0.4, 1.78, 0.16, 0.06), (0.36, 1.62, 0.1, 0.045), (0.46, 0.48, 0.02, 0.055)])
    tummy(s, (0, 0.88, 0.32), (0.31, 0.5, 0.3), belly, "#a8e6d5")
    later()
    chin(s, belly, 1.22, 0.42, 1.455, 0.2, 1.26)
    cheeks(s, 0.375, 1.56, 0.58, 0.12)
    t.skin(s)
    # the sail: round scallops between five soft ribs
    c = V(0, 0.98, -0.18)  # the ribs fan out from here
    ribs = [(math.radians(a), h) for a, h in ((44, 1.05), (66, 1.4), (90, 1.6), (115, 1.5), (141, 1.16))]
    P = [(0.12, 1.0)]
    for i, (a, h) in enumerate(ribs):
        P.append((c[2] + math.cos(a) * h, c[1] + math.sin(a) * h))
        if i < 4:
            a2, h2 = ribs[i + 1]
            m, hm = (a + a2) / 2, (h + h2) / 2
            for u in (0.28, 0.5, 0.72):
                P.append((c[2] + math.cos(a + (a2 - a) * u) * (hm - 0.1 - 0.02 * math.sin(u * math.pi)), c[1] + math.sin(a + (a2 - a) * u) * (hm - 0.1 - 0.02 * math.sin(u * math.pi))))
    P.append((-0.62, 0.7))
    sl = Skin(sail, k=0.03, vox=0.021)
    sl.add(poly(P, "x", 0, 0.045, 0.04), "spine")
    for a, h in ribs:
        d = V(0, math.sin(a), math.cos(a))
        sl.add(cap(c + d * 0.3, c + d * (h - 0.05), 0.05, 0.085), "spine", 0.04)
    sl.wfix.append(("hips", lambda p: step(-0.02, -0.3, p[:, 2]), "spine"))
    ang = lambda p: np.degrees(np.arctan2(p[:, 1] - c[1], p[:, 2] - c[2]))
    far = lambda p: np.hypot(p[:, 1] - c[1], p[:, 2] - c[2])
    def bars(p):  # sunrise arches between the ribs
        a, r = ang(p), far(p)
        out = np.zeros(len(p), dtype=F)
        for i in range(4):
            a0, a1 = math.degrees(ribs[i][0]), math.degrees(ribs[i + 1][0])
            m = (a0 + a1) / 2
            h = (ribs[i][1] + ribs[i + 1][1]) / 2 - 0.34
            u = np.radians(a - m) * r
            out = np.maximum(out, 1 - step(-0.012, 0.012, np.hypot(u, np.maximum(np.maximum(r - h, 0.62 - r), 0)) - 0.088))
        return out
    sl.paint(sun, bars)
    t.skin(sl, ao=False)
    eyes(t, b, 0.2, 1.85, 0.58, 0.152, main, deep, "#e08a2c")
    t.ball((0, 1.462, 0.84), (0.13, 0.03, 0.26), TONGUE, "jaw", seg=14)
    for q in S2:
        t.ball((q * 0.08, 1.665, 1.15), (0.026, 0.02, 0.018), deep, "head", seg=8)
        for z, x in ((1.1, 0.165), (0.96, 0.198), (0.8, 0.228)):
            t.ball((q * x, 1.478 + 0.2 * ((1.22 - z) / 0.8) ** 2, z), (0.026, 0.038, 0.026), WHITE, "head", 1, seg=12)
    # a small comb between the eyes
    for z, y, r in ((0.42, 2.06, .06), (0.3, 2.1, .075), (0.17, 2.08, .06)):
        t.ball((0, y, z), (0.045, r, r), sail, "head", seg=14)
    for y, z, r, n in ((0.76, -0.76, .085, "tail2"), (0.6, -1.0, .07, "tail2"), (0.55, -1.22, .055, "tail3")):
        t.ball((0, y, z), (0.045, r, r), sail, n, seg=14)
    return t.build(b)


def pachy():
    """brave and bumpy: a shiny dome with a plaster on it and a ring of knobs"""
    main, deep, dots, dome, knob, belly = "#ea86cb", "#b04f95", "#d66bb5", "#ffcb52", "#ffe9a3", "#ffe9f6"
    t, s = Toy("pachy"), Skin(main, k=0.16, vox=0.022)
    b = {"root": (None, (0, 0, 0)), "hips": ("root", (0, 0.58, 0)), "spine": ("hips", (0, 0.86, 0)), "head": ("spine", (0, 1.24, 0.04))}
    s.add(ell((0, 0.74, 0), (0.46, 0.44, 0.43)), "hips")
    s.add(ell((0, 1.04, 0.03), (0.37, 0.35, 0.35)), "spine")
    s.add(ell((0, 1.6, 0.08), (0.49, 0.41, 0.46)), "head")
    s.add(ell((0, 1.42, 0.44), (0.31, 0.22, 0.29)), "head", 0.18)
    chain(b, s, [(0, 0.62, -0.24), (0, 0.42, -0.6), (0, 0.33, -0.94), (0, 0.42, -1.26)], [0.3, 0.2, 0.125, 0.05], "hips")
    legs2(t, s, b, 0.29, 0.52, (0.45, 0.02, (0.215, 0.27, 0.25)), (0.155, 0.145, 0.0), ((0.185, 0.12, 0.27), 0.12))
    later = arms2(t, s, b, (0.33, 1.06, 0.16), (0.45, 0.93, 0.3), (0.41, 0.93, 0.42), 0.085, main)
    mouth(s, b, 0.74, 0.2, 1.31, 0.17, 0.033)
    floor(s)
    s.paint(deep, lambda p: 0.32 * step(0.02, -0.42, p[:, 2]))
    tummy(s, (0, 0.83, 0.33), (0.33, 0.47, 0.29), belly, "#ffbfe4")
    later()
    chin(s, belly, 0.74, 0.2, 1.31, 0.17, 1.1)
    spots(s, dots, [(0.42, 0.88, -0.18, 0.08), (0.36, 0.7, -0.34, 0.06), (0.24, 1.08, -0.26, 0.06), (0.47, 0.44, 0.0, 0.06), (0.18, 0.5, -0.62, 0.05), (0.3, 0.9, -0.34, 0.045)])
    cheeks(s, 0.42, 1.45, 0.4, 0.125)
    t.skin(s)
    # the dome leans back a little; the ring of knobs sits around its rim
    R, c = rot(rx=-16), V(0, 1.78, 0.02)
    up, fw = R @ V(0, 1, 0), R @ V(0, 0, 1)
    f = ell(c + up * 0.07, (0.405, 0.44, 0.39), R)
    # a sticking plaster from the last brave bump
    n = up * 0.62 + fw * 0.72 + V(0.3, 0, 0)
    pl = c + up * 0.07 + n / np.linalg.norm(R.T @ n / V(0.405, 0.44, 0.39))
    n = grad(f, pl[None])[0]
    U = R @ rot(rz=-28) @ V(1, 0, 0)
    U = U - n * float(U @ n); U = U / np.linalg.norm(U); W = np.cross(n, U)
    def strip(q, L, w):
        def g(p):
            k = p - pl - U * 0.04
            u, v = np.abs(k @ U), np.abs(k @ W)
            return np.hypot(np.maximum(u - L + w, 0), v) - w + 10 * (k @ n < -0.2)
        return g
    band = lambda L, w: (lambda p: 1 - step(-0.006, 0.006, strip(0, L, w)(p)))
    t.shape(f, dome, "head", vox=0.021, gloss=1, adapt=0.0, near=(c + up * 0.1, 0.62), paint=[(main, lambda p: 1 - step(-0.02, 0.2, (p - c) @ up)), (knob, lambda p: 0.75 * step(0.25, 0.46, (p - c) @ up))])
    st = Skin("#ff9e8a", k=0.02, vox=0.0125)
    st.add(lambda p: smax(smax(np.abs(f(p)) - 0.016, strip(0, 0.165, 0.058)(p), 0.02), -((p - pl) @ n) - 0.15, 0.01), "head")
    st.paint("#ffe3d4", lambda p: 1 - step(0.05, 0.056, np.abs((p - pl - U * 0.04) @ U)))
    t.skin(st, lo=pl - 0.24, hi=pl + 0.24, ao=False)
    for i in range(12):
        a = 2 * math.pi * (i + 0.5) / 12
        p = c + R @ V(math.sin(a) * 0.445, 0.0, math.cos(a) * 0.425)
        r = 0.062 if math.cos(a) > 0.2 else 0.08
        t.ball(p, r, CREAM, "head", seg=14)
    eyes(t, b, 0.21, 1.61, 0.475, 0.145, main, deep, "#4a86d8")
    t.ball((0, 1.312, 0.44), (0.15, 0.03, 0.2), TONGUE, "jaw", seg=14)
    for q in S2:
        t.ball((q * 0.085, 1.52, 0.69), (0.026, 0.02, 0.018), deep, "head", seg=8)
        t.ball((q * 0.045, 1.305, 0.695), (0.04, 0.042, 0.022), WHITE, "head", 1, seg=14)  # two milk teeth
    t.ball((0, 1.64, 0.655), (0.036, 0.032, 0.03), CREAM, "head", seg=10)
    return t.build(b)


def fin(s, b, name, at, out, r, sweep, droop, color, tip=0.35, parent="body", k=0.1):
    """a flat flipper from `at` towards the side: out = length, r = (half width, half thickness)"""
    q = 1 if name.endswith("L") else -1
    b[name] = (parent, (q * at[0], at[1], at[2]))
    R = rot(rz=-q * droop) @ rot(ry=q * sweep)
    a = V(q * at[0], at[1], at[2])
    c = a + R @ V(q * out * 0.52, 0, 0)
    s.add(ell(c, (out * 0.56, r[1], r[0]), R), name, k)
    tipc = a + R @ V(q * out * 1.12, 0, 0)
    s.blob(color, ell(tipc, (out * 0.62, 0.3, r[0] * 1.5), R), 0.02)


def plesio():
    """dreamy and graceful: a long swan's neck, four broad flippers"""
    main, deep, dots, acc, belly = "#58d3d6", "#23809f", "#38b2c4", "#2b93bd", "#e4fbf4"
    t, s = Toy("plesio"), Skin(main, k=0.18, vox=0.02)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.4, -0.15))}
    s.add(ell((0, 0.42, -0.2), (0.48, 0.36, 0.66)), "body")
    neck = [(0, 0.55, 0.24), (0, 0.84, 0.5), (0, 1.15, 0.58), (0, 1.45, 0.56)]
    chain(b, s, neck, [0.26, 0.205, 0.175, 0.165], "body", "neck", 0.24)
    b["head"] = ("neck3", (0, 1.45, 0.56))
    s.add(ell((0, 1.72, 0.62), (0.38, 0.33, 0.37)), "head", 0.16)
    s.add(ell((0, 1.59, 0.94), (0.25, 0.175, 0.25)), "head", 0.16)
    chain(b, s, [(0, 0.42, -0.7), (0, 0.36, -1.02), (0, 0.34, -1.3), (0, 0.38, -1.56)], [0.25, 0.16, 0.1, 0.045], "body")
    for n in "LR":
        fin(s, b, "finF" + n, (0.36, 0.3, 0.12), 0.66, (0.185, 0.062), 28, 16, acc)
        fin(s, b, "finB" + n, (0.34, 0.28, -0.55), 0.54, (0.155, 0.056), 38, 14, acc)
    mouth(s, b, 1.2, 0.7, 1.5, 0.15, 0.034)
    s.cut(lambda p: p[:, 1] - 0.02, 0.04)
    s.paint(deep, lambda p: 0.3 * step(0.5, 0.85, p[:, 1]) * step(0.2, -0.1, p[:, 2]))
    s.blob(belly, ell((0, 0.2, -0.1), (0.38, 0.24, 0.66)), 0.03)
    s.blob(belly, cap((0, 0.42, 0.52), (0, 0.86, 0.72), 0.17, 0.15), 0.03)
    s.blob(belly, cap((0, 0.86, 0.72), (0, 1.4, 0.75), 0.15, 0.13), 0.03)
    bands(s, "#a9ecdf", lambda p: np.minimum(cap((0, 0.42, 0.52), (0, 0.86, 0.72), 0.17, 0.15)(p), cap((0, 0.86, 0.72), (0, 1.4, 0.75), 0.15, 0.13)(p)), 6.5)
    chin(s, belly, 1.2, 0.7, 1.5, 0.15, 1.38)
    spots(s, dots, [(0.3, 0.72, -0.2, 0.085), (0.2, 0.76, -0.45, 0.07), (0.42, 0.56, -0.38, 0.065), (0.36, 0.66, 0.02, 0.055), (0.15, 0.95, 0.42, 0.055), (0.16, 1.22, 0.45, 0.045), (0.14, 0.52, -0.98, 0.05), (0.1, 0.78, -0.12, 0.05)])
    cheeks(s, 0.325, 1.6, 0.86, 0.105)
    t.skin(s)
    eyes(t, b, 0.185, 1.83, 0.9, 0.14, main, deep, "#6a5bd0")
    t.ball((0, 1.505, 0.97), (0.13, 0.026, 0.16), TONGUE, "jaw", seg=12)
    for q in S2:
        t.ball((q * 0.07, 1.665, 1.165), (0.021, 0.017, 0.015), deep, "head", seg=8)
    # a little row of bumps along the back
    for y, z, r, n in ((0.79, 0.06, .07, "body"), (0.8, -0.14, .085, "body"), (0.79, -0.35, .085, "body"), (0.735, -0.55, .075, "body"), (0.63, -0.75, .062, "tail1")):
        t.ball((0, y, z), (r * 0.7, r, r), acc, n, seg=14)
    return t.build(b)


def ichthyo():
    """a playful jumper: a dolphin with a long grin, sunny fins and very big eyes"""
    main, deep, dots, sun, pale, belly = "#5b98f2", "#2f63bd", "#4682e0", "#ffd04a", "#ffe48f", "#eef6ff"
    t, s = Toy("ichthyo"), Skin(main, k=0.2, vox=0.019)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.5, -0.1)), "head": ("body", (0, 0.52, 0.3))}
    s.add(ell((0, 0.52, -0.1), (0.45, 0.46, 0.62)), "body")
    s.add(ell((0, 0.58, 0.42), (0.44, 0.41, 0.42)), "head")
    s.add(cap((0, 0.47, 0.78), (0, 0.46, 1.12), 0.19, 0.125), "head", 0.14)
    chain(b, s, [(0, 0.5, -0.6), (0, 0.5, -0.94), (0, 0.53, -1.24), (0, 0.58, -1.5)], [0.29, 0.185, 0.115, 0.075], "body")
    for n in "LR":
        fin(s, b, "finF" + n, (0.33, 0.34, 0.08), 0.52, (0.15, 0.055), 34, 24, sun)
    mouth(s, b, 1.26, 0.48, 0.435, 0.15, 0.036)
    # white below with a wavy edge
    edge = lambda p: 0.36 + 0.2 * step(0.05, 0.5, p[:, 2]) - 0.15 * step(0.45, 0.9, p[:, 2]) + 0.035 * np.sin(p[:, 2] * 9) + 0.1 * step(-0.3, -1.3, p[:, 2])
    s.paint(deep, lambda p: 0.34 * step(0.6, 0.95, p[:, 1]))
    s.paint(belly, lambda p: (1 - step(-0.012, 0.012, p[:, 1] - edge(p))) * step(-1.35, -1.25, p[:, 2]) * step(0.8, 0.62, p[:, 2]))
    chin(s, belly, 1.26, 0.48, 0.435, 0.15, 0.0)
    for n in "LR":  # the flippers keep their own colours
        q = 1 if n == "L" else -1
        a = V(q * 0.33, 0.34, 0.08)
        R = rot(rz=-q * 24) @ rot(ry=q * 34)
        s.blob(main, ell(a + R @ V(q * .3, 0, 0), (0.3, 0.075, 0.17), R), 0.015)
        s.blob(sun, ell(a + R @ V(q * 0.52 * 1.12, 0, 0), (0.33, 0.3, 0.225), R), 0.02)
    spots(s, dots, [(0.32, 0.74, -0.3, 0.075), (0.38, 0.62, -0.5, 0.055), (0.2, 0.84, -0.42, 0.055), (0.24, 0.62, -0.84, 0.05), (0.36, 0.74, 0.0, 0.055), (0.16, 0.92, 0.12, 0.05)])
    cheeks(s, 0.385, 0.53, 0.7, 0.115)
    t.skin(s)
    # dorsal fin and tail: soft yellow sickles
    def sickle(ring, bone, near):
        ring = np.array(ring)
        for _ in range(2):  # cut the corners twice: a soft outline
            nx = np.roll(ring, -1, 0)
            ring = np.stack([ring * .75 + nx * .25, ring * .25 + nx * .75], 1).reshape(-1, 2)
        k = Skin(sun, k=0.02, vox=0.02)
        f = poly(ring, "x", 0, 0.05, 0.045)
        k.add(lambda p: f(p) - 0.012, bone)
        k.paint(pale, lambda p: 0.85 * step(near[1] * 0.45, near[1] * 0.45 + 0.3, np.linalg.norm(p - V(*near[0]), axis=1)))
        lo, hi = np.min(ring, 0), np.max(ring, 0)
        t.skin(k, lo=(-0.08, lo[1] - .03, lo[0] - .03), hi=(0.08, hi[1] + .03, hi[0] + .03), ao=False)
    sickle([(0.24, 0.85), (0.14, 1.06), (-0.02, 1.23), (-0.2, 1.34), (-0.29, 1.33), (-0.3, 1.25), (-0.25, 1.13), (-0.23, 1.0), (-0.28, 0.82)], "body", ((0, 1.02, -0.08), 0.42))
    b["tailfin"] = ("tail3", (0, 0.58, -1.5))
    sickle([(-1.4, 0.52), (-1.4, 0.65), (-1.5, 0.82), (-1.66, 0.98), (-1.82, 1.06), (-1.9, 1.02), (-1.88, 0.92), (-1.77, 0.76), (-1.72, 0.6), (-1.75, 0.46), (-1.83, 0.32), (-1.84, 0.23), (-1.77, 0.19), (-1.64, 0.25), (-1.49, 0.38)], "tailfin", ((0, 0.62, -1.64), 0.56))
    eyes(t, b, 0.235, 0.735, 0.715, 0.175, main, deep, "#2a9d8f", yaw=14)
    t.ball((0, 0.442, 0.9), (0.09, 0.024, 0.24), TONGUE, "jaw", seg=12)
    for q in S2:
        t.ball((q * 0.055, 0.585, 1.13), (0.018, 0.013, 0.015), deep, "head", seg=8)
    return t.build(b)


def turtle():
    """slow and kind, with a starfish friend riding on the patterned shell"""
    main, deep, dots, shell, plate, rim, belly = "#93d47c", "#4f9a4f", "#74bd62", "#c98a4f", "#e9bf82", "#9a6233", "#fbf5cf"
    t, s = Toy("turtle"), Skin(main, k=0.12, vox=0.02)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.4, -0.15)), "head": ("body", (0, 0.5, 0.42))}
    s.add(ell((0, 0.32, -0.16), (0.52, 0.24, 0.62)), "body")
    s.add(cap((0, 0.42, 0.3), (0, 0.56, 0.56), 0.2, 0.18), "head", 0.1)
    s.add(ell((0, 0.74, 0.72), (0.41, 0.37, 0.39)), "head", 0.14)
    s.add(ell((0, 0.61, 1.0), (0.28, 0.2, 0.22)), "head", 0.16)
    chain(b, s, [(0, 0.3, -0.72), (0, 0.24, -0.95), (0, 0.24, -1.12)], [0.13, 0.085, 0.04], "body")
    for n in "LR":
        fin(s, b, "finF" + n, (0.42, 0.3, 0.2), 0.76, (0.19, 0.06), 30, 15, dots)
        fin(s, b, "finB" + n, (0.36, 0.26, -0.6), 0.42, (0.15, 0.056), 46, 12, dots)
    mouth(s, b, 1.23, 0.74, 0.545, 0.14, 0.034)
    s.cut(lambda p: p[:, 1] - 0.02, 0.04)
    s.blob(belly, ell((0, 0.14, -0.1), (0.46, 0.2, 0.62)), 0.03)
    chin(s, belly, 1.23, 0.74, 0.545, 0.14, 0.36)
    # scales on the flippers and the top of the head
    spots(s, deep, [(0.68, 0.24, 0.08, 0.042), (0.82, 0.2, -0.04, 0.038), (0.78, 0.2, 0.1, 0.03), (0.94, 0.16, -0.1, 0.03), (0.56, 0.27, 0.18, 0.035)], 0.012)
    spots(s, dots, [(0.1, 1.1, 0.66, 0.06), (0.0, 1.1, 0.52, 0.06), (0.2, 1.04, 0.5, 0.05), (0.14, 1.0, 0.38, 0.05)], 0.014)
    cheeks(s, 0.355, 0.64, 0.95, 0.115)
    t.skin(s)
    # the shell: a dome with a thick rim, plates parted by grooves
    sh = Skin(shell, k=0.08, vox=0.021)
    dome = ell((0, 0.4, -0.2), (0.62, 0.56, 0.7))
    P = np.array([(0, 0.1), (0, -0.2), (0, -0.5), (0.33, -0.04), (0.33, -0.36), (-0.33, -0.04), (-0.33, -0.36), (0.3, 0.3), (-0.3, 0.3), (0.3, -0.7), (-0.3, -0.7), (0, 0.44), (0, -0.84),
                  (0.62, 0.12), (-0.62, 0.12), (0.64, -0.2), (-0.64, -0.2), (0.62, -0.52), (-0.62, -0.52)], dtype=F)
    def edge2(p):  # how far to the border between the two nearest plates, measured along the dome from above
        r = V(0.62, 0.56, 0.7)
        u = (p - V(0, 0.4, -0.2)) / r
        k = 1 + 0.55 * np.clip(1 - u[:, 1], 0, 1) ** 2
        q = np.stack([u[:, 0] * k * r[0] * .92, u[:, 2] * k * r[2] * .92 - 0.2], 1)
        d = np.sort(np.linalg.norm(q[:, None] - P[None], axis=2), 1)
        return d[:, 1] - d[:, 0]
    sh.add(lambda p: smax(dome(p) + 0.03 * (1 - step(0.0, 0.07, edge2(p))), 0.33 - p[:, 1], 0.05), "body")
    sh.add(lambda p: np.hypot((np.hypot(p[:, 0] / 0.63, (p[:, 2] + 0.2) / 0.71) - 1) * 0.66, (p[:, 1] - 0.36) / 0.8) - 0.072, "body", 0.03)
    sh.paint(plate, lambda p: step(0.05, 0.09, edge2(p)) * step(0.41, 0.45, p[:, 1]))
    sh.paint(shell, lambda p: step(0.17, 0.2, edge2(p)) * step(0.41, 0.45, p[:, 1]))
    sh.paint(rim, lambda p: 1 - step(0.4, 0.425, p[:, 1]))
    t.skin(sh, lo=(-0.8, 0.2, -1.05), hi=(0.8, 1.05, 0.65))
    eyes(t, b, 0.21, 0.86, 0.995, 0.15, main, deep, "#9a6a34")
    t.ball((0, 0.55, 1.01), (0.13, 0.027, 0.15), TONGUE, "jaw", seg=12)
    for q in S2:
        t.ball((q * 0.07, 0.69, 1.2), (0.021, 0.017, 0.015), deep, "head", seg=8)
    # the starfish, holding on at the side of the shell
    n = V(-0.62, 0.62, 0.2); n = n / np.linalg.norm(n)
    r = V(0.62, 0.56, 0.7)
    c = V(0, 0.4, -0.2) + n / np.linalg.norm(n / r) + n * 0.005
    nn = (c - V(0, 0.4, -0.2)) / (r * r); nn = nn / np.linalg.norm(nn)
    u = np.cross(nn, V(0, 0, 1)); u = u / np.linalg.norm(u); w = np.cross(nn, u)
    st = Skin("#ff7a6b", k=0.05, vox=0.014)
    arm = [c + (u * math.sin(a) + w * math.cos(a)) * 0.15 - nn * 0.018 for a in np.linspace(0, 2 * math.pi, 6)[:5] + 0.3]
    for a in arm:
        st.add(cap(c + nn * 0.02, a, 0.06, 0.034), "body")
    for a in arm:
        for k in (0.45, 0.8):
            st.blob("#ffc2a8", ell(c + (a - c) * k + nn * 0.05, 0.022), 0.008)
    t.skin(st, lo=c - 0.26, hi=c + 0.26, ao=False)
    f = V(0, 0, 1) * 0.6 + V(0, 1, 0) * 0.1
    f = f - nn * float(f @ nn); f = f / np.linalg.norm(f); g = np.cross(f, nn)
    for q in S2:
        t.ball(c + nn * 0.075 + g * q * 0.026, 0.0145, DARK, "body", 1, seg=8)
    return t.build(b)


CAST = {"raptor": raptor, "para": para, "spino": spino, "pachy": pachy, "plesio": plesio, "ichthyo": ichthyo, "turtle": turtle}
