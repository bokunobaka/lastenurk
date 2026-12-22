"""Eliise (moon and stars: dark hair in two buns, tiers of lilac tulle, laced ankle boots) and
Kertu (sun and honey: a curly ponytail, a sunflower skirt over honeycomb, golden slippers with ankle ribbons)."""
from girl import *

# ---------------------------------------------------------------- shared little things
def way(a, b, k=1.0, puff=0.02, n=26):
    """the shortest way over the hair from a to b, both (az, el) as in scalp()"""
    d = lambda q: unit((scalp(*q) - HEAD) / HR)
    A, B = d(a), d(b)
    w = math.acos(float(np.clip(A @ B, -0.9999, 0.9999)))
    u = np.linspace(0, 1, n)[:, None]
    P = (np.sin((1 - u) * w) * A + np.sin(u * w) * B) / math.sin(w)
    return (HEAD + P * HR * (k + puff * np.sin(u * math.pi))).astype(F)


def moon_path(c, r, R=None, span=250, turn=0.0, n=28, z=0.0):
    """the middle line of a crescent; turn = degrees the opening is turned from "looking to the right" """
    a = np.radians(np.linspace(180 - span / 2, 180 + span / 2, n) + turn)
    P = np.stack([np.cos(a) * r, np.sin(a) * r, 0 * a + z], 1)
    return (P if R is None else P @ R.T) + V(*c)


def crescent(t, c, r, color, bone=None, R=None, turn=0.0, fat=0.3, flat=0.5, mat="metal", seg=10, n=28, gems=0, stone="#b06cff"):
    """a crescent moon with a round belly, r = radius of its middle line; gems = how many stones along it"""
    R = np.eye(3, dtype=F) if R is None else R
    k = np.linspace(0, 1, n)
    t.tube(moon_path(c, r, R, turn=turn, n=n), r * fat * np.sin(math.pi * np.clip(k, 0.02, 0.98)) ** 0.8, color, bone, seg=seg, mat=mat, flat=flat, up=R @ V(0, 0, 1))
    for i in range(gems):
        j = 0.5 + (i - (gems - 1) / 2) * 0.6 / max(gems, 2)
        q = along(moon_path(c, r, R, turn=turn, n=n), [j])[0]
        t.gem(q + R @ V(0, 0, r * fat * flat * 0.8 * math.sin(math.pi * j)), r * fat * 0.55 * math.sin(math.pi * j) ** 1.5, stone, bone, R, seed=i)


def daisy(t, c, r, bone=None, R=None, color="#ffffff", heart="#ffb914", petals=11, tip=None, centre=0.32, mat="satin", rows=1):
    """a flower of separate petals with a domed heart"""
    R = np.eye(3, dtype=F) if R is None else R
    for row in range(rows):
        for i in range(petals):
            a = TAU * (i + row * 0.5) / petals
            d = V(math.cos(a), math.sin(a), 0)
            k = 1 - 0.2 * row
            Q = R @ rot(rz=math.degrees(a) - 90) @ rot(rx=12 + 14 * row)
            t.puffy("leaf", V(*c) + R @ (d * r * 0.62 * k + V(0, 0, r * (0.06 + 0.12 * row))), r * 0.42 * k, color, bone, Q, 0.3, mat, n=8, tip=tip, stretch=(1.1 * 11 / petals, 1))
    t.ball(V(*c) + R @ V(0, 0, r * (0.12 + 0.1 * (rows - 1))), (r * centre, r * centre, r * centre * 0.6), heart, bone, "velvet", R=R, seg=12)
    if r > 0.03:
        for j in range(12):  # seeds
            a, q = j * 2.4, math.sqrt((j + 0.5) / 12) * 0.85
            t.ball(V(*c) + R @ V(math.cos(a) * q * r * centre, math.sin(a) * q * r * centre, r * (0.12 + 0.1 * (rows - 1)) + r * centre * 0.6 * math.sqrt(1 - q * q)), r * 0.035, "#ffd766", bone, "gloss", seg=5)


def bee(t, c, r, bone=None, R=None):
    """a round little bee sitting on a surface: +z of R away from it, she flies towards +y. r = half her length"""
    R = np.eye(3, dtype=F) if R is None else R
    at = lambda *q: V(*c) + R @ (V(*q) * r)
    def body_(u, v):
        a, b = u * TAU, v * math.pi
        return (np.stack([np.sin(b) * np.cos(a) * 0.62, np.cos(b) * 0.95, np.sin(b) * np.sin(a) * 0.55 + 0.5], 1) * r) @ R.T + V(*c)
    def col(u, v, p):
        dark = (np.abs(v - 0.5) < 0.075) | (np.abs(v - 0.76) < 0.07)
        return np.where(dark[:, None], hexc("#4a2c1c"), hexc("#ffc928"))
    t.grid(body_, 12, 18, col, bone, "gloss", closed=True, centre=at(0, 0, 0.5))
    t.ball(at(0, 0.98, 0.55), r * 0.42, "#ffd95a", bone, "gloss", seg=10)
    for s in S2:
        t.ball(at(s * 0.2, 1.22, 0.78), r * 0.11, "#2b1d2e", bone, "gloss", seg=6)
        t.tube([at(s * 0.12, 1.2, 0.85), at(s * 0.2, 1.5, 1.1), at(s * 0.36, 1.65, 1.1)], r * 0.045, "#4a2c1c", bone, seg=4)
        t.ball(at(s * 0.36, 1.65, 1.1), r * 0.09, "#4a2c1c", bone, "gloss", seg=5)
        for a, L in ((60, 0.85), (105, 0.62)):
            Q = R @ rot(rz=-s * a) @ rot(rx=24)
            t.puffy("leaf", at(s * 0.2, 0.25, 0.95) + Q @ V(0, L * r, 0), L * r, "#ffffff", bone, Q, 0.12, "pearl", n=10, stretch=(1.25, 1))


def tier(t, S, v0, v1, color, tip, flare=0.045, waves=26, amp=0.011, lift=0.0, mat="satin", nv=5, per=8, phase=0.0, edge=None, thread=0.0022):
    """one gathered layer of a skirt between v0 and v1, standing out below. Gives back at(u, v)"""
    def at(u, v):
        u, v = np.atleast_1d(np.asarray(u, dtype=F)), np.atleast_1d(np.asarray(v, dtype=F))
        w = np.sin(u * TAU * waves + phase) + 0.3 * np.sin(u * TAU * 7 + phase * 2)
        return S.at(u, v0 + (v1 - v0) * v, lift + flare * v ** 1.3 + amp * w * (0.12 + 0.88 * v))
    def col(u, v, p):
        w = 0.5 + 0.5 * np.sin(u * TAU * waves + phase)
        return mix(color, tip, step(0.2, 1, v)) * (0.74 + 0.26 * w + 0.0 * v)[:, None]
    t.grid(at, waves * per, nv, col, skirt_w, mat, closed=True, centre=lambda p: p * V(0, 1, 0))
    if edge:
        u = np.arange(waves * 8) / (waves * 8)
        t.tube(at(u, np.ones(len(u))), thread, edge, skirt_w, seg=5, mat="metal", closed=True)
    return at


def sew(at, u, v, lift=0.003):
    """(point, rotation) on a surface at(u, v) that goes round her"""
    e = 4e-3
    q = at([u], [v])[0]
    n = unit(np.cross(at([u + e], [v])[0] - at([u - e], [v])[0], at([u], [min(1, v + e)])[0] - at([u], [max(0, v - e)])[0]))
    n = n if (n * q * V(1, 0, 1)).sum() > 0 else -n
    return q + n * lift, face_to(n)


def girdle(t, y0, y1, color, mat="satin", off=0.0135, folds=3.0, deep=0.8):
    """a pleated band round the waist; gives back its middle line"""
    W = around((y0 + y1) / 2, off, 96)
    def fn(u, v):
        i = (u % 1.0) * 96
        p = np.stack([np.interp(i, np.arange(97), np.append(W[:, k], W[0, k])) for k in (0, 1, 2)], 1)
        return p * V(1, 0, 1) * (1 + 0.05 * np.sin(v * math.pi) + 0.02 * np.cos(v * folds * TAU))[:, None] + V(0, 1, 0) * (y0 + (y1 - y0) * v)[:, None]
    t.grid(fn, 64, 9, lambda u, v, p: hexc(color) * (deep + (1 - deep) * np.cos(v * folds * TAU))[:, None], torso_w, mat, closed=True, centre=(0, (y0 + y1) / 2, 0))
    return W


def lace_up(t, u, ys, off, color, bone, r=0.003, eyelet=PEARL):
    """crossed ribbon on the bodice round u (0 front, 0.5 back)"""
    for i in range(len(ys)):
        for s in S2:
            q, _ = on_body((u + s * 0.05) % 1, ys[i], off)
            t.ball(q, 0.0062, eyelet, bone, "pearl", seg=7)
            if i + 1 < len(ys):
                a = on_body((u + s * 0.05) % 1, ys[i], off)[0]; m = on_body(u, (ys[i] + ys[i + 1]) / 2, off + 0.002)[0]; b = on_body((u - s * 0.05) % 1, ys[i + 1], off)[0]
                t.tube(spline([a, m, b], 8), r, color, bone, seg=5, mat="metal")


AX, AZ = V(0, 0, 1), np.cross(ARM, V(0, 0, 1))  # round the arm: AX to the front, -AZ outwards
ALEN = float(np.linalg.norm(WR - SH))


def on_arm(s, a, k, r):
    """points round her arm: a = angle (0 front, -pi/2 outside), k = 0 shoulder .. 1 wrist, r = radius (arrays)"""
    return ((SH + ARM * (np.asarray(k) * ALEN)[:, None] + (AX * np.cos(a)[:, None] + AZ * np.sin(a)[:, None]) * np.asarray(r)[:, None]) * m1(s)).astype(F)


def long_sleeve_w(s):
    def w(p):
        k = (p * m1(s) - SH) @ ARM / ALEN
        c, f = 0.6 * (1 - step(-0.05, 0.25, k)), step(0.42, 0.66, k)
        return {"chest": c * (1 - f), "arm" + LR[s]: (1 - c) * (1 - f), "fore" + LR[s]: f}
    return w


