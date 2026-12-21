"""The cast, with the colours of the 2D book "Väikese Rexi päev"."""
from kit import *

CREAM, DARK, WHITE, MOUTH, TONGUE = "#fff3d6", "#2b1d3a", "#ffffff", "#a3184a", "#ff7d95"
S2 = (-1, 1)
LR = {-1: "R", 1: "L"}


def eyes(t, bones, x, y, z, r, lid, brow, iris, yaw=10, head="head"):
    for s in S2:
        n, c = LR[s], (s * x, y, z)
        R = rot(ry=s * yaw)
        at = lambda dx, dy, dz: tuple(V(*c) + R @ V(dx * r, dy * r, dz * r))
        bones["eye" + n] = (head, c)
        bones["lid" + n] = (head, c)
        t.ball(c, r, WHITE, "eye" + n, 1, seg=24)
        t.ball(at(-s * 0.06, -0.02, 0.79), (r * 0.72, r * 0.77, r * 0.24), iris, "eye" + n, 1, R, seg=24)
        t.ball(at(-s * 0.06, 0.01, 0.945), (r * 0.59, r * 0.64, r * 0.11), DARK, "eye" + n, 1, R, seg=22)
        t.ball(at(0.2, 0.26, 1.0), (r * 0.2, r * 0.22, r * 0.08), WHITE, "eye" + n, 2, R, seg=12)
        t.ball(at(-0.22, -0.28, 1.0), (r * 0.09, r * 0.09, r * 0.06), WHITE, "eye" + n, 2, R, seg=8)
        t.dome(c, r * 1.12, lid, "lid" + n, axis_deg=150, span=98)
        # the lash line of a closed eye: hidden (scaled to nothing) while the eye is open
        bones["lash" + n] = ("lid" + n, c)
        T = rot(rx=-140)  # where the closed line sits, turned back with the open lid
        arc = [V(math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)) * r * 1.13 for a in np.linspace(-0.95, 0.95, 11) for e in [-0.42 + 0.3 * (a / 0.95) ** 2]]
        t.tube([V(*c) + T @ q for q in arc], r * 0.055, DARK, "lash" + n, seg=6)
        # eyebrows: they do most of the acting (worried, surprised, proud)
        up = at(0, 1.06, 0.6)
        bones["brow" + n] = (head, up)
        t.tube([at(k * 0.52, 1.05 + 0.13 * (1 - k * k), 0.62 - 0.1 * k * k) for k in np.linspace(-1, 1, 9)], r * 0.095, brow, "brow" + n, seg=12)


def mouth(s, bones, zf, zh, y0, rise, gap, head="head", color=MOUTH):
    """cuts a smiling mouth right through the snout; what is below it follows the jaw bone"""
    def mid(z):
        return y0 + rise * np.clip((zf - z) / (zf - zh), 0, 2) ** 2
    def f(p):
        t = np.clip((p[:, 2] - zh) / (zf - zh), 0, 1.3)
        return np.maximum(np.abs(p[:, 1] - mid(p[:, 2])) - gap * t ** 0.55, zh - p[:, 2]) * 0.85
    s.cut(f, 0.03, color)
    bones["jaw"] = (head, (0, float(mid(np.float32(zh))), zh))
    s.wfix.append(("jaw", lambda p: (p[:, 1] < mid(p[:, 2])) * step(zh, zh + 0.2, p[:, 2]), head))


def nails(t, c, bone, r=0.045, w=0.09, n=3, color=CREAM):
    for i in range(n):
        k = i - (n - 1) / 2
        t.ball((c[0] + k * w, c[1], c[2] - abs(k) * 0.035), (r, r * 0.85, r), color, bone, 0, seg=10)


def cheeks(s, x, y, z, r, color="#ff8fa8"):
    for q in S2:
        s.paint(color, lambda p, q=q: 0.72 * (1 - step(r * 0.35, r, np.linalg.norm(p - V(q * x, y, z), axis=1))))


def spots(s, color, lst, soft=0.018):
    for x, y, z, r in lst:
        for q in S2:
            s.blob(color, ell((q * x, y, z), r), soft)


def bands(s, color, f, n=7.2, k=0.75):
    """soft stripes across the belly (f: the same shape the belly was painted with)"""
    s.paint(color, lambda p: k * (1 - step(-0.05, -0.01, f(p))) * (0.5 + 0.5 * np.cos(p[:, 1] * n * 2 * math.pi)) ** 5)


def floor(s):
    s.cut(lambda p: p[:, 1], 0.04)


