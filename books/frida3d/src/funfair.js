// Printsess Frida lõbustuspargis: every page is a function that sets up a little 3D scene and says what moves when.
// First the rides (put together from the parts of blender/funfair.py, with light bulbs), then the pages.
import * as THREE from "three";
import { Page, hills, rand } from "./stage.js";
import { prop, many, tint } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { sound } from "./sound.js";
import { V, walk, room, bed, zzz } from "./places.js";
import { rope } from "./wintersets.js";

const { sin, cos, PI, max, min, abs } = Math, TAU = PI * 2;
const PINK = "#ff8fc4", BLUE = "#6fc0ff", YELLOW = "#ffd84a", LILAC = "#b98bff", MINT = "#7fe0bc", RED = "#ff5c7c", ORANGE = "#ffa95a";
const PARTY = [PINK, YELLOW, BLUE, MINT, LILAC], WARM = ["#ffe08a"];
const at = (o) => o.getWorldPosition(V(0, 0, 0));
const group = (parent, x = 0, y = 0, z = 0, s = 1, turn = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = turn; parent.add(g); return g; };
const put = (parent, o, x = 0, y = 0, z = 0, s = 1, turn = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = turn; parent.add(o); return o; };
/** big things: which of them throw a shadow */
const shade = (o, on = true) => { o.traverse((m) => { if (m.isMesh) m.castShadow = on; }); return o; };
const painted = (p, name, colour) => { const o = prop(name); p.trash.push(...tint(o, colour, ["gloss"])); return o; };
const noteAt = (p, v, size = 0.45) => p.floatUp(Math.random() < 0.5 ? "♪" : "♫", v, size);
const bounce = (p, o, h = 0.12) => { let t0 = -9; const y = o.position.y; p.tick((t) => { const k = (t - t0) / 0.5; if (k >= 0 && k < 1.2) { const e = clamp(k); o.position.y = y + 4 * e * (1 - e) * h; } }); return () => { t0 = p.t; }; };

// ------------------------------------------------------------------ light bulbs
let dot = null;
const softDot = () => {
  if (dot) return dot;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.18, "rgba(255,255,255,.75)"); r.addColorStop(0.45, "rgba(255,255,255,.22)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (dot = new THREE.CanvasTexture(c));
};
/** coloured bulbs at points of `parent`: little balls, at night also a glow. mode: chase (they run), blink (by turns), twinkle */
function bulbs(p, parent, pts, { size = 0.045, cols = PARTY, mode = "chase", glow = /ight/.test(p.light) ? 24 : 0, balls = true, every = 0.16, scale = 1, group: n = 3 } = {}) {
  const C = pts.map((_, i) => new THREE.Color(cols[i % cols.length])), N = pts.length, c = new THREE.Color(), WHITE = new THREE.Color("#fffbe8"), rnd = rand(N);
  const phase = pts.map(() => rnd() * TAU);
  let im = null, geo = null;
  if (balls) {
    const g = new THREE.SphereGeometry(size, 7, 5), m = new THREE.MeshBasicMaterial({ toneMapped: false }), M = new THREE.Matrix4();
    im = new THREE.InstancedMesh(g, m, N); im.frustumCulled = false; p.trash.push(g, m);
    pts.forEach((q, i) => { im.setMatrixAt(i, M.makeTranslation(...q)); im.setColorAt(i, C[i]); });
    parent.add(im);
  }
  if (glow) {
    geo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3)).setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * glow * scale, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const o = new THREE.Points(geo, m); o.frustumCulled = false; parent.add(o); p.trash.push(geo, m);
  }
  const L = { party: -9, step: -1 };
  p.tick((t) => {
    const s = Math.floor(t / (t - L.party < 2.5 ? every / 3 : every));
    if (s === L.step) return;
    L.step = s;
    for (let i = 0; i < N; i++) {
      const on = mode === "chase" ? ((((i - s) % n) + n) % n === 0 ? 1 : 0.3) : mode === "blink" ? (Math.floor(s / 4) % 2 === i % 2 ? 1 : 0.35) : 0.55 + 0.45 * sin(t * 2.6 + phase[i]);
      if (im) { c.copy(C[i]).lerp(WHITE, on * 0.55).multiplyScalar(0.8 + 0.25 * on); im.setColorAt(i, c); }
      if (geo) { c.copy(C[i]).multiplyScalar(0.25 + 0.75 * on); geo.attributes.color.setXYZ(i, c.r, c.g, c.b); }
    }
    if (im) im.instanceColor.needsUpdate = true;
    if (geo) geo.attributes.color.needsUpdate = true;
  });
  return L;
}
/** a wire with bulbs from a to b */
function stringLights(p, a, b, sag = 0.6, n = 16, opt = {}) {
  const c = new THREE.QuadraticBezierCurve3(V(...a), V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * 2, (a[2] + b[2]) / 2), V(...b)), g = new THREE.TubeGeometry(c, 24, 0.012, 4), m = new THREE.MeshStandardMaterial({ color: "#7a5fae", roughness: 0.9 });
  p.add(new THREE.Mesh(g, m)); p.trash.push(g, m);
  return bulbs(p, p.scene, Array.from({ length: n }, (_, i) => { const q = c.getPoint((i + 0.5) / n); return [q.x, q.y - 0.05, q.z]; }), { size: 0.06, mode: "blink", ...opt });
}

// ------------------------------------------------------------------ the park round about
/** no grass or flowers where people walk: inside(x, z) */
function bare(p, inside) {
  const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  p.scene.traverse((o) => { if (!o.isInstancedMesh) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const [x, y, z] = [M.elements[12], M.elements[13], M.elements[14]]; if (y < 1 && inside(x, z)) o.setMatrixAt(i, Z); } o.instanceMatrix.needsUpdate = true; });
}
/** a wide skirt folded together, for narrow seats */
function tuck(d, k = 0.62, ky = 0.86, out = []) { // out: panels that would stick through the side (0 = front, 2 = left, 4 = back)
  let own = d.extra; // the bones start afresh every frame, so it is done last of all, together with the page's own extra
  const f = (R, me, t) => { for (let i = 0; i < 8; i++) me.b[`skA${i}`]?.scale.set(...(out.includes(i) ? [0.12, 0.25, 0.12] : [k, ky, k])); own?.(R, me, t); };
  Object.defineProperty(d, "extra", { get: () => f, set: (e) => { own = e; } });
  return d;
}
/** a paved square: rounded, rosy flagstones */
function paving(p, x, z, rx, rz) {
  const pos = [], col = [], nor = [], c = new THREE.Color(), night = /ight/.test(p.light), r = rand(7), S = 0.62, J = 0.028;
  const tones = (night ? ["#7d6aa8", "#8a74b4", "#7561a0", "#9580be"] : ["#ffdfc4", "#ffd2cf", "#fff0dc", "#f6cfe0"]).map((k) => new THREE.Color(k)), joint = new THREE.Color(night ? "#5c4c88" : "#e6b3ae");
  const quad = (x0, x1, z0, z1, y, k) => { for (const [a, b] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) { pos.push(a, y, b); nor.push(0, 1, 0); col.push(k.r, k.g, k.b); } };
  const inside = (a, b) => ((a - x) / rx) ** 2 + ((b - z) / rz) ** 2 < 1;
  bare(p, inside);
  p.scene.traverse((o) => { if (o.isInstancedMesh && [20, 12, 16].includes(o.count)) o.count = Math.round(o.count * 0.7); }); // the park has rides where the meadow has trees
  for (let j = Math.floor((z - rz) / S); j * S < z + rz; j++) for (let i = Math.floor((x - rx) / S) - 1; i * S < x + rx; i++) {
    const x0 = i * S + (j % 2 ? S / 2 : 0), z0 = j * S;
    if (!inside(x0 + S / 2, z0 + S / 2)) continue;
    quad(x0, x0 + S, z0, z0 + S, 0.012, joint);
    c.copy(tones[(r() * 4) | 0]).multiplyScalar(0.95 + r() * 0.07); quad(x0 + J, x0 + S - J, z0 + J, z0 + S - J, 0.02, c);
  }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [["position", pos], ["normal", nor], ["color", col]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), o = p.add(new THREE.Mesh(g, m)); o.receiveShadow = true; p.trash.push(g, m);
  return o;
}
const TENT_EDGE = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * TAU; return [sin(a) * 2.96, 2.08, cos(a) * 2.96]; });
const TENT_RIBS = Array.from({ length: 54 }, (_, i) => { const a = (Math.floor(i / 6) / 9) * TAU, v = ((i % 6) + 0.7) / 6.6, r = 2.88 * (1 - v) ** 1.35 + 0.08; return [sin(a) * r, 2.03 + 2.7 * v ** 0.85, cos(a) * r]; });
function tent(p, x, z, s = 1, turn = 0, blue = false, y = 0) {
  const g = group(p.scene, x, y, z, s, turn); g.add(prop(blue ? "ffTentBlue" : "ffTent"));
  const L = bulbs(p, g, [...TENT_EDGE, ...(/ight/.test(p.light) ? TENT_RIBS : [])], { size: 0.055, cols: [YELLOW, "#ffffff"], scale: s });
  p.tap(g, () => { L.party = p.t; sound.chime(); p.confetti(V(x, y + 5 * s, z + 1), 24, 3); });
  return g;
}
const small = (p, list) => { for (const [n, x, z, s = 1, a = 0] of list) { const o = p.prop(n, x, 0, z, s, a), jump = bounce(p, o); p.tap(o, () => { jump(); sound.pop(); p.glitter(V(x, 1.2 * s, z + 0.3), 12); }); } };
function lamps(p, list) { for (const [x, z, s = 1.25] of list) { const l = p.prop("lamp", x, 0, z, s); if (/ight/.test(p.light)) { p.puff(x, 1.58 * s, z + 0.12, 2.6, "#ffcf80", 0.5, true); p.puff(x, 0.05, z + 0.4, 2.4, "#ffb45e", 0.2, true); } p.tap(l, () => { sound.tick(); p.glitter(V(x, 1.6 * s, z + 0.2), 14); }); } }

