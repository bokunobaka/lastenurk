"""The zoo: the animals (with bones, all looking towards +z, standing on y 0) and what is built round them.
Animals are blended Skins with painted colours; eyes are dark soft buttons with two lights that squeeze shut (bones eyeL/R, shutL/R)."""
from kit import *
from rooms import bx, lathe, slab, ring_path, relief, turn, again
from outdoors import leaves, blooms, roses, surface, union, bunting

GOLD, WHITE, PINK, CREAM = "#ffc83d", "#fffaf4", "#ff8fc0", "#fff1d8"
INK, MOUTH, TONGUE, BLUSH = "#33212c", "#b0305c", "#ff8aa0", "#ff8fa8"
WOOD, WOOD2, WOOD3 = "#d59a5e", "#a86c3c", "#efc48c"


# ================================================================ helpers for animals
def dot(p, c):
    return np.linalg.norm(p - V(*c), axis=1)


def below(y, soft=0.02):
    return lambda p: 1 - step(y - soft, y + soft, p[:, 1])


def eyes(t, b, s, x, y, r, z0=3.0, head="head", brow=None, lash=0, front=0.6, wide=0.82, iris="#7a4a30", sink=0.12):
    """two button eyes set onto the shape s (a Skin); brow = colour of the eyebrows (bones browL/R)"""
    for q in S2:
        n = LR[q]
        p, nn = onto(s.d, q * x, y, z0)
        R = face_to(unit(nn * (1 - front) + V(0, 0, 1) * front))
        c = p - nn * r * sink
        at = lambda dx, dy, dz: V(*c) + R @ V(dx * r, dy * r, dz * r)
        b["eye" + n] = b["shut" + n] = (head, tuple(c))
        t.ball(c, (r * wide, r, r * 0.42), INK, "eye" + n, "eye", R, seg=20)
        t.ball(at(0.02, -0.36, 0.24), (r * 0.52, r * 0.42, r * 0.17), iris, "eye" + n, "eye", R, seg=14)
        t.ball(at(-0.24, 0.36, 0.33), (r * 0.27, r * 0.29, r * 0.1), "#ffffff", "eye" + n, "eye", R, seg=12)
        t.ball(at(0.28, -0.34, 0.36), (r * 0.12, r * 0.12, r * 0.06), "#ffffff", "eye" + n, "eye", R, seg=8)
        t.tube([at(k * 0.95, -0.12 - 0.36 * (1 - k * k), 0.42 - 0.22 * k * k) for k in np.linspace(-1, 1, 11)], r * 0.11, INK, "shut" + n, seg=6)
        for i in range(lash):
            a = 0.35 + 0.42 * i
            t.tube([at(q * math.sin(a) * wide * k, math.cos(a) * k, 0.12 + 0.22 * (k - 1)) for k in (0.92, 1.2, 1.42)], r * 0.06, INK, "eye" + n, seg=5, r1=r * 0.02)
        if brow:
            q2, n2 = onto(s.d, q * x * 0.98, y + r * 1.62, z0)
            b["brow" + n] = (head, tuple(q2))
            pts = [onto(s.d, q * x * 0.98 + k * r * 0.6, y + r * (1.5 + 0.22 * (1 - k * k)), z0) for k in np.linspace(-1, 1, 7)]
            t.tube([a + m * r * 0.04 for a, m in pts], r * 0.115, brow, "brow" + n, seg=6)


def smile(t, b, s, y, w, up, h, r=0.012, wide=0.75, z0=3.0, head="head", tongue=0.55, chin=None):
    """a smile drawn on the shape s: corners at x = +-w, `up` above its middle (0, y); bone smile. An open mouth hangs from the same
    place (bone mOpen: scale 0 = shut), h high; wide = its width as a part of the smile's"""
    P = [onto(s.d, k * w, y + up * k * k, z0) for k in np.linspace(-1, 1, 15)]
    c = P[7][0]
    b["smile"] = b["mOpen"] = (head, tuple(c))
    t.tube([q + n * r * 0.25 for q, n in P], [r * (0.55 + 0.45 * math.cos(k * 1.3)) for k in np.linspace(-1, 1, 15)], "#8c2f4c", "smile", seg=7, mat="gloss")
    for i in (0, 14):
        t.ball(P[i][0], r * 0.8, "#8c2f4c", "smile", "gloss", seg=8)
    m, n = onto(s.d, 0, y - h * 0.42, z0)
    d = unit(m - c)
    R = np.stack([V(1, 0, 0), -d, unit(np.cross(V(1, 0, 0), -d))], 1).astype(F)
    def fn(u, v):  # lies on the skin like a sticker, round below, nearly flat above
        x, yy = np.cos(u * TAU) * v, np.sin(u * TAU) * v
        q = c + (R @ np.stack([x * w * wide * (1 - 0.12 * np.maximum(-yy, 0)), np.where(yy > 0, yy * h * 0.12, yy * h * 0.9) + up * x * x * wide * 0.8, 0 * x])).T
        o = q + R[:, 2] * w
        k = np.zeros(len(q), dtype=F)
        for _ in range(60):
            k = np.minimum(k + s.d(o - R[:, 2] * k[:, None]) * 0.9, w * 1.35)
        return o - R[:, 2] * (k - r * 0.35)[:, None]
    def col(u, v, p):
        x, yy = np.cos(u * TAU) * v, np.sin(u * TAU) * v
        c0 = mix("#6d1838", "#b0305c", step(0.55, 1.0, v))
        return mix(c0, TONGUE, 1 - step(0.8, 0.95, np.hypot(x / tongue / 1.15, (yy + 0.95) / 0.62)))
    t.grid(fn, 36, 10, col, "mOpen", "satin", closed=True, centre=lambda p: p - R[:, 2])
    k = np.arange(36, dtype=F) / 36
    t.tube(fn(k, np.ones(36, dtype=F)) + R[:, 2] * r * 0.1, r * 0.7, "#8c2f4c", "mOpen", seg=6, mat="gloss", closed=True)


def cheeks(s, x, y, z, r, color=BLUSH, k=0.75):
    for q in S2:
        s.paint(color, lambda p, q=q: k * (1 - step(r * 0.3, r, dot(p, (q * x, y, z)))))


def chain(b, s, pts, rs, parent, name, k=0.1, k2=0.05):
    for i in range(len(pts) - 1):
        n = f"{name}{i + 1}"
        b[n] = (parent if i == 0 else f"{name}{i}", pts[i])
        s.add(cap(pts[i], pts[i + 1], rs[i], rs[i + 1]), n, k if i == 0 else k2)


def legs(b, s, x, zf, zb, y, r0, r1, hoof, hoof_h, k=0.12, foot=None, knee=0.5, parent="root", splay=0.0):
    """four legs with a knee: bones legFL, shinFL...; hoof = colour painted from the ground to hoof_h"""
    for q in S2:
        for m, z in (("F", zf), ("B", zb)):
            n = m + LR[q]
            ky = y * knee
            b["leg" + n] = (parent, (q * x, y, z))
            b["shin" + n] = ("leg" + n, (q * (x + splay * 0.5), ky, z))
            s.add(cap((q * x, y, z), (q * (x + splay * 0.5), ky, z), r0 * 1.1, r0 * 0.86), "leg" + n, k)
            s.add(cap((q * (x + splay * 0.5), ky, z), (q * (x + splay), r1 * 0.9, z), r0 * 0.86, r1), "shin" + n, 0.03)
            f = foot or (r1 * 1.22, hoof_h * 0.62, r1 * 1.4)
            s.add(ell((q * (x + splay), f[1] * 0.9, z + r1 * 0.25), f), "shin" + n, 0.04)
    s.paint(hoof, below(hoof_h, 0.012))
    s.cut(lambda p: p[:, 1], 0.03)


def tuft(t, c, d, L, w, n, color, bone, tip=None, spread=0.5, seed=0, shine=None, bend=(0, 0, 0), mat="hair"):
    """a bunch of locks growing from c towards d"""
    rng = np.random.default_rng(seed)
    d = unit(V(*d))
    for i in range(n):
        e = unit(d + rng.normal(size=3).astype(F) * spread * (0.4 if i == 0 else 1))
        l = L * rng.uniform(0.75, 1.1)
        P = [V(*c) + e * l * k + V(*bend) * k * k for k in (0, 0.35, 0.7, 1)]
        t.lock(P, w, color, bone, out=lambda q: np.tile(V(0, 0.35, 1) if abs(d[2]) < 0.7 else V(0, 1, 0), (len(q), 1)), tip=tip, shine=shine, seg=6, mat=mat)


def ear(b, s, name, base, tip, r, flat, inner, parent="head", R=None, k=0.04, front=(0, 0, 1)):
    """a leaf-shaped ear on its own bone, its inside painted"""
    a, e = V(*base), V(*tip)
    m, d = (a + e) / 2, unit(e - a)
    x = unit(np.cross(d, V(*front)))
    z = np.cross(x, d)
    Rm = np.stack([x, d, z], 1).astype(F)
    L = float(np.linalg.norm(e - a)) / 2
    b[name] = (parent, tuple(base))
    s.add(ell(tuple(m), (r, L * 1.12, flat), Rm), name, k)
    s.blob(inner, ell(tuple(m + z * flat * 0.9 - d * L * 0.08), (r * 0.62, L * 0.76, flat * 0.75), Rm), 0.008)


def cells(P):
    """distance to the nearest and to the second nearest of the points P"""
    P = np.asarray(P, dtype=F)
    def f(p):
        a = np.full(len(p), 9.0, dtype=F); e = a.copy()
        for q in P:
            d = np.linalg.norm(p - q, axis=1)
            e = np.where(d < a, a, np.minimum(e, d)); a = np.minimum(a, d)
        return a, e
    return f


# ================================================================ the animals
def giraffe():
    t, s = Toy("zooGiraffe"), Skin("#ffd873", k=0.16, vox=0.0225)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 1.5, 0))}
    s.add(ell((0, 1.6, -0.08), (0.41, 0.4, 0.62)), "body")
    s.add(ell((0, 1.72, 0.28), (0.33, 0.36, 0.33)), "body")
    chain(b, s, [(0, 1.8, 0.34), (0, 2.2, 0.55), (0, 2.6, 0.69), (0, 2.98, 0.78)], [0.27, 0.21, 0.18, 0.175], "body", "neck", 0.2, 0.08)
    b["head"] = ("neck3", (0, 3.0, 0.79))
    s.add(ell((0, 3.26, 0.88), (0.31, 0.3, 0.31)), "head", 0.12)
    s.add(ell((0, 3.1, 1.18), (0.215, 0.165, 0.24)), "head", 0.16)
    legs(b, s, 0.23, 0.3, -0.46, 1.36, 0.125, 0.095, "#8a5434", 0.14)
    for q in S2:
        ear(b, s, "ear" + LR[q], (q * 0.24, 3.4, 0.8), (q * 0.6, 3.5, 0.72), 0.095, 0.045, "#ffc0b0")
        s.add(cap((q * 0.1, 3.5, 0.82), (q * 0.13, 3.76, 0.76), 0.042, 0.034), "head", 0.03)
        s.add(ell((q * 0.133, 3.79, 0.755), 0.062), "head", 0.02)
        s.blob("#8a5434", ell((q * 0.133, 3.79, 0.755), 0.075), 0.01)
    chain(b, s, [(0, 1.72, -0.64), (0, 1.42, -0.84), (0, 1.1, -0.86)], [0.06, 0.036, 0.03], "body", "tail", 0.05)
    f = s.d
    P, _ = surface(f, (-0.5, 0.5, -0.8), (0.5, 3.2, 1.0), 260, 0.05, 4, gap=0.245)
    C = cells(P)
    def spots(p):
        a, e = C(p)
        m = step(0.022, 0.058, e - a) * step(0.55, 0.62, p[:, 1])
        m *= 1 - step(-0.06, 0.02, p[:, 1] * 0.55 + p[:, 2] - 2.45)          # the face stays plain
        m *= 1 - step(0.1, 0.02, dot(p * V(1, 1, 0.4), (0, 1.12, 0)) - 0.14)  # and the tummy
        return m
    s.paint("#e58f45", spots)
    s.paint("#fff0d2", lambda p: step(-0.03, 0.06, p[:, 2] - 1.12 - (p[:, 1] - 3.1) * 0.4) * step(2.7, 2.85, p[:, 1]))
    s.blob("#fff0d2", ell((0, 1.18, -0.05), (0.26, 0.14, 0.48)), 0.03)
    cheeks(s, 0.27, 3.13, 1.05, 0.11)
    t.skin(s, mat="satin")
    smile(t, b, s, 3.045, 0.15, 0.06, 0.13, 0.013)
    eyes(t, b, s, 0.165, 3.32, 0.082, lash=3, brow="#b8743a")
    for q in S2:
        p, n = onto(s.d, q * 0.07, 3.16, 3)
        t.ball(p, (0.022, 0.016, 0.014), "#a86c48", "head", R=face_to(n), seg=8)
    for i, k in enumerate(np.linspace(0, 1, 17)):  # the mane
        q = along(np.array([(0, 1.98, 0.1), (0, 2.3, 0.37), (0, 2.66, 0.51), (0, 3.0, 0.6), (0, 3.4, 0.62), (0, 3.52, 0.8)]), [k])[0]
        d = V(0, 0.35 + 0.5 * k, -1 + 0.6 * k)
        tuft(t, q, d, 0.17, 0.05, 2, "#a5602e", "neck1" if k < 0.3 else "neck2" if k < 0.52 else "neck3" if k < 0.72 else "head", "#d98a48", 0.25, i)
    tuft(t, (0, 1.12, -0.86), (0, -1, 0), 0.3, 0.05, 6, "#8a5434", "tail2", "#b8743a", 0.14, 3)
    return t.build(b)


