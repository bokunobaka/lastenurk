"""Frida's family - Ema (queen), Isa (king) and little brother Uku - and everybody's winter clothes: quilted coats with fur,
knitted hats with pompoms, scarves, mittens, boots. All stand on the same bones as the princesses; grown-ups are made bigger in
princess.js (SIZE there), so here only their heads are smaller."""
from girl import *
import frida as F_
from pyjamas import pj, slippers

FUR, GOLDY = "#fffaf6", "#ffd447"
DARKH = ("#4f2f1c", "#613922", "#74492c", "#b98256")  # Ema, Isa and Uku: colour, second, tips, shine
wob = lambda a, b: np.sin(9 * a + 2 * np.sin(7 * b)) * np.sin(8 * b + 1.3 * np.sin(5 * a))


# ---------------------------------------------------------------- soft things
def fur(t, path, r, color, bone=None, closed=True, seg=12, amp=0.24, mat="velvet"):
    """a thick fluffy band along a path (N, 3)"""
    P = np.asarray(path, dtype=F)
    n = max(18, int(length(P) / (r * 0.42)))
    Q = np.concatenate([P, P[:1]]) if closed else P
    k = np.linspace(0, 1, 160)
    Q = along(Q, k)
    T = unit(np.gradient(Q, axis=0))
    if closed:
        T[0] = T[-1] = unit(Q[1] - Q[-2])
    A = unit(np.cross(T, V(0.03, 1, 0.02)))
    B = np.cross(T, A)
    it = lambda M, u: np.stack([np.interp(u % 1.0 if closed else np.clip(u, 0, 1), k, M[:, i]) for i in range(3)], 1)
    L = length(Q) / r
    def fn(u, v):
        a = v * TAU
        w = u * TAU * max(1, round(L / 5))
        ends = 1 if closed else np.clip(np.minimum(u, 1 - u) * L / 1.1, 0.02, 1) ** 0.5
        rr = r * ends * (1 + amp * np.sin(w * 3 + 2 * np.sin(a)) * np.sin(a * 3 + np.sin(w)) + amp * 0.5 * np.sin(w * 7 + a * 2))
        return it(Q, u) + (it(A, u) * np.cos(a)[:, None] + it(B, u) * np.sin(a)[:, None]) * np.atleast_1d(rr)[:, None]
    c = hexc(color)
    shade = lambda u, v, p: c * (0.93 + 0.07 * np.sin(u * TAU * max(1, round(L / 5)) * 3 + 2 * np.sin(v * TAU)) * np.sin(v * TAU * 3))[:, None]
    return t.grid(fn, n, seg, shade, bone, mat, closed=closed, centre=lambda p: p - 0 + (Q[np.argmin(((p[:, None, :] - Q[None, ::4]) ** 2).sum(2), 1) * 4] - p))