# ================================================================ Eliise
E1, E2, ESHINE = "#2b1d1a", "#4a3440", "#8a78d8"
MOON, NIGHT, DEEP = "#cfaeff", "#7a4fd0", "#5a35ad"
BUN = V(0.308, 1.592, -0.075)


def hair_eliise(t, b, night=False):
    hair_cap(t, E1, front=1.5, sides=1.16, back=1.1, dark="#160d14")
    tone = [E1, "#36242a", "#2f2030"]
    end = lambda s: (s * 102, 39)
    for s in S2:
        # everything is combed up from the hairline and the parting into the bun
        starts = [(38, 56), (52, 42), (64, 27), (75, 12), (86, -3), (97, -16), (110, -24), (125, -31), (141, -35), (157, -37), (172, -38)]
        starts += [(177, e) for e in (-24, -9, 6, 21, 36, 51, 66, 80)] + [(4, 81), (5, 68)]
        for i, (a, e) in enumerate(starts):
            t.lock(way((s * a, e), end(s), 1.0, 0.035 + 0.012 * (i % 2), 28), 0.045 if i < 11 else 0.043, tone[i % 3], "head", tip=E2, shine=ESHINE, thick=0.4)
        # the bun: a ball wound with locks
        c = BUN * m1(s)
        ax = unit(c - HEAD)
        B = face_to(ax)
        r = 0.098
        t.ball(c, r * 0.93, "#231519", "head", "hair", seg=20)
        for i in range(10):
            k = np.linspace(0, 1, 28)
            th, ph = np.radians(140 - 134 * k), i / 10 * TAU + s * k * 3.3
            P = c + (np.stack([np.cos(ph) * np.sin(th), np.sin(ph) * np.sin(th), np.cos(th)], 1) * r * (1.0 + 0.05 * np.sin(k * math.pi))[:, None]) @ B.T
            t.lock(P, 0.033, tone[i % 3], "head", out=lambda q, c=c: q - c, tip=E2, shine=ESHINE, thick=0.45)
        a = np.arange(48) / 48 * TAU
        ring = lambda rad, h: c + (np.stack([np.cos(a) * rad, np.sin(a) * rad, 0 * a + h], 1)) @ B.T
        t.tube(ring(0.079, -0.066), 0.012, "#a57af0" if not night else "#7f63b5", "head", seg=8, mat="satin", closed=True)
        # a loose curl in front of the ear and small wisps at the nape and on the buns
        for j, (az, e0, y1, w) in enumerate([(64, 16, 1.045, 0.021), (74, 8, 1.10, 0.015)]):
            k = np.linspace(0, 1, 30)
            top = scalp(s * az, e0, 1.05)
            f = k * 11 + j
            P = np.stack([top[0] + s * (0.03 * np.sin(k * 2.4) + 0.016 * np.cos(f) * k), top[1] + (y1 - top[1]) * k, top[2] + 0.035 * np.sin(k * 1.8) + 0.016 * np.sin(f) * k], 1)
            t.lock(P, w, tone[j], "head", out=lambda q, s=s: q * V(1, 0, 1), tip=E2, shine=ESHINE, thick=0.55)
        for j, (a0, L) in enumerate([(20, 0.075), (70, 0.06), (150, 0.065)]):
            d = B @ V(math.cos(math.radians(a0 if s > 0 else 180 - a0)), math.sin(math.radians(a0)), 0)
            p0 = c + d * 0.088
            t.lock([p0, p0 + d * L * 0.5 + ax * 0.03, p0 + d * L * 0.85 + ax * 0.02 + V(0, 0.01, 0), p0 + d * L + V(0, -0.012, 0)], 0.0095, tone[j], "head", tip=E2, shine=ESHINE)
        t.lock([scalp(s * 168, -30, 1.03), scalp(s * 170, -40, 1.03), V(s * 0.05, 1.05, -0.235), V(s * 0.065, 1.02, -0.25)], 0.013, tone[1], "head", tip=E2)
        if not night:
            t.beads(ring(0.092, -0.056), 0.0055, 0.0135, PEARL, "head", closed=True, seg=6)
            # a star pin with an amethyst, small stars and pearls stuck into the bun
            for (x, y, z), rr in (((0.52, -0.28, 0.80), 0.036), ((0.2, 0.5, 0.84), 0.017), ((0.62, 0.42, 0.66), 0.014), ((-0.35, 0.2, 0.9), 0.015), ((-0.1, -0.45, 0.88), 0.013)):
                d = unit(unit(V(s * x, y, 0)) * math.hypot(x, y) + 0 * ax) if False else unit(V(s * x, y, z))
                q = c + d * r * 1.13
                Q = face_to(d) @ rot(rz=s * 12)
                t.puffy("star", q, rr, SILVER, "head", Q, 0.34, "metal")
                t.gem(q + d * rr * 0.32, rr * 0.36, "#b06cff" if rr > 0.03 else "#ffd9f0", "head", Q, seed=int(rr * 1000))
            for d in ((-0.7, 0.3, 0.5), (0.3, 0.1, -1), (-0.3, 0.5, -0.8), (0.6, -0.3, -0.7)):
                d = unit(V(s * d[0], d[1], d[2]))
                q = c + d * r * 1.13
                t.puffy("star", q, 0.017, SILVER, "head", face_to(d), 0.34, "metal")
            # ribbon behind each bun, hanging down
            q = c + V(-s * 0.03, -0.06, -0.085)
            t.bow(q, 0.085, "#b58cff", "head", face_to(unit(V(s * 0.55, 0.1, -1))), tails=2.0, edge="#f3eaff", knot="gem:#8b35ff")
    # soft fringe, longer towards the temples
    for i, az in enumerate((-56, -43, -30, -18, -6, 6, 18, 30, 43, 56)):
        k = abs(az) / 56
        sg = 1 if az > 0 else -1
        e = 21 - 15 * k ** 2 + (2.5 if i % 2 else 0)
        P = np.concatenate([way((az * 0.55, 74), (az * 0.85, 44), 1.02, 0.02, 14), way((az * 0.85, 44), (az + sg * 3, e), 1.02, 0.028, 15)[1:]])
        t.lock(P, 0.041, tone[i % 3], "head", tip=E2, shine=ESHINE, thick=0.36)
    if not night:  # a fine chain of stars along the back parting
        for e in (30, 12, -6):
            q = scalp(180, e, 1.075)
            t.puffy("star", q, 0.021 if e == 12 else 0.015, SILVER, "head", face_to(q - HEAD), 0.34, "metal")


E_SKIRT = [(0.668, 0.092), (0.655, 0.122), (0.60, 0.178), (0.50, 0.245), (0.40, 0.30), (0.31, 0.34), (0.236, 0.362)]
E_NECK = lambda u: 0.862 - 0.0 * u
E_TIERS = [(0.06, 0.37), (0.29, 0.56), (0.48, 0.73), (0.66, 0.88), (0.82, 1.0)]
E_COL = [("#b688f7", "#cfaeff"), ("#c39cfb", "#dcc5ff"), ("#d0b1ff", "#e8d9ff"), ("#dfcaff", "#f3ebff"), ("#efe4ff", "#ffffff")]


def collar_w(p):
    k = step(0.10, 0.19, np.abs(p[:, 0])) * 0.55
    return {"chest": 1 - k, "armL": k * (p[:, 0] > 0), "armR": k * (p[:, 0] < 0)}


