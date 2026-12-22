"""Outdoors: the pink castle, the playground slide, the bouncy castle, the plum tree, the cottages, and everything that grows in a
princess's garden. Every prop stands on y = 0 at the origin. Many copies are placed, so these are mostly light, hand-laid meshes
(lathes, slabs, tiles, leaves in one batch) instead of distance functions."""
from kit import *

GOLD, WHITE, PINK, WALL, VIOLET = "#ffc83d", "#fff8fb", "#ff8fc4", "#ffd1e6", "#b56cff"
GREEN, LIME, DARK = "#5fbf63", "#9fe07c", "#3d9a58"
ROSES = [("#ff5fa5", "#ffa9d0"), ("#ff8cc2", "#ffd6ea"), ("#ffc2dc", "#ffffff"), ("#ff4585", "#ff8dbb")]


# ================================================================ light mesh helpers
def paintp(color, p):
    return color(p) if callable(color) else np.tile(hexc(color), (len(p), 1))


def fade(c0, c1, y0, y1, ax=1):
    """colour from c0 to c1 between two heights"""
    return lambda p: mix(c0, c1, step(y0, y1, p[:, ax]))


def at(q, c, R):
    q = np.atleast_2d(np.asarray(q, dtype=F))
    return (q if R is None else q @ R.T) + V(*c)


def rbox(t, c, half, color, r=0.03, mat="skin", R=None):
    """a box with soft edges in 44 triangles"""
    h, pts, nor, faces = V(*half), [], [], []
    r = min(r, float(h.min()) * 0.95)
    ix = {}
    for sx in S2:
        for sy in S2:
            for sz in S2:
                s = V(sx, sy, sz)
                for a in range(3):
                    q = s * (h - r); q[a] = s[a] * h[a]
                    n = V(0, 0, 0); n[a] = s[a]
                    ix[sx, sy, sz, a] = len(pts); pts.append(q); nor.append(unit(n + 0.12 * s))
    for a in range(3):
        b, c_ = (a + 1) % 3, (a + 2) % 3
        def key(sa, sb, sc, ax):
            k = [0, 0, 0]; k[a], k[b], k[c_] = sa, sb, sc
            return ix[(*k, ax)]
        for s in S2:
            faces.append(tuple(key(s, u, v, a) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))))
            for s2 in S2:
                faces.append((key(-1, s, s2, b), key(1, s, s2, b), key(1, s, s2, c_), key(-1, s, s2, c_)))
    for sx in S2:
        for sy in S2:
            for sz in S2:
                faces.append(tuple(ix[sx, sy, sz, a] for a in range(3)))
    p = at(pts, c, R)
    n = np.array(nor) if R is None else np.array(nor) @ R.T
    return t._put(p, faces, paintp(color, p), None, mat, n)


def bar(t, c, half, color, R=None, mat="skin"):
    """a plain thin bar, 10 triangles (no back), for window crosses"""
    h, pts, nor, faces = V(*half), [], [], []
    for n, u, v in (((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (0, 0, 1), (1, 0, 0)), ((0, -1, 0), (1, 0, 0), (0, 0, 1))):
        b = len(pts)
        for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            pts.append((V(*n) + V(*u) * a + V(*v) * e) * h); nor.append(n)
        faces.append((b, b + 1, b + 2, b + 3))
    p = at(pts, c, R)
    return t._put(p, faces, paintp(color, p), None, mat, np.array(nor, dtype=F) if R is None else np.array(nor, dtype=F) @ R.T)


def lathe(t, prof, color, c=(0, 0, 0), seg=24, mat="skin", R=None, wob=None):
    """turned shape: prof = [(radius, y), ...] from the bottom up the outside; None between points = a sharp edge there.
    wob: f(angle, y) -> factor of the radius"""
    runs, cur = [], []
    for q in list(prof) + [None]:
        if q is None:
            if len(cur) > 1:
                runs.append(np.array(cur, dtype=F))
            cur = [cur[-1]] if cur else []
        else:
            cur.append(q)
    a = np.arange(seg) / seg * TAU + TAU / seg / 2
    for P in runs:
        g = np.gradient(P, axis=0)
        n2 = unit(np.stack([g[:, 1], -g[:, 0]], 1))
        rr = np.repeat(P[:, 0][:, None], seg, 1)
        if wob:
            rr = rr * wob(a[None, :], P[:, 1][:, None])
        q = np.stack([np.cos(a) * rr, np.repeat(P[:, 1][:, None], seg, 1), np.sin(a) * rr], -1).reshape(-1, 3)
        n = np.stack([np.cos(a) * n2[:, :1], np.repeat(n2[:, 1:], seg, 1), np.sin(a) * n2[:, :1]], -1).reshape(-1, 3)
        faces = []
        for i in range(len(P) - 1):
            for j in range(seg):
                k = (j + 1) % seg
                A, B, C, D = i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j
                faces.append((A, B, C) if P[i + 1][0] < 1e-5 else (A, C, D) if P[i][0] < 1e-5 else (A, B, C, D))
        p = at(q, c, R)
        t._put(p, faces, paintp(color, p), None, mat, n if R is None else n @ R.T)
    return t


def slab(t, A, c, depth, color, R=None, mat="skin", bevel=0.02, both=False, sharp=False):
    """a flat board: outline A (2D, anticlockwise), its back at c, growing `depth` towards +z of R. both: also grows to the back"""
    A = np.asarray(A, dtype=F)
    e = unit(np.roll(A, -1, 0) - A)
    en = np.stack([e[:, 1], -e[:, 0]], 1)
    vn = unit(en + np.roll(en, 1, 0))
    m = len(A)
    turn = (np.roll(en, 1, 0) * vn).sum(1)
    I = A - vn * (bevel / np.maximum(turn, 0.5))[:, None]
    # a polygon should start at its clearest convex corner, so that its direction is recognised
    a0, a1 = np.roll(I, 1, 0), np.roll(I, -1, 0)
    area = (I - a0)[:, 0] * (a1 - I)[:, 1] - (I - a0)[:, 1] * (a1 - I)[:, 0]
    s = (int(np.argmax(area)) - 1) % m
    z3 = lambda Q, z: np.concatenate([Q, np.full((len(Q), 1), z, dtype=F)], 1)
    for k in ((1, -1) if both else (1,)):
        if sharp:
            pts, nor, faces = [], [], []
            for i in range(m):
                j = (i + 1) % m
                b = len(pts)
                pts += [(*A[i], 0), (*A[j], 0), (*A[j], (depth - bevel) * k), (*A[i], (depth - bevel) * k), (*I[j], depth * k), (*I[i], depth * k)]
                nor += [(*en[i], 0)] * 4 + [(*(en[i] * 0.5), k)] * 2
                faces += [(b, b + 1, b + 2, b + 3), (b + 3, b + 2, b + 4, b + 5)]
        else:
            pts = np.concatenate([z3(A, 0), z3(A, (depth - bevel) * k), z3(I, depth * k)])
            nor = np.concatenate([z3(vn, 0), z3(vn, 0.35 * k), z3(vn * 0.3, k)])
            faces = [(r * m + i, r * m + (i + 1) % m, (r + 1) * m + (i + 1) % m, (r + 1) * m + i) for r in (0, 1) for i in range(m)]
        n0 = len(pts)
        pts = np.concatenate([np.array(pts, dtype=F), z3(I, depth * k)])
        nor = np.concatenate([unit(np.array(nor, dtype=F)), np.tile(V(0, 0, k), (m, 1))])
        faces = faces + [tuple(n0 + (s + i) % m for i in range(m))]
        p = at(pts, c, R)
        t._put(p, faces, paintp(color, p), None, mat, nor if R is None else nor @ R.T)
    return t


def arch(w, h, n=8, y=0.0):
    """outline of an arched door or window, bottom middle at (0, y)"""
    a = np.linspace(0, math.pi, n + 1)
    r = w / 2
    return np.array([(-r, y), (r, y)] + [(math.cos(k) * r, y + h - r + math.sin(k) * r) for k in a], dtype=F)


edge = lambda A: np.concatenate([A[1:], A[:1]])  # an arch without its lower edge: for frames


def flat3(A, z=0.0):
    A = np.asarray(A, dtype=F)
    return np.concatenate([A, np.full((len(A), 1), z, dtype=F)], 1)


def sweep(t, path, sec, colors, mat="gloss", side=(0, 0, 1), ends=True):
    """a closed cross-section [(side, up)...] pulled along a path; colors: one per point of the section"""
    P, S = np.asarray(path, dtype=F), V(*side)
    T = unit(np.gradient(P, axis=0))
    U = unit(np.cross(S, T))
    sec = np.asarray(sec, dtype=F)
    d = np.roll(sec, -1, 0) - np.roll(sec, 1, 0)
    n2 = unit(np.stack([d[:, 1], -d[:, 0]], 1))
    m, n = len(sec), len(P)
    pts = P[:, None] + S * sec[None, :, :1] + U[:, None] * sec[None, :, 1:]
    nor = S * n2[None, :, :1] + U[:, None] * n2[None, :, 1:]
    faces = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)]
    c = np.tile(np.stack([hexc(k) for k in colors])[None], (n, 1, 1))
    pts, nor = pts.reshape(-1, 3), np.broadcast_to(nor, (n, m, 3)).reshape(-1, 3)
    return t._put(pts, faces, c.reshape(-1, 3), None, mat, nor)


def sup(t, c, half, color, e=(0.35, 0.35), seg=20, rings=10, mat="gloss", R=None):
    """an inflated cushion: superellipsoid. e = squareness (1 = ball, 0.2 = nearly a box) upright and round about"""
    pw = lambda x, k: np.sign(x) * np.abs(x) ** k
    # steps are closer together at the rounded corners
    a = np.arange(seg) / seg * TAU + TAU / seg / 2
    b = np.linspace(-math.pi / 2, math.pi / 2, rings + 1)
    A, B = np.meshgrid(a, b)
    f = lambda k: (pw(np.cos(B), k[0]) * pw(np.cos(A), k[1]), pw(np.sin(B), k[0]), pw(np.cos(B), k[0]) * pw(np.sin(A), k[1]))
    h = V(*half)
    q = np.stack(f(e), -1).reshape(-1, 3) * h
    n = unit(np.stack(f((2 - e[0], 2 - e[1])), -1).reshape(-1, 3) / h)
    faces = []
    for i in range(rings):
        for j in range(seg):
            k = (j + 1) % seg
            A_, B_, C_, D_ = i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j
            faces.append((A_, C_, D_) if i == 0 else (A_, B_, C_) if i == rings - 1 else (A_, B_, C_, D_))
    p = at(q, c, R)
    return t._put(p, faces, paintp(color, p), None, mat, n if R is None else n @ R.T)


def leaves(t, P, N, size, cols, seed=0, mat="satin", down=0.5, stick=0.45, wide=0.27, soft=0.6, fine_=True):
    """a batch of leaves (6 triangles each, fine_=False: 4, folded along the middle) lying on a surface like feathers.
    cols: (dark, light) hex; size: number or one per leaf"""
    rng = np.random.default_rng(seed)
    P, N = np.asarray(P, dtype=F), unit(N)
    m = len(P)
    s = (np.ones(m) * size * rng.uniform(0.75, 1.25, m))[:, None].astype(F)
    d = rng.normal(size=(m, 3)).astype(F) - V(0, 1, 0) * down * 1.6
    d = unit(d - N * (d * N).sum(1, keepdims=True))
    d = unit(d + N * (stick * rng.uniform(0.3, 1.6, (m, 1))))
    S = unit(np.cross(d, N))
    n = np.cross(S, d)
    n *= np.sign((n * N).sum(1, keepdims=True))
    e = lambda a, w, h: P + d * s * a + S * s * w + n * s * h
    L, H = n + S * 0.45, n - S * 0.45  # folded: the halves look towards each other a little
    k = rng.uniform(0, 1, m)
    base = mix(*cols, k)
    if fine_:
        q = [P, e(0.24, wide * 0.86, 0.06), e(0.62, wide * 0.84, 0.05), P + d * s - n * s * 0.12, e(0.62, -wide * 0.84, 0.05), e(0.24, -wide * 0.86, 0.06), e(0.5, 0, 0)]
        nn = [n, H, H, n + d * 0.3, L, L, n]
        c = [base * 0.72, base, base * 1.05, base * 1.12, base * 1.05, base, base * 0.84]
        fs = [(i, (i + 1) % 6, 6) for i in range(6)]
    else:
        q = [P, e(0.42, wide * 1.15, 0.07), e(0.42, -wide * 1.15, 0.07), P + d * s * 0.5, P + d * s - n * s * 0.12]
        nn = [n, H, L, n, n + d * 0.3]
        c = [base * 0.72, base, base, base * 0.86, base * 1.12]
        fs = [(0, 1, 3), (0, 3, 2), (1, 4, 3), (3, 4, 2)]
    z = len(q)
    st = lambda A: np.stack(A, 1).reshape(-1, 3)
    nor = unit(unit(st(nn)) * (1 - soft) + np.repeat(N, z, 0) * soft)
    return t._put(st(q), [tuple(i * z + j for j in f) for i in range(m) for f in fs], np.clip(st(c), 0, 1), None, mat, nor)


def blooms(t, P, N, r, cols, seed=0, eye="#ffd84d", petals=5, mat="satin", full=False):
    """a batch of simple open flowers: each petal 2 triangles, a raised middle. cols: list of hex, taken at random"""
    rng = np.random.default_rng(seed)
    P, N = np.atleast_2d(np.asarray(P, dtype=F)), unit(np.atleast_2d(N))
    pts, nor, col, faces = [], [], [], []
    for i, (p, n) in enumerate(zip(P, N)):
        R = face_to(n) @ rot(rz=rng.uniform(0, 360))
        rr = r * rng.uniform(0.85, 1.15)
        c = hexc(cols[rng.integers(len(cols))])
        for k in range(petals):
            a = TAU * k / petals
            w = math.pi / petals * 0.98
            rim = ((0.12, a, 0.1, 0.75), (0.6, a - w, 0.17, 0.95), (0.93, a - w * 0.72, 0.24, 1), (1.03, a, 0.3, 1.0), (0.93, a + w * 0.72, 0.24, 0.98), (0.6, a + w, 0.17, 0.92)) if full else ((0.12, a, 0.1, 0.75), (0.78, a - w, 0.2, 1), (1.0, a, 0.3, 1.0), (0.78, a + w, 0.2, 0.92))
            b = len(pts)
            for (rad, ang, z, kk) in rim:
                pts.append(p + R @ V(math.cos(ang) * rad * rr, math.sin(ang) * rad * rr, z * rr))
                nor.append(unit(R @ V(-math.cos(ang) * 0.2 * rad, -math.sin(ang) * 0.2 * rad, 1))); col.append(np.clip(c * kk, 0, 1))
            faces.append(tuple(range(b, b + len(rim))))
        b, e = len(pts), hexc(eye)
        for k in range(5):
            a = TAU * k / 5
            pts.append(p + R @ V(math.cos(a) * 0.27 * rr, math.sin(a) * 0.27 * rr, 0.14 * rr)); nor.append(unit(R @ V(math.cos(a), math.sin(a), 0.6))); col.append(e * 0.85)
        pts.append(p + R @ V(0, 0, 0.36 * rr)); nor.append(R @ V(0, 0, 1)); col.append(e)
        faces += [(b + k, b + (k + 1) % 5, b + 5) for k in range(5)]
    return t._put(pts, faces, np.array(col), None, mat, nor)


