// Printsess Frida arsti juures: every page is a function that sets up a little 3D scene and says what moves when.
// Everything the doctor does is slow, soft and friendly; the injection is over in a blink.
import * as THREE from "three";
import { Page } from "./stage.js";
import { prop, rig } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { sound } from "./sound.js";
import { V, walk, room, bed } from "./places.js";
import { jumpy } from "./wintersets.js";

const { sin, cos, PI, max, min, abs, exp } = Math;
const TUBE = "#ff9cba", Y = V(0, 1, 0);
/** tuks-tuks: two soft bumps a second */
const beat = (t) => { const k = t % 1; return exp(-(((k - 0.12) / 0.07) ** 2)) + 0.7 * exp(-(((k - 0.36) / 0.08) ** 2)); };
const talkTo = (p, d, a, b, laugh = 0) => p.at(a, () => d.set({ talk: 0.8, laugh: 0 })).at(b, () => d.set({ talk: 0, laugh }));
/** a place a little in front of someone's face: who looks there still shows her own face to the reader */
const by = (p, d, z = 0.75) => {
  const m = (p.by ??= new Map()); if (m.has(d)) return m.get(d);
  const v = V(0, 0, 0), o = p.add(new THREE.Object3D()), f = () => { d.b.head.getWorldPosition(v); o.position.copy(v); o.position.z += z; o.updateMatrixWorld(); };
  p.tick(f); f(); m.set(d, o); return o;
};
const smile = (d) => { sound.giggle(d.voice); return false; };

// ================================================================== Frida's teddy
class Bear {
  constructor(p, { x = 0, y = 0, z = 0, turn = 0, size = 0.95, parent = null } = {}) {
    this.group = new THREE.Group(); this.group.position.set(x, y, z); this.group.rotation.y = turn; this.group.scale.setScalar(size);
    const r = rig("bear"); this.group.add(r); (parent ?? p.scene).add(this.group);
    this.b = {}; this.rest = {};
    r.traverse((o) => { if (o.isBone) { this.b[o.name] = o; this.rest[o.name] = o.position.clone(); } });
    this.want = { up: 0, upL: 0, upR: 0, open: 0, wave: 0, nod: 0, kick: 0, down: 0 }; this.now = { ...this.want };
    this.look = null; this.hopT = -9; this.yaw = this.pitch = 0;
    p.tap(this.group, () => { this.hopT = p.t; sound.squeak(); p.hearts(this.at(0.4), "❤️", 3); });
    p.tick((t, dt) => this.update(t, dt));
  }
  /** a point above its seat, in the world */
  at(h = 0.25, z = 0) { return this.group.localToWorld(V(0, h, z)); }
  set(w) { Object.assign(this.want, w); return this; }
  snap(w = {}) { this.set(w); Object.assign(this.now, this.want); return this; }
  update(t, dt) {
    const { b, now, want, rest } = this;
    for (const k in want) now[k] += (want[k] - now[k]) * (1 - exp(-dt * 7));
    for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(rest[n]); b[n].scale.set(1, 1, 1); }
    const up = (k) => max(now.up, now[`up${k}`]), h = clamp((t - this.hopT) / 0.55), air = 4 * h * (1 - h);
    const wv = now.wave * (1.9 + 0.35 * sin(t * 8)), sw = sin(t * 1.7);
    b.armL.rotation.set(-0.35 * up("L") + 0.05 * sw, 0, 2.0 * up("L") + 0.12 * now.up * sin(t * 9) + 1.4 * air);
    b.armR.rotation.set(-0.35 * up("R") - 0.05 * sw, 0, -2.0 * up("R") - 0.12 * now.up * sin(t * 9 + 1) - wv - 1.4 * air);
    b.legL.rotation.x = -now.kick * max(0, sin(t * 6)) * 0.5; b.legR.rotation.x = -now.kick * max(0, -sin(t * 6)) * 0.5;
    b.body.position.y += 0.12 * air; b.body.rotation.z = 0.025 * sw;
    let y = 0.12 * sin(t * 0.8), x = 0.03 * sin(t * 1.1);
    if (this.look) { const v = this.look.isVector3 ? this.look.clone() : this.look.getWorldPosition(V(0, 0, 0)); this.group.worldToLocal(v).sub(V(0, 0.3, 0)); y = clamp(Math.atan2(v.x, v.z), -0.9, 0.9); x = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.5, 0.35); }
    this.yaw += (y - this.yaw) * (1 - exp(-dt * 5)); this.pitch += (x - this.pitch) * (1 - exp(-dt * 5));
    b.head.rotation.set(this.pitch + 0.16 * now.nod * sin(t * 5) + 0.3 * now.down - 0.12 * now.open, this.yaw, 0.05 * sin(t * 1.3));
    const o = now.open; b.mouth.scale.set(o > 0.1 ? 0.6 + 0.4 * o : 0.001, o > 0.1 ? o * (1 + 0.08 * sin(t * 12)) : 0.001, o > 0.1 ? 1 : 0.001); b.smile.scale.setScalar(o > 0.1 ? 0.001 : 1);
    const bl = t % 3.7 < 0.16 ? 0.1 : 1; b.eyeL.scale.y = b.eyeR.scale.y = bl;
  }
}
/** she holds the teddy in both arms */
function hug(d, bear, { y = -0.13, z = 0.185, x = 0, turn = 0, tilt = -0.08, hands = 2 } = {}) {
  d.b.chest.add(bear.group); bear.group.position.set(x, y, z); bear.group.rotation.set(tilt, turn, 0);
  const a = (t, s) => [0.105, 0.80 + 0.006 * sin(t * 2 + s), 0.285], b = (t, s) => [0.085, 0.745 + 0.006 * sin(t * 2 + s), 0.285];
  if (hands === 2) d.arms(a, b); else d.arm[hands] = b;
  return bear;
}

// ================================================================== hands and things
const HL = V(0, 0, 0);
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
/** a thing in the world that a hand holds: tip = the place on the thing that goes where aim says, grip = where she holds it (both in the thing's
 * own coordinates). aim(t, pos, dir, up) fills the tip's place, where its +z looks and which way is up */
function tool(p, d, side, obj, { tip = [0, 0, 0], grip = [0, 0, 0], size = 1, back = 0.052 }, aim) {
  const pos = V(0, 0, 0), dir = V(0, 0, 1), up = V(0, 1, 0), m = new THREE.Matrix4(), x = V(0, 0, 0), y = V(0, 0, 0), g = V(...grip), tp = V(...tip).multiplyScalar(size), sh = V(0, 0, 0);
  obj.scale.setScalar(size); p.add(obj);
  const place = (t) => {
    up.set(0, 1, 0); aim(t, pos, dir, up); dir.normalize(); x.crossVectors(up, dir).normalize(); y.crossVectors(dir, x);
    obj.quaternion.setFromRotationMatrix(m.makeBasis(x, y, dir)); obj.position.copy(tp).applyQuaternion(obj.quaternion).negate().add(pos); obj.updateMatrixWorld(true);
  };
  const old = p.after; p.after = (t, dt) => { old?.(t, dt); place(t); };
  return touch(p, d, side, (v) => { obj.localToWorld(v.copy(g)); d.b[`arm${side}`].getWorldPosition(sh).sub(v).normalize(); v.addScaledVector(sh, back * d.group.scale.x); });
}
/** a soft tube through moving points; points() gives an array of world points */
function hose(p, points, r = 0.0085, color = TUBE) {
  const N = 26, S = 7, geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * S * 3), nor = new Float32Array((N + 1) * S * 3), idx = [], c = new THREE.Color(color), col = new Float32Array((N + 1) * S * 3);
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const q = i * S + j, w = i * S + ((j + 1) % S); idx.push(q, q + S, w, w, q + S, w + S); }
  for (let i = 0; i < col.length; i += 3) c.toArray(col, i);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }), o = p.add(new THREE.Mesh(geo, m)); o.frustumCulled = false; o.castShadow = true; p.trash.push(geo, m);
  const C = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0, 0)], false, "centripetal"), q = V(0, 0, 0), tan = V(0, 0, 0), n = V(0, 0, 0), b = V(0, 0, 0);
  const old = p.after;
  p.after = (t, dt) => {
    old?.(t, dt); if (!o.visible) return;
    C.points = points(t);
    for (let i = 0; i <= N; i++) {
      C.getPoint(i / N, q); C.getTangent(i / N, tan);
      n.set(0, 0, 1).addScaledVector(tan, -tan.z).normalize(); b.crossVectors(tan, n);
      for (let j = 0; j < S; j++) { const a = (j / S) * PI * 2, k = (i * S + j) * 3; for (let e = 0; e < 3; e++) { const w = n.getComponent(e) * cos(a) + b.getComponent(e) * sin(a); nor[k + e] = w; pos[k + e] = q.getComponent(e) + w * r; } }
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  };
  return o;
}
/** the stethoscope in use: ears() = who listens now, piece = the part that touches, sag = how the tube hangs */
function stethoscope(p, piece, ears, { color = TUBE, sag = 0.16 } = {}) {
  const bow = prop("stethEars"); let who = null;
  const a = V(0, 0, 0), a2 = V(0, 0, 0), b = V(0, 0, 0), b2 = V(0, 0, 0), m = V(0, 0, 0);
  const wear = () => { const d = ears(); if (d === who) return; who = d; d.b.head.add(bow); bow.scale.setScalar({ liis: 0.87, uku: 1.12 }[d.who] ?? 1); };
  wear();
  hose(p, () => {
    wear();
    bow.localToWorld(a.set(0, -0.115, 0.205)); bow.localToWorld(a2.set(0, -0.19, 0.215)); piece.localToWorld(b.set(0, 0.04, -0.026)); piece.localToWorld(b2.set(0, 0.10, -0.035));
    m.lerpVectors(a, b, 0.5); m.y = min(a.y, b.y) - sag; m.z += 0.05; if (a.distanceTo(b) < 0.32) m.x -= 0.06;
    return [a, a2, m, b2, b];
  }, 0.0085, color);
  return bow;
}
const chestAt = (d, v, x = 0.03, y = 0.045, z = 0.128) => d.b.chest.localToWorld(v.set(x, y, z));
const forward = (o, v) => v.set(0, 0, 1).transformDirection(o.matrixWorld);

