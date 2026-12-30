// Kus on Rexi uni?: Rex cannot fall asleep, so he and Mum go and look for his sleep. It is called Uni, a small shy cloud in a nightcap,
// and it is in every picture somewhere behind his back. The pages get darker and slower: nothing here should wake anybody up.
import * as THREE from "three";
import { Page } from "./stage.js";
import { smooth, lerp, clamp } from "./dino.js";
import { sound } from "./sound.js";
import { V, walk, cave, lamp, snore, home, between, lake } from "./common.js";
import { dimmer, moonlight, retap } from "./camp.js";

const { sin, cos, PI, max, min, abs, floor } = Math;
const pose = (d, f) => { const old = d.extra; d.extra = (R, dd, t) => { old?.(R, dd, t); f(R, dd, t); }; return d; };
const sit = (d, k = 1) => pose(d, (R, dd) => { dd.body.position.y -= 0.36 * k; R("legL", -1.32 * k); R("legR", -1.32 * k); R("tail1", 0.36 * k); });
/** lying down, but the eyes are open */
const LIES = { sleep: 1, peepL: 1, peepR: 1, wag: 0 };
/** up and down once between two moments, slow at both ends */
const swell = (u, a, b, soft = 0.5) => smooth(a, a + soft, u) * (1 - smooth(b - soft, b, u));
const en = () => document.documentElement.lang === "en";

// ------------------------------------------------------------------ Uni
/** whose sleep: everybody has one of their own colour */
const TINT = { rex: ["#ffffff"], tipi: ["#bff2df", "#3fb99a", "#a6ecd4"], stella: ["#dfcbff", "#9a6be8", "#d3b8ff"], anki: ["#ffdcb0", "#f58b45", "#ffd08c"], pteri: ["#ffcfde", "#f0589a", "#ffc4da"], bruuno: ["#c9e6ff", "#4b9fe0", "#a9d8ff"], you: ["#fff0a6", "#ff9a4a", "#ffd873"] };
/** where it sits on a sleeping head: how high above the head joint, how far in front */
const PERCH = { tipi: [0.42, 0.3], stella: [0.4, 0.05], anki: [0.27, 0.05], pteri: [0.42, 0] };
const dyed = new Map();
/** the same cloud in other colours: the body is tinted, the blue stripes of the cap get two new ones */
function dye(geometry, who) {
  const key = `${geometry.uuid}|${who}`;
  if (who === "rex") return geometry;
  if (!dyed.has(key)) {
    const g = geometry.clone(), c = geometry.attributes.color, out = new Float32Array(c.count * 3), k = new THREE.Color(), [body, dark, light] = TINT[who].map((h) => new THREE.Color(h));
    g.drawRange = { ...geometry.drawRange };
    for (let i = 0; i < c.count; i++) {
      k.setRGB(c.getX(i), c.getY(i), c.getZ(i));
      const stripe = clamp((k.r - 0.17) / 0.24);
      if (k.b > 0.5 && k.r < 0.5 && k.b > k.r * 1.8) k.copy(dark).lerp(light, stripe); else if (k.r > 0.45 && k.b > 0.45) k.multiply(body);
      k.toArray(out, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(out, 3));
    dyed.set(key, g);
  }
  return dyed.get(key);
}

/** st.g = where it is, st.walk = 0..1 on tiptoe, st.hop(), st.top() = above the cap. A tap makes it giggle; `touch` = something else */
function uni(p, { who = "rex", x = 0, y = 0, z = 0, s = 1, turn = 0, glow = 0.32, touch = null, own = 0.26 } = {}) {
  const g = p.add(new THREE.Group()), body = p.prop("uni"), st = { g, body, walk: 0, hopT: -9, s, k: 1 };
  g.add(body); g.position.set(x, y, z); g.rotation.y = turn;
  body.traverse((o) => { // a little light of its own, so that it can be found in the dark
    if (!o.isMesh) return;
    const m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile;
    m.emissive.set(TINT[who][0]).multiply(new THREE.Color(who === "rex" ? "#8f96e8" : "#b9b2cc")); m.emissiveIntensity = own; o.material = m; o.geometry = dye(o.geometry, who); p.trash.push(m);
  });
  const halo = p.puff(0, 0, 0, 1.75 * s, who === "rex" ? "#c3ccff" : TINT[who][0], glow, true), v = V(0, 0, 0);
  p.tick((t) => {
    const u = (t - st.hopT) / 0.6, air = u > 0 && u < 1 ? sin(u * PI) : 0, br = sin(t * 1.7 + x), ph = t * 9;
    const sq = 1 + br * 0.025 + air * 0.12 - (u >= 1 && u < 1.3 ? 0.14 * sin(((u - 1) / 0.3) * PI) : 0);
    body.scale.set(s * st.k / Math.sqrt(sq), s * st.k * sq, s * st.k / Math.sqrt(sq));
    body.position.y = air * 0.35 * s + abs(sin(ph)) * 0.09 * s * st.walk;
    body.rotation.z = sin(ph) * 0.12 * st.walk + sin(t * 0.9) * 0.03;
    halo.visible = g.visible; g.getWorldPosition(v); halo.position.set(v.x, v.y + 0.62 * s + body.position.y, v.z - 0.1); halo.material.opacity = glow * st.k * (0.9 + 0.1 * br);
  });
  st.hop = () => { if (p.t - st.hopT > 0.7) st.hopT = p.t; };
  st.top = () => g.localToWorld(V(0.1 * s, 0.95 * s, 0.1));
  p.tap(body, () => { st.hop(); (touch ?? st.touch ?? (() => { sound.giggle(); p.hearts(st.top(), "❤️", 1); }))(); });
  return st;
}

/** it looks out from behind things, and hides again. spots: [hidden xyz, seen xyz]; a tap sends it on to the next one */
function peeking(p, u, spots, { first = 1.5, out = 3.4, rest = 1.3 } = {}) {
  let i = 0, t0 = first, k = 0;
  p.tick((t, dt) => {
    const c = t - t0, want = c > 0 && c < out ? 1 : 0;
    k += (want - k) * min(1, dt * 7);
    if (c > out + rest) { t0 = t; i = (i + 1) % spots.length; k = 0; }
    const [a, b] = spots[i];
    u.g.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); u.g.rotation.z = (a[0] - b[0]) * 0.18 * k;
  });
  u.touch = () => { sound.giggle(); p.hearts(u.top(), "❤️", 1); t0 = min(t0, p.t - out + 0.35); };
  return u;
}

/** a soft word in the air, at a place */
export function word(p, at, et, eng, color = "#ffffff", size = 1) {
  const c = document.createElement("canvas"); c.width = 384; c.height = 112;
  const g = c.getContext("2d"); g.font = "800 70px 'Baloo 2', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.lineJoin = "round";
  g.strokeStyle = "rgba(35,32,95,.75)"; g.strokeText(en() ? eng : et, 192, 58); g.fillStyle = color; g.fillText(en() ? eng : et, 192, 58);
  const tex = new THREE.CanvasTexture(c), m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }), o = p.add(new THREE.Sprite(m)), t0 = p.t;
  tex.colorSpace = THREE.SRGBColorSpace; o.scale.setScalar(0.001);
  p.bits.push({ m: o, life: 2.4, own: [tex, m], step: () => { const u = p.t - t0, k = smooth(0, 0.35, u) * size; o.position.set(at.x + sin(u * 1.6) * 0.12, at.y + u * 0.28, at.z); o.scale.set(1.55 * k + 0.001, 0.45 * k + 0.001, 1); m.opacity = 1 - smooth(1.6, 2.35, u); } });
}

/** a big yawn, 2.6 s: st(d) starts one */
function yawner(p) {
  const since = new Map();
  const go = (d, loud = false) => {
    if (p.t - (since.get(d) ?? -9) < 3) return;
    if (!since.has(d)) pose(d, (R, dd, t) => { const k = swell(t - since.get(d), 0, 2.7, 0.8); R("head", -0.32 * k); R("armL", -0.9 * k, 0, 0.5 * k); R("armR", -0.9 * k, 0, -0.5 * k); });
    since.set(d, p.t); if (loud) sound.yawn();
    const { open, shut } = d.want; d.set({ open: d.name === "bruuno" ? 1.7 : 1.35, shut: 1 });
    p.at(p.t + 2, () => d.set({ open: d.after?.open ?? min(open, 0.1), shut: d.after?.shut ?? shut }));
  };
  return go;
}

