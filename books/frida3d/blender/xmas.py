"""Christmas and winter: päkapikud, jõuluvana, and everything the books "Printsess Frida ja päkapikud" and "Printsess Frida
kelgutamas" need besides the princess's rooms and garden."""
from family import *
import rooms as R_
from rooms import lathe, bx, slab, ring_path, turn, candle, bowlet
from outdoors import leaves

RED, CREAM_, WOOD, WOOD2, SPRUCE, SPRUCE2 = "#e0344a", "#fff6e8", "#b9793f", "#8a5228", "#2f7d4a", "#5fb26a"
SNOW, SNOW2 = "#ffffff", "#cfe2f8"


# ================================================================ päkapikud and jõuluvana
def pointed_hat(color, trim, path, tip="bell", r0=0.405, front=1.50, sides=1.40, back=1.27, furr=0.05, stripe=None):
    C = spline(path, 60)
    def hat(t):
        def fn(u, v):
            a = u * TAU
            c = along(C, v)
            k = step(0, 0.30, v)
            rr = r0 * (1 - v ** 1.05) ** 0.92 + 0.028
            rr = rr * (1 + 0.035 * np.sin(v * 34) * step(0.35, 0.6, v))
            T = unit(along(C, np.minimum(v + 0.02, 1)) - along(C, np.maximum(v - 0.02, 0)))
            X = unit(np.cross(T, V(0, 0, 1)) + V(1e-4, 0, 0))
            Z = np.cross(X, T)
            q = c + X * (np.sin(a) * rr)[:, None] + Z * (np.cos(a) * rr)[:, None]
            q[:, 1] = hat_line(a, front, sides, back) * (1 - k) + q[:, 1] * k
            return q
        t.grid(fn, 48, 34, lambda u, v, p: (hexc(color) if not stripe else np.where((np.floor(v * 11) % 2 == 0)[:, None], hexc(color), hexc(stripe))) * (0.88 + 0.12 * np.sin(v * 34))[:, None] * np.ones((len(u), 1), dtype=F), "head", "velvet", closed=True, centre=lambda p: C[np.argmin(((p[:, None, :] - C[None]) ** 2).sum(2), 1)])
        a = np.arange(90) / 90 * TAU
        fur(t, hat_at(a, hat_line(a, front, sides, back) + 0.03, 1.19), furr, trim, "head", seg=12)
        if tip == "bell":
            t.ball(C[-1], (0.058, 0.05, 0.054), GOLD, "head", "metal", seg=14)
            t.ball(C[-1] + V(0, -0.035, 0.012), 0.014, "#7a4a10", "head", "metal", seg=8)
        else:
            fluff(t, C[-1], 0.09, trim, "head", sq=(1.15, 0.95, 1.05))
    return hat


UP = [(0, 1.44, -0.01), (0, 1.72, -0.02), (0.02, 2.0, -0.06), (0.09, 2.22, -0.15), (0.20, 2.33, -0.24)]


def elf(name, tunic, tip, trim, leg, *, hairc, beardc=None, long=0.0, braids=False, hatc=RED, iris="#3f6f9a", stripe=None, badge="heart", brow=None):
    def hair(t, b):
        if braids:
            hair_cap(t, hairc[0], front=1.52, dark=hairc[1])
            for s in S2:
                for j in range(6):
                    k = j / 5
                    t.lock([scalp(s * 3, 60 - 22 * k, 0.98), scalp(s * (30 + 6 * k), 48 - 16 * k, 1.05), scalp(s * 62, 24 - 16 * k, 1.07), scalp(s * 88, -4 - 12 * k, 1.05)], 0.036, hairc[j % 2], "head", tip=hairc[0], shine=hairc[2], thick=0.4)
                b[f"hair{LR[s]}1"] = ("head", (s * 0.36, 1.16, 0.04)); b[f"hair{LR[s]}2"] = (f"hair{LR[s]}1", (s * 0.42, 1.0, 0.09))
                P = spline([scalp(s * 88, -8, 1.0), V(s * 0.37, 1.13, 0.05), V(s * 0.40, 1.0, 0.09), V(s * 0.40, 0.86, 0.12), V(s * 0.385, 0.76, 0.13)], 30)
                w = hair_w([f"hair{LR[s]}1", f"hair{LR[s]}2"], [1.14, 1.0])
                t.braid(P, 0.034, hairc[1], w, tip=hairc[0])
                t.bow(P[-1] + V(0, 0.0, 0.03), 0.055, RED, f"hair{LR[s]}2", tails=0.8, knot=GOLD)
                t.lock([P[-1], P[-1] + V(s * 0.01, -0.05, 0.01), P[-1] + V(0, -0.1, 0)], 0.026, hairc[0], f"hair{LR[s]}2", tip=hairc[2])
        else:
            short_hair(t, (hairc[0], hairc[1], hairc[2], hairc[2]), front=26, side=-18, back=-30, n=17, layers=2, w=0.055, seed=4, cap_front=1.55)
        pointed_hat(hatc, trim, UP, stripe=stripe)(t)
    def dress(t, b):
        prof = [(0.674, 0.112), (0.655, 0.138), (0.61, 0.158), (0.53, 0.198), (0.47, 0.222)]
        S, f = coat(t, tunic, prof, top_shape(0.026, 0.02, belly=0.0 if braids else 0.135), tip=tip, folds=9, amp=0.012, neck=0.985)
        n = 9
        a = np.arange(n)
        for i in a:  # a jagged hem, a button on every point
            u = np.linspace(i / n, (i + 1) / n, 9)
            fn = lambda uu, v, i=i: S.at((i + uu) / n, 0.985 + v * 0.20 * (1 - np.abs(uu * 2 - 1)), 0.002)
            t.grid(fn, 8, 4, lambda uu, v, p: hexc(tip) * np.ones((len(uu), 1), dtype=F), skirt_w, "velvet", centre=lambda p: p * V(0, 1, 0))
            t.ball(S.at([(i + 0.5) / n], [1.18], 0.004)[0], 0.0125, GOLD, skirt_w, "metal", seg=10)
        t.tube(S.path(0.975, 0.004), 0.0075, trim, skirt_w, seg=6, mat="velvet", closed=True)
        belt(t, 0.672, "#4a2c1e", 0.016, 0.024, f=f, off=0.001)
        fur(t, ring_neck(0.088, 0.985), 0.030, trim, "chest")
        cuffs_fur(t, trim, 0.0165, 0.915, 0.049)
        for y in (0.76, 0.83, 0.90):
            q, nn = onto(f, 0, y)
            t.puffy("flower", q + nn * 0.001, 0.0165, GOLD, "chest" if y > 0.8 else "spine", face_to(nn), 0.4, "metal")
        q, nn = onto(f, 0.085, 0.845)
        t.puffy(badge, q + nn * 0.002, 0.027, RED if tunic != RED else GOLD, "chest", face_to(nn), 0.3, "satin")
        for s in S2:  # striped stockings
            g = cap((s * 0.075, 0.5, 0), (s * 0.08, 0.06, 0), 0.066, 0.045)
            t.shape(g, leg[0], lambda p, s=s: {"leg" + LR[s]: step(0.27, 0.33, p[:, 1]), "shin" + LR[s]: 1 - step(0.27, 0.33, p[:, 1])}, vox=0.0095, mat="velvet", adapt=0.0, lo=(s * 0.08 - 0.09, 0, -0.09), hi=(s * 0.08 + 0.09, 0.58, 0.09), paint=[(leg[1], lambda p: step(-0.1, 0.1, np.sin(p[:, 1] * 95)))])
    def shoes_(t, b):
        for s in S2:  # curly shoes with a bell
            n, x = "foot" + LR[s], s * 0.08
            c = tunic if tunic != "#8d929e" else "#6a4030"
            f = lambda p, s=s: foot(s, p - V(0, 0.012, 0)) - 0.014
            t.shape(lambda p: smax(smax(f(np.stack([p[:, 0], np.maximum(p[:, 1], 0.045), p[:, 2]], 1)), p[:, 1] - 0.115 - 0.012 * np.cos(np.arctan2(p[:, 0] - x, p[:, 2]) * 5), 0.004), 0.004 - p[:, 1], 0.004), c, n, vox=0.0085, mat="velvet", adapt=0.0, lo=(x - 0.12, 0, -0.12), hi=(x + 0.12, 0.15, 0.19))
            P = spline([(x + s * 0.012, 0.045, 0.125), (x + s * 0.02, 0.045, 0.19), (x + s * 0.026, 0.085, 0.235), (x + s * 0.024, 0.13, 0.22), (x + s * 0.022, 0.135, 0.19)], 16)
            t.tube(P, [0.043, 0.041, 0.038, 0.035, 0.032, 0.029, 0.026, 0.023, 0.021, 0.019, 0.017, 0.015, 0.014, 0.013, 0.012, 0.011], c, n, seg=12, mat="velvet")
            t.ball(P[-1], 0.0165, GOLD, n, "metal", seg=10)
    def extra(t, b):
        for s in S2:  # ears that peep out
            c = V(s * 0.205, 1.215, 0.012)
            t.shape(lambda p: smin(ell(c, (0.04, 0.036, 0.018), rot(ry=s * 20))(p), cap(c, c + V(s * 0.075, 0.045, -0.02), 0.024, 0.005)(p), 0.02), "#ffcfb4", "head", vox=0.0065, mat="skin", near=(c + V(s * 0.03, 0.015, 0), 0.11), adapt=0.0, paint=[("#ff9c94", lambda p: 0.6 * step(0.05, 0.0, np.linalg.norm(p - c - V(s * 0.02, 0.01, 0.02), axis=1)))])
        t.ball((0, 1.170, 0.226), (0.027, 0.024, 0.024), "#ffa79c", "head", "skin", seg=20)
        if beardc:
            beard(t, beardc[0], beardc[1], tip=beardc[2], long=long, shine="#ffffff", off=0.014)
    return lambda: girl(name, hair=hair, dress=dress, shoes=shoes_, extra=extra, iris=iris, brow=brow or (beardc[1] if beardc else hairc[1]), tone="#ffd6bd", head=1.2, drop=0.03, lashes=1.0 if braids else 0.0, brow_w=1.0 if braids else 2.0, skirt=True, legs=False)


WHITEB = ("#ffffff", "#d5dbe8", "#ffffff")


def santa():
    def hair(t, b):
        short_hair(t, ("#f7f8fc", "#ffffff", "#ffffff", "#ffffff"), front=24, side=-26, back=-34, n=19, layers=2, w=0.06, seed=6, cap_front=1.55)
        pointed_hat("#d92b3f", FUR, [(0, 1.44, -0.01), (0, 1.70, -0.02), (-0.07, 1.90, -0.05), (-0.25, 1.98, -0.06), (-0.42, 1.86, -0.04), (-0.49, 1.66, 0.0)], tip="pom", furr=0.062)(t)
    def dress(t, b):
        prof = [(0.678, 0.150), (0.655, 0.190), (0.58, 0.208), (0.44, 0.236), (0.30, 0.254), (0.25, 0.258)]
        S, f = coat(t, "#d92b3f", prof, top_shape(0.034, 0.03, 0.0, 0.035, belly=0.185), tip="#ef4a58", folds=9, amp=0.011, neck=0.985)
        fur(t, S.path(0.985, 0.004), 0.036, FUR, skirt_w)
        fur(t, front_line(f, S), 0.026, FUR, skirt_or_torso, closed=False)
        cuffs_fur(t, FUR, 0.027, 0.90, 0.062)
        fur(t, ring_neck(0.10, 0.98), 0.04, FUR, "chest")
        belt(t, 0.668, "#2b2024", 0.018, 0.03, f=f, off=0.003)
        trousers(t, "#b91f33", 0.03, 0.12)
        for i in range(16):  # golden embroidery round the hem
            q, R = S.spot((i + 0.5) / 16, 0.86, 0.003)
            t.puffy("star" if i % 2 else "flower", q, 0.0145, GOLD, skirt_w, R, 0.3, "metal")
        mittens(t, "#ffffff", FUR)
    return girl("santa", hair=hair, dress=dress, shoes=lambda t, b: boots(t, "#33262a", FUR, 0.21, wide=1.18), extra=lambda t, b: beard(t, "#ffffff", "#d3daea", long=0.235, shine="#ffffff", off=0.016), iris="#4a86c8", brow="#e9edf6",
                tone="#ffcfb6", head=0.92, drop=0.012, lashes=0.0, brow_w=2.2, skirt=True, legs=False, hands=False, blush="#ff6f72")


