"""The princess's body, face and the helpers every dress, shoe and hairdo is made with.

She stands on y = 0 facing +z, 1.53 tall, arms held a little away from the sides. Feet at x = +-0.08; waist y 0.66,
shoulders 0.91, chin 1.05, eyes 1.22 (before the neck gets shorter, NECK in head.py), top of the hair about 1.53. L is her left = +x.
Hairdos are drawn round a bigger head (HEAD, HR, scalp) and squeezed onto the real one by `small`.
"""
import kit
from kit import *
from head import *  # the head and the face

GOLD, ROSE, SILVER = "#ffc53a", "#ffb09c", "#e9eef8"
PEARL, WHITE, DARK = "#fff4ea", "#ffffff", "#2b1d2e"
WAIST = 0.665
SH, EL, WR = V(0.15, 0.91, 0), V(0.25, 0.791, 0.0), V(0.34, 0.684, 0.0)
ARM = unit(WR - SH)
m1 = lambda s: V(s, 1, 1)

BONES = {
    "root": (None, (0, 0, 0)), "hips": ("root", (0, 0.56, 0)), "spine": ("hips", (0, 0.68, 0)), "chest": ("spine", (0, 0.8, 0)), "head": ("chest", (0, 1.03, 0)),
    "mSmile": ("head", (0, 1.127, 0.2)), "mOpen": ("head", (0, 1.127, 0.2)), "mO": ("head", (0, 1.126, 0.2)),
}
for s in S2:
    n = LR[s]
    BONES |= {
        "arm" + n: ("chest", tuple(SH * m1(s))), "fore" + n: ("arm" + n, tuple(EL * m1(s))), "hand" + n: ("fore" + n, tuple(WR * m1(s))),
        "leg" + n: ("hips", (s * 0.075, 0.53, 0)), "shin" + n: ("leg" + n, (s * 0.078, 0.3, 0)), "foot" + n: ("shin" + n, (s * 0.08, 0.075, 0)),
    }
SK = 8  # skirt panels; panel 0 is the front, then towards her left
SKIRT_BONES = {}
for i in range(SK):
    a = TAU * i / SK
    SKIRT_BONES[f"skA{i}"] = ("hips", (math.sin(a) * 0.09, 0.64, math.cos(a) * 0.08))
    SKIRT_BONES[f"skB{i}"] = (f"skA{i}", (math.sin(a) * 0.27, 0.45, math.cos(a) * 0.25))


# ---------------------------------------------------------------- body
def small(p):
    """from the big head of the hairdos to the real one; hair hanging below the shoulders stays where it is"""
    p = np.asarray(p, dtype=F)
    h = step(0.80, 1.05, p[:, 1])[:, None]
    q = p * (1 + (V(KX, 1, KZ) - 1) * h)
    q[:, 1] = np.where(p[:, 1] > 1.03, 1.03 + (p[:, 1] - 1.03) * KY, p[:, 1])
    return q


def torso_parts():
    P = [(ell((0, 0.585, 0), (0.118, 0.095, 0.1)), "hips", 0), (ell((0, 0.7, 0.005), (0.096, 0.09, 0.082)), "spine", 0.06), (ell((0, 0.83, 0), (0.122, 0.105, 0.09)), "chest", 0.07),
         (cap((0, 0.88, -0.005), (0, 1.06, 0.0), 0.050, 0.044), "chest", 0.04)]
    for s in S2:
        P += [(cap(SH * V(s * 0.72, 1, 1), SH * m1(s), 0.052, 0.046), "chest", 0.05), (cap(SH * m1(s), EL * m1(s), 0.045, 0.038), "arm" + LR[s], 0.02), (cap(EL * m1(s), WR * m1(s), 0.038, 0.03), "fore" + LR[s], 0.01)]
    return P


def torso_d(p, arms=True):
    out = None
    for f, b, k in torso_parts():
        if not arms and b[:3] in ("arm", "for"):
            continue
        out = f(p) if out is None else smin(out, f(p), k)
    return out