// ------------------------------------------------------------------ carousel
const ANIMALS = ["ccHorse", "ccLion", "ccRabbit", "ccUnicorn", "ccElephant", "ccSwan"], SEAT = 0.86;
const eaves = (v) => [3.02 * (1 - v) ** 0.9 * (1 - 0.1 * sin(v * PI)) + 0.16 * v, 3.2 + 1.25 * (0.72 * v + 0.28 * v ** 3)];
/** the whole ride; seats[i].mount(d) puts somebody on animal i. first = where the horse is at the start (0 = in front) */
function carousel(p, { x = 0, y = 0, z = 0, s = 1, speed = 0.45, first = 0, animals = ANIMALS, parent = p.scene, tap = true, lit = true, twist = 0, lite = true } = {}) {
  const g = group(parent, x, y, z, s, twist), r = group(g), lo = lite ? "Lo" : "", floor = prop("ccFloor" + lo), roof = prop("ccRoof" + lo);
  g.add(prop("ccBase")); r.add(floor, roof); shade(roof, false); shade(floor, false);
  let extra = 0, wild = -9;
  const seats = animals.map((n, i) => {
    const a = (i / animals.length) * TAU, h = group(r, sin(a) * 1.93, 0.34, cos(a) * 1.93, 1, a + PI / 2), m = group(h), b = prop(n + lo); m.add(b); put(h, prop("ccPole"), 0, 0, 0.17);
    p.tick((t) => { m.position.y = 0.1 + 0.13 * sin(t * 1.7 + i * 2.1); m.rotation.x = 0.045 * cos(t * 1.7 + i * 2.1); });
    if (tap) p.tap(b, () => { [sound.whee, sound.purr, sound.squeak, sound.magic, sound.toot, sound.quack][i % 6](); p.hearts(at(m).add(V(0, 1.2 * s, 0.4)), "❤️", 3); });
    return { group: m, mount(d) { m.add(d.group); d.group.scale.divideScalar(s); d.at.set(0, SEAT, -0.13); d.snap({ sit: 1 }); astride(d); return d; } };
  });
  p.tick((t, dt) => { extra += dt * 1.3 * smooth(3, 0.5, t - wild) * (t > wild ? 1 : 0); r.rotation.y = first + speed * t + extra; });
  const ring = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * TAU; return [sin(a) * 3.13, 3.32, cos(a) * 3.13]; }), low = Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * TAU; return [sin(a) * 3.2, 2.73 + 0.12 * (i % 2), cos(a) * 3.2]; });
  const ribs = Array.from({ length: 80 }, (_, i) => { const a = (Math.floor(i / 5) / 16) * TAU, [q, h] = eaves(0.12 + (i % 5) * 0.18); return [sin(a) * q, h + 0.045, cos(a) * q]; });
  const L = lit ? [bulbs(p, r, ring, { cols: [YELLOW, "#ffffff", PINK], scale: s }), bulbs(p, r, ribs, { size: 0.036, cols: ["#fff0b0"], scale: s, group: 5 }), bulbs(p, r, low, { size: 0.03, mode: "blink", scale: s })] : [];
  const party = () => { wild = p.t; L.forEach((l) => { l.party = p.t; }); sound.chime(); p.glitter(V(x, y + 4.4 * s, z + 1.5 * s), 30, 2.2); };
  if (tap) p.tap(roof, party);
  return { group: g, turning: r, seats, party };
}
/** riding on an animal: legs on both sides, one hand on the golden pole */
function astride(d) {
  d.arms(() => [0.03, 0.93, 0.27], (t, s) => [0.40, 1.02 + 0.07 * sin(t * 6 + s), 0.0]).snap();
  d.extra = (R, me, t) => {
    for (const [n, k] of [["L", 1], ["R", -1]]) { me.b[`leg${n}`].rotation.set(-0.95, 0, k * 0.62); me.b[`shin${n}`].rotation.set(0.95 + 0.12 * sin(t * 1.7), 0, -k * 0.35); }
    R("spine", 0, 0, 0.04 * sin(t * 1.7));
  };
}

// ------------------------------------------------------------------ big wheel
const CABINS = [PINK, BLUE, YELLOW, MINT, LILAC];
/** wheel.turn = angle of cabin 0 (0 = on top, clockwise); cabins stay upright */
function bigWheel(p, { x = 0, y = 0, z = 0, s = 1, angle = (t) => t * 0.12, turn = 0, lite = false, back = false, near = false } = {}) {
  const g = group(p.scene, x, y, z, s, turn), w = group(g, 0, 8, 0); g.add(prop("ffWheelFrame")); w.add(prop(near ? "ffWheel" : "ffWheelLo"));
  const five = CABINS.map((c, i) => painted(p, near && !i ? "ffCabin" : "ffCabinLo", c)), cabins = Array.from({ length: 10 }, (_, i) => { const c = group(g); c.add(i < 5 ? five[i] : five[i % 5].clone()); return c; });
  let sway = -9;
  const out = { group: g, wheel: w, cabins, a: 0, bulbs: [] };
  p.tick((t) => {
    out.a = angle(t); w.rotation.z = -out.a;
    cabins.forEach((c, i) => { const a = out.a + (i / 10) * TAU; c.position.set(sin(a) * 5, 8 + cos(a) * 5, 0); c.rotation.z = 0.03 * sin(t * 1.3 + i * 1.9) + 0.14 * sin((t - sway) * 5) * clamp(1 - (t - sway) / 2.5) * (t > sway ? 1 : 0); });
  });
  const front = back ? -0.9 : 0.9, rim = Array.from({ length: 80 }, (_, i) => { const a = (i / 80) * TAU; return [sin(a) * 5.0, cos(a) * 5.0, front]; }), ring = Array.from({ length: 50 }, (_, i) => { const a = (i / 50) * TAU; return [sin(a) * 3.55, cos(a) * 3.55, front]; });
  const spokes = Array.from({ length: 80 }, (_, i) => { const a = (Math.floor(i / 8) / 10) * TAU, r = 1.3 + (i % 8) * 0.45; return [sin(a) * r, cos(a) * r, front * 0.98]; });
  const legs = [-1, 1].flatMap((q) => Array.from({ length: 12 }, (_, i) => { const k = (i + 1) / 13; return [q * lerp(0.12, 3.1, k), lerp(8, 0.2, k), lerp(1.28, 1.43, k) + 0.17]; }));
  out.bulbs = [bulbs(p, w, rim, { size: 0.075, cols: [YELLOW, "#ffffff", PINK, "#ffffff"], scale: s, group: 4 }), bulbs(p, w, spokes, { size: 0.06, cols: ["#fff3c0", PINK], scale: s, group: 8, every: 0.09 }), bulbs(p, w, ring, { size: 0.055, cols: [LILAC, "#ffffff"], scale: s, mode: "blink" })];
  if (!lite) out.bulbs.push(bulbs(p, g, legs, { size: 0.055, cols: WARM, scale: s, group: 6 }));
  out.party = () => { sway = p.t; out.bulbs.forEach((l) => { l.party = p.t; }); sound.chime(); p.glitter(V(x, y + 8 * s, z + 1.5), 40, 3, null, 0.3); };
  p.tap(w, out.party);
  return out;
}

// ------------------------------------------------------------------ teacups
/** a cup with its wheel; sit(d, a) = somebody on the bench at angle a, looking to the middle */
function teacup(p, parent, x, z, colour) {
  const g = group(parent, x, 0.16, z), r = group(g, 0, 0, 0), cup = painted(p, "ffCup", colour), w = prop("ffCupWheel"); shade(cup); r.add(cup, w);
  return { group: g, spin: r, wheel: w, cup, sit(d, a, y = 0.5) { r.add(d.group); d.at.set(sin(a) * 0.70, y, cos(a) * 0.70); tuck(d, 0.42, 0.5, [2, 3, 4, 5, 6]); d.group.rotation.y = a + PI; d.snap({ sit: 1 }); return d; } };
}

// ------------------------------------------------------------------ bumper cars: seats at x -0.31 and 0.31
function bumper(p, colour, parent = p.scene) {
  const g = group(parent), c = painted(p, "ffBumper", colour), w = group(g, 0.31, 0.80, 0.16); shade(c); g.add(c); w.rotation.x = -0.75; w.add(prop("ffCarWheel"));
  p.tap(g, () => { sound.toot(); p.hearts(at(g).add(V(0, 1.4, 0.3)), "⭐", 2); });
  return { group: g, wheel: w, sit(d, side) { g.add(d.group); d.at.set(side * 0.31, 0.44, -0.28); d.snap({ sit: 1 }); return d; } };
}

// ------------------------------------------------------------------ balloons
/** a balloon on a string; b.tie(v) says where the lower end is held; b.free = it flies by itself (b.pos) */
function balloon(p, colour, tie, { heart = false, len = 0.85, size = 1, lean = [0, 0, 0], string = "#ffffff" } = {}) {
  const o = painted(p, heart ? "ffBalloonHeart" : "ffBalloon", colour); p.add(o); o.scale.setScalar(size); shade(o, false);
  const b = { obj: o, pos: o.position, vel: V(0, 0, 0), tie, len, free: null, seed: Math.random() * 6 }, a = V(0, 0, 0), q = V(0, 0, 0); let last = null;
  const end = (v) => { if (b.free) { v.copy(b.pos); v.y -= b.len; v.x += 0.05 * sin(p.t * 5); } else b.tie(v); return v; };
  rope(p, end, (v) => {
    const dt = last === null ? 1 : min(0.05, p.t - last); last = p.t;
    if (b.free) b.free(b.pos, p.t, dt);
    else {
      b.tie(a); q.copy(a).add(V(lean[0] + 0.07 * sin(p.t * 1.1 + b.seed), b.len + lean[1], lean[2] + 0.05 * cos(p.t * 0.9 + b.seed)));
      if (dt === 1) b.pos.copy(q); else { b.vel.addScaledVector(q.sub(b.pos), 26 * dt).multiplyScalar(max(0, 1 - 4 * dt)); b.pos.addScaledVector(b.vel, dt); }
    }
    o.rotation.z = clamp(-b.vel.x * 0.25, -0.4, 0.4) + 0.05 * sin(p.t * 1.3 + b.seed);
    return v.copy(b.pos);
  }, string, 0.02);
  p.tap(o, () => { b.vel.add(V((Math.random() - 0.5) * 2, 1.2, 0)); sound.squeak(); p.glitter(b.pos.clone().add(V(0, 0.3, 0.2)), 10); });
  return b;
}
const inHand = (d, n) => (v) => d.b[`hand${n}`].localToWorld(v.set(n === "L" ? 0.03 : -0.03, -0.035, 0));