def rex():
    main, dark, belly = "#6fcb5c", "#3f9a3f", "#fff0b0"
    t, s = Toy("rex"), Skin(main, k=0.16, vox=0.022)
    b = {"root": (None, (0, 0, 0)), "hips": ("root", (0, 0.62, 0)), "spine": ("hips", (0, 0.92, 0)), "head": ("spine", (0, 1.36, 0.04))}
    s.add(ell((0, 0.78, 0), (0.44, 0.46, 0.42)), "hips")
    s.add(ell((0, 1.12, 0.03), (0.35, 0.36, 0.34)), "spine")
    s.add(ell((0, 1.72, 0.1), (0.49, 0.43, 0.46)), "head")
    s.add(ell((0, 1.56, 0.5), (0.37, 0.27, 0.36)), "head", 0.2)
    tail = [(0, 0.66, -0.22), (0, 0.44, -0.62), (0, 0.33, -1.0), (0, 0.42, -1.4)]
    for i, (r0, r1) in enumerate([(0.32, 0.22), (0.22, 0.13), (0.13, 0.05)]):
        n = f"tail{i + 1}"
        b[n] = ("hips" if i == 0 else f"tail{i}", tail[i])
        s.add(cap(tail[i], tail[i + 1], r0, r1), n, 0.2 if i == 0 else 0.05)
    for q in S2:
        n = LR[q]
        b["leg" + n] = ("root", (q * 0.29, 0.56, 0.0))
        b["shin" + n] = ("leg" + n, (q * 0.3, 0.3, 0.02))
        s.add(ell((q * 0.3, 0.48, 0.02), (0.21, 0.29, 0.26)), "leg" + n, 0.1)
        s.add(cap((q * 0.31, 0.3, 0.02), (q * 0.31, 0.12, 0.0), 0.15, 0.14), "shin" + n, 0.08)
        s.add(ell((q * 0.32, 0.08, 0.12), (0.18, 0.12, 0.27)), "shin" + n, 0.08)
        nails(t, (q * 0.32, 0.07, 0.37), "shin" + n)
        b["arm" + n] = ("spine", (q * 0.32, 1.14, 0.18))
        b["hand" + n] = ("arm" + n, (q * 0.42, 1.0, 0.34))
        s.add(cap((q * 0.31, 1.14, 0.17), (q * 0.42, 1.0, 0.34), 0.095, 0.08), "arm" + n, 0.06)
        s.add(cap((q * 0.42, 1.0, 0.34), (q * 0.4, 0.98, 0.46), 0.08, 0.085), "hand" + n, 0.04)
        for k in S2:
            t.ball((q * 0.4 + k * 0.042, 0.965, 0.545), 0.032, CREAM, "hand" + n, seg=8)
        t.ball((q * 0.11, 1.68, 0.8), (0.03, 0.022, 0.02), dark, "head", seg=8)
    mouth(s, b, 0.88, 0.22, 1.42, 0.17, 0.035)
    floor(s)
    s.paint(dark, lambda p: 0.42 * step(0.02, -0.42, p[:, 2]))  # the back is a little darker
    tum = ell((0, 0.9, 0.34), (0.33, 0.5, 0.3))
    s.blob(belly, tum, 0.03)
    bands(s, "#f0c978", tum)
    for q in S2:  # the arms stay green where they touch the tummy
        s.blob(main, cap((q * 0.35, 1.1, 0.2), (q * 0.42, 1.0, 0.34), 0.105, 0.1), 0.02)
        s.blob(main, cap((q * 0.42, 1.0, 0.34), (q * 0.4, 0.98, 0.46), 0.1), 0.02)
    s.paint(belly, lambda p: (p[:, 1] < 1.43 + 0.17 * np.clip((0.88 - p[:, 2]) / 0.66, 0, 2) ** 2) * step(0.3, 0.36, p[:, 2]) * step(1.2, 1.24, p[:, 1]))
    spots(s, "#55b148", [(0.4, 0.95, -0.2, 0.09), (0.36, 0.72, -0.36, 0.07), (0.44, 1.78, -0.2, 0.09), (0.36, 1.98, -0.12, 0.06), (0.47, 0.5, -0.02, 0.07), (0.3, 1.22, -0.2, 0.06), (0.2, 0.52, -0.62, 0.06)])
    cheeks(s, 0.42, 1.58, 0.42, 0.13)
    t.skin(s)
    eyes(t, b, 0.225, 1.9, 0.455, 0.165, main, dark, "#c9822b")
    t.ball((0, 1.42, 0.5), (0.17, 0.035, 0.24), TONGUE, "jaw", seg=14)
    for q in S2:
        for i, z in enumerate((0.72, 0.6, 0.48)):  # little round teeth
            x = 0.315 * math.sqrt(max(0, 1 - ((z - 0.5) / 0.36) ** 2)) + 0.005
            t.ball((q * x, 1.42 + 0.17 * ((0.88 - z) / 0.66) ** 2 + 0.02, z), (0.03, 0.045, 0.03), WHITE, "head", 1, seg=14)
        # two front teeth on their own bones (toothL, toothR): they wobble, fall out and grow; behind them is pink gum
        b["tooth" + LR[q]] = ("head", (q * 0.066, 1.468, 0.795))
        t.shape(smin_f(ell((q * 0.066, 1.438, 0.8), (0.054, 0.05, 0.036)), ell((q * 0.068, 1.408, 0.8), (0.042, 0.043, 0.032)), 0.03), WHITE, "tooth" + LR[q], vox=0.009, gloss=1, near=((q * 0.066, 1.42, 0.8), 0.12))
        t.ball((q * 0.066, 1.466, 0.785), (0.06, 0.024, 0.04), "#ff7f9b", "head", 1, seg=14)
    # a row of soft plates from the head down to the tail
    for y, z, r, a, bn in [(2.14, 0.0, .1, -5, "head"), (2.03, -0.24, .115, -40, "head"), (1.78, -0.38, .115, -75, "head"), (1.33, -0.32, .1, -70, "spine"), (1.1, -0.36, .11, -65, "spine"),
                           (0.9, -0.46, .11, -45, "hips"), (0.7, -0.64, .1, -35, "tail1"), (0.56, -0.86, .085, -20, "tail2"), (0.48, -1.08, .07, -5, "tail3")]:
        R = rot(rx=a)
        up = R @ V(0, 1, 0)
        c = V(0, y, z)
        t.shape(cap(c - up * 0.03, c + up * r * 1.15, r, r * 0.25), dark, bn, vox=0.018, near=(c, 0.42))
    return t.build(b)