/** the plaster with stars on her left arm, just below the sleeve */
function plasterOn(p, d, { bone = "armL", s = 0.92 } = {}) {
  const g = prop("plasterStar"), y = V(-0.643, 0.765, 0), z = V(0.765 * 0.42, 0.643 * 0.42, 0.9).normalize(), x = V(0, 0, 0).crossVectors(y, z).normalize(); z.crossVectors(x, y);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.copy(y).multiplyScalar(-0.133); g.scale.set(s, s * 1.35, s);
  d.b[bone].add(g); p.jewels(g, 1, { points: [[0, 0.01, 0.06], [0.03, 0.0, 0.05], [-0.03, 0.01, 0.05]], size: 0.13 });
  p.tap(g, () => { sound.chime(); p.glitter(g.getWorldPosition(V(0, 0, 0)).add(V(0, 0, 0.1)), 22, 0.9); });
  return g;
}
function stickerOn(p, d, name, bone, [x, y, z], s = 1, tilt = 0, back = 0) {
  const g = prop(name); g.position.set(x, y, z); g.rotation.set(back, 0, tilt); g.scale.setScalar(s); d.b[bone].add(g);
  p.tap(g, () => { sound.pop(); p.glitter(g.getWorldPosition(V(0, 0, 0)).add(V(0, 0, 0.1)), 14, 0.8); });
  return g;
}
/** Uku's sticker sits on his forehead for the rest of the day */
const forehead = (p, uku, s = 1.75) => stickerOn(p, uku, "stickerStar", "head", UKU_BROW, s, 0.12, -0.16);
const UKU_BROW = [0.0, 0.325, 0.236];
const doctor = (p, o = {}) => p.girl("liis", { crown: false, ...o });
const hideSteth = (d) => { const old = d.extra; d.extra = (R, me, t) => { old?.(R, me, t); me.b.steth.scale.setScalar(0.001); }; return d; };
const lean = (d, f) => { const old = d.extra; d.extra = (R, me, t) => { old?.(R, me, t); R("spine", f(t)); R("head", -f(t) * 0.5); }; return d; };
const giveBag = (d, side = "R") => d.hold(side, prop("bagEma"), { at: [0, 0.0, 0.01], size: 0.95 });

// ================================================================== the doctor's room
const COUCH = [-0.42, -1.45], SEAT = 0.685, SIT = [0.18, SEAT, -1.2];
function clinic(light = "room", { cart = true, step = true, stool = true } = {}) {
  const p = new Page(light); room(p, "roomDoctor", { curtain: "#ffb3d6" });
  const o = { p };
  o.chart = p.prop("giraffeChart", -3.15, 0, -2.585);
  o.cup = p.prop("cupboardDoc", -2.02, 0, -2.34);
  o.couch = p.prop("couchDoc", COUCH[0], 0, COUCH[1]);
  const eye = p.prop("eyeChart", -0.78, 2.33, -2.57), clock = p.prop("clockDoc", 0.42, 2.62, -2.57, 1.05), H = [prop("clockHand"), prop("clockHand")];
  H.forEach((h, i) => { h.position.z = 0.045 + i * 0.006; h.scale.set(1, i ? 1.15 : 0.75, 1); clock.add(h); }); let wind = -9;
  p.tick((t) => { const w = smooth(0, 1.4, t - wind) * PI * 2 * (t - wind < 1.5 ? 1 : 0); H[0].rotation.z = 1.05 - t * 0.004 - w; H[1].rotation.z = -Math.floor(t) * (PI / 30) - 0.06 * exp(-(t % 1) * 9) * cos((t % 1) * 40) - w * 2; });
  p.tap(clock, () => { wind = p.t; sound.tick(); p.glitter(clock.position.clone().add(V(0, 0, 0.2)), 12, 0.8); });
  let swing = -9; p.tick((t) => { const k = t - swing; eye.rotation.z = k < 2.5 ? 0.16 * sin(k * 7) * exp(-k * 1.6) : 0; }); p.tap(eye, () => { swing = p.t; sound.chime(); p.glitter(eye.position.clone().add(V(0, 0, 0.2)), 16); });
  const L = p.prop("lampDoc", 1.42, 0, -2.2, 0.98, PI - 0.3), glow = p.puff(1.03, 1.62, -2.12, 1.3, "#fff0b0", 0.16, true); let on = true;
  p.tap(L, () => { on = !on; glow.visible = on; sound.tick(); });
  p.prop("deskDoc", 2.72, 0, -2.08); p.prop("plant", 4.02, 0, -1.95, 1.0);
  if (stool) o.stool = p.prop("stoolDoc", 2.55, 0, -1.25);
  if (cart) { o.cart = p.prop("cartDoc", 1.62, 0, -1.05, 1, -0.2); p.tap(o.cart, () => { sound.clink(); p.glitter(V(1.62, 0.95, -0.9), 12, 0.8); }); }
  if (step) p.prop("stepDoc", -1.18, 0, -0.78, 1, 0.1);
  p.prop("rug", 0.0, 0.01, 0.55, 1.15);
  p.tap(o.cup, () => { sound.squeak(); p.hearts(V(-2.25, 1.0, -1.9), "❤️", 3); });
  let nod = -9; p.tap(o.chart, () => { nod = p.t; sound.boing?.(); sound.hop(); p.floatUp("♪", V(-3.1, 2.4, -2.3), 0.36); }); p.tick((t) => { const k = t - nod; o.chart.rotation.z = k < 1.6 ? 0.03 * sin(k * 12) * exp(-k * 2) : 0; });
  return o;
}
/** Frida on the couch, Liis beside her at its end */
function exam({ frida = {}, liis = {}, ...opts } = {}) {
  const o = clinic("room", opts), { p } = o;
  o.frida = p.girl("frida", { lo: true, x: SIT[0], y: SIT[1], z: SIT[2], turn: 0.12, onTap: (d) => { smile(d); p.hearts(d.headPos()); const l = d.want.laugh; d.set({ laugh: 1 }); p.at(p.t + 1, () => d.set({ laugh: l })); return false; }, ...frida }).snap({ sit: 1, dangle: 0.8, laugh: 0 }).arms(() => [0.2, 0.62, 0.16]).snap();
  o.liis = doctor(p, { x: 0.98, z: -0.92, turn: -0.92, ...liis }).snap({ laugh: 0 }).arms("rest").snap();
  o.liis.look = o.frida.b.head; o.frida.look = o.liis.b.head;
  return o;
}
/** a heart in the air that beats along */
function bigHeart(p, x, y, z, s = 0.17, from = 0, to = 99) {
  const h = p.prop("clinicHeart", x, y, z, s), halo = p.puff(x, y, z - 0.12, s * 5, "#ff9fc0", 0.4, true); let was = -1;
  p.tick((t) => {
    const k = smooth(from, from + 0.7, t) * (1 - smooth(to, to + 0.5, t)), b = beat(t); h.visible = halo.visible = k > 0.01;
    h.scale.setScalar(max(0.001, s * k * (0.9 + 0.2 * b))); h.rotation.y = 0.25 * sin(t * 0.9); h.position.y = y + 0.03 * sin(t * 1.3); halo.material.opacity = k * (0.07 + 0.14 * b); halo.scale.setScalar(s * (4.4 + 1.2 * b));
    const n = Math.floor(t * 0.75); if (n !== was) { was = n; if (k > 0.9) p.floatUp("❤️", V(x + 0.25 * sin(n * 2.4), y + 0.15, z), 0.17); }
  });
  p.tap(h, () => { sound.drum(); setTimeout(sound.drum, 260); p.hearts(h.position.clone().add(V(0, -0.3, 0)), "❤️", 5); });
  return h;
}

