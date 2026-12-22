// Scenery and props shared by the areas and days: plants, rocks, volcanoes, eggs, nests, party things, camp things, toys...
// The models come from world.glb (books/rex3d/blender/gameprops.py, `npm run game:world` in books/rex3d); every make*() returns a
// fresh group with its origin on the ground and its own scale left at 1. Colour arguments tint the nearly white parts of a model.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { prop, rim, MATERIALS } from './assets.js';
import { add, ball, CYL, TIME } from './models.js';
import { textures } from './fx.js';

// ------------------------------------------------------------------ materials
// leaves nod in the wind: the upper half of a model leans a little, more the higher it is
function windy(m, k, speed = 1) {
  const light = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    light.call(m, sh, r);
    sh.uniforms.time = TIME;
    sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('#include <project_vertex>', /* glsl */ `
      vec4 at = vec4(transformed, 1.0), mid = vec4(0.0, 0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
        at = instanceMatrix * at; mid = instanceMatrix * mid;
      #endif
      at = modelMatrix * at; mid = modelMatrix * mid;
      float lean = max(0.0, at.y - mid.y) * ${k.toFixed(3)}, ph = time * ${speed.toFixed(2)} + dot(at.xz, vec2(0.35, 0.27)) + at.y * ${(k * 6).toFixed(2)};
      at.x += sin(ph * 1.3) * lean;
      at.z += cos(ph * 1.1 + 1.0) * lean * 0.6;
      vec4 mvPosition = viewMatrix * at;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}-wind${k}-${speed}`;
  return m;
}

const soft = (o, k = 0.7) => rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, ...o }), k);
const shiny = { roughness: 0.14, envMapIntensity: 1.6 };
// the materials of world.glb beyond the books' skin / gloss / glow; those with a colour are made once per colour
const MAKE = {
  tint: (o) => soft(o),
  tint2: (o) => soft(o),
  tintGloss: (o) => soft({ ...shiny, ...o }, 0.3),
  tintLeaf: (o) => windy(soft(o), 0.045),
  leaf: (o) => windy(soft(o), 0.045),
  crystal: (o) => soft({ ...shiny, emissive: o.color ?? 0xffffff, emissiveIntensity: 0.32, ...o }, 0.6),
};
for (const k of Object.keys(MAKE)) MATERIALS[k] ??= MAKE[k]({}); // assets.js hands these out by name when it reads the file
const KELP = windy(soft({}), 0.2, 1.1);
const kinds = new Map(Object.keys(MAKE).map((k) => [MATERIALS[k], k]));
const tints = new Map();
function tinted(kind, color) {
  const key = kind + new THREE.Color(color).getHex();
  let m = tints.get(key);
  if (!m) {
    tints.set(key, (m = MAKE[kind]({ color })));
    if (kind !== 'crystal') m.userData.base = MATERIALS[kind]; // bake() may use the colourless one with a colour per copy
    m.userData.shared = true;
  }
  return m;
}

/** a model from world.glb: { tint, tint2 } = its colours, size = number or [x, y, z] */
function model(name, { tint, tint2, size = 1, at } = {}) {
  const g = prop(name);
  if (tint !== undefined || tint2 !== undefined) g.traverse((o) => {
    const kind = o.isMesh && kinds.get(o.material);
    const c = kind === 'tint2' ? tint2 : kind && kind !== 'leaf' ? tint : undefined;
    if (c !== undefined) o.material = tinted(kind, c);
  });
  if (typeof size === 'number') g.scale.setScalar(size);
  else g.scale.set(...size);
  if (at) g.position.set(...at);
  return g;
}

/** the same, inside a root whose scale stays 1 */
function thing(name, opts) {
  const root = new THREE.Group();
  root.add(model(name, opts));
  return root;
}
const meshes = (g) => {
  const out = [];
  g.traverse((o) => o.isMesh && out.push(o));
  return out;
};
const light = (g) => { for (const m of meshes(g)) m.castShadow = false; return g; };
const pick = (list, k) => list[Math.min(list.length - 1, Math.floor((((k % 1) + 1) % 1) * list.length))];
// areas lay everything out with one row of dice: each maker throws as often as it always has, so that nothing moves
const throwAway = (rand, n) => { while (n-- > 0) rand(); };