def quad(b, s, t, xs, zf, zb, h, r, foot, main_foot=None):
    """four legs; feet painted in the darker colour"""
    for q in S2:
        for k, z in (("F", zf), ("B", zb)):
            n = "leg" + k + LR[q]
            b[n] = ("root", (q * xs, h, z))
            s.add(cap((q * xs, h, z), (q * xs, r * 0.8, z + 0.02), r * 1.05, r), n, 0.1)
            s.add(ell((q * xs, r * 0.45, z + 0.06), (r * 1.12, r * 0.62, r * 1.3)), n, 0.06)
            nails(t, (q * xs, r * 0.38, z + 0.06 + r * 1.22), n, r * 0.27, r * 0.6)


def chain(b, s, pts, rs, parent, name="tail", k=0.18):
    for i in range(len(pts) - 1):
        n = f"{name}{i + 1}"
        b[n] = (parent if i == 0 else f"{name}{i}", pts[i])
        s.add(cap(pts[i], pts[i + 1], rs[i], rs[i + 1]), n, k if i == 0 else 0.05)


def tipi():
    main, dark, belly = "#6fbdf0", "#3f8fc9", "#dcf1ff"
    t, s = Toy("tipi"), Skin(main, k=0.16, vox=0.026)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.68, -0.1)), "head": ("body", (0, 0.95, 0.42))}
    s.add(ell((0, 0.72, -0.12), (0.5, 0.45, 0.62)), "body")
    s.add(ell((0, 1.0, 0.68), (0.42, 0.38, 0.42)), "head")
    s.add(ell((0, 0.84, 1.0), (0.29, 0.24, 0.28)), "head", 0.2)
    s.add(ell((0, 0.84, 1.26), (0.13, 0.13, 0.12)), "head", 0.1)
    quad(b, s, t, 0.31, 0.26, -0.46, 0.45, 0.17, dark)
    chain(b, s, [(0, 0.7, -0.6), (0, 0.5, -0.95), (0, 0.4, -1.25), (0, 0.44, -1.5)], [0.26, 0.17, 0.1, 0.04], "body")
    mouth(s, b, 1.34, 0.74, 0.74, 0.14, 0.028)
    floor(s)
    s.blob(belly, ell((0, 0.42, -0.08), (0.36, 0.3, 0.56)), 0.03)
    s.blob(dark, ell((0, 0.85, 1.3), (0.2, 0.2, 0.13)), 0.02)
    for q in S2:
        for z in (0.26, -0.46):
            s.paint(dark, lambda p, q=q, z=z: (1 - step(0.13, 0.17, p[:, 1])) * (np.abs(p[:, 0]) > 0.05))
    spots(s, "#4ba3df", [(0.42, 0.95, -0.2, 0.09), (0.36, 1.05, -0.42, 0.07), (0.48, 0.78, -0.42, 0.07), (0.44, 0.92, 0.1, 0.06), (0.2, 1.15, -0.1, 0.07)])
    cheeks(s, 0.38, 0.88, 0.92, 0.12)
    t.skin(s)
    R = rot(rx=-18)
    fr = Skin("#ff9fc8", k=0.05, vox=0.024)
    fr.add(ell((0, 1.26, 0.42), (0.68, 0.62, 0.085), R), "head")
    n = 11
    for i in range(n):
        a = math.radians(-22 + 224 * i / (n - 1))
        c = V(0, 1.26, 0.42) + R @ V(math.cos(a) * 0.66, math.sin(a) * 0.6, 0)
        t.ball(c, 0.082, CREAM, "head", R=R, seg=14)
    fr.blob("#ffc4de", ell((0, 1.26, 0.5), (0.52, 0.47, 0.2), R), 0.02)
    for i in range(5):
        a = math.radians(18 + 144 * i / 4)
        c = V(0, 1.26, 0.46) + R @ V(math.cos(a) * 0.55, math.sin(a) * 0.49, 0)
        fr.blob("#ff7fb4", ell(c, 0.05), 0.012)
    t.skin(fr)
    eyes(t, b, 0.215, 1.12, 0.96, 0.135, main, dark, "#3a6fd8")
    for q in S2:
        t.shape(cap((q * 0.2, 1.3, 0.8), (q * 0.3, 1.72, 1.06), 0.085, 0.018), CREAM, "head", vox=0.016, near=((q * 0.25, 1.5, 0.92), 0.36))
        t.ball((q * 0.075, 0.98, 1.24), (0.022, 0.018, 0.015), dark, "head", seg=8)
    t.shape(cap((0, 1.02, 1.14), (0, 1.2, 1.24), 0.065, 0.018), CREAM, "head", vox=0.014, near=((0, 1.1, 1.18), 0.22))
    t.ball((0, 0.735, 1.0), (0.13, 0.03, 0.2), TONGUE, "jaw", seg=12)
    return t.build(b)


