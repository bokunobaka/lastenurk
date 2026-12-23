// Fewer triangles for the models of the 3D books, by how big they are ever seen. Used by frida3d/pack.mjs and rex3d/pack.mjs.
// seen.json says how many pixels a metre of each model gets at its nearest in any page (SEEN=... node tools/cost3d.mjs measures it, on the
// biggest iPad); the surface may move by about a pixel there, no more. Colours and the direction of the surface count as shape too.
// Then lighter and lighter lists of triangles over the same corners are added, for when the thing is seen smaller: tools/lod.js picks one.
import { existsSync, readFileSync } from "node:fs";

const PIXELS = 1; // how far the surface may move on the screen
const CAREFUL = { eye: 0.35, glow: 0.6, lace: 0.6, gem: 0.8, tulle: 0.8 }; // part of that: round eyes must stay round, thin flat things keep their shape
// part or times that by model (and material): what bends in JavaScript (tooth.js lays the mouth onto the face) keeps its corners; trees need
// few, and their hundreds of little leaves (satin) become two triangles each when far away
const SPECIAL = [[/^tooth(Mouth|Tongue|Front|New)$/, 0.1], [/^(tree|treePink|bush|hedge|plumTree|zooTree|zooMonkeyTree)$/, 1.5, { satin: 3.5 }], [/^castle$/, 1, { satin: 1.5 }], [/^xmasTree$/, 1, { satin: 2.5 }], [/^sand[A-Z]/, 1.6], [/^spruce(Tall)?$/, 1.5, { satin: 5, lean: 0.3 }], [/^(grass|fern|palm|tulips|flower.*)$/, 1.5]];
// Every model is hundreds of separate pieces lying on each other (a mouth on a face, piping on a skirt, hinges on a door). So that nothing sinks
// into what is under it, some may move only by a part of that:
const BIG = 0.25; // metres: from this size a piece is something that others lie on
const PART = { head: 0.12, body: 0.35, cloth: 0.5, face: 0.12, line: 0.6, rest: 1 };
const MOST = { head: 0.0012, face: 0.0008 }; // metres: a mouth lies half a millimetre above the skin, the pupil a millimetre above the eye
const FACE = /^(m[SO]|brow|eye|white|lash|shut)/; // the bones of the things on a face (blender/head.py)
const PLAIN = /^(tree|treePink|bush|spruce|spruceTall|hedge|plumTree|zoo[A-Z][a-z]+(Baby|Brown|White|Tree)?|dragon)$/; // painted in one piece: no such care
const NEAREST = 700, FARTHEST = 90, UNSEEN = 400; // px per metre: limits, and for models no page showed while measuring
const STEP = 0.6, SAVES = 0.7; // each lighter list is for 0.6 of the size, if it saves three tenths

/** what to put in doc.transform(): `thin` first, then reorder and quantize, then `lighter` */
export function slim(seenFile, { MeshoptSimplifier, compactPrimitive }, layered = true) {
  const seen = existsSync(seenFile) ? JSON.parse(readFileSync(seenFile, "utf8")) : {}, from = new Map(), size = new Map(), bones = new Map();
  const error = (mesh, prim, px) => {
    const mat = prim.getMaterial()?.getName(), [, all = 1, by = {}] = SPECIAL.find(([re]) => re.test(mesh.getName())) ?? [];
    return ((PIXELS * (by[mat] ?? all)) / px) * (CAREFUL[mat] ?? 1);
  };
  const count = (mesh) => mesh.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
  const setList = (prim, list) => prim.setIndices(prim.getIndices().clone().setArray(list));

  function thin(doc) {
    const visit = (node, top) => { // a mesh used by two models: the nearer one counts
      const m = node.getMesh();
      if (m) size.set(m, Math.max(size.get(m) ?? 0, Math.min(NEAREST, Math.max(FARTHEST, seen[top] ?? UNSEEN))));
      if (m && node.getSkin()) bones.set(m, node.getSkin().listJoints().map((j) => j.getExtras().name ?? j.getName()));
      node.listChildren().forEach((c) => visit(c, top));
    };
    for (const scene of doc.getRoot().listScenes()) for (const n of scene.listChildren()) visit(n, n.getName());
    for (const [mesh, px] of size) {
      from.set(mesh, count(mesh));
      for (const prim of mesh.listPrimitives()) {
        const wide = MeshoptSimplifier.getScale(corners(prim).P, 3), list = simpler(pieces(prim, wide, MeshoptSimplifier, layered && !PLAIN.test(mesh.getName()), bones.get(mesh), SPECIAL.find(([re]) => re.test(mesh.getName()))?.[2]?.lean), prim.getIndices().getArray(), error(mesh, prim, px), MeshoptSimplifier);
        if (list) { setList(prim, list); compactPrimitive(prim); }
        prim.setExtras({ wide }); // in metres; the packed numbers have another scale
      }
    }
  }
  function lighter() {
    for (const [mesh, px] of size) {
      const n = count(mesh);
      let least = 0;
      for (const prim of mesh.listPrimitives()) {
        const lists = [prim.getIndices().getArray()], lods = [[Math.round(px), lists[0].length]], parts = pieces(prim, prim.getExtras().wide, MeshoptSimplifier, layered && !PLAIN.test(mesh.getName()), bones.get(mesh), SPECIAL.find(([re]) => re.test(mesh.getName()))?.[2]?.lean);
        for (let at = px; at > FARTHEST; ) {
          at = Math.max(FARTHEST, at * STEP);
          const last = lists.at(-1), list = simpler(parts, last, error(mesh, prim, at), MeshoptSimplifier);
          if (!list || list.length > last.length * SAVES || last.length - list.length < 90) continue;
          lists.push(list);
          lods.push([Math.round(at), list.length]);
        }
        least += lists.at(-1).length / 3;
        const all = new lists[0].constructor(lists.reduce((a, l) => a + l.length, 0));
        lists.reduce((at, l) => (all.set(l, at), at + l.length), 0);
        setList(prim, all);
        prim.setExtras({ lods }); // [px per metre it is good for, how many numbers of the index list], one after another
      }
      console.log(mesh.getName().padEnd(20), `${Math.round(px)} px/m`.padStart(9), String(from.get(mesh)).padStart(8), "->", String(n).padStart(6), "...", least);
    }
  }
  return { thin, lighter };
}

