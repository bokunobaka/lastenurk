// Shared by every area: rolling land, grass and flowers, water, clouds, and small drifting things in the air.
// Nearly everything that moves here is moved by the graphics card, so it costs one draw call and no work per frame.
import * as THREE from 'three';
import { mat, makeCloud, SoftMaterial, WING, TIME, FOCUS, LIT } from '../models.js';
import { makeRock } from '../scenery.js';
import { Dino } from '../dinos.js';
import { Particles, textures, pointMaterial } from '../fx.js';

// deterministic scatter so every area looks the same each time
export function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

const smooth = THREE.MathUtils.smoothstep; // (x, from, to)
const lerp = THREE.MathUtils.lerp;

// ------------------------------------------------------------------ the land
// The land of the area being built: flat (y = 0) where the player walks, soft hills behind, sinking away far off so that
// mountains stand low on the horizon. The strip straight ahead (|x| < 5) stays flat to z = -32.
let land = { flat: 1e9, kind: 'grass', far: 0 };

/** how high the ground is at x, z in the area made last */
export function height(x, z) {
  const { flat, far } = land;
  const r = Math.hypot(x, z);
  if (r <= flat) return 0;
  const front = smooth(-z, -13, 1); // little in front, where the camera is
  const path = z < 0 && z > -40 ? Math.max(smooth(Math.abs(x), 5, 12), smooth(-z, 32, 40)) : 1;
  const bumps = 1.75 + 1.05 * Math.sin(x * 0.17 + 1.1) + 0.8 * Math.sin(z * 0.15 - x * 0.09 + 0.6);
  const rise = smooth(r, flat, flat + 15) * bumps + smooth(r, flat + 9, flat + 24) * 1.1;
  return rise * (0.12 + 0.88 * front) * path - smooth(r, 46, 72) * far;
}

export function place(group, obj, x, z, { rot = 0, scale = 1, y = 0 } = {}) {
  const r = Math.hypot(x, z);
  // big far things stand a little deeper, so that no edge hangs over a slope
  obj.position.set(x, y + height(x, z) - (r > land.flat ? smooth(r, 24, 33) + smooth(r, 40, 44) * 2.6 : 0), z);
  obj.rotation.y = rot;
  obj.scale.setScalar(scale);
  group.add(obj);
  return obj;
}

// what a colour is made of
function kindOf(color) {
  const { h, s, l } = new THREE.Color(color).getHSL({}, THREE.SRGBColorSpace);
  if (l > 0.84 && h > 0.45 && h < 0.75) return 'snow';
  if (h > 0.19 && h < 0.47 && s > 0.2) return 'grass';
  if (l > 0.5) return 'sand';
  return 'rock';
}

// painted brush marks, multiplied into the ground: short strokes for grass, ripples for sand, soft blots for the rest
const marks = {};
export function groundMarks(kind) {
  if (marks[kind]) return marks[kind];
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const r = rng(kind.length * 97 + 5);
  g.fillStyle = '#e9e9e9';
  g.fillRect(0, 0, S, S);
  const wrap = (x, y, reach, draw) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -reach && x + ox < S + reach && y + oy > -reach && y + oy < S + reach) {
      g.save();
      g.translate(x + ox, y + oy);
      draw();
      g.restore();
    }
  };
  const dark = kind === 'snow' ? 226 : kind === 'grass' ? 196 : 206;
  const blots = (n, size, a) => {
    for (let i = 0; i < n; i++) {
      const v = r() < 0.5 ? 255 : dark;
      const s = size * (0.5 + r());
      const flat = 0.5 + r() * 0.5;
      wrap(r() * S, r() * S, s, () => {
        const grad = g.createRadialGradient(0, 0, 0, 0, 0, s);
        grad.addColorStop(0, `rgba(${v},${v},${v},${a})`);
        grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.scale(1, flat);
        g.fillStyle = grad;
        g.fillRect(-s, -s, s * 2, s * 2);
      });
    }
  };
  blots(46, 90, 0.4);
  if (kind === 'grass') {
    g.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const v = r() < 0.55 ? 255 : 202;
      const l = 5 + r() * 9;
      const lean = (r() - 0.5) * 6;
      const a = 0.16 + r() * 0.2;
      wrap(r() * S, r() * S, 16, () => {
        g.strokeStyle = `rgba(${v},${v},${v},${a})`;
        g.lineWidth = 2 + (l % 2);
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(0, -l * 0.6, lean, -l);
        g.stroke();
      });
    }
  } else if (kind === 'sand') {
    g.lineCap = 'round';
    for (let i = 0; i < 74; i++) {
      const w = 30 + r() * 60;
      const v = r() < 0.5 ? 255 : 208;
      const bend = 5 + r() * 8;
      wrap(r() * S, r() * S, 100, () => {
        g.strokeStyle = `rgba(${v},${v},${v},.2)`;
        g.lineWidth = 3 + (bend % 3);
        g.beginPath();
        g.moveTo(-w, 0);
        g.bezierCurveTo(-w / 2, -bend, w / 2, bend, w, 0);
        g.stroke();
      });
    }
    for (let i = 0; i < 260; i++) wrap(r() * S, r() * S, 4, () => {
      g.fillStyle = 'rgba(190,190,190,.4)';
      g.beginPath();
      g.arc(0, 0, 1.3, 0, 7);
      g.fill();
    });
  } else if (kind === 'rock') {
    blots(120, 26, 0.45);
  } else blots(30, 60, 0.35);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.userData.shared = true;
  return (marks[kind] = t);
}

const groundMats = {};

/**
 * The land: `outer` colour far away, `inner` colour out to innerR with a soft edge between. Flat where the player walks.
 * kind ('grass', 'sand', 'snow', 'rock') is guessed from the colours; far = how deep the land sinks towards the horizon.
 */