ELVES = {
    "elfOld": elf("elfOld", "#8d929e", "#a8adb8", FUR, (RED, "#ffffff"), hairc=("#eef1f7", "#dfe4ee", "#ffffff"), beardc=WHITEB, long=0.20),
    "elfYoung": elf("elfYoung", "#3f8f5a", "#5fb26a", FUR, ("#ffffff", RED), hairc=("#a5602c", "#8a4c20", "#d08a4a"), beardc=("#a5602c", "#7a4218", "#c97f42"), badge="star", iris="#4a7a3a"),
    "elfGirl": elf("elfGirl", "#e0344a", "#f0606e", FUR, ("#3f8f5a", "#ffffff"), hairc=("#e2a13f", "#cf8a2c", "#ffd98a"), braids=True, badge="flower", iris="#5a8fd0", brow="#b87a28"),
}


# ================================================================ little things
def soft_slipper(name, color, trim, deco):
    def f():
        t = Toy(name)
        g = lambda p: smin(ell((0, 0.05, 0.075), (0.062, 0.052, 0.085))(p), ell((0, 0.05, -0.05), (0.052, 0.05, 0.075))(p), 0.06)
        hole = ell((0, 0.115, -0.03), (0.041, 0.09, 0.085))
        t.shape(lambda p: smax(smax(g(p), -hole(p), 0.01), 0.008 - p[:, 1], 0.006), color, vox=0.008, mat="velvet", adapt=0.0, lo=(-0.08, 0, -0.14), hi=(0.08, 0.12, 0.17))
        a = np.arange(48) / 48 * TAU
        P = np.stack([np.sin(a) * 0.0455, 0.096 + 0 * a, -0.028 + np.cos(a) * 0.082], 1)
        for _ in range(40):
            P[:, 1] -= np.clip(g(P), -0.01, 0.01) * 0.5
        fur(t, P, 0.017, trim)
        t.shape(lambda p: np.maximum(g(np.stack([p[:, 0], np.full(len(p), 0.045), p[:, 2]], 1)) - 0.003, np.abs(p[:, 1] - 0.008) - 0.008), "#fff3e2", vox=0.008, mat="skin", lo=(-0.09, -0.01, -0.15), hi=(0.09, 0.03, 0.18))
        if deco == "bow":
            t.bow((0, 0.108, 0.10), 0.048, "#b06cff", None, face_to(V(0, 1, 0.5), (0, 0.4, -1)), tails=0.7, edge=GOLDY, knot="gem:#ff3f96")
        else:
            t.puffy("star", (0, 0.098, 0.105), 0.036, GOLDY, None, face_to(V(0, 1, 0.45), (0, 0.4, -1)), 0.3, "satin")
        return t.build()
    return f


def candy(name, c1, c2):
    def f():
        t = Toy(name)
        def ball_(u, v):
            a, e = u * TAU, v * math.pi
            return np.stack([-np.cos(e) * 0.052, np.sin(e) * np.sin(a) * 0.04, np.sin(e) * np.cos(a) * 0.04], 1)
        t.grid(ball_, 32, 16, lambda u, v, p: np.where((np.sin(u * TAU * 4 + v * 9) > 0)[:, None], hexc(c1), hexc(c2)), None, "gloss", closed=True, centre=(0, 0, 0))
        for s in S2:
            def fan(u, v, s=s):
                a = u * TAU
                r = 0.009 + 0.036 * v * (1 + 0.16 * np.cos(a * 9))
                return np.stack([s * (0.046 + 0.05 * v), np.sin(a) * r, np.cos(a) * r], 1)
            t.grid(fan, 54, 4, lambda u, v, p: mix(c1, c2, v) * (0.8 + 0.2 * np.cos(u * TAU * 9))[:, None], None, "satin", closed=True, centre=lambda p, s=s: p * V(1, 0, 0) + V(s * 0.05, 0, 0))
            t.tube(np.stack([np.full(14, s * 0.05), np.sin(np.arange(14) / 14 * TAU) * 0.0125, np.cos(np.arange(14) / 14 * TAU) * 0.0125], 1), 0.004, GOLD, seg=6, mat="metal", closed=True)
        return t.build()
    return f


MAN = V(*[(math.cos(a) * 0.3, 0.72 + math.sin(a) * 0.3) for a in np.linspace(-0.9, math.pi + 0.9, 13)], (-0.28, 0.40), (-0.72, 0.46), (-0.86, 0.33), (-0.78, 0.17), (-0.32, 0.12), (-0.30, -0.2), (-0.52, -0.72), (-0.42, -0.9), (-0.2, -0.88), (0, -0.38), (0.2, -0.88), (0.42, -0.9), (0.52, -0.72), (0.30, -0.2), (0.32, 0.12), (0.78, 0.17), (0.86, 0.33), (0.72, 0.46), (0.28, 0.40))
DOUGH, BAKED = "#d79a55", "#b26a30"


def ginger(t, kind, c=(0, 0, 0), r=0.075, R=None, color=BAKED):
    """a gingerbread biscuit with icing, facing +z"""
    R = np.eye(3, dtype=F) if R is None else R
    A = MAN if kind == "man" else outline(kind)
    c = V(*c)
    pl = lambda q: (V(*q) * r) @ R.T + c
    for z, k in ((1, 1), (-1, 1)):
        t.puffy(A, c, r, color, None, R if z > 0 else R @ rot(ry=180) if kind != "man" else R @ rot(ry=180), 0.17, "skin", tip="#8f4f20" if color == BAKED else "#c4843f")
    if color != BAKED:
        return
    if kind == "man":
        for s in S2:
            t.ball(pl((s * 0.11, 0.78, 0.17)), 0.045 * r, "#ffffff", None, "gloss", seg=8)
            t.tube([pl((s * x, y, 0.16)) for x, y in ((0.74, 0.44), (0.66, 0.31), (0.72, 0.19))], 0.032 * r, "#ffffff", seg=5, mat="gloss")
            t.tube([pl((s * x, y, 0.15)) for x, y in ((0.24, -0.62), (0.36, -0.56), (0.46, -0.6))], 0.032 * r, "#ffffff", seg=5, mat="gloss")
        t.tube([pl((x, 0.60 + 0.9 * x * x, 0.17)) for x in np.linspace(-0.14, 0.14, 7)], 0.03 * r, "#ffffff", seg=5, mat="gloss")
        for i, y in enumerate((0.25, 0.03, -0.17)):
            t.ball(pl((0, y, 0.17)), 0.06 * r, ("#ff4f7f", "#4fc36a", "#3f8cff")[i], None, "gloss", seg=8)
    else:
        P = spline([pl((*(q * 0.74), 0.13)) for q in A], 50, True)
        t.tube(P, 0.04 * r, "#ffffff", seg=5, mat="gloss", closed=True)
        t.ball(pl((0, 0, 0.17)), 0.09 * r, "#ff4f7f", None, "gloss", seg=8)


def one(name, f, *a, **k):
    def g():
        t = Toy(name)
        f(t, *a, **k)
        return t.build()
    return g


def potato():
    """a potato that looks at you"""
    t = Toy("potato")
    f = lambda p: smin(ell((0, 0.075, 0), (0.088, 0.07, 0.062))(p), ell((0.035, 0.10, 0.0), (0.056, 0.05, 0.05))(p), 0.05) + 0.0022 * np.sin(p[:, 0] * 70) * np.sin(p[:, 1] * 80 + 1) * np.sin(p[:, 2] * 60)
    t.shape(f, "#c9995a", vox=0.007, mat="skin", adapt=0.0, near=((0, 0.08, 0), 0.13), paint=[("#e2bb80", lambda p: 0.7 * step(0.06, 0.14, p[:, 1])), ("#a9763c", lambda p: 0.6 * (np.sin(p[:, 0] * 150 + 2) * np.sin(p[:, 1] * 130) * np.sin(p[:, 2] * 140 + 1) > 0.55))])
    for s in S2:
        q, n = onto(f, 0.012 + s * 0.027, 0.098)
        t.ball(q, (0.0175, 0.0195, 0.009), "#ffffff", None, "gloss", R=face_to(n), seg=16)
        t.ball(q + n * 0.0065 + V(0, 0.002, 0), (0.0095, 0.0115, 0.005), "#2b1a14", None, "gloss", R=face_to(n), seg=12)
        t.ball(q + n * 0.012 + V(-0.003, 0.0055, 0), 0.0027, "#ffffff", None, "glow", seg=6)
        P = [onto(f, 0.012 + s * (0.027 + x), 0.124 + 0.004 * math.cos(x * 90))[0] for x in np.linspace(-0.012, 0.012, 5)]
        t.tube(P, 0.0026, "#7a4a20", seg=6)
    P = [onto(f, 0.012 + x, 0.066 + 9 * x * x)[0] for x in np.linspace(-0.018, 0.018, 9)]
    t.tube(P, 0.0026, "#7a3f20", seg=6)
    for x, y in ((-0.06, 0.09), (0.075, 0.075), (-0.035, 0.045)):
        q, n = onto(f, x, y)
        t.ball(q, (0.005, 0.0035, 0.002), "#8f5f2c", None, "skin", R=face_to(n), seg=8)
    return t.build()


def note():
    t = Toy("note")
    f = lambda x, y: V(x, y, 0.016 * math.cos(y * 14) + 0.01 * x)
    g = lambda u, v: np.stack([(u - 0.5) * 0.19, (v - 0.5) * 0.24, 0.016 * np.cos((v - 0.5) * 0.24 * 14) + 0.01 * (u - 0.5) * 0.19], 1)
    t.grid(g, 12, 14, "#fffdf2", None, "satin", centre=lambda p: p - V(0, 0, 1))
    for i, w in enumerate((0.12, 0.14, 0.10)):
        y = 0.045 - i * 0.032
        t.tube([f(-0.07 + w * k, y + 0.004 * math.sin(k * 26 + i)) + V(0, 0, 0.0025) for k in np.linspace(0, 1, 26)], 0.0024, "#5a4a7a", seg=4)
    t.puffy("heart", f(0.03, -0.065) + V(0, 0, 0.002), 0.026, RED, thick=0.2, mat="satin")
    t.puffy("star", f(-0.05, 0.088) + V(0, 0, 0.002), 0.018, GOLD, thick=0.25, mat="metal")
    t.puffy("star", f(0.05, 0.088) + V(0, 0, 0.002), 0.018, GOLD, thick=0.25, mat="metal")
    return t.build()


def window_star():
    """the paper star that glows in the window; hangs from y = 0"""
    t = Toy("windowStar")
    c = V(0, -0.42, 0)
    n = 7
    for i in range(n):
        a = TAU * i / n + math.pi / 2
        tip = c + V(math.cos(a), math.sin(a), 0) * 0.24
        for z in S2:
            for s in S2:
                b = a + s * TAU / n / 2
                m, q = c + V(0, 0, z * 0.055), c + V(math.cos(b), math.sin(b), 0) * 0.105
                fn = lambda u, v, m=m, q=q, tip=tip: (tip + (m - tip) * v[:, None]) * (1 - u[:, None]) + (tip + (q - tip) * v[:, None]) * u[:, None]
                t.grid(fn, 3, 5, lambda u, v, p, s=s: mix("#ffb43f" if s > 0 else "#ffd36a", "#fff3b8", v), None, "glow", centre=c)
    t.tube([(0, 0, 0), (0, -0.2, 0)], 0.003, "#fff3d8", seg=4)
    return t.build()


BRIDGE = [(x, 0.30 + 0.16 * (1 - abs(i - 3) / 3), 0) for i, x in enumerate(np.linspace(-0.27, 0.27, 7))]