/** a glow is tested as if it stood half its size nearer, so the ground doesn't cut it with a straight line */
function glowDepth(sh) {
  sh.vertexShader = sh.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', `gl_Position = projectionMatrix * mvPosition;
	vec4 nearer = projectionMatrix * vec4(mvPosition.xyz * (1.0 - min(0.8, 0.5 * length(modelMatrix[0].xyz) / length(mvPosition.xyz))), 1.0);
	gl_Position.z = nearer.z / nearer.w * gl_Position.w;`);
}
export function makeGlow(color, size) {
  const m = new THREE.SpriteMaterial({ map: textures.glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  m.onBeforeCompile = glowDepth;
  m.customProgramCacheKey = () => 'glow';
  const s = new THREE.Sprite(m);
  s.scale.set(size, size, 1);
  return s;
}

// ------------------------------------------------------------------ many things, few draw calls
const whites = new Map();
/** the material without its colour, so that things that differ only in colour share one draw call */
function family(m) {
  if (m.userData.base) return [m.userData.base, m.color];
  if (m.vertexColors || m.map || !m.color || m.isShaderMaterial || m.isMeshToonMaterial) return [m, null];
  const key = [m.type, m.roughness, m.metalness, m.opacity, m.transparent, m.side, m.fog, m.depthWrite, m.blending, m.emissive?.getHex(), m.emissiveIntensity, m.envMapIntensity, m.customProgramCacheKey()].join('|');
  let w = whites.get(key);
  if (!w) {
    w = m.clone();
    w.color.set(0xffffff);
    w.onBeforeCompile = m.onBeforeCompile;
    w.customProgramCacheKey = m.customProgramCacheKey;
    whites.set(key, w);
  }
  return [w, m.color];
}

/** a copy of a painted shape, moved by m, its colours multiplied by `color` */
function painted(geo, m, color) {
  const { position: P, normal: N, color: C } = geo.attributes;
  const n = P.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
  const [r, g, b] = color ? [color.r, color.g, color.b] : [1, 1, 1];
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(p, i * 3);
    v.fromBufferAttribute(N, i).applyNormalMatrix(nm).toArray(q, i * 3);
    c[i * 3] = C.getX(i) * r;
    c[i * 3 + 1] = C.getY(i) * g;
    c[i * 3 + 2] = C.getZ(i) * b;
  }
  const out = new THREE.BufferGeometry().setIndex(Array.from(geo.index.array));
  out.setAttribute('position', new THREE.BufferAttribute(p, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(q, 3));
  out.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return out;
}

// Turns every static mesh under `root` into a few draw calls: copies of the same shape become instances (each with its own colour),
// single shapes are merged per material. Only put things in `root` that never move, are never tapped and are plain meshes.
// `cast` = how far from the middle things still throw a shadow.
export function bake(root, { cast: far = 25 } = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const list = [];
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    box.expandByPoint(v.setFromMatrixPosition(m));
    if (o.isInstancedMesh) { // e.g. the flags of a banner
      for (let i = 0; i < o.count; i++) {
        const one = new THREE.Matrix4();
        o.getMatrixAt(i, one);
        const color = o.instanceColor && new THREE.Color().fromArray(o.instanceColor.array, i * 3);
        list.push({ o, m: one.premultiply(m), x: v.x, z: v.z, color });
      }
    } else list.push({ o, m, x: v.x, z: v.z });
  });
  const wide = !box.isEmpty() && Math.max(box.max.x - box.min.x, box.max.z - box.min.z) > 100; // a long world: cut in pieces, only those in view are drawn
  const groups = new Map();
  for (const it of list) {
    const { o, x, z } = it;
    const [base, color] = family(o.material);
    it.color ??= color;
    const cast = o.castShadow && (wide || Math.hypot(x, z) < far); // far trees throw no shadow anybody sees
    const cell = wide ? `${Math.floor(x / 60)},${Math.floor(z / 45)}` : '';
    const key = [o.geometry.uuid, base.uuid, cast, o.receiveShadow, cell].join('|');
    if (!groups.has(key)) groups.set(key, { base, cast, recv: o.receiveShadow, items: [] });
    groups.get(key).items.push(it);
  }
  const out = new THREE.Group();
  out.position.copy(root.position);
  out.rotation.copy(root.rotation);
  out.scale.copy(root.scale);
  const white = new THREE.Color(1, 1, 1);
  const singles = new Map();
  for (const { base, cast, recv, items } of groups.values()) {
    const geo = items[0].o.geometry;
    if (base.vertexColors && geo.attributes.color && geo.index && geo.attributes.position.count * items.length < 9000) {
      // painted models with few copies: written into one big mesh, their colour mixed into the paint
      const key = `painted|${base.uuid}|${cast}|${recv}|${wide && `${Math.floor(items[0].x / 60)},${Math.floor(items[0].z / 45)}`}`;
      if (!singles.has(key)) singles.set(key, { material: base, cast, recv, geos: [] });
      for (const { m, color } of items) singles.get(key).geos.push(painted(geo, m, color));
      continue;
    }
    if (items.length === 1 && !geo.userData.shared) {
      const { o, m } = items[0];
      const key = `${o.material.uuid}|${cast}|${recv}`;
      if (!singles.has(key)) singles.set(key, { material: o.material, cast, recv, geos: [] });
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color' && o.material.vertexColors)) g.deleteAttribute(k);
      singles.get(key).geos.push(g.applyMatrix4(m));
      continue;
    }
    const im = new THREE.InstancedMesh(geo, base, items.length);
    const coloured = items.some((i) => i.color);
    items.forEach((it, i) => {
      im.setMatrixAt(i, it.m);
      if (coloured) im.setColorAt(i, it.color ?? white);
    });
    im.castShadow = cast;
    im.receiveShadow = recv;
    out.add(im);
  }
  for (const b of singles.values()) {
    const m = new THREE.Mesh(mergeGeometries(b.geos), b.material);
    m.castShadow = b.cast;
    m.receiveShadow = b.recv;
    out.add(m);
  }
  return out;
}

// ------------------------------------------------------------------ plants
export function makeFern(rand = Math.random, s = 1) {
  const k = rand();
  throwAway(rand, (6 + ((k * 3) | 0)) * 2);
  return light(thing(k < 0.55 ? 'fernA' : 'fernB', { size: s * (0.98 + k * 0.2) }));
}

export function makePalm(rand = Math.random, h = 4) {
  const k = rand();
  const [name, tall] = k < 0.5 ? ['palmA', 4.4] : k < 0.76 ? ['palmC', 4.2] : ['palmB', 4.0];
  return thing(name, { size: h / tall });
}

// tall prehistoric conifers: two firs and a monkey puzzle
export function makeConifer(rand = Math.random, h = 6, color = 0x2f9e5b) {
  const k = h * 7.13;
  const c = new THREE.Color(color).offsetHSL((((k * 3) % 1) - 0.5) * 0.04, 0, (((k * 5) % 1) - 0.4) * 0.06).getHex();
  return thing(pick(['coniferA', 'coniferB', 'coniferC', 'coniferA'], k), { tint: c, size: h / 6 });
}

const GREENS = [0x5cc561, 0x74cf5c, 0x4fbb68];
export function makeBigTree(rand = Math.random, h = 5, color) {
  const k = rand();
  return thing(pick(['treeA', 'treeB', 'treeC'], k * 7.7), { tint: color ?? pick(GREENS, k), size: h / 5 });
}

/** berry = the colour of the berries, 0 = none */
export function makeBush(berry = 0xff4d6d, rand = Math.random) {
  const k = rand();
  if (berry) throwAway(rand, 13);
  const g = thing(k < 0.5 ? 'bushA' : 'bushB', { tint: berry || 0x7fd06a });
  if (!berry) for (const m of meshes(g)) if (kinds.get(m.material) !== 'leaf') m.visible = false;
  return g;
}

export function makeFlowerBush(color = 0xff9fd0) {
  return thing('bushFlower', { tint: color });
}

export function makeMushroom(color = 0xff6b6b, s = 1) {
  return thing('shroom', { tint: color, size: s });
}

// kind: 'daisy', 'round' or 'tulip'
export function makeFlower(color = 0xff8fc0, s = 1, kind = 'daisy') {
  return light(thing({ daisy: 'flowerDaisy', round: 'flowerRound', tulip: 'tulip' }[kind], { tint: color, size: s }));
}

export function makeGrass(s = 1) {
  return light(thing('grassTuft', { size: s }));
}

// big jungle leaves; kind: 'ears' (2 high), 'banana' (3.4 high), 'bamboo' (5 high)
export function makeJunglePlant(kind = 'ears', s = 1) {
  return thing({ ears: 'bigLeaf', banana: 'banana', bamboo: 'bamboo' }[kind], { size: s });
}

/** hangs down from y = 0, 4 long */
export function makeVine(len = 4) {
  return light(thing('vine', { size: [1, len / 4, 1] }));
}

/** a flower as big as a seat; userData.bloom = the petals: scale them to open and close */
export function makeGiantFlower(color = 0xff6f94, s = 1) {
  const root = thing('jungleFlowerLeaves', { size: s });
  const bloom = new THREE.Group();
  bloom.add(model('jungleFlower', { tint: color, size: s }));
  root.add(bloom);
  root.userData.bloom = bloom;
  return root;
}

export const makeReeds = (s = 1) => light(thing('reeds', { size: s }));
export const makeLilyPad = (s = 1) => light(thing('lily', { size: s }));
export const makeStump = (s = 1) => thing('stump', { size: s });

export function makeRock(color = 0x9aa3ad, s = 1, rand = Math.random) {
  const k = rand(), a = rand(), b = rand();
  const g = thing(pick(['rockA', 'rockB', 'rockC'], k), { tint: color, size: [s * (0.95 + b * 0.25), s * (0.9 + a * 0.35), s] });
  g.children[0].rotation.y = a * 6.3;
  return g;
}

export function makeBoulder(color = 0x8e98a3, s = 1.6, moss = true) {
  const g = thing('boulder', { tint: color, size: s });
  if (moss) g.add(model('mossCap', { size: s }));
  return g;
}

/** a stone gate to walk through: 6 wide, 4.3 high */
export const makeArch = (color = 0x9aa0b0, s = 1) => thing('arch', { tint: color, size: s });
/** a striped desert table mountain */
export const makeMesa = (h = 8, w = 5) => thing('mesa', { size: [w, h, w] });
export const makeStalagmite = (color = 0x9a8a90, h = 1.6, r = 0.5) => thing('stalagmite', { tint: color, size: [r * 2, h, r * 2] });
/** one big soft rock for a ring of cave wall: r = half width, h = height */
export const makeCaveWall = (color = 0x8a7a80, r = 2.6, h = 5) => thing('caveWall', { tint: color, size: [r, h / 1.4, r] });

export function makeCrystal(color = 0x6ad7ff, s = 1) {
  return thing('crystals', { tint: color, size: s });
}

// ------------------------------------------------------------------ the big picture
/** userData.lava = the glowing streams */
export function makeVolcano(h = 14, lava = true) {
  const root = light(thing('volcano', { size: h }));
  if (lava) {
    const streams = model('lava', { size: h });
    root.add(streams);
    root.userData.lava = streams;
    const gl = makeGlow(0xff7a2e, h * 0.9);
    gl.position.set(0, h + 1, 0);
    root.add(gl);
  }
  return root;
}

export function makeMountains(rand, n, radius, y = -1) {
  const root = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI;
    const r = radius + rand() * 8;
    const h = 12 + rand() * 14;
    const w = 12 + rand() * 9;
    const m = prop(['mountainA', 'mountainB', 'mountainC'][i % 3]).children[0]; // plain meshes: areas may give them another material
    m.castShadow = m.receiveShadow = false;
    m.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r - 6), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.7), new THREE.Vector3(w, h, w)));
    root.add(m);
  }
  return root;
}

// ------------------------------------------------------------------ eggs, nests, gems
/** the pattern (dots, zigzag or swirls) goes with the colour of the spots */
export function makeEgg(main = 0xfff1d6, spot = 0x6fd06f, s = 1) {
  const root = thing(['eggDots', 'eggZig', 'eggSwirl'][(spot ^ (spot >> 8) ^ (spot >> 16)) % 3], { tint: main, tint2: spot, size: s });
  root.userData.shell = meshes(root).find((m) => m.material.userData.base === MATERIALS.tintGloss);
  return root;
}

export function makeNest(r = 1.4) {
  const big = r > 1.6;
  const k = r / (big ? 2.1 : 1.25);
  return thing(big ? 'nestL' : 'nestS', { size: [k, 1, k] });
}

export function makeAmber(color = 0xffb21f) {
  const root = thing('amber', { tint: color });
  root.userData.gem = meshes(root)[0];
  const gl = makeGlow(0x7a5520, 2.4);
  gl.position.y = 0.55;
  root.add(gl);
  root.userData.glow = gl;
  return root;
}

// a three-toed footprint lying flat; its colour and see-through are in userData.mat
export function makeFootprint(color = 0x6fd06f, size = 1) {
  const root = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false });
  const p = prop('print').children[0];
  p.material = m;
  p.castShadow = p.receiveShadow = false;
  p.applyMatrix4(new THREE.Matrix4().makeScale(size, 0.4, size));
  p.position.y += 0.03;
  root.add(p);
  root.userData.mat = m;
  return root;
}

// ------------------------------------------------------------------ food
export const makeLeafBundle = () => thing('leafBundle');
export const makeBerry = (color = 0x5b6bff) => thing('berries', { tint: color });
export const makeFish = (color = 0x4ab0ff) => thing('fish', { tint: color });
export const makeBowl = (color = 0xc9a07a) => thing('bowl', { tint: color });
export const makeCoconut = () => thing('coconut');
export const makeWatermelon = () => thing('watermelon');
export const makeJuice = () => thing('juice');
/** more to eat from the books: 'apple', 'carrot', 'broccoli', 'strawberry', 'slice', 'soup', 'leaf', 'berryRed', 'berryBlue' */
export const makeTreat = (name, s = 1) => thing(name, { size: s });

export function makeStonePot() {
  const root = thing('pot');
  const soup = add(root, CYL, new THREE.MeshStandardMaterial({ color: 0xb86bd9, ...shiny }), [0, 0.98, 0], [0.66, 0.04, 0.66]);
  soup.castShadow = false;
  soup.receiveShadow = true;
  root.userData.soup = soup;
  return root;
}

// ------------------------------------------------------------------ fire and light
// a flame = a drop of light, 1 high and round its own middle; it licks upwards by itself, areas also stretch it (userData.flame[i].scale)
const DROP = (() => {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    pts.push(new THREE.Vector2(i === 0 || i === 12 ? 0.0001 : Math.sin(u ** 0.58 * Math.PI) ** 0.85, u - 0.5));
  }
  const g = new THREE.LatheGeometry(pts, 14);
  g.userData.shared = true;
  return g;
})();
function flameMaterial(low, high, side = THREE.FrontSide) {
  const m = new THREE.MeshBasicMaterial({ side });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.time = TIME;
    sh.uniforms.low = { value: new THREE.Color(low) };
    sh.uniforms.high = { value: new THREE.Color(high) };
    sh.vertexShader = 'uniform float time;\nvarying float vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
      vec3 transformed = position;
      vUp = position.y + 0.5;
      vec4 mid = vec4(0.0, 0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
        mid = instanceMatrix * mid;
      #endif
      mid = modelMatrix * mid;
      float ph = time * 8.0 + dot(mid.xz, vec2(3.1, 2.3)), top = vUp * vUp;
      transformed.x += (sin(ph - vUp * 4.0) * 0.32 + sin(ph * 0.61) * 0.16) * top;
      transformed.z += cos(ph * 0.83 - vUp * 3.0) * 0.26 * top;
      transformed.xz *= 1.0 + 0.09 * sin(ph * 1.4 - vUp * 7.0);
      transformed.y += 0.1 * sin(ph * 1.27) * top;`);
    sh.fragmentShader = 'uniform vec3 low, high;\nvarying float vUp;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = mix(low, high, smoothstep(0.1, 0.85, vUp));');
  };
  m.customProgramCacheKey = () => `flame${low}-${high}`;
  return m;
}
// the outer flame shows its far side only, so the bright heart is seen inside it
const OUTER = flameMaterial(0xffb52e, 0xff5a1f, THREE.BackSide);
const HEART = flameMaterial(0xfff8cf, 0xffd23f);
const LICK = flameMaterial(0xffd84a, 0xff7a26);