def stella():
    main, dark, belly = "#b295f0", "#7d5cc4", "#efe6ff"
    t, s = Toy("stella"), Skin(main, k=0.18, vox=0.026)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.75, -0.1)), "neck": ("body", (0, 0.8, 0.38)), "head": ("neck", (0, 0.92, 0.68))}
    s.add(ell((0, 0.78, -0.14), (0.45, 0.48, 0.62)), "body")
    s.add(cap((0, 0.8, 0.34), (0, 0.95, 0.7), 0.27, 0.22), "neck")
    s.add(ell((0, 1.04, 0.84), (0.37, 0.34, 0.36)), "head")
    s.add(ell((0, 0.92, 1.14), (0.25, 0.2, 0.25)), "head", 0.16)
    quad(b, s, t, 0.29, 0.22, -0.46, 0.48, 0.165, dark)
    chain(b, s, [(0, 0.78, -0.6), (0, 0.66, -0.98), (0, 0.58, -1.32), (0, 0.62, -1.62)], [0.28, 0.18, 0.11, 0.05], "body")
    mouth(s, b, 1.39, 0.86, 0.83, 0.13, 0.026)
    floor(s)
    s.blob(belly, ell((0, 0.42, -0.1), (0.34, 0.3, 0.56)), 0.03)
    s.paint(dark, lambda p: (1 - step(0.13, 0.17, p[:, 1])))
    spots(s, "#9b7ae0", [(0.4, 0.95, -0.1, 0.085), (0.4, 0.8, -0.42, 0.07), (0.32, 1.1, -0.34, 0.06), (0.4, 0.86, 0.16, 0.06), (0.17, 0.78, -0.92, 0.05)])
    cheeks(s, 0.34, 0.94, 1.04, 0.11)
    t.skin(s)
    eyes(t, b, 0.2, 1.15, 1.06, 0.13, main, dark, "#8a49d6")
    for q in S2:
        t.ball((q * 0.075, 1.0, 1.36), (0.02, 0.017, 0.015), dark, "head", seg=8)
    t.ball((0, 0.825, 1.12), (0.11, 0.028, 0.18), TONGUE, "jaw", seg=12)
    plates = [(1.08, 0.42, .15, 28, "neck"), (1.2, 0.2, .22, 14, "body"), (1.27, -0.04, .28, 4, "body"), (1.26, -0.3, .28, -10, "body"), (1.15, -0.54, .24, -26, "body"),
              (0.98, -0.78, .19, -24, "tail1"), (0.82, -1.02, .14, -18, "tail2")]
    for i, (y, z, h, a, bn) in enumerate(plates):
        x = 0.07 if i % 2 else -0.07
        A = math.radians(-a)
        def pt(u, v):  # u along the back, v up
            return (z + u * math.cos(A) - v * math.sin(A), y + u * math.sin(A) + v * math.cos(A))
        w = h * 0.55
        ring = [pt(-w * .7, -.08), pt(-w, h * .35), pt(-w * .45, h * .95), pt(0, h * 1.25), pt(w * .45, h * .95), pt(w, h * .35), pt(w * .7, -.08)]
        t.shape(poly(ring, "x", x, 0.045, 0.04), "#ff86b8" if i % 2 else "#ffb0d0", bn, vox=0.018, near=((x, y + h * .5, z), h * 1.1 + .16))
    for z, y, bn in [(-1.36, 0.62, "tail3"), (-1.52, 0.64, "tail3")]:
        for q in S2:
            t.shape(cap((q * 0.04, y, z), (q * 0.25, y + 0.14, z - 0.1), 0.05, 0.014), CREAM, bn, vox=0.013, near=((q * .14, y + .07, z - .05), 0.22))
    return t.build(b)