export const PAGES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("day").meadow({ seed: 23, clear: 9.5, castle: [-8.6, 0, -19, 1.05, 0.3] }); p.shadowBox(7.5, 0, -1);
    const c = p.prop("clinic", 1.0, 0, -4.0, 1.16), H = p.prop("clinicHeart", 1.0, 2.58 * 1.16, -4.0 + 1.16 * 1.14, 0.30); p.puff(1.0, 3.0, -2.75, 2.2, "#ffb3cc", 0.22, true);
    p.tick((t) => H.scale.setScalar(0.29 * (0.92 + 0.16 * beat(t)))); p.tap(H, () => { sound.drum(); setTimeout(sound.drum, 260); p.hearts(H.position.clone().add(V(0, 0, 0.4)), "❤️", 6); });
    p.tap(c, () => { sound.knock(); p.glitter(V(1.0, 1.2, -2.5), 24, 1.6); });
    const ema = p.girl("ema", { x: -2.15, z: -0.1, turn: 0.18 }).snap({ laugh: 0 }).arms("wave", "rest"); giveBag(ema);
    const uku = p.girl("uku", { x: -1.05, z: 0.75, turn: 0.1 }).snap({ laugh: 1 }).arms("up"), frida = p.girl("frida", { lo: true, x: 0.15, z: 0.7, turn: 0.06 }).snap({ laugh: 0.6 });
    const bear = hug(frida, new Bear(p)); bear.set({ up: 0 }); frida.arm.R = "wave"; frida.snap();
    const liis = doctor(p, { x: 1.75, z: 0.0, turn: -0.16 }).snap({ laugh: 0 }).arms("wave", "hip");
    p.tick((t) => { if ((t + 1) % 2.3 < 0.03) uku.hop(0.3); }); p.at(3, () => bear.set({ wave: 1 })).at(5, () => liis.set({ laugh: 0.9 })).at(6.5, () => frida.hop(0.25)).at(8, () => ema.set({ laugh: 0.9 }));
    p.butterflies(3, 0.4, 1.9, 0.8, 3);
    p.lift = -0.13;
    return p.cam([1.4, 1.7, 11.4, 0.1, 1.85, -0.5], [0.3, 1.5, 9.4, -0.05, 1.7, -0.5], 8, 34);
  },

  // ------------------------------------------------------------------ 1
  wake() {
    const p = new Page("room"); room(p, "roomBed"); p.prop("rug", 0.2, 0.01, 1.6, 1.15);
    const B = bed(p, -1.75, 0, -0.75, "frida", { sleep: 1 }), frida = B.girl;
    p.prop("nightstand", 0.35, 0, -1.75, 1.05); const crown = p.prop("crownFrida", 0.35, 0.66, -1.72, 1); p.jewels(crown, 3); p.tap(crown, () => { sound.chime(); p.glitter(crown.position.clone().add(V(0, 0.15, 0)), 18); });
    const box = p.prop("toybox", 3.75, 0, -1.7, 1, -0.3); p.tap(box, () => { sound.bump(); p.glitter(V(3.7, 0.8, -1.2), 16); }); p.prop("bookcase", -4.0, 0, 0.2, 0.9, 1.2);
    p.sunSprite.position.y = 1.6; p.tick((t) => { p.sunSprite.position.y = lerp(1.6, 3.7, smooth(0, 3.5, t)); });
    const q0 = frida.group.quaternion.clone(), p0 = frida.group.position.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2 - 0.75, 0)), p1 = V(-0.62, 0.62, 0.0);
    p.tick((t) => { const k = smooth(1.3, 2.4, t); frida.group.quaternion.slerpQuaternions(q0, q1, k); frida.group.position.lerpVectors(p0, p1, k); frida.lying = k < 0.5; frida.want.slide = k > 0.02 ? 1 : 0; B.blanket.position.x = 0.16 * k; B.blanket.scale.y = 1 - 0.12 * k; if (k > 0.05) frida.now.slide = max(frida.now.slide, k); });
    const ema = p.girl("ema", { x: 0.35, z: 0.15, turn: -1.0 }).snap({ laugh: 0 }).arms("rest", "wave"); ema.look = by(p, frida); talkTo(p, ema, 2.4, 6.6, 0.6);
    p.at(1.0, () => frida.set({ sleep: 0 })).at(2.6, () => { frida.set({ yawn: 1 }).arms("stretch"); ema.arms("lap", "hold"); }).at(4.2, () => { frida.set({ yawn: 0, laugh: 0.5 }).arms("rest"); frida.look = by(p, ema); });
    // her teddy: from the pillow's side into her arms
    const bear = new Bear(p, { x: -1.55, y: 0.92, z: -0.05, turn: 0.35, size: 1.0 }), a = bear.group.position.clone(), v = V(0, 0, 0); let held = false;
    p.at(5.2, () => { frida.arms("point"); frida.look = by(p, bear); bear.set({ up: 1 }); });
    p.tick((t) => { if (held || t < 5.8) return; const k = smooth(5.8, 6.8, t); frida.b.chest.localToWorld(v.set(0, -0.13, 0.2)); bear.group.position.lerpVectors(a, v, k); bear.group.position.y += 0.25 * sin(k * PI); bear.group.rotation.y = lerp(0.35, PI / 2 - 0.75, k);
      if (k >= 1) { held = true; hug(frida, bear); bear.set({ up: 0 }); frida.look = null; frida.set({ laugh: 1 }); p.hearts(frida.headPos(), "❤️", 5); } });
    p.at(9.5, () => { ema.arms("clap"); ema.set({ laugh: 1 }); bear.set({ wave: 1 }); frida.set({ laugh: 0.5 }); }).at(12.5, () => { bear.set({ wave: 0 }); ema.arms("hip", "hip"); });
    return p.cam([-1.9, 1.75, 5.6, -1.6, 1.1, -0.6], [-0.4, 1.7, 5.9, -0.75, 1.2, -0.5], 6, 34);
  },

  // ------------------------------------------------------------------ 2
  waiting() {
    const p = new Page("room"); room(p, "roomWait", { curtain: "#ffd76a" });
    const tank = p.prop("fishTank", 0.5, 0, -2.2), F = [["fishOrange", 1.02, 0.55, 1.3], ["fishPink", 1.28, 0.42, 1.1], ["fishBlue", 1.16, 0.36, 1.0], ["fishOrange", 1.38, 0.5, 0.75]].map(([n, y, v, s], i) => {
      const f = prop(n); tank.add(f); let dart = 0;
      p.tick((t, dt) => { dart *= exp(-dt * 1.2); f.u = (f.u ?? i * 1.7) + dt * (v + dart); const u = f.u, dir = cos(u) > 0 ? 1 : -1; f.position.set(0.64 * sin(u), y + 0.05 * sin(u * 2.3 + i), 0.05 + 0.10 * sin(u * 0.7 + i)); f.face = lerp(f.face ?? dir, dir, min(1, dt * 6)); f.rotation.y = (1 - f.face) * PI / 2 + 0.12 * sin(t * 9 + i); f.scale.setScalar(s); });
      f.go = () => { dart = 3.5; }; return f; });
    p.tap(tank, () => { sound.splat(); F.forEach((f) => f.go()); for (let i = 0; i < 9; i++) bubble(0.2); });
    const bubble = (w = 0) => { const m = p.puff(0, 0, 0, 0.04, "#ffffff", 0.9); tank.add(m); const x = 0.5 + (Math.random() - 0.5) * (0.1 + w * 5), s = 0.03 + Math.random() * 0.03; m.position.set(x, 0.82, 0.12); p.bits.push({ m, life: 1.9, own: [], step(dt) { m.position.y += dt * 0.36; m.position.x = x + 0.02 * sin(p.t * 6 + x * 50); m.scale.setScalar(s); m.material.opacity = m.position.y > 1.5 ? 0 : 0.9; } }); };
    let nb = 0; p.tick((t) => { if (t > nb) { nb = t + 0.45; bubble(); } });
    const maze = p.prop("beadMaze", 2.9, 0, -0.75, 1.05, -0.2); jumpy(p, maze, sound.tick, () => p.glitter(V(2.9, 0.9, -0.6), 12), 0.08); p.prop("chairYellow", 2.2, 0, -1.35, 1, 0.5); p.prop("chairBlue", 3.75, 0, -1.2, 1, -0.6);
    const rack = p.prop("bookRack", 2.5, 0, -2.3); p.tap(rack, () => { sound.puff(); p.floatUp("★", V(2.5, 0.9, -2.0), 0.4); }); p.prop("plant", 4.05, 0, -2.05, 0.95); p.prop("plant", -4.1, 0, -2.0, 0.9); p.prop("rug", 0.9, 0.01, 0.35, 1.15);
    p.prop("sofaWait", -2.75, 0, -1.7, 1.12, 0.12); p.prop("chairPink", -1.55, 0, -1.55, 1.1, 0.12);
    const ema = p.girl("ema", { x: -2.7, y: 0.60, z: -1.52, turn: 0.22, onTap: smile }).snap({ sit: 1, laugh: 0 }), frida = p.girl("frida", { lo: true, x: -1.52, y: 0.505, z: -1.45, turn: 0.18, onTap: smile }).snap({ sit: 1, dangle: 1, laugh: 0 });
    const bear = hug(frida, new Bear(p)); frida.snap(); ema.arms("lap"); ema.snap(); ema.arm.L = touch(p, ema, "L", (v) => frida.b.chest.localToWorld(v.set(-0.17, 0.12, -0.07))); ema.look = by(p, frida);
    p.jewels(tank, 2, { points: [[-0.5, 1.3, 0.25], [0.6, 1.4, 0.25], [0.1, 0.95, 0.25]], size: 0.2 });
    // Uku builds: one block after another, the last one on tiptoe
    const X = 0.42, Z = 0.55, N = ["cubePink", "cubeYellow", "cubeBlue", "cubeGreen", "cubeLilac"], uku = p.girl("uku", { x: X + 0.62, z: Z - 0.05, turn: -0.75 }).snap({ laugh: 0 }).arms("rest"), v = V(0, 0, 0); let fall = -9;
    const START = [[X, Z], [1.75, 0.95], [1.65, 0.25], [2.05, 0.6], [1.45, 1.35]], C = N.map((n, i) => p.prop(n, START[i][0], 0, START[i][1], 1, 0.3 * i));
    p.tick((t) => C.forEach((c, i) => {
      const t0 = 1.2 + (i - 1) * 2.0, y = i * 0.25, k = i ? clamp((t - t0) / 1.5) : 1, a = START[i];
      if (k < 1) { // floor -> in front of him -> onto the tower
        const m = smooth(0, 0.42, k), n = smooth(0.5, 1, k); v.set(uku.at.x - 0.24, 0.45, uku.at.z + 0.22);
        c.position.set(lerp(lerp(a[0], v.x, m), X, n), lerp(lerp(0, max(0.4, y * 0.6), m), y, n) + 0.12 * sin(n * PI), lerp(lerp(a[1], v.z, m), Z, n)); c.rotation.y = lerp(0.3 * i, 0.06 * sin(i * 2.2), k);
      } else { const wob = t > 9.5 ? 0.014 * sin(t * 3) * i * i * 0.35 : 0; c.position.set(X + wob + 0.02 * sin(i * 2.2), y, Z); c.rotation.set(0, 0.10 * sin(i * 2.2), -wob * 1.2); }
      const f = t - fall; if (f < 2.6) { const e = clamp(f / 0.55), r = smooth(1.6, 2.5, f), w = e * (1 - r), A = i * 2.2 + 0.4; c.position.x += w * i * 0.24 * cos(A); c.position.z += w * i * 0.17 * abs(sin(A)); c.position.y = lerp(c.position.y * (1 - e * e), y, r) + (e < 1 ? 0 : 0.5 * sin(r * PI)); c.rotation.z += w * (i % 2 ? 1 : -1) * PI / 2 * (i > 1 ? 1 : 0); if (i > 1 && w > 0.5) c.position.y += 0.02; }
    }));
    for (const c of C) p.tap(c, () => { if (p.t - fall > 2.7 && p.t > 9) { fall = p.t; sound.knock(); uku.set({ wow: 1, laugh: 0 }); p.at(p.t + 1.6, () => uku.set({ wow: 0, laugh: 1 })); } else sound.pop(); });
    for (let i = 1; i < 5; i++) { const t0 = 1.2 + (i - 1) * 2.0; p.at(t0 - 0.1, () => { uku.set({ down: 0.6 }).arms("side", "hold"); }).at(t0 + 0.7, () => { uku.set({ down: 0, tiptoe: i > 2 ? 1 : 0 }).arms(i < 3 ? "hold" : "high", i < 3 ? "reach" : "high"); }).at(t0 + 1.55, () => uku.set({ tiptoe: 0 }).arms("rest")); }
    p.at(9.0, () => { uku.arms("up").set({ laugh: 1 }); uku.hop(0.3); p.glitter(V(X, 1.5, Z), 34, 1.5); frida.set({ laugh: 0.6 }); frida.look = by(p, uku); ema.look = by(p, uku); bear.set({ wave: 1 }); }).at(11, () => { uku.arms("clap"); bear.set({ wave: 0 }); });
    return p.cam([-1.0, 1.75, 5.0, -0.95, 1.15, -0.9], [-0.35, 1.85, 6.5, -0.45, 1.3, -0.8], 8, 34);
  },

  // ------------------------------------------------------------------ 3
  hello() {
    const { p } = clinic("room", { cart: true });
    const ema = p.girl("ema", { x: -1.75, z: -0.35, turn: 0.45 }).snap({ laugh: 0 }).arms("rest"), frida = p.girl("frida", { lo: true, x: -0.75, z: 0.25, turn: 0.32 }).snap(), uku = p.girl("uku", { x: -2.45, z: 0.45, turn: 0.55 }).snap({ laugh: 0 }).arms("rest"); giveBag(ema);
    const bear = hug(frida, new Bear(p)); frida.snap(); ema.arm.L = touch(p, ema, "L", (v) => frida.b.chest.localToWorld(v.set(-0.13, 0.14, -0.09)));
    const liis = doctor(p, {}).snap({ laugh: 0.5 }).arms("rest"); walk(p, liis, [2.5, -0.55], [0.55, 0.1], 0.2, 2.0, { after: -0.42 });
    [ema, frida, uku].forEach((d) => { d.look = by(p, liis); }); liis.look = by(p, frida); bear.look = by(p, liis);
    lean(liis, (t) => 0.24 * smooth(2.4, 3.4, t) * (1 - smooth(6.2, 7, t)));
    p.at(1.6, () => liis.arms("rest", "wave")).at(2.0, () => { liis.arms("rest", "wave"); liis.set({ talk: 0.8, laugh: 0 }); }).at(3.6, () => { frida.set({ laugh: 0.7 }); frida.set({ nod: 0.5 }); uku.arms("wave", "rest").set({ laugh: 1 }); }).at(5.4, () => liis.set({ talk: 0, laugh: 0.7 }));
    // the interesting listening tube
    const S = V(0, 0, 0), at = (v) => liis.b.chest.localToWorld(v.set(0.03, -0.12, 0.17)); p.jewels(liis.b.chest, 2, { points: [[0.03, -0.14, 0.19], [0.06, 0.08, 0.17], [-0.06, 0.08, 0.17]], size: 0.2 });
    const show = touch(p, liis, "R", (v) => { at(v); v.x -= 0.05; v.y -= 0.03; });
    p.at(7, () => { liis.arm.R = show; frida.set({ wow: 0.8, laugh: 0 }); uku.set({ wow: 0.7, laugh: 0 }).arms("point", "rest"); frida.set({ nod: 0 }); p.glitter(at(S), 26, 0.9); }).at(9.2, () => { frida.set({ wow: 0, laugh: 0.8 }); uku.set({ wow: 0, laugh: 0.8 }); bear.set({ wave: 1 }); }).at(11.5, () => { liis.arms("rest", "wave"); });
    p.spot(liis.b.chest, 0.03, -0.12, 0.15, 0.10, () => { sound.drum(); p.hearts(at(S).clone(), "❤️", 4); });
    return p.cam([0.3, 1.8, 6.3, -0.2, 1.35, -0.4], [-0.2, 1.75, 5.2, -0.5, 1.3, -0.2], 7, 34);
  },

  // ------------------------------------------------------------------ 4
  measure() {
    const { p, chart } = clinic("room", { cart: false }), SX = -3.75, SZ = 0.05, TOP = 1.482;
    const bar = p.prop("measureBar", -3.2, 1.92, -2.53, 1), old = p.prop("markOld", -2.78, 1.367, -2.535, 1), neu = p.prop("markNew", -2.78, TOP, -2.53, 1);
    p.tick((t) => { bar.position.y = lerp(1.90, TOP, smooth(1.2, 2.6, t)) + 0.02 * exp(-max(0, t - 2.6) * 5) * abs(sin(max(0, t - 2.6) * 12)) + 0.42 * smooth(4.6, 5.3, t); const k = smooth(3.0, 3.4, t); neu.scale.setScalar(max(0.001, k * (1 + 0.5 * sin(k * PI)))); });
    p.tap(bar, () => { sound.chime(); p.glitter(bar.position.clone().add(V(0, 0.1, 0.3)), 16); }); p.tap(neu, () => { sound.pop(); p.glitter(neu.position.clone().add(V(0, 0, 0.2)), 14); });
    // grown a whole hand's width: a little ruler of light between the two flags
    const gap = p.puff(-2.70, (TOP + 1.367) / 2, -2.42, 0.3, "#ffd447", 0, true); p.tick((t) => { gap.material.opacity = 0.7 * smooth(3.4, 4, t) * (0.7 + 0.3 * sin(t * 4)); });
    const S = p.prop("scalesDoc", SX, 0, SZ), needle = prop("scalesPointer"); needle.position.set(0.46, 1.16, 0.022); S.add(needle); let bump = -9, step = 99;
    p.tap(S, () => { bump = p.t; sound.tick(); }); p.tick((t) => { const k = t > step ? 1 - exp(-(t - step) * 2.2) * cos((t - step) * 7) : 0, b = t - bump; needle.rotation.z = 2.05 - 1.75 * k + (b < 3 ? 0.9 * sin(b * 8) * exp(-b * 2) : 0) + 0.015 * sin(t * 5); });
    const frida = p.girl("frida", { x: -3.24, z: -2.14, crown: false }).snap({ laugh: 0 }).arms("rest"), W0 = 5.4, W1 = 7.2;
    p.tick((t) => { const k = clamp((t - W0) / (W1 - W0)), s = smooth(W1, W1 + 0.45, t); frida.at.set(lerp(-3.24, SX - 0.02, k), 0.092 * s + 0.12 * sin(s * PI), lerp(lerp(-2.14, SZ - 0.62, k), SZ, s)); frida.want.walk = k > 0 && k < 1 ? 1 : 0; });
    step = W1 + 0.45;
    const liis = doctor(p, { x: -2.18, z: -1.62, turn: -1.05 }).snap({ laugh: 0 }).arms("rest"); liis.look = by(p, frida); frida.look = null;
    liis.arm.R = touch(p, liis, "R", (v) => bar.localToWorld(v.set(0.20, 0.05, 0.16))); liis.snap();
    p.tick((t) => { const k = smooth(6.0, 7.2, t); liis.group.rotation.y = lerp(-1.05, -0.45, k); liis.at.set(lerp(-2.18, -2.02, k), 0, lerp(-1.62, -1.0, k)); liis.want.walk = k > 0.02 && k < 0.98 ? 1 : 0; });
    const ema = p.girl("ema", { x: -0.75, z: -0.55, turn: -0.5 }).snap({ laugh: 0 }).arms("rest"), uku = p.girl("uku", { x: -1.75, z: 0.45, turn: -0.7 }).snap({ laugh: 0 }).arms("rest"); ema.look = uku.look = by(p, frida);
    const c = prop("crownFrida"); ema.hold("R", c, { size: 0.72, at: [0, -0.02, 0.10] }); ema.arm.R = "hold"; ema.arm.L = () => [0.10, 0.84, 0.27]; ema.snap(); p.jewels(c, 2); p.tap(c, () => { sound.chime(); p.glitter(c.getWorldPosition(V(0, 0, 0)), 16); });
    p.at(3.2, () => { sound; frida.set({ laugh: 1 }); p.glitter(V(-2.75, TOP, -2.2), 30, 1.1); liis.set({ talk: 0.8, laugh: 0 }); frida.look = V(-2.6, 1.5, -1.2); }).at(4.5, () => { liis.arm.R = "wandUp"; uku.arms("up").set({ laugh: 1 }); uku.hop(0.3); ema.set({ laugh: 1 }); frida.arms("up"); }).at(5.3, () => { frida.arms("rest"); frida.look = null; liis.arms("rest"); uku.arms("rest"); })
      .at(6.2, () => liis.set({ talk: 0, laugh: 0.6 })).at(W1 + 0.5, () => { frida.arms("dress"); frida.set({ laugh: 0.6 }); frida.look = V(-3.2, 1.0, 1.0); p.glitter(V(-3.25, 1.3, 0.2), 14, 0.8); liis.arms("rest", "point"); }).at(10.2, () => { frida.look = null; frida.set({ laugh: 1 }).arms("clap"); uku.set({ jump: 0.7 }).arms("up"); }).at(13, () => uku.set({ jump: 0 }).arms("clap"));
    return p.tour([[0, -2.45, 1.75, 1.3, -2.75, 1.38, -2.2], [3.4, -2.35, 1.72, 0.7, -2.75, 1.38, -2.2], [5.0, -2.35, 1.72, 1.0, -2.7, 1.35, -2.0], [7.6, -2.2, 1.75, 4.9, -2.3, 1.22, -0.3]], 34);
  },

  // ------------------------------------------------------------------ 5
  heart() {
    const o = exam({ step: false }), { p, frida, liis } = o; hideSteth(liis); lean(liis, () => 0.12);
    const bear = new Bear(p, { x: -0.42, y: 0.672, z: -1.22, turn: 0.35 }); bear.look = by(p, frida);
    const piece = prop("stethPiece"); let swap = false;
    const hand = tool(p, liis, "R", piece, { grip: [0.02, -0.01, -0.03], size: 1.15 }, (t, pos, dir, up) => { if (swap) up.y = -1; const k = smooth(0.5, 1.6, t), v = chestAt(frida, V(0, 0, 0)); liis.b.chest.localToWorld(pos.set(-0.08, 0.02, 0.30)); pos.lerp(v, k); forward(frida.b.chest, dir).negate(); });
    liis.arm.R = hand; stethoscope(p, piece, () => (swap ? frida : liis));
    const ema = p.girl("ema", { x: -1.38, z: -0.66, turn: 0.6 }).snap({ laugh: 0 }).arms("rest"); giveBag(ema, "L"); ema.look = by(p, frida);
    bigHeart(p, -0.42, 1.78, -1.15, 0.16, 1.8);
    p.at(2.0, () => { liis.set({ nod: 0.4 }); }).at(4.2, () => { liis.set({ nod: 0, talk: 0.8, laugh: 0 }); }).at(5.8, () => { swap = true; liis.set({ talk: 0, laugh: 0.7 }); p.glitter(frida.headPos().add(V(0, 0, 0.2)), 26, 0.9); frida.look = V(0.3, 1.2, 2.5); frida.set({ wow: 0.9, laugh: 0, dangle: 0 }).arms("rest", () => [0.268, 1.045, 0.075]); })
      .at(8.2, () => { frida.set({ wow: 0, laugh: 1, dangle: 1 }); p.hearts(frida.headPos(), "❤️", 5); bear.set({ up: 1 }); ema.set({ laugh: 0.9 }); }).at(10.5, () => { bear.set({ up: 0 }); frida.look = by(p, bear); });
    p.tap(piece, () => { sound.drum(); setTimeout(sound.drum, 260); p.hearts(piece.position.clone(), "❤️", 4); });
    return p.cam([0.0, 1.75, 4.2, -0.1, 1.28, -1.0], [0.12, 1.6, 3.0, -0.05, 1.3, -1.05], 7, 34);
  },

  // ------------------------------------------------------------------ 6
  throat() {
    const o = exam(), { p, frida, liis } = o; lean(liis, () => 0.10);
    const lamp = prop("otoscope"), glow = p.puff(0, 0, 0.13, 0.2, "#fff2a8", 0.5, true); lamp.add(glow); glow.position.set(0, 0.105, 0.10);
    const e = V(0, 0, 0), m = V(0, 0, 0), d1 = V(0, 0, 0), d2 = V(0, 0, 0);
    liis.arm.R = tool(p, liis, "R", lamp, { tip: [0, 0.105, 0.085], grip: [0, -0.01, 0], size: 1.3 }, (t, pos, dir) => {
      const k0 = smooth(0.6, 1.5, t) * (1 - smooth(10, 11, t)), k = smooth(4.2, 5.4, t) * (1 - smooth(10, 11, t)), h = frida.b.head; h.localToWorld(e.set(0.236 - 0.004 * sin(t * 2), 0.155, 0.01)); h.localToWorld(m.set(0.13, 0.03, 0.36)); d1.set(-1, 0, 0.05).transformDirection(h.matrixWorld); d2.set(-0.45, 0.22, -1).transformDirection(h.matrixWorld);
      liis.b.chest.localToWorld(pos.set(-0.12, 0.05, 0.34)); pos.lerp(e, k0); pos.lerp(m, k); pos.z += 0.18 * sin(k * PI); dir.copy(d1).lerp(d2, k); });
    glow.material.opacity = 0.45; let sing = 0; p.tick((t) => { glow.scale.setScalar(0.17 + 0.05 * sin(t * 5)); });
    p.tap(lamp, () => { sound.tick(); p.glitter(lamp.position.clone().add(V(0, 0.1, 0.1)), 20, 1); });
    frida.look = V(0.1, 1.35, 3); const wide = (R, d, t) => { if (sing > 0.02) { d.b.mSmile.scale.setScalar(0.001); d.b.mO.scale.setScalar(0.001); d.b.mOpen.scale.set(0.95 + 0.04 * sin(t * 20), 0.2 + 1.08 * sing + 0.05 * sin(t * 17), 1); R("head", -0.10 * sing); } }; frida.extra = wide;
    const uku = p.girl("uku", { x: -1.02, z: -0.15, turn: 0.35 }).snap({ laugh: 0 }).arms("rest"), bear = new Bear(p, { x: -0.42, y: 0.672, z: -1.22, turn: 0.35 }), ema = p.girl("ema", { x: -1.95, z: -0.75, turn: 0.7 }).snap({ laugh: 0 }).arms("rest"); giveBag(ema, "L");
    uku.look = bear.look = ema.look = by(p, frida); uku.extra = (R, d, t) => { if (t > 7) { const k = smooth(7, 7.4, t) * (1 - smooth(10.4, 10.8, t)); if (k > 0.02) { d.b.mSmile.scale.setScalar(0.001); d.b.mOpen.scale.set(0.95, 0.2 + 1.0 * k + 0.05 * sin(t * 18), 1); R("head", -0.12 * k); } } };
    p.tick((t) => { sing = smooth(5.6, 6.0, t) * (1 - smooth(9.4, 9.9, t)); });
    p.at(0.8, () => frida.set({ dangle: 0 })).at(2.2, () => { frida.set({ laugh: 0.6 }); }).at(4.3, () => { liis.set({ talk: 0.9, laugh: 0 }); frida.set({ laugh: 0 }); }).at(5.8, () => liis.set({ talk: 0, laugh: 0 })).at(7, () => { bear.set({ open: 1 }); uku.arms("up"); uku.look = null; }).at(10, () => { bear.set({ open: 0, up: 1 }); frida.set({ laugh: 1, dangle: 1 }); frida.look = by(p, uku); uku.look = by(p, frida); uku.set({ laugh: 1 }); }).at(11.5, () => { bear.set({ up: 0 }); liis.set({ laugh: 0.8 }); });
    let n = 0; p.tick((t) => { if (sing > 0.9 && t > n) { n = t + 0.7; p.floatUp("A", frida.headPos().add(V(-0.28, 0.15, 0.2)), 0.28); } });
    return p.tour([[0, 0.55, 1.65, 2.7, 0.35, 1.38, -1.0], [3.6, 0.55, 1.6, 1.9, 0.35, 1.36, -1.0], [6.2, 0.12, 1.62, 2.15, 0.0, 1.32, -1.0], [9.2, 0.08, 1.62, 2.2, -0.02, 1.31, -1.0], [11.5, -0.2, 1.7, 3.6, -0.3, 1.22, -0.9]], 34);
  },

  // ------------------------------------------------------------------ 7
  knee() {
    const o = exam({ stool: false, liis: { x: 1.02, y: 0.60, z: -0.72, turn: -1.05 } }), { p, frida, liis } = o; p.prop("stoolDoc", 0.99, 0, -0.76); liis.snap({ sit: 1 }); lean(liis, () => 0.30);
    const ham = prop("hammerKnee"), knee = V(0, 0, 0), PER = 3.0, T0 = 1.9, hitAt = (t) => (t < T0 ? -9 : (t - T0) % PER); let extraHit = -9;
    const K = (t) => { let k = 0; for (const h of [hitAt(t), t - extraHit]) if (h >= 0 && h < 1.3) k = max(k, smooth(0, 0.14, h) * (1 - smooth(0.32, 1.1, h))); return k; };
    // swings back and taps softly just below the knee; the leg jumps up after it
    liis.arm.R = tool(p, liis, "R", ham, { tip: [0, 0.165, 0.085], grip: [0, -0.02, 0], size: 1.15 }, (t, pos, dir, up) => {
      const h = hitAt(t), near = t < T0 ? smooth(T0 - 0.28, T0, t) : max(1 - smooth(0.05, 0.4, h), smooth(PER - 0.28, PER, h));
      frida.b.legL.localToWorld(knee.set(0.0, -0.245, 0.085)); pos.copy(knee).add(V(0.10, 0.16, 0.20).multiplyScalar(1 - near)); dir.set(-0.30, -0.35 - 0.5 * (1 - near) * 0, -1).normalize(); up.set(-0.9, 0.55, 0.0); });
    frida.extra = (R, d, t) => { const k = K(t); R("shinL", -1.12 * k); R("legL", -0.16 * k); for (const n of ["skB0", "skB1"]) if (d.b[n]) { d.b[n].rotateX(-0.35 * k); } };
    frida.look = V(0.3, 0.5, 1.2); frida.set({ dangle: 0 }).snap();
    const ema = p.girl("ema", { x: -1.72, z: -0.62, turn: 0.8 }).snap({ laugh: 0 }).arms("lap"), uku = p.girl("uku", { x: -1.05, z: -0.25, turn: 0.45 }).snap({ laugh: 0 }).arms("rest"), bear = new Bear(p, { x: -0.42, y: 0.672, z: -1.22, turn: 0.35 });
    ema.look = uku.look = by(p, frida); liis.look = knee; bear.look = by(p, frida);
    let last = -1; p.tick((t) => { const n = t < T0 ? -1 : Math.floor((t - T0) / PER); if (n !== last) { last = n; p.glitter(knee.clone().add(V(0, 0.05, 0.1)), 12, 0.8); frida.set({ laugh: 1, wow: 0 }); } });
    p.at(T0 + 0.1, () => frida.set({ wow: 0.9, laugh: 0 })).at(T0 + 0.9, () => { frida.set({ wow: 0, laugh: 1 }); frida.look = by(p, liis); liis.look = by(p, frida); liis.set({ laugh: 0.9 }); ema.set({ laugh: 1 }); }).at(5.4, () => { uku.set({ laugh: 1 }).arms("up"); uku.hop(0.25); frida.arms("clap"); bear.set({ kick: 1 }); }).at(8.5, () => { uku.arms("rest"); frida.arms(() => [0.2, 0.62, 0.16]); }).at(11, () => { uku.look = null; uku.set({ jump: 0.5 }); });
    p.spot(frida.b.shinL, 0, 0.0, 0.04, 0.12, () => { extraHit = p.t; sound.hop(); p.glitter(knee.clone(), 14, 0.9); }); p.tap(ham, () => { sound.squeak(); extraHit = p.t; });
    return p.cam([0.55, 1.35, 2.3, 0.35, 1.02, -1.0], [0.0, 1.6, 3.7, -0.12, 1.12, -0.9], 7, 34);
  },

  // ------------------------------------------------------------------ 8
  teddy() {
    const o = clinic(), { p } = o, bear = new Bear(p, { x: 0.15, y: 0.672, z: -1.16, turn: 0.08, size: 1.45 });
    const frida = p.girl("frida", { lo: true, x: -0.72, z: -0.72, turn: 0.45 }).snap({ talk: 0.7, laugh: 0 }), liis = doctor(p, { x: 0.93, z: -0.92, turn: -1.12 }).snap({ laugh: 0 }).arms("rest"); hideSteth(liis); lean(liis, () => 0.16);
    frida.arm.L = touch(p, frida, "L", (v) => bear.group.localToWorld(v.set(-0.16, 0.14, 0.09))); frida.arm.R = "rest"; frida.look = by(p, liis); liis.look = by(p, frida); bear.look = by(p, liis);
    const piece = prop("stethPiece"), v = V(0, 0, 0); let swap = false;
    liis.arm.R = tool(p, liis, "R", piece, { grip: [0.02, -0.01, -0.03], size: 1.15 }, (t, pos, dir) => { const k = smooth(2.2, 3.3, t); liis.b.chest.localToWorld(pos.set(-0.08, 0.04, 0.30)); bear.b.body.localToWorld(v.set(0.012, 0.125, 0.112)); pos.lerp(v, k); pos.y += 0.1 * sin(k * PI); forward(bear.b.body, dir).negate(); dir.x -= 0.3; });
    stethoscope(p, piece, () => liis, { sag: 0.12 }); bigHeart(p, 0.12, 1.82, -1.15, 0.15, 3.6);
    const ema = p.girl("ema", { x: -1.9, z: -0.85, turn: 0.7 }).snap({ laugh: 0 }).arms("rest"); giveBag(ema, "L"); ema.look = by(p, bear);
    p.at(2.0, () => { frida.set({ talk: 0, laugh: 0 }); frida.look = liis.look = by(p, bear); liis.set({ nod: 0 }); bear.look = null; }).at(4.0, () => { liis.set({ nod: 0.5 }); frida.set({ wow: 0.5 }); }).at(6.5, () => { liis.set({ nod: 0, talk: 0.9, laugh: 0 }); liis.look = by(p, frida); frida.look = by(p, liis); frida.set({ wow: 0 }); }).at(8, () => { liis.set({ talk: 0, laugh: 0.8 }); bear.set({ up: 1, kick: 1 }); bear.hopT = p.t; frida.set({ laugh: 1 }); frida.arms("clap"); p.glitter(bear.at(0.5), 40, 1.6); ema.set({ laugh: 1 }); }).at(11, () => bear.set({ up: 0, wave: 1, kick: 0 }));
    p.tap(piece, () => { sound.drum(); p.hearts(bear.at(0.4), "❤️", 4); });
    return p.cam([-0.15, 1.7, 3.7, -0.05, 1.22, -1.0], [0.12, 1.5, 2.3, 0.12, 1.24, -1.05], 7, 34);
  },

  // ------------------------------------------------------------------ 9
  shot() {
    const o = exam(), { p, frida, liis } = o; const { ema, bear } = beside(o);
    frida.look = by(p, bear); bear.look = by(p, frida); frida.set({ laugh: 0, dangle: 0, down: 0.15 }).snap();
    const s = new THREE.Group(), inner = prop("syringeToy"); inner.rotation.x = -PI / 2; s.add(inner); const arm = V(0, 0, 0), T = 4.6, tray = V(1.62, 0.745, -0.92);
    // a tiny prick: there and back in less than a second
    liis.arm.R = tool(p, liis, "R", s, { tip: [0, 0, 0.0], grip: [0, 0.0, -0.09], size: 0.95 }, (t, pos, dir) => {
      const near = smooth(1.6, 3.2, t) * (1 - smooth(T + 0.55, T + 1.5, t)), in_ = smooth(T - 0.22, T, t) * (1 - smooth(T + 0.28, T + 0.5, t)); frida.b.armL.localToWorld(arm.set(0.643 * 0.133 + 0.03, -0.765 * 0.133 + 0.022, 0.022)); liis.b.chest.localToWorld(pos.set(-0.10, -0.02, 0.30));
      arm.add(V(0.16, 0.05, 0.10).multiplyScalar(1 - in_)); pos.lerp(arm, near); dir.set(-0.85, -0.35, -0.45); });
    const rest = liis.arm.R; frida.arm.L = () => [0.27, 0.70, 0.10]; frida.snap();
    p.tick((t) => { if (t > T + 1.6 && liis.arm.R === rest) { liis.arm.R = "wave"; s.position.copy(tray); s.visible = false; const q = p.prop("syringeToy", 1.68, 0.745, -0.92, 0.95); q.rotation.set(PI / 2, 0, 0.7); p.tap(q, () => { sound.squeak(); p.glitter(q.position, 12, 0.7); }); } });
    p.at(0.5, () => liis.set({ talk: 0.7, laugh: 0 })).at(2.6, () => { liis.set({ talk: 0, laugh: 0 }); ema.set({ talk: 0.6 }); bear.set({ wave: 1 }); }).at(4, () => ema.set({ talk: 0 })).at(T, () => { frida.set({ wow: 0.7, laugh: 0 }); }).at(T + 0.6, () => { p.glitter(arm.clone(), 24, 0.9); }).at(T + 1.0, () => { frida.set({ wow: 0, laugh: 1, dangle: 1, down: 0 }); frida.look = null; bear.set({ wave: 0, up: 1 }); ema.set({ laugh: 1 }); liis.set({ laugh: 0.9 }); p.hearts(frida.headPos(), "❤️", 5); }).at(T + 3, () => { frida.look = by(p, ema); }).at(T + 5, () => { bear.set({ up: 0, wave: 1 }); frida.look = by(p, liis); liis.arms("clap"); });
    return p.cam([0.35, 1.75, 3.6, 0.1, 1.28, -1.0], [0.0, 1.62, 2.75, -0.02, 1.27, -1.0], 5, 34);
  },

  // ------------------------------------------------------------------ 10
  plaster() {
    const o = exam(), { p, frida, liis } = o; const { ema, bear } = beside(o, false); lean(liis, (t) => 0.1 * (1 - smooth(4, 5, t)));
    const pl = plasterOn(p, frida), fly = prop("plasterStar"), P = V(0, 0, 0), T = 2.9; pl.visible = false; frida.arm.L = () => [0.29, 0.72, 0.12]; frida.snap();
    const G = new THREE.Group(); fly.position.z = -0.047; G.add(fly);
    liis.arms(tool(p, liis, "L", G, { grip: [0.0, 0.0, -0.03], size: 0.92, back: 0.07 }, (t, pos, dir) => { const k = smooth(1.2, T, t); pl.localToWorld(P.set(0, 0, 0.052)); liis.b.chest.localToWorld(pos.set(0.0, 0.03, 0.34)); pos.lerp(P, k); dir.set(lerp(-0.3, 0.35, k), 0.1, 1).normalize(); }), tool(p, liis, "R", new THREE.Group(), { grip: [0, 0, 0] }, (t, pos, dir) => { pos.copy(G.position).add(V(-0.01, 0.03, -0.06)); dir.set(0, 0, 1); }));
    frida.look = pl; ema.look = bear.look = by(p, frida);
    p.at(T, () => { pl.visible = true; G.visible = false; p.glitter(P.clone(), 40, 1.3); sound; }).at(T + 0.5, () => { liis.arms("rest", "wave"); frida.arm.L = () => [0.345, 0.92, 0.17]; frida.set({ wow: 0.8, laugh: 0 }); }).at(T + 1.3, () => { liis.set({ talk: 0.9, laugh: 0 }); }).at(T + 2.3, () => { frida.set({ wow: 0, laugh: 1 }); bear.set({ up: 1 }); ema.arms("clap"); ema.set({ laugh: 0.9 }); }).at(T + 4, () => { liis.set({ talk: 0, laugh: 0.8 }); frida.look = by(p, liis); liis.arms("clap"); p.hearts(frida.headPos(), "❤️", 4); }).at(T + 7, () => { frida.look = pl; bear.set({ up: 0, wave: 1 }); liis.arms("rest"); });
    let s = -9; p.tap(G, () => { s = p.t; sound.chime(); });
    return p.tour([[0, 0.55, 1.6, 2.4, 0.45, 1.2, -1.0], [3.2, 0.62, 1.5, 1.35, 0.42, 1.18, -1.0], [5.2, 0.62, 1.5, 1.4, 0.42, 1.18, -1.0], [7.6, 0.2, 1.62, 2.7, 0.08, 1.28, -1.0]], 34);
  },

  // ------------------------------------------------------------------ 11
  sticker() {
    const { p } = clinic("room", { cart: false });
    const liis = doctor(p, { x: 1.35, z: -0.05, turn: -0.55 }).snap({ laugh: 0.6 }).arms("rest"), frida = p.girl("frida", { lo: true, x: -0.75, z: 0.15, turn: 0.35 }).snap({ laugh: 0.6 }), uku = p.girl("uku", { x: 0.32, z: 0.55, turn: 0.2 }).snap({ laugh: 0.7 }).arms("rest"), ema = p.girl("ema", { x: -1.9, z: -0.45, turn: 0.45 }).snap({ laugh: 0 }).arms("rest"); giveBag(ema);
    plasterOn(p, frida); const bear = hug(frida, new Bear(p)); frida.arm.L = "rest"; frida.snap();
    const sheet = liis.hold("R", prop("stickerSheet"), { up: [0, 1, 0.0], front: [-0.15, 0.1, 1], at: [0, -0.02, 0.03], size: 1.1 }); liis.arm.R = () => [0.20, 0.96, 0.27]; liis.snap(); p.tap(sheet.obj, () => { sound.chime(); p.glitter(sheet.obj.getWorldPosition(V(0, 0, 0)).add(V(0, 0.15, 0.1)), 20); });
    liis.look = by(p, uku); ema.look = by(p, uku); uku.look = frida.look = sheet.obj;
    // from the sheet to the right place, on a small arc
    const fly = (n, from, t0, t1, to, s, done) => { const o = p.prop(n, 0, -9, 0, s), a = V(0, 0, 0), b = V(0, 0, 0); let ok = false; p.after = ((old) => (t, dt) => { old?.(t, dt); if (ok || t < t0) return; const k = smooth(t0, t1, t); sheet.obj.localToWorld(a.set(...from)); to(b); o.position.lerpVectors(a, b, k); o.position.y += 0.18 * sin(k * PI); o.position.z += 0.12 * sin(k * PI); o.scale.setScalar(s * (1 + 0.5 * sin(k * PI))); o.rotation.z = k * PI * 2; if (t % 0.1 < 0.035) p.glitter(o.position.clone(), 1, 0.3); if (k >= 1) { ok = true; o.visible = false; done(); } })(p.after); };
    const F = [-0.105, -0.005, 0.145], fs = stickerOn(p, frida, "stickerHeart", "chest", F, 0.85, 0.15), us = forehead(p, uku); fs.visible = us.visible = false; bear.group.position.x = 0.03;
    const UH = V(0, 0, 0), hand = (v) => uku.b.handL.localToWorld(v.set(0.02, -0.07, 0.05));
    fly("stickerHeart", [0.05, 0.215, 0.02], 1.4, 2.6, (b) => frida.b.chest.localToWorld(b.set(...F)), 0.85, () => { fs.visible = true; frida.look = null; frida.set({ laugh: 1 }); p.glitter(frida.b.chest.localToWorld(V(...F)), 24, 1); });
    p.at(3.0, () => { uku.arm.L = "wand"; uku.set({ wow: 0.6 }); });
    fly("stickerStar", [-0.05, 0.215, 0.02], 3.4, 4.4, hand, 1.0, () => { p.at(p.t, () => {}); inHand.visible = true; });
    const inHand = p.prop("stickerStar", 0, 0, 0, 1.0); inHand.visible = false; const home = (v) => uku.b.head.localToWorld(v.set(...UKU_BROW));
    const slap = touch(p, uku, "L", (v) => { home(v); v.y -= 0.03; v.z += 0.05; v.x += 0.05; });
    p.after = ((old) => (t, dt) => { old?.(t, dt); if (!inHand.visible) return; hand(UH); inHand.position.copy(UH).add(V(0, 0.02, 0.03)); inHand.rotation.y = 0.2; })(p.after);
    p.at(5.2, () => { uku.arm.L = slap; uku.set({ wow: 0, laugh: 1 }); }).at(5.8, () => { inHand.visible = false; us.visible = true; p.glitter(home(V(0, 0, 0)), 46, 1.7); }).at(6.6, () => { uku.look = null; uku.arms("up"); uku.hop(0.35); p.confetti(V(0.3, 1.5, 0.7), 50, 3); frida.look = by(p, uku); ema.set({ laugh: 1 }); liis.set({ laugh: 1 }); ema.arms("hip", "rest"); });
    p.at(9, () => { uku.arms("hip"); bear.set({ wave: 1 }); }).at(11, () => uku.arms("up").set({ jump: 0.6 })); p.tick((t) => { if (us.visible) us.scale.setScalar(1.75 * (1 + 0.5 * exp(-max(0, t - 5.8) * 4))); });
    return p.tour([[0, -0.1, 1.75, 5.6, -0.15, 1.28, -0.2], [3.2, 0.1, 1.7, 5.0, 0.0, 1.25, -0.1], [6.0, 0.3, 1.45, 3.3, 0.22, 1.12, 0.2], [9.5, 0.0, 1.7, 5.4, -0.15, 1.22, 0]], 34);
  },

  // ------------------------------------------------------------------ 12
  playground() {
    const p = new Page("gold").meadow({ seed: 35, clear: 11, castle: [9.5, 0, -22, 1.0, -0.3], flowers: 70 }); p.shadowBox(8, 0, -0.8);
    const W = p.prop("swingFrame", -3.35, 0, -2.5, 1.0, 0.25), seats = [-0.6, 0.6].map((x, i) => { const g = prop("swingSeat"); g.position.set(x, 2.12, 0); W.add(g); g.kick = -9; p.tap(g, () => { g.kick = p.t; sound.whee(); }); p.tick((t) => { const k = t - g.kick; g.rotation.x = (i ? 0.14 : 0.42) * sin(t * 2.0 + i) + (k < 5 ? 0.5 * sin(k * 2.0) * exp(-k * 0.6) : 0); }); return g; });
    const bear = new Bear(p, { y: -1.55, z: -0.03, size: 1.0, parent: seats[0] }).snap({ up: 1 });
    p.prop("climbFrame", -0.35, 0, -4.4, 1.15); const pit = p.prop("sandpit", 3.55, 0, 0.75, 0.95, 0.3); p.tap(pit, () => { sound.puff(); p.glitter(V(3.5, 0.6, 0.8), 18, 1.1, "#ffd98a"); });
    const duck = p.prop("springDuck", -4.45, 0, 0.25, 0.95, 0.75); let rock = -9; p.tap(duck, () => { rock = p.t; sound.quack(); }); p.tick((t) => { const k = t - rock; duck.rotation.x = 0.04 * sin(t * 2) + (k < 3 ? 0.35 * sin(k * 8) * exp(-k * 1.2) : 0); });
    // Uku: up the ladder, down, round and up again
    const S = p.prop("slidePlay", 1.55, 0, -2.5, 1.12, -0.32), uku = p.girl("uku", { onTap: (d) => { sound.giggle(d.voice); p.hearts(d.headPos()); return false; } }).snap({ laugh: 1 }); S.add(uku.group); uku.group.scale.setScalar(0.78 / 1.12); forehead(p, uku);
    p.tap(S, () => { sound.whee(); p.glitter(V(1.6, 2.6, -2), 16); });
    const C = new THREE.CatmullRomCurve3(SLIDE_PLAY.map(([x, y]) => V(x, y, 0))), q = V(0, 0, 0), PER = 8.2;
    p.tick((t) => {
      const k = (t + 6.6) % PER, g = uku.group; let a = 0, slide = 0, sit = 0, run = 0, wk = 0;
      if (k < 1.5) { const h = k / 1.5; g.position.set(lerp(-1.02, -0.45, h), 1.32 * h, 0); a = PI / 2; wk = 1; uku.arms("reach"); } // the ladder
      else if (k < 2.0) { const h = (k - 1.5) / 0.5; g.position.set(lerp(-0.45, 0.35, h), 1.31, 0); a = PI / 2; wk = 1; uku.arms("rest"); }
      else if (k < 2.6) { g.position.set(0.4, 1.31, 0); a = PI / 2; slide = 1; uku.arms("up"); }
      else if (k < 4.0) { const h = ((k - 2.6) / 1.4) ** 1.5; C.getPointAt(min(1, h), q); g.position.copy(q); a = PI / 2; slide = 1; uku.arms("up"); }
      else { const h = (k - 4.0) / (PER - 4.0), c = clamp(h * 1.06); a = PI / 2 - PI * smooth(0, 0.12, h) * 1.0; const e = smooth(0, 1, c) * 0.4 + c * 0.6; g.position.set(lerp(2.98, -1.35, e), 0, 0.95 * sin(min(1, e * 1.02) * PI) ** 0.6); if (h > 0.9) a = PI / 2 - PI * (1 - smooth(0.9, 1, h)); run = h > 0.06 ? 1 : 0; sit = 0; uku.arms("rest"); }
      g.rotation.y = a; uku.want.slide = slide; uku.now.slide = slide ? lerp(uku.now.slide, 1, 0.3) : lerp(uku.now.slide, 0, 0.3); uku.want.run = run; uku.want.walk = wk; uku.want.sit = sit;
    });
    const frida = p.girl("frida", { lo: true, x: -0.85, z: 1.05, turn: 0.12 }).snap({ laugh: 0.7 }), ema = p.girl("ema", { x: -2.1, z: 0.45, turn: 0.75 }).snap({ laugh: 0 }).arms("rest"), isa = p.girl("isa", { x: 0.55, z: 0.45, turn: -0.75 }).snap({ laugh: 0 }).arms("rest"), pl = plasterOn(p, frida); giveBag(ema);
    stickerOn(p, frida, "stickerHeart", "chest", [-0.055, 0.03, 0.128], 0.62, 0.15); ema.look = isa.look = pl;
    frida.arm.L = () => [0.36, 1.0, 0.16]; frida.arm.R = () => [-0.02, 0.83, 0.27]; frida.snap(); frida.look = pl;
    p.at(2.5, () => { frida.look = null; frida.set({ laugh: 1 }); isa.set({ wow: 0.8, laugh: 0 }).arms("hip", "rest"); p.glitter(pl.getWorldPosition(V(0, 0, 0)), 30, 1.1); }).at(4.8, () => { isa.set({ wow: 0, laugh: 1 }).arms("clap"); ema.arms("hip", "rest"); }).at(6.5, () => { frida.arm.R = "wave"; frida.hop(0.3); }).at(9, () => { frida.look = by(p, isa); frida.arm.R = () => [-0.02, 0.83, 0.27]; isa.arms("rest", "wave"); ema.arms("rest"); }).at(11.5, () => { frida.twirl(); });
    p.butterflies(3, 0.2, 1.9, 1.3, 3.4);
    return p.cam([-0.4, 1.75, 5.9, -0.6, 1.22, 0], [0.0, 2.1, 8.9, -0.15, 1.3, -0.8], 6, 34);
  },

  // ------------------------------------------------------------------ 13
  bedtime() {
    const p = new Page("roomEvening"); room(p, "roomBed", { curtain: "#c987c4" }); p.prop("rug", 0.3, 0.01, 1.7, 1.15);
    bed(p, -0.75, 0, -0.95, "frida", { girl: false });
    p.prop("nightstand", 1.0, 0, -1.55, 1.05); lampOn(p, 1.18, 0.66, -1.58); const crown = p.prop("crownFrida", 0.83, 0.66, -1.42, 0.72); p.jewels(crown, 2); p.tap(crown, () => { sound.chime(); p.glitter(crown.position.clone().add(V(0, 0.15, 0)), 18); });
    p.prop("toybox", 3.75, 0, -1.75, 1, -0.3); p.prop("bookcase", -4.0, 0, 0.2, 0.9, 1.2);
    const frida = p.girl("fridaPj", { x: -0.72, y: 0.70, z: -0.42, turn: 0.34, crown: false, onTap: smile }).snap({ sit: 1, dangle: 0.6, laugh: 0 }).arms("lap"), bear = new Bear(p, { x: 0.02, y: 0.665, z: -0.42, turn: -0.2, size: 1.35 }); plasterOn(p, frida, { s: 1.22 });
    const piece = prop("toyStethPiece"), v = V(0, 0, 0), B = V(0, 0, 0);
    frida.arm.L = tool(p, frida, "L", piece, { grip: [0, -0.03, -0.04], size: 1.0, back: 0.05 }, (t, pos, dir, up) => { if (t > 5) up.y = -1; const k = smooth(0.8, 1.8, t) * (1 - smooth(4.6, 5.4, t)); bear.b.body.localToWorld(v.set(0.0, 0.115, 0.118)); frida.b.chest.localToWorld(pos.set(0.05, -0.08, 0.30)); pos.lerp(v, k); pos.z += 0.05 * sin(k * PI); bear.b.body.getWorldPosition(B); forward(bear.b.body, dir).negate(); });
    stethoscope(p, piece, () => frida, { color: "#d3bcff", sag: 0.08 }); frida.look = by(p, bear); bear.look = by(p, frida);
    p.tick((t) => { if (t > 1.9 && t < 4.6 && t % 1 < 0.035) p.floatUp("❤️", bear.at(0.42), 0.16); });
    // "Say ahh!", then a plaster for the brave patient
    const bp = prop("plasterStar"); bp.scale.setScalar(0.82); bp.position.set(0.026, -0.045, 0.02); bp.rotation.set(0.35, 0.5, 0.58); bear.b.armL.add(bp); bp.visible = false;
    p.at(5.2, () => { frida.set({ talk: 0.9, laugh: 0 }); frida.arm.R = "hold"; }).at(6.2, () => { bear.set({ open: 1 }); p.floatUp("A", bear.at(0.5), 0.28); }).at(7.2, () => p.floatUp("A", bear.at(0.5), 0.28)).at(7.4, () => frida.set({ talk: 0, wow: 0.5 })).at(8.4, () => { bear.set({ open: 0 }); frida.set({ wow: 0, laugh: 0.6 }); frida.arm.R = "lap"; })
      .at(9.4, () => { bp.visible = true; p.glitter(bp.getWorldPosition(V(0, 0, 0)).add(V(0, 0, 0.1)), 30, 1); bear.set({ up: 1 }); frida.set({ laugh: 1 }); uku.arms("clap"); uku.set({ laugh: 1 }); }).at(11.8, () => { bear.set({ up: 0 }); p.hearts(bear.at(0.4), "❤️", 4); uku.set({ laugh: 0, yawn: 1 }).arms("rest", "mouth"); }).at(13.4, () => { uku.set({ yawn: 0 }); bear.set({ wave: 1 }); uku.arms("rest", "wave"); });
    const uku = p.girl("ukuPj", { x: 1.45, z: 0.05, turn: -0.6 }).snap({ laugh: 0 }).arms("rest"); uku.look = by(p, bear); forehead(p, uku);
    p.tap(piece, () => { sound.drum(); p.hearts(piece.position.clone(), "❤️", 3); });
    return p.cam([0.2, 1.8, 4.9, 0.1, 1.3, -0.7], [-0.02, 1.62, 3.25, 0.05, 1.22, -0.5], 7, 34);
  },

  // ------------------------------------------------------------------ 14
  end() {
    const p = new Page("night").meadow({ seed: 71, clear: 10, castle: [0, 0, -9.5, 1.1], flowers: 70 }); p.shadowBox(7); p.stars(220); p.moon(-13, 15.5, -42, 5);
    for (const s of [-1, 1]) { p.prop("lamp", s * 3.7, 0, -0.7); p.puff(s * 3.7, 1.65, -0.5, 1.7, "#ffcf80", 0.6, true); }
    const L = [["isa", -2.7, 0.1, 0.22], ["ema", -1.55, -0.1, 0.12], ["frida", -0.2, 0.65, 0.02], ["uku", 0.95, 0.75, -0.1], ["liis", 2.1, 0.0, -0.2]].map(([n, x, z, turn], i) => { const d = n === "liis" ? doctor(p, { x, z, turn }) : p.girl(n, { x, z, turn, lo: n === "frida" }); d.snap({ laugh: 0 }).arms(i % 2 ? "rest" : "wave", i % 2 ? "wave" : "rest"); return d; }), [isa, , frida, uku] = L; isa.arms("rest", "wave");
    plasterOn(p, frida); const bear = hug(frida, new Bear(p)); frida.arm.L = "wave"; frida.snap(); const bp = prop("plasterStar"); bp.scale.setScalar(0.82); bp.position.set(0.026, -0.045, 0.02); bp.rotation.set(0.35, 0.5, 0.58); bear.b.armL.add(bp); forehead(p, uku);
    // Uku's balloon is a heart that beats
    const H = p.prop("clinicHeart", 0, 0, 0, 0.3), halo = p.puff(0, 0, 0, 2.2, "#ff86a8", 0.35, true), c = V(0, 0, 0), h = V(0, 0, 0), mid = V(0, 0, 0); uku.arms("rest", "rest"); uku.arm.L = () => [0.34, 1.02, 0.14]; uku.snap();
    p.tick((t) => { c.set(1.42 + 0.12 * sin(t * 0.8), 2.35 + 0.06 * sin(t * 1.3), 0.55); H.position.copy(c); H.rotation.set(0, 0.3 * sin(t * 0.7), 0.08 * sin(t * 0.8)); H.scale.setScalar(0.3 * (0.94 + 0.12 * beat(t))); halo.position.copy(c).add(V(0, 0, -0.3)); halo.material.opacity = 0.2 + 0.22 * beat(t); });
    hose(p, () => { uku.b.handL.localToWorld(h.set(0.02, -0.04, 0)); mid.lerpVectors(h, c, 0.5).add(V(0.05 * sin(p.t), 0, 0)); return [h, mid, c.clone().add(V(0, -0.24, 0))]; }, 0.005, "#fff0f6"); p.tap(H, () => { sound.drum(); setTimeout(sound.drum, 260); p.hearts(c.clone(), "❤️", 7); });
    L.forEach((d, i) => p.at(3 + i * 0.8, () => { d.hop(0.22); d.set({ laugh: 0.8 }); p.glitter(V(d.at.x, 2.1, d.at.z), 12); })); p.at(5, () => bear.set({ wave: 1 }));
    p.at(2, () => p.firework(V(-6, 10, -20))).at(3.2, () => p.firework(V(6, 11.5, -20), "#ff5c9a")).at(4.6, () => p.firework(V(0, 12.5, -22))); let next = 8; p.tick((t) => { if (t > next) { next = t + 3.4; p.firework(V((Math.random() - 0.5) * 14, 10 + Math.random() * 3, -21)); } });
    p.miss = (ray) => { const q = ray.at(24, V(0, 0, 0)); if (q.y > 3) { sound.whizz(); p.firework(q); } };
    p.lift = -0.12;
    return p.cam([0, 2.2, 8.4, 0, 1.8, 0], [0, 2.6, 10.6, 0, 2.35, 0], 9, 36);
  },
};
/** where one sits on the slide's chute (slide() in blender/doctor.py) */
const SLIDE_PLAY = [[0.40, 1.30], [0.62, 1.265], [1.0, 0.965], [1.45, 0.595], [1.95, 0.315], [2.35, 0.25], [2.60, 0.25]];