def dress_eliise(t, b):
    S = Skirt(E_SKIRT, folds=10, amp=0.0)
    S.cloth(t, "#b99af0", lift=-0.012, nu=64, deep=1.0)
    rnd = np.random.default_rng(4)
    for i, ((v0, v1), (c, tip)) in enumerate(zip(E_TIERS, E_COL)):
        n = 20 + 3 * i
        tier(t, S, v0, v1, c, tip, flare=0.036, waves=n, amp=0.0105, phase=i * 1.3)
        net = tier(t, S, v0 + 0.02, min(1.0, v1 + 0.018), "#f6eeff", "#ffffff", flare=0.056, waves=n + 7, amp=0.0085, lift=0.006, mat="tulle", per=7, nv=4, phase=i, edge=SILVER)
        m = 9 + 2 * i
        for j in range(m):  # silver stars, a few moons and tiny crystals sewn on the net
            u = (j + 0.5 * (i % 2)) / m
            q, Q = sew(net, u, 0.62 + 0.1 * (-1) ** j, 0.004)
            if (j + i) % 5 == 4:
                crescent(t, q, 0.013, SILVER, skirt_w, Q, turn=-25, fat=0.36, seg=6, n=12)
            else:
                t.puffy("star", q, 0.0165 if j % 2 else 0.0125, SILVER, skirt_w, Q @ rot(rz=rnd.uniform(-25, 25)), 0.34, "metal")
            q, Q = sew(net, u + 0.5 / m, 0.5 + rnd.uniform(-0.15, 0.3), 0.003)
            t.gem(q, 0.0062, ["#ffffff", "#e6c8ff", "#ffd9f0"][j % 3], skirt_w, Q, "round", seed=j)
    # night-blue peplum with ten points, a drop of amethyst on each
    n = 10
    tri = lambda u: np.abs(((u * n) % 1) * 2 - 1)  # 1 at the points
    end = lambda u: 0.17 + 0.17 * tri(u) ** 1.25
    out = lambda v: 0.018 + 0.05 * np.clip((v - 0.06) / 0.31, 0, 1.2) ** 1.3
    pep = lambda u, v: S.at(u, end(np.asarray(u)) * v, out(end(np.asarray(u)) * v) * np.clip(np.asarray(v) * 3 + 0.4, 0, 1) + 0.006 * np.asarray(v) * np.cos(np.asarray(u) * TAU * n * 2))
    t.grid(pep, 160, 10, lambda u, v, p: mix(DEEP, "#9a6cf0", step(0.1, 1, v)) * (0.86 + 0.14 * np.cos(u * TAU * n))[:, None], skirt_w, "glitter", closed=True, centre=lambda p: p * V(0, 1, 0))
    U = np.arange(200) / 200
    t.tube(pep(U, np.ones(200)), 0.0036, SILVER, skirt_w, seg=6, mat="metal", closed=True)
    t.beads(pep(U, np.full(200, 0.9)), 0.0033, 0.0125, "#ffffff", skirt_w, "pearl", closed=True, seg=5)
    for i in range(n):
        q = pep(np.array([i / n]), np.ones(1))[0]
        d = face_to(q * V(1, 0, 1))
        t.ball(q, 0.0058, SILVER, skirt_w, "metal", seg=8)
        t.jewel(q + V(0, -0.017, 0) + d @ V(0, 0, 0.007), 0.0125, ["#a050ff", "#ff9fd8"][i % 2], skirt_w, d, "drop", SILVER, claws=0, seed=i)
        q, Q = sew(pep, i / n, 0.58, 0.004)
        t.puffy("star", q, 0.0165, SILVER, skirt_w, Q, 0.34, "metal")
    # ---- bodice: glitter with silver seams, crescent brooch, laced at the back
    bodice(t, "#a779f2", E_NECK, mat="glitter", paint=[("#d9bfff", lambda p: step(0.74, 0.86, p[:, 1]) * 0.75)])
    for u in (0.085, 0.2, 0.8, 0.915, 0.33, 0.67):
        P = np.array([on_body((u + (0.035 if u < 0.5 else -0.035) * k) % 1, 0.675 + 0.17 * k, 0.012)[0] for k in np.linspace(0, 1, 10)])
        t.tube(P, 0.0028, SILVER, torso_w, seg=5, mat="metal")
    for u, y, r in ((0.045, 0.725, 0.011), (0.955, 0.725, 0.011), (0.0, 0.708, 0.009), (0.15, 0.76, 0.011), (0.85, 0.76, 0.011), (0.14, 0.7, 0.008), (0.86, 0.7, 0.008)):
        q, Q = on_body(u, y, 0.012)
        t.puffy("star", q, r, SILVER, torso_w, Q, 0.34, "metal")
    lace_up(t, 0.5, np.linspace(0.705, 0.825, 5), 0.0145, SILVER, torso_w)
    q, Q = on_body(0.0, 0.784, 0.019)
    crescent(t, q, 0.027, SILVER, "chest", Q, turn=-20, fat=0.36, flat=0.5, gems=5)
    t.puffy("star", q + Q @ V(0.011, 0.002, 0.004), 0.0145, ROSE, "chest", Q @ rot(rz=10), 0.34, "metal")
    t.gem(q + Q @ V(0.011, 0.002, 0.009), 0.0055, "#ffd9f0", "chest", Q)
    # off-the-shoulder frill, two layers, with a string of pearls
    C = around(lambda u: 0.872 + 0.012 * np.sin(u * TAU) ** 2, 0.0125, 144, torso_d)
    down = lambda p: p * V(1, 0, 1) * 1.6 / 0.2 * 0.5 + V(0, -1, 0)
    t.ruffle(C, down, 0.05, "#c9a4ff", collar_w, waves=26, amp=0.0075, tip="#eadcff", nv=4, per=8)
    t.ruffle(C + unit(C * V(1, 0, 1)) * 0.004, down, 0.068, "#ffffff", collar_w, waves=32, amp=0.007, mat="tulle", nv=4, per=7)
    t.tube(C, 0.0075, "#e8d9ff", collar_w, seg=8, mat="satin", closed=True)
    t.beads(C + unit(C * V(1, 0, 1)) * 0.007, 0.0045, 0.0125, PEARL, collar_w, closed=True, seg=6)
    for i in range(10):
        q = along(np.concatenate([C, C[:1]]), [(i + 0.5) / 10])[0]
        o = unit(q * V(1, 0, 1))
        t.puffy("star", q + o * 0.036 + V(0, -0.034, 0), 0.0115, SILVER, collar_w, face_to(o + V(0, 0.4, 0)), 0.34, "metal")
    # ---- see-through sleeves, gathered into a cuff
    for s in S2:
        w = long_sleeve_w(s)
        rad = lambda v: np.interp(v, np.linspace(0, 1, 9), [0.053, 0.056, 0.058, 0.061, 0.066, 0.071, 0.072, 0.062, 0.040])
        fn = lambda u, v, s=s: on_arm(s, u * TAU, 0.13 + 0.77 * v, rad(v) + 0.0035 * np.cos(u * TAU * 11) * np.sin(np.clip(v, 0, 1) * math.pi) + 0.004 * v * np.cos(u * TAU * 11))
        t.grid(fn, 88, 16, lambda u, v, p: mix("#d9bfff", "#f4ebff", v) * (0.86 + 0.14 * np.cos(u * TAU * 11))[:, None], w, "tulle", closed=True, centre=(SH + ARM * 0.14) * m1(s))
        for i, (a, v) in enumerate([(-0.4, 0.45), (-1.6, 0.35), (-1.1, 0.68), (-2.5, 0.6), (0.2, 0.76), (-1.9, 0.82), (-3.4, 0.42), (1.2, 0.62), (2.0, 0.8)]):
            q, o = fn(np.array([a / TAU]), np.array([v]))[0], unit(AX * math.cos(a) + AZ * math.sin(a)) * m1(s)
            t.puffy("star", q + o * 0.002, 0.0115 if i % 2 else 0.009, SILVER, w, face_to(o), 0.34, "metal")
        f = "fore" + LR[s]
        t.grid(lambda u, v, s=s: on_arm(s, u * TAU, 0.875 + 0.125 * v, 0.0395 + 0.002 * np.sin(v * math.pi)), 32, 4, NIGHT, f, "satin", closed=True, centre=(SH + ARM * ALEN * 0.94) * m1(s))
        for k in (0.875, 1.0):
            t.beads(arm_ring(s, k, 0.041), 0.0038, 0.011, SILVER, f, "metal", closed=True, seg=6)
        t.lace(arm_ring(s, 1.0, 0.0395), lambda p, s=s: (p - p.mean(0)) * 9 + ARM * m1(s), 0.024, "#ffffff", f, repeat=12)
        o = unit(AX * 0.6 - AZ) * m1(s)
        t.jewel((SH + ARM * ALEN * 0.937) * m1(s) + o * 0.041, 0.011, "#a050ff", f, face_to(o), "oval", SILVER, claws=0, beaded=True)
    # ---- waist: velvet band, moon buckle; at the back a bow with sheer tails
    W = girdle(t, 0.65, 0.692, DEEP, "velvet")
    for y in (0.651, 0.692):
        t.tube(around(y, 0.0165, 96), 0.0032, SILVER, torso_w, seg=6, mat="metal", closed=True)
    q = V(0, 0.672, W[0][2] + 0.008)
    t.puffy("star", q, 0.034, SILVER, "hips", face_to(V(0, 0.1, 1)), 0.26, "metal")
    t.jewel(q + V(0, 0, 0.0075), 0.0135, "#b06cff", "hips", face_to(V(0, 0.1, 1)), "round", ROSE, claws=0)
    b |= {"sash": ("hips", (0, 0.665, -0.13))}
    B = face_to(V(0, 0.3, -1))
    t.bow(V(0, 0.675, -0.128), 0.15, "#ffffff", "hips", B, tails=2.0, mat="tulle", tailbone="sash", droop=0.12, knot="#e8d9ff")
    t.bow(V(0, 0.678, -0.142), 0.115, "#a578f2", "hips", B, tails=1.7, edge="#efe4ff", tailbone="sash", droop=0.08)
    q = V(0, 0.68, -0.162)
    crescent(t, q, 0.022, SILVER, "hips", B, turn=-20, fat=0.4)
    t.gem(q + B @ V(0.006, 0, 0.002), 0.009, "#b06cff", "hips", B)
    q, Q = necklace(t, y=0.935, every=(7, 0.0082, "#a86cf5", "gloss"))
    crescent(t, q + V(0, -0.022, 0.006), 0.0135, SILVER, "chest", Q, turn=70, fat=0.38, seg=8, n=18)
    t.jewel(q + V(0, -0.021, 0.008), 0.0068, "#b06cff", "chest", Q, "round", SILVER, claws=0)
    for s in S2:
        c = EAR * m1(s) + V(s * 0.006, -0.008, 0)
        Q = face_to(V(s * 0.8, 0, 1))
        t.puffy("star", c + V(0, 0.016, 0), 0.014, SILVER, "head", Q, 0.34, "metal")
        t.tube([c + V(0, 0.01, 0), c + V(s * 0.003, -0.014, 0)], 0.0018, SILVER, "head", seg=5, mat="metal")
        crescent(t, c + V(s * 0.004, -0.03, 0), 0.014, SILVER, "head", Q, turn=70, fat=0.36, seg=7, n=16)
        t.ball(c + V(s * 0.004, -0.027, 0), 0.006, PEARL, "head", "pearl", seg=8)


