// The Blender models: loaded once, then handed out as cheap clones.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { gatherLods } from "../../tools/lod.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import glb from "../models.glb"; // the whole cast and all the props, shared by every Rex book

const library = new Map();

// soft light along the edges, like a photographed toy
function rim(material, strength) {
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float rimK = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
       outgoingLight += diffuseColor.rgb * rimK * ${strength.toFixed(2)};
       #include <opaque_fragment>`,
    );
  };
  return material;
}
const MATERIALS = {
  skin: rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), 0.7),
  gloss: rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, envMapIntensity: 1.6 }), 0.3),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};

export const ready = new Promise((resolve, reject) => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.parse(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), "", (gltf) => {
    gltf.scene.updateMatrixWorld(true);
    gatherLods(gltf.scene);
    for (const child of [...gltf.scene.children]) {
      child.traverse((o) => {
        if (o.isBone) o.name = o.userData.name ?? o.name; // the loader numbers repeated names: every rig has a "head"
        if (!o.isMesh) return;
        Object.assign(o.userData, { model: child.name, unit: o.getWorldScale(new THREE.Vector3()).x }); // for tools/cost3d.mjs
        o.material = MATERIALS[o.material.name] ?? MATERIALS.skin;
        o.castShadow = o.material !== MATERIALS.glow;
        o.receiveShadow = o.castShadow;
        if (o.isSkinnedMesh) o.frustumCulled = false;
      });
      library.set(child.name, child);
    }
    resolve();
  }, reject);
});

/** a prop in a fresh group (the packed mesh keeps its own scale inside) */
export function prop(name) {
  const src = library.get(name);
  if (!src) throw new Error(`no model "${name}"`);
  const g = new THREE.Group();
  g.name = name;
  g.add(src.clone());
  return g;
}

export function rig(name) {
  const src = library.get(`${name}Rig`);
  if (!src) throw new Error(`no dinosaur "${name}"`);
  return cloneSkinned(src);
}

/** many copies of one prop: list of [x, y, z, scale, turn] */
export function many(name, list, { shadow = true } = {}) {
  const out = new THREE.Group();
  const src = library.get(name);
  src.updateMatrixWorld(true);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  src.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach(([x, y, z, s = 1, turn = 0], i) => {
      m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, turn), new THREE.Vector3(s, s, s)).multiply(o.matrixWorld);
      im.setMatrixAt(i, m);
    });
    im.castShadow = shadow;
    im.receiveShadow = true;
    im.userData = { ...o.userData };
    out.add(im);
  });
  return out;
}