/** Ema sits on the couch beside Frida and holds her hand; the teddy sits on Frida's lap */
function beside(o, hold = true) {
  const { p, frida } = o, ema = p.girl("ema", { x: -0.62, y: 0.70, z: -1.22, turn: 0.28, onTap: smile }).snap({ sit: 1, laugh: 0 }).arms("lap");
  const bear = new Bear(p, { size: 0.82 }), h = V(0, 0, 0); frida.group.add(bear.group); bear.group.position.set(0.01, 0.185, 0.245); bear.group.rotation.set(0, 0.0, 0);
  const meet = (v) => v.lerpVectors(ema.b.chest.localToWorld(h.set(0.2, -0.12, 0.22)), frida.b.chest.localToWorld(v.set(-0.24, -0.14, 0.16)), 0.6);
  if (hold) { ema.arm.L = touch(p, ema, "L", (v) => { meet(v); v.x -= 0.035; v.y += 0.09; v.z += 0.10; }); frida.arm.R = touch(p, frida, "R", (v) => { meet(v); v.x += 0.045; v.y += 0.065; v.z += 0.10; }); } else frida.arm.R = () => [0.15, 0.72, 0.24];
  ema.look = by(p, frida); ema.snap(); frida.snap();
  return { ema, bear };
}
function lampOn(p, x, y, z, s = 0.9) {
  const l = p.prop("lampBed", x, y, z, s), g = p.puff(x, y + 0.4, z + 0.1, 1.9, "#ffce7a", 0.42, true); let on = true;
  p.tap(l, () => { on = !on; sound.tick(); g.visible = on; });
}