def elephant():
    main, dark = "#aebbe6", "#8d9bcf"
    t, s = Toy("zooElephant"), Skin(main, k=0.2, vox=0.03)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 1.1, -0.2)), "head": ("body", (0, 1.5, 0.55))}
    s.add(ell((0, 1.2, -0.3), (0.74, 0.7, 0.95)), "body")
    s.add(ell((0, 1.62, 0.78), (0.58, 0.56, 0.5)), "head", 0.25)
    s.add(ell((0, 1.32, 1.02), (0.36, 0.26, 0.28)), "head", 0.2)
    T = [(0, 1.56, 1.16), (0, 1.28, 1.44), (0, 1.0, 1.56), (0, 0.74, 1.58), (0, 0.5, 1.6), (0, 0.36, 1.75)]
    chain(b, s, T, [0.23, 0.18, 0.15, 0.13, 0.115, 0.105], "head", "trunk", 0.16, 0.04)
    legs(b, s, 0.38, 0.26, -0.84, 0.95, 0.24, 0.2, dark, 0.05, 0.2, foot=(0.235, 0.1, 0.25))
    chain(b, s, [(0, 1.4, -1.18), (0, 1.12, -1.36), (0, 0.86, -1.38)], [0.07, 0.045, 0.035], "body", "tail", 0.06)
    s.cut(ell((0, 0.33, 1.83), (0.05, 0.05, 0.06)), 0.02, "#e58aa8")
    path = spline(T, 60)
    def rings(p):  # soft folds round the trunk
        d = np.stack([np.linalg.norm(p - q, axis=1) for q in path], 1)
        k = d.argmin(1) / 59
        return 0.55 * (d.min(1) < 0.26) * (0.5 + 0.5 * np.cos(k * TAU * 11)) ** 8 * step(0.12, 0.22, k)
    s.paint(dark, rings)
    s.paint("#c6d0f2", lambda p: 0.7 * (1 - step(0.5, 0.75, p[:, 1])) * (np.abs(p[:, 0]) < 0.3) * step(0.4, 0.5, p[:, 1]))
    cheeks(s, 0.42, 1.42, 1.12, 0.15)
    t.skin(s)
    eyes(t, b, s, 0.33, 1.72, 0.095, lash=2, brow=dark)
    for q in S2:
        n = LR[q]
        e = Skin(main, k=0.08, vox=0.022)
        R = rot(rz=-q * 14) @ rot(ry=-q * 28)
        c = V(q * 0.86, 1.68, 0.5)
        b["ear" + n] = ("head", (q * 0.48, 1.74, 0.62))
        e.add(ell(tuple(c), (0.46, 0.52, 0.085), R), "ear" + n)
        e.add(ell(tuple(c + V(q * 0.02, -0.28, 0)), (0.3, 0.34, 0.08), R), "ear" + n)
        e.blob("#ffb8d2", ell(tuple(c + R @ V(q * 0.03, -0.06, 0.1)), (0.34, 0.42, 0.06), R), 0.02)
        t.skin(e)
        t.shape(cap((q * 0.27, 1.29, 1.16), (q * 0.34, 1.21, 1.32), 0.062, 0.042), CREAM, "head", vox=0.016, mat="gloss", near=((q * 0.31, 1.25, 1.29), 0.26))
        A = [onto(s.d, q * x, y, 3.0) for x, y in ((0.2, 1.17), (0.27, 1.13), (0.34, 1.16), (0.4, 1.24))]  # a smile on both sides of the trunk
        t.tube(spline([a + m * 0.004 for a, m in A], 12), 0.014, MOUTH, "head", seg=6)
        for z in (0.26, -0.84):
            for i in (-1, 0, 1):
                t.ball((q * 0.38 + i * 0.115, 0.075, z + 0.05 + 0.235 - abs(i) * 0.045), (0.05, 0.05, 0.03), "#ffe3ea", "shin" + ("F" if z > 0 else "B") + n, "gloss", seg=10)
    tuft(t, (0, 2.12, 0.85), (0, 1, 0.15), 0.2, 0.035, 6, "#6d78b0", "head", "#9aa6da", 0.4, 2)
    tuft(t, (0, 0.88, -1.38), (0, -1, 0), 0.22, 0.045, 5, "#6d78b0", "tail2", "#9aa6da", 0.14, 3)
    return t.build(b)


def lion():
    """lying like a sphinx, paws forward"""
    main, dark, belly = "#ffc861", "#e0913a", "#fff0cc"
    pawline = []
    t, s = Toy("zooLion"), Skin(main, k=0.14, vox=0.02)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.35, -0.3)), "chest": ("body", (0, 0.5, 0.15)), "head": ("chest", (0, 0.84, 0.34))}
    s.add(ell((0, 0.42, -0.5), (0.4, 0.38, 0.72)), "body")
    s.add(ell((0, 0.56, 0.18), (0.37, 0.42, 0.36)), "chest", 0.2)
    s.add(ell((0, 1.06, 0.5), (0.41, 0.38, 0.36)), "head")
    s.add(ell((0, 0.94, 0.8), (0.245, 0.185, 0.17)), "head", 0.1)
    b["jaw"] = ("head", (0, 0.9, 0.7))
    s.add(ell((0, 0.81, 0.76), (0.17, 0.1, 0.145)), "jaw", 0.05)
    for q in S2:
        n = LR[q]
        s.add(ell((q * 0.33, 0.32, -0.86), (0.2, 0.31, 0.38)), "body", 0.1)
        s.add(ell((q * 0.44, 0.1, -0.46), (0.115, 0.1, 0.23)), "body", 0.05)
        b["arm" + n] = ("chest", (q * 0.24, 0.3, 0.3))
        s.add(cap((q * 0.25, 0.28, 0.2), (q * 0.27, 0.13, 0.82), 0.15, 0.115), "arm" + n, 0.08)
        s.add(ell((q * 0.27, 0.115, 0.95), (0.15, 0.115, 0.17)), "arm" + n, 0.05)
        for k in (-1, 1):
            pawline.append((q * 0.27 + k * 0.047, "arm" + n))
        b["ear" + n] = ("head", (q * 0.3, 1.32, 0.52))
        s.add(ell((q * 0.345, 1.42, 0.58), (0.135, 0.135, 0.06), rot(rz=-q * 25)), "ear" + n, 0.04)
        s.blob("#ffb3a0", ell((q * 0.345, 1.42, 0.65), (0.075, 0.08, 0.04)), 0.01)
    chain(b, s, [(0, 0.3, -1.15), (0.28, 0.12, -1.38), (0.66, 0.08, -1.36), (0.98, 0.09, -1.14)], [0.085, 0.06, 0.05, 0.045], "body", "tail", 0.06)
    s.cut(lambda p: p[:, 1], 0.03)
    s.blob(belly, ell((0, 0.93, 0.95), (0.25, 0.16, 0.2)), 0.025)
    s.blob(belly, ell((0, 0.74, 0.86), (0.16, 0.1, 0.12)), 0.02)
    s.paint("#ffb04e", lambda p: 0.5 * step(0.6, 0.8, p[:, 1]) * (1 - step(-0.5, 0.2, p[:, 2])))
    cheeks(s, 0.33, 0.96, 0.74, 0.11)
    for x, bn in pawline:
        t.tube([onto(s.d, x, y, 3)[0] + V(0, 0, 0.001) for y in (0.165, 0.135, 0.1, 0.065)], [0.004, 0.0085, 0.0085, 0.004], "#c97f35", bn, seg=6)
    t.skin(s, lo=(-0.7, -0.05, -1.55), hi=(1.12, 1.62, 1.2))
    smile(t, b, s, 0.885, 0.12, 0.05, 0.25, 0.011, wide=0.95)
    eyes(t, b, s, 0.17, 1.13, 0.075, brow="#c0692a")
    t.puffy([(0, -0.8), (0.35, -0.45), (0.95, 0.2), (0.85, 0.55), (0, 0.62), (-0.85, 0.55), (-0.95, 0.2), (-0.35, -0.45)], (0, 1.02, 0.955), 0.072, "#d9637a", "head", rot(rx=-18), 0.5, "gloss")
    t.tube([(0, 0.975, 0.975), (0, 0.935, 0.985), (0, 0.912, 0.98), (0, 0.9, 0.94)], 0.009, "#b0563a", "head", seg=5)
    for q in S2:
        for x, y in ((0.1, 0.94), (0.15, 0.965), (0.14, 0.905)):
            p, n = onto(s.d, q * x, y, 3)
            t.ball(p, 0.0095, "#c98a5a", "head", seg=6)
    m = Skin("#d9742c", k=0.12, vox=0.03)  # the mane: a soft ruff under rows of locks
    m.add(ell((0, 0.98, 0.3), (0.56, 0.58, 0.24)), "head"); m.add(ell((0, 0.68, 0.36), (0.36, 0.34, 0.24)), "chest")
    m.paint("#ffc46a", lambda p: step(0.36, 0.5, p[:, 2]))
    t.skin(m, mat="hair")
    rng = np.random.default_rng(5)
    for ring, (n, r0, z0, L, c0, c1) in enumerate([(38, 0.36, 0.57, 0.2, "#f4a548", "#ffcf78"), (42, 0.4, 0.5, 0.27, "#ec9238", "#ffb95a"), (44, 0.44, 0.38, 0.33, "#dd7a2e", "#f9a046"), (44, 0.46, 0.24, 0.35, "#c5622a", "#ee8f3e"), (34, 0.42, 0.1, 0.32, "#b35524", "#d9772e")]):
        for i in range(n):
            a = TAU * (i + 0.5 * (ring % 2)) / n
            if ring == 0 and math.sin(a) < -0.9:
                continue
            d = V(math.cos(a), math.sin(a), 0)
            l = L * rng.uniform(0.85, 1.15) * (1.25 if d[1] < -0.3 else 1.0) * (0.78 if d[1] > 0.6 else 1)
            c = V(0, 1.03, z0) + d * V(r0, r0 * 0.97, 0)
            sw = V(-d[1], d[0], 0) * 0.11 * (0.6 + 0.5 * rng.uniform(-1, 1)) * (1 if d[0] > 0 else -1)
            t.lock([c - d * 0.05, c + d * l * 0.4 + V(0, 0, 0.05), c + d * l * 0.8 + sw + V(0, -0.02, 0.01), c + d * l * 1.08 + sw * 2.0 + V(0, -0.06, -0.02)], 0.05, c0,
                   "chest" if d[1] < -0.55 and ring > 1 else "head", out=lambda q, d=d: np.tile(V(d[0] * 0.3, d[1] * 0.3, 1), (len(q), 1)), tip=c1, shine="#ffe0a0", seg=5)
    for i in range(11):  # a forelock
        x = (i - 5) * 0.03
        w = 0.5 + 0.5 * math.sin(i * 2.3)
        t.lock([(x * 0.6, 1.44, 0.44), (x, 1.55 + 0.03 * w, 0.58), (x * 1.9 + 0.03 * w, 1.55 + 0.02 * w, 0.76), (x * 2.9 + 0.05, 1.46 + 0.05 * abs(x) * 8 - 0.05 * w, 0.84)], 0.04 + 0.008 * w, "#e88a34" if i % 2 else "#f4a548", "head", out=lambda q: np.tile(V(0, 0.5, 1), (len(q), 1)), tip="#ffc466", shine="#ffe0a0", seg=6)
    tuft(t, (0.95, 0.1, -1.16), (0.7, 0.05, 0.7), 0.3, 0.07, 9, "#c5622a", "tail3", "#f09a3c", 0.28, 4)
    return t.build(b)


def monkey(name, main, dark, face="#ffdcb4"):
    def f():
        t, s = Toy(name), Skin(main, k=0.08, vox=0.015)
        b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.42, 0)), "head": ("body", (0, 0.8, 0))}
        s.add(ell((0, 0.52, 0), (0.185, 0.22, 0.16)), "body")
        s.add(ell((0, 0.68, 0), (0.15, 0.13, 0.125)), "body")
        s.add(ell((0, 1.0, 0.03), (0.265, 0.24, 0.23)), "head", 0.05)
        s.add(ell((0, 0.91, 0.2), (0.165, 0.115, 0.1)), "head", 0.05)
        for q in S2:
            n = LR[q]
            b["ear" + n] = ("head", (q * 0.25, 1.0, 0.0))
            s.add(ell((q * 0.31, 1.0, 0.0), (0.1, 0.11, 0.04)), "ear" + n, 0.03)
            s.blob("#ffbfa0", ell((q * 0.315, 1.0, 0.05), (0.062, 0.072, 0.035)), 0.008)
            b["arm" + n] = ("body", (q * 0.13, 0.7, 0)); b["fore" + n] = ("arm" + n, (q * 0.36, 0.7, 0)); b["hand" + n] = ("fore" + n, (q * 0.58, 0.7, 0))
            s.add(cap((q * 0.13, 0.7, 0), (q * 0.36, 0.7, 0), 0.065, 0.054), "arm" + n, 0.06)
            s.add(cap((q * 0.36, 0.7, 0), (q * 0.57, 0.7, 0), 0.054, 0.048), "fore" + n, 0.02)
            s.add(ell((q * 0.62, 0.7, 0.005), (0.075, 0.05, 0.062)), "hand" + n, 0.03)
            s.blob(face, ell((q * 0.66, 0.7, 0.0), (0.1, 0.12, 0.13)), 0.008)
            b["leg" + n] = ("root", (q * 0.1, 0.38, 0.0)); b["shin" + n] = ("leg" + n, (q * 0.115, 0.2, 0.0))
            s.add(cap((q * 0.1, 0.38, 0), (q * 0.115, 0.2, 0.0), 0.078, 0.058), "leg" + n, 0.06)
            s.add(cap((q * 0.115, 0.2, 0), (q * 0.12, 0.06, 0.0), 0.058, 0.048), "shin" + n, 0.02)
            s.add(ell((q * 0.125, 0.04, 0.05), (0.06, 0.042, 0.1)), "shin" + n, 0.03)
            s.blob(face, ell((q * 0.13, 0.03, 0.07), (0.08, 0.05, 0.12)), 0.01)
        chain(b, s, [(0, 0.4, -0.13), (0, 0.32, -0.32), (0, 0.38, -0.52), (0, 0.56, -0.62), (0, 0.74, -0.56), (0, 0.8, -0.42)], [0.05, 0.042, 0.038, 0.034, 0.032, 0.03], "body", "tail", 0.04, 0.02)
        s.cut(lambda p: p[:, 1], 0.02)
        for q in S2:
            s.blob(face, ell((q * 0.095, 1.045, 0.24), (0.125, 0.13, 0.13)), 0.012)
        s.blob(face, ell((0, 0.9, 0.27), (0.19, 0.125, 0.16)), 0.012)
        s.blob(face, ell((0, 0.52, 0.16), (0.125, 0.17, 0.1)), 0.015)
        cheeks(s, 0.18, 0.945, 0.2, 0.065)
        t.skin(s, lo=(-0.75, -0.03, -0.72), hi=(0.75, 1.3, 0.36))
        smile(t, b, s, 0.877, 0.095, 0.035, 0.085, 0.0085)
        eyes(t, b, s, 0.095, 1.05, 0.054, brow=dark, front=0.75)
        for q in S2:
            t.ball((q * 0.022, 0.955, 0.297), (0.009, 0.007, 0.006), "#a0603c", "head", seg=6)
        tuft(t, (0, 1.21, 0.06), (0, 1, 0.1), 0.12, 0.032, 8, dark, "head", main, 0.5, 2)
        return t.build(b)
    return f