// ------------------------------------------------------------------ rollercoaster: a closed track through points
const TRACK = [[-6.6, 0.75, 0.0], [-5.2, 1.5, 0.9], [-3.6, 2.9, 1.0], [-2.0, 4.15, 1.0], [-0.6, 4.55, 0.95], [0.8, 3.7, 0.9], [2.1, 1.75, 0.85], [3.4, 0.85, 0.8], [4.8, 1.55, 0.7], [6.0, 2.0, 0.0], [6.7, 1.75, -1.6], [5.9, 1.4, -3.1], [4.0, 1.25, -3.7], [2.0, 2.1, -3.8], [0.0, 1.35, -3.8], [-2.2, 1.9, -3.8], [-4.4, 1.0, -3.7], [-6.3, 0.75, -2.9], [-7.2, 0.65, -1.4]];
function coaster(p, { x = 0, y = 0, z = 0, s = 1, cars = 3, colours = [PINK, BLUE, MINT], tap = true, still = false } = {}) {
  const g = group(p.scene, x, y, z, s), C = new THREE.CatmullRomCurve3(TRACK.map((q) => V(...q)), true, "catmullrom", 0.5); C.arcLengthDivisions = 800;
  const N = 320, len = C.getLength(), P = [], T = [], S = [], U = [], up = V(0, 1, 0);
  for (let i = 0; i < N; i++) { P.push(C.getPointAt(i / N)); T.push(C.getTangentAt(i / N)); }
  for (let i = 0; i < N; i++) { // the track leans into its bends
    const a = T[(i + 4) % N].clone().sub(T[(i - 4 + N) % N]), side = V(0, 0, 0).crossVectors(up, T[i]).normalize(), lean = clamp(a.dot(side) * 2.4, -0.5, 0.5);
    const u = up.clone().addScaledVector(side, lean).normalize(), sd = V(0, 0, 0).crossVectors(u, T[i]).normalize(); S.push(sd); U.push(V(0, 0, 0).crossVectors(T[i], sd).normalize());
  }
  const mat = (color, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.35, ...o }); p.trash.push(m); return m; };
  const rail = (dx, dy, r, m, sg = 6) => { const c = new THREE.CatmullRomCurve3(P.filter((_, i) => i % 2 === 0).map((q, i) => q.clone().addScaledVector(S[i * 2], dx).addScaledVector(U[i * 2], dy)), true), h = new THREE.TubeGeometry(c, 300, r, sg, true), o = new THREE.Mesh(h, m); o.castShadow = o.receiveShadow = true; g.add(o); p.trash.push(h); };
  const railM = mat("#ff5c94"), spine = mat("#a678f0"), tieM = mat("#fff3d6"), postM = mat("#fff6fa"), gold = mat("#ffc83d");
  rail(0.3, -0.035, 0.04, railM); rail(-0.3, -0.035, 0.04, railM); rail(0, -0.2, 0.075, spine, 8);
  const M = new THREE.Matrix4(), ties = [], posts = [], balls = [], B = new THREE.BoxGeometry(0.72, 0.045, 0.09), Cy = new THREE.CylinderGeometry(0.055, 0.075, 1, 10), Ba = new THREE.SphereGeometry(0.1, 12, 8); p.trash.push(B, Cy, Ba);
  for (let i = 0; i < N; i += 3) { M.makeBasis(S[i], U[i], T[i]); M.setPosition(P[i].clone().addScaledVector(U[i], -0.1)); ties.push(M.clone()); }
  for (let i = 0; i < N; i += 13) for (const k of [-1, 1]) { const q = P[i].clone().addScaledVector(U[i], -0.2), f = q.clone().addScaledVector(V(S[i].x, 0, S[i].z).normalize(), k * (0.12 + q.y * 0.13)); f.y = 0; const d = q.clone().sub(f); M.compose(f.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()), V(1, d.length(), 1)); posts.push(M.clone()); M.makeTranslation(f.x, 0.05, f.z); balls.push(M.clone()); }
  for (const [h, m, l] of [[B, tieM, ties], [Cy, postM, posts], [Ba, gold, balls]]) { const im = new THREE.InstancedMesh(h, m, l.length); l.forEach((k, i) => im.setMatrixAt(i, k)); im.castShadow = im.receiveShadow = true; g.add(im); }
  const L = bulbs(p, g, P.filter((_, i) => i % 5 === 0).map((q, i) => { const w = q.clone().addScaledVector(S[i * 5], 0.42).addScaledVector(U[i * 5], -0.1); return [w.x, w.y, w.z]; }), { size: 0.045, scale: s });
  // how fast: slowly up the first hill (a chain pulls), then as fast as the height allows
  const time = [0]; for (let i = 0; i < N; i++) { const h = P[i].y, climb = i / N < 0.285; time.push(time[i] + len / N / (climb ? lerp(1.5, 1.15, smooth(0, 0.08, i / N)) : Math.sqrt(1.3 + 2 * 3.1 * max(0, 4.6 - h)))); }
  const LOOP = time[N], where = (t) => { t = ((t % LOOP) + LOOP) % LOOP; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (time[m] <= t) a = m; else b = m; } return (a + (t - time[a]) / (time[a + 1] - time[a])) / N; };
  const train = [], f = V(0, 0, 0), q = V(0, 0, 0), sd = V(0, 0, 0), u = V(0, 0, 0);
  const place = (o, k) => { k = ((k % 1) + 1) % 1; const i = Math.floor(k * N) % N, j = (i + 1) % N, w = k * N - Math.floor(k * N); f.lerpVectors(T[i], T[j], w).normalize(); u.lerpVectors(U[i], U[j], w); sd.crossVectors(u, f).normalize(); u.crossVectors(f, sd); C.getPointAt(k, q); o.position.copy(q); o.quaternion.setFromRotationMatrix(M.makeBasis(sd, u, f)); };
  for (let i = 0; i < cars; i++) { const c = group(g), m = painted(p, i ? "ffCar" : "ffCarFront", colours[i % colours.length]); shade(m); c.add(m); train.push(c); }
  const out = { group: g, train, LOOP, where, k: 0, t0: 0, world: (k, v = V(0, 0, 0)) => g.localToWorld(C.getPointAt(((k % 1) + 1) % 1, v)), sit(i, d) { train[i].add(d.group); d.group.scale.divideScalar(s); d.at.set(0, 0.32, -0.12); d.snap({ sit: 1 }); return d; } };
  p.tick((t) => { out.k = where(t + out.t0); train.forEach((c, i) => place(c, out.k - (i * 1.28) / len)); });
  if (tap) p.tap(g, () => { L.party = p.t; sound.whee(); });
  return out;
}

// ------------------------------------------------------------------ candyfloss in somebody's hand: bites, and noses get sticky
function floss(p, d, side, name, { size = 0.92, eat = true } = {}) {
  const it = d.hold(side, prop(name), { at: [0, -0.06, 0.02], size: size / d.group.scale.x * (d.who === "uku" ? 0.8 : 1) }), o = it.obj; let bites = 0, eaten = 0, was = 0;
  p.tap(o, () => { sound.munch(); p.glitter(at(o).add(V(0, 0.45, 0.15)), 14, 0.8); });
  if (!eat) return it;
  const nose = prop("ffFlossBit"); d.b.head.add(nose); const hd = d.who === "uku" ? 1.12 : 1; nose.position.set(0.010, 0.134, 0.232).multiplyScalar(hd); nose.scale.setScalar(0.001); const chin = prop("ffFlossBit"); d.b.head.add(chin); chin.position.set(-0.058, 0.058, 0.172).multiplyScalar(hd); chin.scale.setScalar(0.001);
  p.tick((t) => {
    const c = ((t + d.seed) % 3.6) / 3.6, u = smooth(0.12, 0.32, c) * (1 - smooth(0.55, 0.72, c));
    d.arm[side] = [lerp(0.33, 0.10, u), lerp(0.72, 0.555, u), lerp(0.20, 0.33, u)]; d.want.chew = c > 0.36 && c < 0.75 ? 1 : 0; d.want.laugh = c > 0.78 ? 0.9 : 0.25; d.want.down = 0.35 * u;
    const now = u > 0.95 ? 1 : 0; if (now && !was && bites < 5) { bites++; } was = now;
    eaten += (bites - eaten) * 0.08; o.children[0].userData.s ??= 1; it.obj.scale.setScalar(it.size * (1 - 0.05 * eaten));
    nose.scale.setScalar(0.001 + clamp(eaten) * 1.15); chin.scale.setScalar(0.001 + clamp(eaten - 1) * 0.9);
  });
  return it;
}
/** clouds that carry a picture: dreams and good ideas */
function dream(p, x, y, z, s, i, fill) {
  const g = group(p.scene, x, y, z), c = prop("cloud"); c.scale.set(s, s * 0.42, s * 0.7); c.position.y = -0.12 * s; g.add(c); fill(g); shade(g, false);
  p.tick((t) => { const k = smooth(1.2 + i, 2.4 + i, t); g.scale.setScalar(max(0.001, k)); g.position.y = y + sin(t * 0.9 + i * 1.7) * 0.05; });
  return g;
}
const seller = (p, o) => p.girl("myyja", { lo: true, crown: false, size: 1.33, ...o });