def fluff(t, c, r, color, bone=None, amp=0.13, sq=(1, 1, 1), color2=None, nu=26):
    """a pompom"""
    def fn(u, v):
        a, e = u * TAU, v * math.pi
        rr = r * (1 + amp * wob(a, e) * np.sin(e))
        return np.stack([np.cos(a) * np.sin(e), np.cos(e), np.sin(a) * np.sin(e)], 1) * rr[:, None] * V(*sq) + V(*c)
    return t.grid(fn, nu, nu // 2, lambda u, v, p: mix(color, color2 or color, np.clip(0.4 + 0.4 * wob(u * TAU, v * math.pi), 0, 1)) * (0.94 + 0.06 * wob(u * TAU, v * math.pi))[:, None], bone, "velvet", closed=True, centre=c)


HATC = HEAD + V(0, 0.015, -0.005)


def hat_line(a, front, sides, back):
    k = np.abs((a + math.pi) % TAU - math.pi) / math.pi
    return front + (sides - front) * step(0.15, 0.5, k) + (back - sides) * step(0.5, 0.95, k)


def hat_at(a, y, k=1.2, ky=1.25):
    """a point on the hat (drawn round the big head, like the hair)"""
    h = np.sqrt(np.clip(1 - ((y - HATC[1]) / (HR[1] * ky)) ** 2, 0, 1))
    return np.stack([np.sin(a) * h * HR[0] * k, y - HATC[1], np.cos(a) * h * HR[2] * k], 1) + HATC


def knit_hat(color, band, pom, front=1.475, sides=1.36, back=1.20, crownlet=None, flaps=None, k=1.2):
    """a knitted hat with a turned-up edge and a pompom, for hair(..., hat=)"""
    def hat(t):
        top = HATC[1] + HR[1] * 1.25
        def dome(u, v):
            a = u * TAU
            y0 = hat_line(a, front, sides, back)
            y = y0 + (top - y0) * np.sin(v * math.pi / 2)
            return hat_at(a, y, k * (1 + 0.012 * np.cos(a * 30)))
        t.grid(dome, 150, 12, lambda u, v, p: hexc(color) * (0.86 + 0.14 * np.cos(u * TAU * 30))[:, None], "head", "velvet", closed=True, centre=HATC)
        def edge(u, v):
            a, b = u * TAU, v * TAU
            y = hat_line(a, front, sides, back) + 0.042 + 0.052 * np.sin(b)
            q = hat_at(a, y, k)
            o = unit((q - HATC) * V(1, 0, 1))
            return q + o * (0.014 + 0.020 * np.cos(b) + 0.004 * np.cos(a * 44))[:, None]
        t.grid(edge, 176, 10, lambda u, v, p: hexc(band) * (0.82 + 0.18 * np.cos(u * TAU * 44))[:, None], "head", "velvet", closed=True, centre=lambda p: hat_at(np.arctan2(p[:, 0], p[:, 2]), hat_line(np.arctan2(p[:, 0], p[:, 2]), front, sides, back) + 0.042, k))
        fluff(t, (0, top + 0.055, -0.01), 0.075, pom, "head", sq=(1 / KX * 0.72, 1 / KY * 0.72, 1 / KZ * 0.72), color2=WHITE)
        if crownlet:  # a small golden crown sewn on the front, so that everybody sees she is a princess
            q = hat_at(np.array([0.0]), np.array([front + 0.05]), k)[0] + V(0, 0, 0.036)
            t.puffy([(-1, -0.6), (1, -0.6), (1.15, 0.7), (0.5, 0), (0, 1.0), (-0.5, 0), (-1.15, 0.7)], q, 0.05, GOLD, "head", None, 0.25, "metal")
            for x, y, c in ((0, -0.2, crownlet[0]), (-0.6, -0.25, crownlet[1]), (0.6, -0.25, crownlet[2])):
                t.gem(q + V(x * 0.05, y * 0.05, 0.012), 0.0105, c, "head", None)
    return hat


# ---------------------------------------------------------------- clothes
def scarf(t, color, stripe, y=0.965, r=0.034, ends=((0.035, 0.17), (0.075, 0.13)), side=1):
    """wound round the neck, two ends with fringes hang in front"""
    c2 = hexc(stripe)
    for j, (yy, rr, rad) in enumerate(((y, r, 0.082), (y + 0.034, r * 0.85, 0.074))):
        a = np.arange(72) / 72
        P = np.stack([np.sin(a * TAU) * rad, yy + 0.012 * np.cos(a * TAU + j * 2.4) - 0.012 * np.cos(a * TAU), np.cos(a * TAU) * rad * 0.95 + 0.004], 1)
        def fn(u, v, P=P, rr=rr):
            i = (u % 1.0) * 72
            c = np.stack([np.interp(i, np.arange(73), np.append(P[:, k], P[0, k])) for k in (0, 1, 2)], 1)
            o = np.stack([np.sin(u * TAU), 0 * u, np.cos(u * TAU)], 1)
            b = v * TAU
            q = 1 + 0.05 * np.cos(b * 8)
            return c + o * (np.cos(b) * rr * 0.75 * q)[:, None] + V(0, 1, 0) * (np.sin(b) * rr * q)[:, None]
        t.grid(fn, 60, 24, lambda u, v, p: np.where((np.floor(u * 20) % 5 == 0)[:, None], c2, hexc(color)) * (0.84 + 0.16 * np.cos(v * TAU * 8))[:, None], "chest", "velvet", closed=True, centre=lambda p: np.stack([p[:, 0] * 0.8, np.full(len(p), yy), p[:, 2] * 0.8], 1))
    f = lambda p: torso_d(p, False) - 0.052
    for j, (x, L) in enumerate(ends):
        x *= side
        pts = [onto(f, x + side * 0.012 * k, y - 0.015 - L * k)[0] for k in np.linspace(0, 1, 8)]
        def strip(u, v, pts=np.array(pts)):
            c = along(pts, u)
            return c + V(1, 0, 0) * ((v * 2 - 1) * 0.026)[:, None] + V(0, 0, 1) * (0.006 * np.cos((v * 2 - 1) * 1.4) + 0.0016 * np.cos(v * TAU * 4))[:, None]
        t.grid(strip, 16, 12, lambda u, v, p: np.where(((np.floor(u * 9) % 4) == 2)[:, None], c2, hexc(color)) * (0.84 + 0.16 * np.cos(v * TAU * 4))[:, None], "chest", "satin", centre=lambda p: p - V(0, 0, 1))
        for i in range(6):
            q = pts[-1] + V((i / 5 * 2 - 1) * 0.023, 0, 0.004)
            t.tube([q, q + V(0.001 * (i - 2), -0.014, 0.003), q + V(0.002 * (i - 2.5), -0.028, 0.001)], 0.0042, stripe if i % 2 else color, "chest", seg=5, mat="velvet")


def mittens(t, color, cuff, deco=None):
    for s in S2:
        n, M = "hand" + LR[s], m1(s)
        side = V(0, 0, 1)
        R = np.stack([np.cross(ARM, side), ARM, side], 1)
        D = np.diag(M)
        a = WR + ARM * 0.05
        m = Skin(color, k=0.016, vox=0.0075)
        m.add(ell(a * M, (0.027, 0.052, 0.043), D @ R @ D), n).add(cap((WR - ARM * 0.012) * M, (WR + ARM * 0.03) * M, 0.034, 0.033), n)
        q = a + side * 0.034 - ARM * 0.008
        m.add(cap(q * M, (q + side * 0.022 + ARM * 0.024) * M, 0.0165, 0.015), n)
        t.skin(m, a * M - 0.12, a * M + 0.12, ao=False, mat="velvet")
        fur(t, arm_ring(s, 0.985, 0.041), 0.0165, cuff, "fore" + LR[s])
        if deco:
            o = np.cross(ARM, side)
            o = o * np.sign(o[0])
            t.puffy(deco[0], (a + o * 0.026 + ARM * 0.004) * M, 0.017, deco[1], n, face_to(o * M), 0.3, "satin")


def boots(t, color, trim, top=0.205, deco=None, sole="#5a4650", mat="gloss", wide=1.0):
    for s in S2:
        n, x = LR[s], s * 0.08
        f = lambda p: foot(s, (p - V(x, 0.016, 0)) / V(wide, 1, 1) + V(x, 0, 0)) - 0.015
        leg = cap((s * 0.078, 0.3, 0.004), (x, 0.08, 0), 0.066 * wide, 0.052 * wide)
        g = lambda p: smax(smax(smin(f(np.stack([p[:, 0], np.maximum(p[:, 1], 0.045), p[:, 2]], 1)), leg(p), 0.02), p[:, 1] - top, 0.004), 0.018 - p[:, 1], 0.004)
        t.shape(g, color, foot_w(s), vox=0.0085, mat=mat, adapt=0.0, lo=(x - 0.12, 0, -0.12), hi=(x + 0.12, top + 0.03, 0.19))
        t.shape(lambda p: np.maximum(f(np.stack([p[:, 0], np.full(len(p), 0.05), p[:, 2]], 1)) - 0.004, np.abs(p[:, 1] - 0.012) - 0.012), sole, "foot" + n, vox=0.0085, mat="velvet", adapt=0.0, lo=(x - 0.13, -0.01, -0.13), hi=(x + 0.13, 0.04, 0.2))
        a = np.arange(40) / 40 * TAU
        P = np.stack([s * 0.079 + np.sin(a) * 0.052 * wide, np.full(40, top), np.cos(a) * 0.052 * wide + 0.003], 1)
        fur(t, P, 0.0215, trim, "shin" + n)
        if deco:
            q, nn = onto(g, x, 0.15)
            deco(t, q, face_to(nn), "shin" + n)


def trousers(t, color, grow=0.02, low=0.10, mat="velvet", cuff=None, stripe=None):
    for s in S2:
        n = LR[s]
        k = Skin(color, k=0.02, vox=0.011, wsoft=0.02)
        k.add(cap((s * 0.068, 0.57, 0), (s * 0.078, 0.3, 0.004), 0.066 + grow, 0.05 + grow), "leg" + n)
        k.add(cap((s * 0.078, 0.3, 0.004), (s * 0.08, 0.08, 0), 0.05 + grow, 0.038 + grow), "shin" + n)
        k.add(ell((s * 0.03, 0.57, 0), (0.072 + grow, 0.075, 0.07 + grow)), "hips", 0.05)
        k.cut(lambda p: p[:, 1] - low, 0.006)
        if stripe:
            k.paint(stripe, lambda p, s=s: step(0.02, 0.012, np.abs(p[:, 2])) * step(0.0, 0.01, (p[:, 0] - s * 0.078) * s))
        t.skin(k, (s * 0.08 - 0.13, low - 0.02, -0.13), (s * 0.08 + 0.13, 0.68, 0.13), ao=False, mat=mat)
        if cuff:
            a = np.arange(36) / 36 * TAU
            r = 0.05 + grow - 0.012 * float(step(0.3, 0.08, V(low)))
            t.tube(np.stack([s * 0.079 + np.sin(a) * r, np.full(36, low + 0.004), np.cos(a) * r + 0.002], 1), 0.0095, cuff, ("shin" if low < 0.3 else "leg") + n, seg=8, mat="satin", closed=True)


def top_shape(grow=0.024, sleeve=0.02, quilt=0.0, broad=0.0, belly=0.0, rows=0.052):
    """her body, thicker: the shape of a jacket. quilt = how deep the seams of a padded coat are"""
    sh = Skin("#ffffff", k=0.05, vox=0.011, wsoft=0.018)
    puff = lambda s: quilt * (np.abs(np.sin(s / rows * math.pi)) ** 0.6 - 0.6)
    for f, bone, k in torso_parts():
        if bone[:3] in ("arm", "for"):
            s = 1 if bone[-1] == "L" else -1
            sh.add(lambda p, f=f, s=s: f(p) - sleeve - puff((p * m1(s) - SH) @ ARM), bone, k)
        else:
            sh.add(lambda p, f=f: f(p) - grow - puff(p[:, 1] - 0.66), bone, k)
    if broad:
        sh.add(lambda p: ell((0, 0.845, 0), (0.15 + broad, 0.09, 0.1 + broad * 0.5))(p) - grow * 0.6 - puff(p[:, 1] - 0.66), "chest", 0.06)
        for s in S2:
            sh.add(ell(SH * m1(s) + V(s * broad * 0.3, 0, 0), 0.055 + broad * 0.6), "chest", 0.05)
    if belly:
        sh.add(ell((0, 0.71, 0.045 * belly / 0.17), (belly, belly * 0.86, belly * 0.95)), "spine", 0.07)
    return sh


def coat(t, color, prof, sh, mat="velvet", neck=0.985, cuffs=True, quilt=0.0, folds=8, amp=0.006, tip=None, rows=4, bottom=None, deep=0.8, low=0.022):
    """a coat: the top `sh` (from top_shape) down to the waist, a flared skirt below. Gives back (the skirt, f = distance to its top)"""
    sh.color = hexc(color)
    sh.cut(lambda p: np.where(np.hypot(p[:, 0], p[:, 2]) < 0.115, neck - p[:, 1], 1.0), 0.004)
    y0 = prof[0][0] - 0.012 if bottom is None else bottom
    sh.cut(lambda p: p[:, 1] - y0, 0.004)
    for s in S2:
        sh.cut(lambda p, s=s: ((WR - SH) @ ARM - low) - (p * m1(s) - SH) @ ARM, 0.004)
    noarms = Skin(color, k=0.05)
    noarms.parts, noarms.cuts = [q for q in sh.parts if q[1][:3] not in ("arm", "for")], sh.cuts[:2]
    seams = noarms.d
    t.skin(sh, (-0.46, y0 - 0.02, -0.26), (0.46, 1.02, 0.3), ao=False, mat=mat)
    S = Skirt(prof, folds=folds, amp=amp, flat=0.95)
    shade = S.shade(color, tip, deep)
    fn = lambda u, v: S.at(u, v, quilt * (np.abs(np.sin(v * rows * math.pi)) ** 0.6 - 0.6) * np.clip(v * 8, 0, 1))
    t.grid(fn, 96, rows * 7 if quilt else 10, shade, skirt_w, mat if mat != "velvet" else "velvet", closed=True, centre=lambda p: p * V(0, 1, 0))
    S.cloth(t, mix(color, "#4a2a4a", 0.45) if False else lambda u, v, p: mix(color, "#503050", 0.4) * np.ones((len(u), 1), dtype=F), v0=0.35, lift=-0.012, nv=3, mat=mat)
    return S, seams


def front_line(f, S, y1=0.94, y0=None, off=0.004, x=0.0, n=16):
    """a line down the middle of the coat, over its top and its skirt"""
    ys = np.linspace(y1, S.Y[0] + 0.01, n)
    P = [onto(f, x, y)[0] + V(0, 0, off) for y in ys]
    P += [S.at([x / 0.9], [v], off)[0] for v in np.linspace(0.12, 1.0, 8)]
    return np.array(P)


def belt(t, y, color, r=0.013, h=0.018, f=None, off=0.0, buckle=GOLD, mat="gloss"):
    w0 = around(y, off, 96, f)
    def fn(u, v):
        i, a = (u % 1.0) * 96, v * TAU
        p = np.stack([np.interp(i, np.arange(97), np.append(w0[:, k], w0[0, k])) for k in (0, 1, 2)], 1)
        o = np.stack([np.sin(u * TAU), 0 * u, np.cos(u * TAU)], 1)
        return p + o * (np.cos(a) * r * 0.6)[:, None] + V(0, 1, 0) * (np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.5 * h)[:, None]
    t.grid(fn, 64, 12, color, torso_w, mat, closed=True, centre=lambda p: np.stack([p[:, 0] * 0.93, np.full(len(p), y), p[:, 2] * 0.93], 1))
    q = w0[0] + V(0, 0, r * 0.7)
    if buckle:
        a = np.linspace(0, TAU, 5)[:-1] + TAU / 8
        t.tube([q + V(math.cos(x) * h * 1.7, math.sin(x) * h * 1.7, 0.003) for x in a], h * 0.3, buckle, torso_w, seg=8, mat="metal", closed=True)
        t.tube([q + V(0, 0, 0.004), q + V(h * 1.3, 0, 0.006)], h * 0.18, buckle, torso_w, seg=6, mat="metal")
    return q


def collar_fur(t, color, y=0.945, r=0.032, rad=0.098):
    a = np.arange(60) / 60 * TAU
    fur(t, np.stack([np.sin(a) * rad, y - 0.018 * np.cos(a), np.cos(a) * rad * 0.9 + 0.004], 1), r, color, "chest")


def ring_neck(r, y, n=72, tilt=0.01):
    a = np.arange(n) / n * TAU
    return np.stack([np.sin(a) * r, y - tilt * np.cos(a), np.cos(a) * r], 1)


def cuffs_fur(t, color, r=0.018, k=0.915, rad=0.053):
    for s in S2:
        fur(t, arm_ring(s, k, rad), r, color, "fore" + LR[s])


# ---------------------------------------------------------------- winter clothes
def winter(color, tip, trim, scarf_c, scarf_s, mit, prof, *, quilt=0.012, grow=0.03, sleeve=0.026, leg="#ffffff", belt_c=None, buttons=None, broad=0.0, hem=0.026, hoods=False, mitdeco=None, chest=None, belly=0.0, scarf_side=1, ends=((0.035, 0.17), (0.075, 0.13))):
    def coat_(t, b):
        sh = top_shape(grow, sleeve, quilt, broad, belly)
        S, f = coat(t, color, prof, sh, quilt=quilt, tip=tip)
        fur(t, S.path(0.985, 0.004), hem, trim, skirt_w)
        fur(t, front_line(f, S), 0.015, trim, lambda p: skirt_or_torso(p), closed=False)
        cuffs_fur(t, trim)
        if belt_c:
            belt(t, prof[0][0] + 0.004, belt_c, f=f, off=0.002, buckle=GOLD)
        for i, y in enumerate(buttons or ()):
            q, nn = onto(f, 0.036, y)
            t.puffy("heart" if chest == "heart" else "flower" if chest == "flower" else "star" if chest == "star" else "round", q + nn * 0.002, 0.0135, GOLD, "chest" if y > 0.8 else "spine", face_to(nn), 0.4, "metal")
        for s in S2:  # pockets with fur
            q, R = S.spot((s * 0.115) % 1, 0.42, 0.004)
            fur(t, np.array([q + R @ V(x, 0.006 * math.cos(x * 40), 0) for x in np.linspace(-0.034, 0.034, 6)]), 0.0105, trim, skirt_w, closed=False)
        trousers(t, leg, 0.012, 0.12)
        scarf(t, scarf_c, scarf_s, side=scarf_side, ends=ends)
        mittens(t, mit, trim, mitdeco)
    return coat_


def skirt_or_torso(p):
    a, b = torso_w(p), skirt_w(p)
    k = step(0.645, 0.60, p[:, 1])
    out = {n: w * (1 - k) for n, w in a.items()}
    for n, w in b.items():
        out[n] = out.get(n, 0) + w * k
    return out


SHORT = [(0.674, 0.116), (0.655, 0.138), (0.62, 0.153), (0.54, 0.195), (0.46, 0.232), (0.40, 0.250)]
LONG = [(0.674, 0.116), (0.655, 0.138), (0.60, 0.160), (0.46, 0.215), (0.33, 0.26), (0.27, 0.272)]
STRAIGHT = [(0.674, 0.126), (0.655, 0.155), (0.60, 0.164), (0.50, 0.172), (0.42, 0.182), (0.37, 0.185)]


def boot_deco(kind, c):
    return lambda t, q, R, n: (t.bow(q + R @ V(0, 0, 0.004), 0.03, c, n, R, tails=0.7, knot=GOLD) if kind == "bow" else t.puffy(kind, q, 0.018, c, n, R, 0.3, "metal"))


def frida_winter():
    hat = knit_hat("#b06cff", "#d3a8ff", GOLDY, crownlet=F_.J)
    return girl("fridaWinter", hair=lambda t, b: F_.hair(t, b, hat=hat), iris="#7a4a22", brow="#8a5a38", hands=False, legs=False,
                dress=winter("#ff7fb4", "#ff9fc8", FUR, "#b06cff", GOLDY, "#a65cf5", SHORT, belt_c=GOLDY, buttons=(0.73, 0.79, 0.85), chest="heart", leg="#c79bff", mitdeco=("heart", "#ffb3d6")),
                shoes=lambda t, b: boots(t, "#9a4fe8", FUR, deco=boot_deco("bow", "#ff8fc4")))


# ---------------------------------------------------------------- hair
def ema_hair(t, b, hat=None, night=False):
    H, H1, H2, SH_ = DARKH
    hair_cap(t, H, front=1.50, dark="#33190c")
    b |= {"hairB1": ("head", (0.0, 1.40, -0.40)), "hairB2": ("hairB1", (0, 1.16, -0.46)), "hairB3": ("hairB2", (0, 0.96, -0.44))}
    low = hat is not None
    knot = scalp(180, -8, 1.10) if low else scalp(180, 26, 1.10)
    for s in S2:  # combed back from a side parting
        for i in range(13):
            k = i / 12
            az, el = 8 + 74 * k ** 0.9, 44 - 52 * k ** 1.3
            p = [scalp(s * az, el, 0.975), scalp(s * (az + 22), el + 7 - 4 * k, 1.05), scalp(s * (az + (178 - az) * 0.55), el + ((-2 if low else 30) - el) * 0.5 + 5, 1.07), scalp(s * 162, -4 if low else 28, 1.07), knot]
            t.lock(p, 0.038, (H, H1)[i % 2], "head", tip=H, shine=SH_, thick=0.4)
        for j in range(5):  # the neck
            t.lock([scalp(s * (95 + 18 * j), -24, 1.0), scalp(s * (120 + 13 * j), -6 if not low else -14, 1.05), knot], 0.04, (H1, H)[j % 2], "head", tip=H, thick=0.36)
        t.lock([scalp(s * 58, 26, 1.04), scalp(s * 74, 4, 1.09), V(s * 0.352, 1.18, 0.10), V(s * 0.330, 1.10, 0.125), V(s * 0.350, 1.045, 0.11)], 0.019, H1, "head", tip=H2, shine=SH_)
    w = hair_w(["hairB1", "hairB2", "hairB3"], [knot[1] - 0.03, 1.15, 0.97])
    rnd = np.random.default_rng(5)
    for i in range(15):  # the ponytail
        a = i * 2.4
        o = 0.075 * math.sqrt((i + 0.5) / 15)
        dx, dz = math.cos(a) * o, math.sin(a) * o
        y1 = 0.80 + rnd.uniform(-0.05, 0.05)
        ys = np.linspace(knot[1] - 0.05, y1, 7)
        pts = [knot + V(0, 0, 0.02), knot + V(dx * 0.6, 0.02 - (0.04 if low else 0), -0.05 + dz * 0.6)]
        pts += [V(dx * (1.5 - 0.9 * abs(k * 2 - 0.8)) + 0.035 * math.sin(k * 5 + 0.4), y, knot[2] - 0.085 + 0.03 * k + dz * (1.4 - 0.6 * k)) for k, y in zip(np.linspace(0, 1, 7), ys)]
        t.lock(pts, 0.042, (H, H1, H2)[i % 3], w, out=lambda q: (q - V(0, 0, knot[2] - 0.07)) * V(1, 0, 1) + V(0, 0, -0.01), tip=H2, shine=SH_, thick=0.5)
    if hat:
        hat(t)
    fur_ = [knot + V(math.cos(a) * 0.052, math.sin(a) * 0.05, -0.028) for a in np.arange(24) / 24 * TAU]
    t.tube(fur_, 0.017, GOLDY, "head", seg=8, mat="satin", closed=True)
    if not hat and not night:
        t.bow(knot + V(0, 0.02, -0.075), 0.10, "#4fc3b5", "head", face_to(V(0, 0.25, -1)), tails=1.2, edge=GOLDY, knot="gem:#ff4f9a")


def short_hair(t, colors, front=22, side=2, back=-24, n=20, layers=3, messy=0.0, w=0.05, seed=1, cap_front=1.52, shine=None, sweep=0.0):
    """a boy's hair: locks from the crown of the head down to the hairline"""
    rnd = np.random.default_rng(seed)
    hair_cap(t, colors[0], front=cap_front, sides=1.26, back=1.12)
    for j in range(layers):
        for i in range(n):
            az = (i + 0.5 * (j % 2)) / n * 360 - 180 + rnd.uniform(-5, 5)
            k = abs(az) / 180
            end = front + (side - front) * float(step(0.22, 0.5, V(k))[0]) + (back - side) * float(step(0.55, 0.85, V(k))[0]) + j * 11 + rnd.uniform(-4, 4)
            a2 = az + sweep * (1 - k) + messy * rnd.uniform(-14, 14)
            lift = 1.045 + 0.03 * j
            p = [scalp(180 + az * 0.35, 84 - 4 * j, 0.97 + 0.02 * j), scalp(az * 0.9, 62 + 6 * j, lift), scalp(a2 * 0.97 + az * 0.03, (62 + end) / 2, lift + 0.03), scalp(a2, end + 6, lift + 0.025), scalp(a2 + messy * rnd.uniform(-10, 10), end - 5, lift + 0.03 * messy * rnd.uniform(-0.5, 2))]
            t.lock(p, w * rnd.uniform(0.85, 1.1), colors[(i + j) % 2], "head", out=lambda q: q - HEAD, tip=colors[2], shine=shine or colors[3], thick=0.36)


def isa_hair(t, b, hat=None):
    short_hair(t, DARKH, front=30, side=-4, back=-26, n=17, sweep=22, w=0.056, seed=3, cap_front=1.56)
    if hat:
        hat(t)


def uku_hair(t, b, hat=None, night=False):
    short_hair(t, ("#6a3f24", "#7a4b2c", "#935e38", "#d39a66"), front=16, side=0, back=-24, n=17, messy=1.0 if not hat else 0.2, w=0.05, seed=7, cap_front=1.55)
    if not hat:  # one lock always stands up
        t.lock([scalp(150, 80, 1.02), scalp(150, 84, 1.16), scalp(20, 80, 1.26), scalp(10, 68, 1.24)], 0.03, "#7a4b2c", "head", tip="#935e38")
        t.lock([scalp(200, 78, 1.02), scalp(210, 84, 1.14), scalp(-40, 82, 1.2), scalp(-50, 70, 1.2)], 0.024, "#6a3f24", "head", tip="#935e38")
    if hat:
        hat(t)


# ---------------------------------------------------------------- a beard
def beard(t, color, dark, tip=None, long=0.0, off=0.011, high=1.17, shine=None, width=1.0):
    """grows on the real head: a soft shell over jaw and chin with an opening for the mouth, a moustache; long > 0: hangs down that far"""
    def g(p):
        x = np.abs(p[:, 0])
        line = 1.142 + (high - 1.142) * step(0.02, 0.05, x) + 0.05 * step(0.10, 0.18, x)
        d = head_d(p) - off * (0.7 + 0.6 * step(1.18, 1.08, p[:, 1]))
        d = smax(d, p[:, 1] - line, 0.012)
        d = smax(d, -0.045 - p[:, 2], 0.01)
        for s in S2:
            d = smax(d, -ell((s * 0.218, 1.200, -0.012), (0.042, 0.062, 0.05))(p), 0.012)
        hole = np.hypot((p[:, 0]) / 0.060, (p[:, 1] - 1.112) / 0.0310) - 1
        return smax(d, -np.maximum(hole * 0.03, 0.05 - p[:, 2]), 0.006)
    strands = lambda p: 0.5 + 0.5 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 46 + np.sin(p[:, 1] * 60) * 0.8)
    t.shape(g, color, "head", vox=0.0065, mat="hair", adapt=0.0, lo=(-0.24, 1.0, -0.08), hi=(0.24, 1.26, 0.27), paint=[(dark, lambda p: 0.45 * strands(p))])
    for s in S2:  # moustache
        for j, (dx, dy, w) in enumerate(((0.060, 0.004, 0.0092), (0.050, -0.0015, 0.0070))):
            pts = [onto(head_d, s * x, y)[0] + V(0, 0, 0.007) for x, y in ((0.003, 1.1490 - 0.003 * j), (dx * 0.4, 1.1510 - 0.003 * j), (dx * 0.8, 1.1450 - 0.003 * j), (dx * 1.05, 1.142 + dy))]
            t.lock(pts, w, color, "head", out=lambda q: q * V(1, 0, 1), tip=tip or color, thick=0.7, shine=shine)
    if long:
        rnd = np.random.default_rng(8)
        for row in range(3):
            n = 11 - row
            for i in range(n):
                k = i / (n - 1) * 2 - 1
                a = k * (1.15 - 0.18 * row) * width
                x0, z0 = math.sin(a) * (0.155 - 0.03 * row), math.cos(a) * (0.135 - 0.02 * row) + 0.035
                y0 = 1.078 + 0.055 * abs(k) - 0.014 * row
                q = onto(head_d, x0, max(1.072, y0))[0] if abs(x0) < 0.13 else V(x0, y0, z0)
                L = long * (1 - 0.55 * abs(k) ** 1.7) * (1 - 0.13 * row) * rnd.uniform(0.92, 1.05)
                w = 0.03 - 0.003 * row
                pts = [q + V(0, 0.010, -0.004), q + V(k * 0.012, -0.03, 0.022 + 0.008 * (2 - row))]
                pts += [V(x0 * (1 - 0.35 * h) + 0.008 * math.sin(h * 7 + i), y0 - 0.03 - L * h, q[2] * 0.75 + 0.075 + 0.012 * (2 - row) + 0.012 * math.sin(h * 5 + i * 2) - 0.02 * h) for h in (0.3, 0.6, 0.85, 1.0)]
                t.lock(pts, w, (color, mix(color, dark, 0.35))[i % 2] if False else color if i % 2 else dark2(color, dark), "head", out=lambda q: V(0, 0, 1) + q * V(2, 0, 0), tip=tip or color, shine=shine, thick=0.5)


