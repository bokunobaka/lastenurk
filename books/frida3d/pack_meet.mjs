// Books that borrow their cast: the models are picked out of the packed files of other books into models-<book>-cast.glb. The source packs are
// only read. What a book has of its own is in blender/<book>.py -> models-<book>.glb (npm run models:set <book>).      node pack_meet.mjs [meet | sleepover]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { mergeDocuments, prune, dedup, unpartition } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { statSync } from "node:fs";

// old name or [old name, new name]: both worlds of "meet" have trees and bushes
const BOOKS = {
  // "Rex ja Frida": the dinosaurs of the Rex books and the people, dragon and garden of the Frida books
  meet: {
    "models-outing.glb": ["fridaLoRig", "crownFridaLo", "fridaPjRig", "castle", "flag", "cloud", "tree", "treePink", "bush", "grass", "flowerPink", "flowerWhite", "flowerBlue", "flowerYellow",
      "tulips", "hedge", "butterfly", "butterflyWing", "roomBed", "curtains", "bed", "blanket", "nightstand", "teddy", "rug", "stool"],
    "models.glb": ["dragonRig", "basket"],
    "../rex3d/models.glb": ["rexRig", "tipiRig", "stellaRig", "ankiRig", "bruunoRig", "palm", "fern", "rock", "volcano", "puddle", "nest", "leaf", ["tree", "dinoTree"], ["bush", "dinoBush"]],
  },
  // "Printsess Frida ööbib Mia juures": the family, Mia, both homes
  sleepover: {
    "models-outing.glb": ["fridaLoRig", "crownFridaLo", "fridaPjRig", "emaRig", "crownEma", "ukuRig", "crownUku", "ukuPjRig", "castle", "flag", "cloud", "houseMia", "houseLenna", "houseKertu", "tree", "treePink", "bush", "grass",
      "flowerPink", "flowerWhite", "flowerBlue", "flowerYellow", "tulips", "hedge", "fence", "lamp", "butterfly", "butterflyWing", "roomBed", "curtains", "curtainsClosed", "bed", "blanket", "nightstand", "lampBed", "rug",
      "teddy", "toybox", "picture", "bookcase", "stool", "chairRoyal", "glassMilk", "bookOpen", "plant"],
    "models.glb": ["miaLoRig", "miaPjRig", "crownMiaLo", "ball"],
    "models-winter.glb": ["stove", "shelfKitchen", "lantern"],
    "models-tooth.glb": ["toothBubble", "toothFoam", "toothSky", "toothBath", "toothMat", "toothTowels", "toothMug", "toothDuck", "toothBrushPink", "toothBrushBlue"],
    "models-doctor.glb": ["clockDoc", "clockHand"],
  },
};

const book = process.argv[2] ?? "meet", PICKS = BOOKS[book], out = `models-${book}-cast.glb`;
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
let all = null;
for (const [file, picks] of Object.entries(PICKS)) {
  const doc = await io.read(file), want = new Map(picks.map((p) => [].concat(p)).map(([a, b = a]) => [a, b]));
  const drop = (n) => { n.listChildren().forEach(drop); n.dispose(); };
  for (const scene of doc.getRoot().listScenes()) for (const n of scene.listChildren()) {
    const name = want.get(n.getName());
    want.delete(n.getName());
    if (name) n.setName(name); else drop(n);
  }
  if (want.size) throw new Error(`${file} has no ${[...want.keys()].join(", ")}`);
  await doc.transform(prune({ keepAttributes: true }));
  if (all) mergeDocuments(all, doc); else all = doc;
}
const [first, ...rest] = all.getRoot().listScenes(); // one scene with everybody
for (const s of rest) { for (const n of s.listChildren()) first.addChild(n); s.dispose(); }
all.getRoot().setDefaultScene(first);
await all.transform(dedup({ propertyTypes: ["Material"] }), unpartition(), prune({ keepAttributes: true }));
all.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(out, all);
console.log(`${out}: ${first.listChildren().length} models, ${(statSync(out).size / 1024).toFixed(0)} KB`);