export const PAGES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("pink").meadow({ seed: 5, clear: 11, flowers: 60 }); p.shadowBox(7); paving(p, 0, 0, 8, 5.4);
    bigWheel(p, { x: 6.4, z: -9.5, s: 0.86, lite: true }); carousel(p, { x: -5.6, z: -6.6, s: 0.92, animals: ["ccHorse", "ccUnicorn", "ccSwan"] }); tent(p, -13.5, -13.5, 1.2, 0.5, true); tent(p, 0.2, -14.5, 1.1);
    small(p, [["ffPlanter", -4.1, -0.9], ["ffPlanter", 4.7, -0.6], ["ffLolliPink", 3.9, -1.7], ["ffLolliBlue", -3.3, -2.2, 1.1]]);
    const isa = p.girl("isa", { x: -1.85, z: -0.2, turn: 0.2 }).arms("rest", "wave").snap({ laugh: 0.4 }), uku = p.girl("uku", { x: -0.8, z: 0.75, turn: 0.1 }).arms("wandUp", "wave").snap({ laugh: 0.8 }), frida = p.girl("frida", { x: 0.45, z: 0.75, turn: -0.05, lo: true }).arms("wand", "wave").snap({ laugh: 0.8 }), ema = p.girl("ema", { x: 1.75, z: -0.1, turn: -0.2 }).arms("rest", "wave").snap({ laugh: 0.3 });
    floss(p, frida, "L", "ffFlossPink", { eat: false }); balloon(p, RED, inHand(uku, "L"), { len: 0.75, lean: [-0.2, 0, 0] }); balloon(p, YELLOW, inHand(uku, "L"), { len: 0.8, lean: [0.12, 0, 0.05], heart: true });
    p.at(3, () => uku.hop(0.3)).at(5, () => { frida.hop(0.3); }).at(7, () => { isa.set({ laugh: 1 }); ema.set({ laugh: 1 }).arms("rest", "clap"); }).at(8.5, () => ema.arms("rest", "wave"));
    p.tick((t) => { if (t > 4 && t % 3 < 0.03) uku.hop(0.25); });
    p.lift = -0.13;
    return p.cam([1.2, 1.7, 11.4, 0.2, 1.9, 0], [0.2, 1.6, 9.2, 0.1, 1.8, 0], 8, 35);
  },

  // ------------------------------------------------------------------ 1
  wake() {
    const p = new Page("room"); room(p, "roomBed", { curtain: "#ff9fc8" }); bed(p, -2.9, 0, -1.2, "frida", { girl: false }); p.prop("rug", 0.4, 0.01, 0.7, 1.35); p.prop("toybox", 3.6, 0, -1.7, 1, -0.3);
    p.prop("stool", 0.75, 0, -1.9, 1.0); const ted = p.prop("teddy", 0.75, 0.44, -1.9, 1.1, 0.3); p.tap(ted, () => { sound.squeak(); p.hearts(ted.position.clone().add(V(0, 0.4, 0))); });
    const isa = p.girl("isa", { x: 1.75, z: -0.35, turn: -0.35 }).snap({ talk: 0.8, laugh: 0.3 }).arms("rest", "out"), frida = p.girl("fridaPj", { x: -0.75, z: 0.55, turn: 0.45 }).snap({ wow: 0.3 }).arms("rest"), uku = p.girl("ukuPj", { x: 0.35, z: 1.0, turn: 0.35 }).snap().arms("cheek");
    frida.look = uku.look = isa.b.head; isa.look = frida.b.head;
    // what the surprise is: a small funfair on a cloud
    const d = dream(p, 0.1, 2.42, -0.5, 0.62, 1.4, (g) => {
      const w = group(g, 0.28, 0.02, 0, 0.098), t0 = group(g, -0.42, 0, 0.05, 0.15, 0.3); w.add(prop("ffWheelFrame")); const r = group(w, 0, 8, 0); r.add(prop("ffWheelLo")); t0.add(prop("ffTent"));
      const cs = Array.from({ length: 10 }, (_, i) => { const c = group(w); c.add(painted(p, "ffCabinLo", CABINS[i % 5])); return c; });
      p.tick((t) => { r.rotation.z = -t * 0.5; cs.forEach((c, i) => { const a = t * 0.5 + (i / 10) * TAU; c.position.set(sin(a) * 5, 8 + cos(a) * 5, 0); }); });
    });
    p.tap(d, () => { sound.magic(); p.glitter(at(d).add(V(0, 0.4, 0.4)), 24, 1.2); });
    p.at(2.4, () => { isa.arms("rest", "reach"); frida.look = uku.look = d; frida.set({ wow: 0.9 }); uku.set({ wow: 0.9 }); p.glitter(V(0.1, 2.75, 0), 30, 1.4); })
      .at(4.4, () => { frida.set({ wow: 0, laugh: 1, jump: 1 }).arms("high"); frida.look = null; }).at(4.8, () => { uku.set({ wow: 0, laugh: 1, jump: 1 }).arms("up"); uku.look = null; isa.set({ talk: 0, laugh: 0.8 }).arms("clap"); p.confetti(V(-0.2, 2.2, 0.8), 50, 3); })
      .at(9, () => { frida.set({ jump: 0 }).twirl(); }).at(10.2, () => { frida.set({ dance: 0.8 }).arms("out", "wave"); uku.set({ jump: 0.7 }); isa.arms("hip", "wave"); });
    return p.cam([0.9, 1.75, 5.4, 0.5, 1.42, -0.3], [0.2, 1.8, 6.9, 0.25, 1.52, -0.3], 6, 34);
  },

  // ------------------------------------------------------------------ 2
  arrive() {
    const p = new Page("day").meadow({ seed: 9, clear: 11.5, flowers: 60 }); p.shadowBox(8.5, 0, 0); paving(p, 0, -1, 7.4, 6.4);
    const gate = p.prop("ffArch", 0, 0, -1.6, 1.12); shade(gate);
    const bow = (r0, r1, y) => Array.from({ length: 26 }, (_, i) => { const x = ((i + 0.5) / 26) * 2 - 1; return [x * 2.55, y - (r0 === 1 ? 0.55 : 0.72) * x * x, r1]; });
    const L = [bulbs(p, gate, bow(1, 0.2, 4.35), { size: 0.055, cols: [YELLOW, "#ffffff"] }), bulbs(p, gate, bow(0, 0.2, 3.62), { size: 0.055, cols: [PINK, "#ffffff", BLUE] })];
    p.tap(gate, () => { L.forEach((l) => { l.party = p.t; }); sound.chime(); p.confetti(V(-2.6, 4.6, -1), 30, 3); p.confetti(V(2.6, 4.6, -1), 30, 3); });
    bigWheel(p, { x: 7.6, z: -11, s: 0.84, lite: true, turn: -0.15 }); const cc = carousel(p, { x: -2.6, z: -10.5, s: 0.95, speed: 0.7, animals: ["ccHorse", "ccSwan"] }); tent(p, -9.6, -10, 1.15, 0.4); tent(p, 2.6, -15.5, 1.1, 0, true);
    small(p, [["ffPlanter", -4.5, -0.4], ["ffPlanter", 4.5, -0.4], ["ffLolliPink", -5.2, -2.2, 1.2], ["ffLolliBlue", 5.3, -2.2, 1.2]]);
    p.prop("ffBunting", -6.2, 4.4, -2.4, 1.0, 0.2); p.prop("ffBunting", 6.2, 4.4, -2.4, 1.0, -0.2);
    let next = 0.8; p.tick((t) => { if (t > next) { next = t + 0.7; const q = at(cc.group); noteAt(p, V(q.x + (Math.random() - 0.5) * 4, 4.6 + Math.random(), q.z + 3), 0.9); } });
    const G = { isa: p.girl("isa", {}), ema: p.girl("ema", {}), frida: p.girl("frida", { lo: true }), uku: p.girl("uku", {}) };
    for (const [n, from, to, t0, t1, a, run] of [["isa", [-6.6, 0.6], [-2.15, 0.2], 0, 3.0, 0.35, 0], ["ema", [-5.2, 0.3], [2.2, 0.1], 0, 3.6, -0.35, 0], ["frida", [-4.2, 1.4], [0.85, 1.15], 0, 2.6, -0.1, 1], ["uku", [-5.6, 1.7], [-0.75, 1.3], 0, 2.9, 0.15, 1]]) { G[n].snap({ laugh: 0.5 }).arms("rest"); walk(p, G[n], from, to, t0, t1, { after: a, run }); }
    p.at(3.1, () => { G.frida.arms("cheek").set({ wow: 0.9 }); G.uku.arms("up").set({ laugh: 1 }); G.uku.hop(0.35); }).at(4.8, () => { G.frida.set({ wow: 0, laugh: 1 }).arms("rest", "point"); G.frida.look = V(-3, 2.6, 4); G.isa.arms("rest", "reach"); G.ema.arms("clap"); }).at(6.6, () => { G.frida.arms("up").twirl(); G.frida.look = null; G.uku.arms("point", "rest"); G.uku.look = V(5, 3.5, 3); G.isa.arms("hip", "wave"); G.ema.arms("rest", "wave"); }).at(9.5, () => { G.frida.arms("out").set({ dance: 0.8 }); G.uku.look = null; G.uku.arms("up").set({ jump: 0.6 }); });
    return p.cam([-2.6, 1.6, 7.6, -1.6, 1.6, 0], [0, 1.75, 11.2, 0.1, 2.35, 0], 5, 36);
  },

  // ------------------------------------------------------------------ 3
  carousel() {
    const p = new Page("day").meadow({ seed: 13, clear: 12, flowers: 50 }); p.shadowBox(6.5); paving(p, 0, 0, 8.4, 5.6);
    const c = carousel(p, { lite: false, speed: 0.4, first: -1.25, animals: ["ccHorse", "ccRabbitLo", "ccUnicornLo", "ccElephantLo", "ccSwanLo", "ccLion"] }), frida = c.seats[0].mount(p.girl("frida", { lo: true })).set({ laugh: 0.8 }), uku = c.seats[5].mount(p.girl("uku", {})).set({ laugh: 1 });
    c.seats[2].mount(p.girl("mia", { lo: true })).set({ laugh: 0.6 });
    const eye = V(0, 1.9, 9); p.tick(() => { for (const d of [frida, uku]) { const q = at(d.group); d.look = q.z > 0.4 && q.x < 1.2 ? eye : null; } });
    const isa = p.girl("isa", { x: -4.6, z: 1.5, turn: 0.75 }).snap({ laugh: 0.4 }).arms("rest", "wave"), ema = p.girl("ema", { x: 4.7, z: 1.4, turn: -0.75 }).snap({ laugh: 0.4 }).arms("wave", "rest");
    isa.look = ema.look = frida.b.head; tent(p, -10, -9, 1.1, 0.4, true); tent(p, 9.6, -10, 1.15, -0.4);
    small(p, [["ffPlanter", -5.7, 0.3], ["ffPlanter", 5.8, 0.2], ["ffLolliPink", 6.4, -2.0, 1.2], ["ffLolliBlue", -6.4, -2.0, 1.2]]);
    let next = 0.6; p.tick((t) => { if (t > next) { next = t + 0.9; noteAt(p, V((Math.random() - 0.5) * 5, 3.7 + Math.random(), 3.2), 0.5); } });
    p.at(5, () => { uku.arms(() => [0.03, 0.93, 0.27], "high"); isa.arms("clap"); }).at(8, () => isa.arms("rest", "wave")).at(9, () => uku.arms(() => [0.03, 0.93, 0.27], (t) => [0.40, 1.02 + 0.07 * sin(t * 6), 0.0]));
    return p.tour([[0, -1.3, 1.9, 7.6, -1.1, 1.75, 0], [4.5, 0.2, 1.85, 6.9, 0.0, 1.7, 0], [9, 0, 2.2, 12.4, 0, 2.3, 0]], 35);
  },

  // ------------------------------------------------------------------ 4
  teacups() {
    const p = new Page("pink").meadow({ seed: 17, clear: 11.5, flowers: 50 }); p.shadowBox(5.5); paving(p, 0, -0.4, 8, 5.4);
    const f = group(p.scene, 0, 0, -1.6); f.add(prop("ffCupFloor")); const pot = painted(p, "ffPot", LILAC); shade(pot); put(f, pot, 0, 0.16, 0, 1.12); let puffT = -9; p.tap(pot, () => { sound.puff(); puffT = p.t; p.hearts(at(pot).add(V(0, 2, 0.8)), "❤️", 4); });
    bulbs(p, f, Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * TAU; return [sin(a) * 4.03, 0.12, cos(a) * 4.03]; }), { size: 0.05 });
    const cups = [[0, PINK], [TAU / 3, MINT], [-TAU / 3, BLUE]].map(([a, c]) => ({ a, ...teacup(p, f, 0, 0, c) })), T = cups[0];
    const isa = T.sit(p.girl("isa", {}), 1.35), frida = T.sit(p.girl("frida", { lo: true }), -2.5), ema = T.sit(p.girl("ema", {}), -1.35), uku = T.sit(p.girl("uku", {}), 2.6, 0.62);
    isa.set({ laugh: 0.5 }).arms((t) => [0.13 + 0.05 * sin(t * 5), 0.93, 0.36 + 0.06 * cos(t * 5)], (t) => [0.13 + 0.05 * sin(t * 5 + PI), 0.93, 0.36 + 0.06 * cos(t * 5 + PI)]); frida.set({ laugh: 1 }).arms("up"); uku.set({ laugh: 1 }).arms("up"); ema.set({ laugh: 0.6 }).arms("rest", "cheek");
    cups[1].sit(p.girl("lenna", { lo: true }), PI).set({ laugh: 0.8 }).arms("up"); let boost = -9, sp = -0.5;
    p.tick((t, dt) => {
      const v = 0.5 + 1.5 * smooth(1, 4, t) * (1 - 0.55 * smooth(8, 10.5, t)) + 2.2 * clamp(1 - (t - boost) / 2.5) * (t > boost ? 1 : 0); sp += dt * v;
      f.rotation.y = 0.42 * sin(t * 0.42 - 0.5) + 0.05; cups.forEach((c, i) => { const a = c.a; c.group.position.set(sin(a) * 2.32, 0.16, cos(a) * 2.32); c.spin.rotation.y = i ? (i % 2 ? -1 : 1) * sp * 0.75 + i * 2 : sp - 0.88 * sin(sp) - f.rotation.y; /* it lingers where all four can be seen */ c.wheel.rotation.y = sp * 2.2; });
      pot.rotation.y = -f.rotation.y + 0.12 * sin(t * 2); const k = clamp((t - puffT) / 0.6); pot.scale.setScalar(1.12 * (1 + 0.08 * sin(k * PI)));
    });
    cups.forEach((c) => p.tap(c.cup, () => { boost = p.t; sound.whizz(); p.glitter(at(c.group).add(V(0, 1.2, 0.8)), 20, 1.6); }));
    // dizzy heads
    for (const [d, k] of [[isa, 1], [ema, -1], [frida, 1], [uku, -1]]) d.extra = (R, me, t) => { const w = smooth(8, 9.5, t); R("head", 0.10 * sin(t * 2.1) * w, 0, k * 0.24 * cos(t * 2.1) * w); R("spine", 0, 0, -0.12 * k * (1 - w) * smooth(1, 3, t)); };
    const st = Array.from({ length: 5 }, (_, i) => { const m = p.puff(0, 0, 0, 0.001, [YELLOW, "#ffffff"][i % 2], 1); return m; }), h = V(0, 0, 0);
    p.tick((t) => st.forEach((m, i) => { const w = smooth(8.3, 9.2, t), a = t * 3 + (i / 5) * TAU; isa.b.head.localToWorld(h.set(0, 0.62, 0)); m.position.set(h.x + sin(a) * 0.42, h.y + 0.05 * sin(a * 2), h.z + cos(a) * 0.42); m.scale.setScalar(max(0.001, 0.22 * w)); }));
    p.at(8.6, () => { isa.arms("cheek", (t) => [0.13, 0.93, 0.36]); frida.arms("cheek"); uku.arms("rest", "up"); }).at(12, () => { frida.arms("up"); isa.set({ laugh: 1 }); });
    tent(p, -10, -11, 1.1, 0.4); tent(p, 9.4, -11, 1.2, -0.4, true); p.prop("ffBunting", -3.2, 5.3, -4.5, 1.1); p.prop("ffBunting", 3.4, 5.3, -4.5, 1.1); small(p, [["ffPlanter", -5.6, 0.6], ["ffPlanter", 5.7, 0.6]]);
    return p.tour([[0, 0.5, 2.6, 6.4, 0.1, 1.2, 0.3], [4.5, 0.2, 3.0, 8.0, 0, 1.2, -0.2], [9, 0.2, 2.45, 5.9, 0.12, 1.3, 0.4], [13, 0, 3.0, 7.8, 0, 1.25, -0.2]], 36);
  },

  // ------------------------------------------------------------------ 5
  bumpercars() {
    const p = new Page("magic").meadow({ seed: 21, clear: 13, flowers: 30, clouds: 3 }); p.shadowBox(6.5); bare(p, (x, z) => abs(x) < 5.9 && z > -3.9 && z < 3.7); const hall = p.prop("ffArena"); shade(hall, false);
    const L = [bulbs(p, p.scene, Array.from({ length: 44 }, (_, i) => [-5.4 + (i / 43) * 10.8, 4.13, 3.22]), { size: 0.055 }), stringLights(p, [-5.4, 3.5, -1.2], [0, 3.55, -1.2], 0.25, 14), stringLights(p, [0, 3.55, -1.2], [5.4, 3.5, -1.2], 0.25, 14)]; p.tap(hall, () => { L.forEach((l) => { l.party = p.t; }); sound.tick(); });
    const A = bumper(p, PINK), B = bumper(p, BLUE), C = bumper(p, YELLOW), D = bumper(p, MINT);
    const frida = A.sit(p.girl("frida", { lo: true }), 1), ema = A.sit(p.girl("ema", {}), -1), isa = B.sit(p.girl("isa", {}), 1), uku = B.sit(p.girl("uku", {}), -1), k = C.sit(p.girl("kertu", { lo: true }), 1); uku.at.y = 0.52; [frida, ema, k].forEach((d) => tuck(d, 0.42, 0.72, d === ema ? [3, 4, 5, 6, 7] : [1, 2, 3, 4, 5]));
    const drive = (t) => [0.10 + 0.03 * sin(t * 3), 0.88 + 0.03 * sin(t * 3), 0.33]; frida.arms(drive).set({ laugh: 0.7 }); isa.arms((t) => [0.10, 0.86, 0.33]).set({ laugh: 0.4 }); k.arms(drive).set({ laugh: 0.8 }); ema.arms("rest", "up").set({ laugh: 0.6 }); uku.arms("up").set({ laugh: 1 });
    // two cars roll towards each other, bump softly, roll back: a round takes T seconds, the first bump is at 3
    const T = 5.2, HIT = 3.0; let n = 0, knock = -9;
    const way = (t) => { const c = ((t - HIT) % T + T) % T, u = c / T; return t < 0.2 ? 1 : u < 0.36 ? 1 - (1 - u / 0.36) ** 2.2 : 1 - smooth(0.36, 1, u) ** 1.5 * 1; }; // 0 = nose to nose, 1 = apart
    const e = V(0, 0, 0);
    p.tick((t) => {
      const w = t < HIT ? 1 - clamp((t - 0.3) / (HIT - 0.3)) ** 1.7 : way(t) * 0.85, s = t - knock, j = t > knock ? sin(s * 22) * clamp(1 - s / 0.7) : 0;
      A.group.position.set(-0.98 - 2.0 * w, 0.06 + 0.05 * abs(j), 0.95 - 0.55 * w); A.group.rotation.set(-0.05 * j, 0.95 - 0.2 * w + 0.1 * sin(t * 1.2) * w, 0.03 * j);
      B.group.position.set(1.0 + 2.05 * w, 0.06 + 0.05 * abs(j), 0.9 - 0.65 * w); B.group.rotation.set(-0.05 * j, -0.95 + 0.2 * w - 0.1 * sin(t * 1.1) * w, -0.03 * j);
      A.wheel.rotation.z = 0.5 * sin(t * 2.2); B.wheel.rotation.z = 0.5 * sin(t * 1.9);
      const a = t * 0.42 + 2.4; C.group.position.set(cos(a) * 3.3, 0.06, -1.95 + sin(a) * 0.42); C.group.rotation.y = Math.atan2(-sin(a) * 3.3, cos(a) * 0.42); C.wheel.rotation.z = 0.4 * sin(t * 2);
      D.group.position.set(4.3, 0.06, -2.3); D.group.rotation.y = -0.6; if (abs(cos(a) * 3.3 - 4.3) < 1.0) D.group.rotation.y += 0.02 * sin(t * 20);
      const m = Math.floor((t - HIT) / T); if (t > HIT && m >= n) { n = m + 1; knock = t; e.set(0, 0.95, 1.55); p.glitter(e, 26, 2.2, YELLOW, 0.3); p.hearts(e, "⭐", 5); p.confetti(e, 18, 2.4); [frida, ema, isa, uku].forEach((d) => { d.set({ wow: 0.9, laugh: 0 }); }); p.at(t + 0.55, () => [frida, ema, isa, uku].forEach((d) => d.set({ wow: 0, laugh: 1 }))); }
    });
    for (const [d, q] of [[frida, 1], [ema, 1], [isa, 1], [uku, 1]]) d.extra = (R, me, t) => { const s = t - knock, j = t > knock ? sin(min(1, s / 0.6) * PI) : 0; R("spine", 0.32 * j * q); R("head", -0.15 * j); };
    return p.tour([[0, 0, 2.6, 9.6, 0, 1.5, 0], [3.0, 0, 1.95, 6.6, 0, 1.2, 0.4], [7, 0, 2.1, 7.6, 0, 1.35, 0.2], [14, 0, 2.5, 9.2, 0, 1.6, 0]], 36);
  },

  // ------------------------------------------------------------------ 6
  ducks() {
    const p = new Page("day").meadow({ seed: 25, clear: 10, flowers: 40 }); p.shadowBox(5); paving(p, 0, 0.8, 7.4, 5.2); bare(p, (x, z) => abs(x) < 3.6 && z > -4); const G = p.prop("ffGameTent", 0, 0, -0.9, 1.12); G.traverse((o) => { o.castShadow = false; });
    const L = bulbs(p, p.scene, Array.from({ length: 40 }, (_, i) => [-3.2 + (i / 39) * 6.4, 3.5, 0.0]), { size: 0.05 }); p.tap(G, () => { L.party = p.t; sound.tick(); });
    p.prop("ffPool", 0, 0, 0.95); tent(p, -9.5, -10, 1.15, 0.4, true); small(p, [["ffPlanter", -4.0, 0.3], ["ffPlanter", 4.0, 0.3]]);
    // prizes on the shelves
    const KIND = ["kaisuPink", "kaisuMint", "kaisuLilac", "kaisuKaru"]; let prize = null;
    for (let i = 0; i < 16; i++) { const lo = i < 8, x = -2.05 + (i % 8) * 0.585, y = lo ? 1.42 * 1.12 : 2.12 * 1.12; const o = p.prop(KIND[(i * 3 + (lo ? 0 : 1)) % 4] + "Lo", x, y, -0.9 - 1.62 * 1.12 + 0.02, 1.05, 0.15 * sin(i * 2)); shade(o, false); const jump = bounce(p, o, 0.1); p.tap(o, () => { jump(); sound.squeak(); p.hearts(o.position.clone().add(V(0, 0.4, 0.3)), "❤️", 2); }); }
    prize = p.prop("kaisuKaru", 0, 0, 0, 1.15); prize.visible = false;
    // ducks swim round
    const W = 0.50, U = (t, i) => (i / 9) * TAU + t * 0.24, CATCH = 3.8, i0 = 0, off = PI * 1.5 - 0.35 - U(CATCH, i0), swim = (u, v) => v.set(cos(u) * 1.1, W, 0.95 + sin(u) * 0.31);
    const ducks = Array.from({ length: 9 }, (_, i) => { const o = p.prop(["ffDuckY", "ffDuckP", "ffDuckY", "ffDuckB", "ffDuckY", "ffDuckP", "ffDuckY", "ffDuckB", "ffDuckP"][i], 0, 0, 0, 1.15); let hop = -9; p.tap(o, () => { hop = p.t; sound.quack(); p.floatUp("♪", o.position.clone().add(V(0, 0.4, 0)), 0.3); }); o.userData.hop = () => clamp(1 - (p.t - hop) / 0.5) * (p.t > hop ? 1 : 0); return o; }), y0 = ducks[i0];
    const uku = p.girl("uku", { x: -0.3, y: 0.28, z: 0.02, turn: 0.08 }).snap({ down: 0.4 }).arms("rest", () => [0.18, 0.98, 0.26]).snap(); p.prop("stool", -0.3, -0.16, 0.0, 1.0);
    const rod = uku.hold("R", prop("ffRod"), { size: 1.2 }), hook = p.prop("ffHook", 0, 0, 0, 1.15), tip = V(0, 0, 0), h = V(0, 0, 0), d0 = V(0, 0, 0), q = new THREE.Quaternion(), X = V(1, 0, 0);
    let held = true; const line = rope(p, (v) => rod.obj.localToWorld(v.set(0, 1.0, 0)), (v) => v.copy(hook.position), "#ffffff", 0.0);
    p.tick((t) => {
      ducks.forEach((o, i) => { const u = U(t, i) + off, j = o.userData.hop(); if (i === i0 && t > CATCH && t < 8.6) return; swim(u, o.position); o.position.y += 0.012 * sin(t * 3 + i) + 0.16 * sin(j * PI); o.rotation.set(0, Math.atan2(-sin(u) * 1.1, cos(u) * 0.31), 0.06 * sin(t * 2.4 + i)); });
      const lift = smooth(CATCH, CATCH + 1.3, t); rod.q.setFromAxisAngle(X, lerp(1.12, 0.5, lift) + 0.03 * sin(t * 3) * (1 - lift)).premultiply(q.setFromAxisAngle(V(0, 0, 1), lerp(0.1, 0.32, lift))); uku.arm.R = held ? [lerp(0.27, 0.30, lift), lerp(0.86, 0.98, lift), 0.24] : "rest";
      if (held) {
        rod.obj.updateWorldMatrix(true, false); rod.obj.localToWorld(tip.set(0, 1.0, 0)); y0.localToWorld(d0.set(0, 0.36, 0.03));
        if (t < CATCH) h.copy(tip).add(V(0.05 * sin(t * 2.2), -0.42, 0)).lerp(d0, smooth(CATCH - 1.4, CATCH, t)); else { h.lerp(tip.clone().add(V(0.05 * sin(t * 3.4), -0.38, 0)), min(1, lift * 0.35 + 0.02)); y0.position.copy(h).add(V(0, -0.42, 0)); y0.rotation.set(0, 0.5 * sin(t * 1.4), 0.12 * sin(t * 3.4)); }
        hook.position.copy(h);
      }
    });
    const sel = seller(p, { x: 1.35, z: -0.6, turn: -0.25 }).snap({ laugh: 0.3 }).arms("rest"), frida = p.girl("frida", { x: -2.15, z: 0.75, turn: 0.75, lo: true }).snap({ laugh: 0.4 }).arms("rest", "cheek"), ema = p.girl("ema", { x: -2.0, z: -0.45, turn: 0.55 }).snap({ laugh: 0.3 }).arms("rest"), isa = p.girl("isa", { x: 2.75, z: 0.3, turn: -0.65 }).snap({ laugh: 0.3 }).arms("rest");
    [sel, frida, ema, isa].forEach((d) => { d.look = uku.b.head; }); frida.look = y0;
    p.at(CATCH, () => { uku.set({ down: 0, wow: 0.9 }); p.glitter(y0.position.clone().add(V(0, 0.3, 0.2)), 24, 1.2); }).at(4.8, () => { uku.set({ wow: 0, laugh: 1 }); frida.set({ laugh: 1 }).arms("clap"); frida.look = uku.b.head; isa.arms("clap").set({ laugh: 1 }); ema.arms("clap"); sel.arms(() => [0.06, 0.80, 0.28]).set({ laugh: 0.8 }); prize.visible = true; })
      .at(7.4, () => { held = false; uku.drop(rod); hook.visible = line.visible = false; swim(U(p.t, i0) + off, y0.position); p.glitter(y0.position, 14); uku.arms("reach"); sel.arms("reach"); }).at(8.5, () => { uku.arms(() => [0.085, 0.68, 0.22]); sel.arms("rest", "wave"); p.hearts(uku.headPos(), "❤️", 7); uku.hop(0.25); }).at(10.5, () => { frida.arms("up").hop(0.35); ema.arms("rest", "wave"); isa.arms("rest", "wave"); });
    const a = V(0, 0, 0), b = V(0, 0, 0), wq = new THREE.Quaternion();
    const before = p.after; p.after = (t, dt) => { before?.(t, dt); if (!prize.visible) return; const k = smooth(7.4, 8.4, t); sel.b.chest.localToWorld(a.set(0, -0.12, 0.24)); uku.b.chest.localToWorld(b.set(0, -0.31, 0.18)); prize.position.lerpVectors(a, b, k); prize.position.y += 0.25 * sin(k * PI); prize.quaternion.copy(sel.b.chest.getWorldQuaternion(q)).slerp(uku.b.chest.getWorldQuaternion(wq), k); prize.scale.setScalar(1.15 * smooth(4.8, 5.3, t) + 0.001); };
    p.tick((t) => { if (t > 9 && t % 2.4 < 0.03) uku.hop(0.2); }); p.tap(prize, () => { sound.squeak(); p.hearts(prize.position.clone().add(V(0, 0.4, 0.2)), "❤️", 4); });
    return p.tour([[0, -0.1, 2.0, 7.0, -0.1, 1.35, 0], [3.4, -0.2, 1.75, 4.5, -0.1, 1.05, 0.3], [6.4, 0.2, 1.75, 4.9, 0.25, 1.3, 0], [9, -0.1, 1.7, 4.5, -0.1, 1.2, 0], [13, 0.1, 2.0, 7.2, 0.1, 1.5, 0]], 35);
  },

  // ------------------------------------------------------------------ 7
  candyfloss() {
    const p = new Page("pink").meadow({ seed: 29, clear: 10.5, flowers: 60 }); p.shadowBox(6); paving(p, 0, 0.2, 7.6, 5.2);
    const cart = p.prop("ffFlossCart", -2.35, 0, -0.95, 1.12, 0.32); cart.traverse((o) => { if (o.castShadow) o.castShadow = true; }); const jump = bounce(p, cart, 0.05); p.tap(cart, () => { jump(); sound.puff(); for (let i = 0; i < 4; i++) p.glitter(V(-2.6 + i * 0.4, 3.9, 0), 8, 1); });
    const edge = Array.from({ length: 24 }, (_, i) => [-1.6 + (i / 23) * 3.2, 2.78, 0.9]); bulbs(p, cart, edge, { size: 0.036 }); for (const [x, n] of [[0.0, "ffFlossPink"], [0.28, "ffFlossBlue"], [0.56, "ffFlossPink"]]) put(cart, prop(n), x, 1.05, 0.30, 0.7);
    const sel = seller(p, { x: -1.59, z: -1.85, turn: 0.35 }).snap({ laugh: 0.4 }).arms("rest", "wave");
    const frida = p.girl("frida", { lo: true, x: 0.35, z: 0.95, turn: 0.0 }).snap({ laugh: 0.3 }).arms("rest"), uku = p.girl("uku", { x: 1.45, z: 1.0, turn: -0.12 }).snap({ laugh: 0.3 }).arms("rest"), ema = p.girl("ema", { x: 2.45, z: -0.1, turn: -0.3 }).snap({ laugh: 0.3 }).arms("rest"), isa = p.girl("isa", { x: 0.9, z: -0.7, turn: 0.05 }).snap({ laugh: 0.3 }).arms("rest");
    floss(p, frida, "R", "ffFlossPink"); floss(p, uku, "R", "ffFlossPink"); floss(p, ema, "L", "ffFlossBlue", { eat: false }); ema.arms("wand", "rest");
    p.at(4.6, () => { ema.look = uku.b.head; ema.arms("wand", "point").set({ laugh: 0.9 }); isa.look = frida.b.head; isa.set({ laugh: 1 }).arms("hip", "rest"); }).at(7, () => { uku.look = frida.b.head; frida.look = uku.b.head; p.hearts(V(0.9, 1.6, 1.2), "❤️", 4); }).at(9, () => { frida.look = uku.look = null; frida.arms("wave"); uku.arms("wave"); isa.arms("rest", "wave"); }).at(11.5, () => { frida.arms("cheek"); uku.arms("rest"); });
    // tufts of sugar float by
    const C = Array.from({ length: 16 }, (_, i) => { const m = p.puff(0, 0, 0, 0.09, ["#ffb3dc", "#ffffff"][i % 2], 0.8); return m; }), r = rand(5), k = C.map(() => [r(), r(), r()]);
    p.tick((t) => C.forEach((m, i) => { const [a, b, c] = k[i], u = (t * 0.07 + a) % 1; m.position.set(lerp(-3.2, 4.2, u), 1.6 + b * 2 + 0.3 * sin(t + i), 0.4 + c * 1.2); m.material.opacity = 0.75 * sin(u * PI); }));
    tent(p, 8.8, -10.5, 1.15, -0.4, true); bigWheel(p, { x: 3.6, z: -14.5, s: 0.72, lite: true }); small(p, [["ffPlanter", 4.4, -0.8], ["ffLolliPink", 3.8, -2.2, 1.2], ["ffLolliBlue", -5.2, -0.4, 1.2]]);
    return p.tour([[0, -1.3, 1.9, 7.4, -0.9, 1.65, 0], [4, 0.4, 1.7, 5.6, 0.5, 1.4, 0.2], [8, 0.85, 1.5, 4.3, 0.9, 1.3, 0.6], [12, 0.2, 1.9, 7.6, 0.1, 1.7, 0]], 35);
  },

  // ------------------------------------------------------------------ 8
  bigwheel() {
    const p = new Page("day").meadow({ seed: 33, clear: 15, flowers: 30, castle: [24.5, 4.2, -36, 1.05, -0.45], clouds: 9 }); p.shadowBox(9, 0, -3); paving(p, 0, 0, 10, 5); paving(p, -1, -15, 11, 7);
    const A = (t) => t < 8.5 ? lerp(-2.75, -0.06, 1 - (1 - clamp(t / 8.5)) ** 1.35) : -0.06 + 0.10 * sin((t - 8.5) * 0.35), w = bigWheel(p, { angle: A, near: true }), c = w.cabins[0], S = [["ema", 0.84, -0.10], ["uku", 0.36, 0.04], ["frida", -0.32, 0.0], ["isa", -0.84, -0.10]].map(([n, x, z]) => { const d = p.girl(n, { lo: n === "frida" }); c.add(d.group); d.at.set(x, n === "uku" ? -2.0 : -2.13, z - 0.12); d.snap({ sit: 1, laugh: 0.4 }); return d; }), [ema, uku, frida, isa] = S;
    { const g = new THREE.SphereGeometry(1, 40, 20), m = new THREE.MeshStandardMaterial({ color: "#8fdc62", roughness: 0.95 }), o = p.add(new THREE.Mesh(g, m)); o.position.set(24.5, -1.4, -37); o.scale.set(17, 5.75, 11); p.trash.push(g, m); } // the castle stands on its own hill
    shade(w.group, false); frida.arms("out", "wave"); uku.arms("up"); ema.arms("rest", "cheek"); isa.arms("rest");
    carousel(p, { x: -7.5, z: -16, animals: ["ccHorse", "ccUnicorn"], speed: 0.6 }); tent(p, 0.5, -17.5, 1.15); tent(p, -14, -13, 1.1, 0.4, true); tent(p, 6.6, -14.5, 1.0, -0.4, true); p.prop("ffFlossCart", -2.6, 0, -11.5, 1.0, 0.2); coaster(p, { x: -7, z: -24, y: 1.2, s: 0.9, cars: 2, tap: false });
    small(p, [["ffLolliPink", -4.8, -10.5, 1.2], ["ffLolliBlue", 4.6, -10.5, 1.2], ["ffPlanter", 1.5, -10.4], ["ffPlanter", -8.6, -10.2]]); p.prop("houseMia", 17, hills(17, -24), -24, 1.6, -0.4); p.prop("houseKertu", 22, hills(22, -30), -30, 1.6, -0.4);
    p.butterflies(2, 0.8, 11.8, 2.2, 1.6);
    const castle = V(24.5, 8, -36); p.at(8.2, () => { frida.look = castle; frida.arms("rest", "point").set({ wow: 0.9, laugh: 0 }); uku.look = isa.look = castle; isa.arms("rest", "point"); }).at(10, () => { frida.set({ wow: 0, laugh: 1 }); frida.look = null; frida.arms("rest", "wave"); uku.look = null; uku.arms("up").set({ laugh: 1 }); p.hearts(frida.headPos(), "❤️", 5); }).at(11.4, () => { isa.look = frida.b.head; isa.arms("rest", "wave"); ema.arms("wave", "rest"); });
    const C = p.cam([0, 2, 9, 0, 1, 0], null, 1, 38).camera; // the camera rides along, then steps back to show the whole park
    p.tick((t) => { const q = c.position, k = smooth(5.5, 10, t), u = smooth(0, 5, t); C.from = [lerp(q.x + 0.3, -0.5, k), lerp(q.y - 1.35 + 0.5 * u, 13.3, k), lerp(lerp(6.6, 7.6, u), 7.4, k), lerp(q.x * 0.98, 1.0, k), lerp(q.y - 1.55, 10.75, k), lerp(0, -1.2, k)]; });
    return p;
  },

  // ------------------------------------------------------------------ 9
  coaster() {
    const p = new Page("day").meadow({ seed: 37, clear: 13, flowers: 60, castle: [-10, 0, -20, 0.9, 0.3] }); p.shadowBox(8.5, 0, -1); paving(p, 0, 3.0, 7, 2.6);
    const c = coaster(p, { z: -1.6 }), frida = c.sit(0, p.girl("frida", { lo: true })), isa = c.sit(1, p.girl("isa", {})); c.t0 = 0.9; frida.at.y += 0.05;
    const ema = p.girl("ema", { x: 5.3, z: 0.45, turn: -0.45 }).snap({ laugh: 0.4 }).arms("rest", "wave"), uku = p.girl("uku", { x: 4.4, z: 0.95, turn: -0.4 }).snap({ laugh: 0.6 }).arms("up"); ema.look = uku.look = c.train[0];
    const top = 0.27; let said = -1;
    p.tick((t) => {
      const k = c.k, down = k > top && k < 0.47, climb = k > 0.05 && k < top; frida.arms(climb ? "hold" : "high", climb ? "wave" : "high"); isa.arms(climb ? "rest" : "up", climb ? "wave" : "up");
      for (const d of [frida, isa]) { d.set({ laugh: climb ? 0.4 : 1, wow: k > top - 0.03 && k < top + 0.02 ? 0.9 : 0 }); }
      if (down && t % 0.1 < 0.034) { const q = c.world(k - 0.045); p.glitter(q.add(V(0, 0.4, 0.2)), 2, 0.5, null, 0.22); }
      const n = Math.floor((t + c.t0) / c.LOOP); if (k > 0.5 && n !== said) { said = n; p.hearts(at(c.train[0]).add(V(0, 1.6, 0.4)), "❤️", 4); uku.hop(0.35); ema.arms("clap"); p.at(t + 2, () => ema.arms("rest", "wave")); }
    });
    p.tap(c.train[0], () => { sound.whee(); p.glitter(at(c.train[0]).add(V(0, 1, 0.3)), 24, 1.6); }); tent(p, 10.5, -10.5, 1.2, -0.4); small(p, [["ffPlanter", -4.4, 2.0], ["ffLolliPink", 7.0, 0.6, 1.15], ["ffLolliBlue", -8.6, 0.4, 1.15]]); p.prop("ffStation", -2.6, 0, -3.9, 0.95);
    const eye = V(0, 0, 0); frida.look = isa.look = eye; const C = p.cam([0, 2, 9, 0, 1, 0], null, 1, 38).camera, q = V(0, 0, 0), s = V(-6, 1.5, 0);
    p.tick((t, dt) => { q.copy(at(c.train[0])).lerp(at(c.train[1]), 0.5); s.lerp(q, t < 0.01 ? 1 : 1 - Math.exp(-dt * 3.2)); const wide = max(smooth(0.36, 0.52, c.k) * (1 - smooth(0.93, 1, c.k)), 0), hi = 1 - wide; C.from = [lerp(1.2, s.x * 0.86 + 0.5, hi), lerp(3.0, s.y + 0.75, hi), lerp(13.4, 8.2 + 1.2 * smooth(2.6, 1.0, s.y) * smooth(0.27, 0.33, c.k), hi), lerp(0.9, s.x + 0.35, hi), lerp(2.0, s.y + 0.35, hi), lerp(0, s.z * 0.6, hi)]; eye.set(C.from[0] + 1.5, C.from[1] + 0.5, C.from[2]); });
    return p;
  },

  // ------------------------------------------------------------------ 10
  mirrors() {
    const p = new Page("room"); p.shadowBox(5.4, 0, 1); p.scene.background = new THREE.Color("#a68cf0"); p.scene.fog = null; const Z = -1.35; p.prop("ffMirrorFloor"); { const g = new THREE.PlaneGeometry(1, 1), m = new THREE.MeshBasicMaterial({ color: "#8f73e0", fog: false }); p.trash.push(g, m); for (const s of [-1, 1]) { const w = p.add(new THREE.Mesh(g, m)); w.scale.set(3.4, 3.5, 1); w.position.set(s * 5.35 - 0.25, 1.75, Z + 1.05); w.rotation.y = -s * 0.95; } }
    const PANEL = [["ffMirrorTall", -3.15, 2.5], ["ffMirrorWide", -0.25, 3.3], ["ffMirrorWavy", 2.65, 2.5]], g0 = new THREE.PlaneGeometry(1, 1);
    p.trash.push(g0);
    // behind each frame a silvery little room; in it stands the second Frida (or Uku), pulled long or wide
    const cv = document.createElement("canvas"); cv.width = 64; cv.height = 128; { const g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#d9f0ff"); gr.addColorStop(0.62, "#f3faff"); gr.addColorStop(0.75, "#cfe2f6"); gr.addColorStop(1, "#e9d9f2"); g.fillStyle = gr; g.fillRect(0, 0, 64, 128); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const back = new THREE.MeshBasicMaterial({ map: tx, fog: false, toneMapped: false }), sh = document.createElement("canvas"); sh.width = sh.height = 128; { const g = sh.getContext("2d"); g.fillStyle = "#fff"; for (const [x, w] of [[28, 16], [54, 6]]) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + w, 128); g.lineTo(x + w + 60, 0); g.lineTo(x + 60, 0); g.fill(); } }
    const ts = new THREE.CanvasTexture(sh), gloss = new THREE.MeshBasicMaterial({ map: ts, transparent: true, opacity: 0.22, depthWrite: false, fog: false }); p.trash.push(tx, back, ts, gloss);
    const panels = PANEL.map(([n, x, w]) => { const o = p.prop(n, x, 0, Z); shade(o, false); const b = p.add(new THREE.Mesh(g0, back)); b.position.set(x, 1.7, Z - 1.0); b.scale.set(w + 0.6, 3.6, 1); const s = p.add(new THREE.Mesh(g0, gloss)); s.position.set(x, 1.6, Z - 0.02); s.scale.set(n === "ffMirrorWide" ? 2.2 : 1.2, n === "ffMirrorWide" ? 1.9 : 2.6, 1); p.tap(o, () => { sound.giggle(1); p.glitter(V(x, 3.0, 0), 20, 1.6); }); return o; });
    for (const [x, c] of [[-3.15, YELLOW], [-0.25, PINK], [2.65, MINT]]) p.puff(x, 3.6, Z + 0.4, 2.2, c, 0.25, true); stringLights(p, [-5.2, 3.75, -0.9], [-0.2, 3.75, -0.9], 0.16, 18); stringLights(p, [-0.2, 3.75, -0.9], [5.2, 3.75, -0.9], 0.16, 18);
    // Frida goes from mirror to mirror; her pictures do what she does
    const frida = p.girl("frida", { lo: true, x: -2.05, z: 0.55, turn: 2.7 }).snap({ laugh: 0.4 }).arms("dress"), uku = p.girl("uku", { x: 1.75, z: 0.25, turn: 2.4 }).snap({ laugh: 0.6 }).arms("up");
    const tall = p.girl("frida", { lo: true, x: -3.15, z: Z - 0.5, onTap: () => { sound.giggle(1.3); p.hearts(V(-3.1, 2.4, -0.8), "❤️", 3); return false; } }), wide = p.girl("frida", { lo: true, x: -0.25, z: Z - 0.62, onTap: () => { sound.giggle(0.7); p.hearts(V(-0.25, 1.9, -0.8), "❤️", 3); return false; } }), wavy = p.girl("uku", { x: 2.65, z: Z - 0.5, onTap: () => { sound.giggle(1.6); p.hearts(V(2.65, 2.2, -0.8), "❤️", 3); return false; } });
    tall.group.scale.set(0.60, 1.62, 0.60); wide.group.scale.set(1.62, 1.12, 0.9); wide.at.y = 0.22; wavy.at.y = 0.25; tall.at.y = 0.24; for (const d of [tall, wide]) d.snap({ laugh: 0.4 }); wavy.snap({ laugh: 0.8 }).arms("up");
    const show = (d, on) => { d.group.visible = on; };
    p.tick((T) => {
      const t = T < 4.8 ? T : max(4.8, T - 1.5); // she stays longer at the first mirror
      const k = smooth(5.6, 7.0, t), first = t < 6.3; frida.at.x = lerp(-2.05, 0.75, k); frida.at.z = 0.55 + 0.35 * sin(k * PI); frida.want.walk = k > 0.02 && k < 0.98 ? 1 : 0; frida.group.rotation.y = k > 0 && k < 1 ? lerp(2.7, 1.57, smooth(0, 0.2, k)) + (k > 0.8 ? lerp(0, 2.0, smooth(0.8, 1, k)) : 0) : t < 5.6 ? lerp(2.7, 0.45, smooth(3.4, 4.0, t) * (1 - smooth(4.9, 5.5, t))) : lerp(3.57, 0.0, smooth(10, 11, t));
      show(tall, t < 6.4); show(wide, t > 5.9); tall.at.x = lerp(-3.15, -2.2, smooth(5.6, 6.4, t)); wide.at.x = lerp(-1.5, -0.25, smooth(5.9, 7.0, t));
      const m = first ? tall : wide; for (const n of ["L", "R"]) m.arm[n] = frida.arm[n === "L" ? "R" : "L"]; for (const n of ["laugh", "dance", "wow", "jump"]) m.want[n] = frida.want[n];
      m.group.rotation.y = 0.12 * sin(T * 1.3); wavy.group.scale.set(0.78 * (1.15 + 0.35 * sin(T * 1.4)), 0.78 * (1.3 - 0.3 * sin(T * 1.4)), 0.7); wavy.want.jump = uku.want.jump; wavy.arm.L = uku.arm.R; wavy.arm.R = uku.arm.L;
    });
    p.at(1.2, () => frida.arms("high")).at(2.4, () => { frida.set({ laugh: 1 }).arms("out", "wave"); }).at(3.4, () => frida.arms("cheek")).at(6.9, () => frida.arms("rest")).at(8.7, () => { frida.set({ wow: 0.8, laugh: 0 }).arms("cheek"); }).at(9.7, () => { frida.set({ wow: 0, laugh: 1, dance: 0.8 }).arms("wings"); uku.set({ jump: 0.6 }); }).at(11.7, () => { frida.set({ dance: 0 }).arms("mouth", "rest"); uku.set({ jump: 0 }); }).at(12.9, () => { frida.arms("up").set({ dance: 0.6 }); });
    p.tick((t) => { uku.group.rotation.y = lerp(2.5, -0.2, smooth(10.9, 11.7, t)); });
    return p.tour([[0, -1.9, 1.75, 5.0, -2.5, 1.62, -1], [6.9, -1.6, 1.75, 5.2, -2.1, 1.6, -1], [9.1, 0.6, 1.7, 5.2, 0.2, 1.5, -1], [12.5, 0.2, 1.9, 8.2, -0.15, 1.75, -1]], 36);
  },

  // ------------------------------------------------------------------ 11
  balloons() {
    const p = new Page("gold").meadow({ seed: 41, clear: 11, flowers: 70 }); p.shadowBox(6.5); paving(p, 0, 0.3, 8, 5);
    const sel = seller(p, { x: -3.9, z: -0.7, turn: 0.55 }).snap({ laugh: 0.4 }).arms("wand", "wave"), CO = [RED, YELLOW, BLUE, MINT, LILAC, PINK, ORANGE]; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.2 + 0.05 * i; balloon(p, CO[i % 7], inHand(sel, "L"), { heart: i % 3 === 1, len: 1.15 + 0.12 * (i % 4), lean: [cos(a) * r * 1.05, 0, sin(a) * r * 0.6], size: 1.05 }); }
    const frida = p.girl("frida", { x: -1.35, z: 0.75, turn: 0.2, lo: true }).snap({ laugh: 0.6 }).arms("wandUp", "rest"), uku = p.girl("uku", { x: 0.2, z: 1.0, turn: 0.05 }).snap({ laugh: 0.7 }).arms("rest", "wandUp"), ema = p.girl("ema", { x: 3.35, z: -0.25, turn: -0.4 }).snap({ laugh: 0.3 }).arms("wandUp", "rest"), isa = p.girl("isa", { x: 2.0, z: 0.15, turn: -0.35 }).snap({ laugh: 0.3 }).arms("wandUp", "rest");
    balloon(p, PINK, inHand(frida, "L"), { heart: true }); balloon(p, MINT, inHand(ema, "L"), { len: 0.8 }); balloon(p, LILAC, inHand(isa, "L"), { len: 0.75, lean: [0.35, 0, 0] });
    const b = balloon(p, RED, inHand(uku, "R"), { size: 1.12, len: 0.8 }), GO = 3.2, GET = 6.1, v = V(0, 0, 0), start = V(0, 0, 0);
    p.at(GO, () => { start.copy(b.pos); b.free = (q, t) => { const k = clamp((t - GO) / (GET - GO)); q.set(start.x + 1.05 * k + 0.12 * sin(t * 2.6), lerp(start.y, 3.42, 1 - (1 - k) ** 1.5) + 0.05 * sin(t * 3), lerp(start.z, 0.55, k)); }; uku.set({ laugh: 0, wow: 1 }).arms("high"); uku.look = b.obj; uku.want.tiptoe = 1; frida.look = ema.look = isa.look = b.obj; frida.set({ laugh: 0, wow: 0.9 }).arms("wandUp", "point"); })
      .at(4.4, () => { isa.arms("wandUp", "high").set({ wow: 0.5, laugh: 0 }); uku.hop(0.3); }).at(5.2, () => uku.hop(0.35)).at(GET - 0.32, () => isa.hop(0.75))
      .at(GET, () => { b.free = null; b.tie = inHand(isa, "R"); b.vel.set(0, 0, 0); p.glitter(b.pos.clone().add(V(0, -0.5, 0.2)), 36, 1.8); isa.set({ wow: 0, laugh: 1 }); uku.set({ wow: 0, laugh: 1, tiptoe: 0 }); frida.set({ wow: 0, laugh: 1 }); ema.arms("wandUp", "cheek").set({ laugh: 1 }); })
      .at(7.6, () => { isa.arms("wandUp", "point"); uku.arms("rest", "reach"); uku.look = isa.b.head; }).at(8.9, () => { b.tie = inHand(uku, "R"); uku.arms("clap", "wandUp"); uku.arms("rest", "wandUp"); p.hearts(uku.headPos(), "❤️", 6); isa.arms("wandUp", "rest"); }).at(10, () => { uku.look = frida.look = ema.look = null; isa.look = uku.b.head; uku.hop(0.3); frida.twirl(); ema.arms("wandUp", "wave"); isa.arms("wandUp", "wave"); });
    p.tick((t) => { const k = smooth(4.3, 5.6, t), m = smooth(7.0, 7.8, t); isa.at.x = lerp(lerp(2.0, 1.38, k), 1.25, m); isa.at.z = lerp(0.15, 0.5, k); isa.want.walk = (t > 4.3 && t < 5.5) ? 1 : 0; isa.group.rotation.y = lerp(-0.35, -0.55, m) + 0.35 * smooth(10, 11, t); if (t > 11 && t % 3 < 0.03) uku.hop(0.25); });
    tent(p, -9.2, -10.5, 1.2, 0.4); bigWheel(p, { x: 6.2, z: -13, s: 0.8, lite: true }); tent(p, 0.2, -14, 1.05, 0, true); small(p, [["ffPlanter", -5.6, -0.4], ["ffPlanter", 5.2, -0.4]]);
    return p.tour([[0, -0.6, 1.7, 7.2, -0.4, 1.65, 0], [3.2, 0.2, 1.7, 6.0, 0.3, 1.7, 0], [6, 0.9, 2.0, 7.0, 0.9, 2.2, 0], [9, 0.7, 1.7, 5.6, 0.7, 1.55, 0], [13, -0.2, 1.9, 9.0, -0.2, 1.95, 0]], 35);
  },

  // ------------------------------------------------------------------ 12
  lights() {
    const p = new Page("night").meadow({ seed: 45, clear: 11.5, flowers: 40, trees: true }); p.shadowBox(6.5); paving(p, 0, 0, 8.6, 5.6); p.stars(220); p.moon(-15, 19, -44, 3.4);
    const w = bigWheel(p, { x: 4.4, z: -9.5, s: 0.94, angle: (t) => t * 0.16 }), cc = carousel(p, { x: -5.4, z: -7.2, s: 0.95, speed: 0.5, animals: ["ccHorse", "ccUnicorn", "ccSwan"] }); p.puff(4.4, 7.6, -11, 15, "#ff9ad0", 0.3, true); p.puff(-5.4, 2.6, -5.0, 8, "#ffcf80", 0.3, true); tent(p, -12.5, -13, 1.2, 0.5, true); tent(p, 12.4, -12, 1.2, -0.5); tent(p, -0.6, -15, 1.05);
    for (const [a, b] of [[[-7.2, 3.9, -1.6], [-2.4, 4.3, -2.4]], [[-2.4, 4.3, -2.4], [2.6, 4.3, -2.4]], [[2.6, 4.3, -2.4], [7.4, 3.9, -1.6]]]) stringLights(p, a, b, 0.42, 18, { size: 0.065 });
    // fairy lights in the trees and on the lawn, a thousand and more
    const r = rand(3), pts = []; for (let i = 0; i < 1100; i++) { const x = lerp(-26, 26, r()), z = lerp(-27, -9.5, r()), y = r() < 0.55 ? 0.15 + r() * 0.3 : 1.4 + r() * 2.8; if (abs(x) > 3 || z < -16) pts.push([x, hills(x, z) + y, z]); }
    bulbs(p, p.scene, pts, { size: 0.05, balls: false, glow: 17, mode: "twinkle", cols: ["#ffe08a", "#ffb3da", "#9fdcff", "#fff3c0", "#c9a8ff"] });
    lamps(p, [[-4.6, -0.6, 1.3], [5.0, -0.6, 1.3]]); small(p, [["ffPlanter", -5.5, 0.3], ["ffPlanter", 5.9, 0.3]]);
    const isa = p.girl("isa", { x: 0.55, z: 0.35, turn: -0.4 }).snap({ laugh: 0.4 }).arms("rest", "cheek"), frida = p.girl("frida", { x: -0.45, z: 0.75, turn: 0.75, lo: true }).snap({ wow: 0.6 }).arms("cheek"), ema = p.girl("ema", { x: 1.95, z: -0.05, turn: -0.35 }).snap({ laugh: 0.3 }).arms("rest"), uku = p.girl("uku", { x: -1.75, z: 0.55, turn: 0.25 }).snap({ laugh: 0.4 }).arms("rest", "point");
    const ted = prop("kaisuKaru"); ted.position.set(0.06, -0.08, 0.17); ted.scale.setScalar(0.95); uku.b.chest.add(ted); uku.arms(() => [0.075, 0.80, 0.2], "point"); p.tap(ted, () => { sound.squeak(); p.hearts(at(ted).add(V(0, 0.4, 0.2))); }); isa.arms("rest");
    frida.look = isa.b.head; isa.look = frida.b.head; balloon(p, RED, inHand(ema, "L"), { len: 0.8, lean: [0.2, 0, 0] }); ema.arms("wandUp", "rest");
    p.at(1.6, () => { frida.set({ wow: 0, talk: 0.8, laugh: 0.3 }).arms("dress", "out"); }).at(5.4, () => { frida.set({ talk: 0, laugh: 1 }).arms((t) => [0.13, 0.98, 0.33], (t) => [0.1, 0.96, 0.33]); isa.arms((t) => [0.06, 0.72, 0.30], (t) => [0.22, 0.72, 0.28]).set({ laugh: 1 }); p.hearts(V(0.05, 2.0, 1), "❤️", 7); }).at(8.6, () => { frida.look = isa.look = null; frida.arms("up"); isa.arms("rest", "wave"); ema.arms("wandUp", "wave").set({ laugh: 0.8 }); });
    p.tick((t) => { const k = smooth(5.0, 5.7, t) * (1 - smooth(8.4, 9.2, t)); frida.at.x = -0.45 + 0.28 * k; frida.at.z = 0.75 - 0.1 * k; isa.group.rotation.y = lerp(-0.4, -0.75, k); frida.group.rotation.y = lerp(0.75, 0.15, smooth(8.6, 9.4, t)); isa.group.rotation.x = 0.05 * k; });
    let n = 6.4; p.tick((t) => { if (t > n) { n = t + 1.9; p.firework(V(-9 + Math.random() * 16, 11 + Math.random() * 5, -26), [PINK, YELLOW, BLUE, MINT, LILAC][(Math.random() * 5) | 0], 44, 3.6); } });
    p.miss = (ray) => { const q = ray.at(26, V(0, 0, 0)); if (q.y > 5) { sound.whizz(); p.firework(q, undefined, 50, 4); } };
    return p.cam([0.2, 1.7, 6.4, 0.1, 1.6, 0], [0, 2.1, 11.2, 0.1, 2.75, 0], 6, 37);
  },

  // ------------------------------------------------------------------ 13
  bedtime() {
    const p = new Page("roomNight"); room(p, "roomBed", { curtain: "#c987c4" }); bed(p, -1.75, 0, 0.45, "frida"); const U = bed(p, 2.1, 0, 0.75, "uku", { s: 0.86 }); p.prop("nightstand", 0.35, 0, 0.0, 1.0); p.prop("rug", 0.2, 0.01, 2.4, 1.1);
    const crown = p.prop("crownFrida", 0.35, 0.63, 0.02, 0.9); p.jewels(crown, 2); p.tap(crown, () => { sound.chime(); p.glitter(crown.position.clone().add(V(0, 0.15, 0)), 18); });
    const ted = prop("kaisuKaru"); ted.position.set(-0.30, 0.93, 0.33); ted.rotation.set(-0.75, 0.45, 0.9); ted.scale.setScalar(1.05); U.group.add(ted); U.girl.arms(() => [0.2, 0.86, 0.24], () => [0.05, 0.83, 0.27]).snap(); p.tap(ted, () => { sound.squeak(); p.hearts(at(ted).add(V(0, 0.3, 0.2)), "❤️", 4); });
    p.tick((t) => { ted.position.y = 0.93 + 0.012 * sin(t * 1.5 + U.girl.seed); });
    const b = balloon(p, RED, (v) => v.set(3.18, 0.86, 1.25), { len: 0.95 });
    // her dream: the carousel goes round and round on a cloud
    const D = dream(p, -0.95, 2.18, 0.0, 1.0, 0.2, (g) => { const c = carousel(p, { parent: g, s: 0.235, speed: 0.55, tap: false }); shade(c.group, false); p.dreamer = c; });
    p.puff(-0.95, 2.75, -0.5, 3.4, "#ffc9ea", 0.34, true); p.tap(D, () => { p.dreamer.party(); sound.magic(); p.glitter(at(D).add(V(0, 0.8, 0.6)), 26, 1.2); });
    for (const [i, x, y, s] of [[0, -1.95, 1.58, 0.05], [1, -1.75, 1.76, 0.08], [2, -1.5, 1.93, 0.12]]) { const m = p.puff(x, y, 0.45, 0.001, "#ffffff", 0.85); p.tick((t) => m.scale.setScalar(max(0.001, s * 2 * smooth(0.6 + i * 0.3, 1.1 + i * 0.3, t) * (1 + 0.08 * sin(t * 2 + i))))); }
    zzz(p, -2.45, 1.45, 0.85, 0.24, 1.9); zzz(p, 1.45, 1.25, 1.1, 0.2, 1.6);
    return p.cam([1.6, 1.75, 4.9, 1.5, 1.05, 0.4], [0.15, 1.95, 7.0, 0.2, 1.72, 0], 6.5, 34);
  },

  // ------------------------------------------------------------------ 14
  end() {
    const p = new Page("night").meadow({ seed: 49, clear: 11, flowers: 50, castle: [-7.4, 0, -20, 1.0, 0.3] }); p.shadowBox(6); paving(p, 0, 0.4, 7, 4.6); p.stars(240); p.moon(-13, 17, -44, 4.2);
    bigWheel(p, { x: 4.6, z: -9.5, s: 0.9, angle: (t) => t * 0.14 }); p.puff(4.6, 7.2, -11, 14, "#ff9ad0", 0.3, true); tent(p, -4.4, -10.5, 1.05, 0.2); lamps(p, [[-2.6, 0.2, 1.25], [2.7, 0.2, 1.25]]);
    p.prop("bench", 0, 0, 0.3, 1.1); const sit = (n, x, s, a) => { const o = p.prop(n, x, 0.5, 0.36, s, a), jump = bounce(p, o, 0.15); p.tap(o, () => { jump(); (n.startsWith("ffDuck") ? sound.quack : sound.squeak)(); p.hearts(o.position.clone().add(V(0, 0.5, 0.2)), "❤️", 3); }); p.tick((t) => { o.rotation.z = 0.05 * sin(t * 1.5 + x * 4); }); return o; };
    const k = sit("kaisuKaru", -0.05, 1.5, 0.05); sit("ffDuckY", 0.52, 1.5, -0.3); sit("teddy", -0.62, 1.05, 0.25); balloon(p, RED, (v) => v.set(0.12, 0.86, 0.55), { len: 0.95, size: 1.2 }); balloon(p, PINK, (v) => v.set(-0.85, 0.95, 0.3), { len: 0.95, size: 1.15, heart: true, lean: [-0.1, 0, 0] });
    stringLights(p, [-2.6, 2.3, 0.2], [2.7, 2.3, 0.2], 0.28, 18, { size: 0.055 }); const r = rand(8), pts = Array.from({ length: 700 }, () => { const x = lerp(-24, 24, r()), z = lerp(-26, -8, r()); return [x, hills(x, z) + (r() < 0.6 ? 0.2 : 1.4 + r() * 2.6), z]; }); bulbs(p, p.scene, pts, { size: 0.05, balls: false, glow: 17, mode: "twinkle", cols: ["#ffe08a", "#ffb3da", "#9fdcff", "#c9a8ff"] });
    small(p, [["ffPlanter", -3.6, 0.1], ["ffPlanter", 3.7, 0.1]]); let n = 3; p.tick((t) => { if (t > n) { n = t + 3.4; p.firework(V(-9 + Math.random() * 12, 13 + Math.random() * 4, -28), undefined, 44, 3.4); } });
    p.miss = (ray) => { const q = ray.at(26, V(0, 0, 0)); if (q.y > 5) { sound.whizz(); p.firework(q, undefined, 50, 4); } };
    p.lift = -0.12;
    return p.cam([0.1, 1.5, 6.2, 0, 1.35, 0], [0.2, 2.1, 10.2, 0.2, 2.6, 0], 9, 36);
  },
};