def penguin(name, main="#3d4a78", white="#ffffff", chick=False):
    def f():
        t, s = Toy(name), Skin(main, k=0.12, vox=0.016)
        b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.25, 0)), "head": ("body", (0, 0.72, 0))}
        s.add(ell((0, 0.4, 0), (0.27, 0.35, 0.25)), "body")
        s.add(ell((0, 0.86, 0.02), (0.235, 0.215, 0.21)), "head", 0.14)
        s.add(ell((0, 0.14, -0.24), (0.1, 0.05, 0.12), rot(rx=-20)), "body", 0.08)
        for q in S2:
            n = LR[q]
            b["wing" + n] = ("body", (q * 0.23, 0.62, 0.0))
            R = rot(rz=q * 24)
            s.add(ell((q * 0.32, 0.44, 0.0), (0.05, 0.23, 0.1), R), "wing" + n, 0.03)
            b["leg" + n] = ("root", (q * 0.12, 0.12, 0.02))
            t.shape(union(ell((q * 0.13, 0.035, 0.1), (0.1, 0.035, 0.12)), *[ell((q * 0.13 + k * 0.06, 0.03, 0.2 - abs(k) * 0.03), (0.036, 0.03, 0.05)) for k in (-1, 0, 1)], cap((q * 0.12, 0.05, 0.05), (q * 0.12, 0.14, 0.02), 0.04), k=0.03), "#ff9d3a", "leg" + n, vox=0.014, near=((q * 0.13, 0.08, 0.1), 0.2))
        s.blob(white, ell((0, 0.36, 0.2), (0.2, 0.31, 0.16)), 0.014)
        for q in S2:
            s.blob(white, ell((q * 0.09, 0.88, 0.2), (0.115, 0.125, 0.14)), 0.012)
        s.blob(white, ell((0, 0.79, 0.2), (0.14, 0.09, 0.14)), 0.012)
        if not chick:
            s.blob("#ffe39a", ell((0, 0.64, 0.24), (0.13, 0.06, 0.1)), 0.04)
        cheeks(s, 0.15, 0.81, 0.17, 0.05)
        t.skin(s, mat="velvet" if chick else "skin")
        t.shape(ell((0, 0.845, 0.255), (0.055, 0.032, 0.09), rot(rx=6)), "#ffa63d", "head", vox=0.01, mat="gloss", near=((0, 0.845, 0.26), 0.13))
        b["jaw"] = ("head", (0, 0.825, 0.19))
        t.shape(ell((0, 0.815, 0.24), (0.043, 0.02, 0.065)), "#ef8a2c", "jaw", vox=0.009, mat="gloss", near=((0, 0.815, 0.24), 0.1))
        eyes(t, b, s, 0.093, 0.91, 0.045, front=0.7, brow=None)
        tuft(t, (0, 1.05, 0.02), (0, 1, -0.2), 0.1, 0.022, 5, main if not chick else "#8f9cc4", "head", None, 0.45, 2)
        return t.build(b)
    return f


def horse(t, s, b, low=0.0):
    """the shape zebra and pony share"""
    s.add(ell((0, 0.93, -0.12), (0.335, 0.33, 0.58)), "body")
    s.add(ell((0, 0.97, 0.24), (0.28, 0.31, 0.27)), "body")
    chain(b, s, [(0, 1.04, 0.34), (0, 1.34, 0.56), (0, 1.52, 0.64)], [0.245, 0.185, 0.17], "body", "neck", 0.16, 0.06)
    b["head"] = ("neck2", (0, 1.5, 0.62))
    s.add(ell((0, 1.66, 0.74), (0.225, 0.225, 0.245)), "head", 0.1)
    s.add(ell((0, 1.52, 1.0), (0.165, 0.145, 0.19)), "head", 0.13)
    for q in S2:
        ear(b, s, "ear" + LR[q], (q * 0.115, 1.83, 0.66), (q * 0.17, 2.05, 0.66), 0.06, 0.035, "#ffb8b0")


def zebra():
    t, s = Toy("zooZebra"), Skin("#fffdf8", k=0.14, vox=0.0162)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.85, 0))}
    horse(t, s, b)
    legs(b, s, 0.19, 0.28, -0.48, 0.8, 0.105, 0.078, "#4a4152", 0.1)
    chain(b, s, [(0, 1.08, -0.66), (0, 0.86, -0.82), (0, 0.66, -0.84)], [0.05, 0.034, 0.028], "body", "tail", 0.04)
    # one running number along the animal: round the body along z, up the neck, down the legs; the stripes are its waves
    na, nb = V(0, 1.04, 0.34), V(0, 1.52, 0.64)
    nd = unit(nb - na)
    def wave(p):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        body = (z - 0.30) * 7.0 + 0.55 * np.maximum(0, 1.0 - y) * (z < -0.1) * 2.0
        neck = ((p - na) @ nd) * 8.2 + 0.25
        r = np.hypot(p[:, 1] - 1.64, p[:, 0])
        head = 4.25 + (1.02 - z) * 0.0 + np.arctan2(p[:, 0], 0.12 + np.abs(y - 1.95)) * 0.0
        kn = step(0.16, 0.36, z + 0.25 * (y - 1.0))
        w = body * (1 - kn) + neck * kn
        leg = (y - 0.7) * 10.0 + np.where(z > -0.1, -1.0, -4.6)
        kl = 1 - step(0.58, 0.74, y)
        return w * (1 - kl) + leg * kl
    def stripes(p):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        m = step(-0.2, 0.26, np.sin(wave(p) * TAU))
        hd = step(0.0, 0.05, (p - V(0, 1.52, 0.62)) @ unit(V(0, 0.45, 0.9)))    # on the head: bands round the face
        ang = np.arctan2(x, y - 1.40 + 0 * z)
        hw = step(-0.12, 0.34, np.sin((np.sqrt((x * 1.15) ** 2 + ((y - 1.5) * 1.0) ** 2 + ((z - 1.16) * 0.95) ** 2) - 0.02) * TAU * 8.4))
        m = m * (1 - hd) + hw * hd
        m *= 1 - (1 - step(0.02, 0.06, dot(p * V(1, 1, 1), (0, 0, 0)) * 0 + np.minimum(dot(p, (0.15, 1.7, 0.93)), dot(p, (-0.15, 1.7, 0.93))) - 0.07)) * hd
        m *= 1 - step(0.98, 1.03, z)
        m *= 1 - (1 - step(0.61, 0.66, y + x * 0.35)) * (np.abs(z + 0.1) < 0.3) * (x < 0.15)  # white tummy
        return m
    s.paint("#4b4458", stripes)
    s.paint("#6b6076", lambda p: step(1.02, 1.08, p[:, 2] + (1.5 - p[:, 1]) * 0.15))
    s.paint("#4a4152", below(0.1, 0.012))
    for q in S2:
        s.blob("#ffb8b0", ell((q * 0.145, 1.94, 0.69), (0.034, 0.08, 0.03), rot(rz=-q * 14)), 0.006)
    cheeks(s, 0.19, 1.55, 0.92, 0.075)
    t.skin(s, mat="satin")
    smile(t, b, s, 1.468, 0.11, 0.045, 0.09, 0.0095)
    eyes(t, b, s, 0.128, 1.71, 0.062, lash=3, brow=None)
    for q in S2:
        p, n = onto(s.d, q * 0.06, 1.565, 3)
        t.ball(p, (0.018, 0.014, 0.012), "#3d3346", "head", R=face_to(n), seg=8)
    M = np.array([(0, 1.2, 0.18), (0, 1.42, 0.37), (0, 1.66, 0.47), (0, 1.86, 0.56), (0, 1.9, 0.76)])
    for i, k in enumerate(np.linspace(0, 1, 26)):
        q = along(M, [k])[0]
        tuft(t, q, (0, 0.55 + 0.6 * k, -0.9 + 1.0 * k), 0.17, 0.036, 2, "#4b4458" if i % 4 < 2 else "#fffdf8", "neck1" if k < 0.4 else "neck2" if k < 0.62 else "head", None, 0.12, i)
    tuft(t, (0, 0.68, -0.84), (0, -1, 0), 0.26, 0.045, 7, "#4b4458", "tail2", "#7d7490", 0.14, 3)
    return t.build(b)


def pony():
    main, dark, cream = "#e0a06a", "#b87440", "#fff0dc"
    t, s = Toy("zooPony"), Skin(main, k=0.14, vox=0.021)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.85, 0))}
    horse(t, s, b)
    legs(b, s, 0.19, 0.28, -0.48, 0.8, 0.115, 0.09, "#8a5a44", 0.09)
    b["tail1"] = ("body", (0, 1.1, -0.66)); b["tail2"] = ("tail1", (0, 0.78, -0.86))
    s.blob(cream, ell((0, 1.5, 1.14), (0.2, 0.16, 0.13)), 0.02)
    s.blob(cream, ell((0, 1.72, 1.0), (0.035, 0.17, 0.2)), 0.012)
    s.paint(cream, lambda p: (1 - step(0.27, 0.31, p[:, 1])) * step(0.09, 0.11, p[:, 1]))
    s.paint("#f2bd88", lambda p: 0.7 * (1 - step(0.68, 0.85, p[:, 1])) * step(0.6, 0.66, p[:, 1]) * (np.abs(p[:, 0]) < 0.25))
    for c in ((0.3, 1.02, -0.5), (0.24, 1.14, -0.55), (0.33, 0.9, -0.62), (0.22, 1.02, -0.66)):
        for q in S2:
            s.blob("#f7cfa2", ell((q * c[0], c[1], c[2]), 0.035), 0.01)
    cheeks(s, 0.19, 1.55, 0.92, 0.075)
    t.skin(s)
    f = s.d
    smile(t, b, s, 1.468, 0.11, 0.045, 0.09, 0.0095)
    eyes(t, b, s, 0.128, 1.71, 0.066, lash=3, brow=dark)
    for q in S2:
        p, n = onto(f, q * 0.06, 1.565, 3)
        t.ball(p, (0.018, 0.014, 0.012), "#c07a6a", "head", R=face_to(n), seg=8)
    # mane and tail: cream and rose, with bows
    out = lambda q: unit(q * V(1, 0, 0) + V(0, 0.4, 0.1))
    M = np.array([(0, 1.24, 0.14), (0, 1.45, 0.34), (0, 1.66, 0.46), (0, 1.88, 0.6)])
    H = ["#fff2dc", "#ffd9e8", "#ffb0d0"]
    for i, k in enumerate(np.linspace(0, 1, 15)):
        q, bn = along(M, [k])[0], "neck1" if k < 0.5 else "neck2" if k < 0.72 else "head"
        for sd in S2:
            L = 0.32 - 0.1 * k
            t.lock([q, q + V(sd * 0.13, 0.04, 0.0), q + V(sd * (0.25 - 0.04 * k), -L * 0.55, 0.02 + 0.03 * math.sin(i)), q + V(sd * (0.27 - 0.06 * k), -L * 1.15, 0.05 * math.sin(i * 1.7))], 0.055, H[(i + (sd > 0)) % 3], bn, out=out, tip="#ff9cc6", shine="#ffffff", seg=6)
    for i in range(9):
        x = (i - 4) * 0.022
        t.lock([(x * 0.5, 1.88, 0.62), (x, 1.98, 0.76), (x * 1.6, 1.9, 0.95), (x * 2.2, 1.78 - 0.02 * (i % 2), 0.985)], 0.04, H[i % 3], "head", out=lambda q: np.tile(V(0, 0.6, 1), (len(q), 1)), tip="#ff9cc6", shine="#ffffff", seg=6)
    for i in range(16):
        a = i * 2.4
        r = 0.02 + 0.05 * math.sqrt(i / 16)
        o = V(math.cos(a) * r, 0, math.sin(a) * r)
        P = [V(0, 1.1, -0.64) + o * 0.5, V(0, 1.1, -0.78) + o * 1.4, V(0, 0.8, -0.93) + o * 2.4, V(0, 0.5, -0.92) + o * 2.4, V(0, 0.3, -0.86 - 0.04 * (i % 3)) + o * 1.4]
        t.lock(P, 0.05, H[i % 3], lambda p: {"tail1": step(0.66, 0.86, p[:, 1]), "tail2": 1 - step(0.66, 0.86, p[:, 1])}, out=lambda q: unit(q - V(0, 0, -0.85) * V(0, 0, 1) - q * V(0, 1, 0) + V(0, 0.01, 0)), tip="#ff9cc6", shine="#ffffff", seg=6)
    t.bow((0.2, 1.8, 0.62), 0.1, "#b56cff", "head", rot(ry=65), tails=0.9, edge="#e2c8ff", knot="gem:#ffd23f")
    t.bow((0, 1.0, -0.89), 0.11, "#b56cff", "tail1", rot(ry=180), tails=1.1, edge="#e2c8ff")
    # the saddle: a quilted cloth, a pink seat with a rim, a girth, stirrups
    def drape(u, v, L=0.62, z0=-0.42, z1=0.2, off=0.02):
        a = (u - 0.5) * 2 * L / 0.34
        z = z0 + (z1 - z0) * v
        k = np.sqrt(np.clip(1 - ((z + 0.12) / 0.62) ** 2, 0.2, 1))
        aa = np.clip(a, -1.62, 1.62)
        x = np.sin(aa) * (0.335 * k + off)
        y = 0.93 + np.cos(aa) * (0.33 * k + off) - np.maximum(np.abs(a) - 1.62, 0) * 0.33
        return np.stack([x, y, z], 1)
    quilt = lambda u, v, p: mix("#b98cff", "#e4d2ff", step(0.80, 0.95, np.maximum(np.abs(np.sin(u * 40 + v * 12)), np.abs(np.sin(u * 40 - v * 12))) * 0 + np.maximum(np.abs(u - 0.5) * 2, np.abs(v - 0.5) * 2)))
    t.grid(drape, 40, 12, quilt, "body", "velvet", centre=lambda p: p * V(0, 0, 1) + V(0, 0.93, 0))
    E = [drape(np.full(20, u, dtype=F), np.linspace(0, 1, 20, dtype=F), off=0.024) for u in (0.0, 1.0)] + [drape(np.linspace(0, 1, 44, dtype=F), np.full(44, v, dtype=F), off=0.024) for v in (0.0, 1.0)]
    for e in E:
        t.beads(e, 0.0125, 0.034, "#ffd23f", "body", "metal", seg=6)
    for q in S2:
        t.puffy("heart", V(q * 0.362, 0.86, -0.12), 0.07, "#ffffff", "body", rot(ry=q * 90), 0.18, "satin")
        t.jewel(V(q * 0.375, 0.865, -0.12), 0.022, "#ff4f9a", "body", rot(ry=q * 90))
    seat = Skin("#ff8fc0", k=0.06, vox=0.015)
    seat.add(ell((0, 1.265, -0.12), (0.19, 0.05, 0.25)), "body")
    seat.add(torus((0, 1.3, -0.3), 0.14, 0.035, rot(rx=-28)), "body", 0.06)
    seat.add(ell((0, 1.335, 0.09), (0.09, 0.05, 0.045)), "body", 0.06)
    t.skin(seat, lo=(-0.24, 1.17, -0.48), hi=(0.24, 1.46, 0.18), mat="gloss")
    t.ball((0, 1.385, 0.095), (0.03, 0.03, 0.03), GOLD, "body", "metal", seg=12)
    t.tube([(math.sin(a) * 0.345, 0.93 - math.cos(a) * 0.336, -0.12) for a in np.linspace(-1.5, 1.5, 30)], 0.022, "#ff8fc0", "body", seg=6, mat="gloss", flat=0.5)
    # the bridle with reins
    for z, r, y in ((1.0, 0.176, 1.535), (0.83, 0.225, 1.6)):
        pts = []
        for a in np.arange(40) / 40 * TAU:
            d = V(math.cos(a), math.sin(a), 0)
            lo_, hi_ = 0.0, 0.5
            for _ in range(18):
                m = (lo_ + hi_) / 2
                if f((V(0, y, z) + d * m)[None])[0] < 0: lo_ = m
                else: hi_ = m
            pts.append(V(0, y, z) + d * (hi_ + 0.006))
        if z == 1.0:
            t.tube(pts, 0.0135, "#ff5f9f", "head", seg=6, mat="gloss", closed=True)
    for q in S2:
        t.ball((q * 0.172, 1.535, 1.0), 0.026, GOLD, "head", "metal", seg=10)
        t.tube(spline([(q * 0.172, 1.535, 1.0), (q * 0.215, 1.57, 0.86), (q * 0.235, 1.68, 0.7), (q * 0.17, 1.84, 0.66)], 16), 0.0125, "#ff5f9f", "head", seg=6, mat="gloss")
    return t.build(b)