def dark2(a, b, k=0.3):
    c = np.clip(mix(a, b, k), 0, 1)
    return "#%02x%02x%02x" % tuple(int(round(255 * ((x * 12.92) if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055))) for x in c)


# ---------------------------------------------------------------- Ema
TEAL, MINT, GOLD2 = "#2fb3a6", "#8fe3d8", "#ffd447"
GOWN = [(0.668, 0.096), (0.655, 0.12), (0.60, 0.175), (0.50, 0.235), (0.38, 0.292), (0.24, 0.348), (0.135, 0.385), (0.09, 0.392)]
EMA_NECK = lambda u: 0.878 - 0.03 * np.exp(-((np.minimum(u, 1 - u)) / 0.07) ** 2) + 0.03 * step(0.3, 0.5, np.minimum(u, 1 - u))


def ema_dress(t, b):
    S = Skirt(GOWN, folds=14, amp=0.018)
    S.cloth(t, TEAL, tip=MINT, nv=18, deep=0.55)
    S.cloth(t, "#1d776f", v0=0.4, lift=-0.008, nv=4)
    n = 7
    edge = lambda u: 0.50 + 0.20 * np.abs(np.cos(u * TAU * n / 2)) ** 0.8
    O = Skirt([(y, r + 0.012) for y, r in GOWN], folds=28, amp=0.005)
    def swag(u, v, p):
        k = np.abs(np.cos(u * TAU * n / 2))
        return mix("#4fcfc0", "#c6f6ee", step(0.1, 0.95, v)) * (0.74 + 0.26 * (0.5 + 0.5 * np.cos(v * 17 * k)))[:, None]
    t.grid(lambda u, v: O.at(u, edge(u) * v, 0.007 * np.cos(v * 17 * np.abs(np.cos(u * TAU * n / 2))) * v + 0.008 * np.sin(v * math.pi)), 168, 24, swag, skirt_w, "satin", closed=True, centre=lambda p: p * V(0, 1, 0))
    rim = O.path(edge, 0.004, 240)
    t.lace(rim, lambda p: p * V(1, 0, 1) * 0.35 + V(0, -1, 0), 0.036, "#ffffff", skirt_w, repeat=60)
    t.beads(rim, 0.0055, 0.0145, GOLD, skirt_w, "metal", closed=True, seg=6)
    for i in range(n):
        q, R = O.spot((i + 0.5) / n, 0.505, 0.01)
        t.rose(q, 0.031, ("#ff7fb4", GOLD2)[i % 2], skirt_w, R, tip=("#ffd0e4", "#fff0b0")[i % 2], leaves="#5fbf73")
    for i in range(28):
        q, R = S.spot((i + 0.5) / 28, 0.84 + 0.045 * (i % 2), 0.003)
        t.puffy("flower" if i % 2 else "round", q, 0.013 if i % 2 else 0.007, "#ffffff" if i % 2 else GOLD, skirt_w, R, 0.3, "satin" if i % 2 else "metal")
    S.cloth(t, GOLD2, v0=0.935, v1=0.985, lift=0.004, mat="glitter", nv=2, deep=0.75)
    for v in (0.932, 0.988):
        t.tube(S.path(v, 0.005), 0.0042, GOLD, skirt_w, seg=6, mat="metal", closed=True)
    t.lace(S.path(0.985, 0.0, 240), lambda p: p * V(1, 0, 1) * 0.4 + V(0, -1, 0), 0.045, "#ffffff", skirt_w, repeat=60)
    bodice(t, TEAL, EMA_NECK, off=0.014, paint=[(MINT, lambda p: step(0.76, 0.9, p[:, 1]) * 0.55)])
    N = around(EMA_NECK, 0.0155, 120)
    t.lace(N + V(0, -0.006, 0), lambda p: p * V(1, 0, 1) * 1.6 + V(0, 1, 0), 0.028, "#ffffff", "chest", repeat=32)
    t.beads(N, 0.005, 0.012, GOLD, "chest", "metal", closed=True, seg=6)
    for s in S2:
        for k in range(4):  # gold embroidery up the front
            P = np.array([on_body((s * (0.018 + 0.028 * k + 0.012 * math.sin(h * 5 + k))) % 1, 0.685 + (0.15 - 0.022 * k) * h, 0.0165)[0] for h in np.linspace(0, 1, 10)])
            t.filigree(P, 0.0026, bone=torso_w, n=20, seg=5)
        c = puff_sleeve(t, s, TEAL, r=0.084, L=0.10, tip=MINT)
        t.tube(c, 0.008, GOLD2, "arm" + LR[s], seg=8, mat="satin", closed=True)
        t.lace(c, lambda p, s=s: (p - p.mean(0)) * 11 + ARM * m1(s), 0.05, "#ffffff", "arm" + LR[s], repeat=12)
        earring(t, s, "#2fe0c8")
        t.beads(arm_ring(s, 0.95, 0.0345), 0.0062, 0.0135, GOLD, "fore" + LR[s], "metal", closed=True, seg=7, every=(4, 0.0078, "#2fe0c8", "gloss"))
    q = belt(t, 0.672, GOLD2, 0.012, 0.017, off=0.012, buckle=None, mat="satin")
    t.jewel(q + V(0, 0, 0.004), 0.025, "#ff4f9a", "hips", face_to(V(0, 0.1, 1)), "oval", beaded=True)
    b |= {"sash": ("hips", (0, 0.665, -0.13))}
    t.bow(V(0, 0.672, -0.135), 0.115, GOLD2, "hips", face_to(V(0, 0.25, -1)), tails=2.6, edge="#fff0b0", knot="gem:#2fe0c8", tailbone="sash", droop=0.12)
    q, R = necklace(t, every=(5, 0.0085, "#2fe0c8", "gloss"))
    t.jewel(q + V(0, -0.02, 0.006), 0.0175, "#2fe0c8", "chest", R, "drop", claws=0, beaded=True)


