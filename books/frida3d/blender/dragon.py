"""The princesses' big magic dragon, whose back is a slide, and small friends: frog, teddy, fairy, toy dragon, ball.

She lies on y = 0 facing +z. Her trunk is one tube along a curve (SPINE: z, y, half width, half height); the slide is a second
curve on top of it (slide_line) with a hollow and two soft rails. slide() gives the middle of the slide with bones and normals.
"""
import json, os
from kit import *

GOLD, PEARL, WHITE, DARK = "#ffc53a", "#fff4ea", "#ffffff", "#2b1d3a"
MINT, DEEP, BELLY, WING, SPIKE = "#7fd6b0", "#3f8f70", "#ffd9ea", "#b48cff", "#ffcf33"
PINK, HOT = "#ff9ccb", "#ff4f9e"

# from the tail tip to the base of the skull: z, y, half width, half height
SPINE = [(-6.42, 0.46, 0.09, 0.08), (-6.02, 0.25, 0.27, 0.16), (-5.35, 0.21, 0.44, 0.22), (-4.5, 0.30, 0.55, 0.31), (-3.6, 0.45, 0.65, 0.44), (-2.7, 0.63, 0.80, 0.60), (-1.8, 0.82, 1.02, 0.78),
         (-0.9, 0.95, 1.20, 0.92), (0.0, 0.99, 1.24, 0.95), (0.75, 1.08, 1.14, 0.93), (1.35, 1.36, 0.92, 0.82), (1.85, 1.86, 0.78, 0.67), (2.22, 2.42, 0.72, 0.58), (2.6, 2.95, 0.72, 0.56), (3.1, 3.38, 0.72, 0.54)]
HEAD_TOP = [(3.06, 4.13), (3.42, 4.27), (3.74, 4.29)]  # the slide goes on over the head: z, y
CHAIN = [("tail5", -5.35), ("tail4", -4.5), ("tail3", -3.6), ("tail2", -2.7), ("tail1", -1.75), ("body", None), ("neck1", 1.35), ("neck2", 1.85), ("neck3", 2.22), ("neck4", 2.6), ("head", 3.02)]


class Curve:
    """a curve in the plane x = 0 with extra values along it; at(p) -> place along it, height above it, how far past its ends, values"""

    def __init__(self, rows, n=100):
        A = np.array(rows, dtype=F)
        Q = np.stack([np.interp(np.linspace(0, 1, 600), np.linspace(0, 1, 600), spline(np.pad(A, ((0, 0), (0, 4)))[:, [i, -1, -2]], 600)[:, 0]) for i in range(A.shape[1])], 1)
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(Q[:, :2], axis=0).T))])
        self.s = np.linspace(0, s[-1], n).astype(F)
        self.A = np.stack([np.interp(self.s, s, Q[:, i]) for i in range(Q.shape[1])], 1).astype(F)
        T = np.gradient(self.A[:, :2], axis=0)
        self.T = T / np.linalg.norm(T, axis=1, keepdims=True)
        self.N = np.stack([-self.T[:, 1], self.T[:, 0]], 1)  # upwards (z, y)
        g = np.gradient(self.T, axis=0) / np.gradient(self.s)[:, None]
        self.K = (g * self.N).sum(1)  # how much it bends upwards

    def at(self, p):
        out = [self._at(p[i:i + 60000]) for i in range(0, max(len(p), 1), 60000)]
        return tuple(np.concatenate(x) for x in zip(*out))

    def _at(self, p):
        q = p[:, [2, 1]]
        a, e = self.A[:-1, :2], np.diff(self.A[:, :2], axis=0)
        L2 = (e * e).sum(1)
        t = (q @ e.T - (a * e).sum(1)) / L2
        k = np.clip(t, 0, 1)
        dz = q[:, :1] - a[:, 0] - k * e[:, 0]
        dy = q[:, 1:] - a[:, 1] - k * e[:, 1]
        i = np.argmin(dz * dz + dy * dy, 1)
        s = self.s[i] + k[np.arange(len(q)), i] * (self.s[i + 1] - self.s[i])
        on = lambda A, s: np.stack([np.interp(s, self.s, A[:, j]) for j in range(A.shape[1])], 1)
        for step_ in range(4):  # slide along the curve until the place is exactly under p: smooth, no steps at the corners
            d, T = q - on(self.A[:, :2], s), on(self.T, s)
            over = (d * T).sum(1)
            up = d[:, 1] * T[:, 0] - d[:, 0] * T[:, 1]
            if step_ < 3:
                s = np.clip(s + np.clip(over / np.maximum(1 - np.interp(s, self.s, self.K) * up, 0.35), -0.15, 0.15), 0, self.s[-1])
        over = np.where((s <= 1e-6) | (s >= self.s[-1] - 1e-6), over, 0)
        return s.astype(F), up.astype(F), over.astype(F), on(self.A[:, 2:], s).astype(F)

    def point(self, s):
        """(z, y), tangent, normal, values at place s"""
        f = lambda A: np.array([np.interp(s, self.s, A[:, i]) for i in range(A.shape[1])], dtype=F)
        return f(self.A[:, :2]), f(self.T), f(self.N), f(self.A[:, 2:])

    def s_of(self, z):
        return float(np.interp(z, self.A[:, 0], self.s))


def march(f, start, d):
    """from `start` in direction d to the surface of f: (point, normal)"""
    p, d = V(*start)[None], unit(V(*d))
    for _ in range(90):
        h = f(p)
        p = p + d * h[:, None] * 0.8
        if abs(h[0]) < 3e-4:
            break
    return p[0], grad(f, p)[0]


MOUTH = dict(zf=4.9, zh=3.98, y0=3.06, rise=0.30, gap=0.02)
EYE = dict(r=0.40, y=3.66)


def mouth_y(z):
    return MOUTH["y0"] + MOUTH["rise"] * np.clip((MOUTH["zf"] - z) / (MOUTH["zf"] - MOUTH["zh"]), 0, 1.6) ** 2


