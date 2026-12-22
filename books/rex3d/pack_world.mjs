// out/world.glb (from blender/build_game_world.py) -> the Dino day game's world.glb: every model down to its own number of triangles
// (out/world_budget.json), shared fairly between its materials, then small numbers and meshopt compression.
//   node pack_world.mjs [in.glb budget.json out.glb]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { weld, prune, meshopt, compactPrimitive } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from "meshoptimizer";
import { readFileSync, statSync } from "node:fs";

const [input = "out/world.glb", budget = "out/world_budget.json", output = "../../games/dino-day/src/assets/world.glb"] = process.argv.slice(2);
const budgets = JSON.parse(readFileSync(budget, "utf8"));
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(input);
const tris = (p) => p.getIndices().getCount() / 3;

/** colour edges and the way the light falls count as part of the shape */
function simplify(prim, target) {
  const pos = prim.getAttribute("POSITION"), nor = prim.getAttribute("NORMAL"), col = prim.getAttribute("COLOR_0");
  const n = pos.getCount(), P = new Float32Array(n * 3), A = new Float32Array(n * 6), e = [], v = [];
  for (let i = 0; i < n; i++) {
    P.set(pos.getElement(i, v), i * 3);
    A.set(nor.getElement(i, e).slice(0, 3), i * 6);
    A.set(col.getElement(i, e).slice(0, 3).map(Math.sqrt), i * 6 + 3);
  }
  const [out] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(prim.getIndices().getArray()), P, 3, A, 6, [0.2, 0.2, 0.2, 0.5, 0.5, 0.5], null, Math.round(target) * 3, 0.06, ["Prune"]);
  prim.getIndices().setArray(out);
  compactPrimitive(prim);
}

await doc.transform(weld());
let all = 0;
const line = [];
for (const mesh of doc.getRoot().listMeshes()) {
  const prims = mesh.listPrimitives(), max = budgets[mesh.getName()] ?? 800;
  const n0 = prims.reduce((n, p) => n + tris(p), 0);
  // dense parts are cut first: give each material the square root of its share, never more than it has
  if (n0 > max) {
    let left = max, rest = [...prims].sort((a, b) => tris(a) - tris(b));
    while (rest.length) {
      const p = rest.shift(), w = rest.reduce((s, q) => s + Math.sqrt(tris(q)), Math.sqrt(tris(p)));
      const t = Math.min(tris(p), (left * Math.sqrt(tris(p))) / w);
      if (t < tris(p)) simplify(p, t);
      left -= Math.min(t, tris(p));
    }
  }
  const n1 = prims.reduce((n, p) => n + tris(p), 0);
  all += n1;
  line.push(`${mesh.getName()} ${n1}${n1 > max * 1.15 ? ` (wanted ${max})` : ""}`);
}
await doc.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 12, quantizeNormal: 8, quantizeColor: 8 }));
await io.write(output, doc);
console.log(line.join(", "));
console.log(`${output}: ${line.length} models, ${all} triangles, ${(statSync(output).size / 1024).toFixed(0)} KB`);