/** somebody's own sleep comes on tiptoe out of the dark, hops up and settles on the head. st.come() starts it (once) */
function ownSleep(p, d, from, { s = 0.62, near = 0.9, ground = null, then = null } = {}) {
  const [dy, dz] = PERCH[d.name];
  const u = uni(p, { who: d.name, x: from[0], y: from[1], z: from[2], s, touch: () => { if (st.t0 === null) st.come(); sound.lull(floor(p.t)); } }), st = { u, t0: null };
  const h = V(0, 0, 0), a = V(...from), b = V(0, 0, 0);
  u.g.visible = false;
  st.come = () => { if (st.t0 === null) { st.t0 = p.t; u.g.visible = true; } };
  p.tick((t) => {
    if (st.t0 === null) return;
    const c = t - st.t0, k = smooth(0, 3.2, c), j = clamp((c - 3.3) / 0.9);
    d.headPos(h); h.y += dy; h.z += dz; b.set(h.x + (from[0] > h.x ? near : -near), ground ?? from[1], h.z + 0.5);
    u.k = smooth(0, 0.8, c); u.walk = c < 3.2 ? 1 : 0;
    if (j <= 0) u.g.position.lerpVectors(a, b, k); else { u.g.position.lerpVectors(b, h, smooth(0, 1, j)); u.g.position.y += sin(j * PI) * 0.6; }
    if (j >= 1) u.g.position.y = h.y + 0.015 * sin(t * 1.5);
    d.want.peepL = c > 3.9 ? 0 : 0.75 - 0.35 * k; d.want.peepR = c > 4.5 ? 0 : 0.75 - 0.35 * k;
    if (c > 4.6 && !st.done) { st.done = true; p.hearts(d.headPos(), "z", 2); then?.(); }
  });
  return st;
}

// ------------------------------------------------------------------ places
/** a mushroom lamp: st.want = 0..1; a tap switches it */
function mushroom(p, x, y, z, s = 0.9, power = 7) {
  const m = p.prop("mushroom", x, y, z, s), glow = p.puff(x, y + 0.7 * s, z + 0.1, 2.6 * s, "#ffd27a", 0.4, true), l = lamp(p, x, y + 1.3 * s, z + 0.9, power), st = { want: 1, on: 1, m };
  glow.material.depthTest = false;
  p.tick((t, dt) => { st.on += (st.want - st.on) * min(1, dt * 3); glow.material.opacity = (0.2 + sin(t * 1.7) * 0.04) * st.on; l.intensity = power * st.on; });
  p.tap(m, () => { st.want = st.want > 0.5 ? 0 : 1; sound.tick(); });
  return st;
}

const NEST = [-0.9, 0.35, 1.35];
/** Rex's cave at night with his bed; `quilt` = he lies under it */
function bedroom(p, { x = NEST[0], z = NEST[1], quilt = true } = {}) {
  cave(p, true);
  p.prop("nest", x, 0, z, NEST[2]);
  const pil = p.prop("pillowBlue", x + 0.62, 0.36, z + 0.95, 0.95, 0.5), rex = p.dino("rex", { x: x - 0.1, y: 0.32, z: z - 0.1, turn: 0.45 }), st = { rex, pil, q: null };
  if (quilt) { st.q = p.prop("quilt", x - 0.34, 0.3, z - 0.5, 0.98, 0.45); breathe(p, st.q); }
  retap(p, [rex], () => { sound.lull(floor(p.t)); p.hearts(rex.headPos(), rex.now.sleep > 0.6 && rex.now.peepL < 0.4 ? "z" : "❤️", 2); });
  return st;
}
const breathe = (p, q, s = q.scale.x) => p.tick((t) => q.scale.set(s, s * (1 + 0.025 * sin(t * 1.5)), s));

const mum = (p, opts = {}) => { const m = p.dino("mama", opts); retap(p, [m], () => { sound.lull(floor(p.t)); p.hearts(m.headPos().add(V(0, 0.5, 0)), "❤️", 2); }); return m; };

/** a night visit: the friend's home, the friend in bed, Rex and Mum looking on from the left */
function visit(name, { seed, flag, camera = true, bed = [1.9, 0.6], turn = -0.35, y = 0.4, moon = [-13, 13], nest = 1.4, volcano = [-13, -36, 12] }) {
  const p = new Page("night").meadow({ seed, clear: 9.5, flowers: 24, volcano });
  p.shadowBox(9); moonlight(p, ...moon); lamp(p, 0.4, 2.8, 6.2, 11);
  const [x, z] = bed, st = { p, den: null };
  if (flag) st.den = home(p, x + 0.9, z - 3.1, 1.05, flag, -0.25);
  if (nest) p.prop("nest", x, 0, z, nest, x);
  st.d = p.dino(name, { x: x - sin(turn) * 0.2, y, z: z - 0.1, turn }).snap(LIES);
  st.mum = mum(p, { x: -4.0, z: -0.5, turn: 0.75, size: 0.95 }).snap({ wag: 0.2 });
  st.rex = p.dino("rex", { x: -2.35, z: 0.9, turn: 0.95 }).snap({ wag: 0.4, wow: 0.3 });
  st.rex.look = st.mum.look = st.d.b.head;
  if (camera) p.cam([-0.8, 2.2, 10.6, -0.5, 1.35, 0], [0.3, 2.0, 9.0, 0.1, 1.3, 0], 9, 36);
  retap(p, [st.d], (d) => { sound.lull(floor(p.t)); p.hearts(d.headPos(), d.now.peepL < 0.3 ? "z" : "❤️", 1); });
  return st;
}
/** Uni looks out behind Mum, then on the other side of Rex */
const behind = (p) => peeking(p, uni(p, { s: 0.8 }), [[[-4.1, 0, -1.4], [-4.85, 0, -0.5]], [[-2.5, 0, -0.1], [-1.4, 0, -0.35]]], { first: 3.4 });
/** Rex whispers to the one who sleeps now, then looks up at Mum */
const hush = (st) => () => { const { p, rex, mum: m } = st; rex.set({ wow: 0, talk: 0.35 }); p.at(p.t + 1.6, () => { rex.set({ talk: 0 }); rex.look = m.b.head; m.look = rex.b.head; }); };