def anki():
    main, dark, belly = "#ffae55", "#d9822b", "#ffe6c4"
    t, s = Toy("anki"), Skin(main, k=0.16, vox=0.026)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.5, -0.1)), "head": ("body", (0, 0.66, 0.48))}
    s.add(ell((0, 0.52, -0.14), (0.6, 0.38, 0.7)), "body")
    s.add(ell((0, 0.74, 0.72), (0.41, 0.35, 0.37)), "head")
    s.add(ell((0, 0.61, 1.0), (0.3, 0.22, 0.26)), "head", 0.18)
    quad(b, s, t, 0.38, 0.28, -0.5, 0.32, 0.16, dark)
    chain(b, s, [(0, 0.5, -0.7), (0, 0.42, -1.05), (0, 0.42, -1.4), (0, 0.46, -1.62)], [0.24, 0.14, 0.1, 0.09], "body")
    mouth(s, b, 1.26, 0.72, 0.52, 0.13, 0.026)
    floor(s)
    s.paint("#dd8a35", lambda p: step(0.56, 0.6, p[:, 1]) * (1 - step(0.36, 0.42, p[:, 2])) * step(-1.0, -0.9, p[:, 2]))
    s.blob(belly, ell((0, 0.26, -0.1), (0.44, 0.24, 0.62)), 0.03)
    s.paint("#dd8a35", lambda p: step(0.95, 1.0, p[:, 1] + 0.25 * (0.72 - p[:, 2])) * step(0.4, 0.5, p[:, 2]))
    cheeks(s, 0.37, 0.64, 0.94, 0.12)
    t.skin(s)
    f = s.d
    for row, z in enumerate((0.24, -0.06, -0.36, -0.64)):  # knobs on the shell
        for x in ((-0.34, 0, 0.34) if row % 2 == 0 else (-0.42, -0.16, 0.16, 0.42)):
            ys = np.linspace(1.1, 0.5, 200, dtype=F)
            col = f(np.stack([np.full(200, x, dtype=F), ys, np.full(200, z, dtype=F)], 1))
            y = float(ys[np.argmax(col < 0)])
            t.ball((x, y - 0.01, z), (0.095, 0.085, 0.095), "#ffd9a0", "body", seg=14)
    for q in S2:
        for z in (0.22, -0.08, -0.38, -0.66):
            x = 0.6 * math.sqrt(max(0, 1 - ((z + 0.14) / 0.7) ** 2)) - 0.03
            t.shape(cap((q * x, 0.52, z), (q * (x + 0.17), 0.49, z - 0.03), 0.07, 0.016), CREAM, "body", vox=0.016, near=((q * (x + .06), .5, z), 0.22))
        t.shape(cap((q * 0.33, 0.95, 0.62), (q * 0.47, 1.08, 0.52), 0.07, 0.02), "#ffd9a0", "head", vox=0.016, near=((q * .4, 1.0, .57), 0.22))
        t.ball((q * 0.08, 0.69, 1.24), (0.022, 0.018, 0.015), dark, "head", seg=8)
    club = Skin("#b8641c", k=0.08, vox=0.024)
    for x, r in ((-0.13, 0.17), (0.13, 0.17), (0, 0.18)):
        club.add(ell((x, 0.47, -1.72 - (0.06 if x == 0 else 0)), (r, 0.15, 0.18)), "tail3")
    club.blob("#ffd9a0", ell((0, 0.6, -1.74), (0.09, 0.05, 0.08)), 0.012)
    t.skin(club)
    eyes(t, b, 0.21, 0.85, 0.96, 0.13, main, dark, "#a5632a")
    t.ball((0, 0.515, 0.98), (0.13, 0.028, 0.17), TONGUE, "jaw", seg=12)
    return t.build(b)


