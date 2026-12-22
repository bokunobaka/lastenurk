// The Blender models (books/rex3d/blender, shared with the Rex books): loaded once at the start, handed out as clones.
//   cast.glb  = the dinosaurs with bones ("rexRig", "tipiRig"...), world.glb = plants, rocks, food, toys...
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import castUrl from './assets/cast.glb?url';
import worldUrl from './assets/world.glb?url';

const library = new Map();

// soft light along the edges, like a photographed toy
export function rim(material, strength) {
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float rimK = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
       outgoingLight += diffuseColor.rgb * rimK * ${strength.toFixed(2)};
       #include <opaque_fragment>`
    );
  };
  material.customProgramCacheKey = () => `rim${strength}`;
  return material;
}

export const MATERIALS = {
  skin: rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), 0.7),
  gloss: rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, envMapIntensity: 1.6 }), 0.3),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};

async function read(url, onProgress) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url, onProgress);
  gltf.scene.updateMatrixWorld(true);
  for (const child of [...gltf.scene.children]) {
    child.traverse((o) => {
      if (o.isBone) o.name = o.userData.name ?? o.name; // the loader numbers repeated names: every rig has a "head"
      if (!o.isMesh) return;
      o.geometry.userData.shared = true; // game.loadArea must never dispose these
      o.material = MATERIALS[o.material.name] ?? MATERIALS.skin;
      o.castShadow = o.receiveShadow = o.material !== MATERIALS.glow;
      if (o.isSkinnedMesh) o.frustumCulled = false;
    });
    library.set(child.name, child);
  }
}

let loading;
/** both files; onProgress(0..1) */
export function loadModels(onProgress = () => {}) {
  const part = [0, 0];
  const step = (i) => (e) => {
    part[i] = e.total ? e.loaded / e.total : 0;
    onProgress((part[0] + part[1]) / 2);
  };
  return (loading ??= Promise.all([read(castUrl, step(0)), read(worldUrl, step(1))]).then(() => onProgress(1)));
}

export const has = (name) => library.has(name);

/** a prop in a fresh group (the packed mesh keeps its own scale inside) */
export function prop(name) {
  const src = library.get(name);
  if (!src) throw new Error(`no model "${name}"`);
  const g = new THREE.Group();
  g.name = name;
  g.add(src.clone());
  return g;
}

/** a dinosaur with its bones: rex, tipi, stella, anki, pteri, bruuno... */
export function rig(name) {
  const src = library.get(`${name}Rig`);
  if (!src) throw new Error(`no dinosaur "${name}"`);
  return cloneSkinned(src);
}

/** many copies of one prop in a few draw calls: list of [x, y, z, scale, turn] */
export function many(name, list, { shadow = true } = {}) {
  const out = new THREE.Group();
  const src = library.get(name);
  if (!src) throw new Error(`no model "${name}"`);
  src.updateMatrixWorld(true);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  src.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach(([x, y, z, s = 1, turn = 0], i) => {
      m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, turn), new THREE.Vector3(s, s, s)).multiply(o.matrixWorld);
      im.setMatrixAt(i, m);
    });
    im.castShadow = shadow;
    im.receiveShadow = true;
    out.add(im);
  });
  return out;
}
