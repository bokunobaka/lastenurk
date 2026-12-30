"""Things for the bedtime book Kus on Rexi uni?: Uni (Rex's sleep, a small shy cloud in a nightcap), the bath in an eggshell, a quilt, a hammock."""
from kit import *
from props import union, cutf, ground, lump

PI2 = 2 * math.pi
wave = lambda n, w=0.12: step(-w, w, n)


def uni():
    """a cloud that is always asleep: closed eyes, pink cheeks, a long nightcap, two feet to tiptoe on. 0.95 high; the pages tint it"""
    t = Toy("uni")
    s = Skin("#f3f1ff", k=0.1, vox=0.016)
    for c, r in (((0, .36, 0), (.31, .27, .24)), ((-.25, .29, 0), (.17, .16, .16)), ((.25, .29, 0), (.17, .16, .16)), ((-.13, .52, -.02), (.18, .16, .17)), ((.13, .52, -.02), (.18, .16, .17)),
                 ((0, .2, .02), (.24, .13, .19)), ((-.13, .22, -.14), (.14, .13, .12)), ((.13, .22, -.14), (.14, .13, .12)), ((0, .42, -.18), (.17, .17, .13))):
        s.add(ell(c, r))
    for q in (-1, 1):
        s.add(ell((q * .12, .055, .07), (.075, .055, .105)), k=0.05)
        s.add(ell((q * .345, .3, .11), (.075, .06, .07)), k=0.05)
        s.blob("#ffb3cf", ell((q * .2, .33, .22), (.062, .045, .12)), 0.02)
    s.paint("#d5d0fb", lambda p: 0.75 * (1 - step(0.08, 0.36, p[:, 1])))
    t.skin(s, lo=(-.5, -.03, -.4), hi=(.5, .75, .4))
    front = lambda x, y: next(z for z in np.linspace(.4, 0, 200) if float(s.d(V(x, y, z)[None])[0]) < 0)
    for q in (-1, 1):  # two closed eyes with lashes
        arc = [(q * .115 + .062 * math.cos(a), .425 - .042 * math.sin(a)) for a in np.linspace(0.05, math.pi - 0.05, 9)]
        t.tube([(x, y, front(x, y) + .004) for x, y in arc], 0.0095, "#4a3f86", seg=6)
        for a in (0.55, 1.2):
            x, y = q * (.115 + .062 * math.cos(a)), .425 - .042 * math.sin(a)
            t.tube([(x, y, front(x, y) + .004), (x + q * .024 * math.cos(a), y - .026, front(x, y - .02) + .012)], 0.007, "#4a3f86", seg=5, r1=0.003)
    smile = [(.036 * math.cos(a), .335 - .024 * math.sin(a)) for a in np.linspace(0.15, math.pi - 0.15, 7)]
    t.tube([(x, y, front(x, y) + .003) for x, y in smile], 0.0075, "#c2456f", seg=6)
    # the nightcap: a cone that hangs over to one side
    path = [(0, .60, -.03), (.02, .74, -.04), (.09, .86, -.05), (.2, .9, -.05), (.31, .84, -.03), (.37, .72, 0)]
    rad = [.2, .155, .115, .085, .06, .035]
    cone = union(*[cap(path[i], path[i + 1], rad[i], rad[i + 1]) for i in range(5)], k=0.05)
    def along(p):  # 0..1 along the bent cone, for the stripes
        best, out = np.full(len(p), 1e9), np.zeros(len(p))
        for i in range(5):
            u, v = V(*path[i]), V(*path[i + 1])
            k = np.clip((p - u) @ (v - u) / ((v - u) @ (v - u)), 0, 1)
            d = np.linalg.norm(p - u - k[:, None] * (v - u), axis=1)
            out, best = np.where(d < best, (i + k) / 5, out), np.minimum(d, best)
        return out
    t.shape(lambda p: smax(cone(p), .575 - p[:, 1] + 0.1 * (p[:, 0] > .25), 0.01), "#6f7be8", vox=0.016, adapt=0, lo=(-.25, .5, -.3), hi=(.45, 1.05, .25), paint=[("#aab4ff", lambda p: wave(np.sin(along(p) * 26), .3))])
    t.shape(torus((0, .6, -.03), .185, .042), "#ffffff", vox=0.016, adapt=0.1, near=((0, .6, -.03), .27))
    t.ball((.375, .675, .01), .062, "#fff0a0", seg=14)
    return t.build()