def candle_bridge():
    """an Estonian window-sill light: seven candles in a triangle over a little carved scene"""
    t = Toy("candleBridge")
    bx(t, (0, 0.016, 0), (0.33, 0.016, 0.055), WOOD, 0.008, "gloss")
    A = [(math.cos(a) * 0.31, 0.03 + math.sin(a) * 0.30) for a in np.linspace(0, math.pi, 25)]
    for k, w in ((1.0, 0.016), (0.9, 0.007)):
        t.tube([(x * k, y * k, 0) for x, y in A], w, WOOD if k == 1 else GOLD, seg=8, mat="gloss" if k == 1 else "metal")
    for s in S2:
        for i, (x, h) in enumerate(((0.19, 0.12), (0.12, 0.16))):
            for j in range(3):
                t.puffy([(-1, -0.6), (1, -0.6), (0, 1)], (s * x, 0.055 + h * (0.12 + 0.28 * j), 0), h * 0.30 * (1 - 0.22 * j), SPRUCE, None, None, 0.35, "skin")
                t.puffy([(-1, -0.6), (1, -0.6), (0, 1)], (s * x, 0.055 + h * (0.12 + 0.28 * j), 0), h * 0.30 * (1 - 0.22 * j), SPRUCE, None, rot(ry=180), 0.35, "skin")
    bx(t, (0, 0.085, 0), (0.05, 0.05, 0.03), "#fff3e0", 0.006, "skin")
    slab(t, [(-0.07, 0.0), (0.07, 0.0), (0, 0.06)], 0.08, RED, (0, 0.135, 0), bevel=0.006)
    bx(t, (0, 0.072, 0.031), (0.013, 0.026, 0.002), WOOD2, 0.001)
    for s in S2:
        bx(t, (s * 0.032, 0.095, 0.031), (0.010, 0.012, 0.002), "#ffe58a", 0.001, "glow")
    for x, y, z in BRIDGE:
        base = y - 0.135
        lathe(t, [(0.008, -0.03), (0.021, 0), (0.023, 0.018), (0.016, 0.02)], GOLD, (x, base, 0), 12, "metal")
        candle(t, (x, base + 0.014, 0), 0.107, 0.011, "#ffffff")
    return t.build()


# ================================================================ spruce
def needles(t, path, r, n, seed=0, cols=(SPRUCE, SPRUCE2), size=0.12, mat="satin"):
    """a branch: needles standing out round a path"""
    rnd = np.random.default_rng(seed)
    P = along(np.asarray(path, dtype=F), rnd.uniform(0, 1, n))
    a = rnd.uniform(0, TAU, n)
    T = unit(along(path, np.full(n, 1.0)) - along(path, np.full(n, 0.0)) + V(1e-5, 0, 0))
    X = unit(np.cross(T, V(0.1, 1, 0.2))); Z = np.cross(T, X)
    N = X * np.cos(a)[:, None] + Z * np.sin(a)[:, None]
    leaves(t, P + N * r * 0.35, N, size, cols, seed, mat=mat, down=0.2, stick=0.9, wide=0.12)


def garland(name, w, sag, n, balls=True):
    def f():
        t = Toy(name)
        L = 2 * w / n
        for i in range(n):
            x0 = -w + i * L
            P = spline([(x0 + L * k, -sag * math.sin(k * math.pi), 0.02) for k in np.linspace(0, 1, 9)], 22)
            t.tube(P, 0.03, SPRUCE, seg=7, mat="velvet")
            needles(t, P, 0.05, int(200 * L), i, size=0.105)
            Q = P + np.stack([0 * P[:, 0], 0.045 * np.sin(np.arange(22) * 1.1), 0.05 + 0.02 * np.cos(np.arange(22) * 1.1)], 1)
            t.beads(Q, 0.0105, 0.05, GOLD, None, "metal", seg=8)
            if balls:
                for k, c in ((0.22, RED), (0.5, GOLDY), (0.78, "#3f8ce8")):
                    q = along(P, [k])[0] + V(0, -0.075, 0.05)
                    t.ball(q, 0.044, c, None, "gloss", seg=16); t.ball(q + V(0, 0.045, 0), (0.012, 0.01, 0.012), GOLD, None, "metal", seg=8)
        for i in range(n + 1):
            t.bow((-w + i * L, 0.0, 0.07), 0.14, RED, None, tails=1.6, edge=GOLDY, knot=GOLD)
        return t.build()
    return f


