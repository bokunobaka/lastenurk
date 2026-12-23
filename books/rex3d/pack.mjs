// out/rex.glb (straight from Blender) -> models.glb, shared by all the Rex books:
// fewer triangles (by how near each model is ever seen: tools/slim.mjs), small numbers, meshopt compression
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, weld, compactPrimitive, prune, reorder, quantize } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from "meshoptimizer";
import { statSync } from "node:fs";
import { slim } from "../tools/slim.mjs";

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read("out/rex.glb");
const tris = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
const before = tris();
const { thin, lighter } = slim("seen.json", { MeshoptSimplifier, compactPrimitive }, false);
await doc.transform(dedup(), weld(), thin, prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder, target: "size" }),
  quantize({ pattern: /^(POSITION|COLOR|WEIGHTS|JOINTS|TEXCOORD)(_\d+)?$/, quantizePosition: 14, quantizeColor: 8, quantizeWeight: 8 }));
const after = tris();
await doc.transform(lighter, prune({ keepAttributes: true }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write("models.glb", doc);
console.log(`models.glb: ${before} -> ${after} triangles, ${(statSync("models.glb").size / 1024).toFixed(0)} KB`);
