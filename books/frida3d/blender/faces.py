"""Three friendlier heads for Frida, to choose from: fridaA (like her drawings), fridaB (cartoon film), fridaC (doll).

The first head mixed a grown-up's face (nose with nostrils, painted lips, small eyes with much white, tall forehead) with a toy's body,
and that is what looks eerie. These are cartoons through and through: round head, features low and close together, a button nose, a line for
a mouth, big dark eyes with hardly any white. The eyes are soft buttons lying on the face: `eyeL` (iris, moves a little), `whiteL`,
`lashL` (open) and `shutL` (closed); the animator squeezes them flat to blink.
"""
import contextlib
from girl import *
import girl  # after the *: girl.girl is a function
import frida as F1


class Style:
    K = (0.70, 0.77, 0.70)  # squeezes the hair onto the head
    head = 1.0
    drop = 0.028  # shorter neck
    fringe = False
    skull = [((0, 1.268, -0.012), (0.203, 0.226, 0.212), 0), ((0, 1.158, 0.030), (0.150, 0.108, 0.150), 0.10)]
    cheek = ((0.098, 1.148, 0.098), (0.062, 0.056, 0.058), 0.07)
    nose = ((0, 1.160, 0.004), (0.0125, 0.0100, 0.0110))  # z = how far from the face
    eye = dict(x=0.080, y=1.208, rx=0.030, ry=0.040)
    iris = None      # (rx, ry, dx, dy) of the coloured part when there is white round it
    colours = ("#2a1512", "#2a1512", "#6b3d24")  # pupil, iris above, iris below
    pupil = None
    lights = [(-0.32, 0.40, 0.30), (0.30, -0.42, 0.14)]  # x, y, size, in parts of the eye
    lash = dict(w=0.0030, n=3, L=0.017)
    brow = dict(y=1.292, half=0.026, w=0.0036, arch=0.007)
    mouth = dict(y=1.112, W=0.034, up=0.014, w=0.0028, colour="#a8434f")
    blush = ("#ff8f9c", 0.045, 0.62, 0.118, 1.150)  # colour, size, strength, x, y
    nose_blush = 0.25


class A(Style):
    """the picture-book Frida: dark oval eyes, round rosy cheeks"""
    nose = ((0, 1.162, 0.003), (0.0115, 0.0090, 0.0100))
    eye = dict(x=0.073, y=1.212, rx=0.0300, ry=0.0420)
    brow = dict(y=1.292, half=0.024, w=0.0036, arch=0.007)
    mouth = dict(y=1.116, W=0.040, up=0.021, w=0.0031, colour="#a8434f")


class B(Style):
    """a cartoon-film princess: big round brown eyes with a little white, a small chin"""
    K = (0.69, 0.77, 0.70)
    skull = [((0, 1.272, -0.012), (0.202, 0.224, 0.212), 0), ((0, 1.166, 0.032), (0.140, 0.106, 0.146), 0.10), ((0, 1.082, 0.092), (0.045, 0.030, 0.045), 0.08)]
    cheek = ((0.092, 1.158, 0.100), (0.056, 0.052, 0.056), 0.07)
    nose = ((0, 1.160, 0.006), (0.0125, 0.0105, 0.0125))
    eye = dict(x=0.077, y=1.216, rx=0.0385, ry=0.0460)
    iris = (0.0342, 0.0415, -0.0012, 0.0036)
    colours = ("#1c0f0c", "#5a2f18", "#c27a3c")
    pupil = 0.52
    lash = dict(w=0.0050, n=3, L=0.019)
    brow = dict(y=1.303, half=0.030, w=0.0040, arch=0.009)
    mouth = dict(y=1.114, W=0.044, up=0.023, w=0.0032, colour="#b2485a")
    blush = ("#ff97a4", 0.045, 0.5, 0.122, 1.150)


