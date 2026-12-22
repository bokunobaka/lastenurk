// Mini-game: a flight over the valley on a pterodactyl. Amber gems and hearts in the air, volcanoes and clouds drifting by.
import * as THREE from 'three';
import { mat, add, makeCloud, SoftMaterial } from '../models.js';
import { Dino } from '../dinos.js';
import { makeGlow, makeVolcano, makePalm, makeConifer, makeBigTree, makeRock, bake } from '../scenery.js';
import { rng, makeWater, birds, rainbow, groundMarks } from './util.js';

export const LENGTH = 230;
export const FLY_Y = 7;
export const pathX = (z) => 5 * Math.sin(z * 0.045) + 2.5 * Math.sin(z * 0.11);

const smooth = THREE.MathUtils.smoothstep;
const riverX = (z) => pathX(z) * 1.5 + 7 * Math.sin(z * 0.031 + 1);
// the land under the flight: a flat river valley, soft hills at its sides, higher ones far out
function land(x, z) {
  const river = Math.abs(x - riverX(z));
  const d = Math.min(river, Math.abs(x - pathX(z)) + 2);
  const bumps = 0.55 + 0.3 * Math.sin(x * 0.13 + z * 0.05) + 0.3 * Math.sin(z * 0.11 - x * 0.06 + 1);
  return smooth(river, 5, 12) * (0.5 + 0.4 * Math.sin(x * 0.3 + z * 0.21)) + smooth(d, 9, 30) * 6.5 * bumps + smooth(Math.abs(x - pathX(z)), 32, 75) * 9 * (0.6 + bumps * 0.6);
}

function landMesh() {
  const nx = 72, nz = 130, W = 210, D = LENGTH + 210;
  const geo = new THREE.PlaneGeometry(W, D, nx, nz).rotateX(-Math.PI / 2).translate(0, 0, 45 - D / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color(), k = new THREE.Color();
  const mix = (hex, a) => a > 0 && c.lerp(k.set(hex), Math.min(1, a));
  for (let i = 0; i < p.count; i++) {
    // points lie closer together near the middle
    const t = p.getX(i) / (W / 2);
    const z = p.getZ(i), x = Math.sign(t) * (Math.abs(t) * 0.45 + Math.abs(t) ** 2.4 * 0.55) * (W / 2) + riverX(z) * (1 - Math.abs(t)) ** 2;
    const y = land(x, z);
    p.setXYZ(i, x, y, z);
    uv.setXY(i, x / 9, -z / 9);
    const patch = 0.5 + 0.35 * Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) + 0.25 * Math.sin(z * 0.17 + x * 0.08);
    c.set(0x62b552).lerp(k.set(0x9ed866), Math.min(1, Math.max(0, patch)));
    mix(0xc3e07a, smooth(y, 5, 13) * 0.6);
    // fields of flowers here and there, sand along the river
    const f = Math.sin(x * 0.16 + 2) * Math.sin(z * 0.075 + x * 0.03);
    mix([0xff9fc9, 0xffdc6a, 0xb9a0f5][((Math.floor(z / 42) % 3) + 3) % 3], smooth(f, 0.55, 0.85) * smooth(Math.abs(x - riverX(z)), 8, 13) * 0.72);
    mix(0xf0d9a0, 1 - smooth(Math.abs(x - riverX(z)), 5, 7.6));
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new SoftMaterial({ vertexColors: true, map: groundMarks('grass'), roughness: 0.95 }));
  m.receiveShadow = true;
  return m;
}