export function ground(group, outer, inner = outer, innerR = 16, { kind = kindOf(inner), far = kindOf(outer) === 'rock' ? 0 : 10 } = {}) {
  land = { flat: innerR + 1.4, kind, outer: kindOf(outer), inner, outerColor: outer, innerR, far };
  const seg = 120;
  const radii = [0];
  while (radii.at(-1) < 112) radii.push(radii.at(-1) + (radii.at(-1) < innerR + 24 ? 1.05 : 1.05 + (radii.at(-1) - innerR - 24) * 0.14));
  const n = 1 + (radii.length - 1) * seg;
  const pos = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const col = new Float32Array(n * 3);
  // greens a little calmer than a felt pen, so that the dinosaurs are the brightest things around
  const calm = (c) => {
    const o = new THREE.Color(c);
    if (kindOf(c) !== 'grass') return o;
    const h = o.getHSL({}, THREE.SRGBColorSpace);
    return o.setHSL(h.h, h.s * 0.8, h.l * 0.96, THREE.SRGBColorSpace);
  };
  const A = calm(inner);
  const B = calm(outer);
  // darker and lighter patches: grass goes a little cooler in the dark ones and sunnier in the light ones, snow bluer
  const tone = (c, k) => {
    if (kindOf(c) === 'snow') return c.clone().lerp(new THREE.Color(k < 0 ? 0xb4cbf2 : 0xffffff), Math.abs(k) * 0.55);
    const green = kindOf(c) === 'grass';
    const h = c.getHSL({}, THREE.SRGBColorSpace);
    const deep = green ? 0.16 : 0.09;
    return new THREE.Color().setHSL(h.h + (k < 0 ? 0.008 : -0.035) * (green ? 1 : 0), Math.min(1, h.s * (green ? 1 : 1 - 0.1 * k)), h.l * (1 + deep * k), THREE.SRGBColorSpace);
  };
  const Ad = tone(A, -1), Al = tone(A, 0.45), Bd = tone(B, -1), Bl = tone(B, 0.4);
  const a = new THREE.Color(), b = new THREE.Color();
  const put = (i, x, z, r) => {
    const y = height(x, z);
    pos.set([x, y, z], i * 3);
    uv.set([x / 7.5, -z / 7.5], i * 2);
    const patch = 0.5 + 0.3 * Math.sin(x * 0.42 + Math.sin(z * 0.31) * 1.7) + 0.28 * Math.sin(z * 0.5 + x * 0.17 + 2);
    a.copy(Ad).lerp(Al, Math.min(1, Math.max(0, patch)));
    b.copy(Bd).lerp(Bl, Math.min(1, Math.max(0, patch * 0.7 + y * 0.09)));
    // a wavy, soft shore between lawn and outer land
    const ang = Math.atan2(z, x);
    const edge = innerR + 0.4 + 0.7 * Math.sin(ang * 7) + 0.5 * Math.sin(ang * 13 + 1);
    a.lerp(b, smooth(r, edge - 1.5, edge + 1.8)).toArray(col, i * 3);
  };
  put(0, 0, 0, 0);
  for (let j = 1; j < radii.length; j++) for (let i = 0; i < seg; i++) {
    const t = ((i + (j % 2) / 2) / seg) * Math.PI * 2;
    put(1 + (j - 1) * seg + i, Math.cos(t) * radii[j], Math.sin(t) * radii[j], radii[j]);
  }
  const index = [];
  for (let i = 0; i < seg; i++) index.push(0, 1 + ((i + 1) % seg), 1 + i);
  for (let j = 1; j < radii.length - 1; j++) for (let i = 0; i < seg; i++) {
    const p = 1 + (j - 1) * seg + i, q = 1 + (j - 1) * seg + ((i + 1) % seg), P = p + seg, Q = q + seg;
    if (j % 2) index.push(p, q, P, q, Q, P);
    else index.push(p, Q, P, p, q, Q);
  }
  const geo = new THREE.BufferGeometry().setIndex(index);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = (groundMats[kind] ??= new SoftMaterial({ vertexColors: true, map: groundMarks(kind), roughness: kind === 'snow' ? 0.75 : 0.96, envMapIntensity: 0.8 }));
  const mesh = new THREE.Mesh(geo, m);
  mesh.receiveShadow = true;
  mesh.name = 'ground';
  group.add(mesh);
  return mesh;
}

export const circleClamp = (R) => (p) => {
  const r = Math.hypot(p.x, p.z);
  if (r > R) {
    p.x *= R / r;
    p.z *= R / r;
  }
};

// a ring of posts + two rails (low fence marking the play area)
export function fenceRing(group, R, color = 0xffffff, rail = 0xffd6ea) {
  const N = 56;
  const posts = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.11, 0.8, 4, 10), mat(color), N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    posts.setMatrixAt(i, m4.makeTranslation(Math.cos(a) * R, 0.5, Math.sin(a) * R));
  }
  posts.castShadow = posts.receiveShadow = true;
  group.add(posts);
  for (const y of [0.35, 0.75]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.05, 6, 120), mat(rail));
    r.rotation.x = Math.PI / 2;
    r.position.y = y;
    group.add(r);
  }
}

// twinkling stars, more of them low in the sky where the camera looks
export function stars(group, n, radius = 90) {
  const count = Math.round(n * 1.6);
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const rand = rng(11);
  for (let i = 0; i < count; i++) {
    const a = Math.PI + rand() * Math.PI; // the half the camera looks at
    const e = 0.095 + rand() ** 1.7 * 0.9;
    pos.set([Math.cos(a) * Math.cos(e) * radius, Math.sin(e) * radius, Math.sin(a) * Math.cos(e) * radius], i * 3);
    seed[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const pts = new THREE.Points(geo, pointMaterial(textures.star, /* glsl */ `
    uniform float time, viewScale;
    attribute float seed;
    varying vec4 vCol;
    varying float vRot;
    void main() {
      float tw = 0.55 + 0.45 * sin(time * (0.8 + seed * 1.7) + seed * 40.0);
      vCol = vec4(mix(vec3(1.0, 0.92, 0.7), vec3(0.85, 0.92, 1.0), seed), tw);
      vRot = seed * 2.0;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = viewScale * (0.012 + 0.02 * seed * seed);
    }`, {}, 0));
  pts.frustumCulled = false;
  pts.renderOrder = -50;
  group.add(pts);
  return pts;
}

// scatter `n` things on a ring between rMin and rMax, skipping spots `skip(x, z)` says no to
export function scatter(rand, n, rMin, rMax, fn, skip = () => false) {
  let placed = 0;
  for (let tries = 0; placed < n && tries < n * 6; tries++) {
    const a = rand() * Math.PI * 2;
    const r = rMin + Math.sqrt(rand()) * (rMax - rMin);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (skip(x, z)) continue;
    fn(x, z, placed++);
  }
}

// a ring of boulders marking the edge of the play area
export function boulderRing(group, rand, R, color = 0x8e98a3, n = 40) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = R + 0.6 + rand() * 0.5;
    const s = 0.7 + rand() * 0.7;
    const rock = makeRock(color + (i % 3) * 0x050505, s, rand);
    rock.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    group.add(rock);
  }
}

