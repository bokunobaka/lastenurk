"""Toy-modelling kit for the 3D Rex books (runs inside Blender).

Shapes are signed distance functions, blended together softly and turned into meshes with OpenVDB, so everything
looks like one family of rounded vinyl toys. Coordinates here are the book's (three.js) ones: x right, y up,
z towards the reader; they are turned into Blender's only when a mesh is made. Colours go into the vertices.
"""
import bpy, math
import numpy as np
import openvdb

F = np.float32


def V(*a):
    return np.array(a, dtype=F)


def hexc(h):
    """'#rrggbb' -> linear rgb"""
    h = h.lstrip("#")
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=F)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(F)


# ---------------------------------------------------------------- recolouring in the Dino day game (the books leave this off)
# ZONES = {"#hex" or "paint:#hex": (channel, amount)}: which palette colour (0 main, 1 dark, 2 belly) a colour belongs to and
# how strongly it follows it. While it is set, meshes also carry `_ZONE` = main, dark, belly, shade.
ZONES = None
DETAIL = 1.0  # < 1: balls, tubes and eyelids get fewer sides
VOX = 1.0  # < 1: skins are sampled finer


def zones(main, dark, belly, tints=None):
    """palette and its related tints {"#hex": "main" | "dark" | "belly"} -> ZONES. A key like "tube:#hex" is only for that kind of piece."""
    pal = {"main": (0, main), "dark": (1, dark), "belly": (2, belly)}
    lum = lambda h: float(hexc(h) @ V(0.2126, 0.7152, 0.0722))
    out = {h: (i, 1.0) for i, h in reversed(pal.values())}
    for key, zone in (tints or {}).items():
        i, ref = pal[zone]
        a, b = lum(key.split(":")[-1]), lum(ref)
        out[key] = (i, a / b if a < b else (1 - a) / max(1 - b, 1e-3))  # a darker shade, or the colour mixed with white
    return out


def zone(color, kind):
    z = np.zeros(3, dtype=F)
    hit = ZONES and (ZONES.get(f"{kind}:{color}") or ZONES.get(color))
    if hit:
        z[hit[0]] = hit[1]
    return z


def sides(n, least=6):
    return n if DETAIL == 1 else max(least, round(n * DETAIL))