export function makeFlame(size = 1) {
  const root = new THREE.Group();
  const drop = (m, pos, scale) => {
    const f = add(root, DROP, m, pos.map((v) => v * size), scale.map((v) => v * size));
    f.castShadow = false;
    return f;
  };
  const f1 = drop(OUTER, [0, 0.3, 0], [0.24, 0.6, 0.24]);
  const f2 = drop(HEART, [0, 0.2, 0], [0.13, 0.4, 0.13]);
  if (size > 0.8) {
    drop(LICK, [-0.19, 0.15, 0.05], [0.085, 0.28, 0.085]);
    drop(LICK, [0.18, 0.12, 0.08], [0.07, 0.22, 0.07]);
  }
  const gl = makeGlow(0xffa94d, 2.8 * size);
  gl.position.y = 0.4 * size;
  root.add(gl);
  root.userData.flame = [f1, f2];
  root.userData.glow = gl;
  return root;
}

export function makeTorch() {
  const root = thing('torch');
  const f = makeFlame(1);
  f.position.y = 1.7;
  f.visible = false;
  root.add(f);
  root.userData.fire = f;
  return root;
}

export function makeCampfire() {
  const root = thing('campfire');
  const fire = makeFlame(1.5);
  fire.visible = false;
  root.add(fire);
  root.userData.fire = fire;
  return root;
}