// ------------------------------------------------------------------ grass and flowers
// makes a material sway in the wind: the higher a point is above the ground, the more it moves
function swaying(m, much = 0.12) {
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.uniforms.time = TIME;
    sh.vertexShader = `uniform float time;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 root = instanceMatrix[3].xz;
      #else
        vec2 root = vec2(0.0);
      #endif
      float bend = position.y * position.y * ${(much * 9).toFixed(2)};
      transformed.x += bend * (sin(time * 1.6 + root.x * 0.45 + root.y * 0.3) + 0.4 * sin(time * 3.7 + root.x * 1.9));
      transformed.z += bend * 0.5 * sin(time * 1.3 + root.y * 0.5);`);
  };
  m.customProgramCacheKey = () => `sway${much}`;
  return m;
}

// a clump of curved blades; colours go from dark at the root to white at the tip (multiplied by the clump's own colour)
let clump;
function grassClump() {
  if (clump) return clump;
  const pos = [], col = [], nor = [], index = [];
  const r = rng(3);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + r();
    const lean = 0.05 + r() * 0.13;
    const h = 0.2 + r() * 0.17;
    const w = 0.026 + r() * 0.012;
    const ox = Math.cos(a) * 0.05, oz = Math.sin(a) * 0.05;
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    const o = pos.length / 3;
    for (const [k, wide] of [[0, 1], [0.45, 0.92], [0.8, 0.55], [1, 0]]) {
      const cx = ox + Math.cos(a) * lean * k * k, cz = oz + Math.sin(a) * lean * k * k;
      for (const s of wide ? [-1, 1] : [0]) {
        pos.push(cx + px * s * wide, h * k, cz + pz * s * wide);
        const v = 0.5 + 0.5 * k;
        col.push(v, v, v * (1 - 0.12 * k));
        nor.push(Math.cos(a) * 0.35, 0.94, Math.sin(a) * 0.35);
      }
    }
    index.push(o, o + 2, o + 1, o + 1, o + 2, o + 3, o + 2, o + 4, o + 3, o + 3, o + 4, o + 5, o + 4, o + 6, o + 5);
  }
  clump = new THREE.BufferGeometry().setIndex(index);
  clump.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  clump.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  clump.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  clump.userData.shared = true;
  return clump;
}

// a small flower on a stem: five round petals (white, take the flower's colour) and a yellow middle
let bloom;
function flowerGeo() {
  if (bloom) return bloom;
  const pos = [], col = [], nor = [], index = [];
  const fan = (cx, cy, cz, rx, rz, turn, c, lift, n = 7) => {
    const o = pos.length / 3;
    const push = (x, z, up) => {
      pos.push(cx + Math.cos(turn) * x - Math.sin(turn) * z, cy + up, cz + Math.sin(turn) * x + Math.cos(turn) * z);
      col.push(...c);
      nor.push(0, 0.9, 0.42);
    };
    push(0, 0, 0);
    for (let i = 0; i < n; i++) push(Math.cos((i / n) * 6.283) * rx, Math.sin((i / n) * 6.283) * rz, lift * Math.cos((i / n) * 6.283));
    for (let i = 0; i < n; i++) index.push(o, o + 1 + ((i + 1) % n), o + 1 + i);
  };
  const H = 0.3;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283;
    fan(Math.cos(a) * 0.075, H, Math.sin(a) * 0.075, 0.066, 0.054, a, [1, 1, 1], 0.022);
  }
  fan(0, H + 0.026, 0, 0.042, 0.042, 0, [2, 1.4, 0.18], 0, 8);
  const o = pos.length / 3; // the stem, seen from two sides
  for (const [x, z] of [[0.011, 0], [0, 0.011]]) for (const s of [-1, 1]) for (const y of [0, H]) {
    pos.push(x * s, y, z * s);
    col.push(0.22, 0.5, 0.16);
    nor.push(0, 1, 0);
  }
  for (const k of [0, 4]) index.push(o + k, o + k + 1, o + k + 2, o + k + 1, o + k + 3, o + k + 2);
  bloom = new THREE.BufferGeometry().setIndex(index);
  bloom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bloom.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  bloom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  bloom.userData.shared = true;
  return bloom;
}

let grassMat, flowerMat;
const FLOWERS = [0xffffff, 0xff9ccb, 0xffe07a, 0xb7a2ff, 0xff8f8f];

/** clumps of swaying grass, and little flowers in groups where the land is green */
export function tufts(group, rand, n, R, color = 0x7ed36a, { flowers = kindOf(color) === 'grass' ? Math.round(n * 0.42) : 0 } = {}) {
  grassMat ??= swaying(new SoftMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }));
  flowerMat ??= swaying(new SoftMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), 0.1);
  const extra = rng(n + 17); // our own dice, so that `rand` goes on as before and areas keep their layout
  const bare = land.kind !== 'grass' && land.outer === 'grass'; // a sandy middle: grass grows round its edge
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    let r = Math.sqrt(rand()) * R;
    const s = 0.9 + rand() * 0.8;
    if (bare) r = land.innerR - 2.2 + (r / R) ** 2 * 6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    list.push([x, z, s]);
    for (let k = extra() < 0.55 ? 2 : 1; k > 0; k--) list.push([x + (extra() - 0.5) * 0.7, z + (extra() - 0.5) * 0.7, s * (0.6 + extra() * 0.4)]);
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  const many = (geo, material, items, paint) => {
    const mesh = new THREE.InstancedMesh(geo, material, items.length);
    items.forEach(([x, z, s, turn = extra() * 6.28], i) => {
      mesh.setMatrixAt(i, m4.compose(v.set(x, height(x, z) - 0.01, z), q.setFromAxisAngle(Y, turn), sc.setScalar(s)));
      mesh.setColorAt(i, paint(i, x, z));
    });
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const tint = new THREE.Color(color);
  // clumps take after the ground they grow from
  const soil = new THREE.Color(kindOf(land.inner) === 'grass' ? land.inner : land.outer === 'grass' ? land.outerColor : color);
  many(grassClump(), grassMat, list, () => c.copy(tint).lerp(soil, 0.35).multiplyScalar(0.86 + extra() * 0.34));
  if (flowers) {
    const spots = [];
    while (spots.length < flowers) {
      const a = extra() * 6.283;
      const r = bare ? land.innerR - 1.5 + extra() * 6 : 2.5 + Math.sqrt(extra()) * (R - 1.5);
      const kind = (extra() * FLOWERS.length) | 0;
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      for (let k = 3 + extra() * 5; k > 0; k--) spots.push([cx + (extra() - 0.5) * 1.5, cz + (extra() - 0.5) * 1.5, 0.75 + extra() * 0.55, extra() * 1.2 - 0.6, kind]);
    }
    many(flowerGeo(), flowerMat, spots, (i) => c.set(FLOWERS[spots[i][4]]));
  }
}