def shoes_eliise(t, b):
    """laced ankle boots with a star buckle"""
    for s in S2:
        n, x = "foot" + LR[s], s * 0.08
        w = foot_w(s)
        spare = Toy("x")
        _, f0 = shoe(spare, s, NIGHT, sole=SILVER, heel=0.05)
        t.pieces += spare.pieces[1:]  # only sole and heel
        leg = cap((s * 0.078, 0.3, 0.004), (s * 0.08, 0.08, 0), 0.05, 0.036)
        up = lambda p: 0.04 * step(0.1, -0.03, p[:, 2])
        def boot(p):
            y = np.maximum(p[:, 1], 0.05 + up(p))
            return smin(f0(np.stack([p[:, 0], y, p[:, 2]], 1)) - 0.002, leg(p) - 0.009, 0.03)
        top = 0.176
        t.shape(lambda p: smax(smax(boot(p), 0.012 + up(p) - p[:, 1], 0.006), p[:, 1] - top, 0.005), "#8a5cd0", w, vox=0.006, mat="glitter", adapt=0.0, lo=(x - 0.1, 0, -0.11), hi=(x + 0.1, top + 0.02, 0.19),
                paint=[("#b48cf5", lambda p: step(0.06, 0.15, p[:, 1]) * 0.8)])
        # a smooth toe cap with a silver seam
        cut = lambda p: 0.088 + 0.35 * (p[:, 0] - x) ** 2 / 0.05 - p[:, 2]
        t.shape(lambda p: smax(smax(smax(boot(p) - 0.0028, 0.013 - p[:, 1], 0.004), cut(p), 0.003), p[:, 1] - 0.09, 0.01), DEEP, n, vox=0.006, mat="gloss", adapt=0.0, lo=(x - 0.1, 0, 0.06), hi=(x + 0.1, 0.1, 0.19))
        P = []
        for a in np.linspace(-1.45, 1.45, 22):
            q = V(x + math.sin(a) * 0.1, 0.028 + math.cos(a) * 0.1, 0)
            for _ in range(50):
                q[2] = 0.088 + 7 * (q[0] - x) ** 2
                d = unit(V(x, 0.03, 0) * V(1, 1, 0) - q * V(1, 1, 0))
                q = q + d * (boot(q[None])[0] - 0.004) * 0.7
            P.append(q)
        t.beads(P, 0.0034, 0.0078, SILVER, n, "metal", seg=6)
        # tongue, eyelets and crossed laces up the front
        front = lambda dx, y, k=0.0: (lambda r: r[0] + r[1] * k)(onto(boot, x + dx, y))
        ys = [0.094, 0.112, 0.131, 0.15]
        for i, y in enumerate(ys):
            for k in S2:
                q = front(k * 0.0165, y, 0.002)
                t.ball(q, 0.0042, SILVER, w, "metal", seg=7)
                if i < 3:
                    m = front(0, (y + ys[i + 1]) / 2, 0.005)
                    t.tube(spline([q, m, front(-k * 0.0165, ys[i + 1], 0.003)], 7), 0.0027, "#f6eeff", w, seg=5, mat="satin")
        q, o = onto(boot, x, 0.158)
        t.bow(q + o * 0.004, 0.034, "#f1e6ff", w, face_to(unit(o + V(0, 0.1, 0))), tails=1.1, edge=SILVER, knot="gem:#8b35ff")
        # strap round the ankle with a star buckle on the outside
        a = np.arange(40) / 40 * TAU
        def round_(y, off):
            P = np.stack([x + np.sin(a) * 0.1, np.full(40, y), np.cos(a) * 0.1 + 0.0], 1).astype(F)
            d = unit(P - V(x, y, 0))
            for _ in range(50):
                P = P - d * (boot(P) - off)[:, None] * 0.8
            return P
        t.tube(round_(top - 0.002, 0.0), 0.0072, "#efe4ff", "shin" + LR[s], seg=8, mat="velvet", closed=True)
        t.beads(round_(top - 0.012, 0.003), 0.0036, 0.0098, SILVER, "shin" + LR[s], "metal", closed=True, seg=6)
        t.lace(round_(top, 0.001), lambda p: (p - V(x, top, 0)) * V(1, 0, 1) * 16 + V(0, -0.8, 0), 0.03, "#ffffff", "shin" + LR[s], repeat=12)
        q = V(x + s * 0.12, 0.088, -0.005)
        for _ in range(50):
            q = q - V(s, 0, 0) * (boot(q[None])[0] - 0.002) * 0.8
        Q = face_to(grad(boot, q[None])[0])
        t.puffy("star", q, 0.022, SILVER, n, Q, 0.28, "metal")
        t.gem(q + Q @ V(0, 0, 0.005), 0.008, "#b06cff", n, Q)
        q, o = onto(boot, x, 0.125, back=True)  # small moon at the back
        crescent(t, q + o * 0.002, 0.0125, SILVER, w, face_to(o), turn=-20, fat=0.38, seg=6, n=14)
        # white tights
        t.shape(lambda p: smax(leg(p) - 0.0035, np.abs(p[:, 1] - 0.24) - 0.08, 0.003), "#efe6ff", "shin" + LR[s], vox=0.009, mat="velvet", adapt=0.0, lo=(x - 0.07, 0.15, -0.07), hi=(x + 0.07, 0.33, 0.07))


# ---------------------------------------------------------------- crowns: common band
def ring_f(r0=0.186, flare=0.18):
    def ring(u, y, k=0.0):
        u = np.atleast_1d(np.asarray(u, dtype=F))
        r = r0 + flare * np.asarray(y) + k
        return np.stack([np.sin(u * TAU) * r, 0 * u + y, np.cos(u * TAU) * r], 1).astype(F)
    return ring


def spring(t, a, b, r, wire, color, turns=5):
    """a little coil from a to b"""
    a, b = V(*a), V(*b)
    Q = face_to(b - a, (0, 0, 1))
    k = np.linspace(0, 1, turns * 9)
    w = np.clip(np.minimum(k, 1 - k) * 8, 0, 1) * r
    P = a + (b - a) * k[:, None] + (np.stack([np.cos(k * turns * TAU) * w, np.sin(k * turns * TAU) * w, 0 * k], 1)) @ Q.T
    t.tube(P, wire, color, None, seg=5, mat="metal")


def velvet_cap(t, color, h=0.07):
    t.shape(lambda p: smax(ell((0, 0.01, 0), (0.179, h, 0.179))(p), 0.008 - p[:, 1], 0.01), color, None, vox=0.012, mat="velvet", near=((0, 0.05, 0), 0.2))


def crown_eliise():
    """rose gold: a big silver moon in the middle with a hanging star, stars on springs, swags with drops"""
    t = Toy("crownEliise")
    ring = ring_f()
    U = np.arange(120) / 120
    AM, PK = "#9a3dff", "#ffb0dc"
    t.grid(lambda u, v: ring(u, 0.036 * v, 0.003 * np.sin(v * math.pi)), 72, 4, "#7d4fd6", None, "glitter", closed=True, centre=(0, 0.02, 0))
    t.grid(lambda u, v: ring(u, 0.036 * v, -0.006), 72, 1, ROSE, None, "metal", closed=True, centre=lambda p: p * 2)
    for y in (0.0, 0.036):
        t.tube(ring(U, y), 0.0062, ROSE, None, seg=8, mat="metal", closed=True)
    t.beads(ring(U, -0.001, 0.0085), 0.0046, 0.0118, PEARL, None, "pearl", closed=True, seg=6)
    n = 12
    for i in range(n):  # stones in the band, stars between them
        c = ring(i / n, 0.018, 0.004)[0]
        t.jewel(c, 0.0125, AM if i % 2 == 0 else PK, None, face_to(c * V(1, 0, 1)), "oval" if i % 2 == 0 else "round", ROSE, claws=0, seed=i)
        c = ring((i + 0.5) / n, 0.018, 0.004)[0]
        t.puffy("star", c, 0.0115, SILVER, None, face_to(c * V(1, 0, 1)), 0.34, "metal")
    # posts with curls, and swags of wire between them; the front belongs to the moon
    posts = [1 / 9, 2 / 9, 3 / 9, 4 / 9, 5 / 9, 6 / 9, 7 / 9, 8 / 9]
    hs = [0.105, 0.088, 0.076, 0.07, 0.07, 0.076, 0.088, 0.105]
    for i, (u0, h) in enumerate(zip(posts, hs)):
        P = lambda du, y, k=0.0: ring(u0 + du, y, k)[0]
        for s in S2:
            t.filigree([P(s * 0.044, 0.04), P(s * 0.036, 0.056), P(s * 0.012, 0.062), P(0.001 * s, h * 0.86), P(0, h)], 0.0046, ROSE, ends=False, n=22)
            t.filigree([P(s * 0.05, 0.042), P(s * 0.046, 0.062), P(s * 0.032, 0.072), P(s * 0.021, 0.064), P(s * 0.026, 0.055), P(s * 0.032, 0.059)], 0.0032, ROSE, n=26, seg=5)
        o = face_to(P(0, 0))
        t.ball(P(0, h), 0.0075, ROSE, None, "metal", seg=8)
        t.jewel(P(0, 0.052, 0.003), 0.0115, PK if i % 2 else AM, None, o, "drop", ROSE, claws=0, seed=i + 20)
        # the star on its spring
        L = [0.075, 0.05, 0.062, 0.045, 0.045, 0.062, 0.05, 0.075][i]
        e = P(0, h + L, 0.012 * (-1) ** i)
        spring(t, P(0, h), e, 0.0065, 0.0021, SILVER)
        rr = 0.03 if i in (0, 7) else 0.023
        for s in S2:
            Q = o @ rot(ry=0 if s > 0 else 180)
            t.puffy("star", e + V(0, rr * 0.6, 0), rr, SILVER if i % 2 == 0 else "#f3c8ff", None, Q, 0.28, "metal" if i % 2 == 0 else "glitter")
            t.gem(e + V(0, rr * 0.6, 0) + Q @ V(0, 0, rr * 0.27), rr * 0.36, AM if i % 2 == 0 else "#ffffff", None, Q, seed=i)
    # swags from post to post (not across the front) with hanging drops
    knots = [0.028, *posts, 1 - 0.028]
    ht = [0.115, *hs, 0.115]
    for i in range(len(knots) - 1):
        a, b_ = knots[i], knots[i + 1]
        k = np.linspace(0, 1, 14)
        y = ht[i] + (ht[i + 1] - ht[i]) * k - 0.022 * np.sin(k * math.pi)
        Pth = np.concatenate([ring(a + (b_ - a) * kk, yy, 0.001) for kk, yy in zip(k, y)])
        t.tube(Pth, 0.0021, SILVER, None, seg=5, mat="metal")
        m = Pth[7]
        o = face_to(m * V(1, 0, 1))
        t.ball(m + V(0, -0.006, 0), 0.0042, PEARL, None, "pearl", seg=6)
        t.jewel(m + V(0, -0.0195, 0), 0.0092, AM if i % 2 else PK, None, o, "drop", SILVER, claws=0, seed=i + 40)
    # the moon
    z = ring(0, 0.1)[0][2]
    c = V(0, 0.142, z + 0.002)
    for s in S2:
        crescent(t, c, 0.075, SILVER, None, rot(ry=0 if s > 0 else 180), turn=90 if False else (-24 if s > 0 else 204 - 0), fat=0.33, flat=0.42, seg=14, n=48, gems=9 if s > 0 else 0, stone=AM) if s > 0 else None
    P = moon_path(c, 0.075, turn=-24, n=60)
    k = np.linspace(0, 1, 60)
    t.beads((c + (P - c) * (1 + 0.33 * np.sin(math.pi * k) ** 0.8 + 0.05)[:, None])[3:-3], 0.0036, 0.0098, PEARL, None, "pearl", seg=6)
    # clouds of wire it stands on
    for s in S2:
        t.filigree([V(s * 0.008, 0.05, z - 0.008), V(s * 0.03, 0.044, z - 0.006), V(s * 0.056, 0.062, z - 0.014), V(s * 0.05, 0.084, z - 0.008), V(s * 0.033, 0.077, z - 0.004), V(s * 0.038, 0.064, z - 0.004)], 0.005, ROSE, n=34)
        t.filigree([V(s * 0.05, 0.046, z - 0.012), V(s * 0.082, 0.06, z - 0.026), V(s * 0.087, 0.084, z - 0.026), V(s * 0.07, 0.092, z - 0.018), V(s * 0.064, 0.078, z - 0.016)], 0.0042, ROSE, n=30)
    t.jewel((0, 0.056, z + 0.006), 0.017, PK, None, None, "heart", ROSE, beaded=True, claws=0)
    # a star hanging from the moon's upper tip
    tip = P[0] if P[0][1] > P[-1][1] else P[-1]
    h = V(0.016, 0.146, z + 0.004)
    t.tube(spline([tip, V(0.03, 0.198, z + 0.004), h + V(0, 0.03, 0)], 10), 0.0022, SILVER, None, seg=5, mat="metal")
    t.ball(h + V(0, 0.032, 0), 0.0045, PEARL, None, "pearl", seg=7)
    for s in S2:
        Q = rot(ry=0 if s > 0 else 180)
        t.puffy("star", h, 0.032, ROSE, None, Q, 0.26, "metal")
    t.jewel(h + V(0, -0.001, 0.0075), 0.0125, AM, None, None, "round", ROSE, claws=0, beaded=True)
    velvet_cap(t, "#8a5fe0")
    return t.build()


