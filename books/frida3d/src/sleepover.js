// Printsess Frida ööbib Mia juures: every page is a function that sets up a little 3D scene and says what moves when.
// Suitcase = the trunk with its lid, `trail()` = it rolls behind somebody; Cat = Nurru; bedroom() = Mia's room with the bed, the mattress for Frida, clock and lamp;
// beacon() = a light far away that blinks (castle <-> Mia's window); fortress() = the blanket den.
import * as THREE from "three";
import { Page } from "./stage.js";
import { prop, rig, tint } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { sound } from "./sound.js";
import { V, COLOUR, walk, room, steam, bed, zzz, sleepy } from "./places.js";
import { jumpy } from "./wintersets.js";
import { bubble, touch, talk, toy, giggle, person, crowd, foamBubbles, glowing } from "./tooth.js";

const { sin, cos, PI, max, min, abs, exp, hypot } = Math;
const SKY = "#8fc8ff"; // Mia's curtains
const pick = (a) => a[(Math.random() * a.length) | 0];

// ================================================================== the suitcase
/** open upwards, 1.12 wide. lid 0 = shut .. 1 = open; B.lid says where it wants to be */
function suitcase(p, { x = 0, y = 0, z = 0, turn = 0, s = 1, lid = 0, parent = null } = {}) {
  const g = new THREE.Group(), l = prop("soLid");
  l.position.set(0, 0.36, -0.4); g.add(prop("soCase"), l); (parent ?? p.scene).add(g);
  g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(s);
  const B = { group: g, lid, now: lid, shake: -9, inside: (h = 0.2, px = 0, pz = 0) => g.localToWorld(V(px, h, pz)) };
  p.tick((t, dt) => { B.now += (B.lid - B.now) * (1 - exp(-dt * 8)); const k = t - B.shake; l.rotation.x = -1.85 * B.now - (k < 0.9 ? abs(sin(k * 18)) * 0.10 * (1 - k / 0.9) : 0); });
  return B;
}
/** the suitcase rolls behind her on two wheels, she holds the handle with her right hand */
function trail(p, d) {
  const B = suitcase(p, { parent: d.group, s: 0.68 / d.group.scale.x }), u = V(0, 0.646, 0.763), n = V(0, 0.763, -0.646), m = new THREE.Matrix4().makeBasis(u, n, V(-1, 0, 0));
  B.group.quaternion.setFromRotationMatrix(m);
  B.group.position.set(-0.30, 0.0, -1.08).addScaledVector(u, 0.42).add(V(0, 0.02, 0));
  const y0 = B.group.position.y;
  d.arm.R = [0.30, 0.71, -0.14]; d.snapArms = true;
  p.tick((t) => { B.group.position.y = y0 + (d.now.walk > 0.3 ? abs(sin(t * 17)) * 0.018 : 0); });
  p.tap(B.group, () => { sound.rumble(); B.shake = p.t; p.glitter(B.group.getWorldPosition(V(0, 0, 0)), 10); });
  return B;
}
/** something flies in an arc from a to b between two moments, turning; done at b */
function arc(p, o, a, b, t0, t1, { h = 0.9, turns = 1, end = null, shown = false } = {}) {
  o.visible = shown; o.position.copy(a);
  const r0 = o.rotation.clone();
  let over = false;
  p.tick((t) => {
    if (over || t < t0) return;
    o.visible = true;
    const k = clamp((t - t0) / (t1 - t0));
    o.position.lerpVectors(a, b, k); o.position.y += 4 * k * (1 - k) * h;
    o.rotation.set(r0.x + sin(k * PI) * 0.5, r0.y + k * PI * 2 * turns, r0.z + sin(k * PI) * 0.6);
    if (k >= 1) { over = true; o.rotation.copy(r0); end?.(); }
  });
  return o;
}

// ================================================================== the cat
class Cat {
  constructor(p, { x = 0, y = 0, z = 0, turn = 0, size = 1.15, parent = null } = {}) {
    this.p = p; this.group = new THREE.Group(); this.group.position.set(x, y, z); this.group.rotation.y = turn; this.group.scale.setScalar(size); (parent ?? p.scene).add(this.group);
    const r = rig("nurru"); this.group.add(r); this.b = {}; this.rest = {};
    r.traverse((o) => { if (o.isBone) { this.b[o.name] = o; this.rest[o.name] = o.position.clone(); } });
    this.want = { wave: 0, purr: 0, stretch: 0 }; this.now = { ...this.want }; this.hopT = -9; this.yaw = this.pitch = 0; this.look = null; this.seed = x * 3 + 1;
    p.tap(this.group, () => { this.hop(); sound.meow(); p.hearts(this.at(0.35), "❤️", 2); });
    p.tick((t, dt) => this.update(t, dt));
  }
  at(h = 0.3, z = 0.05) { return this.group.localToWorld(V(0, h, z)); }
  hop() { this.hopT = this.p.t; return this; }
  set(w) { Object.assign(this.want, w); return this; }
  update(t, dt) {
    const { b, now, want, rest } = this, s = this.seed; for (const k in want) now[k] += (want[k] - now[k]) * (1 - exp(-dt * 7));
    for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(rest[n]); }
    const h = clamp((t - this.hopT) / 0.5), air = 4 * h * (1 - h), br = sin((t + s) * 2.6);
    b.root.position.y += 0.16 * air; b.body.scale.set(1 - 0.012 * br, 1 + 0.015 * br + 0.10 * now.stretch, 1); b.body.rotation.x = 0.015 * sin(t * 40) * now.purr - 0.12 * now.stretch;
    let y = 0.3 * sin((t + s) * 0.7), x = 0.05 * sin(t * 1.3);
    if (this.look) { const v = this.look.isVector3 ? this.look.clone() : this.look.getWorldPosition(V(0, 0, 0)); this.group.worldToLocal(v).sub(V(0, 0.28, 0)); y = clamp(Math.atan2(v.x, v.z), -1, 1); x = clamp(-Math.atan2(v.y, hypot(v.x, v.z)), -0.6, 0.3); }
    this.yaw += (y - this.yaw) * (1 - exp(-dt * 5)); this.pitch += (x - this.pitch) * (1 - exp(-dt * 5));
    b.head.rotation.set(this.pitch - 0.3 * now.stretch, this.yaw, 0.07 * sin((t + s) * 1.1));
    const tw = max(0, sin((t + s) * 2.1) - 0.86) * 6 * sin(t * 30) * 0.25; b.earL.rotation.z = tw; b.earR.rotation.z = -tw * 0.6;
    b.armR.rotation.set(-(now.wave * (1.7 + 0.35 * sin(t * 8))) - 0.4 * air, 0, 0); b.armL.rotation.x = -0.4 * air;
    b.tail1.rotation.y = 0.16 * sin((t + s) * 1.5); b.tail2.rotation.set(0.08 * sin(t * 2.1), 0.25 * sin((t + s) * 1.5 - 0.7), 0); b.tail3.rotation.set(0.25 * sin((t + s) * 1.8), 0, 0.35 * sin((t + s) * 1.8 - 1));
  }
  /** hops from place to place: [[t, x, y, z], ...] */
  path(S) {
    const p = this.p;
    S.slice(1).forEach(([t1, x1, y1, z1], i) => {
      const [t0, x0, y0, z0] = S[i], n = max(1, Math.round(hypot(x1 - x0, z1 - z0) / 0.45));
      p.tick((t) => { if (t < t0 || t > t1 + 0.1) return; const k = clamp((t - t0) / (t1 - t0)), c = (k * n) % 1; this.group.position.set(lerp(x0, x1, k), lerp(y0, y1, k) + (k < 1 ? 4 * c * (1 - c) * 0.14 : 0), lerp(z0, z1, k)); if (k < 1 && hypot(x1 - x0, z1 - z0) > 0.05) this.group.rotation.y = Math.atan2(x1 - x0, z1 - z0); });
    });
    this.group.position.set(...S[0].slice(1));
    return this;
  }
  /** turn slowly to an angle at t */
  face(t0, a) { let from = null; this.p.tick((t) => { if (t < t0 || t > t0 + 0.6) return; from ??= this.group.rotation.y; this.group.rotation.y = lerp(from, a, smooth(t0, t0 + 0.5, t)); }); return this; }
}
/** the cat rolled up and asleep; a tap makes it purr */
function curl(p, x, y, z, turn = 0, s = 1.15) {
  const c = p.prop("nurruCurl", x, y, z, s, turn); let t0 = -9;
  p.tap(c, () => { t0 = p.t; sound.purr(); p.hearts(c.position.clone().add(V(0, 0.15, 0)), "❤️", 2); });
  p.tick((t) => { const k = t - t0; c.scale.set(s, s * (1 + 0.035 * sin(t * 1.7) + (k < 1.2 ? 0.02 * sin(t * 45) : 0)), s); });
  return c;
}

// ================================================================== sitting on the floor, hair after a night, light
/** sits on something at height y, legs stretched out (shin: how much of the bend at the knee is taken back) */
function sitDown(d, y, shin = 0.95) { d.group.position.y = y; d.snap({ sit: 1 }); d.legs = shin; const old = d.extra; d.extra = (R, me, t) => { old?.(R, me, t); const k = me.now.sit; R("shinL", -me.legs * k); R("shinR", -me.legs * k); R("footL", -0.35 * k); R("footR", -0.35 * k); }; return d; }
/** the smile turns over when she is sad */
function pout(d) { const old = d.extra; d.extra = (R, me, t) => { old?.(R, me, t); if (me.now.sad > 0.45 && me.b.mSmile) { me.b.mSmile.rotation.z = PI; me.b.mSmile.scale.multiplyScalar(0.8); } }; return d; }
/** her hair in the morning: tufts on her head; a tap makes them spring */
function bedhead(p, d, name) {
  const h = prop(name); d.b.head.add(h); let t0 = -9;
  p.tick((t) => { const k = t - t0, w = k < 1.4 ? sin(k * 17) * 0.22 * (1 - k / 1.4) : 0.02 * sin(t * 2.2 + d.seed); h.rotation.set(w * 0.6, 0, w); h.scale.set(1, 1 + abs(w), 1); });
  return { obj: h, boing: () => { t0 = p.t; sound.squeak(); } };
}
/** the light of the whole page, 1 = as it is; night: it turns blue as it gets darker */
function dimmer(p, night = false) {
  const h = p.hemi.intensity, s = p.sun.intensity, e = p.scene.environmentIntensity;
  const cs = p.sun.color.clone(), ch = p.hemi.color.clone(), n1 = new THREE.Color("#c2c4ff"), n2 = new THREE.Color("#aeabf0");
  const D = { want: 1, now: 1, set: (k) => { D.want = D.now = k; D.put(); return D; }, put: () => { p.hemi.intensity = h * D.now; p.sun.intensity = s * D.now; p.scene.environmentIntensity = e * D.now; if (night) { const k = clamp((1 - D.now) * 2); p.sun.color.lerpColors(cs, n1, k); p.hemi.color.lerpColors(ch, n2, k); } } };
  p.tick((t, dt) => { if (abs(D.want - D.now) < 0.002) return; D.now += (D.want - D.now) * (1 - exp(-dt * 6)); D.put(); });
  return D;
}
/** a lamp with a glow round it: L.on 0..1; a tap switches it */
function lampOn(p, x, y, z, { on = 1, s = 0.95, name = "lampBed", onTap = null } = {}) {
  const l = p.prop(name, x, y, z, s), a = p.puff(x, y + 0.36, z + 0.05, 1.0, "#ffe0a0", 0, true), b = p.puff(x, y + 0.36, z + 0.02, 3.0, "#ffb860", 0, true), L = { on, now: on, obj: l };
  p.tick((t, dt) => { L.now += (L.on - L.now) * (1 - exp(-dt * 12)); a.material.opacity = 0.34 * L.now; b.material.opacity = 0.13 * L.now; });
  p.tap(l, () => { sound.tick(); if (onTap) onTap(L); else L.on = L.on > 0.5 ? 0 : 1; });
  return L;
}
/** Mia's clock on the wall: the big hand jumps every second, tap = tick-tock */
function clock(p, x, y, z, hour = 8) {
  const c = p.prop("clockDoc", x, y, z, 1.05), a = prop("clockHand"), b = prop("clockHand"); a.position.set(0, 0, 0.055); b.position.set(0, 0, 0.066); a.scale.set(1.3, 1.1, 1); b.scale.set(0.9, 1.65, 1); c.add(a, b); let t0 = -9;
  a.rotation.z = (-hour / 12) * PI * 2;
  p.tick((t) => { const s = Math.floor(t), k = smooth(0, 0.12, t - s); b.rotation.z = -((s + k) / 60) * PI * 2 * 5; c.rotation.z = 0.02 * sin(t * PI) + (t - t0 < 1 ? 0.14 * sin((t - t0) * 20) * (1 - t + t0) : 0); });
  p.tap(c, () => { t0 = p.t; sound.tick(); p.at(p.t + 0.5, sound.tick); });
  return c;
}