def ema_shoes(t, b):
    for s in S2:
        rim, f = shoe(t, s, "#2aa195", sole=GOLD, heel=0.055)
        t.beads(rim, 0.0042, 0.0098, GOLD, "foot" + LR[s], "metal", closed=True, seg=6)
        c, nn = F_.onto_top(f, s * 0.083, 0.08)
        t.jewel(c, 0.019, "#ff4f9a", "foot" + LR[s], face_to(unit(nn + V(0, 0.1, 0.3)), (0, 0.5, -1)), "oval", beaded=True)


EMA = dict(iris="#5a3a1c", brow="#4f2f1c", tone="#ffd8c0", head=0.86)


def ema():
    return girl("ema", hair=ema_hair, dress=ema_dress, shoes=ema_shoes, **EMA)


def ema_winter():
    hat = knit_hat(GOLDY, "#fff0b8", FUR, crownlet=("#2fe0c8", "#ff4f9a", "#ff4f9a"))
    return girl("emaWinter", hair=lambda t, b: ema_hair(t, b, hat), hands=False, legs=False, **EMA,
                dress=winter("#2fb3a6", "#52cabd", FUR, GOLDY, "#ffffff", "#ffc933", LONG, belt_c="#ffffff", buttons=(0.73, 0.79, 0.85), chest="flower", leg="#1f8a80", mitdeco=("flower", "#ffffff"), scarf_side=-1),
                shoes=lambda t, b: boots(t, "#1f8a80", FUR, deco=boot_deco("bow", GOLDY)))