def goat(name, main, patch, bow):
    def f():
        t, s = Toy(name), Skin(main, k=0.09, vox=0.0145)
        b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.42, 0)), "neck1": ("body", (0, 0.5, 0.16)), "head": ("neck1", (0, 0.7, 0.28))}
        s.add(ell((0, 0.44, -0.06), (0.185, 0.18, 0.28)), "body")
        s.add(cap((0, 0.5, 0.14), (0, 0.72, 0.28), 0.135, 0.11), "neck1", 0.08)
        s.add(ell((0, 0.81, 0.33), (0.165, 0.155, 0.16)), "head", 0.05)
        s.add(ell((0, 0.735, 0.47), (0.105, 0.085, 0.115)), "head", 0.07)
        legs(b, s, 0.105, 0.12, -0.23, 0.36, 0.062, 0.045, "#8a6a5c", 0.055, 0.06)
        for q in S2:
            ear(b, s, "ear" + LR[q], (q * 0.13, 0.87, 0.3), (q * 0.34, 0.8, 0.3), 0.058, 0.026, "#ffb8bc", k=0.02)
        b["tail1"] = ("body", (0, 0.55, -0.32))
        for c, r in (((0.14, 0.52, -0.2), (0.12, 0.12, 0.11)), ((-0.15, 0.45, 0.04), (0.1, 0.1, 0.1)), ((0.1, 0.92, 0.36), (0.1, 0.12, 0.12)), ((-0.1, 0.36, -0.28), (0.1, 0.1, 0.09))):
            s.blob(patch, ell(c, r), 0.014)
        s.blob("#fff6ec", ell((0, 0.73, 0.56), (0.1, 0.09, 0.1)), 0.014)
        cheeks(s, 0.115, 0.765, 0.45, 0.05)
        t.skin(s, size=1.2, c=(0, 0.5, 0))
        smile(t, b, s, 0.71, 0.06, 0.022, 0.055, 0.0065)
        eyes(t, b, s, 0.088, 0.85, 0.043, lash=2, brow=patch)
        p, n = onto(s.d, 0, 0.762, 3)
        t.puffy("heart", p, 0.026, "#ff8fa0", "head", face_to(n), 0.4, "gloss")
        for q in S2:
            t.tube(spline([(q * 0.05, 0.94, 0.3), (q * 0.065, 1.03, 0.27), (q * 0.085, 1.09, 0.2)], 10), 0.026, "#d8b48c", "head", seg=8, r1=0.012, mat="gloss")
        tuft(t, (0, 0.665, 0.5), (0, -1, 0.1), 0.12, 0.024, 6, "#fff6ec", "head", "#ffffff", 0.2, 2)
        tuft(t, (0, 0.95, 0.38), (0, 0.5, 1), 0.1, 0.028, 7, patch, "head", main, 0.4, 3)
        tuft(t, (0, 0.56, -0.32), (0, 0.9, -0.6), 0.14, 0.034, 7, main, "tail1", patch, 0.3, 4)
        ring = ring_path(0.142, 0.142, 36, (0, 0.6, 0.205), "zx") - V(0, 0.6, 0.205)
        t.tube(ring @ rot(rx=32).T + V(0, 0.6, 0.205), 0.0145, bow, "neck1", seg=6, mat="satin", closed=True)
        lathe(t, [(0, 0.012), (0.012, 0.012), (0.024, -0.004), (0.028, -0.024), (0.036, -0.036), (0.03, -0.038), (0, -0.034)], GOLD, (0, 0.535, 0.345), 14, "metal")
        tr = t.pieces[-1]; t.pieces[-1] = (*tr[:3], {"neck1": np.ones(len(tr[0]), dtype=F)}, *tr[4:])
        t.bow((0, 0.58, 0.34), 0.06, bow, "neck1", rot(rx=-25), tails=0.6, edge="#ffffff")
        return t.build(b)
    return f


def rabbit(name, main, belly="#ffffff", ear_c="#ffb8cc"):
    def f():
        t, s = Toy(name), Skin(main, k=0.07, vox=0.011)
        b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.15, -0.08)), "head": ("body", (0, 0.29, 0.08))}
        s.add(ell((0, 0.18, -0.09), (0.155, 0.165, 0.2)), "body")
        s.add(ell((0, 0.2, 0.05), (0.115, 0.13, 0.11)), "body")
        s.add(ell((0, 0.37, 0.12), (0.145, 0.13, 0.135)), "head", 0.05)
        s.add(ell((0, 0.335, 0.23), (0.075, 0.055, 0.05)), "head", 0.04)
        for q in S2:
            n = LR[q]
            s.add(ell((q * 0.115, 0.13, -0.1), (0.075, 0.115, 0.13)), "body", 0.05)
            s.add(ell((q * 0.12, 0.035, 0.03), (0.05, 0.036, 0.12)), "body", 0.02)
            b["paw" + n] = ("body", (q * 0.06, 0.16, 0.11))
            s.add(cap((q * 0.062, 0.16, 0.11), (q * 0.062, 0.035, 0.14), 0.042, 0.034), "paw" + n, 0.03)
            a, m, e = V(q * 0.062, 0.46, 0.08), V(q * 0.1, 0.63, 0.05), V(q * 0.13, 0.8, 0.045)
            b["ear" + n] = ("head", tuple(a)); b["tip" + n] = ("ear" + n, tuple(m))
            for u, v, bn, r0, r1 in ((a, m, "ear", 0.046, 0.05), (m, e, "tip", 0.05, 0.03)):
                s.add((lambda c: lambda p: c(p * V(1, 1, 2.0)) * 0.7)(cap(u * V(1, 1, 2.0), v * V(1, 1, 2.0), r0, r1)), bn + n, 0.05)
            s.blob(ear_c, (lambda c: lambda p: c(p * V(1, 1, 1.6)))(cap((a * 0.75 + m * 0.25 + V(0, 0, 0.024)) * V(1, 1, 1.6), (m * 0.3 + e * 0.7 + V(0, 0, 0.022)) * V(1, 1, 1.6), 0.019, 0.02)), 0.006)
        s.cut(lambda p: p[:, 1], 0.015)
        s.blob(belly, ell((0, 0.17, 0.15), (0.085, 0.11, 0.07)), 0.012)
        s.blob(belly, ell((0, 0.32, 0.27), (0.075, 0.055, 0.06)), 0.01)
        cheeks(s, 0.1, 0.34, 0.2, 0.042)
        t.skin(s, size=0.9, c=(0, 0.4, 0), mat="velvet")
        eyes(t, b, s, 0.078, 0.395, 0.037, brow=None, front=0.45)
        p, n = onto(s.d, 0, 0.352, 2)
        t.puffy("heart", p, 0.017, "#ff7f9f", "head", face_to(n), 0.45, "gloss")
        for q in S2:
            t.tube(spline([(0, 0.336, p[2] + 0.002), (q * 0.012, 0.322, p[2] - 0.001), (q * 0.03, 0.325, p[2] - 0.009)], 8), 0.0035, "#b0506a", "head", seg=5)
            for k in (-1, 0, 1):
                t.tube([(q * 0.045, 0.335 + k * 0.008, 0.262), (q * 0.13, 0.338 + k * 0.024, 0.255)], 0.0014, "#f4e6e0", "head", seg=4)
        b["tail1"] = ("body", (0, 0.17, -0.27))
        rng = np.random.default_rng(1)
        t.shape(lambda q: dot(q, (0, 0.18, -0.29)) - 0.058 + 0.006 * np.sin(q[:, 0] * 110) * np.sin(q[:, 1] * 100) * np.sin(q[:, 2] * 105), "#ffffff", "tail1", vox=0.01, mat="velvet", near=((0, 0.18, -0.29), 0.09))
        return t.build(b)
    return f


def tortoise():
    skin_, dark = "#a9d07a", "#7fae58"
    t, s = Toy("zooTortoise"), Skin(skin_, k=0.07, vox=0.017)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.25, 0)), "neck1": ("body", (0, 0.27, 0.42)), "head": ("neck1", (0, 0.36, 0.66))}
    s.add(cap((0, 0.27, 0.35), (0, 0.38, 0.7), 0.13, 0.105), "neck1", 0.05)
    s.add(ell((0, 0.44, 0.78), (0.165, 0.15, 0.17)), "head", 0.05)
    s.add(ell((0, 0.4, 0.89), (0.115, 0.09, 0.095)), "head", 0.05)
    for q in S2:
        for m, z in (("F", 0.33), ("B", -0.36)):
            n = m + LR[q]
            b["leg" + n] = ("root", (q * 0.3, 0.24, z))
            s.add(cap((q * 0.3, 0.24, z), (q * 0.4, 0.1, z * 1.12), 0.12, 0.1), "leg" + n, 0.05)
            s.add(ell((q * 0.41, 0.055, z * 1.14 + 0.02), (0.115, 0.06, 0.125)), "leg" + n, 0.04)
            for k in (-1, 0, 1):
                t.ball((q * 0.41 + k * 0.055, 0.035, z * 1.14 + 0.13 - abs(k) * 0.02), (0.024, 0.024, 0.016), CREAM, "leg" + n, "gloss", seg=8)
    b["tail1"] = ("body", (0, 0.18, -0.56))
    s.add(cap((0, 0.2, -0.5), (0, 0.13, -0.74), 0.06, 0.018), "tail1", 0.03)
    s.cut(lambda p: p[:, 1], 0.02)
    s.paint(dark, lambda p: 0.6 * (np.sin(p[:, 0] * 70) * np.sin(p[:, 1] * 70 + 1) * np.sin(p[:, 2] * 70) > 0.32) * (1 - step(0.3, 0.33, p[:, 1])))
    s.blob("#d9efae", ell((0, 0.34, 0.92), (0.13, 0.05, 0.13)), 0.015)
    cheeks(s, 0.13, 0.41, 0.86, 0.05)
    t.skin(s, size=1.2, c=(0, 0.4, 0))
    smile(t, b, s, 0.385, 0.078, 0.03, 0.055, 0.0075)
    eyes(t, b, s, 0.082, 0.485, 0.042, brow=dark, front=0.6)
    for q in S2:
        t.ball((q * 0.025, 0.435, 0.978), (0.007, 0.006, 0.005), "#5f8a45", "head", seg=6)
    # the shell: plates in rows, each a little dome with rings inside
    plates = [(0, 0.66, z) for z in (0.43, 0.15, -0.15, -0.43)] + [(q * 0.32, 0.5, z) for q in S2 for z in (0.36, 0.05, -0.27)] + [(q * 0.12, 0.42, z) for q in S2 for z in (0.6, -0.6)]
    P = []
    dome = ell((0, 0.2, 0), (0.55, 0.47, 0.66))
    for c in plates:
        d = unit(V(*c) - V(0, 0.2, 0))
        k = np.linspace(0, 0.9, 300)[:, None]
        P.append((V(0, 0.2, 0) + d * k)[np.argmax(dome(V(0, 0.2, 0) + d * k) > 0)])
    C = cells(P)
    def sh(p):
        a, e = C(p)
        w = e - a
        return smax(dome(p) - 0.03 * step(0.0, 0.13, w), 0.2 - p[:, 1], 0.04) * 0.8
    sk = Skin("#6b8f3e", k=0, vox=0.0165)
    sk.add(sh, "body")
    def m(p, lo, hi):
        a, e = C(p)
        return step(lo, hi, e - a)
    sk.paint("#a8743c", lambda p: m(p, 0.03, 0.045)); sk.paint("#d69a4e", lambda p: m(p, 0.075, 0.09)); sk.paint("#f4c877", lambda p: m(p, 0.15, 0.165)); sk.paint("#ffe2a4", lambda p: m(p, 0.225, 0.24))
    t.skin(sk, lo=(-0.62, 0.1, -0.74), hi=(0.62, 0.76, 0.74), mat="satin")
    n = 22
    for i in range(n):  # the rim
        a = TAU * (i + 0.5) / n
        t.ball((math.sin(a) * 0.53, 0.205, math.cos(a) * 0.635), (0.088, 0.045, 0.075), "#c98a45" if i % 2 else "#e8b260", "body", "satin", rot(ry=math.degrees(a)), seg=12)
    t.ball((0, 0.19, 0), (0.5, 0.06, 0.6), "#e9d59a", "body", seg=24)
    return t.build(b)


def sparrow():
    t, s = Toy("zooSparrow"), Skin("#b98050", k=0.05, vox=0.0052)
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 0.06, 0)), "head": ("body", (0, 0.135, 0.03))}
    s.add(ell((0, 0.095, 0), (0.062, 0.058, 0.08), rot(rx=-22)), "body")
    s.add(ell((0, 0.175, 0.045), (0.053, 0.05, 0.05)), "head", 0.035)
    b["tail1"] = ("body", (0, 0.09, -0.07))
    s.add(box((0, 0.085, -0.115), (0.02, 0.008, 0.05), 0.007, rot(rx=8)), "tail1", 0.02)
    s.blob("#fff0dc", ell((0, 0.085, 0.055), (0.055, 0.055, 0.05)), 0.008)
    s.blob("#fff0dc", ell((0, 0.165, 0.09), (0.052, 0.022, 0.035)), 0.006)
    s.blob("#7d4c2a", ell((0, 0.222, 0.035), (0.045, 0.022, 0.05)), 0.008)
    cheeks(s, 0.038, 0.168, 0.078, 0.014, k=0.85)
    t.skin(s, size=0.35, c=(0, 0.12, 0))
    for q in S2:
        n = LR[q]
        b["wing" + n] = ("body", (q * 0.055, 0.115, 0.02))
        w = Skin("#8f5a34", k=0.02, vox=0.005)
        w.add(ell((q * 0.064, 0.1, -0.025), (0.014, 0.036, 0.065), rot(rx=-14)), "wing" + n)
        w.paint("#fff0dc", lambda p: 0.8 * (np.sin((p[:, 2] + p[:, 1] * 0.5) * 230) > 0.75))
        t.skin(w, size=0.35, c=(0, 0.12, 0), ao=False)
        b["leg" + n] = ("root", (q * 0.025, 0.05, 0.005))
        t.tube([(q * 0.025, 0.055, 0.0), (q * 0.027, 0.006, 0.008)], 0.0042, "#ff9d4a", "leg" + n, seg=6)
        for k in (-1, 0, 1):
            t.tube([(q * 0.027, 0.005, 0.006), (q * 0.027 + k * 0.013, 0.004, 0.032 - abs(k) * 0.004)], 0.0038, "#ff9d4a", "leg" + n, seg=5)
    b["jaw"] = ("head", (0, 0.166, 0.085))
    t.shape(ell((0, 0.172, 0.1), (0.013, 0.009, 0.022)), "#ffb03d", "head", vox=0.0035, mat="gloss", near=((0, 0.172, 0.1), 0.035))
    t.shape(ell((0, 0.164, 0.097), (0.01, 0.005, 0.016)), "#ef8a2c", "jaw", vox=0.003, mat="gloss", near=((0, 0.164, 0.097), 0.03))
    eyes(t, b, s, 0.024, 0.19, 0.0125, z0=0.6, front=0.4)
    return t.build(b)