def leg_d(p):
    out = None
    for s in S2:
        for f, k in ((cap((s * 0.07, 0.56, 0), (s * 0.078, 0.3, 0.004), 0.066, 0.05), 0), (cap((s * 0.078, 0.3, 0.004), (s * 0.08, 0.08, 0), 0.05, 0.036), 0.015)):
            out = f(p) if out is None else smin(out, f(p), k)
    return out


def body(t, tone, arms=True, legs=True, blush=None, freckles=False, lips=None, hands=True):
    head_skin(t, tone, blush, freckles)
    b = Skin(tone, k=0.05, vox=0.011, wsoft=0.018)
    for f, bone, k in torso_parts():
        if arms or bone[:3] not in ("arm", "for"):
            b.add(f, bone, k)
    b.paint("#d9907c", lambda p: 0.4 * (1 - step(1.0, 1.05, p[:, 1])) * step(0.97, 1.03, p[:, 1]))  # shadow under the chin
    t.skin(b, (-0.42, 0.45, -0.16), (0.42, 1.08, 0.16), ao=False)
    if arms and hands:
        for s in S2:
            hand(t, tone, s)
    if legs:
        for s in S2:
            g = Skin(tone, k=0.02, vox=0.012, wsoft=0.02)
            g.add(cap((s * 0.07, 0.56, 0), (s * 0.078, 0.3, 0.004), 0.066, 0.05), "leg" + LR[s])
            g.add(cap((s * 0.078, 0.3, 0.004), (s * 0.08, 0.075, 0), 0.05, 0.036), "shin" + LR[s])
            g.blob(blush or "#ff8d96", ell((s * 0.078, 0.31, 0.055), 0.025), 0.03)
            t.skin(g, (s * 0.08 - 0.09, 0, -0.1), (s * 0.08 + 0.09, 0.66, 0.1), ao=False)


def hand(t, tone, s):
    """a small hand: palm, four fingers a little curled, thumb to the front, pink nails"""
    n = "hand" + LR[s]
    M = m1(s)
    side = V(0, 0, 1)
    h = Skin(tone, k=0.012, vox=0.0062)
    palm = WR + ARM * 0.034
    h.add(cap((WR - ARM * 0.012) * M, (WR + ARM * 0.02) * M, 0.0295, 0.028), n)
    R = np.stack([np.cross(ARM, side), ARM, side], 1)
    h.add(ell(palm * M, (0.0215, 0.038, 0.036), np.diag(M) @ R @ np.diag(M)), n, 0.02)
    inward = -np.cross(ARM, side) * np.sign(np.cross(ARM, side)[0])
    for i in range(4):
        z = (i - 1.5) * 0.0165
        L = [0.036, 0.043, 0.042, 0.033][3 - i]
        a = palm + ARM * 0.028 + side * z
        m = a + ARM * L * 0.6 + inward * 0.004
        e = m + ARM * L * 0.45 + inward * 0.012
        h.add(cap(a * M, m * M, 0.0098, 0.0094), n, 0.006); h.add(cap(m * M, e * M, 0.0094, 0.0085), n, 0.004)
        t.ball((e - inward * 0.0062 + ARM * 0.0035) * M, (0.0045, 0.006, 0.0052), "#ff9fb8", n, "gloss", seg=6)
    a = palm + side * 0.026 - ARM * 0.012
    e = a + side * 0.024 + ARM * 0.026 + inward * 0.006
    h.add(cap(a * M, e * M, 0.0125, 0.0098), n, 0.012)
    c = palm * M
    t.skin(h, c - 0.1, c + 0.1, ao=False)