# ---------------------------------------------------------------- Isa
ISA = dict(iris="#4a3018", brow="#4f2f1c", tone="#fbcfb2", head=0.84, drop=0.012, lashes=0.0, brow_w=1.7)
isa_beard = lambda t, b=None: beard(t, "#563420", "#38200f", tip="#74492c", shine="#a8744c")


def isa_clothes(t, b):
    BLUE, RED = "#2f62c9", "#d8344f"
    prof = [(0.674, 0.118), (0.655, 0.148), (0.62, 0.158), (0.55, 0.168), (0.49, 0.178)]
    sh = top_shape(0.026, 0.017, 0.0, 0.03)
    S, f = coat(t, BLUE, prof, sh, mat="satin", neck=0.985, folds=6, amp=0.004, tip="#3f7ae0")
    trousers(t, "#2a3566", 0.014, 0.10, "satin", stripe=GOLD)
    t.lace  # (nothing lacy for a king)
    L = front_line(f, S, 0.93, off=0.003)
    t.tube(L, 0.0085, GOLD, skirt_or_torso, seg=8, mat="metal")
    for y in np.linspace(0.70, 0.885, 5):  # golden cords across the chest
        w = 0.055 + 0.17 * (y - 0.70)
        P = [onto(f, x, y + 0.012 * math.cos(x / w * math.pi / 2))[0] + V(0, 0, 0.004) for x in np.linspace(-w, w, 13)]
        t.tube(P, 0.0048, GOLD, torso_w, seg=6, mat="metal")
        for s in S2:
            t.ball(P[0] if s < 0 else P[-1], 0.0105, GOLD, torso_w, "metal", seg=10)
    t.tube(S.path(0.985, 0.002), 0.0085, GOLD, skirt_w, seg=6, mat="metal", closed=True)
    belt(t, 0.672, "#6a3a22", 0.014, 0.02, f=f, off=0.001)
    N = ring_neck(0.084, 0.99)
    t.tube(N, 0.0175, RED, "chest", seg=10, mat="satin", closed=True)
    t.beads(N + unit((N - N.mean(0)) * V(1, 0, 1)) * 0.015, 0.0052, 0.0135, GOLD, "chest", "metal", closed=True, seg=6)
    for s in S2:
        c = arm_ring(s, 0.9, 0.0515)
        t.tube(c, 0.0145, RED, "fore" + LR[s], seg=10, mat="satin", closed=True)
        t.tube(arm_ring(s, 0.86, 0.053), 0.005, GOLD, "fore" + LR[s], seg=6, mat="metal", closed=True)
        q = SH * m1(s) + V(s * 0.028, 0.066, 0)  # epaulettes
        t.ball(q, (0.05, 0.014, 0.048), GOLD, sleeve_w(s), "metal", R=rot(rz=-s * 24), seg=18)
        for a in np.linspace(-1.5, 1.5, 11):
            p0 = q + rot(rz=-s * 24) @ V(s * math.cos(a) * 0.048, 0, math.sin(a) * 0.046)
            t.tube([p0, p0 + V(s * 0.01, -0.03, 0)], 0.0052, GOLDY, sleeve_w(s), seg=6, mat="metal")
    # a star of honour on a ribbon across the chest
    q, nn = onto(f, 0.082, 0.83)
    t.puffy("star", q + nn * 0.004, 0.028, GOLD, "chest", face_to(nn), 0.3, "metal"); t.gem(q + nn * 0.013, 0.0095, RED, "chest", face_to(nn))


