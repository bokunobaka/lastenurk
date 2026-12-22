// Things to do just for fun: jump, roar and dance, footprints and dust, and a box of toys sprinkled over every place.
// None of it touches the quests: a jump only lifts the drawn dino, toys never block the way and always keep clear of
// quest spots. An area can place a toy itself with one line while it is being built:
//   game.toys.add('puddle', 3, -2)            // kinds: see TOYS below
// and can choose what gets sprinkled with `playToys: [['ball', 2], ['puddle', 1]]` (or `playToys: false`) in what it returns.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MATERIALS, has, rig } from './assets.js';
import { makeBush, makeCrystal, makeRock, makeSnowPile } from './scenery.js';
import { makeButterfly } from './models.js';
import { Dino, SPECIES } from './dinos.js';
import { Particles, textures } from './fx.js';
import { rng } from './areas/util.js';
import { sfx } from './audio.js';
import { save } from './save.js';
import { say } from './speech.js';
import { t as word } from './i18n.js';
import { MICE_FOR_CROWN, MOUSE_REWARD, grant } from './rewards.js';
import { putDown } from './days/party.js';
import { DAYS } from './days/index.js';
import { ui } from './ui.js';

const { sin, cos, abs, min, max, hypot, PI } = Math;
const TAU = PI * 2;
const GRAVITY = 17;
const JUMP = 6.7; // about 1.3 m up, 0.8 s in the air
const HEARTS = [0xff5fae, 0xff8fc7, 0xffffff];
const $ = (id) => document.getElementById(id);
const tmp = new THREE.Vector3();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// what the ground kicks up, and what gets sprinkled (chosen so that no toy looks like something the day asks for)
const PLACES = {
  meadow: { dust: [0xf4f8d8, 0xdcefb8], print: 0x3f7d3a, toys: [['mushroom', 2], ['bush', 2], ['flowers', 1], ['puddle', 1], ['ball', 1], ['birds', 1]] },
  valley: { dust: [0xf4f8d8, 0xdcefb8], print: 0x3f7d3a, toys: [['bush', 2], ['flowers', 1], ['bubbles', 1], ['birds', 1], ['leaves', 1]] },
  cave: { dust: [0xcdbfb4, 0xa8988c], print: 0x2a1d1a, toys: [['crystals', 2], ['mushroom', 2], ['stone', 1]] },
  kitchen: { dust: [0xf4ead0, 0xe0d3a8], print: 0x5e5a2c, toys: [['pumpkin', 2], ['flowers', 1], ['puddle', 1], ['birds', 1]] },
  volcano: { dust: [0x9a8088, 0xc09a90], print: 0x1c1118, toys: [['puff', 3], ['crystals', 1], ['stone', 2]] },
  dig: { dust: [0xf6dfae, 0xe8c688], print: 0x8a5f30, toys: [['puff', 2], ['crystals', 1], ['stone', 2], ['birds', 1]] },
  party: { dust: [0xf4f8d8, 0xdcefb8], print: 0x3f7d3a, toys: [['bubbles', 2], ['mushroom', 2], ['flowers', 1], ['ball', 1]] },
  jungle: { dust: [0xd8e8b0, 0xb8d090], print: 0x2a5a30, toys: [['bush', 3], ['mushroom', 2], ['puddle', 1], ['coconut', 2], ['leaves', 1], ['birds', 1]] },
  snow: { dust: [0xffffff, 0xe4f2ff], print: 0x7fa6cc, toys: [['snowball', 2], ['heap', 1], ['crystals', 1], ['birds', 1]] },
  waterhole: { dust: [0xf6ecc4, 0xe6d8a0], print: 0x7d7a3a, toys: [['puddle', 2], ['bubbles', 1], ['coconut', 2], ['flowers', 1], ['bush', 1]] },
  seafloor: { dust: [0xfff0c8, 0xd8f4ff], print: 0x8a7a4a, toys: [['fish', 2], ['bubbles', 2], ['anemones', 1], ['puff', 2]] },
  farm: { dust: [0xf6e6b8, 0xe2cc90], print: 0x6e5a2a, toys: [['pumpkin', 2], ['puddle', 1], ['flowers', 1], ['bush', 1], ['birds', 1]] },
  stage: { dust: [0xf4f8d8, 0xdcefb8], print: 0x3f7d3a, toys: [['bubbles', 1], ['mushroom', 2], ['flowers', 1], ['puddle', 1], ['birds', 1]] },
  circus: { dust: [0xfbeec8, 0xead8a0], print: 0x80672c, toys: [['bubbles', 2], ['mushroom', 2], ['flowers', 1], ['birds', 1]] },
  camp: { dust: [0x9ab09a, 0x788c80], print: 0x14281e, toys: [['leaves', 1], ['mushroom', 2], ['puddle', 1], ['bush', 2], ['crystals', 1]] },
  ice: { dust: [0xffffff, 0xd8f0ff], print: 0, toys: [['snowball', 2], ['heap', 2], ['crystals', 1]] },
  sky: { dust: [0xffffff], print: 0, toys: [] },
};

// ------------------------------------------------------------------ little models: many parts, one mesh, one draw call
const GEO = {
  ball: new THREE.SphereGeometry(1, 18, 12),
  small: new THREE.SphereGeometry(1, 10, 7),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  cone: new THREE.ConeGeometry(1, 1, 12),
  ring: new THREE.TorusGeometry(1, 0.22, 8, 22).rotateX(PI / 2),
};
const paint = (geo, color) => {
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
};
const shapes = new Map(); // made once, shared by every place
function shape(key, build) {
  if (!shapes.has(key)) {
    const g = build();
    g.userData.shared = true;
    shapes.set(key, g);
  }
  return shapes.get(key);
}
// parts: [geo, colour, [x, y, z], size or [sx, sy, sz], [rx, ry, rz]]
function blob(parts) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  return mergeGeometries(parts.map(([geo, color, pos = [0, 0, 0], s = 1, rot = [0, 0, 0]]) => {
    const g = GEO[geo].clone();
    g.deleteAttribute('uv');
    m.compose(new THREE.Vector3(...pos), q.setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s)));
    return paint(g.applyMatrix4(m), color);
  }));
}
function mesh(key, build, { shadow = true, gloss = false } = {}) {
  const m = new THREE.Mesh(shape(key, build), gloss ? MATERIALS.gloss : MATERIALS.skin);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

// a ball painted in stripes (or whatever `colorAt(longitude 0..1, latitude 0..1)` says)
const painted = (r, colorAt, bump = () => 1, extra = []) => () => {
  const g = new THREE.SphereGeometry(r, 24, 14).toNonIndexed();
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const mid = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    mid.set(0, 0, 0);
    for (let k = 0; k < 3; k++) mid.add(new THREE.Vector3().fromBufferAttribute(p, i + k));
    mid.normalize();
    c.set(colorAt((Math.atan2(mid.z, mid.x) / TAU + 1) % 1, mid.y * 0.5 + 0.5));
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  for (let i = 0; i < p.count; i++) {
    const s = bump(Math.atan2(p.getZ(i), p.getX(i)), p.getY(i) / r);
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * (s * 0.5 + 0.5), p.getZ(i) * s);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!extra.length) return g;
  return mergeGeometries([g, blob(extra).toNonIndexed()]);
};
const BEACH = [0xff5f6d, 0xfff6e6, 0xffc83d, 0xfff6e6, 0x3db8e8, 0xfff6e6];
const BALLS = {
  ball: { r: 0.5, bounce: 0.72, build: painted(0.5, (u, v) => (v > 0.96 || v < 0.04 ? 0xfff6e6 : BEACH[(u * 6) | 0])) },
  pumpkin: { r: 0.48, bounce: 0.35, build: painted(0.5, (u) => ((u * 9) % 1 < 0.16 ? 0xe8761e : 0xff9433), (a) => 1 - 0.09 * abs(cos(a * 4.5)) ** 6, [['cyl', 0x6f9a3a, [0, 0.46, 0], [0.06, 0.2, 0.06], [0, 0, 0.3]]]) },
  coconut: { r: 0.33, bounce: 0.5, build: painted(0.33, (u) => ((u * 12) % 1 < 0.3 ? 0x8a5a33 : 0x7a4a28), undefined, [['small', 0x4a2a16, [0.07, 0.3, 0.05], 0.045], ['small', 0x4a2a16, [-0.07, 0.3, 0.05], 0.045], ['small', 0x4a2a16, [0, 0.3, -0.07], 0.045]]) },
  stone: { r: 0.36, bounce: 0.3, build: painted(0.36, (u, v) => (abs(v - 0.55) < 0.05 ? 0xe8dcc8 : 0xa89a90), (a, y) => 1 + 0.05 * sin(a * 3 + y * 4)) },
  snowball: { r: 0.36, bounce: 0.2, grow: true, build: painted(0.36, () => 0xffffff, (a, y) => 1 + 0.04 * sin(a * 4 + y * 5)) },
};

const softDisc = (r, color, wob, seed) => {
  const g = new THREE.CircleGeometry(r, 36).rotateX(-PI / 2);
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const s = 1 + wob * (sin(a * 3 + seed) + 0.6 * sin(a * 5 + seed * 2));
    p.setXYZ(i, p.getX(i) * s, 0, p.getZ(i) * s);
  }
  return paint(g, color);
};