# ================================================================ pictures of animals for signs
def picture(t, kind, c, r, R=None):
    """a friendly animal head (or a paw) as a raised picture, r = its half size"""
    R = np.eye(3, dtype=F) if R is None else R
    C = V(*c)
    def o(x, y, z, rx, ry, col, rz=0.03, a=0, mat="gloss"):
        t.ball(C + R @ V(x, y, z) * r, (rx * r, ry * r, max(rz, 0.06) * r), col, None, mat, R @ rot(rz=a), seg=16 if max(rx, ry) > 0.2 else 8, rings=6 if max(rx, ry) > 0.2 else 4)
    def face(ex=0.24, ey=0.1, z=0.2, er=0.085):
        for q in S2:
            o(q * ex, ey, z, er, er * 1.15, INK); o(q * ex - 0.03, ey + 0.035, z + 0.06, er * 0.35, er * 0.35, "#ffffff")
            o(q * (ex + 0.12), ey - 0.22, z - 0.02, 0.1, 0.065, BLUSH)
    def smile(y=-0.32, w=0.13, z=0.24):
        t.tube([C + R @ V(k * w, y - 0.06 * (1 - k * k), z) * r for k in np.linspace(-1, 1, 7)], 0.028 * r, MOUTH, seg=5)
    if kind == "paw":
        o(0, -0.24, 0.05, 0.42, 0.34, "#ff6fa8", 0.14)
        for x, y in ((-0.5, 0.1), (-0.19, 0.38), (0.19, 0.38), (0.5, 0.1)):
            o(x, y, 0.05, 0.16, 0.2, "#ff6fa8", 0.12, -x * 40)
    elif kind == "giraffe":
        for q in S2:
            o(q * 0.62, 0.42, 0, 0.26, 0.11, "#ffd873", 0.08, q * 18); o(q * 0.2, 0.78, 0, 0.05, 0.24, "#ffd873", 0.05); o(q * 0.2, 0.98, 0.02, 0.09, 0.09, "#8a5434", 0.08)
        o(0, 0.12, 0.03, 0.47, 0.55, "#ffd873", 0.14); o(0, -0.38, 0.1, 0.36, 0.3, "#fff0d2", 0.16)
        for x, y, s in ((-0.28, 0.45, 0.1), (0.25, 0.5, 0.12), (0.0, 0.36, 0.08), (0.38, 0.22, 0.07), (-0.39, 0.17, 0.08)): o(x, y, 0.14, s, s, "#e58f45", 0.05)
        face(0.22, 0.06, 0.2); smile(-0.42, 0.14, 0.28)
    elif kind == "elephant":
        for q in S2: o(q * 0.66, 0.12, -0.02, 0.4, 0.5, "#aebbe6", 0.08); o(q * 0.68, 0.1, 0.05, 0.27, 0.36, "#ffb8d2", 0.05)
        o(0, 0.16, 0.05, 0.52, 0.55, "#aebbe6", 0.16)
        t.tube([C + R @ V(x, y, 0.2) * r for x, y in ((0, 0.0), (0, -0.35), (0.04, -0.62), (0.2, -0.76), (0.36, -0.68))], [0.17 * r, 0.14 * r, 0.12 * r, 0.1 * r, 0.09 * r], "#aebbe6", seg=10, mat="gloss")
        face(0.25, 0.22, 0.2)
    elif kind == "lion":
        for i in range(14):
            a = TAU * i / 14
            o(math.cos(a) * 0.62, math.sin(a) * 0.62, -0.02, 0.24, 0.24, "#e07f30" if i % 2 else "#f09a3c", 0.1)
        for q in S2: o(q * 0.4, 0.5, 0.05, 0.15, 0.15, "#ffc861", 0.1)
        o(0, 0, 0.06, 0.55, 0.53, "#ffc861", 0.16); o(0, -0.22, 0.16, 0.26, 0.18, "#fff0cc", 0.12); o(0, -0.12, 0.28, 0.09, 0.065, "#d9637a", 0.06)
        face(0.23, 0.1, 0.22); smile(-0.27, 0.12, 0.3)
    elif kind == "monkey":
        for q in S2: o(q * 0.6, 0.08, 0, 0.22, 0.24, "#a86a40", 0.08); o(q * 0.6, 0.08, 0.06, 0.13, 0.15, "#ffbfa0", 0.05)
        o(0, 0.06, 0.04, 0.56, 0.54, "#a86a40", 0.14)
        for q in S2: o(q * 0.19, 0.12, 0.12, 0.25, 0.27, "#ffdcb4", 0.08)
        o(0, -0.22, 0.14, 0.36, 0.25, "#ffdcb4", 0.12); face(0.19, 0.12, 0.2); smile(-0.24, 0.16, 0.28)
    elif kind == "penguin":
        o(0, 0, 0.02, 0.58, 0.64, "#3d4a78", 0.14)
        for q in S2: o(q * 0.2, 0.1, 0.1, 0.26, 0.32, "#ffffff", 0.08)
        o(0, -0.22, 0.1, 0.38, 0.3, "#ffffff", 0.08); face(0.2, 0.12, 0.2); o(0, -0.06, 0.24, 0.13, 0.085, "#ffa63d", 0.1)
    elif kind == "goat":
        for q in S2: o(q * 0.62, 0.2, 0, 0.27, 0.12, "#fff3e2", 0.07, -q * 18); o(q * 0.18, 0.66, 0, 0.07, 0.2, "#d8b48c", 0.06, -q * 12)
        o(0, 0.1, 0.04, 0.45, 0.5, "#fff3e2", 0.14); o(0, -0.32, 0.12, 0.28, 0.24, "#ffffff", 0.14); o(0.18, 0.42, 0.12, 0.2, 0.15, "#d9a066", 0.06); o(0, -0.24, 0.27, 0.07, 0.05, "#ff8fa0"); face(0.22, 0.1, 0.2); smile(-0.38, 0.1, 0.27)
    elif kind == "zebra":
        for q in S2: o(q * 0.32, 0.68, 0, 0.12, 0.24, "#fffdf8", 0.07, -q * 14)
        o(0, 0.14, 0.04, 0.43, 0.54, "#fffdf8", 0.14)
        for y, w in ((0.58, 0.2), (0.42, 0.13), (0.27, 0.07)): o(0, y, 0.17, w, 0.045, "#4b4458", 0.04)
        for q in S2:
            for y in (0.0, -0.14): o(q * 0.37, y + 0.02, 0.12, 0.11, 0.035, "#4b4458", 0.05, -q * 20)
        o(0, -0.38, 0.1, 0.32, 0.26, "#8a7f98", 0.15); face(0.2, 0.12, 0.2); smile(-0.42, 0.12, 0.28)
    return t


def medallion(t, kind, c, r, R=None, field="#fff6e6", rim=GOLD):
    R = np.eye(3, dtype=F) if R is None else R
    a = np.arange(28) / 28 * TAU
    slab(t, np.stack([np.cos(a), np.sin(a)], 1) * r, r * 0.16, field, c, R, "gloss", r * 0.03)
    t.tube((np.stack([np.cos(a), np.sin(a), 0 * a + 0.08], 1) * r) @ R.T + V(*c), r * 0.085, rim, seg=8, mat="metal", closed=True)
    return picture(t, kind, V(*c) + R @ V(0, -0.02 * r, r * 0.1), r * 0.72, R)


def sign(name, kind, board):
    """a wooden sign with the picture of who lives here; 1.35 high"""
    def f():
        t = Toy(name)
        for q in S2:
            lathe(t, [(0.05, 0), (0.045, 0.05), (0.04, 0.6), (0.038, 1.18), (0.05, 1.2), (0.05, 1.24), (0, 1.26)], WOOD2, (q * 0.31, 0, -0.03), 12)
            t.ball((q * 0.31, 1.285, -0.03), 0.045, GOLD, None, "metal", seg=12)
        A = [(-0.44, 0.52), (0.44, 0.52), (0.47, 0.56), (0.47, 1.08), (0.38, 1.17), (0, 1.27), (-0.38, 1.17), (-0.47, 1.08), (-0.47, 0.56)]
        slab(t, A, 0.07, WOOD3, (0, 0, 0.02), None, "gloss", 0.02, mid=(0, 0.88), side=WOOD)
        slab(t, np.array(A) * V(0.87, 0.82) + V(0, 0.16), 0.03, board, (0, 0, 0.055), None, "gloss", 0.01, mid=(0, 0.88))
        medallion(t, kind, (0, 0.88, 0.075), 0.275)
        q = np.array([(x, 0.555 + 0.02 * math.sin(i * 2), 0.085) for i, x in enumerate(np.linspace(-0.36, 0.36, 9))])
        blooms(t, q, np.tile(V(0, 0.1, 1), (9, 1)), 0.05, ["#ff8fc4", "#ffffff", "#ffd23f", "#b98cff"], 3)
        leaves(t, np.repeat(q, 3, 0) + V(0, 0, -0.01), np.tile(V(0, 0, 1), (27, 1)), 0.08, ("#4fae55", "#9fe07c"), 2)
        return t.build()
    return f


# ================================================================ things of the zoo
def gate():
    """the gate: pillars at x = +-2.1, the opening 3.4 wide; 4.6 high with its flags' poles"""
    t = Toy("zooGate")
    for q in S2:
        x = q * 2.1
        bx(t, (x, 0.12, 0), (0.52, 0.12, 0.45), "#cbb7e0", 0.05)
        for i in range(5):
            bx(t, (x, 0.5 + i * 0.5, 0), (0.41, 0.245, 0.35), ("#ffcf66", "#ff9cc6")[i % 2], 0.05, low=("#ffb84a", "#ff84b6")[i % 2])
        bx(t, (x, 2.78, 0), (0.5, 0.07, 0.43), WHITE, 0.03)
        bx(t, (x, 2.89, 0), (0.43, 0.06, 0.36), GOLD, 0.02, "metal")
        medallion(t, "paw", (x, 1.55, 0.36), 0.29, field="#ffffff")
        for k in (0.5, 2.5):
            for a, e in ((-0.28, "#8e6bff"), (0, "#4fc0e8"), (0.28, "#8e6bff")):
                t.jewel((x + a, k, 0.35), 0.055, e, None, None, "round")
        P = spline([(x + q * 0.38, 0.1, 0.36), (x + q * 0.2, 0.8, 0.4), (x - q * 0.3, 1.1, 0.4), (x - q * 0.36, 2.0, 0.4), (x + q * 0.1, 2.4, 0.4), (x + q * 0.38, 2.75, 0.44)], 60)
        t.tube(P, 0.016, "#5f9a4c", seg=5)
        k = np.linspace(0.02, 0.98, 70)
        Q = along(P, k) + np.random.default_rng(3).normal(size=(70, 3)).astype(F) * V(0.05, 0.05, 0.012)
        leaves(t, Q, np.tile(V(0, 0.2, 1), (70, 1)), 0.13, ("#4fae55", "#a8e47e"), 5)
        roses(t, along(P, np.linspace(0.05, 0.97, 11)) + V(0, 0, 0.03), np.tile(V(0, 0.1, 1), (11, 1)), 0.075, 4)
        # the open gate wings, golden bars
        for i in range(7):
            u = i / 6
            c = V(x - q * (0.42 + 0.28 * u), 0, -0.25 - 0.95 * u)
            h = 1.7 - 0.45 * math.sin(u * math.pi / 2)
            t.tube([c + V(0, 0.1, 0), c + V(0, h, 0)], 0.022, GOLD, seg=6, mat="metal")
            t.ball(c + V(0, h + 0.03, 0), 0.042, "#ff6fae", None, "gloss", seg=8)
        for y in (0.2, 1.05):
            t.tube([V(x - q * 0.42, y, -0.25), V(x - q * 0.7, y, -1.2)], 0.026, GOLD, seg=6, mat="metal")
        t.puffy("heart", V(x - q * 0.56, 0.62, -0.72), 0.17, "#ff6fae", None, rot(ry=-q * 74), 0.2, "gloss")
    # the arch: a band of green with animal pictures
    a = np.linspace(0, math.pi, 41)
    O = np.stack([np.cos(a) * 2.42, 2.72 + np.sin(a) * 1.62], 1)
    I = np.stack([np.cos(a) * 1.72, 2.72 + np.sin(a) * 0.98], 1)
    def band(u, v, z=0.13):
        i = u * 40
        k = np.clip(i.astype(int), 0, 39); f = (i - k)[:, None]
        o_, i_ = O[k] * (1 - f) + O[k + 1] * f, I[k] * (1 - f) + I[k + 1] * f
        q = i_ * (1 - v[:, None]) + o_ * v[:, None]
        return np.stack([q[:, 0], q[:, 1], np.full(len(u), z, dtype=F)], 1)
    t.grid(band, 60, 2, "#46b8a0", mat="gloss", centre=(0, 2.7, -5)); t.grid(lambda u, v: band(u, v, -0.13), 60, 2, "#3aa58e", mat="gloss", centre=(0, 2.7, 5))
    for E, w in ((O, 0.075), (I, 0.06)):
        t.tube(np.concatenate([E, np.zeros((41, 1))], 1), [w * 2.0] * 41, "#ffe08a", seg=10, mat="gloss")
        t.beads(np.concatenate([E, np.full((41, 1), w * 2.0)], 1), 0.03, 0.17, "#ffffff", mat="pearl", seg=8)
    for ang, kind, col in ((160, "monkey", "#ffd98a"), (125, "giraffe", "#c6ecff"), (90, "lion", "#ffe3f0"), (55, "elephant", "#fff2b8"), (20, "penguin", "#ffd0e4")):
        r = math.radians(ang)
        c = V(math.cos(r) * 2.07, 2.72 + math.sin(r) * 1.3, 0.15)
        medallion(t, kind, c, 0.36 if ang == 90 else 0.31, field=col)
    for i, ang in enumerate((142.5, 107.5, 72.5, 37.5)):
        r = math.radians(ang)
        t.puffy("star" if i % 2 else "heart", (math.cos(r) * 2.07, 2.72 + math.sin(r) * 1.3, 0.13), 0.11, "#ffe08a", None, rot(rz=ang - 90), 0.3, "gloss")
    bunting(t, (-1.85, 2.62, 0.05), (1.85, 2.62, 0.05), 0.16, 13, ["#ff5c9a", "#ffd23f", "#5fb8ff", "#7fd46a", "#b98cff"], 0.2)
    return t.build()


def fence():
    """a wooden rail fence, x -1..1, 0.72 high; pieces join"""
    t = Toy("zooFence")
    for y in (0.28, 0.54):
        t.tube([(-1.0, y, 0), (-0.4, y + 0.012, 0), (0.3, y - 0.008, 0), (1.0, y, 0)], 0.036, WOOD, seg=8, mat="gloss")
    for x in (-0.98, 0):
        lathe(t, [(0.062, 0), (0.056, 0.3), (0.054, 0.66), (0.066, 0.68), (0.06, 0.715), (0, 0.735)], [WOOD2, WOOD2, WOOD, WOOD3, WOOD3, WOOD3], (x, 0, 0), 12)
        for y in (0.28, 0.54):
            t.tube(ring_path(0.062, 0.062, 14, (x, y, 0), "xz"), 0.012, "#fff0cf", seg=5, closed=True)
    return t.build()


def rock_shape(blobs, k=0.18, lump=0.02):
    f0 = union(*[ell(c, r) for c, r in blobs], k=k)
    return lambda p: np.maximum(f0(p) + lump * (np.sin(p[:, 0] * 4.1 + p[:, 1] * 2) * np.sin(p[:, 2] * 3.7 + 1) + 0.5 * np.sin(p[:, 0] * 9 + p[:, 2] * 7)), -p[:, 1] - 0.05) * 0.8