def rot(rx=0, ry=0, rz=0):
    """rotation matrix from degrees, x then y then z"""
    x, y, z = map(math.radians, (rx, ry, rz))
    X = np.array([[1, 0, 0], [0, math.cos(x), -math.sin(x)], [0, math.sin(x), math.cos(x)]])
    Y = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]])
    Z = np.array([[math.cos(z), -math.sin(z), 0], [math.sin(z), math.cos(z), 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(F)


# ---------------------------------------------------------------- distance functions: p is (N, 3)
def _loc(p, c, R):
    q = p - V(*c)
    return q if R is None else q @ R  # q @ R == R^T q


def ell(c, r, R=None):
    r = V(*(r if hasattr(r, "__len__") else (r, r, r)))
    def f(p):
        q = _loc(p, c, R)
        k0 = np.linalg.norm(q / r, axis=1)
        k1 = np.linalg.norm(q / (r * r), axis=1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f


def cap(a, b, ra, rb=None):
    a, b = V(*a), V(*b)
    rb = ra if rb is None else rb
    ba = b - a
    L2 = float(ba @ ba)
    def f(p):
        pa = p - a
        h = np.clip(pa @ ba / L2, 0, 1)
        return np.linalg.norm(pa - h[:, None] * ba, axis=1) - (ra + (rb - ra) * h)
    return f


def box(c, half, r=0.03, R=None):
    half = V(*half) - r
    def f(p):
        q = np.abs(_loc(p, c, R)) - half
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r
    return f


def cyl(c, rad, h, r=0.03, R=None, top=None):
    """upright cylinder: radius (top radius optional), half height, rounded edge"""
    top = rad if top is None else top
    def f(p):
        q = _loc(p, c, R)
        t = np.clip((q[:, 1] + h) / (2 * h), 0, 1)
        d = np.stack([np.hypot(q[:, 0], q[:, 2]) - (rad + (top - rad) * t) + r, np.abs(q[:, 1]) - h + r], 1)
        return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(axis=1), 0) - r
    return f


def torus(c, Rm, r, R=None, squash=1.0):
    def f(p):
        q = _loc(p, c, R)
        return np.hypot(np.hypot(q[:, 0], q[:, 2]) - Rm, q[:, 1] / squash) - r
    return f


def poly(points, axis, at, thick, r=0.02):
    """flat rounded polygon (2D points), extruded along `axis` ('x','y','z') around `at`"""
    P = np.array(points, dtype=F)
    ax = "xyz".index(axis)
    o = {0: (2, 1), 1: (0, 2), 2: (0, 1)}[ax]
    def f(p):
        q = p[:, o]
        d = np.full(len(p), 1e9, dtype=F)
        s = np.ones(len(p), dtype=F)
        n = len(P)
        for i in range(n):
            a, b = P[i], P[i - 1]
            e, w = b - a, q - a
            t = np.clip(w @ e / max(float(e @ e), 1e-9), 0, 1)
            d = np.minimum(d, ((w - t[:, None] * e) ** 2).sum(1))
            c1, c2 = q[:, 1] >= a[1], q[:, 1] < b[1]
            c3 = e[0] * w[:, 1] > e[1] * w[:, 0]
            s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
        d2 = s * np.sqrt(d)
        w = np.stack([d2, np.abs(p[:, ax] - at) - thick + r], 1)
        return np.linalg.norm(np.maximum(w, 0), axis=1) + np.minimum(w.max(axis=1), 0) - r
    return f


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def step(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- a blended skin
class Skin:
    """A soft union of parts. Every part belongs to a bone; colours are painted afterwards by functions."""

    def __init__(self, color, k=0.12, vox=0.026, wsoft=0.05):
        self.color, self.k, self.vox, self.wsoft = hexc(color), k, vox * VOX, wsoft
        self.parts, self.paints, self.cuts, self.wfix = [], [], [], []
        self.zone, self.pzones = zone(color, "skin"), []

    def add(self, f, bone=None, k=None):
        self.parts.append((f, bone, self.k if k is None else k))
        return self

    def paint(self, color, mask):
        """mask(p) -> 0..1"""
        self.paints.append((hexc(color), mask))
        self.pzones.append(zone(color, "paint"))
        return self

    def blob(self, color, f, soft=0.03):
        """paint wherever the distance function f is inside"""
        return self.paint(color, lambda p: 1 - step(-soft, soft, f(p)))

    def cut(self, f, k=0.02, color=None):
        self.cuts.append((f, k, None if color is None else hexc(color)))
        return self

    def d(self, p):
        out = None
        for f, _, k in self.parts:
            v = f(p)
            out = v if out is None else smin(out, v, k)
        for f, k, _ in self.cuts:
            out = smax(out, -f(p), k)
        return out

    def colors(self, p):
        c = np.tile(self.color, (len(p), 1))
        for col, mask in self.paints:
            m = mask(p)[:, None]
            c = c * (1 - m) + col * m
        for f, k, col in self.cuts:
            if col is not None:
                m = (1 - step(0.0, 0.014, f(p)))[:, None]
                c = c * (1 - m) + col * m
        return c

    def zones(self, p):
        """how much of each palette colour is left at p, through the same coats of paint as colors()"""
        z = np.tile(self.zone, (len(p), 1))
        for (_, mask), pz in zip(self.paints, self.pzones):
            m = mask(p)[:, None]
            z = z * (1 - m) + pz * m
        for f, _, col in self.cuts:
            if col is not None:
                z = z * step(0.0, 0.014, f(p))[:, None]
        return z

    def weights(self, p):
        bones = [b for b in dict.fromkeys(b for _, b, _ in self.parts) if b]
        if not bones:
            return None
        D = np.stack([f(p) for f, _, _ in self.parts], 1)
        W = np.exp(-(D - D.min(1, keepdims=True)) / self.wsoft)
        out = {b: np.zeros(len(p), dtype=F) for b in bones}
        for i, (_, b, _) in enumerate(self.parts):
            out[b] += W[:, i]
        tot = sum(out.values())
        out = {b: w / tot for b, w in out.items()}
        for bone, mask, src in self.wfix:  # e.g. the jaw takes over part of the head
            m = mask(p) * out[src]
            out[src] = out[src] - m
            out[bone] = out.get(bone, 0) + m
        return out

    def occlusion(self, p, n, reach=0.28):
        """cheap ambient occlusion: how close the shape comes again along the normal"""
        o = np.zeros(len(p), dtype=F)
        for i in range(1, 5):
            h = reach * i / 4
            o += np.maximum(h - self.d(p + n * h), 0) / h * (0.6 ** i)
        return np.clip(1 - 0.75 * o, 0.35, 1)


def mesh_sdf(f, lo, hi, vox, adapt=0.0):
    lo, hi = V(*lo) - vox * 3, V(*hi) + vox * 3
    n = np.ceil((hi - lo) / vox).astype(int) + 1
    ax = [lo[i] + np.arange(n[i], dtype=F) * vox for i in range(3)]
    G = np.empty(n, dtype=F)
    YZ = np.stack(np.meshgrid(ax[1], ax[2], indexing="ij"), -1).reshape(-1, 2)
    step_ = max(1, 400000 // len(YZ))
    for i in range(0, n[0], step_):
        xs = ax[0][i:i + step_]
        P = np.empty((len(xs), len(YZ), 3), dtype=F)
        P[..., 0] = xs[:, None]
        P[..., 1:] = YZ
        G[i:i + step_] = f(P.reshape(-1, 3)).reshape(len(xs), n[1], n[2])
    grid = openvdb.FloatGrid(1e3)
    grid.copyFromArray(np.clip(G, -4 * vox, 4 * vox))
    pts, tris, quads = grid.convertToPolygons(0.0, adapt)
    pts = (lo + np.asarray(pts, dtype=F) * vox).astype(F)
    faces = [tuple(int(i) for i in t) for t in tris] + [tuple(int(i) for i in q) for q in quads]
    return pts, faces


def bounds(f, size=4.0, res=48, c=(0, 1, 0)):
    g = np.linspace(-size, size, res * 2, dtype=F)
    P = np.stack(np.meshgrid(g, g, g, indexing="ij"), -1).reshape(-1, 3) + V(*c)
    m = P[f(P) < 2 * size / res]
    pad = size / res
    return m.min(0) - pad, m.max(0) + pad


def grad(f, p, e=0.004):
    n = np.stack([f(p + V(*(e * (i == j) for j in range(3)))) - f(p - V(*(e * (i == j) for j in range(3)))) for i in range(3)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


# ---------------------------------------------------------------- pieces -> one Blender object
class Toy:
    """Collects pieces (vertices, faces, colour, bone weights, gloss) and makes one object out of them."""

    def __init__(self, name):
        self.name, self.pieces, self.zones = name, [], []

    def _put(self, pts, faces, col, w, gloss, n, zone=None):
        """zone: (N, 3) or (3,) palette amounts, or (N, 4) with the shade"""
        self.pieces.append((pts, faces, col, w, gloss, n))
        z = np.zeros((len(pts), 4), dtype=F)
        z[:, 3] = 1
        if zone is not None:
            z[:, :np.shape(zone)[-1]] = zone
        self.zones.append(z)

    def skin(self, s, lo=None, hi=None, adapt=0.0, ao=True, size=4.0):
        if lo is None:
            lo, hi = bounds(s.d, size)
        pts, faces = mesh_sdf(s.d, lo, hi, s.vox, adapt)
        n = grad(s.d, pts)
        col = s.colors(pts)
        shade = np.ones((len(pts), 1), dtype=F)
        if ao:
            a = s.occlusion(pts, n)[:, None]
            dim = a + (1 - a) * np.array([0.42, 0.25, 0.3], dtype=F) * 0.6
            col = col * dim
            shade = dim.mean(1, keepdims=True)
        self._put(pts, faces, col, s.weights(pts), 0, n, np.hstack([s.zones(pts), shade]) if ZONES else None)
        return self

    def shape(self, f, color, bone=None, vox=0.02, gloss=0, adapt=0.3, lo=None, hi=None, size=4.0, paint=None, near=None):
        """one hard-edged piece in one colour. near=(centre, radius) says where to look (faster and finer)"""
        if near is not None:
            c, r = V(*near[0]), near[1]
            lo, hi = c - r, c + r
        elif lo is None:
            lo, hi = bounds(f, size)
        pts, faces = mesh_sdf(f, lo, hi, vox, adapt)
        col, z = np.tile(hexc(color), (len(pts), 1)), np.tile(zone(color, "shape"), (len(pts), 1))
        for c2, mask in paint or []:
            m = mask(pts)[:, None]
            col = col * (1 - m) + hexc(c2) * m
            z = z * (1 - m) + zone(c2, "paint") * m
        self._put(pts, faces, col, {bone: np.ones(len(pts), dtype=F)} if bone else None, gloss, grad(f, pts), z)
        return self

    def ball(self, c, r, color, bone=None, gloss=0, R=None, seg=20):
        """ellipsoid as a plain UV sphere: light, for eyes, nails, spots, berries"""
        r = V(*(r if hasattr(r, "__len__") else (r, r, r)))
        seg = sides(seg, 8)
        rings = max(4 if DETAIL < 1 else 6, seg // 2)
        pts, faces = [(0, 1, 0)], []
        for i in range(1, rings):
            a = math.pi * i / rings
            pts += [(math.sin(a) * math.cos(2 * math.pi * j / seg), math.cos(a), math.sin(a) * math.sin(2 * math.pi * j / seg)) for j in range(seg)]
        pts.append((0, -1, 0))
        ix = lambda i, j: 1 + (i - 1) * seg + j % seg
        for j in range(seg):
            faces.append((0, ix(1, j + 1), ix(1, j)))
            faces.append((len(pts) - 1, ix(rings - 1, j), ix(rings - 1, j + 1)))
            for i in range(1, rings - 1):
                faces.append((ix(i, j), ix(i, j + 1), ix(i + 1, j + 1), ix(i + 1, j)))
        u = np.array(pts, dtype=F)
        p, n = u * r, u / r
        n /= np.linalg.norm(n, axis=1, keepdims=True)
        if R is not None:
            p, n = p @ R.T, n @ R.T
        p = p + V(*c)
        self._put(p.astype(F), faces, np.tile(hexc(color), (len(p), 1)), {bone: np.ones(len(p), dtype=F)} if bone else None, gloss, n, zone(color, "ball"))
        return self

    def dome(self, c, r, color, bone, axis_deg, span=90, seg=22, rings=8):
        """eyelid: a spherical cap whose axis leans back from +z by axis_deg (90 = straight up)"""
        a = math.radians(axis_deg)
        seg, rings = sides(seg), sides(rings, 5)
        R = rot(rx=90 - axis_deg)  # +y axis -> (0, sin a, cos a)
        pts, faces = [(0, 1, 0)], []
        for i in range(1, rings + 1):
            t = math.radians(span) * i / rings
            pts += [(math.sin(t) * math.cos(2 * math.pi * j / seg), math.cos(t), math.sin(t) * math.sin(2 * math.pi * j / seg)) for j in range(seg)]
        ix = lambda i, j: 1 + (i - 1) * seg + j % seg
        for j in range(seg):
            faces.append((0, ix(1, j + 1), ix(1, j)))
            for i in range(1, rings):
                faces.append((ix(i, j), ix(i, j + 1), ix(i + 1, j + 1), ix(i + 1, j)))
        u = np.array(pts, dtype=F) @ R.T
        p = u * r + V(*c)
        self._put(p.astype(F), faces, np.tile(hexc(color), (len(p), 1)), {bone: np.ones(len(p), dtype=F)}, 0, u, zone(color, "dome"))
        return self

    def tube(self, path, r, color, bone=None, seg=10, r1=None, gloss=0):
        """round tube along points"""
        P = np.array(path, dtype=F)
        seg = sides(seg, min(seg, 5))
        r1 = r if r1 is None else r1
        pts, nor, faces = [], [], []
        T = np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1, keepdims=True)
        up = V(0, 0, 1) if abs(T[0][1]) > 0.8 else V(0, 1, 0)
        for i, (q, t) in enumerate(zip(P, T)):
            s = np.cross(up, t); s /= np.linalg.norm(s)
            up = np.cross(t, s)
            rr = r + (r1 - r) * i / (len(P) - 1)
            for j in range(seg):
                a = 2 * math.pi * j / seg
                d = s * math.cos(a) + up * math.sin(a)
                pts.append(q + d * rr); nor.append(d)
            if i:
                for j in range(seg):
                    a0, a1 = (i - 1) * seg + j, (i - 1) * seg + (j + 1) % seg
                    faces.append((a0, a1, a1 + seg, a0 + seg))
        faces.append(tuple(range(seg))[::-1])
        faces.append(tuple(range(len(pts) - seg, len(pts))))
        pts = np.array(pts, dtype=F)
        self._put(pts, faces, np.tile(hexc(color), (len(pts), 1)), {bone: np.ones(len(pts), dtype=F)} if bone else None, gloss, np.array(nor, dtype=F), zone(color, "tube"))
        return self

    def build(self, bones=None):
        """bones: {name: (parent, (x, y, z))}. All bones stand straight up, so in three.js every joint starts unrotated."""
        pts, faces, cols, nor, mats, off = [], [], [], [], [], 0
        groups = {}
        for p, f, c, w, gloss, n in self.pieces:
            pts.append(p); cols.append(c); nor.append(n)
            faces += [tuple(i + off for i in t) for t in f]
            mats += [gloss] * len(f)
            for b, ww in (w or {}).items():
                groups.setdefault(b, []).append((off, ww))
            off += len(p)
        P, C, N = np.concatenate(pts), np.concatenate(cols), np.concatenate(nor)
        B = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
        me = bpy.data.meshes.new(self.name)
        # make sure faces point the same way as their normals
        Nb, Pb = B(N), B(P)
        fixed = []
        for t in faces:
            a, b, c = Pb[t[0]], Pb[t[1]], Pb[t[2]]
            fixed.append(t if np.dot(np.cross(b - a, c - a), Nb[t[0]] + Nb[t[1]] + Nb[t[2]]) >= 0 else t[::-1])
        me.from_pydata([tuple(map(float, v)) for v in Pb], [], fixed)
        used = sorted(set(mats))
        for g in used:
            me.materials.append(material(g))
        me.polygons.foreach_set("material_index", [used.index(g) for g in mats])
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        col = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        col.data.foreach_set("color", np.concatenate([np.clip(C, 0, 1), np.ones((len(C), 1), dtype=F)], 1).ravel())
        if ZONES:
            me.attributes.new("_ZONE", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate(self.zones).astype(F).ravel())
            col = me.color_attributes["Color"]
        me.color_attributes.active_color = col
        me.update()
        me.normals_split_custom_set_from_vertices([tuple(map(float, v)) for v in Nb])
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        if bones:
            arm = bpy.data.armatures.new(self.name + "Rig")
            rig = bpy.data.objects.new(self.name + "Rig", arm)
            bpy.context.scene.collection.objects.link(rig)
            bpy.context.view_layer.objects.active = rig
            bpy.ops.object.mode_set(mode="EDIT")
            for b, (parent, at) in bones.items():
                e = arm.edit_bones.new(b)
                e.head = (at[0], -at[2], at[1])
                e.tail = (at[0], -at[2], at[1] + 0.12)
                e.roll = 0
                if parent:
                    e.parent = arm.edit_bones[parent]
            bpy.ops.object.mode_set(mode="OBJECT")
            missing = set(groups) - set(bones)
            assert not missing, f"{self.name}: no such bones {missing}"
            for b, lst in groups.items():
                vg = ob.vertex_groups.new(name=b)
                for o, ww in lst:
                    ww = np.where(ww < 0.02, 0, ww)
                    q = np.round(ww, 3)
                    for val in np.unique(q):
                        if val > 0:
                            vg.add([int(i) for i in np.nonzero(q == val)[0] + o], float(val), "REPLACE")
            ob.parent = rig
            ob.modifiers.new("Rig", "ARMATURE").object = rig
            print(f"{self.name}: {len(P)} verts, {len(faces)} faces, {len(bones)} bones")
            return rig
        print(f"{self.name}: {len(P)} verts, {len(faces)} faces")
        return ob


GLOSS = {0: ("skin", 0.55, 0.0), 1: ("gloss", 0.12, 0.0), 2: ("glow", 0.6, 1.0)}


def material(g):
    name, rough, glow = GLOSS[g]
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    if glow:
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = glow
    return m


def clear():
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.armatures, bpy.data.materials):
        for x in list(coll):
            coll.remove(x)