// ================================================================== Mia's bedroom
/** colour of a blanket, a girl lying in the bed (or on the mattress, low) */
function sleeper(p, name, x, z, { low = false, sleep = 1, girl = true, blanket = true, colour = COLOUR[name] } = {}) {
  const g = p.add(new THREE.Group()), dy = low ? -0.42 : 0; g.position.set(x, 0, z); g.add(prop(low ? "soMattress" : "soBed"));
  let b = null, d = null;
  if (blanket) { b = prop("blanket"); b.position.y = dy; p.trash.push(...tint(b, colour)); g.add(b); }
  if (girl) {
    d = p.girl(`${name}Pj`, { onTap: (q) => { sleepy(p, q); return false; } }).lie(0.52, 0.735 + dy, 0.02, 0.32).snap({ sleep }); d.arms(() => [0.2, 0.74, 0.2]).snap(); g.add(d.group);
    p.tick((t) => { if (b) b.scale.y = 1 + 0.02 * sin((t + d.seed) * 1.5) * d.now.sleep; });
  }
  return { group: g, blanket: b, girl: d };
}
const MATTRESS = [-0.15, 0.62], BED = [-1.62, -1.62];
/** the room at Mia's. mia / frida: options for sleeper(), null = nobody and no bed */
function bedroom(p, { mia = {}, frida = {}, closed = false, hour = 8, lamp = 1 } = {}) {
  room(p, "soRoom", { curtain: SKY, closed }); p.prop("soRug", 1.6, 0.012, 0.9, 1.15);
  const M = mia && sleeper(p, "mia", ...BED, mia), F = frida && sleeper(p, "frida", ...MATTRESS, { low: true, ...frida });
  p.prop("soNight", 0.22, 0, -2.2); const L = lampOn(p, 0.22, 0.62, -2.2, { on: lamp }), C = clock(p, 0.62, 2.5, -2.57, hour);
  toy(p, p.prop("toybox", 3.75, 0, -1.55, 1.05, -0.5), sound.knock);
  return { mia: M, frida: F, lamp: L, clock: C };
}

// ================================================================== lights that talk to each other
/** a light far away: flash() = one blink, three() = head - ööd - Frida */
function beacon(p, x, y, z, s = 1, { color = "#ffd75e", rest = 0.16, power = 1, parent = null } = {}) {
  const core = p.puff(x, y, z, s * 0.6, "#fffbe0", 0, true), halo = p.puff(x, y, z, s * 2.6, color, 0, true), L = []; if (parent) parent.add(core, halo);
  const B = { core, halo, value: 0, onFlash: null, flash(at = p.t) { L.push([at, false]); return B; }, three(at = p.t, gap = 0.95) { for (let i = 0; i < 3; i++) B.flash(at + i * gap); return B; } };
  p.tick((t) => {
    let v = 0; for (const q of L) { const k = (t - q[0]) / 0.62; if (k >= 0 && !q[1]) { q[1] = true; B.onFlash?.(); } if (k > 0 && k < 1) v = max(v, min(1, sin(k * PI) * 1.6)); }
    if (L.length > 12) L.splice(0, L.length - 12);
    B.value = v; core.material.opacity = (rest + (1 - rest) * v) * min(1, power * 1.6); halo.material.opacity = (rest * 0.5 + 0.75 * v) * power; const w = 1 + 0.55 * v; core.scale.setScalar(s * 0.6 * w); halo.scale.setScalar(s * 2.6 * w);
  });
  return B;
}
/** the light in somebody's hand (a torch or a lantern): stands on the thing itself */
function handLight(p, obj, off, s = 0.9, power = 1) { const B = beacon(p, 0, 0, 0, s, { rest: 0.12, power }), v = V(0, 0, 0), old = p.after; p.after = (t, dt) => { old?.(t, dt); obj.updateWorldMatrix(true, false); obj.localToWorld(v.set(...off)); B.core.position.copy(v); B.halo.position.copy(v); }; return B; }
/** a word that floats up slowly (like floatUp, but as wide as it needs) */
function word(p, text, at, size = 0.4, color = "#ffb400") {
  const c = document.createElement("canvas"), g = c.getContext("2d"), F = "800 76px 'Baloo 2', sans-serif"; c.height = 104; g.font = F; c.width = Math.ceil(g.measureText(text).width) + 32;
  g.font = F; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = "#fff"; g.strokeText(text, c.width / 2, 58); g.fillStyle = color; g.fillText(text, c.width / 2, 58);
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const m = new THREE.SpriteMaterial({ map: x, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }), o = new THREE.Sprite(m), life = 3; o.renderOrder = 5; o.position.copy(at); o.scale.setScalar(0.001); p.add(o);
  p.bits.push({ m: o, life, own: [x, m], step(dt) { const k = 1 - this.life / life, s = size * min(1, k * 8) * min(1, (1 - k) * 4) + 0.001; o.position.y += dt * 0.30; o.scale.set((s * c.width) / c.height, s, 1); } });
}
const GOODNIGHT = () => (document.documentElement.lang === "en" ? ["Good", "night", "Frida!"] : ["Head", "ööd", "Frida!"]), HUES = ["#ff7fb4", "#8e6cff", "#ff9a00"];
/** little lit windows on a house or castle in the dark */
const lit = (p, list, s = 0.5) => list.forEach(([x, y, z]) => p.puff(x, y, z, s, "#ffc46a", 0.5, true));

// ================================================================== the den
function fortress(p, x = 0, z = -0.5, s = 1) {
  const f = p.prop("soFort", x, 0, z, s), bulbs = [], cols = ["#fff0a8", "#ffb0d8", "#a8e0ff", "#c8ffb0"]; let party = -9;
  for (let i = 0; i < 13; i++) { const k = 1.5 + i * 3, px = -1.75 + (3.5 * min(39, k)) / 39, py = 1.77 - 0.07 * abs(sin((px / 1.75) * PI * 1.5)); const b = p.puff(px, py, 0.34, 0.2, cols[i % 4], 0.5, true); f.add(b); bulbs.push(b); }
  p.tick((t) => bulbs.forEach((b, i) => { const on = t - party < 3; b.material.opacity = on ? 0.5 + 0.5 * sin(t * 12 + i * 1.6) : 0.42 + 0.14 * sin(t * 1.4 + i); b.scale.setScalar(on ? 0.34 : 0.22); }));
  p.spot(f, 0, 1.85, 0.3, 0.45, () => { party = p.t; sound.chime(); });
  return f;
}
const DARK = "#5b3d6e";
/** shadow pictures on the back sheet of the den: flat shapes of one colour, in units of about a metre */
function shadows(p, fort) {
  const mat = new THREE.MeshBasicMaterial({ color: DARK, side: THREE.DoubleSide, fog: false, transparent: true }), disc = new THREE.CircleGeometry(1, 40), sheet = new THREE.Group(); p.trash.push(mat, disc);
  sheet.position.set(0, 1.02, -0.585); sheet.rotation.x = 0.35; fort.add(sheet); p.at(0, () => sheet.traverse((o) => { o.renderOrder = 3; }));
  const round = (g, x, y, a, b, r = 0) => { const m = new THREE.Mesh(disc, mat); m.position.set(x, y, 0); m.scale.set(a, b, 1); m.rotation.z = r; g.add(m); return m; };
  const poly = (g, pts) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), q = new THREE.ShapeGeometry(s), m = new THREE.Mesh(q, mat); p.trash.push(q); g.add(m); return m; };
  const group = (x, y, s) => { const g = new THREE.Group(); g.position.set(x, y, 0); g.scale.setScalar(0.001); g.size = s; g.want = 0; g.now = 0; sheet.add(g); p.tick((t, dt) => { g.now += (g.want - g.now) * (1 - exp(-dt * 6)); g.scale.setScalar(max(0.001, g.size * g.now)); g.visible = g.now > 0.02; }); return g; };
  const rabbit = (x, y, s) => { const g = group(x, y, s); round(g, 0, 0, 0.30, 0.25); round(g, 0.27, -0.05, 0.13, 0.11); round(g, -0.28, -0.28, 0.36, 0.26); round(g, -0.62, -0.24, 0.10, 0.10); const e = [-0.14, 0.05].map((ex, i) => { const h = new THREE.Group(); h.position.set(ex, 0.17, 0); round(h, 0, 0.27, 0.085, 0.31); g.add(h); return [h, i]; }); let hop = -9; p.tick((t) => { e.forEach(([h, i]) => { h.rotation.z = 0.22 - 0.3 * i + 0.20 * sin(t * 4 + i * 1.3); }); const k = clamp((t - hop) / 0.5); g.position.y = y + 4 * k * (1 - k) * 0.16; }); g.hop = () => { hop = p.t; }; return g; };
  const bird = (x, y, s) => { const g = group(x, y, s); round(g, 0, 0, 0.28, 0.14, 0.15); round(g, 0.29, 0.12, 0.13, 0.12); poly(g, [[0.38, 0.17], [0.56, 0.10], [0.38, 0.06]]); poly(g, [[-0.2, 0.05], [-0.56, 0.14], [-0.52, -0.02], [-0.58, -0.14], [-0.2, -0.06]]); const w = [0, 1].map((i) => { const h = new THREE.Group(); h.position.set(-0.04 + i * 0.12, 0.05, 0); const q = poly(h, [[-0.13, 0], [-0.30, 0.42], [-0.16, 0.40], [-0.10, 0.52], [0.02, 0.42], [0.10, 0.46], [0.13, 0]]); q.scale.setScalar(1 - 0.12 * i); g.add(h); return h; }); let hop = -9; p.tick((t) => { w.forEach((h, i) => { h.scale.y = 0.25 + 0.75 * sin(t * 6.5 - i * 0.5); }); const k = clamp((t - hop) / 0.9); g.position.set(x + 0.10 * sin(t * 1.4), y + 0.07 * sin(t * 2.2) + sin(k * PI) * 0.2, 0); }); g.hop = () => { hop = p.t; }; return g; };
  const cat = (x, y, s) => {
    const g = group(x, y, s); round(g, 0, -0.42, 0.40, 0.42); round(g, 0, -0.05, 0.25, 0.30); round(g, -0.16, -0.76, 0.16, 0.10); round(g, 0.16, -0.76, 0.16, 0.10);
    const h = new THREE.Group(); h.position.set(0, 0.22, 0); g.add(h); round(h, 0, 0.12, 0.33, 0.27); for (const k of [-1, 1]) { poly(h, [[k * 0.32, 0.18], [k * 0.29, 0.58], [k * 0.05, 0.35]]); for (const j of [-1, 0, 1]) poly(h, [[k * 0.2, 0.04 + j * 0.03], [k * 0.60, 0.06 + j * 0.13], [k * 0.2, 0.065 + j * 0.03]]); }
    const T = []; for (let i = 0; i < 18; i++) T.push(round(g, 0, 0, 0.075, 0.075)); let hop = -9;
    p.tick((t) => { h.rotation.z = 0.10 * sin(t * 1.3); const w = 0.35 * sin(t * 1.8); T.forEach((m, i) => { const k = i / 17, a = -0.3 + k * 2.1 + w * k; m.position.set(0.34 + 0.42 * sin(a) * k ** 0.4, -0.70 + 0.72 * k - 0.05 * cos(a), 0); }); const k = clamp((t - hop) / 0.5); g.position.y = y + 4 * k * (1 - k) * 0.12; });
    g.hop = () => { hop = p.t; }; return g;
  };
  return { sheet, rabbit, bird, cat };
}
/** the torch lies on the quilt and shines at the back sheet */
function torchLight(p, fort, x = 0, z = 0.5) {
  const t = prop("soTorch"); t.scale.setScalar(1.25); t.position.set(x, 0.17, z); t.rotation.set(0.25, PI, 0); fort.add(t);
  const a = p.puff(0, 0.98, -0.30, 2.5, "#ffe9b0", 0.4, true), b = p.puff(0, 0.98, -0.29, 3.6, "#ffc27a", 0.2, true), c = p.puff(x, 0.2, z - 0.2, 0.36, "#fff2c0", 0.5, true); fort.add(a, b, c);
  p.tick((q) => { a.material.opacity = 0.40 + 0.02 * sin(q * 9); });
  p.tap(t, () => { sound.tick(); });
  return t;
}