/** a paper lantern hanging from y = 0; userData.glow */
export function makeLantern(color = 0xffb347) {
  const root = light(thing('lanternGlass', { tint: color }));
  root.add(light(model('lanternFrame')));
  const gl = makeGlow(color, 1.7);
  gl.position.y = -0.42;
  root.add(gl);
  root.userData.glow = gl;
  return root;
}

// ------------------------------------------------------------------ party
export function makeBalloon(color) {
  const root = thing('balloon', { tint: color });
  root.userData.body = meshes(root).find((m) => m.material.userData.base);
  return root;
}

export const makePresent = (color = 0xff5fae, ribbon = 0xffe066) => thing('present', { tint: color, tint2: ribbon });
export const makeConfettiPile = () => makePresent();

export function makeCake() {
  const root = thing('cake');
  const flames = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const f = makeFlame(0.45);
    f.position.set(Math.cos(a) * 0.3, 1.22, Math.sin(a) * 0.3);
    f.visible = false;
    root.add(f);
    flames.push(f);
  }
  root.userData.flames = flames;
  return root;
}

// bunting: a rope that hangs a little, from -width/2 to width/2 at y = 0, with n flags
export function makeBanner(colors = [0xff5fae, 0xffd23f, 0x6ad7ff, 0x7be37a], n = 8, width = 8) {
  const root = new THREE.Group();
  const sag = width * 0.045;
  const y = (x) => -sag * (1 - (2 * x / width) ** 2);
  const pts = Array.from({ length: 17 }, (_, i) => new THREE.Vector3((i / 16 - 0.5) * width, y((i / 16 - 0.5) * width), 0));
  const rope = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.035, 5);
  add(root, rope, 0xfff3d8).castShadow = false;
  const src = prop('pennant').children[0];
  const flags = new THREE.InstancedMesh(src.geometry, MATERIALS.tint, n);
  const m = new THREE.Matrix4(), c = new THREE.Color(), k = Math.min(1.15, (width / n) * 1.9);
  src.updateMatrix();
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * (width - 0.6);
    m.makeRotationZ(Math.atan((8 * sag * x) / (width * width))).scale(new THREE.Vector3(k, k, k)).setPosition(x, y(x), 0).multiply(src.matrix);
    flags.setMatrixAt(i, m);
    flags.setColorAt(i, c.set(colors[i % colors.length]));
  }
  flags.receiveShadow = true;
  root.add(flags);
  return root;
}