def strata(c0, c1, c2, n=5.0):
    return [(c1, lambda p: 0.8 * (np.sin((p[:, 1] + 0.05 * np.sin(p[:, 0] * 2.3)) * TAU * n * 0.5) * 0.5 + 0.5)), (c2, lambda p: step(0.35, 0.75, p[:, 1]) * 0.6)]


def rock():
    """a round boulder, 1.3 wide, with moss and flowers"""
    t = Toy("zooRock")
    f = rock_shape([((0, 0.2, 0), (0.62, 0.42, 0.45)), ((0.42, 0.12, 0.12), (0.34, 0.28, 0.3)), ((-0.45, 0.1, 0.1), (0.3, 0.24, 0.28))])
    t.shape(f, "#b9adc8", vox=0.05, lo=(-0.9, -0.05, -0.6), hi=(0.9, 0.75, 0.6), adapt=0.05, mat="skin", paint=strata("", "#cfc5da", "#e6deee"))
    P, N = surface(f, (-0.9, 0, -0.6), (0.9, 0.75, 0.6), 60, 0.04, 2, keep=lambda p: (p[:, 1] > 0.4) & (p[:, 0] < 0.1), gap=0.05)
    leaves(t, P, N, 0.09, ("#5fb35a", "#a8e47e"), 1, stick=0.2)
    P, N = surface(f, (-0.9, 0, -0.6), (0.9, 0.75, 0.6), 9, 0.04, 7, keep=lambda p: (p[:, 1] < 0.35) & (p[:, 2] > 0.1), gap=0.18)
    blooms(t, P + N * 0.02, N, 0.05, ["#ffffff", "#ffb3d6"], 1)
    return t.build()


def lion_rock():
    """the lion's sunny ledge: its flat top is at y 0.72, x -1.7..1.5; 3.8 wide"""
    t = Toy("zooLionRock")
    f0 = union(ell((0, 0.2, -0.1), (1.95, 0.75, 1.15)), ell((-1.3, 0.1, 0.3), (0.9, 0.6, 0.8)), ell((1.35, 0.1, 0.2), (0.95, 0.62, 0.85)), ell((-1.5, 0.7, -0.95), (0.7, 0.95, 0.5)), k=0.25)
    f = lambda p: np.maximum(np.maximum(f0(p) + 0.03 * (np.sin(p[:, 0] * 4 + p[:, 1] * 3) * np.sin(p[:, 2] * 4 + 1)), -p[:, 1] - 0.05), np.where(p[:, 2] > -0.8 + 0 * p[:, 0], smax(f0(p), p[:, 1] - 0.72, 0.1), -9)) * 0.8
    t.shape(f, "#e2b078", vox=0.055, lo=(-2.5, -0.05, -1.7), hi=(2.5, 1.75, 1.4), adapt=0.04, paint=[("#efc896", lambda p: 0.8 * (np.sin((p[:, 1] + 0.04 * np.sin(p[:, 0] * 2.3)) * TAU * 3.2) * 0.5 + 0.5)), ("#ffe2b4", lambda p: step(0.6, 0.72, p[:, 1]) * 0.8)])
    rng = np.random.default_rng(4)
    for i in range(14):
        a = rng.uniform(-1.2, 1.2)
        r = rng.uniform(0.06, 0.16)
        t.ball((math.sin(a) * 2.35, r * 0.4, math.cos(a) * 1.45), (r * 1.2, r * 0.75, r), "#e8bd88" if i % 2 else "#d8a468", seg=10)
    for x, z in ((-2.1, 0.75), (2.05, 0.7), (0.9, 1.25)):
        for i in range(9):
            a = i * 2.4
            t.lock([(x, 0, z), (x + math.cos(a) * 0.05, 0.18, z + math.sin(a) * 0.05), (x + math.cos(a) * 0.16, 0.34 + 0.05 * (i % 3), z + math.sin(a) * 0.12)], 0.018, "#c9b04e", None, out=lambda q: np.tile(V(0, 0.2, 1), (len(q), 1)), tip="#f2e08a", seg=4, mat="satin")
    return t.build()


ICE_TOP = 0.95
ice_y = lambda x: ICE_TOP * (1 - step(-0.55, 1.75, x)) - 0.12 * step(1.2, 2.1, x)


def ice_rock():
    """the penguins' rock: flat top (y 0.95) for x < -0.5, then a slide down to the water at x 1.75 (src/zoo.js has the same curve: iceY)"""
    t = Toy("zooIceRock")
    f0 = lambda p: p[:, 1] - ice_y(p[:, 0]) + 0.07 * np.exp(-((p[:, 2] / 0.42) ** 4)) * step(-0.6, 0.0, p[:, 0])
    side = lambda p: np.hypot(np.maximum(np.abs(p[:, 0] + 1.6) - 2.9, 0), 0) + 0 * p[:, 0]
    def f(p):
        half = 0.85 + 0.14 * np.sin(p[:, 0] * 2.1) + 0.55 * np.clip(ICE_TOP - p[:, 1], 0, 2) * 0.7
        d = smax(f0(p), np.abs(p[:, 2]) - half, 0.22)
        d = smax(d, -4.6 - p[:, 0] - 0.25 * (ICE_TOP - p[:, 1]), 0.3)
        d = smax(d, p[:, 0] - 2.2, 0.05)
        return np.maximum(d + 0.025 * np.sin(p[:, 0] * 5 + p[:, 1] * 6) * np.sin(p[:, 2] * 5) * (1 - step(0.55, 0.85, 1.0 * (np.abs(p[:, 2]) < 0.7) * (f0(p) > -0.12))), -p[:, 1] - 0.05) * 0.75
    t.shape(f, "#a9c6ec", vox=0.055, lo=(-5.0, -0.05, -1.9), hi=(2.3, 1.1, 1.9), adapt=0.02, mat="gloss",
            paint=[("#c6dcf8", lambda p: 0.8 * (np.sin((p[:, 1] + 0.05 * np.sin(p[:, 0] * 2.3)) * TAU * 3) * 0.5 + 0.5)), ("#ffffff", lambda p: step(-0.14, -0.05, f0(p))), ("#cfeaff", lambda p: step(-0.14, -0.05, f0(p)) * step(-0.3, 0.2, p[:, 0]) * (1 - step(0.3, 0.42, np.abs(p[:, 2]))))])
    # snow cushions along the front edge
    for i, x in enumerate(np.linspace(-4.3, -0.9, 9)):
        t.ball((x, 0.93, 0.86 + 0.1 * math.sin(i * 2)), (0.3, 0.09 + 0.02 * (i % 3), 0.17), "#ffffff", seg=12)
    return t.build()


def pool():
    """an oval pool, water at y 0.05, 4.4 x 2.4 inside; a rim of round stones"""
    t = Toy("zooPool")
    a = np.linspace(0, 1, 2)
    def water(u, v):
        w = u * TAU
        return np.stack([np.cos(w) * 2.3 * v, 0.05 + 0 * u, np.sin(w) * 1.3 * v], 1)
    t.grid(water, 48, 8, lambda u, v, p: mix("#3fa9e8", "#a6ecf6", step(0.35, 1.0, v + 0.04 * np.sin(u * TAU * 6))), closed=True, mat="gloss", centre=(0, -5, 0))
    rng = np.random.default_rng(1)
    n = 38
    for i in range(n):
        w = TAU * i / n
        r = rng.uniform(0.85, 1.2)
        t.ball((math.cos(w) * 2.36, 0.05, math.sin(w) * 1.36), (0.2 * r, 0.11 * r, 0.16 * r), ("#d9cfe4", "#c4b8d6", "#ece5f2", "#cfd8ea")[i % 4], None, "skin", rot(ry=-math.degrees(w) + 90), seg=12)
    return t.build()


def big_tree():
    """the giraffe's tree: a slim trunk and a flat crown, its left edge (x -1.35, y 3.2) hangs low enough to nibble"""
    t = Toy("zooTree")
    f = union(cap((0, 0, 0), (0.08, 1.5, 0), 0.2, 0.13), cap((0.08, 1.4, 0), (-0.55, 2.8, 0.05), 0.11, 0.07), cap((0.08, 1.45, 0), (0.65, 2.9, -0.05), 0.11, 0.07), cap((0.08, 1.5, 0), (0.1, 3.0, 0.1), 0.1, 0.06), ell((0, 0, 0), (0.34, 0.14, 0.34)), k=0.16)
    t.shape(f, "#a8734c", vox=0.05, adapt=0.05, lo=(-0.8, 0, -0.4), hi=(0.9, 3.1, 0.4), paint=[("#c98f60", lambda p: 0.6 * (0.5 + 0.5 * np.sin(p[:, 0] * 45 + np.sin(p[:, 1] * 6) * 2)))])
    bl = [((0, 3.25, 0), (1.15, 0.38, 0.85)), ((-0.95, 3.05, 0.1), (0.55, 0.3, 0.5)), ((1.0, 3.1, 0.0), (0.6, 0.32, 0.55)), ((0.2, 3.55, 0), (0.75, 0.3, 0.6))]
    g = union(*[ell(c, r) for c, r in bl], k=0.12)
    lo, hi = (-1.7, 2.6, -1.0), (1.8, 4.0, 1.0)
    t.shape(g, "#4aa556", vox=0.12, adapt=0, lo=lo, hi=hi, paint=[("#7ccf6a", lambda p: step(2.9, 3.7, p[:, 1]))])
    P, N = surface(g, lo, hi, 900, 0.055, 1, gap=0.05)
    k = P[:, 1] + N[:, 1] * 0.3 > 3.2
    leaves(t, P[k], N[k], 0.2, ("#5fbf63", "#c0ef90"), 1); leaves(t, P[~k], N[~k], 0.2, ("#3d9a58", "#86d36c"), 2)
    q, n = surface(g, lo, hi, 16, 0.08, 5, gap=0.4)
    blooms(t, q + n * 0.08, n, 0.09, ["#fff3b0", "#ffffff"], 1)
    return t.build()


def twig():
    """a small branch with leaves, its stalk at the origin, growing towards +x: what the giraffe pulls off"""
    t = Toy("zooTwig")
    P = spline([(0, 0, 0), (0.16, 0.03, 0), (0.34, 0.01, 0.02)], 12)
    t.tube(P, 0.011, "#a8734c", seg=5)
    Q = np.repeat(along(P, np.linspace(0.25, 1, 7)), 2, 0)
    leaves(t, Q, np.array([(0.2, 0.6 * (1 if i % 2 else -1), 0.7) for i in range(14)]), 0.17, ("#4fae55", "#b5ea88"), 3, down=0.0, stick=0.6)
    return t.build()


BOUGH = [(-3.7, 2.7, -0.1), (-2.6, 3.12, 0), (-1.2, 3.3, 0), (0.4, 3.24, 0), (2.0, 3.36, 0), (3.4, 3.0, -0.1)]


def monkey_tree():
    """two old trunks and one long bough between them (its line: BOUGH, in src/zoo.js too); a lower branch on each side to sit on"""
    t = Toy("zooMonkeyTree")
    B = spline(BOUGH, 26)
    fs = [cap(B[i], B[i + 1], 0.17 - 0.0 * i, 0.17) for i in range(25)]
    for q, x in ((-1, -3.9), (1, 3.7)):
        fs += [cap((x, 0, -0.3), (x - q * 0.1, 1.6, -0.25), 0.36, 0.27), cap((x - q * 0.1, 1.6, -0.25), (x - q * 0.25, 3.0, -0.12), 0.27, 0.19), ell((x, 0, -0.3), (0.62, 0.24, 0.55)), cap((x - q * 0.25, 3.0, -0.12), (x + q * 0.35, 4.2, -0.2), 0.17, 0.09)]
        fs += [cap((x - q * 0.1, 1.55, -0.2), (x - q * 1.35, 1.72, 0.12), 0.13, 0.085)]
    f = union(*fs, k=0.14)
    t.shape(f, "#a06a44", vox=0.055, adapt=0.05, lo=(-4.7, 0, -0.95), hi=(4.5, 4.4, 0.4), paint=[("#c48d5e", lambda p: 0.65 * (0.5 + 0.5 * np.sin((p[:, 0] + p[:, 2]) * 26 + np.sin(p[:, 1] * 5) * 2.5 + p[:, 1] * 3))), ("#8ccf6a", lambda p: 0.7 * step(0.6, 0.95, grad(f, p)[:, 1]) * (np.sin(p[:, 0] * 5) > 0.1))])
    bl = [((-4.0, 4.2, -0.4), (1.15, 0.7, 0.7)), ((-2.5, 3.95, -0.45), (0.85, 0.45, 0.55)), ((3.8, 4.2, -0.4), (1.15, 0.7, 0.7)), ((2.4, 4.05, -0.45), (0.85, 0.45, 0.55)), ((0, 4.0, -0.6), (1.1, 0.4, 0.5))]
    g = union(*[ell(c, r) for c, r in bl], k=0.1)
    lo, hi = (-5.3, 3.2, -1.2), (5.1, 5.1, 0.4)
    t.shape(g, "#46a058", vox=0.16, adapt=0, lo=lo, hi=hi, paint=[("#7ccf6a", lambda p: step(3.6, 4.8, p[:, 1]))])
    P, N = surface(g, lo, hi, 1100, 0.07, 1, gap=0.06, keep=lambda p: p[:, 2] > -0.75)
    leaves(t, P, N, 0.24, ("#4bb05c", "#b0e884"), 1)
    # hanging vines with flowers
    for x, L in ((-3.2, 0.9), (-1.75, 0.5), (1.3, 0.55), (2.85, 0.85)):
        y = 3.1
        V_ = spline([(x, y + 0.1, 0.14), (x + 0.04, y - L * 0.5, 0.18), (x - 0.03, y - L, 0.16)], 14)
        t.tube(V_, 0.013, "#5f9a4c", seg=5)
        Q = np.repeat(along(V_, np.linspace(0.1, 1, 9)), 2, 0)
        leaves(t, Q, np.array([((1 if i % 2 else -1), 0.2, 0.7) for i in range(18)]), 0.13, ("#4fae55", "#b5ea88"), 3)
        blooms(t, along(V_, [0.45, 1.0]) + V(0, 0, 0.04), np.tile(V(0, 0, 1), (2, 1)), 0.08, ["#ffb3d6", "#ffd23f"], int(x * 3 + 20))
    return t.build()


def rope_():
    """a rope hanging from y 0 down to -1.7, knots at -1.05 and at the end"""
    t = Toy("zooRope")
    k = np.linspace(0, 1, 60)
    for i in range(3):
        a = k * TAU * 9 + i * TAU / 3
        t.tube(np.stack([np.cos(a) * 0.015, -1.7 * k, np.sin(a) * 0.015], 1), 0.019, ("#e8c88e", "#d9b271", "#f3dba8")[i], seg=5, mat="satin")
    t.tube(ring_path(0.185, 0.185, 24, (0, -0.02, 0), "xy"), 0.034, "#e8c88e", seg=7, closed=True, mat="satin")
    for y in (-1.05, -1.7):
        t.ball((0, y, 0), (0.058, 0.05, 0.058), "#f3dba8", None, "satin", seg=12)
    tuft(t, (0, -1.72, 0), (0, -1, 0), 0.13, 0.02, 7, "#e8c88e", None, "#fff0cc", 0.2, 1)
    return t.build()


