// Rex on vihane: his fine tower falls, he roars, and learns to breathe the anger out. Anger is a little volcano that grows on the head: it bubbles,
// it spits, and with every long breath out it gets smaller. Whoever is angry has one (Rex, later Tipi); nobody is bad and nobody is told off.
import * as THREE from "three";
import { Page, rand } from "./stage.js";
import { smooth, lerp, clamp, stomping, STOMP } from "./dino.js";
import { many } from "./models.js";
import { sound } from "./sound.js";
import { V, walk, cheerAll, home, lake, stick, thought } from "./common.js";
import { retap } from "./camp.js";
import { word } from "./goodnight.js";
import { tears, eyeOf } from "./kinder.js";

const { sin, cos, PI, max, min, abs, floor, hypot, sqrt } = Math;
const pose = (d, f) => { const old = d.extra; d.extra = (R, dd, t) => { old?.(R, dd, t); f(R, dd, t); }; return d; };
const sit = (d, k = 1) => pose(d, (R, dd) => { dd.body.position.y -= 0.36 * k; R("legL", -1.32 * k); R("legR", -1.32 * k); R("tail1", 0.36 * k); });
const swell = (u, a, b, soft = 0.5) => smooth(a, a + soft, u) * (1 - smooth(b - soft, b, u));
const en = () => document.documentElement.lang === "en";
const Y = V(0, 1, 0), COLS = ["blockRed", "blockYellow", "blockBlue", "blockGreen"], B = 0.42, BS = B / 0.5;
/** a soft ball that flies, falls and is gone */
const blob = (p, at, size, color, v, life = 1, air = 0.6, add = false, opacity = 0.95) => p.bits.push({ m: p.puff(at.x, at.y, at.z, size, color, opacity, add), v, spin: [0, 0], life, air });
const wild = (k = 1) => (Math.random() - 0.5) * 2 * k;

// ------------------------------------------------------------------ the volcano on the head
const PLACE = { rex: [0, 0.7, 0.0], tipi: [0, 0.32, 0.06], anki: [0, 0.3, 0.06] };
/** st.want = how big (0 = none, 0.12 = a nut, 1 = big, 1.5 = roaring), st.now = right now, st.steam = 0..1 a lot of white steam (breathing out), st.spit(n) */
function volcano(p, d, size = 1, { at = PLACE[d.name] } = {}) {
  const body = p.prop("headVolcano"), st = { body, want: size, now: size, steam: 0, hit: -9, pace: 1.6 }, top = V(0, 0, 0);
  d.b.head.add(body); body.position.set(...at);
  const glow = p.puff(0, 0, 0, 1, "#ff7a2b", 0, true), smoke = Array.from({ length: 7 }, () => p.puff(0, 0, 0, 0.1, "#ffffff", 0));
  let ph = 0, next = 0.6;
  st.top = () => body.localToWorld(top.set(0, 1, 0));
  st.spit = (n = 8, k = 1) => { const a = st.top().clone(); for (let i = 0; i < n; i++) blob(p, a, 0.1 + Math.random() * 0.12, i % 3 ? "#ff7a2b" : "#ffc63f", V(wild(1.5 * k), (2 + Math.random() * 1.8) * k, wild(0.8) + 0.4), 0.9, 0.5); };
  st.poke = () => { st.hit = p.t; st.spit(6, 0.5 + 0.5 * min(1, st.now)); };
  p.tick((t, dt) => {
    st.now += (st.want - st.now) * min(1, dt * st.pace);
    const s = st.now, u = t - st.hit, boil = min(1, s * 1.4), q = 1 + sin(t * 9) * 0.03 * boil + (u < 0.7 ? sin(u * 18) * 0.16 * (1 - u / 0.7) : 0), w = 0.17 + 0.4 * min(s, 1.15), h = (0.13 + 0.86 * s) * q;
    body.visible = s > 0.015; const in_ = smooth(0, 0.08, s);
    body.scale.set(w * in_ / sqrt(q) + 0.001, h * in_ + 0.001, w * in_ / sqrt(q) + 0.001);
    body.rotation.z = sin(t * 6.3) * 0.03 * boil;
    st.top(); ph += dt * (0.32 + 0.3 * boil + st.steam * 0.5);
    glow.position.copy(top); glow.scale.setScalar(0.35 + 1.3 * s); glow.material.opacity = body.visible ? 0.55 * boil * (0.85 + 0.15 * sin(t * 7)) : 0;
    smoke.forEach((m, i) => { const k = (ph + i / 7) % 1, big = 0.25 + 0.75 * min(1.2, s) + st.steam * 0.5; m.position.set(top.x + sin(k * 6 + i * 2) * 0.12 + k * 0.25 * big, top.y + k * 1.25 * big, top.z); m.scale.setScalar((0.16 + k * 0.75) * big); m.material.opacity = body.visible ? min(1, 0.3 + s * 0.5 + st.steam) * 0.75 * sin(k * PI) : 0; });
    if (t > next) { next = t + 0.5 + Math.random() * 0.8; if (s > 0.35) st.spit(s > 0.8 ? 2 : 1, 0.55); }
  });
  p.tap(body, () => { st.poke(); sound.bubble(); });
  return st;
}
/** an angry face, tight fists, and a volcano: a tap makes it grumble */
const FURY = { angry: 1, wag: 0, worry: 0 };
const fists = (d, k = () => 1) => pose(d, (R, dd, t) => { const q = k(t), z = sin(t * 23) * 0.03 * q; for (const [n, s] of [["L", 1], ["R", -1]]) { R(`arm${n}`, 0.12 * q + z, 0, s * 0.3 * q); R(`hand${n}`, -0.5 * q); } });
/** the hot tummy */
function belly(p, d, k = () => 1, size = 0.95) {
  const g = p.puff(0, 0, 0, size, "#ff4a22", 0), v = V(0, 0, 0);
  p.tick((t) => { d.b.hips.localToWorld(v.set(0, 0.24, 0.6)); g.position.copy(v); g.scale.setScalar(size * (1 + 0.08 * sin(t * 5))); g.material.opacity = 0.6 * k(t) * (0.8 + 0.2 * sin(t * 5)); });
}
const grumble = (p, d, vol) => retap(p, [d], () => { vol.poke(); sound.grumble(); d.hop(0.25); });

// ------------------------------------------------------------------ the tower
const TOWER = [["blockBlue", -1, 0], ["blockYellow", 0, 0], ["blockRed", 1, 0], ["blockGreen", -1, 1], ["blockRed", 1, 1], ["blockYellow", -1, 2], ["blockBlue", 0, 2], ["blockGreen", 1, 2], ["blockRed", -1, 3], ["blockYellow", 1, 3],
  ["blockBlue", -0.5, 4], ["blockGreen", 0.5, 4], ["blockRed", 0, 5], ["castleRoof", 0, 6], ["stone", 0, 1], ["shell", 0, 3], ["banner", 0, 7.35]];
// where the pieces lie afterwards (from the foot of the tower)
const SPOTS = [[-1.75, 0.35], [-0.55, 0.45], [0.75, 0.5], [-1.15, 1.1], [1.45, 1.15], [-2.35, 1.15], [0.05, 1.15], [2.0, 0.35], [-1.25, -0.45], [1.25, -0.5], [-0.55, 1.85], [0.75, 1.8], [2.55, 1.05], [-1.9, 1.9], [0.1, -0.35], [1.65, 1.85], [-2.7, 0.2]];
const HALF = { castleRoof: 0.31, stone: 0.18, shell: 0.2, banner: 0.05 };
/** a little flag on a stick, the foot of the stick at the origin */
function banner(p, color = "flagYellow", s = 1) {
  const g = p.add(new THREE.Group()), pole = new THREE.CylinderGeometry(0.018, 0.022, 0.8, 8), mat = new THREE.MeshStandardMaterial({ color: "#fff3d6" }), f = p.prop(color, 0.02, 0.6, 0, 1.15);
  p.trash.push(pole, mat); const o = new THREE.Mesh(pole, mat); o.position.y = 0.4; o.castShadow = true; g.add(o, f); g.scale.setScalar(s); f.rotation.z = PI / 2;
  p.tick((t) => { f.rotation.y = sin(t * 2.6 + color.length) * 0.35; });
  return g;
}
/** the tower at x, z. clear = [[x, z, r], ..]: nothing lies there after the fall, somebody stands there; nor to the right of `right`. st.list[i] = { g, home, in: 0..1 } ; st.fall(t) = it falls at t; st.lie() = it has fallen already */
function tower(p, x, z, { skip = [], clear = [], right = 99 } = {}) {
  const st = { list: [], t0: null }, r = rand(4);
  TOWER.forEach(([model, cx, floor_], i) => {
    if (skip.includes(model)) return;
    const half = HALF[model] ?? B / 2, g = p.add(new THREE.Group()), o = model === "banner" ? banner(p) : p.prop(model, 0, 0, 0, model === "castleRoof" ? 1 : model === "stone" ? 0.95 : model === "shell" ? 0.8 : BS);
    o.position.y = -half; g.add(o);
    const at = V(x + SPOTS[i][0], 0, z + SPOTS[i][1]); for (const [cx, cz, cr] of clear) { const dx = at.x - cx, dz = at.z - cz, L = hypot(dx, dz) || 1; if (L < cr) { const side = dx < 0 ? -1 : 1, far = cr + 0.35 * L; at.set(cx + side * max(0.85, abs(dx) / L) * far, 0, cz + (dz / L) * far * 0.55); } }
    if (at.x > right) at.set(right - (at.x - right) * 0.55, 0, at.z - 0.9);
    const [sx, sz] = [at.x - x, at.z - z], turn = (r() - 0.5) * 0.12, it = { g, o, model, i, half, home: V(x + cx * (B + 0.012), floor_ * B + half, z), spot: V(x + sx, half + (model === "castleRoof" ? 0.02 : 0), z + sz), turn, hit: -9, rx: model === "stone" || model === "shell" ? 0 : model === "banner" ? 0 : (r() < 0.5 ? 1 : -1) * PI * (1 + floor(r() * 2)) / 2, rz: model === "banner" ? -PI / 2 + 0.06 : model === "castleRoof" ? 1.9 : 0, ry: r() * 6 };
    if (model === "castleRoof") { it.rx = 0; it.ry = 0.55; }
    st.list.push(it);
    p.tap(g, () => { it.hit = p.t; sound[model === "stone" || model === "shell" ? "chime" : "clack"](); if (model === "stone" || model === "shell") p.hearts(g.position.clone(), "★", 2); st.touch?.(it); });
  });
  const place = (it, t) => {
    const { g, home: a, spot: b, half } = it, u = st.t0 === null ? 0 : t - st.t0 - 0.02 * it.i, D = 0.62 + 0.035 * TOWER[it.i][2] * 2, k = clamp(u / D), e = 1 - (1 - k) ** 1.6;
    const v = (half - a.y + 4.75 * D * D) / D, hopY = (w, d0, h) => (w > d0 && w < d0 + 0.34 ? 4 * h * ((w - d0) / 0.34) * (1 - (w - d0) / 0.34) : 0);
    const jump = 0.45 * sin(clamp((t - it.hit) / 0.45) * PI);
    g.position.set(lerp(a.x, b.x, e), (u <= 0 ? a.y : u < D ? a.y + v * u - 4.75 * u * u : b.y + hopY(u, D, 0.22)) + (st.free ? 0 : jump), lerp(a.z, b.z, e));
    g.rotation.set(it.rx * e, lerp(it.turn, it.ry, e), it.rz * e);
    if (u <= 0) { const sway = sin(t * 1.8) * 0.006 * TOWER[it.i][2]; g.position.x += sway + (st.lean ?? 0) * a.y * 0.12; g.rotation.z = (st.lean ?? 0) * 0.08; }
  };
  p.tick((t) => { for (const it of st.list) if (!it.own) place(it, t); });
  st.fall = (t = p.t) => { st.t0 = t; };
  st.lie = () => { st.t0 = -99; st.list.forEach((it) => place(it, 0)); return st; };
  st.get = (model) => st.list.find((it) => it.model === model);
  return st;
}
/** the meadow in front of Rex's cave, where the tower stood */
function yard(light = "morning", { seed = 7, clear = 9.5, r = 9, den = true, ...rest } = {}) {
  const p = new Page(light).meadow({ seed, clear, ...rest });
  p.shadowBox(r);
  if (den) home(p, -7.6, -5.2, 1.5, "flagGreen", 0.5);
  p.add(many("dandyYellow", [[-3.6, 0, 2.7, 1.2, 0.3], [3.9, 0, 2.3, 1.1, -0.3], [-5.3, 0, 0.4, 1.3, 0.5], [5.4, 0, -0.4, 1.3, 0], [2.6, 0, -2.6, 1.3, 0.2], [-2.4, 0, -2.9, 1.2, 0]], { shadow: false }));
  return p;
}
const mum = (p, opts = {}) => { const m = p.dino("mama", { size: 0.95, ...opts }); retap(p, [m], () => { sound.lull(floor(p.t)); p.hearts(m.headPos().add(V(0, 0.5, 0)), "❤️", 3); }); return m; };