def eliise():
    return girl("eliise", hair=hair_eliise, dress=dress_eliise, shoes=shoes_eliise, iris="#4a2a1c", brow="#2b1d1a")


# ================================================================ Kertu
K1, K2, KSHINE = "#a8743f", "#d6a262", "#f3d08e"
SUN, CREAM, HONEY, AMBER = "#ffe14d", "#fff0a3", "#ffb31f", "#ff8a00"
TAIL = [(0, 1.525, -0.245), (0, 1.572, -0.335), (0, 1.52, -0.43), (0, 1.33, -0.465), (0, 1.09, -0.445), (0, 0.86, -0.40)]


def tail_w(p):
    root = step(0.03, 0.10, np.linalg.norm(p - V(*TAIL[0]), axis=1))
    a, c = step(1.40, 1.24, p[:, 1]), step(1.14, 0.98, p[:, 1])
    return {"head": 1 - root, "hairB1": root * (1 - a), "hairB2": root * a * (1 - c), "hairB3": root * a * c}


def hair_kertu(t, b, night=False):
    hair_cap(t, K1, front=1.56, sides=1.16, back=1.1, dark="#744a22")
    b |= {"hairB1": ("head", (0, 1.54, -0.28)), "hairB2": ("hairB1", (0, 1.32, -0.45)), "hairB3": ("hairB2", (0, 1.06, -0.43))}
    tone = [K1, "#b9834a", "#9c6936"]
    G = (180, 38)
    for s in S2:
        for i, (a, e) in enumerate([(8, 66), (22, 62), (36, 54), (49, 42), (61, 28), (73, 14), (85, 0), (97, -14), (111, -24), (126, -30), (141, -34), (156, -36), (170, -38)]):
            P = way((s * a, e), (s * 179.5, G[1]), 1.0, 0.03 + 0.012 * (i % 2), 30)
            t.lock(P, 0.046, tone[(i + (s > 0)) % 3], "head", tip=K2, shine=KSHINE, thick=0.4)
    # the ponytail: locks round a curved middle line, rolling up into curls
    C = spline(TAIL, 60)
    kC = np.linspace(0, 1, 60)
    T = unit(np.gradient(C, axis=0))
    X = np.tile(V(1, 0, 0), (60, 1))
    O = np.cross(T, X)
    mid = lambda k: np.stack([np.interp(k, kC, C[:, i]) for i in range(3)], 1)
    fr = lambda k: np.stack([np.interp(k, kC, O[:, i]) for i in range(3)], 1)
    def lock(a0, rad, L, w, c, phase, curl=0.036):
        k = np.linspace(0, L, 40)
        R_ = np.interp(k, [0, 0.12, 0.3, 0.55, 0.8, 1.0], [0.2, 0.62, 1.0, 1.0, 0.85, 0.7]) * rad
        a = a0 + 0.5 * k
        h = step(0.42, 0.95, k / L)
        f = k * 27 + phase
        rr = R_ + curl * h * np.cos(f)
        side = curl * h * np.sin(f)
        P = mid(k) + (V(1, 0, 0) * np.cos(a)[:, None] + fr(k) * np.sin(a)[:, None]) * rr[:, None] + (-V(1, 0, 0) * np.sin(a)[:, None] + fr(k) * np.cos(a)[:, None]) * side[:, None]
        m = mid(k)
        t.lock(P, w, c, tail_w, out=lambda q, m=m: q - m + fr(k) * 0.01, tip=K2, shine=KSHINE, thick=0.5)
    lock(0, 0.0, 0.93, 0.075, "#8f5f30", 0, 0.01)
    for i in range(12):
        lock(TAU * i / 12, 0.098, 0.9 + 0.1 * ((i * 5) % 7) / 6, 0.044, tone[i % 3], i * 1.9)
    for i in range(7):
        lock(TAU * (i + 0.5) / 7, 0.06, 0.96 + 0.04 * (i % 2), 0.042, tone[(i + 1) % 3], i * 2.3)
    # a lock wound round the root
    a = np.arange(40) / 40 * TAU
    c0, d0 = V(0, 1.548, -0.288), unit(V(*TAIL[1]) - V(*TAIL[0]))
    Q0 = face_to(d0)
    for h, rr, c in ((-0.012, 0.047, tone[1]), (0.006, 0.049, tone[0])):
        t.tube(c0 + np.stack([np.cos(a) * rr, np.sin(a) * rr, 0 * a + h], 1) @ Q0.T, 0.0135, c, "head", seg=8, mat="hair", closed=True)
    # fringe swept from her right to her left
    F_ = [[(-30, 68), (2, 54), (34, 37), (60, 18), (78, 0), (84, -12)], [(-31, 63), (-6, 47), (20, 33), (46, 19), (66, 6), (76, -4)], [(-32, 58), (-15, 41), (4, 29), (26, 20), (47, 12), (58, 8)],
          [(-33, 54), (-24, 39), (-11, 28), (4, 22), (20, 18)], [(-34, 66), (-48, 48), (-62, 28), (-74, 8), (-80, -8)], [(-34, 60), (-43, 44), (-54, 28), (-65, 14), (-72, 4)], [(-33, 56), (-37, 42), (-42, 30), (-50, 20), (-57, 14)]]
    for i, pts in enumerate(F_):
        t.lock(spline([scalp(a, e, 1.055 + 0.006 * (i % 3)) for a, e in pts], 30), 0.05 if i < 4 else 0.042, tone[i % 3], "head", tip=K2, shine=KSHINE, thick=0.36)
    for s in S2:  # curls in front of the ears
        for j, (az, y1, w) in enumerate([(70, 0.99, 0.022), (80, 1.05, 0.017)]):
            k = np.linspace(0, 1, 34)
            top = scalp(s * az, 6, 1.05)
            f = k * 15 + j * 2
            P = np.stack([top[0] + s * (0.03 * np.sin(k * 2.6) + 0.02 * np.cos(f) * k ** 0.7), top[1] + (y1 - top[1]) * k, top[2] + 0.02 * k + 0.02 * np.sin(f) * k ** 0.7], 1)
            t.lock(P, w, tone[j], "head", out=lambda q: q * V(1, 0, 1), tip=K2, shine=KSHINE, thick=0.55)
    t.lock([scalp(172, -34, 1.03), scalp(170, -44, 1.02), V(0.05, 1.03, -0.24), V(0.03, 1.0, -0.255)], 0.014, tone[1], "head", tip=K2)
    if not night:
        Q = face_to(unit(V(0, 0.55, -1)))
        c = V(0, 1.628, -0.318)
        t.bow(c, 0.215, "#ffffff", "head", Q, tails=0, edge="#ffe14d", droop=-0.1)
        t.bow(c + Q @ V(0, 0, 0.02), 0.165, SUN, "head", Q, tails=0, edge="#fff3b0", droop=0.02)
        for s in S2:  # long ribbon ends beside the tail
            k = np.linspace(0, 1, 18)
            P = np.stack([s * (0.05 + 0.13 * np.sin(k * 1.7)), 1.61 - 0.44 * k, -0.35 - 0.16 * np.sin(k * 2.2) + 0.014 * np.sin(k * 11)], 1)
            def rib(u, v, P=P):
                q = np.stack([np.interp(u, k, P[:, i]) for i in range(3)], 1)
                x = (v * 2 - 1)
                return q + V(1, 0, 0) * (x * (0.02 + 0.014 * u))[:, None] + V(0, -1, 0) * (0.02 * np.abs(x) * step(0.85, 1, u))[:, None]
            t.grid(rib, 20, 4, lambda u, v, p: mix(SUN, "#ffffff", step(0.6, 0.75, np.abs(v * 2 - 1))), tail_w, "satin", centre=lambda p: p * V(1, 1, 0.5))
        daisy(t, c + Q @ V(0, 0, 0.045), 0.05, "head", Q, rows=2, petals=12)
        # a slide with daisies and a bee where the fringe is swept to
        for (az, e), r in (((-46, 47), 0.026), ((-57, 34), 0.032), ((-66, 20), 0.024)):
            q = scalp(az, e, 1.135)
            daisy(t, q, r, "head", face_to(q - HEAD), petals=10)
        for s in S2:
            for az, e in ((108, 10), (134, 18), (158, 26)):
                q = scalp(s * az, e, 1.085)
                daisy(t, q, 0.021, "head", face_to(q - HEAD), petals=9, color="#ffffff" if az != 134 else SUN, heart="#ffb914" if az != 134 else "#8a5024")