class C(Style):
    """a doll: a bigger, rounder head, large shining eyes, a tiny nose and mouth"""
    K = (0.755, 0.77, 0.73)
    head = 1.12
    drop = 0.030
    fringe = True
    skull = [((0, 1.262, -0.012), (0.224, 0.220, 0.216), 0), ((0, 1.158, 0.026), (0.180, 0.104, 0.158), 0.10)]
    cheek = ((0.118, 1.146, 0.092), (0.066, 0.054, 0.058), 0.07)
    nose = ((0, 1.152, 0.001), (0.0085, 0.0065, 0.0075))
    eye = dict(x=0.083, y=1.198, rx=0.0400, ry=0.0500)
    colours = ("#22100e", "#3a1b14", "#a9602e")
    pupil = 0.50
    lights = [(-0.34, 0.42, 0.31), (0.34, -0.40, 0.17), (0.10, -0.62, 0.09)]
    lash = dict(w=0.0044, n=2, L=0.017)
    brow = dict(y=1.283, half=0.021, w=0.0040, arch=0.006)
    mouth = dict(y=1.112, W=0.031, up=0.017, w=0.0028, colour="#b2485a")
    blush = ("#ff8fa0", 0.048, 0.62, 0.130, 1.142)


def lay(f, xy, lift=0.0):
    """points seen from the front (x, y), laid on the face, `lift` above the skin"""
    xy = np.asarray(xy, dtype=float)
    p = np.stack([xy[:, 0], xy[:, 1], np.full(len(xy), 0.45)], 1)
    for _ in range(70):
        p[:, 2] -= f(p) * 0.8
    return (p + grad(f, p) * np.broadcast_to(lift, len(p))[:, None]).astype(np.float32)