def isa_boots(t, b):
    for s in S2:
        n, x = LR[s], s * 0.08
        f = lambda p, s=s: foot(s, p - V(0, 0.016, 0)) - 0.012
        leg = cap((s * 0.078, 0.3, 0.004), (x, 0.08, 0), 0.067, 0.052)
        top = lambda p: 0.27 + 0.02 * step(0.0, 0.06, p[:, 2])
        t.shape(lambda p: smax(smax(smin(f(np.stack([p[:, 0], np.maximum(p[:, 1], 0.045), p[:, 2]], 1)), leg(p), 0.02), p[:, 1] - top(p), 0.004), 0.014 - p[:, 1], 0.004), "#4a2c1e", foot_w(s), vox=0.0085, mat="gloss", adapt=0.0, lo=(x - 0.11, 0, -0.12), hi=(x + 0.11, 0.31, 0.19))
        bx_ = lambda p: np.maximum(f(np.stack([p[:, 0], np.full(len(p), 0.05), p[:, 2]], 1)) - 0.002, np.abs(p[:, 1] - 0.010) - 0.010)
        t.shape(bx_, "#2b1a14", "foot" + n, vox=0.0085, mat="gloss", adapt=0.0, lo=(x - 0.12, -0.01, -0.12), hi=(x + 0.12, 0.035, 0.19))
        a = np.arange(40) / 40 * TAU
        P = np.stack([s * 0.0785 + np.sin(a) * 0.066, 0.276 + 0.012 * np.cos(a), np.cos(a) * 0.066 + 0.004], 1)
        t.tube(P, 0.0085, GOLD, "shin" + n, seg=8, mat="metal", closed=True)