# ---------------------------------------------------------------- clothes
class Skirt:
    """a gathered skirt. prof = [(y, radius)...] from the waist to the hem, folds = how many, amp = how deep at the hem.
    at(u, v, lift): u 0..1 round (0 = front, towards her left), v 0 = waist .. 1 = hem; normal(u, v); weights = skirt bones."""

    def __init__(self, prof, folds=12, amp=0.018, flat=0.92, phase=0.0):
        P = spline([(r, y, 0) for y, r in prof], 40)
        k = np.linspace(0, 1, 200)
        Q = along(P, k)
        self.k, self.R, self.Y = k, Q[:, 0], Q[:, 1]
        self.folds, self.amp, self.flat, self.phase = folds, amp, flat, phase

    def at(self, u, v, lift=0.0):
        u, v = np.atleast_1d(np.asarray(u, dtype=F)), np.atleast_1d(np.asarray(v, dtype=F))
        u, v = np.broadcast_arrays(u, v)
        a = u * TAU
        w = np.cos(a * self.folds + self.phase)
        r = np.interp(v, self.k, self.R) + self.amp * (w - 0.35 * np.cos(2 * a * self.folds + self.phase)) * np.clip(v, 0, 1.2) ** 1.2 + lift
        return np.stack([np.sin(a) * r, np.interp(v, self.k, self.Y) + 0.3 * lift * v, np.cos(a) * r * self.flat], 1).astype(F)

    def normal(self, u, v):
        e = 2e-3
        n = np.cross(self.at(np.asarray(u) + e, v) - self.at(np.asarray(u) - e, v), self.at(u, np.asarray(v) + e) - self.at(u, np.asarray(v) - e))
        n = unit(n)
        q = self.at(u, v) * V(1, 0, 1)
        return np.where((n * q).sum(1, keepdims=True) < 0, -n, n)

    def shade(self, color, tip=None, deep=0.62):
        """colour function: darker in the folds, towards `tip` at the hem"""
        def f(u, v, p):
            w = 0.5 + 0.5 * np.cos(u * TAU * self.folds + self.phase)
            c = mix(color, tip or color, step(0.35, 1.0, v))
            return c * (1 - (1 - deep) * (1 - w) * np.clip(v * 1.6, 0.25, 1))[:, None]
        return f

    def cloth(self, t, color, v0=0.0, v1=1.0, lift=0.0, mat="satin", tip=None, nu=None, nv=12, deep=0.62):
        """the skirt itself, or a part of it. v1 may be a function of u (scalloped edges)"""
        end = v1 if callable(v1) else (lambda u: v1)
        fn = lambda u, v: self.at(u, v0 + (end(u) - v0) * v, lift)
        sh = self.shade(color, tip, deep) if isinstance(color, str) else color
        return t.grid(fn, nu or self.folds * 8, nv, lambda u, v, p: sh(u, v0 + (end(u) - v0) * v, p), skirt_w, mat, closed=True, centre=lambda p: p * V(0, 1, 0))

    def path(self, v=1.0, lift=0.0, n=192, u0=0.0, u1=1.0):
        """a line round the skirt (v may be a function of u); for hems, piping, pearls. Closed when u0..u1 is the full round"""
        u = np.linspace(u0, u1, n, endpoint=(u1 - u0) < 0.999)
        return self.at(u, v(u) if callable(v) else np.full(n, v), lift)

    def spot(self, u, v, lift=0.004):
        """(point, rotation) for sewing something on"""
        n = self.normal([u], [v])[0]
        return self.at([u], [v])[0] + n * lift, face_to(n)


def skirt_w(p):
    """weights of the skirt bones: 8 panels round, each in two halves"""
    a = (np.arctan2(p[:, 0], p[:, 2]) / TAU % 1) * SK
    i = np.floor(a).astype(int) % SK
    f = a - np.floor(a)
    f = step(0, 1, f)
    top = step(0.665, 0.6, p[:, 1])
    low = step(0.53, 0.36, p[:, 1])
    out = {"hips": 1 - top}
    for k in range(SK):
        w = ((i == k) * (1 - f) + ((i + 1) % SK == k) * f) * top
        out[f"skA{k}"] = (w * (1 - low)).astype(F)
        out[f"skB{k}"] = (w * low).astype(F)
    return out


def torso_w(p):
    a, b = step(0.64, 0.72, p[:, 1]), step(0.74, 0.84, p[:, 1])
    return {"hips": 1 - a, "spine": a * (1 - b), "chest": a * b}