export function buildSky(game) {
  const g = new THREE.Group();
  const rand = rng(181);

  // the valley far below with its winding river
  g.add(landMesh());
  const course = [];
  for (let z = 42; z > -LENGTH - 130; z -= 6) course.push([riverX(z), z]);
  g.add(makeWater({ path: course, width: 8.6, y: 0.62, color: 0x3fb8ea, flow: [0, 0.5] }));

  // forests in groups along the way, a few stones by the water
  const decor = new THREE.Group();
  const put = (o, x, z, s = 1) => {
    o.position.set(x, land(x, z) - 0.2, z);
    o.rotation.y = rand() * 6;
    o.scale.setScalar(s);
    decor.add(o);
  };
  for (let i = 0; i < 42; i++) {
    const z = 14 - rand() * (LENGTH + 50);
    const x = pathX(z) + (i % 2 ? 1 : -1) * (13 + rand() * 30);
    if (Math.abs(x - riverX(z)) < 9) continue;
    for (let k = 3; k > 0; k--) {
      const a = x + (rand() - 0.5) * 9, b = z + (rand() - 0.5) * 9;
      if (Math.abs(a - riverX(b)) > 7) put(i % 4 === 0 ? makePalm(rand, 3.5 + rand() * 1.5) : i % 4 === 1 ? makeBigTree(rand, 4 + rand() * 2) : makeConifer(rand, 4.5 + rand() * 3), a, b);
    }
  }
  for (let i = 0; i < 26; i++) {
    const z = 10 - i * 11;
    put(makeRock(0xa8aeb8, 0.8 + rand() * 0.9, rand), riverX(z) + (i % 2 ? 5.2 : -5.2), z);
  }
  g.add(bake(decor));
  for (let i = 0; i < 4; i++) {
    const z = -34 - i * 62;
    const v = makeVolcano(15 + rand() * 6);
    const x = pathX(z) + (i % 2 ? 37 : -37);
    v.position.set(x, land(x, z) - 4, z);
    g.add(v);
  }

  // clouds at both sides, and a white sea of them far out
  for (let i = 0; i < 46; i++) {
    const c = makeCloud();
    const z = -6 - (i / 46) * (LENGTH + 60);
    const side = i % 2 ? 1 : -1;
    const near = i % 3 === 0;
    c.position.set(pathX(z) + side * (near ? 13 + rand() * 4 : 24 + rand() * 26), near ? 4 + rand() * 9 : 9 + rand() * 13, z);
    c.scale.setScalar(near ? 1 + rand() * 0.8 : 2 + rand() * 2.4);
    c.rotation.y = (rand() - 0.5) * 0.8;
    g.add(c);
  }

  // rainbows to fly through, and flocks of white birds
  for (const [z, r] of [[-52, 19], [-128, 21], [-LENGTH + 5, 24]]) rainbow(g, pathX(z), z, r);
  const flock = [];
  for (let i = 0; i < 6; i++) {
    const z = -18 - i * 38, x = pathX(z) + (i % 2 ? 9 : -9), y = 3.6 + (i % 3) * 3.4;
    for (let k = 0; k < 6; k++) flock.push({ x: x + (rand() - 0.5) * 5, y: y + (rand() - 0.5) * 1.6, z: z + (rand() - 0.5) * 5, r: 6, speed: 0.11 * (i % 2 ? -1 : 1), phase: i * 0.31 + k * 0.012, size: 1.5 + rand() * 0.5 });
  }
  birds(g, flock);

  // other pterodactyls gliding along
  const mates = [];
  for (let i = 0; i < 4; i++) {
    const d = new Dino('ptero', 3.2, i % 2 ? { main: 0xff9a4d, accent: 0xffd23f } : { main: 0x6ad7ff, accent: 0xff7aa8 });
    const z = -30 - i * 55;
    d.root.position.set(pathX(z) + (i % 2 ? 11 : -11), FLY_Y + 3 + (i % 2) * 2, z);
    d.root.rotation.y = Math.PI;
    d.root.traverse((o) => (o.castShadow = false));
    g.add(d.root);
    mates.push(d);
  }

  // amber gems and hearts to gather
  const stars = [];
  for (let i = 0; i < 34; i++) {
    const z = -10 - i * 6.4;
    const off = (rand() - 0.5) * 5.2;
    const heart = i % 7 === 6;
    const m = new THREE.Group();
    const body = add(m, new THREE.OctahedronGeometry(0.5), new THREE.MeshBasicMaterial({ color: heart ? 0xff5fae : 0xffb21f }), [0, 0, 0]);
    body.scale.set(1, 1.25, 0.7);
    m.add(makeGlow(heart ? 0xff9ac7 : 0xffd27a, 2.8));
    m.position.set(pathX(z) + off, FLY_Y + 1.0 + Math.sin(i) * 0.9, z);
    g.add(m);
    stars.push({ group: m, taken: false, heart });
  }

  // the finish: a big golden ring
  const arch = new THREE.Group();
  const ring = add(arch, new THREE.TorusGeometry(5, 0.55, 12, 36), 0xffd23f, [0, FLY_Y + 1, 0]);
  const ringGlow = makeGlow(0xfff1a8, 18);
  ringGlow.position.set(0, FLY_Y + 1, 0);
  arch.add(ringGlow);
  arch.position.set(pathX(-LENGTH + 5), 0, -LENGTH + 5);
  g.add(arch);

  // the pterodactyl that carries the little dino
  const ptero = new Dino('ptero', 4.4);
  g.add(ptero.root);

  const update = (dt, t) => {
    // gems far ahead are not drawn yet (nor are those behind)
    const z = game.player.position.z;
    for (const s of stars) if (!s.taken) s.group.visible = s.group.position.z > z - 64 && s.group.position.z < z + 12;
    mates.forEach((d) => (d.root.visible = Math.abs(d.root.position.z - z) < 70));
    mates.forEach((d) => d.root.visible && d.update(dt));
    ring.rotation.z = t * 0.4;
  };

  return {
    name: 'sky',
    group: g,
    bg: 0xcfeaff,
    fog: { color: 0xe3f3ff, near: 40, far: 130 },
    light: { hemi: 1.1, sun: 1.6 },
    camScale: 1.25,
    spawn: new THREE.Vector3(pathX(8), FLY_Y, 8),
    heading: Math.PI,
    clamp: () => {},
    colliders: [],
    update,
    stars, ptero, finishZ: -LENGTH + 5,
  };
}