def isa():
    return girl("isa", hair=isa_hair, dress=isa_clothes, shoes=isa_boots, skirt=True, legs=False, extra=isa_beard, **ISA)


def isa_winter():
    hat = knit_hat("#e23b4e", "#3f6fd6", FUR, front=1.49)
    return girl("isaWinter", hair=lambda t, b: isa_hair(t, b, hat), hands=False, legs=False, skirt=True, extra=isa_beard, **ISA,
                dress=winter("#2f62c9", "#3f78e0", "#f4e6d4", "#e23b4e", "#ffffff", "#e23b4e", STRAIGHT, grow=0.034, broad=0.03, belt_c="#5a3626", buttons=(0.73, 0.79, 0.85), chest="round", leg="#27336a", hem=0.022),
                shoes=lambda t, b: boots(t, "#6a4030", "#f4e6d4", wide=1.12, mat="velvet"))


# ---------------------------------------------------------------- Uku
UKU = dict(iris="#6b4020", brow="#6a3f24", tone="#ffdac4", head=1.12, drop=0.022, lashes=0.0, brow_w=0.9)


def uku_clothes(t, b):
    O, O2 = "#ff9a3d", "#ffb968"
    prof = [(0.674, 0.108), (0.655, 0.130), (0.61, 0.144), (0.54, 0.165), (0.49, 0.178)]
    S, f = coat(t, O, prof, top_shape(0.02, 0.018), mat="satin", neck=0.972, folds=7, amp=0.005, tip=O2)
    trousers(t, "#3f78d8", 0.022, 0.255, "satin", cuff=GOLD2)
    t.tube(S.path(0.985, 0.002), 0.0085, GOLD2, skirt_w, seg=6, mat="satin", closed=True)
    belt(t, 0.672, "#3f78d8", 0.013, 0.018, f=f, off=0.001)
    N = ring_neck(0.078, 0.98)
    t.tube(N, 0.0115, "#ffffff", "chest", seg=8, mat="satin", closed=True)
    q, nn = onto(f, 0, 0.805)
    t.puffy("star", q + nn * 0.002, 0.048, GOLD, "chest", face_to(nn), 0.22, "metal"); t.jewel(q + nn * 0.012, 0.0145, "#3f8cff", "chest", face_to(nn), claws=0)
    for s in S2:
        t.tube(arm_ring(s, 0.9, 0.052), 0.0095, "#ffffff", "fore" + LR[s], seg=8, mat="satin", closed=True)
        for k in (0.25, 0.4):
            t.tube(arm_ring(s, k, 0.0595), 0.005, GOLD2, "arm" + LR[s], seg=6, mat="satin", closed=True)


def uku_shoes(t, b):
    for s in S2:
        sock(t, s, "#ffffff", 0.165, None, heel=0.0)
        rim, f = shoe(t, s, "#3f78d8", sole="#ffffff", heel=0.0, off=0.011)
        t.tube(rim, 0.0062, GOLD2, "foot" + LR[s], seg=6, mat="satin", closed=True)
        for z in (0.026, 0.052):
            shoe_strap(t, s, f, z, "#ffffff", w=0.0075)
        c, nn = F_.onto_top(f, s * 0.088, 0.095)
        t.puffy("star", c, 0.02, GOLD, "foot" + LR[s], face_to(unit(nn), (0, 0.5, -1)), 0.3, "metal")


def uku():
    return girl("uku", hair=uku_hair, dress=uku_clothes, shoes=uku_shoes, skirt=True, legs=True, **UKU)


def uku_pj():
    return girl("ukuPj", hair=lambda t, b: uku_hair(t, b, night=True), dress=pj("#d2e9ff", "#5fa8f0", GOLD2, "star", False), shoes=slippers("#7fbdf5"), skirt=False, legs=False, **UKU)