class Body(Skin):
    """the dragon's skin: trunk + rails - hollow, head, legs"""

    def __init__(self, vox=0.06):
        super().__init__(MINT, vox=vox)
        self.sp = Curve(SPINE)
        S = self.sp
        top = []
        for z in (-6.42, -6.05, -5.6, -5.1, -4.5, -3.8, -3.1, -2.4, -1.7, -1.0, -0.3, 0.35, 0.85, 1.3, 1.7, 2.05, 2.4):
            c, _, n, (w, h) = S.point(S.s_of(z))
            top.append((*(c + n * (h - 0.05)), min(0.47, w * 0.86), 1.0))
        top += [(z, y, 0.47, k) for (z, y), k in zip(HEAD_TOP, (1.0, 0.55, 0.0))]
        self.sl = Curve(top)  # values: half width of the channel, how much rail
        self.head = [(ell((0, 3.5, 3.5), (1.02, 0.82, 0.92)), 0), (ell((0, 3.17, 4.28), (0.68, 0.43, 0.60)), 0.3)]
        self.head += [(ell((s * 0.62, 3.2, 3.94), (0.41, 0.36, 0.38)), 0.18) for s in S2]
        self.head += [(ell((s * 0.23, 3.44, 4.70), (0.17, 0.12, 0.15)), 0.14) for s in S2]
        self.eye = {}
        for s in S2:  # the eyes sit in soft round sockets
            g = unit(V(s * 0.44, 0.04, 1))
            q, _ = march(self.head_d, (s * 1.7, EYE["y"], 5.0), (-s * 0.62, 0, -0.78))
            c = q - g * EYE["r"] * 0.62
            self.eye[s] = (c, g)
        self.head += [(ell(c - g * 0.10 + V(0, 0.01, 0), EYE["r"] * 1.05), 0.2) for c, g in self.eye.values()]
        self.smooth = False
        self.legs = {}
        for s in S2:
            self.legs["legF" + LR[s]] = [ell((s * 0.93, 0.62, 0.95), (0.36, 0.52, 0.46)), cap((s * 1.0, 0.42, 1.12), (s * 1.02, 0.2, 1.4), 0.27), ell((s * 1.04, 0.17, 1.55), (0.33, 0.23, 0.42))]
            self.legs["legB" + LR[s]] = [ell((s * 0.98, 0.62, -0.95), (0.42, 0.62, 0.68)), cap((s * 1.12, 0.34, -0.7), (s * 1.18, 0.2, -0.4), 0.27), ell((s * 1.2, 0.17, -0.28), (0.33, 0.23, 0.46))]

    def trunk(self, p):
        _, up, over, v = self.sp.at(p)
        q = np.stack([p[:, 0], up, over], 1)
        r = np.stack([v[:, 0], v[:, 1], v[:, 1]], 1)
        k0, k1 = np.linalg.norm(q / r, axis=1), np.linalg.norm(q / (r * r), axis=1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)

    def head_d(self, p):
        out = None
        for f, k in self.head:
            out = f(p) if out is None else smin(out, f(p), k)
        return out

    def leg_d(self, p, n):
        a, b, c = self.legs[n]
        return smin(smin(a(p), b(p), 0.14), c(p), 0.12)

    def d(self, p):
        out = smin(self.trunk(p), self.head_d(p), 0.28)
        _, up, over, v = self.sl.at(p)
        half, rail = v[:, 0], v[:, 1]
        rr = 0.03 + 0.125 * np.clip(half / 0.47, 0, 1)
        x = np.abs(p[:, 0]) - half - rr * 0.85
        out = smin(out, np.sqrt(x * x + (up - 0.0) ** 2 + over ** 2) - rr * rail + (1 - rail) * 0.25, 0.2)
        for n in self.legs:
            out = smin(out, self.leg_d(p, n), 0.12)
        dep = 0.10 * np.clip(half / 0.47, 0.2, 1)
        G = (half * half + dep * dep) / (2 * dep)
        out = smax(out, G - np.sqrt(p[:, 0] ** 2 + (up - G) ** 2 + over ** 2), 0.06)
        b = self.belly(p)  # soft bands across the tummy
        if b.any() and not self.smooth:
            out = out + 0.02 * b * self.band(p) * step(2.95, 2.75, p[:, 1])
        m = np.maximum(np.abs(p[:, 1] - mouth_y(p[:, 2])) - MOUTH["gap"] * np.clip((p[:, 2] - MOUTH["zh"]) / 0.5, 0.0, 1.2) ** 0.5, MOUTH["zh"] - p[:, 2]) * 0.85
        out = smax(out, -m, 0.045)
        return smax(out, -p[:, 1], 0.05)

    def band(self, p):
        s = self.sp.at(p)[0] / 0.31
        return np.exp(-(((s % 1) - 0.5) / 0.19) ** 2)

    def belly(self, p, soft=0.1):
        s, up, _, v = self.sp.at(p)
        a, b = p[:, 0] / v[:, 0], up / v[:, 1]
        c = b / np.maximum(np.hypot(a, b), 1e-4)
        m = (1 - step(-0.52 - soft, -0.52 + soft, c)) * step(0.3, 0.7, s) * step(3.08, 2.98, p[:, 1]) * (1 - step(3.0, 3.3, p[:, 2]))
        for n in self.legs:
            m = m * step(0.0, 0.07, self.leg_d(p, n))
        return m

    def colors(self, p):
        c = np.tile(hexc(MINT), (len(p), 1))
        def lay(col, m):
            nonlocal c
            c = c * (1 - m[:, None]) + hexc(col) * m[:, None]
        s, up, _, v = self.sp.at(p)
        lay("#5cc7a4", 0.55 * step(1.0, 0.2, p[:, 1]) * (p[:, 2] < 2.6))
        lay("#a4ecc9", 0.6 * step(3.6, 4.15, p[:, 1]))
        for n in self.legs:  # little socks
            lay("#57bf9c", 0.6 * step(0.34, 0.12, p[:, 1]) * (self.leg_d(p, n) < 0.02))
        b = self.belly(p, 0.05)
        lay(BELLY, b)
        lay("#ff9cc6", 0.75 * b * self.band(p) * step(2.95, 2.75, p[:, 1]))
        # the slide: paler, with a pearly shine in the middle
        _, u2, over, w = self.sl.at(p)
        half = w[:, 0]
        m = (1 - step(half * 0.86, half * 1.04, np.hypot(p[:, 0], over))) * step(-0.12, -0.03, u2)
        lay("#c9f8e4", m)
        lay("#f1e2ff", 0.65 * m * (1 - step(0.0, 0.8, np.abs(p[:, 0]) / np.maximum(half, 0.05))))
        # face: a pale muzzle under the smile, rosy cheeks
        rim = np.where(p[:, 2] > MOUTH["zh"], mouth_y(p[:, 2]), np.interp(p[:, 2], [2.8, 3.25, MOUTH["zh"] - 0.2, MOUTH["zh"]], [2.9, 2.98, 3.2, mouth_y(MOUTH["zh"])]))
        jaw = p[:, 1] < rim
        soft = np.interp(p[:, 2], [3.4, MOUTH["zh"] + 0.05], [0.09, 0.012])
        lay(BELLY, step(rim + soft, rim - soft, p[:, 1]) * step(2.8, 3.05, p[:, 2]))
        lay("#b8f2d6", 0.7 * (1 - step(0.25, 0.5, np.linalg.norm((p - V(0, 3.36, 4.85)) * V(0.8, 1.3, 1), axis=1))) * (~jaw))
        for q in S2:
            lay("#ff86ac", 0.85 * (1 - step(0.06, 0.25, np.linalg.norm((p - V(q * 0.93, 3.26, 4.06)) * V(1, 1.15, 1), axis=1))))
        inside = np.abs(p[:, 1] - mouth_y(p[:, 2])) - MOUTH["gap"]
        lay("#c22f68", (1 - step(0.0, 0.016, inside)) * (p[:, 2] > MOUTH["zh"] + 0.02) * (self.head_d(p) < 0.0 + 0.02))
        return c

    def place(self, z):
        return self.sp.s_of(z)

    def weights(self, p):
        s = self.sp.at(p)[0]
        out, left = {}, np.ones(len(p), dtype=F)
        cuts = [self.place(-1.75)] + [self.place(z) for _, z in CHAIN[6:]]
        names = [n for n, _ in CHAIN]
        # tail5 | tail4 | ... | body | neck1 ... | head : each cut is a soft step
        edges = [self.place(z) for z in (-5.35, -4.5, -3.6, -2.7, -1.75, 1.35, 1.85, 2.22, 2.6, 3.02)]
        soft = [0.3, 0.35, 0.4, 0.45, 0.5, 0.4, 0.32, 0.3, 0.3, 0.26]
        for i, n in enumerate(names):
            nxt = step(edges[i] - soft[i], edges[i] + soft[i], s) if i < len(edges) else np.zeros(len(p), dtype=F)
            out[n] = left * (1 - nxt)
            left = left * nxt
        h = (1 - step(-0.05, 0.2, self.head_d(p))) * step(2.7, 3.1, p[:, 2] + 0.35 * (p[:, 1] - 3.45))
        out = {n: w * (1 - h) for n, w in out.items()}
        out["head"] = out["head"] + h
        t = self.trunk(p)
        for n in self.legs:
            m = step(-0.1, 0.2, t - self.leg_d(p, n)) * step(0.95, 0.6, p[:, 1])
            out = {k: w * (1 - m) for k, w in out.items()}
            out[n] = m
        m = (p[:, 1] < mouth_y(p[:, 2])) * step(MOUTH["zh"] - 0.12, MOUTH["zh"] + 0.12, p[:, 2]) * (self.head_d(p) < 0.15) * out["head"]
        out["head"], out["jaw"] = out["head"] - m, m
        return out

    def glue(self, q):
        """weights of one place on the skin, for a thing sewn onto it"""
        w = {n: float(x[0]) for n, x in self.weights(V(*q)[None]).items()}
        w = {n: x for n, x in w.items() if x > 0.04}
        tot = sum(w.values())
        return lambda p: {n: np.full(len(p), x / tot, dtype=F) for n, x in w.items()}

    def around(self, z, deg, lift=0.0):
        """a place on the trunk: z of the spine, angle from the top towards +x -> (point, normal, direction to the tail)"""
        c, t, n, (w, h) = self.sp.point(self.place(z))
        a = math.radians(deg)
        d = V(math.sin(a) * w, math.cos(a) * h * n[1], math.cos(a) * h * n[0])
        q, m = march(self.d, V(0, c[1], c[0]) + d * 1.5 + unit(d) * 0.35, -d)
        return q + m * lift, m, V(0, -t[1], -t[0])

    def rail(self, s, side, lift=0.0, x=0.0):
        """a place on the slide's rail at place s of the slide line -> (point, normal, direction to the tail, half width)"""
        c, t, n, (half, _) = self.sl.point(s)
        X = side * (half + 0.13 * half / 0.47 + x)
        q, m = march(self.d, V(X, c[1] + n[1] * 0.45, c[0] + n[0] * 0.45), V(0, -n[1], -n[0]))
        return q + m * lift, m, V(0, -t[1], -t[0]), half


def slide(body=None):
    """24 x [bone, [x, y, z], [nx, ny, nz]]: the middle of the slide from the top of the head to the tail"""
    B = body or Body()
    S = B.sl
    out = []
    for s in np.linspace(S.s[-1] - 0.22, S.s_of(-6.05), 24):
        c, _, n, _ = S.point(s)
        q, m = march(B.d, V(0, c[1] + n[1] * 0.3, c[0] + n[0] * 0.3), V(0, -n[1], -n[0]))
        w = B.weights(q[None])
        out.append([max(w, key=lambda b: w[b][0]), [0.0, round(float(q[1]), 3), round(float(q[2]), 3)], [0.0, *(round(float(x), 3) for x in unit(m * V(0, 1, 1))[1:])]])
    return out


def save_slide(body=None):
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "dragon-slide.json")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write("[\n" + ",\n".join("  " + json.dumps(r) for r in slide(body)) + "\n]\n")


# ---------------------------------------------------------------- pieces
def spike(t, c, up, back, r, h, bone, c0="#ffb01f", c1="#fff0a0", mat="gloss", seg=12, rows=6, bend=0.3):
    """a soft cone that leans back a little"""
    Y = unit(up)
    Z = unit(back - Y * float(np.dot(back, Y)))
    X = np.cross(Y, Z)
    def fn(u, v):
        a = u * TAU
        q = np.cos((v * 0.94 + 0.0) * math.pi / 2) ** 0.8 * r * (1 + 0.12 * np.sin(v * math.pi))
        q = np.where(v > 0.995, 0.0, q)
        return V(*c) + np.outer(np.cos(a) * q, X) + np.outer(np.sin(a) * q + bend * h * v * v, Z) + np.outer(v * h - 0.12 * h, Y)
    return t.grid(fn, seg, rows, lambda u, v, p: mix(c0, c1, step(0.1, 0.95, v)), bone, mat, closed=True, centre=lambda p: np.tile(V(*c) + Y * h * 0.3, (len(p), 1)))


def drape(B, pts, c, m):
    """bends flat things sewn on at c (looking along m) so that they follow the skin"""
    h = ((pts - c) * m).sum(1, keepdims=True)
    q = pts - m * h
    for _ in range(4):
        q = q - m * np.clip(B.d(q.astype(F)), -0.05, 0.05)[:, None] * 0.9
    return (q + m * h).astype(F)


def drape_last(t, B, c, m):
    p = list(t.pieces[-1])
    p[0] = drape(B, p[0], c, m)
    t.pieces[-1] = tuple(p)