/** a fat star round its own middle, 0.6 high */
export const makeStar = (color = 0xffd23f, s = 1) => thing('starShape', { tint: color, size: s });

// ------------------------------------------------------------------ bones and fossils
export const makeBone = (color = 0xfff3d6, len = 0.8) => thing('bone', { tint: color, size: [len / 0.8, 1 + (len / 0.8 - 1) * 0.5, 1 + (len / 0.8 - 1) * 0.5] });
export const makeSkull = (color = 0xfff3d6) => thing('skull', { tint: color });
export const makeRibs = (color = 0xfff3d6) => thing('ribs', { tint: color });

/** a whole standing dinosaur skeleton, 3.9 high, looking at +z; userData.parts = [skull, body, tail, legs] */
export function makeSkeleton(color = 0xfff3d6) {
  const root = new THREE.Group();
  const parts = ['skull', 'skelBody', 'skelTail', 'skelLegs'].map((n) => {
    const g = new THREE.Group();
    g.add(model(n, n === 'skull' ? { tint: color, size: 1.75, at: [0, 2.3, 2.1] } : { tint: color }));
    root.add(g);
    return g;
  });
  root.userData.parts = parts;
  return root;
}

// ------------------------------------------------------------------ sea
/** a clam: userData.lid turns round x to open, userData.pearl is inside */
export function makeShell(color = 0xffb3d9) {
  const root = thing('clamBottom', { tint: color });
  const lid = new THREE.Group();
  lid.position.set(0, 0.22, -0.35);
  lid.add(model('clamLid', { tint: color }));
  root.add(lid);
  root.userData.lid = lid;
  root.userData.top = meshes(lid)[0];
  const pearl = add(root, ball(new THREE.Group(), 0xffffff, [0, 0, 0], 0.2).geometry, new THREE.MeshStandardMaterial({ color: 0xfff6fb, ...shiny, emissive: 0xffd9ec, emissiveIntensity: 0.25 }), [0, 0.24, 0.02], 0.13);
  pearl.visible = false;
  root.userData.pearl = pearl;
  return root;
}