K_SKIRT = [(0.668, 0.092), (0.655, 0.15), (0.61, 0.245), (0.53, 0.325), (0.43, 0.364), (0.34, 0.383), (0.255, 0.418)]
K_NECK = lambda u: 0.866 - 0.02 * np.exp(-((np.minimum(u, 1 - u)) / 0.035) ** 2) + 0.012 * np.exp(-((np.minimum(u, 1 - u) - 0.09) / 0.05) ** 2) + 0.03 * step(0.3, 0.5, np.minimum(u, 1 - u))


def honeycomb(t, S, v0, rows, cols, lift=0.004):
    """padded six-sided cells on the skirt, some filled with shining honey"""
    dv = 1e-3
    drop = lambda v: float(np.linalg.norm(S.at([0], [v + dv])[0] - S.at([0], [v])[0])) / dv
    rad = lambda v: float(np.interp(v, S.k, S.R)) * (1 + S.flat) / 2
    rnd = np.random.default_rng(8)
    v = v0
    cols_ = ["#ffcf38", "#ffdb5e", "#ffc01f", "#ffe588"]
    for j in range(rows):
        r = rad(v) * TAU / cols / math.sqrt(3)  # the cell's radius
        for i in range(cols):
            u = (i + 0.5 * (j % 2)) / cols
            a = np.arange(6) / 6 * TAU + math.pi / 2
            honey = rnd.random() < 0.2
            P, N, Cc = [], [], []
            n0 = S.normal([u], [v])[0]
            Q = face_to(n0)
            base = hexc(AMBER if honey else cols_[rnd.integers(4)])
            for k, h, tilt in ((0.93, 0.0, 1.3), (0.86, 0.0045, 0.8), (0.55, 0.0085, 0.25)):
                uu, vv = u + np.cos(a) * r * k / (TAU * rad(v)), v - np.sin(a) * r * k / drop(v)
                P.append(S.at(uu, np.clip(vv, 0, 1), lift) + n0 * h)
                N.append(unit(n0 + (np.stack([np.cos(a), np.sin(a), 0 * a], 1) @ Q.T) * tilt))
                Cc.append(np.tile(base * (0.72 if tilt > 1 else 1), (6, 1)))
            P.append(S.at([u], [v], lift) + n0 * 0.0095); N.append(n0[None]); Cc.append(base[None] * 1.05)
            f = [(q * 6 + m, q * 6 + (m + 1) % 6, q * 6 + 6 + (m + 1) % 6, q * 6 + 6 + m) for q in (0, 1) for m in range(6)] + [(12 + m, 12 + (m + 1) % 6, 18) for m in range(6)]
            t._put(np.concatenate(P), f, np.concatenate(Cc), skirt_w, "gloss" if honey else "satin", np.concatenate(N))
        v += 1.5 * r / drop(v)
    return v


def petal_layer(t, S, n, long, lift, color, tip, offset=0.0, wide=1.12, edge=None, curl=0.022):
    """n petals hanging from the waist like a sunflower's"""
    def shape(v):
        return (0.62 + 0.38 * np.sin(np.clip(v / 0.6, 0, 1) * math.pi / 2)) * np.sqrt(np.clip(1 - np.clip((v - 0.58) / 0.42, 0, 1) ** 2.3, 0, 1)) + 0.001
    for i in range(n):
        u0 = (i + offset) / n
        def fn(u, v):
            u, v = np.asarray(u, dtype=F), np.asarray(v, dtype=F)
            x = u * 2 - 1
            l = lift + 0.017 * np.sin(np.clip(v, 0, 1) * math.pi) * (1 - x * x) - 0.006 * np.exp(-(x / 0.16) ** 2) * np.sin(np.clip(v, 0, 1) * math.pi) + curl * step(0.62, 1.0, v)
            return S.at(u0 + x * 0.5 / n * wide * shape(v), v * long, l * np.clip(v * 4 + 0.25, 0, 1))
        def col(u, v, p):
            x = u * 2 - 1
            c = mix(color, tip, step(0.1, 0.8, v))
            return c * (0.86 + 0.14 * np.cos(x * 14) * (1 - 0.5 * v) - 0.12 * np.exp(-(x / 0.12) ** 2) * (1 - v))[:, None]
        t.grid(fn, 14, 14, col, skirt_w, "satin", centre=lambda p: p * V(0, 1, 0))
        if edge:
            k = np.concatenate([np.linspace(0.25, 1, 20)])
            P = np.concatenate([fn(0 * k, k), fn(0 * k + 1, k)[::-1][1:]])
            t.tube(P, 0.0026, edge, skirt_w, seg=5, mat="metal")
        yield fn


def dress_kertu(t, b):
    S = Skirt(K_SKIRT, folds=16, amp=0.004)
    t.ruffle(S.path(0.9, -0.02), lambda p: p * V(1, 0, 1) * 0.9 + V(0, -1, 0), 0.06, "#fffbe8", skirt_w, waves=40, amp=0.01, mat="tulle", nv=2, per=5)
    S.cloth(t, "#ffffff", tip="#fff6cf", nv=14, deep=0.86)
    # honeycomb between two golden cords
    S.cloth(t, "#e79a12", v0=0.62, v1=0.9, lift=0.002, nv=5, mat="glitter", deep=1.0)
    v1 = honeycomb(t, S, 0.655, 4, 44)
    end = 0.915
    S.cloth(t, "#ffffff", v0=0.885, v1=1.0, lift=0.0125, nv=3, deep=0.9)
    t.tube(S.path(0.885, 0.0125), 0.0048, GOLD, skirt_w, seg=6, mat="metal", closed=True)
    t.beads(S.path(0.905, 0.016, 240), 0.0045, 0.0145, PEARL, skirt_w, closed=True, seg=6)
    t.tube(S.path(0.995, 0.0125), 0.0045, GOLD, skirt_w, seg=6, mat="metal", closed=True)
    t.lace(S.path(0.995, 0.011, 240), lambda p: p * V(1, 0, 1) * 0.6 + V(0, -1, 0), 0.036, "#fffdf2", skirt_w, repeat=64)
    n = 26
    for i in range(n):  # daisies round the hem
        q, Q = S.spot(i / n, 0.95, 0.0155)
        daisy(t, q, 0.027 if i % 2 == 0 else 0.019, skirt_w, Q, petals=10, color="#ffffff" if i % 2 == 0 else "#ffd93d", heart="#ffb000" if i % 2 == 0 else "#8a5024")
    # the sunflower: two rows of petals over the bell
    m = 10
    for fn in petal_layer(t, S, m, 0.70, 0.014, "#ffb41f", "#fff0a3", 0.5, 1.08, "#ffe08a"):
        q = fn(np.array([0.5]), np.array([1.0]))[0]
        t.ball(q + V(0, -0.006, 0), 0.0075, PEARL, skirt_w, "pearl", seg=8)
    petals = list(petal_layer(t, S, m, 0.55, 0.026, "#ffa916", "#ffe14d", 0.0, 1.16, GOLD))
    for i, fn in enumerate(petals):
        q = fn(np.array([0.5]), np.array([1.0]))[0]
        d = face_to(q * V(1, 0, 1))
        t.jewel(q + V(0, -0.012, 0) + d @ V(0, 0, 0.004), 0.0125, "#ff9a00" if i % 2 else "#ffd21f", skirt_w, d, "drop", claws=0, seed=i)
    # bees with a dotted loop behind them
    for i, (u, v, turn) in enumerate([(0.93, 0.44, 40), (0.175, 0.40, -35), (0.43, 0.42, 30), (0.68, 0.40, -30)]):
        at = lambda du, dv: S.spot(u + du, v + dv, 0.046)
        q, Q = at(0, 0)
        sg = -1 if turn > 0 else 1
        bee(t, q, 0.0205, skirt_w, Q @ rot(rz=turn))
        for k in np.linspace(0.2, 1, 11):
            a = k * 6.0
            q, _ = at(sg * -0.075 * k + 0.012 * math.sin(a) * sg, 0.07 * k + 0.045 * (1 - math.cos(a)) * 0.5)
            t.ball(q, 0.0028, "#ffffff", skirt_w, "pearl", seg=5)
    # ---- bodice
    bodice(t, "#ffd83a", K_NECK, paint=[("#fff0a3", lambda p: step(0.74, 0.86, p[:, 1]) * 0.8), ("#ffffff", lambda p: (step(0.05, 0.044, np.abs(p[:, 0]) - 0.12 * (p[:, 1] - 0.72)) * (p[:, 2] > 0)))])
    for s in S2:
        P = np.array([on_body((s * (0.08 + 0.05 * k)) % 1, 0.672 + 0.186 * k, 0.012)[0] for k in np.linspace(0, 1, 12)])
        t.beads(P, 0.0038, 0.0088, GOLD, torso_w, "metal", seg=6)
        for k in (0.22, 0.5, 0.78):  # honey cells on the sides
            q, Q = on_body((s * 0.2) % 1, 0.672 + 0.17 * k, 0.011)
            A = np.stack([np.cos(np.arange(6) / 6 * TAU + 0.52), np.sin(np.arange(6) / 6 * TAU + 0.52)], 1)
            t.puffy(A, q, 0.0135, HONEY if k == 0.5 else "#ffffff", torso_w, Q, 0.3, "gloss")
    for y in (0.712, 0.745, 0.778):  # buttons
        q, Q = on_body(0.0, y, 0.0125)
        t.jewel(q, 0.0092, "#ff9a00", torso_w, Q, "round", claws=0, beaded=True)
    for y in (0.728, 0.762, 0.795):  # tucks of lace beside them
        for s in S2:
            P = np.array([on_body((s * k) % 1, y + 0.05 * k, 0.0125)[0] for k in np.linspace(0.02, 0.072, 6)])
            t.tube(P, 0.002, "#ffd24a", torso_w, seg=5, mat="metal")
    lace_up(t, 0.5, np.linspace(0.705, 0.86, 6), 0.0145, GOLD, torso_w)
    N = around(K_NECK, 0.0125, 120)
    t.lace(N + V(0, -0.006, 0), lambda p: p * V(1, 0, 1) * 1.2 + V(0, 1, 0), 0.026, "#ffffff", "chest", repeat=32)
    t.beads(N, 0.0046, 0.0115, PEARL, "chest", closed=True, seg=6)
    q, Q = on_body(0.0, 0.832, 0.016)
    daisy(t, q, 0.026, "chest", Q, petals=11)
    for u, r in ((0.05, 0.017), (0.95, 0.017), (0.09, 0.013), (0.91, 0.013)):
        q, Q = on_body(u, 0.848 + 0.13 * (min(u, 1 - u) - 0.03), 0.015)
        daisy(t, q, r, "chest", Q, petals=9, color=SUN, heart="#8a5024")
    # tulip sleeves: two petals that cross over the shoulder
    for s in S2:
        for j, (a0, lift, c, tip) in enumerate([(-0.95, 0.0, "#ffd024", "#fff0a3"), (-2.2, 0.007, "#ffdf45", "#fff8d2")]):
            def fn(u, v, a0=a0, lift=lift):
                x = u * 2 - 1
                k = np.sqrt(np.clip(1 - np.abs(x) ** 2.4, 0, 1))
                L = 0.02 + 0.125 * k
                r = 0.056 + lift + 0.020 * np.sin(np.clip(v, 0, 1) * math.pi * 0.62) + 0.01 * v * v
                return on_arm(s, a0 + x * 1.75, -0.13 + (0.13 + L / ALEN * 0.86) * v, r)
            t.grid(fn, 26, 9, lambda u, v, p, c=c, tip=tip: mix(c, tip, step(0.2, 1, v)) * (0.88 + 0.12 * np.cos(u * 40))[:, None], sleeve_w(s), "satin", centre=(SH + ARM * 0.03) * m1(s))
            U = np.linspace(0.02, 0.98, 40)
            t.beads(fn(U, np.ones(40)), 0.0038, 0.0095, GOLD if j else PEARL, sleeve_w(s), "metal" if j else "pearl", seg=6)
        o = unit(AX * 0.45 - AZ * 0.8 - ARM * 0.45) * m1(s)
        q = SH * m1(s) + o * 0.071
        daisy(t, q, 0.03, sleeve_w(s), face_to(o), petals=11)
        f = "fore" + LR[s]
        t.beads(arm_ring(s, 0.94, 0.036), 0.0062, 0.0135, PEARL, f, closed=True, seg=7, every=(3, 0.0068, "#ffb31f", "gloss"))
        o = unit(AX * 0.6 - AZ) * m1(s)
        daisy(t, (SH + ARM * ALEN * 0.94) * m1(s) + o * 0.041, 0.018, f, face_to(o), petals=9)
    # ---- waist: white ribbon, a sunflower in front, a big bow behind
    W = girdle(t, 0.65, 0.694, "#ffffff", deep=0.88)
    for y in (0.651, 0.694):
        t.tube(around(y, 0.016, 96), 0.003, GOLD, torso_w, seg=6, mat="metal", closed=True)
    daisy(t, V(0, 0.672, W[0][2] + 0.007), 0.045, "hips", face_to(V(0, 0.12, 1)), color="#ffd21f", tip="#ffb000", heart="#7a4520", petals=14, rows=2, centre=0.4)
    b |= {"sash": ("hips", (0, 0.665, -0.13))}
    B = face_to(V(0, 0.3, -1))
    t.bow(V(0, 0.685, -0.135), 0.175, "#ffffff", "hips", B, tails=2.0, edge="#ffd93d", tailbone="sash", droop=0.1)
    t.bow(V(0, 0.688, -0.153), 0.12, "#ffd93d", "hips", B, tails=0, edge="#fff3b0", droop=0.05)
    daisy(t, V(0, 0.69, -0.182), 0.036, "hips", B, rows=2, petals=11)
    q, Q = necklace(t, every=(4, 0.0082, "#ffa81a", "gloss"))
    t.jewel(q + V(0, -0.02, 0.006), 0.015, "#ff9a00", "chest", Q, "drop", claws=0, beaded=True)
    for s in S2:
        c = EAR * m1(s) + V(s * 0.006, -0.008, 0)
        Q = face_to(V(s * 0.8, 0, 1))
        daisy(t, c + V(0, 0.014, 0), 0.02, "head", Q, petals=9)
        t.jewel(c + V(s * 0.004, -0.02, 0.0), 0.0125, "#ff9a00", "head", Q, "drop", claws=0)


