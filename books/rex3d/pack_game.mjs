// A GLB straight from Blender -> a small one for the Dino day game (a tablet): few triangles, small numbers, meshopt compression.
//   node pack_game.mjs in.glb out.glb [--max 8500] [--budget budgets.json] [--error 0.004]
// --max = most triangles per model; --budget = { "model name": triangles, "*": triangles }; --error = how far (share of the model's size)
// the surface may move. Paint edges and `_ZONE` (recolouring) are kept: colours and normals count as part of the shape.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, weld, prune, meshopt, compactPrimitive } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from "meshoptimizer";
import { readFileSync, statSync } from "node:fs";

const files = [], opt = { max: 8500, error: 0.004, budget: null };
for (let a = process.argv.slice(2); a.length; ) {
  const k = a.shift();
  if (k.startsWith("--")) opt[k.slice(2)] = a.shift();
  else files.push(k);
}
const [input, output] = files;
if (!output) throw new Error("node pack_game.mjs in.glb out.glb [--max n] [--budget file.json] [--error e]");
const budgets = opt.budget ? JSON.parse(readFileSync(opt.budget, "utf8")) : {};

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(input);
const count = (m) => m.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
const gloss = (p) => p.getMaterial()?.getName() !== "skin";

/** fewer triangles in one primitive; where colour, light or the bones change counts as detail */
function simplify(prim, target) {
  const pos = prim.getAttribute("POSITION"), n = pos.getCount();
  const nor = prim.getAttribute("NORMAL"), col = prim.getAttribute("COLOR_0");
  const from = [], A = new Float32Array(n * 6), e = [];
  for (let i = 0; i < n; i++) {
    nor?.getElement(i, e); if (nor) A.set(e.slice(0, 3), i * 6);
    col?.getElement(i, e); if (col) A.set(e.slice(0, 3).map(Math.sqrt), i * 6 + 3);
  }
  const P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) P.set(pos.getElement(i, from), i * 3);
  const src = new Uint32Array(prim.getIndices().getArray());
  const [out] = MeshoptSimplifier.simplifyWithAttributes(src, P, 3, A, 6, [0.25, 0.25, 0.25, 0.7, 0.7, 0.7], null, Math.round(target) * 3, Number(opt.error), []);
  prim.getIndices().setArray(out);
  compactPrimitive(prim);
}

await doc.transform(dedup(), weld());
let before = 0, after = 0;
for (const mesh of doc.getRoot().listMeshes()) {
  const max = budgets[mesh.getName()] ?? budgets["*"] ?? Number(opt.max), n0 = count(mesh);
  if (n0 > max) {
    // eyes and teeth are light already and must stay round: the big soft skin gives up most
    const prims = mesh.listPrimitives(), fine = prims.filter(gloss);
    const small = fine.reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
    const keep = Math.min(small, max * 0.3);
    for (const p of prims) {
      const t = p.getIndices().getCount() / 3;
      simplify(p, gloss(p) ? (t * keep) / small : max - keep);
    }
  }
  // _ZONE as bytes
  for (const p of mesh.listPrimitives()) {
    const z = p.getAttribute("_ZONE");
    if (z) z.setArray(Uint8Array.from(z.getArray(), (v) => Math.round(Math.min(1, Math.max(0, v)) * 255))).setNormalized(true);
  }
  before += n0; after += count(mesh);
  console.log(`${mesh.getName().padEnd(16)} ${n0} -> ${count(mesh)}`);
}
await doc.transform(prune({ keepAttributes: true }),
  meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8, quantizeWeight: 8 }));
await io.write(output, doc);
console.log(`${output}: ${before} -> ${after} triangles, ${(statSync(output).size / 1024).toFixed(0)} KB`);