function corners(prim) {
  const pos = prim.getAttribute("POSITION"), nor = prim.getAttribute("NORMAL"), col = prim.getAttribute("COLOR_0"), n = pos.getCount();
  const P = new Float32Array(n * 3), A = new Float32Array(n * 6), e = [];
  for (let i = 0; i < n; i++) {
    P.set(pos.getElement(i, e).slice(0, 3), i * 3);
    if (nor) A.set(nor.getElement(i, e).slice(0, 3), i * 6);
    if (col) A.set(col.getElement(i, e).slice(0, 3).map((v) => Math.sqrt(Math.max(0, v))), i * 6 + 3);
  }
  return { P, A };
}

/** the corners in metres, and for each corner the part of the error its piece allows, and the most metres */
function pieces(prim, wide, simplifier, layered, bones, lean = 0.05) {
  const { P, A } = corners(prim), k = wide / simplifier.getScale(P, 3), n = P.length / 3, I = prim.getIndices().getArray();
  for (let i = 0; i < P.length; i++) P[i] *= k;
  const up = simplifier.generatePositionRemap(P, 3), find = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
  for (let i = 0; i < I.length; i += 3) { up[find(I[i])] = find(I[i + 1]); up[find(I[i + 2])] = find(I[i + 1]); }
  const all = new Map(), of = (i) => { const r = find(i); return all.get(r) ?? all.set(r, { area: 0, first: i, lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9] }).get(r); };
  for (let i = 0; i < I.length; i += 3) {
    const o = of(I[i]), [a, b, c] = [0, 1, 2].map((j) => P.subarray(I[i + j] * 3, I[i + j] * 3 + 3));
    for (const p of [a, b, c]) for (let j = 0; j < 3; j++) { o.lo[j] = Math.min(o.lo[j], p[j]); o.hi[j] = Math.max(o.hi[j], p[j]); }
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    o.area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  const figure = !!bones, joints = prim.getAttribute("JOINTS_0"), mat = prim.getMaterial()?.getName(), part = new Float32Array(n), most = new Float32Array(n);
  for (const o of all.values()) {
    const long = Math.hypot(...o.hi.map((x, j) => x - o.lo[j])), line = long > 6 * (o.area / 6.28 / long); // the radius, if it is a tube
    const bone = figure ? bones[joints.getElement(o.first, [])[0]] : "", on = /^head/.test(bone);
    const kind = !layered ? "rest" : FACE.test(bone) || (figure && mat === "skin" && on && long < BIG) ? "face"
      : figure && mat === "skin" ? (on ? "head" : "body")
      : long > BIG && mat !== "hair" ? "cloth"
      : line && ["metal", "gloss", "pearl"].includes(mat) ? "line" : "rest";
    Object.assign(o, { part: PART[kind], most: MOST[kind] ?? 1 });
  }
  for (let i = 0; i < n; i++) { const o = of(i); part[i] = o.part ?? 1; most[i] = o.most ?? 1; }
  return { P, A, part, most, lean };
}

/** the triangles that are left when the surface may move by `error` metres */
function simpler({ P, A, part, most, lean: N }, list, error, simplifier) {
  const C = 2; // how much the painted colours (belly stripes, shading) count; N = the direction of the surface
  const groups = new Map(); // pieces that may move about as much go together
  for (let i = 0; i < list.length; i += 3) {
    const k = Math.min(error * part[list[i]], most[list[i]]);
    (groups.get(k) ?? groups.set(k, []).get(k)).push(list[i], list[i + 1], list[i + 2]);
  }
  const out = [];
  for (const [k, g] of groups) {
    const [left] = simplifier.simplifyWithAttributes(new Uint32Array(g), P, 3, A, 6, [N, N, N, C, C, C], null, 0, k, ["ErrorAbsolute", "Prune"]);
    for (const i of left) out.push(i);
  }
  return out.length ? list.constructor.from(out) : null; // never thin a thing away
}