def pteri():
    main, dark, wing, belly = "#ff93c1", "#d9608f", "#ffbfdb", "#ffe6f1"
    t, s = Toy("pteri"), Skin(main, k=0.12, vox=0.02)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.5, 0)), "head": ("body", (0, 0.88, 0.02))}
    s.add(ell((0, 0.58, 0), (0.25, 0.33, 0.23)), "body")
    s.add(ell((0, 1.08, 0.05), (0.32, 0.29, 0.3)), "head")
    s.add(cap((0, 1.2, -0.12), (0, 1.52, -0.56), 0.13, 0.045), "head", 0.12)
    s.paint("#ff5f9c", lambda p: step(-0.2, -0.26, p[:, 2]) * step(1.1, 1.15, p[:, 1]))
    s.blob(belly, ell((0, 0.56, 0.2), (0.17, 0.25, 0.14)), 0.02)
    cheeks(s, 0.27, 1.0, 0.2, 0.1, "#ff5f8c")
    t.skin(s)
    # beak
    t.shape(ell((0, 1.05, 0.44), (0.13, 0.075, 0.34)), "#ffcf4d", "head", vox=0.018, near=((0, 1.03, .45), .42))
    t.shape(ell((0, 0.985, 0.4), (0.11, 0.05, 0.27)), "#f5b52e", "jaw", vox=0.016, near=((0, .98, .4), .34))
    t.ball((0, 1.01, 0.4), (0.075, 0.02, 0.2), TONGUE, "jaw", seg=12)
    b["jaw"] = ("head", (0, 1.0, 0.2))
    eyes(t, b, 0.155, 1.17, 0.25, 0.115, main, dark, "#d23f86")
    for q in S2:
        n = LR[q]
        b["wing" + n] = ("body", (q * 0.18, 0.76, -0.02))
        b["tip" + n] = ("wing" + n, (q * 0.78, 0.92, -0.02))
        w = Skin(wing, k=0.03, vox=0.02)
        outline = [(.14, .8), (.46, .9), (.8, .96), (1.2, .92), (1.58, .76), (1.3, .7), (1.08, .58), (.9, .62), (.7, .46), (.52, .52), (.34, .36), (.14, .44)]
        w.add(poly([(q * x, y) for x, y in outline], "z", -0.02, 0.028, 0.026), "wing" + n)
        w.wfix.append(("tip" + n, lambda p: step(0.66, 0.92, np.abs(p[:, 0])), "wing" + n))
        w.blob(main, cap((q * .14, .77, -.02), (q * .8, .93, -.02), .05, .045), 0.012)
        w.blob(main, cap((q * .8, .93, -.02), (q * 1.55, .76, -.02), .045, .02), 0.012)
        t.skin(w, lo=(min(q * .1, q * 1.65), .3, -.1), hi=(max(q * .1, q * 1.65), 1.05, .06), ao=False)
        for a, c, r0, r1, bn in [((q * .14, .77, -.02), (q * .8, .93, -.02), .06, .05, "wing"), ((q * .8, .93, -.02), (q * 1.56, .76, -.02), .05, .02, "tip")]:
            m = (V(*a) + V(*c)) / 2
            t.shape(cap(a, c, r0, r1), main, bn + n, vox=0.018, near=(m, .48))
        for k in range(2):
            t.ball((q * (.8 + k * .07), .98 - k * .005, .03), .03, CREAM, "tip" + n, seg=8)
        b["leg" + n] = ("root", (q * 0.11, 0.3, 0.0))
        t.shape(smin_f(cap((q * .11, .32, 0), (q * .12, .06, .02), .06, .045), ell((q * .12, .045, .08), (.075, .045, .13)), .04), dark, "leg" + n, vox=0.016, near=((q * .11, .17, .04), .26))
    return t.build(b)


