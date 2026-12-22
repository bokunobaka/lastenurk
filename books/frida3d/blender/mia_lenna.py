"""Mia (ice, sea and sky: blonde bob, silver, waves, snowflakes, a chiffon cape) and Lenna (garden: ginger ringlets, petals, daisies, gold vines)."""
from girl import *

SKY, PALE, SEA, DEEP = "#8fd3ff", "#cfeeff", "#52aaf2", "#1f62d8"
AQUA, SAPPHIRE, ICE = "#5fe0ee", "#1c55e6", "#e4f6ff"
LEAF, MINT, MOSS, FOREST = "#8ee08e", "#c6f3c1", "#55b95c", "#3e9a48"
EMERALD, BLOSSOM, ROSY, BUTTER = "#0fae5c", "#ff9cc6", "#ff6fa5", "#ffd84a"


# ---------------------------------------------------------------- small things sewn on
def beads(t, path, r, gap, color="#fff6ee", bone=None, mat="pearl", closed=False, seg=6, every=None):
    """like Toy.beads, a third lighter: there are thousands of them here"""
    P = np.asarray(path, dtype=F)
    if closed:
        P = np.concatenate([P, P[:1]])
    n = max(1, round(length(P) / gap))
    for i, q in enumerate(along(P, (np.arange(n) / n) if closed else np.linspace(0, 1, n + 1))):
        big = every and i % every[0] == 0
        rr, c, m = (every[1:4] if big else (r, color, mat))
        t.ball(q, rr, c, bone, m, seg=seg, rings=4 if rr > 0.0072 else 3)


def jewel(t, c, r, color, bone=None, R=None, cut="round", metal=GOLD, claws=4, beaded=False, height=0.45, seed=0):
    t.jewel(c, r, color, bone, R, cut, metal, claws, False, height, seed)
    if beaded:
        R = np.eye(3, dtype=F) if R is None else R
        A = outline(cut) * r * 1.29
        beads(t, np.concatenate([A, np.zeros((len(A), 1), dtype=F)], 1) @ R.T + V(*c), r * 0.13, r * 0.3, metal, bone, "metal", closed=True)


def cap_light(t, color, front, sides, back, dark):
    """girl.hair_cap with bigger triangles: nearly all of it lies under the locks"""
    f = ell(HEAD, HR)
    def g(p):
        k = np.abs(np.arctan2(p[:, 0], p[:, 2])) / math.pi
        line = np.where(k < 0.42, front - (front - 1.33) * step(0.12, 0.42, k) ** 1.5, 1.33 + (sides - 1.33) * step(0.42, 0.5, k) + (back - sides) * step(0.55, 0.8, k))
        return smax(f(p), line - p[:, 1], 0.03)
    strands = lambda p: 0.5 + 0.5 * np.sin(np.arctan2(p[:, 0], p[:, 2] + 0.05) * 34 + np.sin(p[:, 1] * 9) * 1.2)
    t.shape(g, color, "head", vox=0.02, mat="hair", adapt=0.0, lo=(-0.38, 0.98, -0.4), hi=(0.38, 1.7, 0.36), paint=[(dark, lambda p: 0.4 * strands(p))])


def place(c, R, x, y, z=0.0):
    return V(*c) + R @ V(x, y, z)


def snowflake(t, c, r, bone=None, R=None, color=SILVER, mat="metal", w=0.075, stone=None, tips=None, simple=False, metal=SILVER):
    """six feathered arms. stone = colour of the gem in the middle, tips = colour of the pearls at the ends"""
    R = np.eye(3, dtype=F) if R is None else R
    seg = 5 if r > 0.03 else 4
    for i in range(6):
        Q = R @ rot(rz=60 * i)
        t.tube([place(c, Q, 0, 0), place(c, Q, 0, r * 0.95)], r * w, color, bone, seg=seg, r1=r * w * 0.7, mat=mat)
        for at, L in ((0.5, 0.3),) if simple else ((0.38, 0.22), (0.66, 0.3)):
            for s in S2:
                t.tube([place(c, Q, 0, r * at), place(c, Q, s * r * L * 0.8, r * (at + L * 0.6))], r * w * 0.8, color, bone, seg=seg, r1=r * w * 0.55, mat=mat)
        if tips:
            t.ball(place(c, Q, 0, r), r * w * 1.5, tips, bone, "pearl", seg=8)
    if stone:
        jewel(t, place(c, R, 0, 0, r * w * 0.8), r * 0.27, stone, bone, R, "round", metal, claws=0, seed=3)
    else:
        t.ball(place(c, R, 0, 0, r * w * 0.6), r * 0.13, PEARL, bone, "pearl", R=R, seg=6)
    return t


def shell(t, c, r, color, bone=None, R=None, tip=WHITE, ribs=7, mat="pearl"):
    """a scallop shell, hinge down, with a pearl on the hinge"""
    R = np.eye(3, dtype=F) if R is None else R
    def fn(u, v):
        a = (u * 2 - 1) * 1.25
        rib = np.abs(np.cos((u - 0.5) * ribs * math.pi))
        q = v * (0.93 + 0.1 * rib)
        h = 0.36 * np.sin(np.clip(v, 0, 1) * 2.7) + 0.09 * rib * v * (0.3 + 0.7 * np.sin(v * math.pi)) + 0.02
        return (np.stack([np.sin(a) * q, np.cos(a) * q - 0.45, h], 1) * r) @ R.T + V(*c)
    t.grid(fn, ribs * 6, 6, lambda u, v, p: mix(color, tip, v ** 1.4) * (0.66 + 0.34 * np.abs(np.cos((u - 0.5) * ribs * math.pi)))[:, None], bone, mat, centre=lambda p: p - R[:, 2])
    for s in S2:
        t.ball(place(c, R, s * r * 0.17, -r * 0.45, r * 0.06), (r * 0.17, r * 0.1, r * 0.09), color, bone, mat, R=R, seg=8)
    t.ball(place(c, R, 0, -r * 0.42, r * 0.16), r * 0.15, PEARL, bone, "pearl", seg=8)
    return t


def petals(n, inner=0.42, sharp=0.65, per=6):
    """outline of a flower with n petals (for puffy)"""
    a = np.arange(n * per) / (n * per) * TAU + math.pi / 2
    r = inner + (1 - inner) * np.abs(np.cos(n / 2 * (a - math.pi / 2))) ** sharp
    return np.stack([np.cos(a) * r, np.sin(a) * r], 1).astype(F)


def daisy(t, c, r, bone=None, R=None, color=WHITE, tip=None, mid=BUTTER, n=9, mat="satin"):
    R = np.eye(3, dtype=F) if R is None else R
    t.puffy(petals(n, 0.4, 0.7, 4), c, r, color, bone, R, 0.2, mat, tip=tip)
    t.ball(place(c, R, 0, 0, r * 0.2), (r * 0.3, r * 0.3, r * 0.16), mid, bone, "gloss" if mat != "satin" else "velvet", R=R, seg=10)
    return t


def big_flower(t, c, r, color, tip, bone=None, R=None, n=5, mat="gloss", rim=GOLD, stone=EMERALD, cup=0.25, metal=GOLD):
    """an enamel flower: single heart-shaped petals in metal rims, a stone in the middle"""
    R = np.eye(3, dtype=F) if R is None else R
    for i in range(n):
        Q = R @ rot(rz=360 / n * i) @ rot(rx=math.degrees(cup))
        a = np.linspace(0, TAU, 14, endpoint=False)
        w = 0.92 * math.sin(math.pi / n) * 1.12
        P = np.stack([np.sin(a) * w * 0.5 * (1.05 + 0.3 * np.cos(a)), 0.56 + np.cos(a) * 0.42 - 0.07 * np.exp(-(np.sin(a) / 0.22) ** 2) * (np.cos(a) > 0)], 1)
        ring = np.concatenate([P * r, np.zeros((14, 1))], 1) @ Q.T + V(*c)
        if rim:
            t.tube(ring, r * 0.045, rim, bone, seg=4, mat="metal", closed=True)
        t.puffy(P, V(*c), r, tip, bone, Q, 0.09, mat, tip=color)
        t.tube([place(c, Q, 0, r * 0.26, r * 0.1), place(c, Q, 0, r * 0.62, r * 0.105)], r * 0.025, rim or tip, bone, seg=4, r1=r * 0.01, mat="metal")
    if stone:
        jewel(t, place(c, R, 0, 0, r * 0.1), r * 0.24, stone, bone, R, "round", metal, claws=0, beaded=r > 0.04)
    return t


def leaf(t, c, r, color, bone=None, R=None, rim=None, vein=GOLD, mat="satin", thick=0.12):
    """a leaf standing on c, r long, pointing along +y of R; with a middle vein, or a whole metal rim"""
    R = np.eye(3, dtype=F) if R is None else R
    m = place(c, R, 0, r * 0.5)
    t.puffy("leaf", m, r * 0.5, color, bone, R, thick * 2, mat, n=12)
    if rim:
        A = outline("leaf", 12) * r * 0.51
        t.tube(np.concatenate([A, np.zeros((12, 1), dtype=F)], 1) @ R.T + m, r * 0.035, rim, bone, seg=4, mat="metal", closed=True)
    if vein:
        t.tube([place(c, R, 0, r * 0.04, r * 0.05), place(c, R, 0, r * 0.5, r * thick * 1.02), place(c, R, 0, r * 0.92, r * 0.05)], r * 0.024, vein, bone, seg=4, r1=r * 0.01, mat="metal")
    return t


def ladybird(t, c, r, bone=None, R=None):
    R = np.eye(3, dtype=F) if R is None else R
    dot = lambda x, y: (x, y, math.sqrt(max(0, 1 - x * x - y * y)) * 0.62)
    t.ball(c, (r * 0.86, r, r * 0.62), "#f0252f", bone, "gloss", R=R, seg=14)
    t.ball(place(c, R, 0, r * 0.86, 0), (r * 0.5, r * 0.36, r * 0.4), "#241a22", bone, "gloss", R=R, seg=10)
    t.tube([place(c, R, *(np.array(dot(0, y)) * r * 1.01)) for y in np.linspace(-0.98, 0.75, 7)], r * 0.05, "#241a22", bone, seg=4, mat="gloss")
    for s in S2:
        for x, y in ((0.42, 0.38), (0.52, -0.2), (0.26, -0.62)):
            t.ball(place(c, R, *(np.array(dot(s * x, y)) * r)), (r * 0.17, r * 0.17, r * 0.05), "#241a22", bone, "gloss", R=R, seg=6)
        t.ball(place(c, R, s * r * 0.24, r * 1.02, r * 0.26), r * 0.12, WHITE, bone, "gloss", seg=6)
        t.tube([place(c, R, s * r * 0.15, r * 1.1), place(c, R, s * r * 0.4, r * 1.5, r * 0.15)], r * 0.045, "#241a22", bone, seg=4, mat="gloss")
    return t


