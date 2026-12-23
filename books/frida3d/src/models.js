// The Blender models: loaded once, then handed out as cheap clones. The materials have the names of MATS in blender/kit.py.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { gatherLods } from "../../tools/lod.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import lacePng from "../lace.png";

const library = new Map();
const { DoubleSide, FrontSide } = THREE;

/** every shader can fade to stone or carry snow on top, so those need no shaders of their own (compiling them would stop the book for seconds) */
const NOSTONE = { value: 0 }, NOSNOW = { value: 0 }, SNOW = { value: 1 };
function stony(material, sh) {
  sh.uniforms.stone = material.userData.stone ?? NOSTONE;
  sh.uniforms.snow = material.userData.snow ?? NOSNOW;
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float stone, snow;").replace("#include <color_fragment>", `#include <color_fragment>
    { float g_ = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.365, 0.43) * (0.35 + g_ * 1.05), stone); }`)
    .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - stone; roughnessFactor = mix(roughnessFactor, 0.95, stone);")
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
    { float up_ = inverseTransformDirection(normal, viewMatrix).y * snow, k_ = smoothstep(0.38, 0.62, up_);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.92, 1.0), k_); roughnessFactor = mix(roughnessFactor, 0.95, k_); metalnessFactor *= 1.0 - k_; }`);
}

/** soft light along the edges (like cloth and skin have), plus extra shader lines */
function rim(material, strength, { tint = "diffuseColor.rgb", extra = "", vertex = false } = {}) {
  material.onBeforeCompile = function (sh) {
    stony(this, sh);
    if (vertex) { // where on the thing this is, before bones move it
      sh.uniforms.unit = { value: this.userData.unit ?? 1 };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest; uniform float unit;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position * unit;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vRest;
        vec3 hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yxz + 19.19); return fract((p.xxy + p.yxx) * p.zyx); }`);
    }
    sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `
      { vec3 V_ = normalize(vViewPosition);
        float rimK = pow(1.0 - saturate(abs(dot(normal, V_))), 3.0);
        outgoingLight += ${tint} * rimK * ${strength.toFixed(2)};
        ${extra} }
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => tint + strength + extra;
  return material;
}
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const lace = new THREE.TextureLoader().load(lacePng);
lace.wrapS = THREE.RepeatWrapping;
lace.anisotropy = 4;

const FLAKES = `
  for (int i = 0; i < 2; i++) { // two layers of flakes, each lights up when it faces the right way
    vec3 q = vRest * (i == 0 ? 150.0 : 260.0), h = hash3(floor(q)), n2 = normalize(normal + (h - 0.5) * 1.5);
    vec3 H_ = normalize(V_ + normalize(vec3(-0.4, 0.75, 0.55)));
    float f = pow(saturate(dot(n2, H_)), 42.0) * smoothstep(0.52, 0.2, length(fract(q) - 0.5));
    outgoingLight += (diffuseColor.rgb * 0.6 + 0.6) * f * 2.2;
  }`;
const MATERIALS = {
  skin: rim(std({ roughness: 0.62 }), 0.5),
  hair: rim(std({ roughness: 0.46 }), 0.55),
  eye: rim(std({ roughness: 0.3 }), 0),
  gloss: rim(std({ roughness: 0.14 }), 0.25),
  satin: rim(std({ roughness: 0.4, side: DoubleSide }), 0.85),
  velvet: rim(std({ roughness: 0.92 }), 0.9),
  glitter: rim(std({ roughness: 0.38, metalness: 0.25, side: DoubleSide }), 0.5, { vertex: true, extra: FLAKES }),
  metal: rim(std({ roughness: 0.24, metalness: 1 }), 0.25),
  gem: rim(std({ roughness: 0.06, metalness: 0.05 }), 0.6, { extra: `
    outgoingLight += diffuseColor.rgb * 0.3;
    vec3 r_ = reflect(-V_, normal);
    outgoingLight += (0.5 + 0.5 * diffuseColor.rgb) * (pow(saturate(dot(r_, normalize(vec3(-0.35, 0.7, 0.6)))), 24.0) * 1.3 + pow(saturate(dot(r_, normalize(vec3(0.6, 0.2, 0.75)))), 40.0) * 0.8);` }),
  pearl: rim(std({ roughness: 0.22 }), 0.7, { tint: "(0.5 + 0.5 * cos(vec3(0.0, 1.6, 3.4) + dot(normal, V_) * 5.0))" }),
  glow: Object.assign(new THREE.MeshBasicMaterial({ vertexColors: true }), { onBeforeCompile(sh) { stony(this, sh); }, customProgramCacheKey: () => "glow" }),
  lace: rim(std({ roughness: 0.8, alphaMap: lace, alphaTest: 0.3, alphaToCoverage: true, side: DoubleSide }), 0.2),
  tulle: rim(std({ roughness: 0.75, transparent: true, opacity: 0.42, depthWrite: false, side: DoubleSide }), 0.8),
};
const SHINY = { eye: 0.18, gloss: 0.9, metal: 1.25, gem: 1.5, pearl: 0.7, glitter: 0.8 }; // how strongly they mirror the surroundings
let shineTex = null;
const glitters = new Map(), snowed = new Map(); // material -> the same with snow on it, kept for good
export function setShine(k, tex) {
  if (tex) shineTex = tex;
  for (const n in SHINY) for (const m of n === "glitter" ? [MATERIALS.glitter, ...glitters.values()] : [MATERIALS[n], ...(snowed.has(MATERIALS[n]) ? [snowed.get(MATERIALS[n])] : [])]) {
    if (tex) { m.envMap = tex; m.needsUpdate = true; }
    m.envMapIntensity = SHINY[n] * k;
  }
}
const CASTS = new Set(["skin", "hair", "satin"]); // beads, crowns and lace are too small to matter in a shadow