def wreath():
    t = Toy("wreath")
    a = np.linspace(0, TAU, 40)
    P = np.stack([np.cos(a) * 0.24, np.sin(a) * 0.24, 0 * a + 0.03], 1)
    t.tube(P[:-1], 0.05, SPRUCE, seg=8, mat="velvet", closed=True)
    for i in range(8):
        needles(t, P[i * 5 - (i > 0):i * 5 + 5], 0.08, 46, i, size=0.11)
    for i in range(12):
        q = V(math.cos(i / 12 * TAU + 0.2) * 0.24, math.sin(i / 12 * TAU + 0.2) * 0.24, 0.095)
        if i % 3 == 0:
            t.ball(q, 0.033, (RED, GOLDY)[(i // 3) % 2], None, "gloss", seg=14)
        else:
            for j in range(3):
                t.ball(q + V(math.cos(j * 2.1) * 0.013, math.sin(j * 2.1) * 0.013, 0), 0.0125, "#e8203a", None, "gloss", seg=8)
    t.bow((0, -0.24, 0.12), 0.15, RED, None, tails=1.7, edge=GOLDY, knot="gem:#ffd447")
    return t.build()


def tiers(t, h, r, y0, n, seed, dense, size, vox_seg=40, cols=(SPRUCE, SPRUCE2)):
    """the green of a spruce: n skirts one above the other. Gives back f(angle, k 0..1 from the bottom) -> a point on its edge"""
    rnd = np.random.default_rng(seed)
    H = h - y0
    out = []
    for i in range(n):
        k0 = i / n
        yb, yt = y0 + H * k0 * 0.94, y0 + H * min(1, (i + 1.75) / n)
        rb = r * (1 - k0) ** 0.86 + 0.05
        ph = rnd.uniform(0, 6)
        m = 9 + i % 3
        def fn(u, v, yb=yb, yt=yt, rb=rb, ph=ph, m=m):
            a = u * TAU
            edge = 1 + 0.10 * np.cos(a * m + ph) + 0.05 * np.cos(a * (m * 2 + 1))
            rr = rb * (1 - v) ** 0.9 * (1 + (edge - 1) * (1 - v)) + 0.015
            return np.stack([np.sin(a) * rr, yb + (yt - yb) * v ** 1.12 - 0.09 * rb * (1 - v) ** 3 * (edge - 0.9) * 4, np.cos(a) * rr], 1)
        t.grid(fn, vox_seg, 7, lambda u, v, p, ph=ph, m=m: mix(cols[0], cols[1], (1 - v) ** 2 * (0.5 + 0.5 * np.cos(u * TAU * m + ph)))* (0.62 + 0.38 * (1 - v))[:, None], None, "velvet", closed=True, centre=lambda p, yb=yb: p * V(0, 0, 0) + V(0, 1, 0) * (p[:, 1:2] - 0.15))
        cnt = int(dense * rb * 6)
        u, v = rnd.uniform(0, 1, cnt).astype(F), (rnd.uniform(0, 1, cnt) ** 1.9 * 0.72).astype(F)
        P = fn(u, v)
        N = unit(P * V(1, 0, 1) + V(0, 0.18 * rb, 0))
        leaves(t, P, N, size, cols, seed + i, mat="satin", down=0.55, stick=0.85, wide=0.13)
        # underside
        t.grid(lambda u, v, fn=fn: fn(u, 0 * v) * (V(1, 1, 1) * (1 - v[:, None]) + V(0.12, 1, 0.12) * v[:, None]) + V(0, 1, 0) * (0.10 * v)[:, None], vox_seg, 1, "#1f5a36", None, "skin", closed=True, centre=lambda p, yb=yb: p + V(0, 1, 0))
        out.append((fn, yb, rb))
    return out


def spruce(name, h, r, n, dense=70, size=0.17, seed=1):
    def f():
        t = Toy(name)
        lathe(t, [(0.13 * r, 0), (0.10 * r, 0.3), (0.08 * r, 0.6)], "#7a4e30", seg=9, mat="skin")
        tiers(t, h, r, h * 0.12, n, seed, dense, size, 30)
        return t.build()
    return f


def xmas_tree():
    """2.75 high without its star (star at y 2.74), in a red stand with a skirt of cloth"""
    t = Toy("xmasTree")
    lathe(t, [(0.0, 0.02), (0.24, 0.02), (0.27, 0.10), (0.25, 0.24), (0.21, 0.26), (0.20, 0.2)], [RED, RED, RED, "#ff6a78", GOLD, RED], seg=26, mat="gloss")
    t.tube([(0, 0.1, 0), (0, 0.6, 0)], 0.06, "#7a4e30", seg=9)
    T_ = tiers(t, 2.72, 0.98, 0.36, 7, 3, 150, 0.15, 60)
    rnd = np.random.default_rng(11)
    C = (RED, GOLDY, "#3f8ce8", "#ff7fb4", "#b06cff", "#2fb3a6")
    g = 0
    for i, (fn, yb, rb) in enumerate(T_):
        m = max(4, round(rb * 13))
        for j in range(m):  # ornaments at the tips of the branches
            u = V((j + 0.5 * (i % 2)) / m + rnd.uniform(-0.02, 0.02))
            q = fn(u, V(0.06))[0]
            o = unit(q * V(1, 0, 1))
            c = C[g % 6]; g += 1
            q = q + o * 0.07
            k = g % 5
            if k in (0, 2, 3):
                s = rnd.uniform(0.054, 0.068)
                t.ball(q + V(0, -0.045, 0), s, c, None, "gloss", seg=14)
                t.tube([q + V(math.sin(a) * s * 1.01, -0.045, math.cos(a) * s * 1.01) for a in np.arange(14) / 14 * TAU], 0.0045, GOLD, seg=5, mat="metal", closed=True)
                t.ball(q + V(0, s - 0.043, 0), (0.012, 0.010, 0.012), GOLD, None, "metal", seg=7)
            elif k == 1:
                ginger(t, ("heart", "star", "man")[g % 3], q + V(0, -0.05, 0) + o * 0.012, 0.055, face_to(o))
            else:
                t.bow(q + V(0, -0.02, 0), 0.068, RED, None, face_to(o), tails=1.2, edge=GOLDY, knot=GOLD)
        n = max(5, round(rb * 15))
        for j in range(n):  # little lights
            q = fn(V((j + 0.25) / n), V(0.34))[0]
            q = q + unit(q * V(1, 0, 1)) * 0.075
            t.ball(q, (0.017, 0.026, 0.017), "#fff0a8", None, "glow", seg=7)
    # a string of golden pearls winding up
    a = np.linspace(0, 6.4 * TAU, 420)
    k = a / a[-1]
    y = 0.55 + 2.0 * k
    R = 0.98 * np.clip(1 - (y - 0.36) / 2.36, 0, 1) ** 0.86 * 0.96 + 0.09
    P = np.stack([np.sin(a) * R, y - 0.03 * np.cos(a * 7), np.cos(a) * R], 1)
    t.beads(P, 0.0125, 0.047, GOLD, None, "metal", seg=7)
    return t.build()


def tree_star():
    t = Toy("treeStar")
    for z in S2:
        t.puffy("star", (0, 0.15, 0), 0.17, GOLD, None, rot(ry=0 if z > 0 else 180), 0.24, "metal")
        t.puffy("star", (0, 0.15, z * 0.022), 0.115, "#fff0a8", None, rot(ry=0 if z > 0 else 180), 0.24, "glitter")
        t.jewel((0, 0.15, z * 0.058), 0.028, "#ff4f7f", None, rot(ry=0 if z > 0 else 180), claws=0)
    lathe(t, [(0.03, -0.08), (0.025, 0.0), (0.012, 0.05)], GOLD, seg=10, mat="metal")
    return t.build()


def gift(name, c1, c2, w, h, d, deco):
    def f():
        t = Toy(name)
        bx(t, (0, h / 2, 0), (w / 2, h / 2, d / 2), c1, 0.012, "satin")
        bx(t, (0, h - 0.02, 0), (w / 2 + 0.008, 0.024, d / 2 + 0.008), c1, 0.008, "satin")
        rnd = np.random.default_rng(len(name))
        for z, (a, b) in ((0, (w, h)), (1, (d, h))):
            for i in range(3):
                for j in range(2):
                    x, y = (i - 1) * a * 0.33, h * (0.26 + 0.4 * j)
                    for s in S2:
                        c = V(x, y, s * d / 2) if z == 0 else V(s * w / 2, y, x)
                        R = rot(ry=0 if s > 0 else 180) if z == 0 else rot(ry=s * 90)
                        if abs(x) > 0.05:
                            t.puffy(deco, c, 0.026, c2, None, R, 0.12, "satin")
        rw = 0.022
        bx(t, (0, h / 2 + 0.002, 0), (rw, h / 2 + 0.004, d / 2 + 0.011), c2, 0.004, "satin"); bx(t, (0, h / 2 + 0.002, 0), (w / 2 + 0.011, h / 2 + 0.004, rw), c2, 0.004, "satin")
        t.bow((0, h + 0.055, 0.0), min(w, d) * 0.42, c2, None, rot(rx=-28), tails=0.9, edge=GOLDY, knot=GOLD)
        t.bow((0, h + 0.05, -0.01), min(w, d) * 0.36, c2, None, rot(rx=-28, ry=0) @ rot(rz=90), tails=0, edge=GOLDY, knot=GOLD)
        return t.build()
    return f


def sack():
    """jõuluvana's sack, standing, open, presents looking out; 0.95 high"""
    t = Toy("sack")
    fn = lambda p: ell((0, 0.36, 0), (0.37, 0.37, 0.31))(p)
    f = lambda p: smax(smin(ell((0, 0.34, 0), (0.37, 0.36, 0.31))(p), cap((0, 0.5, 0), (0, 0.74, 0), 0.23, 0.22)(p), 0.14) + 0.010 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 13) * step(0.2, 0.7, p[:, 1]), 0.004 - p[:, 1], 0.03)
    t.shape(lambda p: smax(smax(f(p), p[:, 1] - 0.79, 0.01), -np.maximum(np.hypot(p[:, 0], p[:, 2]) - 0.195, 0.6 - p[:, 1]), 0.01), "#a8693c", vox=0.02, mat="velvet", adapt=0.0, lo=(-0.42, 0, -0.36), hi=(0.42, 0.85, 0.36), paint=[("#c98a55", lambda p: step(0.2, 0.75, p[:, 1])), ("#6a3c1e", lambda p: 1.0 * step(0.21, 0.19, np.hypot(p[:, 0], p[:, 2])) * step(0.55, 0.62, p[:, 1]))])
    a = np.arange(50) / 50 * TAU
    fur(t, np.stack([np.sin(a) * 0.215, 0.79 + 0.01 * np.sin(a * 5), np.cos(a) * 0.215], 1), 0.035, "#dba671")
    P = np.stack([np.sin(a) * 0.243, 0 * a + 0.665, np.cos(a) * 0.243], 1)
    t.tube(P, 0.02, RED, seg=8, mat="satin", closed=True); t.bow((0, 0.665, 0.265), 0.12, RED, None, tails=1.6, edge=GOLDY, knot=GOLD)
    q, n = onto(f, 0, 0.36)
    t.puffy("star", q - n * 0.004, 0.13, GOLDY, None, face_to(n), 0.14, "satin")
    for x, z, y, c1, c2, r in ((-0.09, 0.03, 0.80, "#ff7fb4", "#ffffff", 14), (0.09, 0.02, 0.83, "#3f8ce8", GOLDY, -18), (0.0, -0.09, 0.90, "#4fb36a", "#ffffff", 5)):
        k = len(t.pieces)
        bx(t, (0, 0, 0), (0.085, 0.09, 0.075), c1, 0.01, "satin"); bx(t, (0, 0, 0), (0.016, 0.093, 0.078), c2, 0.004, "satin")
        t.bow((0, 0.115, 0), 0.075, c2, None, rot(rx=-25), tails=0, knot=GOLD)
        turn(t, k, rot(rz=r), (x, y, z))
    return t.build()


# ================================================================ toys
def toy_car():
    t = Toy("toyCar")
    body = lambda p: smin(box((0, 0.062, 0), (0.115, 0.03, 0.055), 0.025)(p), box((-0.012, 0.105, 0), (0.06, 0.03, 0.045), 0.025)(p), 0.02)
    t.shape(body, "#e8384a", vox=0.008, mat="gloss", adapt=0.0, near=((0, 0.08, 0), 0.15), paint=[("#bfe6ff", lambda p: step(0.094, 0.100, p[:, 1]) * step(0.128, 0.122, p[:, 1]) * (np.abs(p[:, 0] + 0.012) < 0.05))])
    for x in (-0.066, 0.07):
        for s in S2:
            k = len(t.pieces)
            lathe(t, [(0, 0.0), (0.031, 0.0), (0.034, 0.008), (0.031, 0.017), (0, 0.017)], "#2b2530", seg=16, mat="skin"); lathe(t, [(0, 0.017), (0.016, 0.0175), (0.012, 0.021), (0, 0.022)], GOLD, seg=10, mat="metal")
            turn(t, k, rot(rx=90 * s), (x, 0.034, s * 0.045))
    for s in S2:
        t.ball((0.112, 0.068, s * 0.032), 0.0105, "#fff3b0", None, "glow", seg=8)
    return t.build()


STROKES = {"A": [[(-1, -1), (0, 1), (1, -1)], [(-0.55, -0.25), (0.55, -0.25)]], "B": [[(-0.7, -1), (-0.7, 1), (0.35, 0.95), (0.75, 0.5), (0.35, 0.05), (-0.7, 0)], [(0.35, 0.05), (0.85, -0.45), (0.4, -0.95), (-0.7, -1)]],
           "F": [[(0.7, 1), (-0.6, 1), (-0.6, -1)], [(-0.6, 0.05), (0.4, 0.05)]], "U": [[(-0.8, 1), (-0.8, -0.4), (-0.4, -0.95), (0.4, -0.95), (0.8, -0.4), (0.8, 1)]]}


def block(name, letter, c1, c2):
    def f():
        t = Toy(name)
        bx(t, (0, 0.08, 0), (0.08, 0.08, 0.08), c1, 0.012, "gloss")
        for R in (rot(), rot(ry=90), rot(ry=180), rot(ry=-90), rot(rx=-90)):
            c = V(0, 0.08, 0) + R @ V(0, 0, 0.0805)
            Q = [(-0.063, -0.063), (0.063, -0.063), (0.063, 0.063), (-0.063, 0.063)]
            t.tube([c + R @ V(x, y, 0) for x, y in Q], 0.0045, c2, seg=5, mat="gloss", closed=True)
            for st in STROKES[letter]:
                t.tube([c + R @ V(x * 0.034, y * 0.040, 0.001) for x, y in st], 0.0085, "#ffffff", seg=7, mat="gloss")
        return t.build()
    return f


def toy_chest():
    """an open chest for the toys: 1.0 wide, opening at y 0.46"""
    t = Toy("toyChest")
    C1, C2 = "#d79a5c", "#b87840"
    bx(t, (0, 0.05, 0), (0.48, 0.03, 0.29), C2, 0.01, "gloss")
    for z in S2:
        for i in range(3):
            bx(t, (0, 0.12 + i * 0.125, z * 0.275), (0.48, 0.058, 0.02), C1, 0.01, "gloss", low=C2)
    for s in S2:
        for i in range(3):
            bx(t, (s * 0.465, 0.12 + i * 0.125, 0), (0.02, 0.058, 0.265), C1, 0.01, "gloss", low=C2)
        for z in S2:
            bx(t, (s * 0.465, 0.245, z * 0.275), (0.035, 0.215, 0.032), WHITE, 0.01, "gloss"); t.ball((s * 0.465, 0.025, z * 0.275), 0.035, GOLD, None, "metal", seg=10)
    k = len(t.pieces)  # the lid, open, leaning back
    slab(t, [(math.cos(a) * 0.29, math.sin(a) * 0.12) for a in np.linspace(0, math.pi, 13)], 0.98, C1, R=rot(ry=90), bevel=0.01)
    for x in (-0.36, 0, 0.36):
        t.tube([(x, math.sin(a) * 0.125, math.cos(a) * 0.295) for a in np.linspace(0, math.pi, 13)], 0.014, GOLD, seg=6, mat="metal")
    turn(t, k, rot(rx=-104), (0, 0.72, -0.33))
    t.puffy("heart", (0, 0.27, 0.295), 0.095, "#ff7fb4", thick=0.25, mat="gloss"); t.jewel((0, 0.28, 0.32), 0.022, GOLDY, claws=0)
    return t.build()


def doll():
    """a princess doll for a princess, 0.42 high"""
    t = Toy("doll")
    S = Skirt([(0.20, 0.035), (0.17, 0.06), (0.10, 0.10), (0.03, 0.125)], folds=10, amp=0.009)
    S.cloth(t, "#ffb3d6", tip="#ffe0ee", nv=8)
    t.pieces = [(p, f, c, None, m, n, uv) for p, f, c, w, m, n, uv in t.pieces]
    t.lace(S.path(0.98, 0.001, 120), lambda p: p * V(1, 0, 1) * 0.6 + V(0, -1, 0), 0.02, repeat=34)
    for i in range(10):
        q, R = S.spot((i + 0.5) / 10, 0.72, 0.001)
        t.puffy("heart", q, 0.0105, RED, None, R, 0.25)
    t.ball((0, 0.225, 0), (0.038, 0.045, 0.03), "#ff8fc0", None, "satin", seg=16)
    t.ball((0, 0.325, 0), (0.063, 0.063, 0.06), "#ffd9c2", None, "skin", seg=26)
    t.tube([(0, 0.25, 0), (0, 0.29, 0)], 0.016, "#ffd9c2", seg=10)
    for s in S2:
        t.tube([(s * 0.036, 0.245, 0), (s * 0.07, 0.215, 0.012), (s * 0.095, 0.185, 0.03)], 0.0125, "#ffd9c2", seg=9)
        t.ball((s * 0.04, 0.247, 0), 0.02, "#ffb3d6", None, "satin", seg=12)
        t.ball((s * 0.022, 0.328, 0.057), (0.0068, 0.009, 0.004), "#2b1a24", None, "gloss", seg=10); t.ball((s * 0.022 - 0.002, 0.331, 0.0605), 0.002, "#ffffff", None, "glow", seg=5)
        t.ball((s * 0.036, 0.308, 0.049), (0.0105, 0.007, 0.003), "#ffa0ac", None, "skin", seg=8, R=rot(ry=s * 35))
        t.tube([(s * 0.03, -0.0, 0.0), (s * 0.03, 0.06, 0)], 0.014, "#ffd9c2", seg=8); t.ball((s * 0.03, 0.004, 0.01), (0.017, 0.012, 0.025), RED, None, "gloss", seg=10)
        for j in range(4):
            t.lock([(0, 0.388, -0.005), (s * 0.045, 0.375, 0.02 - 0.018 * j), (s * (0.066 + 0.003 * j), 0.325, 0.012 - 0.018 * j), (s * 0.068, 0.27, -0.0 - 0.014 * j), (s * 0.06, 0.225, 0.004 - 0.014 * j)], 0.0175, "#f0c24f", out=lambda q: q - V(0, 0.32, 0), tip="#ffe08a", shine="#fff3c0", thick=0.5)
        t.bow((s * 0.064, 0.355, 0.012), 0.024, RED, None, rot(ry=s * 40), tails=0.6)
    for j in range(7):
        x = (j - 3) / 3
        t.lock([(0, 0.39, 0.0), (x * 0.04, 0.38, -0.045), (x * 0.058, 0.32, -0.06), (x * 0.055, 0.24, -0.05)], 0.018, "#e8b43f", out=lambda q: q - V(0, 0.32, 0), tip="#ffe08a", thick=0.5)
    t.tube([(x, 0.313 + 9 * x * x, 0.0595 - 6 * x * x) for x in np.linspace(-0.013, 0.013, 7)], 0.0018, "#d6455f", seg=5)
    k = len(t.pieces)
    R_.little_crown(t, (0, 0.382, 0), 0.034, 0.034, n=6)
    return t.build()


def wheel_(t, c, r, color, w=0.014):
    for s in S2:
        k = len(t.pieces)
        lathe(t, [(0, 0), (r * 0.8, 0), (r * 0.8, w), (r, w), (r, w * 1.7), (r * 0.7, w * 1.7), (r * 0.62, w * 1.3), (0.2 * r, w * 1.3), (0.2 * r, w * 2), (0, w * 2)], [color] * 5 + [GOLD, color, color, GOLD, GOLD], seg=18, mat="gloss", sharp=False)
        turn(t, k, rot(rx=90 * s), (c[0], c[1], s * c[2]))


def train_engine():
    """drives towards +x, 0.34 long, stands on y = 0"""
    t = Toy("trainEngine")
    bx(t, (0, 0.062, 0), (0.17, 0.016, 0.058), "#2f4fa8", 0.007, "gloss")
    k = len(t.pieces)
    lathe(t, [(0, 0), (0.05, 0), (0.052, 0.01), (0.052, 0.17), (0.046, 0.19), (0.02, 0.2), (0, 0.2)], RED, seg=22, mat="gloss")
    for y in (0.02, 0.09, 0.16):
        t.tube(ring_path(0.0535, 0.0535, 22, (0, y, 0), "zx"), 0.0045, GOLD, seg=5, mat="metal", closed=True)
    turn(t, k, rot(rz=-90), (-0.035, 0.127, 0))
    bx(t, (-0.10, 0.145, 0), (0.062, 0.075, 0.056), "#3f8ce8", 0.01, "gloss"); bx(t, (-0.10, 0.228, 0), (0.077, 0.012, 0.07), RED, 0.008, "gloss")
    for s in S2:
        bx(t, (-0.10, 0.17, s * 0.0565), (0.032, 0.028, 0.002), "#fff3b8", 0.001, "glow")
    lathe(t, [(0.017, 0), (0.015, 0.04), (0.028, 0.07), (0.03, 0.078), (0.018, 0.078), (0.014, 0.06)], ["#2b2530", "#2b2530", GOLD, GOLD, "#2b2530", "#2b2530"], (0.115, 0.17, 0), 14, "gloss")
    lathe(t, [(0.02, 0), (0.022, 0.018), (0.01, 0.034), (0, 0.036)], GOLD, (0.045, 0.176, 0), 12, "metal")
    t.ball((0.168, 0.127, 0), (0.012, 0.025, 0.025), "#fff0a0", None, "glow", seg=12); t.puffy("star", (0.17, 0.09, 0), 0.02, GOLD, None, rot(ry=90), 0.3, "metal")
    wheel_(t, (-0.105, 0.042, 0.052), 0.042, RED); wheel_(t, (-0.005, 0.036, 0.052), 0.036, RED); wheel_(t, (0.09, 0.036, 0.052), 0.036, RED)
    slab(t, [(0, 0.0), (0.05, 0.0), (0, 0.045)], 0.10, GOLD, (0.168, 0.012, 0), mat="metal", bevel=0.004)
    return t.build()


def train_wagon(name, c, load):
    def f():
        t = Toy(name)
        bx(t, (0, 0.06, 0), (0.11, 0.013, 0.054), "#2f4fa8", 0.006, "gloss")
        for s in S2:
            bx(t, (0, 0.105, s * 0.052), (0.108, 0.034, 0.007), c, 0.005, "gloss"); bx(t, (s * 0.102, 0.105, 0), (0.007, 0.034, 0.05), c, 0.005, "gloss")
            t.puffy("heart" if load == "gifts" else "star", (0, 0.105, s * 0.06), 0.022, GOLDY, None, rot(ry=0 if s > 0 else 180), 0.25, "gloss")
        t.tube([(0.11, 0.055, 0), (0.15, 0.055, 0)], 0.006, GOLD, seg=6, mat="metal")
        wheel_(t, (-0.06, 0.034, 0.048), 0.034, GOLDY); wheel_(t, (0.06, 0.034, 0.048), 0.034, GOLDY)
        if load == "gifts":
            for x, c1, c2, h in ((-0.045, "#ff7fb4", "#ffffff", 0.05), (0.04, "#4fb36a", GOLDY, 0.038)):
                bx(t, (x, 0.09 + h, 0), (0.036, h, 0.036), c1, 0.006, "satin"); bx(t, (x, 0.09 + h, 0), (0.008, h + 0.002, 0.038), c2, 0.002, "satin")
                t.bow((x, 0.105 + 2 * h, 0), 0.032, c2, None, rot(rx=-25), tails=0, knot=GOLD)
        else:
            for i, (x, z) in enumerate(((-0.06, 0.018), (-0.02, -0.018), (0.02, 0.02), (0.06, -0.012), (0, 0.0))):
                t.ball((x, 0.135 + 0.025 * (i == 4), z), 0.028, (RED, "#3f8ce8", "#4fb36a", "#ff8a2a", "#b06cff")[i], None, "gloss", seg=14)
        return t.build()
    return f


TRACK = (1.0, 0.55)  # half axes of the oval, in its middle


def train_track():
    t = Toy("trainTrack")
    a = np.arange(120) / 120 * TAU
    for d in (-0.05, 0.05):
        t.tube(np.stack([np.cos(a) * (TRACK[0] + d), 0 * a + 0.018, np.sin(a) * (TRACK[1] + d)], 1), 0.0075, "#c9ced8", seg=6, mat="metal", closed=True)
    for i in range(44):
        b = i / 44 * TAU
        c = V(math.cos(b) * TRACK[0], 0.007, math.sin(b) * TRACK[1])
        n = unit(V(math.cos(b) / TRACK[0], 0, math.sin(b) / TRACK[1]))
        bx(t, c, (0.078, 0.007, 0.018), WOOD, 0.003, "skin", rot(ry=-math.degrees(math.atan2(n[2], n[0]))))
    return t.build()


# ================================================================ kitchen and dinner
def stove():
    t = Toy("stove")
    W = "#fff3f0"
    bx(t, (0, 0.47, 0), (0.5, 0.45, 0.34), W, 0.03, "gloss"); bx(t, (0, 0.93, 0), (0.53, 0.025, 0.37), "#8d6a86", 0.012, "gloss")
    bx(t, (0, 0.03, 0.02), (0.46, 0.03, 0.3), "#8d6a86", 0.01, "gloss")
    bx(t, (0, 0.42, 0.345), (0.40, 0.27, 0.012), "#ff9cc6", 0.02, "gloss"); bx(t, (0, 0.40, 0.358), (0.31, 0.175, 0.006), "#5a2f24", 0.01, "gloss")
    t.grid(lambda u, v: np.stack([(u - 0.5) * 0.58, 0.40 + (v - 0.5) * 0.31, 0 * u + 0.366], 1), 8, 6, lambda u, v, p: mix("#ff8a2a", "#ffd36a", np.exp(-((u - 0.5) ** 2 + (v - 0.45) ** 2) * 6)), None, "glow", centre=(0, 0.4, 0))
    bx(t, (0, 0.345, 0.372), (0.28, 0.008, 0.004), "#6a4a3a", 0.002)
    for i in range(4):
        ginger(t, ("star", "heart", "man", "star")[i], (-0.19 + 0.127 * i, 0.405, 0.376), 0.05)
    t.tube([(-0.28, 0.635, 0.36), (-0.28, 0.645, 0.405), (0.28, 0.645, 0.405), (0.28, 0.635, 0.36)], 0.014, GOLD, seg=8, mat="metal")
    for i in range(4):
        k = len(t.pieces)
        lathe(t, [(0.034, 0), (0.034, 0.02), (0.026, 0.028), (0, 0.028)], RED, seg=16, mat="gloss"); bx(t, (0, 0.031, 0.012), (0.004, 0.004, 0.014), WHITE, 0.002)
        turn(t, k, rot(rx=90), (-0.3 + 0.2 * i, 0.80, 0.34))
    bx(t, (0, 1.02, -0.33), (0.5, 0.09, 0.02), W, 0.02, "gloss"); t.puffy("heart", (0, 1.03, -0.305), 0.05, "#ff7fb4", thick=0.3, mat="gloss")
    for x, z in ((-0.24, -0.12), (0.24, -0.12), (-0.24, 0.15), (0.24, 0.15)):
        t.tube(ring_path(0.09, 0.09, 24, (x, 0.96, z), "zx"), 0.011, "#4a3a48", seg=6, mat="skin", closed=True)
    # a pot
    lathe(t, [(0, 0), (0.115, 0), (0.125, 0.02), (0.125, 0.13), (0.135, 0.14), (0.125, 0.145), (0.1, 0.165), (0.03, 0.185), None, (0.0, 0.185)][:8] + [(0, 0.187)], "#3f8ce8", (0.24, 0.965, -0.10), 22, "gloss")
    t.ball((0.24, 1.165, -0.10), 0.021, GOLD, None, "metal", seg=10)
    for s in S2:
        t.tube(spline([(0.24 + s * 0.125, 1.07, -0.10), (0.24 + s * 0.17, 1.08, -0.10), (0.24 + s * 0.17, 1.05, -0.10), (0.24 + s * 0.125, 1.04, -0.10)], 10), 0.009, GOLD, seg=6, mat="metal")
    return t.build()


def shelf():
    """a kitchen shelf on the wall (its back at z = 0): jars, plates, spice drawers"""
    t = Toy("shelfKitchen")
    for y in (0.0, 0.46):
        bx(t, (0, y, 0.12), (0.78, 0.022, 0.12), "#e0a868", 0.01, "gloss")
        t.lace(np.stack([np.linspace(-0.77, 0.77, 60), np.full(60, y - 0.018), np.full(60, 0.243)], 1), lambda p: np.tile(V(0, -1, 0), (len(p), 1)), 0.065, "#ffffff", closed=False)
    for s in S2:
        slab(t, [(0, -0.12), (0.22, 0.0), (0.22, 0.52), (0.1, 0.6), (0, 0.6)], 0.03, "#c98a4a", (s * 0.77, 0, 0), rot(ry=-90), bevel=0.006)
    for i, (x, c, h) in enumerate(((-0.6, "#ff9cc6", 0.2), (-0.38, GOLDY, 0.24), (-0.17, "#8fdca0", 0.18), (0.05, "#9ed0ff", 0.22), (0.27, "#cdb0ff", 0.19))):
        lathe(t, [(0, 0.022), (0.07, 0.022), (0.078, 0.05), (0.078, h), (0.055, h + 0.03), (0.055, h + 0.04)], c, (x, 0, 0.13), 18, "gloss"); lathe(t, [(0.064, h + 0.035), (0.066, h + 0.06), (0.02, h + 0.075), (0, h + 0.076)], GOLD, (x, 0, 0.13), 16, "metal")
        t.puffy(("heart", "star", "flower")[i % 3], (x, 0.12, 0.208), 0.033, "#ffffff", thick=0.2, mat="gloss")
    lathe(t, [(0, 0.022), (0.05, 0.022), (0.10, 0.10), (0.115, 0.18), (0.105, 0.18), (0.09, 0.10), (0, 0.05)], "#ffffff", (0.56, 0, 0.13), 24, "gloss")
    for i, x in enumerate((-0.52, -0.18, 0.16, 0.5)):  # plates standing
        k = len(t.pieces)
        lathe(t, [(0, 0.0), (0.09, 0.004), (0.13, 0.022), (0.132, 0.028), (0.09, 0.012), (0, 0.009)], [WHITE, WHITE, ("#ff9cc6", "#9ed0ff")[i % 2], GOLD, WHITE, WHITE], seg=26, mat="gloss")
        t.puffy("flower", (0, 0.011, 0), 0.045, ("#ff7fb4", "#3f8ce8")[i % 2], None, rot(rx=-90), 0.12, "gloss")
        turn(t, k, rot(rx=80), (x, 0.62, 0.05))
    return t.build()


def table_baking():
    """a wooden table, 2.3 x 0.85, top at y 0.70, with dough, cutters, a rolling pin, flour and a tray of biscuits"""
    t = Toy("tableBaking")
    for i in range(5):
        bx(t, (0, 0.675, -0.34 + i * 0.17), (1.15, 0.026, 0.083), ("#dca468", "#d39a5c")[i % 2], 0.008, "satin")
    bx(t, (0, 0.60, 0.36), (1.06, 0.05, 0.02), "#c4874a", 0.01, "gloss"); bx(t, (0, 0.60, -0.36), (1.06, 0.05, 0.02), "#c4874a", 0.01, "gloss")
    for s in S2:
        for z in S2:
            lathe(t, [(0.05, 0), (0.055, 0.03), (0.035, 0.07), (0.05, 0.16), (0.036, 0.3), (0.055, 0.42), (0.04, 0.5), (0.06, 0.55), (0.06, 0.65)], "#c4874a", (s * 1.03, 0, z * 0.34), 14, "gloss", smooth=24)
        t.puffy("heart", (s * 0.55, 0.60, 0.382), 0.034, "#ff7fb4", thick=0.25, mat="gloss")
    T0 = 0.702
    fl = lambda u, v: np.stack([-0.05 + np.cos(u * TAU) * 0.47 * v * (1 + 0.05 * np.sin(u * TAU * 5)), T0 + 0.014 * np.sqrt(np.clip(1 - v ** 8, 0, 1)), 0.05 + np.sin(u * TAU) * 0.25 * v * (1 + 0.05 * np.cos(u * TAU * 4))], 1)
    t.grid(fl, 60, 8, lambda u, v, p: mix(DOUGH, "#e8b878", 0.5 + 0.5 * np.sin(p[:, 0] * 30) * np.sin(p[:, 2] * 33)), None, "skin", closed=True, centre=(0, 0.3, 0))
    F_R = rot(rx=-90)
    for kind, x, z in (("star", -0.33, 0.06), ("heart", -0.14, 0.13), ("man", 0.04, 0.02), ("star", 0.22, 0.12), ("heart", -0.2, -0.07)):  # biscuits cut out
        t.puffy(MAN if kind == "man" else kind, (x, T0 + 0.012, z), 0.062, "#e6b06c", None, F_R, 0.13, "skin", tip="#a9703a")
    for kind, x, z, c in (("star", 0.36, -0.02, "#c9ced8"), ("heart", -0.45, 0.2, "#ff9cc6")):  # cutters
        A = outline(kind) * 0.062
        P = spline([(x + q[0], T0 + 0.022, z - q[1]) for q in A], 60, True)
        t.ruffle(P, lambda p: np.tile(V(0, 1, 0), (len(p), 1)), 0.035, c, waves=2, amp=0.0, mat="metal", per=30, nv=1); t.tube(P + V(0, 0.035, 0), 0.005, c, seg=6, mat="metal", closed=True)
    k = len(t.pieces)  # rolling pin
    lathe(t, [(0, -0.31), (0.018, -0.31), (0.022, -0.26), (0.013, -0.20), (0.04, -0.185), (0.042, 0), (0.04, 0.185), (0.013, 0.20), (0.022, 0.26), (0.018, 0.31), (0, 0.31)], "#e8bd84", seg=18, mat="gloss")
    turn(t, k, rot(rz=90) @ rot(ry=0), (0.02, T0 + 0.055, -0.22))
    lathe(t, [(0, 0), (0.07, 0), (0.14, 0.09), (0.15, 0.13), (0.138, 0.13), (0.125, 0.09), (0, 0.075)], ["#9ed0ff"] * 4 + ["#fffdf8"] * 3, (-0.86, T0, 0.02), 26, "gloss"); t.ball((-0.86, T0 + 0.085, 0.02), (0.118, 0.05, 0.118), "#fffdf8", None, "velvet", seg=20)
    bx(t, (0.82, T0 + 0.008, 0.04), (0.27, 0.008, 0.21), "#8d8794", 0.005, "metal"); t.tube([(0.82 + x * 0.27, T0 + 0.02, 0.04 + z * 0.21) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 0.008, "#a9a3b0", seg=6, mat="metal", closed=True)
    for i, (x, z) in enumerate((x, z) for z in (-0.06, 0.12) for x in (0.65, 0.82, 0.99)):
        ginger(t, ("man", "heart", "star")[i % 3], (x, T0 + 0.028, z), 0.072, F_R)
    rnd = np.random.default_rng(2)
    for i in range(26):
        t.ball((rnd.uniform(-0.6, 0.55), T0 + 0.001, rnd.uniform(-0.3, 0.34)), (rnd.uniform(0.006, 0.02), 0.0025, rnd.uniform(0.006, 0.016)), "#fffaf0", None, "skin", seg=7)
    return t.build()


def feast():
    """the Christmas dish: a roast with potatoes and sauerkraut on a golden-edged platter, 0.62 wide"""
    t = Toy("feast")
    lathe(t, [(0, 0), (0.2, 0), (0.29, 0.022), (0.315, 0.036), (0.29, 0.032), (0.2, 0.012), (0, 0.01)], [WHITE, WHITE, WHITE, GOLD, WHITE, WHITE, WHITE], seg=40, mat="gloss", sq=(1, 0.66))
    f = lambda p: smin(ell((0, 0.075, -0.01), (0.135, 0.07, 0.085))(p), ell((0.09, 0.07, -0.01), (0.07, 0.055, 0.065))(p), 0.05)
    t.shape(f, "#a85a2a", vox=0.011, mat="gloss", adapt=0.0, near=((0.02, 0.08, 0), 0.22), paint=[("#d98a45", lambda p: 0.7 * step(0.08, 0.15, p[:, 1])), ("#7a3a18", lambda p: 0.6 * (np.sin(p[:, 0] * 80) > 0.8) * step(0.08, 0.1, p[:, 1]))])
    rnd = np.random.default_rng(3)
    for i in range(15):
        a = i / 15 * TAU
        q = V(math.cos(a) * 0.225, 0.04, math.sin(a) * 0.145)
        if -0.05 < q[0] < 0.2 and q[2] < -0.1:
            continue
        t.ball(q, (0.036, 0.028, 0.029), ("#f2cf7a", "#e8bd60")[i % 2], None, "satin", R=rot(ry=rnd.uniform(0, 180)), seg=12)
        t.ball(q + V(0, 0.028, 0), (0.005, 0.002, 0.003), "#4fa04a", None, "skin", seg=5)
    for i in range(3):
        t.ball((-0.13 + 0.05 * i, 0.13 + 0.012 * (i == 1), 0.03), 0.013, RED, None, "gloss", seg=8)
    needles(t, [(-0.12, 0.12, 0.05), (0.02, 0.15, 0.06)], 0.02, 40, 2, size=0.05)
    return t.build()


def plate_feast():
    t = Toy("plateFeast")
    R_.plate(t, 0.15, "#e0344a")
    t.ball((-0.04, 0.034, 0.012), (0.046, 0.032, 0.036), "#f2cf7a", None, "satin", seg=16); t.ball((-0.005, 0.03, -0.045), (0.04, 0.028, 0.03), "#e8bd60", None, "satin", seg=14)
    t.ball((0.055, 0.026, 0.02), (0.048, 0.017, 0.034), "#a85a2a", None, "gloss", R=rot(ry=20), seg=14)
    for i in range(6):
        t.ball((0.03 + 0.018 * (i % 3), 0.024, -0.05 + 0.018 * (i // 3)), 0.0105, "#d1263c", None, "gloss", seg=8)
    return t.build()


ADVENT = [(math.cos(a) * 0.15, 0.25 - 0.0 * i, math.sin(a) * 0.15) for i, a in enumerate(np.radians([45, 135, 225, 315]))]


def advent():
    """four candles in a ring of spruce"""
    t = Toy("adventWreath")
    a = np.linspace(0, TAU, 33)
    P = np.stack([np.cos(a) * 0.15, 0 * a + 0.045, np.sin(a) * 0.15], 1)
    t.tube(P[:-1], 0.042, SPRUCE, seg=8, mat="velvet", closed=True)
    for i in range(8):
        needles(t, P[i * 4:i * 4 + 5], 0.06, 34, i, size=0.085)
    for x, y, z in ADVENT:
        candle(t, (x, 0.07, z), y - 0.084, 0.024, "#e0344a")
        lathe(t, [(0.036, 0.062), (0.04, 0.075), (0.028, 0.085)], GOLD, (x, 0, z), 14, "metal")
    for i in range(4):
        b = i * math.pi / 2
        t.ball((math.cos(b) * 0.165, 0.09, math.sin(b) * 0.165), 0.026, GOLDY, None, "gloss", seg=12)
        t.bow((math.cos(b + 0.4) * 0.2, 0.07, math.sin(b + 0.4) * 0.2), 0.04, RED, None, face_to(V(math.cos(b + 0.4), 0.3, math.sin(b + 0.4))), tails=0.8, knot=GOLD)
    return t.build()


def door_frame():
    """front door seen from inside; opening 1.5 x 2.75, back at z = 0"""
    t = Toy("doorFrame")
    A = [(-0.75, 0), (-0.75, 2.2)] + [(0.75 * -math.cos(a), 2.2 + 0.55 * math.sin(a)) for a in np.linspace(0, math.pi, 15)[1:-1]] + [(0.75, 2.2), (0.75, 0)]
    P = V(*[(x, y, 0.03) for x, y in A])
    R_.mould(t, P[::-1], [(0, 0), (0, 0.09), (0.05, 0.11), (0.11, 0.1), (0.15, 0.06), (0.17, 0)], ["#fffafc", "#fffafc", GOLD, "#fffafc", "#fffafc", "#fffafc"], (0, 0, 1))
    bx(t, (0, 0.02, 0.1), (0.8, 0.02, 0.12), "#c98a4a", 0.008, "gloss")
    t.puffy("heart", (0, 2.93, 0.08), 0.09, "#ff7fb4", thick=0.35, mat="gloss"); t.jewel((0, 2.94, 0.11), 0.024, GOLDY, claws=0)
    return t.build()


def door_leaf():
    """hinge on the y axis, the leaf towards +x, 1.5 wide"""
    t = Toy("doorLeaf")
    A = [(0, 0.02), (1.48, 0.02), (1.48, 2.2)] + [(0.74 + 0.74 * math.cos(a), 2.2 + 0.53 * math.sin(a)) for a in np.linspace(0, math.pi, 15)[1:-1]] + [(0, 2.2)]
    slab(t, A, 0.07, "#a8643a", mat="gloss", bevel=0.012, mid=(0.74, 1.2))
    for z in S2:
        for y0, h in ((0.2, 0.75), (1.1, 1.0)):
            for x0 in (0.16, 0.8):
                Q = V(*[(x, y, z * 0.036) for x, y in ((x0, y0), (x0 + 0.52, y0), (x0 + 0.52, y0 + h), (x0, y0 + h))])
                t.tube(Q, 0.018, "#c98550", seg=6, mat="gloss", closed=True)
        t.ball((1.34, 1.08, z * 0.07), 0.042, GOLD, None, "metal", seg=14); t.ball((1.34, 1.08, z * 0.04), (0.055, 0.075, 0.01), GOLD, None, "metal", seg=14)
    for y in (0.5, 1.3, 2.1):
        t.tube([(0.0, y - 0.08, 0), (0.0, y + 0.08, 0)], 0.03, GOLD, seg=10, mat="metal")
    return t.build()


def mug(name, c, c2):
    def f():
        t = Toy(name)
        lathe(t, [(0, 0), (0.05, 0), (0.055, 0.01), (0.06, 0.12), (0.064, 0.125), (0.056, 0.125), (0.052, 0.105), (0, 0.102)], [c, c, c, c, GOLD, c, "#6a3a20", "#7a4526"], seg=26, mat="gloss")
        t.tube(spline([(0.057, 0.10, 0), (0.098, 0.095, 0), (0.10, 0.045, 0), (0.056, 0.028, 0)], 14), 0.0095, c2, seg=8, mat="gloss")
        t.puffy("heart", (0, 0.06, 0.057), 0.026, c2, thick=0.25, mat="gloss")
        for i, (x, z, k) in enumerate(((-0.02, 0.012, "#ffffff"), (0.022, 0.0, "#ffd3e4"), (0, -0.026, "#ffffff"), (0.006, 0.03, "#ffd3e4"))):
            t.shape(box((x, 0.115, z), (0.0125, 0.0105, 0.0125), 0.007, rot(ry=i * 35)), k, vox=0.005, mat="velvet", near=((x, 0.115, z), 0.03))
        return t.build()
    return f


def coat_rack():
    """hooks on the wall with a shelf above, 2.6 wide; back at z = 0, hooks at y 0"""
    t = Toy("coatRack")
    bx(t, (0, 0, 0.02), (1.3, 0.075, 0.02), "#e0a868", 0.012, "gloss"); bx(t, (0, 0.22, 0.14), (1.36, 0.02, 0.15), "#e0a868", 0.01, "gloss")
    for s in S2:
        slab(t, [(0, 0), (0.24, 0.2), (0, 0.2)], 0.03, "#c98a4a", (s * 1.2, 0, 0.02), rot(ry=-90), bevel=0.005)
    for i in range(7):
        x = -1.08 + 0.36 * i
        t.tube(spline([(x, 0.0, 0.04), (x, -0.01, 0.10), (x, 0.03, 0.13), (x, 0.055, 0.125)], 10), 0.011, GOLD, seg=8, mat="metal"); t.ball((x, 0.06, 0.125), 0.02, GOLD, None, "metal", seg=10)
        t.puffy(("heart", "star", "flower")[i % 3], (x + 0.18 if i < 6 else x - 0.0, 0.0, 0.042), 0.03, ("#ff7fb4", GOLDY, "#8fdca0")[i % 3], thick=0.25, mat="gloss") if i < 6 else None
    for i, (x, c, c2) in enumerate(((-0.72, "#ff9cc6", "#ffffff"), (0.36, "#9ed0ff", GOLDY))):  # scarves waiting
        for j in S2:
            P = [(x + j * 0.02, 0.02, 0.12), (x + j * 0.045, -0.2, 0.10), (x + j * 0.05, -0.5 - 0.06 * j, 0.09)]
            t.grid(lambda u, v, P=np.array(spline(P, 20)): along(P, u) + V(1, 0, 0) * ((v - 0.5) * 0.08)[:, None] + V(0, 0, 1) * (0.012 * np.cos((v - 0.5) * 9))[:, None], 24, 6, lambda u, v, p, c=c, c2=c2: np.where((np.floor(u * 11) % 4 == 3)[:, None], hexc(c2), hexc(c)), None, "satin", centre=lambda p: p - V(0, 0, 1))
    k = len(t.pieces)
    R_.hatbox(t, (-0.95, 0.24, 0.14), 0.13, 0.16, "#ffd9ec", "#ff9cc6", "#b06cff"); R_.hatbox(t, (0.85, 0.24, 0.14), 0.15, 0.13, "#dff0ff", "#9ed0ff", RED)
    lathe(t, [(0, 0), (0.09, 0), (0.12, 0.05), (0.125, 0.12), (0.11, 0.12), (0, 0.05)], "#d9a05c", (0.1, 0.24, 0.14), 20, "satin")
    for i, c in enumerate((RED, "#3f8ce8", "#4fb36a")):
        fluff(t, (0.05 + 0.055 * i, 0.375, 0.14 + 0.02 * (i % 2)), 0.05, c)
    return t.build()


# ================================================================ outdoors
def lantern():
    t = Toy("lantern")
    lathe(t, [(0, 0), (0.075, 0), (0.08, 0.02), (0.06, 0.03)], GOLD, seg=6, mat="metal"); lathe(t, [(0.05, 0.03), (0.058, 0.06), (0.058, 0.15), (0.05, 0.17)], ["#ffb43f", "#ffe07a", "#fff3b8", "#ffe07a"], seg=6, mat="glow")
    for i in range(6):
        a = i / 6 * TAU
        t.tube([(math.sin(a) * 0.062, 0.03, math.cos(a) * 0.062), (math.sin(a) * 0.062, 0.175, math.cos(a) * 0.062)], 0.0055, GOLD, seg=5, mat="metal")
    lathe(t, [(0.08, 0.17), (0.07, 0.185), (0.03, 0.225), (0.012, 0.235), (0, 0.25)], RED, seg=6, mat="gloss")
    t.tube(spline([(-0.045, 0.21, 0), (-0.04, 0.29, 0), (0, 0.315, 0), (0.04, 0.29, 0), (0.045, 0.21, 0)], 16), 0.0055, GOLD, seg=6, mat="metal")
    return t.build()


def ladder():
    """leans by itself: feet at z 0.35, top at (y 1.5, z 0)"""
    t = Toy("ladder")
    a, b = V(0, 0, 0.42), V(0, 1.62, 0.0)
    for s in S2:
        t.tube([a + V(s * 0.17, 0, 0), b + V(s * 0.14, 0, 0)], 0.021, WOOD, seg=8, mat="gloss")
    for k in np.linspace(0.08, 0.94, 8):
        q = a + (b - a) * k
        t.tube([q + V(-0.175 + 0.03 * k, 0, 0), q + V(0.175 - 0.03 * k, 0, 0)], 0.0145, "#d9a05c", seg=8, mat="gloss")
    return t.build()


OUTWIN = dict(x=0.0, y0=1.25, w=0.95, h=1.35)


def wall_outside():
    """the castle wall from outside, front at z = 0, a real window hole with a lit room behind: x -0.95..0.95, y 1.25..2.6"""
    t = Toy("wallOutside")
    W, y0, h = OUTWIN["w"], OUTWIN["y0"], OUTWIN["h"]
    c1, c2 = "#f0a6cc", "#e892be"
    rnd = np.random.default_rng(1)
    bh = 0.27
    for r in range(17):
        y = r * bh + bh / 2
        x = -4.6 - (r % 2) * 0.3
        while x < 4.6:
            L = 0.6
            a, b = x, x + L
            x += L
            if y0 - 0.02 < y < y0 + h + 0.02:
                if a < W and b > -W:
                    parts = [(a, -W)] if a < -W else []
                    parts += [(W, b)] if b > W else []
                    for p, q in parts:
                        if q - p > 0.05:
                            bx(t, ((p + q) / 2, y, -0.1), ((q - p) / 2 - 0.012, bh / 2 - 0.012, 0.1), dark2(c1, c2, rnd.uniform(0, 1)), 0.025, "skin")
                    continue
            bx(t, ((a + b) / 2, y, -0.1 + rnd.uniform(-0.012, 0.012)), (L / 2 - 0.012, bh / 2 - 0.012, 0.1), dark2(c1, c2, rnd.uniform(0, 1)), 0.025, "skin")
    for x0, x1, a, b in ((-4.8, -W, 0, 4.6), (W, 4.8, 0, 4.6), (-W, W, 0, y0), (-W, W, y0 + h, 4.6)):  # mortar
        t.grid(lambda u, v, x0=x0, x1=x1, a=a, b=b: np.stack([x0 + (x1 - x0) * u, a + (b - a) * v, 0 * u - 0.06], 1), 1, 1, "#c97aa6", None, "skin", centre=(0, 1, -3))
    P = V((-W, y0, 0), (W, y0, 0), (W, y0 + h, 0), (-W, y0 + h, 0))
    R_.mould(t, P, [(0.16, 0), (0.15, 0.06), (0.05, 0.075), (0.03, 0.05), (0, 0.05), (0, -0.2)], [WHITE, WHITE, WHITE, GOLD, WHITE, WHITE], (0, 0, 1), True)
    bx(t, (0, y0 - 0.06, 0.1), (W + 0.25, 0.05, 0.16), WHITE, 0.02, "gloss")
    bx(t, (0, y0 + h * 0.62, -0.12), (W, 0.022, 0.022), WHITE, 0.008); bx(t, (0, y0 + h * 0.81, -0.12), (0.022, h * 0.19, 0.022), WHITE, 0.008)
    f = lambda p: smax(ell((0, y0 - 0.02, 0.1), (W + 0.27, 0.10, 0.17))(p), y0 - 0.012 - p[:, 1], 0.02)  # snow on the sill
    t.shape(f, SNOW, vox=0.035, mat="velvet", adapt=0.0, lo=(-1.3, 1.15, -0.1), hi=(1.3, 1.4, 0.32))
    for i in range(13):  # icicles
        x = -1.08 + i * 0.18
        L = 0.09 + 0.09 * abs(math.sin(i * 2.3))
        t.tube([(x, y0 - 0.1, 0.24), (x, y0 - 0.1 - L, 0.24)], 0.02, "#dff2ff", seg=7, r1=0.002, mat="gloss")
    t.grid(lambda u, v: np.stack([(u - 0.5) * 3.4, 0.9 + v * 2.1, 0 * u - 1.35], 1), 12, 8, lambda u, v, p: mix("#ffcf7a", "#fff0b8", np.exp(-((u - 0.5) ** 2 + (v - 0.55) ** 2) * 5)), None, "glow", centre=(0, 1, -5))
    for s in S2:  # curtains
        t.grid(lambda u, v, s=s: np.stack([s * (W + 0.1 - (0.42 + 0.16 * np.cos(v * 3.0)) * u), y0 - 0.05 + v * (h + 0.15), -0.30 + 0.035 * np.cos(u * 26)], 1), 40, 8, lambda u, v, p: hexc("#d94a5e") * (0.75 + 0.25 * np.cos(u * 26))[:, None], None, "satin", centre=(0, 2, -4))
    return t.build()


def sled():
    """a red sled: seat at y 0.30, 1.15 long, front towards +z, rope ring at (0, 0.30, 0.62)"""
    t = Toy("sled")
    for s in S2:
        P = spline([(s * 0.21, 0.022, -0.56), (s * 0.21, 0.02, 0.30), (s * 0.21, 0.06, 0.50), (s * 0.20, 0.20, 0.64), (s * 0.19, 0.33, 0.60), (s * 0.19, 0.345, 0.50)], 34)
        t.tube(P, 0.02, GOLD, seg=8, mat="metal")
        for z in (-0.38, 0.0, 0.32):
            t.tube([(s * 0.21, 0.03, z), (s * 0.185, 0.27, z)], 0.018, "#c98a4a", seg=8, mat="gloss")
        t.tube([(s * 0.185, 0.27, -0.5), (s * 0.185, 0.27, 0.52)], 0.02, "#c98a4a", seg=8, mat="gloss")
    for z in (-0.38, 0.0, 0.32):
        t.tube([(-0.19, 0.265, z), (0.19, 0.265, z)], 0.016, "#c98a4a", seg=8, mat="gloss")
    for i in range(5):
        x = -0.17 + 0.085 * i
        bx(t, (x, 0.30, -0.01), (0.036, 0.013, 0.54), RED, 0.008, "gloss")
    for z in (-0.5, 0.48):
        bx(t, (0, 0.318, z), (0.21, 0.008, 0.018), GOLD, 0.004, "metal")
    t.tube([(-0.195, 0.31, 0.585), (0.195, 0.31, 0.585)], 0.017, "#c98a4a", seg=8, mat="gloss")
    t.puffy("heart", (0, 0.314, 0.05), 0.07, "#ffffff", None, rot(rx=-90), 0.08, "gloss"); t.puffy("star", (0, 0.314, -0.2), 0.05, GOLDY, None, rot(rx=-90), 0.08, "gloss"); t.puffy("star", (0, 0.314, 0.3), 0.05, GOLDY, None, rot(rx=-90), 0.08, "gloss")
    return t.build()


def snowball_(t, c, r, seed=0, bump=0.02):
    f = lambda p: np.linalg.norm(p - V(*c), axis=1) - r + bump * r * (np.sin(p[:, 0] * 9 / r + seed) * np.sin(p[:, 1] * 8 / r + seed * 2) * np.sin(p[:, 2] * 9 / r))
    t.shape(f, SNOW, vox=r / 13, mat="velvet", adapt=0.0, near=(c, r * 1.12), paint=[(SNOW2, lambda p: 0.75 * step(c[1] + 0.35 * r, c[1] - r, p[:, 1]))])
    return f


def snow_big():
    t = Toy("snowBig"); snowball_(t, (0, 0.46, 0), 0.5, 1); return t.build()


def snow_mid():
    """middle at y 0; coal buttons, twig arms"""
    t = Toy("snowMid")
    f = snowball_(t, (0, 0, 0), 0.36, 2)
    for y in (0.17, 0.02, -0.13):
        q, n = onto(f, 0, y)
        t.ball(q, (0.032, 0.03, 0.02), "#2b2530", None, "gloss", R=face_to(n), seg=8)
    for s in S2:
        a = V(s * 0.33, 0.08, 0)
        t.tube(spline([a, a + V(s * 0.22, 0.10, 0.03), a + V(s * 0.45, 0.30, 0.05)], 10), 0.019, "#7a4e30", seg=7, r1=0.011)
        for d in ((0.10, 0.16, 0.02), (0.16, 0.04, 0.05), (0.02, 0.15, -0.02)):
            b = a + V(s * 0.43, 0.285, 0.05)
            t.tube([b, b + V(s * d[0], d[1], d[2])], 0.01, "#7a4e30", seg=6, r1=0.005)
    return t.build()


def snow_head():
    """middle at y 0; eyes and a smile of coal, no nose yet"""
    t = Toy("snowHead")
    f = snowball_(t, (0, 0, 0), 0.26, 3, 0.012)
    for s in S2:
        q, n = onto(f, s * 0.085, 0.065)
        t.ball(q, (0.027, 0.032, 0.018), "#2b2530", None, "gloss", R=face_to(n), seg=12); t.ball(q + n * 0.017 + V(-0.007, 0.01, 0), 0.0055, "#ffffff", None, "glow", seg=6)
        q, n = onto(f, s * 0.145, -0.035)
        t.ball(q, (0.032, 0.022, 0.004), "#ffb0c0", None, "skin", R=face_to(n), seg=10)
    for x in np.linspace(-0.11, 0.11, 7):
        q, n = onto(f, x, -0.115 + 3.6 * x * x)
        t.ball(q, 0.0135, "#2b2530", None, "gloss", seg=8)
    return t.build()


def carrot():
    """points towards +z"""
    t = Toy("carrot")
    P = [(0, 0, z) for z in np.linspace(-0.03, 0.2, 14)]
    t.tube(P, [0.034 * (1 - k) ** 0.8 * (1 + 0.06 * math.sin(k * 40)) + 0.002 for k in np.linspace(0, 1, 14)], "#ff8a2a", seg=12, mat="skin")
    return t.build()


def top_hat():
    t = Toy("topHat")
    lathe(t, [(0, 0.0), (0.24, 0.0), (0.25, 0.012), (0.235, 0.024), (0.16, 0.03), (0.15, 0.06), (0.155, 0.27), (0.145, 0.285), (0, 0.29)], "#3a3148", seg=32, mat="satin")
    lathe(t, [(0.154, 0.035), (0.158, 0.04), (0.158, 0.085), (0.154, 0.09)], RED, seg=32, mat="satin")
    t.bow((0.0, 0.062, 0.16), 0.06, RED, None, tails=0.5, knot=GOLD)
    for i in range(3):
        t.ball((0.09 + 0.02 * math.cos(i * 2), 0.075 + 0.02 * math.sin(i * 2), 0.135), 0.0125, "#e8203a", None, "gloss", seg=8)
    return t.build()


def snow_scarf():
    """Ema's scarf round the snowman's neck (his middle is at y 0)"""
    t = Toy("snowScarf")
    c1, c2 = GOLDY, "#ffffff"
    def fn(u, v):
        a, b = u * TAU, v * TAU
        r = 0.215 + 0.05 * np.cos(b) * (1 + 0.05 * np.cos(b * 8))
        return np.stack([np.sin(a) * r, 0.058 * np.sin(b) + 0.012 * np.cos(a), np.cos(a) * r], 1)
    t.grid(fn, 70, 20, lambda u, v, p: np.where((np.floor(u * 24) % 5 == 0)[:, None], hexc(c2), hexc(c1)) * (0.86 + 0.14 * np.cos(v * TAU * 8))[:, None], None, "velvet", closed=True, centre=lambda p: unit(p * V(1, 0, 1)) * 0.215)
    for j, (x, L) in enumerate(((0.10, 0.42), (0.18, 0.30))):
        P = np.array(spline([(x, -0.02, 0.24), (x + 0.02, -0.14, 0.32), (x + 0.03, -L, 0.375)], 16))
        t.grid(lambda u, v, P=P: along(P, u) + V(1, 0, -0.2) * ((v - 0.5) * 0.10)[:, None] + V(0, 0, 1) * (0.008 * np.cos(v * TAU * 3))[:, None], 24, 12, lambda u, v, p: np.where((np.floor(u * 10) % 4 == 3)[:, None], hexc(c2), hexc(c1)), None, "satin", centre=lambda p: p - V(0, 0, 1))
        for i in range(6):
            q = P[-1] + V((i / 5 - 0.5) * 0.09, 0, -(i / 5 - 0.5) * 0.018)
            t.tube([q, q + V(0, -0.045, 0.004)], 0.008, c2 if i % 2 else c1, seg=5, mat="velvet")
    return t.build()


def drift():
    t = Toy("drift")
    f = lambda p: smax(smin(smin(ell((0, 0, 0), (1.0, 0.34, 0.6))(p), ell((0.7, 0, 0.12), (0.62, 0.22, 0.45))(p), 0.3), ell((-0.72, 0, -0.1), (0.55, 0.24, 0.42))(p), 0.3), -0.02 - p[:, 1], 0.02)
    t.shape(f, SNOW, vox=0.075, mat="velvet", adapt=0.0, lo=(-1.5, -0.05, -0.75), hi=(1.5, 0.5, 0.75), paint=[("#d9e5f8", lambda p: step(0.26, 0.02, p[:, 1]))])
    return t.build()


def angel():
    """the print of a snow angel, lying on the snow, head towards -z, 1.6 long"""
    t = Toy("snowAngel")
    parts = [ell((0, 0, -0.62), (0.2, 1, 0.21)), ell((0, 0, -0.14), (0.2, 1, 0.34))]
    for s in S2:
        for a in np.radians(np.linspace(10, 95, 7)):
            parts.append(cap((s * 0.10, 0, -0.34), (s * (0.10 + 0.52 * math.sin(a)), 0, -0.34 + 0.52 * math.cos(a) - 0.1), 0.085))
        for a in np.radians(np.linspace(2, 34, 4)):
            parts.append(cap((s * 0.05, 0, 0.06), (s * (0.05 + 0.62 * math.sin(a)), 0, 0.06 + 0.62 * math.cos(a)), 0.095))
    def g(p):
        d = None
        q = p * V(1, 0, 1)
        for f in parts:
            d = f(q) if d is None else smin(d, f(q), 0.03)
        return d
    xs, zs = np.linspace(-0.85, 0.85, 90), np.linspace(-0.95, 0.85, 95)
    fn = lambda u, v: np.stack([(u - 0.5) * 1.8, 0 * u, (v - 0.5) * 1.9], 1)
    def full(u, v):
        p = fn(u, v)
        d = g(p)
        p[:, 1] = 0.045 * np.exp(-((d - 0.035) / 0.035) ** 2) + 0.006 - 0.05 * step(0.07, 0.13, d)
        return p
    def col(u, v, p):
        d = g(p)
        return mix(SNOW, "#9fc0e8", step(0.02, -0.05, d) * 0.85)
    t.grid(full, 80, 84, col, None, "velvet", centre=(0, -9, 0))
    return t.build()


def reindeer():
    """gallops towards +x, 1.0 high with its antlers; pivot between the feet"""
    t = Toy("reindeer")
    M, L = "#a0693f", "#e2c19a"
    s_ = Skin(M, k=0.04, vox=0.017)
    s_.add(ell((0, 0.56, 0), (0.25, 0.125, 0.11))).add(cap((0.19, 0.62, 0), (0.33, 0.83, 0), 0.075, 0.055)).add(ell((0.38, 0.87, 0), (0.09, 0.062, 0.058))).add(ell((0.45, 0.85, 0), (0.052, 0.042, 0.042)))
    for z in S2:
        s_.add(cap((0.17, 0.5, z * 0.06), (0.36, 0.36, z * 0.06), 0.04, 0.028)).add(cap((0.36, 0.36, z * 0.06), (0.30, 0.18, z * 0.06), 0.027, 0.022))
        s_.add(cap((-0.17, 0.5, z * 0.06), (-0.32, 0.36, z * 0.06), 0.05, 0.03)).add(cap((-0.32, 0.36, z * 0.06), (-0.47, 0.25, z * 0.06), 0.028, 0.022))
        s_.add(ell((0.34, 0.935, z * 0.07), (0.022, 0.05, 0.02), rot(rx=z * 50)), None, 0.01)
    s_.add(ell((-0.25, 0.62, 0), (0.05, 0.035, 0.03)))
    s_.blob(L, ell((0.02, 0.45, 0), (0.24, 0.07, 0.08)), 0.03).blob(L, ell((0.27, 0.66, 0), (0.06, 0.1, 0.08)), 0.03).blob(L, ell((-0.28, 0.61, 0), (0.05, 0.05, 0.05)), 0.02)
    t.skin(s_, (-0.55, 0.12, -0.2), (0.55, 1.05, 0.2), ao=False)
    t.ball((0.5, 0.86, 0), 0.027, "#ff3b3b", None, "gloss", seg=12)
    for z in S2:
        t.ball((0.405, 0.893, z * 0.05), 0.0125, "#2b1a14", None, "gloss", seg=10)
        P = spline([(0.33, 0.92, z * 0.035), (0.28, 1.04, z * 0.10), (0.30, 1.16, z * 0.15), (0.38, 1.24, z * 0.15)], 14)
        t.tube(P, 0.0145, "#7a4e30", seg=6, r1=0.007)
        for i, d in ((5, (0.10, 0.05, 0.02)), (8, (-0.07, 0.09, 0.03)), (10, (0.09, 0.02, 0.05))):
            t.tube([P[i], P[i] + V(d[0], d[1], z * d[2])], 0.0105, "#7a4e30", seg=6, r1=0.005)
    a = np.arange(26) / 26 * TAU
    t.tube(np.stack([0.21 + 0.03 * np.cos(a), 0.64 + 0.105 * np.cos(a), np.sin(a) * 0.09], 1), 0.0145, RED, seg=7, mat="satin", closed=True); t.ball((0.29, 0.55, 0), 0.028, GOLD, None, "metal", seg=10)
    return t.build()


def sleigh():
    """jõuluvana's sleigh, drives towards +x; seat at (0, 0.42, 0)"""
    t = Toy("sleigh")
    A = [(-0.62, 0.95), (-0.70, 0.62), (-0.55, 0.30), (-0.2, 0.22), (0.35, 0.22), (0.62, 0.34), (0.70, 0.62), (0.60, 0.72), (0.48, 0.62), (0.36, 0.50), (0.05, 0.47), (-0.22, 0.55), (-0.42, 0.85), (-0.52, 1.0)]
    B = np.array(spline(V(*[(*q, 0) for q in A]), 48, True))[:, :2]
    for z in S2:
        slab(t, B if z > 0 else B, 0.04, "#d92b3f", (0, 0, z * 0.32), bevel=0.01, mid=(0, 0.4))
        t.tube([(q[0], q[1], z * 0.345) for q in B], 0.012, GOLD, seg=6, mat="metal", closed=True)
        t.puffy("star", (-0.36, 0.45, z * 0.345), 0.085, GOLDY, None, rot(ry=0 if z > 0 else 180), 0.2, "metal")
        P = spline([(-0.75, 0.05, z * 0.27), (0.3, 0.03, z * 0.27), (0.72, 0.09, z * 0.27), (0.92, 0.30, z * 0.27), (0.82, 0.44, z * 0.27)], 24)
        t.tube(P, 0.02, GOLD, seg=8, mat="metal")
        for x in (-0.4, 0.3):
            t.tube([(x, 0.04, z * 0.27), (x, 0.25, z * 0.28)], 0.018, GOLD, seg=7, mat="metal")
    bx(t, (-0.02, 0.24, 0), (0.5, 0.02, 0.31), "#a81f33", 0.01, "satin"); bx(t, (-0.18, 0.36, 0), (0.18, 0.09, 0.30), "#a81f33", 0.03, "velvet"); bx(t, (-0.50, 0.62, 0), (0.05, 0.30, 0.31), "#a81f33", 0.03, "velvet", rot(rz=14)); bx(t, (0.58, 0.45, 0), (0.03, 0.2, 0.31), "#d92b3f", 0.02, "gloss", rot(rz=-24))
    return t.build()


PROPS = {
    "slipperFrida": soft_slipper("slipperFrida", "#ff8fc0", FUR, "bow"), "slipperUku": soft_slipper("slipperUku", "#5fa8f0", FUR, "star"),
    "candyPink": candy("candyPink", "#ff5c9a", "#ffffff"), "candyGreen": candy("candyGreen", "#3fb36a", "#fff3b0"),
    "gingerMan": one("gingerMan", ginger, "man"), "gingerHeart": one("gingerHeart", ginger, "heart"), "gingerStar": one("gingerStar", ginger, "star"),
    "potato": potato, "note": note, "windowStar": window_star, "candleBridge": candle_bridge, "garland": garland("garland", 4.45, 0.24, 6), "wreath": wreath,
    "xmasTree": xmas_tree, "treeStar": tree_star, "spruce": spruce("spruce", 3.0, 1.0, 5), "spruceTall": spruce("spruceTall", 4.2, 1.15, 7, 60, 0.19, 5),
    "giftPink": gift("giftPink", "#ff9cc6", "#ffffff", 0.36, 0.26, 0.30, "heart"), "giftBlue": gift("giftBlue", "#5fa8f0", GOLDY, 0.28, 0.32, 0.28, "star"), "giftGreen": gift("giftGreen", "#4fb36a", RED, 0.42, 0.18, 0.26, "star"), "giftRed": gift("giftRed", RED, GOLDY, 0.24, 0.22, 0.24, "flower"),
    "sack": sack, "toyCar": toy_car, "blockA": block("blockA", "A", "#ff6a8a", "#ffd0da"), "blockF": block("blockF", "F", "#5fa8f0", "#d0e8ff"), "blockU": block("blockU", "U", "#ffc43d", "#fff0b8"), "blockB": block("blockB", "B", "#5fc27a", "#d0f0d8"),
    "toyChest": toy_chest, "doll": doll, "trainEngine": train_engine, "wagonGifts": train_wagon("wagonGifts", "#ff7fb4", "gifts"), "wagonBalls": train_wagon("wagonBalls", "#4fb36a", "balls"), "trainTrack": train_track,
    "stove": stove, "shelfKitchen": shelf, "tableBaking": table_baking, "feast": feast, "plateFeast": plate_feast, "adventWreath": advent, "doorFrame": door_frame, "doorLeaf": door_leaf,
    "mugPink": mug("mugPink", "#ff9cc6", "#ffffff"), "mugBlue": mug("mugBlue", "#5fa8f0", GOLDY), "coatRack": coat_rack,
    "lantern": lantern, "ladder": ladder, "wallOutside": wall_outside, "sled": sled, "snowBig": snow_big, "snowMid": snow_mid, "snowHead": snow_head, "carrot": carrot, "topHat": top_hat, "snowScarf": snow_scarf,
    "drift": drift, "snowAngel": angel, "reindeer": reindeer, "sleigh": sleigh,
}
CAST = {**ELVES, "santa": santa}