def butterfly(t, c, r, bone=None, R=None, color=BLOSSOM, tip="#ffe3f0", rim=GOLD, lift=28, mat="gloss"):
    """wings a little raised, in metal rims, with enamel dots"""
    R = np.eye(3, dtype=F) if R is None else R
    for s in S2:
        W = R @ rot(ry=-s * lift)
        for ang, L, wd, tint in ((-52, 1.0, 0.44, color), (-122, 0.72, 0.38, tip)):
            Q = W @ rot(rz=s * ang)
            a = np.linspace(0, TAU, 16, endpoint=False)
            P = np.stack([np.sin(a) * wd * (0.85 + 0.35 * np.cos(a)), 0.52 + 0.48 * np.cos(a)], 1) * L
            t.puffy(P, c, r, tint, bone, Q, 0.06, mat, tip=tip if tint == color else color)
            if rim:
                t.tube(np.concatenate([P * r, np.zeros((16, 1))], 1) @ Q.T + V(*c), r * 0.045, rim, bone, seg=5, mat="metal", closed=True)
            t.ball(place(c, Q, 0, r * L * 0.68, r * 0.06), (r * 0.13 * L, r * 0.13 * L, r * 0.04), WHITE, bone, mat, R=Q, seg=8)
        t.tube(spline([place(c, R, s * r * 0.05, r * 0.42, r * 0.05), place(c, R, s * r * 0.14, r * 0.72, r * 0.12), place(c, R, s * r * 0.32, r * 0.86, r * 0.14)], 6), r * 0.025, rim or color, bone, seg=4, mat="metal")
        t.ball(place(c, R, s * r * 0.32, r * 0.86, r * 0.14), r * 0.05, rim or color, bone, "metal", seg=6)
    t.ball(place(c, R, 0, -r * 0.05, r * 0.03), (r * 0.08, r * 0.46, r * 0.09), rim or color, bone, "metal", R=R, seg=8)
    return t


def ribbon(t, P, N, w, color, bone=None, mat="satin", edge=None, closed=False):
    """a flat ribbon along points P lying on a surface with normals N, w = half its width"""
    P, N = np.asarray(P, dtype=F), unit(N)
    if closed:
        P, N = np.concatenate([P, P[:1]]), np.concatenate([N, N[:1]])
    T = unit(np.gradient(P, axis=0))
    if closed:
        T[0] = T[-1] = unit(P[1] - P[-2])
    S, k = unit(np.cross(T, N)), np.linspace(0, 1, len(P))
    it = lambda A, u: np.stack([np.interp(u % 1.0 if closed else np.clip(u, 0, 1), k, A[:, i]) for i in range(3)], 1)
    fn = lambda u, v: it(P, u) + it(S, u) * ((v * 2 - 1) * w)[:, None] + it(N, u) * (w * 0.3 * (1 - (v * 2 - 1) ** 2))[:, None]
    col = lambda u, v, p: mix(color, edge or color, step(0.55, 0.75, np.abs(v * 2 - 1))) * (0.86 + 0.14 * np.cos((v - 0.5) * 9) ** 2)[:, None]
    t.grid(fn, len(P) - 1, 4, col, bone, mat, closed=closed, centre=lambda p: p - it(N, np.clip(((p[:, None] - P[None, ::4]) ** 2).sum(2).argmin(1) * 4 / (len(P) - 1), 0, 1)))


def belt(t, y, h, color, off=0.0135, mat="satin", pleats=19):
    """a sash round the waist; gives back its front z"""
    w0 = around(y, off, 96)
    w1 = np.concatenate([w0, w0[:1]])
    def fn(u, v):
        p = np.stack([np.interp((u % 1.0) * 96, np.arange(97), w1[:, k]) for k in range(3)], 1)
        return p * V(1, 0, 1) * (1 + 0.05 * np.sin(v * math.pi) + 0.02 * np.cos(v * pleats))[:, None] + V(0, 1, 0) * (y - h / 2 + h * v)[:, None]
    t.grid(fn, 64, 8, lambda u, v, p: hexc(color) * (0.8 + 0.2 * np.cos(v * pleats))[:, None], torso_w, mat, closed=True, centre=(0, y, 0))
    return float(w0[0][2])


def bare_foot(t, s, tone, heel):
    """her foot inside an open shoe, up over the end of the leg"""
    f = lambda p: foot(s, p - V(0, heel * 0.8, 0) * step(0.1, -0.03, p[:, 2])[:, None] - V(0, 0.016, 0))
    leg = cap((s * 0.078, 0.3, 0.004), (s * 0.08, 0.08, 0), 0.05, 0.036)
    x = s * 0.08
    t.shape(lambda p: smax(smin(f(p), leg(p), 0.02) - 0.0015, p[:, 1] - 0.19, 0.02), tone, foot_w(s), vox=0.01, mat="skin", adapt=0.0, lo=(x - 0.09, 0, -0.1), hi=(x + 0.09, 0.22, 0.16))


def drop_to(f, x, z, y0=0.3):
    """straight down onto a shape: (point, normal)"""
    p = V(x, y0, z)[None]
    for _ in range(80):
        p = p - V(0, 1, 0) * f(p)[:, None] * 0.9
    return p[0], grad(f, p)[0]


def toe_line(f, s, y, a0=-1.9, a1=1.9, n=11):
    """points round the toe of a shoe at height y, with rotations"""
    out = []
    for a in np.linspace(a0, a1, n):
        q = V(s * 0.087 + math.sin(a) * 0.09, y, 0.06 + math.cos(a) * 0.1)
        for _ in range(50):
            q = q - unit((q - V(s * 0.087, y, 0.05)) * V(1, 0, 1)) * f(np.maximum(q, V(-9, 0.052, -9))[None])[0] * 0.8
        out.append((q, face_to(grad(f, np.maximum(q, V(-9, 0.052, -9))[None])[0] * V(1, 0, 1))))
    return out


def rim_out(rim, s):
    """the shoe's rim moved from the inner edge of the opening to the top of its wall (sides and heel)"""
    c = V(s * 0.083, 0, 0.012)
    d = (rim - c) * V(1, 0, 1)
    k = step(0.045, 0.01, rim[:, 2])[:, None]
    return (rim + unit(d) * 0.0055 * k + V(0, 0.002, 0) * k).astype(F)


def swag(p0, p1, sag, S, v_of=None, n=14, lift=0.006):
    """a string hanging on a skirt between two (u, v) points"""
    k = np.linspace(0, 1, n)
    u, v = p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k + sag * 4 * k * (1 - k)
    return S.at(u, v, lift)


# ================================================================ MIA
MH, MH2, MSH = "#f3d27a", "#ffe9a8", "#fff6d6"


def hair_mia(t, b, night=False):
    """a chin-long bob: ends turned in, a rounded fringe"""
    cap_light(t, MH, 1.5, 1.16, 1.06, "#b98a35")
    rnd = np.random.default_rng(5)
    for layer, (n, spread, w, low, rad) in enumerate([(13, 106, 0.056, 1.045, 1.0), (14, 112, 0.05, 1.075, 1.055)]):
        for i in range(n):
            k = i / (n - 1) * 2 - 1
            az = 180 + k * spread
            a = math.radians(az)
            d = V(math.sin(a), 0, math.cos(a))
            e = low - 0.03 * (1 - k * k) + 0.012 * abs(k) + rnd.uniform(-0.008, 0.008)
            g = 0.345 * rad
            pts = [scalp(az, 70, 0.985), scalp(az, 38, 1.03 * rad), scalp(az, 14, 1.055 * rad), scalp(az, -8, 1.07 * rad), d * V(g * 1.03, 0, g) + V(0, 1.17, -0.012),
                   d * V(g * 0.99, 0, g * 0.96) + V(0, e + 0.045, -0.012), d * V(g * 0.88, 0, g * 0.85) + V(0, e, -0.012), d * V(g * 0.72, 0, g * 0.7) + V(0, e + 0.004, -0.01)]
            t.lock(pts, w * rnd.uniform(0.93, 1.07), MH if (i + layer) % 3 else "#e6bd5e", "head", out=lambda q: (q - V(0, 1.24, 0)) * V(1, 0.75, 1), tip=MH2, shine=MSH, thick=0.42)
    for s in S2:  # the front corners, framing the cheeks
        for j, (az, w, e) in enumerate([(70, 0.05, 1.04), (62, 0.036, 1.075)]):
            a = math.radians(az)
            pts = [scalp(s * (az - 20), 70, 0.985), scalp(s * (az - 6), 38, 1.06), scalp(s * az, 14, 1.075), scalp(s * az, -8, 1.07), V(s * 0.345 * math.sin(a), 1.17, 0.345 * math.cos(a)),
                   V(s * 0.335 * math.sin(a), e + 0.045, 0.35 * math.cos(a)), V(s * 0.29 * math.sin(a), e, 0.40 * math.cos(a)), V(s * 0.235 * math.sin(a), e + 0.004, 0.44 * math.cos(a))]
            t.lock(pts, w, MH if j else "#ecc76a", "head", out=lambda q: (q - V(0, 1.24, 0)) * V(1, 0.75, 1), tip=MH2, shine=MSH, thick=0.42)
    # the fringe: nine locks from the crown to just above the eyebrows, longer at the sides
    for j, (az, w) in enumerate([(0, 0.046), (-12, 0.044), (12, 0.044), (-25, 0.043), (25, 0.043), (-38, 0.042), (38, 0.042), (-51, 0.042), (51, 0.042)]):
        low = 23 - 7 * (abs(az) / 51) ** 2 + (1.5 if j % 2 else 0)
        pts = [scalp(az * 0.8, 70, 0.985), scalp(az * 0.85, 50, 1.045 + 0.006 * (j % 3)), scalp(az * 0.95, 37, 1.07 + 0.006 * (j % 3)), scalp(az, low + 5, 1.06), scalp(az * 1.02, low, 1.025)]
        t.lock(pts, w, MH if j % 3 else "#ecc76a", "head", tip=MH2, shine=MSH, thick=0.36)
    if night:
        return
    # a hair slide: two silver waves with stones and a snowflake; a small one on the other side
    on = lambda az, el, k: (scalp(az, el, k), face_to(scalp(az, el, k) - HEAD))
    for j, (d, r) in enumerate(((0, 0.0052), (3.6, 0.004))):
        P = [scalp(56 + 7 * x, 27 + 13 * x + 1.7 * math.sin(x * 6) - d, 1.135) for x in np.linspace(-1, 1, 14)]
        t.tube(P, r, SILVER, "head", seg=7, mat="metal")
        t.ball(P[0], r * 1.6, SILVER, "head", "metal", seg=8); t.ball(P[-1], r * 1.6, SILVER, "head", "metal", seg=8)
    for x, col in ((-0.72, AQUA), (0.72, SKY)):
        q, R = on(56 + 7 * x, 25.5 + 13 * x, 1.145)
        jewel(t, q, 0.0105, col, "head", R, "round", SILVER, claws=0)
    q, R = on(56, 25.5, 1.155)
    snowflake(t, q, 0.05, "head", R @ rot(rz=10), stone=SAPPHIRE, tips=PEARL, w=0.085)
    # behind: a comb with a satin bow in the ends of the bob
    q = scalp(180, 12, 1.135)
    R = face_to(V(0, 0.18, -1))
    t.bow(q, 0.1, SKY, "head", R, tails=1.0, edge=WHITE)
    snowflake(t, q + R @ V(0, 0, 0.021), 0.03, "head", R, stone=AQUA, w=0.1, simple=True)