/** glitter flakes have a real size, but the packed models are squeezed to small numbers: one material per squeeze */
function glitterFor(unit) {
  const k = unit.toPrecision(3);
  if (!glitters.has(k)) {
    const m = std({ roughness: 0.38, metalness: 0.25, side: DoubleSide });
    m.userData.unit = Number(k);
    rim(m, 0.5, { vertex: true, extra: FLAKES });
    glitters.set(k, m);
  }
  return glitters.get(k);
}

let resolve, reject;
export const ready = new Promise((a, b) => { resolve = a; reject = b; });
/** the models of a book: one or more packed .glb files as bytes; `ready` when all are there */
export const load = (...glbs) => Promise.all(glbs.map(loadOne)).then(resolve, reject);
function loadOne(glb) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return new Promise((done, failed) => loader.parse(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), "", (gltf) => {
    gltf.scene.updateMatrixWorld(true);
    gatherLods(gltf.scene);
    const v = new THREE.Vector3();
    for (const child of [...gltf.scene.children]) {
      child.traverse((o) => {
        if (o.isBone) o.name = o.userData.name ?? o.name; // the loader numbers repeated names: every rig has a "head"
        if (!o.isMesh) return;
        Object.assign(o.userData, { model: child.name, unit: o.getWorldScale(new THREE.Vector3()).x }); // for tools/cost3d.mjs
        const name = o.material.name;
        o.material = MATERIALS[name] ?? MATERIALS.skin;
        if (name === "glitter") o.material = glitterFor(o.isSkinnedMesh ? v.setFromMatrixScale(o.skeleton.boneInverses[0]).x : o.getWorldScale(v).x);
        o.castShadow = CASTS.has(name);
        o.receiveShadow = !["glow", "tulle", "gem"].includes(name);
        if (o.isSkinnedMesh) o.frustumCulled = false;
      });
      library.set(child.name, child);
    }
    done();
  }, failed));
}
export const has = (name) => library.has(name);

/** a prop in a fresh group (the packed mesh keeps its own scale inside) */
export function prop(name) {
  const src = library.get(name);
  const g = new THREE.Group();
  g.name = name;
  if (!src) { console.warn(`no model "${name}"`); return g; }
  g.add(src.clone());
  return g;
}

export function rig(name) {
  let src = library.get(`${name}Rig`);
  if (!src && library.has("fridaRig")) { console.warn(`no figure "${name}"`); src = library.get("fridaRig"); }
  if (!src) throw new Error(`no figure "${name}"`);
  return cloneSkinned(src);
}

/** own copy of a prop's materials, in another colour (k = how much): tint(obj, "#ff9fc8") or only some: ["satin"] */
export function tint(obj, color, only = null) {
  const made = [], c = new THREE.Color(color);
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const name = Object.keys(MATERIALS).find((n) => MATERIALS[n] === o.material);
    if (only ? !only.includes(name) : name === "metal") return;
    const m = o.material.clone();
    m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey;
    m.color.copy(c);
    o.material = m;
    made.push(m);
  });
  return made; // page.trash.push(...made)
}

/** many copies of one prop: list of [x, y, z, scale, turn] */
export function many(name, list, { shadow = true } = {}) {
  const out = new THREE.Group();
  const src = library.get(name);
  if (!src) { console.warn(`no model "${name}"`); return out; }
  src.updateMatrixWorld(true);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  src.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach(([x, y, z, s = 1, turn = 0], i) => {
      m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, turn), new THREE.Vector3(s, s, s)).multiply(o.matrixWorld);
      im.setMatrixAt(i, m);
    });
    im.castShadow = shadow && o.castShadow;
    im.receiveShadow = true;
    im.userData = { ...o.userData };
    out.add(im);
  });
  return out;
}

/** the thing can turn to stone: gives back { value: 0..1 } */
export function stoneable(obj, trash) {
  const stone = { value: 0 }, made = new Map();
  obj.traverse((o) => {
    if (!o.isMesh) return;
    if (!made.has(o.material)) {
      const m = o.material.clone();
      m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey;
      m.userData.stone = stone;
      made.set(o.material, m);
      trash.push(m);
    }
    o.material = made.get(o.material);
  });
  return stone;
}

/** snow lies on everything of this that looks up */
export function snowy(obj) {
  obj.traverse((o) => {
    if (!o.isMesh || !Object.values(MATERIALS).includes(o.material) || o.material === MATERIALS.glow) return;
    if (!snowed.has(o.material)) {
      const m = o.material.clone();
      m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey;
      m.userData.snow = SNOW;
      snowed.set(o.material, m);
    }
    o.material = snowed.get(o.material);
  });
  return obj;
}

export { MATERIALS };