def scales(t, B):
    """hundreds of little shields on her sides, one piece per material"""
    rnd = np.random.default_rng(7)
    n = 9
    a = np.linspace(-math.pi, 0, 6)
    ring = np.concatenate([np.stack([np.cos(a), np.sin(a) * 1.05], 1), V([0.93, 0.5], [0.0, 0.72], [-0.93, 0.5]).reshape(3, 2)])  # round at the bottom (-y)
    G = {"skin": [], "glitter": []}
    seen = {-1: [], 1: []}
    ss = np.arange(B.place(-5.5), B.place(2.75), 0.215)
    for i, s in enumerate(ss):
        (z, y), tg, nn, (w, h) = B.sp.point(s)
        # angles so that the rows are the same distance apart everywhere
        arc = 0.205 / ((w + h) / 2)
        lo, hi = (0.62 if w > 0.9 else 0.95 if w > 0.7 else 1.12), 1.98
        for j in range(int((hi - lo) / arc) + 1):
            ang = lo + (j + 0.5 * (i % 2)) * arc
            if ang > hi:
                continue
            for q in S2:
                d = V(q * math.sin(ang) * w, math.cos(ang) * h * nn[1], math.cos(ang) * h * nn[0])
                p, m = march(B.d, V(0, y, z) + d * 1.25 + unit(d) * 0.12, -d)
                sl = B.sl.at(p[None])
                if abs(p[0]) < sl[3][0, 0] + 0.24 and sl[1][0] > -0.17 or p[1] < 0.1 or B.head_d(p[None])[0] < 0.16:
                    continue
                if min(B.leg_d(p[None], k)[0] for k in B.legs) < 0.03 or B.belly(p[None])[0] > 0.1:
                    continue
                if m @ unit(d) < 0.5 or seen[q] and np.linalg.norm(np.array(seen[q]) - p, axis=1).min() < 0.165:
                    continue
                seen[q].append(p)
                Y = V(0, tg[1], tg[0])
                Y = unit(Y - m * float(Y @ m))
                X = np.cross(Y, m)
                r = 0.108 * (0.55 + 0.45 * min(1, w / 0.85)) * (1.0 - 0.35 * float(step(1.6, 1.98, V(ang)[0]))) * rnd.uniform(0.94, 1.05)
                P = [p + (X * x + Y * yy) * r * k + m * (hh + 0.012 * (-yy) + 0.004) for k, hh in ((1.0, -0.004), (0.8, 0.017)) for x, yy in ring] + [p + m * 0.027]
                N = [unit(m + (X * x + Y * yy) * k) for k in (0.9, 0.45) for x, yy in ring] + [m]
                u = rnd.random()
                mat, col = "skin", ("#6fcfa9", "#8ee0bd", "#62c4a2", "#9be8c8")[int(rnd.integers(4))]
                if u < 0.13:
                    mat, col = "glitter", ("#c9a4ff", "#ffa6d2", "#8ff0ff", "#ffe07a")[int(rnd.integers(4))]
                c = [mix(col, DEEP, 0.28)] * n + [hexc(col)] * n + [mix(col, "#ffffff", 0.22)]
                G[mat].append((np.array(P), np.array(N), np.array(c), p, m))
    f0 = [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [(n + j, n + (j + 1) % n, 2 * n) for j in range(n)]
    for mat, L in G.items():
        k = 2 * n + 1
        pts, M = np.concatenate([x[0] for x in L]).astype(F), np.repeat(np.array([x[4] for x in L], dtype=F), k, 0)
        pts = drape(B, pts, np.repeat(np.array([x[3] for x in L], dtype=F), k, 0), M)
        W = B.weights(np.array([x[3] for x in L], dtype=F))
        W = {b: np.repeat(w, k) for b, w in W.items() if w.max() > 0.02}
        t._put(pts, [tuple(v + i * k for v in f) for i in range(len(L)) for f in f0], np.concatenate([x[2] for x in L]), W, mat, np.concatenate([x[1] for x in L]))


def eyes(t, b, B):
    """round eyes; the lids are lunes that turn round the x axis: closed as built, a turn of -80 degrees opens them"""
    r = EYE["r"]
    for s in S2:
        n = LR[s]
        c, g = B.eye[s]
        R = face_to(g)
        b["eye" + n] = b["lid" + n] = ("head", tuple(c))
        edges = [(0, DARK), (0.33, DARK), (0.36, 1), (0.52, 2), (0.70, 2), (0.72, "rim"), (0.78, "rim"), (0.80, WHITE), (1.0, WHITE), (1.35, WHITE)]
        ang = lambda v: np.interp(v, np.linspace(0, 1, len(edges)), [e[0] for e in edges])
        def eye(u, v):
            a, th = u * TAU, ang(v)
            return (np.stack([np.cos(a) * np.sin(th), np.sin(a) * np.sin(th), np.cos(th)], 1) * r) @ R.T + c
        def paint(u, v, p):
            k = np.round(v * (len(edges) - 1)).astype(int)
            up = np.sin(u * TAU)
            col = np.empty((len(u), 3), dtype=F)
            for i, (_, e) in enumerate(edges):
                m = k == i
                if e in (1, 2):
                    col[m] = mix("#6a2fd0", "#e58cff", np.clip((0.45 if e == 2 else 0.25) - 0.6 * up[m], 0, 1))
                elif e == "rim":
                    col[m] = hexc("#3b1a86")
                elif e == WHITE:
                    col[m] = V(0.98, 0.98, 1.0) * (1 - 0.2 * np.clip(up[m], 0, 1))[:, None]
                else:
                    col[m] = hexc(DARK) * 0.4
            return col
        t.grid(eye, 36, len(edges) - 1, paint, "eye" + n, "eye", closed=True, centre=c)
        at = lambda x, y: c + R @ (unit(V(x, y, math.sqrt(1 - x * x - y * y))) * r)
        for x, y, k in ((0.2, 0.28, 0.17), (-0.24, -0.27, 0.085), (-0.05, -0.42, 0.04)):
            t.ball(at(x, y), (r * k, r * k * 1.08, r * 0.05), WHITE, "eye" + n, "glow", R=face_to(at(x, y) - c), seg=14)
        # x runs along the lid (angle towards the side), e = angle up from straight ahead, both seen from the middle of the eye
        x0 = 0.45 * s
        lo = lambda x: -0.36 + 0.10 * ((x - x0) / 1.2) ** 2
        def lid(u, v, k=1.05):
            x = np.clip(x0 + (u * 2 - 1) * 1.42, -1.5, 1.5)
            e = lo(x) + v * (2.75 - lo(x))
            return np.stack([np.sin(x), np.sin(e) * np.cos(x), np.cos(e) * np.cos(x)], 1) * r * k + c
        t.grid(lid, 22, 16, lambda u, v, p: mix("#8a5fe0", mix("#c7a6ff", MINT, step(0.2, 0.5, v)), step(0.0, 0.16, v)), "lid" + n, "skin", centre=c)
        ks = np.linspace(0.04, 0.96, 19)
        line = [lid(np.array([k]), np.array([0.0]), 1.065)[0] for k in ks]
        t.tube(line, [0.006 + 0.013 * math.sin(math.pi * k) ** 0.6 for k in np.linspace(0.02, 0.98, 19)], DARK, "lid" + n, seg=6, mat="gloss")
        for k, L in ((0.87, 0.17), (0.77, 0.19), (0.66, 0.17), (0.55, 0.13), (0.44, 0.09)):
            k = k if s > 0 else 1 - k
            p0 = lid(np.array([k]), np.array([0.0]), 1.06)[0]
            o = unit(unit(p0 - c) * 0.9 + V(s * 0.45, -0.75, 0))
            t.tube(spline([p0, p0 + o * L * 0.55, p0 + o * L + unit(p0 - c) * L * 0.25], 5), 0.0125, DARK, "lid" + n, seg=6, r1=0.002, mat="gloss")
        # eyebrow
        P = []
        for k in np.linspace(-1, 1, 9):
            q2, n2 = march(B.d, c + g * 0.10 + V(s * g[2], 0, -abs(g[0])) * (0.27 * k + 0.02) + V(0, 1.0, 0), (0, -1, 0))
            P.append(q2 + n2 * (0.045 + 0.03 * (1 - k * k)))
        b["brow" + n] = ("head", tuple(P[4]))
        t.tube(spline(P, 13), [0.012 + 0.02 * math.sin(math.pi * k) for k in np.linspace(0.04, 0.96, 13)], DEEP, "brow" + n, seg=8)


def horns(t, B):
    for s in S2:
        P = spline([(s * 0.70, 3.92, 3.38), (s * 0.82, 4.28, 3.26), (s * 0.97, 4.58, 3.06), (s * 1.02, 4.9, 3.0)], 26)
        k = np.linspace(0, 1, 26)
        rr = 0.165 * (1 - k) ** 0.75 + 0.012
        rr = rr * (1 + 0.07 * np.cos(k * 9 * TAU * 0.999))
        t.tube(P, rr, "#ffc93a", "head", seg=14, mat="gloss")
        p = list(t.pieces[-1])
        p[2] = np.repeat(mix("#ffab1f", "#fff2b0", k) * (0.88 + 0.12 * np.cos(k * 9 * TAU))[:, None], len(p[0]) // 26, 0).astype(F)
        t.pieces[-1] = tuple(p)
        # a string of pearls wound round each horn, flowers at its foot
        a = np.linspace(0, 2.5 * TAU, 60)
        kk = np.linspace(0.12, 0.78, 60)
        C, T = along(P, kk), unit(np.gradient(along(P, kk), axis=0))
        X = unit(np.cross(T, V(0, 0, 1)))
        Y = np.cross(T, X)
        R = 0.165 * (1 - kk) ** 0.75 + 0.028
        t.beads(C + X * (np.cos(a) * R)[:, None] + Y * (np.sin(a) * R)[:, None], 0.02, 0.055, PEARL, "head", "pearl", seg=6)
        # ears: soft fins, pink inside
        Q, nn = march(B.d, (s * 2, 3.62, 3.12), (-1 * s, 0, 0))
        for lift, sc, col, tip, th in ((0, 1.0, WING, "#8a5fe0", 0.16), (0.035, 0.66, "#ffb8dc", PINK, 0.12)):
            A = rot(rz=-s * 58) if True else None
            M = np.stack([V(0, 0, 1) * -s, V(s * 0.72, 0.69, 0), V(s * 0.69, -0.72, 0) * 1.0], 1).astype(F)  # x: front-back, y: along the ear, z: outside
            M[:, 0] = np.cross(M[:, 1], M[:, 2])
            M = rot(rx=-22) @ M
            for side in (1, -1):
                if side < 0 and lift:
                    continue
                D = M @ np.diag(V(1, 1, 1)) if side > 0 else M @ np.diag(V(-1, 1, -1))
                t.puffy("leaf", Q + M @ V(0, 0.24, 0.0) + M[:, 2] * lift, 0.36 * sc, col, "head", D, th, "satin", n=20, tip=tip, stretch=(1.25, 1))


def garland(t, B):
    """flowers across the forehead from horn to horn, in front of the seat"""
    cols = [("#ff7fb4", "#ffd0e6"), ("#ffffff", "#ffe3f1"), ("#b48cff", "#e4d4ff"), ("#ffcf5a", "#fff2c0"), ("#ff9ccb", "#fff0f7")]
    A = np.linspace(-1, 1, 11)
    line = []
    for k in np.linspace(-1.05, 1.05, 40):
        q, n = march(B.d, (k * 0.7, 6.0, 4.1 - 0.42 * abs(k) ** 1.8), (0, -1, -0.2))
        line.append(q + n * 0.02)
    t.tube(line, 0.026, "#58b36b", "head", seg=6)
    for i, k in enumerate(A):
        q, n = march(B.d, (k * 0.7, 6.0, 4.1 - 0.42 * abs(k) ** 1.8), (0, -1, -0.2))
        n = unit(n + V(0, 0, 0.45))
        R = face_to(n)
        c0, c1 = cols[i % 5]
        big = 1.25 - 0.35 * abs(k)
        for a in (-1, 1):
            t.puffy("leaf", q + n * 0.02 + R @ V(0.0, a * 0.1, 0), 0.085, "#6cc47a" if a > 0 else "#4fae68", "head", R @ rot(rz=0 if a > 0 else 180), 0.25, n=10)
        if i % 2 == 0:
            t.rose(q + n * 0.02, 0.14 * big, c0, "head", R, tip=c1)
        else:
            t.puffy("flower", q + n * 0.045, 0.12 * big, c0, "head", R, 0.32, n=20, tip=c1)
            t.ball(q + n * 0.075, 0.03, "#ffd23f", "head", "pearl", seg=8)


def collar(t, b, B):
    """a satin ribbon with pearls and stones round the throat, from rail to rail, tied with bows; the star swings on `pendant`"""
    z0 = 2.12
    def at(u, v, lift):  # u -1..1 round the neck (0 = the throat), v across
        out = []
        for uu, vv in zip(np.atleast_1d(u), np.atleast_1d(v)):
            q, n, tl = B.around(z0 + vv * 0.11 * (1 + 0.0), 180 - uu * 121)
            out.append(q + n * lift)
        return np.array(out, dtype=F)
    U = np.linspace(-1, 1, 45)
    rows = [at(U, np.full(45, v), l) for v, l in ((-0.95, 0.0), (-0.85, 0.045), (0, 0.055), (0.85, 0.045), (0.95, 0.0))]
    pts = np.stack(rows, 1).reshape(-1, 3)
    nrm = []
    for v in (0,):
        base = [B.around(z0, 180 - u * 121)[1:] for u in U]
    for (n, tl) in base:
        nrm += [unit(n + tl * 1.0), unit(n + tl * 0.3), n, unit(n - tl * 0.3), unit(n - tl * 1.0)]
    w = B.weights(rows[2])
    W = {k: np.repeat(x, 5) for k, x in w.items() if x.max() > 0.02}
    col = np.tile(np.stack([hexc("#e6459a"), hexc("#ff5fae"), hexc("#ff8cc6"), hexc("#ff5fae"), hexc("#e6459a")]), (45, 1))
    t._put(pts, [(i * 5 + j, i * 5 + 5 + j, i * 5 + 6 + j, i * 5 + 1 + j) for i in range(44) for j in range(4)], col, W, "satin", np.array(nrm))
    wf = lambda p: {k: x for k, x in B.weights(p).items() if x.max() > 0.02}
    for v in (-0.95, 0.95):
        t.beads(at(U, np.full(45, v), 0.032), 0.026, 0.062, GOLD, wf, "metal", seg=6)
    gems = ["#8b35ff", "#34c6ff", "#ffb800", "#ff3f96"]
    for i, u in enumerate(np.linspace(-0.86, 0.86, 13)):
        q, n, tl = B.around(z0, 180 - u * 121)
        if i % 2 == 0 and i != 6:
            t.jewel(q + n * 0.05, 0.062, gems[(i // 2) % 4], B.glue(q), face_to(n, -tl), "round", claws=4, seed=i)
        elif i != 6:
            t.ball(q + n * 0.055, 0.032, PEARL, B.glue(q), "pearl", seg=10)
    q, n, tl = B.around(z0, 180)
    c = q + n * 0.06
    b["pendant"] = ("neck2", tuple(c))
    N = unit(V(0, 0.12, 1))
    t.ball(c, 0.05, GOLD, "pendant", "metal", seg=10)
    t.jewel(c + V(0, -0.2, 0.075), 0.17, "#ffc21a", "pendant", face_to(N), "star", claws=0, beaded=True, height=0.5)
    t.jewel(c + V(0, -0.2, 0.15), 0.06, "#ff3f96", "pendant", face_to(N), "round", claws=0)
    for s in S2:
        q, n, tl = B.around(z0, s * 78)
        t.bow(q + n * 0.09, 0.27, "#ff7fb8", B.glue(q), face_to(unit(n + V(s * 0.6, 0, 0)), (0, 1, 0)), tails=0.8, edge="#ffe07a", knot="gem:#8b35ff")


def heart_scale(t, B):
    """the shimmering heart on her chest"""
    q, n, tl = B.around(1.5, 180)
    R = face_to(n)
    g = B.glue(q)
    P = q
    B.smooth = True
    t.puffy("heart", P, 0.32, "#ffb53a", g, R, 0.14, "gloss", tip="#ff9d1f")
    drape_last(t, B, q, n)
    t.puffy("heart", P + n * 0.03 + R @ V(0, 0.004, 0), 0.26, "#ff5fae", g, R, 0.3, "glitter", tip="#ff3f96")
    drape_last(t, B, q, n)
    B.smooth = False


def wings(t, b, B):
    for s in S2:
        n = LR[s]
        A = V(s * 0.9, 1.5, 0.42)
        e1 = V(0, 0.0, -1)
        e2 = unit(V(s * 0.62, 0.86, 0.0))
        N = unit(V(s * 0.86, -0.62, 0))  # outside of the wing: what the side camera sees
        P = lambda a, l: (e1 * math.cos(math.radians(a)) + e2 * math.sin(math.radians(a))) * l
        W = A + e2 * 1.32 + e1 * 0.05
        # the "fingers": angle (0 = straight back, 90 = along the arm), length
        fing = [(88, 1.65), (60, 2.25), (31, 2.4), (4, 1.95), (-84, 0.72)]
        ang, ln = np.array([f[0] for f in fing], dtype=F), np.array([f[1] for f in fing], dtype=F)
        curl = lambda v: v * v * 10  # fingers bend backwards a little
        b[f"wing{n}1"] = ("body", tuple(A))
        b[f"wing{n}2"] = (f"wing{n}1", tuple(W))
        b[f"wing{n}3"] = (f"wing{n}2", tuple(W + P(44, 1.0)))
        def wt(p):
            d = np.linalg.norm(p - W, axis=1)
            up = (p - A) @ e2 / 1.32
            back = (p - W) @ e1
            m3 = step(0.75, 1.35, d) * step(-0.35, 0.05, (p - W) @ e2)
            m1 = step(0.12, -0.18, (p - W) @ e2) * step(0.75, 0.1, back)
            return {f"wing{n}1": m1, f"wing{n}3": (1 - m1) * m3, f"wing{n}2": (1 - m1) * (1 - m3)}
        def sheet(u, v, lift=0.0):
            x = np.clip(u, 0, 1) * (len(fing) - 1)
            i = np.minimum(x.astype(int), len(fing) - 2)
            f = x - i
            a = ang[i] + (ang[i + 1] - ang[i]) * f
            L0, L1 = ln[i], ln[i + 1]
            last = i == len(fing) - 2
            R = L0 + (L1 - L0) * (step(0, 1, f))
            R = R * (1 - np.where(last, 0.34, 0.17) * np.sin(math.pi * f) ** 0.75)
            th = np.radians(a - curl(v))
            bil = np.sin(math.pi * f) * 0.13 * v * (0.4 + 0.6 * R / 2) + 0.12 * v * v
            return W + (np.outer(np.cos(th), e1) + np.outer(np.sin(th), e2)) * (R * v)[:, None] + N * (lift - bil)[:, None]
        def col(u, v, p):
            f = (u * (len(fing) - 1)) % 1
            c = mix(mix("#9a68f5", "#c3a2ff", step(0.0, 0.6, v)), "#ffb7e0", step(0.62, 0.98, v))
            return c * (0.86 + 0.14 * np.sin(math.pi * f))[:, None]
        t.grid(sheet, 48, 10, col, wt, "satin", centre=lambda p: p - N)
        # fingers and arm
        for i, (a, L) in enumerate(fing[:-1]):
            v = np.linspace(0, 1, 13)
            Q = sheet(np.full(13, i / (len(fing) - 1)), v)
            t.tube(Q, 0.058 * (1 - v) ** 0.7 + 0.022, "#7a4fe0", wt, seg=8, mat="gloss")
            t.ball(Q[-1], 0.05, GOLD, wt, "metal", seg=10)
        t.tube(spline([A - e2 * 0.3 - V(s * 0.12, 0, 0), A, A + e2 * 0.65 + V(0, 0, 0.09), W], 14), np.linspace(0.19, 0.085, 14), MINT, wt, seg=12)
        p = list(t.pieces[-1])
        p[2] = mix(MINT, "#7a4fe0", step(0.45, 1.0, (p[0] - A) @ e2 / 1.32)).astype(F)
        t.pieces[-1] = tuple(p)
        for h, rr in ((0.62, 0.150), (0.80, 0.138)):
            c = A + e2 * h + V(0, 0, 0.085)
            ring = np.array([c + (V(0, 0, 1) * math.cos(a) + N * math.sin(a)) * rr for a in np.linspace(0, TAU, 21)[:-1]], dtype=F)
            t.tube(ring, 0.018, GOLD, f"wing{n}1", seg=6, mat="metal", closed=True)
        ring = [A + e2 * 0.71 + V(0, 0, 0.09) + (V(0, 0, 1) * math.cos(a) + N * math.sin(a)) * 0.15 for a in np.linspace(0, TAU, 9)[:-1]]
        for i, q in enumerate(ring):
            t.ball(q, 0.034, ("#ff3f96", PEARL)[i % 2], f"wing{n}1", ("gem", "pearl")[i % 2], seg=8)
        t.ball(W, 0.105, "#7a4fe0", wt, "gloss", seg=14)
        # veins
        for i in range(4):
            for k, v0, v1 in ((0.33, 0.2, 0.8), (0.67, 0.2, 0.8)):
                v = np.linspace(v0, v1, 8)
                u = (i + 0.5 + (k - 0.5) * np.linspace(0.3, 1.15, 8)) / 4
                for lf in (0.0,):
                    t.tube(sheet(u, v, lf), np.linspace(0.016, 0.005, 8), "#9468ec", wt, seg=5)
        # the hem: a gold cord, pearls, little stars on both sides
        U = np.linspace(0, 1, 97)
        hem = sheet(U, np.ones(97))
        t.tube(hem, 0.022, "#ffd34d", wt, seg=5, mat="metal")
        t.beads(sheet(U, np.full(97, 0.955), 0.02), 0.02, 0.12, PEARL, wt, "pearl", seg=5)
        rnd = np.random.default_rng(3)
        spots = [((i + 0.5) / 4, 0.8, 0.095) for i in range(4)] + [((i + f) / 4, v, r) for i in range(4) for f, v, r in ((0.28, 0.66, 0.05), (0.72, 0.62, 0.055), (0.5, 0.42, 0.045), (0.17, 0.86, 0.04), (0.83, 0.86, 0.04))]
        for j, (u, v, r) in enumerate(spots):
            uu, vv = np.array([u]), np.array([v])
            q = sheet(uu, vv)[0]
            nn = unit(np.cross(sheet(uu + 1e-3, vv)[0] - q, sheet(uu, vv + 1e-3)[0] - q))
            nn = nn if nn @ N > 0 else -nn
            for sd in S2:
                t.puffy("star", q + nn * sd * 0.006, r, ("#ffd84f", "#fff1a8", "#ff9ccb")[j % 3], wt, face_to(nn * sd) @ rot(rz=rnd.uniform(-25, 25)), 0.28, "glitter" if j % 2 else "gloss")
        # where the wing grows out of the back: three small stones
        for k in range(3):
            q, m, _ = B.around(0.72 - k * 0.32, s * (62 - 3 * k))
            t.jewel(q + m * 0.02, 0.055, ("#ff3f96", "#34c6ff", "#ffb800")[k], B.glue(q), face_to(m), claws=4, seed=k)


def rails(t, B):
    """two rows of soft spikes on the slide's rails, a pearl between each two"""
    S = B.sl
    s0, s1 = S.s_of(-5.75), S.s_of(2.72)
    n = 23
    for i, s in enumerate(np.linspace(s0, s1, n)):
        k = i / (n - 1)
        size = np.interp(k, [0, 0.3, 0.55, 0.8, 1], [0.5, 0.85, 1.1, 1.0, 0.8])
        for q in S2:
            p, m, back, half = B.rail(s, q, x=0.02)
            _, _, nn, _ = S.point(s)
            up = unit(V(q * 0.38, nn[1], nn[0]))
            spike(t, p, up, back, 0.115 * size, 0.31 * size, B.glue(p), seg=10, rows=5)
            if i < n - 1:
                p, m, back, half = B.rail(s + (s1 - s0) / (n - 1) / 2, q, x=0.02)
                t.ball(p + m * 0.018, 0.034 * (0.6 + 0.4 * size), PEARL if i % 2 else "#ffb0d8", B.glue(p), "pearl", seg=8)


def feet(t, B):
    for n, L in B.legs.items():
        s = 1 if n[-1] == "L" else -1
        cx, cz, rz = (s * 1.04, 1.55, 0.42) if "F" in n else (s * 1.2, -0.28, 0.46)
        for i in (-1, 0, 1):
            q, m = march(B.d, (cx + i * 0.19, 0.12, cz + 1.0), (0, 0, -1))
            t.ball(q + V(0, 0.0, 0.0), (0.075, 0.085, 0.1), "#fff0f6", n, "pearl", seg=14)
        # a flower bracelet on the front paws, a small heart on the hind legs
        if "B" in n:
            q, m = march(B.d, (s * 3, 0.78, -0.95), (-s, 0, 0))
            t.puffy("heart", q, 0.17, "#ff8cc4", B.glue(q), face_to(m), 0.2, "glitter", tip="#ff5fae")
            for k, (dy, dz) in enumerate([(0.27, 0.1), (0.2, -0.24), (-0.16, 0.26), (-0.22, -0.2)]):
                q, m = march(B.d, (s * 3, 0.78 + dy, -0.95 + dz), (-s, 0, 0))
                t.puffy("star" if k % 2 else "flower", q, 0.065, ("#ffd84f", "#ffffff")[k % 2 == 0], B.glue(q), face_to(m), 0.3, "gloss", n=None if k % 2 else 20)
        else:
            q, m = march(B.d, (s * 3, 0.74, 0.98), (-s, 0, 0))
            t.puffy("star", q, 0.15, "#ffd84f", B.glue(q), face_to(m), 0.22, "glitter", tip="#ffb52e")
            for dy, dz, c in ((0.16, 0.19, "#ff9ccb"), (-0.19, 0.14, "#ffffff"), (-0.14, -0.2, "#c9a4ff"), (0.2, -0.13, "#ffffff")):
                q, m = march(B.d, (s * 3, 0.74 + dy, 0.98 + dz), (-s, 0, 0))
                t.puffy("flower", q, 0.062, c, B.glue(q), face_to(m), 0.3, "gloss", n=20)
                t.ball(q + m * 0.018, 0.016, "#ffc53a", B.glue(q), seg=6)


def snout(t, B):
    for s in S2:
        q, m = march(B.d, (s * 0.24, 3.47, 6), (0, 0, -1))
        t.puffy("heart", q + m * 0.001, 0.055, "#2f7d60", "head", face_to(m), 0.18, "gloss", n=14)
        # freckles
        for dy, dz in ((0.0, 0.0), (0.06, -0.1), (-0.035, -0.13)):
            q, m = march(B.d, (s * 2, 3.36 + dy, 4.46 + dz), (-s, 0, 0))
            t.ball(q, (0.024, 0.024, 0.008), "#4fae8a", "head", R=face_to(m), seg=8)
        # dimples at the ends of the smile
        z = MOUTH["zh"] + 0.0
        q, m = march(B.d, (s * 2, float(mouth_y(np.float32(z))) + 0.0, z), (-s, 0, 0))
        t.ball(q, (0.045, 0.045, 0.02), "#ff6f9e", "head", R=face_to(m), seg=12)
    # lips: a rosy rim round the smile, the lower one goes with the jaw
    for up, bone, c in ((1, "head", "#ee6fa0"), (-1, "jaw", "#ff8fb8")):
        L = []
        for a in np.radians(np.linspace(-132, 132, 61)):
            d, y = V(math.sin(a), 0, math.cos(a)), 3.1
            for _ in range(5):
                q, m = march(B.head_d, V(0, y, 4.0) + d * 1.3, -d)
                y = float(mouth_y(np.float32(max(q[2], MOUTH["zh"])))) + up * 0.026 * float(np.clip((q[2] - MOUTH["zh"]) / 0.3, 0, 1)) ** 0.5
            if q[2] > MOUTH["zh"] - 0.03:
                L.append(q + m * 0.004)
        k = np.linspace(0, 1, len(L))
        if up > 0:  # two little round teeth peep out
            for i in (0.2, 0.8):
                q = L[int(round(i * (len(L) - 1)))]
                t.ball(q - V(0, 0.045, 0), (0.05, 0.062, 0.05), WHITE, "head", "gloss", seg=12)
        t.tube(L, 0.009 + 0.012 * np.sin(math.pi * k) ** 0.5, c, bone, seg=7, mat="gloss")
    t.ball((0, 3.03, 4.42), (0.38, 0.05, 0.34), "#ff7d95", "jaw", "gloss", seg=18)


def hull(t, B):
    """the skin in two pieces that overlap a little: the head in finer squares (mouth, sockets), the rest in bigger ones"""
    for vox, lo, hi, keep in ((B.vox, (-1.65, -0.05, -6.6), (1.65, 4.3, 3.9), lambda h: h > 0.1), (0.0355, (-1.3, 2.4, 2.3), (1.3, 4.6, 5.1), lambda h: h < 0.23)):
        pts, faces = mesh_sdf(B.d, lo, hi, vox)
        k = keep(B.head_d(pts))
        faces = [f for f in faces if all(k[i] for i in f)]
        used = np.unique(np.array([i for f in faces for i in f]))
        new = np.full(len(pts), -1)
        new[used] = np.arange(len(used))
        pts = pts[used]
        n = grad(B.d, pts, 0.014)
        B.smooth = True
        a = B.occlusion(pts, n)[:, None]
        B.smooth = False
        col = B.colors(pts) * (a + (1 - a) * V(0.42, 0.25, 0.3) * 0.6)
        t._put(pts, [tuple(int(new[i]) for i in f) for f in faces], col, B.weights(pts), "skin", n)


def tail_tip(t, B):
    """a big heart at the end of the tail, seen from both sides"""
    tilt = rot(rx=-22)  # leans back a little, its point sits on the tail
    c = V(0, 0.44, -6.4) + tilt @ V(0, 0.38, 0)
    for s in S2:
        R = face_to(V(s, 0, 0)) @ rot(rz=0)
        t.puffy("heart", c, 0.45, "#ffb53a", "tail5", tilt @ R, 0.26, "gloss", tip="#ffa21f", n=36)
        t.puffy("heart", c + V(s * 0.045, 0.012, 0), 0.355, "#ff6fb5", "tail5", tilt @ R, 0.34, "glitter", tip="#ff4f9e", n=36)
        t.puffy("star", c + V(s * 0.155, 0.05, 0.0), 0.11, "#fff1a8", "tail5", tilt @ R, 0.35, "gloss")
    t.ball((0, 0.47, -6.42), 0.11, GOLD, "tail5", "metal", seg=14)
    for s in S2:
        t.puffy("flower", (s * 0.075, 0.47, -6.40), 0.11, "#ffffff", "tail5", face_to(V(s, 0.2, 0)), 0.3, "satin", n=20, tip="#ffc4e2")
        t.ball((s * 0.115, 0.478, -6.40), 0.034, "#ffc53a", "tail5", "pearl", seg=8)


def dragon():
    t, B = Toy("dragon"), Body()
    b = {"root": (None, (0, 0, 0)), "body": ("root", (0, 1.0, 0.0))}
    par = "body"
    for n, z in CHAIN[6:]:
        c = B.sp.point(B.place(z))[0]
        b[n] = (par, (0, float(c[1]), float(c[0])))
        par = n
    par = "body"
    for n, z in CHAIN[4::-1]:
        c = B.sp.point(B.place(z))[0]
        b[n] = (par, (0, float(c[1]), float(c[0])))
        par = n
    b["jaw"] = ("head", (0, 3.28, MOUTH["zh"] - 0.05))
    for s in S2:
        b["legF" + LR[s]] = ("root", (s * 0.95, 0.75, 0.95))
        b["legB" + LR[s]] = ("root", (s * 1.0, 0.75, -0.95))
    hull(t, B)
    scales(t, B); rails(t, B); eyes(t, b, B); snout(t, B); horns(t, B); garland(t, B); collar(t, b, B); heart_scale(t, B); wings(t, b, B); feet(t, B); tail_tip(t, B)
    save_slide(B)
    if os.environ.get("COUNT"):
        for i in t.pieces:
            n = sum(len(f) - 2 for f in i[1])
            if n > 1500:
                print("triangles", n, i[4], np.round(i[0].mean(0), 1))
    return t.build(b)


# ================================================================ small friends
def googly(t, c, r, g, iris, seg=16):
    """a simple glossy toy eye: white, iris, pupil, shine; g = where it looks"""
    R = face_to(unit(g))
    at = lambda x, y, z: V(*c) + R @ (V(x, y, z) * r)
    t.ball(c, r, WHITE, None, "eye", seg=seg)
    t.ball(at(0, 0, 0.55), (r * 0.72, r * 0.74, r * 0.5), iris, None, "eye", R, seg=seg)
    t.ball(at(0, 0, 0.72), (r * 0.5, r * 0.53, r * 0.4), DARK, None, "eye", R, seg=seg - 2)
    t.ball(at(0.2, 0.26, 1.08), (r * 0.17, r * 0.18, r * 0.07), WHITE, None, "glow", R, seg=8)
    t.ball(at(-0.2, -0.22, 1.08), (r * 0.08, r * 0.08, r * 0.05), WHITE, None, "glow", R, seg=6)


def frog():
    t = Toy("frog")
    s = Skin("#7ed957", k=0.03, vox=0.0095)
    s.add(ell((0, 0.085, -0.02), (0.098, 0.08, 0.1)))
    s.add(ell((0, 0.155, 0.012), (0.112, 0.07, 0.092)), k=0.04)
    for q in S2:
        s.add(ell((q * 0.062, 0.222, 0.012), 0.043), k=0.025)
        s.add(ell((q * 0.112, 0.07, -0.045), (0.036, 0.06, 0.075), rot(rx=20)), k=0.02)          # folded thighs
        s.add(cap((q * 0.128, 0.09, -0.09), (q * 0.15, 0.022, -0.01), 0.022, 0.017), k=0.015)
        s.add(cap((q * 0.075, 0.085, 0.055), (q * 0.082, 0.018, 0.09), 0.021, 0.017), k=0.02)
        for a in (-32, 0, 32):  # fingers with round tips
            for x, z, L, r in ((0.15, 0.0, 0.055, 0.0105), (0.082, 0.088, 0.034, 0.0095)):
                e = V(q * x + math.sin(math.radians(a + q * 12)) * L, 0.011, z + math.cos(math.radians(a + q * 12)) * L)
                s.add(cap((q * x, 0.014, z), e, r), k=0.008)
                t.ball(e, (0.0145, 0.0115, 0.0145), "#ffd84f", seg=8)
    my = lambda x: 0.128 + 2.2 * np.abs(x) ** 1.9
    s.cut(lambda p: np.maximum(np.abs(p[:, 1] - my(p[:, 0])) - 0.0062, 0.03 - p[:, 2]) * 0.8, 0.008, "#8f1f45")
    s.cut(lambda p: p[:, 1], 0.008)
    s.blob("#f6ffd0", ell((0, 0.075, 0.075), (0.07, 0.062, 0.05)), 0.01)
    s.paint("#f6ffd0", lambda p: (p[:, 1] < my(p[:, 0])) * step(0.045, 0.06, p[:, 2]) * step(0.1, 0.108, p[:, 1]) * (np.abs(p[:, 0]) < 0.09))
    for q in S2:
        s.blob("#ff9fb0", ell((q * 0.09, 0.148, 0.066), 0.019), 0.012)
        for x, y, z, r in ((0.12, 0.1, -0.05, 0.016), (0.1, 0.125, -0.07, 0.013), (0.055, 0.17, -0.075, 0.015), (0.14, 0.07, -0.03, 0.012)):
            s.blob("#4fb03a", ell((q * x, y, z), r), 0.005)
    t.skin(s, (-0.2, 0, -0.16), (0.2, 0.28, 0.16), ao=False)
    for q in S2:
        googly(t, (q * 0.064, 0.236, 0.03), 0.037, V(-q * 0.18, 0.05, 1), "#ffb02e", 12)  # a little cross-eyed
        t.ball((q * 0.013, 0.178, 0.1), (0.004, 0.003, 0.003), "#3b8a2c", seg=6)
    # tongue sticking out at one side
    t.ball((0.03, 0.122, 0.104), (0.02, 0.026, 0.009), "#ff6f8f", None, "gloss", rot(rx=-12, rz=12), seg=10)
    # crown, worn askew
    C, R = V(0.004, 0.232, -0.008), rot(rz=-9, rx=-6)
    def band(u, v):
        a = u * TAU
        h = 0.026 + 0.03 * (np.abs(((u * 5) % 1) - 0.5) * 2) ** 1.3
        return C + (np.stack([np.sin(a) * (0.03 + 0.007 * v), v * h, np.cos(a) * (0.03 + 0.007 * v)], 1)) @ R.T
    t.grid(band, 30, 2, GOLD, None, "metal", closed=True, centre=lambda p: np.tile(C, (len(p), 1)))
    t.grid(lambda u, v: C + (band(u, v) - C) * 0.93, 30, 2, "#e59a1e", None, "metal", closed=True, centre=lambda p: p + (p - C))
    t.beads([C + R @ V(math.sin(a) * 0.031, 0.002, math.cos(a) * 0.031) for a in np.linspace(0, TAU, 17)[:-1]], 0.0042, 0.012, PEARL, closed=True, seg=5)
    for i in range(5):
        a = TAU * i / 5
        t.ball(C + R @ V(math.sin(a) * 0.0375, 0.059, math.cos(a) * 0.0375), 0.0065, ("#ff3f96", PEARL)[i % 2], None, "pearl", seg=6)
        a += TAU / 10
        t.ball(C + R @ V(math.sin(a) * 0.0335, 0.016, math.cos(a) * 0.0335), (0.0062, 0.0062, 0.004), ("#ff3f96", "#8b35ff", "#34c6ff")[i % 3], None, "gem", R @ rot(ry=math.degrees(a)), seg=6)
    return t.build()


def teddy():
    t = Toy("teddy")
    M, L, D = "#b9793f", "#f0cfa0", "#7a4a24"
    s = Skin(M, k=0.02, vox=0.0115)
    body, head = ell((0, 0.13, -0.01), (0.098, 0.115, 0.088)), ell((0, 0.29, 0.005), (0.102, 0.092, 0.09))
    s.add(body); s.add(head, k=0.018); s.add(ell((0, 0.27, 0.082), (0.045, 0.036, 0.036)), k=0.012)
    for q in S2:
        s.add(ell((q * 0.08, 0.372, -0.002), (0.04, 0.042, 0.022)), k=0.012)
        s.add(cap((q * 0.09, 0.185, 0.0), (q * 0.142, 0.1, 0.045), 0.034, 0.036), k=0.012)
        s.add(cap((q * 0.062, 0.05, 0.03), (q * 0.095, 0.046, 0.125), 0.043, 0.041), k=0.012)
        s.add(ell((q * 0.1, 0.056, 0.15), (0.041, 0.052, 0.026), rot(ry=q * 12)), k=0.015)
    s.cut(lambda p: p[:, 1], 0.012)
    s.blob(L, ell((0, 0.27, 0.105), (0.042, 0.034, 0.034)), 0.006)
    for q in S2:
        s.blob(L, ell((q * 0.08, 0.372, 0.025), (0.025, 0.027, 0.016)), 0.006)
        s.blob("#ff9fb0", ell((q * 0.075, 0.268, 0.07), 0.018), 0.012)
    s.blob("#c98a4e", ell((0, 0.135, 0.075), (0.06, 0.075, 0.03)), 0.012)
    # plush: tiny lumps
    base = s.d
    s.d = lambda p: base(p) + 0.0016 * np.sin(p[:, 0] * 210) * np.sin(p[:, 1] * 230 + 1) * np.sin(p[:, 2] * 220)
    t.skin(s, (-0.2, 0, -0.12), (0.2, 0.43, 0.2), ao=False)
    d = base
    for q in S2:
        p, n = onto(d, q * 0.042, 0.312)
        t.ball(p, (0.0135, 0.0145, 0.009), DARK, None, "eye", face_to(n), seg=12)
        t.ball(p + n * 0.008 + V(0.004, 0.005, 0), (0.0036, 0.0036, 0.002), WHITE, None, "glow", seg=6)
        t.tube([onto(d, q * (0.042 + 0.014 * k), 0.336 + 0.004 * (1 - k * k))[0] for k in np.linspace(-1, 1, 5)], 0.0025, D, seg=5)
        # foot pads: cream with a pink heart
        c = V(q * 0.1055, 0.058, 0.1735)
        R = rot(ry=q * 12)
        t.ball(c, (0.029, 0.037, 0.005), L, None, "velvet", R, seg=14)
        t.puffy("heart", c + V(0, 0, 0.004), 0.017, "#ff7fb4", None, R, 0.25, n=14)
    # stitched nose and mouth
    p, n = onto(d, 0, 0.284)
    t.puffy("heart", p, 0.0165, "#5a2f1c", None, face_to(n), 0.5, "gloss", n=16, stretch=(1.2, 0.95))
    st = lambda P, col=D, r=0.0023: t.tube([onto(d, x, y)[0] + onto(d, x, y)[1] * 0.001 for x, y in P], r, col, seg=5)
    st([(0, 0.272), (0, 0.258)])
    for q in S2:
        st([(0, 0.258), (q * 0.008, 0.2525), (q * 0.018, 0.2535), (q * 0.026, 0.260)])
    # seam down the forehead and tummy with cross stitches
    for y in np.linspace(0.33, 0.366, 5):
        st([(-0.006, y), (0.006, y + 0.003)], "#d9a066", 0.0019)
    # heart patch, sewn on
    x0, y0 = 0.032, 0.145
    p, n = onto(d, x0, y0)
    R = face_to(n) @ rot(rz=-8)
    t.puffy("heart", p + n * 0.001, 0.034, "#ff5f9f", None, R, 0.2, "satin", tip="#ff8cc0")
    A = outline("heart", 14) * 0.0285
    for i in range(14):
        q = p + n * 0.0055 + R @ V(*A[i], 0)
        t.ball(q, (0.0018, 0.0045, 0.0014), WHITE, None, "satin", R @ rot(rz=TAU and math.degrees(math.atan2(A[(i + 1) % 14][1] - A[i - 1][1], A[(i + 1) % 14][0] - A[i - 1][0])) - 90), seg=5)
    # ribbon round the neck and a bow
    ring = [V(math.sin(a) * 0.076, 0.214 + 0.008 * math.cos(a) * -1, math.cos(a) * 0.072 + 0.002) for a in np.linspace(0, TAU, 25)[:-1]]
    t.tube(ring, 0.0125, "#b48cff", seg=6, mat="satin", closed=True)
    t.bow((0.0, 0.208, 0.086), 0.062, "#c7a2ff", None, rot(rx=8), tails=0.85, edge="#ffd84f", knot="#ffd84f")
    return t.build()


def fairy():
    t = Toy("fairy")
    SKIN, HAIR = "#ffdcc6", "#ffcf5e"
    # head and face
    H = V(0, 0.222, 0)
    t.ball(H, (0.05, 0.048, 0.047), SKIN, seg=20)
    hd = ell(H, (0.05, 0.048, 0.047))
    for q in S2:
        p, n = onto(hd, q * 0.019, 0.218)
        R = face_to(unit(n * V(0.7, 0.3, 1)))
        t.ball(p, (0.0088, 0.0115, 0.004), "#3f7be0", None, "eye", R, seg=12)
        t.ball(p + n * 0.0018, (0.006, 0.0085, 0.0032), DARK, None, "eye", R, seg=10)
        t.ball(p + n * 0.0046 + V(0.002, 0.0035, 0), 0.0022, WHITE, None, "glow", seg=6)
        t.tube([onto(hd, q * (0.019 + 0.0105 * k), 0.2285 + 0.0035 * (1 - k * k) - 0.001 * k)[0] for k in np.linspace(-1, 1.25, 6)], 0.0016, DARK, seg=5)
        t.tube([onto(hd, q * (0.019 + 0.008 * k), 0.2395 + 0.002 * (1 - k * k))[0] for k in np.linspace(-1, 1, 5)], 0.0011, "#b97f2a", seg=5)
        p, n = onto(hd, q * 0.031, 0.206)
        t.ball(p - n * 0.001, (0.0075, 0.006, 0.0018), "#ff9fae", R=face_to(n), seg=8)
        t.ball((q * 0.049, 0.217, -0.004), (0.006, 0.012, 0.006), SKIN, None, R=rot(rz=-q * 22), seg=8)
    t.tube([onto(hd, x, 0.1985 + 22 * x * x)[0] for x in np.linspace(-0.0105, 0.0105, 7)], 0.0016, "#e0566f", seg=5, mat="gloss")
    # hair: a cap of locks, a bun, a flower circlet
    top = V(0, 0.262, -0.012)
    c, r = H + V(0, 0.002, -0.004), 0.0525
    def sc(az, el, k=1.0):
        a, e = math.radians(az), math.radians(el)
        return c + V(math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)) * r * k
    out = lambda p: p - c
    for i in range(16):
        az = 62 + i * (236 / 15)
        t.lock([sc(az, 80, 0.97), sc(az, 50, 1.0), sc(az, 10, 1.02), sc(az, -30, 1.0)], 0.0125, HAIR if i % 2 else "#ffc044", None, out, 0.4, 6, shine="#fff4c0")
    for q in S2:
        for j in range(3):
            t.lock([sc(q * 5, 76 - 5 * j, 1.0), sc(q * (30 + 6 * j), 56 - 6 * j, 1.04), sc(q * (66 + 6 * j), 26 - 8 * j, 1.05), sc(q * 88, -8 - 16 * j, 1.05)], 0.011, HAIR if j % 2 else "#ffc044", None, out, 0.4, 6, shine="#fff4c0")
    for i in range(6):
        a = TAU * i / 6
        d = V(math.cos(a) * 0.012, 0, math.sin(a) * 0.012)
        t.ball(top + V(0, 0.024, -0.004) + d, (0.0125, 0.015, 0.0125), HAIR if i % 2 else "#ffc044", None, "hair", seg=8)
    t.ball(top + V(0, 0.031, -0.004), (0.014, 0.014, 0.014), HAIR, None, "hair", seg=10)
    for i in range(11):
        az = -100 + 20 * i
        p = sc(az, 33 + 9 * math.cos(math.radians(az)), 1.12)
        t.puffy("flower", p, 0.0095, ("#ff9ccb", WHITE, "#c7a2ff")[i % 3], None, face_to(p - c), 0.35, n=10)
        t.ball(p + unit(p - c) * 0.004, 0.0028, "#ffd23f", seg=5)
    # body, arms, legs
    t.tube([(0, 0.178, 0), (0, 0.165, 0)], 0.011, SKIN, seg=8)
    t.grid(lambda u, v: np.stack([np.sin(u * TAU) * np.interp(v, [0, 0.5, 1], [0.021, 0.024, 0.016]), 0.172 - 0.047 * v, np.cos(u * TAU) * np.interp(v, [0, 0.5, 1], [0.017, 0.02, 0.014])], 1), 16, 5, lambda u, v, p: mix("#ff7fb4", "#ffb3d6", v), None, "satin", closed=True, centre=lambda p: p * V(0, 1, 0))
    for q in S2:
        arm = [(q * 0.02, 0.165, 0), (q * 0.042, 0.158, 0.012), (q * (0.062 if q > 0 else 0.066), 0.176 if q > 0 else 0.148, 0.022)]
        t.tube(spline(arm, 8), 0.0072, SKIN, seg=7, r1=0.0058)
        t.ball(arm[-1], 0.0082, SKIN, seg=8)
        t.ball((q * 0.024, 0.166, 0), (0.0125, 0.011, 0.0125), "#ff9ccb", None, "satin", seg=8)
        leg = [(q * 0.011, 0.115, 0), (q * 0.013, 0.06, 0.003 if q > 0 else -0.012), (q * 0.013, 0.022 if q > 0 else 0.036, -0.004 if q > 0 else -0.036)]
        t.tube(spline(leg, 9), 0.0088, SKIN, seg=7, r1=0.0062)
        f = V(*leg[-1])
        t.ball(f + (V(0, -0.009, 0.006) if q > 0 else V(0, -0.006, -0.004)), (0.0085, 0.013, 0.0115), "#ff5fae", None, "satin", rot(rx=20 if q > 0 else -30), seg=8)
        t.ball(f + (V(0, -0.0, 0.015) if q > 0 else V(0, 0.002, 0.0055)), 0.0045, WHITE, None, "pearl", seg=6)
    # petal skirt: two rounds of petals
    for ring, (n, L, w, y, col, tip, mat) in enumerate([(9, 0.062, 0.021, 0.128, "#c7a2ff", "#9a68f5", "satin"), (7, 0.05, 0.021, 0.131, "#ff9ccb", "#ff5fae", "glitter")]):
        for i in range(n):
            a = TAU * (i + ring * 0.5) / n
            d, sd = V(math.sin(a), 0, math.cos(a)), V(math.cos(a), 0, -math.sin(a))
            def pet(u, v, d=d, sd=sd):
                x = (u * 2 - 1) * w * np.sin(np.clip(0.16 + v * 0.84, 0, 1) * math.pi) ** 0.7 * (1.15 if ring else 1.1)
                o = 0.012 + (0.034 - 0.004 * ring) * np.sin(v * 1.35) + 0.002 * ring - 9 * x * x * 0.7
                return V(0, y, 0) + np.outer(o, d) + np.outer(x, sd) + np.outer(-v * L, V(0, 1, 0))
            t.grid(pet, 4, 6, lambda u, v, p: mix(col, tip, step(0.3, 1, v)), None, mat, centre=(0, 0.1, 0))
    t.beads([V(math.sin(a) * 0.0175, 0.128, math.cos(a) * 0.0155) for a in np.linspace(0, TAU, 15)[:-1]], 0.0034, 0.0075, GOLD, None, "metal", closed=True, seg=5)
    t.puffy("heart", (0, 0.152, 0.0195), 0.0075, "#ffd84f", None, None, 0.35, "gloss", n=12)
    # wings: see-through, with glittering ribs and hems
    for q in S2:
        for a0, L, w in ((38, 0.135, 0.055), (-28, 0.095, 0.042)):
            U, S = V(q * math.cos(math.radians(a0)), math.sin(math.radians(a0)), -0.28), V(-q * math.sin(math.radians(a0)), math.cos(math.radians(a0)), 0)
            U = unit(U)
            o = V(q * 0.006, 0.152 if a0 > 0 else 0.142, -0.019)
            def wing(u, v, U=U, S=S, L=L, w=w):
                a = u * TAU
                x = 0.5 - 0.5 * np.cos(a)
                y = np.sin(a) * (0.35 + 0.65 * x)
                q0 = np.stack([0.52 + (x - 0.52) * v, y * v], 1)
                return o + np.outer(q0[:, 0] * L, U) + np.outer(q0[:, 1] * w, S)
            t.grid(wing, 28, 3, lambda u, v, p: mix("#f3e6ff", "#ff9fdc", step(0.4, 1, v)), None, "tulle", closed=True, centre=lambda p: p - V(0, 0, 1))
            rim = wing(np.linspace(0, 1, 28, endpoint=False), np.ones(28))
            t.tube(rim, 0.0019, "#ffb3e4", seg=5, mat="glitter", closed=True)
            for k in (-0.5, 0, 0.5):
                t.tube([o + U * L * x + S * w * k * 1.3 * x ** 1.4 * (1.25 - 0.45 * x) for x in np.linspace(0, 0.9 - abs(k) * 0.16, 7)], 0.0013, "#e6b3ff", seg=4, mat="glitter")
            for x, y, r in ((0.62, 0.25, 0.008), (0.78, -0.18, 0.0065), (0.42, -0.2, 0.005)):
                for sd in S2:
                    t.puffy("star", o + U * L * x + S * w * y, r, "#ffe27a", None, face_to(V(q * 0.25, 0, 1) * sd), 0.25, "glitter")
    # wand
    h = V(0.062, 0.176, 0.022)
    e = h + V(0.012, 0.05, 0.008)
    t.tube([h - (e - h) * 0.3, e], 0.0022, GOLD, seg=6, mat="metal")
    for sd in S2:
        t.puffy("star", e + V(0, 0.01, 0), 0.0165, "#ffd84f", None, face_to(V(0.1, 0, sd)), 0.35, "glitter", tip="#ffb81f")
    return t.build()


def dragonSmall():
    """the dragon as a toy, 0.35 long, for the open picture book"""
    t = Toy("dragonSmall")
    s = Skin(MINT, k=0.02, vox=0.0058)
    s.add(ell((0, 0.042, 0.0), (0.04, 0.038, 0.058)))
    path = spline([(0, 0.045, 0.035), (0, 0.072, 0.066), (0, 0.104, 0.08), (0, 0.126, 0.098)], 6)
    for i in range(5):
        s.add(cap(path[i], path[i + 1], 0.026 - 0.0022 * i, 0.0238 - 0.0022 * i), k=0.012)
    tail = spline([(0, 0.036, -0.04), (0, 0.02, -0.09), (0, 0.012, -0.135), (0, 0.022, -0.168)], 7)
    for i in range(6):
        s.add(cap(tail[i], tail[i + 1], 0.028 - 0.0042 * i, 0.0238 - 0.0042 * i), k=0.012)
    s.add(ell((0, 0.142, 0.112), (0.037, 0.031, 0.034)), k=0.012)
    s.add(ell((0, 0.133, 0.142), (0.026, 0.019, 0.025)), k=0.014)
    for q in S2:
        s.add(ell((q * 0.033, 0.018, 0.036), (0.015, 0.019, 0.022)), k=0.01)
        s.add(ell((q * 0.036, 0.021, -0.028), (0.017, 0.022, 0.025)), k=0.01)
    my = lambda z: 0.125 + 0.013 * np.clip((0.166 - z) / 0.045, 0, 1.4) ** 2
    s.cut(lambda p: p[:, 1], 0.004)
    s.blob(BELLY, ell((0, 0.03, 0.045), (0.024, 0.04, 0.03)), 0.005)
    s.blob(BELLY, cap((0, 0.06, 0.085), (0, 0.105, 0.112), 0.0165), 0.005)
    s.paint("#c0447a", lambda p: (1 - step(0.0008, 0.0032, np.abs(p[:, 1] - my(p[:, 2])))) * step(0.121, 0.126, p[:, 2]))
    for q in S2:
        s.blob("#ff8fb0", ell((q * 0.034, 0.132, 0.126), 0.0085), 0.005)
        for z, y, r in ((0.01, 0.06, 0.007), (-0.02, 0.058, 0.008), (-0.045, 0.045, 0.006), (-0.075, 0.034, 0.0055)):
            s.blob("#4fbf98", ell((q * 0.03, y, z), r), 0.002)
    t.skin(s, (-0.06, 0, -0.185), (0.06, 0.18, 0.18), ao=False)
    for q in S2:
        googly(t, (q * 0.021, 0.151, 0.131), 0.0115, V(q * 0.45, 0.05, 1), "#8a45e6", 10)
        t.tube([(q * 0.018, 0.168, 0.104), (q * 0.024, 0.184, 0.098), (q * 0.028, 0.196, 0.092)], 0.0065, "#ffcf33", seg=7, r1=0.001, mat="gloss")
        t.ball((q * 0.009, 0.139, 0.1655), 0.0022, DEEP, seg=6)
        for z, x in ((0.056, 0.033), (-0.005, 0.037)):
            for k in (-1, 0, 1):
                t.ball((q * x + k * 0.008, 0.006, z - abs(k) * 0.002), 0.0042, WHITE, None, "pearl", seg=6)
        # wings: puffy cards with a gold hem
        A = np.array([(0, 0), (0.12, 0.55), (0.5, 1.0), (0.62, 0.72), (0.98, 0.78), (0.93, 0.5), (1.18, 0.38), (0.85, 0.18), (0.75, 0.0), (0.4, 0.06)], dtype=F)[::-1]
        M = np.stack([V(0, 0.12, -1), V(q * 0.62, 0.78, 0), V(q, -0.7, 0)], 1)
        M = np.stack([unit(M[:, i]) for i in range(3)], 1).astype(F)
        o = V(q * 0.026, 0.066, 0.012)
        for sd in S2:
            t.puffy(A, o + M[:, 2] * 0.001 * sd, 0.082, WING, None, M @ np.diag(V(1, 1, sd)), 0.045, "satin", tip="#ff9fd8")
        t.tube([o + M @ V(*a, 0) * 0.082 for a in A], 0.0017, GOLD, seg=5, mat="metal", closed=True)
        for x, y, r in ((0.45, 0.62, 0.008), (0.75, 0.45, 0.0065), (0.38, 0.3, 0.005)):
            for sd in S2:
                t.puffy("star", o + M @ V(x, y, 0.045 * sd) * 0.082, r, "#ffe27a", None, M @ np.diag(V(1, 1, sd)), 0.25, "glitter")
    for y, z, h, a in [(0.158, 0.076, .8, -50), (0.124, 0.056, .8, -62), (0.092, 0.036, .9, -40), (0.08, 0.012, 1.1, -8), (0.079, -0.016, 1.1, 6), (0.069, -0.044, 1, -20), (0.052, -0.07, .9, -25), (0.037, -0.096, .75, -20), (0.026, -0.12, .6, -10)]:
        up = rot(rx=a) @ V(0, 1, 0)
        for q in S2:
            spike(t, V(q * 0.011, y - 0.0025, z), up + V(q * 0.3, 0, 0), V(0, -0.3, -1), 0.006 * h, 0.016 * h, None, seg=7, rows=3)
    for sd in S2:
        t.puffy("heart", (0, 0.036, -0.174), 0.019, "#ff5fae", None, face_to(V(sd, 0, 0)), 0.35, "glitter", n=16)
        t.puffy("heart", (0, 0.086, 0.1015 if sd > 0 else 0.1), 0.0085, HOT, None, face_to(V(0, -0.45, 1)), 0.4, "glitter", n=12)
    for i in range(5):  # flowers on her head
        x = (i - 2) * 0.0125
        t.puffy("flower", (x, 0.1735 - 7 * x * x, 0.117), 0.0068, ("#ff7fb4", WHITE, "#ffd84f", WHITE, "#ff7fb4")[i], None, rot(rx=-45), 0.4, n=10)
    return t.build()


def ball():
    t = Toy("ball")
    r, n = 0.26, 8
    pink, yel = ("#ff5fa8", "#ff9ccb"), ("#ffc93a", "#ffe891")
    # one curved leaf per panel, so that the colours meet in a sharp line under the seams
    for i in range(n):
        c0, c1 = pink if i % 2 else yel
        def leaf(u, v, i=i):
            a, e = TAU * (i + u) / n, math.pi * (0.0 + v)
            sw = 0.35 * np.sin(e) * np.cos(e)
            return np.stack([np.sin(a + sw) * np.sin(e), np.cos(e), np.cos(a + sw) * np.sin(e)], 1) * r
        t.grid(leaf, 6, 16, lambda u, v, p: mix(c0, c1, np.sin(math.pi * u) * np.sin(math.pi * v)), None, "gloss", centre=(0, 0, 0))
        e = np.linspace(0.16, math.pi - 0.16, 17)
        a = TAU * i / n + 0.35 * np.sin(e) * np.cos(e)
        t.tube(np.stack([np.sin(a) * np.sin(e), np.cos(e), np.cos(a) * np.sin(e)], 1) * r, 0.0052, WHITE, seg=4, mat="satin", caps=False)
        for ee, rr in ((1.57, 0.046), (0.88, 0.024), (2.26, 0.024)):
            a = TAU * (i + 0.5) / n + 0.35 * math.sin(ee) * math.cos(ee)
            d = V(math.sin(a) * math.sin(ee), math.cos(ee), math.cos(a) * math.sin(ee))
            t.puffy("star", d * (r - 0.001), rr, "#ffd23a" if i % 2 else "#ffb000", None, face_to(d), 0.26, "metal")
    for q in S2:
        R = face_to(V(0, q, 0), (0, 0, 1))
        t.puffy("round", (0, q * (r - 0.006), 0), 0.055, WHITE, None, R, 0.2, "gloss", n=20)
        t.puffy("star", (0, q * (r + 0.004), 0), 0.036, "#ffc53a", None, R, 0.25, "metal")
    return t.build()


CAST = {"dragon": dragon}
PROPS = {"frog": frog, "teddy": teddy, "fairy": fairy, "dragonSmall": dragonSmall, "ball": ball}