// ------------------------------------------------------------------ the dandelion and the breath
const SEEDS = 84, GOLD = PI * (3 - sqrt(5));
/** a dandelion clock. g.position = the middle of the ball, st.base = where the stalk begins (world). st.blow(k, dir) = the first k of the seeds fly;
    st.fill(dt) = new ones grow. ghost = one that is only imagined */
function dandy(p, { s = 1, ghost = false } = {}) {
  const at = V(0, 0, 0), base = V(0, -1, 0), stem = p.prop("dandyStem"), seeds = many("dandySeed", Array.from({ length: SEEDS }, () => [0, 0, 0, 1]), { shadow: false }), dirs = [], list = [];
  const im = seeds.children, still = im.map((o) => { const m = new THREE.Matrix4(); o.getMatrixAt(0, m); o.frustumCulled = false; return m; });
  p.add(seeds);
  const glow = p.puff(0, 0, 0, 1, ghost ? "#bfe6ff" : "#ffffff", 0, true);
  if (ghost) for (const o of [stem, seeds]) o.traverse((m) => { if (!m.isMesh) return; m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.55; m.material.depthWrite = false; m.material.emissive.set("#9fdcff"); m.material.emissiveIntensity = 0.5; m.castShadow = false; p.trash.push(m.material); });
  for (let i = 0; i < SEEDS; i++) { const y = 1 - (2 * (i + 0.5)) / SEEDS, r = sqrt(1 - y * y), d = V(cos(i * GOLD) * r, y, sin(i * GOLD) * r); dirs.push(d); list.push({ g: 1, age: null, pos: V(0, 0, 0), v: V(0, 0, 0), q: new THREE.Quaternion().setFromUnitVectors(Y, d), order: 0, spin: Math.random() * 6 }); }
  const st = { at, base, stem, s, on: 1, glow, k: 1 }, m = new THREE.Matrix4(), w = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = V(0, 0, 0), sc = V(1, 1, 1);
  const toward = V(1, 0, 0);
  st.blow = (k, dir, speed = 1) => { toward.copy(dir).normalize(); list.forEach((it, i) => { if (it.age !== null || it.g < 0.4) return; it.order = 0.5 - 0.5 * dirs[i].dot(toward); if (it.order <= k) { it.age = 0; it.pos.copy(at); it.v.copy(toward).multiplyScalar((1.1 + Math.random() * 1.1) * speed).add(v.set(wild(0.35), 0.15 + Math.random() * 0.5, wild(0.45))); } }); };
  st.fill = (dt) => list.forEach((it) => { if (it.age !== null && it.age > 1.9) { it.age = null; it.g = 0; } if (it.age === null) it.g = min(1, it.g + dt * 0.75); });
  p.tap(stem, () => { sound.chime(); p.hearts(at.clone(), "★", 2); });
  p.tick((t, dt) => {
    v.copy(at).sub(base); const L = v.length(); stem.position.copy(base); stem.quaternion.setFromUnitVectors(Y, v.normalize()); stem.scale.set(s, max(0.01, L / 0.8), s); stem.visible = seeds.visible = st.on > 0.02;
    glow.position.copy(at); glow.scale.setScalar(1.5 * s); glow.material.opacity = (ghost ? 0.3 : 0.12) * st.on;
    list.forEach((it, i) => {
      if (it.age === null) { q.copy(it.q); v.copy(at); sc.setScalar(max(0.001, s * smooth(0, 1, it.g) * st.on * st.k)); }
      else { it.age += dt; it.v.x += sin(t * 2.4 + it.spin) * dt * 0.5; it.v.y += (0.12 + 0.3 * sin(t * 1.7 + it.spin)) * dt; it.v.multiplyScalar(1 - dt * 0.35); it.pos.addScaledVector(it.v, dt); v.copy(it.pos); q.setFromEuler(e.set(sin(t * 2 + it.spin) * 0.6, it.spin + t, cos(t * 1.6 + it.spin) * 0.6)); sc.setScalar(max(0.001, s * 1.15 * (1 - smooth(2.6, 3.6, it.age)) * st.on)); }
      w.compose(v, q, sc); im.forEach((o, j) => o.setMatrixAt(i, m.multiplyMatrices(w, still[j])));
    });
    im.forEach((o) => { o.instanceMatrix.needsUpdate = true; });
  });
  return st;
}

/** pictures of the guide, drawn once: a ring, a disc, a hand that presses, a word */
function drawn(p, w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"));
  const tex = new THREE.CanvasTexture(c), m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }), o = p.add(new THREE.Sprite(m));
  tex.colorSpace = THREE.SRGBColorSpace; p.trash.push(tex, m); o.renderOrder = 20;
  return o;
}
const say = (p, text, color) => drawn(p, 512, 128, (g) => { const caps = document.body.classList.contains("caps"); g.font = "800 84px 'Baloo 2', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 16; g.lineJoin = "round"; g.strokeStyle = "rgba(60,40,110,.8)"; const s = caps ? text.toUpperCase() : text; g.strokeText(s, 256, 68); g.fillStyle = color; g.fillText(s, 256, 68); });
/** the guide: a disc that grows to the ring = breathe in, and shrinks = blow out; a hand shows how to press. show(air, phase, down) */
function guide(p, [x, y, z], s = 1) {
  const disc = (color) => drawn(p, 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 62); r.addColorStop(0, "#ffffff"); r.addColorStop(0.35, color); r.addColorStop(1, color); g.fillStyle = r; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); });
  const inn = disc("#7fd6ff"), out = disc("#ffc95c");
  const ring = drawn(p, 256, 256, (g) => { g.lineWidth = 10; g.strokeStyle = "rgba(60,40,110,.45)"; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke(); g.lineWidth = 7; g.lineCap = "round"; g.strokeStyle = "#ffffff"; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(128, 128, 116, (i / 16) * 6.283, ((i + 0.55) / 16) * 6.283); g.stroke(); } });
  const hand = drawn(p, 160, 200, (g) => { g.fillStyle = "#fff"; g.strokeStyle = "#5a3f8a"; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath(); g.moveTo(58, 24); g.quadraticCurveTo(74, 4, 90, 24); g.lineTo(90, 88); g.quadraticCurveTo(140, 84, 142, 118); g.lineTo(134, 168); g.quadraticCurveTo(130, 192, 104, 192); g.lineTo(76, 192); g.quadraticCurveTo(58, 192, 46, 168); g.lineTo(20, 124); g.quadraticCurveTo(24, 100, 58, 120); g.closePath(); g.fill(); g.stroke(); });
  const words = { in: say(p, en() ? "smell …" : "nuusuta …", "#bdeaff"), out: say(p, en() ? "blow …" : "puhu …", "#ffe08a") };
  for (const o of [ring, inn, out, hand, ...Object.values(words)]) o.position.set(x, y, z);
  ring.renderOrder = 18; hand.renderOrder = 22; ring.scale.setScalar(1.9 * s); hand.position.set(x + 0.22 * s, y - 0.42 * s, z); words.in.position.y = words.out.position.y = y - 1.28 * s;
  const st = { k: 1 }; let press = 0;
  st.show = (air, phase, down, dt, t) => {
    const r = (0.42 + 1.3 * air) * s, going = phase === "out"; press += ((down ? 1 : 0) - press) * min(1, dt * 9);
    inn.scale.setScalar(r); out.scale.setScalar(r); inn.material.opacity = going ? 0 : 0.8 * st.k; out.material.opacity = going ? 0.8 * st.k : 0;
    ring.material.opacity = (0.75 + 0.25 * sin(t * 3)) * st.k; ring.material.rotation = t * 0.12;
    const h = lerp(0.95, 0.76, press) * s; hand.scale.set(h * 0.8, h, 1); hand.position.y = y - lerp(0.36, 0.42, press) * s + (press < 0.5 ? 0.05 * sin(t * 3) : 0); hand.material.opacity = lerp(0.6, 1, press) * st.k;
    for (const [n, o] of Object.entries(words)) { const on = (n === "out") === going && phase !== "rest" ? 1 : 0; o.material.opacity += (on * st.k - o.material.opacity) * min(1, dt * 7); const b = (1 + 0.06 * sin(t * 2.5)) * s; o.scale.set(2.1 * b, 0.525 * b, 1); }
  };
  return st;
}

/** breathing together. Press and hold = in, let go = a long way out; a quick tap = one whole breath; nobody there = they breathe by themselves.
    `n` whole breaths take the volcano from `from` to `to`. d blows, `also` breathe along. Nothing can go wrong: every bit of air counts */
const IN = 3.2, OUT = 4.6;
function breathing(p, d, vol, flower, { from, to, n = 3, also = [], at = [2.9, 2.5, 0], size = 1, done = null, first = 1.4 } = {}) {
  const g = guide(p, at, size), st = { air: 0, phase: "rest", since: 0, peak: 0, count: 0, down: false, self: true, queued: false, touched: -99, breaths: 0 }, mouth = V(0, 0, 0), dir = V(1, 0, 0), a = V(0, 0, 0);
  let downAt = 0, blown = 0, wait = first, puff = 0;
  const start = (self) => { st.phase = "in"; st.since = p.t; st.self = self; if (p.t - st.touched < 1) sound.breatheIn(IN); };
  const letGo = () => { st.phase = "out"; st.since = p.t; st.peak = max(0.12, st.air); blown = 0; if (p.t - st.touched < IN + 3) sound.breatheOut(1 + st.peak * 3.6); };
  p.hold = (on) => {
    st.touched = p.t;
    if (on) { st.down = true; downAt = p.t; if (st.phase === "rest") start(false); else if (st.phase === "in") st.self = false; return; }
    st.down = false; const quick = p.t - downAt < 0.4;
    if (st.phase === "in" && quick) st.self = true; else if (st.phase === "out" && quick) st.queued = true;
  };
  p.trash.push({ dispose: () => sound.hush() });
  vol.want = vol.now = from; vol.pace = 3;
  p.tick((t, dt) => {
    const u = t - st.since;
    if (st.phase === "rest") { st.air = 0; if (st.down) start(false); else if (st.queued) { st.queued = false; start(true); } else if (u > wait && t - st.touched > 4) start(true); }
    else if (st.phase === "in") {
      st.air = min(1, st.air + dt / IN);
      if (st.air >= 1) st.full ??= t; else st.full = null;
      if ((!st.down && !st.self) || (st.air >= 1 && (!st.down || t - st.full > 2.2) && t - st.full > 0.35)) letGo();
    } else {
      const long = 1 + st.peak * (OUT - 1), k = clamp(u / long); st.air = st.peak * (1 - k);
      if (k >= 1) { st.count += st.peak; st.breaths++; st.phase = "rest"; st.since = t; wait = 1.1; if (st.count >= n - 0.25 && !st.over) { st.over = true; done?.(); } }
    }
    const out = st.phase === "out", share = clamp((st.count + (out ? st.peak - st.air : 0)) / n);
    vol.want = lerp(from, to, smooth(0, 1, share) * 0.3 + share * 0.7); vol.steam = out ? 0.9 : 0; st.share = share;
    for (const [o, k] of [[d, 1], ...also.map((o) => [o, 0.75])]) o.set({ full: st.air * k, blow: out ? 0.9 : 0, shut: st.phase === "in" && st.air > 0.12 ? 1 : 0, open: out ? 0.22 : 0 });
    // the ball comes to the nose, and the seeds fly away with the breath
    d.b.head.localToWorld(mouth.set(0, 0.1, 0.8)); d.b.head.localToWorld(a.set(0, 0.16, 1.9)); dir.copy(a).sub(mouth).normalize();
    if (st.phase === "in") flower.fill(dt); flower.k = 1 + (st.phase === "in" ? 0.08 * sin(t * 5) * st.air : 0);
    if (out) { const k = clamp(u / (1 + st.peak * (OUT - 1))); if (u > 0.25) flower.blow(min(1, k * 1.25) * (0.25 + 0.75 * st.peak) * 1.02, dir); if (t > puff && k < 0.85) { puff = t + 0.09; blob(p, mouth, 0.13 + Math.random() * 0.1, "#ffffff", dir.clone().multiplyScalar(1.7 + Math.random()).add(V(0, wild(0.15), wild(0.15))), 0.9, 0.4, false, 0.55); } }
    if (st.phase === "in" && t > puff) { puff = t + 0.22; const c = flower.at.clone().add(V(wild(0.25), wild(0.25), wild(0.2))); blob(p, c, 0.1, "#fff3a8", mouth.clone().sub(c).multiplyScalar(1.5), 0.6, 0, true); }
    g.show(st.air, st.phase, st.down || (st.self && st.phase === "in"), dt, t);
  });
  return st;
}
/** the dandelion in both hands of d, the ball in front of the nose */
const hands = (d, out) => { d.b.handL.getWorldPosition(out); d.b.handR.getWorldPosition(HAND); return out.add(HAND).multiplyScalar(0.5); };
const HAND = V(0, 0, 0);
function holdFlower(p, d, f, br, { front = 1.42, up = 0.16, one = false } = {}) {
  const v = V(0, 0, 0);
  pose(d, (R, dd, t) => { R("armR", -0.6, 0, one ? 0 : 0.28); if (!one) R("armL", -0.6, 0, -0.28); });
  p.tick(() => { // (the head as it was a moment ago: the bones move after the ticks)
    const near = br() , s = d.group.scale.x; d.headPos(v); const a = d.group.rotation.y;
    f.at.set(v.x + sin(a) * (front - 0.2 * near) * s, v.y + up * s, v.z + cos(a) * (front - 0.2 * near) * s);
    if (one) d.b.handR.getWorldPosition(f.base); else hands(d, f.base);
  });
}