/** a soap bubble: a thin rim with a little rainbow and two spots of light */
function bubbleTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), rim = g.createRadialGradient(64, 64, 34, 64, 64, 60);
  rim.addColorStop(0, "rgba(255,255,255,.05)"); rim.addColorStop(0.6, "rgba(190,235,255,.2)"); rim.addColorStop(0.82, "rgba(255,200,240,.5)"); rim.addColorStop(0.94, "rgba(200,250,255,.95)"); rim.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = rim; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(42, 40, 12, 7, -0.8, 0, 7); g.fill(); g.beginPath(); g.arc(88, 90, 4, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const ball = (p) => (p.roundGeo ??= (() => { const g = new THREE.SphereGeometry(1, 18, 12); p.trash.push(g); return g; })());

export const goodnight = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("dusk").meadow({ seed: 5, flowers: 40 });
    p.shadowBox(9); moonlight(p, 11, 14); lamp(p, 0, 2.6, 6, 9);
    const rex = p.dino("rex", { x: 0, z: 0.8, size: 1.15 }).snap({ wag: 0.8, wow: 0.5 }), u = uni(p, { s: 1.15, z: -0.1 });
    // he looks one way, it looks out on the other
    const look = V(0, 1.6, 5); rex.look = look; let f = 0;
    p.tick((t, dt) => {
      const want = t < 1 ? 0 : floor((t - 1) / 3.6) % 2 ? -1 : 1; f += (want - f) * min(1, dt * 2.4);
      look.set(f * 6, 1.7, 3); rex.group.rotation.y = f * 0.45;
      const q = clamp(abs(f) * 1.6 - 0.5); u.g.position.set(-Math.sign(f || 1) * lerp(0.2, 1.55, q), 0, -0.15); u.g.rotation.z = Math.sign(f) * 0.12 * q; u.walk = abs(want - f) > 0.35 ? 1 : 0;
    });
    p.lift = -0.1;
    return p.cam([0, 1.9, 10.6, 0, 1.7, 0], [0, 1.8, 8.6, 0, 1.6, 0], 8, 35);
  },

  // ------------------------------------------------------------------ 1
  play() {
    const p = new Page("sunset").meadow({ seed: 22, clear: 9 });
    p.shadowBox(10);
    const sun = p.puff(-9, 9, -44, 9, "#ffe2a0", 1), halo = p.puff(-9, 9, -45, 22, "#ff9a5c", 0.5, true);
    const dim = dimmer(p); p.tick((t) => { const k = smooth(0, 13, t); sun.position.y = halo.position.y = lerp(10, 2.6, k); dim(lerp(1, 0.62, k)); });
    [["tipi", 2.4, -2.2, 0], ["stella", 4.0, -2.9, 0.7], ["anki", 1.0, -3.2, 1.3]].forEach(([n, x, z, t0]) => { const d = p.dino(n, {}).snap({ wag: 0.5 }); d.pace = 0.7; walk(p, d, [x, z], [x + 7.5, z - 2.6], t0, t0 + 13); });
    const rex = p.dino("rex", { x: -1.3, z: 1.1, turn: 0.2, size: 1.08 }).snap({ wag: 1, open: 0.5 });
    let next = 0.9; p.tick((t) => { if (t > next) { next = t + 0.92; rex.hop(0.85); const g = rex.group.position; p.at(t + 0.72, () => { for (let i = 0; i < 5; i++) p.bits.push({ m: p.puff(g.x, 0.1, g.z + 0.2, 0.3, "#f3e6c0", 0.5), v: V((Math.random() - 0.5) * 2.4, 0.7, Math.random()), spin: [0, 0], life: 0.6, air: 1 }); }); } });
    p.prop("bush", 2.7, 0, 0.4, 1.25, 1);
    peeking(p, uni(p), [[[2.7, -0.1, -0.35], [1.75, 0, -0.1]], [[2.7, 0, -0.35], [2.75, 0.95, -0.35]], [[2.7, -0.1, -0.35], [3.85, 0, -0.1]]], { first: 2.6 });
    return p.cam([0.6, 2.1, 10.4, 0.5, 1.6, 0], [0.2, 2.1, 9.0, 0.3, 1.5, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 2
  bath() {
    const p = new Page("caveNight"), X = -0.2, Z = 0.3; cave(p, true);
    mushroom(p, 3.2, 0, 0.2, 1.1, 9); lamp(p, 0.2, 2.8, 4.6, 15);
    const tub = p.prop("tub", X, 0, Z, 1.12);
    const rex = p.dino("rex", { x: X, y: 0.12, z: Z - 0.12, turn: 0.12 }).snap({ wag: 0, cheer: 0.25, open: 0.4 });
    pose(rex, (R, d, t) => { R("tail1", 1.25); R("tail2", 0.55, sin(t * 3) * 0.25); R("tail3", 0.4, sin(t * 3 - 0.6) * 0.3); R("armL", -0.5 - 0.3 * abs(sin(t * 5))); R("armR", -0.5 - 0.3 * abs(cos(t * 5))); });
    // water and foam
    const disc = new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), water = new THREE.MeshStandardMaterial({ color: "#7fd0f5", roughness: 0.1, envMapIntensity: 2 }), white = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75, emissive: "#8fa6c8", emissiveIntensity: 0.25 });
    p.trash.push(disc, water, white);
    const w = p.add(new THREE.Mesh(disc, water)); w.position.set(X, 0.92, Z); w.scale.set(1.42, 1, 1.18);
    const foam = (parent, x, y, z, r) => { const m = new THREE.Mesh(ball(p), white); m.position.set(x, y, z); m.scale.setScalar(r); parent.add(m); return m; };
    for (let i = 0; i < 30; i++) { const a = i * 2.4, q = 0.62 + 0.36 * ((i * 0.37) % 1), m = foam(p.scene, X + cos(a) * 1.38 * q, 0.95, Z + sin(a) * 1.13 * q, 0.1 + 0.09 * ((i * 0.61) % 1)); p.tick((t) => { m.position.y = 0.95 + sin(t * 2 + i) * 0.03; }); }
    for (const [x, y, z, r] of [[0, 0.74, 0.02, 0.2], [0.17, 0.68, 0.08, 0.15], [-0.17, 0.7, 0.05, 0.16], [0.02, 0.86, -0.06, 0.14], [-0.02, 0.27, 0.72, 0.085], [0.07, 0.31, 0.68, 0.06]]) foam(rex.b.head, x, y, z, r);
    rex.group.updateWorldMatrix(true, true); for (const r of [[0, 0.06, -0.05, 0.13], [0.09, 0.0, 0, 0.09]]) foam(rex.b.tail3 ?? rex.b.tail2, ...r);
    const duck = p.prop("duck", X + 0.62, 0.9, Z + 0.72, 0.95, -0.5); p.tick((t) => { duck.position.y = 0.9 + sin(t * 2.2) * 0.03; duck.rotation.z = sin(t * 1.8) * 0.12; duck.rotation.y = -0.5 + sin(t * 0.7) * 0.4; });
    p.tap(duck, () => { sound.squeak(); splash(12); });
    const splash = (n) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(ball(p), i % 3 ? water : white); m.position.set(X + (Math.random() - 0.5) * 2, 1.05, Z + 0.4 + Math.random() * 0.6); m.scale.setScalar(0.04 + Math.random() * 0.05); p.add(m); p.bits.push({ m, v: V((Math.random() - 0.5) * 4, 2.6 + Math.random() * 2.4, Math.random() * 1.6), spin: [0, 0], life: 1.1, air: 0.6 }); } };
    retap(p, [rex], () => { rex.hop(0.3); splash(26); sound.splash(); }); p.tap(tub, () => { splash(18); sound.splash(); });
    p.at(2.2, () => { rex.hop(0.35); splash(30); }).at(7, () => { rex.hop(0.35); splash(24); });
    // bubbles to pop
    const film = bubbleTexture(); p.trash.push(film);
    for (let i = 0; i < 11; i++) {
      const mat = new THREE.SpriteMaterial({ map: film, transparent: true, depthWrite: false, fog: false }), m = p.add(new THREE.Sprite(mat)), r = 0.28 + 0.26 * ((i * 0.37) % 1), st = { t0: -i * 1.1 }; p.trash.push(mat);
      p.tick((t) => { const u = (t - st.t0) / 9; if (u > 1) st.t0 = t; m.visible = u > 0; m.position.set(X + sin(i * 2.4) * 2.3 + sin(t * 0.8 + i) * 0.25, 1.0 + u * 3.6, Z + 0.9 * cos(i * 1.7) + 0.3); m.scale.setScalar(r * smooth(0, 0.08, u) + 0.001); });
      p.tap(m, () => { for (let j = 0; j < 7; j++) p.bits.push({ m: p.puff(...m.position.toArray(), 0.12, "#ffffff", 0.9), v: V(cos(j * 0.9) * 1.6, sin(j * 0.9) * 1.6 + 0.8, 0), spin: [0, 0], life: 0.45, air: 1.5 }); st.t0 = p.t + 0.6; sound.pop(); });
    }
    const u = peeking(p, uni(p, { s: 0.95 }), [[[-2.5, -0.2, -1.6], [-2.45, 0.0, -0.7]], [[1.4, 0.1, -1.4], [2.05, 0.0, -0.9]]], { first: 3 });
    foam(u.body, 0, 0.62, 0.17, 0.09); foam(u.body, 0.1, 0.6, 0.15, 0.07);
    return p.cam([0.9, 2.5, 8.2, 0, 1.35, 0], [0.2, 2.3, 6.8, 0, 1.4, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 3
  story() {
    const p = new Page("caveNight"); cave(p, true); mushroom(p, -3.3, 0, 0.1, 1.15, 9); lamp(p, 0.8, 2.6, 4.2, 9);
    const m = sit(mum(p, { x: -1.35, z: -0.15, turn: 0.35, size: 0.95 }).snap({ talk: 0.6, wag: 0.2 })), rex = sit(p.dino("rex", { x: 0.5, z: 0.75, turn: -0.25 }).snap({ wag: 1, open: 0.2 }));
    const book = p.prop("bookOpen", 0, 0, 0, 0.8), a = V(0, 0, 0); m.look = book; rex.look = book;
    pose(m, (R) => { R("armL", -0.5, 0, -0.2); R("armR", -0.5, 0, 0.2); });
    p.tick(() => { between(m, a, -0.2, 0.42); book.position.copy(a); book.rotation.set(0.55, m.group.rotation.y, 0, "YXZ"); });
    // "one more!": the heap grows, Uni sits on the top of it and Mum's eyes get smaller
    const names = ["bookBlue", "bookPink", "bookGreen"], X = 2.25, Z = 0.75, pile = [], H = 0.17, u = uni(p, { x: X, z: Z, s: 0.95, turn: -0.25 });
    let nod = 0;
    const more = () => {
      if (pile.length >= 7) return;
      const i = pile.length, o = p.prop(names[i % 3], 0, 0, 0, 1.05), st = { o, t0: p.t }; o.rotation.set(-PI / 2, 0, (i % 2 ? 0.25 : -0.2) + i * 0.3); pile.push(st);
      rex.hop(0.35); rex.set({ cheer: 0.9, open: 0.6 }); p.hearts(rex.headPos(), "❤️", 1); p.at(p.t + 1.1, () => rex.set({ cheer: 0, open: 0.2 }));
    };
    p.tick((t, dt) => {
      let top = 0;
      pile.forEach((st, i) => { const k = clamp((t - st.t0) / 0.7); st.o.position.set(lerp(-0.6, X, smooth(0, 1, k)), lerp(1.3, i * H + 0.09, k) + sin(k * PI) * 1.0, Z); top = i * H + (k >= 0.9 ? H : 0); if (k >= 0.9 && !st.down) { st.down = true; u.hop(); } });
      u.g.position.y += (top - u.g.position.y) * min(1, dt * 9);
      nod += (clamp(pile.length / 7) - nod) * min(1, dt); m.want.shut = nod * (0.62 + 0.3 * smooth(0.2, 0.9, sin(t * 0.9))); m.want.talk = 0.6 - 0.35 * nod;
    });
    [1.2, 4.2, 7.2, 10.2].forEach((t) => p.at(t, more));
    retap(p, [rex], () => { more(); sound.hop(); }); p.tap(book, () => { more(); sound.chime(); });
    return p.cam([1.0, 2.3, 8.4, 0.2, 1.3, 0], [0.4, 2.1, 7.0, 0.15, 1.25, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 4
  awake() {
    const p = new Page("caveNight"), { rex } = bedroom(p); rex.snap({ sleep: 1 });
    const dim = dimmer(p); dim(0.8); lamp(p, 0.6, 2.4, 4.2, 5).color.set("#b9c4ff");
    p.at(2.8, () => { rex.set({ peepL: 1 }); }).at(5, () => rex.set({ peepR: 1 }));
    const look = V(0, 1, 6); rex.look = look; p.tick((t) => look.set(sin(t * 0.9) * 6, 1.5, 5));
    pose(rex, (R, d, t) => { const k = smooth(5.6, 6.6, t); R("head", -0.12 * k, sin(t * 0.9) * 0.35 * k, 0); });
    let shut = false; retap(p, [rex], () => { shut = !shut; sound.tick(); rex.set({ peepL: shut ? 0 : 1, peepR: 0 }); p.at(p.t + 0.7, () => rex.set({ peepL: 1, peepR: 1 })); });
    peeking(p, uni(p), [[[-1.5, 0, -1.3], [-2.65, 0.02, -0.75]], [[-0.4, 0, -1.3], [0.95, 0, -0.75]]], { first: 3.2 });
    return p.cam([0.5, 2.3, 7.6, -0.3, 0.95, 0.2], [0.2, 1.7, 5.4, -0.35, 0.85, 0.4], 7, 36);
  },

  // ------------------------------------------------------------------ 5
  where() {
    const p = new Page("caveNight"); cave(p, true); p.prop("nest", -3.0, 0, -0.9, 1.15); p.prop("quilt", -3.1, 0.18, -1.0, 0.8, 0.4); mushroom(p, 3.2, 0, 0.3, 1.0, 8); lamp(p, 0.6, 2.5, 4.4, 8);
    const rex = p.dino("rex", { x: -0.75, z: 0.95, turn: 0.75 }).snap({ worry: 0.6, wag: 0.1 }), m = mum(p, { x: 1.35, z: -0.15, turn: -0.6 }).snap({ wag: 0.3 });
    rex.look = m.b.head; m.look = rex.b.head;
    pose(m, (R, d, t) => { const k = smooth(0.2, 1.4, t); R("spine", 0.22 * k); const w = swell(t, 9.2, 10.2, 0.25); R("lidL", 2.45 * w); }); // she has seen it, and winks
    p.at(0.8, () => rex.set({ talk: 0.8 })).at(3.4, () => { rex.set({ talk: 0 }); p.hearts(rex.headPos(), "?", 1); }).at(3.8, () => m.set({ talk: 0.6 })).at(7, () => { m.set({ talk: 0 }); rex.set({ worry: 0, wow: 0.6, wag: 1 }); }).at(8.6, () => { m.look = V(0.5, 1.6, 8); }).at(10.4, () => { m.look = rex.b.head; rex.set({ cheer: 0.8, wow: 0 }); }).at(12, () => rex.set({ cheer: 0 }));
    // hidden behind his tail: it goes where he does not look
    const u = uni(p, { s: 0.9, x: -2.0, z: 0.1, turn: 0.5 }); p.tick((t) => { u.g.position.x = -1.95 + sin(t * 0.8) * 0.22; u.g.position.z = 0.35 + cos(t * 0.8) * 0.15; u.walk = 0.5; });
    return p.cam([0.4, 2.5, 8.2, 0, 1.4, 0], [0.0, 2.2, 6.9, -0.05, 1.45, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 6
  search() {
    const p = new Page("caveNight"); cave(p, true); mushroom(p, 3.7, 0, -0.5, 0.9, 6); lamp(p, 0, 2.7, 4.6, 11);
    const things = [["pillowPink", -2.5, 1.35, 1.0], ["rock", 0.1, 1.2, 0.8], ["fern", 2.5, 1.25, 1.35]].map(([n, x, z, s]) => ({ o: p.prop(n, x, 0, z, s, 0.2), x, z, s, up: 0, want: 0 }));
    const rex = p.dino("rex", { x: -0.9, z: -0.3 }).snap({ wag: 0.8 }), u = uni(p, { s: 0.72 }); let at = 1, from = 1, moved = -9;
    const run = () => { from = at; at = (at + 1) % 3; moved = p.t; };
    p.tick((t, dt) => {
      const k = clamp((t - moved) / 0.9), a = things[from], b = things[at], e = smooth(0, 1, k), dx = lerp(a.x, b.x, e);
      u.g.position.set(dx, sin(k * PI) * 0.12, lerp(a.z, b.z, e) + (k < 1 ? 0.75 * sin(k * PI) : 0) - 0.42 ); u.walk = k < 1 ? 1 : 0;
      things.forEach((h) => { h.up += (h.want - h.up) * min(1, dt * 6); h.o.position.y = h.up * 1.05; h.o.rotation.z = sin(t * 7) * 0.12 * h.up; });
    });
    // he goes from one to the next: lifts it up, and there is nobody (any more)
    let goal = 0, x = -0.9, phase = 0.8;
    p.tick((t, dt) => {
      const h = things[goal], d = h.x - x, near = abs(d) < 0.06;
      if (!near) { x += clamp(d, -dt * 1.9, dt * 1.9); phase = t; rex.want.walk = 1; } else rex.want.walk = 0;
      const c = t - phase; rex.group.position.set(x, 0, -0.35); rex.group.rotation.y = lerp(rex.group.rotation.y, near ? 0 : Math.sign(d) * 1.2, min(1, dt * 7));
      rex.want.down = near && c > 0.2 && c < 3 ? 0.55 : 0; rex.look = h.o;
      if (near && c > 0.35 && at === goal && t - moved > 1) run();
      h.want = near && c > 0.7 && c < 2.7 ? 1 : 0; rex.want.wow = h.want; if (near && c > 1.1 && h.said !== phase) { h.said = phase; p.hearts(h.o.position.clone().setY(1.6), "?", 1); }
      if (near && c > 3.4) goal = (goal + 1) % 3;
    });
    pose(rex, (R, d) => { const k = max(...things.map((h) => h.up)); R("armL", -1.0 * k); R("armR", -1.0 * k); });
    things.forEach((h, i) => p.tap(h.o, () => { h.want = 1; h.up = max(h.up, 0.2); sound.pop(); if (at === i && p.t - moved > 0.9) { run(); sound.giggle(); } p.hearts(V(h.x, 0.9, h.z), at === i ? "❤️" : "?", 1); }));
    return p.cam([0.5, 2.5, 8.6, 0, 1.2, 0], [0.1, 2.3, 7.4, 0, 1.15, 0], 7, 37);
  },

  // ------------------------------------------------------------------ 7
  path() {
    const p = new Page("night").meadow({ seed: 14, clear: 8, flowers: 20 });
    p.shadowBox(10); moonlight(p, 6, 13); const L = lamp(p, 0, 2.8, 6, 13);
    for (const [x, z, s] of [[-6.5, -4.4, 1.8], [-1.5, -5, 1.9], [4.6, -4.4, 1.7], [9, -4, 1.9]]) p.prop("tree", x, 0, z, s, x);
    const m = mum(p, {}).snap({ wag: 0.2 }), rex = p.dino("rex", {}).snap({ wag: 0.4 }), u = uni(p, { s: 0.95, z: 1.3, turn: 0.75 }), leaf = p.prop("bush", 0, 0, 1.75, 0.62, 2);
    // Rex looks back every now and then: Uni stands still behind the bush it carries along
    let x = -2.2, back = 0, low = 0, stop = 0;
    p.tick((t, dt) => {
      const c = t % 6.2, look = c > 3.6 && c < 5.6 && t < 24 ? 1 : 0, gone = x > 4.2;
      stop += ((look || gone ? 1 : 0) - stop) * min(1, dt * 7); back += (look - back) * min(1, dt * 6); low += ((look ? 1 : 0) - low) * min(1, dt * 11);
      x += dt * 0.55 * (1 - stop); m.group.position.set(x + 1.5, 0, -0.35); m.group.rotation.y = PI / 2 - 0.25; m.want.walk = 0.75 * (1 - stop); m.pace = 0.6;
      rex.group.position.set(x, 0, 0.75); rex.group.rotation.y = lerp(PI / 2 - 0.2, -PI / 2 + 0.35, back); rex.want.walk = 0.75 * (1 - stop); rex.pace = 0.8; rex.want.wow = back;
      u.g.position.set(x - 2.35, lerp(0.34, -0.06, low), 1.25); u.walk = 1 - max(low, stop); leaf.position.set(x - 2.3, 0.06 * abs(sin(t * 9)) * u.walk, 1.62); L.position.x = x;
      if (look && !u.said) { u.said = true; p.at(t + 0.8, () => p.hearts(rex.headPos(), "?", 1)); } if (!look) u.said = false;
    });
    p.tap(leaf, () => { u.hop(); sound.giggle(); p.hearts(u.top(), "❤️", 1); });
    return p.cam([-2.4, 2.1, 9.6, -2.0, 1.35, 0], [2.6, 2.1, 9.8, 2.4, 1.35, 0], 14, 36);
  },

  // ------------------------------------------------------------------ 8
  tipi() {
    const st = visit("tipi", { seed: 31, flag: "flagBlue" }), { p, d } = st, a = V(0, 0, 0);
    const pil = p.prop("pillowPink", 1.52, 0.44, 1.72, 1.3, -0.35), own = ownSleep(p, d, [6.4, 0, 1.6], { then: hush(st) });
    // stroke, stroke, stroke: three are enough
    let n = 0, pat = -9; const stroke = () => { pat = p.t; n++; p.hearts(d.headPos(a).clone().add(V(-0.1, 0.1, 0.3)), "❤️", 1); if (n >= 3) own.come(); };
    pose(d, (R, dd, t) => { const k = swell(t - pat, 0, 1.4, 0.4); R("head", 0, 0.28 * sin((t - pat) * 6) * k, 0); });
    p.tick((t) => { const k = swell(t - pat, 0, 1.4, 0.4); pil.scale.set(1.3 * (1 + 0.05 * k), 1.3 * (1 - 0.14 * k * abs(sin((t - pat) * 6))), 1.3); });
    [2.4, 4.4, 6.4].forEach((t) => p.at(t, () => n < 3 && stroke()));
    p.tap(pil, () => { stroke(); sound.lull(n); });
    behind(p);
    return p;
  },

  // ------------------------------------------------------------------ 9
  stella() {
    const st = visit("stella", { seed: 33, flag: "flagPurple", moon: [13, 13], volcano: null, y: 0.44, camera: false, turn: -0.45 }), { p, d } = st;
    const own = ownSleep(p, d, [6.6, 0, 1.6], { then: hush(st) }), look = V(0, 4, 1); pose(d, (R, dd) => { const k = dd.now.peepL; R("neck", -0.3 * k); R("head", -0.42 * k); }); // her nose is up while she counts
     d.look = look; st.rex.look = st.mum.look = look; st.rex.set({ open: 0.2 });
    // one star after another lights up and is counted
    let n = 0, last = 0.6; const r = [[-3.9, 4.35], [-1.7, 5.0], [0.5, 4.5], [2.6, 5.05], [4.7, 4.4]].map(([x, y], i) => {
      const o = p.prop("star", x, y, -3.4, 0.6), glow = p.puff(x, y, -3.5, 1.9, "#fff0a0", 0, true), it = { o, t0: null };
      p.tick((t) => { const k = it.t0 === null ? 0 : smooth(0, 0.5, t - it.t0), pop = it.t0 === null ? 0 : swell(t - it.t0, 0, 0.9, 0.4); o.scale.setScalar(0.34 + 0.34 * k + 0.25 * pop); o.rotation.z = sin(t * 1.1 + i) * 0.15; glow.material.opacity = 0.05 + 0.5 * k; });
      p.tap(o, () => { if (it.t0 === null) light(it, i); else { it.t0 = p.t; sound.lull(i); } });
      return it;
    });
    const light = (it, i, quiet) => { it.t0 = last = p.t; n++; if (!quiet) sound.lull(n - 1); p.hearts(it.o.position.clone().add(V(0, -1.05, 0.4)), String(n), 1); const b = p.bits.at(-1); b.float = 0.95; b.v.set(0, 0.12, 0); look.copy(it.o.position); if (n >= 5) p.at(p.t + 1.2, () => { own.come(); st.rex.look = st.mum.look = d.b.head; d.look = null; }); };
    p.tick((t) => { if (n < 5 && t - last > 1.7) { const i = r.findIndex((s) => s.t0 === null); if (i >= 0) light(r[i], i, true); } });
    behind(p);
    return p.cam([-0.4, 1.9, 11.0, -0.3, 2.2, 0], [0.2, 2.0, 10.4, 0.1, 2.15, 0], 9, 37);
  },

  // ------------------------------------------------------------------ 10
  anki() {
    const st = visit("anki", { seed: 35, flag: "flagYellow", turn: -0.4 }), { p, d } = st;
    const own = ownSleep(p, d, [6.6, 0, 1.6], { then: hush(st) });
    const fern = p.prop("fern", -0.95, 0, 2.5, 1.0, 1), tree = p.prop("tree", 4.9, 0, -0.9, 1.75, 2); let chirp = -9, blow = -9, n = 0;
    const cricket = (loud) => { chirp = p.t; if (loud) sound.cricket(); n++; word(p, V(-0.55, 0.95, 2.7), "sirr-sirr", "chirr-chirr", "#c9ffb0", 0.95); st.rex.look = fern; if (n >= 4) own.come(); };
    const wind = (loud) => { blow = p.t; if (loud) sound.breeze(); n++; word(p, V(4.3, 3.1, 0.8), "sahh-sahh", "shhh-shhh", "#cfe4ff", 1.1); st.rex.look = tree; if (n >= 4) own.come(); };
    p.tick((t) => {
      const a = swell(t - chirp, 0, 1.4, 0.3), b = swell(t - blow, 0, 3, 0.9); fern.rotation.z = sin(t * 34) * 0.035 * a; tree.rotation.z = -0.1 * b + sin(t * 2.6) * 0.045 * b;
      if (b > 0.3 && Math.random() < 0.12) p.bits.push({ m: p.puff(5.4, 1.6 + Math.random() * 2, 0.3, 0.16, "#8fdc6c", 0.9), v: V(-2.6, 0.3, 0.3), spin: [0, 0], life: 2, air: 0.2 });
      if (st.rex.look !== d.b.head && t - max(chirp, blow) > 2) st.rex.look = d.b.head;
    });
    [[1.8, cricket], [4.2, wind], [6.8, cricket], [9, wind]].forEach(([t, f]) => p.at(t, () => n < 4 && f(false)));
    p.tap(fern, () => cricket(true)); p.tap(tree, () => wind(true));
    behind(p);
    return p;
  },

  // ------------------------------------------------------------------ 11
  pteri() {
    const X = 1.9, Z = 0.3, S = 1.08, H = 2.05, st = visit("pteri", { seed: 37, nest: 0, bed: [X, Z], camera: false }), { p, d } = st;
    for (const q of [-1, 1]) p.prop("palm", X + (q > 0 ? 2.32 : -2.12), 0, Z - 0.1, 1.25, q > 0 ? 0.4 : 2.4);
    const sw = p.add(new THREE.Group()), h = p.prop("hammock", 0, -1.35 * S, 0, S); sw.position.set(X, H, Z); sw.add(h, d.group); d.group.position.set(0, -1.35 * S + 0.1, 0.05); d.group.rotation.y = -0.25; d.group.scale.setScalar(0.92);
    const own = ownSleep(p, d, [6.8, 0, 1.8], { ground: 0, then: hush(st) });
    let A = 0.2, ph = 0, n = 0; p.tick((t, dt) => { A += ((own.t0 === null ? 0.2 : 0.09) - A) * min(1, dt * 0.35); ph += dt * 1.75; sw.rotation.x = sin(ph) * A; });
    const push = () => { A = min(0.5, A + 0.16); n++; sound.lull(n); if (n >= 3) own.come(); };
    p.tap(h, push); retap(p, [d], push); p.at(7, () => own.come());
    behind(p);
    return p.cam([-0.8, 2.2, 10.8, -0.4, 1.6, 0], [0.4, 2.0, 9.6, 0.1, 1.55, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 12
  run() {
    const p = new Page("night").meadow({ seed: 41, clear: 10, flowers: 20 });
    p.shadowBox(9); moonlight(p, 9, 13); lamp(p, 0, 3, 6.5, 14);
    const m = mum(p, { x: 0, z: -0.6 }).snap({ wag: 0.2 }), rex = p.dino("rex", {}).snap({ walk: 1, wag: 1, open: 0.6 }), u = uni(p, { s: 0.95 }); rex.pace = 1.5; m.look = rex.b.head;
    let a = 0.4, next = 1.2, pant = 0;
    p.tick((t, dt) => {
      const slow = smooth(12, 15, t); a -= dt * 1.15 * (1 - 0.35 * slow);
      const gap = 1.35 + 0.75 * sin(t * 0.55 - 1), b = a + gap, R = 3.7, Rz = 2.1;
      rex.group.position.set(cos(a) * R, 0, sin(a) * Rz + 0.3); rex.group.rotation.y = Math.atan2(sin(a) * R, -cos(a) * Rz);
      const o = u.g.position; o.set(cos(b) * R, 0, sin(b) * Rz + 0.3); u.g.rotation.y = Math.atan2(sin(b) * R, -cos(b) * Rz) * 0.28; u.walk = 1;
      if (t > next) { next = t + 2.6; word(p, rex.headPos().add(V(0, 0.9, 0.2)), "Uni!", "Sleep!", "#fff3b0", 0.95); }
      if (t > pant) { pant = t + 0.5; p.bits.push({ m: p.puff(o.x, 0.55, o.z + 0.3, 0.17, "#ffffff", 0.55), v: V(0, 0.8, 0), spin: [0, 0], life: 0.8, air: 0.4 }); }
    });
    return p.cam([0, 3.0, 11.6, 0, 1.2, 0], [0, 2.8, 10.6, 0, 1.2, 0], 8, 36);
  },

  // ------------------------------------------------------------------ 13
  bruuno() {
    const p = new Page("night").meadow({ seed: 21, clear: 11, flowers: 20 });
    p.shadowBox(12); moonlight(p, -13, 14); lamp(p, -0.5, 3.2, 7, 16); lamp(p, 3, 4.6, 3.4, 13);
    lake(p, -5.2, -5.2, 4.6, 2.4);
    const br = p.dino("bruuno", { x: 3.3, z: -2.6, turn: -0.55, size: 1.1 }).snap({ wag: 0.2, shut: 0.35 }), yawn = yawner(p); br.after = { open: 0, shut: 0.45 };
    const m = mum(p, { x: -3.4, z: 0.4, turn: 0.9, size: 0.95 }).snap({ wag: 0.2 }), rex = p.dino("rex", { x: -1.6, z: 1.7, turn: 0.75 }).snap({ wag: 0.3 }); m.look = rex.look = br.b.head;
    let t0 = -9; const v = V(0, 0, 0), go = (loud) => { if (p.t - t0 < 4) return; t0 = p.t; yawn(br, loud); [m, rex].forEach((d) => { p.at(p.t + 0.7, () => d.set({ wow: 0.9 })); p.at(p.t + 3, () => d.set({ wow: 0 })); }); };
    // so big a yawn that everything on the shore leans
    const lean = (d, k0) => pose(d, (R, dd, t) => { const k = swell(t - t0, 0.7, 2.9, 0.6) * k0; dd.body.rotation.x -= 0.16 * k; });
    lean(rex, 1); lean(m, 0.6);
    p.tick((t) => { const c = t - t0; if (c > 0.8 && c < 2.4 && Math.random() < 0.4) { br.b.head.localToWorld(v.set(0, -0.05, 0.9)); p.bits.push({ m: p.puff(v.x, v.y, v.z, 0.4, "#dfe8ff", 0.32), v: V(-1.8 - Math.random(), -0.5 + Math.random() * 0.5, 1.4), spin: [0, 0], life: 1.3, air: 0.5 }); } });
    retap(p, [br], () => go(true)); p.at(1.8, () => go()).at(7.6, () => go()).at(13.6, () => go());
    peeking(p, uni(p, { s: 0.85 }), [[[-4.0, 0, -0.4], [-4.9, 0, 0.2]], [[-2.6, 0, -0.4], [-2.45, 0, 0.35]]], { first: 4 });
    return p.cam([-0.8, 2.0, 12.0, -0.3, 2.1, 0], [0.2, 2.4, 12.4, 0.2, 2.5, 0], 8, 37);
  },

  // ------------------------------------------------------------------ 14
  yawn() {
    const p = new Page("night").meadow({ seed: 21, clear: 11, flowers: 20 });
    p.shadowBox(8); moonlight(p, 12, 12); lamp(p, 0, 2.6, 5.6, 13);
    const yawn = yawner(p), m = mum(p, { x: -2.15, z: -0.3, turn: 0.35 }).snap({ wag: 0.2 }), rock = p.prop("rock", 0.0, 0, 0.5, 1.0, 0.4); rock.scale.set(1.1, 0.8, 1);
    const mouse = p.dino("mouse", { x: 0.0, y: 0.52, z: 0.55, turn: 0.1, size: 1.35 }).snap({ wag: 0.4 }), rex = p.dino("rex", { x: 2.0, z: 0.5, turn: -0.3, size: 1.05 }).snap({ wag: 0.4 });
    m.after = { open: 0, shut: 0.3 }; mouse.after = { open: 0, shut: 0.45 }; rex.after = { open: 0, shut: 0.55 };
    rex.look = m.b.head;
    p.at(1.2, () => yawn(m)).at(3.6, () => { rex.look = mouse.b.head; yawn(mouse); }).at(6, () => { rex.look = null; rex.set({ wow: 0.9, puff: 1 }); }).at(7.8, () => { rex.set({ wow: 0, puff: 0 }); yawn(rex); }).at(11.4, () => { yawn(m); }).at(12.6, () => yawn(mouse)).at(13.8, () => yawn(rex));
    pose(rex, (R, d, t) => { const k = swell(t, 6, 7.8, 0.3); d.body.rotation.z += sin(t * 26) * 0.02 * k; }); // he holds it back as long as he can
    retap(p, [m, mouse, rex], (d) => yawn(d, true));
    const u = peeking(p, uni(p, { s: 0.95 }), [[[2.2, 0, -0.6], [3.25, 0, -0.1]], [[1.8, 0, -0.6], [0.95, 0, -0.3]]], { first: 4 }); p.at(9, () => u.hop());
    return p.cam([-0.6, 2.0, 8.8, -0.2, 1.45, 0], [0.2, 1.9, 7.4, 0.1, 1.4, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 15
  carry() {
    const p = new Page("night").meadow({ seed: 14, clear: 8, flowers: 20 });
    p.shadowBox(9); moonlight(p, 5, 12); const L = lamp(p, 0, 2.8, 5.6, 11);
    for (const [x, z, s] of [[-6, -4.6, 1.9], [0, -5.2, 1.8], [8.6, -4.4, 1.9]]) p.prop("tree", x, 0, z, s, x);
    home(p, 7.4, -2.4, 1.35, "flagGreen", -0.4); p.puff(7.3, 1.2, -0.6, 3.2, "#ffc46a", 0.4, true); lamp(p, 6.9, 1.3, 0.2, 8);
    const m = mum(p, {}).snap({ walk: 0.65, wag: 0.15 }); m.pace = 0.5; walk(p, m, [-3.6, 0.3], [4.0, 0.0], -1, 15);
    p.tick((t) => { m.want.walk = t < 15 ? 0.65 : 0; m.group.rotation.y = PI / 2 - 0.3; L.position.x = m.group.position.x; });
    // on her back, arms round her neck
    const rex = p.dino("rex", { size: 0.86 }).snap({ shut: 0.5, wag: 0 }); m.body.add(rex.group); rex.group.position.set(-0.16, 0.86, -0.86); rex.group.rotation.set(0.3, 0, 0);
    pose(rex, (R, d, t) => { R("legL", -0.95, 0, 0.35); R("legR", -0.95, 0, -0.35); R("armL", -1.25, 0, -0.25); R("armR", -1.25, 0, 0.25); R("head", 0.05 + 0.03 * sin(t * 1.5), -0.85, 0.2); R("spine", 0.16); R("tail1", 0.5); });
    retap(p, [rex], () => { sound.lull(floor(p.t)); p.hearts(rex.headPos(), "z", 2); });
    p.at(4, () => rex.set({ shut: 0.75 })).at(8, () => rex.set({ shut: 0.6 })).at(11, () => rex.set({ shut: 0.85 }));
    // and Uni gets a ride on her tail
    const u = uni(p, { s: 0.72 }), v = V(0, 0, 0), last = m.b[m.tails.at(-1)]; p.tick(() => { last.getWorldPosition(v); u.g.position.set(v.x, v.y + 0.08, v.z + 0.02); u.g.rotation.y = 0.7; });
    return p.cam([-3.2, 2.2, 9.4, -2.8, 1.45, 0], [3.6, 2.2, 9.6, 3.4, 1.5, 0], 15, 36);
  },

  // ------------------------------------------------------------------ 16
  tuck() {
    const p = new Page("caveNight"), { rex, q } = bedroom(p); rex.snap({ ...LIES, peepL: 0.6, peepR: 0.6 }); mushroom(p, 2.9, 0, 0.6, 1.0, 8); lamp(p, 0.6, 2.5, 4.4, 6);
    const [X, Z] = NEST, m = mum(p, { x: X + 2.25, z: Z - 0.75, turn: -0.95 }).snap({ wag: 0.2 }); m.look = rex.b.head;
    let kiss = 6.2; pose(m, (R, d, t) => { const k = swell(t - kiss, 0, 2.6, 0.9); R("spine", 0.22 + 0.5 * k); R("neck1", 0.12 * k); });
    const home0 = q.position.clone(); p.tick((t) => { const k = smooth(0.6, 2.2, t); q.position.set(lerp(home0.x + 0.6, home0.x, k), lerp(3.1, home0.y, k), lerp(home0.z - 0.4, home0.z, k)); q.rotation.x = 0.4 * (1 - k); });
    const egg = p.prop("egg", 0, 0, 0, 1.0), bed = V(X + 1.02, 0.4, Z + 0.55); p.tick((t) => { const k = smooth(3, 4.2, t); egg.position.set(lerp(2.0, bed.x, k), lerp(0, bed.y, k) + sin(k * PI) * 0.7, lerp(1.7, bed.z, k)); egg.rotation.set(0, 0.5, -0.3 * k); });
    p.tap(egg, () => { sound.chime(); p.hearts(egg.position, "❤️", 2); });
    const mwah = () => { if (p.t - kiss > 3) kiss = p.t; p.at(kiss + 1.2, () => p.hearts(rex.headPos(), "❤️", 3)); }; p.at(6.2, () => p.at(p.t + 1.2, () => p.hearts(rex.headPos(), "❤️", 3)));
    retap(p, [m], () => { mwah(); sound.lull(0); });
    peeking(p, uni(p, { s: 0.85 }), [[[-1.6, 0, -1.3], [-2.7, 0.02, -0.75]]], { first: 3.4, out: 4 });
    return p.cam([0.9, 2.4, 7.6, 0, 1.2, 0], [0.4, 2.1, 6.4, 0, 1.15, 0.1], 7, 36);
  },

  // ------------------------------------------------------------------ 17
  still() {
    const p = new Page("caveNight"), { rex } = bedroom(p); rex.snap({ ...LIES, peepL: 0.55, peepR: 0.55 }); const dim = dimmer(p); lamp(p, 0.6, 2.2, 4.4, 5).color.set("#aab6ff");
    p.tick((t) => dim(lerp(0.8, 0.5, smooth(0, 5, t))));
    p.prop("egg", NEST[0] + 1.02, 0.4, NEST[1] + 0.55, 1.0, 0.5).rotation.z = -0.3;
    // three steps, wait, three steps, wait
    const u = uni(p, { s: 0.95, x: 4.6, z: 1.1, turn: -0.7, glow: 0.42 }); let x = 4.6;
    p.tick((t, dt) => { const go = t > 3 && (t - 3) % 2.6 < 1.5 && x > 1.35 ? 1 : 0; u.walk += (go - u.walk) * min(1, dt * 9); x -= dt * 0.62 * go; u.g.position.x = x; if (go && floor(t * 3) !== p.st) { p.st = floor(t * 3); p.bits.push({ m: p.puff(x + 0.25, 0.08, 1.2, 0.26, "#c3ccff", 0.5, true), v: V(0, 0.2, 0), spin: [0, 0], life: 1.6, air: 1 }); } });
    u.touch = () => { sound.giggle(); if (x > 1.9) x -= 0.35; };
    return p.cam([0.9, 1.9, 7.2, 0.6, 0.95, 0.2], [0.8, 1.7, 6.2, 0.55, 0.9, 0.4], 8, 36);
  },

  // ------------------------------------------------------------------ 18
  found() {
    const p = new Page("caveNight"), { rex } = bedroom(p); rex.snap({ ...LIES, peepL: 0.6, peepR: 0.6 }); const dim = dimmer(p); dim(0.55); lamp(p, 0.4, 1.9, 3.8, 5).color.set("#c6cbff");
    const u = uni(p, { s: 0.95, x: 1.25, y: 0, z: 1.35, turn: -0.55, glow: 0.42 }); let bow = 0;
    p.at(0.8, () => u.hop()).at(1.4, () => { rex.set({ peepL: 1, peepR: 1, wow: 0.9 }); p.hearts(rex.headPos(), "❤️", 2); }).at(3.6, () => { bow = 1; }).at(8.5, () => { bow = 0; rex.set({ wow: 0.2 }); p.hearts(u.top(), "❤️", 2); });
    p.tick((t) => { u.body.rotation.x = 0.09 * bow * sin(t * 7); u.g.rotation.y = -0.55 + 0.1 * sin(t * 1.3); }); // it whispers
    rex.look = u.g; pose(rex, (R) => R("head", -0.1, 0.3, 0));
    return p.cam([0.9, 1.6, 5.6, 0.4, 0.85, 0.5], [0.6, 1.35, 4.5, 0.42, 0.78, 0.7], 7, 36);
  },

  // ------------------------------------------------------------------ 19
  asleep() {
    const p = new Page("caveNight"), { rex } = bedroom(p); rex.snap({ ...LIES, peepL: 0.7, peepR: 0.7 }); const dim = dimmer(p); lamp(p, 0.4, 2.0, 4.0, 4).color.set("#b6bfff");
    p.tick((t) => dim(lerp(0.55, 0.32, smooth(2, 9, t))));
    const u = uni(p, { s: 0.8, glow: 0.4 }), a = V(1.1, 0, 1.45), b = V(NEST[0] + 1.18, 0.42, NEST[1] + 0.72);
    p.tick((t) => { const k = clamp((t - 0.6) / 1.1); u.g.position.lerpVectors(a, b, smooth(0, 1, k)); u.g.position.y += sin(k * PI) * 0.55; u.g.rotation.set(0, lerp(-0.6, -0.15, k), 0.2 * smooth(1.8, 3, t)); });
    p.at(3.2, () => rex.set({ peepL: 0.35, peepR: 0.35 })).at(4.6, () => rex.set({ peepL: 0 })).at(6.8, () => rex.set({ peepR: 0 }));
    const m = sit(mum(p, { x: 2.75, z: -0.4, turn: -0.75, size: 0.95 }).snap({ shut: 0.45, wag: 0 })); m.look = rex.b.head; p.at(9, () => m.set({ shut: 1 })); pose(m, (R, d, t) => { const k = smooth(8.5, 11, t); R("head", 0.35 * k, 0, 0.12 * k); });
    let k = 0; p.tick((t) => { if (t > 8 + k * 2.2) { k++; p.hearts(k % 2 ? rex.headPos() : u.top(), "z", 1); } });
    return p.cam([0.9, 1.9, 6.6, 0.4, 1.0, 0.3], [0.4, 2.2, 7.6, 0.35, 1.25, 0], 12, 36);
  },

  // ------------------------------------------------------------------ 20
  lights() {
    const p = new Page("night").meadow({ seed: 6, clear: 13, flowers: 24 }), dim = dimmer(p);
    p.shadowBox(12, 0, -0.5); moonlight(p, 0, 15); p.stars(260, [-34, 34, 5, 24, -44]); lamp(p, 0, 3.4, 8.5, 12);
    // every home has a light by the door; it goes out when it is touched, or by itself, one after another
    const list = [["tipi", -7.0, -1.4, "flagBlue", 0.5], ["stella", -3.1, -3.6, "flagPurple", 0.15], ["anki", 3.1, -3.6, "flagYellow", -0.15], ["pteri", 7.0, -1.4, null, -0.5]], all = [];
    const light = (x, y, z, d, r = 2.6) => { const glow = p.puff(x, y, z, r, "#ffc86a", 0.75, true), core = p.puff(x, y, z + 0.05, r * 0.28, "#fff3c0", 1, true), l = d.name === "bruuno" ? { intensity: 0 } : lamp(p, x, y + 0.2, z + 0.7, 9), it = { on: 1, want: 1, d }; p.tick((t, dt) => { it.on += (it.want - it.on) * min(1, dt * 3.4); glow.material.opacity = 0.7 * it.on * (1 + 0.05 * sin(t * 3 + x)); core.material.opacity = it.on; l.intensity = 9 * it.on; }); const off = (loud) => { if (it.want) { it.want = 0; if (loud) { sound.tick(); sound.lull(all.filter((i) => !i.want).length - 1); } p.at(p.t + 0.5, () => { d.set({ peepL: 0, peepR: 0 }); p.hearts(d.headPos(), "z", 2); }); } }; it.off = off; p.spot(p.scene, x, y, z, 0.7, () => { if (it.want) off(true); else { it.want = 1; sound.tick(); } }); all.push(it); return it; };
    for (const [n, x, z, flag, turn] of list) {
      home(p, x, z - 1.7, 0.92, flag, turn); p.prop("nest", x + turn * 0.8, 0, z + 0.8, n === "pteri" ? 0.95 : 1.25, x);
      const d = p.dino(n, { x: x + turn * 0.6, y: n === "pteri" ? 0.26 : 0.15, z: z + 0.75, turn: turn * 0.8, size: 0.95 }).snap({ ...LIES, peepL: 0.5, peepR: 0.5 }); light(x + turn * 0.6, 1.35, z - 0.35, d);
      const u = uni(p, { who: n, s: 0.55, glow: 0.2 }), v = V(0, 0, 0), [dy, dz] = PERCH[n]; p.tick(() => { d.headPos(v); u.g.position.set(v.x, v.y + dy, v.z + dz); u.g.visible = d.now.peepL < 0.2; });
    }
    const br = p.dino("bruuno", { z: -7.6, turn: -PI / 2 + 0.35, size: 1.35 }).snap({ ...LIES, peepL: 0.5, peepR: 0.5 }), bh = br.headPos(); br.update(0, 1); br.headPos(bh); br.group.position.x = 0.35 - bh.x; light(-0.75, 2.2, -6.4, br, 2.6);
    // in front Rex sleeps already
    p.prop("nest", 0, 0, 3.0, 1.2); p.dino("rex", { x: -0.1, y: 0.28, z: 2.9, turn: 0.45, size: 0.9 }).snap({ sleep: 1 }); breathe(p, p.prop("quilt", -0.31, 0.26, 2.52, 0.88, 0.45)); uni(p, { s: 0.68, x: 0.95, y: 0.36, z: 3.6, turn: -0.1 });
    p.tick((t) => { const k = all.reduce((s, i) => s + i.on, 0) / all.length; dim(lerp(0.34, 0.8, k)); });
    [3.4, 5.4, 7.4, 9.4, 11.4].forEach((t, i) => p.at(t, () => all[i].off()));
    retap(p, p.dinos, (d) => { sound.lull(floor(p.t)); p.hearts(d.headPos(), "z", 1); });
    return p.cam([0, 2.8, 11.0, 0, 1.5, 0], [0, 3.6, 14.2, 0, 2.0, 0], 10, 38);
  },

  // ------------------------------------------------------------------ 21
  you() {
    const p = new Page("night").meadow({ seed: 44, clear: 12, volcano: null, flowers: 16 }), dim = dimmer(p); dim(0.42); moonlight(p, 9, 13); p.stars(260, [-34, 34, 3, 24, -44]); p.shadowBox(6, 0, 2); lamp(p, 0.8, 2.0, 6.2, 20).color.set("#fff0d8");
    // the reader's own: it comes out of the dark up to the glass, and goes where the finger is
    const u = uni(p, { who: "you", s: 1.1, x: -5, z: -4, glow: 0.5, own: 0.3 }), plane = new THREE.Plane(V(0, 0, 1), -3.4), hit = V(0, 0, 0); let x = -5, z = -4;
    p.tick((t, dt) => {
      const go = t > 1.2 && ((t - 1.2) % 2.8 < 1.8 || z > 2.5), ray = z > 2.6 && p.finger?.(3), want = ray && ray.intersectPlane(plane, hit) ? clamp(hit.x, -1.7, 1.7) : 0;
      const dx = want - x, dz = 3.4 - z, L = Math.hypot(dx, dz), step = min(L, dt * (z < 2.6 ? 1.35 : 1.0)) * (go ? 1 : 0); if (L > 0.03) { x += (dx / L) * step; z += (dz / L) * step; }
      u.walk += ((go && L > 0.06 ? 1 : 0) - u.walk) * min(1, dt * 8); u.g.position.set(x, 0, z); u.g.rotation.y = lerp(u.g.rotation.y, clamp(dx * 0.8, -0.8, 0.8) * u.walk, min(1, dt * 4));
    });
    u.touch = () => { sound.lull(floor(p.t)); p.hearts(u.top(), p.t % 2 > 1 ? "z" : "❤️", 1); };
    return p.cam([0, 1.5, 9.4, 0, 1.1, 0], [0, 1.2, 8.0, 0, 0.95, 0], 12, 34);
  },

  // ------------------------------------------------------------------ 22
  end() {
    const p = new Page("night"), dim = dimmer(p); dim(0.8); p.shadowBox(9); moonlight(p, 10, 9); p.stars(320, [-40, 40, -14, 26, -46]); lamp(p, 0, 3, 8, 14); lamp(p, -3, -1, 6, 6).color.set("#a9b4ff");
    // what they dream: everybody flies on a cloud, with their own sleep
    const list = [["rex", 0, 1.0, 1.2, 1.05, 0.3], ["tipi", -4.1, 2.5, -1.4, 0.9, 0.5], ["stella", 4.0, 2.7, -1.6, 0.9, -0.45], ["anki", -3.6, 0.0, 0.2, 0.85, 0.45], ["pteri", 3.7, 0.2, 0.3, 0.95, -0.4], ["mama", -1.75, 2.75, -4.2, 0.95, 0.25]];
    list.forEach(([n, x, y, z, s, turn], i) => {
      const g = p.add(new THREE.Group()), c = p.prop("cloud", 0, -0.35, 0, 1.0), d = p.dino(n, { turn, size: s }).snap({ sleep: 1 }); g.add(c, d.group); c.scale.set(1.35, 1.0, 1.15); c.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color("#7f88d8"); o.material.emissiveIntensity = 0.3; p.trash.push(o.material); } }); d.group.position.set(-0.05, 0.1, 0);
      p.tick((t) => { g.position.set(x + sin(t * 0.35 + i) * 0.18, y + sin(t * 0.7 + i * 1.3) * 0.13, z); g.rotation.z = sin(t * 0.5 + i) * 0.035; });
      if (n !== "mama") { const u = uni(p, { who: n, s: n === "rex" ? 0.72 : 0.55, glow: 0.22 }), v = V(0, 0, 0); p.tick(() => { d.headPos(v); if (n === "rex") u.g.position.set(v.x + 0.85, g.position.y + 0.2, v.z + 0.1); else u.g.position.set(v.x, v.y + PERCH[n][0] * 0.92, v.z + PERCH[n][1]); }); }
    });
    retap(p, p.dinos, (d) => { sound.lull(floor(p.t)); p.hearts(d.headPos(), "z", 1); }); snore(p, p.dinos, 1.6);
    p.lift = -0.1;
    return p.cam([0, 1.6, 10.4, 0, 1.5, 0], [0, 1.9, 12.4, 0, 1.75, 0], 10, 36);
  },
};
