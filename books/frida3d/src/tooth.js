// Printsess Frida ja logisev hammas: every page is a function that sets up a little 3D scene and says what moves when.
// Frida's mouth with the wobbly tooth is made of loose pieces (blender/tooth.py) laid over her own mouth: class Mouth. bubble() shows it big.
import * as THREE from "three";
import { Page, LIGHT } from "./stage.js";
import { prop, rig } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { sound } from "./sound.js";
import { V, walk, room, flames, steam, bed, zzz, sleepy } from "./places.js";
import { jumpy } from "./wintersets.js";

const { sin, cos, PI, max, min, abs, exp, hypot } = Math;

// ================================================================== the mouth
/** Where the mouth pieces lie on the face, for every style of head (all in the head bone). at: the middle of the upper lip on the skin;
 * size: half the width of the mouth; the skin round it is z + lean * y - bend * x * x - chin * y * y; lift: how far in front of the
 * skin the pieces lie. A little bigger than the mouth in blender/head.py, so that the tooth can be seen.
 * Another head = another line here + HEAD_STYLE. */
const HEADS = { cartoon: { at: [0, 0.0975, 0.1906], size: 0.046, bend: 2.65, lean: 0.41, chin: 2.1, lift: 0.0012 } };
const HEAD_STYLE = "cartoon";

const GAP_X = 0.17, HINGE = 0.03; // where a front tooth hangs in the drawing of the mouth
const baked = new Map(); // the pieces bent onto a face: kept for good
/** a piece of the mouth: flat (for the big pictures) or bent onto the face; x, y = its place in the drawing of the mouth */
function piece(name, x, y, head) {
  const g = new THREE.Group();
  if (!head) { g.add(prop(name)); g.position.set(x, y, 0); return g; }
  const [ax, ay, az] = head.at, s = head.size;
  const onto = (X, Y, Z, out) => out.set(ax + X * s, ay + Y * s, az + head.lift - head.bend * (X * s) ** 2 + head.lean * Y * s - head.chin * (Y * s) ** 2 + Z * s);
  const o = onto(x, y, 0, V(0, 0, 0)), key = `${HEAD_STYLE}${name}${x}`;
  if (!baked.has(key)) {
    const src = prop(name), list = []; src.updateMatrixWorld(true);
    src.traverse((m) => {
      if (!m.isMesh) return;
      const a = m.geometry.attributes, n = a.position.count, pos = new Float32Array(n * 3), v = V(0, 0, 0), geo = new THREE.BufferGeometry();
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld); onto(v.x + x, v.y + y, v.z, v).sub(o).toArray(pos, i * 3); }
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", a.color); geo.setIndex(m.geometry.index); geo.setDrawRange(0, m.geometry.userData.lods?.[0].count ?? Infinity);
      const nor = new Float32Array(n * 3), nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.normal, i).applyMatrix3(nm); const X = pos[i * 3] + o.x - ax, Y = pos[i * 3 + 1] + o.y - ay; v.x += v.z * 2 * head.bend * X; v.y -= v.z * (head.lean - 2 * head.chin * Y); v.normalize().toArray(nor, i * 3); }
      geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
      list.push([geo, m.material]);
    });
    baked.set(key, list);
  }
  for (const [geo, mat] of baked.get(key)) { const m = new THREE.Mesh(geo, mat); m.receiveShadow = false; g.add(m); }
  g.position.copy(o);
  return g;
}
/** the mouth as a model: side = where the wobbly tooth is (-1: on the reader's left); pose() moves it */
function mouthModel(side = -1, state = "baby", head = null) {
  const g = new THREE.Group(), cave = piece("toothMouth", 0, 0, head), tongue = piece("toothTongue", 0, -0.70, head), firm = piece("toothFront", -side * GAP_X, HINGE, head);
  const loose = piece("toothFront", side * GAP_X, HINGE, head), young = piece("toothNew", side * GAP_X, HINGE, head);
  const k = head ? head.size : 1, base = tongue.position.clone(), lb = loose.position.clone(), top = head ? head.at[1] + 0.12 * k : 0.12;
  g.add(cave, tongue, firm, loose, young);
  const M = { group: g, loose, young, firm, tongue, state, side, head };
  M.pose = (t, { open = 1, wob = 0, lick = 0, grow = 1 } = {}) => {
    const sy = 0.42 + 0.58 * open, h = min(1, 0.58 + 0.6 * open) / sy;
    g.scale.set(0.92 + 0.08 * open, sy, 1); g.position.y = top * (1 - sy);
    firm.scale.y = loose.scale.y = h; young.scale.y = h * max(0.04, grow);
    loose.visible = M.state === "baby"; young.visible = M.state === "new";
    loose.rotation.set(wob * 0.42 * sin(t * 5.2), 0, wob * 0.30 * sin(t * 7.3)); loose.position.set(lb.x, lb.y - 0.03 * k * wob * abs(sin(t * 5.2)), lb.z + 0.03 * k * wob);
    const l = lick * (0.75 + 0.25 * sin(t * 7.3));
    tongue.position.set(base.x + k * (side * 0.17 * l + 0.03 * sin(t * 1.7)), base.y + k * 0.21 * l, base.z + k * 0.02 * l); tongue.scale.set(0.86, 0.86 / sy ** 0.4, 0.75);
  };
  M.pose(0);
  return M;
}
/** lays the mouth with the tooth over a girl's own mouth. grin 0..1 = open even when she neither talks nor laughs */
class Mouth {
  constructor(d, { side = -1, state = "baby", grin = 0, wob = 0, lick = 0, grow = 1 } = {}) {
    this.d = d; this.m = mouthModel(side, state, HEADS[HEAD_STYLE]); d.b.head.add(this.m.group);
    this.want = { grin, wob, lick, grow }; this.now = { ...this.want }; this.open = grin; this.t = 0;
    const old = d.extra;
    d.extra = (R, me, t) => { old?.(R, me, t); this.update(t); };
  }
  set(w) { Object.assign(this.want, w); return this; }
  get state() { return this.m.state; } set state(s) { this.m.state = s; }
  /** the tooth's place in the world */
  at(out = V(0, 0, 0)) { return this.m.loose.localToWorld(out.set(0, -0.01, 0.01)); }
  update(t) {
    const { b } = this.d, dt = clamp(t - this.t, 0, 0.1), n = this.now, e = 1 - exp(-dt * 7); this.t = t;
    for (const k in n) n[k] += (this.want[k] - n[k]) * e;
    const own = b.mOpen.scale.y > 0.01 ? clamp((b.mOpen.scale.y - 0.3) / 0.75) : 0, round = b.mO.scale.y > 0.01 && this.want.grin < 0.9;
    const to = round ? 0 : max(this.want.grin, own);
    this.open += (to - this.open) * (1 - exp(-dt * 16));
    const on = !round && this.open > 0.1 && this.d.now.sleep < 0.5;
    this.m.group.visible = on;
    if (on) { for (const k of ["mSmile", "mOpen", "mO"]) b[k].scale.setScalar(0.001); this.m.pose(t, { open: this.open, wob: n.wob, lick: n.lick, grow: n.grow }); }
  }
}

// ================================================================== round pictures in the air
const camera = () => globalThis.STAGE3D?.cam;
let ballGeo = null;
/** a small white ball, drawn with a material the models already use */
function ball(material) {
  if (!ballGeo) { ballGeo = new THREE.SphereGeometry(1, 16, 12); ballGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(ballGeo.attributes.position.count * 3).fill(1), 3)); }
  return new THREE.Mesh(ballGeo, material);
}
const matOf = (name, k = 0) => { const l = []; prop(name).traverse((o) => o.isMesh && l.push(o.material)); return l[k]; };
/** a round picture that pops up at t0 (and goes at t1), always turned to the reader, with a trail of little balls to somebody.
 * What stands in `inner` is drawn in units of the radius */
function bubble(p, { x, y, z, r = 0.6, t0 = 1, t1 = 1e9, to = null, back = "toothFace", onTap = null }) {
  const g = p.add(new THREE.Group()), inner = new THREE.Group(), B = { group: g, inner, r, wiggle: -9 }, at = V(x, y, z);
  g.add(inner); inner.add(prop("toothBubble")); if (back) { const b = prop(back); b.position.z = 0.012; inner.add(b); }
  g.position.copy(at);
  const mat = matOf("toothFoam"), balls = to ? [0, 1, 2].map((i) => { const m = p.add(ball(mat)); m.scale.setScalar(0.001); return m; }) : [], a = V(0, 0, 0);
  const old = p.after;
  p.after = (t, dt) => {
    old?.(t, dt);
    const k = clamp((t - t0) / 0.55), out = 1 - smooth(t1, t1 + 0.35, t), pop = (k <= 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2) * out, w = max(0, 1 - (t - B.wiggle) * 1.4);
    g.visible = pop > 0.002; g.scale.setScalar(max(0.001, r * pop)); g.position.set(at.x, at.y + 0.02 * sin(t * 1.4), at.z);
    const c = camera(); if (c) g.quaternion.copy(c.quaternion); inner.rotation.z = 0.02 * sin(t * 1.1) + 0.12 * w * sin(t * 18);
    if (to) { to(a); balls.forEach((m, i) => { const q = 0.16 + 0.27 * i, L = max(0.001, at.distanceTo(a)), far = lerp(0.34, 1 - (r * 1.16) / L, q); m.position.lerpVectors(a, at, clamp(far, 0.05, 1)); m.position.y += 0.03 * sin(q * PI) + 0.012 * sin(t * 2 + i); m.scale.setScalar(max(0.001, (0.022 + 0.016 * i) * smooth(t0 - 0.35 + i * 0.1, t0 + i * 0.12, t) * out)); m.visible = m.scale.x > 0.002; }); }
  };
  g.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  p.tap(g, () => { if (g.scale.x < r * 0.5) return; B.wiggle = p.t; if (onTap) onTap(); else { sound.squeak(); p.glitter(g.position, 12, 0.9); } });
  /** puts a thing into the picture */
  B.put = (o, px = 0, py = 0, pz = 0.1, s = 1) => { if (typeof o === "string") o = prop(o); o.position.set(px, py, pz); o.scale.setScalar(s); o.traverse((m) => { m.castShadow = m.receiveShadow = false; }); inner.add(o); return o; };
  /** the mouth, big */
  B.mouth = (state = "baby", side = -1) => { const m = mouthModel(side, state); const h = B.put(new THREE.Group(), 0, 0.02, 0.05, 0.64); h.add(m.group); m.group.traverse((o) => { o.castShadow = o.receiveShadow = false; }); return m; };
  return B;
}
const mouthAt = (d) => (v) => d.b.head.localToWorld(v.set(0, 0.09, 0.24));

