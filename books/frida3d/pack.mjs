// out/frida.glb (straight from Blender) -> models.glb;   node pack.mjs winter: out/winter.glb -> models-winter.glb
// fewer triangles (by how near each model is ever seen: tools/slim.mjs), small numbers, meshopt compression
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, weld, compactPrimitive, prune, reorder, quantize } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from "meshoptimizer";
import { statSync } from "node:fs";
import { slim } from "../tools/slim.mjs";

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const set = process.argv[2] ?? "frida", file = set === "frida" ? "models.glb" : `models-${set}.glb`;
const doc = await io.read(`out/${set}.glb`);
const tris = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
const before = tris();
const noLace = () => {
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) if (p.getMaterial()?.getName() !== "lace") p.setAttribute("TEXCOORD_0", null);
};
const { thin, lighter } = slim("seen.json", { MeshoptSimplifier, compactPrimitive });
await doc.transform(dedup(), noLace, weld(), thin, prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder, target: "size" }),
  quantize({ pattern: /^(POSITION|COLOR|WEIGHTS|JOINTS|TEXCOORD)(_\d+)?$/, quantizePosition: 14, quantizeColor: 8, quantizeWeight: 8 }));
const after = tris();
await doc.transform(lighter, prune({ keepAttributes: true }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(file, doc);
console.log(`${file}: ${before} -> ${after} triangles, ${(statSync(file).size / 1024).toFixed(0)} KB`);