// ------------------------------------------------------------------ the castle they build together
const CASTLE = [["castleGate", 0, 0, 0], ["blockBlue", -1.82, 0, 0], ["blockRed", 1.82, 0, 0], ["blockYellow", -1.82, 1, 0], ["blockGreen", 1.82, 1, 0], ["blockRed", -1.82, 2, 0], ["blockBlue", 1.82, 2, 0], ["blockGreen", -1.82, 3, 0], ["blockYellow", 1.82, 3, 0],
  ["castleRoof", -1.82, 4, 0], ["castleRoof", 1.82, 4, 0], ["blockYellow", -2.36, 0, 0.1], ["blockGreen", 2.36, 0, 0.1], ["blockRoof", -2.36, 1, 0.1], ["blockRoof", 2.36, 1, 0.1], ["shell", -0.42, 5, 0], ["stone", 0.42, 5, 0], ["banner", 0, 5, 0]];
const CS = 1.12;
const piece = (p, model, i = 0) => (model === "banner" ? banner(p, "flagRed", 1.2) : p.prop(model, 0, 0, 0, { castleGate: CS, castleRoof: 1, shell: 0.85, stone: 1 }[model] ?? BS));
const lands = ([model, x, f, z], X, Z) => V(X + x * CS, f === 5 ? 2.08 * CS : f * B, Z + z);
/** the finished one */
const castle = (p, X, Z) => CASTLE.map((c, i) => { const o = piece(p, c[0], i), h = lands(c, X, Z); o.position.copy(h); let hit = -9; p.tick((t) => { o.position.y = h.y + (c[0] === "castleGate" ? 0 : 0.3 * sin(clamp((t - hit) / 0.45) * PI)); }); if (c[0] !== "castleGate") p.tap(o, () => { hit = p.t; sound[["stone", "shell"].includes(c[0]) ? "chime" : "clack"](); }); return o; });

/** a mouse that holds on to a flower */
const mouseAt = (p, x, z, s = 1.2, turn = 0) => { const m = p.dino("mouse", { x, z, size: s, turn }).snap({ wag: 0.6 }); retap(p, [m], () => { m.hop(0.7); sound.squeak(); p.hearts(m.headPos(), "❤️", 1); }); return m; };