def heads_of(S):
    """the functions of girl.py this style replaces"""
    def skull_d(p):
        out = None
        for c, r, k in S.skull:
            d = ell(c, r)(p)
            out = d if out is None else smin(out, d, k)
        c, r, k = S.cheek
        for s in S2:
            out = smin(out, ell((s * c[0], c[1], c[2]), r)(p), k)
        return out
    (_, ny, nz), nr = S.nose
    nc = lay(skull_d, [(0, ny)], nz)[0]
    ear = lay(lambda p: skull_d(p[:, [2, 1, 0]]), [(-0.012, 1.196)])[0]  # from the side

    def head_d(p):
        out = skull_d(p)
        for s in S2:
            out = smin(out, ell((s * (ear[2] + 0.002), 1.196, -0.012), (0.018, 0.034, 0.026), rot(ry=s * 25))(p), 0.015)
        return smin(out, ell(nc, nr)(p), 0.014)

    def head_skin(t, tone, blush, freckles):
        h = Skin(tone, k=0.05, vox=0.0058)
        h.add(head_d, "head")
        col, size, k, bx, by = S.blush
        for s in S2:
            q = lay(skull_d, [(s * bx, by)])[0]
            h.paint(col, lambda p, q=q: k * (1 - step(size * 0.35, size, np.linalg.norm((p - q) * V(1, 1.2, 1), axis=1))))
        h.paint(col, lambda p: S.nose_blush * (1 - step(0.004, 0.022, np.linalg.norm(p - nc, axis=1))))
        t.skin(h, (-0.27, 1.0, -0.25), (0.27, 1.54, 0.27), ao=False)

    def face(t, b, iris, brow, lash="#3a1f1c", tone="#ffd9c2", **_):
        E = S.eye
        dome = 0.0075
        for s in S2:
            n = LR[s]
            cx, cy = s * E["x"], E["y"]
            mid = tuple(lay(skull_d, [(cx, cy)])[0])
            for k in ("eye", "white", "lash", "shut"):
                b[k + n] = ("head", mid)
            b["brow" + n] = ("head", tuple(lay(skull_d, [(cx, S.brow["y"])])[0]))
            # height of the button above the skin: round in the middle, sunk in at the edge
            high = lambda x, y: dome * np.sqrt(np.clip(1.02 - ((x - cx) / E["rx"]) ** 2 - ((y - cy) / E["ry"]) ** 2, 0, 1)) - 0.0012
            def disc(x0, y0, rx, ry, colour, bone, up=0.0, mat="eye", nu=44, nv=8):
                def fn(u, v):
                    v = 0.015 + 0.985 * v  # (no point in the middle: it would have no normal)
                    x, y = x0 + rx * v * np.cos(u * TAU), y0 + ry * v * np.sin(u * TAU)
                    return lay(skull_d, np.stack([x, y], 1), high(x, y) + up)
                t.grid(fn, round(nu / max(kit.LOD, 0.6)), nv, colour, bone, mat, closed=True, centre=(cx * 0.8, cy, 0))
            pup, top, low = map(hexc, S.colours)
            if S.iris:
                rx, ry, dx, dy = S.iris
                x0, y0 = cx + s * dx, cy + dy
                white = lambda u, v, p: V(1.0, 0.99, 0.99) * (1 - 0.10 * step(0.3, 1.0, v * np.sin(u * TAU)))[:, None]
                disc(cx, cy, E["rx"], E["ry"], white, "white" + n)
                up = 0.0014
            else:
                (rx, ry), x0, y0, up = (E["rx"], E["ry"]), cx, cy, 0.0
            def shade(u, v, p):  # dark on top, lighter below, a dark edge
                k = np.clip(0.42 - 0.62 * v * np.sin(u * TAU), 0, 1)[:, None]
                c = top + (low - top) * k ** 1.2
                return np.where((v > 0.9)[:, None], top * 0.55, c)
            disc(x0, y0, rx, ry, shade, "eye" + n, up, nv=10)
            if S.pupil:
                disc(x0, y0 + ry * 0.04, rx * S.pupil, ry * S.pupil, lambda u, v, p: np.tile(pup, (len(u), 1)), "eye" + n, up + 0.0012, nv=3, nu=30)
            for lx, ly, r in S.lights:  # both shine from the same side
                disc(x0 + lx * rx, y0 + ly * ry, r * rx, r * rx * 1.12, "#ffffff", "eye" + n, up + 0.0026, "glow", nu=20, nv=2)
            # lashes: a line over the eye, thicker outwards, ending in a few short flicks
            L = S.lash
            arc = lambda a, k=1.0: (cx + s * E["rx"] * k * math.cos(a), cy + E["ry"] * k * math.sin(a))
            A0, A1 = math.radians(158), math.radians(14)
            P = [arc(a, 1.0) for a in np.linspace(A0, A1, 22)]
            t.tube(lay(skull_d, P, 0.0014), [0.0006 + L["w"] * k ** 0.7 for k in np.linspace(0, 1, 22)], lash, "lash" + n, seg=8, mat="hair")
            sm = S.eye["rx"] * 1.02  # shut: a happy curve that hangs down
            down = lambda k: (cx + s * sm * k, cy - E["ry"] * 0.30 - 0.0135 * (1 - k * k))
            t.tube(lay(skull_d, [down(k) for k in np.linspace(-1, 1, 20)], 0.0012), [0.0008 + L["w"] * 0.85 * math.sin(math.pi * min(0.75, 0.08 + 0.75 * k)) for k in np.linspace(0, 1, 20)], lash, "shut" + n, seg=8, mat="hair")
            for i in range(L["n"]):
                a = math.radians(16 + 21 * i)
                (x, y), l = arc(a), L["L"] * (1 - 0.16 * i)
                d = unit(V(s * math.cos(a * 0.8), math.sin(a * 0.8) + 0.25, 0))
                pts = lay(skull_d, [(x + d[0] * l * k, y + d[1] * l * k + l * 0.25 * k * k) for k in (0, 0.35, 0.7, 1)], [0.0014, 0.002, 0.003, 0.004])
                t.tube(pts, [L["w"] * 0.8, L["w"] * 0.62, L["w"] * 0.4, 0.0005], lash, "lash" + n, seg=6, mat="hair")
                x, y = down(1 - 0.36 * i)
                pts = lay(skull_d, [(x + s * l * 0.55 * k, y - l * 0.55 * k + l * 0.2 * k * k) for k in (0, 0.5, 1)], 0.0016)
                t.tube(pts, [L["w"] * 0.6, L["w"] * 0.45, 0.0005], lash, "shut" + n, seg=6, mat="hair")
            W = S.brow
            ks = np.linspace(-1, 1, 13)
            t.tube(lay(skull_d, [(cx + s * (0.004 + W["half"] * k), W["y"] + W["arch"] * (1 - (k - 0.15) ** 2)) for k in ks], 0.0004), [W["w"] * (0.35 + 0.65 * math.cos(k * 1.25)) for k in ks], brow, "brow" + n, seg=8, mat="hair")
        # ---- the mouth: a line, a laugh, an "o"
        M = S.mouth
        y0, W, c = M["y"], M["W"], (0, M["y"], 0)
        for m in ("mSmile", "mOpen", "mO"):
            b[m] = ("head", tuple(lay(head_d, [(0, y0)])[0]))
        ks = np.linspace(-1, 1, 25)
        t.tube(lay(head_d, [(W * k, y0 + M["up"] * (abs(k) ** 2 - 0.35)) for k in ks], 0.0006), [M["w"] * (0.6 + 0.4 * math.cos(k * 1.4)) for k in ks], M["colour"], "mSmile", seg=8, mat="satin")
        Wo, H = max(W * 0.86, 0.026), max(W * 0.86, 0.026) * 0.95
        def laugh(u, v, k=1.0):  # flat above, round below, the corners a bit up
            v = 0.015 + 0.985 * v
            x, sy = np.cos(u * TAU), np.sin(u * TAU)
            y = np.where(sy > 0, 0.10 * sy, sy * 0.95) * H * v + 0.16 * H * (x * v) ** 2
            return np.stack([x * Wo * v * k, y0 + 0.35 * H + y * k], 1)
        t.grid(lambda u, v: lay(head_d, laugh(u, v), 0.0016), 40, 6, "#8a2a3c", "mOpen", "satin", closed=True, centre=c)
        def tongue(u, v):
            v = 0.02 + 0.98 * v
            x, y = 0.56 * Wo * v * np.cos(u * TAU), y0 - 0.33 * H + 0.21 * H * v * np.sin(u * TAU)
            return lay(head_d, np.stack([x, y], 1), 0.0024 + 0.0012 * (1 - v * v))
        t.grid(tongue, 26, 4, "#ff8b93", "mOpen", "satin", closed=True, centre=c)
        def teeth(u, v):
            x = (u * 2 - 1) * Wo * 0.80
            return lay(head_d, np.stack([x, y0 + 0.35 * H + 0.16 * H * (x / Wo) ** 2 + 0.05 * H - v * 0.24 * H * (1 - 0.55 * (x / Wo / 0.8) ** 2)], 1), 0.0028)
        t.grid(teeth, 18, 2, "#fffaf4", "mOpen", "satin", centre=c)
        a = np.arange(48) / 48
        t.tube(lay(head_d, laugh(a, np.ones(48)), 0.0014), M["w"] * 0.72, M["colour"], "mOpen", seg=8, mat="satin", closed=True)
        ring = lambda u, v: lay(head_d, np.stack([0.0105 * (0.02 + 0.98 * v) * np.cos(u * TAU), y0 + 0.0125 * (0.02 + 0.98 * v) * np.sin(u * TAU)], 1), 0.0014)
        t.grid(ring, 26, 3, "#8a2a3c", "mO", "satin", closed=True, centre=c)
        t.tube(ring(a, np.ones(48)), M["w"] * 0.8, M["colour"], "mO", seg=8, mat="satin", closed=True)
    KX, KY, KZ = S.K
    return dict(skull_d=skull_d, head_d=head_d, head_skin=head_skin, face=face, KX=KX, KY=KY, KZ=KZ)