def roses(t, P, N, r, seed=0, cols=ROSES, mat="satin", rings=((5, 1.0, 0.25), (4, 0.68, 0.42), (3, 0.36, 0.56))):
    """a batch of light roses (about 60 triangles): rings of cupped petals"""
    rng = np.random.default_rng(seed)
    P, N = np.atleast_2d(np.asarray(P, dtype=F)), unit(np.atleast_2d(N))
    r = np.ones(len(P)) * r
    pts, nor, col, faces = [], [], [], []
    for p, n, r0 in zip(P, N, r):
        R = face_to(n) @ rot(rz=rng.uniform(0, 360))
        rr = r0 * rng.uniform(0.85, 1.15)
        c0, c1 = map(hexc, cols[rng.integers(len(cols))])
        for g, (m, rad, h) in enumerate(rings):
            for k in range(m):
                a, w = TAU * k / m + g * 0.6, math.pi / m * 1.25
                b = len(pts)
                for v in (0, 1):
                    for u in (-1, 0, 1):
                        q = rad * (0.4 + 0.6 * v) * (1 - 0.1 * abs(u) * v)
                        z = 0.05 + h * v + 0.12 * g - 0.16 * abs(u) * v
                        aa = a + u * w * (0.75 + 0.25 * v)
                        pts.append(p + R @ V(math.cos(aa) * q * rr, math.sin(aa) * q * rr, z * rr))
                        nor.append(unit(R @ V(-math.cos(aa) * 0.3, -math.sin(aa) * 0.3, 1)))
                        col.append((c0 * (0.8 + 0.07 * g) if v == 0 else c1 * (1 - 0.06 * abs(u))))
                faces += [(b, b + 1, b + 4, b + 3), (b + 1, b + 2, b + 5, b + 4)]
        b = len(pts)
        for k in range(5):
            a = TAU * k / 5
            pts.append(p + R @ V(math.cos(a) * 0.2 * rr, math.sin(a) * 0.2 * rr, 0.5 * rr)); nor.append(unit(R @ V(math.cos(a), math.sin(a), 0.7))); col.append(c0 * 0.85)
        pts.append(p + R @ V(0, 0, 0.92 * rr)); nor.append(R @ V(0, 0, 1)); col.append(c0)
        faces += [(b + k, b + (k + 1) % 5, b + 5) for k in range(5)]
    return t._put(pts, faces, np.clip(np.array(col), 0, 1), None, mat, nor)


def tiles(t, P, D, S, N, w, L, cols, seed=0, mat="skin", thick=0.045, nc=5):
    """rounded roof tiles (nc = 4: 12 triangles each, 5: 16): P = middle of the upper edge, D down the roof, S sideways, N out; w = half width (one or each)"""
    rng = np.random.default_rng(seed)
    P, D, S, N = (np.asarray(a, dtype=F)[:, None] for a in (P, D, S, N))
    m = len(P)
    w = (np.ones(m) * w)[:, None, None].astype(F)
    L = (np.ones(m) * L)[:, None, None].astype(F)
    u = np.tile(V(-1, -0.45, 0.45, 1) if nc == 4 else V(-1, -0.62, 0, 0.62, 1), 3)
    row = np.repeat(np.arange(3), nc)
    low = 0.68 + 0.32 * np.sqrt(np.clip(1 - np.abs(u) ** 2.4, 0, 1))
    y = np.where(row == 0, 0, low)[None, :, None]
    bulge = (1 - u * u) * 0.35
    z = np.where(row == 0, 0, np.where(row == 1, 1 + bulge, -0.2))[None, :, None] * thick
    U = u[None, :, None]
    pts = P + S * w * U * 0.97 + D * L * y + N * z
    edge = (row == 2)[None, :, None]
    nor = unit(np.where(edge, N * 0.25 + D * 0.9 + S * U * 0.6, N + S * U * 0.4 + D * (row == 1)[None, :, None] * 0.25))
    base = mix(cols[0], cols[1], rng.uniform(0, 1, m))[:, None]
    k = np.where(row == 0, 0.62, np.where(row == 1, 1.04, 0.72))[None, :, None] * (1 - 0.1 * np.abs(U) ** 3)
    col = np.clip(np.broadcast_to(base * k, pts.shape), 0, 1)
    faces = [(b * 3 * nc + r * nc + j, b * 3 * nc + r * nc + j + 1, b * 3 * nc + r * nc + j + nc + 1, b * 3 * nc + r * nc + j + nc) for b in range(m) for r in range(2) for j in range(nc - 1)]
    return t._put(pts.reshape(-1, 3), faces, col.reshape(-1, 3), None, mat, nor.reshape(-1, 3))


def cone_roof(t, c, r, h, cols, rows=9, per=None, sag=1.18, seed=0, gold=True, ball=None, seg=20):
    """pointed round roof with rows of rounded tiles; c = middle of its lower edge. Returns the tip of the golden spire"""
    c = V(*c)
    rad = lambda v: r * np.clip(1 - v, 0, 1) ** sag
    per = per or max(8, round(TAU * r / 0.34))
    P, D, S, N, W, LL = [], [], [], [], [], []
    v = np.linspace(0, 0.93, rows + 1)
    for i in range(rows):
        top, bot = v[i + 1] + 0.018, v[i]
        n = max(6, round(per * (rad(bot) / r) ** 0.75))
        for k in range(n):
            a = TAU * (k + 0.5 * (i % 2)) / n
            o = V(math.cos(a), 0, math.sin(a))
            p0, p1 = o * rad(top) + V(0, top * h, 0), o * rad(bot) + V(0, bot * h, 0)
            d = unit(p1 - p0)
            s = V(-o[2], 0, o[0])
            P.append(c + p0); D.append(d); S.append(s); N.append(unit(np.cross(s, d) * np.sign((np.cross(s, d) * o).sum())))
            W.append(math.pi / n * rad(bot) * 1.06); LL.append(np.linalg.norm(p1 - p0) * 1.1)
    tiles(t, P, D, S, N, np.array(W), np.array(LL), cols, seed, thick=0.035 + 0.02 * r, nc=4)
    dark = mix(cols[0], "#5a2f95", 0.35)
    vv = np.linspace(0, 1, 7)
    lathe(t, [(r * 0.55, -0.02), (r * 0.99, -0.02), None] + [(float(rad(k)) * 0.985, float(k * h)) for k in vv[:-1]] + [(0.004, h)], lambda p: np.tile(dark, (len(p), 1)), c, seg=seg)
    if gold:
        q = 0.07 + 0.05 * r
        y = h * 0.9
        lathe(t, [(q * 1.1, y - 0.03), (q * 1.25, y), (q * 0.8, y + 0.07), None, (q * 0.42, y + 0.1), (q * 0.36, h + 0.1), (q * 0.12, h + 0.36), (0.0, h + 0.38)], GOLD, c, 10, "metal")
        t.ball(c + V(0, h + 0.1, 0), q * 0.95, ball or GOLD, None, "pearl" if ball else "metal", seg=10)
    return c + V(0, h + 0.38, 0)


def stones(t, P, N, w, h, color, seed=0, up=(0, 1, 0)):
    """raised wall stones, 10 triangles each"""
    if not len(P):
        return t
    rng = np.random.default_rng(seed)
    pts, nor, col, faces = [], [], [], []
    for p, n in zip(P, N):
        R = face_to(n, up)
        a, b = w * rng.uniform(0.75, 1.2), h * rng.uniform(0.85, 1.1)
        c = mix(color[0], color[1], rng.uniform())
        k = len(pts)
        for z, s, nz in ((-0.01, 1.0, 0.1), (0.035, 0.8, 1.4)):
            for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                e = 1 - (1 - s) * min(a, b) / V(a, b)
                pts.append(V(*p) + R @ V(x * a * e[0], y * b * e[1], z)); nor.append(unit(R @ V(x, y, nz))); col.append(c * (0.8 if z < 0 else 1))
        faces += [(k + i, k + (i + 1) % 4, k + 4 + (i + 1) % 4, k + 4 + i) for i in range(4)] + [(k + 4, k + 5, k + 6, k + 7)]
    return t._put(pts, faces, np.array(col), None, "skin", nor)


def flowerbox(t, c, R, w, seed=0, color=WHITE, kinds=None):
    """a planted window box: c = middle of its back upper edge"""
    rng = np.random.default_rng(seed)
    put = lambda *q: at(q, c, R)[0]
    rbox(t, put(0, -0.07, 0.075), (w / 2, 0.07, 0.075), color, 0.02, R=R)
    n = max(3, round(w / 0.11))
    x = np.linspace(-w / 2 + 0.05, w / 2 - 0.05, n)
    nv = R @ V(0, 0.55, 1)
    m = n * 5
    lp = np.stack([rng.uniform(-w / 2, w / 2, m), rng.uniform(-0.03, 0.06, m), rng.uniform(0.05, 0.16, m)], 1)
    leaves(t, at(lp, c, R), np.tile(nv, (m, 1)), 0.11, (DARK, LIME), seed, down=0.7, fine_=False)
    fl = np.stack([x, 0.05 + 0.035 * (np.arange(n) % 2), np.full(n, 0.13)], 1)
    if kinds == "bloom":
        blooms(t, at(fl, c, R), np.tile(nv, (n, 1)), 0.066, ["#ffffff", "#ffe14d", "#ff8fc4"], seed)
    else:
        roses(t, at(fl, c, R), np.tile(nv, (n, 1)), 0.062, seed, kinds or ROSES)


def window(t, c, R, w, h, seed=0, frame=WHITE, box_=True, shutter=None, pane=("#7ec8f5", "#d8f3ff"), r=0.032, n=8, kinds=None):
    """arched window: panes, frame, cross bars, sill, planted box, perhaps shutters. c = middle of its lower edge on the wall"""
    put = lambda *q: at(q, c, R)[0]
    A = arch(w, h, n)
    slab(t, A, put(0, 0, -0.03), 0.045, fade(*pane, c[1], c[1] + h), R, "gloss", 0.004)
    t.tube(at(flat3(edge(A), 0.02), c, R), r, frame, None, seg=6)
    for x in ((0,) if w < 0.6 else (-w / 6, w / 6)):
        bar(t, put(x, h * 0.48, 0.02), (r * 0.42, h * 0.48, r * 0.5), frame, R)
    for y in ((h * 0.5,) if h < 0.8 else (h * 0.33, h * 0.64)):
        bar(t, put(0, y, 0.017), (w * 0.48, r * 0.42, r * 0.5), frame, R)
    rbox(t, put(0, -0.02, 0.04), (w / 2 + 0.07, 0.028, 0.07), frame, 0.015, R=R)
    if shutter:
        for s in S2:
            q = put(s * (w / 2 + r + w * 0.24), 0, 0.0)
            B = arch(w * 0.42, h * 0.84, 5)
            slab(t, B, q, 0.04, shutter, R, bevel=0.015)
            t.puffy("heart", q + R @ V(0, h * 0.42, 0.04), w * 0.11, WHITE, None, R, 0.2, n=12)
    if box_:
        flowerbox(t, put(0, -0.04, 0.04), R, w + 0.1, seed, kinds=kinds)


def medal(t, c, R, r, color=WHITE, petal=PINK, gem="#c78bff"):
    """a rosette: round plate, petals, a jewel in the middle"""
    A = outline("round", 20) * r
    slab(t, A, c, r * 0.16, color, R, bevel=r * 0.08)
    for i in range(6):
        a = TAU * i / 6
        t.puffy("drop", at((math.cos(a) * r * 0.5, math.sin(a) * r * 0.5, r * 0.16), c, R)[0], r * 0.3, petal, None, R @ rot(rz=math.degrees(a) + 90), 0.25, n=10)
    t.gem(at((0, 0, r * 0.2), c, R)[0], r * 0.22, gem, None, R)


def vine(t, path, out, n, size, seed=0, stem="#6f9a4c", r=0.022, rosesn=8, rr=0.09, spread=0.16, cols=ROSES):
    """a climbing plant: stem along a path, leaves and roses around it; out = f(points) -> away from the wall"""
    rng = np.random.default_rng(seed)
    P = spline(path, 7 * len(path))
    t.tube(P, r, stem, None, seg=5, r1=r * 0.4)
    k = rng.uniform(0.02, 1, n)
    O = lambda q: unit(out(q))
    q = along(P, k)
    side = unit(np.cross(O(q), V(0, 1, 0))) * rng.uniform(-spread, spread, (n, 1)).astype(F)
    leaves(t, q + side + O(q) * 0.03, O(q), size, (DARK, LIME), seed, down=0.5)
    q = along(P, (np.arange(rosesn) + 0.6) / rosesn)
    side = unit(np.cross(O(q), V(0, 1, 0))) * (rng.uniform(0.2, 0.8, rosesn) * spread * np.where(np.arange(rosesn) % 2, 1, -1))[:, None].astype(F)
    roses(t, q + side + O(q) * 0.06, O(q), rr, seed, cols)


def surface(f, lo, hi, n, vox, seed=0, keep=None, gap=0.0):
    """n random places on a shape: points, normals (at least `gap` apart; keep(p) -> bool)"""
    P, _ = mesh_sdf(f, lo, hi, vox)
    rng = np.random.default_rng(seed)
    if keep is not None:
        P = P[keep(P)]
    P = P[rng.permutation(len(P))]
    if gap:
        out = []
        for p in P:
            if len(out) >= n:
                break
            if not out or np.min(np.linalg.norm(np.array(out) - p, axis=1)) > gap:
                out.append(p)
        P = np.array(out, dtype=F)
    P = P[:n]
    return P, grad(f, P)


def union(*fs, k=0.05):
    def g(p):
        d = fs[0](p)
        for f in fs[1:]:
            d = smin(d, f(p), k)
        return d
    return g


ground = lambda f, k=0.04: lambda p: smax(f(p), -p[:, 1], k)


# ================================================================ the castle
def _tower(t, c, r, y0, y1, roof, seed, seg=24, corbel=False, base=True, rows=9, avoid=()):
    """round tower with a roof; returns the tip of its spire"""
    x, _, z = c
    pale = fade("#f3a9cd", WALL, y0 - 0.2, y0 + 1.6)
    top = lambda p: pale(p) * (1 - 0.22 * step(y1 - 0.28, y1 + 0.02, p[:, 1]))[:, None]
    pr = []
    if corbel:
        t.ball((x, y0 - r * 1.35, z), r * 0.2, GOLD, None, "metal", seg=10)
        pr += [(0.02, y0 - r * 1.25), (r * 0.42, y0 - r * 1.0), (r * 0.6, y0 - r * 0.62), (r * 0.98, y0 - r * 0.2), None, (r * 1.1, y0 - r * 0.18), (r * 1.13, y0 - r * 0.02), (r * 1.0, y0 + 0.03), None]
    elif base:
        pr += [(r * 1.16, y0), (r * 1.16, y0 + 0.28), (r * 1.12, y0 + 0.34), (r * 1.0, y0 + 0.42), None]
    pr += [(r, y0 + (0.03 if corbel or not base else 0.42)), (r * 0.985, (y0 + y1) / 2), (r, y1 - r * 0.45), (r * 1.12, y1 - r * 0.2), (r * 1.14, y1)]
    lathe(t, pr, top, (x, 0, z), seg)
    b = r * 1.0 + 0.02
    lathe(t, [(b, y1 - r * 0.5 - 0.05), (b + 0.045, y1 - r * 0.5 - 0.02), (b + 0.045, y1 - r * 0.5 + 0.02), (b, y1 - r * 0.5 + 0.05)], GOLD if r < 0.7 else WHITE, (x, 0, z), seg)
    m = max(8, round(TAU * r * 1.16 / 0.24))
    for i in range(m):
        a = TAU * i / m
        if math.sin(a) > -0.45:
            t.ball((x + math.cos(a) * r * 1.17, y1 - 0.05, z + math.sin(a) * r * 1.17), 0.032 + 0.018 * r, "#fff3f8", None, "pearl", seg=6, rings=3)
    rng = np.random.default_rng(seed)
    n = int((y1 - y0) * r * 5.5)
    a = rng.uniform(math.pi * 0.0, math.pi * 1.0, n)
    y = y0 + 0.55 + (np.arange(n) + 0.5) / n * (y1 - y0 - 0.75 - r * 0.45)
    y = np.round(y / 0.2) * 0.2
    N = np.stack([np.cos(a), 0 * a, np.sin(a)], 1)
    for deg, ya, yb in avoid:  # (degrees from the front, from, to): windows
        k = (np.abs(np.degrees(np.arctan2(N[:, 0], N[:, 2])) - deg) * math.pi / 180 * r > 0.42) | (y < ya - 0.2) | (y > yb + 0.1)
        N, y, a = N[k], y[k], a[k]
    stones(t, N * r * 0.99 + np.stack([0 * a + x, y, 0 * a + z], 1), N, 0.05 + 0.09 * min(r, 1), 0.075, ("#ffc2de", "#ffe6f2"), seed)
    return cone_roof(t, (x, y1 - 0.02, z), r * 1.32, roof, ("#a35af5", "#c98aff"), rows, seed=seed, seg=seg)