M_SKIRT = [(0.668, 0.092), (0.655, 0.12), (0.60, 0.185), (0.51, 0.255), (0.42, 0.315), (0.33, 0.365), (0.258, 0.398)]
surf = lambda u, n, o=0.0: np.sin(u * TAU * n + o + 0.42 * np.sin(u * TAU * n + o))  # a leaning wave
M_NECK = lambda u: 0.893 - 0.035 * np.exp(-((np.minimum(u, 1 - u)) / 0.075) ** 2) + 0.012 * step(0.3, 0.5, np.minimum(u, 1 - u))


def cape_f(u, v, lift=0.0):
    rows = spline([(0.952, 0.088, 0.066), (0.915, 0.15, 0.112), (0.82, 0.195, 0.15), (0.68, 0.24, 0.215), (0.54, 0.335, 0.325), (0.42, 0.41, 0.40), (0.335, 0.44, 0.43)], 60)
    k = np.linspace(0, 1, 60)
    y, rx, rz = (np.interp(v, k, rows[:, i]) for i in range(3))
    span = np.radians(np.interp(v, [0, 0.2, 0.45, 1], [96, 86, 72, 66]))
    th = (u * 2 - 1) * span
    f = 1 + (0.045 * np.cos(u * TAU * 7) * np.clip(v * 1.6, 0, 1) + lift / 0.3) * (1 - 0.4 * (v < 0.1))
    return np.stack([-np.sin(th) * rx * f, y + 0.02 * np.cos(u * TAU * 7) * v ** 3 + 0.055 * (u * 2 - 1) ** 2 * v ** 2, -np.cos(th) * rz * f - 0.012 * v], 1).astype(F)


def cape_w(p):
    k = step(0.67, 0.78, p[:, 1])
    a, b = torso_w(p), skirt_w(p)
    out = {n: w * (1 - k) for n, w in b.items()}
    for n, w in a.items():
        out[n] = out.get(n, 0) + w * k
    return out


def skirt_tails(t, S, color, edge, u0, u1, v1, w=0.028):
    """two ribbon ends lying on the skirt behind, below a bow (they move with the skirt)"""
    for s in S2:
        v = np.linspace(0.0, v1, 16)
        u = 0.5 + s * (u0 + (u1 - u0) * (v / v1) + 0.006 * np.sin(v * 9))
        P, N = S.at(u, v, 0.004 + 0.006 * (1 + np.sin(v * 8 + s))), S.normal(u, v)
        k = np.linspace(0, 1, 16)
        T = unit(np.gradient(P, axis=0)); X = unit(np.cross(T, N))
        def fn(a, c):
            it = lambda A: np.stack([np.interp(a, k, A[:, i]) for i in range(3)], 1)
            x = c * 2 - 1
            return it(P) + it(X) * (x * w * (0.45 + 0.55 * a))[:, None] + it(N) * (0.004 * np.cos(x * 4))[:, None] - it(T) * (0.028 * (1 - np.abs(x)) * np.clip(a * 5 - 4, 0, 1))[:, None]
        t.grid(fn, 18, 4, lambda a, c, p: mix(color, edge, step(0.6, 0.85, np.abs(c * 2 - 1))) * (0.86 + 0.14 * np.cos((c - 0.5) * 9) ** 2)[:, None], skirt_w, "satin", centre=lambda p: p * V(0, 1, 0))


def dress_mia(t, b):
    # ---- the skirt: three waves breaking over each other, each with a rim of foam
    S1 = Skirt(M_SKIRT, folds=10, amp=0.014)
    S2k = Skirt([(0.668, 0.095), (0.655, 0.128), (0.60, 0.20), (0.52, 0.278), (0.45, 0.338), (0.385, 0.40)], folds=10, amp=0.012, phase=1.0)
    S3 = Skirt([(0.668, 0.098), (0.655, 0.134), (0.61, 0.205), (0.565, 0.262), (0.515, 0.325)], folds=10, amp=0.01, phase=2.0)
    t.ruffle(S1.path(0.86, -0.02), lambda p: p * V(1, 0, 1) * 0.9 + V(0, -1, 0), 0.075, WHITE, skirt_w, waves=44, amp=0.012, mat="tulle", nv=2, per=4)
    S1.cloth(t, "#3f97ea", tip="#7cc6ff", v0=0.25, nu=120, nv=10, deep=0.62)
    S1.cloth(t, "#3b7fd0", v0=0.3, lift=-0.007, nu=80, nv=3)
    n = 8
    tiers = [(S2k, "#86ccfb", "#c4ebff", 0.90, 0.075, 0.4), (S3, "#cdeeff", WHITE, 0.87, 0.10, 2.2)]
    for S, c, tip, m, a, o in tiers:
        edge = lambda u, m=m, a=a, o=o: m + a * surf(u, n, o)
        S.cloth(t, c, v1=edge, tip=tip, nu=144, nv=8, deep=0.7)
        S.cloth(t, mix_hex(c, SEA, 0.35), v0=0.55, v1=lambda u, e=edge: e(u) - 0.01, lift=-0.005, nu=100, nv=3)
        rim = S.path(edge, 0.003, 240)
        t.ruffle(rim, lambda p: p * V(1, 0, 1) * 1.3 + V(0, -1, 0), 0.03, WHITE, skirt_w, waves=70, amp=0.0055, mat="satin", nv=2, per=4, tip="#e9f8ff")
        beads(t, rim, 0.0055, 0.0142, SILVER, skirt_w, "metal", closed=True, seg=6, every=(5, 0.0078, PEARL, "pearl"))
        # a thin silver wave above the edge
        t.tube(S.path(lambda u, e=edge: e(u) - 0.09, 0.005, 160), 0.0028, SILVER, skirt_w, seg=4, mat="metal", closed=True)
    # hem: silver band between pearls, foam below
    S1.cloth(t, "#eaf6ff", v0=0.925, v1=0.98, lift=0.004, mat="glitter", nu=120, nv=2, deep=0.8)
    for v in (0.922, 0.983):
        t.tube(S1.path(v, 0.005, 120), 0.0038, SILVER, skirt_w, seg=6, mat="metal", closed=True)
    for i in range(40):
        q, R = S1.spot(i / 40, 0.952, 0.006)
        t.gem(q, 0.0085, (SEA, ICE)[i % 2], skirt_w, R, "square" if i % 2 else "round", seed=i) if i % 2 == 0 else t.ball(q, 0.006, PEARL, skirt_w, "pearl", seg=7)
    t.ruffle(S1.path(0.978, 0.0075, 240), lambda p: p * V(1, 0, 1) * 0.7 + V(0, -1, 0), 0.03, WHITE, skirt_w, waves=72, amp=0.006, nv=2, per=4, tip="#dff3ff")
    # snowflakes on the lowest wave, shells and starfish on the middle one, pearl strings on the top one
    for i in range(n):
        q, R = S1.spot((i + 0.12) / n, 0.80 if i % 2 else 0.825, 0.005)
        snowflake(t, q, 0.034 if i % 2 else 0.025, skirt_w, R @ rot(rz=i * 17), stone=ICE if i % 2 else None, tips=None, simple=i % 2 == 0, w=0.08)
        q, R = S1.spot((i + 0.62) / n, 0.79, 0.003)
        t.gem(q, 0.0075, ICE, skirt_w, R, "round", seed=i)
    for i in range(n):
        u = (i + 0.47) / n
        q, R = S2k.spot(u, 0.775, 0.004)
        if i % 2 == 0:
            shell(t, q, 0.032, "#ffc2d8" if i % 4 else "#ffe2c4", skirt_w, R)
        else:
            t.puffy("star", q, 0.028, "#ffd98a", skirt_w, R @ rot(rz=12), 0.36, "pearl", tip="#fff1cc")
            t.ball(q + R @ V(0, 0, 0.008), 0.005, PEARL, skirt_w, "pearl", seg=6)
    for i in range(n):
        u0, u1 = (i + 0.15) / n, (i + 1.15) / n
        beads(t, swag((u0, 0.37), (u1, 0.37), 0.21, S3, lift=0.007), 0.0056, 0.0128, PEARL, skirt_w, seg=6)
        beads(t, swag((u0, 0.37), (u1, 0.37), 0.10, S3, lift=0.007), 0.0038, 0.0095, SILVER, skirt_w, "metal", seg=5)
        q, R = S3.spot(u0, 0.365, 0.008)
        jewel(t, q, 0.0125, SAPPHIRE if i % 2 else AQUA, skirt_w, R, "round", SILVER, claws=0, beaded=True, seed=i)
    # ---- the bodice: from white to sky, waves of silver thread and pearl strings
    bodice(t, WHITE, M_NECK, vox=0.011, paint=[("#74c2fb", lambda p: step(0.86, 0.69, p[:, 1]) * 0.95)])
    for j, y in enumerate((0.706, 0.734, 0.762)):
        P = around(lambda u, y=y, j=j: y + 0.0075 * surf(u, 9, j * 1.1), 0.0125, 120)
        t.tube(P, 0.0026, SILVER, torso_w, seg=5, mat="metal", closed=True)
    for i in range(9):
        q, R = on_body((i + 0.5) / 9 % 1, 0.7455, 0.012)
        t.gem(q, 0.0058, (ICE, AQUA)[i % 2], torso_w, R, "round", seed=i)
    for s in S2:  # strings of pearls from the brooch to the shoulders
        for sag, r in ((0.034, 0.0046), (0.058, 0.0036)):
            pts = [on_body((s * 0.165 * k) % 1, 0.838 + 0.03 * k - sag * 4 * k * (1 - k) * 0.62, 0.014)[0] for k in np.linspace(0, 1, 9)]
            beads(t, spline(pts, 24), r, r * 2.35, PEARL if sag < 0.05 else SILVER, "chest", "pearl" if sag < 0.05 else "metal", seg=6)
    N = around(M_NECK, 0.0125, 120)
    t.lace(N + V(0, -0.006, 0), lambda p: p * V(1, 0, 1) * 1.2 + V(0, 1, 0), 0.026, WHITE, "chest", repeat=32)
    beads(t, N, 0.0052, 0.012, PEARL, "chest", closed=True, seg=7)
    q, R = on_body(0.0, 0.833, 0.017)
    snowflake(t, q, 0.034, "chest", R, stone=SAPPHIRE, tips=PEARL, w=0.09)
    # sleeves: a small puff and two layers of chiffon like a bell
    for s in S2:
        nm = "arm" + LR[s]
        c = puff_sleeve(t, s, WHITE, r=0.077, L=0.085, tip=SKY, folds=8, cuff=0.049)
        out = lambda p, s=s: unit(p - p.mean(0)) * 0.85 + ARM * m1(s)
        t.ruffle(c, out, 0.085, "#bfe7ff", nm, waves=9, amp=0.011, mat="tulle", nv=4, per=6, tip=SKY)
        t.ruffle(c, out, 0.055, WHITE, nm, waves=11, amp=0.009, mat="tulle", nv=3, per=6)
        e = c + out(c) / np.linalg.norm(out(c), axis=1, keepdims=True) * 0.0
        beads(t, e, 0.0055, 0.0125, PEARL, nm, closed=True, seg=6)
        t.tube(c + ARM * m1(s) * 0.008, 0.003, SILVER, nm, seg=6, mat="metal", closed=True)
        q = (SH + V(0.045, 0.052, 0.045)) * m1(s)
        snowflake(t, q, 0.022, sleeve_w(s), face_to(V(s * 0.6, 0.45, 0.8)), stone=AQUA, w=0.1, simple=True)
    # sash
    z = belt(t, 0.672, 0.036, "#4fa8f3")
    for y in (0.655, 0.69):
        w0 = around(0.672, 0.0165, 72)
        beads(t, w0 * V(1, 0, 1) + V(0, y, 0), 0.0038, 0.0088, SILVER, torso_w, "metal", closed=True, seg=5)
    shell(t, V(0, 0.672, z + 0.004), 0.034, "#a9dcff", "hips", face_to(V(0, 0.15, 1)))
    for s in S2:
        jewel(t, V(s * 0.047, 0.672, z - 0.003), 0.0115, SAPPHIRE, "hips", face_to(V(s * 0.45, 0.1, 1)), "round", SILVER, claws=0)
    # ---- behind: a bow, and over it the chiffon cape with frost on it
    t.bow(V(0, 0.68, -0.13), 0.105, "#4fa8f3", "hips", face_to(V(0, 0.25, -1)), tails=0, edge=WHITE, droop=0.1)
    jewel(t, V(0, 0.684, -0.157), 0.021, SAPPHIRE, "hips", face_to(V(0, 0.25, -1)), "round", SILVER, claws=0, beaded=True)
    over = Skirt([(0.672, 0.11), (0.655, 0.146), (0.565, 0.275), (0.515, 0.336), (0.44, 0.372), (0.40, 0.405)], folds=10, amp=0.0)
    skirt_tails(t, over, "#4fa8f3", WHITE, 0.02, 0.05, 0.93)
    t.grid(cape_f, 70, 16, lambda u, v, p: mix("#f2fbff", "#7cc9ff", step(0.35, 1, v)) * (0.84 + 0.16 * np.cos(u * TAU * 7))[:, None], cape_w, "tulle", centre=lambda p: p * V(0, 1, 0))
    u = np.linspace(0, 1, 90)
    hem = cape_f(u, np.ones(90))
    beads(t, hem, 0.005, 0.0135, PEARL, cape_w, seg=6)
    t.ruffle(hem, lambda p: p * V(1, 0, 1) * 0.6 + V(0, -1, 0), 0.026, WHITE, cape_w, waves=34, amp=0.005, closed=False, nv=2, per=4, mat="satin", tip=PALE)
    for e in (0.0, 1.0):
        v = np.linspace(0.03, 1, 40)
        t.tube(cape_f(np.full(40, e), v), 0.0035, SILVER, cape_w, seg=5, mat="metal")
    rnd = np.random.default_rng(4)
    def on_cape(u, v):
        q = cape_f(np.array([u]), np.array([v]), 0.005)[0]
        e = 0.01
        nn = np.cross(cape_f(np.array([u + e]), np.array([v]))[0] - cape_f(np.array([u - e]), np.array([v]))[0], cape_f(np.array([u]), np.array([v + e]))[0] - cape_f(np.array([u]), np.array([v - e]))[0])
        return q, face_to(nn if nn @ (q * V(1, 0, 1)) > 0 else -nn)
    for i, (u, v, r) in enumerate([(0.14, 0.86, 0.036), (0.325, 0.83, 0.046), (0.5, 0.87, 0.04), (0.675, 0.83, 0.046), (0.86, 0.86, 0.036), (0.24, 0.62, 0.028), (0.76, 0.62, 0.028), (0.41, 0.655, 0.022), (0.59, 0.655, 0.022), (0.3, 0.42, 0.02), (0.7, 0.42, 0.02)]):
        q, R = on_cape(u, v)
        snowflake(t, q, r, cape_w, R @ rot(rz=i * 13), color=WHITE if i % 2 else SILVER, mat="gloss" if i % 2 else "metal", w=0.075, stone=SEA if r > 0.03 else None, simple=r < 0.03)
    for i in range(34):
        q, R = on_cape(rnd.uniform(0.05, 0.95), rnd.uniform(0.25, 0.95))
        t.gem(q, 0.0048, ICE, cape_w, R, "square", seed=i)
    # the collar of the cape: a rope of pearls with a silver clasp on both sides
    top = cape_f(np.linspace(0, 1, 40), np.zeros(40))
    t.tube(top, 0.008, WHITE, "chest", seg=8, mat="satin")
    beads(t, top + V(0, 0.007, 0), 0.0055, 0.0125, PEARL, "chest", seg=6)
    for e in (0, -1):  # ... fastened in front of the shoulders
        x = 0.098 if top[e][0] > 0 else -0.098
        q = onto(lambda p: torso_d(p, False), x, 0.937)[0]
        beads(t, spline([top[e], V(x * 0.98, 0.962, 0.02), q], 8), 0.0055, 0.0118, PEARL, "chest")
        jewel(t, q + V(0, 0, 0.004), 0.015, SAPPHIRE, "chest", face_to(V(0.5 if top[e][0] > 0 else -0.5, 0.5, 1)), "round", SILVER, claws=0, beaded=True)
    # jewellery
    q, R = necklace(t, y=0.93, r=0.0062, gap=0.0135, every=(5, 0.0075, SILVER, "metal"))
    jewel(t, q + V(0, -0.017, 0.007), 0.0135, SEA, "chest", R, "drop", SILVER, claws=0)
    for s in S2:
        beads(t, arm_ring(s, 0.95, 0.0355), 0.0058, 0.0128, PEARL, "fore" + LR[s], closed=True, seg=6, every=(3, 0.0068, SEA, "gloss"))
        t.tube(arm_ring(s, 0.89, 0.0375), 0.0034, SILVER, "fore" + LR[s], seg=6, mat="metal", closed=True)