// ------------------------------------------------------------------ things that go round and round: butterflies, small fish
let flapGeo, fishGeo;
function flockMesh(base, list, { flap = 0, wag = 0, beat = 1 }) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  for (const k of ['position', 'normal']) g.setAttribute(k, base.attributes[k]);
  const A = new Float32Array(list.length * 4), B = new Float32Array(list.length * 4), C = new Float32Array(list.length * 3);
  list.forEach((o, i) => {
    A.set([o.x, o.y, o.z, o.r], i * 4);
    B.set([o.speed, o.phase, o.size, o.bob ?? 0.3], i * 4);
    new THREE.Color(o.color).toArray(C, i * 3);
  });
  g.setAttribute('orbit', new THREE.InstancedBufferAttribute(A, 4));
  g.setAttribute('way', new THREE.InstancedBufferAttribute(B, 4));
  g.setAttribute('tint', new THREE.InstancedBufferAttribute(C, 3));
  g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { flap: { value: flap }, wag: { value: wag }, beat: { value: beat } }]),
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      uniform float time, flap, wag, beat;
      attribute vec4 orbit, way;
      attribute vec3 tint;
      varying vec3 vTint;
      vec3 at(float a) { return vec3(cos(a) * orbit.w + 0.35 * orbit.w * sin(a * 2.3 + way.y), way.w * sin(a * 5.0 + way.y), sin(a * 1.31) * orbit.w * 0.8); }
      void main() {
        float a = time * way.x + way.y * 7.0;
        vec3 p = position * way.z;
        float f = abs(sin(time * (13.0 + way.y) * beat + way.y * 9.0)) * flap;
        p.y += abs(p.x) * f * 1.5;
        p.x *= 1.0 - 0.45 * f;
        p.x += wag * sin(time * 9.0 + way.y * 9.0 + position.z * 5.0) * way.z * max(0.0, 0.5 - position.z);
        vec3 dir = normalize(at(a + 0.02) - at(a)) * sign(way.x);
        vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), dir));
        p = side * p.x + vec3(0.0, 1.0, 0.0) * p.y + dir * p.z + orbit.xyz + at(a);
        vec3 n = side * normal.x + vec3(0.0, 1.0, 0.0) * normal.y + dir * normal.z;
        vTint = tint * (flap > 0.0 ? 0.8 + 0.3 * f : 0.72 + 0.3 * n.y + 0.12 * n.z);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform vec3 lit;
      varying vec3 vTint;
      void main() {
        gl_FragColor = vec4(min(vTint * lit, vec3(1.0)), 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    side: THREE.DoubleSide, fog: true, toneMapped: false,
  });
  m.uniforms.time = TIME;
  m.uniforms.lit = LIT;
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}

const mergeSimple = (parts) => {
  const pos = [], nor = [], index = [];
  for (const g of parts) {
    const o = pos.length / 3;
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    index.push(...Array.from(g.index.array, (i) => i + o));
  }
  const out = new THREE.BufferGeometry().setIndex(index);
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
};

/** butterflies wandering in loops over a circle of radius R */
export function butterflies(group, { n = 7, R = 13, y = 1.1, colors = [0xff9a4d, 0xffd75a, 0x8fc7ff, 0xd0a8ff, 0xff9ccb], size = 0.95 } = {}) {
  flapGeo ??= mergeSimple([WING, WING.clone().scale(-1, 1, 1)]);
  const r = rng(29);
  const list = Array.from({ length: n }, (_, i) => {
    const a = r() * 6.28, d = 2 + r() * (R - 4);
    return { x: Math.cos(a) * d, y: y + r() * 1.1, z: Math.sin(a) * d - 1.5, r: 1.6 + r() * 2.6, speed: (0.22 + r() * 0.2) * (r() < 0.5 ? -1 : 1), phase: r(), size: size * (0.8 + r() * 0.5), color: colors[i % colors.length] };
  });
  const m = flockMesh(flapGeo, list, { flap: 0.9 });
  group.add(m);
  return m;
}

/** little schools of fish */
export function fish(group, { schools = 5, n = 8, R = 17, colors = [0xffb347, 0xff7aa8, 0xffe066, 0x8fe3ff, 0xffffff] } = {}) {
  if (!fishGeo) {
    const body = new THREE.SphereGeometry(0.5, 10, 7).scale(0.34, 0.6, 1);
    const tail = new THREE.CircleGeometry(0.34, 3).rotateY(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0, -0.62);
    fishGeo = mergeSimple([body, tail]);
  }
  const r = rng(43);
  const list = [];
  for (let s = 0; s < schools; s++) {
    const a = Math.PI * (1.05 + (0.9 * s) / Math.max(1, schools - 1)), d = R * (0.55 + r() * 0.5);
    const speed = (0.16 + r() * 0.1) * (s % 2 ? -1 : 1), phase = r(), rr = 3 + r() * 3, y = 2.2 + r() * 3;
    for (let k = 0; k < n; k++) list.push({ x: Math.cos(a) * d + (r() - 0.5) * 2.4, y: y + (r() - 0.5) * 1.3, z: Math.sin(a) * d + (r() - 0.5) * 2, r: rr, speed, phase: phase + (r() - 0.5) * 0.05, size: 0.42 + r() * 0.25, bob: 0.25, color: colors[s % colors.length] });
  }
  const m = flockMesh(fishGeo, list, { wag: 0.32 });
  group.add(m);
  return m;
}

// ------------------------------------------------------------------ things that drift in the air, always around the player
/**
 * n sprites in a box (width, height, depth) that moves with the player; they come back on the other side.
 * v = speed [x, y, z], sway = how far they swing, twinkle = go on and off, cover = 0 light .. 1 paint
 */