def around(y, off=0.0, n=96, f=None, u0=0.0, u1=1.0):
    """a line round her body, off = how far from the skin; y = height, or a function of u (0 = front, towards her left)"""
    f = f or (lambda p: torso_d(p, False))
    u = np.linspace(u0, u1, n, endpoint=(u1 - u0) < 0.999)
    d = np.stack([np.sin(u * TAU), 0 * u, np.cos(u * TAU)], 1)
    P = d * 0.4 + V(0, 1, 0) * (y(u) if callable(y) else np.full(n, y))[:, None]
    for _ in range(60):
        P = P - d * (f(P) - off)[:, None] * 0.9
    return P.astype(F)


def on_body(u, y, off=0.006, f=None):
    """(point, rotation) on her body for a brooch, a button..."""
    f = f or (lambda p: torso_d(p, False))
    P = around(y, off, 2, f, u, u + 1e-4)
    return P[0], face_to(grad(f, P[:1])[0])


def bodice(t, color, neck, off=0.011, bottom=WAIST - 0.015, mat="satin", paint=None, vox=0.0085):
    """a fitted top: her body, `off` thicker, cut at `bottom` and at the neckline neck(u) -> y. Arms stay bare"""
    f = lambda p: torso_d(p, False) - off
    def g(p):
        u = np.arctan2(p[:, 0], p[:, 2]) / TAU % 1
        d = smax(f(p), p[:, 1] - neck(u), 0.006)
        return smax(d, bottom - p[:, 1], 0.004)
    t.shape(g, color, torso_w, vox=vox, mat=mat, adapt=0.0, lo=(-0.24, bottom - 0.02, -0.16), hi=(0.24, 1.02, 0.16), paint=paint)


def puff_sleeve(t, s, color, r=0.082, L=0.105, folds=9, tip=None, mat="satin", start=-0.02, cuff=0.047, amp=0.055, lift=0.0):
    """a puffed sleeve round the upper arm; gives back the path of its cuff (closed) for a band, lace or pearls"""
    M = m1(s)
    X, Z = V(0, 0, 1), np.cross(ARM, V(0, 0, 1))
    def fn(u, v):
        a = u * TAU
        k = np.clip(np.sin(np.clip(v, 0, 1) ** 0.85 * math.pi), 0, 1)
        rad = (0.052 * (1 - v) + cuff * v) + (r - 0.05) * k ** 0.75
        rad = rad * (1 + amp * np.cos(a * folds) * (0.25 + k))
        c = SH + V(0.0, 0.004 + lift, 0) + ARM * (start + v * L)[:, None]
        return ((c + (X * np.cos(a)[:, None] + Z * np.sin(a)[:, None]) * rad[:, None]) * M).astype(F)
    col = lambda u, v, p: mix(color, tip or color, step(0.4, 1, v)) * (0.78 + 0.22 * np.cos(u * TAU * folds))[:, None]
    mid = (SH + ARM * L * 0.4) * M
    t.grid(fn, folds * 6, 10, col, sleeve_w(s), mat, closed=True, centre=mid)
    u = np.linspace(0, 1, 48, endpoint=False)
    return fn(u, np.ones(48))


def sleeve_w(s):
    def w(p):
        k = step(0.0, 0.05, (p * m1(s) - SH) @ ARM + 0.02)
        return {"chest": (1 - k) * 0.7, "arm" + LR[s]: 1 - (1 - k) * 0.7}
    return w


def arm_ring(s, k, r=None, n=36):
    """a closed ring round her arm, k = 0 shoulder .. 1 wrist: bracelets, glove edges"""
    r = r or 0.047 - 0.014 * k
    a = np.arange(n) / n * TAU
    X, Z = V(0, 0, 1), np.cross(ARM, V(0, 0, 1))
    return ((SH + ARM * float(np.linalg.norm(WR - SH)) * k + (X * np.cos(a)[:, None] + Z * np.sin(a)[:, None]) * r) * m1(s)).astype(F)


