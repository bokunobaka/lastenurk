"""The funfair: carousel with six animals, teacups, bumper cars, duck fishing, candyfloss, big wheel, little rollercoaster, funny
mirrors, balloons, entrance arch, tents; the man who sells things there; Frida once more with fewer triangles (for the crowded pages).
Rides come in parts (base, turning part, one seat...), src/funfair.js puts them together and hangs the light bulbs on them.
Parts in "gloss" white are painted by the browser (tint), so that one cup gives cups of every colour."""
import kit
from kit import *
from rooms import lathe, bx, slab, ring_path, bud, relief, bowlet, little_crown, tassel, turn, again, shaded, pillow
from outdoors import bunting
import frida as FR
from family import short_hair, coat, trousers, top_shape, belt, front_line, HEAD, scalp, on_body
from girl import girl, shoe, head_d, arm_ring, skirt_w, torso_w

GOLD, WHITE, CREAM, PEARL = "#ffc83d", "#fffafc", "#fff3df", "#fff6ee"
PINK, ROSE, HOT, LILAC, VIOLET, PURPLE = "#ff9cc8", "#ff5c9f", "#ff3f7f", "#d3b4ff", "#a678f0", "#7b43d8"
SKY, BLUE, MINT, YELLOW, ORANGE, RED = "#9fd8ff", "#4fa6f5", "#8fe3c4", "#ffd84a", "#ff9a3d", "#f2405a"
PARTY = (ROSE, YELLOW, BLUE, MINT, VIOLET)
I3 = np.eye(3, dtype=F)
circ = lambda r, y=0.0, n=64, c=(0, 0): ring_path(r, r, n, (c[0], y, c[1]), "zx")
pos = lambda x: np.maximum(x, 0.0)  # sin(pi) is a little below 0 in small floats: no roots of that
out_ = lambda a: V(math.sin(a), 0, math.cos(a))


def around_(f, c, n, off, N=36, r0=0.7, a0=0.0, a1=TAU, up=(0, 1, 0), far=9.0):
    """a line lying on the shape f: rays in the plane through c with normal n, a: 0 = towards `up`"""
    z = unit(V(*n)); y = unit(V(*up) - z * float(V(*up) @ z)); x = np.cross(y, z)
    full = abs(a1 - a0 - TAU) < 1e-4
    a = np.linspace(a0, a1, N, endpoint=not full)
    d = x * np.sin(a)[:, None] + y * np.cos(a)[:, None]
    P = V(*c) + d * 0.02
    for _ in range(70):  # from the inside outwards: legs in the way do not catch it
        P = P + d * np.clip(off - f(P), -0.04, 0.04)[:, None] * 0.85
    r = np.linalg.norm(P - V(*c), axis=1, keepdims=True)
    return (V(*c) + d * np.minimum(r, far)).astype(F)


def paintable(t):
    """only what is meant to be painted by the browser stays "gloss": white, or nearly black"""
    for i, p in enumerate(t.pieces):
        if p[4] == "gloss":
            m = p[2].mean(0)
            if not (m.min() > 0.55 or m.max() < 0.12):
                t.pieces[i] = (*p[:4], "satin", *p[5:])
    return t


def eyes(t, f, x, y, r=0.03, lash=True, dark="#3a2430", back=None, tilt=0.0, z0=1.4):
    """big friendly button eyes with a glint (x, y seen from the front), or from the side: back = z"""
    for s in S2:
        if back is None:
            q, n = onto(f, s * x, y, z0)
        else:  # eyes on the sides of the head
            q = V(s * 0.6, y, back)
            for _ in range(80):
                q = q - V(s, 0, 0) * f(q[None])[0] * 0.8
            n = grad(f, q[None])[0]
            n = unit(n + V(0, 0, 0.35))
        R = face_to(n)
        t.ball(q, (r * 0.86, r * 1.12, r * 0.42), dark, None, "gloss", R, seg=14)
        t.ball(q + R @ V(-0.28 * r, 0.42 * r, 0.36 * r), r * 0.3, "#ffffff", None, "glow", seg=7)
        t.ball(q + R @ V(0.3 * r, -0.36 * r, 0.36 * r), r * 0.15, "#ffffff", None, "glow", seg=5)
        if lash:
            for k in (-0.5, 0.1, 0.7):
                w = R @ V(s * (0.5 + k * 0.6) * r, (1.05 - 0.25 * abs(k)) * r, 0.16 * r)
                t.tube([q + w * 0.8, q + w * 1.0 + R @ V(s * (0.35 + 0.35 * k) * r, 0.42 * r, 0.22 * r)], r * 0.1, dark, seg=4, r1=r * 0.04)


def smile(t, f, x, y, dip, r=0.007, color="#8a4a5a", z0=1.4, n=11):
    P = np.array([onto(f, k * x, y - dip * (1 - k * k), z0)[0] + V(0, 0, r * 0.3) for k in np.linspace(-1, 1, n)])
    t.tube(P, r, color, seg=6, mat="satin")
    for q in (P[0], P[-1]):
        t.ball(q, r * 1.25, color, None, "satin", seg=6)


# ================================================================== the carousel animals: pole through (0, z 0.17), saddle on top at y 0.86, z -0.12
SEAT = 0.86


def saddle(t, f, cloth, seat, trim, stones, seed=0):
    """embroidered saddlecloth with a golden fringe, a buttoned saddle, a girth; the barrel is round (0, 0.62, z)"""
    c, A = (0, 0.6), 1.95
    def on(a, z, off):
        d = np.stack([np.sin(a), np.cos(a), 0 * a], 1)
        P = np.stack([0 * a, 0 * a + 0.6, z], 1) + d * 0.6
        for _ in range(50):
            P = P - d * np.clip(f(P) - off, -0.05, 0.05)[:, None] * 0.85
        return P
    zs = lambda u, v: -0.13 + (v * 2 - 1) * (0.235 - 0.05 * np.cos((u * 2 - 1) * math.pi))
    cl = lambda u, v, p: np.where((np.abs(v * 2 - 1) > 0.84)[:, None] | (np.abs(u * 2 - 1) > 0.93)[:, None], hexc(trim), np.where(((np.floor(u * 22) + np.floor(v * 8)) % 2 == 0)[:, None], hexc(cloth), mix(cloth, "#ffffff", 0.22)))
    t.grid(lambda u, v: on((u * 2 - 1) * A, zs(u, v), 0.012), 44, 16, cl, None, "satin", centre=lambda p: p * V(0, 0, 1) + V(0, 0.6, 0))
    for s in S2:  # the fringe and jewels along the lower edge
        e = on(np.full(15, s * A), zs(np.full(15, (s + 1) / 2), np.linspace(0, 1, 15)), 0.018)
        t.tube(e, 0.011, GOLD, seg=6, mat="metal")
        for q in along(e, np.linspace(0.06, 0.94, 6)):
            tassel(t, q, 0.062, seg=5)
        for k, z in enumerate((-0.27, -0.12, 0.03)):
            q = on(np.array([s * 1.42]), np.array([z]), 0.016)[0]
            n = grad(f, q[None])[0]
            if k == 1:
                t.puffy("flower", q, 0.05, seat, None, face_to(n), 0.25, "satin", n=20); t.jewel(q + n * 0.01, 0.019, stones[0], None, face_to(n), claws=0)
            else:
                t.jewel(q, 0.018, stones[1], None, face_to(n), "drop", claws=0)
    P = lambda x, y, h: 0
    def cushion(u, v):  # high in front and behind
        a, z = (u * 2 - 1) * 1.0, -0.13 + (v * 2 - 1) * 0.17
        k = np.clip(1 - np.abs(u * 2 - 1) ** 4, 0, 1) ** 0.5 * np.clip(1 - np.abs(v * 2 - 1) ** 6, 0, 1) ** 0.5
        return on(a, z, 0.0) + np.stack([np.sin(a) * 0.3, np.cos(a), 0 * a], 1) * ((0.02 + 0.03 * k + 0.05 * np.abs(v * 2 - 1) ** 3 * k))[:, None]
    t.grid(cushion, 22, 14, lambda u, v, p: shaded(seat, 0.72 + 0.3 * np.abs(np.sin(u * 9.4) * np.sin(v * 9.4)) ** 0.4), None, "velvet", centre=(0, 0.6, -0.13))
    for v in (0.0, 1.0):
        a = np.linspace(-1, 1, 15)
        t.tube(on(a, np.full(15, -0.13 + (v * 2 - 1) * 0.175), 0.03 + 0.045 * 0), 0.013, GOLD, seg=6, mat="metal")
    return on


def bridle(t, f, muzzle, crownp, color, stone):
    """muzzle = (centre, normal) of the noseband, crownp = (centre, normal) of the strap over the head"""
    a = around_(f, *muzzle, 0.006, r0=0.3); b = around_(f, *crownp, 0.006, N=27, a0=-2.0, a1=2.0)  # over the head, down to the jaw
    for P, c in ((a, True), (b, False)):
        t.tube(P, 0.0115, color, seg=6, mat="satin", closed=c)
        t.beads(P + 0.0, 0.0085, 0.06, GOLD, closed=c, mat="metal", seg=5)
    for s in S2:
        q = a[np.argmax(a[:, 0] * s)]; w = b[-2 if b[-1, 0] * s > 0 else 1]
        t.ball(q, 0.022, GOLD, None, "metal", seg=8)
        P = np.linspace(q, w, 8)
        n = grad(f, P); P = P - n * (f(P) - 0.006)[:, None]
        t.tube(P, 0.0105, color, seg=6, mat="satin")
        r = spline([q, (s * 0.2, 0.98, 0.38), (s * 0.12, 0.94, 0.2)], 12)
        t.tube(r, 0.009, GOLD, seg=5, mat="metal")
    top = b[13]
    t.jewel(top + V(0, 0.0, 0.004), 0.03, stone, None, face_to(V(0, 0.6, 1)), "heart", beaded=True)
    return a, b


def horse(name, coat_, belly, manes, cloth, seat, strap, stones, horn=False, seed=1):
    def f_():
        t = Toy(name)
        s = Skin(coat_, k=0.07, vox=0.0165)
        body = [ell((0, 0.62, -0.05), (0.195, 0.2, 0.40)), ell((0, 0.68, 0.24), (0.17, 0.2, 0.18)), ell((0, 0.655, -0.34), (0.19, 0.195, 0.19))]
        for q in body:
            s.add(q)
        s.add(cap((0, 0.78, 0.30), (0, 1.12, 0.46), 0.14, 0.098)).add(ell((0, 1.19, 0.52), (0.112, 0.118, 0.135)), k=0.06).add(cap((0, 1.17, 0.58), (0, 1.075, 0.735), 0.088, 0.075), k=0.05)
        for x in S2:
            s.add(ell((x * 0.068, 1.335, 0.455), (0.032, 0.075, 0.022), rot(rz=-x * 14, rx=-8)), k=0.02)
            # galloping: one foreleg bent high, the other stretched, hind legs pushing off
            up = x > 0
            K, H = ((x * 0.095, 0.50, 0.50), (x * 0.095, 0.30, 0.41)) if up else ((x * 0.095, 0.44, 0.40), (x * 0.095, 0.28, 0.58))
            s.add(cap((x * 0.10, 0.60, 0.27), K, 0.082, 0.052), k=0.05).add(cap(K, H, 0.047, 0.04), k=0.02).add(cap(H, V(*H) + V(0, -0.045, 0.012), 0.043, 0.052), k=0.01)
            K, H = ((x * 0.10, 0.42, -0.36), (x * 0.10, 0.24, -0.50)) if up else ((x * 0.10, 0.44, -0.50), (x * 0.10, 0.32, -0.69))
            s.add(cap((x * 0.10, 0.62, -0.34), K, 0.105, 0.058), k=0.05).add(cap(K, H, 0.05, 0.04), k=0.02).add(cap(H, V(*H) + V(0, -0.045, -0.005), 0.043, 0.052), k=0.01)
        s.blob(belly, ell((0, 0.46, 0), (0.2, 0.09, 0.4)), 0.05).blob(belly, ell((0, 1.05, 0.79), (0.1, 0.08, 0.09)), 0.03)
        for x in S2:
            s.blob("#ff9fbf", ell((x * 0.062, 1.33, 0.49), (0.018, 0.052, 0.03), rot(rz=-x * 14)), 0.01).blob("#ffb0c8", ell((x * 0.1, 1.105, 0.66), 0.035), 0.025)
        for x, y, z in ((0.095, 0.245, 0.42), (-0.095, 0.225, 0.59), (0.10, 0.185, -0.505), (-0.10, 0.265, -0.695)):
            s.blob("#ffc83d", ell((x, y, z), (0.075, 0.045, 0.075)), 0.006)
        t.skin(s, (-0.3, 0.1, -0.85), (0.3, 1.45, 0.85), ao=False)
        d = s.d
        eyes(t, d, 0, 1.215, 0.032, back=0.575)
        smile(t, d, 0.05, 1.052, 0.014, 0.006)
        for x in S2:
            q, n = onto(d, x * 0.028, 1.10, 1.4); t.ball(q, (0.009, 0.007, 0.004), "#c98a9a", None, "satin", face_to(n), seg=6)
        # mane: two rows of waves over the neck, a forelock
        rnd = np.random.default_rng(seed)
        for i in range(11):
            k = i / 10
            root = V(0, 1.33 - 0.46 * k, 0.45 - 0.29 * k + 0.02)
            for x in S2:
                L = 0.24 + 0.05 * math.sin(i * 2)
                e = root + V(x * (0.15 + 0.03 * (i % 2)), -L, -0.07 - 0.05 * (i % 3) / 2)
                t.lock([root + V(-x * 0.01, -0.02, 0.0), root + V(x * 0.05, 0.035, -0.02), (root + e) / 2 + V(x * 0.055, 0.03, -0.015), e + V(0, 0.05, 0.02), e], 0.036, manes[(i + (x > 0)) % 2], out=lambda p, c=root: p - V(0, c[1] - 0.15, c[2]), tip=manes[2], shine="#ffffff", thick=0.5)
        for x in (-0.6, 0.1, 0.7):
            t.lock([(x * 0.03, 1.33, 0.44), (x * 0.05, 1.37, 0.52), (x * 0.09, 1.30, 0.63), (x * 0.10, 1.235, 0.655)], 0.027, manes[0 if x < 0 else 1], out=lambda p: p - V(0, 1.15, 0.5), tip=manes[2], shine="#ffffff", thick=0.5)
        for i in range(9):  # tail
            a = i / 9 * TAU
            o = V(math.cos(a) * 0.045, math.sin(a) * 0.04, 0)
            t.lock([(0, 0.76, -0.47), V(0, 0.83, -0.58) + o * 0.6, V(0, 0.72, -0.74) + o * 1.7, V(0.02, 0.50, -0.80) + o * 1.8, V(-0.03 + 0.03 * math.sin(i * 3), 0.33, -0.74 - 0.03 * (i % 2)) + o], 0.043, manes[i % 2], out=lambda p: p - V(0, p[:, 1].mean() * 0 + 0.6, -0.72), tip=manes[2], shine="#ffffff", thick=0.55)
        t.bow((0, 0.80, -0.54), 0.085, seat, None, face_to(V(0, 0.8, -1)), tails=1.4, edge=GOLD, knot="gem:" + stones[0])
        saddle(t, d, cloth, seat, GOLD, stones, seed)
        bridle(t, d, ((0, 1.10, 0.665), (0, -0.55, 0.85)), ((0, 1.19, 0.485), (0, -0.25, 1)), strap, stones[0])
        # a garland of roses round the chest
        G = around_(d, (0, 0.80, 0.28), (0, 0.82, 0.57), 0.012, N=26, r0=0.5)
        t.tube(G, 0.012, "#5fae5f", seg=5, mat="satin", closed=True)
        for i, q in enumerate(G):
            if q[1] < 0.93:
                n = unit(q - V(0, 0.80, 0.28)); bud(t, q, 0.043 if i % 2 else 0.034, (ROSE, "#ffd0e2", seat)[i % 3], ("#ffc4dd", "#ffffff", "#ffd9ec")[i % 3], face_to(n + V(0, 0, 0.7)), "#6fbf73" if i % 2 else None)
        if horn:
            k = np.linspace(0, 1, 30)
            ax = unit(V(0, 0.8, 0.5)); o = V(0, 1.30, 0.585)
            lathe(t, [(0.032, -0.02), (0.02, 0.1), (0.0, 0.25)], "#fff0b0", o, 12, "pearl", R=np.stack([V(1, 0, 0), ax, np.cross(V(1, 0, 0), ax)], 1))
            t.tube(o + ax * (k * 0.23)[:, None] + (V(1, 0, 0) * np.cos(k * 22)[:, None] + np.cross(V(1, 0, 0), ax) * np.sin(k * 22)[:, None]) * (0.031 * (1 - k))[:, None], 0.006, GOLD, seg=5, mat="metal", r1=0.002)
        return t.build()
    return f_