def tyre():
    """a swing made of a tyre, hanging from y 0 on a rope; the ring's middle at y -1.35"""
    t = Toy("zooTyre")
    t.tube([(0, 0, 0), (0, -1.0, 0)], 0.026, "#e8c88e", seg=7, mat="satin")
    A = ring_path(0.3, 0.3, 40, (0, -1.35, 0), "xy")
    t.tube(A, 0.105, "#6a6480", seg=14, closed=True, mat="gloss")
    t.tube(ring_path(0.31, 0.31, 40, (0, -1.35, 0.082), "xy"), 0.016, "#ffffff", seg=5, closed=True, mat="gloss")
    for i in range(24):
        a = TAU * i / 24
        t.ball((math.cos(a) * 0.405, -1.35 + math.sin(a) * 0.405, 0), (0.016, 0.02, 0.07), "#544e68", R=rot(rz=math.degrees(a)), seg=6)
    return t.build()


def barn():
    """the children's zoo barn: 3.2 wide, 3 high, its door (1.1 wide) in the middle of the front at z 0; the house lies behind"""
    t = Toy("zooBarn")
    red, red2 = "#ff7f86", "#f0626e"
    G = [(-1.6, 0), (1.6, 0), (1.6, 1.55), (1.1, 2.35), (0, 2.9), (-1.1, 2.35), (-1.6, 1.55)]
    slab(t, G, 2.0, red, (0, 0, -1.02), None, "gloss", 0.02, mid=(0, 1.2), side=red2)
    for i in range(13):
        x = -1.44 + 0.24 * i
        top = np.interp(abs(x), [0, 1.1, 1.6], [2.9, 2.35, 1.55]) - 0.06
        bx(t, (x, top / 2, 0.0), (0.1, top / 2, 0.012), "#ff8d93" if i % 2 else "#ff7680", 0.008, "gloss")
    # the roof
    R0 = [(-1.86, 1.32), (-1.2, 2.44), (0, 3.04), (1.2, 2.44), (1.86, 1.32)]
    for i in range(4):
        a, b_ = V(*R0[i], 0), V(*R0[i + 1], 0)
        d = unit(b_ - a); n = V(-d[1], d[0], 0); L = float(np.linalg.norm(b_ - a))
        rows = max(3, int(L / 0.24))
        for r in range(rows):
            c = a + d * L * (r + 0.5) / rows + n * 0.04 + V(0, 0, -0.95)
            bx(t, c, (L / rows * 0.56, 0.032, 1.18), ("#8fd0ea", "#7cc2e2", "#a6def2")[(r + i) % 3], 0.02, "gloss", rot(rz=math.degrees(math.atan2(d[1], d[0]))))
        t.tube([a + V(0, 0, 0.25), b_ + V(0, 0, 0.25)], 0.05, WHITE, seg=8, mat="gloss")
    # door: two halves with crosses, open upper heart window
    bx(t, (0, 0.72, 0.03), (0.62, 0.74, 0.03), WHITE, 0.02, "gloss")
    bx(t, (0, 0.68, 0.055), (0.54, 0.67, 0.02), "#7a4a50", 0.01)
    for q in S2:
        R = rot(ry=q * 62)
        h = V(q * 0.56, 0, 0.09)
        bx(t, h + R @ V(q * 0.27, 0.68, 0), (0.27, 0.64, 0.022), "#ff9aa0", 0.012, "gloss", R)
        for z in S2:
            for y in (0.09, 0.68, 1.27):
                bx(t, h + R @ V(q * 0.27, y, z * 0.026), (0.27, 0.045, 0.012), WHITE, 0.008, "gloss", R)
            for s2 in S2:
                for y in (0.385, 0.975):
                    bx(t, h + R @ V(q * 0.27, y, z * 0.026), (0.34, 0.032, 0.009), WHITE, 0.006, "gloss", R @ rot(rz=s2 * 44))
    t.puffy("heart", (0, 2.02, 0.03), 0.34, WHITE, None, None, 0.14, "gloss"); t.puffy("heart", (0, 2.02, 0.07), 0.23, "#ffe08a", None, None, 0.14, "gloss")
    for q in S2:
        bx(t, (q * 1.08, 1.02, 0.03), (0.26, 0.27, 0.025), WHITE, 0.015, "gloss"); bx(t, (q * 1.08, 1.02, 0.048), (0.2, 0.21, 0.015), "#bfe8ff", 0.01, "gloss")
        bx(t, (q * 1.08, 1.02, 0.06), (0.2, 0.014, 0.012), WHITE, 0.006); bx(t, (q * 1.08, 1.02, 0.06), (0.014, 0.21, 0.012), WHITE, 0.006)
        bx(t, (q * 1.08, 0.71, 0.1), (0.28, 0.07, 0.08), WOOD, 0.02, "gloss")
        P = np.array([(q * 1.08 + x, 0.8 + 0.03 * (i % 2), 0.12 + 0.03 * (i % 3)) for i, x in enumerate(np.linspace(-0.24, 0.24, 8))])
        leaves(t, np.repeat(P, 3, 0), np.tile(V(0, 0.7, 0.7), (24, 1)), 0.1, ("#4fae55", "#a8e47e"), 2); blooms(t, P + V(0, 0.03, 0.03), np.tile(V(0, 0.4, 1), (8, 1)), 0.06, ["#ffd23f", "#ffffff", "#b98cff"], 4)
    lathe(t, [(0.02, 0), (0.02, 0.4)], GOLD, (0, 3.05, 0.1), 8, "metal")
    t.puffy("star", (0, 3.42, 0.1), 0.24, GOLD, None, None, 0.3, "metal")
    return t.build()


def hay():
    """a bale of hay 0.8 x 0.42 x 0.45"""
    t = Toy("zooHay")
    bx(t, (0, 0.21, 0), (0.39, 0.205, 0.22), "#f2cf6a", 0.05, "satin", low="#d9ae48")
    rng = np.random.default_rng(2)
    n = 330
    f = rng.integers(0, 5, n)
    P, N = np.empty((n, 3), dtype=F), np.empty((n, 3), dtype=F)
    for i in range(n):
        u, v = rng.uniform(-0.95, 0.95, 2)
        P[i], N[i] = [((0.39, 0.21 + v * 0.2, u * 0.21), (1, 0, 0)), ((-0.39, 0.21 + v * 0.2, u * 0.21), (-1, 0, 0)), ((u * 0.38, 0.415, v * 0.21), (0, 1, 0)), ((u * 0.38, 0.21 + v * 0.2, 0.22), (0, 0, 1)), ((u * 0.38, 0.415, v * 0.21), (0, 1, 0))][f[i]]
    leaves(t, P - N * 0.01, N, 0.12, ("#dcae44", "#ffeb9c"), 3, wide=0.06, down=0.0, stick=0.35, fine_=False)
    for x in (-0.17, 0.17):
        t.tube([(x, 0.0, 0.226), (x, 0.42, 0.226), (x, 0.422, -0.226), (x, 0, -0.226)], 0.012, "#ff8fc0", seg=5, mat="satin")
    return t.build()


def trough():
    """a feeding trough with greens and carrots, 1.0 wide, 0.36 high"""
    t = Toy("zooTrough")
    for q in S2:
        slab(t, [(-0.2, 0.0), (0.2, 0.0), (0.27, 0.34), (-0.27, 0.34)], 0.05, WOOD2, (q * 0.46, 0.0, 0), rot(ry=90), mid=(0, 0.17))
        bx(t, (0, 0.2, q * 0.2), (0.45, 0.14, 0.02), WOOD, 0.012, "gloss", rot(rx=q * 14))
    bx(t, (0, 0.09, 0), (0.45, 0.02, 0.17), WOOD2, 0.01)
    rng = np.random.default_rng(3)
    P = np.stack([rng.uniform(-0.42, 0.42, 90), rng.uniform(0.24, 0.31, 90), rng.uniform(-0.18, 0.18, 90)], 1)
    leaves(t, P, np.tile(V(0, 1, 0.2), (90, 1)), 0.17, ("#4fae55", "#c6f090"), 3, wide=0.4)
    for i, (x, z, a) in enumerate(((-0.28, 0.06, 30), (-0.02, 0.1, -40), (0.26, 0.04, 70), (0.1, -0.08, 10))):
        carrot_at(t, V(x, 0.33, z), rot(ry=a) @ rot(rz=80), 0.2)
    return t.build()


def carrot_at(t, c, R, L):
    """tip down along -y of R"""
    lathe(t, [(0.002, 0), (0.09 * L, 0.12 * L), (0.17 * L, 0.55 * L), (0.185 * L, 0.85 * L), (0.14 * L, 0.97 * L), (0, L)], "#ff9238", c, 12, "gloss", R=R)
    for y in (0.35, 0.6, 0.8):
        t.tube([V(*c) + R @ V(math.sin(a) * 0.17 * L * (0.75 + y * 0.32), y * L, math.cos(a) * 0.17 * L * (0.75 + y * 0.32)) for a in np.linspace(-0.6, 0.7, 6)], 0.012 * L, "#e87424", seg=4)
    for i in range(5):
        a = i * TAU / 5
        t.lock([V(*c) + R @ V(0, L * 0.95, 0), V(*c) + R @ V(math.sin(a) * 0.1 * L, L * 1.25, math.cos(a) * 0.1 * L), V(*c) + R @ V(math.sin(a) * 0.3 * L, L * 1.5, math.cos(a) * 0.3 * L)], 0.055 * L, "#4fae55", None, out=lambda q: np.tile(V(0, 0, 1), (len(q), 1)), tip="#9fe07c", seg=5, mat="satin")


def carrot():
    """a carrot 0.28 long, tip at the origin, growing towards +y"""
    t = Toy("zooCarrot")
    carrot_at(t, V(0, 0, 0), np.eye(3, dtype=F), 0.22)
    return t.build()


def lettuce():
    """a crinkled lettuce leaf 0.42 long, its stalk at the origin, towards +z, lying at y 0"""
    t = Toy("zooLettuce")
    def leaf(u, v):
        w = (u - 0.5) * 2
        W = 0.13 * np.sin(np.clip(v * 0.92 + 0.08, 0, 1) * math.pi) ** 0.6 * (1 + 0.1 * np.sin(v * 30))
        return np.stack([w * W, 0.02 + 0.05 * np.abs(w) ** 1.5 + 0.02 * np.sin(v * 22 + 2 * w) * np.abs(w) + 0.05 * v * v, 0.42 * v], 1)
    def col(u, v, p):
        w = np.abs(u - 0.5) * 2
        c = mix("#d9f7a0", "#7fcf52", step(0.05, 0.5, w))
        return c * (0.9 + 0.12 * np.cos((v * 0.8 - w * 0.4) * 60))[:, None]
    t.grid(leaf, 18, 26, col, mat="satin", centre=lambda p: p - V(0, 1, 0))
    t.tube([(0, 0.02, 0), (0, 0.022, 0.2), (0, 0.06, 0.38)], 0.012, "#eefcc8", seg=6, r1=0.004, mat="satin")
    return t.build()


def wash():
    """the outdoor wash place: a long basin (x -1.35..1.35), its rim at y 0.66, middle at z 0; four taps on the side of the reader, the
    water falls at x -1.0, -0.33, 0.33, 1.0, z -0.02 from y 0.93; children stand behind it"""
    t = Toy("zooWash")
    n = 56
    def plan(a, w, d):
        c, s = np.cos(a), np.sin(a)
        return np.stack([np.sign(c) * np.abs(c) ** 0.45 * w, 0 * a, np.sign(s) * np.abs(s) ** 0.6 * d], 1)
    prof = [(1.22, 0.16, 0.4), (1.3, 0.21, 0.5), (1.38, 0.27, 0.62), (1.4, 0.285, 0.66), (1.36, 0.262, 0.68), (1.3, 0.225, 0.665), (1.24, 0.18, 0.56), (1.2, 0.15, 0.52), (0.6, 0.07, 0.515), (0.01, 0.002, 0.515)]
    def bowl(u, v):
        i = np.clip(v * (len(prof) - 1), 0, len(prof) - 1.001); k = i.astype(int); f = (i - k)[:, None]
        A = np.array(prof, dtype=F); q = A[k] * (1 - f) + A[k + 1] * f
        c, s = np.cos(u * TAU), np.sin(u * TAU)
        return np.stack([np.sign(c) * np.abs(c) ** 0.45 * q[:, 0], q[:, 2], np.sign(s) * np.abs(s) ** 0.6 * q[:, 1]], 1)
    t.grid(bowl, 72, 27, lambda u, v, p: mix("#ffffff", "#dff3ff", step(0.62, 0.8, v)), closed=True, mat="gloss", flip=True)
    P = plan(np.linspace(0, TAU, 73)[:-1], 1.215, 0.17) + V(0, 0.575, 0)
    t.grid(lambda u, v: np.stack([np.sign(np.cos(u * TAU)) * np.abs(np.cos(u * TAU)) ** 0.45 * 1.235 * v, 0.585 + 0 * u, np.sign(np.sin(u * TAU)) * np.abs(np.sin(u * TAU)) ** 0.6 * 0.185 * v], 1), 48, 4, lambda u, v, p: mix("#6cc8f0", "#c8f2fb", step(0.4, 1, v)), closed=True, mat="gloss", centre=(0, -5, 0))
    for q in S2:  # feet of little tiles
        for y in range(4):
            for x in range(4):
                bx(t, (q * 0.85 + (x - 1.5) * 0.115, 0.055 + y * 0.115, 0), (0.054, 0.054, 0.15), ("#ff9cc6", "#8fd8ea", "#ffd97a", "#b9a0ff", "#9fe0a8")[(x * 2 + y * 3 + (q > 0)) % 5], 0.012, "gloss")
    for x in np.arange(-10, 11) * 0.12:  # a row of tiles along the front
        i = int(round(x / 0.12))
        if abs(x) < 1.16:
            bx(t, (x, 0.555, 0.243), (0.05, 0.045, 0.012), ("#8fd8ea", "#ffffff", "#ff9cc6", "#ffffff")[i % 4], 0.008, "gloss", rot(rx=-22))
    for x in (-1.0, -0.33, 0.33, 1.0):
        t.ball((x, 0.69, 0.225), (0.05, 0.02, 0.05), GOLD, None, "metal", seg=14)
        t.tube(spline([(x, 0.68, 0.225), (x, 0.88, 0.225), (x, 0.985, 0.16), (x, 0.99, 0.05), (x, 0.93, -0.02)], 20), 0.021, GOLD, seg=10, mat="metal")
        for q in S2:
            t.ball((x + q * 0.062, 0.735, 0.235), (0.042, 0.017, 0.017), "#ff6fae" if q < 0 else "#5fb8ff", None, "gloss", seg=10)
    for x, c in ((-0.665, "#ff9cc6"), (0.665, "#b98cff")):  # soap bottles
        lathe(t, [(0, 0.68), (0.052, 0.68), (0.056, 0.7), (0.056, 0.8), (0.03, 0.84), (0.016, 0.85), (0.016, 0.89), (0, 0.892)], c, (x, 0, 0.215), 16)
        t.tube([(x, 0.885, 0.215), (x, 0.905, 0.2), (x, 0.9, 0.15)], 0.01, WHITE, seg=6, mat="gloss")
        t.puffy("heart", (x, 0.755, 0.27), 0.028, WHITE, None, None, 0.2, "gloss", n=14)
    # the sign: soapy hands' drops and bubbles
    for q in S2:
        lathe(t, [(0.032, 0), (0.028, 0.6), (0.028, 1.75), (0.04, 1.78), (0, 1.81)], "#8fd8ea", (q * 1.52, 0, 0), 12); t.ball((q * 1.52, 1.85, 0), 0.05, GOLD, None, "metal", seg=12)
        bx(t, (q * 1.52, 1.0, 0), (0.05, 0.016, 0.05), GOLD, 0.008, "metal")
        cw = "#ffb3d6" if q < 0 else "#ffe08a"  # towels on rings
        t.tube(ring_path(0.085, 0.085, 22, (q * 1.52, 1.06, 0.07), "xy"), 0.009, GOLD, seg=6, closed=True, mat="metal")
        t.grid(lambda u, v, q=q: np.stack([q * 1.52 + (u - 0.5) * (0.13 + 0.1 * np.sqrt(v)), 0.99 - 0.46 * v, 0.085 + 0.018 * np.sin(u * 14) * (0.3 + v)], 1), 18, 6, lambda u, v, p, cw=cw: mix(cw, "#ffffff", (np.abs(v - 0.82) < 0.05) * 1.0), mat="velvet", centre=lambda p: p - V(0, 0, 1))
        t.grid(lambda u, v, q=q: np.stack([q * 1.52 + (u - 0.5) * (0.13 + 0.1 * np.sqrt(v)), 0.99 - 0.4 * v, 0.055 + 0.018 * np.sin(u * 14) * (0.3 + v)], 1), 18, 4, cw, mat="velvet", centre=lambda p: p + V(0, 0, 1))
    return t.build()