# ---------------------------------------------------------------- feet
def foot(s, p):
    """distance to a bare foot: heel at z -0.05, toes at z 0.13"""
    x = s * 0.08
    R = rot(ry=s * 7)
    d = smin(ell((x, 0.05, -0.012), (0.043, 0.047, 0.055))(p), ell((x + s * 0.007, 0.042, 0.07), (0.052, 0.036, 0.072), R)(p), 0.05)
    return smin(d, cap((x, 0.05, -0.005), (x, 0.13, 0.0), 0.04, 0.037)(p), 0.03)


def foot_w(s):
    n = LR[s]
    return lambda p: {"shin" + n: step(0.085, 0.12, p[:, 1]), "foot" + n: 1 - step(0.085, 0.12, p[:, 1])}


def shoe(t, s, color, sole="#ffffff", heel=0.042, top=0.062, open_front=0.045, open_back=-0.045, mat="gloss", off=0.008, paint=None, inside=None):
    """a slipper: her foot, a bit thicker, lifted onto a small heel, with a round opening on top.
    Gives back (rim path closed, foot function lifted by the heel) for piping, straps and bows"""
    x = s * 0.08
    f = lambda p: foot(s, p - V(0, heel * 0.8, 0) * step(0.1, -0.03, p[:, 2])[:, None] - V(0, 0.016, 0))
    c, h = (open_front + open_back) / 2, (open_front - open_back) / 2
    hole = lambda p: (np.hypot((p[:, 0] - x - s * 0.003) / 0.036, (p[:, 2] - c) / h) - 1) * 0.034
    rim_y = lambda z: top + 0.016 + 0.02 * step(0.02, -0.05, z) + heel * 0.8 * step(0.1, -0.03, z)
    def g(p):
        lift = heel * 0.8 * step(0.1, -0.03, p[:, 2])
        d = f(np.stack([p[:, 0], np.maximum(p[:, 1], 0.05 + lift), p[:, 2]], 1)) - off  # straight sides down to the sole
        d = smax(d, 0.012 + lift - p[:, 1], 0.006)
        d = smax(d, -np.maximum(hole(p), rim_y(p[:, 2]) - 0.03 - p[:, 1]), 0.004)
        return smax(d, p[:, 1] - rim_y(p[:, 2]) - 0.028, 0.004)
    t.shape(g, color, "foot" + LR[s], vox=0.0062, mat=mat, adapt=0.0, lo=(x - 0.09, 0, -0.1), hi=(x + 0.09, 0.17, 0.18), paint=paint)
    # sole and heel: the foot's outline seen from above
    up = lambda z: heel * 0.8 * step(0.1, -0.03, z)
    a = np.arange(40) / 40 * TAU
    d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1)
    O = V(x, 0.045, 0.035) + d * 0.13
    for _ in range(60):
        O = O - d * (foot(s, O) - off - 0.0025)[:, None] * 0.85
    c0 = V(x, 0, 0.035)
    rows = [(0.0, 0.0), (0.93, 0.0), (1.0, 0.005), (1.0, 0.013), (0.95, 0.018), (0.0, 0.018)]
    def so(u, v):
        i, k = (u % 1.0) * 40, v * (len(rows) - 1)
        q = np.stack([np.interp(i, np.arange(41), np.append(O[:, j], O[0, j])) for j in (0, 1, 2)], 1)
        m, y = np.interp(k, np.arange(6), [r[0] for r in rows]), np.interp(k, np.arange(6), [r[1] for r in rows])
        p = c0 + (q - c0) * m[:, None]
        p[:, 1] = y + up(p[:, 2])
        return p
    t.grid(so, 40, 5, sole, "foot" + LR[s], "gloss", closed=True, centre=lambda p: np.stack([p[:, 0] * 0 + x, 0.009 + up(p[:, 2]), p[:, 2] * 0.3 + 0.025], 1))
    if heel > 0.01:
        t.shape(cyl((x, heel * 0.45 + 0.002, -0.034), 0.021, heel * 0.45 + 0.003, 0.004, top=0.036), sole, "foot" + LR[s], vox=0.006, mat="gloss", near=((x, heel * 0.4, -0.034), 0.06))
    # the rim: where the opening meets the shoe
    a = np.arange(48) / 48 * TAU
    P = np.stack([x + s * 0.003 + np.sin(a) * 0.0365, np.full(48, 0.2), c + np.cos(a) * h * 1.01], 1).astype(F)
    for _ in range(50):
        P[:, 1] -= np.clip(f(P) - off, -0.01, 0.02) * 0.8
        P[:, 1] = np.minimum(P[:, 1], rim_y(P[:, 2]) + 0.027)
    return P, lambda p: f(p) - off


