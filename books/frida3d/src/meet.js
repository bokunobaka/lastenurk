// Rex ja Frida: the little T-rex finds a glowing door and falls into Princess Frida's garden. Every page is a function that sets up a 3D scene.
// The worlds, the door and the roars are in meetsets.js.
import * as THREE from "three";
import { smooth, lerp, clamp } from "./princess.js";
import { Dragon } from "./dragon.js";
import { sound } from "./sound.js";
import { V, walk, room, bed, zzz } from "./places.js";
import { hills } from "./stage.js";
import { World, REX, gate, roarer, fridaRoar, gust, waves, muddy, MUD_FRIDA, MUD_REX, splash, fernTail, tailBow, crownOn, REXCROWN, sitter, stick, prop } from "./meetsets.js";

const { sin, cos, PI, max, min, abs, atan2 } = Math;
const FROZEN = -99;
/** Frida; the light model is right for all these pages */
const girl = (p, o = {}) => p.girl("frida", { lo: true, ...o });
/** a thing jumps when it is tapped */
function bouncy(p, o, sfx, more, h = 0.25) {
  let t0 = FROZEN; const y = o.position.y;
  p.tick((t) => { const k = clamp((t - t0) / 0.5); o.position.y = y + 4 * k * (1 - k) * h; });
  p.tap(o, () => { t0 = p.t; sfx(); more?.(); });
}
/** the dragon likes to be tapped */
const purring = (p, D) => p.tap(D.group, () => { D.tickle(); sound.purr(); p.hearts(D.headPos().add(V(0, 0.6, 0.6)), "❤️", 4); });

/** one meadow, two worlds: the garden on the left, the valley on the right, the door between them */
function both(light, o = {}) {
  const p = new World(light);
  p.meadow({ seed: 4, trees: false, castle: [-10.5, 0, -19, 1.0, 0.35], flowers: 70, ...o });
  p.valley({ seed: 9, side: 2.6, volcano: [13.5, -36, 11], night: o.night });
  for (const [n, x, z, s, a] of [["treePink", -5.2, -6.6, 1.35, 1], ["treePink", -2.9, -9, 1.3, 3], ["tree", -8.6, -7.5, 1.4, 2], ["bush", -6.6, -1.6, 1.1, 0], ["tulips", -4.7, 1.9, 1.3, 1], ["tulips", -5.8, 0.4, 1.2, 2], ["palm", 5.6, -4.6, 1.35, 0.4], ["fern", 4.7, 1.6, 1.2, 1], ["fern", 5.7, -0.1, 1.3, 2], ["rock", 6.6, -1.2, 0.9, 0]]) p.prop(n, x, 0, z, s, a);
  return p;
}