def step_():
    """a step for children at the wash place, 0.56 wide, 0.2 high"""
    t = Toy("zooStep")
    bx(t, (0, 0.085, 0), (0.26, 0.085, 0.19), "#b9a0ff", 0.03, "gloss", low="#9c82ea"); bx(t, (0, 0.18, 0), (0.29, 0.02, 0.21), WHITE, 0.018, "gloss")
    for x in (-0.13, 0, 0.13):
        t.puffy("star" if x else "heart", (x, 0.09, 0.19), 0.045, "#ffe08a" if x else "#ff8fc0", None, None, 0.2, "gloss")
    return t.build()


def ice_stand():
    """the ice cream stand: counter at y 0.92 (x -0.95..0.95, front z 0.42), a striped roof, a giant cone on top (3.3 high)"""
    t = Toy("zooIceStand")
    A = lambda w, d: [(-w, -d), (w, -d), (w, d), (-w, d)]
    bx(t, (0, 0.5, 0), (0.95, 0.4, 0.4), "#ffd3e6", 0.06, "gloss", low="#ffb3d3")
    for i in range(9):
        x = -0.84 + 0.21 * i
        bx(t, (x, 0.5, 0.402), (0.052, 0.36, 0.012), "#ffffff", 0.01, "gloss")
    bx(t, (0, 0.92, 0.02), (1.03, 0.035, 0.48), "#fff3dc", 0.025, "gloss"); bx(t, (0, 0.885, 0.02), (1.0, 0.012, 0.46), GOLD, 0.008, "metal")
    for q in S2:
        lathe(t, [(0.16, -0.05), (0.2, -0.03), (0.2, 0.03), (0.16, 0.05)], "#8a6fd8", (q * 0.62, 0.2, 0.44), 24, R=rot(rx=90))
        for i in range(6):
            a = i * TAU / 6
            t.tube([(q * 0.62, 0.2, 0.47), (q * 0.62 + math.cos(a) * 0.16, 0.2 + math.sin(a) * 0.16, 0.47)], 0.012, GOLD, seg=5, mat="metal")
        t.ball((q * 0.62, 0.2, 0.48), 0.035, "#ff6fae", None, "gloss")
        for z in (0.36, -0.36):
            t.tube([(q * 0.93, 0.9, z), (q * 0.93, 2.12, z)], 0.028, "#ffffff", seg=8, mat="gloss")
            k = np.linspace(0, 1, 50)
            t.tube(np.stack([q * 0.93 + np.cos(k * 40) * 0.029, 0.95 + 1.15 * k, z + np.sin(k * 40) * 0.029], 1), 0.009, "#ff6fae", seg=4, mat="gloss")
    # striped awning with scallops
    ns = 12
    for i in range(ns):
        x0, x1 = -1.16 + 2.32 * i / ns, -1.16 + 2.32 * (i + 1) / ns
        c = "#ff7fb4" if i % 2 else "#ffffff"
        for z in S2:
            t.grid(lambda u, v, z=z: np.stack([x0 + (x1 - x0) * u, 2.5 - 0.36 * v ** 0.8, z * 0.72 * v], 1), 3, 6, c, mat="satin", centre=(0, 0, 0))
            t.grid(lambda u, v, z=z: np.stack([x0 + (x1 - x0) * u, 2.14 - v * (0.08 + 0.1 * np.sin(u * math.pi)), z * (0.72 + 0.01 * v)], 1), 8, 3, c, mat="satin", centre=(0, 2.1, 0))
        if i:
            t.ball((x0, 2.05, 0.735), 0.02, GOLD, None, "metal", seg=8)
    t.tube([(-1.18, 2.5, 0), (1.18, 2.5, 0)], 0.035, "#ff5c9a", seg=8, mat="gloss")
    # tubs of ice cream behind glass, sprinkles, cones
    for i, c in enumerate(("#ff9cc8", "#fff0c8", "#a4ecc8", "#c9a8ff", "#8a5230")):
        x = -0.68 + 0.34 * i
        lathe(t, [(0.13, 0.95), (0.145, 1.06), (0.15, 1.07), (0.135, 1.07), (0.13, 1.04), (0, 1.04)], "#e6eef8", (x, 0, 0.0), 20, "metal")
        t.shape(lambda p, x=x: np.linalg.norm((p - V(x, 1.07, 0)) * V(1, 1.5, 1), axis=1) * 0.8 - 0.1 + 0.006 * np.sin(p[:, 0] * 60 + p[:, 1] * 80) * np.sin(p[:, 2] * 70), c, vox=0.018, mat="velvet", near=((x, 1.07, 0), 0.17))
        t.ball((x, 1.165, 0), 0.026, "#e0283f", None, "gloss", seg=10)
    for i, x in enumerate((-0.82, -0.72, 0.72, 0.82)):
        for k in range(3):
            lathe(t, [(0.005, 0), (0.045, 0.12), (0.05, 0.125), (0.04, 0.12), (0, 0.02)], "#f0b766", (x, 0.955 + 0.045 * k, 0.3), 12, "satin")
    # the giant cone
    c = V(0, 2.52, 0)
    lathe(t, [(0.02, 0), (0.24, 0.55), (0.27, 0.57), (0.26, 0.61), (0.0, 0.6)], "#f0b766", c, 24, "satin")
    for s in S2:
        for i in range(8):
            k = np.linspace(0.05, 0.98, 12); a = i / 8 * TAU + s * k * 2.0; r = 0.024 + 0.222 * k
            t.tube(np.stack([np.sin(a) * r, 0.55 * k, np.cos(a) * r], 1) + c, 0.008, "#c98238", seg=4, caps=False)
    for y, r, col in ((0.74, 0.29, "#ff9cc8"), (1.02, 0.23, "#fff3dc"), (1.25, 0.17, "#a4ecc8")):
        t.shape(lambda p, y=y, r=r: smin(np.linalg.norm(p - c - V(0, y, 0), axis=1) - r + 0.006 * np.sin(p[:, 0] * 40) * np.sin(p[:, 2] * 38 + p[:, 1] * 25), torus(tuple(c + V(0, y - r * 0.55, 0)), r * 0.86, 0.045)(p) + 0.012 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 9), 0.05), col, vox=0.03, mat="velvet", near=(tuple(c + V(0, y, 0)), r * 1.4))
    t.ball(c + V(0, 1.45, 0), 0.07, "#e0283f", None, "gloss", seg=16)
    rng = np.random.default_rng(1)
    for i in range(60):
        k = rng.integers(0, 3); y, r = ((0.74, 0.29), (1.02, 0.23), (1.25, 0.17))[k]
        d = unit(V(*rng.normal(size=3)) * V(1, 0.6, 1) + V(0, 0.25, 0)); q = c + V(0, y, 0) + d * r * 1.0; x = unit(np.cross(d, V(*rng.normal(size=3))))
        t.tube([q - x * 0.022, q + x * 0.022], 0.009, ("#ff5c9a", "#ffd23f", "#5fb8ff", "#7fd46a", "#ffffff")[i % 5], seg=5, mat="gloss")
    # a picture board: cones, no words
    bx(t, (0, 1.82, 0.4), (0.5, 0.17, 0.02), "#ffffff", 0.02, "gloss")
    for i, col in enumerate(("#ff9cc8", "#fff0a8", "#a4ecc8", "#c9a8ff")):
        x = -0.33 + 0.22 * i
        slab(t, [(-0.045, 0.01), (0, -0.12), (0.045, 0.01)], 0.02, "#f0b766", (x, 1.8, 0.43)); t.ball((x, 1.845, 0.43), (0.058, 0.055, 0.025), col, None, "gloss", seg=12)
    return t.build()


def bag():
    """mum's bag: 0.44 wide, 0.36 high, the handles up to 0.62 (the hand holds it there); a bottle and sandwiches look out"""
    t = Toy("zooBag")
    def side(u, v):
        a = u * TAU
        c, s = np.cos(a), np.sin(a)
        w = 1 + 0.12 * v + 0.05 * np.sin(v * math.pi)
        return np.stack([np.sign(c) * np.abs(c) ** 0.55 * 0.195 * w, 0.36 * v, np.sign(s) * np.abs(s) ** 0.6 * 0.105 * w], 1)
    t.grid(side, 48, 8, lambda u, v, p: mix("#ff9cc6", "#ffffff", ((np.abs(((p[:, 0] * 14) % 1) - 0.5) < 0.14) & (v > 0.12) & (v < 0.86)) * 0.85), closed=True, mat="satin", centre=(0, 0.18, 0))
    slab(t, side(np.linspace(0, 1, 33)[:-1], np.zeros(32, dtype=F))[:, [0, 2]] * 0.99, 0.02, "#e0709f", (0, 0.012, 0), rot(rx=90))
    t.tube(side(np.linspace(0, 1, 49)[:-1].astype(F), np.ones(48, dtype=F)), 0.012, "#b56cff", seg=6, closed=True, mat="satin")
    for z in S2:
        t.tube(spline([(-0.11, 0.3, z * 0.118), (-0.1, 0.46, z * 0.1), (0, 0.62, z * 0.03), (0.1, 0.46, z * 0.1), (0.11, 0.3, z * 0.118)], 26), 0.013, "#b56cff", seg=7, mat="satin")
    t.puffy("heart", (0, 0.17, 0.115), 0.07, "#b56cff", None, None, 0.2, "satin")
    lathe(t, [(0.04, 0.05), (0.045, 0.35), (0.04, 0.4), (0.02, 0.43), (0.02, 0.45)], "#a9e2ff", (0.1, 0, 0), 14); lathe(t, [(0.026, 0.44), (0.026, 0.48), (0, 0.485)], "#ff6fae", (0.1, 0, 0), 12)
    for x, a in ((-0.09, 12), (0.0, -10)):
        for y, c in ((0, "#f6dcae"), (0.02, "#8ed65a"), (0.03, "#ffd34a"), (0.045, "#f6dcae")):
            slab(t, [(-0.07, -0.05), (0.07, -0.05), (0, 0.08)], 0.016, c, (x, 0.38, -0.02 + y), rot(rz=a), "satin", 0.004)
    return t.build()


def balloon():
    """a balloon on a string: held at y 0, its middle at y 1.05"""
    t = Toy("zooBalloon")
    f = lambda p: ell((0, 1.08, 0), (0.21, 0.25, 0.21))(p)
    t.shape(lambda p: smin(f(p), cap((0, 0.84, 0), (0, 0.9, 0), 0.02, 0.07)(p), 0.1), "#ffffff", vox=0.03, mat="gloss", near=((0, 1.06, 0), 0.32))
    t.puffy("heart", (0, 0.818, 0), 0.03, "#ffffff", None, rot(rz=180), 0.4, "gloss", n=12)
    t.tube(spline([(0, 0, 0), (0.02, 0.3, 0.01), (-0.02, 0.6, 0), (0, 0.82, 0)], 16), 0.004, "#fff0f6", seg=4)
    return t.build()


def crumb():
    t = Toy("zooCrumb")
    t.ball((0, 0.007, 0), (0.012, 0.008, 0.01), "#f6cf8e", seg=6)
    return t.build()


def stream():
    """falling water, 1 long: from y 0 down to -1"""
    t = Toy("zooStream")
    t.tube([(0, 0, 0), (0, -0.3, 0), (0, -0.7, 0), (0, -1, 0)], [0.013, 0.012, 0.014, 0.02], "#8fdcff", seg=8, mat="gloss")
    return t.build()


CAST = {"zooGiraffe": giraffe, "zooElephant": elephant, "zooLion": lion, "zooMonkey": monkey("zooMonkey", "#a86a40", "#7d4a2a"), "zooMonkeyBaby": monkey("zooMonkeyBaby", "#d99a5c", "#a86a40", "#ffe8cc"),
        "zooPenguin": penguin("zooPenguin"), "zooChick": penguin("zooChick", "#a9b4d4", "#ffffff", True), "zooZebra": zebra, "zooPony": pony,
        "zooGoat": goat("zooGoat", "#fff6ea", "#e0a468", "#ff6fae"), "zooGoatBrown": goat("zooGoatBrown", "#d9a26c", "#fff3e2", "#5fb8ff"),
        "zooRabbit": rabbit("zooRabbit", "#b9b2cc"), "zooRabbitWhite": rabbit("zooRabbitWhite", "#fff8f2", "#ffffff"), "zooRabbitBrown": rabbit("zooRabbitBrown", "#d3a070", "#fff3e2"),
        "zooTortoise": tortoise, "zooSparrow": sparrow}
CROWNS = {}
PROPS = {"zooGate": gate, "zooFence": fence, "zooRock": rock, "zooLionRock": lion_rock, "zooIceRock": ice_rock, "zooPool": pool, "zooTree": big_tree, "zooTwig": twig, "zooMonkeyTree": monkey_tree,
         "zooRope": rope_, "zooTyre": tyre, "zooBarn": barn, "zooHay": hay, "zooTrough": trough, "zooCarrot": carrot, "zooLettuce": lettuce, "zooWash": wash, "zooStep": step_, "zooIceStand": ice_stand, "zooBag": bag,
         "zooBalloon": balloon, "zooCrumb": crumb, "zooStream": stream,
         **{f"zooSign{k.title()}": sign(f"zooSign{k.title()}", k, c) for k, c in (("giraffe", "#c6ecff"), ("elephant", "#fff2b8"), ("lion", "#ffd9ea"), ("monkey", "#d2f5c4"), ("penguin", "#ffe0b8"), ("zebra", "#ffd0e4"), ("goat", "#c6ecff"), ("paw", "#fff2b8"))}}