export function drift(group, map, { n = 60, box = [34, 9, 30], v = [0.2, -0.5, 0], sway = 0.4, size = 0.2, colors = [0xffffff], alpha = 1, twinkle = 0, spin = 1, cover, lit = false, low = 0.1 } = {}) {
  const seed = new Float32Array(n * 4), col = new Float32Array(n * 3);
  const r = rng(n * 13 + 1);
  for (let i = 0; i < n; i++) {
    seed.set([r(), r(), r(), r()], i * 4);
    new THREE.Color(colors[i % colors.length]).toArray(col, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  g.setAttribute('tint', new THREE.BufferAttribute(col, 3));
  const m = pointMaterial(map, /* glsl */ `
    uniform float time, viewScale, size, sway, alpha, twinkle, spin, low;
    uniform vec3 box, speed, focus, lit;
    attribute vec4 seed;
    attribute vec3 tint;
    varying vec4 vCol;
    varying float vRot;
    void main() {
      vec3 p = seed.xyz * box + speed * time * (0.6 + 0.8 * seed.w);
      p.x += sway * sin(time * (0.5 + seed.w) + seed.x * 40.0);
      p.z += sway * 0.6 * cos(time * (0.4 + seed.w) + seed.y * 40.0);
      vec3 mid = vec3(focus.x, 0.0, focus.z - 3.0);
      p.xz = mod(p.xz - mid.xz + box.xz * 0.5, box.xz) - box.xz * 0.5;
      p.y = mod(p.y, box.y);
      vec3 e = vec3(abs(p.x) / box.x * 2.0, p.y / box.y, abs(p.z) / box.z * 2.0);
      float a = alpha * smoothstep(1.0, 0.8, max(e.x, e.z)) * smoothstep(0.0, 0.06, e.y) * smoothstep(1.0, 0.85, e.y);
      a *= mix(1.0, smoothstep(0.1, 0.9, 0.5 + 0.5 * sin(time * (0.8 + seed.w * 1.4) + seed.z * 50.0)), twinkle);
      vCol = vec4(tint * lit, a);
      vRot = spin * (seed.w * 6.283 + time * (seed.x - 0.5) * 3.0);
      vec4 mv = viewMatrix * vec4(p.x + mid.x, p.y + low, p.z + mid.z, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = size * (0.7 + 0.6 * seed.y) * viewScale * projectionMatrix[1][1] * 0.38 / max(0.1, -mv.z);
    }`, {
    size: { value: size }, sway: { value: sway }, alpha: { value: alpha }, twinkle: { value: twinkle }, spin: { value: spin }, low: { value: low },
    box: { value: new THREE.Vector3(...box) }, speed: { value: new THREE.Vector3(...v) }, focus: FOCUS, lit: lit ? LIT : { value: new THREE.Color(1, 1, 1) },
  }, cover);
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  pts.renderOrder = 9;
  group.add(pts);
  return pts;
}

export const fireflies = (group, o) => drift(group, textures.glow, { n: 46, box: [32, 3.4, 26], v: [0.15, 0.05, 0.1], sway: 1.1, size: 0.42, colors: [0xf0ff8a, 0xffe27a], twinkle: 1, cover: 0, low: 0.3, ...o });
export const fallingLeaves = (group, o) => drift(group, textures.leaf, { n: 34, box: [34, 9, 28], v: [0.35, -0.55, 0.1], sway: 0.9, size: 0.34, colors: [0x7fc95a, 0xb6d957, 0xf0c64a], lit: true, ...o });
export const petals = (group, o) => drift(group, textures.petal, { n: 40, box: [34, 8, 28], v: [0.5, -0.42, 0.12], sway: 0.8, size: 0.24, colors: [0xffb7d5, 0xffd9e8, 0xffffff], lit: true, ...o });
export const snowfall = (group, o) => drift(group, textures.snow, { n: 420, box: [36, 13, 32], v: [0.35, -1.3, 0.1], sway: 0.5, size: 0.2, colors: [0xffffff], ...o });
export const risingBubbles = (group, o) => drift(group, textures.bubble, { n: 70, box: [34, 10, 28], v: [0, 0.9, 0], sway: 0.35, size: 0.26, spin: 0, ...o });
export const dustMotes = (group, o) => drift(group, textures.glow, { n: 60, box: [28, 6, 24], v: [0.12, 0.06, 0.05], sway: 0.6, size: 0.16, colors: [0xfff0c0, 0xffffff], alpha: 0.75, twinkle: 0.8, cover: 0.15, ...o });
export const fluff = (group, o) => drift(group, textures.snow, { n: 34, box: [34, 6, 28], v: [0.55, 0.05, 0.1], sway: 0.7, size: 0.15, colors: [0xffffff], alpha: 0.85, ...o });
const blownSand = (group) => drift(group, textures.glow, { n: 70, box: [36, 3, 28], v: [1.5, 0.05, 0.2], sway: 0.5, size: 0.17, colors: [0xffe9bd, 0xf5cf8c], alpha: 0.7, cover: 0.6 });

// ------------------------------------------------------------------ water
const CAUSTIC = /* glsl */ `
  float web(vec2 w, float t) {
    vec2 p = mod(w, 6.2831853) - 250.0;
    vec2 i = p;
    float c = 1.0;
    for (int n = 0; n < 3; n++) {
      float q = t * (1.0 - 3.5 / float(n + 1));
      i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x));
      c += 1.0 / length(vec2(p.x / (sin(i.x + q) / 0.005), p.y / (cos(i.y + q) / 0.005)));
    }
    c = 1.17 - pow(c / 3.0, 1.4);
    return clamp(pow(abs(c), 8.0), 0.0, 1.0);
  }`;

/** the water look: pass a colour; the mesh needs an `edge` attribute (metres to the shore), or `disc` = a round shape */
export function waterMaterial({ color = 0x4fc7e8, shallow = null, deep = null, hot = 0, foam = 0xffffff, flow = [0.12, 0.06], disc = null, glow = 0 } = {}) {
  const c = new THREE.Color(color);
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      shallow: { value: shallow === null ? c.clone().lerp(new THREE.Color(0xd8fff2), 0.32) : new THREE.Color(shallow) },
      hot: { value: hot }, // 1 = lava: glowing cracks, no sky on it
      deep: { value: deep === null ? c.clone().lerp(new THREE.Color(0x0a4fae), 0.38) : new THREE.Color(deep) },
      foam: { value: new THREE.Color(foam) },
      flow: { value: new THREE.Vector2(...flow) },
      glow: { value: glow },
      disc: { value: new THREE.Vector3(...(disc ?? [0, 0, 0])) }, // radius in the shape's own size, in metres, 1 = lies in x/y
    }]),
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      uniform vec3 disc;
      attribute float edge;
      varying float vEdge;
      varying vec3 vWorld;
      void main() {
        vEdge = disc.x > 0.0 ? (1.0 - length(disc.z > 0.5 ? position.xy : position.xz) / disc.x) * disc.y : edge;
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 mvPosition = viewMatrix * vec4(vWorld, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform vec3 shallow, deep, foam, lit;
      uniform vec2 flow;
      uniform float time, glow, hot;
      varying float vEdge;
      varying vec3 vWorld;
      ${CAUSTIC}
      void main() {
        vec2 w = vWorld.xz + flow * time;
        float wave = sin(w.x * 1.7 + sin(w.y * 1.1 + time * 0.8) * 1.2 + time) * 0.5 + sin(w.y * 2.3 - time * 1.3 + w.x) * 0.5;
        vec3 view = normalize(cameraPosition - vWorld);
        vec3 c = mix(shallow, deep, smoothstep(0.1, 3.4, vEdge + wave * 0.12));
        c += mix(vec3(0.75, 0.95, 1.0) * 0.34, vec3(0.9, 0.62, 0.12), hot) * web(w * mix(0.9, 0.7, hot), time * mix(0.55, 0.22, hot));
        // the sky lies on the water where one looks along it
        c = mix(c, vec3(0.86, 0.96, 1.0), (1.0 - hot) * (pow(1.0 - clamp(view.y, 0.0, 1.0), 3.0) * 0.55 + 0.05 * wave));
        // foam: a rim that breathes, and a thinner line washing in
        float wob = 0.07 * sin(vWorld.x * 3.1 + time) + 0.07 * sin(vWorld.z * 3.7 - time * 1.2);
        float rim = smoothstep(0.3, 0.2, vEdge + wob + 0.06 * sin(time * 1.1));
        float k = fract(time * 0.16);
        float line = smoothstep(0.07, 0.0, abs(vEdge + wob - 1.25 + k)) * smoothstep(0.0, 0.3, k) * smoothstep(1.0, 0.6, k) * (1.0 - hot);
        c = mix(c, foam, clamp(rim * 0.92 + line * 0.6, 0.0, 1.0));
        gl_FragColor = vec4(min(c * mix(lit, vec3(1.0), glow), vec3(1.0)), 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    fog: true, toneMapped: false,
  });
  m.uniforms.time = TIME;
  m.uniforms.lit = LIT;
  // so code that reads or changes `material.color` still works
  m.color = c;
  return m;
}

/**
 * A lying sheet of water with ripples and a foam rim. Shape, one of:
 *   { r }  round   { w, d, corner }  a rounded box   { points: [[x, z]...] }  any shore line around its middle (smoothed)
 *   { path: [[x, z]...], width }  a stream or river
 * drape: true lays a stream over the hills. More: color, deep, foam, flow [x, z], y. Returns a mesh; put it a little above the ground (y = 0.04 by default).
 */
export function makeWater({ r, w, d, corner = 1.2, points, path, width = 3, drape = false, y = 0.04, ...look } = {}) {
  const pos = [], edge = [], index = [];
  if (path) {
    const curve = new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const n = Math.max(12, Math.round(curve.getLength() / 0.8));
    const p = new THREE.Vector3(), t = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      curve.getPointAt(i / n, p);
      curve.getTangentAt(i / n, t);
      for (const s of [-1, 0, 1]) {
        const x = p.x + t.z * s * width * 0.5, z = p.z - t.x * s * width * 0.5;
        pos.push(x, drape ? Math.max(height(x, z), height(p.x, p.z)) : 0, z);
        edge.push(s ? 0 : width / 2);
      }
      if (i < n) for (const k of [0, 1]) {
        const o = i * 3 + k;
        index.push(o, o + 1, o + 3, o + 1, o + 4, o + 3);
      }
    }
  } else {
    let rim;
    if (points) rim = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true).getSpacedPoints(72).slice(0, 72).map((p) => [p.x, p.z]);
    else if (w) {
      const c = Math.min(corner, w / 2, d / 2);
      rim = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * 6.2832, cx = Math.cos(a), cz = Math.sin(a);
        rim.push([Math.sign(cx) * (w / 2 - c) + cx * c, Math.sign(cz) * (d / 2 - c) + cz * c]);
      }
    } else rim = Array.from({ length: 64 }, (_, i) => [Math.cos((i / 64) * 6.2832) * r, Math.sin((i / 64) * 6.2832) * r]);
    const mx = rim.reduce((s, p) => s + p[0], 0) / rim.length, mz = rim.reduce((s, p) => s + p[1], 0) / rim.length;
    const N = rim.length;
    for (const k of [0, 0.12, 0.3, 0.6]) for (const [x, z] of rim) {
      pos.push(lerp(x, mx, k), 0, lerp(z, mz, k));
      edge.push(Math.hypot(x - mx, z - mz) * k);
    }
    pos.push(mx, 0, mz);
    edge.push(Math.min(...rim.map(([x, z]) => Math.hypot(x - mx, z - mz))));
    for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) {
      const p = j * N + i, q = j * N + ((i + 1) % N);
      if (j < 3) index.push(p, p + N, q, q, p + N, q + N);
      else index.push(p, 4 * N, q);
    }
  }
  const g = new THREE.BufferGeometry().setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
  const m = waterMaterial(look);
  m.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(g, m);
  mesh.position.y = y;
  return mesh;
}