export const makeAmmonite = (color = 0xd9a06a) => thing('ammonite', { tint: color });
export const makeStarfish = (color = 0xff8a5c, s = 1) => thing('starfish', { tint: color, size: s });
/** soft fingers that sway: fingers, cushion */
export const makeAnemone = (color = 0xff8fc7, foot = 0xc9a6ff, s = 1) => thing('anemone', { tint: color, tint2: foot, size: s });

export function makeCoral(color = 0xff7aa8, rand = Math.random) {
  const k = rand(), h = rand();
  throwAway(rand, 3);
  return thing(pick(['coralA', 'coralB', 'coralC'], k), { tint: color, size: [0.95, 0.75 + h * 0.4, 0.95] });
}

/** sways by itself; userData.segs is empty now and stays for the areas that turned the pieces */
export function makeSeaweed(rand = Math.random, h = 1.8) {
  const root = light(thing('kelp', { size: h / 1.8 }));
  for (const m of meshes(root)) m.material = KELP;
  root.userData.segs = [];
  return root;
}

/** userData.lid turns round x to open; the treasure is inside */
export function makeChest() {
  const root = thing('chest');
  const lid = new THREE.Group();
  lid.position.set(0, 0.9, -0.5);
  lid.add(model('chestLid'));
  root.add(lid);
  root.userData.lid = lid;
  return root;
}

// ------------------------------------------------------------------ camp + circus + band
export function makeTent(color = 0xff9a4d, stripe = 0xffffff) {
  const root = thing('tentCloth', { tint: color });
  root.add(model('tentStripe', { tint: stripe }), model('tentBits'));
  return root;
}

export const makeLog = () => thing('log');
export const makeBridgeLog = (len = 6) => thing('bridgeLog', { size: [len / 7, 1, 1] });
export const makeBall = (color) => thing('ball', { tint: color });

export function makeDrum(color = 0xe84545) {
  const root = thing('drumBody', { tint: color });
  const top = new THREE.Group();
  top.add(model('drumTop'));
  root.add(top);
  root.userData.top = top;
  return root;
}