@contextlib.contextmanager
def wearing(S):
    new = heads_of(S)
    old = {k: getattr(girl, k) for k in new}
    try:
        for k, v in new.items():
            setattr(girl, k, v)
        yield
    finally:
        for k, v in old.items():
            setattr(girl, k, v)


def fringe(t, b):
    """Frida's hair with a soft fringe down to the eyebrows"""
    F1.hair(t, b)
    for layer, n in ((0, 11), (1, 10)):
        for i in range(n):
            k = (i + 0.5 * layer) / (n - 1) * 2 - 1
            az = 50 * k
            end = 12 - 13 * abs(k) ** 2.2 + 2.5 * math.sin(i * 2.4 + layer)
            pts = [scalp(az * 0.25, 84, 0.99), scalp(az * 0.62, 62, 1.075 + 0.012 * layer), scalp(az * 0.9, 38, 1.10 + 0.012 * layer), scalp(az + 3, (38 + end) / 2, 1.085 + 0.012 * layer), scalp(az + 7 * (1 if k > 0 else -1), end, 1.045 + 0.012 * layer)]
            t.lock(pts, 0.042 - 0.007 * layer, (F1.H, "#7d4b2b")[(i + layer) % 2], "head", tip=F1.H2, shine=F1.HSHINE, thick=0.38)


def make(name, S):
    def f():
        with wearing(S):
            return girl.girl(name, hair=fringe if S.fringe else F1.hair, dress=F1.dress, shoes=F1.shoes, brow="#8a5a38", head=S.head, drop=S.drop)
    return f


CAST = {"frida" + S.__name__: make("frida" + S.__name__, S) for S in (A, B, C)}
CROWNS = {n: F1.crown for n in CAST}