/** the same shapes, filled with slow glowing lava */
export const makeLava = (o) => makeWater({ color: 0xff6a1a, shallow: 0xffa22e, deep: 0xf0420f, foam: 0xffe27a, flow: [0.1, 0.16], hot: 1, glow: 1, y: 0.07, ...o });

/** a sheet of falling water, w wide and h high, bulging forward to its foot at the origin; hangs back towards -z */
export function makeWaterfall(w, h, { color = 0x6fd6f2, back = 1.4 } = {}) {
  const g = new THREE.PlaneGeometry(1, 1, 10, 14);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), top = smooth(v, 0.8, 1);
    const wide = w * (1 + 0.28 * (1 - v) ** 2);
    p.setXYZ(i, (u - 0.5) * wide, v * h, -back * v * v - top * back + 0.3 * (1 - (2 * u - 1) ** 2));
  }
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { color: { value: new THREE.Color(color) }, size: { value: new THREE.Vector2(w, h) } }]),
    vertexShader: `#include <fog_pars_vertex>
      varying vec2 vUv;
      void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform vec3 color, lit;
      uniform vec2 size;
      uniform float time;
      varying vec2 vUv;
      void main() {
        vec2 q = vUv * size;
        float t = time * 3.2;
        float s = sin(q.x * 5.0 + sin(q.y * 0.7 + t * 0.6) * 0.8) * 0.5 + 0.5;
        float a = sin(q.y * 1.5 + t + s * 3.0 + q.x * 2.0) * 0.5 + 0.5, b = sin(q.y * 2.7 + t * 1.5 + q.x * 6.0) * 0.5 + 0.5;
        vec3 c = mix(color * 0.8, vec3(0.88, 0.98, 1.0), clamp(0.55 * smoothstep(0.45, 1.0, s) + 0.4 * a * b, 0.0, 1.0));
        float edge = min(vUv.x, 1.0 - vUv.x) * size.x + 0.08 * sin(q.y * 3.0 + t);
        c = mix(c, vec3(1.0), smoothstep(0.35, 0.12, edge) * 0.8);
        c = mix(c, vec3(1.0), smoothstep(1.0, 0.2, q.y + 0.3 * sin(q.x * 6.0 + t * 1.3)) * 0.95);
        if (edge < 0.05) discard;
        gl_FragColor = vec4(min(c * lit, vec3(1.0)), 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    fog: true, toneMapped: false, side: THREE.DoubleSide,
  });
  m.uniforms.time = TIME;
  m.uniforms.lit = LIT;
  return new THREE.Mesh(g, m);
}

/** for World.soften: gives a round pond made by hand the water look */
export function softWater(mesh, color) {
  mesh.updateWorldMatrix(true, false);
  mesh.geometry.computeBoundingBox();
  const { max } = mesh.geometry.boundingBox;
  const s = mesh.getWorldScale(new THREE.Vector3());
  return waterMaterial({ color, disc: [max.x, max.x * s.x, mesh.geometry.type === 'CircleGeometry' ? 1 : 0] });
}

/** makes a material into ice: shiny, with white skate curves and frost clouds */
export function softIce(m) {
  m.roughness = 0.12;
  m.envMapIntensity = 1.5;
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec2 vIce;\nvoid main() {\nvIce = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec2 vIce;
      float arc(vec2 c, float r) { return smoothstep(0.035, 0.0, abs(length(vIce - c) - r)) * smoothstep(-0.2, 0.6, sin(atan(vIce.y - c.y, vIce.x - c.x) * 2.0 + r * 3.0)); }
      void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
      float frost = 0.5 + 0.5 * sin(vIce.x * 0.55 + sin(vIce.y * 0.7) * 1.4) * sin(vIce.y * 0.5 + sin(vIce.x * 0.4) * 1.1);
      float cut = arc(vec2(-6.0, 2.0), 5.2) + arc(vec2(7.0, -5.0), 7.4) + arc(vec2(1.0, 9.0), 8.3) + arc(vec2(-3.0, -8.0), 4.1) + arc(vec2(5.0, 4.0), 3.1) + arc(vec2(-9.0, -6.0), 9.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.98, 1.0), clamp(frost * 0.35 + cut * 0.55, 0.0, 1.0));`);
  };
  m.customProgramCacheKey = () => 'ice';
  return m;
}

