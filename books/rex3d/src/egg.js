// Rex ja suur muna: Rex finds an egg, looks for its mother, and out comes Piu. Same cast and stage as the other Rex books,
// plus Para (the mother) and Piu (the baby).
import * as THREE from "three";
import { Page, rand, hills } from "./stage.js";
import { smooth, lerp, clamp } from "./dino.js";
import { sound } from "./sound.js";
import { V, walk, cheerAll, shine, between, home, snore } from "./common.js";

const { sin, cos, PI, max, floor, hypot, atan2 } = Math;
const H = 0.46, BIG = 1.25, BABY = 0.42; // the egg's middle (model), the egg's and the baby's size

/** the egg, standing on (x, y, z). roll = turned on its side by so much (it stays on the ground), lean, crack(n) = n cracks, jolt() */
function bigEgg(p, x, y, z, s = BIG, turn = 0) {
  const g = p.add(new THREE.Group()), spin = new THREE.Group();
  g.add(spin);
  g.position.set(x, y, z); g.rotation.y = turn;
  const [whole, ...cracks] = ["bigEgg", "crackA", "crackB", "crackC"].map((n) => { const o = p.prop(n, 0, -H * s, 0, s); spin.add(o); return o; });
  const st = { g, spin, whole, cracks, s, roll: 0, lean: 0, hit: -9, n: 0, home: g.position };
  st.crack = (n) => { st.n = n; cracks.forEach((c, i) => (c.visible = i < n)); };
  st.crack(0);
  st.jolt = () => { st.hit = p.t; return st; };
  st.top = () => g.localToWorld(V(0, 1.0 * s, 0));
  p.tick((t) => {
    const u = t - st.hit;
    g.rotation.z = st.lean + (u < 0.8 ? sin(u * 30) * 0.1 * (1 - u / 0.8) : 0);
    spin.rotation.z = st.roll; spin.position.y = hypot(0.33 * sin(st.roll), 0.45 * cos(st.roll)) * s + 0.01 * s;
  });
  p.tap(g, () => { st.jolt(); (st.touch ?? (() => { sound.tick(); p.hearts(st.top(), "?", 1); }))(); });
  return st;
}

/** Rex holds the egg in front of him with both hands */
function carry(p, rex, egg, on = () => 1) {
  const a = V(0, 0, 0), from = egg.g.position.clone(), old = rex.extra;
  p.tick((t) => { const k = on(t); between(rex, a, -0.62 * egg.s, 0.36); egg.g.position.lerpVectors(from, a, k); egg.lean = sin(t * 2.2) * 0.04 * k; });
  rex.extra = (R, d, t) => { old?.(R, d, t); const k = on(t); R("armL", -0.45 * k, 0, 0.22 * k); R("armR", -0.45 * k, 0, -0.22 * k); };
}

/** the two halves of the shell */
function halves(p, x, y, z, s = BIG) { return [p.prop("bigEggLow", x, y, z, s), p.prop("bigEggTop", x, y, z, s)]; }

/** a tap on the baby makes it jump and peep */
function piu(p, opts) {
  const b = p.dino("piu", { size: BABY, ...opts }).snap({ wag: 1 });
  p.taps.pop();
  p.tap(b.group, () => { b.hop(0.9); sound.peep(); p.hearts(b.headPos(), "❤️", 2); });
  return b;
}
function para(p, opts) {
  const m = p.dino("para", { size: 1.3, ...opts }).snap({ wag: 0.6 });
  p.taps.pop();
  p.tap(m.group, () => { m.set({ open: 0.6 }); sound.toot(); p.hearts(m.headPos().add(V(0, 0.9, 0)), "♪", 2); p.at(p.t + 0.9, () => m.set({ open: 0 })); });
  return m;
}
const flyer = (p, f, opts = {}) => { const d = p.dino("pteri", { size: 1.1, ...opts }).snap({ fly: 1 }); p.tick((t) => d.group.position.set(...f(t))); return d; };