export const PAGES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = both("pink");
    p.shadowBox(7);
    const d = gate(p, 0, -0.9, { size: 1.35, open: 1, onTap: (st) => { st.want = st.want ? 0 : 1; } });
    const f = girl(p, { x: -1.35, z: 0.9, turn: 0.35 }).snap({ laugh: 0.7 }).arms("wave", "dress").snap(), r = p.rex({ x: 1.45, z: 0.7, turn: -0.35 }).snap({ wave: 1, wag: 1, open: 0.5 });
    p.at(2.6, () => { f.hop(0.3); r.hop(0.5); p.glitter(d.at(0, 1.2, 0.6), 30, 2, null, 0.24); }).at(5, () => { f.look = r.b.head; r.look = f.b.head; }).at(8, () => { f.look = r.look = null; });
    p.butterflies(2, -2.2, 2.1, -0.4, 2.4);
    p.lift = -0.13;
    return p.cam([1.1, 1.8, 10.6, 0, 1.75, 0], [0, 1.6, 8.6, 0, 1.6, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 1
  door() {
    const p = new World("valley").valley({ seed: 14, clear: 7.4 });
    for (const [n, x, z, s, a] of [["dinoTree", 0.1, -1.9, 1.5, 1], ["dinoTree", 3.5, -2.0, 1.6, 2], ["fern", 0.35, 0.1, 1.1, 0], ["fern", 3.4, 0.2, 1.2, 1], ["dinoBush", -3.4, -2.8, 1.2, 0]]) p.prop(n, x, 0, z, s, a);
    const d = gate(p, 1.85, -0.9, { size: 1.05, turn: -0.12, glow: 1.5 }), r = p.rex().snap({ wag: 1 });
    walk(p, r, [-6.2, 1.2], [-0.55, 0.9], 0, 4.2, { after: 1.05 });
    p.at(2.6, () => { r.look = d.g; }).at(4.3, () => { r.set({ wow: 1, open: 0.7 }); r.hop(0.45); p.glitter(d.at(0, 1.1, 0.5), 30, 1.6, null, 0.22); }).at(6.5, () => r.set({ wow: 0.5, open: 0.1 })).at(8, () => r.set({ talk: 0.5 })).at(10, () => r.set({ talk: 0 }));
    r.look = V(3, 1, 3);
    p.at(4.4, () => { r.look = V(1.85, 1.0, -0.8); });
    return p.cam([-2.0, 1.9, 9.2, -1.2, 1.2, 0], [0.6, 1.65, 7.2, 0.7, 1.1, 0], 6, 34);
  },

  // ------------------------------------------------------------------ 2: nose, head, tummy ... hopp!
  peek() {
    const p = new World("valley").valley({ seed: 14, clear: 7.4 });
    for (const [n, x, z, s, a] of [["dinoTree", -2.4, -1.9, 1.5, 1], ["dinoTree", 2.5, -2.4, 1.6, 2], ["fern", 1.7, 0.1, 1.2, 1], ["fern", -1.6, -0.1, 1.1, 1]]) p.prop(n, x, 0, z, s, a);
    let t0 = 0;
    const d = gate(p, 0, -0.6, { size: 1.05, open: 0.3, onTap: () => { if (p.t - t0 > 9.5) { t0 = p.t; sound.magic(); return false; } } });
    d.want = 1;
    const r = p.rex({ z: 1.0, turn: PI }).snap({ wag: 1 });
    r.extra = (R, me, t) => {
      const u = t - t0, lean = smooth(1.0, 2.2, u), up = smooth(4.8, 6, u);
      R("spine", 0.45 * lean); R("head", -0.3 * lean, 0.25 * sin(u * 2.2) * lean);
      me.body.rotation.x += 0.35 * up; R("tail1", 0.5 * up, sin(u * 9) * 0.3 * lean);
      const kick = up * (1 - smooth(8.4, 8.8, u)); R("legL", 0.7 * kick + sin(u * 13) * 0.5 * kick); R("legR", 0.7 * kick - sin(u * 13) * 0.5 * kick);
      R("armL", 0, 0, 1.0 * up); R("armR", 0, 0, -1.0 * up);
    };
    p.tick((t) => {
      const u = t - t0, k = 0.62 * smooth(0.8, 2.6, u) + 0.25 * smooth(2.8, 4.2, u) + 0.35 * smooth(4.8, 6.0, u) + 1.9 * smooth(8.2, 8.7, u);
      r.at.set(0, 0.45 * smooth(4.8, 6, u) + 0.2 * sin(clamp((u - 8.2) / 0.5) * PI), 1.0 - k);
      r.group.rotation.set(0, PI, 0); r.group.scale.setScalar(REX * (1 - 0.35 * smooth(8.3, 8.75, u)));
      r.group.visible = u < 8.8;
    });
    let burst = false;
    p.tick((t) => { const u = t - t0; if (u < 1) burst = false; if (u > 8.5 && !burst) { burst = true; p.glitter(d.at(0, 1.0, 0.4), 50, 2.6, null, 0.26); d.knock(); } });
    return p.cam([4.2, 1.9, 6.6, 0.1, 1.05, 0], [3.0, 1.7, 5.6, 0, 1.0, 0], 8, 35);
  },

  // ------------------------------------------------------------------ 3: into the flower bed
  land() {
    const p = new World("day").garden({ seed: 8, castle: [5.8, 0, -13.5, 1, -0.2] });
    const d = gate(p, -3.4, -2.2, { size: 1.0, open: 1, to: "valley", turn: 0.45 });
    for (const [n, x, z, s, a] of [["treePink", -5.6, -3.4, 1.4, 1], ["bush", -4.9, -1.4, 0.9, 0], ["tulips", -0.95, -0.35, 1.2, 0], ["tulips", -1.75, 0.15, 1.1, 1], ["tulips", 0.0, 0.0, 1.1, 2], ["tulips", -1.6, 1.35, 0.8, 3], ["tulips", -0.15, 1.3, 0.8, 4]]) p.prop(n, x, 0, z, s, a);
    const r = p.rex(), f = girl(p, { x: 1.75, z: 0.8, turn: -0.35 }).arms(() => [0.16, 0.76, 0.25]).snap();
    const bk = prop("basket"); f.group.add(bk); bk.position.set(0, 0.52, 0.36); bk.scale.setScalar(0.8);
    for (const [n, x, y, z] of [["flowerPink", -0.08, 0.05, 0], ["flowerYellow", 0.08, 0.04, 0.03], ["flowerBlue", 0, 0.06, -0.06], ["flowerPink", 0.02, 0.04, 0.08]]) { const o = prop(n); o.position.set(x, y, z); o.scale.setScalar(0.8); bk.add(o); }
    const A = d.at(0, 0.5, -0.1), B = V(-0.95, 0, 0.7);
    p.tick((t) => {
      const k = clamp((t - 0.7) / 0.95), up = smooth(2.4, 3.1, t);
      r.group.visible = t > 0.7; r.at.lerpVectors(A, B, k); r.at.y += sin(k * PI) * 1.3; r.group.rotation.set(0, lerp(1.0, 0.9, k), 0); r.group.scale.setScalar(REX * lerp(0.6, 1, smooth(0, 0.5, k)));
      r.lay = 1 - up;
    });
    r.extra = (R, me, t) => { const k = r.lay ?? 1, u = t - 1.6; me.body.rotation.x += 1.25 * k; me.body.position.y += 0.33 * k; me.body.position.z -= 0.35 * k; R("head", -0.9 * k); R("legL", 0.4 * k + (u > 0 ? sin(t * 12) * 0.2 * k : 0)); R("legR", 0.4 * k - (u > 0 ? sin(t * 12) * 0.2 * k : 0)); R("armL", -0.8 * k, 0, 0.9 * k); R("armR", -0.8 * k, 0, -0.9 * k); };
    r.set({ open: 0.8, wow: 1 });
    p.at(1.62, () => { p.confetti(V(-0.8, 0.3, 0.9), 40, 3.4); gust(p, V(-0.8, 0.5, 1.0), V(0, 0.7, 0.2), 16, ["#ff9fc8", "#ffd86b", "#ffffff"]); f.hop(0.2); f.set({ wow: 1 }); f.look = r.b.head; d.want = 0.5; });
    const scream = (who) => { if (who !== r) { f.set({ wow: 1 }).arms("cheek"); f.hop(0.42); } if (who !== f) { r.set({ open: 1.6, wow: 1 }); r.hop(0.45); } p.at(p.t + 1.2, () => { r.set({ open: 0.7 }); f.set({ wow: 0.7 }); }); };
    p.at(3.4, () => { r.look = f.b.head; }).at(4.0, () => { p.scene.attach(bk); from.copy(bk.position); drop = p.t; scream(f); }).at(5.3, () => scream(r)).at(7.6, () => scream()).at(10.6, () => scream());
    let drop = 99; const from = V(0, 0, 0); // the basket falls down
    p.tick((t) => { const k = clamp((t - drop) / 0.45); if (k) bk.position.set(lerp(from.x, 2.35, k), lerp(from.y, 0, k * k) + sin(k * PI) * 0.15, lerp(from.z, 1.55, k)); });
    p.taps.length -= 2; // both of them jump instead of twirling
    p.tap(r.group, () => { scream(r); sound.roarSmall(); }); p.tap(f.group, () => { scream(f); sound.squeak(); });
    return p.cam([-1.6, 2.2, 9.0, -0.9, 1.3, 0], [0.5, 1.75, 7.0, 0.35, 1.05, 0], 5, 35);
  },

  // ------------------------------------------------------------------ 4: both hide. Tap a bush: who is there?
  hide() {
    const p = new World("day").garden({ seed: 12, castle: [0, 0, -14, 1] });
    const bushes = [[-2.35, 0.7], [2.45, 0.7]].map(([x, z], i) => { const g = p.add(new THREE.Group()); for (const [dx, dz, s, a] of i ? [[-0.55, 0, 0.92, 0.2], [0.5, 0.05, 0.85, 2]] : [[-0.45, 0, 0.95, 1], [0.5, 0.05, 0.9, 4]]) { const b = prop(i ? "bush" : "bush"); b.position.set(dx, -0.06, dz); b.scale.setScalar(s); b.rotation.y = a; g.add(b); } g.position.set(x, 0, z); return g; });
    const f = girl(p, { x: -2.35, z: -0.35, turn: 0.3 }).snap({ wow: 0.6 }).arms("mouth").snap(), r = p.rex({ x: 2.45, z: -0.55, turn: -0.5 }).snap({ worry: 1, wag: 0 });
    p.taps.length = 0; // here the bushes are what one taps
    // how far each of them looks out: 0 = hidden, 1 = up
    const st = [{ d: f, low: -0.62, hi: 0.12, tapped: FROZEN, k: 0 }, { d: r, low: -0.5, hi: 0.0, tapped: FROZEN, k: 0 }];
    const beat = [[1.2, 2.8], [3.8, 5.4], [7.2, 9.0], [10.2, 11.6]], other = [[2.2, 3.4], [4.8, 6.4], [7.2, 9.0], [11.0, 12.6]];
    p.tick((t, dt) => st.forEach((s, i) => {
      const out = (i ? other : beat).some(([a, b]) => (t % 13) > a && (t % 13) < b) || t - s.tapped < 1.7;
      s.k += ((out ? 1 : 0) - s.k) * min(1, dt * 9);
      s.d.at.y = lerp(s.low, s.hi, s.k); s.d.at.x = bushes[i].position.x + sin(t * 38 + i) * 0.012 * (1 - s.k);
      bushes[i].rotation.z = sin(t * 34 + i * 2) * 0.011 * (1 - s.k); bushes[i].position.y = abs(sin(t * 17 + i)) * 0.012 * (1 - s.k);
      if (!i) { f.set({ sit: 1 - s.k }); f.now.sit = 1 - s.k; f.at.y = lerp(-0.18, 0.02, s.k); }
      s.d.want.wow = s.k > 0.5 ? 1 : 0.2;
    }));
    r.extra = (R, me) => { const k = 1 - st[1].k; R("tail1", 0.75 * k); R("tail2", 0.3 * k); R("spine", 0.35 * k); };
    f.look = r.b.head; r.look = f.b.head;
    const peep = (i) => () => { st[i].tapped = p.t; (i ? sound.roarSmall : sound.giggle)(); p.hearts(V(bushes[i].position.x, 1.6, 0.9), "!", 2); gust(p, V(bushes[i].position.x, 0.9, 0.9), V(0, 0.6, 0.3), 9, ["#7fd06a", "#8fdc7a", "#ff9fc8"]); };
    bushes.forEach((b, i) => p.tap(b, peep(i))); p.tap(f.group, peep(0)); p.tap(r.group, peep(1));
    p.prop("tulips", -4.4, 0, 1.7, 1.2); p.prop("tulips", 4.7, 0, 1.6, 1.2, 1); p.prop("basket", -0.2, 0, 1.1, 0.85); p.prop("flowerPink", 0.25, 0.02, 1.3, 0.9); p.prop("flowerYellow", 0.4, 0.02, 1.05, 0.9);
    p.butterflies(1, 0, 1.7, 0.4, 1.4);
    return p.cam([0.6, 2.0, 9.4, 0, 1.15, 0], [0, 1.75, 7.6, 0, 1.0, 0], 6, 34);
  },

  // ------------------------------------------------------------------ 5: MÖÖRRR! Every tap on Rex is a new roar
  roar() {
    const p = new World("day").garden({ seed: 17, castle: [6.5, 0, -14, 1, -0.3] });
    p.prop("treePink", -4.9, 0, -3.4, 1.4); p.prop("tulips", 3.7, 0, -0.6, 1.2);
    const f = girl(p, { x: 1.35, z: 0.5, turn: -0.95 }).snap({ wow: 0.3 }).arms("hold").snap(), r = p.rex({ x: -1.2, z: 0.4, turn: 0.95 }).snap({ wag: 0.6 });
    p.taps.length -= 1;
    r.look = f.b.head; f.look = r.b.head;
    roarer(p, r, { hit: (dir) => {
      gust(p, r.headPos().add(V(0.5, 0.1, 0.4)), V(1, 0.1, -0.05), 34);
      f.set({ wow: 1 }).arms("out"); if (up < 0) up = p.t; else spin = p.t;
      p.at(p.t + 1.6, () => { f.arms(CROWNLESS); });
    } });
    // her hair and skirt blow back
    const old = f.extra;
    f.extra = (R, me, t) => { old?.(R, me, t); const k = r.roaring(); if (k < 0.01) return; for (const n of me.hairs) R(n, -0.35 * k + sin(t * 23) * 0.07 * k, 0, 0); R("spine", -0.13 * k); R("head", -0.1 * k); for (const i of [3, 4, 5]) R(`skB${i}`, 0.25 * k); };
    // the crown flies off, turns round and round, and is not quite gone yet
    let up = -1, spin = FROZEN;
    const from = V(0, 0, 0), crown = f.crown;
    p.tick((t) => {
      if (up < 0) return;
      if (crown.parent !== p.scene) { p.scene.attach(crown); from.copy(crown.position); crown.userData.s = crown.scale.x; }
      const u = t - up, k = clamp(u / 2.2), b = t - spin;
      crown.position.set(lerp(from.x, HIGH.x, k), lerp(from.y, HIGH.y, smooth(0, 1, k)) + sin(k * PI) * 0.4 - (b < 1.8 ? sin((b / 1.8) * PI) * 1.9 : 0), lerp(from.z, HIGH.z, k));
      crown.rotation.set(sin(u * 5) * 0.35, u * 6, sin(u * 4) * 0.35);
    });
    p.tap(r.group, () => { if (r.roar()) sound.roar(0.55); });
    p.at(1.4, () => r.set({ worry: 0.6 })).at(3.2, () => { r.set({ worry: 0 }); r.roar(); });
    p.at(10, () => { if (p.t - (r.last ?? 0) > 5) r.roar(); });
    return p.cam([-0.6, 1.8, 7.6, -0.3, 1.25, 0], [0.1, 1.7, 6.5, 0.15, 1.3, 0], 5, 34);
  },

  // ------------------------------------------------------------------ 6: where is the crown?
  crown() {
    const p = new World("day").garden({ seed: 17, castle: [6.5, 0, -14, 1, -0.3] });
    p.prop("treePink", -4.9, 0, -3.4, 1.4); const bush = p.prop("bush", -2.35, -0.03, 0.15, 1.0, 1), rock = p.prop("rock", 0.95, -0.03, 0.35, 0.95, 2);
    const f = girl(p, { x: 2.5, z: 0.5, turn: -0.6, crown: false }).snap({ wow: 0.7 }).arms("cheek").snap(), r = p.rex().snap({ wag: 0.5, worry: 0.7 });
    const crown = crownOn(p, r); p.jewels(crown, 2);
    const stops = [[0, -1.0, 0.95, -0.9], [3.2, -1.0, 0.95, -0.9], [4.6, -0.1, 0.95, 0.9], [7.6, -0.1, 0.95, 0.9], [8.6, 0.15, 1.15, 0.1], [99, 0.15, 1.15, 0.1]];
    p.tick((t) => {
      let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
      const [a, x0, z0, r0] = stops[i], [b, x1, z1, r1] = stops[i + 1], k = smooth(a, b, t), go = (x0 !== x1 || z0 !== z1) && k > 0.02 && k < 0.98;
      r.at.set(lerp(x0, x1, k), 0, lerp(z0, z1, k)); r.group.rotation.y = lerp(r0, r1, k); r.want.walk = go ? 1 : 0;
      const seek = (t > 0.5 && t < 2.9) || (t > 4.8 && t < 7.4);
      r.want.down = seek ? 1 : 0; r.bend = lerp(r.bend ?? 0, seek ? 1 : 0, 0.08);
      bush.rotation.z = t < 2.9 ? sin(t * 9) * 0.03 : 0;
    });
    r.extra = (R, me, t) => { const k = r.bend ?? 0; R("spine", 0.42 * k); R("head", 0.1 * k, sin(t * 2.6) * 0.3 * k); };
    f.look = crown;
    p.at(3.4, () => f.set({ wow: 0, laugh: 0.5 }).arms("mouth")).at(5.6, () => { f.set({ laugh: 1 }).arms("mouth", "point"); })
      .at(8.8, () => { r.look = V(0.2, 5, 1.6); r.set({ worry: 0, wow: 1, open: 0.6 }); p.glitter(crown.getWorldPosition(V(0, 0, 0)), 26, 1.3); }).at(10.4, () => { r.look = f.b.head; r.set({ wow: 0.2, open: 0.5, cheer: 1 }); f.hop(0.3); }).at(12.4, () => r.set({ cheer: 0 }));
    let hit = FROZEN;
    p.tick((t) => { const u = clamp((t - hit) / 0.6); crown.position.y = REXCROWN[1] + 4 * u * (1 - u) * 0.35; crown.rotation.y = u * PI * 2; });
    p.tap(crown, () => { hit = p.t; sound.magic(); p.glitter(crown.getWorldPosition(V(0, 0, 0)), 26, 1.4); f.set({ laugh: 1 }); });
    for (const o of [bush, rock]) bouncy(p, o, sound.hop, () => p.hearts(o.position.clone().add(V(0, 0.9, 0.4)), "?", 1), 0.18);
    return p.cam([-1.4, 1.8, 7.6, -0.6, 1.1, 0], [0.45, 1.7, 7.0, 0.4, 1.15, 0], 9, 35);
  },

  // ------------------------------------------------------------------ 7: a roar is a hello. Tap Frida: möörr. Tap Rex: MÖÖRRR
  hello() {
    const p = new World("day").garden({ seed: 23, castle: [0, 0, -14.5, 1.05] });
    p.prop("tulips", -3.9, 0, 0.4, 1.3); p.prop("tulips", 3.9, 0, 0.3, 1.3, 2);
    const f = girl(p, { x: -0.95, z: 0.7, turn: 0.75 }).snap({ laugh: 0.4 }), r = p.rex({ x: 1.15, z: 0.4, turn: -0.75 }).snap({ wag: 1 });
    p.taps.length -= 2;
    f.look = r.b.head; r.look = f.b.head;
    roarer(p, r, { hit: () => { gust(p, r.headPos().add(V(-0.4, 0, 0.4)), V(-0.8, 0.15, 0.25), 12); f.hop(0.25); f.set({ laugh: 1 }); p.at(p.t + 1.4, () => f.set({ laugh: 0.5 })); } });
    const small = () => { if (fridaRoar(p, f)) { p.at(p.t + 0.5, () => { r.hop(0.35); r.set({ wow: 1 }); p.at(p.t + 1, () => r.set({ wow: 0, cheer: 0 })); }); return true; } };
    p.tap(f.group, () => { if (small()) { sound.roarSmall(0.2); p.at(p.t + 1.8, () => r.roar()); } });
    p.tap(r.group, () => { if (r.roar()) { sound.roar(0.55); p.at(p.t + 2.4, small); } });
    p.at(0.8, () => f.set({ talk: 0.8, laugh: 0 })).at(2.6, () => { f.set({ talk: 0, laugh: 0.4 }); r.set({ nodd: 1 }); }).at(4.4, () => r.set({ nodd: 0 })).at(5.0, small).at(8.4, () => r.roar()).at(11.5, small);
    r.want.nodd = r.now.nodd = 0;
    const old = r.extra; r.extra = (R, me, t) => { old(R, me, t); R("head", 0.3 * sin(t * 8) * me.now.nodd); };
    return p.cam([0.8, 1.7, 6.6, 0.1, 1.2, 0], [0, 1.6, 5.3, 0.1, 1.15, 0], 6, 34);
  },

  // ------------------------------------------------------------------ 8: a curtsy each
  curtsy() {
    const p = new World("day").garden({ seed: 29, castle: [-6.8, 0, -14, 1, 0.3] });
    p.prop("treePink", 5.2, 0, -3.2, 1.4); p.prop("tulips", -3.8, 0, -0.2, 1.3); p.prop("tulips", 3.6, 0, 1.6, 1.1, 2);
    const f = girl(p, { x: -1.0, z: 0.8, turn: 0.25 }).snap({ laugh: 0.3 }).arms("dress").snap(), r = sitter(p.rex({ x: 1.05, z: 0.6, turn: -0.3 }).snap({ wag: 0.8 }));
    p.taps.length -= 2;
    let fk = FROZEN, rk = FROZEN, sat = FROZEN;
    const dip = (t, t0) => smooth(0, 0.7, t - t0) * (1 - smooth(1.5, 2.2, t - t0));
    const old = f.extra;
    f.extra = (R, me, t) => { old?.(R, me, t); const k = dip(t, fk); if (k < 0.01) return; me.body.position.y -= 0.13 * k; R("legL", -0.75 * k); R("shinL", 1.35 * k); R("legR", 0.5 * k); R("shinR", 0.75 * k); R("spine", 0.12 * k); R("head", 0.22 * k, 0, 0.1 * k); };
    const o2 = r.extra;
    r.extra = (R, me, t) => { o2(R, me, t); const k = dip(t, rk) * (1 - me.seat); R("legL", -0.6 * k); R("shinL", 0.9 * k); R("legR", 0.35 * k); R("spine", 0.3 * k); R("head", 0.25 * k); R("armL", 0, 0, 1.1 * k); R("armR", 0, 0, -1.1 * k); me.body.rotation.z += sin(t * 11) * 0.1 * k; };
    p.tick((t) => { const u = t - sat; r.seat = smooth(0, 0.22, u) * (1 - smooth(3.2, 3.8, u)); });
    const fr = () => { if (p.t - fk < 2.3) return; fk = p.t; f.arms("dress"); p.at(p.t + 2.2, () => f.arms("dress")); return true; };
    const re = () => { if (p.t - rk < 5.4) return; rk = p.t; p.at(p.t + 1.3, () => { sat = p.t; r.set({ wow: 1, open: 0.8 }); gust(p, V(1.05, 0.45, 0.9), V(0, 0.35, 0.2), 12, ["#7fd06a", "#8fdc7a", "#ffffff"]); f.set({ laugh: 1 }); f.hop(0.2); }); p.at(p.t + 2.9, () => r.set({ wow: 0.1, open: 0.5 })); p.at(p.t + 5, () => { f.set({ laugh: 0.4 }); r.set({ open: 0 }); }); return true; };
    p.tap(f.group, () => { if (fr()) { sound.chime(); p.glitter(f.headPos().add(V(0, 0.4, 0)), 14); p.at(p.t + 2, re); } });
    p.tap(r.group, () => { if (re()) sound.step(); });
    p.at(1.0, () => { r.look = f.b.head; fr(); }).at(3.6, () => { f.look = r.b.head; r.look = null; re(); }).at(10.4, fr).at(12.8, re);
    p.butterflies(2, 0, 2.1, -0.8, 2.6);
    return p.cam([-0.7, 1.75, 7.4, -0.2, 1.15, 0], [0.2, 1.6, 6.0, 0.05, 1.05, 0], 6, 34);
  },

  // ------------------------------------------------------------------ 9: tea, straight from the pot
  tea() {
    const p = new World("pink").garden({ seed: 33, castle: [6.4, 0, -14, 1, -0.3] });
    p.prop("treePink", -4.6, 0, -3.0, 1.5); p.prop("bush", 4.4, 0, -1.6, 1.0);
    const f = girl(p, { x: -0.82, z: 0.05, turn: 0.55 }).snap({ laugh: 0.3 }), r = p.rex({ x: 0.92, z: -0.05, turn: -0.75 }).snap({ wag: 1 });
    p.prop("meetTable", 0.05, 0, 1.0);
    const cup = p.prop("meetCup", 0.36, 0.66, 1.02, 1.05, -0.5), cup2 = p.prop("meetCup", -0.34, 0.66, 1.2, 1.05, 2.6), cakes = p.prop("meetCakes", 0.02, 0.66, 0.92, 0.95);
    bouncy(p, cup2, sound.clink, () => p.hearts(cup2.position, "♪", 1), 0.12);
    // the pot stands on the table, goes up in her hand, and tea runs into his mouth
    const pot = p.prop("meetPot", 0, 0, 0, 0.95), HOME = V(-0.12, 0.66, 1.38), stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, 1, 10, 1, true), new THREE.MeshStandardMaterial({ color: "#c9812e", roughness: 0.15, transparent: true, opacity: 0.9 }));
    p.trash.push(stream.geometry, stream.material); p.add(stream);
    let t0 = 5.2;
    const mouth = V(0, 0, 0), spout = V(0, 0, 0), hand = V(0, 0, 0), up = V(0, 1, 0), dir = V(0, 0, 0), grip = V(0, 0, 0), HAND = [0.3, 1.13, 0.24];
    const lift = (t) => { const u = t - t0; return smooth(0, 1.0, u) * (1 - smooth(4.6, 5.6, u)); }, pour = (t) => { const u = t - t0; return smooth(1.0, 1.6, u) * (1 - smooth(4.0, 4.5, u)); };
    pot.rotation.y = 0;
    p.tick((t) => {
      const k = lift(t), q = pour(t);
      pot.rotation.set(0, lerp(0.5, PI + 0.12, k), 0.62 * q, "YXZ"); // the spout points to Rex
      f.b.handL.getWorldPosition(grip).sub(dir.set(0.2, 0.13, 0).multiplyScalar(pot.scale.x).applyQuaternion(pot.quaternion));
      pot.position.lerpVectors(HOME, grip, k); pot.updateMatrixWorld();
      // her hand goes to the handle and lifts it
      pot.localToWorld(hand.set(0.2, 0.13, 0)); f.group.worldToLocal(hand);
      const near = max(k, smooth(t0 - 0.9, t0 - 0.1, t) * (1 - smooth(t0 + 5.7, t0 + 6.3, t)));
      f.arm.L = near > 0.02 ? [lerp(0.3, lerp(hand.x, HAND[0], k), near), lerp(0.69, lerp(hand.y, HAND[1], k), near), lerp(0.06, lerp(hand.z, HAND[2], k), near)] : "rest"; f.arm.R = k > 0.4 ? "hip" : "rest";
      r.want.open = q > 0.05 ? 1.7 : lift(t) > 0.5 ? 1.2 : 0; r.want.chew = t - t0 > 4.5 && t - t0 < 6 ? 0.8 : 0;
      r.b.head.localToWorld(mouth.set(0, 0.0, 0.62)); pot.localToWorld(spout.set(-0.24, 0.21, 0));
      stream.visible = q > 0.3;
      if (stream.visible) { dir.subVectors(mouth, spout); const L = dir.length(); stream.position.copy(spout).addScaledVector(dir, 0.5); stream.quaternion.setFromUnitVectors(up, dir.normalize().negate()); const w = 0.02 + 0.003 * sin(t * 26); stream.scale.set(w, L, w); }
    });
    // before that he tries with his own short arms
    r.extra = (R, me, t) => { const k = smooth(0.8, 1.4, t) * (1 - smooth(4.2, 4.8, t)), g = smooth(t0 + 0.6, t0 + 1.2, t) * (1 - smooth(t0 + 4.4, t0 + 5, t)); R("spine", 0.3 * k + 0.02 * g); R("armL", (-0.9 + sin(t * 11) * 0.35) * k); R("armR", (-0.9 - sin(t * 11) * 0.35) * k); R("head", 0.1 * k - 0.5 * g, 0.12 * g); };
    r.look = cup;
    p.at(1.6, () => r.set({ worry: 0.8 })).at(4.6, () => { r.set({ worry: 0 }); r.look = f.b.handL; f.look = r.b.head; }).at(10.8, () => { r.hop(0.4); r.set({ cheer: 1 }); f.set({ laugh: 1 }); p.hearts(r.headPos(), "❤️", 4); }).at(12.6, () => { r.set({ cheer: 0 }); r.look = f.b.head; });
    p.tap(pot, () => { if (p.t - t0 > 6.4) { t0 = p.t; sound.splash(); } else { sound.clink(); p.hearts(pot.position.clone().add(V(0, 0.2, 0.2)), "♪", 2); } });
    p.tap(cup, () => { sound.clink(); r.set({ worry: 0.8 }); r.look = cup; r.hop(0.2); p.at(p.t + 1.6, () => r.set({ worry: 0 })); });
    bouncy(p, cakes, sound.munch, () => { r.set({ open: 1.2, chew: 1 }); p.hearts(r.headPos()); }, 0.2);
    return p.cam([-0.5, 1.75, 6.0, 0, 1.05, 0.2], [0.05, 1.7, 4.9, 0.05, 1.08, 0.2], 6, 34);
  },

  // ------------------------------------------------------------------ 10: the big dragon hides behind little Frida
  dragon() {
    const p = new World("day").garden({ seed: 38, clear: 11, castle: [9.5, 0, -17, 1, -0.4] });
    p.shadowBox(8.5, -0.6, 0);
    const D = new Dragon(p, { x: -5.9, z: -1.2, turn: PI / 2 - 0.12, size: 0.86 }).snap({ down: 0.9, flap: 0.05, wag: 0 });
    const f = girl(p, { x: -0.25, z: 0.65, turn: 0.35 }).snap({ laugh: 0.6 }).arms("rest", "hip").snap(), r = p.rex({ x: 3.0, z: 0.6, turn: -0.8 }).snap({ wag: 0.6, wow: 0.7 });
    D.look = r.b.head; r.look = D.b.head;
    let peek = FROZEN;
    p.tick((t) => { const shy = 1 - smooth(9, 10.5, t); D.group.position.x = -5.9 + sin(t * 33) * 0.018 * shy; const k = max(t % 5 > 3 && t % 5 < 4.4 ? 1 : 0, t - peek < 1.5 ? 1 : 0); D.want.down = 0.93 - 0.1 * k; });
    p.tap(D.group, () => { peek = p.t; D.tickle(); sound.purr(); p.hearts(D.headPos().add(V(0, 0.8, 0.8)), "?", 2); });
    p.at(1.2, () => { f.look = D.b.head; f.set({ wow: 0.6, laugh: 0 }); }).at(3.2, () => { f.look = null; f.set({ laugh: 1, wow: 0 }).arms("rest", "mouth"); }).at(4.6, () => { r.set({ wave: 1, wow: 0.2, open: 0.5 }); f.arms("point", "hip"); f.look = r.b.head; }).at(8, () => { r.set({ wave: 0 }); r.hop(0.4); f.arms("rest", "hip"); f.look = D.b.head; });
    p.butterflies(2, 1.6, 2.3, -1.2, 2.4);
    return p.cam([1.8, 2.1, 9.4, 0.6, 1.5, 0], [-0.6, 2.6, 10.6, -0.85, 1.6, 0], 5.5, 35);
  },

  // ------------------------------------------------------------------ 11: over the castle. Tap the dragon: once round
  fly() {
    const p = new World("day");
    const g = p.meadow({ seed: 44, clear: 5, castle: [2.5, 0, -11, 0.85, 0.2], clouds: 6, flowers: 40 });
    p.scene.fog.far = 95;
    const D = new Dragon(p, { x: 0, y: 6.2, z: 0, turn: PI / 2 - 0.45, size: 0.72 }).snap({ flap: 1, laugh: 0.6, wag: 1 });
    const f = girl(p).snap({ sit: 1, laugh: 1 }).arms("up").snap(), r = sitter(p.rex().snap({ cheer: 1, wag: 1, open: 0.7 }));
    p.taps.length -= 2;
    r.seat = 1;
    let turn0 = FROZEN;
    p.tick((t) => {
      const u = clamp((t - turn0) / 1.8), k = smooth(0, 1, u);
      D.group.position.set(sin(t * 0.45) * 0.7, 6.1 + sin(t * 0.9) * 0.28 + sin(k * PI) * 0.7, cos(t * 0.4) * 0.3);
      D.group.rotation.set(sin(t * 0.9 + 0.6) * -0.07, PI / 2 - 0.45 + sin(t * 0.35) * 0.07, sin(t * 0.6) * 0.07 + (u < 1 ? k * PI * 2 : 0), "YXZ");
    });
    const pos = V(0, 0, 0), dir = V(0, 0, 0), up = V(0, 0, 0), x = V(0, 0, 0), m = new THREE.Matrix4();
    const roost = (d, k, h) => { D.ride(k, pos, dir, up); dir.negate(); x.crossVectors(up, dir).normalize(); up.crossVectors(dir, x); d.group.quaternion.setFromRotationMatrix(m.makeBasis(x, up, dir)); d.at.copy(pos).addScaledVector(up, h); };
    D.extra = (R) => { R("tail3", -0.12); };
    p.after = () => { roost(f, SEATS[0], 0.02); roost(r, SEATS[1], 0.02); };
    const roll = () => { if (p.t - turn0 > 2) { turn0 = p.t; sound.whee(); p.glitter(D.headPos(), 26, 3, null, 0.4); f.set({ wow: 1 }); p.at(p.t + 1.6, () => f.set({ wow: 0 })); } };
    p.tap(D.group, roll); p.tap(f.group, () => { sound.giggle(); p.hearts(f.headPos()); }); p.tap(r.group, () => { sound.roarSmall(); p.hearts(r.headPos()); });
    // clouds rush by, near and far
    for (let i = 0; i < 9; i++) {
      const near = i % 3 === 0, c = p.prop("cloud", 0, 0, 0, near ? 0.75 : 1.2 + (i % 4) * 0.35), y = near ? 3.7 + (i % 2) * 0.2 : 4.4 + ((i * 2.7) % 4.6), z = near ? 2.6 : -3.5 - (i % 4) * 1.7, v = near ? 3.4 : 2.2 - (i % 3) * 0.3, W = 26;
      let puffed = FROZEN; const s = c.scale.x;
      c.traverse((o) => { o.castShadow = o.receiveShadow = false; });
      p.tap(c, () => { puffed = p.t; sound.puff(); p.glitter(c.position, 14, 2, null, 0.3); });
      p.tick((t) => { const q = (i * 5.3 + 30 - t * v) % W; c.position.set((q < 0 ? q + W : q) - W / 2, y + sin(t + i) * 0.1, z); c.scale.setScalar(s * (0.02 + 0.98 * smooth(0.1, 1.2, t - puffed))); });
    }
    return p.cam([-1.0, 10.2, 11.8, 0.1, 6.75, 0], [1.4, 10.4, 11.6, 0.25, 6.75, 0], 9, 37);
  },

  // ------------------------------------------------------------------ 12: one, two, three ... into Rex's valley
  through() {
    const p = new World("valley").valley({ seed: 19, clear: 8.5 });
    for (const [n, x, z, s, a] of [["dinoTree", -2.3, -3.2, 1.5, 1], ["dinoTree", 2.4, -3.4, 1.6, 2], ["fern", 1.8, -1.7, 1.2, 1], ["palm", -5.2, -3.6, 1.3, 1], ["fern", -4.6, 1.2, 1.3, 0], ["rock", 4.6, 0.2, 0.9, 0], ["dinoBush", 5.4, -2.4, 1.2, 0]]) p.prop(n, x, 0, z, s, a);
    const d = gate(p, 0, -2.0, { size: 1.25, open: 0.5 }), f = girl(p).snap({ laugh: 1 }), r = p.rex().snap({ wag: 1, open: 0.6 });
    d.want = 1;
    [1.3, 2.1, 2.9].forEach((t) => p.at(t, () => { d.knock(); p.glitter(d.at(0, 1.1, 0.4), 18, 1.6, null, 0.24); }));
    const jump = (o, x, z, size, a) => (t) => { const k = clamp((t - 3.5) / 0.85); o.group.visible = t > 3.5; o.at.set(lerp(x * 0.4, x, k), sin(k * PI) * 0.95 + 0.1 * (1 - k), lerp(-2.2, z, k)); o.group.scale.setScalar(size * lerp(0.55, 1, smooth(0, 0.6, k))); o.group.rotation.y = a * smooth(4.6, 5.4, t); };
    p.tick(jump(f, -0.5, 0.7, 1, 0.1)); p.tick(jump(r, 0.55, 0.6, REX, -0.1));
    f.arms("up", "high").snap();
    p.at(4.4, () => { p.confetti(V(0, 0.4, 0.6), 30, 3); r.set({ cheer: 1 }); }).at(5.2, () => { f.set({ wow: 1, laugh: 0 }).arms("rest", "cheek"); r.set({ cheer: 0 }); f.look = V(-6, 3.2, 2.5); }).at(7.4, () => { f.look = V(6, 3, -2); r.set({ talk: 0.6 }); }).at(9.6, () => { f.look = r.b.head; r.look = f.b.head; f.set({ wow: 0, laugh: 1 }).arms("rest", "wave"); r.set({ talk: 0 }); }).at(11, () => { f.look = r.look = null; f.twirl(); });
    p.butterflies(2, -2.4, 2.2, -0.5, 2);
    return p.cam([0.9, 1.9, 7.4, 0, 1.35, -1], [0, 2.1, 8.6, 0, 1.4, 0], 6, 35);
  },

  // ------------------------------------------------------------------ 13: a tail for Frida
  tail() {
    const p = new World("valley").valley({ seed: 27, clear: 8.5 });
    p.shadowBox(7);
    p.prop("fern", 4.7, 0, 1.5, 1.2); p.prop("fern", -4.8, 0, 1.4, 1.2, 2);
    const f = girl(p, { x: -0.15, z: 0.85, turn: -0.35 }).snap({ laugh: 0.3 }), tail = fernTail(p, f, false);
    const r = p.rex({ x: 1.55, z: 0.75, turn: -0.5 }).snap({ wag: 0.7 }), tipi = p.dino("tipi", { x: -2.45, z: 0.35, turn: 0.7, size: 0.88 }).snap({ wag: 1 }), stella = p.dino("stella", { x: 3.5, z: -0.35, turn: -0.75, size: 0.88 }).snap({ wag: 0.6 });
    p.taps.splice(p.taps.findIndex(([o]) => o === f.group), 1);
    for (const d of [r, tipi, stella]) d.look = f.b.hips;
    // she turns to look: no tail
    p.tick((t) => { f.group.rotation.y = t < 5.2 ? lerp(-0.35, -1.75, smooth(2.0, 3.0, t)) + sin(t * 3) * 0.12 * smooth(2.4, 3, t) : lerp(-1.75, t > 9.5 ? -0.8 : -1.9, smooth(9.5, 10.5, t)) + sin(t * 6) * 0.1 * (tail.k > 0.5 ? 1 : 0); });
    p.at(0.8, () => { tipi.set({ talk: 0.8 }); }).at(2.6, () => { tipi.set({ talk: 0 }); f.set({ wow: 0.8, laugh: 0 }).arms("out"); f.look = V(1.5, 0.4, 0.2); }).at(4.2, () => stella.set({ talk: 0.7, wag: 1 }))
      .at(5.2, () => { tail.want = 1; tail.wag = 0.6; sparkle(); stella.set({ talk: 0 }); f.set({ laugh: 1, wow: 0 }).arms("up"); f.look = null; }).at(6.4, () => { tail.wag = 1; for (const d of [r, tipi, stella]) { d.set({ cheer: 1 }); d.look = f.b.head; } }).at(9.4, () => { for (const d of [r, tipi, stella]) d.set({ cheer: 0 }); }).at(10.4, () => fridaRoar(p, f, "up"));
    const v = V(0, 0, 0), sparkle = () => p.glitter(tail.o.getWorldPosition(v).add(V(0, 0.1, 0)), 26, 1.4, "#b6f59a", 0.18);
    p.tap(f.group, () => { if (tail.want) { tail.wag = 1; sparkle(); sound.chime(); fridaRoar(p, f, "up"); sound.roarSmall(0.25); } else { sound.giggle(); f.hop(0.25); } });
    const lz = p.prop("leaf", 3.0, 0.02, 1.7, 0.3, 1); bouncy(p, lz, sound.hop, null, 0.5);
    return p.cam([-1.2, 1.9, 8.4, -0.5, 1.15, 0], [0.35, 1.75, 7.1, 0.35, 1.05, 0], 6, 35);
  },

  // ------------------------------------------------------------------ 14: splash! Tap the mud, tap anybody
  puddle() {
    const p = new World("valley").valley({ seed: 6, flowers: 40, clear: 8.6 });
    p.prop("palm", -5.8, 0, -3.8, 1.3); p.prop("fern", 5.2, 0, 1.0, 1.2);
    const pud = p.prop("puddle", 0, 0, 0.9, 1.75), anki = p.dino("anki", { x: -3.6, z: 0.3, turn: 0.75, size: 0.88 }).snap({ wag: 1 });
    pud.scale.y *= 0.4;
    const f = girl(p, { x: -0.75, z: 0.85, turn: 0.2 }), r = p.rex({ x: 0.95, z: 0.7, turn: -0.25 }).snap({ wag: 1 });
    p.taps.length = 0;
    const tail = fernTail(p, f), mf = muddy(p, f, MUD_FRIDA, 0), mr = muddy(p, r, MUD_REX, 0), ma = muddy(p, anki, [["body", 0.5, 0.6, 0.09], ["head", 0.3, 0.8, 0.06], ["body", -0.7, 0.7, 0.08], ["body", 1.2, 0.6, 0.09]], 0);
    tail.wag = 0.8;
    let first = true;
    const land = (x, z, n) => { splash(p, x, z + 0.25, n); mf.n = min(mf.max, mf.n + 2); mr.n = min(mr.max, mr.n + 1); ma.n = min(ma.max, ma.n + 1); anki.hop(0.25); };
    const jump = (d, x, z, h) => { if (p.t - (d.jt ?? -9) < 1.1) return false; d.jt = p.t; d.hop(h); if (d === f) f.set({ laugh: 1 }); p.at(p.t + (d === f ? 0.56 : 0.68), () => land(x, z, d === f ? 18 : 26)); return true; };
    const jf = () => jump(f, -0.75, 0.85, 0.62), jr = () => jump(r, 0.95, 0.7, 0.95);
    // first she stands on the edge and holds up her dress
    p.tick((t) => { if (t > 4) return; const k = smooth(2.7, 3.3, t); f.at.set(lerp(-2.05, -0.75, k), sin(k * PI) * 0.75, lerp(1.55, 0.85, k)); f.group.rotation.y = lerp(0.9, 0.2, k); r.at.set(2.6, 0, 1.2); r.group.rotation.y = -0.7; });
    f.arms("dress").snap({ laugh: 0.3 });
    p.at(0.8, () => f.set({ talk: 0.7 })).at(2.2, () => { f.set({ talk: 0, laugh: 1 }); }).at(2.7, () => f.arms("up")).at(3.28, () => land(-0.75, 0.85, 34));
    p.tick((t) => { if (t <= 4) return; if (t < 6) { const k = smooth(4.9, 5.6, t); r.at.set(lerp(2.6, 0.95, k), sin(k * PI) * 0.9, lerp(1.2, 0.7, k)); r.group.rotation.y = lerp(-0.7, -0.25, k); r.want.walk = 0; if (k >= 0.99 && first) { first = false; land(0.95, 0.7, 34); r.set({ cheer: 1 }); } } });
    for (let i = 0; i < 40; i++) p.at(7.2 + i * 1.7, i % 2 ? jr : jf);
    const wet = () => sound.splat();
    p.tap(f.group, () => { if (p.t > 4 && jf()) wet(); else sound.giggle(); }); p.tap(r.group, () => { if (p.t > 6 && jr()) wet(); else sound.hop(); }); p.tap(anki.group, () => { anki.hop(0.5); wet(); land(-3.0, 0.9, 10); });
    const at = V(0, 0, 0), ground = new THREE.Plane(V(0, 1, 0), 0);
    const dab = (q) => { splash(p, q.x, q.z, 14); wet(); mf.n = min(mf.max, mf.n + 1); mr.n = min(mr.max, mr.n + 1); };
    p.tap(pud, () => dab(V((Math.random() - 0.5) * 2.4, 0, 1.3)));
    p.miss = (ray) => { if (ray.intersectPlane(ground, at) && Math.hypot(at.x / 2.4, (at.z - 0.9) / 1.5) < 1.2) dab(at); };
    return p.cam([-1.6, 1.8, 7.6, -0.9, 1.05, 0], [0, 2.1, 7.4, -0.3, 1.0, 0.2], 5, 35);
  },

  // ------------------------------------------------------------------ 15: far away the door grows smaller
  fade() {
    const p = new World("valleyDusk").valley({ seed: 31, clear: 9.5, volcano: [-12, -38, 12] });
    p.shadowBox(8); p.puff(7, 6.0, -46, 12, "#ffd08a", 0.95);
    p.prop("dinoTree", 1.3, 0, -8.2, 1.4); p.prop("dinoTree", 6.4, 0, -8.6, 1.6, 2); p.prop("fern", -4.9, 0, 1.4, 1.3); p.prop("palm", -6.0, 0, -3.4, 1.35, 1);
    let help = FROZEN;
    const d = gate(p, 3.75, -7.0, { size: 1.75, open: 0.7, onTap: () => { help = p.t; } });
    p.tick((t) => { d.k = lerp(1, 0.42, smooth(2, 13, t)) + 0.16 * sin(clamp((t - help) / 1.2) * PI) + 0.03 * sin(t * 5); d.glow = 0.8 + 0.4 * sin(t * 5); });
    const f = girl(p, { x: -1.75, z: 1.1, turn: 0.5 }).snap({ laugh: 0.3 }), r = p.rex({ x: 0.15, z: 0.9, turn: 0.3 }).snap({ wag: 0.8 });
    fernTail(p, f); muddy(p, f, MUD_FRIDA); muddy(p, r, MUD_REX);
    const D = V(3.75, 1.0, -7.0);
    p.tick((t) => { f.group.rotation.y = lerp(0.5, 1.75, smooth(1.4, 2.2, t)); r.group.rotation.y = lerp(0.3, 1.7, smooth(1.8, 2.6, t)); });
    p.at(1.4, () => { f.look = D; }).at(1.9, () => { f.set({ wow: 1, laugh: 0 }).arms("point", "cheek"); f.hop(0.25); r.look = D; r.set({ wow: 1, worry: 1, open: 0.5 }); }).at(4.5, () => { r.hop(0.4); f.set({ wow: 0.3, talk: 0.8 }); }).at(6.6, () => { f.look = r.b.head; r.look = f.b.head; f.set({ talk: 0, sad: 0.7 }).arms("cheek"); }).at(9, () => { f.look = D; r.look = D; f.set({ sad: 0, wow: 0.7 }).arms("point", "hip"); r.set({ talk: 0.6 }); });
    p.tick((t) => { if (t > 9 && t % 1.4 < 0.03) f.hop(0.2); });
    return p.cam([-1.3, 1.7, 7.4, -0.7, 1.2, 0], [0.5, 1.9, 8.2, 0.65, 1.3, 0], 5, 35);
  },

  // ------------------------------------------------------------------ 16: down Bruuno's neck, straight to the door. Tap Bruuno: once more
  neck() {
    const p = new World("valleyDusk").valley({ seed: 14, clear: 14, volcano: [-15, -38, 12] });
    p.shadowBox(12); p.puff(12, 8.0, -46, 12, "#ffd08a", 0.95);
    const br = p.dino("bruuno", { x: -1.6, z: -1.2, turn: -PI / 2, size: 1.5, onTap: () => { if (p.t - t0 > 8.6) { t0 = p.t - 0.3; sound.whee(); return false; } } }).snap({ open: 0.4 });
    const d = gate(p, 7.9, -1.5, { size: 1.05, open: 1, turn: -0.35 }), f = girl(p), r = p.rex();
    fernTail(p, f); muddy(p, f, MUD_FRIDA); muddy(p, r, MUD_REX);
    r.ride = 0; const old = r.extra; r.extra = (R, me, t) => { old?.(R, me, t); R("legL", -1.25 * r.ride); R("legR", -1.25 * r.ride); };
    const spots = ROAD.map(([bone, y, z]) => stick(br, bone, [0, y, z], new THREE.Object3D())), pts = [...spots.map(() => V(0, 0, 0)), V(4.9, 0.33, -1.0), V(6.2, 0.16, -0.5)], road = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const T = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), UP = V(0, 1, 0), at = V(0, 0, 0), m = new THREE.Matrix4();
    const seat = (o, u, drop) => {
      road.getPointAt(clamp(u), at); road.getTangentAt(clamp(u, 0.001, 0.999), T);
      T.lerp(X.set(0.35, 0, 0.94), 1 - smooth(0.02, 0.12, u)).normalize(); X.crossVectors(UP, T).normalize(); Y.crossVectors(T, X);
      o.group.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, T)); o.at.copy(at).addScaledVector(Y, drop);
    };
    let t0 = 2.2, landed = false; // t0: they sit up there a while first
    p.tick((t) => {
      const u = t - t0;
      br.want.down = 0;
      spots.forEach((o, i) => o.getWorldPosition(pts[i])); road.updateArcLengths();
      const k = clamp((u - 2.6) / 2.7), e = k * k * (1.6 - 0.6 * k), run = smooth(5.5, 7.2, u);
      if (u < 5.4) {
        landed = false;
        seat(f, min(1, e + 0.055 * (0.4 + e)), 0.1); seat(r, max(0, e - 0.02), -0.2);
        { const q = 1 - smooth(2.5, 3.0, u); f.at.x += 0.08 * q; r.at.x -= 0.46 * q; r.at.y -= 0.2 * q; }
        f.set({ slide: 1, laugh: 1, walk: 0, run: 0 }); f.now.slide = 1; f.arms("up"); r.ride = 1; r.want.cheer = u > 2.4 ? 1 : 0; r.want.open = 0.7; r.want.walk = 0;
      } else {
        if (!landed) { landed = true; p.confetti(V(6, 0.5, -0.4), 26, 3); }
        f.set({ slide: 0, run: run < 0.98 ? 1 : 0 }); r.ride = 1 - smooth(5.4, 5.8, u); r.want.cheer = 0; r.want.walk = run < 0.98 ? 1 : 0; r.pace = 1.5;
        f.at.set(lerp(6.2, 7.0, run), 0, lerp(-0.4, 0.45, run)); r.at.set(lerp(5.1, 5.35, run), 0, lerp(-0.6, 0.5, run));
        f.group.rotation.set(0, lerp(1.0, u > 7.2 ? -0.1 : 0.7, smooth(7.2, 7.8, u)), 0); r.group.rotation.set(0, lerp(1.0, 0.25, smooth(7.2, 7.8, u)), 0);
        if (u > 7.4) f.arms("wave", "rest");
      }
    });
    const whee = (o) => () => { sound.whee(); p.hearts(o.headPos()); };
    p.taps = p.taps.filter(([o]) => o !== f.group && o !== r.group); p.tap(f.group, whee(f)); p.tap(r.group, whee(r));
    return p.tour([[0, -3.4, 6.9, 12.6, -4.2, 6.7, 0], [4.4, -2.4, 5.8, 13.2, -3.2, 5.6, 0], [7.4, 1.7, 3.8, 17.4, 0.9, 3.3, 0], [10.4, 2.9, 3.2, 16.4, 2.0, 2.9, 0]], 37);
  },

  // ------------------------------------------------------------------ 17: a bow and a stone
  gifts() {
    const p = new World("valleyDusk").valley({ seed: 47, clear: 8 });
    p.shadowBox(6.5); p.puff(-7, 5.5, -46, 12, "#ffd08a", 0.9);
    p.prop("dinoTree", -3.6, 0, -3.6, 1.5); p.prop("dinoTree", 0.6, 0, -4.2, 1.6, 2); p.prop("fern", -4.1, 0, 0.9, 1.2); p.prop("rock", 4.6, 0, -0.9, 0.9);
    const d = gate(p, -1.75, -1.75, { size: 0.86, open: 1 }); d.k = 0.9;
    const f = girl(p, { x: -0.72, z: 0.7, turn: 0.72 }).snap({ laugh: 0.4 }), r = p.rex({ x: 0.95, z: 0.6, turn: -1.0 }).snap({ wag: 0.5 });
    fernTail(p, f).wag = 0.3; muddy(p, f, MUD_FRIDA); muddy(p, r, MUD_REX);
    const bow = tailBow(p, r, false), stone = p.prop("meetStone", 0, 0, 0, 1), v = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0);
    p.jewels(stone, 1, { points: [[0.03, 0.03, 0.08], [-0.04, 0.02, 0.08]], size: 0.2 });
    f.look = r.b.head; r.look = f.b.head;
    // Rex turns his tail to her, then back
    p.tick((t) => { const k = smooth(1.0, 1.9, t) * (1 - smooth(5.0, 5.9, t)); r.group.rotation.y = lerp(-1.0, 1.25, k); r.at.x = lerp(0.95, 1.55, k); });
    p.at(2.0, () => { f.arms("hold"); f.look = bow.o; }).at(3.2, () => { bow.want = 1; p.glitter(bow.o.getWorldPosition(v), 26, 1.3, "#ff9fd0"); f.arms("clap"); }).at(4.0, () => { r.set({ wag: 1, wow: 0.6 }); f.arms("rest"); }).at(5.6, () => { r.set({ wow: 0 }); f.look = r.b.head; }).at(8.4, () => { f.set({ laugh: 1 }); p.glitter(stone.position, 20, 1.2, "#8ff5c0"); }).at(10.6, () => { r.set({ talk: 0.6 }); }).at(12.6, () => r.set({ talk: 0, cheer: 0 }));
    // the stone goes from his hands to hers
    let nudge = FROZEN;
    p.tick((t) => {
      r.b.handR.getWorldPosition(a); r.b.handL.getWorldPosition(b); a.add(b).multiplyScalar(0.5).add(V(-0.13, 0.04, 0.09));
      f.b.handL.getWorldPosition(b); f.b.handR.getWorldPosition(v); b.add(v).multiplyScalar(0.5).add(V(0.05, 0.05, 0.05));
      const k = smooth(7.4, 8.3, t), u = clamp((t - nudge) / 0.6); stone.visible = t > 5.9;
      stone.position.lerpVectors(a, b, k); stone.position.y += sin(k * PI) * 0.12 + sin(u * PI) * 0.25; stone.rotation.y = u * PI * 2 + 0.1; stone.scale.setScalar(max(0.001, smooth(5.9, 6.4, t)) * 1.1);
      if (t > 6.6) f.arm.L = f.arm.R = () => [0.075, 0.86, 0.27];
    });
    r.extra = ((old) => (R, me, t) => { old?.(R, me, t); const k = smooth(5.8, 6.3, t) * (1 - smooth(8.6, 9.2, t)); R("armL", -0.75 * k, 0, -0.35 * k); R("armR", -0.75 * k, 0, 0.35 * k); })(r.extra);
    p.tap(stone, () => { nudge = p.t; sound.magic(); p.glitter(stone.position, 26, 1.4, "#8ff5c0"); });
    p.tap(bow.o, () => { sound.chime(); p.glitter(bow.o.getWorldPosition(V(0, 0, 0)), 20, 1.3, "#ff9fd0"); r.set({ wag: 1 }); });
    return p.cam([0.3, 1.7, 6.8, 0.15, 1.15, 0], [0.25, 1.55, 5.2, 0.2, 1.02, 0], 7, 34);
  },

  // ------------------------------------------------------------------ 18: möörr means goodbye too; click, and the door is gone
  bye() {
    const p = new World("valleyDusk").valley({ seed: 47, clear: 8, flowers: 40 });
    p.shadowBox(6.5); p.puff(6, 4.4, -46, 12, "#ff9f7a", 0.9);
    p.prop("dinoTree", -3.4, 0, -3.4, 1.5); p.prop("dinoTree", 2.4, 0, -4.4, 1.6, 2); p.prop("fern", -4.0, 0, 0.7, 1.2);
    const d = gate(p, -0.95, -1.3, { size: 0.98, open: 1, onTap: () => { if (gone) return false; } });
    const f = girl(p, { x: -0.95, z: 0.35, turn: 0.5 }).snap({ laugh: 0.4 }), r = p.rex({ x: 1.45, z: 0.75, turn: -0.75 }).snap({ wag: 0.6 }), tail = fernTail(p, f);
    tailBow(p, r); muddy(p, f, MUD_FRIDA); muddy(p, r, MUD_REX); roarer(p, r, { shake: 0, size: 0.7 });
    f.look = r.b.head; r.look = f.b.head;
    let gone = false;
    p.at(1.2, () => fridaRoar(p, f, "rest")).at(3.0, () => r.roar()).at(5.2, () => { f.look = null; f.arms("wave", "dress"); r.set({ wave: 1, sad: 0.35 }); })
      .at(8.1, () => { d.want = 0; }).at(9.0, () => { d.knock(); p.glitter(d.at(0, 1.1, 0.4), 20, 1.2); r.look = V(-0.95, 1.0, -1.0); }).at(10.9, () => { gone = true; p.glitter(V(-0.95, 0.9, -1.0), 70, 2.6, null, 0.24); r.set({ wave: 0, wow: 0.8 }); });
    p.tick((t) => {
      const k = smooth(6.4, 7.7, t); if (t > 6.0) { f.group.rotation.y = lerp(0.5, PI, smooth(6.0, 6.7, t)); f.want.walk = k > 0.02 && k < 1 ? 1 : 0; f.at.z = lerp(0.35, -2.1, k); f.at.y = 0.07 * smooth(0.3, 0.5, k); f.group.visible = k < 0.96; tail.wag = 0.8; }
      d.k = 1 - smooth(9.6, 11, t);
      spark.position.set(-0.95 + sin(t * 1.3) * 0.12, 0.95 + sin(t * 1.9) * 0.08 + jump(t), -0.9); const s = smooth(10.6, 11.2, t); spark.material.opacity = 0.95 * s; spark.scale.setScalar(0.001 + s * (0.42 + 0.08 * sin(t * 6)));
    });
    // a last little spark stays where the door was
    const spark = p.puff(-0.95, 0.95, -0.9, 0.4, "#fff0a0", 0, true); let hop = FROZEN;
    const jump = (t) => { const k = clamp((t - hop) / 0.8); return 4 * k * (1 - k) * 0.7; };
    p.jewels(spark, 1, { points: [[0, 0, 0.1]], size: 1.6 });
    p.tap(spark, () => { if (!gone) return; hop = p.t; sound.magic(); p.glitter(spark.position, 24, 1.6); });
    p.at(13, () => { r.set({ wow: 0, sad: 0.5 }); r.look = spark; });
    return p.cam([0.2, 1.75, 7.0, 0.1, 1.15, 0], [0.35, 1.6, 6.0, 0.2, 1.1, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 19: the stone glows and hums
  stone() {
    const p = new World("roomNight");
    room(p, "roomBed", { curtain: "#c987c4" });
    const B = bed(p, -1.3, 0, 0.45, "frida", { girl: false }), stand = p.prop("nightstand", 0.72, 0, 0.0, 1.05), crown = p.prop("crownFridaLo", 0.72, 0.66, 0.02, 0.95);
    p.jewels(crown, 2); p.tap(crown, () => { sound.chime(); p.glitter(crown.position.clone().add(V(0, 0.2, 0)), 18); });
    p.prop("rug", 0.2, 0.01, 2.2, 1.05);
    const tail = p.prop("meetTail", 2.45, 1.05, -0.35, 1.05, 0.0); tail.rotation.set(-0.9, 0.5, 0); // hangs on the stool's place of honour
    p.prop("stool", 2.45, 0, -0.75, 1.0); tail.position.set(2.45, 0.62, -0.55); tail.rotation.set(-0.25, -0.9, 0);
    p.tap(tail, () => { sound.hop(); p.glitter(tail.position.clone().add(V(0, 0.2, 0.3)), 18, 1.2, "#b6f59a"); });
    const f = p.girl("fridaPj", { x: -0.9, y: 0.63, z: 0.45, turn: 0.42, onTap: () => { f.set({ laugh: 1 }); sound.giggle(); p.hearts(f.headPos()); p.at(p.t + 1.2, () => f.set({ laugh: 0.4 })); return false; } }).snap({ sit: 1 });
    B.blanket.position.x = -0.38; B.blanket.scale.x = 0.72;
    f.set({ sit: 0, slide: 1 }).snap();
    const stone = p.prop("meetStone", 0, 0, 0, 1), v = V(0, 0, 0), w = V(0, 0, 0), g = p.puff(0, 0, 0, 1.6, "#7dffc0", 0.5, true), g2 = p.puff(0, 0, 0, 0.5, "#c8ffe2", 0.4, true); let sing = FROZEN; const ear = (t) => smooth(5.0, 6.0, t) * (1 - smooth(11.5, 12.4, t));
    f.arms("lap").snap();
    p.tick((t) => {
      const k = ear(t);
      f.arm.L = [lerp(0.06, 0.275, k), lerp(0.79, 1.2, k), lerp(0.3, 0.07, k)]; f.arm.R = [lerp(0.06, 0.14, k), lerp(0.79, 0.72, k), lerp(0.3, 0.22, k)];
      f.b.handL.getWorldPosition(v); f.b.handR.getWorldPosition(w); w.add(v).multiplyScalar(0.5);
      v.lerpVectors(w, v, k); stone.position.copy(v).add(V(lerp(0, 0.02, k), lerp(0.09, 0.07, k), lerp(0.05, 0.05, k))); stone.rotation.set(0, 0.35 + 0.5 * k, 0);
      const b = smooth(0.8, 2.2, t) * (0.75 + 0.25 * sin(t * 3)) + 0.5 * max(0, 1 - (t - sing) / 1.5); g.position.copy(stone.position).add(V(0, 0, -0.5)); g2.position.copy(stone.position).add(V(0, 0, 0.1)); // the big glow behind her, or her face goes green
      g.material.opacity = 0.4 * b; g2.material.opacity = 0.16 * b; g.scale.setScalar(1.3 + 0.25 * sin(t * 3));
    });
    f.look = stone;
    const hum = () => { sing = p.t; waves(p, stone.position.clone(), V(0.45, 0.15, 0.9).normalize(), { size: 0.36, color: "#a6ffd2", n: 3 }); };
    p.at(1.6, () => f.set({ wow: 0.7 })).at(4.6, () => { f.set({ wow: 0 }); f.look = null; }).at(6.4, hum).at(7.4, () => { f.set({ laugh: 0.8 }); }).at(8.6, hum).at(10.6, hum).at(12.4, () => { f.look = stone; f.set({ laugh: 0.4 }); });
    p.tap(stone, () => { hum(); sound.roarSmall(); p.glitter(stone.position, 18, 1.2, "#8ff5c0"); });
    return p.cam([0.9, 1.8, 6.6, 0.1, 1.3, 0], [0.1, 1.65, 4.6, -0.35, 1.2, 0.2], 7, 34);
  },

  // ------------------------------------------------------------------ 20: Rex hears it too, and between the trees ...
  answer() {
    const p = new World("night").valley({ seed: 53, clear: 7.6, night: true, flowers: 40, volcano: [-13, -36, 12] });
    p.shadowBox(7); p.stars(230); p.moon(-8.5, 12.5, -40, 3.4);
    p.prop("dinoTree", 1.9, 0, -4.4, 1.5); p.prop("dinoTree", 4.9, 0, -4.2, 1.6, 2); p.prop("fern", -4.0, 0, 0.8, 1.2); p.prop("fern", 3.3, 0, 1.6, 1.0, 1); p.prop("palm", -5.0, 0, -2.8, 1.3, 2);
    p.prop("nest", -0.9, -0.08, 0.9, 0.95);
    const r = sitter(p.rex({ x: -0.9, y: 0.12, z: 0.85, turn: 0.75 }).snap({ wag: 1 })), bow = tailBow(p, r), g = p.puff(0, 0, 0, 1.6, "#ff8fd0", 0.5, true), v = V(0, 0, 0);
    r.seat = 1; r.b.tail3.rotation.y = 0; roarer(p, r, { shake: 0, size: 0.8 });
    // the tail comes round to the front, so that he sees the bow
    const old = r.extra; r.extra = (R, me, t) => { old(R, me, t); R("tail1", 0.3, 0.75); R("tail2", 0.45, 0.7); R("tail3", 0.2, 0.5); };
    p.tick((t) => { bow.o.getWorldPosition(v); g.position.copy(v); const b = smooth(0.6, 2, t) * (0.8 + 0.2 * sin(t * 3)); g.material.opacity = 0.5 * b; g.scale.setScalar(1.7 + 0.25 * sin(t * 3)); });
    g.material.depthTest = false;
    const d = gate(p, 3.4, -3.6, { size: 1.0, to: "garden", glow: 0, onTap: (st) => { flash = p.t; } }); let flash = 99;
    p.tick((t) => { if (flash === 99 && t > 9.6) flash = t; const u = t - flash, k = flash === 99 || u < 0 ? 0 : u < 1.0 ? smooth(0, 0.5, u) : 0.86 + 0.14 * sin(t * 2.2); d.k = max(0.0, k * 0.95); d.glow = 2 * k; d.want = u > 1.0 && flash !== 99 ? 0.6 : 0; });
    r.look = V(-1.6, 0.5, 2.2);
    p.at(1.6, () => r.set({ wow: 0.7 })).at(3.4, () => { p.hearts(bow.o.getWorldPosition(V(0, 0, 0)), "♪", 2); r.set({ wow: 0.2, open: 0.5 }); }).at(5.4, () => { r.look = V(-1, 9, -14); r.set({ talk: 0.7, open: 0 }); }).at(8.6, () => r.set({ talk: 0 })).at(9.9, () => { r.look = V(3.4, 1.2, -3.6); r.set({ wow: 1, open: 0.7 }); r.hop(0.3); }).at(12.5, () => r.set({ wow: 0.2, cheer: 0.6 }));
    p.taps = p.taps.filter(([o]) => o !== r.group);
    p.tap(r.group, () => { if (r.roar()) sound.roar(0.55); });
    p.tap(bow.o, () => { sound.magic(); sound.roarSmall(0.2); p.glitter(bow.o.getWorldPosition(V(0, 0, 0)), 24, 1.4, "#ff9fd0"); });
    const stars = V(0, 0, 0); p.miss = (ray) => { ray.at(26, stars); if (stars.y > 3) { sound.chime(); p.glitter(stars, 14, 4, "#fff3b0", 1.1); } };
    return p.cam([0.2, 1.8, 7.8, 0.2, 1.35, 0], [0.7, 1.75, 7.0, 0.75, 1.3, 0], 9, 35);
  },

  // ------------------------------------------------------------------ 21: they have swapped: Rex has the crown, Frida the tail
  end() {
    const p = both("magic", { seed: 9 });
    p.shadowBox(8, 0, 0);
    const d = gate(p, 0, -1.7, { size: 1.35, open: 1, onTap: (st) => { st.want = st.want ? 0 : 1; } });
    const D = new Dragon(p, { x: -5.6, z: -3.6, turn: 0.75, size: 0.62 }).snap({ flap: 0.4, laugh: 0.6 }); purring(p, D);
    const f = girl(p, { x: -1.05, z: 0.8, turn: 0.55, crown: false }).snap({ dance: 1, laugh: 0.8 }).arms("up", "dress").snap(), r = p.rex({ x: 1.15, z: 0.7, turn: -0.2 }).snap({ dance: 1, open: 0.4 });
    fernTail(p, f).wag = 1; tailBow(p, r); const crown = crownOn(p, r); p.jewels(crown, 2);
    p.dino("tipi", { x: 3.3, z: -0.7, turn: -0.45, size: 0.88 }).snap({ dance: 0.8 }); p.dino("stella", { x: 5.0, z: -1.9, turn: -0.55, size: 0.88 }).snap({ dance: 0.8 });
    p.taps = p.taps.filter(([o]) => o !== f.group && o !== r.group);
    p.tap(f.group, () => { f.twirl(); sound.roarSmall(); p.hearts(f.headPos()); }); p.tap(r.group, () => { r.hop(0.7); sound.roar(); p.hearts(r.headPos()); });
    p.tap(crown, () => { sound.magic(); p.glitter(crown.getWorldPosition(V(0, 0, 0)), 26, 1.4); });
    p.at(1.5, () => p.confetti(V(0, 2.6, 0.4), 60, 4)).at(6, () => p.confetti(V(0, 2.6, 0.4), 40, 4));
    let k = 0; p.tick((t) => { if (t > 1 + k * 1.5) { k++; p.hearts(V(k % 2 ? -1.6 : 1.6, 1.8, 0.6), k % 3 ? "♪" : "♫", 1); } });
    p.lift = -0.12;
    return p.cam([0.8, 2.0, 11.0, 0, 1.9, 0], [0, 1.9, 10.0, 0, 1.85, 0], 8, 34);
  },
};

// ---- numbers from the models
const HIGH = V(0.35, 4.6, 0.3); // up there the crown is out of the picture
const CROWNLESS = (t, s) => [0.2, 1.36 + 0.01 * sin(t * 6 + s), 0.09]; // hands on a head that has no crown
const SEATS = [0.43, 0.56]; // places on the dragon's back
// down Bruuno: [bone, y, z] as in rex3d/src/day.js
const ROAD = [["head", 4.9, 1.42], ["head", 4.68, 1.0], ["neck4", 4.05, 1.0], ["neck3", 3.45, 0.88], ["neck2", 2.9, 0.68], ["neck1", 2.48, 0.38], ["body", 2.36, -0.1], ["body", 2.24, -0.65], ["body", 1.9, -1.2], ["tail1", 1.42, -1.75], ["tail2", 0.98, -2.35], ["tail3", 0.74, -3.0], ["tail4", 0.76, -3.55]];
