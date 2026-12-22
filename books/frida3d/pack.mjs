// out/frida.glb (straight from Blender) -> models.glb;   node pack.mjs winter: out/winter.glb -> models-winter.glb
// fewer triangles, small numbers, meshopt compression
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, weld, simplifyPrimitive, prune, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from "meshoptimizer";
import { statSync } from "node:fs";

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const set = process.argv[2] ?? "frida", file = set === "frida" ? "models.glb" : `models-${set}.glb`;
const doc = await io.read(`out/${set}.glb`);
const tris = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
const before = tris();
// the finery is built with as few triangles as it needs; only the soft shapes (skin, hair, velvet, shoes) get thinner.
// The light girls, the family (often all together), the elves and the friends' pyjamas (seen small) are thinned all over.
const THIN = { skin: 0.4, hair: 0.8, velvet: 0.4, gloss: 0.5 };
const LIGHT = { skin: 0.2, hair: 0.42, velvet: 0.3, gloss: 0.35, satin: 0.6, metal: 0.5, pearl: 0.6, glitter: 0.6 };
const TINY = { skin: 0.12, hair: 0.25, velvet: 0.2, gloss: 0.25, satin: 0.35, metal: 0.3, pearl: 0.3 };
function slim() {
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const mat = p.getMaterial()?.getName(), n = m.getName();
    const [table, error] = /Lo$|^(ema|isa|uku|santa|fridaWinter|fridaSwim|liis)/.test(n) ? [LIGHT, 0.0022] : /^elf/.test(n) ? [LIGHT, 0.0035] : /^(mia|lenna|eliise|kertu)Pj/.test(n) ? [TINY, 0.006] : [THIN, 0.0012];
    if (mat in table) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: table[mat], error });
    if (mat !== "lace") p.setAttribute("TEXCOORD_0", null);
  }
}
await doc.transform(dedup(), weld(), slim, prune({ keepAttributes: true }),
  meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8, quantizeWeight: 8 }));
await io.write(file, doc);
for (const m of doc.getRoot().listMeshes()) console.log(m.getName().padEnd(18), m.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0));
console.log(`${file}: ${before} -> ${tris()} triangles, ${(statSync(file).size / 1024).toFixed(0)} KB`);