def mix_hex(a, b, k):
    c = mix(a, b, k)
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
    return "#" + "".join(f"{int(round(float(x) * 255)):02x}" for x in np.clip(c, 0, 1))


def shoes_mia(t, b, tone="#ffd9c2"):
    """glass slippers"""
    h = 0.05
    for s in S2:
        n = "foot" + LR[s]
        bare_foot(t, s, tone, h)
        rim, f = shoe(t, s, "#9bd8ff", sole="#eef7ff", heel=h, open_front=0.072, paint=[("#d9f1ff", lambda p: step(0.05, 0.14, p[:, 2]) * 0.6), ("#58b4f5", lambda p: step(0.0, -0.05, p[:, 2]) * 0.55)])
        rim = rim_out(rim, s)
        t.tube(rim, 0.0045, SILVER, n, seg=7, mat="metal", closed=True)
        beads(t, rim + V(0, 0.005, 0), 0.0034, 0.0095, PEARL, n, closed=True)
        for j, (q, R) in enumerate(toe_line(f, s, 0.034, -2.25, 2.25, 17)):
            t.gem(q, 0.0072, (ICE, SEA)[j % 2], n, R, "round", seed=j)
        c, nn = drop_to(f, s * 0.086, 0.107)
        R = face_to(unit(nn + V(0, 0.1, 0.25)), (0, 0.5, -1))
        snowflake(t, c + nn * 0.005, 0.034, n, R, stone=SAPPHIRE, tips=PEARL, w=0.095)
        for x in S2:  # silver waves on the sides
            P = []
            for k in np.linspace(0, 1, 16):
                q = V(s * 0.08 + x * 0.12, 0.068 + 0.026 * k + 0.008 * math.sin(k * 15), 0.075 - 0.115 * k)
                for _ in range(40):
                    q = q - V(x, 0, 0) * f(q[None])[0] * 0.8
                P.append(q + V(x * 0.0015, 0, 0))
            t.tube(P, 0.0034, SILVER, n, seg=5, mat="metal")
        # anklet
        a = np.arange(40) / 40 * TAU
        P = np.stack([s * 0.08 + np.sin(a) * 0.0425, 0.158 - 0.008 * np.cos(a), np.cos(a) * 0.0425 + 0.002], 1)
        beads(t, P, 0.0052, 0.0118, PEARL, "shin" + LR[s], closed=True, seg=6)
        jewel(t, P[0] + V(0, -0.012, 0.004), 0.0095, SEA, "shin" + LR[s], None, "drop", SILVER, claws=0)


def band_map(r0=0.185, flare=0.25):
    """crown coordinates: P(x, y, k): x = metres round the band from the front (towards her left), y up, k outwards"""
    def P(x, y, k=0.0):
        a, r = x / r0, r0 + flare * max(y, 0) + k
        return V(math.sin(a) * r, y, math.cos(a) * r)
    return P