def lion():
    """a yellow lion with an orange mane, laughing"""
    t = Toy("ccLion")
    Y, L, O, O2 = "#ffcb3d", "#fff0b4", "#ff8f2e", "#e5661c"
    s = Skin(Y, k=0.06, vox=0.0165)
    s.add(ell((0, 0.62, -0.06), (0.195, 0.2, 0.38))).add(ell((0, 0.67, 0.22), (0.19, 0.2, 0.18))).add(cap((0, 0.75, 0.25), (0, 0.98, 0.42), 0.15, 0.14))
    s.add(ell((0, 1.08, 0.47), (0.20, 0.185, 0.17)), k=0.04).add(ell((0, 1.015, 0.615), (0.095, 0.07, 0.07)), k=0.03)
    for x in S2:
        s.add(ell((x * 0.165, 1.25, 0.43), (0.062, 0.062, 0.035)), k=0.02)
        F1 = ((x * 0.115, 0.45, 0.42), (x * 0.115, 0.32, 0.58)) if x > 0 else ((x * 0.115, 0.40, 0.33), (x * 0.115, 0.22, 0.40))
        s.add(cap((x * 0.11, 0.60, 0.24), F1[0], 0.085, 0.064)).add(cap(*F1, 0.06, 0.055), k=0.02).add(ell(V(*F1[1]) + V(0, -0.02, 0.04), (0.066, 0.05, 0.083)), k=0.02)
        B1 = ((x * 0.115, 0.42, -0.38), (x * 0.115, 0.24, -0.50)) if x < 0 else ((x * 0.115, 0.43, -0.48), (x * 0.115, 0.31, -0.64))
        s.add(cap((x * 0.11, 0.60, -0.32), B1[0], 0.11, 0.07)).add(cap(*B1, 0.062, 0.054), k=0.02).add(ell(V(*B1[1]) + V(0, -0.02, 0.03), (0.064, 0.05, 0.08)), k=0.02)
        s.blob(L, ell((x * 0.165, 1.25, 0.465), (0.037, 0.037, 0.025)), 0.01).blob("#ffa07a", ell((x * 0.135, 1.03, 0.60), 0.036), 0.025)
    s.blob(L, ell((0, 0.46, 0), (0.2, 0.1, 0.4)), 0.04).blob(L, ell((0, 1.0, 0.65), (0.10, 0.07, 0.08)), 0.015)
    t.skin(s, (-0.34, 0.12, -0.8), (0.34, 1.36, 0.75), ao=False)
    d = s.d
    # the mane: three rows of soft petals round the face
    C = V(0, 1.06, 0.40)
    t.ball(C + V(0, 0, -0.07), (0.285, 0.29, 0.15), O2, None, "hair", seg=26)
    for ring, (n, r0, r1, z0, z1, w) in enumerate(((17, 0.14, 0.335, 0.075, -0.03, 0.062), (19, 0.15, 0.36, 0.0, -0.13, 0.068), (15, 0.12, 0.33, -0.09, -0.25, 0.075))):
        for i in range(n):
            a = (i + 0.5 * ring) / n * TAU
            o = V(math.sin(a), math.cos(a), 0)
            r = r1 * (1 + 0.05 * math.sin(i * 2.7))
            tw = V(math.cos(a), -math.sin(a), 0) * 0.03 * math.sin(i * 1.9 + ring)
            t.lock([C + o * r0 + V(0, 0, z0 - 0.02), C + o * (r0 + 0.06) + V(0, 0, z0 + 0.035), C + o * r * 0.85 + V(0, 0, (z0 + z1) / 2 + 0.03) + tw * 0.5, C + o * r + V(0, 0, z1) + tw], w * 0.98, (O, "#f57f26", "#ffa544")[(i + ring) % 3], out=lambda p: V(0, 0, 1) + (p - C) * 0.8, tip="#ffb861", shine="#ffd9a0", thick=0.62)
    eyes(t, d, 0.078, 1.115, 0.031, lash=False)
    q, n = onto(d, 0, 1.048, 1.4)
    t.puffy("heart", q, 0.034, "#8a3f2a", None, face_to(n), 0.5, "gloss", n=16, stretch=(1.15, 0.85))
    t.tube([onto(d, 0, y, 1.4)[0] for y in (1.03, 1.005)], 0.0055, "#8a3f2a", seg=5)
    for x in S2:
        t.tube([onto(d, x * k * 0.06, 1.005 - 0.022 * math.sin(k * 2.4), 1.4)[0] + V(0, 0, 0.002) for k in np.linspace(0, 1, 7)], 0.006, "#8a3f2a", seg=5)
        for k in range(3):
            q, n = onto(d, x * (0.045 + 0.014 * (k % 2)), 1.022 - 0.012 * k, 1.4); t.ball(q, 0.0045, O2, seg=5)
    P = spline([(0, 0.70, -0.42), (0, 0.72, -0.58), (0.03, 0.86, -0.68), (0.02, 1.0, -0.62)], 18)
    t.tube(P, 0.024, Y, seg=9, r1=0.018)
    for i in range(7):
        a = i / 7 * TAU; o = V(math.cos(a), 0, math.sin(a)) * 0.05
        t.lock([P[-1] - V(0, 0.03, 0), P[-1] + o * 0.8 + V(0, 0.03, 0), P[-1] + o * 0.9 + V(0, 0.09, 0), P[-1] + o * 0.2 + V(0, 0.16, 0)], 0.03, (O, O2)[i % 2], out=lambda p: p - P[-1], tip="#ffb861", thick=0.6)
    saddle(t, d, "#4fb8e8", "#3f78e0", GOLD, ("#ff3f6f", "#8fe35a"))
    G = around_(d, (0, 0.79, 0.27), (0, 0.84, 0.54), 0.014, N=22, r0=0.5)
    t.tube(G, 0.017, "#3f78e0", seg=6, mat="satin", closed=True); t.beads(G, 0.0125, 0.05, GOLD, closed=True, mat="metal", seg=6)
    little_crown(t, (0, 1.375, 0.44), 0.075, 0.09, n=6, R=rot(rx=8))
    return t.build()


def rabbit():
    t = Toy("ccRabbit")
    s = Skin("#fff1e6", k=0.06, vox=0.0165)
    s.add(ell((0, 0.63, -0.08), (0.2, 0.205, 0.36))).add(ell((0, 0.66, 0.2), (0.17, 0.185, 0.18))).add(cap((0, 0.75, 0.24), (0, 0.98, 0.40), 0.13, 0.12))
    s.add(ell((0, 1.07, 0.45), (0.175, 0.16, 0.165)), k=0.04).add(ell((0, 1.02, 0.575), (0.08, 0.055, 0.055)), k=0.03).add(ell((0, 0.74, -0.47), 0.095), k=0.02)
    for x in S2:
        s.add(cap((x * 0.07, 1.18, 0.40), (x * 0.115, 1.50, 0.26), 0.05, 0.047), k=0.02)
        s.add(cap((x * 0.10, 0.60, 0.24), (x * 0.10, 0.45, 0.46), 0.075, 0.055)).add(ell((x * 0.10, 0.44, 0.50), (0.052, 0.05, 0.075)), k=0.02)
        s.add(ell((x * 0.135, 0.54, -0.30), (0.105, 0.165, 0.19))).add(cap((x * 0.13, 0.38, -0.36), (x * 0.13, 0.27, -0.58), 0.06, 0.05)).add(ell((x * 0.13, 0.25, -0.62), (0.055, 0.045, 0.10)), k=0.02)
        s.blob("#ff9fc0", ell((x * 0.095, 1.36, 0.345), (0.026, 0.13, 0.025), rot(rx=-22, rz=-x * 8)), 0.008).blob("#ffa8bf", ell((x * 0.125, 1.02, 0.555), 0.034), 0.022)
    s.blob("#ffffff", ell((0, 0.46, 0), (0.2, 0.1, 0.4)), 0.04).blob("#ffffff", ell((0, 0.74, -0.52), 0.09), 0.02)
    t.skin(s, (-0.3, 0.16, -0.8), (0.3, 1.6, 0.7), ao=False)
    d = s.d
    eyes(t, d, 0.075, 1.095, 0.032)
    q, n = onto(d, 0, 1.045, 1.4)
    t.puffy("heart", q, 0.019, ROSE, None, face_to(n), 0.6, "gloss", n=14)
    smile(t, d, 0.045, 1.02, 0.016, 0.0055)
    bowlet(t, (0.075, 1.20, 0.47), 0.09, HOT, face_to(V(0.4, 0.5, 1)), GOLD, 0.7)
    saddle(t, d, "#8fe3c4", "#ff7fb4", GOLD, ("#ffb800", "#b06cff"))
    G = around_(d, (0, 0.80, 0.27), (0, 0.6, 0.8), 0.012, N=20, r0=0.5)
    t.tube(G, 0.012, "#5fae5f", seg=5, mat="satin", closed=True)
    for i, q in enumerate(G):
        t.puffy("flower", q, 0.034, ("#ffffff", YELLOW, "#ffb3d6")[i % 3], None, face_to(unit(q - V(0, 0.8, 0.27)) + V(0, 0, 0.5)), 0.3, "satin", n=15); t.ball(q + unit(q - V(0, 0.8, 0.27) + V(0, 0, 0.1)) * 0.012, 0.009, GOLD, None, "gloss", seg=6)
    return t.build()


def elephant():
    t = Toy("ccElephant")
    B, L = "#9cc8f5", "#d3e8ff"
    s = Skin(B, k=0.07, vox=0.018)
    s.add(ell((0, 0.63, -0.06), (0.225, 0.225, 0.38))).add(ell((0, 1.0, 0.42), (0.195, 0.19, 0.18))).add(cap((0, 0.76, 0.24), (0, 0.94, 0.38), 0.17, 0.15))
    T = spline([(0, 0.98, 0.56), (0, 0.84, 0.70), (0, 0.80, 0.84), (0, 0.92, 0.93), (0, 1.08, 0.90)], 12)
    for i in range(11):
        s.add(cap(T[i], T[i + 1], 0.075 - 0.0035 * i, 0.0715 - 0.0035 * i), k=0.03)
    for x in S2:
        for z, u in ((0.22, x > 0), (-0.32, x < 0)):
            e = V(x * 0.12, 0.30 if u else 0.24, z + (0.17 if u else -0.05) * (1 if z > 0 else -1))
            s.add(cap((x * 0.12, 0.58, z), e, 0.105, 0.082)); s.add(cyl(e - V(0, 0.03, 0), 0.088, 0.045, 0.02), k=0.02)
            s.blob("#ffffff", ell(e + V(0, -0.055, 0.075), (0.07, 0.022, 0.03)), 0.008)
        s.blob("#ff9fbf", ell((x * 0.14, 0.94, 0.57), 0.036), 0.025)
    s.blob(L, ell((0, 0.44, 0), (0.22, 0.09, 0.4)), 0.05)
    t.skin(s, (-0.35, 0.12, -0.75), (0.35, 1.25, 1.05), ao=False)
    d = s.d
    for x in S2:  # big ears
        def ear(u, v, x=x):
            a = u * TAU
            r = 0.04 + 0.96 * v
            y, w = np.cos(a) * 0.20 * r + 0.02 * np.sin(2 * a) * r, (np.sin(a) * 0.16 + 0.13) * r
            return np.stack([x * (0.165 + w * 0.93), 1.02 + y, 0.38 - w * 0.42 + 0.025 * np.sin(r * 3) + 0.012 * np.cos(a * 5) * r], 1)
        t.grid(ear, 30, 6, lambda u, v, p: mix("#ffb3cf", B, step(0.62, 0.78, v)), None, "satin", closed=True, centre=lambda p: p - V(0, 0, 1))
        t.tube(ear(np.linspace(0, 1, 31)[:-1], np.ones(30)), 0.016, B, seg=6, closed=True)
        t.lock([(x * 0.075, 0.90, 0.57), (x * 0.11, 0.84, 0.66), (x * 0.115, 0.86, 0.74)], 0.022, "#fffaf0", out=lambda p: p - V(0, 0.9, 0.5), thick=0.9, mat="gloss")
    eyes(t, d, 0.085, 1.045, 0.03)
    t.tube(spline([(0, 0.72, -0.42), (0.02, 0.66, -0.54), (0.03, 0.52, -0.58)], 9), 0.014, B, seg=7)
    t.ball((0.03, 0.50, -0.58), (0.028, 0.045, 0.028), "#5f8fd0", None, "velvet", seg=8)
    saddle(t, d, "#ffcf4a", "#a65cf5", GOLD, ("#ff3f96", "#35d0b0"))
    # a jewelled cloth on the forehead
    q, n = onto(d, 0, 1.12, 1.4)
    t.puffy("heart", q, 0.075, "#a65cf5", None, face_to(n + V(0, 0.2, 0)), 0.12, "satin", tip=GOLD); t.jewel(q + n * 0.01, 0.022, "#ff3f96", None, face_to(n), beaded=True)
    little_crown(t, (0, 1.17, 0.40), 0.07, 0.075, n=6)
    return t.build()


def swan():
    t = Toy("ccSwan")
    s = Skin("#ffffff", k=0.06, vox=0.0165)
    s.add(ell((0, 0.61, -0.08), (0.215, 0.215, 0.42))).add(ell((0, 0.66, 0.22), (0.17, 0.19, 0.17)))
    P = spline([(0, 0.72, 0.28), (0, 0.92, 0.47), (0, 1.12, 0.42), (0, 1.27, 0.36), (0, 1.36, 0.44)], 14)
    for i in range(13):
        s.add(cap(P[i], P[i + 1], 0.115 - 0.0045 * i, 0.1105 - 0.0045 * i), k=0.03)
    s.add(ell((0, 1.35, 0.47), (0.092, 0.088, 0.105)), k=0.03).add(cap((0, 0.72, -0.44), (0, 0.90, -0.62), 0.12, 0.02))
    for x in S2:
        s.blob("#ffb3cf", ell((x * 0.075, 1.325, 0.52), 0.026), 0.018)
    t.skin(s, (-0.3, 0.36, -0.75), (0.3, 1.5, 0.7), ao=False)
    d = s.d
    f = lambda p: ell((0, 1.325, 0.60), (0.045, 0.024, 0.075), rot(rx=14))(p)
    t.shape(f, ORANGE, vox=0.008, mat="gloss", near=((0, 1.32, 0.6), 0.12))
    eyes(t, d, 0.052, 1.372, 0.02)
    for x in S2:  # wings: three rows of feathers
        for r in range(3):
            for i in range(6 - r):
                k = i / 5
                a = V(x * (0.20 + 0.012 * r), 0.70 + 0.03 * r, 0.12 - 0.09 * i - 0.03 * r)
                e = V(x * (0.30 + 0.05 * k), 0.74 + 0.16 * k + 0.05 * r, -0.16 - 0.10 * i + 0.05 * r)
                t.lock([a, a * 0.6 + e * 0.4 + V(x * 0.045, 0.015, 0), a * 0.25 + e * 0.75 + V(x * 0.03, 0.01, 0), e], 0.05, ("#ffffff", "#ffeaf4", "#ffd9ea")[r], out=lambda p, x=x: V(x, 0.15, 0) + 0 * p, tip="#ffffff", thick=0.3, mat="satin")
    saddle(t, d, "#ff9cc8", "#ff5c9f", GOLD, ("#8b35ff", "#5fd0ff"))
    G = around_(d, (0, 0.93, 0.46), (0, 1, 0.12), 0.01, N=18, r0=0.4)
    t.tube(G, 0.014, HOT, seg=6, mat="satin", closed=True); t.bow(G[np.argmax(G[:, 2])] + V(0, 0, 0.01), 0.085, HOT, None, None, tails=1.0, edge=GOLD, knot="gem:#8b35ff")
    little_crown(t, (0, 1.42, 0.45), 0.052, 0.065, n=6)
    # water-lily base with little waves
    lathe(t, [(0.10, 0.34), (0.16, 0.38), (0.13, 0.44)], "#6fd0f0", (0, 0, -0.05), 18, "gloss", sq=(1, 2.0))
    return t.build()


def pole():
    """golden twisted pole, 3.3 long from y 0"""
    t = Toy("ccPole")
    a = np.linspace(0, 1, 7)
    t.tube([(0, 3.3 * k, 0) for k in a], 0.026, "#ffe08a", seg=10, mat="metal")
    for j in range(2):
        k = np.linspace(0, 1, 150)
        w = k * TAU * 11 + j * math.pi
        t.tube(np.stack([np.cos(w) * 0.026, 3.3 * k, np.sin(w) * 0.026], 1), 0.0125, GOLD if j else "#ff9cc8", seg=5, mat="metal" if j else "gloss")
    return t.build()


# ================================================================== the carousel itself
CC_R, CC_FLOOR, CC_N = 2.75, 0.34, 16


def cc_base():
    t = Toy("ccBase")
    lathe(t, [(3.5, 0), (3.5, 0.05), (3.46, 0.08), (3.1, 0.08), (3.1, 0.15), (3.06, 0.18), (2.5, 0.18)], ["#c07adf", "#dca8f5", "#f0d0ff", "#f6e2ff", "#dca8f5", "#f0d0ff", "#f6e2ff"], seg=72, mat="skin")
    t.beads(circ(3.42, 0.09, 80), 0.02, 0.27, GOLD, closed=True, mat="metal", seg=6)
    return t.build()