def shoe_strap(t, s, f, z, color, w=0.008, mat="gloss", rise=0.0, bone=None):
    """a strap over the instep at z, lying on the foot; gives back (its middle point, rotation) for a bow or a jewel"""
    x = s * 0.08
    a = np.linspace(-1.25, 1.25, 15)
    d = np.stack([np.sin(a), np.cos(a), 0 * a], 1)
    c = V(x, 0.062, z)
    P = c + d * 0.13
    for _ in range(60):
        P = P - d * (f(P) + 0.004)[:, None] * 0.8
    P = P + V(0, rise, 0)
    t.tube(P, w, color, bone or "foot" + LR[s], seg=8, mat=mat, flat=0.4, up=None)
    return P[7] + V(0, w * 0.5, 0), face_to(V(0, 1, 0.55), (0, 0.4, -1))


def sock(t, s, color, top=0.17, frill=None, heel=0.042):
    """a sock up to `top`, with a lace frill (colour) at the edge"""
    f = lambda p: foot(s, p - V(0, heel * 0.8, 0) * step(0.1, -0.03, p[:, 2])[:, None] - V(0, 0.016, 0))
    leg = cap((s * 0.078, 0.3, 0.004), (s * 0.08, 0.08, 0), 0.05, 0.036)
    x = s * 0.08
    t.shape(lambda p: smax(smin(f(p), leg(p), 0.01) - 0.004, p[:, 1] - top, 0.004), color, foot_w(s), vox=0.008, mat="velvet", adapt=0.0, lo=(x - 0.09, 0, -0.1), hi=(x + 0.09, top + 0.03, 0.16))
    if frill:
        a = np.arange(40) / 40 * TAU
        R = 0.045 + (top - 0.17) * 0.06
        P = np.stack([x + np.sin(a) * R, np.full(40, top), np.cos(a) * R + 0.002], 1)
        t.lace(P, lambda p: (p - V(x, top, 0)) * V(1, 0, 1) * 14 + V(0, -0.8, 0), 0.036, frill, "shin" + LR[s], repeat=9)
        t.beads(P * V(1, 1, 1), 0.0055, 0.0125, PEARL, "shin" + LR[s], closed=True, seg=6)


# ---------------------------------------------------------------- hair
HEAD = V(0, 1.325, -0.012)
HR = V(0.338, 0.335, 0.332)


def scalp(az, el, k=1.0):
    """a point on the hair cap: az degrees round (0 = front, 90 = her left, 180 = back), el degrees up (90 = top)"""
    a, e = math.radians(az), math.radians(el)
    return HEAD + V(math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)) * HR * k


def hair_cap(t, color, bone="head", front=1.45, sides=1.18, back=1.12, dark=None):
    """smooth hair on the skull, cut away from the face: front = hairline height in the middle, sides / back = lower edge"""
    f = ell(HEAD, HR)
    def g(p):
        a = np.arctan2(p[:, 0], p[:, 2])
        k = np.abs(a) / math.pi
        line = np.where(k < 0.42, front - (front - 1.33) * step(0.12, 0.42, k) ** 1.5, 0)
        line = np.where(k >= 0.42, 1.33 + (sides - 1.33) * step(0.42, 0.5, k) + (back - sides) * step(0.55, 0.8, k), line)
        return smax(f(p), line - p[:, 1], 0.03)
    strands = lambda p: 0.5 + 0.5 * np.sin(np.arctan2(p[:, 0], p[:, 2] + 0.05) * 34 + np.sin(p[:, 1] * 9) * 1.2)
    t.shape(g, color, bone, vox=0.0125, mat="hair", adapt=0.0, lo=(-0.38, 1.0, -0.4), hi=(0.38, 1.7, 0.36), paint=[(dark or "#000000", lambda p: (0.4 if dark else 0.14) * strands(p))])