def uku_winter():
    """wrapped up so warmly that he looks like a ball"""
    hat = knit_hat("#3f8ce8", "#ffb04a", "#ff8a2a", front=1.47, k=1.22)
    def suit(t, b):
        O = "#ff9a3d"
        Q = 0.013
        puff = lambda s, r=0.06: Q * (np.abs(np.sin(s / r * math.pi)) ** 0.6 - 0.6)
        S = Skin(O, k=0.05, vox=0.0115, wsoft=0.022)
        S.add(lambda p: ell((0, 0.66, 0.01), (0.205, 0.20, 0.185))(p) - puff(p[:, 1] - 0.5, 0.075), "spine")
        S.add(ell((0, 0.86, 0), (0.15, 0.095, 0.125)), "chest", 0.07)
        for s in S2:
            S.add(lambda p, s=s: cap(SH * V(s * 0.8, 1, 1), EL * m1(s), 0.075, 0.069)(p) - puff((p * m1(s) - SH) @ ARM), "arm" + LR[s], 0.03)
            S.add(lambda p, s=s: cap(EL * m1(s), WR * m1(s), 0.069, 0.06)(p) - puff((p * m1(s) - SH) @ ARM), "fore" + LR[s], 0.015)
            S.cut(lambda p, s=s: np.where(p[:, 0] * s > 0.25, ((WR - SH) @ ARM - 0.02) - (p * m1(s) - SH) @ ARM, 1.0), 0.004)
        for s in S2:
            S.add(lambda p, s=s: cap((s * 0.078, 0.5, 0), (s * 0.085, 0.3, 0.004), 0.115, 0.09)(p) - puff(p[:, 1], 0.07), "leg" + LR[s], 0.03)
            S.add(lambda p, s=s: cap((s * 0.085, 0.3, 0.004), (s * 0.082, 0.17, 0), 0.09, 0.08)(p) - puff(p[:, 1], 0.07), "shin" + LR[s], 0.02)
        S.cut(lambda p: np.where(np.abs(p[:, 0]) < 0.09, 0.95 - p[:, 1], 1.0), 0.004)
        S.cut(lambda p: p[:, 1] - 0.13, 0.004)
        S.paint("#ffb968", lambda p: 0.7 * step(0.80, 0.86, p[:, 1]))
        t.skin(S, (-0.46, 0.1, -0.24), (0.46, 1.0, 0.26), ao=False, mat="velvet")
        P = np.array([onto(S.d, 0, y)[0] + V(0, 0, 0.001) for y in np.linspace(0.92, 0.50, 22)])
        t.tube(P, 0.0075, "#3f8ce8", torso_w, seg=8, mat="gloss")
        t.beads(P + V(0, 0, 0.0065), 0.0035, 0.011, "#e8eef8", torso_w, "metal", seg=5)
        t.tube([P[1] + V(0, 0, 0.008), P[1] + V(0, -0.03, 0.013)], 0.007, GOLD2, "chest", seg=6, mat="metal")
        q, nn = onto(S.d, 0.095, 0.79)
        t.puffy("star", q + nn * 0.002, 0.036, GOLD2, "chest", face_to(nn), 0.28, "satin")
        cuffs_fur(t, "#ffffff", 0.019, 0.925, 0.062)
        scarf(t, "#3f8ce8", "#ffffff", y=0.965, r=0.038, ends=((0.05, 0.12),), side=-1)
        mittens(t, "#e23b4e", "#ffffff", ("star", GOLD2))
    return girl("ukuWinter", hair=lambda t, b: uku_hair(t, b, hat), dress=suit, shoes=lambda t, b: boots(t, "#3f6fd6", "#ffffff", 0.17, deco=boot_deco("star", GOLD), wide=1.2), skirt=False, legs=False, hands=False, **UKU)


# ---------------------------------------------------------------- crowns
def crown_of(name, stones, n=8, tall=0.17, low=0.125, r0=0.185, r1=0.215, metal=GOLD, cap_c="#ff8fc0", cuts=("oval", "round"), cross=False):
    def f():
        t = Toy(name)
        ring = lambda u, y, k=0.0: np.stack([np.sin(u * TAU) * (r0 + (r1 - r0) * y / 0.12 + k), 0 * u + y, np.cos(u * TAU) * (r0 + (r1 - r0) * y / 0.12 + k)], 1).astype(F)
        U = np.arange(120) / 120
        t.grid(lambda u, v: ring(u, 0.045 * v, 0.003 * np.sin(v * math.pi)), 72, 4, metal, None, "metal", closed=True, centre=(0, 0.02, 0))
        t.grid(lambda u, v: ring(u, 0.045 * v, -0.006), 72, 1, "#e8a92a", None, "metal", closed=True, centre=lambda p: p * 2)
        for y in (0.0, 0.045):
            t.tube(ring(U, y), 0.007, metal, None, seg=8, mat="metal", closed=True)
        for i in range(n):
            u0, w = i / n, 0.5 / n
            h = tall if i % 2 == 0 else low
            P = lambda x, y, k=0.0: ring(np.array([u0 + x * w]), y, k)[0]
            out = face_to(ring(np.array([u0]), 0)[0])
            for s in S2:
                t.filigree([P(s * 0.98, 0.046), P(s * 0.75, 0.046 + (h - 0.046) * 0.2), P(s * 0.3, 0.046 + (h - 0.046) * 0.6), P(0, h)], 0.0068, metal, ends=False, n=20)
                t.filigree([P(s * 0.8, 0.052), P(s * 0.38, 0.062), P(s * 0.3, 0.082), P(s * 0.5, 0.088)], 0.004, metal, n=16, seg=5)
            c = stones[i % len(stones)]
            t.jewel(P(0, 0.047 + (h - 0.047) * 0.42, 0.003), 0.034 if i == 0 else 0.026 if i % 2 == 0 else 0.018, c, None, out, cuts[i % len(cuts)], beaded=i % 2 == 0, claws=4)
            t.gem(ring(np.array([u0 + 1 / n / 2]), 0.023, 0.004)[0], 0.0135, stones[(i + 1) % len(stones)], None, face_to(ring(np.array([u0 + 1 / n / 2]), 0)[0]), "round", seed=i)
            t.gem(P(0, 0.023, 0.004), 0.0135, "#ffffff", None, out, "square", seed=i + 4)
            tip = P(0, h)
            if cross and i % 2 == 0:
                t.puffy([(-0.3, -1), (0.3, -1), (0.25, -0.3), (1, -0.4), (1, 0.4), (0.25, 0.3), (0.3, 1), (-0.3, 1), (-0.25, 0.3), (-1, 0.4), (-1, -0.4), (-0.25, -0.3)], tip + V(0, 0.02, 0), 0.026, metal, None, out, 0.3, "metal")
            else:
                t.ball(tip + V(0, 0.012, 0), 0.0145, PEARL, None, "pearl", seg=12)
        t.shape(lambda p: smax(ell((0, 0.012, 0), (r0 - 0.007, 0.08, r0 - 0.007))(p), 0.012 - p[:, 1], 0.01), cap_c, None, vox=0.012, mat="velvet", near=((0, 0.05, 0), 0.22))
        return t.build()
    return f


CAST = {"fridaWinter": frida_winter, "ema": ema, "emaWinter": ema_winter, "isa": isa, "isaWinter": isa_winter, "uku": uku, "ukuPj": uku_pj, "ukuWinter": uku_winter}
CROWNS = {"ema": crown_of("crownEma", ("#2fe0c8", "#ff4f9a"), 10, 0.17, 0.12, cap_c="#4fc3b5"), "isa": crown_of("crownIsa", ("#ff3b4e", "#3f7ae0"), 8, 0.15, 0.115, cap_c="#c22a45", cross=True, cuts=("square", "round")),
          "uku": crown_of("crownUku", ("#3f8cff", "#ff8a2a", "#3fcf6a"), 6, 0.125, 0.095, cap_c="#ffb968")}
PROPS = {}