def crown_mia():
    """a silver tiara: waves rolling away from a great snowflake"""
    t = Toy("crownMia")
    r0 = 0.185
    P = band_map(r0, 0.26)
    C = TAU * r0
    top = lambda u: 0.034 + 0.0045 * np.cos(u * TAU * 16)
    ring = lambda u, y, k=0.0: np.stack([np.sin(u * TAU) * (r0 + 0.26 * y + k), 0 * u + y, np.cos(u * TAU) * (r0 + 0.26 * y + k)], 1).astype(F)
    U = np.arange(144) / 144
    t.grid(lambda u, v: ring(u, top(u) * v, 0.003 * np.sin(v * math.pi)), 144, 3, SILVER, None, "metal", closed=True, centre=(0, 0.02, 0))
    t.grid(lambda u, v: ring(u, top(u) * v, -0.005), 96, 1, "#c4d2ea", None, "metal", closed=True, centre=lambda p: p * 2)
    t.tube(ring(U, 0 * U), 0.0062, SILVER, None, seg=8, mat="metal", closed=True)
    t.tube(ring(U, top(U)), 0.0048, SILVER, None, seg=7, mat="metal", closed=True)
    beads(t, ring(U, 0 * U, 0.0065), 0.0042, 0.0118, PEARL, None, closed=True)
    for i in range(16):
        u = i / 16
        R = face_to(ring(np.array([u]), 0)[0])
        jewel(t, ring(np.array([u]), 0.02, 0.0045)[0], 0.0105, (SAPPHIRE, AQUA)[i % 2], None, R, "round", SILVER, claws=0, seed=i)
        t.ball(ring(np.array([u + 1 / 32]), 0.017, 0.004)[0], 0.0055, PEARL, None, "pearl", seg=8)
    # waves, big in front and small behind, curling away from the front
    x = 0.062
    W = [(0.092, 0.118), (0.086, 0.096), (0.08, 0.08), (0.076, 0.068), (0.072, 0.06), (0.068, 0.056)]
    k = (C / 2 - x - 0.03) / sum(w for w, _ in W)
    curl = np.array([(0, 0), (0.05, 0.38), (0.2, 0.74), (0.46, 0.97), (0.76, 0.94), (0.94, 0.72), (0.86, 0.5), (0.66, 0.47), (0.58, 0.62), (0.7, 0.7)])
    body = np.array([(0.34, 0.0), (0.33, 0.22), (0.4, 0.42), (0.52, 0.3), (0.72, 0.12), (0.98, 0.0)])
    for s in S2:
        x0 = x
        for j, (w, h) in enumerate(W):
            w *= k
            at = lambda q, kk=0.0: P(s * (x0 + q[0] * w), 0.034 + q[1] * h, kk)
            c = spline([(*q, 0) for q in curl], 26)
            m = np.linspace(0, 1, 26)
            t.tube([at(q, 0.002) for q in c], 0.0078 * (1 - 0.55 * m) * (0.7 + 0.3 * h / 0.118), SILVER, None, seg=7, mat="metal")
            t.ball(at(curl[-1], 0.002), 0.0078 * (0.7 + 0.3 * h / 0.118), PEARL, None, "pearl", seg=10)
            t.tube([at(q) for q in spline([(*q, 0) for q in body], 18)], 0.0042, SILVER, None, seg=6, r1=0.0026, mat="metal")
            # sparkling foam on the back of the wave
            t.ball(at((0, 0.0), 0.002), 0.0088, SILVER, None, "metal", seg=8)
            for i in ((5, 8, 11, 14, 17) if j < 3 else (8, 14)):
                q = c[i]
                g = unit(V(q[0] - 0.55, q[1] - 0.5, 0))
                t.gem(at(q + g * 0.075, 0.003), 0.0052 if j < 3 else 0.0042, ICE, None, face_to(P(s * (x0 + q[0] * w), 0)), "round", seed=i + j)
            # a stone in the hollow
            q = at((0.36, 0.52 if j < 2 else 0.5), 0.001)
            jewel(t, q, 0.0165 - 0.0016 * j, (SEA, SAPPHIRE, AQUA)[j % 3], None, face_to(q * V(1, 0, 1)), "drop" if j < 3 else "round", SILVER, claws=0, seed=j)
            x0 += w
    # behind, a small snowflake where the waves meet
    back = P(C / 2, 0.066, 0.003)
    snowflake(t, back, 0.034, None, face_to(back * V(1, 0, 1)), stone=SEA, tips=PEARL, w=0.09)
    # in front: the great snowflake on two arches
    for s in S2:
        t.filigree([P(s * 0.058, 0.036), P(s * 0.064, 0.085), P(s * 0.046, 0.135), P(s * 0.02, 0.16), P(0, 0.2)], 0.0058, SILVER, n=26, ends=False)
        t.filigree([P(s * 0.012, 0.036), P(s * 0.03, 0.05), P(s * 0.044, 0.046), P(s * 0.044, 0.062), P(s * 0.034, 0.06)], 0.0036, SILVER, n=18, seg=5)
    c = P(0, 0.112, 0.008)
    R = face_to(V(0, -0.22, 1))
    snowflake(t, c, 0.07, None, R, tips=PEARL, w=0.075, stone=None)
    for i in range(6):  # a second, smaller star of stones between the arms
        Q = R @ rot(rz=60 * i + 30)
        t.gem(place(c, Q, 0, 0.0345, 0.001), 0.0088, (AQUA, ICE)[i % 2], None, Q, "drop", seed=i)
    jewel(t, place(c, R, 0, 0, 0.008), 0.0215, SAPPHIRE, None, R, "round", SILVER, claws=6, beaded=True, seed=2)
    jewel(t, P(0, 0.207, 0.0), 0.0125, SEA, None, R, "drop", SILVER, claws=0, beaded=False)
    t.ball(P(0, 0.231, 0.0), 0.0095, PEARL, None, "pearl", seg=12)
    t.shape(lambda p: smax(ell((0, 0.01, 0), (0.178, 0.066, 0.178))(p), 0.01 - p[:, 1], 0.01), "#8ccbfa", None, vox=0.012, mat="velvet", near=((0, 0.05, 0), 0.2))
    return t.build()


# ================================================================ LENNA
LH, LH2, LSH = "#d9692c", "#f59a4a", "#ffc98a"


def ringlet(t, line, rad, w, turns, color, bone, phase=0.0, hand=1, tip=LH2):
    """a corkscrew curl round a line"""
    n = fine(int(turns * 14), 20)
    n = max(n, 24)
    C = along(spline(line, 40), np.linspace(0, 1, n))
    k = np.linspace(0, 1, n)
    T = unit(np.gradient(C, axis=0))
    X = unit(np.cross(T, V(0, 0, 1)))
    Y = np.cross(T, X)
    a = phase + hand * k * turns * TAU
    r = rad * np.clip(k * 5, 0.25, 1) * (1 - 0.45 * k ** 2)
    out = X * np.cos(a)[:, None] + Y * np.sin(a)[:, None]
    P = C + out * r[:, None]
    t.lock(P, w, color, bone, out=lambda q: out, tip=tip, shine=LSH, thick=0.36, seg=7)


def hair_lenna(t, b, night=False):
    """parted in the middle, two bunches of ringlets above the ears"""
    cap_light(t, LH, 1.53, 1.2, 1.07, "#7d2f10")
    rnd = np.random.default_rng(8)
    A = V(0.352, 1.385, -0.06)
    for s in S2:
        n = LR[s]
        M = m1(s)
        root = A * M
        b |= {f"hair{n}1": ("head", tuple(root)), f"hair{n}2": (f"hair{n}1", (s * 0.42, 1.12, -0.05))}
        # combed over the head to the bunch: front, side and back
        starts = [(6, 47, 62, 22), (5, 57, 52, 34), (4, 70, 58, 47), (10, 84, 92, 56), (184, 76, 126, 52), (188, 60, 140, 43), (190, 45, 142, 31), (190, 30, 141, 19), (190, 15, 139, 8), (190, 0, 137, -2), (189, -15, 134, -11), (188, -29, 130, -20), (186, -42, 127, -29)]
        for j, (az, el, am, em) in enumerate(starts):
            lift = 1.0 if j > 3 else 0.985
            e = scalp(s * 100, 11 + 2 * math.sin(j), 1.05)
            mid2 = scalp(s * (am * 0.45 + 55 if j > 3 else am * 0.5 + 43), em * 0.6 + 6, 1.055)
            t.lock([scalp(s * az, el, 0.99 + 0.012 * (s > 0) * (j > 3)), scalp(s * (az * 0.55 + am * 0.45), (el * 0.5 + em * 0.5) + (3 if j < 4 else 2), 1.035 * lift), scalp(s * am, em, 1.045 * lift), mid2, e], 0.05 if j < 6 else 0.045, LH if j % 2 else "#c95c22", "head", tip=LH, shine=LSH, thick=0.34)
        for j, (az, w) in enumerate([(88, 0.04), (110, 0.044)]):  # up from the ear and the neck
            t.lock([scalp(s * az, -22 + 6 * j, 1.0), scalp(s * az, -8, 1.04), scalp(s * 99, 8, 1.06)], w, "#c95c22", "head", tip=LH, thick=0.34)
        # the ringlets
        wt = hair_w([f"hair{n}2"], [1.13], first=f"hair{n}1")
        t.ball(root + V(s * 0.03, -0.012, 0), (0.052, 0.05, 0.052), LH, f"hair{n}1", "hair", seg=14)
        for i in range(8):
            a = TAU * i / 7 + 0.3
            inner = i == 7
            d = V(math.cos(a), 0, math.sin(a)) * (0 if inner else 1)
            L = 0.80 + 0.05 * math.sin(i * 2.4) + (0.07 if inner else 0)
            bx = V(s * 0.052, 0, 0)
            line = [root + bx * 0.7 + d * 0.016 + V(0, 0.012, 0), root + bx * 1.5 + d * 0.048 + V(0, -0.035, 0), root + bx * 1.7 + d * 0.062 + V(0, -0.14, 0), V(root[0] + bx[0] * 1.55 + d[0] * 0.057, 1.05, root[2] + d[2] * 0.06),
                    V(root[0] + bx[0] * 1.25 + d[0] * 0.044, L + 0.03, root[2] + d[2] * 0.05)]
            ringlet(t, line, 0.029, 0.0275, 4.2 + 0.5 * math.sin(i), (LH, "#e27a37", "#c95c22")[i % 3], wt, phase=i * 1.9, hand=s)
        # small curls: at the temple and a curly fringe
        ringlet(t, [scalp(s * 60, 26, 1.03), V(s * 0.325, 1.31, 0.135), V(s * 0.338, 1.2, 0.128), V(s * 0.325, 1.1, 0.125)], 0.013, 0.0135, 3.2, "#e27a37", "head", phase=1, hand=s)
        for j, (a0, e0, a1, e1, w) in enumerate([(3, 55, 21, 27, 0.032), (5, 60, 36, 26, 0.034), (3, 52, 9, 30, 0.024)]):
            t.lock([scalp(s * a0, e0, 1.01), scalp(s * (a0 * 0.6 + a1 * 0.4), (e0 + e1) / 2 + 5, 1.09), scalp(s * a1, e1 + 2, 1.115), scalp(s * (a1 + 9), e1 - 3, 1.085), scalp(s * (a1 + 17), e1 - 1, 1.075), scalp(s * (a1 + 21), e1 + 5, 1.085)], w, ("#e27a37", LH, "#c95c22")[j], "head", tip=LH2, shine=LSH, thick=0.36)
        # the bobble
        X = unit(V(s, -0.25, 0))
        q = root + X * 0.004
        Y = unit(np.cross(X, V(0, 0, 1)))
        a = np.arange(28) / 28 * TAU
        t.tube(q + (V(0, 0, 1) * np.cos(a)[:, None] + Y * np.sin(a)[:, None]) * 0.044 + X * 0.012, 0.013, ROSY, f"hair{n}1", seg=8, mat="satin", closed=True)
        if night:
            continue
        beads(t, q + (V(0, 0, 1) * np.cos(a)[:, None] + Y * np.sin(a)[:, None]) * 0.054 + X * 0.018, 0.006, 0.0165, PEARL, f"hair{n}1", closed=True, seg=6)
        c = root + V(s * 0.042, 0.052, 0.052)
        R = face_to(V(s * 0.45, 0.35, 1))
        t.bow(c, 0.1, BLOSSOM, f"hair{n}1", R, tails=1.35, edge="#ffe3f0", droop=0.1)
        daisy(t, c + R @ V(0, 0, 0.018), 0.03, f"hair{n}1", R)
        c = root + V(s * 0.04, 0.045, -0.055)
        t.rose(c, 0.03, ROSY, f"hair{n}1", face_to(V(s * 0.5, 0.3, -1)), tip="#ffc4dd", leaves=MOSS)
        # a chain of little flowers combed in towards the back of the head
        for k, (az, el, col) in enumerate([(118, 33, WHITE), (134, 27, BLOSSOM), (149, 21, WHITE), (164, 15, BUTTER)]):
            q = scalp(s * az, el, 1.09)
            daisy(t, q, 0.02, "head", face_to(q - HEAD), color=col, mid=BUTTER if col != BUTTER else WHITE, n=7)
        c = V(s * 0.318, 1.19, -0.008)  # earrings: a daisy with an emerald
        daisy(t, c + V(0, 0.014, 0), 0.0165, "head", face_to(V(s * 0.8, 0, 1)), mat="gloss")
        jewel(t, c + V(s * 0.003, -0.018, 0), 0.013, EMERALD, "head", face_to(V(s * 0.8, 0, 1)), "drop", claws=0)
    if not night:
        q = scalp(180, 11, 1.1)
        butterfly(t, q, 0.05, "head", face_to(V(0, 0.1, -1)))