const canvasTex = (draw, s = 96) => {
  const c = document.createElement('canvas');
  c.width = c.height = s;
  draw(c.getContext('2d'), s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const bubbleTex = canvasTex((g, s) => {
  const h = s / 2;
  const grad = g.createRadialGradient(h, h, h * 0.55, h, h, h * 0.94);
  grad.addColorStop(0, 'rgba(255,255,255,.08)');
  grad.addColorStop(0.75, 'rgba(210,240,255,.38)');
  grad.addColorStop(0.95, 'rgba(255,255,255,.95)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(h, h, h * 0.95, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.95)';
  g.beginPath();
  g.ellipse(h * 0.66, h * 0.58, h * 0.2, h * 0.11, -0.8, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(h * 1.36, h * 1.42, h * 0.07, 0, TAU);
  g.fill();
});
// three round toes and a heel
const printTex = canvasTex((g, s) => {
  g.fillStyle = '#fff';
  for (const [x, y, rx, ry, a] of [[0.5, 0.66, 0.2, 0.17, 0], [0.5, 0.24, 0.09, 0.19, 0], [0.24, 0.34, 0.085, 0.17, -0.5], [0.76, 0.34, 0.085, 0.17, 0.5]]) {
    g.beginPath();
    g.ellipse(x * s, y * s, rx * s, ry * s, a, 0, TAU);
    g.fill();
  }
});

// drop the shapes we made ourselves, never the shared ones
const discard = (o) => {
  o.removeFromParent();
  o.traverse((x) => x.userData.own && x.geometry.dispose());
};

// ================================================================== the toys
// Each maker gets (play, toy, rand, opts) and fills in the toy: `r` = touched when the player is this near,
// hit(force) = walked into or landed on, poke() = tapped from afar, roar() = heard a roar, update(dt, t, d).
const TOYS = {
  // boing! lands you back on it a few times, higher if you press jump while landing
  mushroom(p, toy, rand, { size = 1, color } = {}) {
    const cap = color ?? [0xff6b6b, 0xff9f43, 0xc48cff, 0x4dc3e8][(rand() * 4) | 0];
    const m = mesh(`shroom${cap}`, () => blob([
      ['cyl', 0xfff1d6, [0, 0.16, 0], [0.3, 0.32, 0.3]], ['ball', 0xffe3c4, [0, 0.3, 0], [0.62, 0.12, 0.62]], ['ball', cap, [0, 0.36, 0], [0.8, 0.34, 0.8]],
      ...[[0, 0.69, 0.05, 0.14], [0.42, 0.58, 0.2, 0.11], [-0.36, 0.6, 0.26, 0.1], [-0.3, 0.6, -0.36, 0.12], [0.32, 0.6, -0.36, 0.09], [0.02, 0.55, 0.55, 0.09]].map(([x, y, z, s]) => ['small', 0xfff8ea, [x, y, z], [s, s * 0.35, s], [z * 0.9, 0, -x * 0.9]]),
    ]));
    toy.group.add(m);
    toy.group.scale.setScalar(size);
    toy.r = 0.78 * size;
    toy.clear = 0.9 * size;
    let press = 0;
    let vel = 0;
    let times = 0;
    const squash = (v) => (vel -= v);
    toy.hit = () => {
      if (p.air.on) return;
      times = 0;
      toy.land(0);
    };
    toy.land = () => {
      if (times > 3) return void (times = 0);
      squash(9);
      sfx.spring(times);
      p.launch([8.6, 7.6, 5.6, 3.6][times] * (size > 1 ? 1.08 : 1));
      p.game.burst({ x: toy.x, y: 0.5, z: toy.z }, 8, 1.4, 0.2, [cap, 0xffffff]);
      times++;
    };
    toy.poke = () => { squash(6); sfx.spring(1); };
    toy.roar = () => squash(-4);
    toy.update = (dt) => {
      vel += (-press * 260 - vel * 9) * dt;
      press += vel * dt;
      m.scale.set(1 - press * 0.45, 1 + press, 1 - press * 0.45);
    };
  },

  // splish; jumping in it goes SPLASH, and leaves wet (or muddy) footprints
  puddle(p, toy, rand, { size = 1, mud = p.name === 'farm' || p.name === 'dig' } = {}) {
    const seed = rand() * 6;
    const deep = mud ? 0x8a5a34 : 0x57bfe8;
    const edge = mud ? 0x6f4426 : 0xa8e4f8;
    const rim = new THREE.Mesh(softDisc(1.05 * size, edge, 0.05, seed), MATERIALS.skin);
    const water = new THREE.Mesh(softDisc(0.93 * size, deep, 0.05, seed), MATERIALS.gloss);
    for (const o of [rim, water]) { o.userData.own = true; o.receiveShadow = true; }
    rim.position.y = 0.035;
    water.position.y = 0.05;
    const rings = [0, 1].map(() => {
      const o = new THREE.Mesh(shape('ripple', () => new THREE.RingGeometry(0.86, 1, 36).rotateX(-PI / 2)), new THREE.MeshBasicMaterial({ color: mud ? 0xc79a6a : 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      o.position.y = 0.065;
      return o;
    });
    toy.group.add(rim, water, ...rings);
    toy.r = 0.85 * size;
    toy.clear = 1.05 * size;
    toy.low = true;
    const colors = mud ? [0x8a5a34, 0xa8764a, 0x6f4426] : [0x9be7ff, 0xffffff, 0x57bfe8];
    const splash = (k) => {
      sfx.puddle(k);
      p.drops.emit(p.pos.x, 0.15, p.pos.z, 8 + 26 * k, { colors, speed: 1.4 + 1.6 * k, up: 2.6 + 3 * k, life: 0.8, gravity: 10, spread: 0.5 });
      rings.forEach((o, i) => p.game.tween(0.8 + i * 0.25, (q) => { o.scale.setScalar(size * (0.15 + 0.8 * q)); o.material.opacity = 0.8 * (1 - q); }));
      p.wet = { n: 14, color: mud ? 0x6a4020 : 0x2f7ea6 };
    };
    let walked = 0;
    toy.hit = (f) => splash(f);
    toy.land = (f) => splash(max(0.7, f));
    toy.poke = () => rings.forEach((o, i) => p.game.tween(0.9 + i * 0.3, (q) => { o.scale.setScalar(size * (0.1 + 0.85 * q)); o.material.opacity = 0.7 * (1 - q); }));
    toy.roar = toy.poke;
    toy.update = (dt, t, d) => {
      if (d > toy.r || p.air.on || p.pace < 0.3) return;
      if ((walked += dt) > 0.34) { walked = 0; splash(0.12); }
    };
  },

  // rustles; berries fall out (yum) or a butterfly flies up
  bush(p, toy, rand, { size = 1 } = {}) {
    const berry = [0xff4d6d, 0x6a5bff, 0xffb02e][(rand() * 3) | 0];
    const b = makeBush(berry, rand);
    b.traverse((o) => o.isMesh && (o.userData.own = !o.geometry.userData.shared));
    b.scale.setScalar(size * 1.05);
    toy.group.add(b);
    toy.group.rotation.y = rand() * 6;
    toy.r = 1.05 * size;
    toy.clear = 1.15 * size;
    let shake = 0;
    let turn = (rand() * 2) | 0;
    const rustle = (give) => {
      if (shake > 0.35) return;
      shake = 1;
      sfx.rustle();
      p.flakes.emit(toy.x, 0.9, toy.z, 7, { colors: [0x5cc866, 0x3fa653, 0xa8e078], speed: 1.4, up: 2, life: 1.1, gravity: 3.5, spread: 0.9 });
      if (!give) return;
      if (turn++ % 2) for (let i = 0; i < 2; i++) p.butterfly(toy.x, 1, toy.z);
      else for (let i = 0; i < 3; i++) p.berry(toy, berry);
    };
    toy.hit = () => rustle(true);
    toy.poke = () => rustle(true);
    toy.roar = () => rustle(false);
    toy.update = (dt, t) => {
      shake = max(0, shake - dt * 1.7);
      b.rotation.z = sin(t * 30) * 0.13 * shake + sin(t * 1.3 + toy.x) * 0.015;
      b.scale.set(size * 1.05 * (1 + 0.08 * shake * sin(t * 24)), size * 1.05 * (1 - 0.08 * shake * sin(t * 24)), size * 1.05);
    };
  },

  // five flowers in a bow: each rings its own note when brushed past
  flowers(p, toy, rand) {
    const colors = [0xff6f91, 0xffa94d, 0xffd84d, 0x6cc6ff, 0xb58cff];
    chimes(p, toy, rand, (i) => mesh(`flower${i}`, () => blob([
      ['cyl', 0x4fae55, [0, 0.27, 0], [0.035, 0.54, 0.035]], ['small', 0x64c466, [0.13, 0.16, 0], [0.13, 0.03, 0.06], [0, 0, 0.5]], ['small', 0x64c466, [-0.12, 0.24, 0], [0.12, 0.03, 0.06], [0, 0, -0.5]],
      ...Array.from({ length: 6 }, (_, k) => ['small', colors[i], [cos((k / 6) * TAU) * 0.15, 0.57, sin((k / 6) * TAU) * 0.15], [0.12, 0.05, 0.1], [0, -(k / 6) * TAU, 0.25]]),
      ['small', i === 2 ? 0xff9f43 : 0xffe27a, [0, 0.6, 0], [0.09, 0.07, 0.09]],
    ]), { shadow: false }), colors);
  },
  anemones(p, toy, rand) {
    const colors = [0xff7a9c, 0xffa65c, 0xffe07a, 0x7ae0d0, 0xb99bff];
    chimes(p, toy, rand, (i) => mesh(`anemone${i}`, () => blob([
      ['cyl', colors[i], [0, 0.14, 0], [0.15, 0.28, 0.15]],
      ...Array.from({ length: 8 }, (_, k) => ['small', k % 2 ? colors[i] : 0xfff3e6, [cos((k / 8) * TAU) * 0.15, 0.4, sin((k / 8) * TAU) * 0.15], [0.035, 0.17, 0.035], [sin((k / 8) * TAU) * 0.5, 0, -cos((k / 8) * TAU) * 0.5]]),
    ]), { shadow: false }), colors);
  },
  crystals(p, toy, rand) {
    const colors = p.name === 'snow' || p.name === 'ice' ? [0xb8ecff, 0x9fdcff, 0xd6f4ff, 0x8fd0ff, 0xc8c8ff] : [0xff7ab8, 0xffb04d, 0x7ce07a, 0x5cc8ff, 0xb48cff];
    chimes(p, toy, rand, (i) => {
      const c = makeCrystal(colors[i], 0.62);
      c.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.own = !o.geometry.userData.shared; } });
      return c;
    }, colors);
  },

  ball: (p, toy, rand, o) => roller(p, toy, 'ball', rand, o),
  pumpkin: (p, toy, rand, o) => roller(p, toy, 'pumpkin', rand, o),
  coconut: (p, toy, rand, o) => roller(p, toy, 'coconut', rand, o),
  stone: (p, toy, rand, o) => roller(p, toy, 'stone', rand, o),
  snowball: (p, toy, rand, o) => roller(p, toy, 'snowball', rand, o),

  // soap bubbles that keep rising from one spot; walk into them or tap them
  bubbles(p, toy, rand, { n = 7 } = {}) {
    const im = new THREE.InstancedMesh(shape('bubble', () => new THREE.PlaneGeometry(1, 1)), p.bubbleMat, n);
    im.frustumCulled = false;
    im.renderOrder = 4;
    toy.group.add(im);
    toy.r = 0;
    toy.clear = 1.2;
    toy.soft = true;
    const list = Array.from({ length: n }, (_, i) => ({ a: rand() * TAU, d: 0.3 + rand() * 1.1, y: rand() * 2.8, s: 0.34 + rand() * 0.34, w: rand() * 6, gone: 0, i }));
    const m = new THREE.Matrix4();
    const at = new THREE.Vector3();
    const sc = new THREE.Vector3();
    let row = 0;
    const where = (b, t) => at.set(toy.x + cos(b.a) * b.d + sin(t * 1.1 + b.w) * 0.25, 0.3 + b.y, toy.z + sin(b.a) * b.d);
    const pop = (b) => {
      b.gone = 1.2 + Math.random() * 2;
      sfx.bubble(row++ % 8);
      p.drops.emit(at.x, at.y, at.z, 9, { colors: [0xffffff, 0xaee8ff], speed: 1.8, up: 1.2, life: 0.4, gravity: 3, spread: b.s * 0.6 });
    };
    toy.ray = (ray, t) => {
      for (const b of list) if (!b.gone && ray.distanceToPoint(where(b, t)) < b.s * 0.75 + 0.12) return pop(b), true;
      return false;
    };
    toy.update = (dt, t) => {
      const cam = p.game.camera.quaternion;
      for (const b of list) {
        if (b.gone > 0) {
          b.gone -= dt;
          if (b.gone <= 0) { b.gone = 0; b.y = 0; }
          im.setMatrixAt(b.i, m.makeScale(0, 0, 0));
          continue;
        }
        b.y += dt * (0.3 + b.s * 0.25);
        if (b.y > 3.2) b.y = 0;
        where(b, t);
        const k = min(1, b.y * 3) * min(1, (3.2 - b.y) * 3) * b.s;
        const w = sin(t * 5 + b.w) * 0.05;
        const y = p.pos.y + p.air.y;
        if (p.free && hypot(at.x - p.pos.x, at.z - p.pos.z) < 0.4 + b.s * 0.5 && at.y > y - 0.2 && at.y < y + 1.7) { pop(b); continue; }
        im.setMatrixAt(b.i, m.compose(at.set(at.x - toy.x, at.y, at.z - toy.z), cam, sc.set(k * (1 + w), k * (1 - w), k)));
      }
      im.instanceMatrix.needsUpdate = true;
    };
  },

  // small round birds pecking about; they flutter off when somebody comes running (or roars) and soon come back
  birds(p, toy, rand, { n = 4 } = {}) {
    const snowy = p.name === 'snow';
    const cols = snowy ? [0xffffff, 0xe6f2ff, 0xffd9d0, 0xffffff] : [0xffd84d, 0x6cc6ff, 0xff8f7a, 0xfff3d6];
    const body = new THREE.InstancedMesh(shape('bird', () => blob([
      ['small', 0xffffff, [0, 0.17, 0], [0.13, 0.13, 0.16]], ['small', 0xffffff, [0, 0.3, 0.1], 0.1], ['cone', 0xffa02e, [0, 0.29, 0.22], [0.03, 0.09, 0.03], [PI / 2, 0, 0]],
      ['small', 0x241a2a, [0.06, 0.33, 0.17], 0.018], ['small', 0x241a2a, [-0.06, 0.33, 0.17], 0.018], ['small', 0xffffff, [0, 0.21, -0.18], [0.06, 0.03, 0.12], [0.5, 0, 0]],
    ])), MATERIALS.skin, n);
    const wing = new THREE.InstancedMesh(shape('birdwing', () => blob([['small', 0xffffff, [0.11, 0, 0], [0.13, 0.025, 0.08]]])), MATERIALS.skin, n * 2);
    body.castShadow = true;
    for (const im of [body, wing]) { im.frustumCulled = false; toy.group.add(im); }
    const list = Array.from({ length: n }, (_, i) => {
      const c = new THREE.Color(cols[i % 4]);
      body.setColorAt(i, c);
      wing.setColorAt(i * 2, c);
      wing.setColorAt(i * 2 + 1, c);
      return { hx: (rand() - 0.5) * 1.8, hz: (rand() - 0.5) * 1.8, x: 0, y: 0, z: 0, turn: rand() * 6, wait: rand() * 2, t: -1, dir: 0, seed: rand() * 9, i };
    });
    list.forEach((b) => { b.x = b.hx; b.z = b.hz; });
    toy.r = 2.3;
    toy.clear = 1.4;
    toy.soft = true;
    const M = new THREE.Matrix4();
    const W = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    const off = () => {
      if (list.some((b) => b.t >= 0)) return;
      sfx.flutter();
      list.forEach((b, i) => { b.t = -i * 0.07; b.up = true; b.dir = Math.atan2(toy.x - p.pos.x, toy.z - p.pos.z) + (i - 1.5) * 0.35; b.fx = b.x; b.fz = b.z; });
    };
    toy.hit = off;
    toy.poke = off;
    toy.roar = off;
    toy.update = (dt, t) => {
      for (const b of list) {
        let flap = 0;
        if (b.up) {
          b.t += dt;
          const k = max(0, b.t);
          const out = min(1, k / 2.6);
          const back = max(0, min(1, (k - 7) / 2.4));
          const far = out * (1 - back);
          b.x = b.fx + (b.hx - b.fx) * min(1, k / 7) + sin(b.dir) * 11 * far;
          b.z = b.fz + (b.hz - b.fz) * min(1, k / 7) + cos(b.dir) * 11 * far;
          b.y = 7.5 * sin(min(1, far * 1.02) * PI * 0.5);
          b.turn = back > 0 ? b.dir + PI : b.dir;
          flap = k > 0 && (far < 0.99) ? 1 : k > 0 ? 0.6 : 0;
          if (back >= 1) { b.up = false; b.t = -1; b.y = 0; }
        } else if ((b.wait -= dt) < 0) {
          b.wait = 0.5 + Math.random() * 2.2;
          b.jump = 0.3;
          b.turn += (Math.random() - 0.5) * 2.4;
        }
        let peck = 0;
        if (!b.up) {
          if (b.jump > 0) {
            b.jump -= dt;
            const nx = b.x + sin(b.turn) * dt * 0.9;
            const nz = b.z + cos(b.turn) * dt * 0.9;
            if (hypot(nx, nz) < 1.6) { b.x = nx; b.z = nz; } else b.turn += PI;
            b.y = sin(max(0, b.jump / 0.3) * PI) * 0.13;
          } else { b.y = 0; peck = max(0, sin(t * 5 + b.seed)) * (sin(t * 0.9 + b.seed) > 0.2 ? 0.75 : 0); }
        }
        M.compose(v.set(b.x, b.y, b.z), q.setFromEuler(e.set(peck, b.turn, 0, 'YXZ')), one);
        body.setMatrixAt(b.i, M);
        for (const s of [0, 1]) {
          const lift = flap ? sin(t * 32 + b.seed) * 0.9 * flap : -1.15;
          W.makeRotationZ(lift).setPosition(0.09, 0.2, 0);
          if (s) W.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
          wing.setMatrixAt(b.i * 2 + s, W.premultiply(M));
        }
      }
      body.instanceMatrix.needsUpdate = wing.instanceMatrix.needsUpdate = true;
    };
  },

  // a shoal circling one spot; it scatters and gathers again
  fish(p, toy, rand, { n = 14 } = {}) {
    const im = new THREE.InstancedMesh(shape('fishy', () => blob([
      ['small', 0xffffff, [0, 0, 0.02], [0.08, 0.13, 0.22]], ['cone', 0xffffff, [0, 0, -0.24], [0.13, 0.18, 0.03], [PI / 2, 0, 0]],
      ['small', 0x241a2a, [0.066, 0.03, 0.12], 0.022], ['small', 0x241a2a, [-0.066, 0.03, 0.12], 0.022], ['cone', 0xffe3a0, [0, 0.14, 0], [0.02, 0.1, 0.09]],
    ])), MATERIALS.skin, n);
    im.frustumCulled = false;
    toy.group.add(im);
    const pal = [[0xff9f43, 0xffc24d, 0xffe07a], [0x5cc8ff, 0x7ae0d0, 0xb48cff]][(rand() * 2) | 0];
    const list = Array.from({ length: n }, (_, i) => {
      im.setColorAt(i, new THREE.Color(pal[i % 3]));
      return { a: (i / n) * TAU + rand() * 0.3, d: 0.7 + rand() * 0.9, y: 0.9 + rand() * 1.4, s: 0.8 + rand() * 0.5, i };
    });
    toy.r = 1.7;
    toy.clear = 1.7;
    toy.soft = true;
    let fear = 0;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const s3 = new THREE.Vector3();
    const flee = () => {
      if (fear > 0.4) return;
      fear = 1;
      sfx.flutter();
      p.game.sparkles.emit(toy.x, 1.4, toy.z, 12, { speed: 1.2, up: 2, life: 1, colors: [0xffffff, 0xaee8ff], spread: 1.4 });
    };
    toy.hit = toy.poke = toy.roar = flee;
    toy.update = (dt, t) => {
      fear = max(0, fear - dt * 0.3);
      const wide = 1 + 2.4 * sin(fear * PI);
      for (const f of list) {
        f.a += dt * (0.7 + 2.6 * fear);
        const d = f.d * wide;
        m.compose(v.set(cos(f.a) * d, f.y + sin(t * 1.6 + f.i) * 0.12, sin(f.a) * d), q.setFromEuler(e.set(0, -f.a, sin(t * 9 + f.i) * 0.14)), s3.setScalar(f.s));
        im.setMatrixAt(f.i, m);
      }
      im.instanceMatrix.needsUpdate = true;
    };
  },

  leaves(p, toy, rand) {
    const cols = p.name === 'camp' ? [0xd98a3a, 0xb8603a, 0xe0b050] : [0xffa64d, 0xffd05a, 0xf0704a, 0xa8cc50];
    heap(p, toy, new THREE.Mesh(blob([['ball', cols[2], [0, 0.06, 0], [0.72, 0.24, 0.72]], ...Array.from({ length: 34 }, (_, i) => {
      const a = i * 2.4;
      const d = Math.sqrt(i / 34);
      return ['small', cols[i % cols.length], [cos(a) * d * 0.85, 0.07 + 0.25 * (1 - d * d), sin(a) * d * 0.85], [0.2, 0.025, 0.12], [sin(a) * d * 0.7 + rand() * 0.3, rand() * 6, -cos(a) * d * 0.7]];
    })]), MATERIALS.skin), p.flakes, cols, () => sfx.rustle(0.16));
  },
  heap(p, toy, rand) {
    heap(p, toy, makeSnowPile(1), p.dust, [0xffffff, 0xeaf6ff], () => { sfx.rustle(0.07); sfx.land(0.3); });
  },

  // a little chimney in the ground: it bubbles, then whoosh, up you go
  puff(p, toy, rand, { size = 1 } = {}) {
    const sea = p.name === 'seafloor';
    const stone = { volcano: 0x6a5560, dig: 0xd9a86a, seafloor: 0xd8b48a }[p.name] ?? 0xa89a90;
    const inside = { volcano: 0xff8a3a, seafloor: 0x3f7f96 }[p.name] ?? 0x7a5a3c;
    toy.group.add(mesh(`puff${stone}`, () => blob([
      ['ring', stone, [0, 0.12, 0], [0.42, 0.6, 0.42]], ['ball', inside, [0, 0.06, 0], [0.4, 0.07, 0.4]],
      ...Array.from({ length: 7 }, (_, k) => ['small', stone, [cos((k / 7) * TAU) * 0.55, 0.06, sin((k / 7) * TAU) * 0.55], [0.18, 0.13 + (k % 3) * 0.03, 0.16]]),
    ])));
    toy.group.scale.setScalar(size);
    toy.r = 0.6 * size;
    toy.clear = 0.9 * size;
    const cloud = (n, up) => {
      if (sea) p.game.sparkles.emit(toy.x, 0.4, toy.z, n * 2, { colors: [0xffffff, 0xaee8ff], speed: 0.6, up, life: 1.3, spread: 0.3 });
      else p.dust.emit(toy.x, 0.35, toy.z, n, { colors: p.name === 'dig' ? [0xf6dfae, 0xffffff] : [0xffffff, 0xe8dcd8], speed: 0.5, up, life: 1.1, spread: 0.3 });
    };
    let clock = rand() * 3;
    const blow = () => { cloud(16, 5); sfx.whoosh(); };
    toy.hit = () => {
      if (p.air.on) return;
      blow();
      p.launch(8.2);
    };
    toy.land = toy.hit;
    toy.poke = blow;
    toy.roar = blow;
    toy.update = (dt) => {
      if ((clock -= dt) < 0) { clock = 0.5 + Math.random() * 1.6; cloud(1, 1.4); }
    };
  },
};

// a row of five things that ring a rising scale
function chimes(p, toy, rand, make, colors) {
  const turn = rand() * 0.8 - 0.4;
  const list = [0, 1, 2, 3, 4].map((i) => {
    const o = make(i);
    const a = turn + (i - 2) * 0.36;
    o.position.set(sin(a) * 2.4, 0, 2.4 - cos(a) * 2.4 - 0.2);
    o.rotation.y = rand() * 6;
    toy.group.add(o);
    return { o, s: o.scale.x, ring: 0, armed: true, i };
  });
  const ring = (f, quiet) => {
    f.ring = 1;
    if (!quiet) sfx.scale(f.i);
    p.game.sparkles.emit(toy.x + f.o.position.x, 0.8, toy.z + f.o.position.z, 5, { colors: [colors[f.i], 0xffffff], speed: 0.7, up: 1.4, life: 0.8 });
  };
  toy.r = 0;
  toy.clear = 1.8;
  const all = () => list.forEach((f) => p.game.after(f.i * 0.13, () => ring(f)));
  toy.poke = (at) => {
    // the one under the finger, or the whole tune when the finger is between them
    const f = list.find((q) => hypot(toy.x + q.o.position.x - at.x, toy.z + q.o.position.z - at.z) < 0.4);
    f ? ring(f) : all();
  };
  toy.roar = all;
  toy.update = (dt, t) => {
    for (const f of list) {
      const d = hypot(toy.x + f.o.position.x - p.pos.x, toy.z + f.o.position.z - p.pos.z);
      if (d > 0.9) f.armed = true;
      else if (d < 0.55 && f.armed && p.free) { f.armed = false; ring(f); }
      f.ring = max(0, f.ring - dt * 1.2);
      f.o.rotation.z = sin(t * 14) * 0.35 * f.ring + sin(t * 1.7 + f.i) * 0.03;
      f.o.scale.setScalar(f.s * (1 + 0.3 * sin(f.ring * PI)));
    }
  };
}

// things that roll when bumped into
function roller(p, toy, kind, rand, { size = 1 } = {}) {
  const B = BALLS[kind];
  const m = mesh(kind, B.build, { gloss: kind === 'ball' });
  toy.group.add(m);
  toy.clear = B.r + 0.4;
  toy.r = 0; // it handles its own touching
  const home = { x: toy.x, z: toy.z };
  const v = new THREE.Vector3();
  const spin = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  let s = size;
  let y = 0;
  let quiet = 0;
  let gone = 0;
  toy.kick = (dx, dz, k = 1) => {
    const d = hypot(dx, dz) || 1;
    v.set((dx / d) * 6.4 * k, 2.6 * k * B.bounce + 0.8, (dz / d) * 6.4 * k);
    if (quiet <= 0) { quiet = 0.25; kind === 'ball' ? sfx.spring(1) : sfx.land(0.7); }
  };
  toy.poke = () => { v.y = 3.2; sfx.jump(2); };
  toy.roar = (dx, dz) => toy.kick(dx, dz, 0.5);
  const poof = () => {
    p.dust.emit(toy.x, 0.6, toy.z, 34, { colors: [0xffffff, 0xeaf6ff], speed: 3, up: 3, life: 0.9, gravity: 4, spread: 0.8 });
    sfx.land(1);
    sfx.rustle(0.1);
    gone = 2.2;
    s = 0.001;
    v.set(0, 0, 0);
  };
  toy.update = (dt) => {
    quiet -= dt;
    if (gone > 0) {
      if ((gone -= dt) <= 0) { toy.x = home.x; toy.z = home.z; p.game.tween(0.5, (k) => (s = max(0.001, size * k))); }
      m.scale.setScalar(s);
      toy.group.position.set(toy.x, B.r * s, toy.z);
      return;
    }
    const r = B.r * s;
    const dx = toy.x - p.pos.x;
    const dz = toy.z - p.pos.z;
    const d = hypot(dx, dz);
    if (p.free && d < r + 0.42 && p.air.y < r * 2) {
      const k = 0.45 + 0.6 * p.pace;
      if (v.x * dx + v.z * dz < 3 * k) toy.kick(dx + sin(p.game.heading) * 0.4, dz + cos(p.game.heading) * 0.4, k);
    }
    const speed = hypot(v.x, v.z);
    if (speed < 0.02 && y <= 0 && v.y <= 0) return;
    toy.x += v.x * dt;
    toy.z += v.z * dt;
    y += v.y * dt;
    v.y -= 14 * dt;
    if (y < 0) {
      y = 0;
      v.y = v.y < -1.6 ? -v.y * B.bounce : 0;
      if (v.y > 1) sfx.land(0.15);
    }
    const drag = Math.exp(-dt * (y > 0.05 ? 0.2 : kind === 'ball' ? 0.75 : 1.1));
    v.x *= drag;
    v.z *= drag;
    // off obstacles and the edge of the place
    for (const c of p.game.area.colliders) {
      const nx = c.hw ? max(c.x - c.hw, min(c.x + c.hw, toy.x)) : c.x;
      const nz = c.hw ? max(c.z - c.hd, min(c.z + c.hd, toy.z)) : c.z;
      const ex = toy.x - nx;
      const ez = toy.z - nz;
      const e = hypot(ex, ez);
      const gap = (c.hw ? 0 : c.r) + r;
      if (e < gap && e > 0.001) {
        toy.x = nx + (ex / e) * gap;
        toy.z = nz + (ez / e) * gap;
        const into = (v.x * ex + v.z * ez) / e;
        if (into < 0) { v.x -= (ex / e) * into * 1.7; v.z -= (ez / e) * into * 1.7; if (into < -1.5) sfx.land(0.4); }
      }
    }
    axis.set(toy.x, 0, toy.z);
    p.game.area.clamp(axis);
    if (abs(axis.x - toy.x) + abs(axis.z - toy.z) > 1e-4) {
      const ex = axis.x - toy.x;
      const ez = axis.z - toy.z;
      const e = hypot(ex, ez);
      toy.x = axis.x;
      toy.z = axis.z;
      const into = (v.x * ex + v.z * ez) / e;
      if (into < 0) { v.x -= (ex / e) * into * 1.7; v.z -= (ez / e) * into * 1.7; }
    }
    if (speed > 0.02) {
      axis.set(v.z, 0, -v.x).normalize();
      m.quaternion.premultiply(spin.setFromAxisAngle(axis, (speed * dt) / r));
    }
    if (B.grow && y <= 0.02) {
      s += speed * dt * 0.075;
      if (s > 2.5) return poof();
    }
    m.scale.setScalar(s);
    toy.group.position.set(toy.x, y + r, toy.z);
  };
  toy.group.position.y = B.r * s;
}

// a pile that bursts when run into, and slowly comes back
function heap(p, toy, m, fx, colors, sound) {
  m.traverse((o) => { if (o.isMesh) { o.userData.own = !o.geometry.userData.shared; o.receiveShadow = true; } });
  toy.group.add(m);
  toy.r = 0.85;
  toy.clear = 1.05;
  let full = 1;
  const burst = (k) => {
    if (full < 0.45) return;
    full = 0.2;
    sound();
    fx.emit(toy.x, 0.4, toy.z, 22 + 18 * k, { colors, speed: 2.4, up: 3.4 + k, life: 1.5, gravity: 4.5, spread: 1 });
  };
  toy.hit = burst;
  toy.land = burst;
  toy.poke = () => burst(0.2);
  toy.roar = () => burst(0);
  toy.update = (dt) => {
    full = min(1, full + dt * 0.16);
    const k = 0.35 + 0.65 * full * full * (3 - 2 * full);
    m.scale.set(0.7 + 0.3 * k, k, 0.7 + 0.3 * k);
  };
}

// ================================================================== the little mouse from the books
// Bones start unrotated (kit.py), so a pose is only "turn this joint by that much".
export function posed(name, pose = {}) {
  const root = rig(name);
  const b = {};
  root.traverse((o) => o.isBone && (b[o.name] = o));
  for (const n of ['lashL', 'lashR']) b[n]?.scale.setScalar(0.001);
  for (const [n, r] of Object.entries(pose)) b[n]?.rotation.set(...r);
  return { root, b };
}

class Mouse {
  constructor() {
    const { root, b } = posed('mouse');
    this.root = new THREE.Group();
    this.root.add(root);
    this.body = root;
    this.b = b;
    this.wave = 0;
    this.heading = 0;
    this.walk = 0;
    this.y = 0;
  }
  update(dt, t) {
    const { b, body } = this;
    const set = (n, x = 0, y = 0, z = 0) => b[n]?.rotation.set(x, y, z);
    const step = t * 16;
    set('legL', sin(step) * 0.8 * this.walk);
    set('legR', -sin(step) * 0.8 * this.walk);
    set('armL', sin(step + PI) * 0.4 * this.walk - 0.2);
    set('armR', this.wave ? -2.1 : -0.2, 0, this.wave ? -0.5 + sin(t * 10) * 0.45 : 0);
    set('head', sin(t * 1.3) * 0.08, sin(t * 0.9) * 0.25, sin(t * 2.1) * 0.08);
    const blink = t % 2.7 < 0.13 ? 2.4 : 0;
    set('lidL', blink);
    set('lidR', blink);
    for (let i = 1; b[`tail${i}`]; i++) set(`tail${i}`, 0, sin(t * 4 - i * 0.7) * 0.25);
    body.position.y = this.y + abs(sin(step)) * 0.05 * this.walk;
    let diff = this.heading - this.root.rotation.y;
    diff = Math.atan2(sin(diff), cos(diff));
    this.root.rotation.y += diff * min(1, dt * 10);
  }
}

// ==================================================================
export class Play {
  constructor(game) {
    this.game = game;
    this.name = '';
    this.list = [];
    this.bits = [];
    this.group = new THREE.Group();
    this.air = { on: false, y: 0, v: 0 };
    this.squash = 0;
    this.squashV = 0;
    this.lean = 0;
    this.lastTurn = 0;
    this.pace = 0; // 0..1, how fast she is really moving
    this.last = new THREE.Vector3();
    this.stepped = 0;
    this.foot = 1;
    this.kick = 0;
    this.kickV = 0;
    this.danceT = 0;
    this.roarT = 0;
    this.chain = 0;
    this.chainT = 0;
    this.keys = new Set();
    this.wet = null;

    const { scene } = game;
    this.dust = new Particles(scene, textures.snow, { max: 170, size: 0.6, additive: false });
    this.drops = new Particles(scene, textures.snow, { max: 160, size: 0.2, additive: false });
    this.flakes = new Particles(scene, textures.confetti, { max: 130, size: 0.34, additive: false });
    this.bubbleMat = new THREE.MeshBasicMaterial({ map: bubbleTex, transparent: true, depthWrite: false });

    const n = (this.nPrints = 46);
    this.prints = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.4).rotateX(-PI / 2),
      new THREE.MeshBasicMaterial({ map: printTex, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), n);
    this.prints.frustumCulled = false;
    this.prints.renderOrder = 1;
    this.marks = Array.from({ length: n }, () => ({ life: 0 }));
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    const white = new THREE.Color(0xffffff);
    for (let i = 0; i < n; i++) { this.prints.setMatrixAt(i, none); this.prints.setColorAt(i, white); }
    this.nextMark = 0;
    scene.add(this.prints);

    // the ring that runs out when she roars
    this.rings = [0, 1].map(() => {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 56).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      r.visible = false;
      scene.add(r);
      return r;
    });

    ui.bindActions({ jump: () => this.jump(), roar: () => this.roar(), dance: () => this.dance() });
    ui.onHome = () => ['play', 'minigame'].includes(game.state) && game.goHub();
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.keys.clear());
  }

  get pos() {
    return this.game.player.position;
  }

  // may the toys and buttons act right now?
  get free() {
    return this.game.state === 'play';
  }

  get canAct() {
    return this.free && !this.game.day?.minigame && !document.querySelector('.screen:not([hidden])') && !document.querySelector('#fade.on');
  }

  // ------------------------------------------------------------ coming and going
  leave(name) {
    this.name = name; // an area may already place toys while it is being built
    this.list = [];
    this.extra = null;
    this.bits = [];
    this.mouse = null;
    this.cards = null;
    this.cardT = 0;
    ui.hideFound();
    putDown(this.game);
    document.body.classList.toggle('valley', name === 'valley');
    this.group = new THREE.Group();
    this.air.on = false;
    this.air.y = this.air.v = 0;
    this.squash = this.squashV = this.lean = this.kick = this.kickV = 0;
    this.danceT = 0;
    this.wet = null;
    this.rings.forEach((r) => (r.visible = false));
    this.marks.forEach((m) => (m.life = 0));
    this.fresh = false;
  }

  enter(name) {
    this.name = name;
    this.place = PLACES[name] || PLACES.meadow;
    this.game.area.group.add(this.group);
    this.last.copy(this.pos);
    this.lastTurn = this.game.player.rotation.y;
    this.fresh = true; // sprinkled at the first frame, when the day has put its own things in place
  }

  /** one toy at a spot: kinds are the keys of TOYS */
  add(kind, x, z, opts) {
    const toy = { kind, x, z, r: 0.8, clear: 1, armed: true, group: new THREE.Group() };
    toy.group.position.set(x, 0, z);
    TOYS[kind](this, toy, rng(((x * 131 + z * 577) | 0) + 9000), opts);
    this.group.add(toy.group);
    this.list.push(toy);
    return toy;
  }

  // a toy that fails is put away; it must never stop the game
  safely(toy, fn) {
    try {
      fn();
    } catch (e) {
      console.error(`toy "${toy.kind}"`, e);
      toy.broken = true;
      toy.group.visible = false;
    }
  }

  remove(toy) {
    this.list = this.list.filter((t) => t !== toy);
    discard(toy.group);
  }

  // everything the place or the day cares about: toys keep away from these
  spots() {
    const { game } = this;
    const out = game.items.map((i) => ({ x: i.pos.x, z: i.pos.z, r: 1.7 }));
    const put = (v, r) => {
      if (!v || typeof v !== 'object') return false;
      if (Array.isArray(v) && typeof v[0] === 'number' && v.length < 4) return out.push({ x: v[0], z: v[1], r }), true;
      const at = v.isVector3 ? v : v.pos?.isVector3 ? v.pos : v.root?.position ?? v.group?.position ?? v.c?.root?.position ?? (v.isObject3D ? v.position : null);
      if (at) return out.push({ x: at.x, z: at.z, r }), true;
      return false;
    };
    for (const [k, v] of Object.entries(game.area)) {
      if (k === 'group' || k === 'colliders' || k === 'spawn') continue;
      if (put(v, 1.7)) continue;
      if (Array.isArray(v)) v.forEach((o) => put(o, 1.4));
      else if (v && typeof v === 'object') Object.values(v).forEach((o) => (Array.isArray(o) ? o.forEach((q) => put(q, 1.6)) : put(o, 2)));
    }
    for (const c of game.critters) if (c !== game.pet) out.push({ x: c.root.position.x, z: c.root.position.z, r: 1.3 });
    out.push({ x: game.area.spawn.x, z: game.area.spawn.z, r: game.state === 'title' ? 4.6 : 2.6 });
    return out;
  }

  // the first of many seeded tries that is inside the place and clear of everything
  freeSpot(rand, clear, test = () => true) {
    const { area } = this.game;
    const p = new THREE.Vector3();
    for (let i = 0; i < 90; i++) {
      const x = (rand() - 0.5) * 33;
      const z = (rand() - 0.5) * 33;
      // the whole thing must fit inside the edge
      area.clamp(p.set(x * 1.02 + Math.sign(x) * clear, 0, z * 1.02 + Math.sign(z) * clear));
      if (hypot(p.x - (x * 1.02 + Math.sign(x) * clear), p.z - (z * 1.02 + Math.sign(z) * clear)) > 0.01) continue;
      if (area.colliders.some((c) => (c.hw ? abs(x - c.x) < c.hw + clear + 0.7 && abs(z - c.z) < c.hd + clear + 0.7 : hypot(x - c.x, z - c.z) < c.r + clear + 0.7))) continue;
      if (this.taken.some((s) => hypot(x - s.x, z - s.z) < s.r + clear)) continue;
      if (this.list.some((s) => hypot(x - s.x, z - s.z) < s.clear + clear + 0.8)) continue;
      if (!test(x, z)) continue;
      return { x, z };
    }
    return null;
  }

  sprinkle() {
    const { game, name } = this;
    if (game.day?.minigame || name === 'sky' || game.area.playToys === false) return;
    this.taken = this.spots();
    const rand = rng([...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100003);
    for (const [kind, n] of game.area.playToys || this.place.toys)
      for (let i = 0; i < n; i++) {
        const size = kind === 'mushroom' && i === 0 ? 1.25 : 1;
        const clear = { flowers: 1.7, crystals: 1.7, anemones: 1.7, fish: 1.7, birds: 1.3 }[kind] ?? 1.05 * size;
        const at = this.freeSpot(rand, clear);
        if (at) this.add(kind, at.x, at.z, { size });
      }
    if (game.day && !game.day.hub) this.hideMouse(rand);
  }

  // ------------------------------------------------------------ small visitors
  berry(toy, color) {
    const a = Math.random() * TAU;
    const m = mesh(`berry${color}`, () => blob([['small', color, [0, 0, 0], 0.13], ['small', 0x5cc866, [0.02, 0.12, 0], [0.06, 0.02, 0.05]]]), { gloss: true });
    m.position.set(toy.x + cos(a) * 0.7, 0.9, toy.z + sin(a) * 0.7);
    this.group.add(m);
    this.bits.push({ m, v: new THREE.Vector3(cos(a) * 2, 3 + Math.random(), sin(a) * 2), t: 0, y: 0.12, eat: true });
  }

  butterfly(x, y, z) {
    const m = makeButterfly([0xff9a4d, 0xffd166, 0x7ac8ff, 0xc8a6ff, 0xff8fc0][(Math.random() * 5) | 0]);
    m.scale.setScalar(1.9);
    m.position.set(x, y, z);
    this.group.add(m);
    this.bits.push({ m, fly: Math.random() * 6, t: 0 });
  }

  updateBits(dt) {
    for (const b of this.bits) {
      b.t += dt;
      const p = b.m.position;
      if (b.fly !== undefined) {
        const a = b.fly + b.t * 1.5;
        p.x += cos(a) * dt * 1.5;
        p.z += sin(a) * dt * 1.5;
        p.y += dt * (0.75 + sin(b.t * 5) * 0.8);
        b.m.rotation.y = -a + PI / 2;
        const w = sin(b.t * 22) * 0.9;
        b.m.userData.wings?.[0] && ((b.m.userData.wings[0].rotation.z = w), (b.m.userData.wings[1].rotation.z = -w));
        if (b.t > 6) b.dead = true;
        continue;
      }
      b.v.y -= 11 * dt;
      p.addScaledVector(b.v, dt);
      if (p.y < b.y) { p.y = b.y; b.v.y = b.v.y < -1 ? -b.v.y * 0.45 : 0; b.v.x *= 0.6; b.v.z *= 0.6; }
      // yum
      if (b.eat && b.t > 0.55 && this.free && hypot(p.x - this.pos.x, p.z - this.pos.z) < 0.75) {
        b.dead = true;
        sfx.munch();
        this.squashV -= 1.4;
        this.game.hearts.emit(this.pos.x, 1.6, this.pos.z, 3, { speed: 0.4, up: 1.2, life: 1.1, colors: HEARTS });
      }
      if (b.t > 14) b.dead = true;
    }
    if (this.bits.some((b) => b.dead)) {
      this.bits.filter((b) => b.dead).forEach((b) => b.m.removeFromParent());
      this.bits = this.bits.filter((b) => !b.dead);
    }
  }

  // ------------------------------------------------------------ hide and seek with the mouse
  hideMouse(rand) {
    if (!has('mouseRig')) return;
    const { game } = this;
    // well away from where she starts, and not in the way of a quest
    const from = game.area.spawn;
    const at = this.freeSpot(rand, 1.25, (x, z) => hypot(x - from.x, z - from.z) > 8) || this.freeSpot(rand, 1.1, (x, z) => hypot(x - from.x, z - from.z) > 6);
    if (!at) return;
    const rocky = ['cave', 'volcano', 'dig', 'seafloor', 'snow', 'ice'].includes(this.name);
    const cover = rocky ? makeRock({ snow: 0xdcecf8, ice: 0xc8e4f8, volcano: 0x7a6670, dig: 0xd8b07a, seafloor: 0xc8b49a }[this.name] ?? 0x9a8f88, 1.35, rand) : makeBush(0, rand);
    cover.traverse((o) => o.isMesh && (o.userData.own = !o.geometry.userData.shared));
    const m = new Mouse();
    const g = new THREE.Group();
    g.position.set(at.x, 0, at.z);
    g.add(cover, m.root);
    this.group.add(g);
    this.list.push({ kind: 'mouse', x: at.x, z: at.z, r: 0, clear: 1.2, armed: true, group: g, poke: () => this.mouse && this.squeak() });
    this.mouse = { ...at, cover, m, g, out: 0, clock: 1, shake: 0, rocky, found: false, t: 0 };
  }

  squeak() {
    const q = this.mouse;
    if (q.found) return;
    q.shake = 1;
    sfx.squeak();
    if (!q.rocky) sfx.rustle(0.08);
    q.out = 1.5;
  }

  updateMouse(dt, t) {
    const q = this.mouse;
    if (!q) return;
    const { game } = this;
    const { m } = q;
    const d = hypot(q.x - this.pos.x, q.z - this.pos.z);
    m.heading = Math.atan2(this.pos.x - q.x, this.pos.z - q.z);
    if (!q.found) {
      // peeks out over the top, more often the nearer she is
      q.out -= dt;
      q.shake = max(0, q.shake - dt * 1.4);
      if ((q.clock -= dt) < 0) {
        q.clock = d < 7 ? 2.4 + Math.random() : 4.5 + Math.random() * 2;
        if (d < 7 && this.free) this.squeak();
        else q.out = 1.6;
      }
      const up = q.out > 0 ? min(1, (1.5 - abs(q.out - 0.75)) * 1.4) : 0;
      q.up = (q.up ?? 0) + (max(0, up) - (q.up ?? 0)) * min(1, dt * 9);
      m.wave = q.up > 0.6 && d < 7;
      m.y = 0;
      m.root.position.set(0, (q.rocky ? 0.55 : 0.6) * q.up + 0.02, -0.42 + 0.08 * q.up);
      m.root.scale.setScalar(1.35);
      q.cover.rotation.z = sin(t * 34) * 0.09 * q.shake;
      if (d < 1.9 && this.free && !this.air.on) this.foundMouse();
    } else {
      q.t += dt;
      // runs rings of joy round her, then stays near and waves
      if (q.t < 0.55) {
        const k = q.t / 0.55;
        m.root.position.set(q.jx * k, sin(k * PI) * 1.3 + 0.4 * (1 - k), -0.4 + (q.jz + 0.4) * k);
      } else if (this.free) {
        const cx = this.pos.x - q.x;
        const cz = this.pos.z - q.z;
        const p = m.root.position;
        const circling = q.t < 4.6;
        const a = circling ? q.t * 3.1 : 0;
        const tx = circling ? cx + cos(a) * 1.4 : cx + 1.1 * cos(game.heading) - sin(game.heading) * 0.7;
        const tz = circling ? cz + sin(a) * 1.4 : cz - 1.1 * sin(game.heading) - cos(game.heading) * 0.7;
        const e = hypot(tx - p.x, tz - p.z);
        const go = e > 0.4 ? min(e, dt * (circling ? 6 : 4.6)) : 0;
        if (go) {
          p.x += ((tx - p.x) / e) * go;
          p.z += ((tz - p.z) / e) * go;
          m.heading = Math.atan2(tx - p.x, tz - p.z);
        } else m.heading = Math.atan2(cx - p.x, cz - p.z);
        m.walk += ((go ? 1 : 0) - m.walk) * min(1, dt * 10);
        p.y = max(0, this.air.y * 0.6);
        m.wave = !go;
      }
    }
    m.update(dt, t);
  }

  // pictures of finds wait their turn at the side; parties and end cards have the screen to themselves
  card(dt) {
    this.cardT = max(0, (this.cardT || 0) - dt);
    if (this.game.state !== 'play') {
      if (this.cardT) {
        this.cardT = 0;
        ui.hideFound();
      }
      return;
    }
    if (this.cardT || !this.cards?.length) return;
    const [place, fresh, prize] = this.cards.shift();
    ui.showFound(place, fresh, prize);
    this.cardT = 2.8;
    if (prize) {
      sfx.fanfare();
      say(word('ui.newHat'));
      this.game.confettiAt(this.pos, 3);
    }
  }

  // friends wave the first time she comes near; the buttons turn see-through when something is behind them
  greet(dt) {
    const { game } = this;
    if (game.state !== 'play' || (this.greetT = (this.greetT ?? 1) - dt) > 0) return;
    this.greetT = 0.3;
    let n = 0;
    for (const c of game.critters) {
      if (c === game.pet || c.hi || c.mode !== 'idle' || game.followers.includes(c)) continue;
      const p = c.root.position;
      if (p.y > 0.5 || Math.hypot(p.x - this.pos.x, p.z - this.pos.z) > 5.5 || n++) continue;
      c.hi = true;
      if (!c.dest) c.face(this.pos.x, this.pos.z);
      c.gesture('wave');
    }
    const box = $('actions').getBoundingClientRect();
    if (!box.width) return;
    const behind = (x, y, z) => {
      const v = tmp.set(x, y, z).project(game.camera);
      const sx = ((v.x + 1) / 2) * innerWidth;
      const sy = ((1 - v.y) / 2) * innerHeight;
      return v.z < 1 && sx > box.left && sx < box.right && sy > box.top && sy < box.bottom;
    };
    $('actions').classList.toggle('see', behind(this.pos.x, 0.8, this.pos.z) || game.items.some((i) => i.enabled && behind(i.pos.x, i.hitY, i.pos.z)));
  }

  foundMouse() {
    const q = this.mouse;
    const { game } = this;
    q.found = true;
    q.t = 0;
    const a = Math.atan2(this.pos.x - q.x, this.pos.z - q.z) + 0.9;
    q.jx = sin(a) * 1.3;
    q.jz = cos(a) * 1.3;
    sfx.squeak();
    [0, 2, 4, 5, 7].forEach((n, i) => game.after(0.15 + i * 0.1, () => sfx.scale(n)));
    game.after(0.9, () => sfx.squeak());
    game.hearts.emit(q.x, 1.4, q.z, 8, { speed: 0.9, up: 1.6, life: 1.5, colors: HEARTS });
    game.burst({ x: q.x, y: 0.8, z: q.z }, 24, 2);
    this.petReact('dance', 1.4);
    const fresh = !game.saved.mice.includes(this.name);
    if (fresh) {
      game.saved.mice.push(this.name);
      save(game.saved);
      game.confettiAt(q, 2.6);
    }
    this.cards = [[this.name, fresh]];
    // mice found in enough places: the crown
    if (fresh && game.saved.mice.length >= MICE_FOR_CROWN && grant(game.saved, MOUSE_REWARD).length) {
      save(game.saved);
      this.cards.push(['', true, '👑']);
    }
  }

  // ------------------------------------------------------------ the three buttons
  jump() {
    if (!this.canAct) return;
    if (this.air.on) return void (this.again = 0.18); // pressed a moment too early: counts on landing
    this.launch(JUMP);
    sfx.jump();
    this.game.idle = 0;
    this.game.player.userData.jump?.();
    this.petReact('hop', 0, 0.16);
    this.game.followers.forEach((c, i) => this.game.after(0.12 + i * 0.1, () => !c.dest && c.play('hop')));
  }

  launch(v) {
    this.air.on = true;
    this.air.v = v;
    this.squashV = 2.4;
    this.puff(5, 0.7);
  }

  landed(force) {
    this.air.on = false;
    this.air.y = this.air.v = 0;
    this.squashV = -3.6 * (0.5 + force * 0.7);
    sfx.land(force);
    this.puff(6 + 8 * force, 1.4 + force);
    if (!calm) this.kickV -= 0.7 + force;
    this.game.player.userData.land?.();
    let onto = null;
    if (this.free) for (const t of this.list) if (t.land && hypot(t.x - this.pos.x, t.z - this.pos.z) < t.r + 0.12) { onto = t; break; }
    if (onto) { onto.armed = false; onto.land(force); }
    else if (force > 0.75) for (const t of this.list) if (t.kick && hypot(t.x - this.pos.x, t.z - this.pos.z) < 2.6) t.poke(); // the ground shook
    if (this.again > 0 && !this.air.on) { this.again = 0; this.jump(); }
  }

  puff(n, speed) {
    if (this.pos.y > 0.2 && !this.air.on) return;
    this.dust.emit(this.pos.x, this.pos.y + 0.12, this.pos.z, n | 0, { colors: this.place.dust, speed, up: 0.9, life: 0.6, gravity: 0.6, spread: 0.45 });
  }

  // everyone who hears it answers in their own voice, the nearest first
  roar() {
    if (!this.canAct || this.roarT > 0) return;
    const { game } = this;
    const { player } = game;
    const { x, z } = this.pos;
    this.roarT = 1.1;
    game.idle = 0;
    sfx.roar(1);
    player.userData.roar?.();
    this.squashV = 2.2;
    if (!calm) this.kickV += 0.9;
    this.rings.forEach((r, i) => {
      r.position.set(x, 0.3 + this.pos.y, z);
      game.after(i * 0.16, () => (r.visible = true));
      game.after(i * 0.16, () => game.tween(1, (k) => {
        const e = 1 - (1 - k) ** 2.4;
        r.scale.setScalar(0.5 + e * 11);
        r.material.opacity = 0.85 * (1 - k);
      }, () => (r.visible = false)));
    });
    for (const t of this.list) {
      const dx = t.x - x;
      const dz = t.z - z;
      const d = hypot(dx, dz);
      if (t.roar && d < 9.5) game.after(0.1 + d * 0.07, () => t.roar(dx, dz));
    }
    if (this.mouse && !this.mouse.found && hypot(this.mouse.x - x, this.mouse.z - z) < 12) game.after(1.1, () => this.mouse && this.squeak());
    const near = game.critters
      .filter((c) => c.root.visible && c.mode !== 'sleep' && c.play)
      .map((c) => ({ c, d: hypot(c.root.position.x - x, c.root.position.z - z) }))
      .filter((q) => q.d < 15)
      .sort((a, b) => a.d - b.d)
      .slice(0, 6);
    near.forEach(({ c }, i) => game.after(0.65 + i * 0.36, () => {
      if (!this.free) return;
      sfx.animal(c.name);
      const was = c.heading;
      if (!c.dest && !c.fly) {
        c.face(x, z);
        game.after(1.7, () => { if (!c.dest && this.free) c.heading = was; });
      }
      c.play('gesture-positive');
      const p = c.root.position;
      game.hearts.emit(p.x, p.y + (c.height || 1.4) + 0.4, p.z, 2, { speed: 0.3, up: 1, life: 1.1, colors: [0xffd23f, 0xff8fc7] });
    }));
  }

  dance() {
    if (!this.canAct || this.danceT > 0) return;
    const { game } = this;
    game.target = null;
    game.idle = 0;
    this.danceT = 3.2;
    game.player.userData.cheering = true;
    [0, 2, 4, 2, 5, 4, 2, 4, 7].forEach((n, i) => game.after(i * 0.32, () => {
      if (this.danceT <= 0) return;
      sfx.scale(n, 0.13);
      if (i % 2 === 0) sfx.drum(i % 4);
      game.sparkles.emit(this.pos.x, 1.9, this.pos.z, 4, { colors: [0xffd23f, 0xff8fc7, 0x8fe0ff], speed: 1.2, up: 1.4, life: 0.9, spread: 0.6 });
    }));
    // whoever stands about nearby joins in
    this.dancers = game.critters.filter((c) => c.mode === 'idle' && !c.dest && !c.fly && hypot(c.root.position.x - this.pos.x, c.root.position.z - this.pos.z) < 9);
    this.dancers.forEach((c, i) => game.after(0.2 + i * 0.12, () => { if (this.danceT > 0 && c.mode === 'idle') { c.joined = true; c.play('dance'); } }));
  }

  endDance() {
    this.danceT = 0;
    const { game } = this;
    if (this.free) game.player.userData.cheering = false; // a party that began meanwhile keeps its own cheering
    for (const c of this.dancers || []) if (c.joined) { c.joined = false; if (c.mode === 'dance' && this.free) c.play('idle'); }
    this.dancers = [];
  }

  petReact(what, back = 0, wait = 0) {
    const { game } = this;
    game.after(wait, () => {
      const c = game.pet;
      if (!c || !this.free) return;
      c.play(what);
      if (back) game.after(back, () => game.pet === c && c.mode === what && this.free && c.play('idle'));
    });
  }

  // ------------------------------------------------------------ picking things up: it flies into the bag, and a run of finds climbs a scale
  picked(kind) {
    this.chain = this.chainT > 0 ? this.chain + 1 : 0;
    this.chainT = 16;
    const n = this.chain;
    this.game.after(0.12, () => sfx.scale(n));
    const v = new THREE.Vector3(this.pos.x + sin(this.game.heading) * 0.9, 1.1, this.pos.z + cos(this.game.heading) * 0.9).project(this.game.camera);
    ui.flyToBag(kind, ((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight);
    this.petReact('hop', 0, 0.3);
    this.squashV += 1.2;
  }

  // a finger on a toy far away: it answers at once (and she walks there as for any tap)
  poke(point) {
    const { ray } = this.game.raycaster;
    for (const t of this.list) {
      if (t.ray) {
        if (t.ray(ray, this.game.t)) return true;
      } else if (point && t.poke && hypot(point.x - t.x, point.z - t.z) < max(t.r, t.clear * 0.85, 0.7)) return t.poke(point), true;
    }
    return false;
  }

  // ------------------------------------------------------------ keyboard: arrows / WASD walk, space jumps, R roars, E dances
  onKey(e, down) {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const steer = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }[e.code];
    if (steer) {
      down ? this.keys.add(e.code) : this.keys.delete(e.code);
      if (this.free && e.code.startsWith('Arrow')) e.preventDefault();
      return;
    }
    if (!down || e.repeat) return;
    const act = { Space: 'jump', KeyR: 'roar', KeyE: 'dance' }[e.code];
    if (!act || !this.canAct) return;
    e.preventDefault(); // or the button that was clicked last would be pressed again
    ui.pressAction(act);
    this[act]();
  }

  steer() {
    const { game, keys } = this;
    const { input } = game;
    if (keys.size && this.free && !game.ptr?.stick && this.canAct) {
      const h = (c) => (keys.has(c) ? 1 : 0);
      const x = max(h('ArrowRight'), h('KeyD')) - max(h('ArrowLeft'), h('KeyA'));
      const y = max(h('ArrowDown'), h('KeyS')) - max(h('ArrowUp'), h('KeyW'));
      const l = hypot(x, y);
      input.x = l ? x / l : 0;
      input.y = l ? y / l : 0;
      input.mag = l ? 1 : 0;
      this.keyed = true;
      if (l) {
        game.idle = 0;
        game.onArrive = null;
        game.endTutorial();
      }
    } else if (this.keyed) {
      this.keyed = false;
      if (!game.ptr?.stick) input.mag = 0;
    }
  }

  // ------------------------------------------------------------ every frame, before the player moves
  update(dt) {
    const { game } = this;
    const { t } = game;
    if (this.fresh) {
      this.fresh = false;
      try {
        this.sprinkle();
      } catch (e) {
        console.error('toys: nothing sprinkled', e); // a place without toys is still a fine place
      }
    }
    if (game.state === 'title') {
      // on the first page she looks at us, hops and waves about
      game.heading = game.camAngle;
      if (!calm && (this.titleT = (this.titleT ?? 2) - dt) < 0) {
        this.titleT = 2.6 + Math.random() * 2;
        if (!this.air.on) this.launch(5.4);
      }
    }
    this.card(dt);
    this.greet(dt);
    this.steer();
    ui.setActions(this.free && !game.day?.minigame);
    this.roarT = max(0, this.roarT - dt);
    this.chainT = max(0, this.chainT - dt);
    this.again = max(0, (this.again || 0) - dt);

    if (this.danceT > 0) {
      this.danceT -= dt;
      if (this.danceT <= 0 || this.pace > 0.25 || !this.free) this.endDance();
    }

    // flying through the air
    const { air } = this;
    if (air.on) {
      air.v -= GRAVITY * dt;
      air.y += air.v * dt;
      if (air.y <= 0) this.landed(min(1, -air.v / 9));
    }

    const p = this.pos;
    for (const toy of this.list) {
      const d = hypot(toy.x - p.x, toy.z - p.z);
      if (toy.broken) continue;
      this.safely(toy, () => toy.update?.(dt, t, d));
      if (!toy.r) continue;
      if (d < toy.r && toy.armed && this.free && (toy.soft || air.y < 0.35)) {
        toy.armed = false;
        this.safely(toy, () => toy.hit?.(max(0.2, this.pace * 0.5)));
      } else if (d > toy.r + 0.35) toy.armed = true;
    }
    this.updateBits(dt);
    this.updateMouse(dt, t);
    this.extra?.(dt, t);
    this.dust.update(dt);
    this.drops.update(dt);
    this.flakes.update(dt);
  }

  // ------------------------------------------------------------ the drawn dino: lifted, squashed and leaning only while the picture is taken
  pose(dt) {
    const { game } = this;
    const { player } = game;
    const p = player.position;

    const moved = hypot(p.x - this.last.x, p.z - this.last.z);
    const jumped = moved > 1.2; // carried somewhere, not walked
    this.pace += ((jumped ? 0 : min(1, moved / max(dt, 0.001) / 4.2)) - this.pace) * min(1, dt * 12);
    this.last.copy(p);
    if (!jumped && this.free && !this.air.on && p.y < 0.05 && this.pace > 0.25) this.footsteps(moved);
    this.updatePrints(dt);

    // leaning into a turn
    let turn = player.rotation.y - this.lastTurn;
    this.lastTurn = player.rotation.y;
    turn = Math.atan2(sin(turn), cos(turn)) / max(dt, 0.001);
    const lean = max(-0.2, min(0.2, -turn * 0.035)) * this.pace;
    this.lean += (lean - this.lean) * min(1, dt * 9);

    this.squashV += (-this.squash * 190 - this.squashV * 15) * dt;
    this.squash = max(-0.32, min(0.3, this.squash + this.squashV * dt));
    this.kickV += (-this.kick * 150 - this.kickV * 13) * dt;
    this.kick += this.kickV * dt;

    this.kept = { y: p.y, rz: player.rotation.z, sx: player.scale.x, sy: player.scale.y, sz: player.scale.z };
    const st = 1 + this.squash + (this.air.on ? min(0.1, abs(this.air.v) * 0.011) : 0);
    p.y += this.air.y;
    player.rotation.z += this.lean;
    player.scale.set(player.scale.x / Math.sqrt(st), player.scale.y * st, player.scale.z / Math.sqrt(st));
    if (this.kick) game.camera.position.y += this.kick; // the camera is placed anew every frame
  }

  unpose() {
    const { player } = this.game;
    const k = this.kept;
    player.position.y = k.y;
    player.rotation.z = k.rz;
    player.scale.set(k.sx, k.sy, k.sz);
  }

  footsteps(moved) {
    this.stepped += moved;
    if (this.stepped < 0.66) return;
    this.stepped = 0;
    this.foot = -this.foot;
    const { game } = this;
    const a = game.player.rotation.y;
    const p = this.pos;
    const x = p.x + cos(a) * 0.17 * this.foot;
    const z = p.z - sin(a) * 0.17 * this.foot;
    sfx.step();
    this.dust.emit(x - sin(a) * 0.25, 0.1, z - cos(a) * 0.25, 2, { colors: this.place.dust, speed: 0.4, up: 0.7, life: 0.55, spread: 0.15 });
    if (this.name === 'seafloor' && this.foot > 0) game.sparkles.emit(p.x, 1.2, p.z, 1, { colors: [0xffffff], speed: 0.2, up: 1.2, life: 1.2 });
    const color = this.wet ? this.wet.color : this.place.print;
    if (this.wet && --this.wet.n <= 0) this.wet = null;
    if (!color) return;
    const i = this.nextMark;
    this.nextMark = (i + 1) % this.nPrints;
    this.marks[i] = { x, z, a: a + PI, life: 7 };
    this.prints.setColorAt(i, new THREE.Color(color));
    this.prints.instanceColor.needsUpdate = true;
  }

  updatePrints(dt) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    this.marks.forEach((k, i) => {
      if (k.life <= 0 && !k.shown) return;
      k.life -= dt;
      const size = max(0, min(1, k.life / 1.6));
      k.shown = size > 0;
      this.prints.setMatrixAt(i, m.compose(v.set(k.x || 0, 0.042, k.z || 0), q.setFromAxisAngle(Y, k.a || 0), s.setScalar(size)));
    });
    this.prints.instanceMatrix.needsUpdate = true;
  }
}

// ================================================================== home: what makes the valley fun to come back to
// Friends move in one by one as days are finished.
const NEIGHBOURS = [
  { kind: 'tri', height: 1.55, at: 0, x: -3.5, z: 1.5 },
  { kind: 'steg', height: 1.6, at: 2, x: 5.5, z: -0.5 },
  { kind: 'raptor', height: 1.6, at: 4, x: -7, z: -5.5 },
  { kind: 'anky', height: 1.35, at: 7, x: 2.5, z: 4 },
  { kind: 'pachy', height: 1.6, at: 10, x: 7.5, z: -5.6 },
];

export function valleyFun(game) {
  const play = game.toys;
  play.add('mushroom', -6.6, 1.6, { size: 1.5, color: 0xff6b6b });
  play.add('mushroom', -8.8, 2.9, { size: 1.15, color: 0xff9f43 });
  play.add('mushroom', -7.9, -0.3, { size: 1.05, color: 0xc48cff });
  play.add('puddle', -4.6, 3.6, { size: 1.35, mud: true });
  play.add('ball', 6.6, 2.1, { size: 1.15 });
  play.add('ball', 8.6, 3.3);
  play.add('pumpkin', 7.8, 1.2);
  play.add('ball', 5.2, 3.6, { size: 0.8 });
  const bruuno = sleepySlide(game);
  trophies(game);
  const friends = NEIGHBOURS.filter((n) => game.saved.stickers.length >= n.at).map((n) => neighbour(game, n));
  play.extra = (dt, t) => {
    bruuno(dt, t);
    friends.forEach((f) => f(dt, t));
  };
}

// Bruuno snoozes behind the egg nests. Tap him: hop up his tail and back to the top of his head, then slide all the way down.
function sleepySlide(game) {
  if (!has('bruunoRig')) return () => {};
  const NECK = [0.5, 0.16, -0.05, -0.12];
  const TAIL = [0.36, 0.1, -0.06, -0.16];
  const { root, b } = posed('bruuno', {
    legFL: [-1.42, 0, 0], legFR: [-1.42, 0, 0], legBL: [-1.42, 0, 0], legBR: [-1.42, 0, 0],
    ...Object.fromEntries(NECK.map((v, i) => [`neck${i + 1}`, [v, 0, 0]])),
    ...Object.fromEntries(TAIL.map((v, i) => [`tail${i + 1}`, [v, 0, 0]])),
    head: [-0.42, 0, 0], lidL: [2.45, 0, 0], lidR: [2.45, 0, 0],
  });
  b.lashL?.scale.setScalar(1);
  b.lashR?.scale.setScalar(1);
  const g = new THREE.Group();
  g.add(root);
  root.position.y = -0.62;
  g.rotation.y = -PI / 2;
  g.scale.setScalar(1.32);
  game.toys.group.add(g);
  g.updateMatrixWorld(true);
  const at = (n) => b[n].getWorldPosition(new THREE.Vector3());
  const tails = Object.keys(b).filter((n) => /^tail\d/.test(n)).sort();
  const necks = Object.keys(b).filter((n) => /^neck\d/.test(n)).sort();
  // lie so that the tip of the tail ends in the gap beside the nests
  const tip = at(tails.at(-1));
  g.position.set(0.4 - tip.x, 0, -14.4 - tip.z);
  g.updateMatrixWorld(true);

  // the way down: along the bones, on top of the skin (found by looking straight down at him)
  const bones = [at('head'), ...necks.reverse().map(at), at('body'), ...tails.map(at)];
  bones.push(bones.at(-1).clone().add(new THREE.Vector3(1.1, 0, 0.35)));
  const line = new THREE.CatmullRomCurve3(bones);
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const skins = [];
  root.traverse((o) => { if (o.isSkinnedMesh) { o.computeBoundingSphere(); o.computeBoundingBox(); skins.push(o); } });
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const p = line.getPoint(i / 26);
    ray.set(new THREE.Vector3(p.x, 14, p.z), down);
    const hit = ray.intersectObjects(skins, false)[0];
    pts.push(new THREE.Vector3(p.x, hit ? hit.point.y : max(0, p.y), p.z));
  }
  // smooth out the bumps, then end on the grass
  for (let n = 0; n < 2; n++) for (let i = 1; i < pts.length - 1; i++) pts[i].y = max(pts[i].y, (pts[i - 1].y + pts[i + 1].y) / 2);
  const end = new THREE.Vector3(2.6, 0, -12.9);
  pts.push(new THREE.Vector3(1.9, 0.05, -13.6), end);
  const path = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const foot = new THREE.Vector3(1.6, 0, -12.6);

  let busy = false;
  let snore = 2;
  const eyes = (shut) => {
    for (const q of ['L', 'R']) {
      b[`lid${q}`]?.rotation.set(shut, 0, 0);
      b[`lash${q}`]?.scale.setScalar(shut ? 1 : 0.001);
    }
  };
  const go = () => {
    if (busy || game.state !== 'play') return;
    busy = true;
    game.camOverride = { pos: new THREE.Vector3(-3.4, 5, -1.6 + 4 * max(0, 1.2 - game.camera.aspect)), look: new THREE.Vector3(-3.8, 2.3, -14.4) };
    game.state = 'slide'; // no walking, no buttons until she is down again
    game.target = null;
    const { player } = game;
    const p = player.position;
    const steps = [path.getPoint(0.72), path.getPoint(0.46), path.getPoint(0.03)];
    let k = 0;
    const climb = () => {
      const to = steps[k];
      sfx.jump(k * 2);
      game.heading = Math.atan2(to.x - p.x, to.z - p.z);
      game.hop(p, to, 0.55, 1.3, () => {
        sfx.land(0.4);
        play.squashV -= 2.6;
        k++;
        k < steps.length ? game.after(0.1, climb) : game.after(0.45, slide);
      });
    };
    const play = game.toys;
    const slide = () => {
      sfx.slide(2);
      player.userData.cheering = true;
      eyes(0); // that tickles: he wakes up for a moment
      const look = new THREE.Vector3();
      game.tween(2.1, (q) => {
        const e = 0.03 + 0.97 * (q * q * (1.9 - 0.9 * q));
        path.getPointAt(min(1, e), p);
        path.getPointAt(min(1, e + 0.02), look);
        if (e < 0.98) game.heading = Math.atan2(look.x - p.x, look.z - p.z);
        play.dust.emit(p.x, p.y + 0.1, p.z, 1, { colors: [0xffffff, 0xffe9a8], speed: 0.5, up: 0.7, life: 0.6 });
      }, () => {
        p.copy(end);
        game.camOverride = null;
        play.landed(1);
        game.burst(p, 26, 2, 0.6);
        sfx.scale(7);
        game.after(0.9, () => {
          player.userData.cheering = false;
          eyes(2.45);
          busy = false;
        });
        game.state = 'play';
      });
    };
    climb();
  };
  const item = game.addItem({ pos: foot, hitRadius: 2.5, reach: 1.1, hitY: 1.5, run: go });
  const mid = at('body');
  item.hit.position.set(mid.x, 1.6, mid.z);
  item.hit.scale.set(1.5, 0.9, 0.7);
  game.addBubble({ position: at('head') }, '🎢', 1.7);

  return (dt, t) => {
    const br = sin(t * 1.4);
    root.scale.set(1, 1 + br * 0.012, 1);
    b.head.rotation.z = br * 0.02;
    snore -= dt;
    if (snore < 0) {
      snore = 4.5;
      const h = at('head');
      game.sparkles.emit(h.x - 0.8, h.y + 0.9, h.z, 2, { colors: [0xffffff], speed: 0.3, up: 0.7, life: 2 });
      if (hypot(h.x - game.player.position.x, h.z - game.player.position.z) < 11 && game.state === 'play') sfx.snore();
    }
  };
}

// a medal on a stone beside the path for every finished day
function trophies(game) {
  const done = game.saved.stickers;
  const cell = 128;
  const tex = canvasTex((c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${cell * 0.62}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"`;
    DAYS.forEach((d, i) => c.fillText(d.sticker, ((i % 4) + 0.5) * cell, (((i / 4) | 0) + 0.54) * cell));
  }, cell * 4);
  const stones = [];
  const coins = [];
  const faces = [];
  const spots = [];
  DAYS.forEach((d, i) => {
    const side = i % 2 ? 1 : -1;
    const row = (i / 2) | 0;
    const x = side * (1.75 + 0.12 * (row % 2));
    const z = 8.7 - row * 1.28;
    stones.push(['small', row % 2 ? 0xb9aea6 : 0xa89c94, [x, 0.1, z], [0.42, 0.2, 0.36]], ['small', 0xc9beb4, [x, 0.24, z], [0.3, 0.12, 0.26]]);
    if (!done.includes(d.id)) return;
    const lean = -0.32;
    coins.push(['cyl', 0xffc93c, [x, 0.68, z], [0.4, 0.11, 0.4], [PI / 2 + lean, 0, 0]], ['cyl', 0xfff3cf, [x, 0.68 + 0.012, z + 0.03], [0.33, 0.1, 0.33], [PI / 2 + lean, 0, 0]]);
    const f = new THREE.PlaneGeometry(0.56, 0.56);
    const uv = f.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + (i % 4)) / 4, (uv.getY(k) + 3 - ((i / 4) | 0)) / 4);
    f.rotateX(lean).translate(x, 0.71, z + 0.085);
    faces.push(f);
    spots.push({ x, z });
  });
  const g = game.toys.group;
  const put = (geo, m) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  put(blob(stones), MATERIALS.skin);
  if (!coins.length) return;
  put(blob(coins), MATERIALS.gloss);
  put(mergeGeometries(faces), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05 })).castShadow = false;
  // they twinkle and ring as she walks by
  spots.forEach((s, i) => {
    game.toys.list.push({ kind: 'medal', ...s, r: 0.8, clear: 0.6, armed: true, soft: true, group: new THREE.Group(), hit: () => {
      sfx.scale(i % 8, 0.08);
      game.sparkles.emit(s.x, 0.9, s.z, 6, { colors: [0xffd23f, 0xffffff], speed: 0.8, up: 1.3, life: 0.8 });
    } });
  });
}

