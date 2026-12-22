"""Everybody in pyjamas (Frida also stands and walks in hers), and Frida's dress on its hanger."""
from girl import *
import frida as F_

COLOURS = {  # cloth, trim, pattern, slippers
    "frida": ("#ffd3e8", "#ff8fc0", "#b98bff", "#ff9fcb"), "mia": ("#d6ecff", "#7cc0f5", "#ffffff", "#8fd0ff"), "lenna": ("#ddf6d8", "#7fd283", "#ff9fc4", "#9be09c"),
    "eliise": ("#ebdfff", "#b590f2", "#ffe27a", "#c3a2f7"), "kertu": ("#fff3bd", "#ffc93d", "#ff9f5a", "#ffd95c"),
}


def pj(cloth, trim, pattern, kind="heart", bow=True):
    def pyjamas(t, b):
        top = Skin(cloth, k=0.05, vox=0.011, wsoft=0.018)
        for f, bone, k in torso_parts():
            grow = 0.02 if bone[:3] in ("arm", "for") else 0.016
            top.add(lambda p, f=f, g=grow: f(p) - g, bone, k)
        top.add(lambda p: ell((0, 0.6, 0), (0.142, 0.1, 0.122))(p), "hips", 0.05)
        g = top.d
        neck = lambda p: 0.945 - 0.045 * np.exp(-(p[:, 0] / 0.035) ** 2) * (p[:, 2] > 0)
        top.cut(lambda p: np.where(np.abs(p[:, 0]) < 0.1, neck(p) - p[:, 1], 1.0), 0.004)
        top.cut(lambda p: p[:, 1] - 0.535, 0.006)
        for s in S2:
            top.cut(lambda p, s=s: ((WR - SH) @ ARM - 0.022) - (p * m1(s) - SH) @ ARM, 0.004)
        t.skin(top, (-0.42, 0.5, -0.18), (0.42, 1.0, 0.18), ao=False, mat="velvet")
        for s in S2:
            n = LR[s]
            leg = Skin(cloth, k=0.02, vox=0.011, wsoft=0.02)
            leg.add(cap((s * 0.068, 0.57, 0), (s * 0.078, 0.3, 0.004), 0.082, 0.066), "leg" + n)
            leg.add(cap((s * 0.078, 0.3, 0.004), (s * 0.08, 0.1, 0), 0.066, 0.062), "shin" + n)
            leg.add(ell((s * 0.03, 0.57, 0), (0.105, 0.085, 0.098)), "hips", 0.05)
            leg.cut(lambda p: p[:, 1] - 0.118, 0.006)
            t.skin(leg, (s * 0.08 - 0.12, 0.08, -0.12), (s * 0.08 + 0.12, 0.68, 0.12), ao=False, mat="velvet")
            a = np.arange(36) / 36 * TAU
            P = np.stack([s * 0.08 + np.sin(a) * 0.061, np.full(36, 0.122), np.cos(a) * 0.061], 1)
            t.tube(P, 0.0085, trim, "shin" + n, seg=8, mat="satin", closed=True)
            t.ruffle(P, lambda p, s=s: (p - V(s * 0.08, 0.1, 0)) * V(1, 0, 1) * 9 + V(0, -1, 0), 0.026, "#ffffff", "shin" + n, waves=14, amp=0.005, tip=trim, nv=2, per=4)
            c = arm_ring(s, 0.915, 0.0515)
            t.tube(c, 0.0075, trim, "fore" + n, seg=8, mat="satin", closed=True)
            t.ruffle(c, lambda p, s=s: (p - p.mean(0)) * 8 + ARM * m1(s), 0.024, "#ffffff", "fore" + n, waves=14, amp=0.005, tip=trim, nv=2, per=4)
            for y, z in ((0.44, 1), (0.3, 1), (0.2, 1)):
                x = s * (0.085 if y != 0.3 else 0.06)
                q, nn = onto(leg.d, x, y)
                t.puffy(kind, q + nn * 0.001, 0.0135, pattern, "leg" + n if y > 0.31 else "shin" + n, face_to(nn), 0.25, "satin")
        # hem, collar with lace, buttons, a pocket with a crown, hearts
        f = lambda p: g(p)
        t.tube(around(0.537, 0.001, 80, f), 0.0075, trim, "hips", seg=8, mat="satin", closed=True)
        u = np.arange(72) / 72
        bare = lambda p: torso_d(p, False) - 0.016
        N = around(lambda q: 0.952 - 0.042 * np.exp(-((np.minimum(q, 1 - q)) / 0.07) ** 2), 0.003, 72, bare)
        t.tube(N, 0.0072, trim, "chest", seg=8, mat="satin", closed=True)
        t.lace(N, lambda p: p * V(1, 0, 1) * 1.4 + V(0, -0.6, 0), 0.034, "#ffffff", "chest", repeat=20, lift=0.012)
        for y in (0.85, 0.79, 0.73, 0.67, 0.61):
            q, R = on_body(0.0, y, 0.002, f)
            t.puffy("flower", q, 0.0135, trim, torso_w, R, 0.4, "gloss", n=20)
        q, R = on_body(0.0, 0.893, 0.012, f)
        if bow:
            t.bow(q, 0.036, trim, "chest", R, tails=1.1, edge="#ffffff")
        for y, us in ((0.82, (0.11, -0.11, 0.4, 0.6)), (0.745, (-0.12, 0.17, 0.33, 0.5, 0.67)), (0.66, (0.1, -0.1, 0.2, -0.2, 0.42, 0.58))):
            for k in us:
                q, R = on_body(k % 1, y, 0.0, f)
                t.puffy(kind, q, 0.0135, pattern, torso_w, R, 0.25, "satin")
        q, R = on_body(0.115, 0.755, 0.003, f)
        t.puffy(outline("square", 4)[:, :] * V(1, 1), q, 0.034, trim, torso_w, R, 0.16, "satin")
        t.puffy([(-1, -0.6), (1, -0.6), (1.1, 0.7), (0.5, 0), (0, 0.95), (-0.5, 0), (-1.1, 0.7)], q + R @ V(0, 0, 0.006), 0.017, GOLD, torso_w, R, 0.2, "metal")
    return pyjamas