export const makeHorn = () => thing('horn');
export const makeMaraca = () => thing('maraca');

/** a xylophone of bones, 2.4 wide; userData.keys = 7 groups (deep to high), userData.colors */
export function makeXylophone() {
  const root = thing('xyloFrame');
  const colors = [0xff5c7a, 0xff9a4d, 0xffd23f, 0x6fd06f, 0x5ac8f5, 0x7a8cff, 0xc78bff];
  root.userData.colors = colors;
  root.userData.keys = colors.map((c, i) => {
    const k = new THREE.Group();
    k.position.set(-0.99 + i * 0.33, 0.55, 0);
    k.add(model('xyloBar', { tint: c, size: [1.25, 1, 1.12 - i * 0.075] }));
    root.add(k);
    return k;
  });
  return root;
}

export function makeHoop() {
  const root = thing('hoopRing', { tint: 0xff8a2e });
  root.add(model('hoopFoot'));
  // little flames all round the ring, one big one on top
  const fire = makeFlame(1.4);
  fire.position.set(0, 3.8, 0);
  const n = 11;
  const ring = new THREE.InstancedMesh(DROP, LICK, n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const a = -0.85 + ((Math.PI + 1.7) * i) / (n - 1);
    const s = 0.42 + 0.12 * (i % 2);
    m.makeScale(s * 0.34, s, s * 0.34).setPosition(Math.cos(a) * 1.45, Math.sin(a) * 1.45 - 1.4 + s * 0.42, 0);
    ring.setMatrixAt(i, m);
  }
  fire.add(ring);
  fire.visible = false;
  root.add(fire);
  root.userData.fire = fire;
  root.userData.ring = meshes(root)[0];
  return root;
}

export const makeThrone = () => thing('throne');
export const makeStage = (w = 7, d = 4) => thing('stage', { size: [w / 7, 1, d / 4] });
export const makeFenceSection = (len = 2.2) => thing('fence', { size: [len / 2.2, 1, 1] });
/** three coloured arrow boards on a post / a plain board to hang a picture on (board middle at y 1.05, z 0.13) */
export const makeSignPost = () => thing('signPost');
export const makeSignBoard = () => thing('signBoard');
export const makeTable = () => thing('stoneTable'); // round, top at 1.04, radius 2.45
export const makeWoodTable = () => thing('woodTable'); // 5.6 x 2.2, top at 0.66
export const makeHay = (s = 1) => thing('hay', { size: s });
export const makeHayBed = (r = 1.7) => thing('hayBed', { size: [r / 1.7, 1, r / 1.7] });
export const makeBasket = (s = 1) => thing('basket', { size: s });

// ------------------------------------------------------------------ water play
export function makeDuck(color = 0xffdc3d) {
  const root = thing('duckBody', { tint: color });
  root.add(model('duckBeak', { tint: 0xff8a1f }), model('duckEyes', { tint: 0x2b2236 }));
  return root;
}

export const makeSwimRing = () => thing('swimRing');
export const makeBeachBall = () => thing('beachBall');
export const makeRaft = () => thing('raft');
export const makeSandcastle = (s = 1) => thing('sandcastle', { size: s });

/** 2.8 wide; color = the water (or mud) */
export const makePuddle = (color = 0x8fdcff, s = 1) => light(thing('puddle', { tint: color, size: s }));

/** a pool with a ring of stones, r = the outside; userData.water */
export function makePond(r = 1.5, color = 0x7fdcff) {
  const k = r / 1.5;
  const root = thing('pondRing', { size: [k, 0.6 + 0.4 * k, k] });
  const water = add(root, CYL, new THREE.MeshStandardMaterial({ color, ...shiny, emissive: color, emissiveIntensity: 0.18 }), [0, 0.1, 0], [1.2 * k, 0.08, 1.2 * k]);
  water.castShadow = false;
  water.receiveShadow = true;
  root.userData.water = water;
  return root;
}

// ------------------------------------------------------------------ snow and ice
export function makeSnowflake() {
  const root = thing('flake', { tint: 0xd6f0ff });
  root.add(makeGlow(0xcfeaff, 2.4));
  return root;
}

export const makeSnowTree = (rand = Math.random, h = 5) => thing(pick(['snowTreeA', 'snowTreeB'], h * 7.13), { size: h / 5 });
export const makeSnowPile = (s = 1) => thing('snowPile', { size: s });
export const makeSnowball = (s = 1) => thing('snowball', { size: s });
export const makeIgloo = (s = 1) => thing('igloo', { size: s });

/** userData.parts = body, head, tail, scarf, hat, eyes: all hidden at first */
export function makeSnowDino() {
  const root = new THREE.Group();
  const parts = {};
  for (const k of ['body', 'head', 'tail', 'scarf', 'hat', 'eyes']) {
    parts[k] = thing(`snow${k[0].toUpperCase()}${k.slice(1)}`);
    parts[k].visible = false;
    root.add(parts[k]);
  }
  root.userData.parts = parts;
  return root;
}