def hair_w(chain, ys, soft=0.12, first="head"):
    """weights down hanging hair: chain = bones from the top, ys = heights where each takes over"""
    names = [first, *chain]
    def w(p):
        ks = [step(y + soft / 2, y - soft / 2, p[:, 1]) for y in ys]
        out, left = {}, np.ones(len(p), dtype=F)
        for i, n in enumerate(names):
            nxt = ks[i] if i < len(ks) else np.zeros(len(p), dtype=F)
            out[n] = out.get(n, 0) + left * (1 - nxt)
            left = left * nxt
        return out
    return w


# ---------------------------------------------------------------- jewellery
def necklace(t, y=0.925, drop=0.02, r=0.0068, gap=0.0145, color=PEARL, mat="pearl", every=None):
    """pearls round the neck, lower in front; gives back (front point, rotation)"""
    f = lambda p: torso_d(p, True)
    P = around(lambda u: y + 0.03 - (drop + 0.03) * (0.5 + 0.5 * np.cos(u * TAU)) ** 2, r * 0.7, 72, f)
    t.beads(P, r, gap, color, "chest", mat, closed=True, seg=8, every=every)
    return P[0], face_to(unit(grad(f, P[:1])[0] + V(0, 0, 0.5)))


def earring(t, s, color, cut="drop", r=0.02):
    c = EAR * m1(s) + V(s * 0.004, -0.006, 0)
    r *= 0.8
    t.ball(c + V(0, 0.016, 0), 0.006, GOLD, "head", "metal", seg=8)
    t.jewel(c + V(s * 0.004, -0.014, 0), r, color, "head", face_to(V(s * 0.8, 0, 1)), cut, claws=0)


def girl(name, *, tone="#ffd9c2", iris="#6b3f1d", brow="#5a3a26", hair, dress, shoes, extra=None, bones=None, skirt=None, legs=None, head=1.0, drop=NECK, lashes=1.0, brow_w=1.0, **kw):
    """a whole princess (or anybody else): hair(t, b), dress(t, b), shoes(t, b) add their pieces (and bones, into b).
    skirt / legs: has skirt bones / bare legs; head: size of the head (grown-ups are scaled up later, so theirs is smaller), drop: shorter neck"""
    drop = max(drop, NECK)
    skirt = dress.__name__ != "pyjamas" if skirt is None else skirt
    legs = skirt if legs is None else legs
    t = Toy(name)
    b = dict(BONES)
    if skirt:
        b |= SKIRT_BONES
    b |= bones or {}
    body(t, tone, legs=legs, **kw)
    face(t, b, iris, brow, tone=tone, lashes=lashes, brow_w=brow_w)
    k, had = len(t.pieces), set(b)
    hair(t, b)
    t.pieces[k:] = [(small(p), f, c, w, m, unit(n / V(KX, KY, KZ)), uv) for p, f, c, w, m, n, uv in t.pieces[k:]]
    b.update({n: (b[n][0], tuple(small([b[n][1]])[0])) for n in set(b) - had})
    dress(t, b); shoes(t, b)
    if extra:
        extra(t, b)
    if head != 1 or drop:
        def big(p):
            p = np.asarray(p, dtype=F)
            k = step(0.96, 1.05, p[:, 1])[:, None]
            return V(0, 1.03, 0) + (p - V(0, 1.03, 0)) * (1 + (head - 1) * k) - V(0, drop, 0) * k
        t.pieces = [(big(p), f, c, w, m, n, uv) for p, f, c, w, m, n, uv in t.pieces]
        b = {n: (up, tuple(big([q])[0])) for n, (up, q) in b.items()}
    rig = t.build(b)
    rig["head"], rig["drop"] = head, drop
    return rig