// ================================================================== hands
/** her wrist goes to a place in the world: at(v, t) fills v. Learns the last centimetres by itself. Gives back the pose for d.arm */
function touch(p, d, side, at) {
  const T = V(0, 0, 0), A = V(0, 0, 0), err = V(0, 0, 0), k = side === "L" ? 1 : -1, hand = d.b[`hand${side}`];
  const fn = () => [(T.x + err.x) * k, T.y + err.y + 0.495 * max(d.now.sit, d.now.slide), T.z + err.z];
  p.tick((t, dt) => {
    d.group.updateWorldMatrix(true, false); at(T, t); d.group.worldToLocal(T);
    if (d.arm[side] !== fn) { err.set(0, 0, 0); return; }
    hand.getWorldPosition(A); d.group.worldToLocal(A);
    err.addScaledVector(A.sub(T), -min(1, dt * 5)).clampLength(0, 0.14);
  });
  return fn;
}
/** a hand at her own mouth: x to the side, y up, z off the lips, in the head's coordinates */
const atMouth = (p, d, side, x = 0.05, y = 0.02, z = 0.30) => touch(p, d, side, (v) => d.b.head.localToWorld(v.set(x, y, z)));
const giggle = (p) => (d) => { sound.giggle(d.voice); p.hearts(d.headPos(), "❤️", 3); const l = d.want.laugh; d.set({ laugh: 1 }); p.at(p.t + 1.2, () => d.set({ laugh: l })); return false; };
const talk = (p, d, a, b, laugh = 0.4) => p.at(a, () => d.set({ talk: 0.8, laugh: 0.1 })).at(b, () => d.set({ talk: 0, laugh }));
/** something that can be tapped: it wiggles and makes a sound */
function toy(p, o, sfx = sound.chime, extra = null) {
  let t0 = -9; const z = o.rotation.z;
  p.tap(o, () => { t0 = p.t; sfx(); if (extra) extra(); else { const b = new THREE.Box3().setFromObject(o); p.glitter(b.getCenter(V(0, 0, 0)).setZ(b.max.z + 0.05), 14); } });
  p.tick((t) => { const k = t - t0; o.rotation.z = z + (k < 1 ? sin(k * 16) * 0.10 * (1 - k) : 0); });
  return o;
}
/** a soft glow of its own: clones the materials (no new shaders) */
function glowing(p, obj, color, k) {
  const made = new Map();
  obj.traverse((o) => {
    if (!o.isMesh || !o.material.emissive) return;
    if (!made.has(o.material)) { const m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m.emissive = new THREE.Color(color); m.emissiveIntensity = k; made.set(o.material, m); p.trash.push(m); }
    o.material = made.get(o.material);
  });
}

// ================================================================== the tooth fairy
/** path(t, v) puts her somewhere; she looks where she flies */
function fairy(p, { x = 0, y = 1, z = 0, turn = 0, size = 1, wand = true, glow = 0.2 } = {}) {
  const d = p.girl("hambahaldjas", { x, y, z, turn, size, crown: false, onTap: () => { sound.magic(); p.glitter(d.headPos(), 30, 1.1); d.set({ laugh: 1 }); d.loop = p.t; p.at(p.t + 1.4, () => d.set({ laugh: 0.4 })); return false; } }).snap({ laugh: 0.3 });
  d.loop = -9; d.trail = 1;
  glowing(p, d.body, "#ffe6ff", 0.13);
  d.group.traverse((o) => { o.castShadow = false; });
  const h1 = p.puff(0, 0, 0, 1, "#ffd9fa", glow, true), h2 = p.puff(0, 0, 0, 1, "#fff3c0", glow * 0.7, true);
  d.extra = (R, me, t) => {
    const f = sin(t * 21), g = sin(t * 21 - 0.7);
    R("wingAL", 0, -0.30 - 0.50 * f, 0.08 * f); R("wingAR", 0, 0.30 + 0.50 * f, -0.08 * f); R("wingBL", 0, -0.25 - 0.42 * g); R("wingBR", 0, 0.25 + 0.42 * g);
    const l = 1 - max(me.now.sit, me.now.walk); // her legs hang behind her
    R("legL", (0.30 + 0.08 * sin(t * 2.6)) * l); R("legR", (0.12 - 0.08 * sin(t * 2.6)) * l); R("shinL", 0.55 * l); R("shinR", 0.35 * l); R("footL", 0.5 * l); R("footR", 0.5 * l);
    const k = clamp((t - me.loop) / 1.1); if (k < 1) me.body.rotation.y += smooth(0, 1, k) * PI * 2;
  };
  if (wand) d.hold("R", prop("toothWand"), { up: [-0.25, 1, 0.35], at: [0, 0.02, 0.01], size: 1.0 });
  let next = 0; const c = V(0, 0, 0), v = V(0, 0, 0), s = d.group.scale.x;
  const old = p.after;
  p.after = (t, dt) => {
    old?.(t, dt); d.group.updateWorldMatrix(true, false); d.group.localToWorld(c.set(0, 0.85, -0.15)); h1.position.copy(c); h2.position.copy(c); h1.visible = h2.visible = d.group.visible;
    h1.scale.setScalar(s * (3.4 + 0.2 * sin(t * 3))); h2.scale.setScalar(s * 1.9);
    if (d.trail && t > next && d.group.visible) { next = t + 0.06; d.group.localToWorld(v.set((Math.random() - 0.5) * 0.4, 0.35 + Math.random() * 0.4, -0.2)); p.glitter(v, 1, 0.12, null, 0.11); }
  };
  return d;
}
/** flies through points [[t, x, y, z], ...] and turns the way she goes (or to `face`) */
function fly(p, d, S, { face = null, bob = 0.03 } = {}) {
  const C = new THREE.CatmullRomCurve3(S.map(([, x, y, z]) => V(x, y, z)), false, "centripetal"), a = V(0, 0, 0), b = V(0, 0, 0), n = S.length - 1;
  const at = (t, out) => { let j = 0; while (j < n - 1 && t > S[j + 1][0]) j++; const k = clamp((t - S[j][0]) / (S[j + 1][0] - S[j][0])); C.getPoint((j + lerp(k, smooth(0, 1, k), 0.5)) / n, out); return out; };
  p.tick((t, dt) => {
    at(t, a); at(t + 0.12, b); d.at.copy(a); d.at.y += bob * sin(t * 2.4); b.sub(a);
    const go = hypot(b.x, b.z) > 0.012, want = go ? Math.atan2(b.x, abs(b.z) + 1.3 * abs(b.x) + 0.01) : face?.(t) ?? 0; let q = want - d.group.rotation.y; q -= Math.round(q / (2 * PI)) * 2 * PI;
    d.group.rotation.y += q * (1 - exp(-dt * 5)); d.group.rotation.x = lerp(d.group.rotation.x, go ? 0.3 : 0, 1 - exp(-dt * 4));
  });
}

// ================================================================== the mouse
class Mouse {
  constructor(p, { x = 0, y = 0, z = 0, turn = 0, size = 1.25, parent = null } = {}) {
    this.group = new THREE.Group(); this.group.position.set(x, y, z); this.group.rotation.y = turn; this.group.scale.setScalar(size); (parent ?? p.scene).add(this.group);
    const r = rig("hiir"); this.group.add(r); this.b = {}; this.rest = {};
    r.traverse((o) => { if (o.isBone) { this.b[o.name] = o; this.rest[o.name] = o.position.clone(); } });
    this.want = { up: 0, run: 0, wave: 0, clap: 0 }; this.now = { ...this.want }; this.hopT = -9; this.yaw = this.pitch = 0; this.look = null; this.p = p;
    p.tap(this.group, () => { this.hop(); sound.squeak(); p.hearts(this.at(0.3), "❤️", 2); });
    p.tick((t, dt) => this.update(t, dt));
  }
  at(h = 0.24, z = 0.1) { return this.group.localToWorld(V(0, h, z)); }
  hop() { this.hopT = this.p.t; }
  set(w) { Object.assign(this.want, w); return this; }
  /** a thing between its paws */
  carry(o, s = 0.55) { this.b.body.add(o); o.position.set(0, 0.075, 0.115); o.scale.setScalar(s); return o; }
  update(t, dt) {
    const { b, now, want, rest } = this; for (const k in want) now[k] += (want[k] - now[k]) * (1 - exp(-dt * 7));
    for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(rest[n]); }
    const h = clamp((t - this.hopT) / 0.5), air = 4 * h * (1 - h), rn = now.run, br = sin(t * 3.1);
    b.body.position.y += 0.10 * air + 0.02 * rn * abs(sin(t * 16)); b.body.rotation.x = 0.35 * rn; b.body.scale.set(1 - 0.012 * br, 1 + 0.015 * br, 1);
    let y = 0.22 * sin(t * 0.9), x = 0.05 * sin(t * 1.3);
    if (this.look) { const v = this.look.isVector3 ? this.look.clone() : this.look.getWorldPosition(V(0, 0, 0)); this.group.worldToLocal(v).sub(V(0, 0.23, 0)); y = clamp(Math.atan2(v.x, v.z), -0.9, 0.9); x = clamp(-Math.atan2(v.y, hypot(v.x, v.z)), -0.5, 0.3); }
    this.yaw += (y - this.yaw) * (1 - exp(-dt * 5)); this.pitch += (x - this.pitch) * (1 - exp(-dt * 5));
    b.head.rotation.set(this.pitch - 0.3 * rn, this.yaw, 0.06 * sin(t * 1.7));
    const tw = max(0, sin(t * 2.3) - 0.86) * 6 * sin(t * 30) * 0.3; b.earL.rotation.z = tw - 0.2 * air; b.earR.rotation.z = -tw * 0.6 + 0.2 * air;
    for (const [n, k] of [["L", 1], ["R", -1]]) { b[`arm${n}`].rotation.set(-1.3 * now.up - (n === "R" ? now.wave * (1.9 + 0.35 * sin(t * 9)) : 0) - 0.5 * air, 0, k * (0.35 * now.up + 0.35 * now.clap * sin(t * 9))); b[`leg${n}`].rotation.x = rn * sin(t * 16) * 0.8 * k + 0.4 * air; }
    b.tail1.rotation.y = 0.18 * sin(t * 1.9); b.tail2.rotation.set(0.1 * sin(t * 2.3), 0.25 * sin(t * 1.9 - 0.7), 0); b.tail3.rotation.set(0.25 * sin(t * 2.6), 0.3 * sin(t * 1.9 - 1.4), 0);
  }
}