def shoes_kertu(t, b):
    """golden slippers, a big daisy on the toe, ribbons crossed round the ankles"""
    for s in S2:
        n, x, sh = "foot" + LR[s], s * 0.08, "shin" + LR[s]
        lifted = lambda p: foot(s, p - V(0, 0.042 * 0.8, 0) * step(0.1, -0.03, p[:, 2])[:, None] - V(0, 0.016, 0))
        t.shape(lambda p: smax(lifted(p) - 0.001, p[:, 1] - 0.15, 0.004), "#ffd9c2", foot_w(s), vox=0.008, mat="skin", adapt=0.0, lo=(x - 0.09, 0, -0.1), hi=(x + 0.09, 0.17, 0.16))
        rim, f = shoe(t, s, "#e0a800", sole="#fff6df", mat="glitter", open_front=0.052, paint=[("#ffd23d", lambda p: step(0.0, 0.14, p[:, 2]) * 0.8)])
        t.beads(rim, 0.0048, 0.0102, PEARL, n, closed=True, seg=7)
        # beaded line round the sole
        a = np.arange(60) / 60 * TAU
        P = np.stack([x + np.sin(a) * 0.12, 0.03 + 0 * a, 0.035 + np.cos(a) * 0.14], 1).astype(F)
        d = unit(V(x, 0.03, 0.035) - P)
        for _ in range(60):
            P[:, 1] = 0.024 + 0.0336 * step(0.1, -0.03, P[:, 2])
            Y = P.copy(); Y[:, 1] = np.maximum(Y[:, 1], 0.05 + 0.0336 * step(0.1, -0.03, P[:, 2]))
            P = P + d * (f(Y) - 0.002)[:, None] * 0.7
        t.beads(P, 0.0036, 0.0088, GOLD, n, "metal", closed=True, seg=6)
        # the daisy and its two leaves, a bee on her left shoe
        q, o = top_of(f, x + s * 0.004, 0.088)
        o = unit(o + V(0, 0, 0.35))
        R = face_to(o, (0, 0.5, -1))
        for g in (150, 30):
            t.puffy("leaf", q + R @ V(math.cos(math.radians(g)) * 0.034, math.sin(math.radians(g)) * 0.03 - 0.02, 0.003), 0.02, "#86c94e", n, R @ rot(rz=g - 90), 0.25, "satin", n=10)
        daisy(t, q + o * 0.005, 0.04, n, R, petals=12, rows=2)
        # ribbons: over the instep, twice round the ankle, tied in front
        legr = lambda y: 0.036 + 0.014 * np.clip((y - 0.08) / 0.22, 0, 1)
        for k in S2:
            th = np.linspace(0, 1, 44)
            a = k * (0.75 + th * (TAU * 0.5 + math.pi * 0.5) * 1.0)
            y = 0.128 + 0.066 * th
            r = legr(y) + 0.0055 + 0.0015 * (k > 0)
            t.tube(np.stack([x + np.sin(a) * r, y, np.cos(a) * r + 0.002], 1), 0.0088, "#ffe14d", sh, seg=6, mat="satin", flat=0.35, up=None) if False else ribbon(t, np.stack([x + np.sin(a) * r, y, np.cos(a) * r + 0.002], 1), V(x, 0, 0), 0.0075, "#ffd62e", sh)
            p0 = V(x + k * 0.0365, 0.088, 0.012)
            q0 = V(x + math.sin(k * 0.75) * (legr(0.128) + 0.0055), 0.128, math.cos(0.75) * (legr(0.128) + 0.0055) + 0.002)
            ribbon(t, spline([p0, (p0 + q0) / 2 + V(k * 0.007, 0, 0.004), q0], 8), V(x, 0, 0), 0.0075, "#ffd62e", foot_w(s))
        yb = 0.196
        t.beads(np.stack([x + np.sin(np.arange(36) / 36 * TAU) * (legr(yb) + 0.005), np.full(36, yb), np.cos(np.arange(36) / 36 * TAU) * (legr(yb) + 0.005) + 0.002], 1), 0.0045, 0.0105, PEARL, sh, closed=True, seg=6)
        t.bow(V(x, yb - 0.002, legr(yb) + 0.008), 0.04, "#ffffff", sh, face_to(V(s * 0.1, 0, 1)), tails=1.1, edge="#ffd62e", knot="gem:#ff9a00")
        q, o = onto(f, x, 0.085, back=True)
        t.jewel(q + o * 0.001, 0.009, "#ff9a00", n, face_to(o), "round", claws=0, beaded=True)


def ribbon(t, P, axis, w, color, bone):
    """a flat upright band along P, lying round a vertical axis"""
    P = np.asarray(P, dtype=F)
    k = np.linspace(0, 1, len(P))
    def fn(u, v):
        q = np.stack([np.interp(u, k, P[:, i]) for i in range(3)], 1)
        return q + V(0, 1, 0) * ((v * 2 - 1) * w)[:, None] + unit((q - axis) * V(1, 0, 1)) * (0.0015 * np.sin(v * math.pi))[:, None]
    t.grid(fn, max(12, len(P) - 1), 3, lambda u, v, p: mix(color, "#fff6c4", step(0.6, 0.9, np.abs(v * 2 - 1))), bone, "satin", centre=lambda p: p * V(0, 1, 0) + axis * V(1, 0, 1))


def top_of(f, x, z, y0=0.3):
    p = V(x, y0, z)[None]
    for _ in range(80):
        p = p - V(0, 1, 0) * f(p)[:, None] * 0.9
    return p[0], grad(f, p)[0]


def ray(t, a, b, w, color, wavy=0.0, flat=0.38, n=16, out=None):
    """a pointed sunbeam from a to b"""
    a, b = V(*a), V(*b)
    o = unit(V(*out)) if out is not None else unit(a * V(1, 0, 1))
    side = unit(np.cross(b - a, o))
    k = np.linspace(0, 1, n)
    P = a + (b - a) * k[:, None] + side * (wavy * np.sin(k * TAU) * (1 - k * 0.4))[:, None]
    t.tube(P, w * np.clip(1 - k, 0.04, 1) ** 0.75, color, None, seg=8, mat="metal", flat=flat, up=o)