def smin_f(f, g, k):
    return lambda p: smin(f(p), g(p), k)


def bruuno():
    main, dark, belly = "#ffce5c", "#efa232", "#fff3cc"
    t, s = Toy("bruuno"), Skin(main, k=0.35, vox=0.042, wsoft=0.1)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 1.4, -0.2))}
    s.add(ell((0, 1.5, -0.3), (0.85, 0.8, 1.1)), "body")
    neck = [(0, 1.85, 0.5), (0, 2.45, 0.92), (0, 3.05, 1.16), (0, 3.65, 1.28), (0, 4.1, 1.34)]
    chain(b, s, neck, [0.5, 0.4, 0.34, 0.3, 0.29], "body", "neck", 0.4)
    b["head"] = ("neck4", (0, 4.12, 1.34))
    s.add(ell((0, 4.4, 1.46), (0.52, 0.46, 0.52)), "head", 0.2)
    s.add(ell((0, 4.22, 1.92), (0.4, 0.3, 0.4)), "head", 0.25)
    s.add(ell((0, 4.8, 1.32), (0.17, 0.13, 0.2)), "head", 0.12)
    for q in S2:
        for k, z in (("F", 0.35), ("B", -0.95)):
            n = "leg" + k + LR[q]
            b[n] = ("root", (q * 0.5, 0.95, z))
            s.add(cap((q * 0.5, 0.95, z), (q * 0.5, 0.25, z + 0.02), 0.31, 0.28), n, 0.2)
            nails(t, (q * 0.5, 0.11, z + 0.3), n, 0.085, 0.17)
    chain(b, s, [(0, 1.45, -1.1), (0, 1.0, -1.75), (0, 0.65, -2.4), (0, 0.55, -3.05), (0, 0.7, -3.6)], [0.5, 0.36, 0.24, 0.14, 0.06], "body", k=0.35)
    mouth(s, b, 2.32, 1.55, 4.08, 0.18, 0.04)
    floor(s)
    s.blob(belly, ell((0, 0.95, -0.2), (0.6, 0.5, 1.0)), 0.05)
    for a, c, r in [((0, 1.5, 1.0), (0, 2.3, 1.36), 0.34), ((0, 2.3, 1.36), (0, 3.9, 1.66), 0.27)]:
        s.blob(belly, cap(a, c, r), 0.05)
    spots(s, dark, [(0.72, 1.85, -0.3, 0.16), (0.78, 1.5, -0.75, 0.13), (0.6, 2.05, -0.75, 0.11), (0.7, 1.75, 0.2, 0.12), (0.42, 2.35, 0.6, 0.11), (0.33, 2.95, 1.0, 0.1), (0.3, 3.5, 1.12, 0.09),
                    (0.4, 1.35, -1.6, 0.1), (0.5, 4.5, 1.2, 0.1), (0.38, 4.7, 1.12, 0.07)], 0.04)
    cheeks(s, 0.5, 4.24, 1.78, 0.16)
    t.skin(s, lo=(-1.1, 0, -3.8), hi=(1.1, 5.1, 2.5))
    eyes(t, b, 0.27, 4.56, 1.78, 0.175, main, dark, "#5f9a3c")
    for q in S2:
        t.ball((q * 0.13, 4.36, 2.24), (0.035, 0.028, 0.025), dark, "head", seg=8)
    t.ball((0, 4.07, 1.92), (0.2, 0.04, 0.28), TONGUE, "jaw", seg=12)
    return t.build(b)


