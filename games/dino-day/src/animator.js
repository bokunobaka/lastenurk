// Moves the Blender dinosaurs. All bones start unrotated, so a pose is a sum of "turn this joint a bit more". What a dinosaur does is a set of
// amounts 0..1 (`want`) that ease in and out, so modes blend and never pop; one-off reactions (`shots`) are laid on top.
// After every pose the lowest point of the feet (or of the body, when lying) is put on the floor: nobody floats or sinks.
import * as THREE from 'three';
import { rig, MATERIALS } from './assets.js';
import { CAST } from './skins.js';

const { sin, cos, abs, max, min, PI, exp, atan2, hypot, sqrt } = Math;
export const TAU = PI * 2;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const bell = (k, a = 0.25, b = 0.7) => smooth(0, a, k) * (1 - smooth(b, 1, k)); // rises, stays, falls
const fract = (x) => x - Math.floor(x);
const wrap = (a) => atan2(sin(a), cos(a));

// what each mode asks for; anything not named goes back to 0
export const MODES = {
  idle: {}, walk: {}, stand: {},
  dance: { dance: 1 }, eat: { eat: 1 }, sleep: { sleep: 1 }, sit: { sit: 1 },
  cheer: { cheer: 1 }, laugh: { laugh: 1 }, wave: { wave: 1 }, surprised: { wow: 1 }, sad: { sad: 1 }, cold: { cold: 1 },
  fly: { fly: 1 }, swim: { swim: 1 }, slide: { slide: 1 }, marching: { stomp: 1 }, ride: { ride: 1 }, carry: { fly: 1, carry: 1 }, sing: { sing: 1 },
};
const AMOUNTS = ['dance', 'eat', 'sleep', 'sit', 'cheer', 'laugh', 'wave', 'wow', 'sad', 'cold', 'fly', 'swim', 'slide', 'stomp', 'ride', 'carry', 'sing', 'air', 'd0', 'd1', 'd2'];
const SPEED = { sleep: 2.6, sit: 5, d0: 4, d1: 4, d2: 4, swim: 4, fly: 5, ride: 7, air: 16 };
// one-off reactions: seconds. The ones that are also modes simply raise that amount for a while.
export const SHOTS = {
  'gesture-positive': 1.15, 'gesture-negative': 1.1, roar: 1.5, hop: 0.75, jump: 0.95, flip: 1.1, spin: 1.2, stomp: 0.75, shake: 1.1,
  yawn: 2.4, scratch: 2.0, sniff: 1.9, wag: 1.8, tilt: 1.8, stretch: 2.2, peck: 1.6,
};
const WHOLE = new Set(['hop', 'jump', 'flip', 'spin', 'gesture-positive']);
const FOR_A_WHILE = { wave: 1.9, laugh: 2.2, surprised: 1.3, cheer: 1.8, sad: 2, sing: 2.5, dance: 3.6 };
// what they do when nobody asks for anything
const QUIRKS = {
  two: ['scratch', 'yawn', 'tilt', 'wag', 'sniff', 'stretch'], four: ['sniff', 'shake', 'wag', 'yawn', 'tilt', 'paw'], long: ['tilt', 'yawn', 'wag', 'sniff'],
  wing: ['peck', 'stretch', 'tilt', 'shake'], swim: ['tilt', 'wag'],
};
SHOTS.paw = 1.6;

// ------------------------------------------------------------------ facts about each model, worked out once
const facts = new Map();
const DIRS = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) DIRS.push([x, y, z]);

/** the vertices in model units, standing */
export function restPositions(mesh) {
  // in the pose the model was bound in every bone gives the same matrix: it only undoes the packing of the numbers
  const m = new THREE.Matrix4().multiplyMatrices(mesh.userData.bind, mesh.bindMatrix);
  const p = mesh.geometry.attributes.position;
  const out = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(out, i * 3);
  return new THREE.BufferAttribute(out, 3);
}

function study(name, body, bones, meshes) {
  if (facts.has(name)) return facts.get(name);
  const at = {}; // each joint in model space
  for (const b of bones) at[b.name] = b.position.clone().add(at[b.parent.name] ?? new THREE.Vector3());
  // the outermost points of what hangs on each bone: enough to find the floor, the size and the middle
  const hull = {};
  const best = {};
  const v = new THREE.Vector3();
  for (const o of meshes) {
    const rest = restPositions(o);
    const { skinIndex: ix, skinWeight: wt } = o.geometry.attributes;
    for (let i = 0; i < rest.count; i++) {
      let k = 0;
      for (let j = 1; j < 4; j++) if (wt.getComponent(i, j) > wt.getComponent(i, k)) k = j;
      const b = o.skeleton.bones[ix.getComponent(i, k)].name;
      if (/^(lash|brow|lid|eye|tooth)/.test(b)) continue;
      v.fromBufferAttribute(rest, i).sub(at[b]);
      const h = (hull[b] ??= DIRS.map(() => new THREE.Vector3()));
      const d = (best[b] ??= DIRS.map(() => -1e9));
      DIRS.forEach(([x, y, z], q) => { const s = v.x * x + v.y * y + v.z * z; if (s > d[q]) { d[q] = s; h[q].copy(v); } });
    }
  }
  for (const b in hull) {
    const seen = new Set();
    hull[b] = hull[b].filter((p) => { const k = p.toArray().map((n) => n.toFixed(3)).join(); return !seen.has(k) && seen.add(k); }).flatMap((p) => p.toArray());
  }
  const has = (n) => !!at[n];
  const kind = has('hips') ? 'two' : has('wingL') ? 'wing' : has('finFL') ? 'swim' : has('neck3') && has('legFL') ? 'long' : 'four';
  const leg = at.legL ?? at.legFL ?? at.finFL ?? new THREE.Vector3(0.3, 0.5, 0);
  const hatSeat = CAST[name]?.hat ?? [0, 0.45, 0.1, 0, 1];
  const f = { name, kind, at, hull, leg: leg.y, hatSeat, neck: has('neck1') || has('neck'), eye: abs((at.browL?.y ?? 0.17) - (at.eyeL?.y ?? 0)) / 1.06 || 0.15 };
  facts.set(name, f);
  return f;
}

// how a baby differs: bigger head and eyes, shorter neck and tail
function babyScale(b, kind, amount) {
  const s = {};
  let head = lerp(1, kind === 'long' ? 1.5 : 1.24, amount);
  if (b.neck1) { const k = lerp(1, kind === 'long' ? 0.62 : 0.85, amount); s.neck1 = k; head /= k; }
  s.head = head;
  s.eyeL = s.eyeR = s.lidL = s.lidR = lerp(1, 1.12, amount);
  if (b.tail1) s.tail1 = lerp(1, 0.84, amount);
  return s;
}

const beat = () => performance.now() / 1000 * 1.9; // everybody dances to the same drum
const v = new THREE.Vector3();
let heroSpot = null;
/** whoever the others like to look at (the player) */
export const setHero = (o) => (heroSpot = o);