def sun_disc(t, c, r, stone, Q=None, both=True):
    """a sun: a big stone, a beaded ring, straight and wavy beams all round"""
    Q = np.eye(3, dtype=F) if Q is None else Q
    c = V(*c)
    for i in range(16):
        a = TAU * i / 16
        d = Q @ V(math.sin(a), math.cos(a), 0)
        L = r * (1.75 if i % 4 == 0 else 1.5 if i % 2 == 0 else 1.35)
        ray(t, c + d * r * 0.7, c + d * L, r * (0.17 if i % 2 == 0 else 0.12), GOLD if i % 2 == 0 else "#ffe08a", 0 if i % 2 == 0 else r * 0.06, out=Q @ V(0, 0, 1), n=12)
    for s in S2 if both else (1,):
        R = Q @ rot(ry=0 if s > 0 else 180)
        o = R @ V(0, 0, 1)
        t.ball(c, (r * 0.86, r * 0.86, r * 0.2), GOLD, None, "metal", R=R, seg=24) if s > 0 else None
        a = np.arange(40) / 40 * TAU
        t.beads(c + np.stack([np.cos(a), np.sin(a), 0 * a], 1) @ R.T * r * 0.82 + o * r * 0.1, r * 0.075, r * 0.2, PEARL, None, "pearl", closed=True, seg=6)
        t.jewel(c + o * r * 0.17, r * 0.56, stone, None, R, "round", beaded=True, claws=6)


def crown_kertu():
    """a golden sun: beams of many lengths all round, daisies and bees of enamel, a big topaz sun in front"""
    t = Toy("crownKertu")
    ring = ring_f(flare=0.16)
    U = np.arange(120) / 120
    t.grid(lambda u, v: ring(u, 0.04 * v, 0.003 * np.sin(v * math.pi)), 72, 4, GOLD, None, "metal", closed=True, centre=(0, 0.02, 0))
    t.grid(lambda u, v: ring(u, 0.04 * v, -0.006), 72, 1, "#e8a92a", None, "metal", closed=True, centre=lambda p: p * 2)
    for y in (0.0, 0.04):
        t.tube(ring(U, y), 0.0062, GOLD, None, seg=8, mat="metal", closed=True)
    t.beads(ring(U, 0.041, 0.0075), 0.004, 0.0118, PEARL, None, "pearl", closed=True, seg=6)
    t.beads(ring(U, 0.0, 0.0075), 0.004, 0.0118, "#ffe08a", None, "metal", closed=True, seg=6)
    ST = ("#ff8a00", "#ffd21f", "#ffb000")
    n = 14
    for i in range(n):  # band: daisies and stones by turns
        c = ring(i / n, 0.02, 0.0035)[0]
        o = face_to(c * V(1, 0, 1))
        if i % 2:
            daisy(t, c, 0.0185, None, o, petals=9, mat="gloss")
        else:
            A = np.arange(6) / 6 * TAU + math.pi / 2
            t.jewel(c, 0.0135, ST[(i // 2) % 3], None, o, "square", claws=4, seed=i)
    # the beams
    m = 28
    for i in range(m):
        u = i / m
        near = min(u, 1 - u)
        big = i % 4 == 0
        mid = i % 4 == 2
        h = (0.155 if big else 0.118 if mid else 0.088) * (1 - 0.22 * step(0.1, 0.5, near))
        if near < 0.05:
            continue
        a, e = ring(u, 0.042)[0], ring(u, 0.042 + h, 0.02 * h / 0.15)[0]
        ray(t, a, e, 0.0105 if big else 0.0085 if mid else 0.007, GOLD if i % 2 == 0 else "#ffe08a", 0.0 if i % 2 == 0 else 0.005)
        o = face_to(a * V(1, 0, 1))
        if big:
            t.ball(e + V(0, 0.004, 0), 0.0105, PEARL, None, "pearl", seg=10)
            t.jewel(a + (e - a) * 0.3 + o @ V(0, 0, 0.005), 0.0115, ST[(i // 4) % 3], None, o, "drop", claws=0, seed=i)
        elif mid:
            t.ball(e + V(0, 0.002, 0), 0.0065, "#ffb31f", None, "gloss", seg=8)
    # an arch of wire joins the beams; daisies sit on it, bees fly on springs
    k = np.linspace(0.075, 0.925, 160)
    y = 0.078 + 0.011 * np.cos(k * TAU * 14)
    t.tube(np.concatenate([ring(a, b_, 0.0035) for a, b_ in zip(k, y)]), 0.0034, GOLD, None, seg=6, mat="metal")
    for u, r in ((2 / 14, 0.029), (12 / 14, 0.029), (4 / 14, 0.024), (10 / 14, 0.024), (6 / 14, 0.024), (8 / 14, 0.024)):
        c = ring(u + 0, 0.088, 0.008)[0]
        daisy(t, c, r, None, face_to(c * V(1, 0, 1)), petals=11, mat="gloss", rows=2 if r > 0.025 else 1)
    for u, h, turn in ((0.105, 0.175, 35), (0.895, 0.175, -35), (0.32, 0.165, -30), (0.62, 0.165, 30)):
        a, e = ring(u, 0.045)[0], ring(u, h, 0.026)[0]
        spring(t, a, e, 0.0045, 0.0018, GOLD, 8)
        o = face_to(a * V(1, 0, 1))
        bee(t, e, 0.0205, None, o @ rot(rz=turn))
    # the sun in the middle
    z = ring(0, 0.1)[0][2] + 0.004
    sun_disc(t, (0, 0.118, z), 0.054, "#ff9500")
    for s in S2:
        t.filigree([V(s * 0.012, 0.045, z - 0.012), V(s * 0.035, 0.052, z - 0.008), V(s * 0.062, 0.05, z - 0.018), V(s * 0.072, 0.068, z - 0.018), V(s * 0.058, 0.075, z - 0.012), V(s * 0.053, 0.064, z - 0.01)], 0.0045, GOLD, n=34)
    t.jewel((0, 0.02, ring(0, 0.02)[0][2] + 0.006), 0.019, "#ffd21f", None, None, "heart", beaded=True, claws=0)
    velvet_cap(t, "#ffb52e")
    return t.build()


def kertu():
    return girl("kertu", hair=hair_kertu, dress=dress_kertu, shoes=shoes_kertu, iris="#a8661a", brow="#8a5a2c")


# ---------------------------------------------------------------- wands: held at y = 0, the head at y about 0.43
def stick(t, color, metal, ribbon_, stone):
    t.tube([(0, y, 0) for y in np.linspace(-0.1, 0.33, 8)], 0.0125, color, None, seg=10, mat="gloss")
    a = np.linspace(0, 5 * TAU, 70)
    for ph, c in ((0, metal), (math.pi, PEARL)):
        t.tube(np.stack([np.cos(a + ph) * 0.0135, -0.06 + a / a[-1] * 0.34, np.sin(a + ph) * 0.0135], 1), 0.003, c, None, seg=5, mat="metal" if c == metal else "pearl")
    t.ball((0, -0.105, 0), 0.019, metal, None, "metal", seg=12)
    t.gem((0, -0.122, 0), 0.012, stone, None, face_to(V(0, -1, 0.001), (0, 0, 1)))
    t.tube([(0, 0.29, 0), (0, 0.32, 0)], 0.017, metal, None, seg=12, r1=0.012, mat="metal")
    t.beads(np.stack([np.cos(np.arange(16) / 16 * TAU) * 0.018, np.full(16, 0.29), np.sin(np.arange(16) / 16 * TAU) * 0.018], 1), 0.004, 0.009, PEARL, None, closed=True, seg=6)
    t.bow((0, 0.296, 0.02), 0.062, ribbon_, None, tails=2.2, edge="#ffffff", knot="gem:" + stone)


def wand_eliise():
    t = Toy("wandEliise")
    stick(t, "#e8d9ff", ROSE, "#b58cff", "#9a3dff")
    c = V(0, 0.42, 0)
    crescent(t, c, 0.082, SILVER, None, turn=-24, fat=0.33, flat=0.45, seg=14, n=48, gems=9, stone="#9a3dff")
    B = rot(ry=180)
    P = moon_path(c, 0.082, turn=-24, n=60)
    k = np.linspace(0, 1, 60)
    t.beads((c + (P - c) * (1.05 + 0.33 * np.sin(math.pi * k) ** 0.8)[:, None])[3:-3], 0.0036, 0.0105, PEARL, None, "pearl", seg=6)
    for j in range(5):  # stones on the back too
        q = P[14 + j * 8]
        t.gem(q - V(0, 0, 0.0115), 0.011, "#ffb0dc", None, B, seed=j)
    h = V(0.022, 0.425, 0)
    tip = P[0] if P[0][1] > P[-1][1] else P[-1]
    t.tube(spline([tip, V(0.036, 0.486, 0), h + V(0, 0.036, 0)], 10), 0.0024, SILVER, None, seg=5, mat="metal")
    for s in S2:
        Q = rot(ry=0 if s > 0 else 180)
        t.puffy("star", h, 0.04, ROSE, None, Q, 0.26, "metal")
        t.jewel(h + V(0, 0, 0.0095 * s), 0.0145, "#ff8fd0", None, Q, "round", ROSE, claws=0, beaded=True)
    for a, L in ((-58, 0.05), (62, 0.045)):  # small stars on springs beside it
        d = V(math.sin(math.radians(a)), math.cos(math.radians(a)), 0)
        p = V(0, 0.318, 0)
        e = p + d * (0.075 + L)
        spring(t, p, e, 0.0055, 0.002, ROSE)
        for s in S2:
            t.puffy("star", e, 0.02, SILVER, None, rot(ry=0 if s > 0 else 180), 0.3, "metal")
    return t.build()


def wand_kertu():
    t = Toy("wandKertu")
    stick(t, "#fff6d0", GOLD, "#ffd62e", "#ff9500")
    sun_disc(t, (0, 0.425, 0), 0.066, "#ff9500")
    for s in S2:
        c = V(s * 0.03, 0.335, 0.014)
        daisy(t, c, 0.021, None, face_to(V(s * 0.5, 0.2, 1)), petals=10)
    bee(t, (0.075, 0.50, 0.012), 0.022, None, rot(rz=35))
    return t.build()


CAST = {"eliise": eliise, "kertu": kertu}
CROWNS = {"eliise": crown_eliise, "kertu": crown_kertu}
PROPS = {"wandEliise": wand_eliise, "wandKertu": wand_kertu}