// the light net on the sea floor
function caustics(group) {
  const m = new THREE.ShaderMaterial({
    uniforms: { time: TIME, focus: FOCUS },
    vertexShader: 'uniform vec3 focus; varying vec2 vP; varying vec2 vW; void main() { vP = position.xz; vec3 p = position + vec3(focus.x, 0.05, focus.z - 4.0); vW = p.xz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float time;
      varying vec2 vP, vW;
      ${CAUSTIC}
      void main() {
        float a = web(vW * 0.62, time * 0.45) * 0.3 * smoothstep(17.0, 6.0, length(vP));
        gl_FragColor = vec4(vec3(0.75, 1.0, 0.95) * a, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(17, 40).rotateX(-Math.PI / 2), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  group.add(mesh);
  return mesh;
}

// a soft picture that only adds light: `body` is shader code that sets vec3 c from vUv and time
function lightPicture(geo, body) {
  const m = new THREE.ShaderMaterial({
    uniforms: { time: TIME },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; varying vec2 vUv; void main() { vec3 c; ${body} gl_FragColor = vec4(c, 1.0); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, m);
  mesh.renderOrder = -40; // over the sky, behind the land
  return mesh;
}

/** northern lights: waving curtains of green and violet low over the horizon */
export function aurora(group, { y = 1, h = 21, z = -78, w = 170 } = {}) {
  for (let k = 0; k < 2; k++) {
    const g = new THREE.PlaneGeometry(w, h, 60, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 0.07 + k * 2) * 7 + Math.sin(p.getX(i) * 0.17) * 2);
    const m = lightPicture(g, /* glsl */ `
      float x = vUv.x * 14.0 + ${(k * 5).toFixed(1)};
      float low = 0.16 + 0.12 * sin(x * 0.7 + time * 0.22) + 0.05 * sin(x * 1.9 - time * 0.3);
      float up = vUv.y - low;
      float ray = 0.55 + 0.25 * sin(x * 5.0 + time * 0.7 + sin(x * 2.0)) + 0.2 * sin(x * 13.0 - time * 0.9);
      float a = smoothstep(0.0, 0.06, up) * exp(-up * 3.4) * ray * smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x) * smoothstep(1.0, 0.7, vUv.y);
      a *= 0.6 + 0.4 * sin(x * 0.5 - time * 0.35);
      c = mix(vec3(0.12, 0.95, 0.5), vec3(0.62, 0.25, 0.95), smoothstep(0.05, 0.5, up)) * a * ${k ? '0.8' : '1.25'};`);
    m.position.set(k * 12 - 6, y + h / 2 + k * 2, z - k * 6);
    group.add(m);
  }
}

/** a rainbow standing across the way, r = its radius */
export function rainbow(group, x, z, r = 20) {
  const m = lightPicture(new THREE.RingGeometry(r * 0.84, r, 72, 1, 0, Math.PI), /* glsl */ `
    float d = (length((vUv - 0.5) * 2.0) - 0.84) / 0.16;
    vec3 hue = clamp(abs(mod((1.0 - d) * 4.6 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    c = hue * smoothstep(0.0, 0.22, d) * smoothstep(1.0, 0.8, d) * 0.4;`);
  m.position.set(x, -1, z);
  m.renderOrder = 7;
  group.add(m);
  return m;
}

// painted copies are kept: each model is repainted only once for each `name`
const painted = new Map();
/** changes the painted colours of a model: fn(colour, height 0..1 of the shape) changes the colour it gets */
export function repaint(obj, name, fn) {
  const c = new THREE.Color();
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.color) return;
    const key = `${o.geometry.uuid}|${name}`;
    let g = painted.get(key);
    if (!g) {
      g = o.geometry.clone();
      g.userData = { shared: true };
      const from = o.geometry.attributes.color, p = o.geometry.attributes.position;
      const col = new Float32Array(from.count * 3);
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < p.count; i++) lo = Math.min(lo, p.getY(i)), (hi = Math.max(hi, p.getY(i)));
      for (let i = 0; i < from.count; i++) {
        fn(c.setRGB(from.getX(i), from.getY(i), from.getZ(i)), (p.getY(i) - lo) / (hi - lo));
        c.toArray(col, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      painted.set(key, g);
    }
    o.geometry = g;
  });
  return obj;
}
/** the green parts of a model become `color` (moss to snow, grass to ash), keeping their light and dark */
export const regrow = (obj, color) => {
  const to = new THREE.Color(color);
  return repaint(obj, `regrow${color}`, (c) => {
    const green = Math.min(1, Math.max(0, (c.g - Math.max(c.r, c.b) * 1.04) / (c.g * 0.18 + 1e-4)));
    if (green) c.lerp(to.clone().multiplyScalar(0.6 + 0.6 * Math.min(1, c.g * 1.6)), green);
  });
};

// a gull: long bent wings and a small body
let gullGeo;
function gull() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.07);
  s.quadraticCurveTo(0.2, 0.17, 0.34, 0.1);
  s.quadraticCurveTo(0.5, 0.02, 0.62, -0.12);
  s.quadraticCurveTo(0.4, -0.03, 0.26, -0.01);
  s.quadraticCurveTo(0.12, -0.04, 0, -0.06);
  const wing = new THREE.ShapeGeometry(s, 5).rotateX(Math.PI / 2);
  return mergeSimple([wing, wing.clone().scale(-1, 1, 1), new THREE.SphereGeometry(1, 8, 6).scale(0.05, 0.045, 0.19), new THREE.CircleGeometry(0.08, 3).rotateX(-Math.PI / 2).translate(0, 0, -0.2)]);
}

/** white birds gliding in wide loops: list of { x, y, z, r, speed, size (1 = 1.2 m wide), color } */
export function birds(group, list) {
  gullGeo ??= gull();
  const m = flockMesh(gullGeo, list.map((o, i) => ({ phase: (i * 0.37) % 1, bob: 0.6, color: 0xffffff, ...o })), { flap: 0.55, beat: 0.35 });
  group.add(m);
  return m;
}

// what a mood in world.js may ask for by name (MOODS[...].air), or an area with `air: [...]`
export const AMBIENT = {
  butterflies: (g) => butterflies(g),
  fireflies: (g) => fireflies(g),
  leaves: (g) => fallingLeaves(g),
  petals: (g) => petals(g),
  snow: (g) => snowfall(g),
  bubbles: (g) => risingBubbles(g),
  motes: (g) => dustMotes(g),
  fluff: (g) => fluff(g),
  sand: (g) => blownSand(g),
  fish: (g) => fish(g),
  caustics: (g) => caustics(g),
};

// ------------------------------------------------------------------ the sky
// drifting clouds + a few pterosaurs gliding in circles; returns an update function
export function skyLife(game, group, rand, { clouds = 7, flyers = 3, y = 9, center = [0, -42] } = {}) {
  const cl = [];
  for (let i = 0; i < clouds; i++) {
    const c = makeCloud();
    c.position.set(((i + rand()) / clouds - 0.5) * 128, y + rand() * 15, -66 - rand() * 16);
    c.scale.setScalar(2.1 + rand() * 2.1);
    group.add(c);
    cl.push(c);
  }
  const birds = [];
  for (let i = 0; i < flyers; i++) {
    const d = new Dino('ptero', 2.6, i === 1 ? { main: 0xff9a4d, accent: 0xffd23f } : {});
    d.root.traverse((o) => (o.castShadow = false));
    group.add(d.root);
    birds.push({ d, a: rand() * 6, r: 16 + rand() * 12, h: 7.5 + rand() * 4, sp: 0.12 + rand() * 0.08 });
  }
  return (dt, t) => {
    cl.forEach((c, i) => {
      c.position.x += dt * (0.25 + (i % 3) * 0.1);
      if (c.position.x > 66) c.position.x = -66;
    });
    for (const b of birds) {
      b.a += dt * b.sp;
      const x = center[0] + Math.cos(b.a) * b.r;
      const z = center[1] + Math.sin(b.a) * b.r * 0.6;
      b.d.root.position.set(x, b.h + Math.sin(t + b.a) * 0.6, z);
      b.d.root.rotation.y = -b.a + Math.PI;
      b.d.root.rotation.z = 0.25;
      b.d.update(dt);
    }
  };
}

// big soft puffs of smoke drifting up from a volcano (it stands on the land, so its top moves with height())
export function volcanoSmoke(group, x, y, z) {
  const smoke = new Particles(group, textures.puff, { max: 40, size: 4.4, additive: false });
  const top = y + height(x, z) - 0.6;
  const emit = () => smoke.emit(x, top, z, 1, { speed: 0.25, up: 1.5, life: 8, colors: [0xffffff, 0xf3e4dc, 0xe4d4d2], spread: 1.4, grow: 2.6, wind: [0.45, 0] });
  let acc = 0;
  for (let i = 0; i < 14; i++) { // already smoking when we arrive
    emit();
    smoke.update(0.55);
  }
  return (dt) => {
    smoke.update(dt);
    acc -= dt;
    if (acc <= 0) {
      acc = 0.55;
      emit();
    }
  };
}