// ================================================================== the box, the stove, the little sets
/** the heart-shaped box; lid 0 = shut, 1 = open */
function toothBox(p, parent = null, { x = 0, y = 0, z = 0, turn = 0, s = 1, lid = 1 } = {}) {
  const g = new THREE.Group(), box = prop("toothBox"), l = prop("toothLid"); l.position.set(0, 0.069, -0.07); g.add(box, l); (parent ?? p.scene).add(g);
  g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(s);
  const B = { group: g, lid, now: lid, inside(o, k = 0.6, at = [0, 0.085, 0], rot = [-1.1, 0, 0]) { o.position.set(...at); o.rotation.set(...rot); o.scale.setScalar(k); g.add(o); return o; }, at: (h = 0.12) => g.localToWorld(V(0, h, 0)) };
  p.tick((t, dt) => { B.now += (B.lid - B.now) * (1 - exp(-dt * 7)); l.rotation.x = -1.85 * B.now; });
  return B;
}
function stove(p, x = -2.75, z = -1.95, turn = 0.12) {
  const g = p.prop("toothStove", x, 0, z, 1, turn), f = [[-0.10, 0.60, 0.50], [0.0, 0.62, 0.50], [0.10, 0.60, 0.50]]; flames(p, g, f, 0.10);
  const w = p.puff(0, 0.72, 0.62, 1.9, "#ff9a3c", 0.5, true); g.add(w); p.tick((t) => { w.material.opacity = 0.20 + 0.05 * sin(t * 9) + 0.03 * sin(t * 15.3); });
  let n = 0; p.tick((t) => { if (t > n) { n = t + 0.7 + Math.random() * 0.8; p.glitter(g.localToWorld(V((Math.random() - 0.5) * 0.25, 0.75, 0.55)), 2, 0.35, "#ffb347", 0.07); } });
  p.tap(g, () => { sound.puff(); p.glitter(g.localToWorld(V(0, 0.8, 0.6)), 24, 1.2, "#ffb347", 0.12); });
  const l = p.prop("toothLogs", x + 1.18, 0, z + 0.35, 0.72, -0.12); jumpy(p, l, sound.knock, null, 0.08);
  return g;
}
/** soap bubbles that rise from a place; a tap pops them */
function foamBubbles(p, x, y, z, n = 10, wide = 0.7) {
  const geo = new THREE.SphereGeometry(1, 16, 12), mat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.32, roughness: 0.05, iridescence: 1, iridescenceIOR: 1.5, depthWrite: false }); p.trash.push(geo, mat);
  for (let i = 0; i < n; i++) {
    const m = p.add(new THREE.Mesh(geo, mat)), born = 0.4 + i * 0.5; let popped = -9;
    p.tap(m, () => { popped = p.t; sound.pop(); p.glitter(m.position, 6, 0.8); });
    p.tick((t) => { const k = ((t - born) % 5.4) / 5.4; m.visible = t > born && !(t - popped < 5.4 * (1 - k)); m.position.set(x + sin(i * 2.4 + t * 0.9) * (0.15 + k * wide) + (i % 2 ? 0.45 : -0.45) * wide, y + k * 1.7, z + 0.2 * cos(i)); m.scale.setScalar(max(0.001, (0.03 + 0.025 * (i % 3)) * smooth(0, 0.15, k))); });
  }
}
/** the bathroom with a big mirror on a wall: whoever stands behind the wall is "in the mirror" */
const WALL = -0.35;
function mirrorRoom(p, curtain) {
  room(p, "toothBath", { curtain }); p.prop("toothMirrorWall", 0, 0, WALL).traverse((o) => { o.castShadow = false; });
  const sheen = p.puff(0, 1.52, WALL - 0.02, 2.4, "#dff4ff", 0.10, true); void sheen;
  p.prop("toothBasin", 0, 0, WALL + 0.52); p.prop("toothMat", -0.5, 0.01, 1.25, 1.1); p.prop("toothTowels", 2.55, 0, WALL + 0.55, 0.95, -0.25);
  const mug = p.prop("toothMug", 0.72, 0.68, WALL + 0.62), duck = p.prop("toothDuck", -0.74, 0.68, WALL + 0.62, 1.1, 0.5);
  toy(p, duck, sound.quack); toy(p, mug, sound.clink);
  p.jewels(p.scene, 3, { points: [[-0.9, 2.2, WALL + 0.16], [0.95, 2.0, WALL + 0.16], [0, 2.95, WALL + 0.2], [0.6, 0.7, WALL + 0.16]], size: 0.3 });
}
/** Frida before the mirror and Frida in it; both() does the same to both. In a mirror left is right */
function twins(p, { x = -0.62, off = 1.45, turn = 2.62, state = "gap", name = "frida", ...o } = {}) {
  const real = p.girl(name, { x, z: WALL + off, turn, lo: name === "frida", ...o }), glass = p.girl(name, { x, z: WALL - off, turn: PI - turn, seed: real.seed, ...o });
  glass.group.scale.x *= -1; // the picture is mirrored, so all poses are simply the same
  const A = new Mouth(real, { state }), B = new Mouth(glass, { state });
  return { real, glass, mouths: { set(w) { A.set(w); B.set(w); }, glass: B, real: A }, both(f) { f(real); f(glass); } };
}
/** the family: everybody giggles when tapped */
/** pages with many people: small things throw no shadow (the shadow picture draws every triangle once more) */
const crowd = (...L) => L.forEach((d) => d.group.traverse((o) => { if (o.isMesh && o.material.roughness === 0.46) o.castShadow = false; /* hair */ }));
const person = (p, n, o) => p.girl(n, { onTap: giggle(p), ...o });
/** a chair at the table and somebody on it */
function seat(p, n, x, z, a, y, o = {}) { p.prop("chairRoyal", x - sin(a) * 0.14, 0, z - cos(a) * 0.14, /isa|ema/.test(n) ? 1.2 : 1.08, a); return person(p, n, { x, y, z, turn: a, ...o }).snap({ sit: 1 }); }
const TY = 0.745;
/** eats with a spoon: a scoop every few seconds */
function eats(p, d, every = 3.2, off = 0) { d.hold("R", prop("toothSpoon"), { up: [0, 1, 0.1], front: [0, -0.1, 1], size: 1.1 / d.group.scale.x, at: [0, 0.01, 0.01] }); p.tick((t) => { if (d.stop) return; const c = ((t + off) % every) / every, up = smooth(0.12, 0.34, c) * (1 - smooth(0.58, 0.8, c)); d.arm.L = [0.21, 0.79, 0.29]; d.arm.R = [lerp(0.19, 0.17, up), lerp(0.83, 1.085, up), lerp(0.36, 0.27, up)]; d.want.down = 0.6 * (1 - up); d.want.wow = c > 0.3 && c < 0.55 ? 0.8 : 0; d.want.chew = c > 0.62 || c < 0.08 ? 1 : 0; }); }
function kitchen(light, curtain) {
  const p = new Page(light); room(p, "roomDining", { curtain });
  const j = p.prop("toothJars", -2.55, 2.0, -2.58, 1.12); toy(p, j, sound.clink); p.prop("plant", 3.9, 0, -1.7, 1.05); p.prop("tableDining", 0, 0, 0.72);
  return p;
}
const spin = (o, p, k = 0.6) => p.tick((t) => { o.rotation.y = sin(t * k) * 0.35; });

export { bubble, touch, talk, toy, glowing, giggle, person, crowd, foamBubbles, mouthAt }; // also for other books: sleepover.js