_TOW = [  # x, z, r, y0, y1, roof height, corbelled turret
    (0.0, -1.75, 0.88, 4.6, 7.0, 2.62, False),
    (-3.5, -0.98, 0.95, 0.0, 4.85, 2.75, False), (3.5, -0.98, 0.95, 0.0, 4.85, 2.75, False),
    (-1.72, -0.2, 0.36, 3.55, 5.55, 1.35, True), (1.72, -0.2, 0.36, 3.55, 5.55, 1.35, True),
    (-2.5, -3.0, 0.52, 2.6, 6.0, 1.75, False), (2.5, -3.0, 0.52, 2.6, 6.0, 1.75, False),
    (1.0, -1.45, 0.27, 6.0, 7.35, 1.05, True)]
# the tips of the golden spires: put the foot of `flag` here
FLAGS = [[x, round(y1 - 0.02 + h + 0.38 - 0.06, 3), z] for x, z, r, y0, y1, h, k in _TOW]


def castle():
    t = Toy("castle")
    for i, (x, z, r, y0, y1, h, k) in enumerate(_TOW):
        big = r > 0.7
        _tower(t, (x, 0, z), r, y0, y1, h, 20 + i, 24 if big else 16, k, base=y0 == 0, rows=9 if big else 6,
               avoid=[(0, 0, 9)] if i in (0, 3, 4, 5, 6, 7) else [((8 if x > 0 else -8), 1.35, 2.2), ((8 if x > 0 else -8), 3.15, 4.0), ((62 if x > 0 else -62), 2.3, 2.95)])
    I = np.eye(3, dtype=F)
    wall = fade("#f3a9cd", WALL, -0.2, 1.8)
    # middle block and the two wings
    rbox(t, (0, 2.45, -1.75), (1.75, 2.45, 1.75), wall, 0.06)
    for s in S2:
        rbox(t, (s * 2.3, 1.6, -1.9), (1.3, 1.6, 1.55), wall, 0.05)
        rbox(t, (s * 2.2, 0.14, -0.32), (0.62, 0.14, 0.08), "#f6b4d4", 0.04)
        rbox(t, (s * 1.32, 0.14, 0.0), (0.42, 0.14, 0.09), "#f6b4d4", 0.04)
        rbox(t, (s * 2.2, 2.98, -0.34), (0.62, 0.05, 0.07), WHITE, 0.03)
        for i in range(3):
            q = (s * (1.86 + 0.36 * i), 3.34, -0.46)
            rbox(t, q, (0.12, 0.17, 0.1), wall, 0.035)
            rbox(t, (q[0], 3.53, q[2]), (0.14, 0.035, 0.12), WHITE, 0.02)
    # crown of the middle block
    rbox(t, (0, 4.82, 0.0), (1.42, 0.055, 0.08), WHITE, 0.03)
    for i in range(5):
        x = -1.08 + 0.54 * i
        rbox(t, (x, 5.08, -0.06), (0.15, 0.2, 0.11), wall, 0.04)
        rbox(t, (x, 5.3, -0.06), (0.175, 0.04, 0.135), WHITE, 0.025)
        t.ball((x, 5.39, -0.06), 0.06, GOLD, None, "metal", seg=8)
    for s in S2:
        for i in range(4):
            rbox(t, (s * 1.66, 5.06, -0.8 - 0.62 * i), (0.09, 0.18, 0.15), wall, 0.04)
    for i in range(11):  # little hanging arches under the crown
        t.ball((-1.2 + 0.24 * i, 4.73, 0.015), (0.07, 0.07, 0.035), "#fff3f8", None, "pearl", seg=6, rings=3)
    rng = np.random.default_rng(2)
    P = [(x, y, 0.0) for x, y in [(-1.45, .5), (-1.2, 1.1), (-1.5, 1.7), (-1.15, 2.3), (1.45, .7), (1.18, 1.5), (1.5, 2.1), (1.2, 2.5), (-1.45, 3.1), (1.4, 3.2), (-.8, 4.35), (.85, 4.5), (-1.3, 3.8), (1.2, 3.75), (-.45, 4.5), (.75, 3.5)]]
    P += [(s * x, y, -0.35) for s in S2 for x, y in [(1.95, .6), (2.45, 1.0), (1.9, 1.4), (2.65, 2.5), (1.8, 2.45), (2.3, .4)]]
    stones(t, P, np.tile(V(0, 0, 1), (len(P), 1)), 0.14, 0.08, ("#ffbfdc", "#ffe8f3"), 3)

    # ------------ the door: opening 1.6 x 2.2 on top of the steps (y = 0.3)
    y0 = 0.3
    for i, (r, h) in enumerate([(1.85, 0.1), (1.55, 0.2), (1.25, 0.3)]):
        lathe(t, [(r, 0), (r, h - 0.025), (r - 0.03, h), None, (r - 0.03, h), (0.0, h)], ["#f7bfda", "#ffd7e9", "#ffe9f3"][i], (0, 0, 0), 36)
    A = arch(1.6, 2.2, 14, y0)
    slab(t, A, (0, 0, -0.02), 0.035, "#7a4326", bevel=0.005)
    r = 0.8
    for i in range(6):  # planks
        a, b = -r + 1.6 * i / 6 + 0.008, -r + 1.6 * (i + 1) / 6 - 0.008
        xs = np.linspace(b, a, 5)
        top = [(x, y0 + 1.4 + math.sqrt(max(0, (r - 0.01) ** 2 - x * x))) for x in xs]
        w = ["#c9824e", "#b8713f", "#c27a47"][i % 3]
        slab(t, [(a, y0), (b, y0)] + top, (0, 0, 0.0), 0.05, fade("#9a5a34", w, y0, y0 + 0.9), bevel=0.018)
    rbox(t, (0, y0 + 1.08, 0.05), (0.018, 1.08, 0.022), "#8a4d2b", 0.01)
    for s in S2:
        for y in (0.5, 1.45):  # hinges with curls
            q = V(s * 0.76, y0 + y, 0.062)
            rbox(t, q + V(-s * 0.24, 0, 0), (0.25, 0.032, 0.014), GOLD, 0.012, "metal")
            for k in S2:
                t.filigree([q + V(-s * 0.36, 0, 0.005), q + V(-s * 0.46, k * 0.1, 0.005), q + V(-s * 0.36, k * 0.17, 0.005), q + V(-s * 0.3, k * 0.11, 0.005)], 0.013, n=9, seg=4, ends=False)
            t.puffy("heart", q + V(-s * 0.52, 0, 0.005), 0.06, GOLD, None, rot(rz=s * -90), 0.3, "metal", n=14)
            for k in range(3):
                t.ball(q + V(-s * (0.06 + 0.15 * k), 0, 0.012), 0.02, "#fff0b0", None, "metal", seg=6)
        q = V(s * 0.14, y0 + 0.98, 0.07)
        t.ball(q, (0.05, 0.05, 0.03), GOLD, None, "metal", seg=10)
        a = np.arange(16) / 16 * TAU
        t.tube(np.stack([np.cos(a) * 0.075, np.sin(a) * 0.075 - 0.075, 0 * a + 0.02], 1) + q, 0.016, GOLD, None, seg=6, mat="metal", closed=True)
        W = arch(0.26, 0.42, 6)  # little windows in the door
        slab(t, W, (s * 0.38, y0 + 1.58, 0.045), 0.012, fade("#7ec8f5", "#e2f6ff", 1.85, 2.3), None, "gloss", 0.004)
        t.tube(flat3(W, 0.062) + V(s * 0.38, y0 + 1.58, 0), 0.018, GOLD, None, seg=5, mat="metal", closed=True)
    # arch of stones round it
    n = 13
    for i in range(n):
        a = math.pi * (i + 0.5) / n
        q = V(math.cos(a) * 0.95, y0 + 1.4 + math.sin(a) * 0.95, 0.05)
        rbox(t, q, (0.105, 0.14, 0.1), WHITE if i % 2 else "#ffaed3", 0.035, R=rot(rz=math.degrees(a) - 90))
    for s in S2:
        for i in range(5):
            rbox(t, (s * 0.95, y0 + 0.14 + 0.28 * i, 0.05), (0.14, 0.132, 0.1), "#ffaed3" if i % 2 else WHITE, 0.035)
    t.jewel((0, 2.99, 0.95), 0.12, "#ff4f9a", None, None, "heart", GOLD, beaded=True)

    # ------------ balcony
    yb = 3.05
    lathe(t, [(0.05, yb - 0.5), (0.3, yb - 0.42), (0.45, yb - 0.24), (0.82, yb - 0.12), None, (0.92, yb - 0.12), (0.95, yb - 0.06), (0.92, yb), None, (0.92, yb), (0.0, yb)], fade("#f7b6d5", WHITE, yb - 0.5, yb - 0.1), (0, 0, 0), 28)
    a = np.linspace(0.04, math.pi - 0.04, 11)
    for k in a:
        q = (math.cos(k) * 0.84, yb, math.sin(k) * 0.84)
        lathe(t, [(0.04, 0), (0.022, 0.05), (0.05, 0.16), (0.02, 0.28), (0.035, 0.36)], WHITE, q, 7)
    aa = np.linspace(-0.05, math.pi + 0.05, 24)
    t.tube(np.stack([np.cos(aa) * 0.84, 0 * aa + yb + 0.39, np.sin(aa) * 0.84], 1), 0.05, "#ff9fcb", None, seg=8)
    t.beads(np.stack([np.cos(aa) * 0.9, 0 * aa + yb + 0.1 - 0.16, np.sin(aa) * 0.95], 1), 0.034, 0.16, seg=6)
    D = arch(0.8, 1.2, 10, yb)
    slab(t, D, (0, 0, -0.02), 0.04, fade("#7ec8f5", "#dcf4ff", yb, yb + 1.1), None, "gloss", 0.004)
    t.tube(flat3(edge(D), 0.03), 0.055, WHITE, None, seg=8)
    for x in (-0.2, 0, 0.2):
        bar(t, (x, yb + 0.56, 0.03), (0.022 if x == 0 else 0.012, 0.58, 0.016), WHITE)
    for y in (0.4, 0.8):
        bar(t, (0, yb + y, 0.027), (0.38, 0.012, 0.016), WHITE)
    vine(t, [(0.8 * math.cos(k), yb + 0.42 - 0.04 * math.sin(k * 6), 0.86 * math.sin(k)) for k in np.linspace(0.15, 3.0, 9)], lambda q: q * V(1, 0, 1) + V(0, 0.4, 0), 46, 0.13, 5, rosesn=9, rr=0.075, spread=0.05)
    t.jewel((0, 4.5, 0.02), 0.13, "#c78bff", None, None, "oval", GOLD)

    # ------------ windows and rosettes
    for s in S2:
        window(t, (s * 2.2, 1.35, -0.34), I, 0.5, 0.95, 40 + s, shutter="#c79bff")
        medal(t, (s * 2.2, 2.68, -0.35), I, 0.17)
        medal(t, (s * 1.22, 4.32, 0.0), I, 0.17)
        cx, cz, r = s * 3.5, -0.98, 0.95
        for a, y, w, h in ((8 * s, 3.15, 0.46, 0.85), (8 * s, 1.35, 0.42, 0.78), (62 * s, 2.3, 0.36, 0.65)):
            n = V(math.sin(math.radians(a)), 0, math.cos(math.radians(a)))
            window(t, V(cx, y, cz) + n * (r - 0.02), face_to(n), w, h, int(60 + a + y * 5))
        window(t, (s * 1.72, 4.45, 0.13), I, 0.22, 0.5, 3, box_=False, r=0.022, n=6)
        window(t, (s * 2.5, 4.55, -2.5), I, 0.26, 0.55, 3, box_=False, r=0.025, n=6)
    window(t, (0.98, 6.35, -1.2), I, 0.18, 0.4, 3, box_=False, r=0.02, n=6)
    # round rose window in the high tower
    c = V(0, 6.05, -0.9)
    slab(t, outline("round", 24) * 0.4, c, 0.06, fade("#8fd0f8", "#e2f6ff", 5.7, 6.4), None, "gloss", 0.005)
    for i in range(6):
        a = TAU * i / 6 + TAU / 12
        t.puffy("drop", c + V(math.cos(a) * 0.23, math.sin(a) * 0.23, 0.055), 0.13, ["#ff9fcb", "#c79bff", "#ffe27a"][i % 3], None, rot(rz=math.degrees(a) + 90), 0.12, "gloss", n=12)
    t.gem(c + V(0, 0, 0.06), 0.09, "#ff5fa5")
    a = np.arange(28) / 28 * TAU
    ring = np.stack([np.cos(a) * 0.42, np.sin(a) * 0.42, 0 * a + 0.05], 1) + c
    t.tube(ring, 0.055, WHITE, None, seg=6, closed=True)
    t.beads(ring * V(1, 1, 1) + V(0, 0, 0.045), 0.02, 0.13, GOLD, None, "metal", closed=True, seg=5)

    # ------------ climbing roses
    f = lambda q: np.tile(V(0, 0, 1), (len(q), 1))
    vine(t, [(-1.35, 0, 0.12), (-1.3, 0.7, 0.05), (-1.22, 1.4, 0.05), (-1.3, 2.0, 0.05), (-1.05, 2.6, 0.05), (-0.95, 3.0, 0.05), (-1.25, 3.6, 0.05), (-1.1, 4.1, 0.05)], f, 130, 0.17, 1, rosesn=17, rr=0.1)
    vine(t, [(1.4, 0, 0.12), (1.25, 0.7, 0.05), (1.35, 1.3, 0.05), (1.2, 1.9, 0.05), (1.0, 2.5, 0.05), (1.3, 2.9, 0.05)], f, 90, 0.17, 2, rosesn=12, rr=0.1)
    for s, h in ((-1, 4.1), (1, 2.9)):  # between the towers' windows and the wings
        ax = V(s * 3.5, 0, -0.98)
        k = np.linspace(0, 1, 9)
        ang = math.pi / 2 + s * (0.66 + 0.1 * np.sin(k * 11))
        path = np.stack([np.cos(ang) * 0.99, h * k, np.sin(ang) * 0.99], 1) + ax
        path[:2] += (path[:2] - ax) * V(1, 0, 1) * 0.18
        vine(t, path, lambda q, ax=ax: (q - ax) * V(1, 0, 1), 100 if s < 0 else 70, 0.17, 8 + s, rosesn=13 if s < 0 else 9, rr=0.1)
    return t.build()