// ------------------------------------------------------------------ the home valley and its playground
export const makeCaveHome = (s = 1) => thing('caveHome', { size: s }); // 14 wide, 8 high, a round door at +z
export const makeDen = (s = 1) => thing('den', { size: s }); // the pet's little home: 3 wide, door at +z
export const makePerch = () => thing('perch'); // a rock table, top at 3.7
export const makeLectern = () => thing('lectern'); // a stone desk with the open fossil book, faces +z
export const makeCamera = () => thing('camera'); // on three legs, looks at +z

/** 2.6 high: up the steps at the back (z = -3), down to z = 3 */
export const makeSlide = () => thing('slide');

/** a trampoline: userData.cap squashes from its own bottom, its top is 1.55 high and 1.2 wide */
export function makeBouncyMushroom(color = 0xff6b8a, s = 1) {
  const root = thing('bounceStem', { size: s });
  const cap = new THREE.Group();
  cap.position.y = 0.85 * s;
  cap.add(model('bounceCap', { tint: color, size: s }));
  root.add(cap);
  root.userData.cap = cap;
  return root;
}

/** userData.plank turns round z; the seats are at x = +-1.9 */
export function makeSeesaw() {
  const root = thing('seesawFoot');
  const plank = new THREE.Group();
  plank.position.y = 0.56;
  plank.add(model('seesawPlank'));
  root.add(plank);
  root.userData.plank = plank;
  return root;
}

/** userData.seat turns round x; the seat hangs 2.1 below it */
export function makeSwing() {
  const root = thing('swingFrame');
  const seat = new THREE.Group();
  seat.position.y = 2.87;
  seat.add(model('swingSeat'));
  root.add(seat);
  root.userData.seat = seat;
  return root;
}

/** userData.tube turns; looks along +z, joint at y = 1.25 */
export function makeTelescope() {
  const root = thing('telescopeFoot');
  const tube = new THREE.Group();
  tube.position.y = 1.25;
  tube.rotation.x = -0.45;
  tube.add(model('telescope'));
  root.add(tube);
  root.userData.tube = tube;
  return root;
}

/** userData.wheel turns round z */
export function makePinwheel(s = 1) {
  const root = thing('pinwheelStick', { size: s });
  const wheel = new THREE.Group();
  wheel.position.set(0, 1.5 * s, 0.06 * s);
  wheel.add(model('pinwheel', { size: s }));
  root.add(wheel);
  root.userData.wheel = wheel;
  return root;
}

// ------------------------------------------------------------------ the big sights of the places
export const makeBigTop = (s = 1) => thing('bigTop', { size: s }); // the circus tent: 19 wide, 11 high, door at +z (z = 9)
export const makePodium = (color = 0x4bb9f0, s = 1) => thing('podium', { tint: color, size: s }); // 2 wide, 0.62 high
export const makeCurb = (color = 0xffffff, s = 1) => light(thing('curb', { tint: color, size: s })); // a block of a ring, 1.5 along x
export const makeTheatre = () => thing('theatre'); // floor at 0.85, 9.6 wide; curtains hang at z = 0.3
export const makeCurtain = () => thing('curtain'); // half a curtain, 4.6 x 5.2, middle at the origin
export const makeSpeaker = () => thing('speaker');
export const makeOven = () => thing('oven'); // 4.4 wide, chimney top at (0.62, 4.7, -0.4), fire inside
export const makeShelf = () => thing('shelf');
export const makeTrough = () => thing('trough');
export const makeTablecloth = () => thing('cloth'); // a whole round table under a cloth: top at 0.95, radius 2.4
export const makeBlanket = () => light(thing('blanket')); // 6 x 4.6
export const makePhotoFrame = () => thing('photoFrame'); // for a picture of 6 x 4.5 with its middle at 2.6
export const makeDanceFloor = () => light(thing('danceFloor')); // radius 3.5, top at 0.13
export const makeFlagPole = (color = 0xff5fae, h = 3) => thing('flagPole', { tint: color, size: h / 3 });
export const makeSlab = () => thing('slab'); // a standing stone to paint on, flat at z = 0.25
/** hatRed, hatBlue or hatPurple: a paper party hat */
export const makePartyHat = (kind = 'hatRed', s = 1) => light(thing(kind, { size: s }));

/** userData.sails turn round z */
export function makeWindmill(s = 1) {
  const root = thing('windmill', { size: s });
  const sails = new THREE.Group();
  sails.add(model('sails', { size: s }));
  sails.position.set(0, 4.75 * s, 1.85 * s);
  root.add(sails);
  root.userData.sails = sails;
  return root;
}