export const PAGES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("day").meadow({ seed: 41, clear: 9.5, castle: [-1.0, 0, -15, 1.05] }); p.shadowBox(7);
    const frida = p.girl("frida", { x: -0.35, z: 0.7, turn: 0.05, lo: true }).snap({ laugh: 0.6 }).arms("hip", "wave"), m = new Mouth(frida, { grin: 0.8, wob: 1 });
    const uku = p.girl("uku", { x: -1.75, z: 0.45, turn: 0.35 }).snap({ laugh: 0.8 }).arms("up"); uku.look = frida.b.head;
    crowd(frida, uku);
    // a big happy tooth with a face hops about
    const T = p.prop("toothHappy", 1.15, 0.42, 0.75, 4.4, -0.15); let hop = -9;
    p.tick((t) => { const c = (t % 1.9) / 1.9, h = clamp(c / 0.45), air = 4 * h * (1 - h), k = clamp((t - hop) / 0.9); T.position.y = 0.44 + air * 0.32; const q = c > 0.45 ? 1 - 0.10 * sin(clamp((c - 0.45) / 0.2) * PI) : 1 + 0.06 * sin(h * PI); T.scale.set(4.4 / Math.sqrt(q), 4.4 * q, 4.4 / Math.sqrt(q)); T.rotation.set(0, -0.15 + (k < 1 ? smooth(0, 1, k) * PI * 2 : 0), 0.08 * sin(t * 2.2)); });
    p.tap(T, () => { hop = p.t; sound.squeak(); p.glitter(T.position.clone().add(V(0, 0.3, 0.5)), 30, 1.5); }); p.jewels(T, 2, { points: [[0.05, 0.08, 0.06], [-0.05, 0.05, 0.06], [0.03, -0.03, 0.06]], size: 0.07 });
    const mouse = new Mouse(p, { x: 2.15, z: 1.25, turn: -0.45, size: 1.9 }); mouse.set({ wave: 1 });
    const f = fairy(p, { size: 1.6, glow: 0.10 }).arms("wave", "wandUp").snap({ laugh: 0.6 }); fly(p, f, [[0, 4.6, 3.6, -1.5], [2.6, 2.1, 1.35, 0.2], [6, 2.35, 1.45, 0.2], [9, 1.95, 1.5, 0.2], [13, 2.3, 1.35, 0.2], [30, 2.1, 1.45, 0.2]], { face: () => -0.3 });
    p.at(3.2, () => { frida.set({ laugh: 1 }); frida.hop(0.2); }).at(5, () => uku.hop(0.3)).at(7, () => m.set({ lick: 1 })).at(10, () => m.set({ lick: 0 }));
    p.tick((t) => { if ((t + 1) % 3.1 < 0.03) uku.hop(0.25); }); p.butterflies(2, -2.4, 1.9, 0.8, 1.6);
    p.lift = -0.13;
    return p.cam([1.4, 1.65, 10.4, 0.3, 1.75, 0], [0.35, 1.4, 7.2, 0.25, 1.42, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 1
  apple() {
    const p = kitchen("room", "#ffe08a");
    const frida = seat(p, "frida", -0.35, -0.08, 0.1, 0.56).arms([0.21, 0.79, 0.29], "hold"), uku = seat(p, "uku", 0.85, -0.1, -0.15, 0.72); eats(p, uku);
    const m = new Mouth(frida); frida.snap();
    toy(p, p.prop("toothApples", -1.0, TY, 0.72, 0.95), sound.crunch); toy(p, p.prop("glassMilk", 0.18, TY, 0.72, 1.1), sound.clink); const b = p.prop("toothBowlPink", 0.85, TY, 0.52, 1.0); toy(p, b, sound.munch); steam(p, 0.85, TY + 0.1, 0.52, 3); toy(p, p.prop("glassJuice", 1.25, TY, 0.68, 1.0), sound.clink);
    // the apple: whole, one bite, more bites. Its bites look to her while she eats, then to the reader
    const A = [0, 1, 2].map((i) => prop(`toothApple${i}`)); let it = null;
    const show = (i, front, at) => { if (it) frida.drop(it); it = frida.hold("R", A[i], { front, up: [0, 1, 0.15], at, size: 1.0 }); };
    show(0, [0.2, 0, -1], [0.05, 0.03, 0.05]);
    const bite = (t0, i) => { p.at(t0 - 0.7, () => { frida.arms([0.21, 0.79, 0.29], () => [0.10, 1.015, 0.33]); frida.set({ laugh: 0.75 }); }).at(t0, () => { show(i, [0.2, 0, -1], [0.05, 0.03, 0.05]); frida.set({ laugh: 0, chew: 1 }); p.glitter(frida.headPos().add(V(0, -0.15, 0.25)), 8, 0.6, "#fff0c0", 0.07); }).at(t0 + 0.5, () => frida.arms([0.21, 0.79, 0.29], [0.14, 0.86, 0.32])); };
    bite(1.3, 1); bite(2.9, 2);
    p.at(4.2, () => { frida.set({ chew: 0, wow: 1 }); show(2, [0.1, 0.1, 1], [0.03, 0.05, 0.05]); frida.arms("cheek", [0.27, 0.86, 0.32]); }).at(5.6, () => { frida.set({ wow: 0 }); m.set({ grin: 0.9, wob: 1 }); frida.arms(atMouth(p, frida, "L", 0.10, 0.0, 0.27), [0.27, 0.86, 0.32]); uku.stop = true; uku.set({ down: 0, chew: 0, wow: 0.7 }); uku.look = frida.b.head; }).at(8.5, () => uku.set({ wow: 0, laugh: 0.8 })).at(10, () => { frida.arms("rest", [0.27, 0.86, 0.32]); frida.set({ laugh: 0.7 }); });
    const B = bubble(p, { x: -1.5, y: 1.78, z: 0.45, r: 0.52, t0: 5.6, to: mouthAt(frida) }), M = B.mouth(); p.tick((t) => M.pose(t, { open: 0.9 + 0.1 * sin(t * 2), wob: 1 }));
    return p.cam([0.5, 1.7, 5.2, -0.1, 1.3, 0.1], [-0.3, 1.6, 4.3, -0.32, 1.38, 0.1], 6.5, 34);
  },

  // ------------------------------------------------------------------ 2
  show() {
    const p = kitchen("room", "#ffe08a"); p.prop("chairRoyal", -0.9, 0, -0.3, 1.08); toy(p, p.prop("toothApples", -0.6, TY, 0.7, 0.95), sound.crunch); p.prop("rug", 0.5, 0.01, 2.0, 1.1); toy(p, p.prop("glassMilk", 0.2, TY, 0.7, 1.1), sound.clink);
    const frida = person(p, "frida", { x: 0.15, z: 1.95, turn: 0.35 }).snap({ laugh: 0.3 }), m = new Mouth(frida, { wob: 1 }), uku = person(p, "uku", {}).snap({ laugh: 0.4 });
    walk(p, uku, [3.6, 1.2], [1.12, 2.25], 0.3, 2.6, { run: 1, after: -1.35 }); uku.look = mouthOf(frida); frida.look = V(1.2, 1.4, 5);
    talk(p, frida, 0.4, 2.6); p.at(0.4, () => frida.arms("rest", "point")).at(2.7, () => uku.set({ talk: 1 }).arms("clap")).at(4.6, () => { uku.set({ talk: 0, wow: 0.6 }).arms("lap"); frida.set({ laugh: 0 }); m.set({ grin: 1 }); frida.arms("hip", atMouth(p, frida, "R", -0.12, 0.0, 0.26)); p.floatUp("A", frida.headPos().add(V(-0.35, 0.1, 0.2)), 0.3); }).at(5.3, () => p.floatUp("A", frida.headPos().add(V(-0.35, 0.1, 0.2)), 0.3)).at(6.0, () => p.floatUp("A", frida.headPos().add(V(-0.35, 0.1, 0.2)), 0.3)).at(9, () => { uku.set({ wow: 0, laugh: 1 }).arms("up"); uku.hop(0.25); }).at(11, () => { uku.arms("cheek"); uku.set({ laugh: 0.5 }); });
    p.tick((t) => { if (t > 4.4 && t < 9) uku.want.tiptoe = 1; else uku.want.tiptoe = 0; });
    const B = bubble(p, { x: -1.3, y: 1.75, z: 2.0, r: 0.54, t0: 4.9, to: mouthAt(frida) }), M = B.mouth(); p.tick((t) => M.pose(t, { open: 1, wob: 1.25 }));
    return p.cam([0.7, 1.7, 7.4, 0.5, 1.3, 0.6], [-0.1, 1.6, 6.2, -0.05, 1.2, 1.6], 5, 34);
  },

  // ------------------------------------------------------------------ 3
  explain() {
    const p = new Page("room"); room(p, "roomLiving", { curtain: "#ffd9a8" }); p.prop("rug", 0.3, 0.01, 0.9, 1.35); p.prop("bookcase", -3.4, 0, -2.2); p.prop("plant", 4.0, 0, -1.8, 1); toy(p, p.prop("teddy", -2.3, 0, -0.9, 1.15, 0.4), sound.squeak);
    p.prop("armchair", 1.25, 0, -0.75, 1.3, -0.2); const ema = person(p, "ema", { x: 1.2, y: 0.62, z: -0.42, turn: -0.2 }).snap({ sit: 1, laugh: 0.4 }).arms("lap"), isa = person(p, "isa", { x: 2.45, z: -0.25, turn: -0.45 }).snap({ laugh: 0.3 }).arms("rest", "hip");
    const frida = person(p, "frida", { x: 0.0, z: 0.55, turn: 0.1, lo: true }).snap({ laugh: 0.4 }), m = new Mouth(frida, { grin: 0.6, wob: 0.7 }), uku = person(p, "uku", { x: -0.95, z: 0.85, turn: 0.6 }).snap({ laugh: 0.2 }); frida.arms("rest", "cheek"); frida.snap();
    frida.look = V(1.6, 1.5, 2.6); ema.look = frida.b.head; isa.look = frida.b.head; uku.look = ema.b.head;
    talk(p, ema, 0.5, 5.4); p.at(0.6, () => ema.arms("lap", "point")).at(5.4, () => ema.arms("lap")); talk(p, isa, 6.0, 9.6, 0.8); p.at(6, () => isa.arms("point", "hip")).at(8.2, () => { isa.arms("high", "hip"); frida.set({ laugh: 0.9 }); }).at(9.8, () => { isa.arms("rest", "hip"); frida.arms("up").hop(0.3); uku.set({ tiptoe: 1, laugh: 0.9 }).arms("up"); }).at(12.4, () => { frida.arms("rest"); uku.arms("rest").set({ tiptoe: 0 }); });
    crowd(ema, isa, frida, uku);
    // how it looks inside: the big tooth grows and makes room
    const B = bubble(p, { x: -1.42, y: 2.08, z: 0.75, r: 0.70, t0: 1.4, to: mouthAt(frida), back: "toothGum", onTap: () => { sound.pop(); kick = p.t; p.glitter(B.group.position, 14, 0.9); } }); let kick = -9;
    const old = B.put("toothBaby", 0, 0.33, 0.15, 2.7), big = B.put("toothHappy", 0, -0.48, 0.2, 2.2); for (const s of [-1, 1]) B.put("toothBaby", s * 0.56, 0.30, 0.10, 2.5);
    p.tick((t) => { const g = smooth(2.2, 9, t), j = max(0, 1 - (t - kick)); old.rotation.z = (0.08 + 0.16 * g) * sin(t * 6); old.position.y = 0.33 + 0.10 * g; big.position.y = -0.50 + 0.16 * g + 0.02 * sin(t * 3) + 0.06 * j * abs(sin(t * 9)); big.scale.setScalar((1.6 + 0.75 * g) * (1 + 0.03 * sin(t * 3))); });
    return p.cam([-0.5, 1.75, 5.4, 0.0, 1.45, 0], [0.55, 1.75, 6.8, 0.5, 1.5, 0], 7, 34);
  },

  // ------------------------------------------------------------------ 4
  walk() {
    const p = new Page("pink").meadow({ seed: 19, clear: 8, flowers: 110 }); p.shadowBox(7.5, 0, 0);
    const h = p.prop("toothHouse", 3.6, 0, -4.6, 1.15, -0.22); p.tap(h, () => { sound.knock(); p.glitter(V(3.4, 1.2, -2.6), 24, 1.6); }); path(p, [[-13, -5.5], [-5.4, -2.0], [-1.6, 0.35], [0.6, 0.75], [2.5, -0.5], [3.35, -2.6]], 0.72);
    p.prop("fence", 6.9, 0, -2.6, 1.1, -0.2); toy(p, p.prop("bush", 0.9, 0, -4.2, 1.2), sound.puff);
    const ema = person(p, "ema", {}).snap({ laugh: 0.4 }), frida = person(p, "frida", { lo: true }).snap({ laugh: 0.3 }), m = new Mouth(frida, { grin: 0.55, wob: 0.8 });
    ema.hold("L", prop("toothBag"), { size: 0.9, at: [0, -0.02, 0] }); toy(p, ema.items.at(-1).obj, sound.pop);
    walk(p, ema, [-5.3, -2.5], [-1.15, -0.05], 0, 8.2, { after: 0.45 }); walk(p, frida, [-4.6, -1.35], [-0.2, 0.85], 0, 8.2, { after: 0.25 }); frida.pace = 0.95; ema.pace = 0.8;
    frida.look = V(3, 1.5, 9);
    p.at(1.2, () => m.set({ lick: 1, wob: 1 })).at(4.2, () => { frida.set({ laugh: 1 }); frida.arms("mouth", "rest"); m.set({ lick: 0 }); }).at(6.4, () => { frida.set({ laugh: 0.4 }); frida.arms("rest"); m.set({ lick: 1 }); }).at(9, () => { frida.set({ laugh: 1 }); frida.arms("cheek", "rest"); ema.set({ laugh: 0.9 }); ema.arms("rest", "hip"); }).at(11, () => { m.set({ lick: 1 }); frida.arms("rest", "wave"); }); ema.look = frida.b.head;
    p.tick((t) => { if (t > 4.2 && t < 6.2 && t % 0.7 < 0.03) p.hearts(frida.headPos(), "❤️", 1); });
    const B = bubble(p, { x: 1.0, y: 2.15, z: 0.9, r: 0.56, t0: 2.0, to: mouthAt(frida) }), M = B.mouth(); p.tick((t) => M.pose(t, { open: 0.9, wob: 1, lick: 0.5 + 0.5 * sin(t * 1.6) }));
    p.butterflies(3, 0.4, 1.7, 1.0, 2.2);
    return p.cam([-1.7, 1.75, 6.6, -1.9, 1.3, -0.5], [0.45, 1.7, 6.5, 0.42, 1.38, 0], 8.2, 34);
  },

  // ------------------------------------------------------------------ 5
  friends() {
    const p = new Page("room"); room(p, "toothRoom", { curtain: "#9fdcf5" }); p.prop("toothRug", 0, 0.01, 0.85, 1.25); toy(p, p.prop("toothShelf", -3.2, 0, -2.25, 1.05), sound.knock); toy(p, p.prop("teddy", 3.7, 0, -1.4, 1.2, -0.5), sound.squeak);
    const at = [["lenna", -2.15, 0.25, 0.65], ["frida", -0.62, 0.75, 0.3], ["mia", 0.62, 0.65, -0.3], ["eliise", 1.75, 0.15, -0.55], ["kertu", 2.75, 0.75, -0.75]], G = {}, M = {};
    for (const [n, x, z, turn] of at) { G[n] = person(p, n, { x, z, turn, lo: true }).snap({ laugh: 0.3 }); M[n] = new Mouth(G[n], { state: n === "mia" ? "gap" : "baby", side: n === "mia" ? 1 : -1 }); }
    const { lenna, frida, mia, eliise, kertu } = G; crowd(lenna, frida, mia, eliise, kertu); for (const n of ["lenna", "mia", "eliise", "kertu"]) G[n].look = frida.b.head; frida.look = V(0.2, 1.4, 5);
    M.frida.set({ grin: 0.9, wob: 1 }); frida.arms("hip", atMouth(p, frida, "R", -0.12, 0, 0.26));
    p.at(3.2, () => { mia.look = V(0.4, 1.3, 5); mia.set({ laugh: 1 }); M.mia.set({ grin: 1 }); mia.arms("hip", atMouth(p, mia, "R", -0.10, 0, 0.26)); mia.hop(0.2); for (const d of [frida, lenna, eliise, kertu]) d.look = mia.b.head; frida.arms("clap"); frida.set({ laugh: 0.7 }); }).at(6.5, () => { frida.look = V(0.2, 1.4, 5); frida.arms("hip", "rest"); });
    [["lenna", 7, "L"], ["eliise", 7.7, "R"], ["kertu", 8.4, "L"]].forEach(([n, t0, s], i) => { const d = G[n]; p.at(t0, () => { d.look = V(i - 1, 1.3, 5); d.set({ laugh: 0.2 }); M[n].set({ grin: 0.8 }); d.arms(s === "L" ? atMouth(p, d, "L", 0.06, 0.0, 0.25) : "rest", s === "R" ? atMouth(p, d, "R", -0.06, 0.0, 0.25) : "rest"); }).at(t0 + 4.5, () => { d.set({ laugh: 0.8 }); d.arms("rest", "wave"); }); });
    const B = bubble(p, { x: 1.2, y: 2.32, z: 0.5, r: 0.50, t0: 3.6, to: mouthAt(mia) }), big = B.mouth("gap", 1); p.tick((t) => big.pose(t, { open: 0.92 + 0.08 * sin(t * 6), lick: 0.5 + 0.5 * sin(t * 1.4) }));
    return p.cam([-0.9, 1.6, 5.0, -0.5, 1.4, 0.3], [0.25, 1.75, 6.9, 0.25, 1.5, 0], 4.2, 34);
  },

  // ------------------------------------------------------------------ 6
  carrot() {
    const p = new Page("room"); room(p, "toothRoom", { curtain: "#9fdcf5" }); toy(p, p.prop("toothShelf", 0.2, 0, -2.25, 1.05), sound.knock); p.prop("toothTable", 0, 0, 0.72); const y = 0.547;
    const S = [["mia", -1.35, "A", "gap"], ["frida", 0, "B", "baby"], ["kertu", 1.35, "C", "baby"]], G = {};
    for (const [n, x, c] of S) { p.prop(`toothChair${c}`, x, 0, -0.1, 1.15, -x * 0.08); G[n] = person(p, n, { x, y: 0.40, z: 0.04, turn: -x * 0.08, lo: n !== "frida" }).snap({ sit: 1, laugh: 0.2 }); toy(p, p.prop("toothLunch", x + (x ? 0 : -0.05), y, 0.62, 1.15, x), sound.crunch); toy(p, p.prop("glassMilk", x + 0.38, y, 0.58, 1.0), sound.clink); }
    const { mia, frida, kertu } = G; crowd(mia, kertu); const m = new Mouth(frida, { wob: 0.25 }), mm = new Mouth(mia, { state: "gap", side: 1 }); void mm;
    const c = prop("toothCarrot"), cb = prop("toothCarrotBit"); let it = frida.hold("L", c, { up: [-0.85, 0.35, -0.42], at: [-0.03, 0.03, 0.02], size: 1.25 });
    // carefully, with the side of the mouth
    const near = atMouth(p, frida, "L", 0.235, -0.045, 0.27);
    p.tick((t) => { const k = t % 4.4, bite = k > 1.2 && k < 2.0; frida.arm.R = [0.21, 0.73, 0.29]; frida.arm.L = k > 0.6 && k < 2.1 ? near : [0.27, 0.86, 0.31]; frida.want.laugh = bite ? 0 : k > 0.6 && k < 1.3 ? 0.6 : 0.15; frida.want.chew = k > 2.0 && k < 3.8 ? 1 : 0; frida.look = k > 3.9 ? V(0, 1.3, 5) : k > 0.6 && k < 2 ? null : V(0.5, 1.0, 3); });
    frida.extra = ((old) => (R, d, t) => { old(R, d, t); const k = t % 4.4; R("head", 0, 0, -0.13 * smooth(0.6, 1.2, k) * (1 - smooth(2, 2.6, k))); })(frida.extra);
    p.at(1.75, () => { frida.drop(it); it = frida.hold("L", cb, { up: [-0.85, 0.35, -0.42], at: [-0.03, 0.03, 0.02], size: 1.25 }); p.glitter(frida.headPos().add(V(0.1, -0.15, 0.2)), 10, 0.7, "#ff9a3c", 0.07); });
    for (const [d, off] of [[mia, 0.8], [kertu, 2.2]]) { d.hold("R", prop("toothCarrotBit"), { up: [0.35, 0.7, -0.6], at: [0.02, 0.03, 0.02], size: 1.1 }); p.tick((t) => { const k = (t + off) % 3.6, up = smooth(0.2, 0.8, k) * (1 - smooth(1.5, 2, k)); d.arm.L = [0.21, 0.73, 0.29]; d.arm.R = [lerp(0.22, 0.12, up), lerp(0.84, 1.0, up), 0.32]; d.want.chew = k > 1.7 && k < 3.3 ? 1 : 0; d.want.laugh = up > 0.5 ? 0.5 : 0.2; }); d.look = frida.b.head; }
    // how it goes in at the side, and the wobbly tooth is left in peace
    const B = bubble(p, { x: -0.95, y: 1.92, z: 0.35, r: 0.50, t0: 2.4, to: mouthAt(frida) }), big = B.mouth(), cc = B.put("toothCarrot", 1.2, -0.12, 0.32, 5.2); cc.rotation.set(0, 0, PI / 2 + 0.12);
    p.tick((t) => { const k = ((t - 2.4) % 3.4) / 3.4, go = smooth(0.05, 0.4, k) * (1 - smooth(0.75, 0.98, k)); cc.position.x = lerp(1.75, 1.18, go) + 0.03 * sin(t * 18) * go; big.pose(t, { open: 0.92 - 0.2 * go * abs(sin(t * 9)), wob: 0.12 }); if (go > 0.95 && t % 0.35 < 0.03) p.glitter(cc.getWorldPosition(V(0, 0, 0)).add(V(-0.25, 0, 0.15)), 3, 0.5, "#ff9a3c", 0.06); });
    return p.cam([0.5, 1.45, 4.3, 0, 1.05, 0.2], [-0.05, 1.7, 5.4, 0, 1.3, 0.1], 7, 34);
  },

  // ------------------------------------------------------------------ 7
  out() {
    const p = kitchen("roomEvening", "#ff9d9d"); 
    const frida = seat(p, "frida", -0.2, -0.08, 0.05, 0.56), m = new Mouth(frida, { wob: 1 }), ema = seat(p, "ema", -1.62, 0.25, 0.75, 0.5), uku = seat(p, "uku", 1.0, -0.08, -0.25, 0.72);
    const sw = frida.hold("R", prop("sandwich"), { up: [0.1, 1, 0.25], front: [-0.2, 0.2, 1], at: [0.06, 0.03, 0.05], size: 1.25 });
    const plate = p.prop("toothBowlBlue", 0.98, TY, 0.52, 1.0); toy(p, plate, sound.munch); toy(p, p.prop("glassMilk", 0.32, TY, 0.62, 1.1), sound.clink); toy(p, p.prop("toothApples", -0.85, TY, 0.92, 0.85), sound.crunch); toy(p, p.prop("sandwich", -0.28, TY, 0.62, 1.3), sound.munch);
    frida.arms([0.21, 0.79, 0.29], () => [0.10, 1.03, 0.33]).snap({ laugh: 0.5 }); ema.look = uku.look = frida.b.head; ema.arms("hold", "rest"); eats(p, uku, 2.6);
    p.at(0.9, () => frida.set({ laugh: 0, chew: 1 })).at(1.6, () => frida.arms([0.21, 0.79, 0.29], [0.16, 0.88, 0.32])).at(2.6, () => { frida.set({ chew: 0, laugh: 0.6 }); frida.arms([0.21, 0.79, 0.29], () => [0.10, 1.03, 0.33]); }).at(3.4, () => frida.set({ laugh: 0, chew: 0, wow: 0 }));
    // pop! the tooth flies in a bow into her open hand
    const T = p.prop("toothBaby", 0, -5, 0, 0.42), a = V(0, 0, 0), b = V(0, 0, 0), old = p.after; let from = null; p.tap(T, () => { sound.pop(); p.glitter(T.position, 16, 0.8); });
    const palm = (v) => { frida.b.handL.localToWorld(v.set(0.03, -0.045, 0.03)); v.y += 0.05; return v; };
    p.at(3.8, () => { m.set({ grin: 0.9, wob: 0 }); frida.set({ wow: 0 }); frida.arms([0.10, 0.90, 0.36], [0.27, 0.84, 0.32]); m.at(a); m.state = "gap"; from = a.clone(); p.glitter(a, 26, 1.3); uku.stop = true; uku.set({ chew: 0, down: 0, wow: 1 }); ema.set({ wow: 0.7 }); });
    p.after = (t, dt) => { old?.(t, dt); if (!from) return; const k = clamp((t - 3.8) / 0.75); palm(b); T.position.lerpVectors(from, b, k); T.position.y += 0.32 * sin(k * PI); T.position.z += 0.12 * sin(k * PI); T.rotation.set(0.2 + (1 - k) * 7, 0.5 * sin(t), (1 - k) * 5); T.scale.setScalar(lerp(0.3, 0.55, k)); };
    p.at(4.6, () => { frida.look = T; p.jewels(T, 2, { points: [[0.05, 0.08, 0.06], [-0.05, 0.04, 0.06]], size: 0.22 }); }).at(6.4, () => { frida.set({ laugh: 1 }); frida.look = V(0, 1.4, 5); uku.set({ wow: 0, laugh: 1 }).arms("up"); uku.hop(0.15); ema.set({ wow: 0, laugh: 0.8 }).arms("clap"); }).at(9, () => { frida.set({ talk: 0, laugh: 0.6 }); uku.arms("clap"); }).at(11.5, () => { frida.look = T; ema.arms("hold", "cheek"); });
    void sw;
    const B = bubble(p, { x: 1.08, y: 2.16, z: 0.3, r: 0.54, t0: 5.0, to: (v) => v.copy(T.position), back: "toothSky", onTap: () => { sound.pop(); spinT = p.t; } }); let spinT = -9; B.put("toothPalm", 0, -0.12, 0.05, 0.82); const big = B.put("toothBaby", 0, -0.18, 0.42, 2.3); p.jewels(B.inner, 2, { points: [[0.12, 0.0, 0.62], [-0.12, -0.05, 0.62], [0.05, -0.3, 0.6]], size: 0.32 });
    p.tick((t) => { const k = clamp(t - spinT), h = clamp((t - 5.4) / 0.6); big.position.y = -0.14 + 0.35 * abs(sin(h * PI)) * (1 - h * 0.4); big.rotation.set(-0.15, 0.4 * sin(t * 1.2) + smooth(0, 1, k) * PI * 2, 0.1 * sin(t * 1.7)); });
    return p.cam([0.5, 1.75, 5.4, -0.1, 1.35, 0.1], [0.05, 1.72, 4.7, 0.05, 1.45, 0.1], 6.5, 34);
  },

  // ------------------------------------------------------------------ 8
  mirror() {
    const p = new Page("roomEvening"); mirrorRoom(p, "#bfe6ff");
    const D = twins(p, { onTap: () => { whistle(); return false; } }); D.both((d) => d.snap({ laugh: 0.2 }).arms("rest", "rest"));
    const whistle = () => { sound.squeak(); for (let i = 0; i < 2; i++) p.at(p.t + i * 0.3, () => p.floatUp("♪", D.real.headPos().add(V(0.35, 0.05, 0.1)), 0.32)); };
    const slide = (t) => { const k = smooth(0, 1.5, t); return lerp(-2.4, -0.62, k); };
    p.tick((t) => { const x = slide(t), on = t < 1.35; D.both((d) => { d.at.x = x; d.want.run = on ? 1 : 0; }); const a = lerp(PI / 2, 2.62, smooth(1.1, 1.7, t)); D.real.group.rotation.y = a; D.glass.group.rotation.y = PI - a; });
    const look = V(0.15, 1.42, WALL); D.real.look = look; D.glass.look = V(0.6, 1.4, 4);
    p.at(1.9, () => { D.mouths.set({ grin: 1 }); D.both((d) => d.arms("rest", "cheek")); }).at(4.2, () => D.both((d) => { d.set({ laugh: 1 }); d.arms("clap"); d.hop(0.18); }));
    // fiu-fiuu!
    const fiu = (t0) => p.at(t0, () => { D.mouths.set({ grin: 0 }); D.both((d) => { d.set({ laugh: 0, blow: 1 }); d.arms("hip", "rest"); }); }).at(t0 + 0.5, () => { p.floatUp("♪", D.glass.headPos().add(V(0.3, -0.05, 0.35)), 0.34); p.floatUp("♪", D.real.headPos().add(V(0.25, 0.1, -0.1)), 0.34); }).at(t0 + 1.0, () => { p.floatUp("♫", D.glass.headPos().add(V(0.32, -0.05, 0.35)), 0.42); }).at(t0 + 1.7, () => { D.mouths.set({ grin: 0.9 }); D.both((d) => { d.set({ blow: 0, laugh: 0.9 }); d.arms("out", "hip"); }); });
    fiu(6.2); fiu(9.6); p.at(12, () => D.both((d) => d.arms("wave", "hip")));
    const B = bubble(p, { x: 1.62, y: 1.72, z: 0.35, r: 0.50, t0: 2.6, to: mouthAt(D.glass) }), big = B.mouth("gap", 1); p.tick((t) => big.pose(t, { open: 0.92 + 0.08 * sin(t * 4), lick: 0.5 + 0.5 * sin(t * 1.5) }));
    return p.cam([1.9, 1.75, 5.2, -0.1, 1.35, -0.4], [1.25, 1.62, 3.9, 0.1, 1.42, -0.4], 6, 36);
  },

  // ------------------------------------------------------------------ 9
  stove() {
    const p = new Page("roomEvening"); room(p, "roomLiving", { curtain: "#d5b8ff" }); const S = stove(p); p.prop("toothRug", 0.1, 0.01, 0.9, 0.95);
    p.prop("armchair", 1.35, 0, -0.45, 1.35, -0.35); const isa = person(p, "isa", { x: 1.27, y: 0.66, z: -0.1, turn: -0.38 }).snap({ sit: 1, laugh: 0.3 }).arms("lap");
    const frida = person(p, "frida", { x: -0.25, y: 0.42, z: 0.75, turn: 0.3, lo: true }).snap({ sit: 1, laugh: 0.3 }).arms("lap"), m = new Mouth(frida, { state: "gap" }), uku = person(p, "uku", { x: -1.1, y: 0.42, z: 1.05, turn: 0.5 }).snap({ sit: 1, laugh: 0.3 }).arms("lap"); p.prop("stool", -0.3, 0, 0.68, 0.95); p.prop("stool", -1.15, 0, 0.98, 0.95); void m;
    p.prop("plant", 4.05, 0, -1.7, 1); p.prop("lamp", 3.05, 0, -1.9, 1.0); p.puff(3.05, 1.7, -1.7, 1.9, "#ffcf80", 0.45, true);
    frida.look = uku.look = isa.b.head; isa.look = frida.b.head; talk(p, isa, 0.4, 13.5, 0.6); p.at(1, () => isa.arms("lap", "point"));
    // the tale: a tooth flies behind the stove, a mouse comes out with a shiny iron one
    const mouse = new Mouse(p, { x: -1.72, z: -1.75, turn: 0.6, size: 1.55 }); mouse.look = isa.b.head; const Tm = mouse.carry(prop("toothIron"), 0.62); Tm.visible = false; p.jewels(Tm, 2, { points: [[0.05, 0.06, 0.06], [-0.04, 0, 0.06]], size: 0.22 });
    const T = p.prop("toothBaby", 0, -9, 0, 0.9), g = p.puff(0, -9, 0, 0.7, "#fff3c0", 0.6, true), a = V(0.55, 1.55, 0.2), b = V(-2.0, 2.2, -2.3);
    const show_ = (t) => { const k = clamp((t - 3.0) / 2.0); T.visible = g.visible = k > 0 && k < 1; T.position.lerpVectors(a, b, k); T.position.y += 1.05 * sin(k * PI) - 1.4 * smooth(0.85, 1, k); T.rotation.set(t * 5, 0, t * 4); g.position.copy(T.position); if (k > 0 && k < 1) p.glitter(T.position, 1, 0.2, null, 0.11); };
    p.tick(show_); p.at(3, () => { isa.arms("lap", "high"); frida.look = uku.look = T; frida.set({ wow: 0.7 }); uku.set({ wow: 0.7 }); }).at(5.2, () => { frida.look = uku.look = mouse.b.head; isa.look = mouse.b.head; isa.arms("lap", "point"); });
    p.tick((t) => { const peek = smooth(1.2, 1.8, t) * (1 - smooth(4.0, 4.3, t)), come = smooth(6.0, 7.4, t); mouse.group.position.set(lerp(lerp(-2.05, -1.78, peek), -1.95, come), 0, lerp(-1.95, 0.05, come)); mouse.want.run = t > 6 && t < 7.3 ? 1 : 0; mouse.group.rotation.y = lerp(0.7, 0.55, come); });
    p.at(5.9, () => { Tm.visible = true; }).at(7.4, () => { mouse.set({ up: 0.5 }); p.glitter(mouse.at(0.15, 0.2), 24, 0.9); frida.set({ wow: 0, laugh: 0.9 }).arms("clap"); uku.set({ wow: 0, laugh: 1 }).arms("clap"); }).at(9.5, () => { frida.look = V(0.2, 1.5, 6); uku.look = V(-0.4, 1.3, 6); isa.look = V(0.6, 1.6, 6); });
    const B = bubble(p, { x: -0.3, y: 2.3, z: 0.3, r: 0.56, t0: 7.9, back: "toothSky", to: (v) => v.copy(mouse.at(0.42, 0.05)) }), bm = new Mouse(p, { parent: B.inner, size: 2.6, y: 0 }); bm.group.position.set(-0.28, -0.62, 0.15); bm.group.rotation.y = 0.25;
    const w = B.put("toothBaby", 0.48, -0.2, 0.3, 2.0), ir = B.put("toothIron", 0.48, -0.2, 0.3, 2.0); bm.group.traverse((o) => { o.castShadow = false; }); p.jewels(ir, 2, { points: [[0.05, 0.06, 0.06], [-0.04, 0, 0.06], [0, -0.04, 0.06]], size: 0.13 });
    p.tick((t) => { const k = ((t - 7.9) % 4) / 4, s = k < 0.45 ? 0 : 1, sq = max(0.02, abs(cos(clamp((k - 0.35) / 0.2) * PI))) * (k > 0.9 ? abs(cos((k - 0.9) * 10 * PI)) : 1); w.visible = !s; ir.visible = !!s; for (const o of [w, ir]) { o.scale.set(2 * sq, 2, 2); o.position.y = -0.18 + 0.05 * sin(t * 2.4); } bm.want.up = 0.6; });
    void S;
    return p.cam([-1.1, 1.75, 5.6, -0.8, 1.25, -0.4], [-0.25, 1.85, 6.6, -0.3, 1.5, -0.4], 7, 34);
  },

  // ------------------------------------------------------------------ 10
  rhyme() {
    const p = new Page("roomEvening"); room(p, "roomLiving", { curtain: "#d5b8ff" }); stove(p); p.prop("toothRug", 0.35, 0.01, 0.7, 1.05); p.prop("plant", 4.05, 0, -1.7, 1);
    const isa = person(p, "isa", { x: 1.75, z: -0.65, turn: -0.3 }), ema = person(p, "ema", { x: 0.55, z: -0.95, turn: -0.1 }), uku = person(p, "uku", { x: 1.35, z: 0.55, turn: -0.35 }), frida = person(p, "frida", { x: -0.35, z: 0.25, turn: 0.25, lo: true }), m = new Mouth(frida, { state: "gap" }), all = [isa, ema, uku, frida];
    all.forEach((d) => d.snap({ laugh: 0.4 }).arms("clap").snap()); crowd(...all);
    const mouse = new Mouse(p, { x: -1.55, z: -0.75, turn: 0.45, size: 1.6 }); mouse.set({ clap: 1 }); mouse.look = V(0.5, 1.2, 2);
    p.at(0.3, () => all.forEach((d) => d.set({ talk: 1 }))).at(6.6, () => all.forEach((d) => d.set({ talk: 0, laugh: 0.6 })));
    p.tick((t) => { if (t < 6.6) { all.forEach((d, i) => { d.group.rotation.z = 0.05 * sin(t * PI * 1.35 + (i % 2) * 0.4); }); if (t % 0.75 < 0.03) { const d = all[(t / 0.75 | 0) % 4]; p.floatUp("♪", d.headPos().add(V(0.25, 0.3, 0.1)), 0.32); } } else all.forEach((d) => { d.group.rotation.z *= 0.9; }); if (t > 1 && t % 1.48 < 0.03 && t < 6.6) mouse.hop(); });
    p.at(2.2, () => uku.arms("up").hop(0.25)).at(4, () => { uku.arms("clap"); isa.arms("up"); }).at(5.4, () => isa.arms("clap"));
    // but Frida's tooth goes into a tiny box
    p.prop("stool", -0.05, 0, 1.35, 1.0); const box = toothBox(p, null, { x: -0.05, y: 0.45, z: 1.35, turn: 0.15, s: 1.75 }); toyBox(p, box);
    const T = p.prop("toothBaby", 0, -9, 0, 0.6), h = V(0, 0, 0), into = V(0, 0, 0); let kept = false; const old = p.after;
    p.at(6.8, () => { frida.arms("hold", "rest"); frida.look = box.group; frida.set({ talk: 0, laugh: 0.4 }); for (const d of [isa, ema, uku]) { d.look = box.group; d.arms("rest"); } ema.arms("cheek", "rest"); mouse.look = box.group; mouse.set({ clap: 0 }); });
    p.after = (t, dt) => { old?.(t, dt); const k = smooth(8.0, 9.2, t); frida.b.handL.localToWorld(h.set(0.03, -0.05, 0.05)); h.y += 0.05; box.group.localToWorld(into.set(0, 0.10, 0)); T.visible = t > 6.9; if (t < 6.9) return; T.position.lerpVectors(h, into, k); T.position.y += 0.35 * sin(k * PI); T.rotation.set(lerp(0, -1.1, k), k * PI * 2, 0); T.scale.setScalar(lerp(0.6, 0.95, k) * smooth(6.9, 7.3, t)); if (k >= 1 && !kept) { kept = true; p.glitter(into, 24, 0.9); frida.set({ laugh: 0.9 }); } };
    p.at(10.6, () => { box.lid = 0; }).at(11.1, () => { p.hearts(box.at(0.2), "❤️", 4); all.forEach((d) => d.set({ laugh: 0.8 })); uku.arms("clap"); frida.look = null; frida.arms("clap"); mouse.hop(); }).at(12.8, () => { frida.arms("rest", "wave"); mouse.set({ wave: 1 }); }); void m;
    return p.cam([0.2, 1.85, 6.6, 0.1, 1.4, -0.4], [-0.1, 1.75, 5.5, 0.12, 1.2, 0], 9, 34);
  },

  // ------------------------------------------------------------------ 11
  brush() {
    const p = new Page("roomEvening"); room(p, "toothBath", { curtain: "#bfe6ff" }); p.prop("toothBasin", 0.1, 0, 0.62, 1.12); p.prop("toothTowels", -3.3, 0, -1.9); p.prop("plant", 3.7, 0, -1.8, 0.9); p.prop("toothMat", 0.1, 0.01, -0.2, 1.2);
    toy(p, p.prop("toothDuck", 0.1, 0.75, 0.62, 1.1, 0.4), sound.quack); toy(p, p.prop("toothMug", 0.92, 0.75, 0.66, 0.95), sound.clink); const hm = toy(p, p.prop("toothHandMirror", -2.35, 1.9, -2.52, 2.3), sound.chime); void hm;
    const frida = person(p, "fridaPj", { x: -0.48, z: -0.08, turn: 0.1 }).snap({ laugh: 0.2 }), uku = person(p, "ukuPj", { x: 0.72, y: 0.30, z: -0.08, turn: -0.12 }).snap({ laugh: 0.2 }); p.prop("stool", 0.72, 0, -0.1, 0.70);
    const m = new Mouth(frida, { state: "gap", grin: 0.6 });
    const foam = (d, k = 1) => { const f = prop("toothFoam"); f.position.set(-0.030 * k, 0.062 * k, 0.188 * k); d.b.head.add(f); return f; }, fo = [foam(frida), foam(uku, 1.12)];
    // up and down, then round and round; round the gap very gently
    const stroke = (t, gentle = 1) => { const r = t % 9; const [x, y] = r < 3 ? [0, sin(t * 11)] : r < 6 ? [cos(t * 9), sin(t * 9)] : [0.4 * cos(t * 5), 0.4 * sin(t * 5)]; return [x * gentle, y * gentle]; };
    for (const [d, name, off] of [[frida, "toothBrushPink", 0], [uku, "toothBrushBlue", 0.35]]) {
      const it = d.hold("R", prop(name), { up: [0, -0.35, -0.94], front: [0, 0.94, -0.35], size: 1.35, at: [0, 0, 0.03] }); void it;
      d.arms("hip", (t) => { const [x, y] = stroke(t + off); return [0.315 + 0.025 * x, 1.055 + 0.022 * y, 0.315]; }).snap();
    }
    p.tick((t) => fo.forEach((f, i) => { f.scale.set((0.9 + 0.12 * sin(t * 7 + i)) * smooth(0.5, 3, t) + 0.001, (0.9 + 0.12 * cos(t * 6 + i)) * smooth(0.5, 3, t) + 0.001, 1); }));
    frida.look = V(0.2, 1.3, 6); uku.look = frida.b.head; p.at(5, () => { uku.look = V(0.4, 1.2, 6); uku.set({ laugh: 0.8 }); frida.look = uku.b.head; }).at(8, () => { uku.look = frida.b.head; frida.look = V(0.1, 1.3, 6); frida.set({ laugh: 0.6 }); });
    foamBubbles(p, 0.1, 1.15, 0.45, 12, 0.8);
    const B = bubble(p, { x: -1.55, y: 1.82, z: 0.35, r: 0.55, t0: 1.2, to: mouthAt(frida) }), big = B.mouth("gap", -1), br = B.put("toothBrushPink", 0, 0, 0.42, 4.6), ff = B.put("toothFoam", 0.25, -0.05, 0.26, 4.5); void m;
    p.tick((t) => { const [x, y] = stroke(t), r = t % 9, side = lerp(0.42, -0.13, smooth(5.7, 6.3, r) * (1 - smooth(8.6, 9, r))); br.rotation.set(-PI / 2 - 0.25, 0, 0); br.rotation.order = "YXZ"; br.rotation.y = PI; br.position.set(side + 1.15 + 0.12 * x, -0.12 + 0.12 * y, 0.40); ff.position.x = side - 0.08; ff.scale.setScalar(4 + 0.4 * sin(t * 6)); big.pose(t, { open: 0.95 }); });
    return p.cam([0.6, 1.75, 5.6, 0, 1.3, 0], [-0.3, 1.65, 4.75, -0.35, 1.35, 0], 7, 34);
  },

  // ------------------------------------------------------------------ 12
  pillow() {
    const p = new Page("roomEvening"); night(p); const B = bed(p, -0.75, 0, 0.0, "frida", { sleep: 0 }), frida = B.girl; new Mouth(frida, { state: "gap" }); const g = B.group;
    p.prop("nightstand", 1.0, 0, -0.75, 1.05); const lamp = p.prop("lampBed", 0.92, 0.66, -0.78, 1.0), lg = p.puff(0.92, 1.1, -0.65, 2.1, "#ffce7a", 0.5, true); const crown = p.prop("crownFrida", 1.18, 0.66, -0.6, 0.72); p.jewels(crown, 2); toy(p, crown, sound.chime);
    const ema = person(p, "ema", { x: 1.75, z: 0.25, turn: -1.05 }).snap({ laugh: 0.4 }).arms("rest"); ema.look = frida.b.head;
    // the box goes under the pillow
    const box = toothBox(p, g, { x: 0, y: 0.60, z: 0.62, turn: 0.3, s: 0.95, lid: 0 }); toyBox(p, box); const h = V(0, 0, 0), u = V(-0.90, 0.565, 0.47), old = p.after, side = V(-0.62, 0.70, 0.72);
    const pil = prop("toothPillow"); g.add(pil); const PIL = [-0.98, 0.70, 0.41]; pil.position.set(...PIL);
    p.tick((t) => { const l = sin(smooth(3.2, 4.6, t) * PI); pil.position.y = PIL[1] + 0.14 * l; pil.rotation.set(-0.16 - 0.45 * l, 0, 0.06); });
    const put = touch(p, frida, "L", (v) => box.group.localToWorld(v.set(0.05, 0.06, 0.03))); frida.arms([0.13, 0.86, 0.27]).snap();
    p.after = (t, dt) => { old?.(t, dt); const k1 = smooth(1.8, 3.2, t), k2 = smooth(3.4, 4.4, t); frida.b.chest.localToWorld(h.set(0.02, 0.02, 0.24)); g.worldToLocal(h); box.group.position.lerpVectors(h, side, k1).lerp(u, k2); box.group.rotation.set(lerp(1.1, 0, k1), 0.3 * k1, 0); };
    p.at(1.8, () => { frida.arm.L = put; }).at(4.6, () => { frida.arms([0.21, 0.70, 0.15]); p.glitter(g.localToWorld(V(-0.7, 0.75, 0.75)), 20, 0.7); frida.look = ema.b.head; }).at(5.0, () => { frida.arms([0.21, 0.70, 0.15], "hush"); frida.set({ talk: 0.5 }); ema.set({ laugh: 0.7 }); ema.arms("cheek", "rest"); }).at(7.4, () => { frida.set({ talk: 0, laugh: 0.2 }); frida.arms([0.21, 0.70, 0.15]); ema.look = lamp; ema.arms("rest", touch(p, ema, "R", (v) => v.set(0.98, 1.05, -0.62))); });
    let on = true; const click = () => { on = !on; sound.tick(); }; p.tap(lamp, click); p.at(8.6, () => { on = false; }).at(9.2, () => { ema.arms("rest", "wave"); ema.look = frida.b.head; frida.look = null; }).at(10, () => frida.set({ yawn: 1 })).at(11.6, () => frida.set({ yawn: 0, sleep: 1 })).at(12.4, () => { ema.arms("rest"); frida.look = null; });
    dim(p, () => on, lg); zz(p, 12.8, g.localToWorld(V(-0.8, 1.25, 0.5)));
    return p.cam([0.9, 1.8, 5.4, 0.1, 1.1, 0], [0.15, 1.75, 4.3, 0.1, 1.02, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 13
  fairy() {
    const p = new Page("roomNight"); night(p); const B = bed(p, -0.95, 0, 0.35, "frida"), g = B.group; p.prop("nightstand", 0.85, 0, -0.75, 1.05); const crown = p.prop("crownFrida", 0.85, 0.66, -0.7, 0.85); p.jewels(crown, 2); toy(p, crown, sound.chime); zzz(p, -1.75, 1.45, 0.75, 0.2, 2.1);
    const box = toothBox(p, g, { x: -0.90, y: 0.565, z: 0.47, turn: 0.2, s: 0.95, lid: 0 }), T = box.inside(prop("toothBaby"), 0.6), C = box.inside(prop("toothCoin"), 1.0, [0, 0.10, 0], [-1.0, 0, 0]); C.visible = false; toyBox(p, box);
    const pil = prop("toothPillow"); g.add(pil); p.tick((t) => { const l = smooth(4.7, 5.3, t) * (1 - smooth(9.4, 10.2, t)); pil.position.set(-0.98, 0.70 + 0.10 * l, 0.40 - 0.05 * l); pil.rotation.set(-0.16 - 0.5 * l, 0, 0.06); });
    const f = fairy(p, { size: 1.4 }).arms("out", "wand").snap(), at = V(0, 0, 0), home = (v) => g.localToWorld(v.set(-0.36, 0.74, 0.88));
    home(at); fly(p, f, [[0, 3.4, 3.3, -4.6], [1.2, 2.7, 2.35, -2.4], [2.6, 1.3, 1.5, -0.4], [3.6, 0.35, 1.35, 0.8], [4.9, at.x + 0.1, at.y + 0.12, at.z], [9.4, at.x + 0.12, at.y + 0.10, at.z], [10.8, 0.25, 1.1, 0.9], [12, 0.78, 1.0, 0.7], [16, 0.68, 1.1, 0.7], [40, 0.8, 1.05, 0.7]], { face: (t) => (t > 11 ? 0 : -0.15) });
    // out comes the box, the tooth floats to her, a coin floats down
    const p0 = box.group.position.clone(), t0 = V(0, 0, 0), t1 = V(0, 0, 0), t2 = V(0, 0, 0); f.look = V(0, 1.5, 6); p.at(5.6, () => { f.look = box.group; });
    p.tick((t) => { const o = smooth(5.0, 5.7, t) * (1 - smooth(9.2, 10, t)); box.group.position.set(p0.x + 0.05 * o, p0.y + 0.03 * sin(o * PI), p0.z + 0.31 * o); });
    p.at(5.7, () => { box.lid = 1; p.glitter(box.at(0.15), 16, 0.6); }).at(5.2, () => f.arms("hold", "wandUp")).at(6.2, () => { p.glitter(box.at(0.2), 20, 0.7); }).at(9, () => { box.lid = 0; }).at(9.4, () => f.arms("hold", "wandUp")).at(10.4, () => { f.look = B.girl.b.head; f.set({ laugh: 0.7 }); }).at(12, () => f.arms("hold", "wave"));
    const old = p.after; p.scene.add(T, C); const G = p.puff(0, 0, 0, 0.5, "#fff3c0", 0, true);
    p.after = (t, dt) => { old?.(t, dt); box.group.localToWorld(t0.set(0, 0.10, 0)); f.b.handL.getWorldPosition(t1); t1.y += 0.03; t1.z += 0.05; const k = smooth(6.0, 7.3, t), c = smooth(7.3, 8.6, t); T.position.lerpVectors(t0, t1, k); T.position.y += 0.22 * sin(k * PI); T.rotation.set(-1.1 + 1.1 * k, k * 6.28, 0.3 * sin(t * 2) * k); T.scale.setScalar(0.62);
      C.visible = c > 0; f.group.localToWorld(t2.set(-0.5, 1.35, 0.5)); C.position.lerpVectors(t2, t0, c); C.position.y += 0.12 * sin(c * PI); C.rotation.set(-1.0 * c, (1 - c) * 9, 0); C.scale.setScalar(max(0.001, 1.05 * smooth(7.3, 7.7, t)) * (t > 9.6 ? 0.999 : 1)); C.visible &&= t < 9.55; if (t < 5.6) T.visible = false; else T.visible = true;
      G.position.copy(c > 0 && c < 1 ? C.position : T.position); G.material.opacity = 0.5 * smooth(5.8, 6.3, t) * (1 - 0.6 * smooth(9, 10, t)); if (((k > 0 && k < 1) || (c > 0 && c < 1)) && t % 0.1 < 0.034) p.glitter(G.position, 2, 0.25, null, 0.09); };
    return p.cam([1.6, 2.0, 6.2, 0.9, 1.5, -0.4], [-0.25, 1.75, 4.15, -0.42, 1.22, 0.4], 5.4, 34);
  },

  // ------------------------------------------------------------------ 14
  coin() {
    const p = new Page("room"); room(p, "roomBed", { curtain: "#ffb3d6" }); p.prop("rug", 0.6, 0.01, 1.7, 1.15); const B = bed(p, -0.75, 0, -0.35, "frida", { girl: false }), g = B.group; p.prop("nightstand", 1.05, 0, -1.0, 1.05); const crown = p.prop("crownFrida", 1.05, 0.66, -0.95, 0.95); p.jewels(crown, 2); toy(p, crown, sound.chime); toy(p, p.prop("teddy", 1.9, 0, -1.6, 1.2, -0.35), sound.squeak); p.prop("toybox", 3.7, 0, -1.75, 1, -0.3);
    p.tick((t) => { p.sunSprite.position.y = lerp(1.6, 3.7, smooth(0, 3, t)); });
    const frida = person(p, "fridaPj", { x: -1.12, z: 0.78, turn: PI + 0.45 }).snap({ laugh: 0.2 }), m = new Mouth(frida, { state: "gap" });
    const box = toothBox(p, null, { x: -1.55, y: 0.565, z: 0.12, turn: 0.35, s: 1.1, lid: 0 }); toyBox(p, box); const C = box.inside(prop("toothCoin"), 0.9, [0, 0.10, 0.0], [-1.0, 0, 0]), N = box.inside(prop("toothNote"), 0.5, [0, 0.075, 0], [-1.45, 0, 0.2]);
    // under the pillow, onto the blanket, open!
    const hands = (s) => touch(p, frida, s, (v) => box.group.localToWorld(v.set(s === "L" ? 0.13 : -0.13, 0.05, 0.02))), a = V(-1.55, 0.565, 0.12), old = p.after, hL = hands("L"), hR = hands("R"); frida.look = box.group; frida.arms("reach").snap();
    frida.want.down = 0.4;
    p.at(0.3, () => frida.arms(hL, hR)).at(3.6, () => { box.lid = 1; frida.set({ wow: 0.8, down: 0 }); }).at(4.2, () => { p.glitter(box.at(0.2), 36, 1.2); sparkle = true; }).at(5.4, () => { frida.set({ wow: 0, laugh: 0.6 }); m.set({ grin: 0.9 }); frida.look = V(0, 1.4, 5); }).at(9.6, () => frida.hop(0.22)).at(12, () => frida.hop(0.22)); let sparkle = false;
    p.tick((t) => { frida.group.rotation.y = lerp(PI + 0.45, 2 * PI + 0.12, smooth(1.7, 2.9, t)); const k = smooth(1.8, 3.1, t); frida.at.x = lerp(-1.12, -0.35, k); frida.at.z = lerp(0.78, 1.0, k); frida.want.walk = t > 1.8 && t < 3 ? 0.7 : 0; });
    const pil = p.prop("toothPillow", -1.75, 0.70, 0.06); toy(p, pil, sound.puff); p.tick((t) => { const l = smooth(0.2, 0.9, t) * (1 - smooth(1.8, 2.5, t)); pil.position.y = 0.70 + 0.12 * l - 0.03 * smooth(1.8, 2.5, t); pil.rotation.x = -0.16 - 0.55 * l; });
    const fr = V(0, 0, 0);
    p.after = (t, dt) => { old?.(t, dt); const k0 = smooth(0.7, 1.7, t), k = smooth(1.5, 2.9, t); frida.group.localToWorld(fr.set(0, 0.87 + frida.body.position.y, 0.36)); box.group.position.lerpVectors(a, V(-1.32, 0.78, 0.42), k0).lerp(fr, k); box.group.rotation.set(0.22 * k, lerp(0.35, frida.group.rotation.y, k), 0); const u = smooth(4.2, 5.2, t); C.position.set(0.035 * u, 0.10 + 0.045 * u, -0.01); C.rotation.set(lerp(-1, -0.15, u), 0.5 * sin(t * 1.6) * u, 0); N.position.set(-0.055 * u, 0.075 + 0.065 * u, -0.03 * u); N.rotation.set(lerp(-1.45, -0.2, u), 0.15 * u, lerp(0.2, 0.08, u)); };
    p.jewels(C, 2, { points: [[0.05, 0.03, 0.02], [-0.04, 0.04, 0.02], [0, -0.05, 0.02]], size: 0.16 });
    const uku = person(p, "ukuPj", {}).snap({ laugh: 0.5 }); walk(p, uku, [4.2, 1.6], [0.72, 1.0], 5.6, 8.4, { run: 1, after: -0.55 }); uku.look = box.group; p.at(8.6, () => { uku.set({ laugh: 1 }).arms("up"); uku.hop(0.25); }).at(11, () => uku.arms("clap"));
    const Q = bubble(p, { x: -1.5, y: 1.78, z: 0.9, r: 0.55, t0: 5.0, back: "toothSky", to: (v) => box.group.localToWorld(v.set(0, 0.2, 0)), onTap: () => { sound.magic(); turn = p.t; p.glitter(Q.group.position, 24, 1); } }); let turn = -9;
    const bc = Q.put("toothCoin", 0.36, 0.12, 0.25, 4.4), bn = Q.put("toothNote", -0.36, -0.08, 0.15, 3.9); bn.rotation.z = 0.12; p.jewels(bc, 2, { points: [[0.05, 0.03, 0.02], [-0.04, 0.04, 0.02], [0, -0.05, 0.02]], size: 0.09 }); p.tick((t) => { bc.rotation.y = 0.45 * sin(t * 1.5) + smooth(turn, turn + 1, t) * PI * 2 * (turn > 0 ? 1 : 0); bn.rotation.y = 0.12 * sin(t * 1.1); bn.position.y = -0.08 + 0.02 * sin(t * 1.9); });
    return p.cam([0.5, 1.85, 5.2, -0.5, 1.0, 0], [-0.25, 1.65, 4.75, -0.35, 1.3, 0.5], 5, 34);
  },

  // ------------------------------------------------------------------ 15
  newtooth() {
    const p = new Page("room"); mirrorRoom(p, "#ffd9ea");
    const D = twins(p, { x: -0.55, state: "new", onTap: () => { sound.giggle(); D.both((d) => d.hop(0.2)); return false; } }); D.mouths.set({ grin: 0.9, grow: 1 }); D.both((d) => d.snap({ laugh: 0.3 }).arms("hip", "cheek"));
    D.mouths.glass.now.grow = D.mouths.real.now.grow = 0.35; D.real.look = V(0.15, 1.42, WALL); D.glass.look = V(0.6, 1.4, 4);
    const uku = p.girl("uku", { x: 1.45, z: 1.35, turn: -0.9, onTap: giggle(p) }).snap({ laugh: 0.5 }).arms("rest"); walk(p, uku, [3.8, 1.9], [1.32, 1.45], 3.6, 6.0, { run: 1, after: -0.95 }); uku.look = D.real.b.head;
    p.at(1.2, () => D.both((d) => { d.arms("hip", "cheek"); d.set({ laugh: 0.6 }); })).at(3, () => { D.both((d) => { d.set({ laugh: 1 }); d.arms("wave", "hip"); d.hop(0.2); }); }).at(6.4, () => { uku.set({ laugh: 1, tiptoe: 1 }).arms("clap"); });
    // she grows!
    p.at(7.6, () => { D.both((d) => { d.set({ tiptoe: 1 }); d.arms("stretch"); }); uku.arms("up"); }).at(10.4, () => { D.both((d) => { d.set({ tiptoe: 0 }); d.arms("clap"); d.hop(0.25); }); uku.arms("clap").hop(0.25); }); p.tick((t) => { const k = 1 + 0.05 * smooth(7.6, 8.8, t); D.real.group.scale.setScalar(k); D.glass.group.scale.set(-k, k, k); });
    const B = bubble(p, { x: -1.72, y: 2.0, z: 0.55, r: 0.55, t0: 1.6, to: mouthAt(D.glass) }), big = B.mouth("new", 1); p.tick((t) => big.pose(t, { open: 0.92 + 0.08 * sin(t * 3), grow: lerp(0.15, 1, smooth(2.2, 6, t)) })); p.jewels(B.inner, 2, { points: [[0.12, -0.02, 0.22], [0.08, -0.08, 0.22]], size: 0.3 });
    return p.cam([1.75, 1.7, 4.9, 0, 1.4, -0.4], [0.95, 1.66, 4.7, 0.0, 1.42, -0.2], 6, 36);
  },

  // ------------------------------------------------------------------ 16
  end() {
    const p = new Page("night").meadow({ seed: 71, clear: 10, castle: [0, 0, -9.5, 1.1], flowers: 70 }); p.shadowBox(7); p.stars(220); p.moon(-13, 15.5, -42, 5);
    for (const s of [-1, 1]) { p.prop("lamp", s * 3.7, 0, -0.7); p.puff(s * 3.7, 1.65, -0.5, 1.7, "#ffcf80", 0.6, true); }
    // the middle stays free for the tooth and the mouse: the card with the new sticker lies there for a while
    const L = [["isa", -3.0, 0.0, 0.22], ["ema", -1.9, -0.1, 0.15], ["frida", 1.8, 0.4, -0.12], ["uku", 2.8, 0.35, -0.2]].map(([n, x, z, turn], i) => p.girl(n, { x, z, turn, lo: n === "frida" }).snap({ laugh: 0.5 }).arms(i % 2 ? "rest" : "wave", i % 2 ? "wave" : "rest").snap()); new Mouth(L[2], { state: "new", grin: 0.8 }); crowd(...L); p.scene.children.forEach((o) => { if (o.name === "castle") o.traverse((q) => { q.castShadow = false; }); });
    const T = p.prop("toothHappy", -0.3, 0.36, 0.5, 3.6, 0.05); let hop = -9; p.tick((t) => { const c = (t % 1.9) / 1.9, h = clamp(c / 0.45), k = clamp((t - hop) / 0.9); T.position.y = 0.36 + 4 * h * (1 - h) * 0.26; T.rotation.set(0, 0.05 + (k < 1 ? smooth(0, 1, k) * PI * 2 : 0), 0.07 * sin(t * 2.2)); }); p.tap(T, () => { hop = p.t; sound.squeak(); p.glitter(T.position.clone().add(V(0, 0.3, 0.5)), 30, 1.5); });
    const mouse = new Mouse(p, { x: 0.62, z: 1.35, turn: -0.15, size: 1.6 }); mouse.set({ wave: 1 });
    const f = fairy(p, { size: 1.4 }).arms("wave", "wandUp").snap({ laugh: 0.7 }); fly(p, f, [[0, -4.5, 3.8, 0], [2.4, -1.2, 2.75, 0.9], [4.6, 1.5, 2.6, 0.8], [7.5, 2.4, 2.35, 0.6], [10, 1.0, 2.65, 0.8], [14, 2.1, 2.45, 0.7], [18, 0.9, 2.65, 0.8], [40, 2.2, 2.45, 0.7]], { face: () => -0.1 });
    L.forEach((d, i) => p.at(3 + i * 0.8, () => { d.hop(0.22); d.set({ laugh: 0.8 }); p.glitter(V(d.at.x, 2.1, d.at.z), 12); }));
    p.at(2, () => p.firework(V(-6, 10, -20))).at(3.2, () => p.firework(V(6, 11.5, -20), "#ff5c9a")).at(4.6, () => p.firework(V(0, 12.5, -22))); let next = 8; p.tick((t) => { if (t > next) { next = t + 3.4; p.firework(V((Math.random() - 0.5) * 14, 10 + Math.random() * 3, -21)); } });
    p.miss = (ray) => { const q = ray.at(24, V(0, 0, 0)); if (q.y > 3) { sound.whizz(); p.firework(q); } };
    p.lift = -0.12;
    return p.cam([0, 2.2, 8.4, 0, 1.8, 0], [0, 2.6, 10.6, 0, 2.35, 0], 9, 36);
  },
};

const mouthOf = (d) => d.m ?? d.b.head;
/** the box jingles when it is tapped */
function toyBox(p, box) { p.tap(box.group, () => { sound.chime(); p.glitter(box.at(0.15), 18, 0.8); }); }
/** the bedroom in the evening */
function night(p) { room(p, "roomBed", { curtain: "#c987c4" }); p.prop("rug", 0.4, 0.01, 1.9, 1.15); p.prop("toybox", 3.75, 0, -1.75, 1, -0.3); toy(p, p.prop("teddy", 2.6, 0, -1.7, 1.15, -0.35), sound.squeak); }
/** the lamp is put out: the light of the page goes from evening to night */
function dim(p, on, glow) {
  const A = LIGHT.roomEvening, B = LIGHT.roomNight, a = new THREE.Color(A.sun), b = new THREE.Color(B.sun), s1 = new THREE.Color(A.hemi[0]), s2 = new THREE.Color(B.hemi[0]), g1 = new THREE.Color(A.hemi[1]), g2 = new THREE.Color(B.hemi[1]); let k = 0;
  p.tick((t, dt) => { k += ((on() ? 0 : 1) - k) * (1 - exp(-dt * 5)); p.sun.color.lerpColors(a, b, k); p.sun.intensity = lerp(A.sunK, B.sunK, k); p.hemi.color.lerpColors(s1, s2, k); p.hemi.groundColor.lerpColors(g1, g2, k); p.hemi.intensity = lerp(A.hemi[2], B.hemi[2], k); p.scene.environmentIntensity = lerp(A.env, B.env, k); glow.material.opacity = 0.5 * (1 - k); });
}
/** Z z z from a moment on */
function zz(p, t0, at) { let next = t0; p.tick((t) => { if (t > next) { next = t + 1.7; p.floatUp("Z", at, 0.22); } }); }
/** a sandy path through points on the ground */
function path(p, pts, w) {
  const C = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), n = 60, pos = [], col = [], idx = [], c = new THREE.Color("#f6dfae"), e = new THREE.Color("#e9c98c"), q = V(0, 0, 0), d = V(0, 0, 0);
  for (let i = 0; i <= n; i++) { C.getPoint(i / n, q); C.getTangent(i / n, d); [-1, -0.8, 0.8, 1].forEach((s, j) => { const k = s * w * (1 + 0.06 * sin(i * 1.3 + j)); pos.push(q.x - d.z * k, 0.012 + (abs(s) < 1 ? 0.008 : 0), q.z + d.x * k); (abs(s) < 1 ? c : e).toArray(col, col.length); }); if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j, b = i * 4 + j; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); m.side = THREE.DoubleSide; p.trash.push(g, m); const o = p.add(new THREE.Mesh(g, m)); o.receiveShadow = true; return o;
}
