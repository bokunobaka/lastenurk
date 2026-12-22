// Shared toolkit for building soft toy-like models from rounded primitives, plus a few generic bits of scenery.
// Everything has the same material as the Blender models (assets.js): smooth, a little shiny, soft light along the edges.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rim, has, prop } from './assets.js';

// shared by every shader that moves by itself; World (world.js) keeps them up to date
export const TIME = { value: 0 };
export const FOCUS = { value: new THREE.Vector3() }; // where the player is
export const LIT = { value: new THREE.Color(1, 1, 1) }; // how bright a white thing is in this place

// only for the few MeshToonMaterials that are still made by hand (World.soften turns them into SoftMaterial)
export const gradient = (() => {
  const data = new Uint8Array([120, 175, 228, 255]);
  const t = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

// a MeshStandardMaterial with the soft edge light; clone() keeps the look
export class SoftMaterial extends THREE.MeshStandardMaterial {
  constructor(params = {}) {
    const { gradientMap, ...rest } = params;
    super({ roughness: 0.6, ...rest });
    this.gradientMap = gradient; // read by code that builds its own toon material from ours
    rim(this, 0.5);
  }
}

const mats = new Map();
export function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  let m = mats.get(key);
  if (!m) mats.set(key, (m = new SoftMaterial({ color, ...extra })));
  return m;
}

const keep = (g) => {
  g.userData.shared = true; // used everywhere: never disposed with an area
  return g;
};
const turned = (points, seg) => keep(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg));

export const SPHERE = keep(new THREE.SphereGeometry(1, 18, 12));
export const SPHERE_LO = keep(new THREE.SphereGeometry(1, 12, 8)); // for small parts: eyes, cheeks, toes
export const CYL = turned([[0, -0.5], [0.94, -0.5], [0.985, -0.485], [1, -0.44], [1, 0.44], [0.985, 0.485], [0.94, 0.5], [0, 0.5]], 26);
export const CONE = turned([[0, -0.5], [0.93, -0.5], [0.985, -0.48], [0.97, -0.44], [0.1, 0.42], [0.06, 0.475], [0, 0.5]], 20);
export const BOX = keep(new RoundedBoxGeometry(1, 1, 1, 1, 0.045));

// add(parent, geometry, color, [x,y,z], [sx,sy,sz])
export function add(parent, geo, color, pos = [0, 0, 0], scale = [1, 1, 1], extra) {
  const m = new THREE.Mesh(geo, color instanceof THREE.Material ? color : mat(color, extra));
  m.position.set(...pos);
  m.scale.set(...(typeof scale === 'number' ? [scale, scale, scale] : scale));
  m.castShadow = true;
  parent.add(m);
  return m;
}
export const ball = (p, c, pos, s) => {
  const sc = typeof s === 'number' ? [s, s, s] : s;
  return add(p, Math.max(sc[0], sc[1], sc[2]) < 0.16 ? SPHERE_LO : SPHERE, c, pos, sc);
};

export const GOLD = 0xffcf3f;
export const ORANGE = 0xff8a3d;

// clouds glow a little by themselves and ignore the fog; World tints them for each time of day
export const CLOUD_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, emissive: 0xffffff, emissiveIntensity: 0.3 });
const CLOUD_PLAIN = CLOUD_MAT.clone();
CLOUD_PLAIN.vertexColors = false;
export const CLOUD_MATS = [CLOUD_MAT, CLOUD_PLAIN];

// a fluffy cloud, about 5 wide
let cloudFit;
export function makeCloud() {
  const root = new THREE.Group();
  root.userData.cloud = true;
  if (has('cloud')) {
    const c = prop('cloud');
    cloudFit ??= 5 / new THREE.Box3().setFromObject(c).getSize(new THREE.Vector3()).x;
    c.scale.setScalar(cloudFit);
    c.traverse((o) => {
      if (!o.isMesh) return;
      o.material = CLOUD_MAT;
      o.castShadow = o.receiveShadow = false;
    });
    root.add(c);
    return root;
  }
  for (const [x, y, s] of [[0, 0, 2.2], [2, -0.2, 1.7], [-2, -0.3, 1.6], [0.8, 0.8, 1.5]])
    add(root, SPHERE, CLOUD_PLAIN, [x, y, 0], [s, s * 0.75, s]).castShadow = false;
  return root;
}

// one wing: a big front lobe and a small back one, lying flat, growing along +x
export const WING = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0.02);
  s.bezierCurveTo(0.05, 0.16, 0.24, 0.2, 0.23, 0.08);
  s.bezierCurveTo(0.23, 0.02, 0.14, 0.0, 0.12, -0.01);
  s.bezierCurveTo(0.2, -0.04, 0.17, -0.17, 0.09, -0.15);
  s.bezierCurveTo(0.04, -0.14, 0.01, -0.06, 0, -0.02);
  return keep(new THREE.ShapeGeometry(s, 5).rotateX(Math.PI / 2));
})();

export function makeButterfly(color) {
  const root = new THREE.Group();
  const wings = [];
  const m = mat(color, { side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.18 });
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    root.add(w);
    add(w, WING, m, [0, 0, 0], [s, 1, 1]).castShadow = false;
    wings.push(w);
  }
  ball(root, 0x5b4a6a, [0, 0, 0], [0.022, 0.022, 0.1]).castShadow = false;
  root.userData.wings = wings;
  return root;
}