def flag():
    """pole stands on the origin; the pennant blows to +x"""
    t = Toy("flag")
    t.tube([(0, 0, 0), (0, 0.5, 0), (0, 1.0, 0)], 0.022, GOLD, None, seg=8, mat="metal")
    t.ball((0, 1.03, 0), 0.05, GOLD, None, "metal", seg=10)
    def cloth(u, v):
        h = 0.27 * (1 - u) + 0.012
        return np.stack([0.02 + 0.86 * u, 0.71 - 0.05 * u + (v * 2 - 1) * h, 0.075 * np.sin(u * 7.5) * u ** 0.6], 1)
    def col(u, v, p):
        e = np.maximum(step(0.8, 0.88, np.abs(v * 2 - 1)), 1 - step(0.05, 0.08, u))
        return mix("#ff6fb0", "#ffe27a", e) * (0.88 + 0.12 * np.cos(u * 7.5))[:, None]
    t.grid(cloth, 24, 10, col, flip=False)
    for k in S2:
        t.puffy("heart", (0.27, 0.7, 0.075 * math.sin(2.2) * 0.45 + 0.012 * k), 0.105, WHITE, None, rot(ry=0 if k > 0 else 180), 0.12, n=16)
    return t.build()


# ================================================================ the playground slide
def slide_path(n=20):
    """middle line of the chute's surface from the platform to its flat end: n points [x, y], z = 0"""
    P = spline([(-2.45, 3.6, 0), (-2.05, 3.42, 0), (-1.2, 2.74, 0), (-0.35, 2.12, 0), (0.45, 1.72, 0), (1.25, 1.16, 0), (2.05, 0.64, 0), (2.7, 0.42, 0), (3.2, 0.36, 0), (3.6, 0.35, 0)], 200)
    return [[round(float(q[0]), 3), round(float(q[1]), 3)] for q in along(P, np.linspace(0, 1, n))]


def bunting(t, a, b, sag, n, cols, size=0.13, z=(0, 0, 1)):
    a, b = V(*a), V(*b)
    k = np.linspace(0, 1, 13)
    P = a + (b - a) * k[:, None] - V(0, 1, 0) * (sag * 4 * k * (1 - k))[:, None]
    t.tube(P, 0.012, WHITE, None, seg=4)
    R = face_to(z)
    for i, q in enumerate(along(P, (np.arange(n) + 0.5) / n)):
        slab(t, [(-size * 0.45, 0), (0, -size), (size * 0.45, 0)], q, 0.012, cols[i % len(cols)], R, bevel=0.005, both=True)


def slide():
    t = Toy("slide")
    x0, x1, zz, top = -3.55, -2.45, 0.55, 3.6
    # posts
    for x in (x0, x1):
        for z in (-zz, zz):
            for i in range(22):
                lathe(t, [(0.062, 5.72 * i / 22), (0.062, 5.72 * (i + 1) / 22)], "#fff3f9" if i % 2 else "#ff86bd", (x, 0, z), 9, "gloss")
            lathe(t, [(0.13, 0), (0.13, 0.08), (0.07, 0.13)], VIOLET, (x, 0, z), 12)
            t.ball((x, top + 0.86, z), 0.085, GOLD, None, "metal", seg=10)
    # platform
    rbox(t, (-3.0, top - 0.08, 0), (0.62, 0.08, 0.62), "#ff7fba", 0.035, "gloss")
    rbox(t, (-3.0, top - 0.2, 0), (0.56, 0.05, 0.56), "#ffe14d", 0.03, "gloss")
    for z in (0.63, -0.63):
        for i in range(5):
            t.ball((-3.44 + 0.22 * i, top - 0.08, z), (0.04, 0.04, 0.014), WHITE, None, "gloss", seg=8)
    # railings: front, back, and the short sides beside chute and ladder
    for z in (-zz, zz):
        for y in (top + 0.7, top + 0.14):
            t.tube([(x0, y, z), (x1, y, z)], 0.032, "#ff7fba", None, seg=8, mat="gloss")
        for i in range(1, 6):
            x = x0 + 1.1 * i / 6
            if i != 3:
                t.tube([(x, top + 0.14, z), (x, top + 0.7, z)], 0.017, WHITE, None, seg=6, mat="gloss")
        t.puffy("heart", (-3.0, top + 0.42, z), 0.15, "#ff5fa5", None, None if z > 0 else rot(ry=180), 0.3, "gloss", n=20)
        t.puffy("heart", (-3.0, top + 0.42, z), 0.15, "#ff5fa5", None, None if z < 0 else rot(ry=180), 0.3, "gloss", n=20)
        # braces and a star under the platform
        for s in S2:
            t.tube([(-3.0 + s * 0.52, 0.55, z), (-3.0 - s * 0.52, 1.95, z)], 0.028, "#8fd3ff", None, seg=6, mat="gloss")
        t.puffy("star", (-3.0, 1.25, z + (0.03 if z > 0 else -0.03)), 0.2, "#ffd84d", None, None if z > 0 else rot(ry=180), 0.3, "gloss")
        t.tube([(x0, 2.05, z), (x1, 2.05, z)], 0.032, "#ffb14d", None, seg=6, mat="gloss")
    # roof: a pointed four-cornered hat with tiles
    ye, h, e = 5.72, 1.2, 0.88
    rbox(t, (-3.0, ye - 0.02, 0), (0.68, 0.05, 0.68), "#ff9fcb", 0.03, "gloss")
    half = lambda v: e * (1 - v) ** 1.12
    for k in range(4):
        R = rot(ry=90 * k)
        rows = 7
        v = np.linspace(0, 0.95, rows + 1)
        P, D, S, N, W, L = [], [], [], [], [], []
        for i in range(rows):
            a, b = half(v[i + 1]), half(v[i])
            p0, p1 = V(0, ye + h * v[i + 1], a), V(0, ye + h * v[i], b)
            d = unit(p1 - p0)
            n = max(1, round(2 * b / 0.27))
            for j in range(n):
                x = (j + 0.5) / n * 2 - 1
                P.append(R @ (p0 + V(x * (a * 0.35 + b * 0.65) * 0.99, 0, 0))); D.append(R @ d); S.append(R @ V(1, 0, 0)); N.append(R @ V(0, -d[2], d[1]) * -1)
                W.append(b / n * 1.02); L.append(np.linalg.norm(p1 - p0) * 1.15)
        tiles(t, np.array(P) + V(-3, 0, 0), D, S, N, np.array(W), np.array(L), ("#ffd02e", "#ffe873"), k, "gloss", 0.035)
        t.tube([R @ V(half(q), ye + h * q + 0.01, half(q)) + V(-3, 0, 0) for q in np.linspace(0, 1, 8)], 0.04, "#ff9f43", None, seg=6, r1=0.02, mat="gloss")
    P = [(-3 + sx * half(q) * 0.97, ye + h * q, sz * half(q) * 0.97) for q in np.linspace(0, 1, 6)[:-1] for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(-3, ye + h, 0)]
    fs = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(4) for j in range(4)] + [(16 + j, 16 + (j + 1) % 4, 20) for j in range(4)]
    P = np.array(P, dtype=F)
    t._put(P, fs, "#e0a520", None, "skin", unit((P - V(-3, ye, 0)) * V(1, 0, 1) + V(0, 0.5, 0)))
    t.ball((-3, ye + h + 0.06, 0), 0.1, "#ff5fa5", None, "gloss", seg=14)
    for s in (0, 180):
        t.puffy("star", (-3, ye + h + 0.27, 0), 0.17, GOLD, None, rot(ry=s), 0.28, "metal")
    # ladder on the left
    lo, hi = V(-4.35, 0, 0), V(-3.62, top + 0.02, 0)
    d = unit(hi - lo)
    for z in (-0.36, 0.36):
        o = V(0, 0, z)
        path = spline([lo + o, lo + (hi - lo) * 0.5 + o, hi + o, hi + V(0.03, 0.55, z), hi + V(0.12, 0.8, z), hi + V(0.3, 0.84, z * 1.25)], 26)
        t.tube(path, 0.045, "#ff9a3d", None, seg=8, mat="gloss")
        lathe(t, [(0.1, 0), (0.1, 0.06), (0.05, 0.1)], VIOLET, lo + o, 10)
    for i in range(11):
        q = lo + (hi - lo) * ((i + 0.8) / 11.3)
        rbox(t, q, (0.062, 0.022, 0.36), "#ffc36b" if i % 2 else "#ffe14d", 0.018, "gloss")
    # chute
    q = np.array(slide_path(44), dtype=F)
    path = np.concatenate([q, np.zeros((len(q), 1), dtype=F)], 1)
    w = 0.475
    half_ = [(0.0, 0.0), (w - 0.12, 0.0), (w - 0.035, 0.035), (w, 0.12), (w, 0.27), (w + 0.012, 0.32), (w + 0.055, 0.345), (w + 0.1, 0.32), (w + 0.112, 0.26), (w + 0.112, 0.02), (w + 0.07, -0.06), (0.0, -0.06)]
    hc = ["#7fd0ff", "#6cc6ff", "#4fb4fb", "#3fa9f5", "#3fa9f5", "#fff3f9", "#ffffff", "#fff3f9", "#3fa9f5", "#349be8", "#2f8fdb", "#2f8fdb"]
    sec = half_ + [(-x, y) for x, y in half_[1:-1][::-1]]
    sweep(t, path, sec, hc + hc[1:-1][::-1])
    T = unit(np.gradient(path, axis=0))
    m = len(sec)
    for e_ in (0, -1):  # rounded end pieces
        U = V(-T[e_][1], T[e_][0], 0)
        rim = [path[e_] + V(0, 0, a) + U * b for a, b in [(-w - .056, .3), (-w - .056, .02), (-w + .06, -.03), (0, -.03), (w - .06, -.03), (w + .056, .02), (w + .056, .3)]]
        t.tube(spline(rim, 22), 0.055 if e_ else 0.05, "#ffe14d", None, seg=8, mat="gloss")
    for z in S2:  # polka dots, stars and hearts along the sides
        R = None if z > 0 else rot(ry=180)
        for i in range(2, 42, 2):
            U = V(-T[i][1], T[i][0], 0)
            c = path[i] + U * 0.14 + V(0, 0, z * (w + 0.11))
            a = math.degrees(math.atan2(T[i][1], T[i][0]))
            Ri = rot(rz=a) if z > 0 else rot(ry=180) @ rot(rz=-a)
            if i % 8 == 4:
                t.puffy("star" if i % 16 == 4 else "heart", c, 0.115, "#ffe14d" if i % 16 == 4 else "#ff7fba", None, Ri, 0.2, "gloss", n=None if i % 16 == 4 else 16)
            else:
                t.ball(c, (0.048, 0.048, 0.02), WHITE, None, "gloss", seg=8)
    # legs under the chute
    for i in (17, 29):
        p = path[i]
        for z in S2:
            t.tube([(p[0], 0, z * 0.62), (p[0], p[1] - 0.03, z * 0.5)], 0.05, "#ff9fcb", None, seg=8, mat="gloss")
            lathe(t, [(0.11, 0), (0.11, 0.07), (0.055, 0.12)], VIOLET, (p[0], 0, z * 0.62), 10)
        t.tube([(p[0], p[1] - 0.09, -0.5), (p[0], p[1] - 0.09, 0.5)], 0.05, "#ff9fcb", None, seg=8, mat="gloss")
    cols = ["#ff7fba", "#ffe14d", "#8fd3ff", "#c79bff", "#8ee08e"]
    for z in S2:
        bunting(t, (x0, ye - 0.12, z * (zz + 0.07)), (x1, ye - 0.12, z * (zz + 0.07)), 0.1, 6, cols, 0.17)
    return t.build()


# ================================================================ the inflatable castle
VP, VY, VB, VW = "#ff86bd", "#ffdf55", "#74c7ff", "#fff4fa"  # vinyl


def valve_seam(t, pts, color, r=0.012):
    t.tube(pts, r, color, None, seg=4, mat="gloss")