export const egg = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("morning").meadow({ seed: 6 });
    p.shadowBox(9);
    p.prop("palm", -7.0, 0, -4.2, 1.35, 2.6); p.prop("palm", 7.0, 0, -4.2, 1.4, 0.4);
    p.prop("nest", 1.15, 0, 1.5, 1.05);
    const e = bigEgg(p, 1.15, 0.12, 1.5, 1.95);
    shine(p, e.whole, 0.9, 4.4, "#fff3b0", 0.8);
    const rex = p.dino("rex", { x: -0.95, z: 1.3, turn: 0.35, size: 1.12 }).snap({ wag: 1, open: 0.4, wow: 0.4 });
    p.dino("tipi", { x: -3.3, z: 0.2, turn: 0.55 }).look = e.g; p.dino("stella", { x: 3.5, z: 0.2, turn: -0.6 }).look = e.g; p.dino("anki", { x: 5.6, z: 0.6, turn: -0.8 }).look = e.g;
    flyer(p, (t) => [-4.2 + sin(t * 0.7) * 0.6, 2.7 + sin(t * 1.1) * 0.2, -0.9], { turn: 0.6 }).look = e.g;
    e.touch = () => { sound.peep(); p.hearts(e.top(), "❤️", 3); };
    let k = 0;
    p.tick((t) => { if (t > 2 + k * 3.4) { k++; e.jolt(); if (k === 1) { rex.hop(0.6); } } });
    p.lift = -0.1;
    return p.cam([1.2, 2.1, 12.6, 0.3, 1.9, 0], [0.4, 1.9, 10, 0.3, 1.8, 0], 8, 35);
  },

  // ------------------------------------------------------------------ 1
  find() {
    const p = new Page("morning").meadow({ seed: 8 });
    const rex = p.dino("rex", {}).snap({ wag: 1 });
    walk(p, rex, [-7, 0.2], [-0.75, 0.9], 0, 3.4, 0.75);
    const e = bigEgg(p, 0.85, -0.04, 1.35, BIG, 0.3);
    for (const [x, z, s] of [[0.2, 0.5, 1.2], [1.6, 0.6, 1.3], [1.75, 1.7, 0.95], [0.75, 0.3, 1.4]]) p.prop("fern", x, 0, z, s, x * 3);
    const trip = (t) => smooth(3.15, 3.4, t) * (1 - smooth(3.6, 4.1, t));
    rex.extra = (R, d, t) => { const k = trip(t); d.body.rotation.x += 0.5 * k; R("armL", -1.6 * k, 0, 0.8 * k); R("armR", -1.6 * k, 0, -0.8 * k); };
    p.at(3.3, () => { rex.set({ wow: 1, open: 0.8 }); e.jolt(); p.confetti(V(0.4, 0.4, 1.4), 8, 1.6); }).at(4.6, () => { rex.set({ open: 0.3, down: 0.6 }); rex.look = e.g; }).at(6.4, () => { rex.set({ talk: 0.6, down: 0.3 }); e.jolt(); }).at(9, () => rex.set({ talk: 0, wow: 0.3 }));
    shine(p, e.whole, 0.6, 2.6, "#fff3b0", 0.7);
    return p.cam([-2.2, 2.0, 10, -1.2, 1.2, 0], [0.4, 1.9, 7.0, 0.15, 1.1, 0.4], 6, 35);
  },

  // ------------------------------------------------------------------ 2
  knock() {
    const p = new Page("morning").meadow({ seed: 8 });
    for (const [x, z, s] of [[1.75, 0.3, 1.3], [2.4, 1.2, 1.1], [-3, -0.6, 1.3]]) p.prop("fern", x, 0, z, s, x * 3);
    const e = bigEgg(p, 0.75, 0, 1.15, 1.45, 0.3);
    const rex = p.dino("rex", { x: -0.85, z: 0.75, turn: 0.95 }).snap({ wag: 0.6 });
    rex.look = V(0.4, 0.4, 6);
    const ear = (t) => smooth(1.2, 2.2, t) * (1 - 0.75 * smooth(4.8, 5.4, t));
    rex.extra = (R, d, t) => { const k = ear(t); R("spine", 0.34 * k); R("head", 0.1 * k, 0, -0.42 * k); R("armL", -0.5 * k, 0, 0.2 * k); R("armR", -0.5 * k, 0, -0.2 * k); };
    // knock-knock from the inside
    let k = 0;
    const knock = () => { e.jolt(); const m = e.top(); p.hearts(m.add(V(0.35, -0.5, 0.4)), "!", 1); };
    p.tick((t) => { if (t > 4.2 + k * 3.2) { k++; knock(); rex.set({ wow: 1, open: 0.6 }); p.at(t + 1.3, () => rex.set({ wow: 0.2, open: 0.2 })); if (k === 1) rex.hop(0.35); } });
    e.touch = () => { sound.tick(); knock(); rex.set({ wow: 1 }); };
    return p.cam([-1.1, 1.9, 7.6, -0.1, 1.15, 0], [0.3, 1.75, 5.5, 0.05, 1.1, 0.5], 6, 34);
  },

  // ------------------------------------------------------------------ 3
  leaves() {
    const p = new Page("day").meadow({ seed: 11 });
    p.prop("nest", 0.6, 0, 1.2, 0.78);
    const e = bigEgg(p, 0.6, 0.12, 1.2, 1.3, 0.3), rex = p.dino("rex", { x: -1.25, z: 0.55, turn: 0.85 }).snap({ wag: 1, down: 0.4 });
    rex.look = e.g;
    const r = rand(4);
    for (let i = 0; i < 10; i++) { // the leaves fly round the egg by themselves, or when they are tapped
      const from = V(2.7 + r() * 0.8, 0.04 + i * 0.05, 0.9 + r() * 0.7), a = i * 2.4, to = V(0.6 + cos(a) * 0.58, 0.36 + (i % 3) * 0.06, 1.2 + sin(a) * 0.5), o = p.prop("leaf", 0, 0, 0, 0.46, a), st = { t0: null };
      p.tick((t) => { if (st.t0 === null) { if (t > 1.4 + i * 0.75) st.t0 = t; o.position.copy(from); return; } const k = clamp((t - st.t0) / 0.9); o.position.lerpVectors(from, to, k); o.position.y += sin(k * PI) * 0.8; o.rotation.set(sin(k * PI) * 1.5, -a + k * 3 * (1 - k), 0.45 * k); });
      p.tap(o, () => { if (st.t0 === null) { st.t0 = p.t; sound.hop(); } });
    }
    rex.extra = (R, d, t) => { const w = t < 9.6 ? 1 : 0; R("armL", -(0.6 + 0.45 * sin(t * 5)) * w); R("armR", -(0.6 - 0.45 * sin(t * 5)) * w); };
    p.at(10, () => { rex.set({ down: 0, talk: 0.7 }); p.hearts(e.top(), "❤️", 4); e.jolt(); }).at(13, () => rex.set({ talk: 0, wave: 0 }));
    e.touch = () => { sound.chime(); p.hearts(e.top(), "❤️", 2); };
    return p.cam([-0.6, 2.4, 8.6, 0.3, 1.1, 0], [0.7, 2.1, 6.6, 0.3, 1.05, 0.4], 7, 35);
  },

  // ------------------------------------------------------------------ 4
  tipi() {
    const p = new Page("day").meadow({ seed: 21 });
    home(p, 3.7, -2.6, 1.15, "flagBlue", -0.35);
    const rex = p.dino("rex", {}).snap({ wag: 0.8 });
    walk(p, rex, [-6, 0.4], [-1.9, 1.0], 0, 2.6, 0.75);
    const e = bigEgg(p, -6, 0, 0.4, 1.0); carry(p, rex, e);
    const tipi = p.dino("tipi", { x: 0.75, z: 0.2, turn: -0.35 }).snap({ wag: 1 }); tipi.look = e.g;
    p.prop("nest", 2.9, 0, 1.5, 0.75);
    const blue = [[2.6, 1.4], [3.15, 1.35], [2.9, 1.85]].map(([x, z], i) => { const o = p.prop("eggBlue", x, 0.14, z, 0.62, i * 2); let hit = -9; o.rotation.z = (1 - i) * 0.12; p.tick((t) => { const u = clamp((t - hit) / 0.5); o.position.y = 0.14 + sin(u * PI) * 0.4; }); p.tap(o, () => { hit = p.t; sound.hop(); }); return () => { hit = p.t; }; });
    p.at(2.8, () => { rex.set({ talk: 0.7 }); rex.look = tipi.b.head; }).at(5.4, () => { rex.set({ talk: 0 }); tipi.set({ talk: 0.6 }); tipi.look = null; })
      .at(8, () => { tipi.set({ talk: 0 }); tipi.look = V(2.9, 0.2, 1.6); rex.look = V(2.9, 0.2, 1.6); blue.forEach((f, i) => p.at(p.t + i * 0.25, f)); }).at(11, () => { tipi.look = rex.b.head; });
    // "no": the head goes from side to side
    tipi.extra = (R, d, t) => { const k = smooth(5.4, 5.7, t) * (1 - smooth(7.2, 7.6, t)); R("head", 0, sin(t * 7) * 0.4 * k); };
    return p.cam([-2.4, 2.1, 9.8, -1.2, 1.3, 0], [0.7, 2.1, 8.6, 0.55, 1.2, 0], 6, 35);
  },

  // ------------------------------------------------------------------ 5
  others() {
    const p = new Page("day").meadow({ seed: 5 });
    p.shadowBox(9);
    const rex = p.dino("rex", { x: 0, z: 0.9 }).snap({ wag: 0.6 }), e = bigEgg(p, 0, 0, 1.6, 1.0); carry(p, rex, e);
    const st = p.dino("stella", { x: -2.9, z: -0.2, turn: 0.55 }).snap({ wag: 1 }), an = p.dino("anki", { x: 3.0, z: 0, turn: -0.55 }).snap({ wag: 1 });
    const clutch = (name, x, z, s, list) => { p.prop("nest", x, 0, z, 0.72); return list.map(([dx, dz], i) => { const o = p.prop(name, x + dx, 0.12, z + dz, s, i * 2); let hit = -9; p.tick((t) => { const u = clamp((t - hit) / 0.5); o.position.y = 0.12 + sin(u * PI) * 0.4; }); p.tap(o, () => { hit = p.t; sound.hop(); }); return () => (hit = p.t); }); };
    const a = clutch("eggStripe", -3.7, 1.9, 0.66, [[-0.25, 0], [0.3, 0.05]]), b = clutch("eggAnki", 3.8, 1.9, 0.34, [[-0.35, 0], [-0.1, 0.25], [0.18, 0.02], [0.4, 0.2], [0.02, -0.2]]);
    const no = (d, t0, t1) => { d.extra = (R, _, t) => { const k = smooth(t0, t0 + 0.3, t) * (1 - smooth(t1, t1 + 0.4, t)); R("head", 0, sin(t * 7) * 0.35 * k); }; };
    no(st, 1.2, 3); no(an, 5.2, 7);
    rex.look = st.b.head;
    p.at(1, () => st.set({ talk: 0.7 })).at(3.2, () => { a.forEach((f, i) => p.at(p.t + i * 0.25, f)); }).at(4.4, () => { st.set({ talk: 0 }); rex.look = an.b.head; }).at(5, () => an.set({ talk: 0.7 })).at(7.2, () => b.forEach((f, i) => p.at(p.t + i * 0.18, f)))
      .at(9, () => { an.set({ talk: 0 }); rex.look = e.g; rex.set({ worry: 0.8 }); p.hearts(rex.headPos().add(V(0, 0.5, 0)), "?", 3); }).at(12, () => rex.set({ worry: 0.3 }));
    return p.cam([-1.6, 2.2, 9.8, -0.8, 1.2, 0], [0.6, 2.3, 9.4, 0.1, 1.15, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 6
  roll() {
    const top = 3.4, rise = (x, z) => top * smooth(2.2, -7.5, x) * smooth(-14, -5, z);
    const p = new Page("day").meadow({ seed: 14, clear: 9, rise, volcano: [12, -38, 12] });
    p.shadowBox(11, -1);
    const e = bigEgg(p, -7, 0, 1.2, 1.25), who = [["rex", 1.9, 0.6], ["tipi", 3.6, 2.0], ["stella", 4.9, 0.3]].map(([n, gap, z]) => ({ d: p.dino(n, {}).snap({ walk: 1, open: 0.6, wow: 0.6, wag: 1 }), gap, z }));
    const LOOP = 8.5, X = (u) => -6.4 + 13.6 * clamp(u / 5.6) ** 1.35;
    let fast = -9;
    p.tick((t) => { // it rolls again and again until the page is turned
      const u = max(0, (t % LOOP) - 1.1), x = X(u), slope = (rise(x + 0.1, 1.2) - rise(x - 0.1, 1.2)) / 0.2;
      const jump = Math.abs(sin(u * 5.2)) * 0.22 * smooth(0.3, 1.2, u) + sin(clamp((t - fast) / 0.8) * PI) * 0.9;
      e.g.position.set(x, rise(x, 1.2) + jump, 1.2); e.roll = -(x + 6.4) / 0.5; e.lean = Math.atan(slope) * 0.4;
      for (const { d, gap, z } of who) {
        const v = max(0, u - 0.25 * gap - 0.15), xx = X(v * 0.93) - gap * 0.75, run = v > 0.02 && u < 5.8;
        d.group.position.set(xx, rise(xx, z) - 0.03, z); d.group.rotation.y = PI / 2 - 0.25; d.want.walk = run ? 1 : 0; d.pace = 1.7;
        d.want.wow = run ? 0.6 : 0; d.look = e.g;
      }
    });
    e.touch = () => { fast = p.t; sound.whizz(); };
    const br = p.dino("anki", { x: 9.8, z: 0.6, turn: PI / 2 - 0.5 }); br.look = e.g;
    const pt = flyer(p, (t) => [e.g.position.x - 1.5, rise(e.g.position.x, 0) + 3.2 + sin(t * 1.6) * 0.2, -0.8], { turn: 1.1 }); pt.look = e.g;
    p.at(0.5, () => { e.jolt(); });
    return p.cam([-3.6, 4.6, 12.2, -3.4, 2.7, 0], [1.4, 3.3, 13.4, 1.0, 1.75, 0], 6.4, 37);
  },

  // ------------------------------------------------------------------ 7
  stop() {
    const p = new Page("day").meadow({ seed: 26 });
    p.shadowBox(9);
    const an = p.dino("anki", { x: 2.9, z: 0.9, turn: 1.95 }).snap({ wag: 0 }), e = bigEgg(p, -7, 0, 1.0, 1.25);
    // his tail is a gate: it swings over, the egg rolls into it and stays
    const X = 0.3, T = 3.0;
    p.tick((t) => {
      const k = clamp(t / T), x = lerp(-7.5, X, 1 - (1 - k) ** 1.5), back = t > T ? sin(clamp((t - T) / 1.3) * PI) * 0.45 : 0;
      e.g.position.x = x - back; e.roll = -(e.g.position.x - X) / 0.5 * 1.0;
      e.lean = t > T + 1.3 ? sin((t - T) * 6) * 0.1 * max(0, 1 - (t - T - 1.3)) : 0;
    });
    an.extra = (R, d, t) => { const k = smooth(0.6, 1.6, t), b = t > T ? sin(clamp((t - T) / 0.6) * PI) * 0.2 : 0; R("tail1", 0.12 * k, (0.2 - b) * k); R("tail2", 0, (0.15 - b) * k); };
    an.look = V(0, 0.6, 4);
    const rex = p.dino("rex", {}).snap({ wag: 1 }); walk(p, rex, [-9.6, 0.2], [-1.9, 0.1], 0.6, 4.4, 0.8); rex.pace = 1.5; rex.look = e.g;
    const tipi = p.dino("tipi", {}).snap({ wag: 1 }); walk(p, tipi, [-11.5, 1.6], [-3.5, 1.7], 0.8, 5.0, 1.0); tipi.pace = 1.5; tipi.look = e.g;
    const st = p.dino("stella", {}); walk(p, st, [-10, -2.2], [-0.9, -2.0], 0.8, 5.2, 0.5); st.pace = 1.5; st.look = e.g;
    e.touch = () => { sound.chime(); p.hearts(e.top(), "❤️", 3); };
    p.at(T, () => { p.confetti(V(X + 0.5, 0.6, 1.2), 14, 2.4); an.hop(0.3); e.jolt(); }).at(5.4, () => { cheerAll(p); p.hearts(an.headPos(), "❤️", 5); p.confetti(V(0, 1.8, 1), 40, 4); }).at(8.2, () => { cheerAll(p, 0); rex.set({ down: 0.6 }); });
    return p.cam([-2.0, 2.0, 9.6, -1.4, 1.1, 0], [0.4, 1.9, 8.4, 0.2, 1.1, 0], 4.5, 36);
  },

  // ------------------------------------------------------------------ 8
  lookout() {
    const p = new Page("gold").meadow({ seed: 14, clear: 11, volcano: [-15, -38, 12] });
    p.shadowBox(11);
    const br = p.dino("bruuno", { x: 2.4, z: -2.0, turn: -0.35, size: 1.25 }).snap({ wag: 1 }), far = V(-14, 6, 6);
    br.look = far;
    p.tick((t) => { const a = sin(t * 0.55); far.set(a * 16, 5.2, 9 - Math.abs(a) * 5); });
    br.extra = (R, d, t) => { const k = sin(t * 0.55) * 0.12; for (const n of ["neck1", "neck2", "neck3"]) R(n, -0.05, k); };
    for (const [x, z, s] of [[-6.2, -3.8, 1.7], [-8.2, -2.8, 1.5], [7.8, -4.0, 1.8], [9.4, -2.6, 1.5]]) p.prop("tree", x, 0, z, s, x);
    p.prop("nest", -1.7, 0, 1.7, 0.78);
    const e = bigEgg(p, -1.7, 0.12, 1.7, 1.2, 0.4), rex = p.dino("rex", { x: -3.3, z: 1.0, turn: 0.7 }); rex.look = br.b.head;
    p.dino("tipi", { x: 5.0, z: 1.3, turn: -0.7 }).look = br.b.head;
    const pt = p.dino("pteri", { size: 1.25 }).snap({ fly: 1 });
    p.tick((t) => { const a = t * 0.5; pt.group.position.set(-0.6 + sin(a) * 5.2, 3.9 + sin(a * 2) * 0.4, 0.4 + cos(a) * 1.4); pt.group.rotation.y = lerp(pt.group.rotation.y, cos(a) > 0 ? 1.1 : -1.1, 0.05); });
    p.at(7.5, () => { br.set({ down: 0.75, sad: 0.4 }); br.look = rex.b.head; }).at(8.6, () => { br.set({ talk: 0.5 }); rex.set({ sad: 0.6, worry: 0.8 }); e.jolt(); }).at(11.4, () => br.set({ talk: 0 }));
    return p.cam([-0.8, 2.6, 12.8, -0.3, 2.5, 0], [0.3, 3.4, 15.2, 0.3, 3.0, 0], 6, 37);
  },

  // ------------------------------------------------------------------ 9
  warm() {
    const p = new Page("sunset").meadow({ seed: 17 });
    p.shadowBox(8);
    p.puff(9, 5, -44, 10, "#fff0b8", 0.95);
    p.prop("nest", 0, 0, 1.0, 0.95);
    const e = bigEgg(p, 0, 0.14, 1.0, 1.4, 0.3); shine(p, e.whole, 0.6, 3.6, "#ffd28a", 1);
    const rex = p.dino("rex", { x: -0.15, z: -0.35 }).snap({ sing: 1, wag: 0.8 });
    rex.look = V(0, 0.9, 3);
    rex.extra = (R) => { R("armL", -0.7, 0, 0.15); R("armR", -0.7, 0, -0.15); R("spine", 0.12); };
    p.dino("tipi", { x: -2.4, z: 0.9, turn: 1.1 }); p.dino("stella", { x: 2.4, z: 0.7, turn: -1.1 }); p.dino("anki", { x: 3.0, z: 2.6, turn: -1.5 }); p.dino("pteri", { x: -2.5, z: 2.7, turn: 1.4, size: 1.1 });
    p.dinos.slice(1).forEach((d, i) => { d.look = e.g; p.at(7 + i * 1.3, () => d.set({ sleep: i % 2 ? 0.45 : 0.6 })); });
    p.tick((t) => p.dinos.forEach((d, i) => { d.group.rotation.z = sin(t * 1.2 + (i ? 0.3 : 0)) * 0.05; }));
    e.touch = () => { sound.chime(); p.hearts(e.top(), "❤️", 3); };
    let k = 0; p.tick((t) => { if (t > 1.2 + k * 1.3) { k++; p.hearts(rex.headPos().add(V(0.3, 0.3, 0.3)), k % 2 ? "♪" : "♫", 1); } });
    return p.cam([1.4, 2.6, 9.6, 0, 1.2, 0], [0, 2.3, 7.8, 0, 1.15, 0.4], 8, 35);
  },

  // ------------------------------------------------------------------ 10
  crack() {
    const p = new Page("morning").meadow({ seed: 21 });
    p.prop("nest", 0, 0, 1.5, 1.0);
    const e = bigEgg(p, 0, 0.14, 1.5, 1.65);
    const who = [["rex", -2.0, 0.3, 0.75], ["tipi", 2.3, 0.2, -0.75], ["stella", 3.9, -1.0, -0.7], ["anki", -4.1, -0.6, 0.85]].map(([n, x, z, turn]) => { const d = p.dino(n, { x, z, turn }).snap({ wag: 0.4, wow: 0.4 }); d.look = e.g; return d; });
    const hit = () => {
      if (e.n < 3) e.crack(e.n + 1);
      e.jolt(); p.last = p.t;
      for (let i = 0; i < 7; i++) { const m = p.puff(sin(i * 2.1) * 0.3, 1.1, 2.0, 0.09, "#fff4d8", 1); p.bits.push({ m, v: V((Math.random() - 0.5) * 2.4, 1.2 + Math.random() * 1.5, 1), spin: [0, 0], life: 0.9, air: 0.6 }); }
      who.forEach((d) => { d.set({ wow: 1, open: 0.7 }); }); who[0].hop(0.35); p.at(p.t + 0.9, () => who.forEach((d) => d.set({ wow: 0.4, open: 0.2 })));
    };
    e.touch = () => { sound.crack(); hit(); };
    p.last = -0.6;
    p.tick((t) => { if (t - p.last > 3) hit(); if (e.n === 3 && t - p.last > 1) e.lean = sin(t * 9) * 0.03; });
    return p.cam([0.9, 2.0, 7.4, 0, 1.15, 0], [0.15, 1.8, 5.7, 0, 1.1, 0.6], 6, 34);
  },

  // ------------------------------------------------------------------ 11
  hatch() {
    const p = new Page("morning").meadow({ seed: 21 });
    const X = 0, Y = 0.14, Z = 1.5, S = 1.65;
    p.prop("nest", X, 0, Z, 1.0);
    const [low, top] = halves(p, X, Y, Z, S), b = piu(p, { x: X, z: Z, size: 0.5 }).snap({ wow: 0.6, open: 0.3 });
    const who = [["rex", -2.0, 0.3, 0.75], ["tipi", 2.3, 0.2, -0.75], ["stella", 3.9, -1.0, -0.7], ["anki", -4.1, -0.6, 0.85]].map(([n, x, z, turn]) => { const d = p.dino(n, { x, z, turn }).snap({ wag: 0.4, wow: 0.6 }); d.look = low; return d; });
    let born = 1.8; const m = V(0, 0, 0);
    p.tick((t) => {
      const u = t - born, k = smooth(0, 0.35, u), up = smooth(0.9, 1.6, u), r = u < 0 ? sin(t * 32) * 0.05 * smooth(-1.6, -0.2, u) : 0;
      low.rotation.z = r;
      b.group.position.y = Y - 0.7 + 0.5 * k + 0.28 * up; b.group.visible = u > -0.05; // only the head and the hands look out
      b.b.head.updateWorldMatrix(true, false); // the top half is a hat
      m.set(0.0, 0.18, 0.0); b.b.head.localToWorld(m);
      const f = sin(clamp(u / 0.75) * PI) * 1.1 * (u > 0 ? 1 : 0);
      top.position.set(X, lerp(Y, m.y - 0.62, k) + f, lerp(Z, Z - 0.1, k)); top.rotation.set(-0.12 * k, 0, r + sin(clamp(u / 0.75) * PI) * 0.7 + 0.16 * k + sin(t * 2.2) * 0.04 * k);
      if (u > 0) p.dinos.forEach((d) => { if (d !== b) d.look = b.b.head; });
    });
    p.at(born, () => { who.forEach((d) => { d.hop(0.5); d.set({ wow: 1, open: 0.8 }); }); p.confetti(V(X, 1.6, Z), 60, 4.5); }).at(born + 1.6, () => { b.set({ open: 0.8, talk: 0.6 }); p.hearts(b.headPos().add(V(0.5, 0, 0)), "♪", 1); }).at(born + 3, () => { who.forEach((d) => d.set({ wow: 0, cheer: 1, open: 0.4 })); b.set({ talk: 0, cheer: 0.4 }); p.hearts(b.headPos(), "❤️", 5); }).at(born + 6, () => { who.forEach((d) => d.set({ cheer: 0 })); b.set({ cheer: 0 }); });
    for (const o of [low, top]) p.tap(o, () => { sound.peep(); b.set({ cheer: 1 }); p.hearts(b.headPos(), "❤️", 3); p.at(p.t + 1.2, () => b.set({ cheer: 0 })); });
      return p.cam([0.5, 1.9, 6.6, 0, 1.2, 0.3], [-0.15, 1.75, 5.5, 0, 1.25, 0.6], 6, 34);
  },

  // ------------------------------------------------------------------ 12
  mama() {
    const p = new Page("day").meadow({ seed: 11 });
    const [low, top] = halves(p, 2.6, 0, 0.2, 1.3); low.rotation.z = -0.5; top.position.set(3.5, 0.1, 0.9); top.rotation.set(0.4, 1, 2.6); top.position.y = 0.95;
    const b = piu(p, { x: 0.95, z: 1.5, turn: -0.75, size: 0.48 }).snap({ open: 0.2 }), rex = p.dino("rex", { x: -0.95, z: 0.7, turn: 0.7 }).snap({ down: 0.5, wag: 1 });
    b.look = rex.b.head; rex.look = b.b.head;
    p.at(1.2, () => { b.set({ talk: 0.8, open: 0.4 }); p.hearts(b.headPos(), "?", 2); }).at(2.8, () => { b.set({ talk: 0 }); rex.set({ wow: 1, down: 0.1 }); rex.hop(0.35); })
      .at(4.4, () => rex.set({ wow: 0, talk: 0.7, cheer: 0.25 })).at(7, () => { rex.set({ cheer: 0, down: 0.5 }); b.hop(0.8); b.set({ cheer: 1 }); p.hearts(b.headPos(), "❤️", 4); }).at(9, () => { rex.set({ talk: 0 }); b.set({ cheer: 0 }); });
    rex.extra = (R, d, t) => { const no = smooth(4.4, 4.7, t) * (1 - smooth(5.8, 6.2, t)), me = smooth(4.8, 5.2, t) * (1 - smooth(6.4, 6.8, t)); R("head", 0, sin(t * 7) * 0.3 * no); R("armR", -0.9 * me, 0, 0.45 * me); };
    return p.cam([1.2, 1.8, 7.6, 0.1, 1.1, 0], [0.2, 1.6, 5.7, 0.05, 1.05, 0.4], 6, 34);
  },

  // ------------------------------------------------------------------ 13
  copy() {
    const p = new Page("day").meadow({ seed: 26 });
    const rex = p.dino("rex", { x: -1.15, z: 0.8, turn: 0.15 }).snap({ wag: 1, open: 0.3 }), b = piu(p, { x: 1.3, z: 1.2, turn: -0.1, size: 0.5 }).snap({ open: 0.3 });
    b.look = rex.b.head;
    // Rex does it, and the baby does it right after him: jump, turn round, wave, dance
    const ACTS = ["hop", "spin", "wave", "dance"], LATE = 0.9, st = { n: -1, t0: 0.8 - 3.4 };
    const act = (d, what, high) => {
      const t0 = p.t;
      if (what === "hop") { d.hop(high); p.at(t0 + 0.8, () => d.hop(high)); }
      if (what === "spin") { d.spin = t0; }
      if (what === "wave") { d.set({ wave: 1 }); p.at(t0 + 1.9, () => d.set({ wave: 0 })); }
      if (what === "dance") { d.set({ dance: 1, cheer: 0.4 }); p.at(t0 + 2, () => d.set({ dance: 0, cheer: 0 })); }
    };
    const next = () => { st.n = (st.n + 1) % 4; st.t0 = p.t; const w = ACTS[st.n]; act(rex, w, 0.9); p.at(p.t + LATE, () => { act(b, w, 1.5); p.hearts(b.headPos(), "♪", 1); }); };
    p.tick((t) => {
      if (t - st.t0 > 3.4) next();
      for (const [d, home] of [[rex, 0.15], [b, -0.1]]) d.group.rotation.y = home + smooth(0, 1, clamp((t - (d.spin ?? -9)) / 1.1)) * PI * 2;
    });
    p.taps.length = 0;
    for (const d of [rex, b]) p.tap(d.group, () => { if (p.t - st.t0 > 1.6) { next(); } d === b ? sound.peep() : sound.hop(); });
    const t = p.dino("tipi", { x: -4.0, z: -0.8, turn: 0.75 }), s = p.dino("stella", { x: 4.2, z: -0.8, turn: -0.75 }); t.look = s.look = b.group;
    p.at(8, () => { t.set({ dance: 0.6 }); s.set({ dance: 0.6 }); });
    return p.cam([1.0, 1.9, 9.6, 0, 1.3, 0], [0, 1.8, 7.6, 0, 1.25, 0], 7, 35);
  },

  // ------------------------------------------------------------------ 14
  food() {
    const p = new Page("day").meadow({ seed: 17 });
    const rex = p.dino("rex", { x: 1.3, z: 0.6, turn: 1.0 }).snap({ wag: 0.25 }), b = piu(p, { x: -1.9, z: 1.6, turn: 0.2, size: 0.5 });
    const list = [["berryRed", -2.55, 2.5, 1.2], ["berryBlue", -2.05, 2.7, 1.2], ["berryRed", -1.55, 2.6, 1.2], ["carrot", -0.95, 2.4, 0.75]], mouth = V(0, 0, 0), tail = V(0, 0, 0);
    const food = list.map(([n, x, z, s], i) => { const o = p.prop(n, x, 0.02, z, s, i), it = { o, home: V(x, 0.02, z), s, t0: null }; p.tap(o, () => { if (it.t0 === null) { it.t0 = p.t; sound.munch(); } }); return it; });
    const T = 7.6; // off to Rex's tail
    p.tick((t) => {
      const c = t % 15, start = 1.2;
      if (c < 0.05) food.forEach((f) => (f.t0 = null));
      food.forEach((f, i) => { if (f.t0 === null && c > start + i * 1.35) f.t0 = t; });
      b.b.head.localToWorld(mouth.set(0, 0.05, 0.6));
      let chew = 0, open = 0;
      for (const f of food) {
        if (f.t0 === null) { f.o.visible = true; f.o.position.copy(f.home); f.o.scale.setScalar(f.s); continue; }
        const k = clamp((t - f.t0) / 0.5), u = t - f.t0; f.o.position.lerpVectors(f.home, mouth, k); f.o.position.y += sin(k * PI) * 0.3; f.o.scale.setScalar(f.s * (1 - 0.5 * k)); f.o.visible = k < 1;
        if (u < 0.55) open = 1; else if (u < 1.2) chew = 1;
      }
      rex.b.tail3.getWorldPosition(tail);
      const go = smooth(T, T + 1.1, c) * (1 - smooth(13.2, 14.4, c)), bite = c > T + 1.4 && c < T + 3.0;
      b.group.position.set(lerp(-1.9, tail.x - 0.42, go), 0, lerp(1.6, tail.z + 0.52, go)); b.want.walk = go > 0.02 && go < 0.98 ? 1 : 0; b.pace = 1.6;
      b.group.rotation.y = lerp(0.2, atan2(tail.x - b.group.position.x, tail.z - b.group.position.z), smooth(0.1, 0.9, go));
      b.want.open = bite ? 0.5 + 0.5 * sin(t * 12) : open; b.want.chew = chew; b.look = go > 0.5 ? null : V(-1.8, 0.2, 3.4);
      if (c > T + 2 && p.bit !== floor(t / 15)) { p.bit = floor(t / 15); rex.hop(0.6); rex.set({ wow: 1, open: 1 }); p.hearts(rex.headPos(), "!", 3); p.at(t + 1.3, () => { rex.set({ wow: 0, open: 0.4, cheer: 0.5 }); rex.look = b.group; }); p.at(t + 4, () => { rex.set({ cheer: 0, open: 0 }); rex.look = null; }); }
    });
    return p.cam([-2.2, 1.9, 7.4, -1.1, 0.95, 0.3], [0.2, 2.0, 7.8, -0.1, 1.05, 0], 8, 35);
  },

  // ------------------------------------------------------------------ 15
  call() {
    const p = new Page("sunset").meadow({ seed: 26, clear: 9 });
    p.puff(-11, 6, -44, 11, "#fff0b8", 0.95);
    p.prop("rock", -0.2, -0.1, 1.3, 1.5, 0.6);
    const b = piu(p, { x: -0.2, y: 0.7, z: 1.35, turn: 0.35, size: 0.5 }).snap({ sad: 1, worry: 1, wag: 0 }), rex = p.dino("rex", { x: -2.1, z: 0.6, turn: 0.9 }).snap({ worry: 0.7, wag: 0.1 });
    rex.look = b.b.head; b.look = V(1, 0.2, 6);
    // far away on the hill somebody calls
    const mx = 4.6, mz = -9.2, m = para(p, { x: mx, y: hills(mx, mz) - 0.1, z: mz, turn: -0.45, size: 1.3 });
    for (const [x, z, s] of [[6.6, -8.2, 1.7], [2.6, -10.6, 1.6], [8.6, -9.6, 1.8]]) p.prop("tree", x, hills(x, z) - 0.1, z, s, x);
    const toot = () => { m.set({ open: 1, cheer: 0.3 }); p.at(p.t + 1.1, () => m.set({ open: 0, cheer: 0 })); [0, 0.45, 0.9].forEach((w, i) => p.at(p.t + w, () => { const n = m.headPos().add(V(-0.8 - i * 0.7, 1.2, 1)); p.hearts(n, i % 2 ? "♫" : "♪", 1); const s = p.bits.at(-1); s.float = 1.5; })); };
    p.at(4.4, toot).at(5.0, () => { b.set({ sad: 0, worry: 0, wow: 1 }); b.look = m.b.head; rex.look = m.b.head; rex.set({ wow: 0.8, worry: 0 }); }).at(6.6, () => { b.hop(0.7); b.set({ wow: 0.2, open: 0.8, talk: 0.8, wag: 1 }); p.hearts(b.headPos(), "♪", 2); }).at(8.4, toot).at(8.6, () => b.set({ talk: 0, open: 0.2 })).at(10.2, () => { b.hop(0.9); b.set({ cheer: 1 }); }).at(12.4, toot);
    p.taps = p.taps.filter(([o]) => o !== m.group); p.tap(m.group, () => { sound.toot(); toot(); });
    return p.cam([-0.9, 1.9, 6.8, -0.6, 1.2, 0], [-0.7, 2.3, 8.8, 0.9, 1.75, 0], 6, 35);
  },

  // ------------------------------------------------------------------ 16
  mother() {
    const p = new Page("sunset").meadow({ seed: 26 });
    p.shadowBox(9);
    for (const [x, z, s] of [[5.6, -3.6, 1.8], [7.6, -2.4, 1.7], [4.0, -4.8, 1.5]]) p.prop("tree", x, 0, z, s, x);
    const m = para(p, {}), b = piu(p, { size: 0.48 }).snap({ open: 0.4 }), rex = p.dino("rex", { x: -2.7, z: 0.5, turn: 0.9 }).snap({ wag: 1 });
    walk(p, m, [9, -1.6], [1.55, 0.6], 0.6, 4.0, -0.75); m.pace = 1.2; m.set({ open: 0.5 });
    walk(p, b, [-1.5, 1.6], [0.25, 1.6], 2.0, 3.9, 0.75); b.pace = 1.9;
    b.look = m.b.head; rex.look = m.b.head; m.look = b.group;
    p.at(1.2, () => p.hearts(m.headPos().add(V(-0.4, 0.8, 0)), "♪", 2)).at(4.2, () => { m.set({ down: 0.9, open: 0.2, cheer: 0 }); b.hop(1.4); b.set({ cheer: 1 }); p.hearts(b.headPos(), "❤️", 6); rex.set({ cheer: 1 }); }).at(5.6, () => { b.hop(1.4); p.hearts(m.headPos(), "❤️", 5); }).at(7, () => { b.set({ cheer: 0 }); rex.set({ cheer: 0 }); });
    m.extra = (R, d, t) => { const k = smooth(4, 5, t); R("spine", 0.28 * k); R("armL", -0.7 * k); R("armR", -0.7 * k); };
    return p.cam([1.6, 2.3, 10.6, 1.0, 1.5, 0], [-0.1, 1.9, 7.8, 0.1, 1.35, 0], 5, 36);
  },

  // ------------------------------------------------------------------ 17
  hug() {
    const p = new Page("gold").meadow({ seed: 26 });
    p.shadowBox(9);
    const m = para(p, { x: 0.45, z: -0.1, turn: -0.1 }).snap({ down: 0.5, wag: 1 }), b = piu(p, { x: 0.95, z: 1.3, turn: -0.3, size: 0.48 }).snap({ open: 0.3 }), rex = p.dino("rex", { x: -0.75, z: 1.15, turn: 0.5, size: 0.95 }).snap({ wag: 1, open: 0.3 });
    m.look = rex.b.head;
    m.extra = (R, d, t) => { const k = smooth(4.6, 5.8, t); R("spine", 0.2 * k); R("armL", -0.75 * k, 0, -0.15 * k); R("armR", -0.75 * k, 0, 0.15 * k); };
    rex.extra = (R, d, t) => { const k = smooth(5, 6, t); R("head", 0, 0, -0.16 * k); R("armL", -0.7 * k, 0, 0.35 * k); R("armR", -0.4 * k); };
    p.at(0.8, () => m.set({ talk: 0.6 })).at(4.6, () => m.set({ talk: 0 })).at(6, () => { rex.set({ shut: 1 }); m.set({ shut: 1 }); b.set({ shut: 1 }); p.hearts(rex.headPos(), "❤️", 6); }).at(8.4, () => { p.dinos.forEach((d) => d.set({ shut: 0 })); });
    let k = 0; p.tick((t) => { if (t > 6.5 + k * 1.2) { k++; p.hearts((k % 2 ? b : m).headPos(), "❤️", 2); } });
    const fr = [p.dino("tipi", { x: -3.4, z: 0, turn: 0.75 }), p.dino("anki", { x: 4.0, z: 0.4, turn: -0.8 }), p.dino("stella", { x: 3.2, z: -2.4, turn: -0.5 })];
    fr.forEach((d) => (d.look = rex.b.head)); p.at(6.4, () => fr.forEach((d) => d.set({ cheer: 1 }))).at(9, () => fr.forEach((d) => d.set({ cheer: 0 })));
    // the wind that took the egg: leaves blow by while she tells about it
    for (let i = 0; i < 6; i++) { const o = p.prop("leaf", 0, 0, 0, 0.2, i); p.tick((t) => { const u = (t * 0.32 + i / 6) % 1; o.position.set(-7 + u * 14, 2.4 + sin(u * 9 + i * 2) * 0.7 + (i % 3) * 0.4, -1.4 - (i % 2)); o.rotation.set(t * 2 + i, t * 1.4, 0); o.visible = t < 5.5; }); }
    return p.cam([-1.0, 2.2, 9.0, 0, 1.45, 0], [0.2, 2.1, 7.7, 0.1, 1.55, 0.2], 7, 35);
  },

  // ------------------------------------------------------------------ 18
  night() {
    const p = new Page("dusk").meadow({ seed: 21, clear: 12, flowers: 30 });
    p.stars(220); p.shadowBox(10);
    p.puff(12, 14, -42, 7, "#fff4cc", 1); p.puff(12, 14, -43, 15, "#b4a8ff", 0.4, true);
    p.prop("nest", 2.7, 0, -0.5, 1.9);
    p.dino("para", { x: 2.6, y: 0.3, z: -0.9, turn: 0.45, size: 1.25 }).snap({ sleep: 1 });
    p.dino("piu", { x: 1.75, y: 0.42, z: 0.95, turn: 0.4, size: 0.62 }).snap({ sleep: 1 });
    p.prop("nest", -2.3, 0, 1.0, 1.3);
    const rex = p.dino("rex", { x: -2.4, y: 0.3, z: 0.9, turn: 0.4 }).snap({ open: 0.15, wag: 0.3 }), sky = V(3, 6, 6); rex.look = sky;
    const [low, top] = halves(p, -4.1, 0, 2.0, 0.95); top.position.set(-0.85, 0.75, 2.4); top.rotation.set(0.3, 0, 2.7);
    for (const o of [low, top]) p.tap(o, () => { sound.chime(); p.hearts(o.position, "⭐", 2); });
    p.taps = p.taps.filter(([o]) => !p.dinos.some((d) => d.group === o)); p.dinos.forEach((d) => p.tap(d.group, () => p.hearts(d.headPos(), d === rex ? "❤️" : "z", 2)));
    p.at(5.5, () => { rex.look = p.dinos[1].b.head; rex.set({ open: 0.3 }); p.hearts(rex.headPos(), "❤️", 3); }).at(9, () => { rex.set({ sleep: 1, open: 0 }); rex.look = null; });
    snore(p, p.dinos, 1.2);
    return p.cam([-1.2, 2.3, 8.4, -0.6, 1.2, 0], [0.2, 2.9, 10.6, 0.1, 1.7, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 19
  end() {
    const p = new Page("gold").meadow({ seed: 3 });
    p.shadowBox(9);
    p.dino("rex", { x: -0.6, z: 1.4 }).snap({ wave: 1, wag: 1, open: 0.4 });
    const b = piu(p, { x: 0.85, z: 2.2, turn: -0.1, size: 0.5 }).snap({ wave: 1, open: 0.4 });
    para(p, { x: 1.9, z: 0, turn: -0.2 }).snap({ wave: 1, wag: 1 });
    p.dino("tipi", { x: -2.7, z: 0.7, turn: 0.35 }).snap({ wave: 1 }); p.dino("anki", { x: -5.0, z: 0.6, turn: 0.55 }).snap({ wave: 1 }); p.dino("stella", { x: 4.3, z: 0.5, turn: -0.45 }).snap({ wave: 1 });
    p.dino("bruuno", { x: 6.2, z: -4.2, turn: -0.5 }); flyer(p, (t) => [-3.6 + sin(t * 0.7) * 0.7, 3.3 + sin(t * 1.3) * 0.2, -0.8], { turn: 0.4 });
    let k = 0; p.tick((t) => { if (t > 2 + k * 2.6) { k++; b.hop(1.2); } });
    const r = rand(12); // eggs of every kind float up like balloons
    for (let i = 0; i < 9; i++) {
      const o = p.prop(["eggBlue", "eggStripe", "eggAnki", "star"][i % 4], 0, 0, 0, 0.6), x = -9 + r() * 18, z = -4 - r() * 4, w = r() * 9, v = 0.35 + r() * 0.3;
      p.tick((t) => { const y = (t * v + w) % 9; o.position.set(x + sin(t * 0.6 + i) * 0.4, y, z); o.rotation.y = t * 0.8 + i; o.scale.setScalar(max(0.001, 0.8 * smooth(0, 1, y) * smooth(9, 7.5, y))); });
      p.tap(o, () => { sound.chime(); p.confetti(o.position, 14, 2); });
    }
    p.lift = -0.1;
    return p.cam([0, 1.9, 10.8, 0, 1.9, 0], [0, 2.2, 12.4, 0.2, 2.1, 0], 9, 35);
  },
};