def cc_floor():
    """the turning platform with its middle column (up to y 3.2); 16 panels on the rim"""
    t = Toy("ccFloor")
    y = CC_FLOOR
    n = CC_N
    def deck(u, v):
        r = 0.55 + (CC_R - 0.55) * v
        return np.stack([np.sin(u * TAU) * r, 0 * u + y, np.cos(u * TAU) * r], 1)
    def dc(u, v, p):
        k = np.floor(u * n) % 2
        c = np.where((k == 0)[:, None], hexc("#ffe3b8"), hexc("#ffc98f"))
        r = 0.55 + (CC_R - 0.55) * v
        c = np.where((r > CC_R - 0.16)[:, None], hexc("#ff9cc8"), c)
        c = np.where(((r > 1.03) & (r < 1.16))[:, None], hexc("#c79bff"), c)
        return c
    t.grid(deck, 160, 14, dc, None, "skin", closed=True, centre=(0, -5, 0))
    for r_ in (1.0, 1.2, CC_R - 0.17):
        t.tube(circ(r_, y + 0.002, 72), 0.014, GOLD if r_ != 1.0 else "#a678f0", seg=5, mat="metal", closed=True)
    for i in range(n):  # inlaid hearts and stars
        o = out_((i + 0.5) / n * TAU)
        R = np.stack([np.cross(V(0, 1, 0), o), o, V(0, 1, 0)], 1)
        t.puffy("star" if i % 2 else "heart", o * 2.0 + V(0, y + 0.002, 0), 0.17, "#ffffff" if i % 2 else "#ff8fc4", None, R, 0.04, "satin")
    lathe(t, [(CC_R - 0.05, 0.16), (CC_R + 0.02, 0.17), (CC_R + 0.02, y - 0.02), (CC_R - 0.03, y)], ["#ff7fb4", "#ff7fb4", "#ff9cc8", "#ffd0e4"], seg=80, mat="gloss")
    for r_, y_ in ((CC_R + 0.025, y - 0.005), (CC_R + 0.025, 0.175)):
        t.tube(circ(r_, y_, 80), 0.016, GOLD, seg=6, mat="metal", closed=True)
    for i in range(n * 2):
        a = (i + 0.5) / (n * 2) * TAU
        o = out_(a)
        t.puffy("heart" if i % 2 else "flower", o * (CC_R + 0.02) + V(0, 0.255, 0), 0.055, "#ffffff" if i % 2 else YELLOW, None, face_to(o), 0.25, "gloss", n=14 if i % 2 else 15)
    # the column: eight sides, mirrors and paintings by turns
    R0, y1 = 0.6, 3.15
    lathe(t, [(0.80, y), (0.80, y + 0.07), (0.70, y + 0.12), (0.66, y + 0.22)], ["#b98bff", "#d3b4ff", "#e6d4ff", "#ffffff"], seg=32)
    for i in range(8):
        a = i / 8 * TAU
        o, R = out_(a), face_to(out_(a))
        c = o * R0
        w = R0 * math.tan(math.pi / 8)
        bx(t, c - o * 0.03 + V(0, (y + y1) / 2 + 0.05, 0), (w, (y1 - y) / 2 - 0.05, 0.03), "#fff0f7" if i % 2 else "#ff9cc8", 0.01, "gloss", R)
        A = np.array(outline("oval", 28)) * V(0.20, 0.56)[:2]
        q = c + V(0, y + 0.98, 0)
        if i % 2:  # a mirror
            slab(t, A, 0.012, "#cfeaff", q + o * 0.004, R, "gloss", 0.004); slab(t, A * V(0.3, 0.75)[:2] + V(-0.05, 0.05)[:2], 0.004, "#ffffff", q + o * 0.012, R, "gloss", 0.002)
        else:
            slab(t, A, 0.012, SKY, q + o * 0.004, R, "gloss", 0.004)
            t.puffy("round", q + o * 0.006 + V(0, -0.36, 0), 0.10, "#8fd46a", None, R, 0.05, "satin", stretch=(1.2, 0.6))
            t.puffy(("heart", "star", "flower", "butterfly")[i // 2] if i // 2 != 3 else "heart", q + o * 0.01 + V(0, 0.02, 0), 0.105, (HOT, YELLOW, "#ffffff", VIOLET)[i // 2], None, R, 0.18, "gloss")
            for x, yy in ((-0.07, -0.26), (0.07, -0.24), (0.0, 0.32)):
                t.puffy("flower", q + R @ V(x, yy, 0.01), 0.032, (YELLOW, "#ffffff", ROSE)[int(x * 20 + 2) % 3], None, R, 0.25, "gloss", n=15)
        t.tube(np.concatenate([A * 1.05, np.full((28, 1), 0.012)], 1) @ R.T + q, 0.018, GOLD, seg=6, mat="metal", closed=True)
        t.jewel(q + V(0, 0.61, 0) + o * 0.015, 0.035, (HOT, VIOLET)[i % 2], None, R, claws=0)
        # upper panel: scrolls
        for s in S2:
            t.filigree([c + R @ V(s * 0.02, 1.98, 0.012), c + R @ V(s * 0.12, 2.02, 0.012), c + R @ V(s * 0.17, 2.16, 0.012), c + R @ V(s * 0.10, 2.24, 0.012), c + R @ V(s * 0.07, 2.15, 0.012)], 0.011, n=16, seg=5)
        t.puffy("heart", c + R @ V(0, 2.45, 0.008), 0.09, HOT if i % 2 else "#ffffff", None, R, 0.2, "gloss")
        e = out_(a + TAU / 16) * (R0 / math.cos(math.pi / 8) + 0.005)
        t.tube([e + V(0, y + 0.1, 0), e + V(0, y1, 0)], 0.03, GOLD, seg=8, mat="metal")
        for yy in (y + 0.3, 1.6, 2.9):
            t.ball(e + V(0, yy, 0), 0.05, PEARL, None, "pearl", seg=8)
    lathe(t, [(0.64, y1 - 0.2), (0.72, y1 - 0.12), (0.76, y1 - 0.02), (0.9, y1 + 0.05)], ["#ffffff", "#e6d4ff", "#d3b4ff", "#b98bff"], seg=32)
    return t.build()


def cc_roof():
    """the striped roof: eaves at y 3.2, tip at 5.1; the shields hang down to 2.72"""
    t = Toy("ccRoof")
    n, r0, y0, h = CC_N, 3.02, 3.2, 1.25
    prof = lambda v: (r0 * (1 - v) ** 0.9 * (1 - 0.10 * np.sin(v * math.pi)) + 0.16 * v, y0 + h * (0.72 * v + 0.28 * v ** 3))
    def top(u, v):
        r, y = prof(v)
        puff = 0.055 * np.abs(np.sin(u * math.pi * n)) * pos(np.sin(np.clip(v * 1.1 + 0.12, 0, 1) * math.pi)) ** 0.5
        return np.stack([np.sin(u * TAU) * r, y + puff, np.cos(u * TAU) * r], 1)
    def tc(u, v, p):
        c = np.where((np.floor(u * n) % 2 == 0)[:, None], hexc("#ff5c94"), hexc("#fff6f0"))
        return c * (0.82 + 0.18 * np.abs(np.sin(u * math.pi * n)))[:, None]
    t.grid(lambda u, v: top(u, v), n * 12, 12, tc, None, "satin", closed=True, centre=(0, 1, 0))
    t.grid(lambda u, v: top(u, v) - V(0, 0.03, 0) * np.ones((len(u), 1)), n * 4, 6, lambda u, v, p: np.where((np.floor(u * n) % 2 == 0)[:, None], hexc("#ff9cc0"), hexc("#fff0e4")), None, "satin", closed=True, centre=(0, 12, 0))
    for i in range(n):
        a = i / n * TAU
        k = np.linspace(0, 0.985, 12)
        P = top(np.full(12, i / n), k) + V(0, 0.012, 0)
        t.tube(P, 0.018, GOLD, seg=5, mat="metal")
        # shields along the edge
        am = (i + 0.5) / n * TAU
        w = r0 * math.sin(math.pi / n) * 0.97
        x = np.linspace(-1, 1, 15)
        low = -0.40 - 0.13 * np.sqrt(np.clip(1 - x * x, 0, 1))
        def board(u, v, am=am, w=w):
            xx = u * 2 - 1
            lo = -0.30 - 0.17 * np.sqrt(np.clip(1 - xx * xx, 0, 1))
            q = am + xx * math.pi / n
            yy = 0.10 + (lo - 0.10) * v
            return np.stack([np.sin(q) * (r0 + 0.05 + 0.03 * v), y0 + yy, np.cos(q) * (r0 + 0.05 + 0.03 * v)], 1)
        o = out_(am)
        c = ("#ffffff", "#ffb3d6")[i % 2]
        t.grid(board, 14, 5, lambda u, v, p, c=c: mix(c, "#ffffff", 0.0 * v), None, "gloss", centre=(0, y0, 0))
        t.grid(lambda u, v: board(u, v) * V(0.985, 1, 0.985), 12, 3, "#e88fb8", None, "gloss", centre=lambda p: p * V(3, 1, 3))
        E = board(np.linspace(0, 1, 19), np.ones(19))
        t.tube(E, 0.02, GOLD, seg=6, mat="metal")
        R = face_to(o)
        q = o * (r0 + 0.085) + V(0, y0 - 0.13, 0)
        A = np.array(outline("oval", 20)) * V(0.15, 0.155)[:2]
        slab(t, A, 0.012, "#cfeaff" if i % 2 else HOT, q, R, "gloss", 0.004)
        t.tube(np.concatenate([A * 1.08, np.full((20, 1), 0.012)], 1) @ R.T + q, 0.014, GOLD, seg=5, mat="metal", closed=True)
        t.puffy("heart" if not i % 2 else "star", q + o * 0.01, 0.07 if not i % 2 else 0.05, "#ffffff" if not i % 2 else GOLD, None, R, 0.2, "gloss" if not i % 2 else "metal")
        e = out_(a) * (r0 + 0.07)
        t.ball(e + V(0, y0 - 0.31, 0), 0.036, PEARL, None, "pearl", seg=8)
        bud(t, e + V(0, y0 + 0.11, 0), 0.09, (ROSE, "#ffd447")[i % 2], ("#ffd0e4", "#fff2b8")[i % 2], face_to(out_(a) + V(0, 0.35, 0)), "#6fbf73")
    t.tube(circ(r0 + 0.05, y0 + 0.1, 96), 0.03, GOLD, seg=6, mat="metal", closed=True)
    y = y0 + h
    lathe(t, [(0.20, y - 0.03), (0.26, y + 0.02), (0.18, y + 0.09), (0.10, y + 0.14), (0.16, y + 0.24), (0.10, y + 0.33), (0.03, y + 0.37)], ["#b98bff", "#d3b4ff", "#b98bff", GOLD, GOLD, GOLD, GOLD], seg=20)
    little_crown(t, (0, y + 0.36, 0), 0.17, 0.2, n=8)
    t.ball((0, y + 0.42, 0), 0.12, HOT, None, "gloss", seg=14)
    return t.build()


# ================================================================== teacups
CUP_SEAT = 0.52


def cup():
    """a big cup on its saucer; the white gloss gets its colour in the browser. Bench at y 0.52, radius 0.78; rim y 0.86, radius 1.24"""
    t = Toy("ffCup")
    def sau(u, v):
        r = 0.45 + 1.13 * v
        w = 1 + 0.03 * np.cos(u * TAU * 16) * v ** 3
        return np.stack([np.sin(u * TAU) * r * w, 0.05 + 0.10 * v ** 2.2, np.cos(u * TAU) * r * w], 1)
    t.grid(sau, 128, 8, lambda u, v, p: np.where((v > 0.86)[:, None], hexc("#fff2c4"), np.where(((v > 0.58) & (v < 0.68))[:, None], hexc("#ffffff"), hexc("#f2f2f2"))), None, "gloss", closed=True, centre=(0, -9, 0))
    t.grid(lambda u, v: sau(u, v) * V(0.995, 1, 0.995) - V(0, 0.022, 0), 64, 4, "#dcdce6", None, "gloss", closed=True, centre=(0, 9, 0))
    t.tube(sau(np.arange(128) / 128, np.ones(128)) + V(0, 0.004, 0), 0.017, GOLD, seg=5, mat="metal", closed=True)
    P = spline([(0.50, 0.08, 0), (0.52, 0.15, 0), (0.72, 0.20, 0), (0.98, 0.36, 0), (1.12, 0.60, 0), (1.17, 0.78, 0), (1.25, 0.87, 0)], 22)[:, :2]
    lathe(t, [tuple(q) for q in P], "#ffffff", seg=64, mat="gloss")
    lathe(t, [(1.25, 0.87), (1.20, 0.875), (1.12, 0.77), (1.07, 0.58), (1.02, 0.5)], "#fff6ee", seg=64, mat="skin")
    lathe(t, [(1.05, CUP_SEAT - 0.02), (0.98, CUP_SEAT), (0.60, CUP_SEAT), (0.55, CUP_SEAT - 0.03), (0.55, 0.2)], ["#ff9cc8", "#ffb3d6", "#ffb3d6", "#ff8fc0", "#d9689c"], seg=48, mat="velvet")
    lathe(t, [(0.56, 0.21), (0, 0.21)], "#ffe3b8", seg=32, mat="skin")
    t.tube(circ(1.25, 0.875, 96), 0.027, GOLD, seg=7, mat="metal", closed=True)
    t.tube(circ(0.535, 0.13, 48), 0.022, GOLD, seg=6, mat="metal", closed=True)
    # painted garland: roses, leaves, dots
    prof = lambda y: float(np.interp(y, P[:, 1], P[:, 0]))
    for i in range(12):
        a = i / 12 * TAU
        y = 0.60 + 0.05 * math.cos(i * math.pi)
        o = out_(a); R = face_to(o + V(0, -0.2, 0))
        t.puffy("flower", o * prof(y) + V(0, y, 0), 0.115 if i % 2 else 0.095, ("#ff8fc0", "#fff3a8")[i % 2], None, R, 0.16, "satin", n=25, tip="#ffffff")
        t.puffy("round", o * (prof(y) + 0.013) + V(0, y, 0), 0.034, (GOLD, HOT)[i % 2], None, R, 0.35, "gloss", n=10)
        for s in S2:
            b = a + s * 0.135
            q = out_(b) * (prof(y - 0.01) + 0.002) + V(0, y - 0.01, 0)
            t.puffy("leaf", q, 0.075, "#6fc86a", None, face_to(out_(b) + V(0, -0.2, 0)) @ rot(rz=-s * 68), 0.12, "satin", n=10)
    Q = np.stack([np.sin(np.arange(96) / 96 * TAU) * prof(0.775), np.full(96, 0.775), np.cos(np.arange(96) / 96 * TAU) * prof(0.775)], 1) * V(1.004, 1, 1.004)
    t.beads(Q, 0.016, 0.115, GOLD, closed=True, mat="metal", seg=6)
    # handle: a heart-shaped loop at +x
    H = spline([(1.13, 0.72, 0), (1.34, 0.80, 0), (1.56, 0.70, 0), (1.55, 0.50, 0), (1.36, 0.36, 0), (1.03, 0.36, 0)], 26)
    t.tube(H, 0.062 * (1 + 0.25 * np.sin(np.linspace(0, math.pi, 26))), "#ffffff", seg=12, mat="gloss")
    t.tube(H + V(0, 0, 0.066), 0.012, GOLD, seg=5, mat="metal"); t.tube(H - V(0, 0, 0.066), 0.012, GOLD, seg=5, mat="metal")
    t.ball(H[7] + V(0, 0.09, 0), 0.05, GOLD, None, "metal", seg=10)
    return paintable(t).build()


def cup_wheel():
    """the steering wheel on its post, standing on the cup's floor (y 0.21); the wheel at y 0.86"""
    t = Toy("ffCupWheel")
    lathe(t, [(0.16, 0.21), (0.15, 0.25), (0.06, 0.32), (0.05, 0.7), (0.09, 0.8), (0.05, 0.86)], ["#b98bff", "#d3b4ff", "#ffffff", "#ffffff", "#d3b4ff", "#b98bff"], seg=18)
    t.tube(circ(0.27, 0.87, 48), 0.03, GOLD, seg=9, mat="metal", closed=True)
    for i in range(5):
        o = out_(i / 5 * TAU)
        t.tube([V(0, 0.86, 0), o * 0.27 + V(0, 0.87, 0)], 0.017, "#ffffff", seg=7, mat="gloss")
        t.ball(o * 0.27 + V(0, 0.89, 0), 0.035, PARTY[i], None, "gloss", seg=9)
    t.puffy("heart", (0, 0.875, 0), 0.1, HOT, None, rot(rx=-90), 0.35, "gloss")
    return t.build()


def cup_floor():
    """round turntable, radius 3.9, its top at y 0.16"""
    t = Toy("ffCupFloor")
    def fn(u, v):
        r = 3.9 * v
        return np.stack([np.sin(u * TAU) * r, 0 * u + 0.16, np.cos(u * TAU) * r], 1)
    def col(u, v, p):
        r = 3.9 * v
        sw = (u * 14 + 0.9 * v) % 1 < 0.5
        c = np.where(sw[:, None], hexc("#ffc7e0"), hexc("#fff0f7"))
        c = np.where((r > 3.55)[:, None], hexc("#b98bff"), c)
        c = np.where(((r > 3.35) & (r <= 3.55))[:, None], hexc("#fff0b8"), c)
        return np.where((r < 0.9)[:, None], hexc("#d3b4ff"), c)
    t.grid(fn, 224, 24, col, None, "skin", closed=True, centre=(0, -9, 0))
    lathe(t, [(4.02, 0.0), (4.02, 0.12), (3.96, 0.16), (3.85, 0.165)], ["#8a5fe0", "#b98bff", "#d3b4ff", "#d3b4ff"], seg=96)
    t.tube(circ(3.97, 0.165, 120), 0.025, GOLD, seg=6, mat="metal", closed=True)
    return t.build()


def teapot():
    """the big teapot in the middle of the cups, 2.2 high, smiling"""
    t = Toy("ffPot")
    f = lambda p: ell((0, 0.92, 0), (0.82, 0.74, 0.82))(p)
    lathe(t, [(0.45, 0.0), (0.55, 0.05), (0.42, 0.14), (0.50, 0.26), (0.76, 0.55), (0.84, 0.9), (0.76, 1.22), (0.52, 1.5), (0.40, 1.58)], "#ffffff", seg=48, smooth=26)
    t.tube(circ(0.42, 1.58, 48), 0.03, GOLD, seg=7, mat="metal", closed=True); t.tube(circ(0.5, 0.045, 48), 0.03, GOLD, seg=6, mat="metal", closed=True)
    lathe(t, [(0.40, 1.585), (0.34, 1.68), (0.18, 1.78), (0.06, 1.84)], ["#ff9cc8", "#ffb3d6", "#ffd0e4", "#ffffff"], seg=32, smooth=10)
    t.ball((0, 1.92, 0), 0.11, GOLD, None, "metal", seg=14)
    S = spline([(0.68, 0.70, 0), (0.98, 0.82, 0), (1.10, 1.12, 0), (1.32, 1.42, 0)], 16)
    t.tube(S, np.linspace(0.19, 0.085, 16), "#ffffff", seg=14, mat="gloss"); t.tube(ring_path(0.09, 0.09, 20) @ face_to(S[-1] - S[-2]).T + S[-1], 0.024, GOLD, seg=6, mat="metal", closed=True)
    H = spline([(-0.62, 1.28, 0), (-1.02, 1.42, 0), (-1.24, 1.08, 0), (-1.08, 0.68, 0), (-0.74, 0.62, 0)], 24)
    t.tube(H, 0.07, "#ffffff", seg=12, mat="gloss"); t.tube(H + V(0, 0, 0.07), 0.013, GOLD, seg=5, mat="metal")
    prof = lambda p: 1
    g = lambda p: np.hypot(p[:, 0], p[:, 2]) - np.interp(p[:, 1], [0.26, 0.55, 0.9, 1.22, 1.5], [0.50, 0.76, 0.84, 0.76, 0.52])
    eyes(t, g, 0.2, 1.02, 0.075, z0=2)
    smile(t, g, 0.13, 0.86, 0.06, 0.018, z0=2)
    for s in S2:
        q, n = onto(g, s * 0.37, 0.88, 2); t.puffy("round", q, 0.075, "#ffb3cb", None, face_to(n), 0.12, "satin")
    for i in range(14):
        a = (i + 0.5) / 14 * TAU
        q = out_(a) * 0.72 + V(0, 1.29, 0); n = out_(a) + V(0, 0.45, 0)
        t.puffy("flower", q, 0.10, ("#ff8fc0", "#fff3a8", "#c9b0ff")[i % 3], None, face_to(n), 0.18, "satin", n=20, tip="#ffffff"); t.ball(q + unit(n) * 0.02, 0.025, GOLD, None, "gloss", seg=7)
    return paintable(t).build()


# ================================================================== bumper cars: drive towards +z; two seats at y 0.40, x -0.31 / 0.31, z -0.28
def bumper_car():
    t = Toy("ffBumper")
    # rubber ring
    def ring(u, v):
        a, b = u * TAU, v * TAU
        pw = lambda x, e: np.sign(x) * np.abs(x) ** e
        x, z = pw(np.sin(a), 0.62), pw(np.cos(a), 0.72)
        q = 1 + 0.03 * np.cos(b * 4)
        n = unit(np.stack([x / 0.8, 0 * x, z / 1.02], 1))
        return np.stack([x * 0.80, 0 * x + 0.22, z * 1.02], 1) + n * (np.cos(b) * 0.115 * q)[:, None] + V(0, 1, 0) * (np.sin(b) * 0.13 * q)[:, None]
    t.grid(ring, 72, 14, lambda u, v, p: np.where((np.floor(u * 24) % 6 == 0)[:, None], hexc("#ffffff"), hexc("#5a4a92")), None, "skin", closed=True, centre=lambda p: p * V(0.86, 0, 0.88) + V(0, 0.22, 0))
    def f(p):
        o = smin(box((0, 0.40, -0.06), (0.70, 0.27, 0.86), 0.24)(p), ell((0, 0.44, 0.62), (0.58, 0.25, 0.42))(p), 0.12)
        o = smin(o, box((0, 0.66, -0.72), (0.60, 0.26, 0.17), 0.14)(p), 0.10)
        o = smax(o, -box((0, 0.72, -0.20), (0.585, 0.36, 0.44), 0.12)(p), 0.03)
        return smax(o, 0.10 - p[:, 1], 0.02)
    t.shape(f, "#ffffff", vox=0.024, mat="gloss", adapt=0.4, lo=(-0.85, 0.05, -1.05), hi=(0.85, 1.05, 1.15))
    # inside: floor, bench with buttons
    bx(t, (0, 0.37, -0.2), (0.57, 0.02, 0.43), "#8a6ad0", 0.01, "skin")
    pillow(t, (0, 0.375, -0.36), (0.56, 0.055, 0.21), "#fff0c8", n=12, mat="satin", trim=GOLD)
    pillow(t, (0, 0.66, -0.545), (0.55, 0.05, 0.22), "#fff0c8", R=rot(rx=78), n=12, mat="satin", trim=GOLD)
    for x in (-0.36, -0.12, 0.12, 0.36):
        t.ball((x, 0.68, -0.485), 0.018, GOLD, None, "metal", seg=7)
    # edge of the cockpit
    a = np.arange(48) / 48 * TAU
    pw = lambda x, e: np.sign(x) * np.abs(x) ** e
    P = np.stack([pw(np.sin(a), 0.5) * 0.60, np.full(48, 1.2), -0.20 + pw(np.cos(a), 0.5) * 0.46], 1)
    for _ in range(60):
        P[:, 1] -= np.clip(f(P * V(1.045, 1, 1.0) + V(0, 0, 0)) , -0.03, 0.03) * 0.8
    t.tube(P * V(1.03, 1, 1.02), 0.026, GOLD, seg=7, mat="metal", closed=True)
    # a smiling face: headlights for eyes, a grille that laughs
    for s in S2:
        q, n = onto(f, s * 0.32, 0.50, 1.6)
        R = face_to(unit(n + V(0, 0, 1.2)))
        t.ball(q, (0.115, 0.115, 0.07), GOLD, None, "metal", R, seg=18)
        t.ball(q + R @ V(0, 0, 0.028), (0.092, 0.092, 0.06), "#fffbe0", None, "glow", R, seg=16)
        t.ball(q + R @ V(0.012 * -s, -0.005, 0.072), (0.04, 0.048, 0.018), "#3a2a4a", None, "gloss", R, seg=12)
        t.ball(q + R @ V(0.012 * -s - 0.012, 0.014, 0.09), 0.012, "#ffffff", None, "glow", seg=6)
        q, n = onto(f, s * 0.47, 0.36, 1.6); t.puffy("round", q, 0.052, "#ffb0c8", None, face_to(n), 0.15, "satin")
    smile(t, f, 0.17, 0.37, 0.075, 0.018, "#5a3a72", z0=1.6)
    # star on the bonnet, stripes, tail lights, flag pole
    q = V(0, 1.4, 0.62)
    for _ in range(60):
        q = q - V(0, 1, 0) * np.clip(f(q[None])[0], -.05, .05)
    n = grad(f, q[None])[0]
    t.puffy("star", q, 0.17, GOLD, None, face_to(n, (0, 0, -1)), 0.16, "metal"); t.gem(q + n * 0.03, 0.055, HOT, None, face_to(n, (0, 0, -1)), "round")
    for s in S2:
        L = []
        for z in np.linspace(-0.66, 0.50, 14):
            w = V(s * 1.0, 0.42, z)
            for _ in range(40):
                w = w - V(s, 0, 0) * np.clip(f(w[None])[0], -.05, .05)
            L.append(w)
        t.tube(L, 0.02, GOLD, seg=6, mat="metal")
        for i, z in enumerate((3, 6, 9)):
            w = L[z] + V(0, 0.10, 0)
            for _ in range(20):
                w = w - V(s, 0, 0) * np.clip(f(w[None])[0], -.05, .05)
            t.puffy(("heart", "star", "heart")[i], w, 0.062, "#ffffff" if i != 1 else YELLOW, None, face_to(V(s, 0.1, 0)), 0.2, "satin")
        t.ball((s * 0.42, 0.50, -0.915), (0.07, 0.05, 0.035), "#ff4a5a", None, "glow", seg=10)
    t.tube([(0, 0.86, -0.80), (0, 1.9, -0.86), (0, 2.98, -0.90)], 0.022, "#e6e0f4", seg=8, mat="metal")
    lathe(t, [(0.07, 0.86), (0.06, 0.92), (0.03, 0.96)], GOLD, (0, 0, -0.80), 14, "metal")
    t.ball((0, 2.98, -0.90), 0.055, GOLD, None, "metal", seg=12)
    t.tube([(0, 2.99, -1.02), (0, 3.04, -0.9), (0, 2.99, -0.78)], 0.012, GOLD, seg=5, mat="metal")
    t.puffy([(0, 0), (0.95, 0.22), (0.62, 0.5), (0.95, 0.78), (0, 1)], (0.02, 2.2, -0.865), 0.34, YELLOW, None, None, 0.03, "satin")
    t.puffy([(0, 0), (0.95, 0.22), (0.62, 0.5), (0.95, 0.78), (0, 1)], (0.02, 2.2, -0.87), 0.34, YELLOW, None, None, -0.03, "satin")
    return paintable(t).build()


def car_wheel():
    """steering wheel; hub at the origin, its face towards the driver (-z, tilted)"""
    t = Toy("ffCarWheel")
    t.tube(ring_path(0.14, 0.14, 32), 0.021, "#5a4a92", seg=8, mat="gloss", closed=True)
    for i in range(3):
        a = i / 3 * TAU + math.pi / 2
        t.tube([(0, 0, 0), (math.cos(a) * 0.14, math.sin(a) * 0.14, 0)], 0.013, GOLD, seg=6, mat="metal")
    t.ball((0, 0, 0), (0.045, 0.045, 0.03), HOT, None, "gloss", seg=12)
    t.tube([(0, 0, 0.0), (0, 0, 0.2)], 0.02, "#e6e0f4", seg=7, mat="metal")
    return t.build()


def arena():
    """the hall of the bumper cars: floor 11 x 6.6 at y 0.06, back wall at z -3.4, posts, a striped edge in front of the ceiling at y 3.6"""
    t = Toy("ffArena")
    W, Z0, Z1 = 5.5, -3.4, 3.2
    fl = lambda y, x0, x1, z0, z1: (lambda u, v: np.stack([x0 + (x1 - x0) * u, 0 * u + y, z0 + (z1 - z0) * v], 1))
    t.grid(fl(0.055, -W, W, Z0, Z1), 8, 6, "#8f86e8", None, "skin", centre=(0, -9, 0))
    for i in range(22):
        for j in range(13):
            if (i + j) % 2:
                t.grid(fl(0.06, -W + i * W / 11 + 0.01, -W + (i + 1) * W / 11 - 0.01, Z0 + j * (Z1 - Z0) / 13 + 0.01, Z0 + (j + 1) * (Z1 - Z0) / 13 - 0.01), 1, 1, "#a79ff2", None, "skin", centre=(0, -9, 0))
    flat = rot(rx=-90)
    t.puffy("star", (0, 0.066, 0.1), 2.5, "#ffe28a", None, flat, 0.006, "satin"); t.puffy("star", (0, 0.082, 0.1), 1.6, "#fff3c8", None, flat, 0.006, "satin")
    for x0, z0, hx, hz in ((0, Z0 + 0.05, W, 0.12), (-W, -0.1, 0.12, 3.35), (W, -0.1, 0.12, 3.35), (0, Z1, W, 0.12)):
        bx(t, (x0, 0.12, z0), (hx, 0.12, hz), "#ff7fb4", 0.04, "gloss")
    for x in np.arange(-W + 0.35, W, 0.7):  # fence at the back
        bx(t, (x, 0.42, Z0 + 0.05), (0.08, 0.30, 0.05), "#ffffff" if round((x + W) / 0.7) % 2 else YELLOW, 0.03, "gloss")
    bx(t, (0, 0.74, Z0 + 0.05), (W, 0.05, 0.09), "#ff7fb4", 0.03, "gloss")
    # the back wall: night-blue with stars, a rainbow
    bx(t, (0, 2.0, Z0 - 0.1), (W, 1.95, 0.05), "#6f63d8", 0.02, "skin", low="#9a8cf0")
    rnd = np.random.default_rng(4)
    for i, c in enumerate(("#ff5c8a", "#ff9a4a", "#ffd84a", "#7fd88a", "#62b8f7", "#b98bff")):
        r = 2.55 - i * 0.2
        t.tube([(math.cos(a) * r * 1.25, 0.8 + math.sin(a) * r * 0.92, Z0 - 0.03) for a in np.linspace(0, math.pi, 40)], 0.1, c, seg=6, mat="satin", flat=0.5)
    for i in range(44):
        x, y = rnd.uniform(-W + 0.3, W - 0.3), rnd.uniform(1.0, 3.7)
        if (x / 3.3) ** 2 + ((y - 0.8) / 2.5) ** 2 < 1.05 and (x / 1.7) ** 2 + ((y - 0.8) / 1.3) ** 2 > 0.8:
            continue
        t.puffy("star", (x, y, Z0 - 0.045), rnd.uniform(0.07, 0.17), (YELLOW, "#ffffff", "#ffb3d6")[i % 3], None, rot(rz=rnd.uniform(-30, 30)), 0.12, "gloss")
    # posts and the ceiling's edge
    for x in (-W, W):
        for z in (Z0 + 0.1, Z1 - 0.05):
            t.tube([(x, 0.1, z), (x, 3.7, z)], 0.11, "#fff6f0", seg=14, mat="gloss")
            k = np.linspace(0, 1, 70); w = k * TAU * 5
            t.tube(np.stack([x + np.cos(w) * 0.108, 0.25 + 3.3 * k, z + np.sin(w) * 0.108], 1), 0.035, HOT, seg=5, mat="gloss")
            t.ball((x, 0.22, z), 0.17, GOLD, None, "metal", seg=14)
    for i in range(12):  # the ceiling's net
        x = -W + (i + 0.5) * W / 6
        t.tube([(x, 3.62, Z0), (x, 3.62, Z1 - 0.1)], 0.014, "#c9bff5", seg=4, mat="metal")
    for i in range(7):
        z = Z0 + (i + 0.5) * (Z1 - Z0) / 7
        t.tube([(-W, 3.62, z), (W, 3.62, z)], 0.014, "#c9bff5", seg=4, mat="metal")
    for i in range(14):
        x0, w = -W + (i + 0.5) * W / 7, W / 14
        A = [(-w, 0.42), (w, 0.42)][::-1] + [(-w + 2 * w * k, -0.16 * math.sin(k * math.pi)) for k in np.linspace(0, 1, 9)]
        slab(t, A, 0.06, ("#ff5c94", "#fff6f0")[i % 2], (x0, 3.62, Z1), None, "gloss", 0.012, mid=(0, 0.15))
        t.puffy("star", (x0, 3.80, Z1 + 0.03), 0.1, ("#ffffff", GOLD)[i % 2], None, None, 0.2, "gloss" if i % 2 == 0 else "metal")
    t.tube([(-W, 4.05, Z1), (W, 4.05, Z1)], 0.045, GOLD, seg=8, mat="metal")
    return t.build()


# ================================================================== the games tent
def valance(t, x0, x1, y, z, n, drop=0.26, colors=("#ff5c94", "#fff6f0"), up=0.12, R=None):
    w = (x1 - x0) / n
    for i in range(n):
        A = [(w / 2, up), (-w / 2, up)] + [(-w / 2 + w * k, -(drop - w * 0.32) - w * 0.32 * math.sin(k * math.pi)) for k in np.linspace(0, 1, 9)]
        slab(t, A, 0.035, colors[i % 2], (x0 + w * (i + 0.5), y, z), R, "satin", 0.008, mid=(0, 0))
        P = [(x0 + w * i + w * k, y - (drop - w * 0.32) - w * 0.32 * math.sin(k * math.pi), z + 0.012) for k in np.linspace(0, 1, 11)]
        t.tube(P, 0.014, GOLD, seg=5, mat="metal")


def stripes(t, fn, n, colors=("#ff9cc0", "#fff3ec"), folds=0.03, nu=None, nv=2, mat="satin", centre=None):
    """a striped cloth: fn(u, v, depth) -> points; n stripes"""
    g = lambda u, v: fn(u, v, folds * np.abs(np.sin(u * math.pi * n)))
    col = lambda u, v, p: np.where((np.floor(np.clip(u, 0, 0.9999) * n) % 2 == 0)[:, None], hexc(colors[0]), hexc(colors[1])) * (0.80 + 0.2 * np.abs(np.sin(u * math.pi * n)))[:, None]
    return t.grid(g, nu or n * 6, nv, col, None, mat, centre=centre)


def game_tent():
    """open to the front: 5.6 wide, back wall at z -1.9, two shelves (y 1.42 and 2.12, z -1.62), floor y 0.05"""
    t = Toy("ffGameTent")
    W, D, H = 2.8, 1.9, 2.95
    bx(t, (0, 0.025, -0.3), (W + 0.15, 0.025, 1.75), "#e6b98a", 0.01, "skin")
    for i in range(12):
        bx(t, (-W + (i + 0.5) * W / 6, 0.052, -0.3), (W / 12 - 0.012, 0.004, 1.7), "#f0c898" if i % 2 else "#f7d7ac", 0.003, "skin")
    stripes(t, lambda u, v, d: np.stack([(u * 2 - 1) * W, 0.05 + H * v, -D + d], 1), 16, centre=(0, 1.5, -9))
    for s in S2:
        stripes(t, lambda u, v, d, s=s: np.stack([s * (W - d), 0.05 + H * v, -D + 2.4 * u], 1), 8, centre=(s * 9, 1.5, 0))
        t.tube([(s * W, 0, 0.62), (s * W, H + 0.1, 0.62)], 0.05, GOLD, seg=10, mat="metal"); t.ball((s * W, 0.06, 0.62), 0.1, GOLD, None, "metal", seg=12); t.ball((s * W, H + 0.62, 0.62), 0.1, HOT, None, "gloss", seg=12)
        # tied-back curtains
        def drape(u, v, s=s):
            k = 0.62 * (1 - np.sin(np.clip(v / 0.62, 0, 1) * math.pi / 2)) if False else 0
            w = np.where(v < 0.58, 0.72 - 0.50 * step(0.0, 0.58, v), 0.22 + 0.13 * step(0.58, 1, v))
            y = H - (H - 0.15) * v
            return np.stack([s * (W - 0.06 - w * u), y, 0.60 + 0.05 * np.sin(u * TAU * 4.5) * (0.4 + 0.6 * v)], 1)
        t.grid(drape, 48, 18, lambda u, v, p: shaded("#a678f0", 0.76 + 0.26 * np.sin(u * TAU * 4.5) ** 2), None, "satin", centre=(0, 1.5, -9))
        t.tube([(s * (W - 0.02), H - 0.58 * (H - 0.15), 0.62), (s * (W - 0.16), H - 0.6 * (H - 0.15) - 0.03, 0.69), (s * (W - 0.32), H - 0.58 * (H - 0.15), 0.62)], 0.035, GOLD, seg=7, mat="satin"); tassel(t, (s * (W - 0.16), H - 0.6 * (H - 0.15) - 0.05, 0.71), 0.22)
    # roof: striped, higher at the ridge
    R = lambda u, v: np.stack([(u * 2 - 1) * (W + 0.12) * (1 - 0.25 * np.sin(v * math.pi) * 0), H + 0.05 + 0.95 * pos(np.sin(v * math.pi)) ** 0.8, 0.72 - (0.72 + D + 0.05) * v], 1)
    stripes(t, lambda u, v, d: R(u, v) + V(0, 1, 0) * (d * 1.3)[:, None], 16, ("#ff5c94", "#fff6f0"), nv=14, centre=(0, 0, -0.6))
    for s in S2:
        A = [(-0.72, 0.0)] + [(-0.72 + (0.72 + D + 0.05) * k, 0.95 * math.sin(k * math.pi) ** 0.8) for k in np.linspace(0, 1, 14)] + [(D + 0.05, 0.0)]
        slab(t, A, 0.03, "#ffd0e0", (s * W, H + 0.05, 0), rot(ry=90), "satin", 0.005, mid=(0.6, 0.4))
    valance(t, -W - 0.12, W + 0.12, H + 0.03, 0.74, 16, 0.34)
    t.tube([(-W - 0.14, H + 0.15, 0.76), (W + 0.14, H + 0.15, 0.76)], 0.035, GOLD, seg=8, mat="metal")
    # sign: a duck-yellow plate with stars
    a = np.linspace(0, TAU, 41)[:-1]
    A = np.stack([np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.8 * 0.95, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.7 * 0.36], 1)
    slab(t, A, 0.08, "#ffd84a", (0, H + 0.52, 0.82), None, "gloss", 0.03); t.tube(np.concatenate([A * 1.03, np.zeros((40, 1))], 1) + V(0, H + 0.52, 0.84), 0.03, HOT, seg=7, mat="gloss", closed=True)
    for x, k, c in ((-0.55, 0.13, "#ffffff"), (0, 0.2, HOT), (0.55, 0.13, "#ffffff")):
        t.puffy("star" if x else "heart", (x, H + 0.52, 0.855), k, c, None, None, 0.22, "gloss")
    # shelves
    for y in (1.42, 2.12):
        bx(t, (0, y - 0.03, -1.62), (2.2, 0.03, 0.2), "#fff0f7", 0.012, "gloss"); t.tube([(-2.2, y - 0.03, -1.41), (2.2, y - 0.03, -1.41)], 0.022, GOLD, seg=6, mat="metal")
        for x in (-1.9, -0.65, 0.65, 1.9):
            t.filigree([(x, y - 0.07, -1.45), (x, y - 0.15, -1.52), (x, y - 0.30, -1.70), (x, y - 0.33, -1.8)], 0.016, n=12, seg=5)
    bunting(t, (-2.6, 2.86, -1.4), (2.6, 2.86, -1.4), 0.22, 15, PARTY, 0.2)
    return t.build()


def duck_pool():
    """a long basin, 3.0 x 1.24, 0.58 high; the water at y 0.50 (ducks swim an oval of 1.12 x 0.32)"""
    t = Toy("ffPool")
    a = np.arange(72) / 72 * TAU
    pw = lambda x, e: np.sign(x) * np.abs(x) ** e
    def wall(u, v, k=1.0, y0=0.03, y1=0.56):
        b = u * TAU
        flare = 0.94 + 0.06 * v
        return np.stack([pw(np.cos(b), 0.55) * 1.5 * k * flare, y0 + (y1 - y0) * v, pw(np.sin(b), 0.55) * 0.62 * k * flare], 1)
    t.grid(wall, 144, 4, lambda u, v, p: np.where((np.floor(u * 36) % 2 == 0)[:, None], hexc("#62b8f7"), hexc("#ffffff")), None, "skin", closed=True, centre=lambda p: p * V(0, 1, 0))
    t.grid(lambda u, v: wall(u, v, 0.93, 0.35), 72, 1, "#bfe6ff", None, "gloss", closed=True, centre=lambda p: p * V(5, 1, 5))
    rim = wall(np.arange(96) / 96, np.ones(96), 0.965); t.tube(rim, 0.055, "#ffd84a", seg=9, mat="gloss", closed=True)
    t.tube(wall(np.arange(96) / 96, np.zeros(96), 1.0), 0.03, GOLD, seg=6, mat="metal", closed=True)
    def water(u, v):
        b = u * TAU
        q = np.stack([pw(np.cos(b), 0.55) * 1.44 * v, 0 * u, pw(np.sin(b), 0.55) * 0.585 * v], 1)
        q[:, 1] = 0.50 + 0.008 * np.sin(q[:, 0] * 9 + q[:, 2] * 5) + 0.006 * np.sin(q[:, 2] * 17 - q[:, 0] * 6)
        return q
    t.grid(water, 72, 12, lambda u, v, p: mix("#4fb4ee", "#a6e4ff", np.clip(0.5 + 0.5 * np.sin(p[:, 0] * 9 + p[:, 2] * 5 + 1) * np.sin(p[:, 2] * 17 - p[:, 0] * 6), 0, 1)), None, "gloss", closed=True, centre=(0, -5, 0))
    for i in range(18):
        u = (i + 0.5) / 18
        q = wall(np.array([u]), np.array([0.5]), 1.0)[0]; q2 = wall(np.array([u + 0.002]), np.array([0.5]))[0]
        n = unit(np.cross(V(0, 1, 0), q2 - q)); n = n if n @ q > 0 else -n
        t.puffy(("star", "heart")[i % 2], q, 0.075, (YELLOW, ROSE)[i % 2], None, face_to(n), 0.2, "gloss")
    # two water lilies
    for x, z in ((-1.2, 0.30), (1.22, -0.28)):
        t.puffy([(math.cos(b) * 1, math.sin(b) * 1) for b in np.linspace(0.3, TAU - 0.3, 14)] + [(0.1, 0)], (x, 0.505, z), 0.13, "#6fc86a", None, rot(rx=-90), 0.05, "satin")
        t.puffy("flower", (x, 0.52, z), 0.07, "#ffb3d6", None, rot(rx=-90), 0.4, "satin", tip="#ffffff")
    return t.build()


def duck(name, Y, Y2):
    """a rubber duck with a ring on its head, looks towards +z, floats with y 0 on the water; the ring at (0, 0.255, 0.03)"""
    def f_():
        t = Toy(name)
        f = lambda p: smin(smin(ell((0, .06, -.005), (.085, .066, .102))(p), ell((0, .155, .035), (.058, .056, .055))(p), .035), cap((0, .09, -.085), (0, .128, -.12), .028, .008)(p), .03)
        t.shape(lambda p: smax(f(p), -.005 - p[:, 1], .01), Y, vox=.0125, mat="gloss", near=((0, .1, 0), .17), adapt=.4, paint=[(Y2, lambda p: step(.1, .02, p[:, 1]) * .5)])
        for s in S2:
            t.lock([(s * .072, .085, .035), (s * .10, .09, -.01), (s * .095, .10, -.06), (s * .085, .13, -.09)], .03, Y2, None, lambda p, s=s: V(s, .1, 0) + 0 * p, thick=.4, mat="gloss")
            t.ball((s * .027, .170, .081), (.0095, .013, .0065), "#35231c", None, "gloss", rot(ry=s * 20), seg=9)
            t.ball((s * .0245, .1755, .087), .0037, "#ffffff", None, "glow", seg=5)
            t.ball((s * .042, .148, .072), (.010, .008, .0045), "#ff9fb0", None, "satin", rot(ry=s * 30), seg=6)
        t.ball((0, .153, .094), (.024, .0075, .025), "#ff8a2b", None, "gloss", rot(rx=-14), seg=10); t.ball((0, .143, .089), (.019, .0065, .018), "#f0741a", None, "gloss", rot(rx=12), seg=8)
        t.tube(ring_path(.026, .026, 20, (0, .236, .03)), .0062, "#ffffff", seg=6, mat="metal", closed=True)
        t.tube(circ(.064, .112, 26) + V(0, 0, .02), .009, HOT, seg=6, mat="satin", closed=True)
        return t.build()
    return f_


def fish_rod():
    """a little striped rod: grip at y 0, tip at y 1.0; the line belongs to the page"""
    t = Toy("ffRod")
    for i in range(10):
        t.tube([(0, -0.12 + 0.112 * i, 0), (0, -0.12 + 0.112 * (i + 1), 0)], 0.017 - 0.001 * i, ("#ffffff", HOT)[i % 2] if i else "#8a5a2c", seg=8, r1=0.016 - 0.001 * i, mat="gloss")
    t.ball((0, 1.0, 0), 0.016, GOLD, None, "metal", seg=8); t.ball((0, -0.13, 0), 0.026, GOLD, None, "metal", seg=10)
    t.tube(ring_path(0.03, 0.03, 16, (0.03, 0.08, 0)), 0.007, GOLD, seg=5, mat="metal", closed=True)
    return t.build()


def fish_hook():
    """a big round blunt hook, hangs from y 0, no point"""
    t = Toy("ffHook")
    t.ball((0, 0, 0), 0.022, HOT, None, "gloss", seg=9)
    t.tube(spline([(0, -0.01, 0), (0, -0.07, 0), (0.028, -0.10, 0), (0.05, -0.07, 0)], 12), 0.0075, "#e6e0f4", seg=6, mat="metal"); t.ball((0.05, -0.066, 0), 0.0125, GOLD, None, "metal", seg=7)
    return t.build()


def kaisu(name, M, L, ribbon, patch):
    """the little prize teddy: 0.40 high, sits; softer and rounder than Frida's, with a ribbon round its neck and a star on its tummy"""
    def f_():
        t = Toy(name)
        D = "#6a4630"
        s = Skin(M, k=0.022, vox=0.011)
        s.add(ell((0, 0.115, -0.005), (0.095, 0.108, 0.085))).add(ell((0, 0.268, 0.008), (0.112, 0.098, 0.095)), k=0.016).add(ell((0, 0.245, 0.088), (0.046, 0.035, 0.034)), k=0.012)
        for q in S2:
            s.add(ell((q * 0.092, 0.347, 0.0), (0.045, 0.045, 0.024)), k=0.012).add(cap((q * 0.085, 0.165, 0.01), (q * 0.135, 0.13, 0.075), 0.034, 0.036), k=0.012)
            s.add(cap((q * 0.058, 0.045, 0.03), (q * 0.088, 0.042, 0.115), 0.044, 0.044), k=0.012)
            s.blob(L, ell((q * 0.092, 0.347, 0.026), (0.028, 0.028, 0.016)), 0.006).blob("#ff9fb0", ell((q * 0.08, 0.245, 0.075), 0.021), 0.014).blob(L, ell((q * 0.092, 0.042, 0.160), (0.03, 0.03, 0.012)), 0.005)
        s.cut(lambda p: p[:, 1], 0.012)
        s.blob(L, ell((0, 0.245, 0.112), (0.043, 0.034, 0.03)), 0.006).blob(L, ell((0, 0.105, 0.085), (0.062, 0.07, 0.03)), 0.01)
        base = s.d
        s.d = lambda p: base(p) + 0.0016 * np.sin(p[:, 0] * 210) * np.sin(p[:, 1] * 230 + 1) * np.sin(p[:, 2] * 220)
        t.skin(s, (-0.2, 0, -0.12), (0.2, 0.42, 0.2), ao=False)
        eyes(t, base, 0.047, 0.287, 0.0145, lash=False)
        q, n = onto(base, 0, 0.258); t.puffy("heart", q, 0.017, D, None, face_to(n), 0.5, "gloss", n=14, stretch=(1.2, 0.95))
        smile(t, base, 0.024, 0.238, 0.011, 0.003, D)
        t.tube(around_(base, (0, 0.187, 0), (0, 1, -0.1), 0.004, N=26, far=0.079), 0.012, ribbon, seg=6, mat="satin", closed=True)
        q, n = onto(base, 0, 0.180); bowlet(t, q + n * 0.012, 0.062, ribbon, face_to(V(0, 0.1, 1)), GOLD, 0.8)
        q, n = onto(base, 0, 0.098); t.puffy("star", q, 0.036, patch, None, face_to(n), 0.22, "satin")
        return t.build()
    return f_


# ================================================================== candyfloss
def floss(name, c1, c2):
    """candyfloss on a striped paper stick: held at y 0.07, the cloud 0.30..0.72"""
    def f_():
        t = Toy(name)
        for i in range(8):
            t.tube([(0, 0.05 * i, 0), (0, 0.05 * (i + 1), 0)], 0.0095 + 0.0008 * i, ("#ffffff", "#ff9cc8")[i % 2], seg=8, mat="satin")
        B = [((0, 0.44, 0), 0.115), ((0.075, 0.50, 0.03), 0.105), ((-0.08, 0.50, 0.02), 0.105), ((0.0, 0.53, -0.07), 0.11), ((0.0, 0.52, 0.085), 0.10), ((0.055, 0.60, -0.01), 0.095), ((-0.05, 0.61, 0.03), 0.095), ((0.0, 0.68, 0.0), 0.075), ((0.01, 0.36, 0), 0.075)]
        def f(p):
            d = None
            for c, r in B:
                q = ell(c, r)(p); d = q if d is None else smin(d, q, 0.018)
            a = np.arctan2(p[:, 0], p[:, 2])
            return d + 0.006 * np.sin(p[:, 1] * 95 + a * 2 + 2.5 * np.sin(p[:, 0] * 26)) + 0.004 * np.sin(p[:, 0] * 88 + p[:, 2] * 61 + p[:, 1] * 33)
        t.shape(f, c1, vox=0.0125, mat="velvet", adapt=0.1, near=((0, 0.53, 0), 0.27), paint=[(c2, lambda p: np.clip(0.5 + 0.5 * np.sin(p[:, 1] * 95 + np.arctan2(p[:, 0], p[:, 2]) * 2 + 2.5 * np.sin(p[:, 0] * 26)), 0, 1) * 0.55), ("#ffffff", lambda p: step(0.56, 0.75, p[:, 1]) * 0.35)])
        for i in range(9):
            a = i * 2.4; h = 0.40 + 0.03 * i
            t.ball((math.sin(a) * 0.15, h, math.cos(a) * 0.15), 0.009, ("#ffffff", YELLOW)[i % 2], None, "gem", seg=5)
        return t.build()
    return f_


def floss_bit():
    """a tuft of floss for sticky noses"""
    t = Toy("ffFlossBit")
    t.shape(lambda p: smin(smin(ell((0, 0, 0), 0.022)(p), ell((0.017, 0.008, 0), 0.016)(p), 0.008), ell((-0.016, -0.004, 0.003), 0.017)(p), 0.008) + 0.0022 * np.sin(p[:, 0] * 420) * np.sin(p[:, 1] * 390 + p[:, 2] * 300), "#ff9cd0", vox=0.004, mat="velvet", near=((0, 0, 0), 0.05))
    return t.build()


def floss_cart():
    """the candyfloss wagon: counter at y 0.98, z 0.45; striped awning up to 3.0; a giant floss on top; the seller stands at z -0.55"""
    t = Toy("ffFlossCart")
    W, D = 1.35, 0.5
    for i in range(14):
        x = -W + (i + 0.5) * W / 7
        bx(t, (x, 0.60, D), (W / 14, 0.34, 0.02), ("#ff8fc0", "#fff6f0")[i % 2], 0.008, "skin")
    for s in S2:
        for i in range(5):
            bx(t, (s * W, 0.60, D - 0.1 - i * 0.2), (0.02, 0.34, 0.1), ("#fff6f0", "#ff8fc0")[i % 2], 0.008, "skin")
    bx(t, (0, 0.96, 0.33), (W + 0.10, 0.03, 0.27), "#fff0f7", 0.015, "gloss"); t.tube([(-W - 0.1, 0.96, 0.605), (W + 0.1, 0.96, 0.605)], 0.03, GOLD, seg=7, mat="metal")
    for s in S2:
        bx(t, (s * (W - 0.03), 0.96, -0.2), (0.13, 0.03, 0.32), "#fff0f7", 0.015, "gloss")
    bx(t, (0, 0.27, 0.0), (W, 0.03, D), "#d3b4ff", 0.015, "gloss")
    t.tube([(-W, 0.27, D + 0.01), (W, 0.27, D + 0.01)], 0.028, GOLD, seg=7, mat="metal")
    # scrolls and a big heart on the front
    t.puffy("heart", (0, 0.63, D + 0.02), 0.24, HOT, None, None, 0.16, "gloss"); t.puffy("heart", (0, 0.635, D + 0.05), 0.15, "#ffd0e4", None, None, 0.16, "gloss")
    for s in S2:
        t.filigree([(s * 0.30, 0.55, D + 0.03), (s * 0.55, 0.46, D + 0.03), (s * 0.82, 0.55, D + 0.03), (s * 0.80, 0.74, D + 0.03), (s * 0.64, 0.74, D + 0.03), (s * 0.66, 0.63, D + 0.03)], 0.02, n=30)
        bud(t, (s * 1.04, 0.62, D + 0.03), 0.1, ROSE, "#ffd0e4", None, "#6fbf73")
        # big wheels
        c = V(s * 0.86, 0.33, D + 0.10)
        t.tube(ring_path(0.31, 0.31, 40) + c, 0.035, "#ffffff", seg=8, mat="gloss", closed=True); t.tube(ring_path(0.345, 0.345, 40) + c, 0.018, GOLD, seg=6, mat="metal", closed=True)
        for i in range(10):
            a = i / 10 * TAU
            t.tube([c, c + V(math.cos(a), math.sin(a), 0) * 0.30], 0.013, GOLD, seg=5, mat="metal")
        t.puffy("flower", c + V(0, 0, 0.02), 0.09, HOT, None, None, 0.35, "gloss")
        # posts of the awning
        for z in (D - 0.02, -0.72):
            t.tube([(s * W, 0.95 if z > 0 else 0.0, z), (s * W, 2.62, z)], 0.035, "#fff6f0", seg=9, mat="gloss")
            k = np.linspace(0, 1, 44); w = k * TAU * 5; y0 = 1.0 if z > 0 else 0.1
            t.tube(np.stack([s * W + np.cos(w) * 0.034, y0 + (2.55 - y0) * k, z + np.sin(w) * 0.034], 1), 0.012, HOT, seg=4, mat="gloss")
    n = 14
    def roof(u, v, d):
        return np.stack([(u * 2 - 1) * (W + 0.25), 2.62 + 0.42 * np.sin((0.18 + 0.82 * v) * math.pi / 2) - 0.08 + d, 0.86 - 1.72 * v], 1)
    stripes(t, roof, n, ("#ff5c94", "#fff6f0"), 0.04, nv=8, centre=(0, 0, -0.8))
    for s in S2:
        k = np.linspace(0, 1, 9); P = roof(np.full(9, (s + 1) / 2), k, 0 * k)
        slab(t, [(q[2] * -1, q[1] - 2.55) for q in P] + [(0.86, -0.0), (-0.86, -0.06)], 0.02, "#ffd0e0", (s * (W + 0.24), 2.55, 0), rot(ry=90), "satin", 0.004, mid=(0.2, 0.2))
    valance(t, -W - 0.25, W + 0.25, 2.63, 0.87, n, 0.30)
    t.tube([(-W - 0.27, 2.74, 0.885), (W + 0.27, 2.74, 0.885)], 0.028, GOLD, seg=7, mat="metal")
    # the machine: a shining bowl with a floss turning in it
    c = V(-0.62, 0.99, 0.22)
    lathe(t, [(0.17, 0), (0.15, 0.05), (0.10, 0.10), (0.14, 0.13), (0.33, 0.20), (0.40, 0.34), (0.42, 0.37), (0.38, 0.34), (0.30, 0.22), (0, 0.18)], ["#b98bff", "#b98bff", "#e6e0f4"] + ["#eef2ff"] * 7, c, 36, "metal")
    t.tube(circ(0.42, 0.37, 48) + c, 0.02, GOLD, seg=6, mat="metal", closed=True)
    fl = lambda p: torus((c[0], c[1] + 0.30, c[2]), 0.24, 0.085)(p) + 0.012 * np.sin(np.arctan2(p[:, 0] - c[0], p[:, 2] - c[2]) * 9 + p[:, 1] * 40) + 0.006 * np.sin(p[:, 0] * 70) * np.sin(p[:, 2] * 66)
    t.shape(fl, "#ffb3dc", vox=0.018, mat="velvet", near=(tuple(c + V(0, 0.30, 0)), 0.37), paint=[("#ffffff", lambda p: step(1.3, 1.4, p[:, 1]) * 0.4)])
    t.ball(c + V(0, 0.27, 0), (0.07, 0.08, 0.07), GOLD, None, "metal", seg=12)
    # jars of sugar, a rack with holes
    for i, (x, col) in enumerate(((0.92, "#ff8fc0"), (1.13, "#8fd0ff"))):
        q = V(x, 0.99, 0.25)
        lathe(t, [(0.075, 0), (0.09, 0.03), (0.09, 0.16), (0.07, 0.19), (0.07, 0.205)], [col, col, col, "#eaf6ff", "#eaf6ff"], q, 16, "gloss"); lathe(t, [(0.08, 0.205), (0.08, 0.235), (0.02, 0.26), (0, 0.29)], GOLD, q, 14, "metal")
    bx(t, (0.28, 1.12, 0.30), (0.42, 0.02, 0.08), "#ffd84a", 0.012, "gloss")
    for s in S2:
        bx(t, (0.28 + s * 0.38, 1.05, 0.30), (0.03, 0.07, 0.07), "#ffd84a", 0.012, "gloss")
    # the giant floss on the roof
    lathe(t, [(0.16, 3.0), (0.03, 2.75)][::-1] if False else [(0.05, 2.88), (0.17, 3.32), (0.18, 3.34), (0.0, 3.34)], "#fff0c0", (0, 0, 0.1), 18, "gloss")
    k = np.linspace(0, 1, 40); w = k * TAU * 3
    t.tube(np.stack([np.cos(w) * (0.055 + 0.115 * k), 2.9 + 0.42 * k, 0.1 + np.sin(w) * (0.055 + 0.115 * k)], 1), 0.016, HOT, seg=5, mat="gloss")
    B = [((0, 3.46, 0.1), 0.25), ((0.20, 3.56, 0.12), 0.21), ((-0.20, 3.56, 0.12), 0.21), ((0, 3.60, 0.24), 0.21), ((0.10, 3.76, 0.1), 0.19), ((-0.11, 3.75, 0.13), 0.19), ((0, 3.92, 0.1), 0.13)]
    def big(p):
        d = None
        for q, r in B:
            e = ell(q, r)(p); d = e if d is None else smin(d, e, 0.05)
        return d + 0.013 * np.sin(p[:, 1] * 44 + np.arctan2(p[:, 0], p[:, 2]) * 2 + 2 * np.sin(p[:, 0] * 11))
    t.shape(big, "#ff9cd0", vox=0.027, mat="velvet", near=((0, 3.68, 0.12), 0.52), paint=[("#ffd6ec", lambda p: np.clip(0.5 + 0.5 * np.sin(p[:, 1] * 44 + np.arctan2(p[:, 0], p[:, 2]) * 2 + 2 * np.sin(p[:, 0] * 11)), 0, 1) * 0.6)])
    eyes(t, big, 0.11, 3.63, 0.042, z0=1.6); smile(t, big, 0.07, 3.54, 0.03, 0.011, z0=1.6)
    for s in S2:
        q, n = onto(big, s * 0.20, 3.55, 1.6); t.puffy("round", q, 0.045, "#ff6fa8", None, face_to(n), 0.12, "satin")
    return t.build()


# ================================================================== the big wheel: axle at the origin, turns round z; radius 5, ten cabins
BW_R, BW_N, BW_H = 5.0, 10, 8.0


def wheel():
    t = Toy("ffWheel")
    R1, R2 = BW_R, 3.55
    for s in S2:
        z = s * 0.8
        t.tube(ring_path(R1, R1, 120, (0, 0, z)), 0.075, "#ff6fa8", seg=9, mat="satin", closed=True)
        t.tube(ring_path(R1 - 0.24, R1 - 0.24, 100, (0, 0, z)), 0.03, GOLD, seg=6, mat="metal", closed=True)
        t.tube(ring_path(R2, R2, 90, (0, 0, z)), 0.05, "#a678f0", seg=8, mat="satin", closed=True)
        for i in range(BW_N):
            a = i / BW_N * TAU
            d, e = V(math.sin(a), math.cos(a), 0), V(math.cos(a), -math.sin(a), 0)
            c = V(0, 0, z)
            t.tube([c + d * 0.5, c + d * R1], 0.05, "#fff6fa", seg=8, mat="satin")
            b = a + math.pi / BW_N
            g = V(math.sin(b), math.cos(b), 0)
            t.tube([c + g * 0.5, c + g * R2], 0.035, "#ffd0e4", seg=6, mat="satin")
            for q in S2:  # arcs from the spoke to the rim
                P = spline([c + d * (R2 + 0.05), c + d * (R2 + 0.55) + e * q * 0.35, c + d * (R1 - 0.35) + e * q * 1.05, c + (d * math.cos(0.29) + e * q * math.sin(0.29)) * (R1 - 0.22)], 14)
                t.tube(P, 0.026, "#c79bff", seg=5, mat="satin")
            t.puffy("heart", c + g * 4.32 + V(0, 0, s * 0.03), 0.30, (HOT, YELLOW, "#62b8f7", MINT, VIOLET)[i % 5], None, face_to(V(0, 0, s)) @ rot(rz=-math.degrees(b) * s), 0.22, "gloss")
            t.puffy("star", c + g * 2.25 + V(0, 0, s * 0.03), 0.20, GOLD, None, face_to(V(0, 0, s)), 0.2, "metal")
            t.ball(c + d * R2, 0.09, GOLD, None, "metal", seg=10)
        # rosette in the middle
        c, R = V(0, 0, z), face_to(V(0, 0, s))
        lathe(t, [(0.95, -0.05), (1.0, 0.0), (0.92, 0.07), (0, 0.10)], ["#a678f0", "#b98bff", "#c79bff", "#d3b4ff"], c, 48, "gloss", R=R @ rot(rx=90))
        for i in range(10):
            a = i / 10 * TAU
            t.puffy("oval", c + R @ V(math.cos(a) * 0.60, math.sin(a) * 0.60, 0.09), 0.34, ("#ff8fc0", "#ffe08a")[i % 2], None, R @ rot(rz=math.degrees(a) - 90), 0.14, "gloss", tip="#ffffff", stretch=(0.72, 1))
        t.puffy("star", c + R @ V(0, 0, 0.13), 0.42, GOLD, None, R, 0.25, "metal"); t.gem(c + R @ V(0, 0, 0.22), 0.16, HOT, None, R, "round")
        t.beads(np.stack([np.cos(np.arange(40) / 40 * TAU) * 0.97, np.sin(np.arange(40) / 40 * TAU) * 0.97, np.full(40, s * 0.05)], 1) + c, 0.035, 0.16, PEARL, closed=True, seg=7)
    for i in range(BW_N):
        a = i / BW_N * TAU
        d = V(math.sin(a), math.cos(a), 0)
        t.tube([d * R1 + V(0, 0, -0.86), d * R1 + V(0, 0, 0.86)], 0.055, GOLD, seg=8, mat="metal")
        for s in S2:
            t.ball(d * R1 + V(0, 0, s * 0.88), 0.11, GOLD, None, "metal", seg=12)
        t.tube([d * R2 + V(0, 0, -0.8), d * R2 + V(0, 0, 0.8)], 0.03, "#d3b4ff", seg=6, mat="satin")
    t.tube([(0, 0, -0.95), (0, 0, 0.95)], 0.24, "#e6e0f4", seg=16, mat="metal")
    return t.build()


def wheel_frame():
    """stands on y 0, the axle at y 8"""
    t = Toy("ffWheelFrame")
    H = BW_H
    for s in S2:
        z = s * 1.28
        for q in S2:
            a, b = V(q * 0.12, H, z), V(q * 3.1, 0.2, z * 1.12)
            t.tube([a, b], 0.13, "#fff6fa", seg=10, mat="satin")
            ax = unit(b - a); x = unit(np.cross(ax, V(0, 0, 1))); y = np.cross(ax, x)
            k = np.linspace(0.04, 0.98, 90); w = k * TAU * 9
            t.tube(a + (b - a) * k[:, None] + (x * np.cos(w)[:, None] + y * np.sin(w)[:, None]) * 0.125, 0.042, "#ff7fb4", seg=5, mat="satin")
            lathe(t, [(0.36, 0.2), (0.36, 0.34), (0.26, 0.42), (0.2, 0.52)], ["#a678f0", "#b98bff", GOLD, GOLD], V(b[0], 0, b[2]), 16)
        for y, w in ((5.6, 0.92), (3.0, 1.93)):
            t.tube([(-w, y, z * (1.0 + 0.12 * (1 - y / H))), (w, y, z * (1.0 + 0.12 * (1 - y / H)))], 0.06, GOLD, seg=8, mat="metal")
        lathe(t, [(0.42, -0.08), (0.46, 0.0), (0.38, 0.10), (0.0, 0.14)], ["#8a5fe0", "#a678f0", "#b98bff", "#c79bff"], (0, H, z), 28, "gloss", R=face_to(V(0, 0, s)) @ rot(rx=90))
        t.puffy("star", (0, H, z + s * 0.13), 0.28, GOLD, None, face_to(V(0, 0, s)), 0.25, "metal")
    t.tube([(0, H, -1.35), (0, H, 1.35)], 0.12, "#e6e0f4", seg=12, mat="metal")
    bx(t, (0, 0.10, 0), (4.1, 0.10, 2.0), "#c79bff", 0.05, "skin"); bx(t, (0, 0.215, 0), (3.9, 0.02, 1.85), "#ffe3f0", 0.01, "skin")
    for i in range(3):
        bx(t, (0, 0.03 + 0.0 * i, 2.0 + 0.2 * i), (1.2, 0.17 - 0.05 * i, 0.12), "#ffb3d6", 0.02, "skin")
    for q in S2:  # railing in front
        for x in np.linspace(1.35, 3.85, 6):
            t.tube([(q * x, 0.2, 1.8), (q * x, 0.88, 1.8)], 0.03, "#ffffff", seg=6, mat="satin"); t.ball((q * x, 0.93, 1.8), 0.05, GOLD, None, "metal", seg=8)
        t.tube([(q * 1.35, 0.80, 1.8), (q * 3.85, 0.80, 1.8)], 0.028, "#ff7fb4", seg=6, mat="satin"); t.tube([(q * 1.35, 0.5, 1.8), (q * 3.85, 0.5, 1.8)], 0.022, "#ff9cc8", seg=6, mat="satin")
    return t.build()


def cabin():
    """hangs from y 0: canopy, four golden posts, a boat-shaped basket (white gloss gets its colour in the browser). 2.4 wide, seat at y -2.15"""
    t = Toy("ffCabin")
    pw = lambda x, e: np.sign(x) * np.abs(x) ** e
    plan = lambda u, kx, kz, y: np.stack([pw(np.sin(u * TAU), 0.55) * 1.2 * kx, 0 * u + y, pw(np.cos(u * TAU), 0.6) * 0.62 * kz], 1)
    def tub(u, v):
        k = 0.80 + 0.24 * np.sin(np.clip(v, 0, 1) * math.pi / 2)
        return plan(u, k, k, 0) + V(0, 1, 0) * (-2.72 + 0.80 * v + 0.05 * np.cos(u * TAU * 2) * v)[:, None]
    t.grid(tub, 72, 9, lambda u, v, p: np.where((v > 0.84)[:, None], hexc("#fff3c0"), np.ones((len(u), 3), dtype=F)), None, "gloss", closed=True, centre=(0, -2.3, 0))
    t.grid(lambda u, v: tub(u, 0.12 + 0.88 * v) * V(0.955, 1, 0.93), 48, 3, "#fff3e6", None, "skin", closed=True, centre=lambda p: p * V(4, 1, 4))
    t.grid(lambda u, v: tub(u, 0 * u) * np.stack([v, 0 * v + 1, v], 1), 40, 2, "#e0d2ec", None, "gloss", closed=True, centre=(0, 0, 0)); t.grid(lambda u, v: (tub(u, 0 * u + 0.14)) * np.stack([v, 0 * v + 1, v], 1), 40, 2, "#ffe3b8", None, "skin", closed=True, centre=(0, -9, 0))
    U = np.arange(80) / 80
    t.tube(tub(U, np.ones(80)), 0.038, GOLD, seg=7, mat="metal", closed=True); t.tube(tub(U, np.full(80, 0.06)), 0.03, GOLD, seg=6, mat="metal", closed=True)
    for i in range(16):
        u = (i + 0.5) / 16
        q = tub(np.array([u]), np.array([0.5]))[0]; n = unit(q * V(0.35, 0, 1) + V(0, 0, 0)) if abs(q[0]) < 0.95 else unit(V(q[0], 0, q[2] * 0.8))
        t.puffy(("star", "heart")[i % 2], q + n * 0.005, 0.11, (GOLD, "#ffffff")[i % 2], None, face_to(n), 0.18, "metal" if i % 2 == 0 else "satin")
    # bench at the back
    pillow(t, (0, -2.20, -0.20), (0.98, 0.05, 0.26), "#ffb3d6", n=12, trim=GOLD); pillow(t, (0, -1.93, -0.46), (0.96, 0.045, 0.24), "#ffb3d6", R=rot(rx=82), n=12, trim=GOLD)
    for x in S2:
        for z in S2:
            P = np.array([(x * 1.05, -1.95, z * 0.50), (x * 1.09, -0.62, z * 0.52)]); t.tube(P, 0.03, "#fff6fa", seg=8, mat="satin")
            k = np.linspace(0, 1, 32); w = k * TAU * 4
            t.tube(P[0] + (P[1] - P[0]) * k[:, None] + np.stack([np.cos(w), 0 * w, np.sin(w)], 1) * 0.029, 0.012, GOLD, seg=4, mat="metal")
    n = 12
    def can(u, v):
        r = pos(np.cos(v * math.pi / 2)) ** 0.75
        return plan(u, 1.14 * r + 0.02, 1.32 * r + 0.02, 0) + V(0, 1, 0) * (-0.62 + 0.50 * np.sin(v * math.pi / 2) - 0.07 * np.abs(np.sin(u * math.pi * n)) * (v < 0.02))[:, None]
    t.grid(can, n * 8, 8, lambda u, v, p: np.where((np.floor(u * n) % 2 == 0)[:, None], np.ones((len(u), 3), dtype=F), hexc("#fff0c8")), None, "gloss", closed=True, centre=(0, -1, 0))
    t.grid(lambda u, v: can(u, v) - V(0, 0.02, 0), n * 4, 3, "#ffe3f0", None, "skin", closed=True, centre=(0, 5, 0))
    t.beads(can(np.arange(96) / 96, np.zeros(96)) + V(0, 0, 0), 0.026, 0.13, PEARL, closed=True, seg=6)
    t.tube([(0, -0.15, 0), (0, 0.05, 0)], 0.045, GOLD, seg=8, mat="metal"); t.ball((0, 0.0, 0), 0.09, GOLD, None, "metal", seg=12)
    return paintable(t).build()


# ================================================================== the little rollercoaster: cars run on rails 0.6 apart, y 0 = top of the rails, towards +z
def _tub(t, z0, z1, nose=False):
    f = lambda p: smax(smin(box((0, 0.34, (z0 + z1) / 2), (0.46, 0.27, (z1 - z0) / 2), 0.16)(p), box((0, 0.60, z0 + 0.13), (0.42, 0.28, 0.12), 0.11)(p), 0.06), -box((0, 0.66, (z0 + z1) / 2 + 0.02), (0.36, 0.36, (z1 - z0) / 2 - 0.12), 0.10)(p), 0.025)
    if nose:
        g = f
        f = lambda p: smin(g(p), ell((0, 0.36, z1 + 0.10), (0.44, 0.30, 0.40))(p), 0.10)
        h = f
        f = lambda p: smax(h(p), -box((0, 0.66, (z0 + z1) / 2 + 0.02), (0.36, 0.30, (z1 - z0) / 2 - 0.12), 0.10)(p), 0.025)
    t.shape(f, "#ffffff", vox=0.02, mat="gloss", adapt=0.35, lo=(-0.55, 0.0, z0 - 0.1), hi=(0.55, 0.98, z1 + (0.62 if nose else 0.1)))
    zm = (z0 + z1) / 2
    pillow(t, (0, 0.27, z0 + 0.36), (0.33, 0.05, 0.20), "#fff0c8", n=10, trim=GOLD); pillow(t, (0, 0.57, z0 + 0.225), (0.33, 0.04, 0.24), "#fff0c8", R=rot(rx=80), n=10, trim=GOLD)
    for s in S2:
        for z in (z0 + 0.22, z1 - 0.2):
            t.tube([(s * 0.26, 0.055, z), (s * 0.36, 0.055, z)], 0.085, "#5a4a92", seg=14, mat="gloss"); t.ball((s * 0.365, 0.055, z), 0.04, GOLD, None, "metal", seg=8)
        bx(t, (s * 0.455, 0.20, zm), (0.012, 0.03, (z1 - z0) / 2 - 0.12), GOLD, 0.008, "metal")
        t.puffy("star", (s * 0.462, 0.40, zm + 0.02), 0.12, GOLD, None, face_to(V(s, 0, 0)), 0.18, "metal"); t.gem((s * 0.478, 0.40, zm + 0.02), 0.036, HOT, None, face_to(V(s, 0, 0)))
        for z in (zm - 0.26, zm + 0.30):
            t.puffy("heart", (s * 0.462, 0.42, z), 0.06, "#ffffff", None, face_to(V(s, 0, 0)), 0.2, "satin")
    # the bar over the knees
    zb = z1 - 0.20
    t.tube(spline([(-0.40, 0.44, zb - 0.02), (-0.37, 0.66, zb - 0.06), (0, 0.70, zb - 0.08), (0.37, 0.66, zb - 0.06), (0.40, 0.44, zb - 0.02)], 22), 0.026, GOLD, seg=8, mat="metal"); t.tube([(-0.2, 0.70, zb - 0.08), (0.2, 0.70, zb - 0.08)], 0.045, HOT, seg=10, mat="gloss")
    return f


def coaster_car():
    """seat at (0, 0.31, -0.16)"""
    t = Toy("ffCar")
    _tub(t, -0.54, 0.54)
    t.tube([(0, 0.12, -0.54), (0, 0.12, -0.72)], 0.035, GOLD, seg=7, mat="metal"); t.ball((0, 0.12, -0.63), 0.055, GOLD, None, "metal", seg=8)
    return paintable(t).build()


def coaster_front():
    """the first car: a friendly little dragon looks ahead"""
    t = Toy("ffCarFront")
    f = _tub(t, -0.54, 0.54, True)
    # head on the nose
    H = lambda p: smin(ell((0, 0.70, 0.88), (0.27, 0.25, 0.25))(p), ell((0, 0.61, 1.10), (0.19, 0.13, 0.14))(p), 0.09)
    t.shape(lambda p: smin(H(p), cap((0, 0.42, 0.74), (0, 0.62, 0.86), 0.24, 0.2)(p), 0.1), "#ffffff", vox=0.018, mat="gloss", adapt=0.3, lo=(-0.4, 0.2, 0.45), hi=(0.4, 1.0, 1.3), paint=[("#fff3c8", lambda p: step(0.62, 0.55, p[:, 1]) * step(0.95, 1.05, p[:, 2]))])
    eyes(t, H, 0.115, 0.79, 0.055, z0=1.8); smile(t, H, 0.095, 0.575, 0.03, 0.011, z0=1.8)
    for s in S2:
        q, n = onto(H, s * 0.055, 0.665, 1.8); t.ball(q, (0.018, 0.014, 0.008), "#c0609a", None, "satin", face_to(n), seg=7)
        q, n = onto(H, s * 0.19, 0.655, 1.8); t.puffy("round", q, 0.045, "#ffb0c8", None, face_to(n), 0.12, "satin")
        lathe(t, [(0.045, 0), (0.035, 0.09), (0.0, 0.17)], ["#ffe08a", "#ffc83d", "#fff0b0"], (s * 0.12, 0.91, 0.82), 12, "gloss", R=rot(rz=-s * 18, rx=-10))
        t.puffy([(0, -0.2), (1.0, 0.2), (1.25, 0.95), (0.8, 0.7), (0.62, 1.1), (0.35, 0.7), (0.05, 0.85)], (s * 0.40, 0.58, 0.44), 0.36, "#ffe08a", None, np.stack([V(s * 0.75, 0, -0.66), V(0, 1, 0), V(0.66, 0, s * 0.75)], 1), 0.07, "satin", tip=HOT)
        t.puffy([(0, -0.2), (1.0, 0.2), (1.25, 0.95), (0.8, 0.7), (0.62, 1.1), (0.35, 0.7), (0.05, 0.85)], (s * 0.40, 0.58, 0.44), 0.36, "#ffe08a", None, np.stack([V(s * 0.75, 0, -0.66), V(0, 1, 0), V(0.66, 0, s * 0.75)], 1), -0.07, "satin", tip=HOT)
    for i in range(4):
        t.lock([(0, 0.94 - 0.04 * i, 0.78 - 0.10 * i), (0, 1.03 - 0.05 * i, 0.74 - 0.10 * i), (0, 1.05 - 0.05 * i, 0.66 - 0.10 * i)], 0.05, ("#ffcf3d", HOT)[i % 2], out=lambda p: p - V(0, 0.7, 0.8), thick=0.8, mat="gloss")
    little_crown(t, (0, 0.93, 0.90), 0.09, 0.10, n=6)
    return paintable(t).build()


def station():
    """platform beside the track: 4.4 wide, floor y 0.3; striped roof on posts, a fence towards the reader"""
    t = Toy("ffStation")
    bx(t, (0, 0.15, 0), (2.2, 0.15, 0.62), "#c79bff", 0.04, "skin"); bx(t, (0, 0.305, 0), (2.12, 0.012, 0.56), "#ffe3b8", 0.008, "skin")
    for s in S2:
        t.tube([(s * 1.95, 0.3, -0.35), (s * 1.95, 3.0, -0.35)], 0.06, "#fff6fa", seg=9, mat="satin")
        k = np.linspace(0, 1, 44); w = k * TAU * 5
        t.tube(np.stack([s * 1.95 + np.cos(w) * 0.058, 0.35 + 2.6 * k, -0.35 + np.sin(w) * 0.058], 1), 0.02, HOT, seg=4, mat="satin")
    stripes(t, lambda u, v, d: np.stack([(u * 2 - 1) * 2.35, 2.95 + 0.5 * np.sin(v * math.pi) + d, -0.35 + 0.95 - 1.9 * v], 1), 12, ("#a678f0", "#fff6f0"), 0.05, nv=8, centre=(0, 0, -0.35))
    valance(t, -2.35, 2.35, 2.98, 0.61, 12, 0.28, ("#a678f0", "#fff6f0"))
    return t.build()


# ================================================================== the house of mirrors: panels 2.5 x 3.5 with a hole in the shape of the mirror
def mirror_panel(name, W, A, frame, trim, deco, wall=("#b79bf5", "#c9b2ff"), z=0.0):
    """A = outline of the opening (N, 2) round its own middle"""
    def f_():
        t = Toy(name)
        H = np.asarray(A(), dtype=F)
        n = len(H)
        mid = (H.max(0) + H.min(0)) / 2
        hw, y1 = W / 2, 3.5
        a = np.arctan2(H[:, 1] - mid[1], H[:, 0] - mid[0])
        d = np.stack([np.cos(a), np.sin(a)], 1)
        k = np.minimum(np.where(np.abs(d[:, 0]) > 1e-6, (np.sign(d[:, 0]) * hw - mid[0]) / np.where(np.abs(d[:, 0]) > 1e-6, d[:, 0], 1), 9e9), np.where(np.abs(d[:, 1]) > 1e-6, (np.where(d[:, 1] > 0, y1, 0.0) - mid[1]) / np.where(np.abs(d[:, 1]) > 1e-6, d[:, 1], 1), 9e9))
        O = mid + d * k[:, None]
        for c in ((-hw, 0), (hw, 0), (-hw, y1), (hw, y1)):
            O[np.argmin(((O - V(*c)) ** 2).sum(1))] = c
        slab(t, O, 0.08, wall[0], (0, 0, 0), None, "skin", 0.004, mid=mid, hole=H)
        # wallpaper: little stars and dots
        rnd = np.random.default_rng(len(name))
        inside = lambda q, g: np.linalg.norm((q - mid) / ((H.max(0) - H.min(0)) / 2 + g)) < 1.0 or bool(((np.abs(q - mid) < (H.max(0) - H.min(0)) / 2 + g * 0.6).all()))
        for j in range(12):
            for i in range(9):
                q = V(-hw + (i + 0.5 + 0.5 * (j % 2)) * W / 9, 0.15 + j * 0.29)
                if abs(q[0]) < hw - 0.06 and not inside(q, 0.2):
                    t.puffy("star" if (i + j) % 3 == 0 else "round", (q[0], q[1], 0.04), 0.06 if (i + j) % 3 == 0 else 0.026, (YELLOW, "#ffffff", "#ffb3d6")[(i + j) % 3], None, None, 0.12, "gloss", n=10 if (i + j) % 3 == 0 else 8)
        # the frame: a thick rounded band, a golden wire on both sides, pearls, ornaments
        P = np.concatenate([H, np.full((n, 1), 0.05, dtype=F)], 1)
        o = unit(np.stack([np.roll(H, -1, 0)[:, 1] - np.roll(H, 1, 0)[:, 1], -(np.roll(H, -1, 0)[:, 0] - np.roll(H, 1, 0)[:, 0]), 0 * a], 1))
        t.tube(P + o * 0.09, 0.105, frame, seg=12, mat="gloss", closed=True)
        for q in (-0.01, 0.19):
            t.tube(P + o * q + V(0, 0, 0.035), 0.022, GOLD, seg=6, mat="metal", closed=True)
        t.beads(P + o * 0.09 + V(0, 0, 0.102), 0.024, 0.16, trim, closed=True, seg=7)
        deco(t, H, o)
        return t.build()
    return f_


def _oval(w, h, cy, e=1.0, n=96, wave=0.0, k=0):
    def f():
        a = np.arange(n) / n * TAU
        r = 1 + wave * np.cos(a * k)
        return np.stack([np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e * w * r, cy + np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e * h * r], 1)
    return f


def _deco(kind, c1, c2):
    def f(t, H, o):
        i = int(np.argmax(H[:, 1])); top = V(H[:, 0].mean(), H[i, 1] + 0.09, 0.16)
        if kind == "crown":
            little_crown(t, top + V(0, 0.02, -0.02), 0.2, 0.26, n=8)
        elif kind == "bow":
            t.bow(top + V(0, 0, 0.02), 0.34, c1, None, None, tails=0.7, edge=GOLD, knot="gem:" + c2)
        else:
            t.puffy("star", top + V(0, 0.08, 0), 0.24, GOLD, None, None, 0.25, "metal"); t.gem(top + V(0, 0.08, 0.05), 0.08, c2)
        for s in S2:  # roses in the lower corners, scrolls beside the top
            j = int(np.argmin(np.abs(H[:, 1] - (H[:, 1].min() + 0.35)) + (H[:, 0] * s < 0) * 9))
            q = V(H[j, 0], H[j, 1], 0.15) + o[j] * 0.10
            for dx, dy, r, c in ((0, 0, 0.12, c1), (-s * 0.12, -0.13, 0.095, "#ffd0e4"), (s * 0.05, 0.18, 0.085, c2)):
                bud(t, q + V(dx, dy, 0), r, c, "#ffffff" if c == "#ffd0e4" else "#ffd9ec", None, "#6fbf73")
            t.filigree([top + V(s * 0.24, -0.02, -0.03), top + V(s * 0.42, 0.10, -0.03), top + V(s * 0.60, 0.02, -0.03), top + V(s * 0.54, -0.12, -0.03), top + V(s * 0.45, -0.05, -0.03)], 0.02, n=22, seg=6)
    return f


def mirror_floor():
    """checked floor 9 x 7, its back edge at z -3.4, y 0"""
    t = Toy("ffMirrorFloor")
    def fn(u, v):
        return np.stack([(u * 2 - 1) * 5.4, 0 * u, -3.4 + 7.6 * v], 1)
    t.grid(fn, 72, 50, lambda u, v, p: np.where(((np.floor(p[:, 0] / 0.6 + 20) + np.floor(p[:, 2] / 0.6 + 20)) % 2 == 0)[:, None], hexc("#ffd6e8"), hexc("#fff7fb")), None, "skin", centre=(0, -9, 0))
    return t.build()


# ================================================================== small things and the park
def balloon(name, kind="round"):
    """floats: its knot at y 0; painted by the browser"""
    def f_():
        t = Toy(name)
        if kind == "round":
            def fn(u, v):
                b = v * math.pi
                r = np.sin(b) * (0.20 - 0.028 * np.cos(b))
                return np.stack([np.sin(u * TAU) * r, 0.02 + 0.25 - 0.25 * np.cos(b) * 1.0, np.cos(u * TAU) * r], 1)
            t.grid(fn, 28, 14, "#ffffff", None, "gloss", closed=True, centre=(0, 0.27, 0))
        else:
            A = np.array(outline("heart", 36)) * 0.235
            for s in S2:
                def side(u, v, s=s):
                    j = u * 36
                    q = np.stack([np.interp(j % 36, np.arange(37), np.append(A[:, i], A[0, i])) for i in (0, 1)], 1)
                    m = V(0, 0.02)
                    q = m + (q - m) * np.sin(v * math.pi / 2)[:, None]
                    return np.stack([q[:, 0], q[:, 1] + 0.27, s * 0.115 * pos(np.cos(v * math.pi / 2)) ** 0.8], 1)
                t.grid(side, 36, 7, "#ffffff", None, "gloss", closed=True, centre=(0, 0.27, 0))
        for s in ((-0.075, 0.38), (-0.055, 0.42)):
            t.ball((s[0], s[1], 0.145 if kind == "round" else 0.09), (0.02, 0.035, 0.012), "#ffffff", None, "glow", rot(rz=-25, rx=-25, ry=-25), seg=8)
        lathe(t, [(0.022, -0.012), (0.008, 0.012), (0.02, 0.03)], "#f0f0f0", seg=8)
        return t.build()
    return f_


def arch_gate():
    """the entrance: two striped towers at x -2.75 / 2.75, a bow between them with stars; opening 4.7 wide, 3.3 high; bulbs follow the bow's edge"""
    t = Toy("ffArch")
    X = 2.75
    for s in S2:
        c = V(s * X, 0, 0)
        lathe(t, [(0.52, 0), (0.52, 0.16), (0.44, 0.22), (0.38, 0.34)], ["#8a5fe0", "#a678f0", "#c79bff", "#c79bff"], c, 28)
        n = 10
        def col(u, v, s=s):
            r = 0.34 + 0.012 * np.abs(np.sin(u * math.pi * n))
            return np.stack([np.sin(u * TAU) * r, 0.3 + 3.0 * v, np.cos(u * TAU) * r], 1) + c
        t.grid(col, n * 6, 14, lambda u, v, p: np.where((np.floor((u + v * 0.9) * n) % 2 == 0)[:, None], hexc("#ff7fb4"), hexc("#fff6fa")), None, "satin", closed=True, centre=lambda p, c=c: p * V(0, 1, 0) + c)
        lathe(t, [(0.36, 3.26), (0.50, 3.34), (0.52, 3.46), (0.44, 3.5)], ["#ffc83d", "#ffe08a", "#ffc83d", "#e2a12a"], c, 28, "metal")
        def roof(u, v, c=c):
            r = 0.62 * (1 - v) ** 1.15
            return np.stack([np.sin(u * TAU) * r, 3.44 + 1.25 * v - 0.05 * np.abs(np.sin(u * math.pi * 10)) * (1 - v), np.cos(u * TAU) * r], 1) + c
        t.grid(roof, 60, 10, lambda u, v, p: np.where((np.floor(u * 10) % 2 == 0)[:, None], hexc("#a678f0"), hexc("#ffe08a")), None, "satin", closed=True, centre=lambda p, c=c: V(c[0], 3, 0) + 0 * p)
        t.beads(roof(np.arange(60) / 60, np.zeros(60)), 0.035, 0.16, PEARL, closed=True, seg=7)
        t.ball(c + V(0, 4.72, 0), 0.09, GOLD, None, "metal", seg=12); t.tube([c + V(0, 4.7, 0), c + V(0, 5.3, 0)], 0.018, GOLD, seg=6, mat="metal")
        for q in S2:
            t.puffy([(0, 0), (0.9, 0.18), (0.6, 0.5), (0.9, 0.82), (0, 1)], c + V(0.0, 4.92, 0.004 * q), 0.36, HOT if s > 0 else "#62b8f7", None, None, 0.03 * q, "satin", stretch=(1.4, 1))
        for y, k in ((1.2, "heart"), (2.2, "star")):
            t.puffy(k, c + V(0, y, 0.355), 0.17, GOLD if k == "star" else "#ffffff", None, None, 0.2, "metal" if k == "star" else "gloss")
        for i in range(5):
            a = i / 5 * TAU; bud(t, c + V(math.sin(a) * 0.46, 0.33, math.cos(a) * 0.46), 0.12, (ROSE, YELLOW, "#ffffff")[i % 3], "#ffe6f0", face_to(V(math.sin(a), 0.7, math.cos(a))), "#6fbf73")
    # the bow: a wide band between two circles
    k = np.linspace(-1, 1, 41)
    yo, yi = 4.35 - 0.55 * k ** 2 * 1.0, 3.62 - 0.72 * k ** 2
    A = np.concatenate([np.stack([k * 2.55, yi], 1), np.stack([k[::-1] * 2.55, yo[::-1]], 1)])
    mid = np.stack([k * 2.55, (yo + yi) / 2, 0 * k], 1)
    for s in S2:
        def face(u, v, s=s):
            x = (u * 2 - 1)
            return np.stack([x * 2.55, (3.62 - 0.72 * x ** 2) * (1 - v) + (4.35 - 0.55 * x ** 2) * v, s * (0.14 + 0.05 * np.sin(v * math.pi))], 1)
        t.grid(face, 60, 6, lambda u, v, p: mix("#7b56dc", "#b98bff", v), None, "gloss", centre=lambda p: p * V(1, 1, 0))
        for yy in (yo, yi):
            t.tube(np.stack([k * 2.55, yy, 0 * k + s * 0.14], 1), 0.05, GOLD, seg=7, mat="metal")
    for yy, f in ((yo, 1), (yi, -1)):
        t.grid(lambda u, v, yy=yy: np.stack([(u * 2 - 1) * 2.55, np.interp(u, np.linspace(0, 1, 41), yy), (v * 2 - 1) * 0.14], 1), 40, 1, "#a678f0", None, "gloss", centre=lambda p, f=f: p - V(0, f, 0))
    for i, x in enumerate((-0.78, -0.52, -0.26, 0.26, 0.52, 0.78)):
        q = V(x * 2.55, 3.985 - 0.635 * x ** 2, 0.19)
        t.puffy("star", q, 0.23, (YELLOW, "#ff9cc8", "#8fe3ff", "#8fe3ff", "#ff9cc8", YELLOW)[i], None, rot(rz=-x * 24), 0.2, "gloss")
    t.puffy("round", (0, 4.05, 0.17), 0.50, HOT, None, None, 0.12, "gloss", n=36); t.tube(ring_path(0.5, 0.5, 40, (0, 4.05, 0.19)), 0.035, GOLD, seg=7, mat="metal", closed=True)
    # crown on the medal
    C = [(-0.85, -0.6), (0.85, -0.6), (1.05, 0.5), (0.5, 0.0), (0, 0.85), (-0.5, 0.0), (-1.05, 0.5)]
    t.puffy(C, (0, 4.03, 0.23), 0.30, GOLD, None, None, 0.18, "metal")
    for x, y, c in ((-0.31, 0.19, ROSE), (0, 0.29, "#8b35ff"), (0.31, 0.19, "#3fb8ff")):
        t.gem((x, 4.03 + y - 0.0, 0.245), 0.05, c)
    for x, c in ((-0.15, "#8b35ff"), (0, HOT), (0.15, "#ffb800")):
        t.gem((x, 3.93, 0.28), 0.045, c)
    return t.build()


def big_top(name="ffTent", c1="#ff5c94", c2="#fff6f0"):
    """a round striped tent, radius 2.7, 5.3 high with its flag"""
    def f_():
        t = Toy(name)
        n = 18
        def wall(u, v):
            r = 2.45 + 0.05 * np.abs(np.sin(u * math.pi * n)) + 0.10 * (1 - v)
            return np.stack([np.sin(u * TAU) * r, 2.0 * v, np.cos(u * TAU) * r], 1)
        tc = lambda a, b: (lambda u, v, p: np.where((np.floor(u * n) % 2 == 0)[:, None], hexc(a), hexc(b)) * (0.80 + 0.20 * np.abs(np.sin(u * math.pi * n)))[:, None])
        t.grid(wall, n * 6, 2, tc(c1, c2), None, "satin", closed=True, centre=(0, 1, 0))
        def roof(u, v):
            r = 2.85 * (1 - v) ** 1.35 + 0.05
            return np.stack([np.sin(u * TAU) * r, 2.0 + 2.7 * v ** 0.85 + 0.05 * np.abs(np.sin(u * math.pi * n)) * (1 - v), np.cos(u * TAU) * r], 1)
        t.grid(roof, n * 6, 12, tc(c1, c2), None, "satin", closed=True, centre=(0, 1, 0))
        for i in range(n):
            a0 = i / n * TAU
            def fl(u, v, a0=a0):
                q = a0 + u * TAU / n
                return np.stack([np.sin(q) * 2.92, 2.04 - (0.18 + 0.16 * np.sin(np.clip(u, 0, 1) * math.pi)) * v, np.cos(q) * 2.92], 1)
            t.grid(fl, 8, 1, c2 if i % 2 == 0 else c1, None, "satin", centre=(0, 2, 0))
        t.tube(circ(2.93, 2.05, 72), 0.04, GOLD, seg=6, mat="metal", closed=True)
        # way in: dark with tied curtains
        def door(u, v):
            q = (u - 0.5) * 0.62
            top = 1.55 - 0.9 * np.abs(u * 2 - 1) ** 2.2
            return np.stack([np.sin(q) * 2.60, top * v + 0.01, np.cos(q) * 2.60], 1)
        t.grid(door, 20, 6, lambda u, v, p: mix("#5a2f7a", "#8a4fa8", v), None, "skin", centre=(0, 1, 0))
        t.tube(door(np.linspace(0, 1, 25), np.ones(25)), 0.045, GOLD, seg=6, mat="metal")
        t.puffy("star", (0, 1.78, 2.66), 0.22, GOLD, None, None, 0.2, "metal")
        lathe(t, [(0.12, 4.62), (0.14, 4.70), (0.06, 4.80), (0.02, 4.84)], GOLD, seg=14, mat="metal"); t.tube([(0, 4.8, 0), (0, 5.5, 0)], 0.02, GOLD, seg=6, mat="metal")
        for q in S2:
            t.puffy([(0, 0), (0.9, 0.18), (0.6, 0.5), (0.9, 0.82), (0, 1)], (0.0, 5.08, 0.004 * q), 0.42, YELLOW, None, None, 0.03 * q, "satin", stretch=(1.4, 1))
        return t.build()
    return f_


def lollipop(name, c1, c2):
    """a giant lollipop, 1.75 high, beside the paths"""
    def f_():
        t = Toy(name)
        t.tube([(0, 0, 0), (0, 1.1, 0)], 0.035, "#ffffff", seg=8, mat="satin")
        k = np.linspace(0, 1, 30); w = k * TAU * 5
        t.tube(np.stack([np.cos(w) * 0.034, 0.1 + 0.95 * k, np.sin(w) * 0.034], 1), 0.012, c1, seg=4, mat="gloss")
        def disc(u, v, s):
            a = u * TAU; r = 0.42 * np.sin(v * math.pi / 2)
            return np.stack([np.cos(a) * r, 1.42 + np.sin(a) * r, s * 0.10 * pos(np.cos(v * math.pi / 2)) ** 0.6], 1)
        for s in S2:
            t.grid(lambda u, v, s=s: disc(u, v, s), 60, 9, lambda u, v, p: np.where((((u * 3 + np.sin(v * math.pi / 2) * 1.6) % 1) < 0.5)[:, None], hexc(c1), hexc(c2)), None, "gloss", closed=True, centre=(0, 1.42, 0))
        t.bow((0, 1.0, 0.05), 0.2, c1, None, None, tails=0.9, edge="#ffffff")
        return t.build()
    return f_


def planter():
    """a striped tub full of roses, 0.75 high"""
    t = Toy("ffPlanter")
    n = 12
    def tub(u, v):
        r = 0.30 + 0.10 * v
        return np.stack([np.sin(u * TAU) * r, 0.03 + 0.42 * v, np.cos(u * TAU) * r], 1)
    t.grid(tub, 48, 3, lambda u, v, p: np.where((np.floor(u * n) % 2 == 0)[:, None], hexc("#a678f0"), hexc("#ffffff")), None, "satin", closed=True, centre=(0, 0.2, 0))
    t.tube(circ(0.41, 0.45, 40), 0.03, GOLD, seg=6, mat="metal", closed=True); t.tube(circ(0.30, 0.03, 32), 0.025, GOLD, seg=6, mat="metal", closed=True)
    t.ball((0, 0.46, 0), (0.39, 0.24, 0.39), "#58ab55", None, "satin", seg=18)
    rnd = np.random.default_rng(3)
    for i in range(17):
        a, h = i * 2.4, 0.15 + 0.85 * (i + 0.5) / 17
        d = V(math.sin(a) * math.sqrt(1 - h * h), h, math.cos(a) * math.sqrt(1 - h * h))
        bud(t, V(0, 0.46, 0) + d * V(0.39, 0.25, 0.39), 0.098, (ROSE, "#ffffff", YELLOW, "#ff9cc8")[i % 4], ("#ffd0e4", "#ffe6f0", "#fff3b8", "#ffffff")[i % 4], face_to(d), "#6fc86a" if i % 2 else None)
    return t.build()


def flags():
    """bunting, 6 long between (-3, 0) and (3, 0), hangs 0.55 low"""
    t = Toy("ffBunting")
    bunting(t, (-3, 0, 0), (3, 0, 0), 0.5, 17, PARTY, 0.27)
    return t.build()


# ================================================================== the man who sells things: straw hat, red moustache, striped jacket, apron
MH = ("#c9702f", "#d98440", "#e89a55", "#ffcf9a")


def seller_hair(t, b):
    short_hair(t, MH, front=20, side=-4, back=-26, n=15, sweep=10, w=0.055, seed=5, cap_front=1.54, layers=2)
    y = 1.555
    c = V(0, 0, -0.01)  # the straw boater
    lathe(t, [(0.275, y), (0.47, y - 0.012), (0.485, y + 0.004), (0.47, y + 0.018), (0.30, y + 0.022), (0.292, y + 0.05), (0.285, y + 0.19), (0.27, y + 0.205), (0.0, y + 0.21)], lambda k, a: hexc("#ffe39a") * (0.9 + 0.1 * np.sin(k * 90) * np.sin(a * 40))[:, None], c, 40, "satin")
    k = len(t.pieces) - 1
    p = list(t.pieces[k]); p[3] = {"head": np.ones(len(p[0]), dtype=F)}; t.pieces[k] = tuple(p)
    def band(u, v):
        return np.stack([np.sin(u * TAU) * 0.298, y + 0.03 + 0.06 * v, np.cos(u * TAU) * 0.298 - 0.01], 1)
    t.grid(band, 48, 1, HOT, "head", "satin", closed=True, centre=(0, y, 0))
    t.puffy("flower", (0.12, y + 0.07, 0.285), 0.055, "#ffffff", "head", rot(ry=22), 0.3, "satin"); t.ball((0.125, y + 0.07, 0.30), 0.017, GOLD, "head", "gloss", seg=8)


def seller_clothes(t, b):
    prof = [(0.674, 0.122), (0.655, 0.150), (0.60, 0.160), (0.54, 0.168), (0.49, 0.176)]
    sh = top_shape(0.026, 0.017, 0.0, 0.02, 0.0)
    sh.paint("#ff7fb4", lambda p: step(-0.25, 0.25, np.sin((np.where(np.abs(p[:, 0]) < 0.16, p[:, 0], 0.16) + 0.0) * 125)) * (np.abs(p[:, 0]) < 0.17) + step(-0.25, 0.25, np.sin((np.abs(p[:, 0]) - p[:, 1]) * 80)) * (np.abs(p[:, 0]) >= 0.17))
    S, f = coat(t, "#fffafa", prof, sh, mat="satin", neck=0.985, folds=6, amp=0.004, tip="#ffe6f0")
    trousers(t, "#7b56dc", 0.016, 0.10, "satin")
    # apron with a bib, a pocket and a candyfloss on it
    def ap(u, v):
        x = (u * 2 - 1)
        y = 0.90 - 0.225 * v
        q = [onto(f, float(a) * (0.07 + 0.03 * float(b_)), float(c))[0] for a, b_, c in zip(x, v, y)]
        q = [w if abs(w[2]) < 0.4 else V(w[0], w[1], 0.1) for w in q]
        return np.array(q) + V(0, 0, 0.007)
    t.grid(ap, 10, 8, "#ffffff", torso_w, "satin", centre=lambda p: p - V(0, 0, 1))
    t.grid(lambda u, v: S.at((u - 0.5) * 0.46, v * 0.94, 0.010), 24, 6, lambda u, v, p: np.where(((v > 0.86) | (np.abs(u - .5) > 0.46))[:, None], hexc(HOT), hexc("#ffffff")), skirt_w, "satin", centre=lambda p: p * V(0, 1, 0))
    belt(t, 0.668, HOT, 0.010, 0.013, f=f, off=0.006, buckle=None, mat="satin")
    q, n = onto(f, 0, 0.80); t.puffy("heart", q + n * 0.008, 0.042, HOT, "chest", face_to(n), 0.25, "satin")
    t.bow(V(0, 0.965, 0.105), 0.075, "#7b56dc", "chest", None, tails=0, edge=GOLD, knot=GOLD)
    for s in S2:
        t.tube(arm_ring(s, 0.93, 0.05), 0.0125, "#ffffff", "fore" + LR[s], seg=8, mat="satin", closed=True)


def seller_shoes(t, b):
    for s in S2:
        rim, f = shoe(t, s, "#8a4f2c", sole="#fff0d8", heel=0.01, off=0.012)
        t.tube(rim, 0.006, "#5a2f1c", "foot" + LR[s], seg=6, mat="satin", closed=True)


def moustache(t, b):
    for s in S2:
        for j, (dx, dy, w) in enumerate(((0.066, 0.008, 0.0110), (0.054, -0.001, 0.0080))):
            pts = [onto(head_d, s * x, y)[0] + V(0, 0, 0.008) for x, y in ((0.003, 1.1475 - 0.003 * j), (dx * 0.4, 1.1495 - 0.003 * j), (dx * 0.8, 1.1445 - 0.003 * j))]
            pts.append(onto(head_d, s * dx * 1.05, 1.143 + dy)[0] + V(s * 0.004, 0.002, 0.012))
            t.lock(pts, w, MH[j], "head", out=lambda q: q * V(1, 0, 1), tip=MH[2], thick=0.75, shine=MH[3])


def seller():
    return girl("myyjaLo", hair=seller_hair, dress=seller_clothes, shoes=seller_shoes, skirt=True, legs=False, extra=moustache, iris="#4f7f3f", brow="#a8582a", tone="#ffd3b8", head=0.85, drop=0.012, lashes=0.0, brow_w=1.6)


def light(f, lod=0.55):
    """the same figure or crown with fewer rows and sides (its name gets "Lo")"""
    def f_():
        old, kit.LOD = kit.LOD, lod
        try:
            return f()
        finally:
            kit.LOD = old
    return f_


CAST = {"myyja": seller}
PROPS = {
    "ccHorse": horse("ccHorse", "#fffdfb", "#ffffff", ("#ffe9b8", "#ffd98a", "#fff6dc"), "#ff9cc8", "#ff5c9f", "#ff5c9f", ("#8b35ff", "#ffb800")),
    "ccUnicorn": horse("ccUnicorn", "#d9c4ff", "#f3eaff", ("#ff8fc8", "#8fd8ff", "#fff0a8"), "#8fd8ff", "#7b56dc", "#5fb8f0", ("#ff3f96", "#ffe08a"), True, 4),
    "ccLion": lion, "ccRabbit": rabbit, "ccElephant": elephant, "ccSwan": swan, "ccPole": pole, "ccBase": cc_base, "ccFloor": cc_floor, "ccRoof": cc_roof,
    "ffCup": cup, "ffCupWheel": cup_wheel, "ffCupFloor": cup_floor, "ffPot": teapot, "ffBumper": bumper_car, "ffCarWheel": car_wheel, "ffArena": arena,
    "ffGameTent": game_tent, "ffPool": duck_pool, "ffRod": fish_rod, "ffHook": fish_hook,
    "ffDuckY": duck("ffDuckY", "#ffd33d", "#ffe98a"), "ffDuckP": duck("ffDuckP", "#ff9cc8", "#ffd0e4"), "ffDuckB": duck("ffDuckB", "#7cc8f8", "#c4e8ff"),
    "kaisuKaru": kaisu("kaisuKaru", "#e8b27a", "#fff0d4", "#4fa6f5", "#ffd447"), "kaisuPink": kaisu("kaisuPink", "#ff9cc4", "#ffe6f0", "#a65cf5", "#ffffff"),
    "kaisuMint": kaisu("kaisuMint", "#8fdcc0", "#eafff6", "#ff5c9f", "#ffe08a"), "kaisuLilac": kaisu("kaisuLilac", "#c4a4f8", "#f3eaff", "#ffc83d", "#ff9cc8"),
    "ffFlossPink": floss("ffFlossPink", "#ff9cd0", "#ffcfe8"), "ffFlossBlue": floss("ffFlossBlue", "#8fd0ff", "#d4eeff"), "ffFlossBit": floss_bit, "ffFlossCart": floss_cart,
    "ffWheel": wheel, "ffWheelFrame": wheel_frame, "ffCabin": cabin, "ffCar": coaster_car, "ffCarFront": coaster_front, "ffStation": station,
    "ffMirrorTall": mirror_panel("ffMirrorTall", 2.5, _oval(0.62, 1.42, 1.62, 0.62), "#ffcf4a", PEARL, _deco("crown", ROSE, YELLOW)),
    "ffMirrorWide": mirror_panel("ffMirrorWide", 3.3, _oval(1.18, 1.05, 1.24, 0.85), "#ff7fb4", "#ffffff", _deco("bow", HOT, "#8b35ff")),
    "ffMirrorWavy": mirror_panel("ffMirrorWavy", 2.5, _oval(0.72, 1.28, 1.48, 0.8, wave=0.06, k=8), "#5fc8b0", "#ffffff", _deco("star", VIOLET, HOT)),
    "ffMirrorFloor": mirror_floor, "ffBalloon": balloon("ffBalloon"), "ffBalloonHeart": balloon("ffBalloonHeart", "heart"), "ffArch": arch_gate, "ffTent": big_top(), "ffTentBlue": big_top("ffTentBlue", "#5fb0f5", "#fff6e0"),
    "ffLolliPink": lollipop("ffLolliPink", HOT, "#fff0f6"), "ffLolliBlue": lollipop("ffLolliBlue", "#4fa6f5", "#fff6d0"), "ffPlanter": planter, "ffBunting": flags,
}
# the same with fewer triangles, for the rides in the background
PROPS |= {n + "Lo": light(PROPS[n], 0.5) for n in ("ccHorse", "ccUnicorn", "ccLion", "ccRabbit", "ccElephant", "ccSwan", "ccFloor", "ccRoof", "ffWheel", "ffCabin", "kaisuKaru", "kaisuPink", "kaisuMint", "kaisuLilac")}