def bouncy():
    t = Toy("bouncy")
    cols = [VP, VY, VB]
    # back wall: upright cushions, every other one higher = battlements
    n = 9
    w = 5.4 / n
    for i in range(n):
        x = -2.7 + w * (i + 0.5)
        h = 2.95 if i % 2 == 0 else 2.55
        c = cols[(i * 2) % 3] if i != 4 else VP
        sup(t, (x, h / 2, -1.72), (w * 0.53, h / 2, 0.3), c, (0.28, 0.75), 18, 12)
        if i % 2 == 0:
            t.ball((x, h + 0.06, -1.72), 0.13, cols[(i // 2 + 1) % 3], None, "gloss", seg=12)
    t.puffy("heart", (0, 1.88, -1.44), 0.56, "#ff4f97", None, None, 0.32, "gloss", n=36)
    t.puffy("heart", (0, 1.9, -1.3), 0.34, "#ffb3d6", None, None, 0.24, "gloss", n=28)
    for s in S2:
        t.puffy("star", (s * 1.2, 1.75, -1.42), 0.38, VW, None, rot(rz=s * 10), 0.3, "gloss")
        t.puffy("star", (s * 2.15, 1.95, -1.42), 0.24, VY if s < 0 else VP, None, rot(rz=-s * 12), 0.3, "gloss")
    # low front wall, striped
    n = 5
    for s in S2:
        for i in range(n):
            x = s * (0.78 + 0.39 * (i + 0.5))
            sup(t, (x, 0.525, 1.36), (0.208, 0.525, 0.26), [VP, VW, VY, VW, VB][i], (0.3, 0.75), 16, 10)
        t.tube([(s * 0.8, 1.02, 1.36), (s * 2.72, 1.02, 1.36)], 0.055, VP, None, seg=8, mat="gloss")
    # side walls: lying tubes. The right one opens in the middle for the slide's steps
    for y, c in ((0.24, VB), (0.68, VY), (1.12, VP)):
        sup(t, (-2.88, y, -0.15), (0.27, 0.25, 1.4), c, (0.8, 0.25), 20, 8)
        sup(t, (2.88, y, -0.15), (0.27, 0.25, 1.4), c, (0.8, 0.25), 20, 8)
    # corner turrets
    for x, z, h, r in ((-2.92, -1.72, 3.05, 0.43), (2.92, -1.72, 3.05, 0.43), (-2.92, 1.36, 1.75, 0.36), (2.92, 1.36, 1.75, 0.36)):
        m = 5 if h > 2 else 3
        dy = h / m
        for i in range(m):  # fat rings
            sup(t, (x, dy * (i + 0.5), z), (r, dy * 0.54, r), [VP, VW, VB, VW, VP][i] if m == 5 else [VB, VW, VP][i], (0.5, 1), 18, 8)
        for i in range(6):  # crown of bumps
            a = TAU * i / 6
            t.ball((x + math.cos(a) * r * 0.72, h + 0.05, z + math.sin(a) * r * 0.72), (r * 0.36, r * 0.46, r * 0.36), VY, None, "gloss", seg=10)
        t.ball((x, h + r * 0.62, z), r * 0.62, "#c79bff" if z < 0 else "#ff5fa5", None, "gloss", seg=16)
    # tunnel: soft arches, dark violet inside, reaching under the jumping floor
    def arc(a, rx, z):  # an arch with straight legs down to the ground; u-shape for a = 0..1
        a = np.asarray(a) * (math.pi + 1.6) - 0.8
        up = np.clip(a, 0, math.pi)
        return np.stack([np.cos(up) * rx, 0.56 + np.sin(up) * (rx - 0.05) - np.maximum(np.maximum(-a, a - math.pi), 0) * 0.8, 0 * up + z], 1)
    for i, z in enumerate((1.32, 1.6, 1.88, 2.16)):
        t.tube(arc(np.linspace(0, 1, 25), 0.76, z), 0.18 if i < 3 else 0.2, [VB, VW, VY, VP][i], None, seg=10, mat="gloss")
    ins = ("#4a2a7c", "#2a1450")
    t.grid(lambda u, v: arc(u, 0.55, 0) + np.stack([0 * v, 0 * v, 2.2 - 1.1 * v], 1), 26, 3, lambda u, v, p: mix(ins[0], ins[1], v), mat="skin", centre=lambda p: np.stack([p[:, 0] * 3, 0.5 + (p[:, 1] - 0.5) * 3, p[:, 2]], 1))
    t._put(V((-0.6, 0.015, 1.1), (0.6, 0.015, 1.1), (0.6, 0.015, 2.3), (-0.6, 0.015, 2.3)), [(0, 1, 2, 3)], ins[0], None, "skin", np.tile(V(0, 1, 0), (4, 1)))
    def room(p0, p1, p2, p3, nn):  # inside of the hollow under the floor
        t._put([p0, p1, p2, p3], [(0, 1, 2, 3)], np.tile(hexc(ins[1]), (4, 1)), None, "skin", np.tile(V(*nn), (4, 1)))
    X, y1, y0, zf, zb = 0.75, 0.6, 0.02, 1.12, -0.7
    room((-X, y0, zb), (X, y0, zb), (X, y1, zb), (-X, y1, zb), (0, 0, 1))
    room((-X, y0, zb), (-X, y1, zb), (-X, y1, zf), (-X, y0, zf), (1, 0, 0))
    room((X, y0, zb), (X, y1, zb), (X, y1, zf), (X, y0, zf), (-1, 0, 0))
    room((-X, y1, zb), (X, y1, zb), (X, y1, zf), (-X, y1, zf), (0, -1, 0))
    room((-X, y0, zb), (X, y0, zb), (X, y0, zf), (-X, y0, zf), (0, 1, 0))
    room((-X, y1 - 0.02, zf), (X, y1 - 0.02, zf), (X, 1.12, zf), (-X, 1.12, zf), (0, 0, 1))
    sup(t, (0, 0.98, 1.26), (0.8, 0.24, 0.16), VP, (0.6, 0.4), 20, 8)
    t.puffy("star", (0, 1.28, 2.3), 0.2, VY, None, None, 0.35, "gloss")
    # the slide on the right
    a, b = V(3.0, 2.6, 0), V(5.4, 0.3, 0)
    S = spline([a + V(-0.45, 0.0, 0), a, a + (b - a) * 0.33 + V(0, 0.02, 0), a + (b - a) * 0.7 - V(0, 0.06, 0), b + V(-0.12, 0.03, 0), b + V(0.3, -0.02, 0)], 40)
    d = lambda i: S[i]
    k = np.linspace(0, 1, len(S))
    def lane(u, v):
        q = along(S, u)
        ripple = 0.018 * np.abs(np.sin(u * math.pi * 13)) - 0.018
        return q + np.stack([0 * u, ripple + 0.05 * np.abs(v * 2 - 1) ** 6, (v * 2 - 1) * 0.5], 1)
    t.grid(lane, 78, 6, lambda u, v, p: mix("#8fd6ff", VW, step(-0.1, 0.1, np.sin(u * math.pi * 13))) * 1.0, mat="gloss", centre=lambda p: p - V(0.3, 1, 0))
    for s in S2:
        t.tube(S + V(0, 0.1, s * 0.62), 0.155, VP, None, seg=12, mat="gloss")
        t.ball(S[-1] + V(0.0, 0.1, s * 0.62), 0.155, VP, None, "gloss", seg=12)
        t.ball(S[0] + V(0.0, 0.1, s * 0.62), 0.155, VP, None, "gloss", seg=12)
        for i in range(5):  # stars on the rims
            q = along(S, 0.24 + 0.15 * i)
            t.puffy("star", q + V(0, 0.1, s * 0.765), 0.09, VY, None, rot(ry=0 if s > 0 else 180), 0.3, "gloss")
        # the wedge under it: a side panel and cushions before it
        x = np.linspace(5.45, 3.05, 9)
        slab(t, [(3.05, 0.02), (5.45, 0.02)] + [(a, float(np.interp(a, S[:, 0], S[:, 1])) + 0.03) for a in x], (0, 0, s * 0.46), 0.06, VB, None if s > 0 else np.diag(V(1, 1, -1)), "gloss")
        for i in range(5):
            x = 3.32 + 0.4 * i
            y = float(np.interp(x, S[:, 0], S[:, 1])) - 0.12
            sup(t, (x, y / 2, s * 0.36), (0.215, y / 2 + 0.02, 0.27), [VB, VY, VP, VY, VB][i], (0.3, 0.75), 14, 8)
    # the block one climbs up on, with steps inside
    sup(t, (2.88, 1.75, 0), (0.29, 0.83, 0.62), VY, (0.3, 0.35), 20, 10)
    for i in range(3):
        sup(t, (2.62, 1.25 + 0.42 * i, 0), (0.09, 0.07, 0.42), [VP, VB, VP][i], (0.7, 0.35), 14, 6)
    for z in S2:  # posts to hold on to at the top of the slide
        sup(t, (2.92, 2.9, z * 0.62), (0.16, 0.42, 0.16), VB, (0.4, 1), 12, 8)
        t.ball((2.92, 3.4, z * 0.62), 0.14, VY, None, "gloss", seg=12)
    # base cushion round the foot
    sup(t, (0, 0.13, -1.72), (3.0, 0.15, 0.42), VB, (0.6, 0.2), 24, 6)
    for x, h in ((-1.95, 0.3), (1.95, 0.3)):  # flowers on the front wall
        t.puffy("flower", (x, 0.6, 1.62), 0.23, "#ffffff", None, None, 0.25, "gloss", n=30)
        t.ball((x, 0.6, 1.68), (0.07, 0.07, 0.04), "#ffb52e", None, "gloss", seg=10)
    return t.build()


def bouncyFloor():
    """the jumping cushion alone: same place as `bouncy`, top at y = 0.75; scale y a little to make it wobble"""
    t = Toy("bouncyFloor")
    nx, nz = 9, 4
    def f(u, v):
        x, z = -2.72 + 5.44 * u, -1.52 + 2.72 * v
        q = np.abs(np.sin(u * math.pi * nx)) ** 0.5 * np.abs(np.sin(v * math.pi * nz)) ** 0.5
        return np.stack([x, 0.65 + 0.1 * q, z], 1)
    def col(u, v, p):
        i = (np.clip(u, 0, 0.999) * nx).astype(int) + (np.clip(v, 0, 0.999) * nz).astype(int)
        c = np.where((i % 2 == 0)[:, None], hexc("#ffb7d8"), hexc("#fff0a8"))
        return c * (0.72 + 0.28 * step(0.65, 0.74, p[:, 1]))[:, None]
    t.grid(f, nx * 6, nz * 6, col, mat="gloss", centre=(0, -9, 0))
    for z, n in ((-1.52, -1), (1.2, 1)):
        P = V((-2.72, .66, z), (2.72, .66, z), (2.72, .5, z), (-2.72, .5, z))
        t._put(P, [(0, 1, 2, 3)], VP, None, "gloss", np.tile(V(0, 0, n), (4, 1)))
    return t.build()


# ================================================================ the plum tree
SEATS = [[-1.7, 2.3, 0.5], [1.6, 2.6, 0.5]]
PLUMS = [[-3.0, 4.0, 0.3], [-2.45, 5.0, 0.6], [-1.5, 5.4, 0.8], [-0.6, 4.6, 1.0], [0.3, 5.3, 1.0], [1.2, 4.9, 0.9], [2.1, 5.2, 0.7], [2.9, 4.5, 0.4],
         [-3.2, 3.2, 0.0], [3.2, 3.7, 0.0], [0.0, 3.8, 0.8], [-0.5, 3.2, 0.4], [0.45, 3.1, 0.4], [-2.5, 4.35, 0.6], [2.4, 4.3, 0.6], [-0.4, 5.75, 0.6]]
_CROWN = [((0, 4.5, -0.6), (1.5, 1.2, 0.95)), ((-1.6, 4.7, -0.6), (1.2, 0.95, 0.85)), ((1.6, 4.85, -0.6), (1.2, 0.95, 0.85)),  # the inside
          ((-0.6, 4.35, 0.15), 0.66), ((0.55, 4.25, 0.12), 0.62), ((0.05, 4.95, 0.2), 0.7), ((-0.85, 5.35, 0.0), 0.66), ((0.5, 5.6, -0.3), 0.72), ((-0.4, 5.75, -0.5), 0.6), ((1.35, 5.3, 0.0), 0.7),
          ((1.75, 4.62, 0.15), 0.6), ((-1.75, 4.55, 0.15), 0.62), ((-1.85, 5.2, -0.2), 0.66), ((2.35, 5.1, -0.25), 0.68), ((-2.75, 4.7, -0.35), 0.64), ((3.0, 4.6, -0.45), 0.62), ((-2.85, 3.95, -0.6), 0.72),
          ((2.85, 3.9, -0.7), 0.7), ((-2.75, 3.15, -1.0), 0.62), ((2.8, 3.35, -1.05), 0.6), ((-1.7, 3.6, -1.15), (0.85, 0.8, 0.55)), ((1.65, 3.85, -1.15), (0.85, 0.75, 0.55)), ((0, 3.6, -0.8), (0.9, 0.7, 0.7))]


def _seatfree(p):
    """distance to the room kept free for the two girls"""
    d = np.full(len(p), 9.0, dtype=F)
    for x, y, z in SEATS:
        d = np.minimum(d, box((x, y + 0.8, z + 0.75), (0.62, 0.95, 1.2), 0.25)(p))
    return d


def plumTree():
    t = Toy("plumTree")
    trunk = [cap((0, 0, 0), (0.06, 1.2, 0), 0.42, 0.33), cap((0.06, 1.2, 0), (0, 2.3, -0.1), 0.33, 0.3), cap((0, 2.2, -0.1), (0.05, 3.8, -0.4), 0.28, 0.17),
             cap((0, 1.65, 0), (-0.85, 2.05, 0.4), 0.24, 0.185), cap((-0.85, 2.05, 0.4), (-1.75, 2.13, 0.5), 0.185, 0.165), cap((-1.75, 2.13, 0.5), (-2.5, 2.3, 0.35), 0.165, 0.11), cap((-2.5, 2.3, 0.35), (-2.7, 3.2, -0.95), 0.11, 0.06),
             cap((0.02, 1.95, 0), (0.8, 2.32, 0.4), 0.23, 0.185), cap((0.8, 2.32, 0.4), (1.65, 2.43, 0.5), 0.185, 0.165), cap((1.65, 2.43, 0.5), (2.4, 2.6, 0.35), 0.165, 0.11), cap((2.4, 2.6, 0.35), (2.7, 3.5, -0.95), 0.11, 0.06),
             cap((0, 2.7, -0.2), (-1.4, 4.0, -0.8), 0.17, 0.08), cap((0, 2.8, -0.2), (1.4, 4.2, -0.8), 0.17, 0.08)]
    for a in (0.5, 1.7, 2.8, 4.0, 5.3):
        trunk.append(cap((math.cos(a) * 0.2, 0.3, math.sin(a) * 0.2), (math.cos(a) * 0.78, -0.02, math.sin(a) * 0.72), 0.2, 0.08))
    f0 = union(*trunk, k=0.16)
    def bark(p):
        a = np.arctan2(p[:, 2], p[:, 0])
        up = 1 - step(1.3, 2.0, p[:, 1])
        return f0(p) + 0.014 * np.sin(a * 9 + 1.5 * np.sin(p[:, 1] * 3)) * up
    groove = lambda p: 0.5 * (1 - step(1.3, 2.0, p[:, 1])) * step(0.2, 0.9, np.sin(np.arctan2(p[:, 2], p[:, 0]) * 9 + 1.5 * np.sin(p[:, 1] * 3)))
    t.shape(ground(bark), "#b57a55", vox=0.07, adapt=0.0, lo=(-3.2, 0, -1.2), hi=(3.2, 4.4, 1.1), paint=[("#d29a70", lambda p: step(0.6, 2.6, p[:, 1])), ("#875338", groove)])
    # curly cheeks of a friendly knot, and a heart carved into the trunk
    p, n = onto(bark, 0.04, 1.12)
    t.puffy("heart", p - n * 0.02, 0.15, "#ff9fc4", None, face_to(n), 0.3, "skin")
    f = union(*[ell(c, r) for c, r in _CROWN], k=0.07)
    crown = lambda p: smax(f(p) + 0.05 * np.sin(p[:, 0] * 5) * np.sin(p[:, 1] * 5.3 + 1) * np.sin(p[:, 2] * 5), -_seatfree(p), 0.12)
    lo, hi = (-3.9, 2.2, -2.0), (3.9, 6.3, 1.2)
    t.shape(crown, "#3f9a55", vox=0.15, adapt=0.0, lo=lo, hi=hi, paint=[("#69bf63", lambda p: step(3.2, 5.8, p[:, 1]))])
    P, N = surface(crown, lo, hi, 5000, 0.055, 3, keep=lambda p: p[:, 2] > -1.45)
    # in the light: yellow-green; low and inside: deep green
    k = np.clip(0.5 * N[:, 1] + 0.25 * N[:, 2] + 0.18 * (P[:, 1] - 4.2) + 0.3, 0, 1)
    rng = np.random.default_rng(1)
    near = sum(np.maximum(0.28 - np.abs(crown(P + N * h)) / h, 0) for h in (0.2, 0.35))  # something else close in front: a hollow
    k = np.clip(k - 1.6 * near + rng.uniform(-0.15, 0.15, len(k)), 0, 1)
    for i, c in enumerate([("#2f8a50", "#46a558"), ("#46a558", "#66bd5f"), ("#66bd5f", "#8fd36b"), ("#8fd36b", "#c4ec86")]):
        m = (k >= i / 4) & (k < (i + 1) / 4 + (i == 3))
        leaves(t, P[m], N[m], 0.25, c, i, down=0.55)
    # small twigs with leaves on the sitting branches, away from the seats
    for q, r in (((-2.45, 2.42, 0.4), 0.2), ((2.38, 2.72, 0.4), 0.2), ((-0.75, 2.2, 0.55), 0.13), ((0.72, 2.45, 0.55), 0.13)):
        g = ell(q, r)
        p, n = surface(g, V(*q) - r, V(*q) + r, 26, 0.05, 4)
        leaves(t, V(*q) + (p - V(*q)) * 0.6, n, 0.2, (GREEN, LIME), 5, down=0.2)
    return t.build()


def _plum(t, c, r, R=None, seg=12, stalk=True, seed=0):
    """plum round c: a ball with a crease and a pale bloom"""
    R = np.eye(3, dtype=F) if R is None else R
    def f(u, v):
        a, b = u * TAU, math.pi * v
        s = np.sin(b)
        crease = 1 - 0.1 * np.exp(-((((u - 0.25) + 0.5) % 1 - 0.5) / 0.06) ** 2) * s
        return at(np.stack([np.cos(a) * s * crease, -np.cos(b) * 1.14 - 0.0 * s, np.sin(a) * s * crease], 1) * r, c, R)
    def col(u, v, p):
        g = np.exp(-((((u - 0.25) + 0.5) % 1 - 0.5) / 0.035) ** 2)
        return mix(mix("#6a2fa8", "#a566d8", step(0.3, 0.95, v) * 0.8 + 0.2 * np.sin(u * 19 + v * 9) ** 2), "#4c1f80", g * 0.8)
    t.grid(f, seg, 8, col, None, "gloss", closed=True, centre=c)
    if stalk:
        up = R @ V(0, 1, 0)
        t.tube([V(*c) + up * r * 1.08, V(*c) + up * r * 1.3 + V(0.01, 0, 0), V(*c) + up * r * 1.6], r * 0.08, "#8a5a36", None, seg=5)


def plum():
    t = Toy("plum")
    _plum(t, (0, -0.186, 0), 0.1, seg=16, stalk=False)
    t.tube([(0, 0, 0), (0.008, -0.04, 0), (0, -0.085, 0)], 0.009, "#8a5a36", None, seg=5)
    t.puffy("leaf", (0.06, -0.025, 0.012), 0.075, "#6cc65f", None, rot(rx=-15, rz=-68), 0.12, "satin", n=10, tip="#a4e07a")
    t.puffy("leaf", (0.06, -0.025, 0.012), 0.075, "#58b356", None, rot(ry=180) @ rot(rx=15, rz=68), 0.05, "satin", n=10)
    return t.build()


def basket():
    t = Toy("basket")
    n = 20
    def weave(u, v):
        r = 0.18 + 0.065 * v + 0.012 * np.sin(v * math.pi)
        r = r + 0.0085 * np.sin(u * TAU * n) * np.where((v * 7).astype(int) % 2 == 0, 1, -1) * np.abs(np.sin(v * 7 * math.pi)) ** 0.5
        a = u * TAU
        return np.stack([np.cos(a) * r, 0.02 + 0.25 * v, np.sin(a) * r], 1)
    def col(u, v, p):
        k = np.sin(u * TAU * n) * np.where((v * 7).astype(int) % 2 == 0, 1, -1)
        return mix("#b87a45", "#eec08a", step(-0.8, 0.8, k)) * (0.72 + 0.28 * np.abs(np.sin(v * 7 * math.pi)) ** 0.5)[:, None]
    t.grid(weave, n * 4, 21, col, None, "skin", closed=True, centre=lambda p: p * V(0, 1, 0))
    lathe(t, [(0.0, 0.2), (0.225, 0.215)], "#6b4427", seg=20)
    for y, r in ((0.02, 0.185), (0.275, 0.247)):  # plaited rims
        for k in (0, 1):
            a = np.arange(48) / 48 * TAU
            t.tube(np.stack([np.cos(a) * (r + 0.01 * np.cos(a * 12 + k * math.pi)), y + 0.012 * np.sin(a * 12 + k * math.pi), np.sin(a) * (r + 0.01 * np.cos(a * 12 + k * math.pi))], 1), 0.014, ["#d9a066", "#c48a52"][k], None, seg=5, closed=True)
    # gingham ribbon round the middle
    def rib(u, v):
        a = u * TAU
        r = 0.226 + 0.02 * v + 0.004 * np.sin(v * math.pi)
        return np.stack([np.cos(a) * r, 0.135 + 0.075 * v, np.sin(a) * r], 1)
    def check(u, v, p):
        a, b = (np.floor(u * 56 + 1e-3) % 2), (np.floor(v * 5.98) % 2)
        return mix("#fff6fb", "#ff5f9f", (a + b) / 2)
    nu = 56
    for i in (0,):  # each check has its own corners, so that the pattern stays crisp
        pts, nor, colr, faces = [], [], [], []
        for a in range(nu):
            for b in range(3):
                u, v = np.array([a, a + 1, a + 1, a]) / nu, np.array([b, b, b + 1, b + 1]) / 3
                p = rib(u, v); s = len(pts)
                pts += list(p); nor += list(unit(p * V(1, 0, 1))); faces.append((s, s + 1, s + 2, s + 3))
                colr += [mix("#fffafd", "#ff5f9f", V((a % 2 + b % 2) / 2))[0]] * 4
        t._put(pts, faces, np.array(colr), None, "satin", nor)
    t.bow((0.0, 0.172, 0.245), 0.1, "#ff6fae", tails=0.95, edge="#fff3f9", knot="#ff5f9f")
    a = np.linspace(0, math.pi, 22)
    for k in (0, 1):
        tw = a * 11 + k * math.pi
        t.tube(np.stack([np.cos(a) * 0.236, 0.27 + np.sin(a) * 0.3 + 0.012 * np.sin(tw), 0.014 * np.cos(tw)], 1), 0.015, ["#d9a066", "#c48a52"][k], None, seg=6)
    rng = np.random.default_rng(4)
    for i, (x, z, y) in enumerate([(0.0, 0.14, .28), (0.13, 0.07, .28), (0.14, -0.07, .28), (0, -0.14, .28), (-0.13, -0.07, .28), (-0.13, 0.08, .28), (0.02, 0.01, .345), (0.09, 0.02, .33), (-0.07, 0.05, .335), (-0.03, -0.07, .335)]):
        _plum(t, (x, y, z), 0.062, rot(rx=rng.uniform(-60, 40), rz=rng.uniform(-60, 60)), 12, True)
    leaves(t, [(0.17, 0.3, 0.1), (-0.16, 0.3, 0.12), (0.05, 0.36, 0.1), (-0.1, 0.36, -0.02), (0.1, 0.36, -0.06)], [(1, 1, 1), (-1, 1, 1), (0, 1, 1), (-1, 2, 0), (1, 2, 0)], 0.11, ("#58b356", LIME), 2)
    return t.build()


# ================================================================ the cottages
def _house(name, roof, wall, door, trim, theme, seed):
    t = Toy(name)
    I = np.eye(3, dtype=F)
    W, D = 1.02, 0.72
    w = fade(mix(wall, "#c98fae", 0.35), hexc(wall), -0.1, 0.8)
    rbox(t, (0, 0.62, 0), (W, 0.62, D), lambda p: w(p) * (1 - 0.14 * step(1.0, 1.24, p[:, 1]))[:, None], 0.05)
    rbox(t, (0, 0.08, 0), (W + 0.05, 0.08, D + 0.05), "#e9dcee", 0.035)
    rng = np.random.default_rng(seed)
    P = [(x, y, D) for x, y in [(-.93, .42), (.93, .3), (-.4, 1.12), (.92, 1.08), (-.9, 1.05), (.42, .22), (-.38, .3)]]
    stones(t, P, np.tile(V(0, 0, 1), (len(P), 1)), 0.08, 0.05, (trim, WHITE), seed)
    # roof: ridge along x, swinging out over the eaves
    prof = spline([(0, 2.28, 0.0), (0, 1.95, 0.27), (0, 1.55, 0.58), (0, 1.26, 0.86), (0, 1.13, 1.06)], 30)
    X = W + 0.2
    for s in S2:
        gab = [(-D, 1.2), (D, 1.2), (0.3, 1.88), (0, 2.2), (-0.3, 1.88)]
        slab(t, gab, (s * (W - 0.05), 0, 0), 0.04, wall, rot(ry=90 * s), bevel=0.01, sharp=True)
        slab(t, outline("heart", 18) * 0.13 + V(0, 1.6), (s * (W - 0.02), 0, 0), 0.03, trim, rot(ry=90 * s), bevel=0.01)
        flip = V(1, 1, s)
        rows = 8
        q = along(prof, np.linspace(0, 1, rows + 1)) * flip
        PP, DD, SS, NN = [], [], [], []
        n = 11
        for i in range(rows):
            d = unit(q[i + 1] - q[i])
            nn = unit(np.cross(V(1, 0, 0), d)) ; nn = nn if nn[1] > 0 else -nn
            m = n if i % 2 else n - 1
            for j in range(m):
                PP.append(q[i] - d * 0.02 + V((j - (m - 1) / 2) * 2 * X / n, 0, 0)); DD.append(d); SS.append(V(1, 0, 0)); NN.append(nn)
        L = np.linalg.norm(q[1] - q[0])
        c1 = hexc(roof)
        lo_, hi_ = mix(roof, "#6a5fb0", 0.12), mix(roof, "#ffffff", 0.28)
        tiles(t, PP, DD, SS, NN, X / n * 1.03, L * 1.22, (lo_, hi_), seed + s, "skin", 0.045)
        t.grid(lambda u, v: along(prof, v) * flip * V(1, 1, 1) + np.stack([(u * 2 - 1) * X * 0.985, 0 * u - 0.012, 0 * u], 1), 1, 8, lambda u, v, p: np.tile(mix(roof, "#50408a", 0.4), (len(p), 1)), None, "satin", centre=(0, 0.6, 0))
        for e in S2:  # barge boards
            t.tube(along(prof, np.linspace(0, 1, 9)) * flip + V(e * X, -0.01, 0), 0.042, WHITE, None, seg=6)
            t.ball(prof[-1] * flip + V(e * X, -0.01, 0), 0.055, WHITE, None, seg=8)
    t.tube([(x, 2.3, 0) for x in np.linspace(-X - 0.02, X + 0.02, 3)], 0.06, WHITE, None, seg=8)
    for e in S2:
        t.ball((e * (X + 0.02), 2.3, 0), 0.075, trim, None, "gloss", seg=8)
    # chimney
    rbox(t, (0.66, 2.24, -0.22), (0.13, 0.28, 0.13), wall, 0.03)
    rbox(t, (0.66, 2.53, -0.22), (0.17, 0.045, 0.17), WHITE, 0.025)
    lathe(t, [(0.075, 2.57), (0.085, 2.64), (0.06, 2.65), (0.05, 2.6), (0.0, 2.6)], "#8a5f78", (0.66, 0, -0.22), 10)
    # dormer
    zf = 0.8
    A = [(-0.3, 1.2), (0.3, 1.2), (0.3, 1.78), (0, 2.06), (-0.3, 1.78)]
    slab(t, A, (0, 0, 0.15), zf - 0.15, wall, None, bevel=0.015, sharp=True)
    for s in S2:
        a = math.degrees(math.atan2(0.28, 0.3))
        rbox(t, (s * 0.185, 1.945, 0.48), (0.265, 0.03, 0.42), lambda p: np.tile(np.clip(hexc(roof) * 0.95, 0, 1), (len(p), 1)), 0.025, R=rot(rz=-s * a))
        t.tube([(0, 2.135, 0.905), (s * 0.4, 1.77, 0.905)], 0.034, WHITE, None, seg=6)
    c = V(0, 1.68, zf)
    slab(t, outline("round", 18) * 0.17, c - V(0, 0, 0.01), 0.02, fade("#8fd0f8", "#e2f6ff", 1.5, 1.85), None, "gloss", 0.004)
    a = np.arange(18) / 18 * TAU
    t.tube(np.stack([np.cos(a) * 0.18, np.sin(a) * 0.18, 0 * a + 0.01], 1) + c, 0.03, trim, None, seg=6, closed=True)
    # door
    y0 = 0.12
    lathe(t, [(0.44, 0), (0.44, 0.09), (0.41, 0.12), None, (0.41, 0.12), (0, 0.12)], "#f3e6f4", (0, 0, D), 20)
    A = arch(0.5, 0.86, 8, y0)
    slab(t, A, (0, 0, D - 0.01), 0.04, fade(mix(door, "#503050", 0.25), hexc(door), 0.1, 0.8), bevel=0.012)
    for x in (-0.085, 0.085):
        rbox(t, (x, y0 + 0.4, D + 0.03), (0.007, 0.4, 0.004), lambda p: np.tile(mix(door, "#503050", 0.35), (len(p), 1)), 0.003)
    t.tube(flat3(edge(A), D + 0.02), 0.045, WHITE, None, seg=6)
    if theme == "lenna":
        t.puffy("heart", (0, y0 + 0.6, D + 0.028), 0.085, "#d8f3ff", None, None, 0.25, "gloss", n=18)
    t.ball((0.17, y0 + 0.38, D + 0.055), 0.03, GOLD, None, "metal", seg=8)
    kinds = {"lenna": [("#ff6fae", "#ffc0dc"), ("#ffd23f", "#fff0a0"), ("#ff8a5c", "#ffc9a8")], "mia": [("#6fb8ff", "#d3ecff"), ("#ffffff", "#ffffff"), ("#8fe0e8", "#d8fbff")],
             "eliise": [("#a874ff", "#dcc4ff"), ("#ffffff", "#fff"[:1] + "ffffff"), ("#7f8cff", "#cfd4ff")], "kertu": [("#ffc21f", "#ffec8a"), ("#ff9a3d", "#ffd59a"), ("#ffffff", "#fff8d8")]}[theme]
    for s in S2:
        window(t, (s * 0.66, 0.55, D), I, 0.36, 0.5, seed + s, shutter=None, r=0.028, n=6, kinds=kinds)
    THEMES[theme](t, D, zf, trim)
    return t.build()


def _sea(t, D, zf, trim):
    """ice and sea: icicles along the eaves, a snowflake, snow on the ridge, a shell and starfish"""
    n = 19
    for i in range(n):
        x = -1.17 + 2.34 * i / (n - 1)
        L = 0.1 + 0.09 * abs(math.sin(i * 2.4))
        lathe(t, [(0.0, -L), (0.02, -L * 0.45), (0.036, 0)], fade("#ffffff", "#bfeaff", 0.95, 1.12), (x, 1.12, 1.07), 6, "gloss")
    c = V(0, 1.68, zf + 0.03)
    for k in range(3):
        R = rot(rz=60 * k)
        rbox(t, c, (0.012, 0.145, 0.01), WHITE, 0.006, R=R)
        for s in S2:
            for e in S2:
                rbox(t, c + R @ V(e * 0.03, s * 0.095, 0), (0.007, 0.038, 0.008), WHITE, 0.004, R=R @ rot(rz=-e * s * 45))
    for i in range(6):  # snow cushions on the ridge
        t.ball((-1.0 + 0.4 * i, 2.33, 0), (0.24, 0.07, 0.12), "#ffffff", None, seg=10)
    for i in range(7):  # scallop shell over the door
        a = math.radians(-60 + 20 * i)
        t.ball(V(0, 0.68, D + 0.045) + V(math.sin(a) * 0.075, math.cos(a) * 0.075, 0), (0.024, 0.085, 0.024), ["#ff9fcb", "#ffd0e6"][i % 2], None, "pearl", R=rot(rz=-math.degrees(a)), seg=8)
    t.ball((0, 0.675, D + 0.07), 0.028, "#ffffff", None, "pearl", seg=8)
    for x, y in ((-0.36, 0.62), (0.36, 0.86)):
        t.puffy("star", (x, y, D), 0.075, "#ffb45e", None, rot(rz=x * 40), 0.4, "skin")
    for s in S2:  # a wavy blue band at the foot
        xs = np.linspace(0.34, 0.98, 14)
        t.tube(np.stack([s * xs, 0.24 + 0.025 * np.sin(xs * 38), 0 * xs + D + 0.012], 1), 0.018, "#4fb4fb", None, seg=5, mat="gloss")


def _flowers(t, D, zf, trim):
    f = lambda q: np.tile(V(0, 0, 1), (len(q), 1))
    cols = [("#ff6fae", "#ffc0dc"), ("#ffd23f", "#fff0a0"), ("#ffffff", "#ffffff"), ("#c79bff", "#e8d6ff")]
    vine(t, [(-0.36, 0.05, D + 0.05), (-0.35, 0.5, D + 0.03), (-0.28, 0.95, D + 0.04), (0, 1.1, D + 0.05), (0.28, 0.95, D + 0.04), (0.35, 0.5, D + 0.03), (0.36, 0.05, D + 0.05)], f, 70, 0.1, 3, rosesn=13, rr=0.062, spread=0.05, cols=cols, r=0.014)
    P, N = [], []
    for x, k in ((-0.95, .55), (-0.6, .75), (-0.72, .3), (0.62, .45), (0.95, .75), (0.85, .25), (0.5, .85)):  # flowers sown on the roof
        z = 0.06 + 0.98 * k
        P.append((x, float(np.interp(z, [0, .27, .58, .86, 1.06], [2.28, 1.95, 1.55, 1.26, 1.13])) + 0.06, z)); N.append((0, 1, 1))
    blooms(t, P, N, 0.14, ["#ff8fc4", "#ffffff", "#ffe14d"], 4, eye="#ff9a3d", petals=6, full=True)
    t.puffy("flower", (0, 2.17, 0.92), 0.13, "#ff8fc4", None, None, 0.3, n=30)
    t.ball((0, 2.17, 0.965), (0.045, 0.045, 0.03), "#ffd84d", None, seg=8)
    for s in S2:
        lathe(t, [(0.09, 0), (0.12, 0.17), (0.135, 0.17), (0.135, 0.21), None, (0.12, 0.2), (0, 0.2)], "#ff9a6b", (s * 0.62, 0, D + 0.22), 10)
        a = np.arange(10) / 10 * TAU
        c = V(s * 0.62, 0.24, D + 0.22)
        leaves(t, np.tile(c, (12, 1)), np.random.default_rng(3).normal(size=(12, 3)) * V(1, .3, 1) + V(0, 1, 0), 0.16, (GREEN, LIME), 3, down=-0.6)
        roses(t, c + V(0, 0.11, 0) + np.array([(0, .06, 0), (.08, 0, .04), (-.08, 0, .04), (0, .0, .09)], dtype=F), [(0, 1, .6), (1, 1, 1), (-1, 1, 1), (0, .6, 1)], 0.07, 6, cols)


def moon(t, c, r, R=None, color=GOLD, thick=0.3, mat="metal"):
    a, b = np.linspace(2.2, -2.2, 15), np.linspace(-1, 1, 11)[1:-1]
    out = np.stack([-np.cos(a), np.sin(a)], 1)
    A = np.concatenate([out, np.stack([out[0][0] - np.sqrt(1 - b * b), b * out[0][1]], 1)])
    slab(t, A * r, c, r * thick * 0.5, color, R, mat, r * 0.05, both=True)


def _night(t, D, zf, trim):
    for i, (x, k) in enumerate([(-0.98, .8), (-0.62, .5), (-0.95, .28), (0.65, .72), (0.98, .45), (0.6, .3)]):
        z = 1.0 * k
        y = float(np.interp(z, [0, .27, .58, .86, 1.06], [2.28, 1.95, 1.55, 1.26, 1.13])) + 0.06
        t.puffy("star", (x, y, z), 0.105, GOLD, None, face_to((0, 0.75, 0.65)) @ rot(rz=i * 23), 0.3, "metal")
    lathe(t, [(0.05, 2.32), (0.02, 2.38), (0.016, 2.44)], GOLD, (0, 0, 0), 8, "metal")
    moon(t, (0.04, 2.57, 0), 0.17, rot(rz=-18), thick=0.4)
    c = V(0, 1.68, zf + 0.012)
    moon(t, c, 0.11, rot(rz=-18), "#fff0a0", 0.3, "gloss")
    t.puffy("star", (0, 0.72, D + 0.03), 0.11, GOLD, None, None, 0.35, "metal")
    for x, y in ((-0.13, 0.55), (0.13, 0.87), (0.1, 0.5)):
        t.ball((x, y, D + 0.03), 0.013, GOLD, None, "metal", seg=6)
    for s in S2:  # a hanging star lantern on each side of the door
        t.tube([(s * 0.4, 1.0, D), (s * 0.4, 1.02, D + 0.12), (s * 0.4, 0.95, D + 0.15)], 0.011, GOLD, None, seg=5, mat="metal")
        for r_ in (0, 180):
            t.puffy("star", (s * 0.4, 0.88, D + 0.15), 0.08, "#fff0a0", None, rot(ry=r_), 0.4, "glow")


def _sun(t, D, zf, trim):
    c = V(0, 0.73, D + 0.03)
    t.ball(c, (0.095, 0.095, 0.05), "#ffd23f", None, "gloss", seg=14)
    for i in range(11):
        a = TAU * i / 11
        t.puffy("drop", c + V(math.cos(a) * 0.145, math.sin(a) * 0.145, 0), 0.045, "#ffa92e" if i % 2 else "#ffd23f", None, rot(rz=math.degrees(a) - 90), 0.3, "gloss", n=8)
    for s in S2:
        t.ball(c + V(s * 0.032, 0.015, 0.045), 0.011, "#5a3a2a", None, "gloss", seg=6)
    t.tube([c + V(x, -0.02 - 0.02 * math.cos(x * 34), 0.05) for x in np.linspace(-0.04, 0.04, 6)], 0.007, "#d8553a", None, seg=4)
    # sun rays in the dormer window
    for k in range(4):
        rbox(t, (0, 1.68, zf + 0.014), (0.009, 0.165, 0.008), "#fff3b8", 0.005, R=rot(rz=45 * k))
    # beehive beside the door
    h = V(0.5, 0, D + 0.32)
    rbox(t, h + V(0, 0.07, 0), (0.19, 0.03, 0.17), "#c98f5a", 0.02)
    for i, r in enumerate((0.15, 0.158, 0.15, 0.125, 0.085)):
        lathe(t, [(r - 0.02, 0.1 + i * 0.062), (r, 0.115 + i * 0.062), (r, 0.145 + i * 0.062), (r - 0.025, 0.166 + i * 0.062), (0.0, 0.17 + i * 0.062)], "#ffcf5a" if i % 2 else "#f3b23e", h, 14)
    t.ball(h + V(0, 0.18, 0.148), (0.04, 0.045, 0.02), "#6b4427", None, seg=8)
    for x, y, z, a in ((0.36, 0.52, D + 0.42, 20), (0.68, 0.62, D + 0.3, 160), (-0.45, 1.86, 0.62, 30), (0.52, 2.1, 0.45, 200)):
        bee(t, (x, y, z), 0.05, a)


def bee(t, c, r, yaw):
    R = rot(ry=yaw)
    for i in range(3):
        t.ball(V(*c) + R @ V((i - 1) * r * 0.62, 0, 0), (r * 0.52, r * (0.85, 1, 0.75)[i], r * (0.85, 1, 0.75)[i]), ["#ffd23f", "#4a3328", "#ffd23f"][i], None, "gloss", R=R, seg=8)
    t.ball(V(*c) + R @ V(r * 1.25, r * 0.1, 0), r * 0.55, "#4a3328", None, "gloss", seg=8)
    for s in S2:
        t.ball(V(*c) + R @ V(0, r * 1.15, s * r * 0.55), (r * 0.45, r * 0.75, r * 0.12), "#e8f8ff", None, "gloss", R=R @ rot(rx=s * 35), seg=6)


THEMES = {"mia": _sea, "lenna": _flowers, "eliise": _night, "kertu": _sun}


# ================================================================ things that grow
def _tree(name, dark, light, kind):
    t = Toy(name)
    trunk = ground(union(cap((0, 0, 0), (0.04, 1.35, 0), 0.17, 0.1), cap((0.03, 0.95, 0), (0.42, 1.5, 0.05), 0.075, 0.05), cap((0.03, 1.1, 0), (-0.38, 1.55, 0.05), 0.07, 0.05), ell((0, 0, 0), (0.29, 0.12, 0.29)), k=0.16))
    t.shape(trunk, "#b98260", vox=0.075, adapt=0.1, lo=(-.5, 0, -.35), hi=(.5, 1.6, .35), paint=[("#d6a27c", lambda p: step(0.2, 1.3, p[:, 1]))])
    bl = [((0, 2.0, 0), 0.76), ((-0.6, 1.75, 0.1), 0.5), ((0.62, 1.78, 0.05), 0.52), ((0.05, 2.55, -0.02), 0.5), ((0.1, 1.72, 0.42), 0.44), ((-0.32, 2.3, 0.2), 0.45)]
    f = union(*[ell(c, r) for c, r in bl], k=0.12)
    lo, hi = (-1.2, 1.1, -0.9), (1.25, 3.1, 1.0)
    t.shape(f, dark, vox=0.14, adapt=0.0, lo=lo, hi=hi, paint=[(light, lambda p: 0.7 * step(1.5, 2.9, p[:, 1]))])
    if kind == "leaf":
        P, N = surface(f, lo, hi, 530, 0.06, 1, gap=0.06)
        k = P[:, 1] + N[:, 1] * 0.4 > 2.1
        leaves(t, P[k], N[k], 0.2, (GREEN, "#b5ea88"), 1); leaves(t, P[~k], N[~k], 0.2, (DARK, "#7fd06a"), 2)
        q, n = surface(f, lo, hi, 14, 0.08, 5, gap=0.42)
        blooms(t, q + n * 0.08, n, 0.085, ["#ffffff", "#ffd3e8"], 1)
    else:
        P, N = surface(f, lo, hi, 130, 0.06, 1, gap=0.135)
        blooms(t, P + N * 0.02, N, 0.12, ["#ffd9ea", "#ffc2de", "#ffffff", "#ffaed3"], 1, eye="#ff6fae")
        P, N = surface(f, lo, hi, 230, 0.06, 7)
        leaves(t, P, N, 0.15, ("#ff9ccb", "#ffe3f0"), 3); leaves(t, P[:50], N[:50], 0.17, (GREEN, LIME), 4)
    return t.build()


def bush():
    t = Toy("bush")
    bl = [((0, 0.4, 0), 0.52), ((-0.58, 0.3, 0.05), 0.4), ((0.58, 0.32, 0), 0.42), ((0.25, 0.64, -0.05), 0.38), ((-0.28, 0.58, 0.02), 0.38)]
    f = ground(union(*[ell(c, r) for c, r in bl], k=0.1))
    lo, hi = (-1.05, 0, -0.6), (1.05, 1.1, 0.6)
    t.shape(f, "#46a55a", vox=0.11, adapt=0.0, lo=lo, hi=hi, paint=[("#7ccf6a", lambda p: step(0.1, 0.95, p[:, 1]))])
    P, N = surface(f, lo, hi, 260, 0.05, 1, keep=lambda p: p[:, 1] > 0.08, gap=0.06)
    leaves(t, P, N, 0.17, (GREEN, LIME), 1)
    q, n = surface(f, lo, hi, 13, 0.05, 6, keep=lambda p: (p[:, 1] > 0.25) & (p[:, 2] > -0.2), gap=0.27)
    roses(t, q + n * 0.03, n, 0.1, 2)
    return t.build()


def hedge():
    t = Toy("hedge")
    f0 = box((0, 0.4, 0), (1.0, 0.4, 0.26), 0.1)
    c = fade("#3f9a55", "#7ccf6a", 0.0, 0.8)
    nx = 10
    rbox(t, (0, 0.4, 0), (0.98, 0.39, 0.25), c, 0.09)
    lo, hi = (-1.0, 0, -0.27), (1.0, 0.8, 0.27)
    P, N = surface(f0, lo, hi, 470, 0.03, 1, keep=lambda p: p[:, 1] > 0.04)
    leaves(t, P - N * 0.02, N, 0.13, (GREEN, LIME), 1, stick=0.3)
    q, n = surface(f0, lo, hi, 13, 0.04, 9, keep=lambda p: (p[:, 1] > 0.15) & (np.abs(p[:, 0]) < 0.93), gap=0.27)
    roses(t, q + n * 0.03, n, 0.085, 2)
    return t.build()


def grass():
    t = Toy("grass")
    rng = np.random.default_rng(3)
    pts, nor, col, faces = [], [], [], []
    for i in range(9):
        a = TAU * i / 9 + rng.uniform(-0.3, 0.3)
        d = V(math.cos(a), 0, math.sin(a))
        s = V(-d[2], 0, d[0])
        h, lean, w = rng.uniform(0.15, 0.27), rng.uniform(0.04, 0.12), 0.017
        b = len(pts)
        o = d * 0.02
        q = [o - s * w, o + s * w, o + d * lean * 0.3 + V(0, h * 0.55, 0) - s * w * 0.8, o + d * lean * 0.3 + V(0, h * 0.55, 0) + s * w * 0.8, o + d * lean + V(0, h, 0)]
        pts += q; nor += [unit(d * 0.5 + V(0, 1, 0))] * 5
        c = mix("#5fba56", "#8fd968", rng.uniform())
        col += [c * 0.6, c * 0.6, c, c, np.clip(c * 1.25, 0, 1)]
        faces += [(b, b + 1, b + 3, b + 2), (b + 2, b + 3, b + 4)]
    t._put(pts, faces, np.array(col), None, "satin", nor)
    return t.build()


def _flower(name, col, tip, eye, h, petals=6, kind="oval"):
    t = Toy(name)
    t.tube([(0, 0, 0), (0.015, h * 0.5, 0), (0, h, 0.02)], 0.011, "#57b255", None, seg=4, caps=False)
    leaves(t, [(0, h * 0.18, 0), (0, h * 0.25, 0), (0, h * 0.05, 0)], [(1, 0.8, 0.4), (-1, 0.8, 0.5), (0.2, 0.8, 1)], 0.13, ("#4fae55", LIME), 1, down=-1.2, soft=0.3, wide=0.2)
    R = rot(rx=-38)
    c = V(0, h, 0.025)
    for i in range(petals):
        a = TAU * i / petals
        rr = 0.055
        A = outline(kind, 6) * V(0.95, 1) if kind == "oval" else outline(kind, 8)
        Rp = R @ rot(rz=math.degrees(a) - 90) @ rot(rx=16)
        m = len(A)
        q = np.concatenate([flat3(A) * rr, [[0, 0, rr * 0.28]], [[0, 0, -rr * 0.15]]])
        n = np.concatenate([unit(flat3(A * 0.55, 1)), [[0, 0, 1]], [[0, 0, -1]]])
        cc = np.concatenate([mix(col, tip, step(-0.6, 0.9, A[:, 1])), hexc(col)[None], hexc(col)[None] * 0.8])
        t._put(at(q, c + R @ V(math.cos(a) * 0.062, math.sin(a) * 0.062, 0.0), Rp), [(j, (j + 1) % m, m) for j in range(m)] + [((j + 1) % m, j, m + 1) for j in range(m)], cc, None, "satin", n @ Rp.T)
    t.ball(c + R @ V(0, 0, 0.018), (0.034, 0.034, 0.022), eye, None, "skin", R=R, seg=8)
    return t.build()


def tulips():
    t = Toy("tulips")
    for i, (x, z, h, c0, c1) in enumerate([(0, 0, 0.42, "#ff6fae", "#ffb3d6"), (0.13, 0.05, 0.33, "#ffd23f", "#fff0a0"), (-0.13, 0.04, 0.35, "#c08aff", "#e6d0ff"), (0.05, 0.13, 0.27, "#ffffff", "#ffd3e8"), (-0.06, -0.1, 0.36, "#ff8a7a", "#ffc9b8")]):
        lean = V(x * 0.35, 0, z * 0.35)
        top = V(x, h, z) + lean
        t.tube([(x * 0.6, 0, z * 0.6), V(x * 0.8, h * 0.5, z * 0.8), top], 0.011, "#5fbf5a", None, seg=4, caps=False)
        for k in range(6):
            a = TAU * k / 6 + (0.5 if k % 2 else 0)
            in_ = 0.85 if k % 2 else 1.0
            def pet(u, v, a=a, in_=in_):
                w = np.sin(np.clip(v, 0, 1) * math.pi * 0.86 + 0.18) * 0.62 * (2 * u - 1)
                r = 0.052 * in_ * np.sin(v * 2.3 + 0.35)
                return top + np.stack([np.cos(a + w) * r, 0.115 * v - 0.012 * (2 * u - 1) ** 2, np.sin(a + w) * r], 1)
            t.grid(pet, 2, 3, lambda u, v, p: mix(c0, c1, step(0.25, 1, v)) * (0.75 + 0.25 * v)[:, None], None, "satin", centre=top + V(0, 0.05, 0))
        for s in S2:
            a = i * 1.3 + s * 1.4
            d = V(math.cos(a), 0, math.sin(a))
            sd = V(-d[2], 0, d[0])
            def lf(u, v):
                w = 0.027 * np.sin(np.clip(v, 0, 1) * math.pi * 0.93 + 0.2) * (2 * u - 1)
                return V(x * 0.6, 0, z * 0.6) + d * (0.02 + 0.085 * v + 0.05 * v * v)[:, None] + V(0, 1, 0) * (h * 0.72 * v - 0.05 * v ** 3 + np.abs(2 * u - 1) * 0.012)[:, None] + sd * w[:, None]
            t.grid(lf, 2, 4, lambda u, v, p: mix("#3f9f55", "#8fd976", v), None, "satin", centre=lambda p: p - d * 0.3 - V(0, 0.3, 0) * 0 - V(0, 0.1, 0))
    return t.build()


def cloud():
    t = Toy("cloud")
    bl = [((0, 0.42, 0), 0.5), ((-0.58, 0.3, 0.02), 0.34), ((0.6, 0.31, 0), 0.38), ((0.3, 0.6, 0), 0.36), ((-0.26, 0.6, 0.05), 0.34)]
    f = lambda p: smax(union(*[ell(c, r) for c, r in bl], k=0.1)(p), -p[:, 1], 0.12)
    t.shape(f, "#ffffff", vox=0.115, adapt=0.0, lo=(-1.05, -.05, -.6), hi=(1.05, 1.05, .6), paint=[("#e3dcff", lambda p: 1 - step(-0.05, 0.5, p[:, 1])), ("#ffe6f3", lambda p: 0.5 * step(0.2, 0.9, p[:, 0] + 0.3))])
    return t.build()


def fence():
    """2 long (x -1..1), so that pieces join; rails on the back"""
    t = Toy("fence")
    for y in (0.22, 0.52):
        rbox(t, (0, y, -0.035), (1.0, 0.035, 0.018), "#f3e9f5", 0.012)
    for i in range(8):
        x = -0.875 + 0.25 * i
        h = 0.68 + 0.05 * math.cos(i * math.pi / 3.5 * 2)
        hw = 0.068
        A = [(x - hw, 0.03), (x + hw, 0.03), (x + hw, h - 0.05), (x + hw * 0.55, h), (x, h + 0.075), (x - hw * 0.55, h), (x - hw, h - 0.05)]
        slab(t, A, (0, 0, 0), 0.02, fade("#f1dbe9", "#ffffff", 0, 0.3), bevel=0.01, both=True)
        t.ball((x, h + 0.095, 0), 0.03, GOLD, None, "metal", seg=8)
        for s in ((0, 180) if i % 2 else (0,)):
            t.puffy("heart", (x, 0.44, 0.018 if s == 0 else -0.018), 0.046, "#ff8fc4", None, rot(ry=s), 0.2, "gloss", n=12)
    return t.build()


def lamp():
    t = Toy("lamp")
    lathe(t, [(0.2, 0), (0.2, 0.05), (0.17, 0.08), None, (0.13, 0.08), (0.12, 0.16), (0.06, 0.24), (0.04, 0.3), None, (0.062, 0.3), (0.062, 0.34), (0.034, 0.37), None, (0.034, 0.37), (0.028, 0.8), (0.026, 1.24), None, (0.05, 1.24), (0.055, 1.28), (0.03, 1.31), (0.05, 1.36), (0.13, 1.4), (0.14, 1.43), (0, 1.43)], "#c79bff", seg=16, mat="gloss")
    a = np.linspace(0, 4 * TAU, 60)
    t.tube(np.stack([np.cos(a) * 0.036, 0.4 + 0.8 * a / a[-1], np.sin(a) * 0.036], 1), 0.009, GOLD, None, seg=5, mat="metal")
    lathe(t, [(0.085, 1.43), (0.125, 1.52), (0.125, 1.62), (0.1, 1.69)], fade("#fff6c8", "#ffe07a", 1.45, 1.7), seg=12, mat="glow")
    for i in range(6):
        k = TAU * i / 6
        t.tube([(math.cos(k) * r, y, math.sin(k) * r) for r, y in ((0.09, 1.43), (0.133, 1.52), (0.133, 1.62), (0.105, 1.7))], 0.009, GOLD, None, seg=5, mat="metal")
        t.ball((math.cos(k) * 0.16, 1.69, math.sin(k) * 0.16), 0.02, WHITE, None, "pearl", seg=6)
    lathe(t, [(0.09, 1.685), (0.17, 1.69), (0.175, 1.71), (0.12, 1.76), (0.06, 1.81), (0.03, 1.83)], "#b56cff", seg=18, mat="gloss")
    t.ball((0, 1.845, 0), 0.03, GOLD, None, "metal", seg=10)
    lathe(t, [(0.012, 1.86), (0.008, 1.9), (0, 1.91)], GOLD, seg=6, mat="metal")
    for s in S2:  # scrolls and hearts
        t.filigree([(s * 0.03, 1.02, 0), (s * 0.12, 1.06, 0), (s * 0.17, 1.15, 0), (s * 0.12, 1.21, 0), (s * 0.085, 1.16, 0), (s * 0.115, 1.13, 0)], 0.01, n=18, seg=5)
        t.puffy("heart", (0, 0.72, 0.032 * s), 0.05, "#ff7fba", None, rot(ry=0 if s > 0 else 180), 0.4, "gloss", n=14)
    # a small garland of roses climbing up the foot
    vine(t, [(0.16, 0.05, 0.08), (0.05, 0.3, 0.08), (-0.06, 0.45, 0.03), (0.0, 0.6, -0.06), (0.05, 0.75, 0.02)], lambda q: q * V(1, 0, 1), 24, 0.075, 3, rosesn=5, rr=0.042, spread=0.03, r=0.008)
    return t.build()


# water of the fountain: (surface height, radius) of the big basin and the small bowl; the spout is on top
WATER = {"basin": (0.38, 0.98), "bowl": (1.13, 0.43), "spout": (0, 1.62, 0)}


def fountain():
    t = Toy("fountain")
    marble = lambda a, b, y0, y1: lambda p: mix(a, b, step(y0, y1, p[:, 1])) * (0.95 + 0.05 * np.sin(p[:, 0] * 9 + 4 * np.sin(p[:, 1] * 7 + p[:, 2] * 5)))[:, None]
    lathe(t, [(1.3, 0), (1.3, 0.06), (1.27, 0.09), None, (1.27, 0.09), (1.1, 0.09)], marble("#f3b6d2", "#ffd6e8", 0, 0.1), seg=48, mat="gloss")
    lathe(t, [(1.06, 0.09), (1.1, 0.13), (1.02, 0.2), (1.04, 0.3), (1.12, 0.38), None, (1.18, 0.39), (1.21, 0.44), (1.18, 0.49), (1.1, 0.5), (1.03, 0.48), (1.0, 0.42), (0.98, 0.2), None, (0.98, 0.16), (0, 0.16)],
          marble("#ff9fc8", "#ffd9ea", 0.05, 0.5), seg=48, mat="gloss")
    n = 24
    for i in range(n):
        a = TAU * i / n
        o = V(math.cos(a), 0, math.sin(a))
        t.ball(o * 1.215 + V(0, 0.44, 0), 0.038, WHITE, None, "pearl", seg=8)
        if i % 2 == 0:
            t.puffy("heart" if i % 4 else "flower", o * 1.035 + V(0, 0.255, 0), 0.085, "#ffffff" if i % 4 else "#c79bff", None, face_to(o), 0.35, "gloss", n=16 if i % 4 else 20)
    # stem, small bowl with a scalloped edge, top
    lathe(t, [(0.34, 0.16), (0.32, 0.24), (0.2, 0.3), (0.13, 0.42), (0.17, 0.56), (0.2, 0.62), (0.13, 0.72), (0.1, 0.85), (0.16, 0.95), None, (0.2, 0.96), (0.38, 1.02), (0.5, 1.12), (0.54, 1.19), (0.5, 1.21), (0.46, 1.17), (0.42, 1.09), (0.1, 1.06)],
          marble("#ff9fc8", "#ffe0ee", 0.2, 1.1), seg=40, mat="gloss", wob=lambda a, y: 1 + 0.035 * np.cos(a * 10) * step(0.98, 1.15, y))
    for i in range(20):
        a = TAU * i / 20
        o = V(math.cos(a), 0, math.sin(a))
        t.ball(o * (0.53 + 0.018 * math.cos(a * 10)) + V(0, 1.215, 0), 0.027, WHITE, None, "pearl", seg=8)
    for i in range(12):
        a = TAU * i / 12
        t.ball((math.cos(a) * 0.205, 0.62, math.sin(a) * 0.205), 0.026, GOLD, None, "metal", seg=8)
    lathe(t, [(0.12, 1.06), (0.1, 1.16), (0.06, 1.22), (0.055, 1.34), (0.1, 1.42), (0.2, 1.46), (0.215, 1.5), (0.19, 1.51), (0.12, 1.47), (0, 1.46)], marble("#ff9fc8", "#ffe6f1", 1.1, 1.5), seg=28, mat="gloss", wob=lambda a, y: 1 + 0.05 * np.cos(a * 8) * step(1.4, 1.48, y))
    t.ball((0, 1.55, 0), 0.1, "#fff3f8", None, "pearl", seg=20)
    lathe(t, [(0.05, 1.635), (0.06, 1.65), (0.03, 1.67)], GOLD, seg=12, mat="metal")
    for s in (0, 180):
        t.puffy("heart", (0, 1.725, 0), 0.085, "#ff5fa5", None, rot(ry=s), 0.35, "gloss", n=24)
    # roses at the foot
    a = np.linspace(0, TAU, 13)[:-1]
    P = np.stack([np.cos(a) * 1.24, 0 * a + 0.1, np.sin(a) * 1.24], 1)
    O = np.stack([np.cos(a), 0 * a + 1.0, np.sin(a)], 1)
    j = np.repeat(np.arange(12), 5)
    leaves(t, P[j] + np.random.default_rng(1).normal(size=(60, 3)) * V(0.05, 0.01, 0.05), O[j], 0.13, (DARK, LIME), 1, down=0)
    roses(t, P + V(0, 0.03, 0), O, 0.08, 3)
    return t.build()


# ---------------------------------------------------------------- butterfly: flat in x-z, head towards +z
_UP = [(0.004, 0.0), (0.012, 0.022), (0.03, 0.05), (0.055, 0.066), (0.074, 0.062), (0.08, 0.045), (0.072, 0.022), (0.05, 0.004), (0.02, -0.006)]
_LOW = [(0.004, 0.0), (0.03, 0.0), (0.054, -0.006), (0.064, -0.024), (0.058, -0.044), (0.042, -0.055), (0.024, -0.046), (0.01, -0.02)]


def _wing(t, s):
    for k, (A, c, e) in enumerate(((_UP, "#ff8fc4", "#b56cff"), (_LOW, "#ffd86b", "#ff8fc4"))):
        A = np.array(A, dtype=F)
        A = spline(np.concatenate([A, np.zeros((len(A), 1))], 1), 14, closed=True)[:, :2]
        m, mid = len(A), A.mean(0)
        q = np.concatenate([A, mid + (A - mid) * 0.7, mid + (A - mid) * 0.35])
        y = np.concatenate([np.zeros(m), np.full(m, 0.002), np.full(m, 0.003)]) + (0.001 if k == 0 else -0.001)
        P = np.stack([s * q[:, 0], y, q[:, 1]], 1)
        col = np.concatenate([np.tile(hexc(e), (m, 1)), np.tile(hexc(c), (m, 1)), np.tile(mix(c, WHITE, 0.65), (m, 1))])
        f = [(r * m + j, r * m + (j + 1) % m, r * m + m + (j + 1) % m, r * m + m + j) for r in range(2) for j in range(m)] + [tuple(2 * m + j for j in range(m))]
        t._put(P, f, col, None, "satin", np.tile(V(0, 1, 0), (len(P), 1)))


def butterfly():
    t = Toy("butterfly")
    for s in S2:
        _wing(t, s)
    t.ball((0, 0.002, -0.004), (0.006, 0.006, 0.034), "#7a4a9a", None, "skin", seg=6)
    t.ball((0, 0.004, 0.034), 0.0085, "#7a4a9a", None, "skin", seg=6)
    for s in S2:
        t.tube([(0, 0.006, 0.04), (s * 0.01, 0.014, 0.058), (s * 0.02, 0.016, 0.066)], 0.0014, "#7a4a9a", None, seg=3, caps=False)
    return t.build()


def butterflyWing():
    """one wing to +x (mirror it for the other side), hinge = z axis through the origin"""
    t = Toy("butterflyWing")
    _wing(t, 1)
    return t.build()


def stepstone():
    t = Toy("stepstone")
    w = lambda a, y: 1 + 0.06 * np.sin(a * 2 + 1) + 0.05 * np.sin(a * 3 + 2)
    lathe(t, [(0.31, 0), (0.32, 0.025), (0.285, 0.045), (0.15, 0.05), (0, 0.052)], fade("#d2bfe0", "#f1e4f6", 0.0, 0.045), seg=16, wob=w)
    t.puffy("heart", (0, 0.047, 0), 0.1, "#ffc2de", None, rot(rx=-90), 0.12, "skin", n=10)
    return t.build()


PROPS = {"castle": castle, "flag": flag, "slide": slide, "bouncy": bouncy, "bouncyFloor": bouncyFloor, "plumTree": plumTree, "plum": plum, "basket": basket,
         "houseMia": lambda: _house("houseMia", "#8fd3ff", "#fff3fa", "#4fb4fb", "#8fd3ff", "mia", 1),
         "houseLenna": lambda: _house("houseLenna", "#8ee08e", "#ffe9d6", "#ff8fc4", "#ff9fcb", "lenna", 2),
         "houseEliise": lambda: _house("houseEliise", "#cfaeff", "#f3e6ff", "#7a63d8", "#a98bff", "eliise", 3),
         "houseKertu": lambda: _house("houseKertu", "#ffe14d", "#fff6dc", "#ff9a3d", "#ffc23f", "kertu", 4),
         "tree": lambda: _tree("tree", "#46a55a", "#8fd96f", "leaf"), "treePink": lambda: _tree("treePink", "#ff94c6", "#ffd0e6", "blossom"),
         "bush": bush, "hedge": hedge, "grass": grass,
         "flowerPink": lambda: _flower("flowerPink", "#ff7fba", "#ffc0de", "#ffd84d", 0.33),
         "flowerWhite": lambda: _flower("flowerWhite", "#ffeef6", "#ffffff", "#ffc83d", 0.3, 8),
         "flowerBlue": lambda: _flower("flowerBlue", "#6fa8ff", "#c4dcff", "#fff0a0", 0.32, 5),
         "flowerYellow": lambda: _flower("flowerYellow", "#ffc928", "#fff09a", "#ff9a3d", 0.36, 7),
         "tulips": tulips, "cloud": cloud, "fence": fence, "lamp": lamp, "fountain": fountain,
         "butterfly": butterfly, "butterflyWing": butterflyWing, "stepstone": stepstone}