def mouse():
    """the little mouse who takes old teeth"""
    main, dark, pink = "#b59c8c", "#8f786b", "#ffb3c1"
    t, s = Toy("mouse"), Skin(main, k=0.06, vox=0.012, wsoft=0.025)
    b = {"root": (None, (0, 0, 0)), "hips": ("root", (0, 0.14, 0)), "spine": ("hips", (0, 0.26, 0)), "head": ("spine", (0, 0.4, 0.02))}
    s.add(ell((0, 0.2, 0), (0.17, 0.17, 0.155)), "hips")
    s.add(ell((0, 0.31, 0.01), (0.125, 0.13, 0.115)), "spine")
    s.add(ell((0, 0.52, 0.05), (0.18, 0.155, 0.17)), "head")
    s.add(ell((0, 0.475, 0.2), (0.095, 0.075, 0.1)), "head", 0.08)
    for q in S2:
        n = LR[q]
        b["leg" + n] = ("root", (q * 0.09, 0.12, 0.02))
        s.add(ell((q * 0.095, 0.1, 0.03), (0.075, 0.09, 0.08)), "leg" + n, 0.04)
        t.ball((q * 0.1, 0.025, 0.09), (0.05, 0.025, 0.085), pink, "leg" + n, seg=12)
        b["arm" + n] = ("spine", (q * 0.115, 0.33, 0.05))
        b["hand" + n] = ("arm" + n, (q * 0.13, 0.27, 0.14))
        s.add(cap((q * 0.115, 0.33, 0.05), (q * 0.13, 0.27, 0.14), 0.036, 0.03), "arm" + n, 0.025)
        t.ball((q * 0.125, 0.262, 0.17), (0.03, 0.026, 0.03), pink, "hand" + n, seg=10)
        t.ball((q * 0.165, 0.685, 0.0), (0.125, 0.13, 0.034), main, "head", R=rot(ry=q * 14, rz=-q * 12), seg=28)
        t.ball((q * 0.167, 0.685, 0.026), (0.088, 0.093, 0.018), pink, "head", R=rot(ry=q * 14, rz=-q * 12), seg=24)
        for k in range(3):
            t.tube([(q * 0.06, 0.475 + (k - 1) * .012, 0.25), (q * 0.14, 0.478 + (k - 1) * .035, 0.245), (q * 0.215, 0.47 + (k - 1) * .06, 0.22)], 0.0035, dark, "head", seg=4)
    floor(s)
    s.blob("#f6e9dc", ell((0, 0.22, 0.13), (0.11, 0.15, 0.08)), 0.012)
    cheeks(s, 0.125, 0.475, 0.17, 0.05)
    t.skin(s)
    t.ball((0, 0.5, 0.3), (0.03, 0.025, 0.024), "#ff7f9c", "head", 1, seg=12)
    t.tube([(0.045 * math.sin(a), 0.447 - 0.012 * math.cos(a * 1.2), 0.262 + 0.012 * math.cos(a)) for a in np.linspace(-1.2, 1.2, 9)], 0.005, dark, "head", seg=5)
    eyes(t, b, 0.084, 0.565, 0.16, 0.062, main, dark, "#8a5a3a", yaw=12)
    for q in S2:
        t.ball((q * 0.0165, 0.418, 0.268), (0.0165, 0.024, 0.01), WHITE, "head", 1, seg=10)
    # the satchel for teeth: strap over one shoulder, bag on the hip
    body = [ell((0, 0.2, 0), (0.17, 0.17, 0.155)), ell((0, 0.31, 0.01), (0.125, 0.13, 0.115))]
    for side in (1, -1):  # front and back half of the strap, lying on the fur
        path = []
        for u in np.linspace(-1, 1, 13):
            x, y = -0.1 * u + 0.02, 0.27 + 0.11 * u
            zs = np.linspace(0, 0.3, 200, dtype=F)
            pts = np.stack([np.full(200, x, dtype=F), np.full(200, y, dtype=F), zs * side], 1)
            path.append((x, y, side * (float(zs[max(0, int(np.sum(np.minimum(body[0](pts), body[1](pts)) < 0)) - 1)]) + 0.006)))
        t.tube(path, 0.0105, "#3f8fc9", "spine", seg=8)
    t.shape(box((0.175, 0.15, 0.03), (0.032, 0.06, 0.07), 0.02), "#4ba9f0", "hips", vox=0.01, near=((0.175, .15, .03), .13))
    t.shape(box((0.183, 0.18, 0.03), (0.032, 0.036, 0.076), 0.016), "#2f7fc0", "hips", vox=0.01, near=((0.183, .18, .03), .12))
    t.ball((0.218, 0.156, 0.03), 0.013, "#ffd84d", "hips", 1, seg=10)
    tail = [(0, 0.1, -0.12), (0, 0.05, -0.27), (0, 0.07, -0.4), (0, 0.16, -0.5)]
    for i in range(3):
        n = f"tail{i + 1}"
        b[n] = ("hips" if i == 0 else f"tail{i}", tail[i])
        m = (V(*tail[i]) + V(*tail[i + 1])) / 2
        t.shape(cap(tail[i], tail[i + 1], 0.021 - i * 0.004, 0.017 - i * 0.004), pink, n, vox=0.007, near=(m, 0.13))
    return t.build(b)


CAST = {"rex": rex, "tipi": tipi, "stella": stella, "anki": anki, "pteri": pteri, "bruuno": bruuno, "mouse": mouse}