L_SKIRT = [(0.668, 0.092), (0.655, 0.125), (0.605, 0.205), (0.52, 0.285), (0.43, 0.35), (0.34, 0.395), (0.265, 0.415)]
L_NECK = lambda u: 0.862 - 0.012 * np.exp(-((np.minimum(u, 1 - u)) / 0.04) ** 2) + 0.016 * np.exp(-((np.minimum(u, 1 - u) - 0.1) / 0.06) ** 2) + 0.028 * step(0.3, 0.5, np.minimum(u, 1 - u))


def petal_f(S, uc, W, v0, v1, lift, cup=0.012, flare=0.03, point=0.62):
    """a petal lying on the skirt S round the direction uc; fn(u, v) and its width"""
    half = lambda v: W * (0.72 + 0.4 * np.sin(np.clip(v, 0, 1) * 2.1)) * np.clip(1 - np.clip(v, 0, 1) ** 3.2, 0, 1) ** point
    def fn(u, v):
        x = u * 2 - 1
        v = v * 0.985
        l = lift + cup * (1 - x * x) * np.sin(np.clip(v, 0, 1) * 2.4) + flare * np.clip(v, 0, 1) ** 5 - 0.007 * np.exp(-(x / 0.1) ** 2) * (1 - v)
        return S.at(uc + x * half(v), v0 + (v1 - v0) * v, l)
    return fn


def petal(t, S, uc, W, v0, v1, lift, color, tip, vein=True, rim=GOLD, nu=12, nv=14, rim0=0.3, **kw):
    fn = petal_f(S, uc, W, v0, v1, lift, **kw)
    def col(u, v, p):
        x = np.abs(u * 2 - 1)
        side = 0.5 + 0.5 * np.cos((x * 1.6 - v * 6.5) * TAU * 0.9)  # side veins, slanting
        return mix(color, tip, step(0.25, 1.0, v)) * (0.7 + 0.2 * side + 0.1 * x)[:, None]
    t.grid(fn, nu, nv, col, skirt_w, "satin", centre=lambda p: p * V(0, 1, 0))
    v = np.linspace(rim0, 1, 20)
    if rim:
        E = np.concatenate([fn(np.zeros(20), v), fn(np.ones(20), v)[::-1][1:]])
        t.tube(E, 0.0032, rim, skirt_w, seg=5, mat="metal")
    if vein:
        v = np.linspace(0.05, 0.93, 14)
        t.tube(fn(np.full(14, 0.5), v) + unit(fn(np.full(14, 0.5), v) * V(1, 0, 1)) * 0.0025, 0.0026, GOLD, skirt_w, seg=5, r1=0.0012, mat="metal")
    return fn


def sew(fn, u, v, lift=0.004):
    e = 0.01
    A = lambda a, b: fn(np.array([a], dtype=F), np.array([b], dtype=F))[0]
    q = A(u, v)
    n = unit(np.cross(A(u + e, v) - A(u - e, v), A(u, v + e) - A(u, v - e)))
    n = n if n @ (q * V(1, 0, 1)) > 0 else -n
    return q + n * lift, face_to(n)