export class Actor {
  /** young: 0 = grown up .. 1 = baby */
  constructor(name, { young = 0, seed = Math.random() * 100 } = {}) {
    this.name = name;
    this.group = new THREE.Group(); // scaled to the wanted height by the owner
    const body = (this.body = rig(name));
    this.group.add(body);
    body.rotation.order = 'ZXY'; // turn, then pitch, then roll
    this.meshes = [];
    const b = (this.b = {});
    this.order = [];
    body.traverse((o) => {
      if (o.isBone) { b[o.name] = o; this.order.push(o); o.matrixAutoUpdate = false; }
      if (o.isSkinnedMesh) {
        this.meshes.push(o);
        o.userData.kind = Object.keys(MATERIALS).find((k) => MATERIALS[k] === o.material) ?? 'skin';
        const k = o.skeleton.bones[0];
        // where the joint stands times the matrix that takes a packed vertex to the joint
        let at = new THREE.Vector3();
        for (let q = k; q.isBone; q = q.parent) at.add(q.position);
        o.userData.bind = new THREE.Matrix4().makeTranslation(at).multiply(o.skeleton.boneInverses[0]);
      }
    });
    const f = (this.f = study(name, body, this.order, this.meshes));
    this.kind = f.kind;
    this.rest = Object.fromEntries(this.order.map((o) => [o.name, o.position.clone()]));
    this.base = babyScale(b, f.kind, young);
    this.young = young;
    this.mat = Object.fromEntries(this.order.map((o) => [o.name, new THREE.Matrix4()]));
    this.feet = this.order.filter((o) => /^(root|leg|shin)/.test(o.name) || (f.kind === 'wing' && o.name === 'body'));
    this.footHull = Object.keys(f.hull).filter((n) => /^(leg|shin)/.test(n));
    this.lieHull = Object.keys(f.hull).filter((n) => !/^(tail|arm|hand|tip|wing|fin)/.test(n));
    this.seatHull = Object.keys(f.hull).filter((n) => /^(hips|body)$/.test(n));
    this.tailHull = Object.keys(f.hull).filter((n) => /^tail/.test(n));
    this.tails = Object.keys(b).filter((n) => /^tail\d/.test(n)).sort();
    this.necks = Object.keys(b).filter((n) => /^neck\d/.test(n)).sort();
    this.legs = f.kind === 'two' || f.kind === 'wing' ? [['L', 0], ['R', 0.5]] : [['FL', 0], ['BR', 0.07], ['FR', 0.5], ['BL', 0.57]];
    this.u = f.leg / 0.56; // sizes in poses are given for Rex
    this.trunk = b.hips ? 'hips' : 'body';

    this.seed = seed;
    this.t = seed;
    this.phase = seed;
    this.now = Object.fromEntries(AMOUNTS.map((k) => [k, 0]));
    this.want = { ...this.now };
    this.mode = 'idle';
    this.fresh = true;
    this.shots = [];
    this.walk = 0;
    this.run = 0;
    this.speed = 0;
    this.hover = 0.55; // how high the flying ones hang above their place, model units
    this.lift = 0; // jump height now, model units
    this.look = null; // Vector3 or Object3D
    this.gaze = [0, 0];
    this.glance = { yaw: 0, pitch: 0, next: 1, hero: false };
    this.nextBlink = 1 + fract(seed) * 3;
    this.nextQuirk = 4 + fract(seed * 1.7) * 8;
    this.lean = { p: 0, v: 0 }; // springs: forward tilt from speeding up, bank from turning
    this.bank = { p: 0, v: 0 };
    this.lag = this.tails.map(() => 0);
    this.tailUp = 0;
    this.spun = 0;
    this.teeth = 1;
    this.danceSet = Math.floor(seed) % 3;
    this.measure();
  }

  // size of the standing dinosaur (with its baby proportions)
  measure() {
    this.clear();
    this.body.updateMatrix();
    this.chain(this.order);
    const box = new THREE.Box3();
    for (const n in this.f.hull) this.points(n, (x, y, z) => box.expandByPoint(v.set(x, y, z)));
    this.box = box;
    const w = max(box.max.x - box.min.x, box.max.z - box.min.z);
    // tall animals are sized by height, wide flat ones (wings, fins) by their spread
    this.natural = max(0.4, box.max.y, w * (this.kind === 'wing' ? 0.5 : 0.42));
    // a ball that holds every pose, so that dinosaurs outside the picture cost nothing
    const c = box.getCenter(new THREE.Vector3());
    const r = box.min.distanceTo(box.max) * 0.62;
    for (const o of this.meshes) {
      o.boundingSphere = new THREE.Sphere(c.clone(), r); // the mesh node itself is not moved: model space
      o.frustumCulled = true;
      o.onBeforeRender = (_r, _s, cam) => { this.seenAt = this.t; this.seenFar = cam.position.distanceToSquared(v.setFromMatrixPosition(this.group.matrixWorld)); };
    }
    this.seenAt = this.t;
    this.seenFar = 0;
  }

  // ---------------------------------------------------------------- doing things
  play(name, secs) {
    if (SHOTS[name]) return this.shoot(name, secs);
    if (!MODES[name]) name = 'idle';
    if (name === 'dance' && this.mode !== 'dance') this.danceFrom = Math.floor(beat() / 8);
    this.mode = name;
    return this;
  }
  /** a reaction that ends by itself; modes like 'wave' and 'laugh' work here too */
  shoot(name, secs, opt = {}) {
    const mode = SHOTS[name] ? null : MODES[name];
    if (!SHOTS[name] && !mode) return this;
    // the one before fades away quickly; but a jump or a turn that has begun is always finished
    const up = this.shots.find((s) => WHOLE.has(s.name) && s.t < s.dur * 0.8);
    if (up && WHOLE.has(name)) return this;
    for (const s of this.shots) if (s !== up) s.out = true;
    this.shots.push({ name, mode, t: 0, dur: secs ?? SHOTS[name] ?? FOR_A_WHILE[name] ?? 1.6, w: 1, side: Math.random() < 0.5 ? 1 : -1, ...opt });
    this.nextQuirk = this.t + 5 + Math.random() * 7;
    return this;
  }
  get busy() { return this.shots.length > 0; }