// a friend who lives here: strolls about, waves, kicks a ball, bounces, and comes along for a while when tapped
function neighbour(game, { kind, height, x, z }) {
  const c = new Dino(kind, height);
  c.root.position.set(x, 0, z);
  c.heading = c.root.rotation.y = Math.random() * 6;
  game.area.group.add(c.root);
  game.addCritter(c);
  let wait = 1 + Math.random() * 3;
  let greeted = 4;
  let along = 0;
  const p = c.root.position;
  const clear = (tx, tz) => {
    // nothing in the way of a straight walk
    const n = Math.ceil(hypot(tx - p.x, tz - p.z) / 0.5);
    for (let i = 1; i <= n; i++) {
      const qx = p.x + ((tx - p.x) * i) / n;
      const qz = p.z + ((tz - p.z) * i) / n;
      if (game.area.colliders.some((o) => hypot(qx - o.x, qz - o.z) < (o.r || max(o.hw, o.hd)) + 0.8)) return false;
    }
    return true;
  };
  const hopOn = () => {
    // three bounces on the spot
    [0, 1, 2].forEach((i) => game.after(i * 0.75, () => {
      if (c.dest || along > 0) return;
      const toy = game.toys.list.find((q) => q.kind === 'mushroom' && hypot(q.x - p.x, q.z - p.z) < 1.2);
      toy?.poke();
      game.tween(0.7, (k) => (p.y = sin(k * PI) * 1.5), () => (p.y = 0));
    }));
  };
  const stroll = () => {
    const r = Math.random();
    const near = (kinds, d) => game.toys.list.filter((q) => kinds.includes(q.kind) && hypot(q.x - p.x, q.z - p.z) < d && clear(q.x, q.z))[0];
    const ball = r < 0.35 && near(['ball', 'pumpkin'], 9);
    if (ball) return c.goTo(ball.x, ball.z, { speed: 2.8, onArrive: () => { if (hypot(ball.x - p.x, ball.z - p.z) < 1.3) { ball.kick(sin(c.heading), cos(c.heading), 0.8); c.play('hop'); } } });
    const cap = r > 0.8 && near(['mushroom'], 10);
    if (cap) return c.goTo(cap.x, cap.z, { speed: 2.2, onArrive: hopOn });
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * TAU;
      const d = 2 + Math.random() * 4;
      const tx = p.x + cos(a) * d;
      const tz = p.z + sin(a) * d;
      if (hypot(tx, tz) < 12.5 && clear(tx, tz)) return c.goTo(tx, tz, { speed: 1.5 });
    }
  };
  game.addItem({
    track: c.root, hitRadius: 0.95, reach: 2.4, hitY: height * 0.5,
    run: () => {
      sfx.animal(kind);
      c.face(game.player.position.x, game.player.position.z);
      c.play('gesture-positive');
      game.hearts.emit(p.x, height + 0.5, p.z, 6, { speed: 0.6, up: 1.3, life: 1.5, colors: HEARTS });
      c.dest = null;
      along = 24;
      game.after(0.9, () => { if (along > 0) game.addFollower(c); });
    },
  });
  return (dt) => {
    if (game.state === 'slide') return;
    greeted -= dt;
    if (along > 0) {
      if ((along -= dt) <= 0) {
        game.followers = game.followers.filter((f) => f !== c);
        c.dest = null;
        c.play('gesture-positive');
        wait = 2.5;
      }
      return;
    }
    const q = game.player.position;
    if (greeted < 0 && !c.dest && p.y === 0 && game.state === 'play' && hypot(q.x - p.x, q.z - p.z) < 3.6) {
      greeted = 18;
      wait = max(wait, 2.5);
      c.face(q.x, q.z);
      c.gesture('gesture-positive');
    }
    if (!c.dest && (wait -= dt) < 0) {
      wait = 2.5 + Math.random() * 5;
      stroll();
    }
  };
}
