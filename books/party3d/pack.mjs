// out/party.glb (straight from Blender) -> models.glb: fewer triangles, small numbers, meshopt compression
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, weld, simplify, prune, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from "meshoptimizer";
import { statSync } from "node:fs";

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read("out/party.glb");
const tris = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
const before = tris();
await doc.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.55, error: 0.0006 }), prune({ keepAttributes: true }),
  meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8, quantizeWeight: 8 }));
await io.write("models.glb", doc);
console.log(`triangles ${before} -> ${tris()}, models.glb ${(statSync("models.glb").size / 1024).toFixed(0)} KB`);
for (const m of doc.getRoot().listMeshes()) if (process.argv.includes("-v")) console.log(m.getName(), m.listPrimitives().map((p) => p.getIndices().getCount() / 3 + ":" + p.listSemantics()).join(" | "));