  // ---------------------------------------------------------------- pose helpers
  R(n, x = 0, y = 0, z = 0) { const o = this.b[n]; if (o) { o.rotation.x += x; o.rotation.y += y; o.rotation.z += z; } }
  P(n, x = 0, y = 0, z = 0) { const o = this.b[n]; if (o) { const u = this.u; o.position.x += x * u; o.position.y += y * u; o.position.z += z * u; } }
  /** both sides at once: z and y mirrored */
  S(n, x = 0, y = 0, z = 0) { this.R(`${n}L`, x, y, z); this.R(`${n}R`, x, -y, -z); }
  clear() {
    for (const o of this.order) {
      const n = o.name;
      o.rotation.set(0, 0, 0);
      o.position.copy(this.rest[n]);
      const s = this.base[n] ?? 1;
      o.scale.set(s, s, s);
      o.updateMatrix();
    }
    this.body.position.set(0, 0, 0);
    this.body.rotation.set(0, 0, 0);
    this.body.scale.set(1, 1, 1);
  }
  // matrices of these bones in model space
  chain(list) {
    for (const o of list) this.mat[o.name].multiplyMatrices(o.parent.isBone ? this.mat[o.parent.name] : this.body.matrix, o.matrix);
  }
  points(n, f) {
    const e = this.mat[n].elements;
    const h = this.f.hull[n];
    for (let i = 0; i < h.length; i += 3) {
      const x = h[i], y = h[i + 1], z = h[i + 2];
      f(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    }
  }
  lowest(names) {
    let lo = 1e9;
    for (const n of names) {
      const e = this.mat[n].elements;
      const h = this.f.hull[n];
      for (let i = 0; i < h.length; i += 3) { const y = e[1] * h[i] + e[5] * h[i + 1] + e[9] * h[i + 2] + e[13]; if (y < lo) lo = y; }
    }
    return lo;
  }

  // ---------------------------------------------------------------- one frame
  /** move: { walk 0..1, run 0..1, speed (world units a second), turn (radians a second), scale (world size of one model unit) } */
  update(dt, move = {}) {
    this.t += dt;
    const { now, want, t } = this;
    const { walk = 0, run = 0, speed = 0, turn = 0, scale = 1 } = move;
    this.speed += (speed - this.speed) * (this.fresh ? 1 : 1 - exp(-dt * 5));
    if (this.fresh) { this.walk = walk; this.run = run; }

    // amounts
    for (const k of AMOUNTS) want[k] = 0;
    const dances = Math.floor(beat() / 8) - (this.danceFrom ?? 0) + this.danceSet;
    Object.assign(want, MODES[this.mode]);
    for (const s of this.shots) {
      s.t += dt;
      if (s.out) s.w = max(0, s.w - dt / 0.16);
      if (s.mode && !s.out) for (const k in s.mode) want[k] = max(want[k], s.mode[k]);
    }
    if (move.extra) for (const k in move.extra) want[k] = max(want[k], move.extra[k]);
    if (want.dance) want[`d${((dances % 3) + 3) % 3}`] = 1;
    this.shots = this.shots.filter((s) => s.t < s.dur && s.w > 0);
    for (const k of AMOUNTS) {
      const e = this.fresh ? 1 : 1 - exp(-dt * (SPEED[k] ?? 7));
      now[k] += (want[k] - now[k]) * e;
      if (now[k] < 0.002 && !want[k]) now[k] = 0;
    }
    this.walk += (walk - this.walk) * (1 - exp(-dt * 12));
    this.run += (run - this.run) * (1 - exp(-dt * 7));

    // springs that make the body follow a little late
    const push = (this.walk - (this.lastWalk ?? this.walk)) / max(dt, 0.004);
    this.lastWalk = this.walk;
    const step = min(dt, 0.04);
    spring(this.lean, clamp(push * 0.05, -0.22, 0.22), step, 90, 11);
    spring(this.bank, clamp(turn * 0.045, -0.3, 0.3) * (0.4 + 0.6 * this.walk), step, 80, 13);
    let from = clamp(-turn * 0.09, -0.45, 0.45);
    for (let i = 0; i < this.lag.length; i++) { this.lag[i] += (from - this.lag[i]) * (1 - exp(-dt * (9 - i * 1.6))); from = this.lag[i]; }

    // steps as fast as the ground goes by, but never a blur
    const reach = this.amp() * 4 * this.f.leg * scale;
    const top = { two: 15, four: 14, long: 8, wing: 13, swim: 9 }[this.kind] * (1 + this.young * 0.25);
    this.phase += dt * (this.walk > 0.02 ? clamp((TAU * speed * 0.92) / max(0.05, reach), 5, top) : 0);

    // away from the picture nothing needs a pose; far away every second frame is enough
    this.skip = (this.skip ?? 0) + 1;
    const unseen = t - this.seenAt > 0.4;
    if (!this.fresh && (unseen ? this.skip < 12 : this.seenFar > 1100 && this.skip < 2)) return;
    this.skip = 0;
    this.pose(dt, t);
    this.fresh = false;
  }
  amp() { return this.kind === 'two' || this.kind === 'wing' ? 0.6 + 0.2 * this.run : this.kind === 'long' ? 0.27 : 0.42 + 0.12 * this.run; }

  pose(dt, t) {
    const { now, body, b, u, f, kind, seed } = this;
    const R = this.R.bind(this), P = this.P.bind(this), S = this.S.bind(this);
    for (const o of this.order) {
      const n = o.name, s = this.base[n] ?? 1;
      o.rotation.set(0, 0, 0); o.position.copy(this.rest[n]); o.scale.set(s, s, s);
    }
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
    const two = kind === 'two', wing = kind === 'wing', swims = kind === 'swim', quad = kind === 'four' || kind === 'long';
    const long = kind === 'long' ? 0.6 : 1; // heavy ones move less
    const sleep = now.sleep, awake = 1 - sleep;
    const fly = wing ? now.fly : 0;
    const swim = swims ? 1 : now.swim;
    const off = max(sleep, now.sit, now.ride, fly, swim); // not standing on the feet
    const wk = this.walk * (1 - off) * (1 - now.air), run = this.run * wk;
    const slow = this.walk < 0.05 ? 1 : 1 - 0.7 * this.walk;
    const br = sin(t * (sleep > 0.5 ? 1.5 : 2.2));
    let sq = 1 + br * 0.01; // squash and stretch, floor stays put
    let y = 0; // height above the floor
    let jaw = 0, lid = 0, happy = 0, brow = 0, frown = 0, sorry = 0, big = 0, headYaw = 0, headPitch = 0;
    const T = this.trunk;
    b[T].scale.multiplyScalar(1 + (br * 0.5 + 0.5) * lerp(0.012, 0.035, sleep));

    // ------------------------------------------------ steps
    const ph = this.phase, A = this.amp() * (0.55 + 0.45 * wk);
    if (wk > 0.01 && !swims) {
      const still = lerp(0.58, 0.42, run); // share of a step with the foot on the ground
      for (const [n, o] of this.legs) {
        const k = fract(ph / TAU + o);
        const on = k < still, s = on ? k / still : (k - still) / (1 - still);
        const a = on ? lerp(-A, A, s) : lerp(A, -A, s * s * (3 - 2 * s));
        const up = on ? 0 : sin(s * PI);
        R(`leg${n}`, a * wk);
        if (two) R(`shin${n}`, (-a * 0.85 + up * (0.75 + 0.45 * run)) * wk);
        else P(`leg${n}`, 0, up * (wing ? 0.1 : 0.13) * wk * long, 0);
      }
      const s1 = sin(ph), c2 = cos(ph * 2 - 0.5);
      P(T, s1 * 0.035 * wk * (two ? 1 : 0.5), (-c2 * 0.035 + 0.01) * wk * long, 0);
      R(T, (0.05 + 0.16 * run) * wk + c2 * 0.025 * wk, s1 * (two ? 0.1 : 0.05) * wk, -s1 * (two ? 0.085 : 0.05) * wk * long);
      R('spine', 0, -s1 * 0.13 * wk, s1 * 0.05 * wk);
      R('head', -(0.05 + 0.13 * run) * wk - cos(ph * 2 - 1.3) * 0.045 * wk, -s1 * 0.04 * wk, s1 * 0.05 * wk);
      this.necks.forEach((n, i) => R(n, sin(ph * 2 - i * 0.7) * 0.035 * wk));
      y += max(0, -c2) * 0.075 * run * u * long;
      sq *= 1 - c2 * 0.03 * wk * long;
      R('armL', (-0.25 + s1 * 0.55) * wk, 0, (0.12 + 0.12 * c2) * wk); R('armR', (-0.25 - s1 * 0.55) * wk, 0, -(0.12 + 0.12 * c2) * wk);
      if (wing) S('wing', 0, 0, (0.18 + 0.1 * c2) * wk);
      this.tails.forEach((n, i) => R(n, cos(ph * 2 - 0.9 - i * 0.6) * 0.05 * wk + (i ? 0 : 0.1 * run), sin(ph - 0.6 - i * 0.65) * (0.12 + 0.05 * i) * wk));
      jaw += 0.1 * run;
    }
    // speeding up, stopping, leaning into bends
    R(T, this.lean.p * (1 - off) * (two ? 1 : 0.5) * awake, 0, 0);
    R('head', -this.lean.p * 0.5 * awake);
    R(T, 0, 0, -this.bank.p * (1 - off) * long);
    headYaw += clamp(-this.lag[0] * 0.7 || 0, -0.25, 0.25);

    // ------------------------------------------------ dancing
    const bt = beat(), d = now.dance, B = bt * PI; // one beat = half a turn of B
    let turnTo = 0;
    if (d > 0.01) {
      const hit = abs(sin(B)), way = this.danceSet % 2 ? 1 : -1, d0 = now.d0 * d, d1 = now.d1 * d, d2 = now.d2 * d;
      sq *= 1 + (hit - 0.55) * 0.13 * d;
      R('head', cos(B * 2) * 0.1 * d);
      this.tails.forEach((n, i) => R(n, 0.05 * d, sin(B - i * 0.7) * (0.28 + 0.08 * i) * d));
      this.necks.forEach((n, i) => R(n, sin(B * 2 - i * 0.7) * 0.05 * d, sin(B * 0.5 - i * 0.5) * 0.06 * d, sin(B - i * 0.6) * 0.09 * d));
      // 0: twist and hop, arms pumping
      y += hit * 0.15 * d0 * u * long;
      R(T, 0, sin(B) * 0.28 * d0 * long, -sin(B) * 0.1 * d0);
      R('head', 0, -sin(B) * 0.2 * d0, sin(B) * 0.16 * d0);
      R('armL', (-0.9 - 0.7 * sin(B)) * d0, 0, 0.35 * d0); R('armR', (-0.9 + 0.7 * sin(B)) * d0, 0, -0.35 * d0);
      if (quad) for (const [n, o] of this.legs) P(`leg${n}`, 0, max(0, sin(B + o * TAU)) * 0.13 * d0 * long);
      // 1: side to side with a kick
      const side = sin(B * 0.5), kick = max(0, side), kick2 = max(0, -side);
      if (two || wing) {
        P(T, side * 0.1 * d1, 0, 0); R(T, 0, 0, -side * 0.17 * d1);
        R('legR', -0.75 * kick * kick * d1, 0, -0.18 * kick * d1); R('legL', -0.75 * kick2 * kick2 * d1, 0, 0.18 * kick2 * d1);
        R('armL', -1.5 * d1 * (0.4 + 0.6 * kick), 0, 0.8 * kick * d1); R('armR', -1.5 * d1 * (0.4 + 0.6 * kick2), 0, -0.8 * kick2 * d1);
      } else { body.rotation.x += -sin(B) * 0.13 * d1 * long; P(T, side * 0.06 * d1); for (const [n, o] of this.legs) P(`leg${n}`, 0, max(0, sin(B * 0.5 + o * TAU)) * 0.1 * d1 * long); }
      R('head', 0, 0, side * 0.22 * d1);
      // 2: wiggle, then a whole turn
      const bar = fract(bt / 8), k = smooth(0.55, 0.95, bar);
      turnTo = way * k * TAU;
      const wig = d2 * (1 - bell(clamp((bar - 0.5) / 0.5), 0.2, 0.8));
      R(T, 0.12 * wig, 0, sin(B * 2) * 0.13 * wig); P(T, sin(B * 2) * 0.05 * wig);
      R('spine', 0, 0, -sin(B * 2) * 0.1 * wig);
      this.tails.forEach((n, i) => R(n, 0.08 * wig, sin(B * 2 - i * 0.8) * 0.3 * wig));
      S('arm', -1.35 * d2, 0, (0.75 + 0.2 * sin(B * 2)) * d2);
      if (quad) for (const [n, o] of this.legs) P(`leg${n}`, 0, max(0, sin(B * 2 + o * TAU)) * 0.08 * d2 * long);
      y += abs(sin(B * 2)) * 0.1 * bell(clamp((bar - 0.5) / 0.5)) * d2 * u * long;
      jaw += (0.2 + 0.18 * cos(B * 2)) * d; brow += 0.35 * d; happy = max(happy, d * smooth(0.6, 0.9, sin(bt * 0.8 + seed)));
    }

    // the turn catches up at a dancing speed, whenever the dance starts or stops
    this.spun = wrap(this.spun + clamp(wrap((now.d2 > 0.5 ? turnTo : 0) - this.spun), -8 * dt, 8 * dt));
    body.rotation.y += this.spun;

    // ------------------------------------------------ cheering, laughing, waving
    const c = now.cheer;
    if (c > 0.01) {
      const hop = abs(sin(t * 6.4));
      y += hop * 0.24 * c * u * long; sq *= 1 + (hop - 0.5) * 0.14 * c;
      S('arm', -1.75 * c, 0, (0.7 + 0.25 * sin(t * 12.8)) * c); S('hand', -0.3 * c);
      R('head', -0.2 * c, 0, sin(t * 6.4) * 0.07 * c); jaw += (0.36 + 0.08 * sin(t * 12.8)) * c; brow += 0.6 * c;
      if (quad) { body.rotation.x += -0.1 * hop * c * long; }
      this.tails.forEach((n, i) => R(n, 0.06 * c, sin(t * 9 - i * 0.7) * 0.25 * c));
    }
    const la = now.laugh;
    if (la > 0.01) {
      const ha = sin(t * 17), roll = sin(t * 2.6);
      R('spine', -0.16 * la + ha * 0.03 * la); R(T, -0.08 * la, 0, roll * 0.05 * la); R('head', (-0.24 + ha * 0.045) * la, 0, roll * 0.14 * la);
      this.necks.forEach((n) => R(n, (-0.05 + ha * 0.015) * la));
      S('arm', -0.55 * la + ha * 0.06 * la, -0.35 * la, -0.1 * la);
      jaw += (0.42 + 0.1 * ha) * la; happy = max(happy, la); brow += 0.7 * la; sq *= 1 + ha * 0.018 * la;
    }
    const wa = now.wave;
    if (wa > 0.01) {
      const w = sin(t * 10);
      R('armR', -2.1 * wa, 0, (-0.75 + 0.42 * w) * wa); R('handR', 0, 0, 0.3 * w * wa);
      if (two) R(T, 0, 0, 0.06 * wa);
      if (quad) { const q = kind === 'long' ? 0.6 : 1; R('legFR', (-1.0 + 0.28 * w) * wa * q, 0, -0.2 * wa); P('legFR', 0, 0.06 * wa); R(T, -0.05 * wa, 0, -0.05 * wa); }
      if (swims) R('finFR', 0, 0, (-0.7 + 0.4 * w) * wa);
      R('head', -0.05 * wa, 0, -0.14 * wa); jaw += 0.24 * wa; brow += 0.45 * wa;
    }
    const ai = now.air; // the pose of a jump whose height somebody else takes care of
    if (ai > 0.01) {
      S('arm', -1.7 * ai, 0, (0.75 + 0.1 * sin(t * 16)) * ai); R('head', -0.18 * ai); jaw += 0.42 * ai; brow += 0.7 * ai;
      if (two) { R('legL', -0.6 * ai); R('shinL', 0.6 * ai); R('legR', 0.1 * ai); R('shinR', 0.75 * ai); }
      this.tails.forEach((n) => R(n, 0.12 * ai));
    }
    const wo = now.wow;
    if (wo > 0.01) { big = max(big, wo); brow += wo; jaw += 0.42 * wo; S('arm', -1.1 * wo, 0, 0.75 * wo); R('head', -0.12 * wo); R(T, -0.1 * wo); this.tails.forEach((n) => R(n, 0.12 * wo)); }
    if (now.sad > 0.01) { const s = now.sad; R('head', 0.32 * s, 0, 0.08 * s); R('spine', 0.1 * s); S('arm', 0.2 * s); this.necks.forEach((n) => R(n, 0.12 * s)); sorry = max(sorry, s); lid = max(lid, 0.3 * s); this.tails.forEach((n) => R(n, -0.05 * s)); }
    if (now.cold > 0.01) { const s = now.cold, z = sin(t * 34); P(T, z * 0.008 * s); R('head', 0.1 * s, z * 0.02 * s); S('arm', -0.6 * s, -0.5 * s, -0.15 * s); jaw += (0.06 + 0.05 * sin(t * 41)) * s; sorry = max(sorry, 0.8 * s); sq *= 1 - 0.03 * s; }
    if (now.sing > 0.01) { const s = now.sing; jaw += (0.2 + 0.2 * sin(B * 2)) * s; R('head', -0.12 * s, 0, sin(B * 0.5) * 0.14 * s); R(T, 0, 0, sin(B * 0.5) * 0.06 * s); S('arm', -0.5 * s, 0, (0.3 + 0.2 * sin(B)) * s); brow += 0.4 * s; happy = max(happy, s * 0.95 * smooth(-0.2, 0.2, sin(bt * 0.5))); }

    // ------------------------------------------------ eating
    const e = now.eat;
    if (e > 0.01) {
      const cyc = fract(t * 0.42 + seed), down = bell(cyc, 0.2, 0.62), chew = sin(t * 15);
      if (two) { R(T, (0.2 + 0.3 * down) * e); R('spine', 0.22 * down * e); R('head', (0.05 + 0.2 * down) * e); S('arm', (-0.5 - 0.3 * down) * e, -0.3 * e, 0); if (f.neck) this.necks.forEach((n) => R(n, 0.2 * down * e)); }
      else if (kind === 'long') { const k = 0.35 + 0.65 * down; this.necks.forEach((n, i) => R(n, [0.75, 0.42, 0.3, 0.12][i] * k * e)); R('head', -0.62 * k * e); }
      else { R('neck', 0.3 * down * e); R('head', (0.1 + 0.34 * down) * e); if (wing) R(T, 0.45 * down * e); this.necks.forEach((n) => R(n, 0.15 * down * e)); }
      jaw += (0.1 + 0.09 * chew + 0.22 * bell(clamp((cyc - 0.12) / 0.4))) * e; happy = max(happy, e * bell(clamp((cyc - 0.68) / 0.32), 0.2, 0.8)); brow += 0.3 * e;
      this.tails.forEach((n, i) => R(n, 0, sin(t * 7 - i * 0.6) * 0.16 * e));
    }

    // ------------------------------------------------ sitting, riding, sliding
    const si = now.sit;
    if (si > 0.01) {
      if (two) { for (const [n, q] of [['L', 1], ['R', -1]]) { R(`leg${n}`, -1.42 * si, q * 0.25 * si, 0); R(`shin${n}`, 0.18 * si + sin(t * 2.1 + q) * 0.12 * si); } R(T, -0.12 * si); R('spine', 0.12 * si); S('arm', -0.35 * si); this.tails.forEach((n, i) => R(n, i ? 0.04 * si : 0.32 * si, 0.18 * si)); }
      else if (quad) { const k = si * long; body.rotation.x -= 0.42 * k; R('legBL', -0.95 * k, 0.25 * k); R('legBR', -0.95 * k, -0.25 * k); P('legBL', 0.03 * k, 0.06 * k, 0.06 * k); P('legBR', -0.03 * k, 0.06 * k, 0.06 * k); R('legFL', 0.36 * k); R('legFR', 0.36 * k); R(f.neck ? 'neck' : 'head', 0.36 * k); this.necks.forEach((n) => R(n, 0.1 * k)); this.tails.forEach((n, i) => R(n, i ? 0 : 0.35 * k)); }
      else if (wing) { S('leg', -1.3 * si); }
    }
    const ri = now.ride;
    if (ri > 0.01) {
      const w = sin(t * 3.1);
      for (const [n, q] of [['L', 1], ['R', -1]]) { R(`leg${n}`, -0.85 * ri, 0, q * 0.62 * ri); R(`shin${n}`, 0.75 * ri); R(`arm${n}`, (-0.75 + 0.1 * w) * ri * (1 - c), 0, q * 0.12 * ri); }
      R(T, 0.04 * ri + 0.03 * w * ri, 0, 0.03 * sin(t * 1.7) * ri); this.tails.forEach((n, i) => R(n, (i ? 0.05 : 0.4) * ri)); jaw += 0.2 * ri; brow += 0.4 * ri;
    }
    const sl = now.slide;
    if (sl > 0.01) {
      const w = sin(t * 5.2), w2 = sin(t * 3.3 + 1);
      if (two) { R('legL', (-0.42 + 0.08 * w) * sl, 0, 0.1 * sl); R('shinL', (0.36 - 0.08 * w) * sl); R('legR', (0.4 + 0.08 * w2) * sl, 0, -0.1 * sl); R('shinR', (-0.34 - 0.08 * w2) * sl); R(T, 0.12 * sl + 0.05 * w * sl, 0, w2 * 0.12 * sl); }
      else if (quad) { for (const [n, o] of this.legs) R(`leg${n}`, (n[0] === 'F' ? -0.35 : 0.3) * sl * long, 0, (n[1] === 'L' ? 0.22 : -0.22) * sl); R(T, 0.05 * w * sl, 0, 0.07 * w2 * sl); }
      R('armL', -1.0 * sl, 0, (1.15 + 0.35 * w) * sl); R('armR', -1.0 * sl, 0, (-1.15 + 0.35 * w) * sl); jaw += 0.25 * sl; brow += 0.6 * sl;
    }
    if (now.stomp > 0.01) { const q = fract(t * 0.85) * 2; this.stompPose(fract(q), q < 1 ? 1 : -1, now.stomp, R, P, (k) => (sq *= k)); }

    // ------------------------------------------------ wings
    if (wing) {
      const wild = clamp(c + d * 0.75 + now.wave * 0.2 + wo * 0.8), fold = (1 - fly) * (1 - wild), fast = clamp(this.speed / 3.5);
      const w1 = t * lerp(8.5, 7, fast), glide = fast * smooth(0.25, 0.75, sin(t * 0.55 + seed)); // beats, then glides
      const flap = (sin(w1) * (1 - glide * 0.85) * 0.62 + 0.1) * fly + sin(t * 12) * 0.4 * (1 - fly) * wild;
      S('wing', 0, 1.05 * fold, flap - 0.25 * fold); S('tip', 0, 1.1 * fold, (sin(w1 - 1.0) * (1 - glide * 0.85) * 0.5 - 0.05) * fly - 0.3 * fold + sin(t * 12 - 0.9) * 0.3 * (1 - fly) * wild);
      const tip = lerp(0.55, 1.18, max(fast, now.carry)) * fly; // flying fast she lies flat in the air
      body.rotation.x += tip; R('head', -tip * 0.86); S('leg', (1.35 - tip * 0.35) * fly + sin(t * 3) * 0.08 * fly);
      body.position.z -= sin(tip) * 0.55; y += this.hover * fly + (-sin(w1) * 0.06 * (1 - glide) + sin(t * 1.4) * 0.07) * fly; body.rotation.z -= this.bank.p * fly * 1.6;
      if (now.wave > 0.01) { R('wingR', 0, 1.05 * now.wave * (1 - fly), (0.55 * sin(t * 10) - 0.35) * now.wave * (1 - fly)); R('tipR', 0, 1.1 * now.wave * (1 - fly), 0.3 * now.wave * (1 - fly)); }
    }

    // ------------------------------------------------ in the water
    if (swim > 0.01) {
      const go = clamp(0.35 + this.walk), w = t * (2.2 + 2.6 * this.walk);
      y += sin(t * 1.5) * 0.06 * swim * u; body.rotation.z += (sin(t * 1.1) * 0.05 - this.bank.p * 1.3) * swim; body.rotation.x += (sin(t * 1.3 + 1) * 0.05 + 0.05) * swim;
      this.tails.forEach((n, i) => R(n, 0, sin(w - i * 0.75) * (0.14 + 0.09 * i) * (0.6 + go) * swim)); R('tailfin', 0, sin(w - 2.4) * 0.4 * swim); R('head', 0, -sin(w) * 0.07 * go * swim);
      if (swims) {
        for (const [n, o] of [['FL', 0], ['FR', 0], ['BL', 1.7], ['BR', 1.7]]) { const q = n[1] === 'L' ? 1 : -1, s = sin(w * 0.9 - o); R(`fin${n}`, cos(w * 0.9 - o) * 0.22 * go, q * -0.12 * s * go, q * (s * 0.42 * (0.55 + 0.45 * go) + 0.05)); }
        this.necks.forEach((n, i) => R(n, sin(t * 1.2 - i * 0.7) * 0.05, sin(t * 0.8 - i * 0.6) * 0.06));
        if (d > 0.01) body.rotation.z += sin(B) * 0.28 * d;
        if (c > 0.01) body.rotation.x += -0.25 * c;
      } else if (two) { // dog paddle
        body.rotation.x += 0.95 * swim; R('head', -0.8 * swim); R('legL', (0.55 + 0.45 * sin(w * 2)) * swim); R('legR', (0.55 - 0.45 * sin(w * 2)) * swim); R('armL', (-1.3 + 0.7 * sin(w * 2)) * swim, 0, 0.5 * swim); R('armR', (-1.3 - 0.7 * sin(w * 2)) * swim, 0, -0.5 * swim); y += 0.35 * swim * u;
      } else for (const [n, o] of this.legs) R(`leg${n}`, sin(w * 2 + o * TAU) * 0.5 * swim);
    }

    // ------------------------------------------------ asleep
    if (sleep > 0.01) {
      const k = sleep;
      if (two) { // on the tummy, chin on the ground, tail curled round
        body.rotation.x += 1.12 * k; body.position.z -= 0.6 * k * u; R('spine', 0.2 * k); R('head', (-1.05 + br * 0.02) * k, 0.25 * k, 0.12 * k); this.necks.forEach((n) => R(n, -0.12 * k));
        S('leg', 0.42 * k, 0, 0.3 * k); S('shin', 0.1 * k); S('arm', -2.0 * k, 0, 0.35 * k); this.tails.forEach((n, i) => R(n, (i ? 0.02 : -0.85) * k, 0.5 * k));
      } else if (kind === 'long') {
        for (const [n] of this.legs) R(`leg${n}`, -1.42 * k, 0, (n[1] === 'L' ? 0.12 : -0.12) * k);
        P(T, 0, -0.36 * k); this.necks.forEach((n, i) => R(n, [1.4, 0.26, 0.04, -0.28][i] * k)); R('head', (-1.42 + br * 0.012) * k); this.tails.forEach((n, i) => R(n, [0.2, 0.02, -0.06, -0.12][i] * k, 0.18 * k));
      } else if (quad) {
        for (const [n] of this.legs) { R(`leg${n}`, (n[0] === 'F' ? -1.25 : -1.15) * k, (n[1] === 'L' ? 0.2 : -0.2) * k); P(`leg${n}`, 0, -0.12 * k); }
        P(T, 0, -0.3 * k); R('neck', 0.3 * k); R('head', (0.26 + br * 0.015) * k, 0.12 * k, 0.12 * k); this.tails.forEach((n, i) => R(n, 0.1 * k * (i ? 0 : 1), 0.3 * k));
      } else if (wing) { P(T, 0, -0.17 * k); S('leg', -1.2 * k); R('head', (0.5 + br * 0.02) * k, 0.1 * k, 0.14 * k); } else R('head', 0.2 * k, 0, 0.1 * k);
      lid = max(lid, k); jaw -= 0.04 * k;
    }

    // ------------------------------------------------ one-off reactions
    const turnUp = (h, k) => { // a jump: crouch, fly, land
      const a = clamp((k - 0.2) / 0.55), air = k > 0.2 && k < 0.75 ? 1 : 0;
      const crouch = bell(clamp(k / 0.24), 0.6, 0.75), land = bell(clamp((k - 0.73) / 0.27), 0.25, 0.4), s = sin(a * PI) * air;
      return { y: 4 * a * (1 - a) * h * air, sq: 1 - 0.2 * crouch - 0.17 * land + 0.13 * air * sin(a * PI * 2 + 0.5) * (1 - a), s, crouch, land };
    };
    for (const s of this.shots) {
      const k = clamp(s.t / s.dur), w = s.w, q = s.side;
      if (s.name === 'hop' || s.name === 'jump' || s.name === 'gesture-positive' || s.name === 'flip') {
        const j = turnUp((s.h ?? { hop: 0.45, jump: 1.0, flip: 1.25, 'gesture-positive': 0.4 }[s.name]) * (s.h ? 1 : u * (kind === 'long' ? 0.35 : 1)), k);
        y += j.y * w; sq *= lerp(1, j.sq, w * (kind === 'long' ? 0.5 : 1));
        S('arm', (0.5 * j.crouch - 1.7 * j.s) * w, 0, (0.15 * j.crouch + 0.7 * j.s) * w); R('head', (0.12 * j.crouch - 0.2 * j.s + 0.1 * j.land) * w);
        if (two) { R('legL', -0.35 * j.s * w); R('legR', 0.35 * j.s * w); S('shin', 0.4 * j.s * w); } else if (quad) for (const [n] of this.legs) R(`leg${n}`, (n[0] === 'F' ? -0.45 : 0.45) * j.s * w * long); else if (wing) S('wing', 0, -1.05 * j.s * w, (0.5 * sin(t * 20) + 0.25) * j.s * w);
        this.tails.forEach((n) => R(n, (0.12 * j.s - 0.08 * j.land) * w)); jaw += (0.4 * j.s + (s.name === 'gesture-positive' ? 0.3 * bell(k, 0.2, 0.8) : 0)) * w; brow += 0.7 * bell(k) * w; happy = max(happy, smooth(0.62, 0.72, k) * (1 - smooth(0.92, 1, k)) * w);
        if (s.name === 'flip') { const a = smooth(0.2, 0.75, k) * TAU * w, h = this.box.max.y * 0.5; body.rotation.x -= a; y += h * (1 - cos(a)) + max(0, (this.box.max.z - this.box.min.z) * 0.5 - h) * abs(sin(a)); body.position.z += h * sin(a); }
      } else if (s.name === 'spin') { body.rotation.y += q * smooth(0.05, 0.95, k) * TAU * (s.turns ?? 1); S('arm', -1.2 * bell(k) * w, 0, 1.0 * bell(k) * w); y += abs(sin(k * PI * 3)) * 0.1 * w * u; jaw += 0.3 * bell(k) * w; brow += 0.6 * bell(k) * w; } else if (s.name === 'gesture-negative') {
        const a = bell(k, 0.15, 0.6) * w, z = sin(k * PI * 6.2); R('head', 0.06 * a, z * 0.42 * a, z * 0.05 * a); this.necks.forEach((n) => R(n, 0, z * 0.07 * a)); R('spine', 0, -z * 0.08 * a); lid = max(lid, 0.42 * a); sorry = max(sorry, 0.6 * a); this.tails.forEach((n, i) => R(n, 0, -z * 0.1 * a));
      } else if (s.name === 'roar') {
        const inn = bell(clamp(k / 0.3), 0.6, 0.75), out = bell(clamp((k - 0.2) / 0.8), 0.13, 0.62), z = sin(t * 46);
        R(T, (-0.14 * inn + 0.12 * out) * w * long); R('spine', (-0.12 * inn + 0.06 * out) * w); R('head', (-0.12 * inn - 0.34 * out + z * 0.012 * out) * w, z * 0.012 * out * w);
        this.necks.forEach((n) => R(n, (0.06 * inn - 0.07 * out) * w)); if (quad) R('neck', -0.12 * out * w);
        S('arm', (0.3 * inn - 0.75 * out) * w, 0, (0.1 * inn + 0.95 * out) * w); S('hand', -0.35 * out * w); this.tails.forEach((n, i) => R(n, (i ? 0.05 : 0.2) * out * w, z * 0.02 * out * w));
        if (wing) S('wing', 0, -1.0 * out * w * (1 - fly), (0.35 + 0.06 * z) * out * w); jaw += (0.68 * out - 0.05 * inn + 0.02 * z * out) * w; frown = max(frown, out * w); brow += 0.15 * out * w; sq *= 1 + (0.06 * inn - 0.045 * out) * w; lid = max(lid, 0.16 * out * w);
      } else if (s.name === 'stomp') { this.stompPose(k, q, w, R, P, (m) => (sq *= m)); frown = max(frown, 0.7 * bell(k) * w); jaw += 0.22 * bell(k, 0.5, 0.6) * w; } else if (s.name === 'shake') {
        const a = bell(k, 0.12, 0.7) * w, z = sin(s.t * 32); R(T, 0, z * 0.04 * a, z * 0.1 * a); R('head', 0, z * 0.1 * a, -sin(s.t * 32 - 0.8) * 0.2 * a); this.necks.forEach((n) => R(n, 0, 0, -sin(s.t * 32 - 0.8) * 0.05 * a)); this.tails.forEach((n, i) => R(n, 0, sin(s.t * 32 - 1 - i * 0.7) * 0.2 * a)); S('arm', 0, 0, (0.3 + 0.2 * z) * a); happy = max(happy, a);
      } else if (s.name === 'yawn') {
        const a = bell(k, 0.35, 0.72) * w; jaw += 0.62 * a; R('head', -0.3 * a, 0, 0.08 * a * q); this.necks.forEach((n) => R(n, -0.06 * a)); R('spine', -0.1 * a); R(q > 0 ? 'armL' : 'armR', -1.5 * a, -q * 0.6 * a, -q * 0.35 * a); lid = max(lid, smooth(0.15, 0.4, a)); brow += 0.5 * a; sq *= 1 + 0.03 * a;
      } else if (s.name === 'scratch') {
        const a = bell(k, 0.22, 0.78) * w, n = q > 0 ? 'L' : 'R', z = sin(s.t * 26); R(`arm${n}`, (-1.95 + z * 0.16) * a, 0, q * 0.12 * a); R(`hand${n}`, (-0.5 + z * 0.35) * a, 0, -q * 0.2 * a); R('head', 0.18 * a, q * 0.12 * a, (-q * 0.32 + z * 0.02) * a); R('spine', 0, 0, -q * 0.08 * a); happy = max(happy, a * smooth(0.35, 0.45, k)); this.tails.forEach((m, i) => R(m, 0, sin(s.t * 9 - i * 0.6) * 0.14 * a));
      } else if (s.name === 'sniff') {
        const a = bell(k, 0.25, 0.75) * w, z = sin(s.t * 21); if (two) { R(T, 0.24 * a); R('spine', 0.18 * a); } if (kind === 'long') { this.necks.forEach((n) => R(n, 0.16 * a)); } else this.necks.forEach((n) => R(n, 0.1 * a)); R('neck', 0.22 * a); R('head', (0.2 + z * 0.025) * a, sin(k * PI * 2.2) * 0.32 * a); jaw += 0.02 * z * a; brow += 0.4 * a;
      } else if (s.name === 'wag') { const a = bell(k, 0.2, 0.75) * w; this.tails.forEach((n, i) => R(n, 0.05 * a, sin(s.t * 14 - i * 0.6) * (0.3 + 0.08 * i) * a)); R(T, 0, 0, sin(s.t * 14) * 0.045 * a); jaw += 0.16 * a; brow += 0.4 * a; } else if (s.name === 'tilt') { const a = bell(k, 0.18, 0.8) * w; R('head', -0.05 * a, q * 0.1 * a, q * 0.34 * a); this.necks.forEach((n) => R(n, 0, 0, q * 0.05 * a)); brow += 0.7 * a; big = max(big, 0.5 * a); } else if (s.name === 'stretch') {
        const a = bell(k, 0.35, 0.7) * w; R('spine', -0.2 * a); R('head', -0.2 * a); S('arm', -2.2 * a, 0, (0.45 + 0.06 * sin(t * 18)) * a); if (wing) S('wing', 0, -1.0 * a * (1 - fly), 0.45 * a); if (wing) S('tip', 0, -1.1 * a * (1 - fly), 0.2 * a); sq *= 1 + 0.05 * a; happy = max(happy, smooth(0.5, 0.8, a)); this.tails.forEach((n) => R(n, 0.08 * a));
      } else if (s.name === 'peck') { const a = bell(k, 0.2, 0.8) * w * (wing ? 1 : 0.35), z = max(0, sin(s.t * 11)); R(T, (0.25 + 0.2 * z) * a); R('head', (0.25 + 0.4 * z) * a, q * 0.3 * a); } else if (s.name === 'paw') { const a = bell(k, 0.25, 0.75) * w, z = sin(s.t * 9); const n = q > 0 ? 'legFL' : 'legFR'; R(n, (-0.45 + 0.35 * z) * a); P(n, 0, (0.07 + 0.04 * z) * a); R('head', 0.25 * a, q * 0.15 * a); R('neck', 0.15 * a); }
    }

    // ------------------------------------------------ tail and neck, always a little alive
    const lazy = 0.35 + 0.65 * slow;
    this.tails.forEach((n, i) => R(n, sin(t * 1.6 - i * 0.5) * 0.035, sin(t * 2 - i * 0.6) * (0.07 + 0.05 * i) * lazy * (0.3 + 0.7 * awake) + (this.lag[i] ?? 0) * awake));
    this.necks.forEach((n, i) => R(n, sin(t * 0.9 - i * 0.4) * 0.022 * awake, sin(t * 0.6 - i * 0.3) * 0.025 * awake));
    S('arm', br * 0.035, 0, 0.02 * br);
    P(T, sin(t * 0.8) * 0.012 * slow * (1 - off)); R(T, 0, 0, sin(t * 0.8) * 0.014 * slow * (1 - off)); // shifting the weight

    // ------------------------------------------------ where to look
    const g = this.glance;
    if (this.pick(t, g, v)) {
      const m = this.group.matrixWorld.elements, s = hypot(m[4], m[5], m[6]) || 1;
      const h = f.at.head;
      const dx = v.x - m[12], dz = v.z - m[14], a = wrap(atan2(dx, dz) - atan2(m[8], m[10]));
      headYaw += clamp(a, -1.1, 1.1); headPitch += clamp(-atan2(v.y - (m[13] + h.y * s), hypot(dx, dz) + 0.01), -0.55, 0.6);
    } else { headYaw += g.yaw * slow; headPitch += g.pitch * slow; }
    const he = this.fresh ? 1 : 1 - exp(-dt * 6), still = awake * (1 - 0.6 * d) * (1 - 0.7 * e);
    this.gaze[0] += (headYaw - this.gaze[0]) * he;
    this.gaze[1] += (headPitch - this.gaze[1]) * he;
    const [hy, hp] = [this.gaze[0] * still, this.gaze[1] * still];
    if (this.necks.length) this.necks.forEach((n) => R(n, (hp * 0.25) / this.necks.length, (hy * 0.5) / this.necks.length));
    R('neck', hp * 0.35, hy * 0.35); if (two) R('spine', hp * 0.1, hy * 0.2);
    R('head', hp * 0.75, hy * (f.neck || two ? 0.55 : 0.75), hy * 0.08);
    // the eyes get there first
    const ey = clamp((headYaw - this.gaze[0]) * 0.5 + this.gaze[0] * 0.3, -0.3, 0.3) * awake, ep = clamp((headPitch - this.gaze[1]) * 0.4 + this.gaze[1] * 0.25, -0.18, 0.18) * awake;
    R('eyeL', ep, ey); R('eyeR', ep, ey);

    // ------------------------------------------------ face
    R('jaw', clamp(jaw, -0.05, 0.85)); R('head', -clamp(jaw, 0, 0.8) * 0.2 * awake);
    if (t > this.nextBlink + 0.17) this.nextBlink = t + (Math.random() < 0.18 ? 0.12 : 1.4 + Math.random() * 3.2);
    const blink = t > this.nextBlink ? sin(clamp((t - this.nextBlink) / 0.17) * PI) : 0;
    lid = max(clamp(lid), blink, smooth(0.25, 0.85, happy)); // happy eyes are closed ones with the brows up
    R('lidL', 2.45 * lid); R('lidR', 2.45 * lid);
    const er = f.eye;
    for (const [n, q] of [['L', 1], ['R', -1]]) {
      const lash = b[`lash${n}`]; if (!lash) break;
      lash.scale.setScalar(lid > 0.85 ? 1 : 0.001);
      b[`eye${n}`].scale.multiplyScalar(1 + 0.09 * big - 0.08 * smooth(0.6, 0.9, lid));
      const o = b[`brow${n}`]; o.position.y += er * (0.42 * clamp(brow) + 0.12 * sorry - 0.22 * frown - 0.24 * lid * (1 - happy) + 0.05 * sin(t * 0.9)) + er * 1.06 * ((this.base.eyeL ?? 1) - 1);
      R(`brow${n}`, 0, 0, q * (0.42 * frown - 0.5 * sorry - 0.1 * brow));
    }

    // ------------------------------------------------ down onto the floor
    if (y > 0.01 && this.tails.length) R(this.tails[0], 0.1 * clamp(y / u));
    body.scale.set(1 / sqrt(sq), sq, 1 / sqrt(sq));
    if (this.tailUp > 0.001) R(this.tails[0], this.tailUp);
    for (const o of this.order) o.updateMatrix();
    body.updateMatrix();
    const lie = max(sleep, si), seat = two || wing ? ri : 0;
    if (!swims) {
      const all = lie > 0.01 || seat > 0.01;
      this.chain(all || this.tails.length ? this.order : this.feet);
      let lo = this.lowest(this.footHull);
      if (lie > 0.01) lo = lerp(lo, this.lowest(this.lieHull), lie);
      if (seat > 0.01) lo = lerp(lo, this.lowest(this.seatHull), seat);
      const free = max(fly, swim); // in the air or in the water nothing has to touch
      if (this.shots.some((s) => s.name === 'flip' && !s.out)) lo = lerp(lo, 0, clamp(y / (0.2 * u)));
      body.position.y = y - lo * (1 - free);
      // a tail that would dip into the floor is lifted
      if (this.tailHull.length && free < 0.9) {
        const gap = this.lowest(this.tailHull) + body.position.y - 0.015;
        this.tailUp = clamp(this.tailUp + (gap < 0 ? -gap * (this.fresh ? 1 : min(1, dt * 14)) : -min(gap * 0.5, this.tailUp) * min(1, dt * 3)), 0, 0.9);
      }
    } else body.position.y = y;
    this.lift = y;
  }

  stompPose(k, q, w, R, P, squash) {
    const up = bell(clamp(k / 0.52), 0.6, 0.82) * w, hit = bell(clamp((k - 0.46) / 0.54), 0.12, 0.3) * w, n = q > 0 ? 'L' : 'R';
    if (this.kind === 'two') { R(`leg${n}`, -1.0 * up); R(`shin${n}`, 0.8 * up); R('hips', 0, 0, q * 0.1 * up); } else if (this.b[`legF${n}`]) { R(`legF${n}`, -0.75 * up); P(`legF${n}`, 0, 0.12 * up); } else R(`leg${n}`, -0.8 * up);
    this.S('arm', -0.7 * up + 0.2 * hit, 0, 0.6 * up); R('head', -0.12 * up + 0.14 * hit);
    squash(1 + 0.05 * up - 0.13 * hit);
  }

  // decides where to look; true = at the point put into `out`
  pick(t, g, out) {
    const to = this.look;
    if (to) { if (to.isVector3) out.copy(to); else out.setFromMatrixPosition(to.matrixWorld); return true; }
    if (t > g.next) {
      g.next = t + 1.6 + Math.random() * 3.2;
      g.yaw = (Math.random() - 0.5) * 1.3; g.pitch = (Math.random() - 0.5) * 0.35;
      if (Math.random() < 0.3) g.yaw = g.pitch = 0;
      g.hero = Math.random() < 0.55;
    }
    if (!heroSpot || heroSpot === this.owner || this.now.sleep > 0.3) return false;
    const m = this.group.matrixWorld.elements, h = heroSpot.matrixWorld.elements;
    const dx = h[12] - m[12], dz = h[14] - m[14], dist = hypot(dx, dz);
    if (dist > 9 || dist < 0.3 || abs(wrap(atan2(dx, dz) - atan2(m[8], m[10]))) > 1.5) return false;
    if (!g.hero && dist > 3.2) return false;
    out.set(h[12], h[13] + 1.15, h[14]);
    return true;
  }

  /** small habits while nothing happens */
  fidget() {
    if (this.t < this.nextQuirk) return;
    this.nextQuirk = this.t + 6 + Math.random() * 9;
    if (this.mode !== 'idle' || this.walk > 0.05 || this.busy || this.now.sleep > 0.05) return;
    const list = QUIRKS[this.kind];
    let q = list[Math.floor(Math.random() * list.length)];
    if (this.young > 0.4 && Math.random() < 0.35) q = Math.random() < 0.6 ? 'hop' : 'spin'; // babies cannot stand still
    this.shoot(q);
  }
}

// a damped spring: follows its target a little late and swings past it
function spring(s, to, dt, k, c) {
  s.v += ((to - s.p) * k - s.v * c) * dt;
  s.p += s.v * dt;
}