// ================================================================== outdoors
/** a sandy road from left to right */
function road(p, z = 0.6, w = 0.95, color = ["#f1dcae", "#e6cb94"]) {
  const g = new THREE.PlaneGeometry(70, 1, 140, 6).rotateX(-PI / 2), q = g.attributes.position, col = new Float32Array(q.count * 3), a = new THREE.Color(color[0]), b = new THREE.Color(color[1]), c = new THREE.Color();
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), k = q.getZ(i); q.setXYZ(i, x, 0.014 - abs(k) * 0.012, z + k * 2 * (w + 0.10 * sin(x * 1.9 + (k > 0 ? 2 : 0))) + 0.22 * sin(x * 0.45)); c.copy(a).lerp(b, 0.5 + 0.5 * sin(x * 2.3 + k * 9)).toArray(col, i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), o = p.add(new THREE.Mesh(g, m)); o.receiveShadow = true; p.trash.push(g, m); return o;
}
const miaHome = (p, x, z, s = 1.55, a = -0.15) => { const h = p.prop("houseMia", x, 0, z, s, a); p.tap(h, () => { sound.knock(); p.hearts(V(x, 1.9 * s, z + 1.2 * s), "❤️", 3); }); return h; };
const teddyWave = (p, o) => { let t0 = -9; const y0 = o.position.y, r0 = o.rotation.z; p.tap(o, () => { t0 = p.t; sound.squeak(); p.hearts(o.getWorldPosition(V(0, 0, 0)).add(V(0, 0.3, 0)), "❤️", 2); }); p.tick((t) => { const k = t - t0; o.rotation.z = r0 + (k < 1.4 ? 0.3 * sin(k * 11) * (1 - k / 1.4) : 0.03 * sin(t * 1.4)); o.position.y = y0 + (k < 0.5 ? 4 * (k / 0.5) * (1 - k / 0.5) * 0.12 : 0); }); return o; };
/** an arm round somebody: a hand goes to a place on her chest (her own coordinates) */
const around = (p, d, side, who, x, y, z) => touch(p, d, side, (v) => who.b.chest.localToWorld(v.set(x, y, z)));
const kitchen = (light) => { const p = new Page(light); room(p, "soKitchen", { curtain: SKY }); const s = p.prop("stove", -3.0, 0, -1.95, 1.2, 0.1); toy(p, s, sound.clink); p.prop("shelfKitchen", -0.55, 2.15, -2.55, 1.0); return p; };
/** feathers in the air, over and over; burst() brings more */
function feathers(p, n = 90, [x0, x1, z0, z1, top] = [-3.2, 3.2, -1.8, 2.2, 3.0], start = 2.6) {
  const src = prop("soFeather"), L = []; let mesh = null; glowing(p, src, "#ffffff", 0.45); src.updateWorldMatrix(true, true); src.traverse((o) => { if (o.isMesh) L.push(o); });
  const g = p.add(new THREE.Group()), I = L.map((o) => { mesh = new THREE.InstancedMesh(o.geometry, o.material, n); mesh.frustumCulled = false; mesh.castShadow = false; mesh.base = o.matrixWorld.clone(); g.add(mesh); return mesh; });
  const S = Array.from({ length: n }, (_, i) => ({ a: (i * 0.618) % 1, b: (i * 0.377) % 1, v: 0.16 + 0.14 * ((i * 0.73) % 1), w: i * 2.4, s: 0.9 + 0.7 * ((i * 0.41) % 1) })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(0, 0, 0), K = V(1, 1, 1);
  p.tick((t) => {
    S.forEach((f, i) => { const u = (t - start) * f.v + f.b, k = ((u % 1) + 1) % 1, on = t > start ? min(1, (t - start) * 2.5) : 0, y = top * (1 - k); P.set(lerp(x0, x1, f.a) + 0.3 * sin(t * 1.1 + f.w), max(0.03, y), lerp(z0, z1, (f.a * 7) % 1) + 0.2 * cos(t * 0.9 + f.w)); E.set(1.2 + 0.7 * sin(t * 1.6 + f.w), f.w + t * 0.5, 0.8 * sin(t * 1.3 + f.w)); Q.setFromEuler(E); K.setScalar(max(0.0001, f.s * on * min(1, k * 8))); M.compose(P, Q, K); for (const m of I) { m.setMatrixAt(i, M2.multiplyMatrices(M, m.base)); } });
    for (const m of I) m.instanceMatrix.needsUpdate = true;
  });
  /** loose ones that burst out of a place */
  const burst = (at, k = 14) => { for (let i = 0; i < k; i++) { if (p.bits.length > 300) return; const m = src.clone(), a = Math.random() * 6.28, v = V(cos(a) * 1.1, 0.6 + Math.random() * 1.2, sin(a) * 0.8); m.position.copy(at); m.scale.setScalar(1 + Math.random() * 0.8); p.add(m); m.traverse((o) => { o.castShadow = false; }); const b = { m, life: 2.6 + Math.random(), step: (dt) => { v.x *= 1 - dt * 1.8; v.z *= 1 - dt * 1.8; v.y += (-0.45 - v.y) * dt * 2.4; m.position.addScaledVector(v, dt); m.position.x += sin(p.t * 3 + a) * dt * 0.25; m.rotation.set(1.2 + sin(p.t * 2 + a), p.t * 1.5 + a, sin(p.t * 1.7 + a)); if (m.position.y < 0.03) m.position.y = 0.03; m.scale.setScalar(min(1.5, b.life * 3)); } }; p.bits.push(b); } };
  return { burst };
}
const M2 = new THREE.Matrix4();

export const PAGES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("roomEvening"); room(p, "soRoom", { curtain: SKY }); p.shadowBox(4.6, 0, 0);
    const F = fortress(p, 0, -0.75); void F;
    const frida = sitDown(person(p, "fridaPj", { x: -0.52, z: -0.35, turn: 0.18 }), 0.18).snap({ laugh: 0.7 }).arms("rest", "wave"), mia = sitDown(person(p, "miaPj", { x: 0.62, z: -0.35, turn: -0.18 }), 0.18).snap({ laugh: 0.6 }).arms("wave", "lap"); frida.snap(); mia.snap();
    const cat = new Cat(p, { x: 0.05, y: 0.10, z: 0.05, size: 1.2 }); jumpy(p, p.prop("soPillowB", -1.5, 0.12, 0.55, 0.9, 0.5), sound.thump, null, 0.3); jumpy(p, p.prop("ball", 2.75, 0.27, 0.7), sound.hop); jumpy(p, p.prop("soSlippers", 1.55, 0, 0.75, 1.15, -0.3), sound.hop, null, 0.15);
    p.at(3, () => { frida.set({ laugh: 1 }); frida.look = cat.b.head; mia.look = cat.b.head; }).at(4.5, () => cat.set({ wave: 1 })).at(7, () => { cat.set({ wave: 0 }); frida.look = mia.look = null; }).at(8, () => mia.set({ laugh: 1 }));
    p.lift = -0.13;
    return p.cam([1.4, 2.0, 8.0, 0, 1.45, -0.4], [0.2, 1.65, 6.0, 0, 1.2, -0.4], 8, 34);
  },

  // ------------------------------------------------------------------ 1
  invite() {
    const p = new Page("day").meadow({ seed: 23, clear: 8.5, castle: [-4.2, 0, -17, 1.0] }); p.shadowBox(6);
    const frida = p.girl("frida", { x: -0.75, z: 0.5, turn: 0.45, lo: true }).snap({ laugh: 0.4 }).arms("rest", "hip"), mia = p.girl("mia", { lo: true }).snap({ laugh: 0.7 }).arms("up");
    jumpy(p, p.prop("ball", -1.75, 0.27, 1.05), sound.hop, null, 0.6); walk(p, mia, [4.2, 0.2], [0.55, 0.62], 0.2, 2.5, { run: 1, after: -0.62 }); mia.look = frida.b.head; frida.look = mia.b.head;
    talk(p, mia, 2.6, 5.4, 0.7); p.at(2.6, () => mia.arms("out", "point")).at(5.4, () => { mia.arms("clap"); frida.set({ wow: 0.9 }).arms("cheek"); }).at(7.0, () => { frida.set({ wow: 0, laugh: 1 }).arms("up"); frida.hop(0.4); mia.hop(0.4); }).at(7.8, () => { frida.hop(0.4); mia.hop(0.35); }).at(9.4, () => { frida.arms("clap"); mia.arms("rest", "hip").set({ laugh: 0.5 }); });
    const B = bubble(p, { x: 1.85, y: 1.72, z: 0.35, r: 0.56, t0: 3.0, back: "toothSky", to: (v) => mia.b.head.localToWorld(v.set(0.1, 0.25, 0.2)), onTap: () => { sound.chime(); lamp = p.t; } }); let lamp = -9;
    B.put("houseMia", 0, -0.72, 0.12, 0.46); const w = p.puff(0, 0, 0, 0.5, "#ffd070", 0.7, true); B.put(w, 0, -0.38, 0.8, 0.8); p.tick((t) => { w.scale.setScalar(0.7 + 0.06 * sin(t * 3) + (t - lamp < 1 ? 0.6 * sin((t - lamp) * PI) : 0)); });
    p.butterflies(3, -0.2, 2.3, -1.0, 2.6);
    return p.cam([0.6, 1.9, 8.6, 0, 1.35, 0], [0.45, 1.65, 6.4, 0.45, 1.28, 0.2], 6, 34);
  },

  // ------------------------------------------------------------------ 2
  pack() {
    const p = new Page("room"); room(p, "roomBed", { curtain: "#ffb3d6" }); p.prop("rug", 0.4, 0.012, 1.0, 1.2); bed(p, -2.35, 0, -1.5, "frida", { girl: false });
    const teddy = teddyWave(p, p.prop("teddy", -2.55, 0.86, -1.25, 1.3, 0.3)); p.prop("nightstand", -0.55, 0, -2.2); p.prop("lampBed", -0.55, 0.62, -2.2, 0.9); toy(p, p.prop("toybox", 3.7, 0, -1.5, 1.05, -0.5), sound.knock);
    const C = suitcase(p, { x: 1.05, z: 1.0, turn: -0.12, lid: 1, s: 1.0 }), frida = p.girl("frida", { x: -0.15, z: 0.45, turn: 0.4, lo: true }).snap({ laugh: 0.4 }).arms("rest"); frida.look = V(0.7, 0.75, 2.4);
    const from = () => frida.b.handL.getWorldPosition(V(0, 0, 0)).add(V(0.05, 0.15, 0.1)), things = [["soFolded", 1.8, -0.24, 0.07, 0.05, 1.0, 0.1, sound.puff], ["soSlippers", 3.5, 0.26, 0.05, 0.13, 1.25, 0.2, sound.squeak], ["toothBrushPink", 5.2, 0.10, 0.10, -0.14, 1.3, 0.5, sound.chime], ["ball", 6.9, 0.26, 0.40, -0.12, 0.85, 0, sound.hop]];
    for (const [n, t0, px, py, pz, s, a, sfx] of things) {
      const o = p.prop(n, 0, 0, 0, s, a); o.visible = false; o.traverse((m) => { m.castShadow = false; });
      p.at(t0 - 0.7, () => frida.arms("reach", "rest")).at(t0, () => { frida.arms("point", "rest"); frida.hop(0.18); arc(p, o, from(), C.inside(py, px, pz), p.t, p.t + 0.75, { h: 0.75, end: () => { C.shake = p.t; p.glitter(o.position.clone().add(V(0, 0.15, 0.1)), 10); } }); });
      let j = -9; p.tap(o, () => { j = p.t; sfx(); }); p.tick((t) => { const k = (t - j) / 0.5; if (k >= 0 && k < 1.1) { const e = clamp(k), q = C.inside(py, px, pz); o.position.y = q.y + 4 * e * (1 - e) * 0.5; } });
    }
    // the teddy on the bed notices that everybody forgets it
    p.at(8.6, () => { frida.arms("hip"); frida.look = V(0.6, 1.4, 7); frida.set({ laugh: 0.8, nod: 1 }); }).at(10.2, () => { frida.set({ nod: 0 }); }).at(11.2, () => { p.hearts(teddy.position.clone().add(V(0, 0.45, 0.1)), "?", 1); }).at(15, () => p.hearts(teddy.position.clone().add(V(0, 0.45, 0.1)), "?", 1));
    p.spot(C.group, 0, 0.12, 0.42, 0.3, () => { C.shake = p.t; sound.rumble(); });
    return p.cam([-0.4, 2.0, 6.6, -0.5, 1.15, -0.2], [0.0, 2.1, 6.0, -0.35, 1.1, -0.1], 9, 34);
  },

  // ------------------------------------------------------------------ 3
  uku() {
    const p = new Page("room"); room(p, "roomBed", { curtain: "#ffb3d6" }); p.prop("rug", 0.4, 0.012, 1.0, 1.2); bed(p, -2.35, 0, -1.5, "frida", { girl: false });
    teddyWave(p, p.prop("teddy", -2.55, 0.86, -1.25, 1.3, 0.3)); p.prop("nightstand", -0.55, 0, -2.2); p.prop("lampBed", -0.55, 0.62, -2.2, 0.9); toy(p, p.prop("toybox", 3.7, 0, -1.5, 1.05, -0.5), sound.knock);
    const C = suitcase(p, { x: 0.95, z: 0.95, turn: -0.12, lid: 0.12 }), frida = p.girl("frida", { x: -0.35, z: 0.35, turn: 0.4, lo: true }).snap({ laugh: 0.2 }).arms("rest"); frida.look = V(0.65, 0.8, 2.2);
    const uku = p.girl("uku", { x: 0.95, y: 0.12, z: 0.82, turn: -0.1, onTap: () => { boo(); return false; } }).snap({ sit: 1, laugh: 0.8 }).arms("up"); let up = 0, now = 0;
    /** down into the case, lid shut, and out again */
    const boo = () => { if (p.t < 4 || p.t - boo.t < 2.2) { sound.giggle(uku.voice); return; } boo.t = p.t; up = 0; C.lid = 0; sound.thump(); p.at(p.t + 1.0, () => { C.shake = p.t; sound.giggle(uku.voice); }).at(p.t + 1.6, () => { up = 1; C.lid = 1; uku.arms("up").set({ laugh: 1 }); frida.hop(0.2); frida.set({ laugh: 1 }); }); }; boo.t = -9;
    p.tap(C.group, boo);
    p.tick((t, dt) => { now += (up - now) * (1 - exp(-dt * 9)); uku.at.y = lerp(-1.05, 0.13, now); uku.group.visible = now > 0.12; });
    // what he threw out lies about
    for (const [n, x, z, s, a, sfx] of [["soFolded", -1.45, 1.55, 1.1, 0.5, sound.puff], ["soSlippers", 2.25, 1.35, 1.25, -0.5, sound.squeak], ["ball", 2.55, 0.25, 0.95, 0, sound.hop]]) jumpy(p, p.prop(n, x, n === "ball" ? 0.26 : 0.02, z, s, a), sfx, null, 0.35);
    p.at(0.7, () => { C.shake = p.t; }).at(1.3, () => { frida.set({ wow: 0.7 }).arms("cheek"); }).at(1.7, () => { C.shake = p.t; frida.arms("reach", "rest"); }).at(2.7, () => { up = 1; C.lid = 1; p.glitter(C.inside(0.6), 24, 1.6); frida.hop(0.3); frida.arms("out"); frida.set({ wow: 1 }); }).at(4.4, () => { uku.arms("wave", "rest").set({ talk: 0.9, laugh: 0.2 }); }).at(5.2, () => { frida.set({ wow: 0, laugh: 1 }).arms("mouth", "hip"); }).at(8.2, () => { uku.set({ talk: 0, laugh: 0.9 }).arms("clap"); }).at(11, () => uku.arms("rest"));
    uku.look = V(0.2, 1.4, 6);
    return p.cam([0.2, 1.7, 5.6, 0.2, 0.85, 0.3], [0.1, 1.85, 5.0, 0.15, 0.98, 0.3], 6, 34);
  },

  // ------------------------------------------------------------------ 4
  signal() {
    const p = new Page("room"); room(p, "roomBed", { curtain: "#ffb3d6" }); p.prop("rug", 0.3, 0.012, 0.9, 1.25); bed(p, -2.6, 0, -1.6, "frida", { girl: false }); teddyWave(p, p.prop("teddy", -2.8, 0.86, -1.35, 1.3, 0.3));
    const ema = person(p, "ema", { x: 0.95, z: 0.1, turn: -0.5 }).snap({ laugh: 0.3 }).arms("rest", "wandUp"), frida = person(p, "frida", { x: -0.55, z: 0.35, turn: 0.35, lo: true }).snap({ sad: 0.35 }).arms("lap");
    const l = ema.hold("R", prop("lantern"), { at: [0, -0.30, 0.02], size: 1.0 }), B = handLight(p, l.obj, [0, 0.14, 0], 0.6, 0.55); ema.arms("rest", [0.36, 1.10, 0.2]); ema.snap();
    const by = V(0.9, 1.75, 2.0); frida.look = by; ema.look = frida.b.head; let n = 0;
    B.onFlash = () => { word(p, GOODNIGHT()[n % 3], l.obj.getWorldPosition(V(0, 0, 0)).add(V(-0.1, 0.62, 0.3)), 0.30, HUES[n++ % 3]); };
    p.tap(l.obj, () => { if (p.t - (l.t ?? -9) < 3) return; l.t = p.t; n = 0; sound.chime(); B.three(); }); p.tap(ema.group, () => { sound.giggle(ema.voice); n = 0; B.three(); });
    talk(p, frida, 0.4, 3.4, 0); p.at(3.6, () => { ema.set({ talk: 0.8 }).arms("point", [0.36, 1.10, 0.2]); }).at(7.6, () => { n = 0; B.three(); frida.set({ sad: 0, wow: 0.6 }); frida.arms("rest", "cheek"); }).at(10.8, () => { ema.set({ talk: 0, laugh: 0.6 }); ema.arms("rest", [0.36, 1.10, 0.2]); frida.set({ wow: 0, laugh: 0.9 }).arms("clap"); }).at(13, () => { frida.arms("rest"); });
    crowd(ema, frida);
    return p.cam([-0.2, 1.9, 6.8, 0.1, 1.35, 0], [0.1, 1.75, 5.4, 0.15, 1.38, 0.1], 7, 34);
  },

  // ------------------------------------------------------------------ 5
  road() {
    const p = new Page("gold").meadow({ seed: 61, clear: 7.5, castle: [-7.5, 0, -17, 0.95], flowers: 70 }); road(p, 0.7); p.shadowBox(6.5);
    miaHome(p, 6.6, -4.2, 1.35, -0.5); for (const x of [-5.4, -3.4, -1.4, 0.6, 2.6]) p.prop("fence", x, 0, -0.95, 0.8); toy(p, p.prop("lamp", 4.4, 0, -0.75, 1.1), sound.clink);
    const frida = p.girl("frida", { lo: true }).snap({ laugh: 0.35 }).arms("walk", "rest"), ema = person(p, "ema", {}).snap({ laugh: 0.3 });
    const T1 = 13; walk(p, frida, [-3.3, 1.0], [2.0, 1.0], 0, T1, { after: 0.9 }); walk(p, ema, [-2.5, 0.1], [2.85, 0.1], 0, T1, { after: 0.2 }); frida.pace = 0.95; ema.pace = 0.8;
    trail(p, frida); ema.look = frida.b.head; const ahead = V(0, 0, 0); frida.look = ahead; p.tick(() => ahead.set(frida.at.x + 1.9, 1.15, frida.at.z + 2.6));
    // the funny feeling in her tummy: small butterflies round it
    for (let i = 0; i < 3; i++) { const b = new THREE.Group(), L = prop("butterflyWing"), R = prop("butterflyWing"), o = i * 2.1; p.trash.push(...tint(L, "#6fc8ff"), ...tint(R, "#6fc8ff")); R.scale.x = -1; b.add(prop("butterfly"), L, R); b.scale.setScalar(0.001); p.add(b); p.tap(b, () => { sound.chime(); p.glitter(b.position, 8); }); p.tick((t) => { const f = sin(t * 15 + o) * 0.95 + 0.25, a = t * 1.7 + o; L.rotation.z = f; R.rotation.z = -f; b.position.set(frida.at.x + 0.42 + 0.30 * cos(a), 0.88 + 0.18 * sin(t * 2.3 + o * 2), frida.at.z + 0.42 + 0.16 * sin(a)); b.rotation.set(0.9, -a, 0, "YXZ"); b.scale.setScalar(max(0.001, 1.7 * smooth(3.4 + i * 0.5, 4.4 + i * 0.5, t))); }); }
    p.at(4.2, () => { frida.arm.L = () => [0.10, 0.80, 0.24]; frida.set({ laugh: 0, wow: 0.35, down: 0.5 }); }).at(7.4, () => { frida.set({ wow: 0, laugh: 0.5, down: 0 }); }).at(8.4, () => ema.set({ talk: 0.7 })).at(10.8, () => { ema.set({ talk: 0, laugh: 0.6 }); frida.arm.L = "walk"; });
    crowd(ema, frida);
    return p.tour([[0, 0.9, 1.7, 6.9, -2.0, 1.05, 0.5], [T1, 5.1, 1.6, 6.2, 2.3, 1.12, 0.3]], 34);
  },

  // ------------------------------------------------------------------ 6
  hug() {
    const p = new Page("gold").meadow({ seed: 62, clear: 7.5, castle: [-9.5, 0, -19, 0.9], flowers: 80 }); road(p, 1.0); p.shadowBox(6);
    miaHome(p, 1.9, -2.6, 1.5, -0.1); p.prop("hedge", 4.6, 0, -1.4, 1.1, -0.2); p.prop("tulips", 3.3, 0, 0.0, 1.2); p.prop("tulips", 0.1, 0, -0.55, 1.1);
    const ema = person(p, "ema", { x: -0.92, z: 0.9, turn: PI / 2 - 0.25 }).snap({ laugh: 0.4 }), frida = person(p, "frida", { x: 0.25, z: 1.0, turn: -PI / 2 + 0.4, lo: true }).snap({ laugh: 0.2 }), mia = p.girl("mia", { x: 2.05, z: 0.55, turn: -0.45, lo: true }).snap({ laugh: 0.6 }).arms("rest", "wave"), mum = person(p, "miaEma", { x: 2.95, z: 0.1, turn: -0.5, crown: false }).snap({ laugh: 0.4 }).arms("lap");
    const C = suitcase(p, { x: 1.05, z: 0.35, s: 0.68 }); C.group.rotation.set(0, 0, PI / 2); C.group.position.y = 0.42; C.group.position.x = 1.25; toy(p, C.group, sound.rumble);
    // three hugs, the last one is the longest
    const H = [[1.4, 2.7], [3.9, 5.2], [6.4, 9.2]], near = (t) => H.reduce((k, [a, b]) => max(k, smooth(a - 0.35, a, t) * (1 - smooth(b, b + 0.4, t))), 0), aL = around(p, ema, "L", frida, 0.10, 0.12, -0.16), aR = around(p, ema, "R", frida, -0.12, -0.02, -0.15), fL = around(p, frida, "L", ema, 0.10, -0.10, 0.02), fR = around(p, frida, "R", ema, -0.18, -0.08, 0.04);
    let was = false;
    p.tick((t) => {
      const k = near(t), on = k > 0.35; frida.at.x = lerp(0.32, -0.36, k); frida.at.z = lerp(1.0, 0.94, k); frida.want.tiptoe = on ? 1 : 0;
      if (on !== was) { was = on; if (on) { ema.arms(aL, aR); frida.arms(fL, fR); frida.set({ laugh: 0.5 }); p.hearts(frida.headPos().add(V(-0.1, 0.35, 0.2)), "❤️", 2); } else if (t < 10) { ema.arms("rest", "rest"); frida.arms("rest", "rest"); } }
      ema.bend = 0.42 * k; frida.want.walk = k > 0.05 && k < 0.9 ? 0.7 : 0;
    });
    ema.extra = (R, me) => { R("hips", 0.55 * me.bend); R("spine", 0.35 * me.bend); R("head", 0.1 * me.bend, 0, -0.35 * me.bend); }; frida.extra = (R) => { R("head", 0, 0, 0.22 * (ema.bend ?? 0) / 0.42); };
    H.forEach(([a], i) => p.at(a + 0.35, () => p.floatUp(String(i + 1), V(-0.45, 2.15, 1.3), 0.55)));
    // then Mum goes home and waves
    p.at(10.4, () => { ema.arms("wave", "rest"); frida.arms("wave", "rest"); frida.look = ema.b.head; });
    p.tick((t) => { if (t < 11) return; const k = clamp((t - 11) / 7), e = smooth(0, 0.08, k); ema.at.x = lerp(-0.92, -5.2, k); ema.at.z = lerp(0.9, 1.4, k); ema.group.rotation.y = lerp(PI / 2 - 0.25, -PI / 2 + 0.35, e); ema.want.walk = k > 0 && k < 1 ? 1 : 0; frida.group.rotation.y = lerp(-PI / 2 + 0.4, -0.95, e); });
    crowd(ema, frida, mia, mum);
    return p.tour([[0, 0.8, 1.7, 7.4, 0.7, 1.2, 0.4], [3, 0.1, 1.55, 5.6, 0.1, 1.25, 0.5], [9.6, 0.1, 1.55, 5.6, 0.1, 1.25, 0.5], [12.5, 0.6, 1.75, 7.8, 0.3, 1.2, 0.4]], 34);
  },

  // ------------------------------------------------------------------ 7
  supper() {
    const p = kitchen("roomEvening"); const T = [0, 0.78], TY = 0.745; p.prop("soTable", 0, 0, T[1]);
    const seat = (n, x, a) => { const c = p.prop("chairRoyal", x, 0, -0.1, 1.08, a), d = p.girl(n, { x, y: 0.56, z: -0.05, turn: a, lo: true }).snap({ sit: 1 }); d.chair = c; return d; };
    const frida = seat("frida", -0.68, 0.55), mia = seat("mia", 0.68, -0.55), mum = person(p, "miaEma", { x: 2.2, z: -0.55, turn: -0.5, crown: false }).snap({ laugh: 0.4 }).arms("lap"); mum.look = V(0, 1.2, 0);
    frida.arms([0.22, 0.79, 0.28], [0.22, 0.79, 0.28]).snap(); mia.arms([0.22, 0.79, 0.28], [0.22, 0.79, 0.28]).snap();
    const N = p.prop("soNoodles", 0, TY, 0.62, 1.35); steam(p, 0, TY + 0.18, 0.62, 4); for (const s of [-1, 1]) toy(p, p.prop("glassMilk", s * 0.78, TY, 0.75, 1.05), sound.clink);
    // one string of spaghetti from mouth to mouth: long and in the plate at first, then shorter and shorter
    const n = 40, m = 7, geo = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * m * 3), nor = new Float32Array((n + 1) * m * 3), idx = [], mat = new THREE.MeshPhysicalMaterial({ color: "#ffd66e", roughness: 0.35, clearcoat: 0.6 }); p.trash.push(geo, mat);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); idx.push(a, a + m, b, b, a + m, b + m); }
    geo.setIndex(idx); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); const string = p.add(new THREE.Mesh(geo, mat)); string.frustumCulled = false; string.castShadow = true;
    let t0 = 0.8, D = 5.4, kissed = false; const A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), q = V(0, 0, 0), tan = V(0, 0, 0), U = V(0, 0, 0), W = V(0, 0, 0);
    const pull = () => smooth(0, 1, clamp((p.t - t0) / D));
    p.tick((t) => {
      const k = pull(), x = lerp(0.68, 0.312, smooth(0.25, 1, k)), turn = lerp(0.55, 1.42, smooth(0.0, 0.7, k)), busy = k > 0.01 && k < 1;
      for (const [d, s] of [[frida, -1], [mia, 1]]) { d.at.x = s * x; d.group.rotation.y = -s * turn; d.chair.position.x = s * (x + 0.10 * sin(turn)); d.chair.rotation.y = -s * turn; d.want.wow = k < 0.98 ? 0.55 + (busy ? 0.3 * sin(t * 11) : 0) : 0; d.lean = 0.10 * smooth(0.6, 1, k); }
      if (k >= 1 && !kissed) { kissed = true; sound.bump(); for (const d of [frida, mia]) { d.set({ laugh: 1, wow: 0 }).arms("up"); } p.hearts(V(0, 1.45, 0.3), "❤️", 5); p.glitter(V(0, 1.3, 0.3), 24, 1.4); mum.set({ laugh: 1 }).arms("cheek"); }
      if (k > 0.55 && !kissed) for (const d of [frida, mia]) { d.look = null; d.set({ sit: 1 }); }
    });
    for (const d of [frida, mia]) { d.extra = (R, me) => { R("spine", me.lean ?? 0); if (!kissed || p.t - t0 < D + 1.2) { const b = me.b.head.rotation; b.y *= 0.2; b.x = 0; } }; d.look = V(0, 1.15, 0.6); }
    p.after = (t) => {
      const k = pull(); string.visible = !(kissed && t > t0 + D + 0.35); if (!string.visible) return;
      frida.b.head.localToWorld(A.set(0, 0.092, 0.205)); mia.b.head.localToWorld(B.set(0, 0.092, 0.205)); const sag = lerp(0.47, 0.0, smooth(0, 0.96, k)); C.lerpVectors(A, B, 0.5); C.y -= sag * 1.75; C.z += 0.22 * (1 - k);
      for (let i = 0; i <= n; i++) {
        const u = i / n, a = (1 - u) ** 2, b = 2 * u * (1 - u), c = u * u; q.set(a * A.x + b * C.x + c * B.x, a * A.y + b * C.y + c * B.y + 0.007 * sin(u * 26 - t * 14) * (1 - k), a * A.z + b * C.z + c * B.z);
        tan.set(2 * (1 - u) * (C.x - A.x) + 2 * u * (B.x - C.x), 2 * (1 - u) * (C.y - A.y) + 2 * u * (B.y - C.y), 0.0001).normalize(); U.set(0, 0, 1); W.crossVectors(tan, U).normalize();
        for (let j = 0; j < m; j++) { const e = (j / m) * PI * 2, o = (i * m + j) * 3; for (const [c_, ax] of [[0, "x"], [1, "y"], [2, "z"]]) { const v = W[ax] * cos(e) + U[ax] * sin(e); nor[o + c_] = v; pos[o + c_] = q[ax] + v * 0.0125; } }
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    };
    const again = () => { sound.slurp(); if (kissed && p.t > t0 + D + 2.5) { kissed = false; t0 = p.t + 0.9; D = 3.4; for (const d of [frida, mia]) { d.arms([0.22, 0.79, 0.28], [0.22, 0.79, 0.28]).set({ laugh: 0 }); d.look = V(0, 1.15, 0.6); } mum.arms("lap").set({ laugh: 0.4 }); } };
    p.tap(N, again); p.tap(frida.group, again); p.tap(mia.group, again);
    p.at(9.5, () => { for (const d of [frida, mia]) if (kissed) d.arms("rest"); });
    return p.tour([[0, 0.2, 1.9, 5.6, 0.1, 1.2, 0], [5.6, 0, 1.6, 3.7, 0, 1.26, 0.1], [8.4, 0, 1.6, 3.7, 0, 1.26, 0.1], [11, 0.35, 1.8, 5.0, 0.25, 1.22, 0]], 34);
  },

  // ------------------------------------------------------------------ 8
  wash() {
    const p = new Page("roomEvening"); room(p, "toothBath", { curtain: "#bfe6ff" }); p.prop("toothTowels", -3.1, 0, -1.9, 1.05); p.prop("plant", 3.7, 0, -1.8, 0.95); p.prop("toothMat", 0, 0.01, 0.35, 1.7);
    const S = p.prop("soBasin", 0, 0, 0.1, 1.16), frida = person(p, "fridaPj", { x: -0.95, z: 0.35, turn: 0.42 }).snap({ laugh: 0.2 }), mia = person(p, "miaPj", { x: 0.98, z: 0.35, turn: -0.42 }).snap({ laugh: 0.4 });
    // water from the mouth of the fish
    const drops = Array.from({ length: 26 }, (_, i) => p.puff(0, 0, 0, 0.09, i % 3 ? "#d3f1ff" : "#ffffff", 0.75)); let spit = -9;
    p.tick((t) => drops.forEach((m, i) => { const k = (t * 1.5 + i / 26) % 1, far = 0.17 + (t - spit < 1.3 ? 1.35 * sin(((t - spit) / 1.3) * PI) : 0), up = far > 0.3 ? 0.35 : 0.03; m.position.set(0.012 * sin(i * 9), 1.23 + 4 * k * (1 - k) * up - k * k * (far > 0.7 ? 0.5 : 0.42), 0.12 + far * k); m.scale.setScalar(0.05 + 0.035 * k); }));
    p.spot(S, 0, 1.05, -0.2, 0.26, () => { spit = p.t; sound.splash(); for (const d of [frida, mia]) { d.set({ laugh: 1 }); } p.at(p.t + 1.3, () => { frida.set({ laugh: 0.3 }); mia.set({ laugh: 0.4 }); }); });
    for (const [d, n, off] of [[frida, "toothBrushPink", 0], [mia, "toothBrushBlue", 0.4]]) {
      d.hold("R", prop(n), { up: [0, -0.35, -0.94], front: [0, 0.94, -0.35], size: 1.35, at: [0, 0, 0.03] });
      const f = prop("toothFoam"); f.position.set(-0.030, 0.062, 0.188); d.b.head.add(f); d.scrub = 1; p.tick((t) => f.scale.set((0.9 + 0.12 * sin(t * 7)) * smooth(0.5, 3, t) + 0.001, (0.9 + 0.12 * cos(t * 6)) * smooth(0.5, 3, t) + 0.001, 1));
      d.arms("hip", (t) => [0.315 + 0.022 * cos((t + off) * 9) * d.scrub, 1.055 + 0.022 * sin((t + off) * 11) * d.scrub, 0.315]).snap();
    }
    p.at(1.2, () => { frida.look = V(0, 1.15, 0.1); frida.set({ wow: 0.5 }); }).at(4.6, () => { frida.look = null; frida.set({ wow: 0, laugh: 0.3 }); });
    toy(p, p.prop("toothDuck", 1.85, 0, -0.35, 2.4, -0.4), sound.quack); foamBubbles(p, 0, 0.95, 0.6, 9, 1.1);
    const sheen = p.puff(0, 2.0, -2.5, 3, "#dff4ff", 0.08, true); void sheen;
    const cat = new Cat(p, { x: -1.75, z: -0.45, turn: 0.55, size: 1.3 }); cat.look = V(0, 1.2, 0.6);
    return p.cam([0.4, 1.75, 5.8, 0, 1.2, 0.2], [-0.1, 1.65, 4.6, 0, 1.2, 0.2], 7, 34);
  },

  // ------------------------------------------------------------------ 9
  pillows() {
    const p = new Page("roomEvening"); room(p, "soRoom", { curtain: SKY }); p.prop("soRug", 0.1, 0.012, 0.8, 1.2); p.prop("soBed", -2.75, 0, -1.65); const bl = p.prop("blanket", -2.75, 0, -1.65); p.trash.push(...tint(bl, COLOUR.mia)); p.prop("soNight", -0.75, 0, -2.2); lampOn(p, -0.75, 0.62, -2.2); toy(p, p.prop("toybox", 3.75, 0, -1.55, 1.05, -0.5), sound.knock);
    const frida = person(p, "fridaPj", { x: -1.35, z: 0.75, turn: 0.95 }).snap({ laugh: 0.9 }), mia = person(p, "miaPj", { x: 1.35, z: 0.75, turn: -0.95 }).snap({ laugh: 0.9 }); frida.look = mia.b.head; mia.look = frida.b.head;
    const F = feathers(p, 90, undefined, 4.6), P = ["soPillowA", "soPillowB"].map((n) => { const o = p.prop(n, 0, 0, 0, 1.0); return { o, at: null }; }), v = V(0, 0, 0);
    // two pillows go to and fro; whoever is hit hops back
    const side = [frida, mia], rest = (i) => side[i].group.localToWorld(v.set(0, 0.80, 0.40)), st = P.map((q, i) => ({ who: i, t0: 1.5 + i * 1.2, fly: false }));
    p.tick((t) => P.forEach((q, i) => {
      const s = st[i], me = side[s.who], other = side[1 - s.who];
      if (!s.fly && t >= s.t0) { s.fly = true; s.f = t; s.a = rest(s.who).clone(); me.arms("reach"); }
      if (s.fly) {
        const k = clamp((t - s.f) / 0.62), b = other.headPos(V(0, 0, 0)); q.o.position.lerpVectors(s.a, b, k); q.o.position.y += 4 * k * (1 - k) * 0.55; q.o.rotation.set(k * 5, 0, k * 7 * (s.who ? -1 : 1));
        if (k >= 1) { s.fly = false; s.who = 1 - s.who; s.t0 = t + 1.7 + 0.25 * i; s.fell = t; other.pushed = t; other.hop(0.16); other.arms("up"); if (t > 4) F.burst(q.o.position, 8); p.glitter(q.o.position, 6); }
      } else { const h = rest(s.who), k = smooth(0.35, 0.9, t - (s.fell ?? -9)); q.o.position.lerpVectors(side[s.who].headPos(V(0, 0, 0)).add(V(0, 0.1, 0.15)), h, k); q.o.rotation.set(0.1 * sin(t * 3), side[s.who].group.rotation.y, 0.1 * sin(t * 4)); if (k > 0.3) side[s.who].arms([0.20, 0.76, 0.30], [0.20, 0.76, 0.30]); }
    }));
    for (const [d, s] of [[frida, -1], [mia, 1]]) { d.x0 = d.at.x; p.tick((t) => { const k = t - (d.pushed ?? -9); d.at.x = d.x0 + (k < 0.8 ? s * 0.16 * sin((k / 0.8) * PI) : 0); }); }
    // a tap on a pillow: feathers
    for (const q of P) p.tap(q.o, () => { sound.thump(); F.burst(q.o.position, 16); }); p.miss = (ray) => { sound.puff(); F.burst(ray.at(5.2, V(0, 0, 0)), 9); };
    p.at(4.6, () => { F.burst(V(0, 1.7, 0.7), 26); });
    const cat = new Cat(p, { x: 0.1, z: 0.35, turn: 0, size: 1.3 }); cat.look = V(0, 2.2, 2.6); const hat = prop("soFeather"); hat.position.set(0.02, 0.145, 0.04); hat.rotation.set(-1.2, 0, 0.5); hat.scale.setScalar(0.001); cat.b.head.add(hat); p.tick((t) => hat.scale.setScalar(max(0.001, 1.1 * smooth(7, 7.3, t)))); p.at(7.3, () => cat.hop());
    return p.cam([0, 1.9, 7.4, 0, 1.3, 0], [0.1, 1.7, 5.7, 0, 1.22, 0.3], 6, 34);
  },

  // ------------------------------------------------------------------ 10
  fort() {
    const p = new Page("roomEvening"); room(p, "soRoom", { curtain: SKY }); p.shadowBox(4.8, 0, 0); toy(p, p.prop("toybox", 3.75, 0, -1.55, 1.05, -0.5), sound.knock); p.prop("bookcase", -3.6, 0, -2.2, 0.95);
    const F = fortress(p, 0, -0.75), frida = person(p, "fridaPj", { x: -2.35, z: 0.35, turn: 0.75 }).snap({ laugh: 0.5 }), mia = person(p, "miaPj", { x: 2.35, z: 0.35, turn: -0.75 }).snap({ laugh: 0.6 });
    // the blankets go up
    let bump = -9; p.tick((t) => { const k = smooth(0.8, 3.0, t), w = t - bump; F.scale.set(1, lerp(0.07, 1, k) * (1 + (t > 3 && t < 4 ? 0.04 * sin((t - 3) * 14) * (4 - t) : 0) + (w < 0.8 ? 0.05 * sin(w * 18) * (0.8 - w) : 0)), 1); });
    frida.arms("rest", "rest"); p.tick((t) => { if (t < 3.2) { const y = lerp(0.62, 1.25, smooth(0.8, 3, t)); frida.arm.L = [0.24, y, 0.28]; mia.arm.R = [0.24, y, 0.28]; frida.want.tiptoe = mia.want.tiptoe = t > 2 ? 1 : 0; } });
    p.at(3.3, () => { p.glitter(V(0, 2.0, 0.2), 40, 2); for (const d of [frida, mia]) { d.set({ laugh: 1, tiptoe: 0 }).arms("up"); d.hop(0.35); } }).at(4.6, () => { frida.arms("rest"); mia.arms("rest"); });
    // and everybody goes in
    for (const [d, s, t0] of [[frida, -1, 4.8], [mia, 1, 5.4]]) { const a = [s * 2.35, 0.35], m = [s * 1.05, 0.75], b = [s * 0.62, -0.35]; p.tick((t) => { if (t < t0) return; const k1 = clamp((t - t0) / 1.3), k2 = clamp((t - t0 - 1.3) / 0.8); d.at.x = lerp(lerp(a[0], m[0], k1), b[0], k2); d.at.z = lerp(lerp(a[1], m[1], k1), b[1], k2); d.want.walk = k2 < 1 ? 1 : 0; d.at.y = 0.10 * smooth(0, 0.4, k2) + (k2 >= 1 ? 0.08 * d.now.sit : 0); d.group.rotation.y = k1 < 1 ? lerp(-s * 0.75, -s * 1.1, k1) : lerp(-s * 1.1, -s * 0.2, k2 >= 1 ? smooth(t0 + 2.1, t0 + 2.6, t) : 0) ; if (k2 >= 1) d.want.sit = 1; }); d.extra = (R, me) => { const k = me.now.sit; R("shinL", -0.95 * k); R("shinR", -0.95 * k); R("footL", -0.35 * k); R("footR", -0.35 * k); }; }
    const cat = new Cat(p, { size: 1.15 }).path([[0, 3.4, 0, 1.5], [6.0, 3.4, 0, 1.5], [8.4, 0.35, 0, 1.15], [8.9, 0.0, 0.10, 0.02]]).face(9, 0);
    p.at(9, () => { frida.arms("clap"); frida.look = cat.b.head; mia.look = cat.b.head; mia.arms("lap"); }).at(11, () => { frida.arms("rest", "wave"); frida.look = mia.look = null; });
    p.tap(F, () => { bump = p.t; sound.puff(); p.glitter(V(0, 1.9, 0.1), 16); });
    return p.tour([[0, 0.3, 1.9, 7.6, 0, 1.15, -0.3], [7, 0.2, 1.8, 7.0, 0, 1.15, -0.3], [11, 0, 1.55, 5.0, 0, 1.0, -0.4]], 34);
  },

  // ------------------------------------------------------------------ 11
  shadow() {
    const p = new Page("roomEvening"); room(p, "soRoom", { curtain: SKY }); p.shadowBox(4, 0, 0); const D = dimmer(p).set(0.55); void D;
    const F = fortress(p, 0, -0.75, 1), S = shadows(p, F); torchLight(p, F, 0, 0.62);
    const frida = sitDown(person(p, "fridaPj", { x: -1.18, z: -0.1, turn: 0.75, onTap: () => { show(0); return false; } }), 0.18).snap({ laugh: 0.5 }).arms("rest", "rest"), mia = sitDown(person(p, "miaPj", { x: 1.18, z: -0.1, turn: -0.75, onTap: () => { show(1); return false; } }), 0.18).snap({ laugh: 0.5 }).arms("rest");
    const rabbit = S.rabbit(-0.36, -0.20, 0.80), bird = S.bird(0.36, 0.0, 0.85), cat = S.cat(0.0, -0.12, 0.86); let big = false;
    const show = (i) => { if (big) { cat.hop(); sound.bump(); for (const d of [frida, mia]) d.hop(0.08); return; } const q = [rabbit, bird][i], d = [frida, mia][i]; q.want = 1; q.hop(); (i ? sound.whee : sound.hop)(); d.set({ laugh: 1 }); d.arms(...(i ? ["high", "high"] : ["rest", "high"])); };
    p.tap(rabbit, () => show(0)); p.tap(bird, () => show(1)); p.tap(cat, () => { cat.hop(); sound.purr(); });
    p.at(1.6, () => { rabbit.want = 1; frida.arms("rest", () => [0.20, 1.18, 0.24]); frida.set({ laugh: 0.9 }); }).at(4.4, () => { bird.want = 1; mia.arms((t) => [0.10 + 0.05 * sin(t * 6.5), 1.16, 0.24]); mia.set({ laugh: 0.9 }); frida.look = bird; })
      .at(7.4, () => { big = true; rabbit.want = bird.want = 0; }).at(8.0, () => { cat.want = 1; for (const d of [frida, mia]) { d.look = cat; d.set({ laugh: 0, wow: 1 }).arms("cheek"); d.hop(0.1); } }).at(11.5, () => { for (const d of [frida, mia]) d.arms("mouth"); });
    p.tick((t) => { if (t > 8) for (const [d, s] of [[frida, -1], [mia, 1]]) { d.at.x += (s * (1.05 + 0.0) - d.at.x) * 0.02; d.want.wow = 0.8 + 0.15 * sin(t * 7); } });
    return p.cam([0, 1.65, 5.4, 0, 1.12, -0.5], [0, 1.5, 4.5, 0, 1.08, -0.6], 9, 34);
  },

  // ------------------------------------------------------------------ 12
  nurru() {
    const p = new Page("roomEvening"); room(p, "soRoom", { curtain: SKY }); p.shadowBox(4, 0, 0); dimmer(p).set(0.66);
    const F = fortress(p, 0, -0.75, 1), S = shadows(p, F); torchLight(p, F, 0.42, 1.15).rotation.y = PI + 0.5;
    const frida = sitDown(person(p, "fridaPj", { x: -1.0, z: -0.15, turn: 0.4 }), 0.18).snap({ wow: 0.9 }).arms("cheek"), mia = sitDown(person(p, "miaPj", { x: 1.0, z: -0.15, turn: -0.4 }), 0.18).snap({ wow: 0.6 }).arms("cheek"), big = S.cat(0, -0.10, 0.84); big.want = big.now = 1;
    const cat = new Cat(p, { x: 0, y: 0.10, z: -0.12, size: 1.2 }); frida.look = mia.look = cat.b.head; cat.look = V(0, 1.2, 6);
    p.tap(cat.group, () => { cat.hop(); big.hop(); sound.meow(); p.hearts(cat.at(0.4), "❤️", 3); }); p.tap(big, () => { cat.hop(); big.hop(); sound.meow(); });
    p.at(1.2, () => { cat.hop(); big.hop(); }).at(2.4, () => { for (const d of [frida, mia]) { d.set({ wow: 0, laugh: 1 }); d.look = V(0, 1.3, 6); } frida.arms("lap"); mia.arms("clap"); }).at(4.2, () => { cat.set({ wave: 1 }); }).at(6.4, () => cat.set({ wave: 0 })).at(6.6, () => { frida.arms("lap", around(p, frida, "R", frida, -0.05, -0.12, 0.2)); });
    for (const [d, s] of [[frida, 1], [mia, -1]]) { const old = d.extra; d.extra = (R, me, t) => { old(R, me, t); const k = me.now.laugh * smooth(2.6, 3.6, t); R("spine", (0.12 + 0.10 * sin(t * 8)) * k); R("head", -0.12 * k, 0, s * 0.12 * sin(t * 4) * k); }; }
    p.at(10, () => { for (const d of [frida, mia]) d.set({ laugh: 0.7 }); cat.set({ purr: 1 }); cat.look = frida.b.head; });
    return p.cam([0, 1.35, 3.6, 0, 0.85, -0.3], [0, 1.45, 4.6, 0, 1.0, -0.4], 5, 34);
  },

  // ------------------------------------------------------------------ 13
  goodnight() {
    const p = new Page("roomEvening"), D = dimmer(p, true), G = bedroom(p, { mia: { sleep: 0 }, frida: { sleep: 0 } }), { lamp } = G; G.mia.girl.set({ laugh: 0.3 }); G.frida.girl.set({ laugh: 0.3 });
    p.prop("stool", 0.95, 0, -0.62, 1.25); const mum = person(p, "miaEma", { x: 0.92, y: 0.56, z: -0.52, turn: -0.35, crown: false }).snap({ sit: 1, laugh: 0.2, down: 0.5, talk: 0.5 }).arms("book"); mum.snap();
    const it = mum.hold("L", prop("bookOpen"), { up: [0, 0.75, -0.66], front: [0, 0.66, 0.75], size: 0.72, at: [-0.14, 0.02, 0.04] }); p.tap(it.obj, () => { sound.puff(); p.glitter(it.obj.getWorldPosition(V(0, 0, 0)), 14); });
    G.mia.girl.look = mum.b.head; G.frida.girl.look = V(0.7, 1.9, 5);
    const off = () => { lamp.on = 0; D.want = 0.52; p.sunSprite && (p.sunSprite.visible = false); };
    p.at(5.0, () => { mum.set({ talk: 0, down: 0, laugh: 0.4 }); it.obj.visible = false; mum.arms("rest"); }).at(5.4, () => { mum.arms("rest", "wave"); mum.look = G.frida.girl.b.head; }).at(6.4, () => { mum.set({ talk: 0.7 }); }).at(8.0, () => { mum.set({ talk: 0 }); mum.arms("hush", "rest"); mum.look = V(0, 1.5, 6); }).at(8.4, off).at(10.5, () => { G.mia.girl.set({ sleep: 1 }); mum.arms("lap"); mum.look = G.mia.girl.b.head; });
    curl(p, 1.72, 0.03, 1.15, -0.4);
    p.tap(G.clock, () => sound.tick());
    return p.cam([0.5, 2.4, 6.8, -0.4, 0.95, -0.4], [0.05, 2.15, 5.6, -0.35, 0.92, -0.4], 8, 34);
  },

  // ------------------------------------------------------------------ 14
  awake() {
    const p = new Page("roomNight"), G = bedroom(p, { frida: { sleep: 0 }, lamp: 0, hour: 9 }), f = G.frida.girl; zzz(p, BED[0] - 0.75, 1.35, BED[1] + 0.3, 0.32, 2.2);
    f.set({ wow: 0 }); f.look = V(1.6, 2.9, 3.5);
    p.at(3.5, () => { f.look = V(0.5, 1.5, 6); }).at(6, () => { f.look = V(1.5, 3.0, 2.5); }).at(8.5, () => { f.look = V(-0.3, 1.2, 5); f.set({ sad: 0.5 }); }).at(12, () => { f.look = V(1.4, 2.4, 4); });
    const ring = p.puff(0.62, 2.5, -2.4, 1.6, "#cfe0ff", 0.12, true); p.tick((t) => { ring.material.opacity = 0.10 + 0.05 * (1 - (t % 1)); ring.scale.setScalar(1.3 + 0.5 * (t % 1)); });
    p.puff(MATTRESS[0] - 0.7, 0.75, MATTRESS[1] + 0.2, 2.2, "#c4d4ff", 0.13, true); curl(p, 1.72, 0.03, 0.6, -0.4);
    return p.tour([[0, 0.7, 2.1, 5.6, 0, 1.25, -0.6], [4, 0.4, 1.9, 4.6, -0.15, 1.05, -0.4], [9, -0.45, 1.45, 3.4, -0.65, 0.66, 0.4]], 34);
  },

  // ------------------------------------------------------------------ 15
  miss() {
    const p = new Page("roomNight"), G = bedroom(p, { frida: { girl: false }, lamp: 0, hour: 9.3 }); void G;
    const f = p.girl("fridaPj", { x: -0.75, z: 0.62, turn: 0.95, onTap: () => { comfort(); return false; } }); sitDown(f, 0.26, 1.02).snap({ sad: 0.8 }).arms("lap"); f.snap(); pout(f); f.look = V(0.2, 0.9, 5);
    // tears: tap = the reader strokes her, a heart, she smiles a little
    const comfort = () => { sound.chime(); p.hearts(f.headPos(), "❤️", 3); f.set({ sad: 0.2, laugh: 0.12 }); p.at(p.t + 2.4, () => f.set({ sad: 0.8, laugh: 0 })); };
    const mat = new THREE.MeshPhysicalMaterial({ color: "#bfe6ff", roughness: 0.05, transparent: true, opacity: 0.85, clearcoat: 1 }), geo = new THREE.SphereGeometry(1, 14, 10); p.trash.push(mat, geo);
    for (const [s, off] of [[1, 0], [-1, 1.7]]) { const m = new THREE.Mesh(geo, mat); f.b.head.add(m); p.tick((t) => { const k = ((t + off) % 3.6) / 3.6, on = t > 4.4 ? smooth(0, 0.2, k) * (1 - smooth(0.86, 1, k)) : 0, y = lerp(0.178, 0.085, smooth(0.25, 1, k)); m.position.set(s * lerp(0.083, 0.105, k), y, 0.186 - 1.2 * (0.17 - y) ** 2 - 0.012 * k); m.scale.set(0.0095 * on + 1e-4, 0.0125 * on + 1e-4, 0.006 * on + 1e-4); }); }
    // she looks for it: left, right, under the pillow
    p.at(0.6, () => { f.look = V(-2.4, 0.3, 1.2); f.arms("rest", "point"); }).at(2.0, () => { f.look = V(1.2, 0.2, 1.6); f.arms("point", "rest"); }).at(3.4, () => { f.look = V(0.2, 0.8, 5); f.arms("cheek", "lap"); f.set({ down: 0.4 }); });
    const B = bubble(p, { x: 0.72, y: 1.40, z: 0.3, r: 0.46, t0: 3.6, back: "toothSky", to: (v) => f.b.head.localToWorld(v.set(0.12, 0.3, 0.15)), onTap: () => { sound.squeak(); wave = p.t; } }); let wave = -9;
    B.put("bed", 0.12, -0.72, 0.12, 0.52); const bl = B.put("blanket", 0.12, -0.72, 0.12, 0.52); p.trash.push(...tint(bl, COLOUR.frida)); const T = B.put("teddy", 0.05, -0.32, 0.30, 1.35); p.tick((t) => { T.rotation.z = 0.05 * sin(t * 1.5) + (t - wave < 1.2 ? 0.3 * sin((t - wave) * 12) * (1.2 - t + wave) : 0); });
    p.puff(-0.7, 0.95, 1.1, 2.0, "#c4d4ff", 0.10, true); curl(p, 1.95, 0.03, 0.4, -0.4);
    return p.cam([0.5, 1.6, 4.9, 0, 1.0, 0.3], [0.15, 1.45, 3.7, 0.02, 1.08, 0.4], 6, 34);
  },

  // ------------------------------------------------------------------ 16
  comfort() {
    const p = new Page("roomNight"), G = bedroom(p, { mia: { girl: false }, frida: { girl: false, blanket: false }, lamp: 0, hour: 9.5 }); void G;
    const [mx, mz] = MATTRESS, frida = sitDown(person(p, "fridaPj", { x: mx - 0.24, z: mz + 0.32, turn: 0.12 }), 0.20, 0.72).snap({ sad: 0.8 }).arms("lap"), mia = person(p, "miaPj", {}).snap({ laugh: 0.1 }); frida.snap(); pout(frida); frida.look = V(0, 0.6, 4);
    mia.extra = (R, me) => { const k = me.now.sit; R("shinL", -0.72 * k); R("shinR", -0.72 * k); }; mia.at.set(1.9, 0, 0.5);
    p.tick((t) => { const k = clamp((t - 0.4) / 2.0), e = clamp((t - 2.5) / 0.6); mia.at.x = lerp(1.9, mx + 0.36, k); mia.at.z = lerp(0.9, mz + 0.55, smooth(0, 0.6, k)) - 0.23 * e; mia.want.walk = k < 1 && k > 0 ? 1 : 0; mia.group.rotation.y = lerp(-PI / 2 + 0.2, -0.15, e); mia.want.sit = e > 0 ? 1 : 0; mia.at.y = 0.20 * mia.now.sit; });
    const arm = around(p, mia, "R", frida, -0.12, 0.10, -0.03), hand = around(p, mia, "L", frida, 0.16, -0.10, 0.17);
    p.at(2.6, () => { mia.look = frida.b.head; frida.look = mia.b.head; }).at(3.4, () => { mia.set({ talk: 0.6 }); mia.arms("hold", arm); }).at(7.8, () => { mia.set({ talk: 0, laugh: 0.4 }); mia.arms(hand, arm); mia.look = frida.look = null; lean = 1; frida.set({ sad: 0.25, laugh: 0.15 }); p.hearts(frida.headPos(), "❤️", 3); }).at(10, () => frida.set({ sad: 0, laugh: 0.3 }));
    let lean = 0, l = 0; p.tick((t, dt) => { l += (lean - l) * (1 - exp(-dt * 3)); }); const fe = frida.extra, me0 = mia.extra; frida.extra = (R, me, t) => { fe(R, me, t); R("spine", 0, 0, -0.10 * l); R("head", 0.05 * l, 0, -0.24 * l); }; mia.extra = (R, me, t) => { me0(R, me, t); R("spine", 0, 0, 0.10 * l); R("head", 0.05 * l, 0, 0.24 * l); };
    for (const d of [frida, mia]) p.tap(d.group, () => { sound.chime(); p.hearts(d.headPos(), "❤️", 4); });
    // Mia remembers: she was sad at Grandma's
    const cat = new Cat(p, { x: 1.35, z: 1.35, turn: -0.6 }); cat.look = frida.b.head; p.at(9.4, () => { cat.set({ purr: 1 }); }); p.puff(mx, 0.95, mz + 0.6, 2.4, "#c4d4ff", 0.12, true);
    return p.cam([0.5, 1.6, 5.2, 0.1, 0.95, 0.4], [0.1, 1.35, 3.5, 0.06, 0.98, 0.5], 8, 34);
  },

  // ------------------------------------------------------------------ 17
  window() {
    const p = new Page("night").meadow({ seed: 71, clear: 9, castle: [-7.6, 0.9, -19, 0.95, 0.25], flowers: 60 }); p.stars(150); p.moon(-1.6, 11.5, -40, 1.7); p.shadowBox(6, 1, 0);
    const a = -0.62, W = new THREE.Group(); W.position.set(1.65, -0.45, 0.35); W.rotation.y = a; p.add(W); const wall = prop("soWallMia"); wall.traverse((o) => { o.castShadow = false; }); W.add(wall); W.add(p.puff(0, 1.95, -0.9, 3.2, "#ffc476", 0.28, true));
    const frida = person(p, "fridaPj", { x: -0.42, y: 0.62, z: -0.42, turn: -0.05, onTap: () => { blink(); return false; } }).snap({ wow: 0.6 }), mia = person(p, "miaPj", { x: 0.42, y: 0.62, z: -0.46, turn: -0.15, onTap: () => { blink(); return false; } }).snap({ laugh: 0.4 }); W.add(frida.group, mia.group);
    const C = V(-7.6 + 0.45, 0.9 + 4.75, -19 + 1.6), far = beacon(p, C.x, C.y, C.z, 1.5); lit(p, [[-9.9, 4.4, -18], [-6.2, 3.4, -17], [-4.6, 5.0, -18.4]], 0.7);
    const to = frida.hold("R", prop("soTorch"), { up: [0, 1, 0], front: [-0.55, 0.12, 0.8], size: 1.15, at: [0, 0.0, 0.05] }), near = handLight(p, to.obj, [0, 0, 0.16], 0.55); frida.arms("rest", [0.24, 0.93, 0.33]); mia.arms("rest", "cheek"); frida.snap(); mia.snap();
    frida.look = mia.look = C; let n = 0, mine = 0, busy = -9;
    far.onFlash = () => { n = (n % 3) + 1; word(p, String(n), C.clone().add(V(-0.3, 1.2, 1)), 1.5, HUES[n - 1]); };
    // the castle blinks three times by itself; the reader blinks back: anywhere on the page
    const blink = () => { near.flash(); sound.tick(); mine++; frida.set({ wow: 0, laugh: 0.7 }); if (mine % 3 === 0 && p.t - busy > 3.4) { busy = p.t; p.at(p.t + 0.9, () => { n = 0; sound.chime(); far.three(); mia.hop(0.06); frida.set({ laugh: 1 }); }).at(p.t + 3.9, () => p.hearts(frida.headPos(), "❤️", 4)); } };
    p.miss = blink; p.tap(wall, blink); p.tap(p.spot(p.scene, C.x, C.y - 1.6, C.z, 3.2, blink) && far.core, blink);
    p.at(3.2, () => { n = 0; far.three(); }).at(6.4, () => { frida.set({ wow: 0, laugh: 0.9 }); mia.set({ laugh: 0.9 }); mia.arms("rest", "point"); frida.look = mia.look = V(1.2, 1.9, 9); }).at(8.0, () => { frida.look = mia.look = C; }).at(8.2, () => { near.three(); }).at(12.4, () => { if (!mine) { n = 0; far.three(); } }).at(16, () => { if (!mine) near.three(); });
    const q = new Cat(p, { size: 0.95, parent: W, x: 0.93, y: 1.24, z: 0.12 }); q.look = C;
    return p.cam([1.2, 1.9, 8.6, -0.6, 2.0, -1], [0.75, 1.75, 6.6, -0.35, 1.85, -1], 6, 36);
  },

  // ------------------------------------------------------------------ 18
  home() {
    const p = new Page("night").meadow({ seed: 72, clear: 9, flowers: 0 }); p.stars(150); p.moon(4.5, 11, -40, 1.7); p.shadowBox(6, -1, 0);
    const W = new THREE.Group(); W.position.set(-1.65, -0.45, 0.35); W.rotation.y = 0.62; p.add(W); const wall = prop("soWallCastle"); wall.traverse((o) => { o.castShadow = false; }); W.add(wall); W.add(p.puff(0, 1.95, -0.9, 3.2, "#ffc476", 0.28, true));
    const C = V(5.6, 2.35, -11.6); p.prop("houseMia", 5.6, 0.35, -13.2, 1.35, -0.2); p.prop("houseLenna", 9.6, 0.4, -17, 1.2, -0.3); p.prop("houseKertu", 2.2, 0.4, -18, 1.2, 0.2); lit(p, [[9.4, 1.8, -15.3], [2.4, 1.8, -16.4]], 0.7);
    const ema = person(p, "ema", { x: 0.36, y: 0.12, z: -0.52, turn: 0.1, onTap: () => { blink(); return false; } }).snap({ laugh: 0.3 }), uku = person(p, "ukuPj", { x: -0.50, y: 0.80, z: -0.36, turn: 0.1, onTap: () => { hug(); return false; } }).snap({ laugh: 0.4 }); W.add(ema.group, uku.group);
    const l = ema.hold("L", prop("lantern"), { at: [0, -0.28, 0.02], size: 0.85 }), near = handLight(p, l.obj, [0, 0.14, 0], 0.55, 0.8), far = beacon(p, C.x, C.y, C.z, 1.0); ema.arms([0.16, 1.07, 0.38], "rest"); ema.snap();
    const T = uku.hold("L", prop("teddy"), { at: [-0.12, -0.16, 0.07], size: 1.05 }); uku.arms([0.10, 0.84, 0.27], [0.08, 0.80, 0.28]); uku.snap(); const hug = () => { sound.squeak(); p.hearts(uku.headPos(), "❤️", 3); squeeze = p.t; }; let squeeze = -9; p.tap(T.obj, hug); p.tick((t) => { const k = t - squeeze; uku.arm.L = [0.10, 0.84 + (k < 1 ? 0.06 * sin(k * PI) : 0), 0.27 - (k < 1 ? 0.04 * sin(k * PI) : 0)]; T.obj.scale.setScalar(1.05 * (1 - (k < 1 ? 0.10 * sin(k * PI) : 0))); });
    ema.look = uku.look = C; let n = 0, last = -9;
    near.onFlash = () => { word(p, GOODNIGHT()[n % 3], l.obj.getWorldPosition(V(0, 0, 0)).add(V(0.95, 0.45, 0.4)), 0.36, HUES[n++ % 3]); };
    const blink = () => { if (p.t - last < 3.2) { near.flash(); return; } last = p.t; n = 0; sound.chime(); near.three(); p.at(p.t + 3.3, () => far.three()); }; p.miss = blink; p.tap(wall, blink); p.tap(l.obj, blink); p.spot(p.scene, C.x, C.y - 0.6, C.z, 1.8, () => { sound.chime(); far.three(); });
    p.at(1.4, () => { n = 0; last = p.t; near.three(); }).at(5.2, () => { far.three(); ema.set({ laugh: 0.8 }); }).at(7.6, () => { ema.look = V(0.2, 1.9, 7); }).at(12, () => { ema.look = C; }).at(8.4, () => { uku.set({ talk: 0.9 }); uku.look = V(0, 1.6, 7); }).at(11, () => { uku.set({ talk: 0, laugh: 0.8 }); hugQuiet(); }); const hugQuiet = () => { squeeze = p.t; p.hearts(uku.headPos(), "❤️", 2); };
    return p.cam([-1.2, 1.9, 8.4, 0.5, 2.0, -1], [-0.75, 1.75, 6.5, 0.2, 1.85, -1], 6, 36);
  },

  // ------------------------------------------------------------------ 19
  asleep() {
    const p = new Page("roomNight"), G = bedroom(p, { frida: { sleep: 0.0 }, lamp: 0, hour: 10 }), f = G.frida.girl; f.set({ laugh: 0.25 }); f.look = V(0.3, 1.2, 5);
    const cat = new Cat(p, { size: 1.1 }).path([[0, 2.3, 0.02, 1.5], [1.0, 2.3, 0.02, 1.5], [3.6, 0.75, 0.02, 1.55], [4.2, 0.10, 0.50, 0.95]]).face(4.3, -0.5), c = curl(p, 0.06, 0.505, 0.92, -0.45, 1.1); c.visible = false;
    p.at(4.4, () => { f.look = cat.b.head; cat.set({ purr: 1 }); }).at(6.4, () => { cat.group.visible = false; c.visible = true; f.look = null; f.set({ yawn: 1 }); }).at(8.2, () => { f.set({ yawn: 0, sleep: 1, laugh: 0 }); }); p.at(9.5, () => zzz(p, MATTRESS[0] - 0.75, 1.0, MATTRESS[1] + 0.2, 0.3, 2.6)); zzz(p, BED[0] - 0.75, 1.35, BED[1] + 0.3, 0.3, 2.9);
    const w = p.puff(MATTRESS[0] - 0.2, 0.7, MATTRESS[1] + 0.35, 2.6, "#ffcf9a", 0, true); p.tick((t) => { w.material.opacity = 0.16 * smooth(4, 8, t) * (0.9 + 0.1 * sin(t * 1.6)); });
    // the castle keeps a small light on: outside the window
    const s = beacon(p, 3.2, 2.35, -9, 0.45, { rest: 0.3 }); p.at(10.5, () => s.three()); p.tap(p.curtains, () => { sound.chime(); s.three(); });
    return p.tour([[0, 0.3, 1.7, 4.4, 0, 0.85, 0.2], [6, 0.0, 1.55, 3.7, -0.3, 0.72, 0.4], [14, 0.6, 2.2, 6.2, 0, 1.15, -0.5]], 34);
  },

  // ------------------------------------------------------------------ 20
  morning() {
    const p = new Page("room"), G = bedroom(p, { mia: { girl: false }, frida: { girl: false, blanket: false }, lamp: 0, hour: 7 }); void G;
    const [mx, mz] = MATTRESS, frida = p.girl("fridaPj", { x: mx - 0.35, y: 0.18, z: mz + 0.1, turn: 0.15, onTap: () => { hf.boing(); frida.hop(0.3); sound.giggle(frida.voice); return false; } }).snap({ yawn: 1 }).arms("stretch"), mia = p.girl("miaPj", { x: 1.65, z: 0.75, turn: -0.35, onTap: () => { hm.boing(); mia.hop(0.2); sound.giggle(mia.voice); return false; } }).snap({ yawn: 0.8 }).arms("rest", "stretch"), hf = bedhead(p, frida, "soHeadFrida"), hm = bedhead(p, mia, "soHeadMia");
    const cat = new Cat(p, { x: -1.55, y: 0.18, z: 0.95, turn: 0.35 }); cat.set({ stretch: 1 }); p.at(3, () => cat.set({ stretch: 0 }));
    p.at(1.9, () => { frida.set({ yawn: 0, laugh: 0.5 }).arms("rest"); frida.look = mia.b.head; mia.set({ yawn: 0, laugh: 0.6 }).arms("rest"); mia.look = frida.b.head; }).at(3.2, () => { mia.set({ laugh: 1 }).arms("rest", "point"); }).at(4.8, () => { frida.set({ wow: 0.8, laugh: 0 }).arms("crown"); }).at(6.4, () => { frida.look = null; frida.set({ wow: 0, laugh: 1 }).arms("up"); }); mia.at.y = 0;
    p.tick((t) => { if (t > 6.6 && t < 13 && (t % 1.05) < 0.03) frida.hop(0.36); }); p.at(8, () => { mia.arms("clap"); }).at(13, () => { frida.arms("hip"); });
    jumpy(p, p.prop("soPillowA", 1.9, 0.1, 1.55, 1.0, 0.3), sound.thump); p.jewels(p.scene, 3, { points: [[1.2, 1.9, 0.4], [0.6, 1.2, 1.0], [2.1, 2.2, -0.6], [0.2, 0.7, 1.4]], size: 0.16 });
    return p.cam([0.6, 1.8, 6.4, 0.3, 1.2, 0], [0.3, 1.65, 4.9, 0.28, 1.15, 0.3], 6, 34);
  },

  // ------------------------------------------------------------------ 21
  pancakes() {
    const p = kitchen("room"); p.prop("soTable", 3.0, 0, -0.75, 0.95, -0.12); const st = p.prop("soStack", 2.55, 0.71, -0.55, 1.35); toy(p, st, sound.munch); steam(p, 2.55, 1.05, -0.55, 3); toy(p, p.prop("glassMilk", 3.25, 0.71, -0.45, 1.05), sound.clink);
    const mum = person(p, "miaEma", { x: -1.45, z: -0.05, turn: 0.55, crown: false, onTap: () => { flip(); return false; } }).snap({ laugh: 0.5 }), frida = p.girl("fridaPj", { x: 0.35, z: 0.65, turn: -0.35, onTap: (d) => { giggle(p)(d); flip(); return false; } }).snap({ laugh: 0.5 }).arms("lap"), mia = p.girl("miaPj", { x: 1.45, z: 0.5, turn: -0.45, onTap: (d) => { giggle(p)(d); flip(); return false; } }).snap({ laugh: 0.5 }).arms("rest");
    const pan = mum.hold("R", prop("soPan"), { up: [0, 1, 0], front: [0.45, 0, 1], size: 1.0, at: [0.17, 0.0, 0.40] }); let toss = -9; mum.arms("hip", (t) => { const k = t - toss; return [0.20, 0.80 + (k < 0.5 ? 0.16 * sin((k / 0.5) * PI) : 0) + 0.008 * sin(t * 9), 0.24]; }); mum.snap(); p.tap(pan.obj, () => flip());
    const cat = new Cat(p, { x: 2.3, z: 0.25, turn: -0.4, size: 1.35 }), who = [[(v) => frida.b.head.localToWorld(v.set(0, 0.452, 0.0)), frida], [(v) => mia.b.head.localToWorld(v.set(0, 0.452, 0)), mia], [(v) => cat.b.head.localToWorld(v.set(0, 0.105, 0)), null]], piles = [0, 0, 0]; let next = 0, last = -9; const from = V(0, 0, 0), to = V(0, 0, 0);
    const flying = [];
    /** one pancake goes up and lands on somebody's head */
    const flip = () => {
      if (p.t - last < 2.0 || p.t < 2) { sound.hop(); return; } last = toss = p.t; const i = next % 3, h = piles[i] = (piles[i] % 3) + 1; next++; const o = p.prop("soPancake", 0, 0, 0, 1), f = { o, i, h, t: p.t + 0.15, down: false }; if (h === 1) for (const g of flying) if (g.i === i) g.gone = true; flying.push(f); sound.whizz();
    };
    p.after = (t) => {
      for (const f of flying) {
        const k = clamp((t - f.t) / 1.35), [at, d] = who[f.i]; pan.obj.updateWorldMatrix(true, false); pan.obj.localToWorld(from.set(0, 0.03, 0)); at(to); to.y += 0.018 + 0.036 * (f.h - 1);
        f.o.visible = !f.gone; if (k < 1) { f.o.position.lerpVectors(from, to, k); f.o.position.y += 4 * k * (1 - k) * 1.05; f.o.rotation.set(k * PI * 6, 0, 0.2 * sin(k * 9)); f.o.scale.setScalar(lerp(1, 1.5, k)); continue; }
        if (!f.down) { f.down = true; f.t1 = t; sound.splat(); p.glitter(to.clone().add(V(0, 0.1, 0.1)), 16, 1.2); d?.set({ laugh: 1, wow: 0 }); d?.arms("up"); if (!d) { cat.hop(); sound.meow(); } mum.set({ laugh: 1 }); (f.i === 0 ? mia : frida).set({ laugh: 1 }); }
        const w = t - f.t1; f.o.position.copy(to); f.o.rotation.set(0.05 * sin(t * 3), 0, (w < 0.8 ? 0.25 * sin(w * 16) * (0.8 - w) : 0) + (d ? d.b.head.rotation.z : 0)); f.o.scale.set(1.5, 1.5 * (w < 0.3 ? 1 - 0.4 * sin((w / 0.3) * PI) : 1), 1.5);
      }
    };
    steam(p, -0.95, 1.15, 0.6, 3); frida.look = mia.look = mum.b.head;
    p.at(2.4, () => { flip(); frida.look = mia.look = V(-0.4, 2.6, 0.5); frida.set({ wow: 0.6 }); mia.set({ wow: 0.6 }); }).at(4.6, () => { mia.set({ wow: 0 }); mia.look = frida.b.head; frida.look = V(0.2, 1.4, 6); frida.arms("hip", "wave"); mia.arms("clap"); }).at(8, () => { mum.look = frida.b.head; });
    crowd(mum); return p.cam([0.2, 1.9, 6.8, 0.2, 1.45, 0], [0.3, 1.75, 5.4, 0.3, 1.42, 0.2], 7, 34);
  },

  // ------------------------------------------------------------------ 22
  both() {
    const p = new Page("day").meadow({ seed: 62, clear: 7.5, castle: [-9.5, 0, -19, 0.9], flowers: 80 }); road(p, 1.0); p.shadowBox(6);
    miaHome(p, 1.9, -2.6, 1.5, -0.1); p.prop("hedge", 4.6, 0, -1.4, 1.1, -0.2); p.prop("tulips", 3.3, 0, 0.0, 1.2);
    const ema = person(p, "ema", { x: -1.75, z: 0.7, turn: PI / 2 - 0.45 }).snap({ laugh: 0.6 }).arms("out"), uku = person(p, "uku", { x: 0.62, z: 1.5, turn: -0.6 }).snap({ laugh: 0.7 }), frida = person(p, "frida", { lo: true }).snap({ laugh: 0.8 }).arms("up"), mia = p.girl("mia", { x: 2.0, z: 0.5, turn: -0.5, lo: true }).snap({ laugh: 0.6 }).arms("rest", "wave");
    const T = uku.hold("R", prop("teddy"), { at: [0.05, -0.10, 0.10], size: 1.2 }); uku.arms([0.14, 0.78, 0.30], [0.12, 0.78, 0.30]); uku.snap(); p.tap(T.obj, () => { sound.squeak(); p.hearts(T.obj.getWorldPosition(V(0, 0, 0)), "❤️", 3); });
    walk(p, frida, [1.3, 0.35], [-0.98, 0.78], 0.9, 2.6, { run: 1, after: -PI / 2 + 0.4 }); let k = 0, on = 0; const aL = around(p, ema, "L", frida, 0.10, 0.12, -0.16), aR = around(p, ema, "R", frida, -0.12, -0.02, -0.15);
    p.tick((t, dt) => { k += (on - k) * (1 - exp(-dt * 5)); }); ema.extra = (R) => { R("hips", 0.23 * k); R("spine", 0.15 * k); R("head", 0.05 * k, 0, -0.16 * k); };
    p.at(2.7, () => { on = 1; ema.arms(aL, aR); frida.arms(around(p, frida, "L", ema, 0.10, -0.10, 0.02), around(p, frida, "R", ema, -0.18, -0.08, 0.04)); frida.set({ tiptoe: 1 }); p.hearts(V(-1.2, 1.9, 1.0), "❤️", 5); })
      .at(5.6, () => { on = 0; ema.arms("lap"); frida.set({ tiptoe: 0 }).arms("rest"); frida.set({ talk: 0.8, laugh: 0.2 }); }).at(6.4, () => { frida.arms("wings"); }).at(8.8, () => { frida.set({ talk: 0, laugh: 1 }).arms("up"); frida.hop(0.35); });
    p.tick((t) => { if (t < 5.6) return; const e = smooth(5.6, 6.6, t); frida.at.x = lerp(-0.98, -0.30, e); frida.at.z = lerp(0.78, 0.95, e); frida.group.rotation.y = lerp(-PI / 2 + 0.4, -0.25, e); }); uku.look = frida.b.head; ema.look = frida.b.head;
    p.at(10.4, () => { frida.look = uku.b.head; uku.arms([0.14, 0.86, 0.38], [0.12, 0.86, 0.38]); uku.hop(0.2); });
    const cat = new Cat(p, { x: 2.85, z: 1.15, turn: -0.5 }); void cat; crowd(ema, uku, frida, mia);
    return p.tour([[0, 0.6, 1.8, 7.8, 0.4, 1.2, 0.4], [3, -0.3, 1.6, 6.0, -0.35, 1.2, 0.6], [6, -0.3, 1.6, 6.0, -0.35, 1.2, 0.6], [10, 0.1, 1.7, 7.0, 0.2, 1.2, 0.5]], 34);
  },

  // ------------------------------------------------------------------ 23
  case() {
    const p = new Page("day").meadow({ seed: 24, clear: 8.5, castle: [-3.2, 0, -17, 1.05], flowers: 90 }); road(p, 1.2); p.shadowBox(6);
    const C = suitcase(p, { x: 0.55, z: 1.15, turn: -0.1, lid: 0 }), frida = person(p, "frida", { x: -0.85, z: 0.75, turn: 0.45, lo: true }).snap({ laugh: 0.2 }).arms("hip"), ema = person(p, "ema", { x: -2.05, z: 0.05, turn: 0.55 }).snap({ laugh: 0.3 }).arms("lap"), uku = person(p, "uku", { x: 2.35, z: 0.75, turn: -0.75 }).snap({ laugh: 0.4 });
    const T = uku.hold("R", prop("teddy"), { at: [0.05, -0.10, 0.10], size: 1.2 }); uku.arms([0.14, 0.78, 0.30], [0.12, 0.78, 0.30]); uku.snap(); p.tap(T.obj, () => { sound.squeak(); p.hearts(T.obj.getWorldPosition(V(0, 0, 0)), "❤️", 3); });
    const mia = p.girl("mia", { x: 0.55, y: 0.1, z: 1.0, turn: -0.1, lo: true, onTap: () => { boo(); return false; } }).snap({ sit: 1, laugh: 1 }).arms("up"); let up = 0, now = 0;
    const boo = () => { if (p.t < 7 || p.t - boo.t < 2.4) { sound.giggle(mia.voice); return; } boo.t = p.t; up = 0; C.lid = 0; sound.thump(); p.at(p.t + 1.0, () => { C.shake = p.t; sound.giggle(mia.voice); }).at(p.t + 1.7, () => { up = 1; C.lid = 1; mia.arms("up"); p.glitter(C.inside(0.8), 24, 1.6); }); }; boo.t = -9; p.tap(C.group, boo);
    p.tick((t, dt) => { now += (up - now) * (1 - exp(-dt * 9)); mia.at.y = lerp(-1.5, 0.12, now); mia.group.visible = now > 0.1; }); ema.look = uku.look = C.group; frida.look = V(0.5, 0.6, 2.6);
    // she pulls, it does not move
    p.tick((t) => { const k = t > 0.6 && t < 3.0 ? 1 : 0; C.group.position.x = 0.55 + (k ? 0.02 * sin(t * 22) : 0); frida.at.x = -0.85 - (k ? 0.05 + 0.03 * sin(t * 5) : 0); });
    p.at(0.5, () => { frida.arms(touch(p, frida, "L", (v) => v.set(-0.12, 0.42, 1.3)), touch(p, frida, "R", (v) => v.set(-0.12, 0.42, 1.0))); frida.set({ sad: 0.2 }); }).at(3.0, () => { frida.set({ sad: 0, wow: 0.7 }).arms("cheek", "hip"); C.shake = p.t; }).at(4.0, () => { frida.arms("reach", "rest"); C.shake = p.t; })
      .at(4.9, () => { up = 1; C.lid = 1; p.confetti(C.inside(0.5), 40, 3.2); p.glitter(C.inside(0.8), 30, 1.8); frida.set({ wow: 1 }).arms("up"); frida.hop(0.35); uku.hop(0.3); ema.set({ wow: 0.7 }).arms("cheek"); }).at(6.6, () => { mia.arms("wave", "rest").set({ laugh: 0.3, talk: 0.9 }); mia.look = frida.b.head; frida.set({ wow: 0, laugh: 1 }).arms("clap"); frida.look = V(0.6, 1.1, 3.0); ema.set({ wow: 0, laugh: 0.9 }).arms("lap"); uku.set({ laugh: 1 }); }).at(9.6, () => { mia.set({ talk: 0, laugh: 1 }).arms("up"); mia.look = null; });
    crowd(ema, uku, frida, mia); p.butterflies(2, 0, 2.4, -0.6, 2.4);
    return p.cam([0.4, 1.9, 7.6, 0, 1.2, 0.4], [0.25, 1.75, 5.9, 0.1, 1.1, 0.6], 6, 34);
  },

  // ------------------------------------------------------------------ 24: now it is Mia's house that blinks
  end() {
    const p = new Page("night").meadow({ seed: 72, clear: 9, flowers: 0 }); p.stars(170); p.moon(13, 13.5, -40, 1.8); p.shadowBox(6, -1, 0);
    const W = new THREE.Group(); W.position.set(-1.45, -0.75, 0.3); W.rotation.y = 0.5; p.add(W); const wall = prop("soWallCastle"); wall.traverse((o) => { o.castShadow = false; }); W.add(wall); W.add(p.puff(0, 1.95, -0.9, 3.2, "#ffc476", 0.28, true));
    const C = V(5.4, 2.55, -11.6); p.prop("houseMia", 5.4, 0.55, -13.2, 1.35, -0.2); p.prop("houseLenna", 9.6, 0.4, -17, 1.2, -0.3); p.prop("houseKertu", 2.4, 0.4, -18, 1.2, 0.2); lit(p, [[9.4, 1.8, -15.3], [2.6, 1.8, -16.4]], 0.7);
    const frida = person(p, "fridaPj", { x: -0.45, y: 0.62, z: -0.44, turn: 0.1, onTap: (d) => { giggle(p)(d); blink(); return false; } }).snap({ laugh: 0.6 }), mia = person(p, "miaPj", { x: 0.42, y: 0.62, z: -0.44, turn: 0.05, onTap: (d) => { giggle(p)(d); blink(); return false; } }).snap({ laugh: 0.8 }); W.add(frida.group, mia.group);
    const to = mia.hold("L", prop("soTorch"), { up: [0, 1, 0], front: [0.5, 0.12, 0.8], size: 1.15, at: [0, 0, 0.05] }), near = handLight(p, to.obj, [0, 0, 0.16], 0.55), far = beacon(p, C.x, C.y, C.z, 1.0), ted = prop("teddy"); ted.position.set(-0.86, 1.25, 0.10); ted.rotation.y = 0.5; W.add(ted); teddyWave(p, ted);
    mia.arms([0.24, 0.93, 0.33], "rest"); frida.arms("wave", "rest"); frida.snap(); mia.snap(); frida.look = mia.look = C; let last = -9;
    const blink = () => { near.flash(); sound.tick(); if (p.t - last > 4) { last = p.t; p.at(p.t + 0.9, () => { sound.chime(); far.three(); }); } }; p.miss = blink; p.tap(wall, blink);
    p.at(1.6, () => far.three()).at(5, () => { near.three(); frida.look = mia.look = V(0, 1.6, 7); frida.set({ laugh: 1 }); }).at(9, () => { frida.look = mia.look = C; far.three(); }); let f = 3; p.tick((t) => { if (t > f && t < 26) { f = t + 2.6; p.firework(V(1.5 + Math.random() * 7, 7 + Math.random() * 3, -22), pick(["#ff9fd0", "#ffe27a", "#9ed6ff", "#cdb0ff"]), 40, 3.2); } });
    p.lift = -0.10;
    return p.cam([-0.9, 1.9, 8.6, 0.4, 2.0, -1], [-0.5, 1.75, 6.9, 0.15, 1.95, -1], 7, 36);
  },
};