def slippers(color):
    """bunny slippers: ears, pink nose, pompom tail"""
    def shoes(t, b):
        for s in S2:
            n, x = "foot" + LR[s], s * 0.08
            R = rot(ry=s * 7)
            f = lambda p: smin(ell((x + s * 0.006, 0.052, 0.062), (0.066, 0.05, 0.088), R)(p), ell((x, 0.048, -0.02), (0.055, 0.046, 0.06))(p), 0.05)
            hole = ell((x, 0.105, -0.022), (0.045, 0.06, 0.05))
            t.shape(lambda p: smax(smax(f(p), -hole(p), 0.01), 0.008 - p[:, 1], 0.006), color, n, vox=0.0075, mat="velvet", adapt=0.0, lo=(x - 0.1, 0, -0.11), hi=(x + 0.1, 0.13, 0.18))
            t.shape(lambda p: np.maximum(f(np.stack([p[:, 0], np.full(len(p), 0.045), p[:, 2]], 1)) - 0.002, np.abs(p[:, 1] - 0.008) - 0.008), "#ffffff", n, vox=0.007, mat="skin", adapt=0.2, lo=(x - 0.1, -0.01, -0.11), hi=(x + 0.1, 0.03, 0.18))
            for q in S2:
                c = V(x + q * 0.027 + s * 0.008, 0.088, 0.086)
                Re = rot(rx=-12, rz=-q * 16)
                t.ball(c + Re @ V(0, 0.03, 0), (0.0135, 0.042, 0.009), color, n, "velvet", R=Re, seg=12)
                t.ball(c + Re @ V(0, 0.028, 0.0055), (0.0075, 0.029, 0.006), "#fff0f6", n, "velvet", R=Re, seg=10)
                e, nn = onto(f, x + q * 0.022 + s * 0.009, 0.066)
                t.ball(e, (0.0068, 0.0082, 0.005), DARK, n, "gloss", R=face_to(nn), seg=8)
            e, nn = onto(f, x + s * 0.011, 0.052)
            t.puffy("heart", e, 0.0085, "#ff6f9f", n, face_to(nn), 0.5, "gloss", n=12)
            t.ball((x, 0.066, -0.084), 0.02, "#ffffff", n, "velvet", seg=12)
    return shoes


def make(name):
    def f():
        cloth, trim, pattern, slip = COLOURS[name]
        kw = {}
        if name == "frida":
            hair, kw = night_hair, dict(iris="#7a4a22", brow="#8a5a38")
        else:
            import mia_lenna, eliise_kertu
            m = mia_lenna if name in ("mia", "lenna") else eliise_kertu
            h = getattr(m, "hair_" + name)
            hair = lambda t, b: h(t, b, night=True)
            kw = getattr(m, "FACE", {}).get(name, dict(iris={"mia": "#2f7fd6", "lenna": "#3f9a48", "eliise": "#4a2b20", "kertu": "#a8691c"}[name], brow={"mia": "#b98f3c", "lenna": "#a5491a", "eliise": "#2b1d1a", "kertu": "#7d5228"}[name]))
            kw = dict(kw)
            if name == "lenna":
                kw["freckles"] = True
        return girl(name + "Pj", hair=hair, dress=pj(cloth, trim, pattern), shoes=slippers(slip), **kw)
    return f


def night_hair(t, b):
    F_.hair(t, b, night=True)


def dress_on_hanger():
    """Frida's dress in the wardrobe: the hook at y = 0, the dress hanging down (built for a girl standing at y -1.02)"""
    t = Toy("dressFrida")
    F_.dress_pieces(t)
    F_.top_pieces(t)
    t.bow(V(0, 0.675, -0.135), 0.125, F_.YELLOW, None, face_to(V(0, 0.25, -1)), tails=2.2, edge="#ffe9a0", knot="gem:" + F_.J[0], droop=0.12)
    t.pieces = [(p - V(0, 1.02, 0), f, c, None, m, n, uv) for p, f, c, w, m, n, uv in t.pieces]
    hook = [(0.0, -0.1, 0), (0, -0.05, 0), (0.02, -0.03, 0), (0.028, -0.005, 0), (0.01, 0.018, 0), (-0.018, 0.012, 0)]
    t.tube(spline(hook, 16), 0.006, GOLD, None, seg=6, mat="metal")
    t.tube(spline([(-0.17, -0.155, 0), (-0.09, -0.115, 0), (0, -0.095, 0), (0.09, -0.115, 0), (0.17, -0.155, 0)], 20), 0.014, "#ffc6de", None, seg=8, mat="satin")
    return t.build()


CAST = {n + "Pj": make(n) for n in COLOURS}
PROPS = {"dressFrida": dress_on_hanger}