def dress_lenna(t, b):
    S = Skirt(L_SKIRT, folds=16, amp=0.01)
    # white and pale green underskirt with tulle; daisies all round the hem
    t.ruffle(S.path(0.84, -0.018), lambda p: p * V(1, 0, 1) * 0.8 + V(0, -1, 0), 0.085, "#f4fff0", skirt_w, waves=48, amp=0.012, mat="tulle", nv=2, per=4)
    S.cloth(t, "#f2ffef", tip=WHITE, v0=0.3, nv=8, deep=0.72)
    S.cloth(t, "#a8dca4", v0=0.35, lift=-0.007, nv=3)
    t.ruffle(S.path(0.70, 0.016), lambda p: p * V(1, 0, 1) * 1.05 + V(0, -1, 0), 0.10, MINT, skirt_w, waves=36, amp=0.008, mat="tulle", nv=3, per=5, tip=LEAF)
    t.lace(S.path(0.975, 0.0045, 240), lambda p: p * V(1, 0, 1) * 0.6 + V(0, -1, 0), 0.036, WHITE, skirt_w, repeat=72)
    vine = lambda u: 0.935 + 0.02 * np.sin(u * TAU * 20)
    t.tube(S.path(vine, 0.006, 240), 0.0034, GOLD, skirt_w, seg=5, mat="metal", closed=True)
    for i in range(40):
        u = (i + 0.5) / 40
        q, R = S.spot(u, 0.935, 0.006)
        if i % 2:
            daisy(t, q, 0.0175, skirt_w, R, color=(WHITE, "#ffc7de", "#fff0a0")[(i // 2) % 3] if i % 4 == 3 else WHITE, n=7)
        else:
            t.puffy("leaf", q, 0.013, MOSS, skirt_w, R @ rot(rz=(-60 if i % 4 else 60)), 0.24, "satin", n=8)
    # petals: eight long green leaves, eight lighter ones between, a small collar of white and pink petals on top
    P1 = Skirt([(y, r + 0.013) for y, r in L_SKIRT], folds=1, amp=0.0)
    n = 8
    lower = [petal(t, P1, (i + 0.5) / n, 0.078, 0.02, 0.90, 0.002 + 0.008 * (i % 2), "#4fb45a", "#93e48f", flare=0.045) for i in range(n)]
    upper = [petal(t, P1, i / n, 0.074, 0.0, 0.74, 0.018 + 0.008 * (i % 2), "#84d986", "#d6f8cf", flare=0.045) for i in range(n)]
    small = [petal(t, P1, (i + 0.5) / 10, 0.06, 0.0, 0.40, 0.034 + 0.007 * (i % 2), "#ff9cc6" if i % 2 else WHITE, "#fff0f6" if i % 2 else "#ffd3e5", flare=0.03, nu=10, nv=9, vein=False) for i in range(10)]
    for i, fn in enumerate(lower):
        q, R = sew(fn, 0.5, 0.985, 0.002)
        t.ball(q + V(0, -0.009, 0), 0.0085, PEARL, skirt_w, "pearl", seg=8)  # dew on the tips
        if i in (0, 3, 6):
            q, R = sew(fn, 0.6, 0.84, 0.006); ladybird(t, q, 0.018, skirt_w, R @ rot(rz=-35 + 20 * i))
        elif i in (1, 4, 7):
            q, R = sew(fn, 0.42, 0.83, 0.01); butterfly(t, q, 0.033, skirt_w, R @ rot(rz=20 - 9 * i), color=("#ffd24a", "#b9a2ff", BLOSSOM)[i % 3], tip=WHITE)
        else:
            for u, v, r in ((0.4, 0.84, 0.02), (0.62, 0.80, 0.015)):
                q, R = sew(fn, u, v); daisy(t, q, r, skirt_w, R, n=7)
    for i, fn in enumerate(upper):
        q, R = sew(fn, 0.5, 0.985, 0.002)
        jewel(t, q + V(0, -0.008, 0), 0.0095, EMERALD, skirt_w, R, "drop", claws=0)
        # embroidery: a gold tendril with leaves and a flower on both halves
        for s in S2:
            path = np.array([sew(fn, 0.5 + s * x, v, 0.004)[0] for x, v in ((0.03, 0.9), (0.13, 0.82), (0.24, 0.73), (0.2, 0.62), (0.1, 0.62), (0.12, 0.69))])
            t.filigree(path, 0.0021, GOLD, skirt_w, n=20, seg=4)
            q, R = sew(fn, 0.5 + s * 0.22, 0.815, 0.003)
            t.puffy("leaf", q, 0.011, GOLD, skirt_w, R @ rot(rz=-s * 40), 0.25, "metal", n=8)
        if i % 2 == 0 and i:
            q, R = sew(fn, 0.5, 0.80, 0.006); daisy(t, q, 0.021, skirt_w, R)
        elif i:
            q, R = sew(fn, 0.5, 0.80, 0.004); t.rose(q, 0.018, ROSY, skirt_w, R, tip="#ffc4dd")
        else:
            q, R = sew(fn, 0.5, 0.80, 0.008); butterfly(t, q, 0.036, skirt_w, R, color="#ff86ba", tip="#fff0c0")
    for i, fn in enumerate(small):
        q, R = sew(fn, 0.5, 0.95, 0.003)
        t.ball(q, 0.0062, GOLD, skirt_w, "metal", seg=6)
        for k in (0.62, 0.76):
            q, R = sew(fn, 0.5, k, 0.002); t.ball(q, 0.0042 if k < 0.7 else 0.0052, PEARL, skirt_w, "pearl", seg=6)
    # ---- bodice: green, laced up with a vine on a white panel; roses and daisies along the neckline
    bodice(t, "#66c46d", L_NECK, vox=0.0105, paint=[(LEAF, lambda p: step(0.74, 0.86, p[:, 1]) * 0.8), ("#fffdf4", lambda p: step(0.052, 0.046, np.abs(p[:, 0]) - 0.12 * (p[:, 1] - 0.74)) * (p[:, 2] > 0))])
    for s in S2:
        E = np.array([on_body(s * 0.0001 % 1, y, 0.012, None)[0] for y in np.linspace(0.67, 0.85, 12)])
        E = []
        for y in np.linspace(0.668, 0.868, 12):
            q = V(s * (0.05 + 0.12 * (y - 0.74)), y, 0.3)
            for _ in range(50):
                q = q - V(0, 0, 1) * (torso_d(q[None], False)[0] - 0.012) * 0.8
            E.append(q)
        t.tube(E, 0.004, GOLD, torso_w, seg=6, mat="metal")
        for i, q in enumerate(E[1:-1:2]):
            t.puffy("leaf", q + V(s * 0.012, 0.004, -0.001), 0.0135, FOREST, torso_w, face_to(V(s * 0.6, 0, 1)) @ rot(rz=-s * 50), 0.25, "satin", n=8)
    front = lambda x, y, k=0.013: (lambda q: q)(np.array(onto(lambda p: torso_d(p, False) - k, x, y)[0]))
    stem = [front(0.014 * math.sin((y - 0.68) * 62), y) for y in np.linspace(0.70, 0.83, 16)]
    t.tube(stem, 0.0026, FOREST, torso_w, seg=5, mat="gloss")
    for i, y in enumerate(np.linspace(0.712, 0.815, 6)):
        s = 1 if i % 2 else -1
        q = front(s * 0.022, y, 0.0125)
        t.puffy("leaf", q, 0.0105, MOSS, torso_w, rot(rz=-s * 55), 0.25, "satin", n=8)
        q = front(-s * 0.021, y + 0.004, 0.0125)
        daisy(t, q, 0.0105, torso_w, None, color=(BLOSSOM, WHITE, "#ffe27a")[i % 3], mid=BUTTER if i % 3 != 2 else ROSY, n=6)
    N = around(L_NECK, 0.013, 120)
    t.tube(N, 0.0052, FOREST, "chest", seg=6, mat="satin", closed=True)
    for i in range(22):
        q = N[int(i / 22 * 120)]
        R = face_to(unit(q * V(1, 0, 1) * 6 + V(0, 0.45, 0)))
        q = q + R[:, 2] * 0.004
        if i == 0:
            t.rose(q, 0.026, ROSY, "chest", R, tip="#ffd0e3", leaves=MOSS)
        elif i % 2:
            daisy(t, q, 0.0145, "chest", R, n=7)
        elif i not in (2, 20) or True:
            t.rose(q, 0.0135, BLOSSOM if i % 4 else BUTTER, "chest", R, tip="#ffe3f0" if i % 4 else "#fff3b0")
    # sleeves: a tulle puff under a fan of leaves
    for s in S2:
        nm = "arm" + LR[s]
        M = m1(s)
        c = puff_sleeve(t, s, "#eafbe6", r=0.08, L=0.10, tip=WHITE, folds=8)
        beads(t, c, 0.0055, 0.0125, PEARL, nm, closed=True, seg=6)
        t.lace(c, lambda p, s=s: (p - p.mean(0)) * 9 + ARM * m1(s), 0.022, WHITE, nm, repeat=14)
        X, Z = V(0, 0, 1), np.cross(ARM, V(0, 0, 1))
        Z = Z if Z[1] > 0 else -Z
        for j, a in enumerate((-100, -50, 0, 50, 100)):
            ar = math.radians(a)
            def fn(u, v, ar=ar, j=j):
                x = u * 2 - 1
                th = ar + x * 0.55 * np.clip(1 - np.clip(v, 0, 1) ** 2.6, 0, 1) ** 0.65 * (0.75 + 0.3 * np.sin(v * 2.6))
                r = 0.045 + 0.047 * np.sin(np.clip(v * 0.9 + 0.12, 0, 1) * 2.5) + 0.02 * np.clip(v, 0, 1) ** 5 + 0.004 * (j % 2) + 0.003 * (1 - x * x)
                return ((SH + V(0, 0.005, 0) + ARM * (-0.02 + 0.112 * v)[:, None] + (X * np.sin(th)[:, None] + Z * np.cos(th)[:, None]) * r[:, None]) * M).astype(F)
            t.grid(fn, 10, 10, lambda u, v, p, j=j: mix((MOSS, LEAF)[j % 2], "#c9f5c0", step(0.3, 1, v)) * (0.86 + 0.14 * np.abs(u * 2 - 1))[:, None], sleeve_w(s), "satin", centre=(SH + ARM * 0.04) * M)
            v = np.linspace(0.02, 1, 12)
            t.tube(np.concatenate([fn(np.zeros(12), v), fn(np.ones(12), v)[::-1][1:]]), 0.0026, GOLD, sleeve_w(s), seg=5, mat="metal")
            t.tube(fn(np.full(8, 0.5), np.linspace(0.1, 0.9, 8)) * 1.0 + (Z * math.cos(ar) + X * math.sin(ar)) * M * 0.002, 0.002, GOLD, sleeve_w(s), seg=4, r1=0.001, mat="metal")
            t.ball(fn(np.array([0.5]), np.array([1.0]))[0], 0.0055, PEARL, nm, "pearl", seg=6)
        q = (SH + V(-0.004, 0.05, 0.034)) * M
        t.rose(q, 0.024, ROSY, sleeve_w(s), face_to(V(s * 0.35, 0.8, 0.6)), tip="#ffd0e3", leaves=MOSS)
        # bracelet: a vine with little flowers
        r = arm_ring(s, 0.95, 0.0355)
        t.tube(r, 0.0032, GOLD, "fore" + LR[s], seg=6, mat="metal", closed=True)
        for i in range(8):
            q = arm_ring(s, 0.95, 0.0385, 8)[i]
            R = face_to(q - arm_ring(s, 0.95, 0.0385, 8).mean(0))
            daisy(t, q, 0.0105, "fore" + LR[s], R, n=6) if i % 2 else t.puffy("leaf", q, 0.010, MOSS, "fore" + LR[s], R @ rot(rz=60), 0.25, "satin", n=8)
    # the back: pearl buttons between two climbing vines
    behind = lambda x, y, k=0.0125: np.array(onto(lambda p: torso_d(p, False) - k, x, y, back=True)[0])
    for y in np.linspace(0.705, 0.865, 7):
        t.ball(behind(0, y), 0.0065, PEARL, torso_w, "pearl", seg=8)
    for s in S2:
        ys = np.linspace(0.70, 0.87, 16)
        t.tube([behind(s * (0.045 + 0.012 * math.sin(y * 70)), y) for y in ys], 0.0028, GOLD, torso_w, seg=5, mat="metal")
        for i, y in enumerate(ys[1:-1:2]):
            x = s * (0.045 + 0.012 * math.sin(y * 70) + 0.013 * (1 if i % 2 else -1))
            if i % 3 == 1:
                daisy(t, behind(x, y), 0.012, torso_w, face_to(V(x * 4, 0, -1)), color=WHITE if i % 2 else BLOSSOM, n=6)
            else:
                t.puffy("leaf", behind(x, y), 0.0125, FOREST, torso_w, face_to(V(x * 4, 0, -1)) @ rot(rz=(40 if (i % 2) == (s > 0) else -40)), 0.25, "satin", n=8)
    # sash with a flower in front
    z = belt(t, 0.672, 0.036, "#ff8fbe")
    for y in (0.654, 0.691):
        w0 = around(0.672, 0.0165, 72)
        t.tube(w0 * V(1, 0, 1) + V(0, y, 0), 0.0032, GOLD, torso_w, seg=5, mat="metal", closed=True)
    R = face_to(V(0, 0.15, 1))
    for a in (62, 118, -62, -118):
        leaf(t, V(0, 0.677, z + 0.012), 0.05, MOSS, "hips", R @ rot(rz=a), rim=GOLD)
    big_flower(t, V(0, 0.677, z + 0.022), 0.036, WHITE, "#ffb3d2", "hips", R, stone=EMERALD)
    # ---- behind: a big double bow like a butterfly, its tails strewn with flowers
    R = face_to(V(0, 0.25, -1))
    c = V(0, 0.68, -0.135)
    t.bow(c, 0.155, "#ff8fbe", "hips", R, tails=0, edge="#ffd3e5", droop=-0.16)
    t.bow(c + V(0, -0.024, -0.016), 0.125, LEAF, "hips", R, tails=0, edge="#e4fbdc", droop=0.42)
    over = Skirt([(0.672, 0.115), (0.655, 0.158), (0.605, 0.262), (0.52, 0.352), (0.43, 0.415), (0.35, 0.462)], folds=1, amp=0.0)
    skirt_tails(t, over, LEAF, "#e4fbdc", 0.02, 0.062, 0.95)
    for s_, v, k in ((1, 0.55, 0), (-1, 0.42, 1), (1, 0.8, 2), (-1, 0.7, 0)):
        q, Q = over.spot(0.5 + s_ * (0.02 + 0.05 * v), v, 0.008)
        daisy(t, q, 0.017, skirt_w, Q, color=(WHITE, "#ffc7de", "#fff0a0")[k], n=7)
    c = c + R @ V(0, -0.004, 0.036)
    for a in (75, 180, 285):
        leaf(t, c, 0.05, MOSS, "hips", R @ rot(rz=a), rim=GOLD)
    t.rose(c, 0.036, ROSY, "hips", R, tip="#ffd0e3")
    # choker with an emerald drop
    P = around(lambda u: 0.992 - 0.006 * np.cos(u * TAU), 0.0035, 48, lambda p: torso_d(p, False))
    ribbon(t, P, grad(lambda p: torso_d(p, False), P) * V(1, 0, 1), 0.007, "#ff8fbe", "chest", closed=True)
    q, R = P[0], face_to(V(0, 0.25, 1))
    daisy(t, q + V(0, 0, 0.005), 0.019, "chest", R)
    jewel(t, q + V(0, -0.027, 0.006), 0.012, EMERALD, "chest", R, "drop", claws=0)


def shoes_lenna(t, b, tone="#ffd9c2"):
    """ballerinas with ribbons crossed round the ankle"""
    h = 0.008
    for s in S2:
        n = "foot" + LR[s]
        bare_foot(t, s, tone, h)
        rim, f = shoe(t, s, FOREST, sole="#ffe6a8", heel=h, open_front=0.075, mat="satin", paint=[("#7fd483", lambda p: step(0.05, 0.15, p[:, 2]) * 0.7)])
        rim = rim_out(rim, s)
        t.tube(rim, 0.0055, "#ffb3d2", n, seg=7, mat="satin", closed=True)
        beads(t, rim + V(0, 0.005, 0), 0.0034, 0.0115, GOLD, n, "metal", closed=True)
        c, nn = drop_to(f, s * 0.087, 0.11)
        R = face_to(unit(nn + V(0, 0.1, 0.3)), (0, 0.5, -1))
        for a in (60, 180, 300):
            leaf(t, c + nn * 0.002, 0.044, "#8ee08e", n, R @ rot(rz=a), rim=GOLD)
        t.rose(c + nn * 0.004, 0.027, ROSY, n, R, tip="#ffd0e3")
        L = toe_line(f, s, 0.034, -2.3, 2.3, 41)
        t.tube([q + V(0, 0.004 * math.sin(i * 0.95), 0) for i, (q, _) in enumerate(L)], 0.0024, GOLD, n, seg=5, mat="metal")
        for i in range(3, 40, 5):
            daisy(t, L[i][0] + L[i][1][:, 2] * 0.001, 0.0095, n, L[i][1], n=6)
        # ribbons: from both sides of the shoe, crossing in front and behind, tied at the back
        def round_leg(a, y, k=0.0):
            r = 0.0445 + 0.014 * max(0, (y - 0.12)) / 0.22 + 0.006 * float(step(0.13, 0.08, y)) + k
            return V(s * 0.08 + math.sin(a) * r, y, math.cos(a) * r + 0.002)
        for d in S2:
            k = np.linspace(0, 1, 44)
            ang = d * (1.75 - k * 5.83)
            Q = np.array([round_leg(a, 0.105 + 0.085 * kk, 0.0015 * (d > 0)) for a, kk in zip(ang, k)])
            ribbon(t, Q, np.stack([np.sin(ang), 0 * ang, np.cos(ang)], 1), 0.0062, "#ff8fbe", foot_w(s), edge="#ffd3e5")
        a = np.linspace(0, TAU, 32, endpoint=False)
        ribbon(t, np.array([round_leg(x, 0.19) for x in a]), np.stack([np.sin(a), 0 * a, np.cos(a)], 1), 0.0062, "#ff8fbe", "shin" + LR[s], edge="#ffd3e5", closed=True)
        t.bow(round_leg(s * 0.9, 0.19, 0.004), 0.036, "#ff8fbe", "shin" + LR[s], face_to(V(s * 0.8, 0, 0.62)), tails=1.4, edge="#ffd3e5", knot=GOLD)


def crown_lenna():
    """a wreath of gold twigs and leaves with enamel flowers, emeralds and berries"""
    t = Toy("crownLenna")
    r0 = 0.186
    P = band_map(r0, 0.24)
    C = TAU * r0
    U = np.arange(108) / 108
    for j, (col, r) in enumerate((("#e0a02c", 0.0075), (GOLD, 0.0068), ("#ffd976", 0.0055))):  # three twigs wound round each other
        a = U * TAU * 9 + j * TAU / 3
        t.tube(np.array([P(u * C, 0.017 + 0.0135 * math.sin(x), 0.0075 * math.cos(x)) for u, x in zip(U, a)]), r * (1 + 0.12 * np.sin(U * TAU * 40)), col, None, seg=6, mat="metal", closed=True)
    twist = lambda x, y, k, tilt, lean=0: face_to(P(x, 0) * V(1, 0, 1) + V(0, lean, 0)) @ rot(rz=tilt)
    # leaves: gold-rimmed green enamel, leaning both ways; low ones hang over the twigs
    for i in range(18):
        x = (i + 0.5) / 18 * C
        s = 1 if i % 2 else -1
        leaf(t, P(x, 0.022, 0.009), 0.044, (MOSS, "#8be08a", FOREST)[i % 3], None, twist(x, 0, 0, s * 68 + (0 if i % 4 < 2 else 25)), rim=GOLD, mat="gloss", vein=None)
    # tall leaf points, highest in front
    n = 9
    for i in range(n):
        d = min(i, n - i)
        x = (i / n if i <= n // 2 else i / n - 1) * C
        h = (0.185, 0.142, 0.118, 0.105, 0.1)[d]
        s = 0 if i == 0 else (1 if x > 0 else -1)
        for k in S2:  # two stems that meet, with a curling tendril
            t.filigree([P(x + k * 0.05, 0.02, 0.004), P(x + k * 0.043, 0.02 + h * 0.32), P(x + k * 0.016, h * 0.66), P(x, h)], 0.0048, GOLD, n=13, ends=False)
            t.filigree([P(x + k * 0.043, 0.02 + h * 0.3), P(x + k * 0.058, 0.03 + h * 0.42), P(x + k * 0.066, 0.03 + h * 0.3), P(x + k * 0.057, 0.022 + h * 0.27)], 0.0028, "#ffd976", n=11, seg=4, ends=False)
            leaf(t, P(x + k * 0.026, h * 0.52, 0.003), h * 0.3, GOLD, None, twist(x, 0, 0, -k * 38), mat="metal", vein=None)
        leaf(t, P(x, h * 0.93), 0.034 if i else 0.04, "#7be07d", None, twist(x, 0, 0, 0), rim=GOLD, mat="gloss")
        t.ball(P(x, h * 0.93 + (0.038 if i else 0.044)), 0.0068 if i else 0.0085, PEARL, None, "pearl", seg=10)
        q, R = P(x, h * 0.42 if i else h * 0.46, 0.012), twist(x, 0, 0, 0, -0.15)
        if i == 0:
            big_flower(t, q, 0.05, "#ff7fb4", "#ffd6e6", None, R, stone=EMERALD, cup=0.3)
            jewel(t, P(0, 0.152, 0.004), 0.0145, EMERALD, None, R, "drop", claws=0, beaded=True)
        elif d in (1, 3):
            big_flower(t, q, 0.034, WHITE, "#fff0c0", None, R, n=6, stone=BUTTER, cup=0.25)
            jewel(t, P(x, h * 0.8, 0.003), 0.0095, EMERALD, None, R, "round", claws=0)
        else:
            big_flower(t, q, 0.034, "#c9a4ff" if d == 2 else "#ff9cc6", "#f1e6ff" if d == 2 else "#ffe3f0", None, R, stone=EMERALD, cup=0.3)
            jewel(t, P(x, h * 0.82, 0.003), 0.0095, "#ff5c9a", None, R, "round", claws=0)
        # berries between the points
        xb = x + C / n / 2
        for a, (dx, y, r) in enumerate(((-0.0115, 0.046, 0.0098), (0.0115, 0.049, 0.0098), (0.0, 0.066, 0.0098))):
            t.ball(P(xb + dx, y, 0.007), r, ("#ff3f63", "#ff6f86", "#f02a50")[a], None, "gloss", seg=8)
            t.ball(P(xb + dx, y + r * 0.35, 0.007 + r * 0.8), r * 0.22, WHITE, None, "glow", seg=5)
        t.tube([P(xb, 0.03), P(xb, 0.062)], 0.003, GOLD, None, seg=5, mat="metal")
    # low, on the twigs: emeralds and pearls in turn
    for i in range(18):
        x = i / 18 * C
        q = P(x, 0.016, 0.016)
        if i % 2 == 0:
            jewel(t, q, 0.0105, EMERALD if i % 4 == 0 else "#8df0b0", None, twist(x, 0, 0, 0), "round", claws=0, beaded=i == 0, seed=i)
        else:
            t.ball(q, 0.0068, PEARL, None, "pearl", seg=8)
    butterfly(t, P(0.05, 0.127, 0.014), 0.036, None, twist(0.05, 0, 0, -18, 0.2), color="#7cc8ff", tip="#fff3b0")
    ladybird(t, P(-0.037, 0.113, 0.009), 0.0125, None, twist(-0.037, 0, 0, 38))
    t.shape(lambda p: smax(ell((0, 0.01, 0), (0.176, 0.064, 0.176))(p), 0.01 - p[:, 1], 0.01), "#7ccf7d", None, vox=0.012, mat="velvet", near=((0, 0.05, 0), 0.2))
    return t.build()


# ================================================================ wands
def wand_mia():
    t = Toy("wandMia")
    t.tube([(0, y, 0) for y in np.linspace(-0.1, 0.34, 8)], 0.0125, "#bfe7ff", None, seg=10, mat="gloss")
    for o in (0, math.pi):
        a = np.linspace(0, 4 * TAU, 64)
        t.tube(np.stack([np.cos(a + o) * 0.0138, -0.07 + a / a[-1] * 0.36, np.sin(a + o) * 0.0138], 1), 0.003 if o else 0.0038, SILVER, None, seg=5, mat="metal")
    jewel(t, (0, -0.112, 0), 0.001, SEA) if False else t.ball((0, -0.108, 0), 0.021, SEA, None, "gloss", seg=12)
    t.tube(np.array([(math.sin(a) * 0.017, -0.094, math.cos(a) * 0.017) for a in np.arange(20) / 20 * TAU]), 0.0045, SILVER, None, seg=6, mat="metal", closed=True)
    c = V(0, 0.435, 0)
    snowflake(t, c, 0.108, None, None, w=0.075, tips=PEARL)
    for k in S2:
        R = rot(ry=0 if k > 0 else 180)
        for i in range(6):
            Q = R @ rot(rz=60 * i + 30)
            jewel(t, place(c, Q, 0, 0.046, 0.001), 0.013, (AQUA, "#a9d8ff")[i % 2], None, Q, "drop", SILVER, claws=0, seed=i)
            Q = R @ rot(rz=60 * i)
            t.gem(place(c, Q, 0, 0.071, 0.006), 0.0068, ICE, None, Q, "round", seed=i)
        t.puffy(petals(6, 0.72, 1.0, 4), place(c, R, 0, 0, 0.003), 0.038, "#dff4ff", None, R, 0.24, "glitter")
        jewel(t, place(c, R, 0, 0, 0.012), 0.024, SAPPHIRE, None, R, "round", SILVER, claws=6, beaded=True)
    shell(t, (0, 0.312, 0.014), 0.036, "#a9dcff", None)
    t.bow((0, 0.305, 0.006), 0.066, SKY, None, tails=2.0, edge=WHITE)
    for s in S2:  # two strings of pearls
        beads(t, spline([(s * 0.012, 0.3, 0.018), (s * 0.034, 0.24, 0.026), (s * 0.04, 0.17, 0.02)], 14), 0.0052, 0.0118, PEARL, seg=6)
        jewel(t, (s * 0.04, 0.152, 0.02), 0.0115, SEA, None, None, "drop", SILVER, claws=0)
    return t.build()


def wand_lenna():
    t = Toy("wandLenna")
    t.tube([(0.004 * math.sin(y * 22), y, 0.003 * math.cos(y * 17)) for y in np.linspace(-0.1, 0.38, 18)], 0.0125, MOSS, None, seg=10, mat="gloss")
    a = np.linspace(0, 4.5 * TAU, 70)
    H_ = np.stack([np.cos(a) * 0.0155, -0.085 + a / a[-1] * 0.4, np.sin(a) * 0.0155], 1)
    t.tube(H_, 0.0036, GOLD, None, seg=5, mat="metal")
    for i in range(6, 70, 9):
        q = H_[i]
        R = face_to(q * V(1, 0, 1))
        leaf(t, q, 0.027, LEAF, None, R @ rot(rz=50 if i % 2 else -50) @ rot(rx=25), mat="gloss")
    t.ball((0, -0.107, 0), (0.02, 0.022, 0.02), ROSY, None, "gloss", seg=12)
    for i in range(5):
        leaf(t, (0, -0.088, 0), 0.034, FOREST, None, rot(ry=72 * i) @ rot(rx=150), mat="gloss", vein=None)
    c = V(0, 0.44, 0)
    for k in S2:
        R = rot(ry=0 if k > 0 else 180)
        for i in range(8):
            Q = R @ rot(rz=45 * i + 22.5)
            leaf(t, place(c, Q, 0, 0.03, -0.002), 0.082, LEAF, None, Q, rim=GOLD, mat="gloss", vein=None, thick=0.08)
        big_flower(t, place(c, R, 0, 0, 0.004), 0.094, "#ff7fb4", "#ffd6e6", None, R, n=8, stone=None, cup=0.16)
        big_flower(t, place(c, R, 0, 0, 0.013), 0.056, WHITE, "#fff0b8", None, R @ rot(rz=36), n=5, stone=None, cup=0.35)
        jewel(t, place(c, R, 0, 0, 0.022), 0.02, EMERALD, None, R, "round", claws=5, beaded=True)
    t.bow((0, 0.32, 0.014), 0.062, BLOSSOM, None, tails=2.0, edge="#ffe3f0")
    daisy(t, (0, 0.32, 0.024), 0.021)
    butterfly(t, (0.075, 0.50, 0.032), 0.034, None, rot(rz=-25), color="#ffd24a", tip=WHITE)
    ladybird(t, (-0.004, 0.2, 0.0135), 0.0105)
    return t.build()


def mia():
    return girl("mia", hair=hair_mia, dress=dress_mia, shoes=shoes_mia, iris="#2f7fd6", brow="#c79a45")


def lenna():
    return girl("lenna", hair=hair_lenna, dress=dress_lenna, shoes=shoes_lenna, iris="#2f9a4c", brow="#a84e1f", freckles=True)


CAST = {"mia": mia, "lenna": lenna}
CROWNS = {"mia": crown_mia, "lenna": crown_lenna}
PROPS = {"wandMia": wand_mia, "wandLenna": wand_lenna}