def tub():
    """the bath: half a very big spotted eggshell on three stones. 1.35 high at the points, 2.7 wide"""
    t = Toy("tub")
    ang = lambda p: np.arctan2(p[:, 2], p[:, 0])
    rim = lambda p: 1.02 + 0.11 * (np.abs(((ang(p) / PI2 * 13) % 1) * 2 - 1) * 2 - 1)
    egg = ell((0, 1.05, 0), (1.35, 1.0, 1.12))
    f = lambda p: smax(smax(egg(p), -(egg(p) + 0.075), 0.02), (p[:, 1] - rim(p)) * 0.7, 0.03)
    spot = [(1.0, .62, .15), (1.75, .42, .12), (2.35, .72, .14), (0.35, .4, .11), (1.45, .8, .08), (2.8, .4, .1), (4.2, .6, .15), (5.2, .5, .13), (3.5, .7, .1), (5.9, .72, .1)]
    at = lambda a, y: (math.cos(a) * 1.35 * math.sqrt(1 - (y - 1.05) ** 2), y, math.sin(a) * 1.12 * math.sqrt(1 - (y - 1.05) ** 2))
    t.shape(f, "#fff1d2", vox=0.04, adapt=0, lo=(-1.5, 0, -1.3), hi=(1.5, 1.3, 1.3),
            paint=[(["#ff9fb8", "#8fd3f0"][i % 2], lambda p, c=at(a, y), r=r: 1 - step(r - .02, r + .02, np.linalg.norm(p - V(*c), axis=1))) for i, (a, y, r) in enumerate(spot)] + [("#fffaf0", lambda p: 1 - step(-.06, -.045, egg(p)))])
    for i, a in enumerate((0.5, 2.6, 4.7)):
        c = (math.cos(a) * .85, .1, math.sin(a) * .7)
        t.shape(ground(lump(ell(c, (.32, .22, .27)), .02, 7, i)), ["#aaa6b8", "#c3bfcf", "#948fa4"][i], vox=0.04, adapt=0.2, near=(c, .42))
    return t.build()


def duck():
    """a yellow bath duck, 0.42 high"""
    t = Toy("duck")
    body = union(ell((0, .13, -.02), (.16, .13, .2)), ell((0, .3, .1), (.115, .11, .11)), cap((0, .16, -.17), (0, .25, -.25), .06, .02), k=0.07)
    t.shape(ground(body), "#ffd43b", vox=0.018, adapt=0.1, gloss=1, near=((0, .2, 0), .36), paint=[("#ffb81f", lambda p: 0.7 * (1 - step(0.02, 0.12, p[:, 1])))])
    t.shape(ell((0, .275, .22), (.06, .022, .055)), "#ff8a2b", vox=0.012, near=((0, .275, .22), .1))
    for q in (-1, 1):
        t.ball((q * .062, .335, .185), (.017, .022, .014), "#2b1d3a", gloss=1, seg=10)
        t.shape(ell((q * .15, .15, -.03), (.035, .07, .11), rot(rx=-18)), "#ffc42b", vox=0.016, near=((q * .15, .15, -.03), .15))
    return t.build()


def quilt():
    """a thick quilt lying over somebody's back: 2 wide, 1.7 long, hollow underneath"""
    t = Toy("quilt")
    top = ell((0, 0, 0), (1.0, 0.86, 0.95))
    cell = 0.33
    seam = lambda p: np.minimum(np.abs(((p[:, 0] / cell + .5) % 1) - .5), np.abs(((p[:, 2] / cell + .5) % 1) - .5)) * cell  # 0 in the middle of a patch .. at the seams
    puffy = lambda p: top(p) + 0.03 * np.exp(-((cell / 2 - np.maximum(np.abs(((p[:, 0] / cell) % 1) - .5), np.abs(((p[:, 2] / cell) % 1) - .5)) * cell) / 0.035) ** 2)
    f = lambda p: smax(smax(puffy(p), -(top(p) + 0.1), 0.05), 0.03 - p[:, 1], 0.03)
    ix = lambda p, i: np.floor(p[:, i] / cell).astype(int)
    pick = lambda n: lambda p: ((ix(p, 0) * 2 + ix(p, 2) * 3) % 5 == n).astype(F)
    t.shape(f, "#8fb4ff", vox=0.036, adapt=0, lo=(-1.1, -.02, -1.05), hi=(1.1, 1.0, 1.05), paint=[("#ffc2dc", pick(1)), ("#ffe49a", pick(2)), ("#b9a3f5", pick(3)), ("#a8e0c0", pick(4)), ("#ffffff", lambda p: 1 - step(0.08, 0.1, p[:, 1]))])
    return t.build()


def hammock():
    """striped cloth between two ropes: hangs from (+-2.1, 1.35, 0), lowest at y = 0"""
    t = Toy("hammock")
    sag = lambda x: 0.27 * x * x
    def cloth(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        w = 0.62 * np.clip(1 - (np.abs(x) / 1.62) ** 3, 0.05, 1)
        s = np.abs(y - sag(x) - 0.5 * z * z) * 0.75 - 0.035
        return smax(smax(s, np.abs(z) - w, 0.03), np.abs(x) - 1.55, 0.03) * 0.8
    t.shape(cloth, "#ffd86b", vox=0.034, adapt=0, lo=(-1.7, -.1, -.75), hi=(1.7, 1.1, .75), paint=[("#ff9a72", lambda p: wave(np.sin(p[:, 0] * 9.5)))])
    for q in (-1, 1):
        for z in (-.16, 0, .16):
            t.tube([(q * 1.45, sag(1.45) + .02, z * 1.2), (q * 1.8, 1.02, z * .4), (q * 2.1, 1.35, 0)], 0.022, "#b5794f", seg=6)
        t.ball((q * 2.1, 1.35, 0), .06, "#b5794f", seg=10)
    return t.build()


def all_goodnight():
    for f in (uni, tub, duck, quilt, hammock):
        f()