export const angry = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = yard("day"), rex = p.dino("rex", { x: 0, z: 1.2, size: 1.22 }).snap({ ...FURY, stomp: 0.5 }), vol = volcano(p, rex, 0.95); fists(rex); belly(p, rex, () => 0.5);
    tower(p, 0, 0.6, { clear: [[0, 1.3, 1.25]] }).lie(); grumble(p, rex, vol);
    p.prop("bush", -3.6, 0, -1.0, 1.5, 0.4); p.prop("bush", 3.7, 0, -1.0, 1.55, 2); p.prop("rock", 6.1, 0, -1.6, 1.8, 1);
    const peep = [p.dino("tipi", { x: -3.7, z: -1.9, turn: 0.45 }), p.dino("anki", { x: 3.7, z: -2.1, turn: -0.5, size: 1.1 }), p.dino("stella", { x: 6.2, z: -2.9, turn: -0.6 })]; peep.forEach((d, i) => { d.snap({ wow: 1, worry: 0.6, wag: 0 }); d.look = rex.b.head; p.tick((t) => { d.group.position.y = 0.3 + 0.18 * max(0, sin(t * 0.9 + i * 2)); }); });
    mouseAt(p, 3.5, 2.0, 1.2, -0.5).set({ wow: 0.6 });
    p.lift = -0.1;
    return p.cam([0, 2.0, 11.4, 0, 1.95, 0], [0, 1.9, 9.8, 0, 1.95, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 1
  build() {
    const p = yard("morning"), X = 0.55, tw = tower(p, X, 0.4, { skip: ["stone", "shell", "banner", "castleRoof"] }), rex = p.dino("rex", { x: -1.6, z: 0.9, turn: 0.85 }).snap({ wag: 1 });
    const st = { n: 0, last: 0.2 }, r = rand(8), N = tw.list.length;
    tw.list.forEach((it, i) => {
      it.own = true; const home0 = V(i % 2 ? 2.5 + (i % 3) * 0.62 : -3.1 - (i % 3) * 0.55, B / 2, 0.7 + (i % 5) * 0.42), turn = r() * 1.4; it.t0 = i < 3 ? -9 : null; if (i < 3) st.n++;
      p.tick((t) => {
        if (it.t0 === null) { it.g.position.copy(home0); it.g.rotation.y = turn; return; }
        const k = clamp((t - it.t0) / 0.8), u = t - it.t0 - 0.8; it.g.position.lerpVectors(home0, it.home, smooth(0, 1, k)); it.g.position.y += sin(k * PI) * (0.6 + it.home.y * 0.25); it.g.rotation.y = lerp(turn, it.turn, k); const q = u > 0 && u < 0.25 ? 0.12 * sin(u * 4 * PI) : 0; it.g.scale.set(1 + q, 1 - q, 1 + q);
      });
    });
    const put = () => { if (st.n >= N) return; tw.list[st.n++].t0 = st.last = p.t; rex.hop(0.3); if (st.n === N) p.at(p.t + 1, () => { rex.set({ cheer: 0.8, open: 0.5 }); p.confetti(V(X, 2.8, 0.6), 30, 3); p.hearts(rex.headPos(), "★", 3); p.at(p.t + 2.4, () => rex.set({ cheer: 0, open: 0.2 })); }); };
    tw.touch = () => { put(); }; p.tick((t) => { if (t - st.last > 1.35) put(); rex.look = tw.list[min(N - 1, st.n)].g; });
    pose(rex, (R, d, t) => { const k = swell(t - st.last, 0, 0.8, 0.2); R("armL", -1.0 * k); R("armR", -1.0 * k); });
    p.dino("bruuno", { x: 4.4, z: -12.5, turn: -0.5, size: 1 }).snap({ chew: 0.5 });
    return p.cam([-0.4, 2.0, 8.6, -0.1, 1.2, 0], [0.4, 2.3, 9.0, 0.1, 1.65, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 2
  treasure() {
    const p = yard("morning"), X = 0.3, tw = tower(p, X, 0.4), rex = p.dino("rex", { x: -1.7, z: 1.0, turn: 0.8 }).snap({ wag: 1, open: 0.2 });
    // the stone, the shell, the roof and the flag come one after another; each can be called earlier with a tap
    const come = [["stone", -2.9, 2.1], ["shell", 1.9, 1.9], ["castleRoof", 2.7, 1.2], ["banner", -3.4, 1.4]].map(([n, x, z], i) => {
      const it = tw.get(n), a = V(x, it.half, z), c = { it, t0: null, say: i }; it.own = true;
      p.tick((t) => {
        if (c.t0 === null) { it.g.position.copy(a); it.g.rotation.set(0, 0.3, 0); if (t > 1.2 + i * 2.1 && come.every((o, j) => j >= i || o.t0 !== null)) c.t0 = t; return; }
        const k = clamp((t - c.t0) / 1.0), e = smooth(0, 1, k); it.g.position.lerpVectors(a, it.home, e); it.g.position.y += sin(k * PI) * 0.7; it.g.position.z += sin(k * PI) * 0.8; it.g.rotation.y = 0.3 * (1 - e) + (k >= 1 && t - it.hit < 1 ? sin((t - it.hit) * 9) * 0.4 : 0);
        if (k >= 1 && !c.in) { c.in = true; p.hearts(it.home.clone().setZ(0.9), i < 2 ? "❤️" : "★", 2); rex.hop(0.35); if (i === 3) { rex.set({ cheer: 1, open: 0.7 }); p.confetti(V(X, 3.6, 0.8), 50, 4); p.at(t + 2.6, () => { rex.set({ cheer: 0, open: 0.3 }); rex.look = null; }); } }
      });
      return c;
    });
    tw.touch = (it) => { const c = come.find((o) => o.it === it); if (c && c.t0 === null) { const i = come.findIndex((o) => o.t0 === null); come[i === 3 ? 3 : come.indexOf(c) === 3 ? i : come.indexOf(c)].t0 = p.t; } };
    p.tick(() => { const c = come.find((o) => !o.in); if (c) rex.look = c.it.g; });
    for (const n of ["stone", "shell"]) { const m = tw.get(n).g, g = p.puff(0, 0, 0, 0.9, "#fff3b0", 0.4, true); p.tick((t) => { g.position.copy(m.position); g.position.z += 0.3; g.material.opacity = 0.28 + 0.12 * sin(t * 2.4); }); }
    mouseAt(p, 3.1, 2.3, 1.1, -0.7);
    return p.cam([0.1, 2.2, 8.4, 0.1, 1.45, 0], [0.4, 2.1, 9.0, 0.1, 1.8, 0], 8, 36);
  },

  // ------------------------------------------------------------------ 3
  anki() {
    const p = yard("morning"), X = -0.35, tw = tower(p, X, 0.2), rex = p.dino("rex", { x: -2.3, z: 1.0, turn: 0.75 }).snap({ wag: 1, open: 0.3 }), an = p.dino("anki", {}).snap({ wag: 1, open: 0.5 });
    walk(p, an, [6.4, 1.5], [1.95, 1.1], 0, 2.6, -1.35); an.pace = 1.5; rex.look = an.b.head;
    p.at(2.8, () => { an.set({ wow: 0.8, talk: 0.7, cheer: 0.5 }); rex.set({ cheer: 0.6 }); p.hearts(an.headPos(), "★", 3); }).at(5.6, () => { an.set({ cheer: 0 }); rex.set({ cheer: 0 }); });
    // he turns round to call the others; the club of the tail swings nearer and nearer
    const T = 6.6; let wag = -9;
    p.tick((t) => { const k = smooth(T, T + 1.6, t); if (t > 3.4) an.group.rotation.y = lerp(-1.35, 0.95, k); an.look = t < T ? tw.get("shell").g : null; if (t > T + 1) { rex.set({ wow: 1, open: 0.7, worry: 0.5 }); rex.look = an.b[an.tails.at(-1)]; } tw.lean = -0.25 * swell(t - wag, 0, 0.9, 0.3) + 0.1 * smooth(T + 1.4, T + 2.4, t) * sin(t * 7); });
    pose(an, (R, d, t) => { const k = smooth(T + 0.6, T + 1.8, t) * 0.6 + swell(t - wag, 0, 1.4, 0.3) * 0.4; an.tails.forEach((n, i) => R(n, 0.05 * k, sin(t * 3.4 - i * 0.4) * 0.16 * k)); });
    p.at(T + 1.4, () => { p.hearts(rex.headPos(), "!", 2); });
    retap(p, [an], () => { wag = p.t; an.hop(0.4); sound.whizz(); p.hearts(an.headPos(), "★", 2); });
    const ti = p.dino("tipi", { x: 5.6, z: -3.4, turn: -0.6 }).snap({ wag: 1 }), stl = p.dino("stella", { x: 3.1, z: -4.4, turn: -0.4 }).snap({ wag: 1 }); p.at(T + 1.2, () => [ti, stl].forEach((d) => { d.set({ wave: 1 }); d.look = an.b.head; }));
    return p.cam([0.9, 2.3, 9.8, 0.6, 1.6, 0], [-0.1, 2.1, 8.8, 0.0, 1.65, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 4
  crash() {
    const p = yard("morning"), X = -0.35, HIT = 1.7, tw = tower(p, X, 0.2, { clear: [[2.9, 0.4, 1.35], [-3.3, 0.5, 1.0]] }), rex = p.dino("rex", { x: -3.3, z: 0.5, turn: 0.95 }).snap({ wag: 0, wow: 1, open: 0.8 }), an = p.dino("anki", { x: 2.9, z: 0.35, turn: 0.95 }).snap({ wag: 0, talk: 0.6 });
    pose(an, (R, d, t) => { const u = t - HIT, k = u < 0 ? -0.55 * smooth(-0.9, -0.35, u) + 1.0 * smooth(-0.35, 0.05, u) : 0.45 * (1 - smooth(0.3, 1.2, u)); an.tails.forEach((n) => R(n, 0, -0.3 * k)); });
    const pile = V(X, 1.25, 2.2), bang = p.puff(X + 0.6, 0.7, 0.8, 0.01, "#fff3b0", 0);
    p.at(HIT, () => { tw.fall(); p.confetti(V(X, 1.6, 0.6), 14, 3); for (let i = 0; i < 16; i++) blob(p, V(X + wild(1), 0.3, 0.5 + wild(0.5)), 0.5, "#efe2c4", V(wild(2.4), 0.8 + Math.random(), wild(1.2) + 0.5), 1.1, 1.2, false, 0.6); an.set({ talk: 0 }); rex.hop(0.4); })
      .at(HIT + 0.9, () => { an.set({ wow: 1, open: 0.7, worry: 0.8 }); an.look = tw.get("stone").g; })
      .at(HIT + 2.6, () => { rex.set({ open: 0.1, worry: 1, wow: 0.7 }); }).at(HIT + 3.4, () => { an.look = rex.b.head; an.set({ talk: 0.5, open: 0.1 }); }).at(HIT + 5.4, () => { an.set({ talk: 0, sad: 0.4 }); });
    p.tick((t) => { const u = t - HIT; bang.scale.setScalar(0.01 + 4 * smooth(0, 0.18, u)); bang.material.opacity = u > 0 ? 0.9 * (1 - smooth(0.05, 0.35, u)) : 0; an.group.rotation.y = lerp(0.95, -0.75, smooth(HIT + 0.7, HIT + 1.7, t)); rex.look = t < HIT + 0.6 ? tw.get("castleRoof").g : pile; });
    tw.touch = () => {}; let shook = -9; retap(p, [rex, an], (d) => { d.hop(0.35); sound.peep(); p.hearts(d.headPos(), "!", 1); shook = p.t; });
    return p.cam([0.2, 2.2, 9.4, -0.1, 1.6, 0], [-0.3, 2.1, 8.6, -0.35, 1.2, 0], 5, 36);
  },

  // ------------------------------------------------------------------ 5
  heat() {
    const p = yard("morning"), rex = p.dino("rex", { x: 0, z: 1.0, turn: 0 }).snap({ wag: 0, angry: 0.4, worry: 0.2 }), T = [1.0, 3.6, 6.0, 8.4];
    tower(p, 0, 0.2, { clear: [[0, 1.2, 1.2], [-2.7, 1.7, 0.9]] }).lie(); const vol = volcano(p, rex, 0); vol.pace = 0.8;
    let hot = -9; const k = (i) => (t) => smooth(T[i], T[i] + 0.9, t);
    belly(p, rex, (t) => k(0)(t) + 0.5 * swell(t - hot, 0, 1), 1.05); fists(rex, k(1));
    pose(rex, (R, d, t) => { const q = swell(t, T[0], T[1], 0.6); R("head", 0.2 * q); const z = sin(t * 27) * 0.012 * k(1)(t); d.body.rotation.z += z; });
    p.at(T[0], () => rex.set({ angry: 0.7, worry: 0 })).at(T[1], () => rex.set({ angry: 1 })).at(T[2], () => rex.set({ stomp: 1 })).at(T[3], () => { vol.want = 1; }).at(T[3] + 1.6, () => { rex.set({ stomp: 0.6 }); vol.spit(16); });
    let n = 0; p.tick((t) => { const s = floor(t * STOMP); if (s !== n) { n = s; if (rex.now.stomp > 0.4) for (const q of [-1, 1]) for (let i = 0; i < 3; i++) blob(p, V((s % 2 ? 0.35 : -0.35) * 1 + q * 0.2, 0.08, 1.35), 0.3, "#efe2c4", V(q * (0.8 + Math.random()), 0.5, wild(0.4)), 0.6, 1.4, false, 0.55); } });
    // every tap heats him up a little more: the next thing comes
    retap(p, [rex], () => { hot = p.t; sound.grumble(); if (vol.now > 0.3) vol.poke(); else { const i = T.findIndex((x) => x > p.t); if (i >= 0) p.hearts(rex.headPos(), "!", 1); } });
    const an = p.dino("anki", { x: 3.6, z: -1.5, turn: -0.85 }).snap({ wag: 0, wow: 0.7, worry: 0.8 }); an.look = rex.b.head; const m = mouseAt(p, -2.6, 1.7, 1.25, 0.7); m.set({ wow: 0.8 }); m.look = rex.b.head;
    return p.cam([0.5, 1.9, 7.2, 0.1, 1.2, 0], [0.1, 2.1, 7.4, 0.05, 1.55, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 6
  roar() {
    const p = yard("morning", { trees: false, seed: 9 }), rex = p.dino("rex", { x: -2.7, z: 0.9, turn: 0.95, size: 1.12 }).snap(FURY), vol = volcano(p, rex, 1); fists(rex); belly(p, rex);
    let t0 = 1.6; const blow = (t) => swell(t - t0, 0, 3.0, 0.35), full = (t) => swell(t - t0, -1.1, 0.2, 0.5), go = () => { if (p.t - t0 > 4.2) { t0 = p.t + 1.0; return true; } return false; };
    p.at(1.6, () => {}); p.tick((t) => { if (t - t0 > 8.5) t0 = t + 1; const k = blow(t); rex.set({ open: 2.3 * k, full: full(t), shut: k > 0.5 ? 0.75 : 0 }); vol.want = 1 + 0.5 * k; if (k > 0.5 && Math.random() < 0.5) vol.spit(2, 1.3); p.lift = 0.085 + 0.007 * k * sin(t * 41); });
    pose(rex, (R, d, t) => { const k = blow(t), f = full(t); R("head", 0.12 * k - 0.2 * f, sin(t * 33) * 0.02 * k); R("spine", 0.24 * k - 0.12 * f); R("armL", 0.3 * k, 0, 0.5 * k); R("armR", 0.3 * k, 0, -0.5 * k); d.body.position.y += 0.03 * k * sin(t * 37); });
    // rings of noise
    const geo = new THREE.TorusGeometry(1, 0.045, 8, 40), dir = V(sin(0.95), 0.02, cos(0.95)); p.trash.push(geo);
    const rings = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.MeshBasicMaterial({ color: i % 2 ? "#ffd23f" : "#ff8a3c", transparent: true, opacity: 0, depthWrite: false, fog: false }), o = p.add(new THREE.Mesh(geo, m)); o.quaternion.setFromUnitVectors(V(0, 0, 1), dir); p.trash.push(m); return { o, m, i }; }), mouth = V(0, 0, 0);
    p.tick((t) => { rex.b.head.localToWorld(mouth.set(0, 0.05, 0.9)); rings.forEach(({ o, m, i }) => { const k = (t * 0.75 + i / 5) % 1; o.position.copy(mouth).addScaledVector(dir, k * 6.2); o.scale.setScalar(0.3 + k * 1.9); m.opacity = 0.75 * blow(t) * sin(k * PI); }); });
    // everything leans, flies or runs away from it
    const bend = [["tree", 1.7, -4.4, 1.35], ["tree", 6.9, -4.4, 1.5], ["palm", 4.4, -4.2, 1.2], ["bush", 3.0, -1.2, 1.0], ["bush", 6.4, 0.1, 1.2], ["fern", 1.3, 0.3, 1.2], ["flowerPink", 1.0, 1.7, 1.8], ["flowerWhite", 1.9, 2.1, 1.7], ["flowerBlue", 4.4, 1.9, 1.8], ["dandyYellow", 3.6, 2.5, 1.7]].map(([n, x, z, s], i) => p.prop(n, x, 0, z, s, i));
    const cloud = p.clouds.map((c) => c.position.x), an = p.dino("anki", { x: 4.7, z: 0.3, turn: -1.05 }).snap({ wag: 0, wow: 1, worry: 0.7 }), pt = p.dino("pteri", { x: 3.0, z: -1.6, y: 2.7, turn: -0.9 }).snap({ fly: 1, wow: 1 });
    p.tick((t) => { const k = blow(t); bend.forEach((o, i) => { o.rotation.set(0, 0, 0); o.rotateZ(-(i < 3 ? 0.34 : i < 6 ? 0.42 : 0.95) * k + sin(t * 19 + i) * 0.05 * k); o.rotateY(i); }); p.clouds.forEach((c, i) => { c.position.x += (cloud[i] + 26 * smooth(0, 3, t - t0) * (1 - smooth(6, 8.4, t - t0)) - c.position.x) * 0.06; }); an.group.position.x = 4.7 + 0.75 * k; pt.group.position.set(2.6 + 1.7 * k, 2.75 + sin(t * 2) * 0.12 + 0.2 * k, -1.6); pt.group.rotation.z = -0.9 * k; });
    pose(an, (R, d, t) => { const k = blow(t); d.body.rotation.x -= 0.16 * k; R("head", -0.25 * k); });
    // the mouse holds on to a flower and flutters like a flag
    const fl = p.prop("flowerWhite", 2.35, 0, 1.5, 3.4), m = mouseAt(p, 2.7, 1.55, 1.25, -1.1); m.set({ wow: 1 });
    p.tick((t) => { const k = blow(t); fl.rotation.z = -0.35 * k; m.group.position.set(2.72 + 0.85 * k, 0.6 * k, 1.75); m.group.rotation.set(0, lerp(-1.1, -PI / 2, k), 0); m.group.rotation.order = "YXZ"; });
    pose(m, (R, d, t) => { const k = blow(t); d.body.rotation.x += 1.25 * k + sin(t * 24) * 0.16 * k; R("armL", -2.2 * k); R("armR", -2.2 * k); R("legL", 0.5 * k + sin(t * 24) * 0.3 * k); R("legR", 0.5 * k - sin(t * 24) * 0.3 * k); });
    retap(p, [rex], () => { if (go()) { p.at(p.t + 1, () => sound.roar(2)); } else sound.grumble(); }); retap(p, [an], () => { an.hop(0.3); sound.peep(); p.hearts(an.headPos(), "!", 1); });
    return p.cam([0.2, 2.3, 10.0, 0.5, 1.8, 0], [0.3, 2.3, 10.4, 0.6, 1.95, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 7
  hurt() {
    const p = yard("morning"), rex = p.dino("rex", { x: -2.0, z: 0.9, turn: 0.8 }).snap({ ...FURY, open: 0.5 }), vol = volcano(p, rex, 1.05); fists(rex); belly(p, rex); grumble(p, rex, vol); tower(p, -0.5, -0.4, { clear: [[-2.0, 0.9, 1.1]], right: 0.1 }).lie();
    const an = p.dino("anki", { x: 1.6, z: 1.0, turn: -0.75 }).snap({ wag: 0, worry: 1, sad: 0.2, wow: 0.5 }), cry = tears(p, eyeOf(an, 1), 1.0, 0.16), cry2 = tears(p, eyeOf(an, -1), 1.3, 0.16); cry.on = cry2.on = 0; an.look = rex.b.head; rex.look = an.b.head;
    p.at(0.8, () => { rex.set({ talk: 1.2 }); vol.spit(10); }).at(4.8, () => { rex.set({ talk: 0, open: 0 }); an.set({ sad: 0.55, wow: 0.3 }); cry.on = cry2.on = 1; }).at(9.5, () => { rex.look = null; }).at(12.5, () => { rex.set({ angry: 0.75, worry: 0.2 }); });
    p.tick((t) => { // slowly away, with one look back
      if (t < 7) return; const k = clamp((t - 7.8) / 9), stop = swell(t, 11, 13.4, 0.5); an.group.rotation.y = lerp(-0.75, 1.25, smooth(7, 7.9, t)); an.group.position.x = 1.6 + 3.2 * smooth(0, 1, k * (1 - 0)); an.want.walk = t > 7.6 && k < 1 && stop < 0.4 ? 0.6 : 0; an.look = stop > 0.3 ? rex.b.head : t > 7.9 ? null : rex.b.head; });
    an.pace = 0.5; pose(an, (R, d, t) => { const k = smooth(7, 8, t); R("head", 0.3 * k); an.tails.forEach((n) => R(n, 0.1 * k)); });
    retap(p, [an], () => { sound.sniff(); p.hearts(an.headPos(), "❤️", 2); });
    return p.cam([0, 2.1, 9.2, -0.1, 1.45, 0], [0.5, 2.0, 8.6, 0.4, 1.45, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 8
  hide() {
    const p = yard("morning", { seed: 12, clear: 11, volcano: null }), rex = p.dino("rex", { x: 0, z: 1.4, turn: 0 }).snap({ ...FURY, angry: 0.9 }), vol = volcano(p, rex, 0.9); fists(rex, (t) => 1 - smooth(8, 9, t)); grumble(p, rex, vol); tower(p, 0, 0.2, { clear: [[0, 1.5, 1.25]] }).lie();
    // three hiding places; each trembles, and looks out for a moment
    const spots = [["tipi", "bush", -3.9, -0.6, 1.5, 0.5, 0.55], ["stella", "rock", 3.9, -0.7, 1.75, -0.5, 0.35], ["anki", "bush", 6.6, 0.6, 1.25, -0.8, 0.15]].map(([n, hide, x, z, s, turn, up], i) => {
      const o = p.prop(hide, x, 0, z, s, i * 2 + 0.3), d = p.dino(n, { x, z: z - 1.15, turn }).snap({ wow: 1, worry: 0.7, wag: 0 }), it = { peep: 3 + i * 1.9 }; d.look = rex.b.head;
      p.tick((t) => { const k = swell(t - it.peep, 0, 1.9, 0.4); o.rotation.z = sin(t * 27 + i) * 0.014 * (1 - k); d.group.position.y = lerp(-0.42, up, k); d.want.shut = k < 0.2 ? 1 : 0; if (t - it.peep > 7) it.peep = t; });
      const f = () => { if (p.t - it.peep > 1.9) it.peep = p.t; sound.peep(); p.hearts(d.headPos(), i ? "!" : "?", 1); }; p.tap(o, f); retap(p, [d], f); return it;
    });
    // Bruuno believes that nobody sees him
    const tree = p.prop("tree", -6.35, 0, -2.6, 2.1, 1), br = p.dino("bruuno", { x: -8.7, z: -4.6, turn: 0.95, size: 1.15 }).snap({ wag: 0.1, shut: 1 }); pose(br, (R, d, t) => { br.necks.forEach((n, i) => R(n, [0.35, 0.3, 0.15, 0.05][i] ?? 0, 0.02)); });
    let look = -9; const f = () => { look = p.t; sound.peep(); p.hearts(V(-5.2, 4.6, -1.2), "?", 1); }; p.tap(tree, f); retap(p, [br], f); p.tick((t) => { const k = swell(t - look, 0, 2.2, 0.4); tree.rotation.z = sin(t * 21) * 0.008; br.want.shut = k > 0.3 ? 0 : 1; br.group.position.x = -8.7 + 1.3 * k; });
    p.dino("pteri", { x: 2.2, y: 3.42, z: -5.0, turn: -0.3, size: 0.9 }).snap({ wow: 1, wag: 0 }); p.prop("tree", 2.3, 0, -5.2, 1.25, 1);
    p.at(8, () => { rex.set({ angry: 0.35, worry: 0.7 }); vol.want = 0.7; rex.look = V(-5, 1.2, 1); }).at(10, () => { rex.look = V(5, 1.2, 1); }).at(12, () => { rex.look = V(0, 0.2, 5); rex.set({ sad: 0.55, angry: 0.1 }); });
    return p.cam([0, 2.2, 9.6, 0, 1.6, 0], [0, 3.0, 13.2, 0, 1.9, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 9
  stomp() {
    const p = yard("day", { seed: 15 }), rex = p.dino("rex", { x: -0.5, z: 1.0, turn: 0.1 }).snap({ ...FURY, stomp: 1 }), vol = volcano(p, rex, 1); fists(rex);
    const tree = p.prop("tree", 1.5, 0, -1.5, 2.0, 0.4), apples = [[0.7, 3.5, 0.2], [2.5, 3.35, 0.1], [1.75, 4.0, 0.4]].map(([x, y, z]) => p.prop("apple", x, y, z, 0.95));
    // the ground shakes: whatever lies about hops with every step
    const loose = [["rock", -2.9, 0.5, 0.75], ["rock", 3.0, 0.7, 0.6], ["blockBlue", -1.9, 2.1, BS], ["blockRed", 1.0, 2.2, BS], ["blockYellow", 2.1, 0.4, BS], ["shell", -3.3, 1.9, 0.9]].map(([n, x, z, s], i) => { const o = p.prop(n, x, 0, z, s, i); let hit = -9; p.tap(o, () => { hit = p.t; sound.clack(); }); p.tick((t) => { o.position.y = shake(t) * (0.22 + 0.07 * (i % 3)) + 0.6 * sin(clamp((t - hit) / 0.5) * PI); o.rotation.z = shake(t) * (i % 2 ? 0.2 : -0.2); }); return o; });
    const m = mouseAt(p, 3.5, 2.0, 1.25, -0.6); m.look = rex.b.head; m.set({ wow: 0.8 });
    function shake(t) { const u = (t * STOMP) % 1; return rex.now.stomp * sin(clamp(u / 0.8) * PI) * (u < 0.8 ? 1 : 0); }
    p.tick((t) => { m.group.position.y = shake(t) * 0.42; tree.rotation.z = sin(t * STOMP * 2 * PI) * 0.018 * rex.now.stomp; });
    let n = 0; p.tick((t) => { const s = floor(t * STOMP); if (s !== n) { n = s; if (rex.now.stomp > 0.4) for (let i = 0; i < 6; i++) blob(p, V(-0.5 + (s % 2 ? -0.35 : 0.35), 0.08, 1.4), 0.32, "#efe2c4", V(wild(2), 0.5, wild(0.8)), 0.6, 1.4, false, 0.55); } });
    // one apple falls into the crater, and out it comes: baked
    const ap = apples[0], from = ap.position.clone(), c = V(0, 0, 0), end = V(2.45, 0.02, 1.75); let t0 = 4.6; const steam = [0, 1, 2].map(() => p.puff(0, 0, 0, 0.3, "#ffffff", 0)), brown = new THREE.Color("#c98a4a"), mats = [];
    ap.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); mats.push(o.material); p.trash.push(o.material); } });
    p.tick((t) => {
      const u = t - t0; apples.slice(1).forEach((o, i) => { o.rotation.z = sin(t * 9 + i) * 0.08 * rex.now.stomp; });
      vol.top(); c.copy(vol.body.localToWorld(V(0, 1, 0)));
      ap.visible = u < 0.62 || u > 2.2; const baked = u > 1.5; mats.forEach((q) => q.color.set("#ffffff").lerp(brown, baked ? 0.75 : 0));
      if (u < 0) ap.position.copy(from); else if (u < 0.62) { ap.position.lerpVectors(from, c, u / 0.62); ap.position.y += sin((u / 0.62) * PI) * 0.7; }
      else if (u < 2.2) { if (!ap.plop) { ap.plop = true; vol.spit(12); vol.hit = t; rex.set({ stomp: 0, wow: 0.9, shut: 0 }); if (ap.heard) sound.bubble(); } }
      else if (u < 3.1) { const k = (u - 2.2) / 0.9; if (ap.plop) { ap.plop = false; vol.spit(18, 1.2); } ap.position.lerpVectors(c, end, k); ap.position.y += sin(k * PI) * 1.5; ap.rotation.z = -k * 6.28; }
      else { ap.position.copy(end); ap.rotation.z = 0; if (!ap.eat) { ap.eat = true; rex.set({ stomp: 1, wow: 0 }); m.hop(0.8); m.set({ cheer: 0.8 }); p.hearts(m.headPos(), "❤️", 3); } }
      steam.forEach((q, i) => { const k = (t * 0.6 + i / 3) % 1; q.position.set(ap.position.x + sin(k * 5 + i) * 0.08, ap.position.y + 0.35 + k * 0.7, ap.position.z); q.scale.setScalar(0.15 + k * 0.4); q.material.opacity = baked && ap.visible ? 0.6 * sin(k * PI) : 0; });
      if (u > 9) { t0 = t + 1; ap.eat = false; m.set({ cheer: 0 }); }
    });
    const drop = () => { ap.heard = true; if (p.t < t0) t0 = p.t; }; apples.forEach((o) => p.tap(o, () => { drop(); sound.hop(); })); p.tap(tree, () => { drop(); sound.hop(); });
    retap(p, [rex], () => { drop(); vol.poke(); sound.drum(); });
    return p.cam([0.5, 2.2, 9.0, 0.4, 1.6, 0], [0.3, 2.2, 8.8, 0.3, 1.75, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 10
  lake() {
    const p = yard("day", { seed: 21, den: false, volcano: [9, -36, 12] }); lake(p, 0.4, -0.6, 5.4, 2.9);
    const rex = p.dino("rex", { x: 0, z: 0 }).snap({ ...FURY }), vol = volcano(p, rex, 1); fists(rex); let t0 = 0.9, last = 0;
    const IN_ = V(0.2, -0.62, 0.1), OUT_ = V(-4.6, 0, 2.0), wet = (t) => smooth(0.75, 0.85, t - t0);
    const drops = (n, x = 0.2, z = 0.1) => { for (let i = 0; i < n; i++) blob(p, V(x + wild(0.6), 0.1, z + wild(0.4)), 0.12 + Math.random() * 0.16, i % 3 ? "#8fd8ff" : "#ffffff", V(wild(2.6), 2.4 + Math.random() * 2.6, wild(1.4) + 0.4), 1.1, 0.5); };
    const fog = Array.from({ length: 16 }, (_, i) => p.puff(0, 0, 0, 1, "#ffffff", 0)); let hiss = 0;
    p.tick((t, dt) => {
      const u = t - t0, k = clamp(u / 0.8); rex.group.position.lerpVectors(OUT_, IN_, k); rex.group.position.y += sin(k * PI) * 1.7; rex.group.rotation.y = lerp(1.0, 0.12, smooth(0.3, 0.8, u)); rex.want.wow = u > 0.85 && u < 3 ? 0.8 : 0;
      if (k >= 1 && !rex.in) { rex.in = true; drops(44); hiss = 1.6; vol.spit(10); }
      if (u > 9.5) { t0 = t + 0.6; rex.in = false; } hiss = max(0, hiss - dt * 0.2); const s = (0.35 + min(1, hiss)) * wet(t); vol.want = 1 - 0.55 * min(1, hiss) * wet(t);
      fog.forEach((m, i) => { const q = (t * (0.25 + 0.02 * (i % 4)) + i / 16) % 1, a = i * 2.4; m.position.set(0.2 + cos(a) * (0.6 + 0.9 * q), 0.1 + q * 2.5, 0.1 + sin(a) * 0.6 - 0.35 * (i % 2)); m.scale.setScalar(0.5 + q * 1.7); m.material.opacity = 0.55 * s * sin(q * PI) * (cos(a) ** 2 * 0.7 + 0.3); });
      if (rex.in && t > last) { last = t + 0.12; blob(p, V(0.2 + wild(1.1), 0.08, 0.5 + Math.random() * 0.7), 0.14, "#ffffff", V(0, 0.9, 0), 0.45, 1, false, 0.8); }
    });
    // the duck finds the water too hot
    const duck = p.prop("duck", 0, 0, 0, 1.15), fishy = () => { sound.squeak(); duck.hit = p.t; }; duck.hit = -9;
    p.tick((t) => { const u = t - t0, k = smooth(1.0, 2.6, u) * (1 - smooth(8.6, 9.5, u)); duck.position.set(lerp(1.5, 3.7, k), 0.02 + 0.03 * sin(t * 3) + 0.5 * sin(clamp((t - duck.hit) / 0.5) * PI) + (u > 0.8 && u < 1.3 ? sin((u - 0.8) * 2 * PI) * 0.6 : 0), lerp(0.7, 0.4, k)); duck.rotation.y = lerp(-0.5, 1.4, smooth(0.8, 1.1, u) * (1 - smooth(3.4, 4.4, u))); duck.rotation.z = sin(t * 5) * 0.08; });
    p.tap(duck, fishy);
    retap(p, [rex], () => { drops(20); hiss = 1.4; sound.splash(); sound.hiss(); }); p.miss = null;
    const water = p.spot(p.scene, 2.6, 0, 1.1, 0.7, () => { drops(14, 2.6, 1.1); sound.splash(); }); p.spot(p.scene, -2.2, 0, 0.9, 0.7, () => { drops(14, -2.2, 0.9); sound.splash(); });
    p.prop("fern", -5.4, 0, 0.9, 1.3); p.prop("bush", 5.9, 0, -2.6, 1.5);
    return p.cam([-0.8, 2.6, 9.4, -0.5, 1.3, 0], [0.5, 2.3, 8.6, 0.4, 1.3, 0], 5, 36);
  },

  // ------------------------------------------------------------------ 11
  mum() {
    const p = yard("gold"), rex = sit(p.dino("rex", { x: 0.95, z: 0.95, turn: 0.15 }).snap(FURY)), vol = volcano(p, rex, 0.95), m = mum(p).snap({ wag: 0.3 }); fists(rex); belly(p, rex, () => 0.6);
    let down = 0; walk(p, m, [-5.2, -0.4], [-1.15, 0.35], 0, 3.2, 0.55); m.pace = 0.7; p.at(3.6, () => (down = 1)); let q = 0; p.tick((t, dt) => { q += (down - q) * min(1, dt * 3); });
    pose(m, (R, d) => { d.body.position.y -= 0.5 * q; R("legL", -1.32 * q); R("legR", -1.32 * q); R("tail1", 0.3 * q, -0.25 * q); R("spine", 0.1 * q); }); m.look = rex.b.head;
    const yes = () => { vol.spit(14, 1.2); vol.hit = p.t; rex.set({ open: 1.5 }); word(p, rex.headPos().add(V(0.95, 0.35, 0.4)), "JAH!", "YES!", "#ffd23f", 1.25); p.at(p.t + 0.9, () => rex.set({ open: 0 })); };
    p.at(4.6, () => m.set({ talk: 0.5 })).at(6.6, () => { m.set({ talk: 0 }); yes(); }).at(8.6, () => m.set({ talk: 0.5 })).at(11.4, () => { m.set({ talk: 0 }); p.hearts(m.headPos(), "❤️", 3); rex.look = m.b.head; rex.set({ angry: 0.8 }); });
    retap(p, [rex], () => { yes(); sound.roar(0.6); });
    pose(m, (R, d, t) => { const k = smooth(8.4, 9.6, t); R("armL", -0.5 * k, 0, 0.25 * k); });
    tower(p, 3.6, -0.6).lie();
    return p.cam([-0.6, 2.2, 9.4, -0.3, 1.5, 0], [0.1, 1.95, 7.6, -0.05, 1.4, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 12
  flower() {
    const p = yard("gold"), rex = sit(p.dino("rex", { x: 1.15, z: 0.95, turn: -0.95 }).snap({ ...FURY, angry: 0.8 })), vol = volcano(p, rex, 0.95), m = mum(p, { x: -1.5, z: 0.35, turn: 0.95 }).snap({ wag: 0.3 }), f = dandy(p, { s: 1.15 });
    pose(m, (R, d) => { d.body.position.y -= 0.5; R("legL", -1.32); R("legR", -1.32); R("tail1", 0.3, -0.25); R("spine", 0.2); R("armR", -0.75, 0, 0.35); R("armL", -0.75, 0, -0.35); });
    m.look = rex.b.head; let t0 = 3.4; const v = V(0, 0, 0), dir = V(-1, 0.12, 0);
    // a beard of dandelion fluff, on the measures of her head: soft white balls with seeds sticking out of them
    const N = 70, beard = new THREE.Group(), seeds = many("dandySeed", Array.from({ length: N }, () => [0, 0, 0, 1]), { shadow: false }), base = seeds.children.map((o) => { const q = new THREE.Matrix4(); o.getMatrixAt(0, q); o.frustumCulled = false; return q; }), Q = new THREE.Matrix4(), W = new THREE.Matrix4(), q = new THREE.Quaternion();
    const ballGeo = new THREE.SphereGeometry(1, 16, 12), white = new THREE.MeshStandardMaterial({ color: "#fffdf6", roughness: 1 }); p.trash.push(ballGeo, white);
    for (const [low, n, r] of [[0.02, 7, 0.115], [-0.1, 5, 0.12], [-0.22, 3, 0.1], [-0.31, 1, 0.08]]) for (let i = 0; i < n; i++) { const a = n > 1 ? (i / (n - 1) - 0.5) * 2 * (0.5 + n * 0.13) : 0, o = new THREE.Mesh(ballGeo, white); o.position.set(sin(a) * 0.33, low, 0.5 + cos(a) * 0.36 + low * 0.3); o.scale.setScalar(r); beard.add(o); }
    for (let i = 0; i < N; i++) { const a = -1.4 + 2.8 * ((i * 0.618) % 1), k = (i * 0.37) % 1, n = V(sin(a) * 0.9, -0.2 - 1.1 * k, cos(a) * 0.9).normalize(), low = -0.28 * k * (1 - abs(a) / 1.8); W.compose(V(sin(a) * 0.33, 0.02 + low, 0.5 + cos(a) * 0.36 + low * 0.3), q.setFromUnitVectors(Y, n), V(1, 0.85, 1)); seeds.children.forEach((o, j) => o.setMatrixAt(i, Q.multiplyMatrices(W, base[j]))); }
    beard.add(seeds); m.b.head.add(beard);
    let k = 0; p.tick((t, dt) => {
      const u = t - t0, want = u > 0.55 && u < 7.4 ? 1 : 0; k += (want - k) * min(1, dt * (want ? 6 : 3)); beard.visible = k > 0.03; beard.children.forEach((o, i) => { if (o !== seeds) o.scale.setScalar([0.115, 0.12, 0.1, 0.08][i < 7 ? 0 : i < 12 ? 1 : i < 15 ? 2 : 3] * smooth(0, 1, k)); }); seeds.children.forEach((o) => { o.count = max(1, floor(N * k + 0.4)); });
      rex.headPos(v); f.at.set(v.x - 1.3 + 0.22 * swell(u, -1.1, 0, 0.4), v.y + 0.12, v.z + 0.5); hands(m, f.base);
      rex.set({ full: swell(u, -1.0, 0.1, 0.45), open: u > 0 && u < 0.5 ? 0.8 : 0, blow: u > 0 && u < 0.6 ? 1 : 0, angry: u > 1 && u < 5 ? 0.45 : 0.85, wow: u > 1 && u < 4 ? 0.7 : 0 }); m.set({ shut: u > 0.2 && u < 1.1 ? 1 : 0, wow: u > 1 && u < 4 ? 1 : 0, talk: t > 0.6 && t < 2 ? 0.5 : 0, open: u > 4 && u < 7 ? 0.35 : 0 });
      if (u > 0 && u < 0.4) { f.blow(1, dir, 2.4); if (Math.random() < 0.8) { rex.b.head.localToWorld(v.set(0, 0.05, 0.85)); blob(p, v, 0.26, "#ffffff", V(-4.4 - Math.random() * 2, wild(0.8) + 0.4, wild(0.8)), 0.5, 0.5, false, 0.7); } }
      if (u > 5.5) f.fill(dt); if (u > 1.4 && u < 1.6 && !p.said) { p.said = true; vol.spit(16, 1.1); vol.hit = t; } if (u > 10.5) { t0 = t + 1.4; p.said = false; }
    });
    const huff = () => { if (p.t - t0 > 7.6) { t0 = p.t + 0.9; p.said = false; f.fill(9); f.fill(9); p.at(t0, () => sound.puff()); } else if (p.t < t0 - 1) { t0 = p.t + 1; p.at(t0, () => sound.puff()); } else { vol.poke(); sound.bubble(); } };
    retap(p, [rex], huff); p.tap(f.stem, huff); retap(p, [m], () => { sound.giggle(); p.hearts(m.headPos().add(V(0, 0.4, 0)), "❤️", 3); });
    tower(p, 4.6, -1.2).lie();
    return p.cam([-0.1, 2.0, 8.0, -0.15, 1.5, 0], [-0.1, 1.9, 7.2, -0.1, 1.45, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 13
  breathe() {
    const p = yard("gold"), rex = sit(p.dino("rex", { x: 0.05, z: 1.0, turn: 0.8 }).snap({ ...FURY, angry: 0.7 })), vol = volcano(p, rex, 1), f = dandy(p, { s: 1.15 }), m = mum(p, { x: -2.0, z: 0.0, turn: 0.75 }).snap({ wag: 0.3 });
    pose(m, (R, d) => { d.body.position.y -= 0.5; R("legL", -1.32); R("legR", -1.32); R("tail1", 0.3); }); m.look = rex.b.head;
    const br = breathing(p, rex, vol, f, { from: 1, to: 0.62, n: 3, also: [m], at: [3.2, 2.0, 0.4], size: 0.9, done: () => { p.hearts(rex.headPos().add(V(0, 0.4, 0)), "❤️", 3); m.set({ wag: 0.9 }); } });
    holdFlower(p, rex, f, () => br.air); belly(p, rex, () => 0.5 * (1 - (br.share ?? 0)), 1.2); p.tick(() => { rex.want.angry = lerp(0.7, 0.3, br.share ?? 0); });
    retap(p, [rex], () => {}); retap(p, [m], () => { p.hearts(m.headPos().add(V(0, 0.4, 0)), "❤️", 2); });
    return p.cam([0.7, 2.0, 7.9, 0.6, 1.55, 0], [0.7, 2.0, 7.7, 0.6, 1.55, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 14
  words() {
    const p = yard("gold"), rex = sit(p.dino("rex", { x: 0.35, z: 1.0, turn: -0.25 }).snap({ angry: 0.1, sad: 0.7, worry: 0.9, wag: 0 })), vol = volcano(p, rex, 0.62), m = mum(p, { x: -1.15, z: 0.3, turn: 0.6 }).snap({ wag: 0.2 });
    pose(m, (R, d, t) => { const k = smooth(8.4, 9.8, t); d.body.position.y -= 0.5; R("legL", -1.32); R("legR", -1.32); R("tail1", 0.3, -0.2); R("spine", 0.08 + 0.12 * k, 0.12 * k); R("head", 0.1 * k); R("armL", -0.95 * k, 0, 0.35 * k); R("armR", -0.8 * k, 0, 0.3 * k); }); m.look = rex.b.head;
    const cry = tears(p, eyeOf(rex, 1), 1.5), cry2 = tears(p, eyeOf(rex, -1), 1.9); p.at(12, () => { cry.on = cry2.on = 0; });
    p.at(0.8, () => rex.set({ talk: 0.5 })).at(7.6, () => rex.set({ talk: 0 })).at(8.6, () => { rex.look = null; rex.set({ sad: 0.35 }); p.hearts(m.headPos().add(V(0.3, 0.3, 0)), "❤️", 3); }).at(11, () => { vol.want = 0.5; rex.set({ sad: 0.15, worry: 0.4, wag: 0.3 }); });
    p.tick((t) => { const k = smooth(8.4, 9.6, t); rex.group.position.set(lerp(0.35, -0.1, k), 0, lerp(1.0, 0.95, k)); rex.body.rotation.z += 0; if (t < 8.4) rex.look = m.b.head; }); pose(rex, (R, d, t) => { const k = smooth(8.4, 9.6, t); d.body.rotation.z += 0.12 * k; R("head", 0, 0, 0.12 * k); });
    // what he thinks of: the tower as it was, and how it fell
    const cloud = thought(p, 2.75, 1.95, 0.2, V(1.0, 1.9, 0.6)), mini = p.add(new THREE.Group()), tw = tower(p, 0, 0); let fell = 5.2; tw.list.forEach((it) => { mini.add(it.g); it.g.traverse((o) => { o.castShadow = false; }); }); mini.scale.setScalar(0.42);
    p.tick((t) => { const k = smooth(1.2, 1.9, t); mini.position.set(2.75, 1.38, 0.55); mini.scale.setScalar(max(0.001, 0.33 * k)); if (tw.t0 === null && t > fell) tw.fall(t); if (tw.t0 !== null && t - tw.t0 > 5) { tw.t0 = null; fell = t + 3.4; } });
    p.taps = p.taps.filter(([o]) => !tw.list.some((it) => it.g === o)); p.tap(cloud, () => { if (tw.t0 === null) { fell = p.t; sound.crash(); } else { tw.t0 = null; fell = p.t + 4; sound.chime(); } });
    retap(p, [rex], () => { sound.sniff(); p.hearts(rex.headPos().add(V(0, 0.2, 0.3)), "❤️", 2); });
    return p.cam([0.8, 2.0, 8.0, 0.7, 1.6, 0], [0.6, 1.95, 7.3, 0.55, 1.6, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 15
  calm() {
    const p = yard("gold"), rex = sit(p.dino("rex", { x: 0.05, z: 1.0, turn: 0.8 }).snap({ angry: 0.25, wag: 0.1 })), vol = volcano(p, rex, 0.5), f = dandy(p, { s: 1.15 }), m = mum(p, { x: -2.0, z: 0.0, turn: 0.75 }).snap({ wag: 0.4 });
    pose(m, (R, d) => { d.body.position.y -= 0.5; R("legL", -1.32); R("legR", -1.32); R("tail1", 0.3); }); m.look = rex.b.head;
    const fly = p.add(new THREE.Group()), wings = [1, -1].map((s) => { const w = p.prop("bflyYellow"); w.scale.x = s; fly.add(w); return w; }), home0 = V(4.5, 3.6, -1), way = V(0, 0, 0); fly.add(p.prop("bflyBody")); let come = null;
    p.tick((t) => { const near = come === null ? 0 : smooth(come, come + 2.6, t), k = lerp(sin(t * 13) * 0.75 + 0.35, 0.75 + 0.3 * sin(t * 2.4), near > 0.98 ? 1 : 0); wings[0].rotation.z = k; wings[1].rotation.z = -k; vol.top(); way.copy(vol.body.localToWorld(V(0, 1.12, 0))); fly.position.set(home0.x + sin(t * 0.8) * 0.5, home0.y + sin(t * 1.7) * 0.2, home0.z).lerp(way, near); fly.rotation.set(0.5, 0.5 + (1 - near) * sin(t) * 0.6, 0); });
    p.tap(fly, () => { sound.chime(); p.hearts(fly.position, "♪", 1); });
    const plop = () => { vol.hit = p.t; blob(p, vol.top().clone(), 0.24, "#ffffff", V(0.1, 0.9, 0), 1, 0.3); word(p, vol.top().clone().add(V(0.75, 0.05, 0.4)), "plups", "plip", "#ffffff", 0.75); };
    const br = breathing(p, rex, vol, f, { from: 0.5, to: 0.07, n: 3, also: [m], at: [3.2, 2.0, 0.4], size: 0.9, done: () => { plop(); come = p.t + 0.6; rex.set({ wag: 1 }); p.hearts(rex.headPos().add(V(0, 0.4, 0)), "❤️", 5); m.set({ wag: 1 }); p.at(p.t + 5, plop); } });
    holdFlower(p, rex, f, () => br.air); p.tick(() => { rex.want.angry = lerp(0.25, 0, br.share ?? 0); });
    p.taps = p.taps.filter(([o]) => o !== vol.body); p.tap(vol.body, () => { plop(); }); retap(p, [rex], () => {}); retap(p, [m], () => { p.hearts(m.headPos().add(V(0, 0.4, 0)), "❤️", 2); });
    return p.cam([0.7, 2.0, 7.9, 0.6, 1.55, 0], [0.7, 2.0, 7.7, 0.6, 1.55, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 16
  sorry() {
    const p = yard("day"), rex = p.dino("rex", { x: -1.3, z: 0.95, turn: 0.75 }).snap({ worry: 0.4, wag: 0.2 }), vol = volcano(p, rex, 0.07), an = p.dino("anki", {}).snap({ wag: 0.1, worry: 0.5 }), bush = p.prop("bush", 4.6, 0, -0.4, 1.6, 1); vol.steam = 0;
    walk(p, an, [5.0, -0.2], [1.25, 0.95], 0.8, 4.2, -0.75); an.pace = 0.8; an.look = rex.b.head; rex.look = an.b.head;
    p.tick((t) => { bush.rotation.z = sin(t * 24) * 0.03 * (1 - smooth(0.8, 1.6, t)); });
    // the stone rides on his nose; then it is Rex's again
    const st = p.prop("stone", 0, 0, 0, 1.15), a = V(0, 0, 0), b = V(0, 0, 0); let give = 6.6;
    p.tick((t) => { an.b.head.localToWorld(a.set(0, 0.24, 0.62)); hands(rex, b); b.x += 0.12; b.z += 0.2; b.y -= 0.06; const k = clamp((t - give) / 0.8); st.position.lerpVectors(a, b, smooth(0, 1, k)); st.position.y += sin(k * PI) * 0.5; st.rotation.y = lerp(-0.75, 0.6, k); if (k >= 1 && !st.done) { st.done = true; p.hearts(st.position.clone(), "★", 3); } });
    pose(rex, (R, d, t) => { const k = smooth(give - 0.3, give + 0.4, t); R("armL", -0.45 * k, 0, -0.3 * k); R("armR", -0.45 * k, 0, 0.3 * k); }); pose(an, (R, d, t) => R("head", -0.12 * (1 - smooth(give, give + 0.5, t))));
    p.at(4.6, () => an.set({ talk: 0.5 })).at(6.6, () => an.set({ talk: 0 })).at(7.8, () => { rex.set({ talk: 0.5, worry: 0.5 }); }).at(11, () => { rex.set({ talk: 0, worry: 0, wag: 1, open: 0.3 }); an.set({ worry: 0, wag: 1, open: 0.4 }); p.hearts(V(0, 1.9, 1.2), "❤️", 6); }).at(11.4, () => { an.hop(0.5); rex.hop(0.4); });
    // nose to nose
    p.tick((t) => { const k = smooth(11.8, 12.8, t); if (t > 11.8) { rex.group.position.x = -1.3 + 0.42 * k; an.group.position.x = 1.25 - 0.3 * k; rex.group.rotation.y = lerp(0.75, 1.15, k); an.group.rotation.y = lerp(-0.75, -1.15, k); } });
    p.tap(st, () => { sound.chime(); p.hearts(st.position.clone(), "★", 3); });
    [["tipi", -4.4, -2.0, 0.6], ["stella", 3.1, -2.7, -0.3]].forEach(([n, x, z, turn], i) => { const o = p.prop(i ? "rock" : "bush", x, 0, z + 1.1, i ? 1.5 : 1.35, i), d = p.dino(n, { x, z, turn }).snap({ wag: 0.3 }); d.look = rex.b.head; p.tick((t) => { d.group.position.y = 0.32 * smooth(5 + i, 6 + i, t); }); p.at(11.6 + i * 0.4, () => { d.set({ cheer: 0.6, open: 0.5, wag: 1 }); }); });
    return p.cam([0.8, 2.1, 9.0, 0.7, 1.4, 0], [0, 1.95, 7.8, 0.05, 1.3, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 17
  castle() {
    const p = yard("day", { seed: 18, clear: 10 }), X = 0, Z = -0.4, N = CASTLE.length, r = rand(6), st = { n: 0, last: 0.2, done: -9 };
    const rex = p.dino("rex", { x: -3.7, z: 1.1, turn: 0.75 }), an = p.dino("anki", { x: 3.9, z: 1.1, turn: -0.8 }), ti = p.dino("tipi", { x: -5.6, z: -1.3, turn: 0.85 }), se = p.dino("stella", { x: 5.8, z: -1.3, turn: -0.85 }), pt = p.dino("pteri", { x: 0, y: 3.7, z: -1.6 }).snap({ fly: 1 }), br = p.dino("bruuno", { x: 0.2, z: -6.4, turn: 0, size: 1.1 }), team = [rex, an, ti, se]; team.forEach((d) => d.snap({ wag: 1 })); br.snap({ down: 0.35 });
    const list = CASTLE.map((c, i) => {
      const o = piece(p, c[0], i), gate = c[0] === "castleGate", home0 = gate ? V(0, 0, 9) : V((i % 2 ? -1 : 1) * (0.5 + (i % 4) * 0.62), 0, 1.7 + (i % 3) * 0.5), turn = gate ? 0 : r() * 1.4, end = lands(c, X, Z), it = { o, t0: gate ? 0.3 : null };
      if (gate) home0.set(0, 5.5, Z);
      p.tick((t) => {
        if (it.t0 === null) { const q = clamp((t - (it.back ?? -9)) / 0.8); o.position.copy(home0); if (q < 1) { o.position.lerpVectors(end, home0, q); o.position.y += sin(q * PI) * 0.9; } o.rotation.y = turn; return; }
        const k = clamp((t - it.t0) / (gate ? 0.6 : 0.85)), e = gate ? k * k : smooth(0, 1, k); o.position.lerpVectors(home0, end, e); if (!gate) o.position.y += sin(k * PI) * 1.1; o.rotation.y = lerp(turn, 0, e);
        if (gate && k >= 1 && !it.in) { it.in = true; for (let j = 0; j < 14; j++) blob(p, V(wild(1.6), 0.1, Z + 0.4), 0.45, "#efe2c4", V(wild(2.2), 0.7, wild(1)), 0.8, 1.3, false, 0.55); }
      });
      if (!gate) p.tap(o, () => { sound.clack(); if (it.t0 === null) put(); else if (st.done > 0 && p.t - st.done > 3) { list.forEach((q, j) => { if (j) { q.t0 = null; q.back = p.t; } }); st.n = 1; st.done = -9; st.last = p.t + 1.2; } });
      return it;
    }); st.n = 1;
    const put = () => { if (st.n >= N) return; const me = st.n; list[st.n++].t0 = st.last = p.t; team[me % 4].hop(0.35); if (st.n === N) p.at(p.t + 1, () => { st.done = p.t; cheerAll(p); p.confetti(V(0, 3.6, 0.4), 70, 4.6); p.at(p.t + 3, () => { cheerAll(p, 0); }); }); };
    p.tick((t) => { if (t - st.last > 1.15) put(); const at = V(0, 1 + 0.08 * st.n, 0.6); team.forEach((d) => (d.look = at)); br.look = at; pt.group.position.set(-2.5 + sin(t * 0.7) * 0.8, 3.15 + sin(t * 1.3) * 0.15, -1.9); });
    return p.cam([0.6, 2.4, 10.4, 0, 1.55, 0], [0, 2.6, 11.4, 0, 1.85, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 18
  gate() {
    const p = yard("day", { seed: 18, clear: 10 }), Z = -0.6, m = mum(p, { x: 4.6, z: 0.4, turn: -0.75 }).snap({ wag: 0.6 }); castle(p, 0, Z);
    const an = p.dino("anki", { z: -4.4 }).snap({ wag: 1, open: 0.4 }), rex = p.dino("rex", { x: -3.7, z: 1.2, turn: 0.7 }).snap({ wag: 1, open: 0.3 }), ti = p.dino("tipi", { x: -5.9, z: -1.0, turn: 0.8 }).snap({ wag: 1 }), se = p.dino("stella", { x: 6.7, z: -1.6, turn: -0.8 }).snap({ wag: 1 });
    // through the gate he goes, swinging his tail, and not one block falls
    let t0 = 0.8, wag = -9; p.tick((t) => { const u = t - t0, k = clamp(u / 5.2); an.group.position.set(0, 0, lerp(-4.6, 1.75, k)); an.want.walk = k > 0 && k < 1 ? 1 : 0; an.group.rotation.y = 0; if (k >= 1 && !an.out) { an.out = true; cheerAll(p, 0.8); p.confetti(V(0, 2.8, 0.6), 50, 4); p.at(t + 2.4, () => cheerAll(p, 0)); } if (u > 13) { t0 = t + 0.4; an.out = false; } });
    pose(an, (R, d, t) => { const k = 0.7 + swell(t - wag, 0, 1.6, 0.3); an.tails.forEach((n, i) => R(n, 0, sin(t * 4 - i * 0.5) * 0.17 * k)); }); an.pace = 0.8;
    retap(p, [an], () => { wag = p.t; an.hop(0.3); sound.drum(); p.hearts(an.headPos(), "★", 2); });
    m.look = an.b.head; rex.look = m.b.head; ti.look = se.look = an.b.head;
    p.at(6.4, () => { rex.set({ wave: 1, talk: 0.5 }); }).at(8.4, () => { rex.set({ wave: 0, talk: 0 }); m.look = rex.b.head; m.set({ wow: 0.8, open: 0.5 }); p.hearts(m.headPos(), "★", 3); }).at(11, () => { m.set({ wow: 0, open: 0.2 }); m.look = null; });
    mouseAt(p, 2.4, 2.0, 1.2, -0.5);
    return p.cam([0.2, 2.4, 11.6, 0.1, 1.7, 0], [0.3, 2.2, 10.6, 0.3, 1.6, 0], 8, 36);
  },

  // ------------------------------------------------------------------ 19
  kite() {
    const p = yard("day", { seed: 24, den: false }), TX = 2.6, tree = p.prop("tree", TX, 0, -1.4, 2.0, 0.6), ti = p.dino("tipi", { x: -0.6, z: 1.2, turn: 0.35 }).snap({ wag: 1, open: 0.4 }), vol = volcano(p, ti, 0), k = lohe(p, 1.1); vol.pace = 0.9;
    const rex = p.dino("rex", {}).snap({ wag: 0.6 }); walk(p, rex, [-7.4, 0.2], [-3.4, 0.7], 6.4, 9.4, 0.95); rex.look = ti.b.head;
    let gust = -9; const STUCK = V(TX - 0.75, 3.75, 0.75), free = V(0, 0, 0), a = V(0, 0, 0);
    p.tick((t) => { free.set(-0.2 + sin(t * 1.1) * 0.5, 3.9 + sin(t * 1.9) * 0.2, 0.6); const e = smooth(2.2, 3.6, t); k.g.position.lerpVectors(free, STUCK, e); k.g.position.y += sin(e * PI) * 0.5; k.g.rotation.z = lerp(0.12 * sin(t * 2), -0.65 + 0.05 * sin(t * 3), e) + 0.3 * swell(t - gust, 0, 1, 0.3) * sin(t * 12); tree.rotation.z = -0.06 * swell(t, 1.6, 4.4, 0.8) + 0.03 * swell(t - gust, 0, 1, 0.3) * sin(t * 12); ti.b.head.localToWorld(a.set(0.1, -0.1, 0.5)); k.hold(a, e < 0.6); if (t < 9) ti.look = k.g; });
    p.at(1.8, () => { for (let i = 0; i < 20; i++) p.at(p.t + i * 0.08, () => blob(p, V(-5, 1 + Math.random() * 3, wild(1)), 0.3, "#ffffff", V(6 + Math.random() * 3, 0.2, 0), 1.2, 0.2, false, 0.5)); }).at(3.6, () => ti.set({ wow: 1, open: 0.7, worry: 0.6, wag: 0 })).at(5.4, () => { ti.set({ wow: 0, open: 0, worry: 0, angry: 1 }); vol.want = 0.85; }).at(7.4, () => { vol.spit(16); });
    pose(ti, (R, d, t) => { const q = ti.now.angry, u = t * 1.5; R("legFL", -0.6 * max(0, sin(u * PI * 2)) * q); R("legFR", -0.6 * max(0, -sin(u * PI * 2)) * q); });
    p.at(9.6, () => { rex.set({ wow: 0.7 }); p.hearts(rex.headPos(), "!", 1); ti.look = null; }).at(11.4, () => rex.set({ wow: 0, wag: 0.8 }));
    retap(p, [ti], () => { if (vol.now > 0.3) { vol.poke(); sound.grumble(); } else { ti.hop(0.5); sound.hop(); p.hearts(ti.headPos()); } }); for (const o of [k.g, tree]) p.tap(o, () => { gust = p.t; sound.breeze(); });
    return p.cam([-0.2, 2.5, 9.8, 0.2, 2.1, 0], [-0.5, 2.3, 9.6, -0.1, 2.0, 0], 8, 36);
  },

  // ------------------------------------------------------------------ 20
  help() {
    const p = yard("gold", { seed: 24, den: false }), ti = p.dino("tipi", { x: -1.7, z: 0.6, turn: 0.85 }).snap({ angry: 0.8, wag: 0 }), vol = volcano(p, ti, 0.85), rex = sit(p.dino("rex", { x: 1.3, z: 0.5, turn: -0.6 }).snap({ wag: 0.6 })), f = dandy(p, { s: 1.1, ghost: true });
    // the finger is the flower: Rex holds it up in front of her nose, and one can almost see the dandelion
    const h = V(0, 0, 0); pose(rex, (R, d, t) => { R("armL", -0.7 + 0.04 * sin(t * 2), 0, -0.4); R("handL", -0.3); }); rex.look = ti.b.head;
    const k = lohe(p, 1.0), pt = p.dino("pteri", { size: 0.9 }).snap({ fly: 1 }); let back = null; k.g.visible = pt.group.visible = false;
    const br = breathing(p, ti, vol, f, { from: 0.85, to: 0.06, n: 3, also: [rex], at: [3.6, 2.0, 0.4], size: 0.9, done: () => { back = p.t + 0.4; p.hearts(ti.headPos().add(V(0, 0.4, 0)), "❤️", 5); ti.set({ wag: 1 }); rex.set({ wag: 1 }); } });
    p.tick((t) => { ti.headPos(h); const a = ti.group.rotation.y, q = 1.55 - 0.2 * br.air; f.at.set(h.x + sin(a) * q, h.y + 0.22, h.z + cos(a) * q); f.base.set(f.at.x + 0.16, f.at.y - 0.72, f.at.z + 0.1); ti.want.angry = lerp(0.8, 0, br.share ?? 0);
      if (back !== null) { const e = smooth(0, 3, t - back); k.g.visible = pt.group.visible = t > back; pt.group.position.set(lerp(-7, -2.9, e) + sin(t * 0.8) * 0.2, 3.5 + sin(t * 1.7) * 0.12, -0.8); pt.group.rotation.y = lerp(1.3, 0.5, e); k.g.position.set(pt.group.position.x + 0.1, pt.group.position.y - 0.62, -0.35); k.g.rotation.z = 0.12 * sin(t * 2); k.hold(null, false); } });
    p.taps = p.taps.filter(([o]) => o !== f.stem); retap(p, [ti], () => {}); retap(p, [rex], () => { p.hearts(rex.headPos().add(V(0, 0.4, 0)), "❤️", 2); }); p.tap(k.g, () => { sound.chime(); p.hearts(k.g.position.clone(), "★", 2); });
    return p.cam([0.7, 2.0, 8.2, 0.55, 1.5, 0], [0.7, 2.0, 8.0, 0.55, 1.5, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 21
  evening() {
    const p = new Page("sunset").meadow({ seed: 33, clear: 8, volcano: [0.2, -26, 6.8] }); p.shadowBox(9);
    const rex = sit(p.dino("rex", { x: -1.0, z: 0.9, turn: 0.35 }).snap({ wag: 0.7 })), m = mum(p, { x: -2.9, z: 0.1, turn: 0.45 }).snap({ wag: 0.3 }), vol = volcano(p, rex, 0.07); pose(m, (R, d) => { d.body.position.y -= 0.5; R("legL", -1.32); R("legR", -1.32); R("tail1", 0.3); });
    // the old volcano breathes in, and puffs out one long white cloud
    const top = V(0.2, p.volcano.position.y + 6.8, -26); let t0 = 2.6; const s0 = p.volcano.scale.x, long = Array.from({ length: 22 }, () => p.puff(0, 0, 0, 1, "#fff6ee", 0)), glow = p.puff(top.x, top.y - 0.2, top.z + 1, 4.5, "#ff9a4a", 0.4, true);
    p.tick((t) => { const u = t - t0, inn = swell(u, -1.8, 0.4, 0.8); p.volcano.scale.set(s0 * (1 + 0.05 * inn), s0 * (1 + 0.035 * inn), s0 * (1 + 0.05 * inn)); p.smoke.forEach((q) => { q.material.opacity *= u < 0 || u > 9 ? 0.6 : 0; }); long.forEach((q, i) => { const a = u - i * 0.19, k = clamp(a / 6.5); q.visible = a > 0 && k < 1; q.position.set(top.x + k * 9 + sin(i * 1.7) * 0.5, top.y + 0.6 + 2.4 * (1 - (1 - k) ** 2.4) + sin(i * 2.3) * 0.4, top.z); q.scale.setScalar(1.3 + 3.4 * smooth(0, 0.7, k)); q.material.opacity = 0.85 * smooth(0, 0.06, k) * (1 - smooth(0.65, 1, k)); }); glow.material.opacity = 0.35 + 0.1 * sin(t * 2); if (u > 14) t0 = t + 2; });
    const puff = () => { if (p.t - t0 > 6) t0 = p.t + 1; sound.breatheIn(1); p.at(p.t + 1, () => sound.breatheOut(4)); }; p.trash.push({ dispose: () => sound.hush() }); p.spot(p.scene, 0.2, top.y - 3, -24, 4.5, puff);
    const look = V(1.2, 3.0, -8); p.at(0.5, () => { rex.look = m.look = look; }).at(8, () => { rex.set({ cheer: 0.6, open: 0.5 }); rex.look = m.b.head; p.hearts(rex.headPos(), "❤️", 2); }).at(10.4, () => rex.set({ cheer: 0 })).at(10.8, () => { m.look = rex.b.head; p.hearts(m.headPos(), "❤️", 3); });
    const an = p.dino("anki", { x: 4.3, z: 0.0, turn: -0.55 }).snap({ wag: 0.6 }), ti = p.dino("tipi", { x: 6.3, z: -1.4, turn: -0.6 }).snap({ wag: 0.6 }); an.look = ti.look = look; const k = lohe(p, 1.0), a = V(0, 0, 0); p.tick((t) => { k.g.position.set(5.4 + sin(t * 0.8) * 0.5, 4.2 + sin(t * 1.5) * 0.2, -1.6); k.g.rotation.z = 0.14 * sin(t * 1.7); ti.b.head.localToWorld(a.set(0, -0.1, 0.5)); k.hold(a, true); }); p.tap(k.g, () => { sound.chime(); p.hearts(k.g.position.clone(), "★", 2); });
    return p.cam([0.9, 2.1, 9.6, 0.9, 2.1, 0], [1.0, 2.2, 10.2, 1.0, 2.35, 0], 8, 37);
  },

  // ------------------------------------------------------------------ 22
  end() {
    const p = yard("gold", { seed: 18, clear: 10 }), w = { wave: 1, wag: 1, open: 0.4 }; castle(p, 0, -1.6);
    const rex = p.dino("rex", { x: -0.75, z: 1.7, turn: 0.08, size: 1.05 }).snap(w), vol = volcano(p, rex, 0.17), fl = p.prop("dandyYellow", 0, 0, 0, 1.3); vol.steam = 0; rex.b.head.add(fl); p.tick(() => { fl.position.copy(vol.body.position); fl.position.y += vol.body.scale.y * 0.86; });
    p.dino("anki", { x: 1.35, z: 1.7, turn: -0.12 }).snap(w); p.dino("tipi", { x: -3.1, z: 1.0, turn: 0.3 }).snap(w); p.dino("stella", { x: 3.9, z: 0.8, turn: -0.35 }).snap(w); mum(p, { x: -5.0, z: -0.8, turn: 0.4 }).snap(w); p.dino("pteri", { x: 3.0, y: 3.4, z: -1.0, turn: -0.2 }).snap({ fly: 1, open: 0.3 }); p.dino("bruuno", { x: 7.4, z: -6.0, turn: -0.6, size: 1.05 }).snap({ wag: 0.6 }); mouseAt(p, 0.35, 2.7, 1.15);
    const f = [[-4.3, 0.75, 2.6], [5.2, 0.8, 2.3]].map(([x, y, z]) => { const d = dandy(p, { s: 1.1 }); d.at.set(x, y, z); d.base.set(x + 0.05, 0, z); const puff = () => { d.blow(1, V(0.8, 0.5, 0.1), 0.8); sound.breatheOut(1.6); d.empty = p.t; }; d.empty = -9; p.tap(d.stem, puff); p.spot(p.scene, x, y, z, 0.4, puff); p.tick((t, dt) => { if (t - d.empty > 2.4) d.fill(dt); }); return d; });
    p.at(2.5, () => { f[0].blow(1, V(0.8, 0.5, 0.1), 0.8); f[0].empty = p.t; });
    p.trash.push({ dispose: () => sound.hush() }); p.lift = -0.1;
    return p.cam([0, 2.1, 10.6, 0, 1.9, 0], [0, 2.4, 12.4, 0, 2.05, 0], 9, 36);
  },
};

/** Tipi's kite: g, and hold(point, on) = the string to whoever holds it */
function lohe(p, s) {
  const g = p.add(new THREE.Group()), geo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(16 * 3), 3)), tailGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(12 * 3), 3)), mat = new THREE.LineBasicMaterial({ color: "#ffffff" });
  g.add(p.prop("kite")); g.scale.setScalar(s); const bows = [0, 1, 2, 3].map((i) => { const b = p.prop("kiteBow"); g.add(b); return b; }), tail = new THREE.Line(tailGeo, mat), line = p.add(new THREE.Line(geo, mat)); tail.frustumCulled = line.frustumCulled = false; g.add(tail); p.trash.push(geo, tailGeo, mat);
  const at = (k, t, o) => o.set(sin(t * 3.2 - k * 5) * 0.16 * k, -0.62 - k * 1.05, 0), v = V(0, 0, 0);
  p.tick((t) => { const q = tailGeo.attributes.position; for (let i = 0; i < 12; i++) { at(i / 11, t, v); q.setXYZ(i, v.x, v.y, v.z); } q.needsUpdate = true; bows.forEach((b, i) => { at((i + 1) / 4, t, b.position); b.rotation.z = sin(t * 3.2 - i) * 0.4; }); });
  return { g, hold(to, on) { line.visible = on; if (!on) return; const q = geo.attributes.position; for (let i = 0; i < 16; i++) { const k = i / 15; v.copy(g.position).lerp(to, k); v.y -= sin(k * PI) * 0.35; q.setXYZ(i, v.x, v.y, v.z); } q.needsUpdate = true; } };
}
