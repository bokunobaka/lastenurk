// Printsess Frida rannas: every page is a function that sets up a little 3D scene and says what moves when.
// The beach itself (sand, sea, castle, crab, seagull) is in seaside.js, the models in blender/beach.py.
import * as THREE from "three";
import { Page, rand } from "./stage.js";
import { prop, MATERIALS } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { sound } from "./sound.js";
import { V, walk, room, bed, zzz } from "./places.js";
import { beach, seaY, sandY, drops, ring, puffs, steps, crab, gull, camp, castle, kneel, to } from "./seaside.js";

const { sin, cos, PI, max, min, abs } = Math;
const jumpy = (p, o, sfx, h = 0.25, extra = null) => { // a tap makes the thing jump
  let t0 = -9, y = null;
  p.tap(o, () => { if (p.t - t0 > 0.6) y = o.position.y; t0 = p.t; sfx(); extra?.(); });
  p.tick((t) => { const k = (t - t0) / 0.5; if (k >= 0 && k < 1.15) { const e = clamp(k); o.position.y = y + 4 * e * (1 - e) * h; } });
  return o;
};
const shiny = (p, o, y = 0.2) => () => p.glitter(o.getWorldPosition(V(0, 0, 0)).add(V(0, y, 0.1)), 14, 0.9);
const frida = (p, o = {}) => p.girl("fridaSwim", { crown: true, ...o });
const isa = (p, o = {}) => p.girl("isaSwim", { crown: true, ...o });
/** a place to look at, near o but higher, so that the face stays in sight */
const near = (p, o, up = 0.5, z = 0.9) => { const v = V(0, 0, 0), f = () => { o.getWorldPosition(v); v.y += up; v.z += z; }; f(); p.tick(f); return v; };
const HEAD = { frida: 1, ema: 0.86, isa: 0.84, uku: 1.12 }; // how big the heads are made in Blender
const NOSE = (d, out = 0) => (v) => d.b.head.localToWorld(v.set(0, 0.132, 0.219).multiplyScalar(HEAD[d.who]).add({ x: 0, y: 0, z: out })); // the tip of the nose
/** the big ring round somebody's middle, held with both hands */
function ringOn(p, d, s = 1.32, y = 0.79) {
  const r = prop("swimRing"); r.scale.setScalar(s / d.group.scale.x); r.position.y = y; r.rotation.z = 0.04; d.body.add(r);
  p.tap(r, () => { sound.squeak(); shiny(p, r, 0.2)(); }); return r;
}
/** spade in a hand, blade down */
const spadeIn = (d, side, name, o = {}) => d.hold(side, prop(name), { at: [0, -0.40, 0.02], size: 1.05, ...o });
/** things that lie about on the beach */
function toys(p, list) { for (const [n, x, z, s = 1, a = 0, lean = 0] of list) { const o = p.prop(n, x, sandY(x, z), z, s, a); if (lean) o.rotation.set(lean, a, 0, "YXZ"); jumpy(p, o, n === "beachBall" ? sound.bump : /spade|bucket/.test(n) ? sound.tick : sound.squeak, n === "beachBall" ? 0.9 : 0.22, shiny(p, o, 0.3)); } }
const eat = (d, side, { slow = 4.2, up = [0.075, 1.035, 0.285], down = [0.13, 0.86, 0.27], chew = "chew" } = {}) => (t) => { // hand to the mouth, chewing, down again
  const c = ((t + d.seed * 1.7) % slow) / slow, u = smooth(0.08, 0.28, c) * (1 - smooth(0.52, 0.70, c));
  d.arm[side] = [0, 1, 2].map((i) => lerp(down[i], up[i], u)); d.want[chew] = c > 0.24 && c < (chew === "chew" ? 0.85 : 0.54) ? 0.9 : 0; d.want.laugh = c > 0.86 ? 0.5 : 0.1;
};

/** many people in one picture: their hair casts no shadow of its own (a third fewer triangles to draw) */
const crowd = (p, ...more) => { for (const o of [...p.dinos.map((d) => d.group), ...more]) o.traverse((m) => { if (m.isMesh && (more.includes(o) || m.material === MATERIALS.hair)) m.castShadow = false; }); };

export const PAGES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("day"); beach(p, { z0: -2.6, seed: 3, boat: [10.5, -20], clear: 4 }); p.shadowBox(7);
    camp(p, -3.1, -1.0, { turn: 0.3 }); p.prop("towelPink", -3.0, 0, 0.6, 0.9, 0.25);
    castle(p, 3.3, -0.75, 0.9, { turn: -0.3 });
    const I = isa(p, { x: -1.95, z: -0.35, turn: 0.15 }).arms("hip", "wave").snap({ laugh: 0.5 }), U = p.girl("ukuSwim", { x: -0.85, z: 0.65, turn: 0.1 }).arms("up").snap({ laugh: 0.8 }), F = frida(p, { x: 0.35, z: 0.75 }).arms("out", "wave").snap({ laugh: 0.8 }), E = p.girl("emaSwim", { x: 1.6, z: -0.2, turn: -0.12 }).arms("wave", "dress").snap({ laugh: 0.4 });
    toys(p, [["beachBall", -1.75, 1.55, 1.05, 0.4], ["bucketBlue", 2.2, 0.95, 1.1, 0.3], ["spadePink", 2.6, 0.7, 1.1, -0.4, -0.18]]);
    const c = crab(p, { x: 1.15, z: 1.45, turn: -0.15, size: 0.95 }); c.laugh = 1; c.wave = 1; p.tick((t) => { c.group.position.x = 1.15 + 0.35 * sin(t * 0.8); c.walk = abs(cos(t * 0.8)); });
    p.at(2.5, () => F.twirl()).at(4.5, () => { U.hop(0.3); I.set({ laugh: 1 }); }).at(6, () => { F.arms("up").hop(0.35); E.set({ laugh: 1 }); });
    p.tick((t) => { if (t > 6 && t % 2.7 < 0.03) U.hop(0.3); if (t > 7 && t % 5.3 < 0.03) F.twirl(); });
    p.lift = -0.13; // a title page: the words are at the top
    crowd(p);
    return p.cam([1.2, 1.7, 10.0, 0.2, 1.68, 0], [0.15, 1.55, 8.3, 0.2, 1.36, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 1
  wake() {
    const p = new Page("room"); room(p, "roomBed"); p.prop("rug", 0.5, 0.01, 1.1, 1.2);
    const B = bed(p, -1.75, 0, -0.75, "frida", { sleep: 1 }), F = B.girl; p.prop("nightstand", 0.35, 0, -1.45, 1.05);
    const cr = p.prop("crownFrida", 0.35, 0.66, -1.42, 1); p.jewels(cr, 3); p.tap(cr, () => { sound.chime(); shiny(p, cr, 0.15)(); });
    const ted = p.prop("teddy", 0.95, 0, -1.9, 1.25, -0.2); jumpy(p, ted, sound.squeak, 0.25, () => p.hearts(ted.position.clone().add(V(0, 0.5, 0))));
    // her beach things wait by the window
    p.prop("toybox", 3.7, 0, -1.55, 1, -0.35); toys(p, [["beachBall", 2.7, -1.25, 0.95, 0.5], ["bucketPink", 2.05, -0.85, 1.05, 0.2]]);
    p.sunSprite.position.y = 2.2; p.sunSprite.material.opacity = 1; const glow = p.puff(3.6, 3.4, -9.2, 7, "#ffe9a0", 0.5, true); p.tick((t) => { p.sunSprite.position.y = lerp(2.0, 3.75, smooth(0, 3.5, t)); glow.position.y = p.sunSprite.position.y; glow.scale.setScalar(6.5 + 0.5 * sin(t * 1.6)); });
    p.tap(p.curtains, () => { sound.puff(); p.glitter(V(2.5, 2.4, -2.2), 22, 1.4); });
    const g = F.group, q0 = g.quaternion.clone(), p0 = g.position.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2 - 0.85, 0)), p1 = V(-0.62, 0.62, 0), q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.12, 0)), p2 = V(2.35, 0, 1.45), J = 4.0;
    p.at(1.0, () => F.set({ sleep: 0 }));
    p.tick((t) => {
      const k = smooth(1.2, 2.0, t), j = clamp((t - J) / 0.85), e = smooth(0, 1, j);
      if (t < J) { g.quaternion.slerpQuaternions(q0, q1, k); g.position.lerpVectors(p0, p1, k); F.lying = k < 0.5; F.want.slide = k > 0.02 ? 1 : 0; if (k > 0.05) F.now.slide = max(F.now.slide, k); }
      else { g.quaternion.slerpQuaternions(q1, q2, e); g.position.lerpVectors(p1, p2, e); g.position.y += 4 * j * (1 - j) * 0.5; F.want.slide = 0; if (j > 0.3) F.now.slide *= 0.8; }
      B.blanket.position.x = 0.16 * k + 0.25 * smooth(J, J + 0.4, t); B.blanket.scale.y = 1 - 0.12 * k;
    });
    p.at(2.0, () => { F.arms("stretch").set({ laugh: 0.5 }); }).at(3.2, () => F.arms("up").set({ laugh: 1, talk: 1 })).at(J + 0.85, () => { sandless(p, V(0.6, 0.05, 0.75)); F.hop(0.25); }).at(6.2, () => F.arms("rest", "wave")).at(7.4, () => F.twirl()).at(8.6, () => F.arms("up").set({ talk: 0, laugh: 0.8 })).at(10, () => F.arms("dress"));
    p.tick((t) => { if (t > 8.6 && t % 1.9 < 0.03) F.hop(0.4); });
    return p.tour([[0, -1.7, 1.75, 5.2, -1.5, 1.05, -0.6], [2.6, -1.1, 1.75, 5.8, -0.9, 1.15, -0.6], [5.6, 0.4, 1.75, 7.2, 0.5, 1.35, -0.4]], 34);
  },

  // ------------------------------------------------------------------ 2
  pack() {
    const p = new Page("day").meadow({ seed: 12, castle: [-3.6, 0, -12.5, 1.0, 0.2], clear: 7.5, flowers: 48 }); p.shadowBox(6.5);
    p.prop("bench", -1.75, 0, 0.0, 1.25, 0.12); const bag = p.prop("beachBag", -1.72, 0.565, 0.05, 1.28, 0.1), top = V(-1.72, 1.02, 0.05); jumpy(p, bag, sound.puff, 0.2, shiny(p, bag, 0.8));
    const E = p.girl("ema", { x: -2.95, z: 0.45, turn: 0.95 }).snap({ laugh: 0.3 }), F = p.girl("frida", { lo: true, x: -0.45, z: 0.65, turn: -0.75 }).snap({ laugh: 0.4 }), U = p.girl("uku", { x: 0.85, z: 1.05, turn: 0.25 }).snap({ laugh: 0.6 }).arms("up"), I = p.girl("isa", { x: 2.15, z: 0.0, turn: -0.2 }).snap({ laugh: 0.4 });
    E.look = F.look = top; ringOn(p, I, 1.5, 0.70);
    // Isa: the spades in one hand, the buckets in the other
    spadeIn(I, "L", "spadePink", { at: [0.02, -0.38, 0.02], up: [0.25, 1, 0] }); spadeIn(I, "L", "spadeBlue", { at: [-0.02, -0.38, -0.02], up: [-0.15, 1, 0] });
    I.arms([0.46, 0.94, 0.16], [0.47, 0.86, 0.12]); const bk = I.hold("R", prop("bucketPink"), { at: [0, -0.40, 0], size: 0.95 }), b2 = prop("bucketBlue"); b2.position.set(0.03, 0.05, 0.01); b2.scale.setScalar(0.93); b2.rotation.y = 0.6;
    p.tap(bk.obj, () => { sound.tick(); shiny(p, bk.obj, 0.2)(); });
    const uB = U.hold("R", prop("bucketBlue"), { at: [0, -0.39, 0], size: 1.05 }); p.tap(uB.obj, () => { sound.tick(); U.hop(0.3); });
    // Ema: a towel, another towel, the sun cream: from her hands into the bag, where they stay and peep out
    const v = V(0, 0, 0), w = V(0, 0, 0), stay = [["towelRollPink", 0.2, V(-1.90, 1.03, 0.08), [1.1, 0.2, 0.25]], ["towelRollBlue", 2.8, V(-1.56, 1.05, 0.05), [1.15, -0.5, -0.2]], ["suncream", 5.4, V(-1.74, 1.05, 0.22), [0.1, 0.2, -0.12]]];
    p.tick((t) => { const h = [0.2, 2.8, 5.4].some((a) => t > a - 0.6 && t < a + 1.1); E.arm.L = E.arm.R = h ? (t2) => [0.10, 0.93 + 0.03 * sin(t2 * 2), 0.27] : "rest"; if (t > 8) { E.arm.R = "rest"; E.arm.L = "wave"; } });
    for (const [n, t0, end, rot] of stay) {
      const o = p.prop(n, 0, 0, 0, n === "suncream" ? 1.35 : 1.15);
      p.tick((t) => {
        o.visible = t > t0 - 0.6; const k = clamp((t - t0 - 0.7) / 0.75), e = smooth(0, 1, k);
        E.b.handL.getWorldPosition(v); E.b.handR.getWorldPosition(w); v.add(w).multiplyScalar(0.5); v.y -= 0.02;
        o.position.lerpVectors(v, end, e); o.position.y += sin(k * PI) * 0.55; o.rotation.set(rot[0] * e, lerp(-0.6, rot[1], e) , rot[2] * e + (n === "suncream" ? 0 : 1.45 * e) * 0 + sin(k * PI) * 1.2); const s = (n === "suncream" ? 1.35 : 1.15) * smooth(t0 - 0.6, t0 - 0.3, t); o.scale.setScalar(max(0.001, s));
      });
      p.at(t0 + 1.4, () => { p.glitter(end.clone().add(V(0, 0.15, 0.1)), 10, 0.7); bag.scale.setScalar(1.28); });
      p.tap(o, () => { sound.pop(); p.hearts(o.position); });
    }
    p.at(1.2, () => F.arms("clap")).at(3, () => { F.arms("rest", "point"); I.set({ laugh: 0.8 }); }).at(5.6, () => F.arms("cheek")).at(7.4, () => { F.look = null; F.arms("up").set({ laugh: 1 }).twirl(); }).at(9.5, () => F.arms("dress"));
    p.tick((t) => { I.group.rotation.y = -0.2 + 0.25 * sin(t * 1.1); if (t > 3 && t % 2.3 < 0.03) U.hop(0.32); if (t > 8 && t % 5 < 0.03) F.twirl(); });
    p.butterflies(3, 0.6, 2.7, 0.2, 3.2);
    crowd(p, p.scene.children.find((o) => o.name === "castle"));
    return p.tour([[0, -1.5, 1.75, 6.0, -1.7, 1.25, 0.2], [4.4, -1.0, 1.75, 6.2, -1.3, 1.3, 0.2], [8.2, 0.1, 1.85, 8.6, -0.35, 1.45, 0]], 34);
  },

  // ------------------------------------------------------------------ 3
  arrive() {
    const p = new Page("day"); beach(p, { z0: -2.4, seed: 8, boat: [5, -20], clear: 3 }); p.shadowBox(7.5);
    camp(p, 3.7, -0.9, { name: "beachShadeBlue", turn: 0.2 }); p.prop("towelBlue", 3.5, 0, 0.75, 0.95, -0.2); p.prop("deckChair", 5.3, 0, -0.5, 1.05, -0.45);
    const I = isa(p).snap({ laugh: 0.3 }), E = p.girl("emaSwim").snap({ laugh: 0.3 }), F = frida(p).snap({ laugh: 0.6 }), U = p.girl("ukuSwim").snap({ laugh: 1 }).arms("wings");
    ringOn(p, I); I.arms([0.44, 0.92, 0.14], "wave"); walk(p, I, [-6.2, -0.75], [-1.75, -0.6], 0, 5.2, { after: 0.25 }); walk(p, E, [-7.4, 0.25], [-3.0, 0.1], 0, 5.2, { after: 0.45 }); walk(p, F, [-4.6, -0.1], [1.5, -0.45], 0, 4.8, { after: -0.15 });
    const bag = E.hold("R", prop("beachBag"), { at: [-0.03, -0.70, 0], front: [1, 0, 0], size: 0.98 }); p.tap(bag.obj, () => { sound.puff(); shiny(p, bag.obj, 0.4)(); }); E.arms("rest", [0.33, 0.80, 0.06]);
    // Uku runs a great loop, his footprints stay
    const C = new THREE.CatmullRomCurve3([[-3.2, 1.5], [-1.2, 1.75], [1.4, 1.7], [3.1, 1.35], [2.7, 0.85], [1.0, 1.1], [-0.6, 1.25], [-0.25, 1.15]].map(([x, z]) => V(x, 0, z))), T = 9.5, q = V(0, 0, 0), d = V(0, 0, 0), K = (t) => clamp(t / T);
    steps(p, C.points.map((v) => [v.x, v.z]), { size: 0.8, step: 0.3, wide: 0.06, upTo: K }); steps(p, [[-6, -0.1], [-4.6, -0.1], [1.5, -0.45]], { size: 1, upTo: (t) => t / 4.8 }); steps(p, [[-7, -0.72], [-1.75, -0.6]], { size: 1.35, step: 0.36, wide: 0.11, upTo: (t) => t / 5.2 }); steps(p, [[-8, 0.23], [-3.0, 0.1]], { size: 1.2, step: 0.34, wide: 0.09, upTo: (t) => t / 5.2 });
    p.tick((t) => {
      const k = K(t); C.getPointAt(k, q); C.getTangentAt(min(0.999, k), d); U.at.copy(q); U.want.run = k < 1 ? 1 : 0; const a = Math.atan2(d.x, d.z); U.group.rotation.y = k < 1 ? a : lerp(a > 0 ? a : a + 2 * PI, 2 * PI, smooth(T, T + 0.4, t));
      if (k < 1 && t % 0.26 < 0.034) puffs(p, V(q.x, 0.05, q.z), 2, 0.16, 0.5);
    });
    U.extra = (R, me, t) => { if (t > T) { const s = t * 9; R("legL", -0.35 * max(0, sin(s))); R("shinL", 0.8 * max(0, sin(s))); R("legR", -0.35 * max(0, -sin(s))); R("shinR", 0.8 * max(0, -sin(s))); R("spine", 0, 0, 0.08 * sin(s)); } }; // it tickles: from one foot to the other
    p.at(T, () => { U.arms("clap"); }).at(T + 2, () => U.arms("up")).at(5.5, () => { F.arms("up").hop(0.35); I.set({ laugh: 0.8 }); }).at(7.2, () => F.arms("rest", "wave")).at(9, () => { F.look = U.b.head; F.arms("clap").set({ laugh: 1 }); E.look = I.look = U.b.head; });
    toys(p, [["beachBall", 2.55, -0.35, 1.0, 0.3]]);
    const c = crab(p, { x: 4.4, z: 1.6, turn: -0.5, size: 0.85 }); p.tick((t) => { c.group.position.x = 4.2 + 0.3 * sin(t * 0.7); c.walk = abs(cos(t * 0.7)) * 0.8; });
    crowd(p);
    return p.tour([[0, -1.6, 1.7, 7.6, -1.9, 1.15, 0.3], [5, 0.2, 1.8, 8.6, 0.1, 1.3, 0], [10.5, -0.1, 1.55, 7.2, -0.35, 1.18, 0.2]], 34);
  },

  // ------------------------------------------------------------------ 4
  suncream() {
    const p = new Page("day"); beach(p, { z0: -3.2, seed: 11, boat: [6.5, -20], light: [-9.5, -30], clear: 3.2 }); p.shadowBox(6);
    camp(p, -3.0, -1.25, { turn: 0.2 }); p.prop("picnicBlanket", -0.2, 0, 0.15, 1.35, 0.03); p.prop("beachBag", -2.35, 0.03, -0.35, 1.05, 0.4);
    const E = p.girl("emaSwim", { x: -0.98, z: 0.05, turn: 0.95 }).snap({ laugh: 0.3 }), F = frida(p, { x: -0.18, z: 0.62, turn: -0.30 }).snap({ laugh: 0.4 }).arms("rest"), U = p.girl("ukuSwim", { x: 0.95, z: 0.75, turn: -0.25 }).snap({ laugh: 0.5 }).arms("rest"), I = isa(p, { x: 2.15, z: -0.15, turn: -0.30 }).snap({ laugh: 0.3 });
    kneel(E, (t) => smooth(4.8, 5.4, t) * (1 - smooth(8.6, 9.2, t)), 0.06);
    const bot = E.hold("L", prop("suncream"), { at: [0, -0.12, 0.02], size: 1.05 }); p.tap(bot.obj, () => { sound.squeak(); shiny(p, bot.obj, 0.2)(); });
    // white dabs on the tips of the noses, one after the other
    const dabs = {}, dab = (d, k = 1) => { const o = prop("creamDab"); d.b.head.add(o); o.position.set(0, 0.134, 0.215).multiplyScalar(HEAD[d.who]); o.scale.setScalar(0.001); dabs[d.who] = o; o.userData.k = k; p.tap(o, () => { sound.squeak(); p.hearts(d.headPos()); }); return o; };
    for (const d of [F, U, I, E]) dab(d, HEAD[d.who]); const put = (d) => { const t0 = p.t, o = dabs[d.who]; p.tick((t) => { const k = clamp((t - t0) / 0.35); o.scale.setScalar(max(0.001, o.userData.k * (k + 0.35 * sin(k * PI)))); }); d.set({ wow: 0, laugh: 1 }); p.glitter(d.headPos().add(V(0, 0, 0.2)), 8, 0.5); };
    const v = V(0, 0, 0), touch = (d, r = 0.035) => (q) => { NOSE(d, 0.05)(q); q.x += r * cos(p.t * 7); q.y += r * sin(p.t * 7); };
    E.arms([0.20, 0.86, 0.20], [0.2, 0.9, 0.25]);
    p.at(0.6, () => { E.arm.R = to(E, "R", touch(F)); E.look = F.b.head; F.look = E.b.head; F.set({ laugh: 0.2 }); }).at(1.5, () => F.set({ wow: 0.7 })).at(2.2, () => put(F)).at(3.6, () => { E.arm.R = [0.2, 0.9, 0.25]; F.look = null; F.arms("rest", "cheek"); });
    // she turns to Uku; Isa does his own
    p.tick((t) => { const k = smooth(4.2, 5.2, t); E.at.set(lerp(-0.98, 0.28, k), 0, lerp(0.05, 0.02, k)); E.want.walk = t > 4.2 && t < 5.2 ? 1 : 0; E.group.rotation.y = lerp(0.95, 0.70, k) + smooth(8.8, 9.6, t) * -0.65; F.at.x = lerp(-0.18, -0.95, smooth(3.9, 4.9, t)); F.want.walk = t > 3.9 && t < 4.9 ? 1 : 0; });
    p.at(5.4, () => { E.arm.R = to(E, "R", touch(U, 0.03)); E.look = U.b.head; U.look = E.b.head; U.set({ wow: 0.6 }); }).at(6.8, () => put(U)).at(8.2, () => { E.arm.R = "rest"; U.look = null; U.arms("up"); U.hop(0.3); });
    p.at(3.2, () => { I.arm.R = to(I, "R", (q) => { NOSE(I, 0.05)(q); q.y += 0.02 * sin(p.t * 6); }); }).at(4.6, () => put(I)).at(5.8, () => I.arms("rest", "wave")).at(9.6, () => { E.look = null; E.arm.R = to(E, "R", NOSE(E, 0.04)); }).at(10.4, () => put(E)).at(11.4, () => { E.arms([0.20, 0.86, 0.20], "wave"); F.arms("up").hop(0.3); });
    p.tick((t) => { if (t > 11 && t % 2.4 < 0.03) U.hop(0.28); });
    toys(p, [["beachBall", 3.1, 0.65, 1, 0.3], ["bucketPink", -2.1, 1.1, 1, 0.3]]); crabby(p, 3.0, 1.7);
    crowd(p);
    return p.tour([[0, -0.3, 1.55, 4.9, -0.45, 1.28, 0.2], [3.8, -0.1, 1.55, 5.0, -0.3, 1.28, 0.2], [6.0, 0.55, 1.5, 5.6, 0.45, 1.18, 0.2], [9.5, 0.4, 1.65, 7.0, 0.35, 1.3, 0]], 34);
  },

  // ------------------------------------------------------------------ 5
  sandcastle() {
    const p = new Page("day"); beach(p, { z0: -3.3, seed: 15, boat: [6, -21], clear: 3.4 }); p.shadowBox(6);
    const C = castle(p, 0.1, -0.25, 1.28, { grown: 0 }), k = C.k, F = frida(p, { x: -2.15, z: 0.45, turn: 0.6 }).snap({ laugh: 0.5 }), I = isa(p, { x: 2.5, z: 0.15, turn: -0.6 }).snap({ laugh: 0.3 });
    kneel(I, (t) => 1 - smooth(9.2, 9.9, t), 0.16); const sp = spadeIn(F, "R", "spadePink", { size: 1.1 }), bk = I.hold("L", prop("bucketBlue"), { at: [0, -0.40, 0.02], size: 0.8 }); F.look = I.look = V(0.1, 1.1, 1.5);
    p.tap(sp.obj, () => { sound.crunch(); shiny(p, sp.obj, 0.2)(); }); p.tap(bk.obj, () => { sound.tick(); shiny(p, bk.obj, 0.2)(); });
    // moat and mound, wall, the four towers, the highest one, the flag
    const grow = (n, t0, d = 0.8) => { p.tick((t) => { k[n] = smooth(t0, t0 + d, t); }); p.at(t0 + d * 0.75, () => { const h = C.parts[n].userData.home, a = C.group.localToWorld(h.clone().add(V(0, 0.1, 0.3))); if (n !== "flag") puffs(p, a, 7, 0.36); else p.glitter(a, 30, 1.6); }); };
    [["moat", -0.8, 1.0], ["wall", 0.8, 1.0], ["t3", 2.0], ["t1", 2.6], ["t4", 3.4], ["t2", 4.0], ["keep", 5.2, 1.0], ["water", 6.8, 1.2], ["flag", 8.4, 0.5]].forEach((a) => grow(...a));
    p.tick((t) => { const h = C.parts.flag, d = smooth(8.4, 9.0, t); h.position.y = 1.27 + (1 - d) * 0.6; });
    F.arms("hold", (t) => t < 5 ? [0.22, 0.82 + 0.10 * sin(t * 5), 0.24] : [0.24, 0.80, 0.14]); I.arms((t) => [0.18, 0.93 + 0.08 * sin(t * 4), 0.30], (t) => [0.16, 0.86 + 0.06 * sin(t * 4 + 2), 0.31]);
    F.extra = (R, me, t) => { const a = t < 5 ? 0.5 + 0.5 * sin(t * 5) : 0; R("spine", 0.10 + 0.18 * a); };
    p.tick((t) => { if (t < 5 && t % 1.257 < 0.034) puffs(p, V(-1.55, 0.1, 0.75), 4, 0.25, 0.8); });
    p.at(5.0, () => { F.arms("out", [0.24, 0.80, 0.14]); F.extra = null; }).at(8.9, () => { F.arms("high", [0.30, 1.18, 0.16]).set({ laugh: 1 }).hop(0.35); }).at(9.9, () => { I.arms("hip", "wave").set({ laugh: 1 }); }).at(11, () => F.arms("wave", [0.24, 0.80, 0.14]));
    p.tick((t) => { if (t > 9 && t % 2.3 < 0.03) F.hop(0.3); if (t > 9 && t % 1.4 < 0.03) p.glitter(V(0.4 + Math.random() - 0.5, 1.9, 0.3), 5, 0.6); });
    toys(p, [["bucketPink", -1.55, 1.75, 1.05, 0.4], ["spadeBlue", 1.75, 1.45, 1.05, 0.5, -0.2]]); p.prop("sandHeap", -1.35, 0, 1.0, 0.45, 0.3); [[-0.45, 1.45, 0.9], [-0.05, 1.55, 0.8]].forEach(([x, z, s]) => jumpy(p, p.prop("sandPie", x, 0, z, s), sound.bump, 0.15)); crabby(p, 0.95, 1.5, 0.7);
    return p.tour([[0, -0.8, 1.9, 6.6, -0.25, 0.72, 0], [5, 0.4, 1.95, 6.8, 0.2, 0.85, 0], [8.4, 0.45, 1.75, 6.5, 0.2, 0.98, 0], [11, 0.1, 1.85, 7.2, 0.1, 1.12, 0]], 34);
  },

  // ------------------------------------------------------------------ 6
  wave() {
    const p = new Page("day"), S = beach(p, { z0: -2.7, seed: 19, boat: [6, -22], clear: 3.2 }), HIT = 3.3; p.shadowBox(6.5);
    const C = castle(p, 0.35, -0.55, 1.12), sl = p.prop("sandSlump", 0.35, 0, -0.55, 1.12), F = frida(p, { x: -1.75, z: 0.75, turn: 0.45 }).snap({ laugh: 0.4 }).arms("clap"), I = isa(p, { x: 2.65, z: 0.35, turn: -0.5 }).snap({ laugh: 0.3 }).arms("hip", "point"); F.look = V(0.3, 0.9, -0.5); I.look = F.look;
    p.tap(sl, () => { sound.crunch(); puffs(p, V(0.35, 0.5, 0.2), 10, 0.4); }); const { uCrest, uCrestZ, uFlood, uFront, uWetZ } = S.U;
    p.tick((t) => {
      // the big wave rolls in, breaks over the castle, runs up the sand and back
      uCrestZ.value = lerp(-17, -0.9, clamp(t / HIT) ** 1.15) + max(0, t - HIT) * 2.2; uCrest.value = 1.05 * smooth(0.2, 2.2, t) * (1 - smooth(HIT - 0.05, HIT + 0.75, t));
      const f = t < HIT - 0.5 ? 0 : t < HIT + 1.0 ? smooth(HIT - 0.5, HIT + 1.0, t) : 1 - smooth(HIT + 1.6, HIT + 5.0, t); uFlood.value = 0.17 * smooth(0, 0.25, f); uFront.value = lerp(-3.2, 1.75, f); uWetZ.value = t > HIT ? max(uWetZ.value, uFront.value + 0.1) : -99;
      const m = smooth(HIT, HIT + 2.4, t); // the towers sink and lean, the heap of wet sand stays
      for (const n in C.parts) { const o = C.parts[n], h = o.userData.home; if (n === "flag") { const u = smooth(HIT, HIT + 1.2, t); o.position.set(h.x + 0.95 * u, lerp(h.y, 0.13, u) + sin(u * PI) * 0.5, h.z + 1.0 * u); o.rotation.z = -1.35 * u; continue; } C.k[n] = max(0, 1 - smooth(HIT + (n === "keep" ? 0.35 : 0), HIT + 1.7 + (n === "keep" ? 0.7 : 0), t)); o.rotation.z = 0.35 * m * (h.x > 0 ? -1 : 1) * (n[0] === "t" ? 1 : 0); }
      sl.visible = m > 0.02; sl.scale.set(1.12 * lerp(0.75, 1, m), 1.12 * max(0.01, smooth(0.05, 0.8, m)), 1.12 * lerp(0.75, 1, m));
    });
    p.at(HIT - 1.1, () => { F.set({ wow: 1, laugh: 0 }).arms("cheek"); I.set({ wow: 0.8, laugh: 0 }).arms("out"); });
    p.at(HIT, () => { for (const [x, z, n, q] of [[0.3, -0.4, 34, 1.7], [-0.6, -0.2, 22, 1.4], [1.2, -0.2, 22, 1.4], [0.3, 0.3, 18, 1.1]]) drops(p, V(x, 0.5, z), n, q, 1.5); F.hop(0.4); I.hop(0.25); F.arms("up"); I.arms("up"); }).at(HIT + 0.5, () => { drops(p, V(-1.6, 0.2, 0.9), 14, 0.9); drops(p, V(2.5, 0.2, 0.6), 14, 0.9); }).at(HIT + 1.7, () => { F.set({ wow: 0, laugh: 1 }).arms("clap"); I.set({ wow: 0, laugh: 0.8 }).arms("hip", "cheek"); });
    // "let's build a new one!": she fetches the bucket and turns out the first tower
    const pie = p.prop("sandPie", -0.62, 0, 1.45, 1.25), b = p.prop("bucketPink", 0, 0, 0, 1.05); pie.visible = false; jumpy(p, pie, sound.bump, 0.15);
    p.at(HIT + 3.0, () => { F.look = null; F.set({ talk: 1 }).arms("up").hop(0.35); }).at(HIT + 4.6, () => { F.set({ talk: 0, laugh: 0.7 }); F.look = V(-0.3, 0.85, 2.6); });
    walk(p, F, [-1.75, 0.75], [-1.12, 1.30], HIT + 4.4, HIT + 5.2, { after: 0.9 }); p.tick((t) => { if (t < HIT + 4.35) F.group.rotation.y = 0.45 - 0.35 * smooth(HIT + 2.6, HIT + 3.2, t); });
    kneel(F, (t) => smooth(HIT + 5.3, HIT + 5.9, t), 0.10);
    const h0 = V(-2.25, 0, 1.3), h1 = V(-0.62, 0.02, 1.45), tb = HIT + 5.9; b.position.copy(h0);
    p.tick((t) => { const u = smooth(tb, tb + 0.7, t), dn = smooth(tb + 0.7, tb + 1.0, t), up = smooth(tb + 2.0, tb + 2.6, t), back = smooth(tb + 2.6, tb + 3.2, t); b.position.lerpVectors(h0, h1, u * (1 - back)); b.position.y += 0.55 * u * (1 - dn) * (1 - back) + 0.27 * dn * (1 - back) + 0.45 * up * (1 - back); b.rotation.x = PI * u * (1 - back); pie.visible = t > tb + 1.9; });
    p.tick((t) => { if (t > tb && t < tb + 2.7) F.arms(to(F, "L", (v) => v.copy(b.position).add(V(0.13, b.rotation.x > 1.6 ? -0.16 : 0.2, 0.05))), to(F, "R", (v) => v.copy(b.position).add(V(-0.14, b.rotation.x > 1.6 ? -0.16 : 0.2, 0.05)))); });
    p.at(tb + 2.7, () => { F.arms("clap").set({ laugh: 1 }); F.look = null; p.glitter(V(-0.62, 0.35, 1.5), 22, 1); });
    toys(p, [["spadeBlue", 1.75, 1.4, 1.05, 0.5, -0.2]]);
    return p.tour([[0, 0.3, 2.1, 7.0, 0.3, 1.0, -0.6], [HIT, 0.4, 2.0, 7.6, 0.35, 1.15, -0.4], [HIT + 3, 0.1, 1.85, 7.0, 0.1, 1.1, 0], [HIT + 6.5, 0.1, 1.75, 6.9, 0.15, 1.0, 0.2]], 34);
  },

  // ------------------------------------------------------------------ 7
  crab() {
    const p = new Page("day"); beach(p, { z0: -3.0, seed: 23, boat: [6.5, -21], clear: 3 }); p.shadowBox(5.5);
    const rk = p.prop("beachRock", -2.2, 0, -0.15, 1.3, 0.1); p.tap(rk, () => { sound.knock(); puffs(p, V(-2.2, 0.1, 0.5), 8, 0.35); });
    const c = crab(p, { x: -2.45, z: 0.55, turn: 0.1, size: 0.85 }), U = p.girl("ukuSwim", { x: -1.0, z: -0.35, turn: 0 }).snap({ wow: 0.5 }).arms("rest"), F = frida(p, { x: 2.75, z: -0.25, turn: -0.6 }).snap({ laugh: 0.4 }).arms("rest"); F.look = c.b.body; U.look = c.b.body;
    const heap = p.prop("sandHeap", 1.72, 0, 0.35, 1.0), FALL = 8.4; jumpy(p, heap, sound.crunch, 0.05);
    // it peeps out, walks sideways to the right, waits, and walks on
    const X = (t) => t < 1.6 ? lerp(-2.62, -2.3, smooth(0.4, 1.4, t)) : t < 5 ? lerp(-2.3, -0.15, smooth(1.6, 5, t)) : t < 5.8 ? -0.15 : t < 9 ? lerp(-0.15, 0.55, smooth(5.8, 7.6, t)) : 0.55 + 0.35 * sin((t - 9) * 0.9);
    let x0 = X(0); p.tick((t, dt) => { const x = X(t); c.walk = clamp(abs(x - x0) / max(dt, 0.001) * 3); x0 = x; const o = smooth(0.3, 1.5, t); c.group.position.set(x, 0.0, lerp(0.35, 1.25, o)); c.group.scale.setScalar(lerp(0.65, 0.88, o)); });
    steps(p, [[-2.2, 1.02], [0.5, 1.02]], { size: 0.26, step: 0.09, wide: 0.09, upTo: (t) => (X(t) + 2.2) / 2.7 });
    p.at(1.4, () => { U.set({ wow: 0.9 }).arms("cheek"); c.look = [0.25, 0]; }).at(3, () => { U.set({ wow: 0, laugh: 0.6 }).arms("rest", "point"); }).at(5, () => { U.look = null; U.arms((t) => [0.38, 1.02 + 0.05 * sin(t * 8), 0.14]); c.wave = 1; });
    // Uku tries it as well: side steps with his hands up like claws, then he tips over into the soft sand
    p.tick((t) => {
      const k = clamp((t - 5.4) / (FALL - 5.4)), e = lerp(k, smooth(0, 1, k), 0.4), f = clamp((t - FALL) / 0.55);
      U.at.set(lerp(-1.0, 1.35, e) + 0.30 * f, 0.16 * smooth(0.3, 1, f) + 0.45 * sin(f * PI), -0.35 + 0.62 * e + 0.15 * f); U.want.slide = t > FALL ? 1 : 0; U.group.rotation.z = -0.55 * sin(f * PI);
    });
    U.extra = (R, me, t) => { const k = smooth(5.3, 5.6, t) * (1 - smooth(FALL - 0.1, FALL + 0.1, t)); if (k > 0) { const s = sin(t * 9); R("legL", 0, 0, k * (0.22 + 0.22 * s)); R("legR", 0, 0, -k * (0.22 - 0.22 * s)); R("shinL", 0.3 * k); R("shinR", 0.3 * k); me.body.position.y += k * (0.05 * abs(cos(t * 9)) - 0.02); me.body.rotation.z += k * 0.10 * s; } };
    p.at(FALL, () => { U.set({ wow: 1, laugh: 0 }).arms("up"); }).at(FALL + 0.5, () => { puffs(p, V(1.7, 0.2, 0.7), 26, 0.55, 1.7); U.set({ wow: 0, laugh: 1 }).arms("rest"); }).at(FALL + 1.6, () => { U.arms("up"); U.look = c.b.body; F.arms("clap").set({ laugh: 1 }); c.laugh = 1; c.jump(); });
    p.at(3.4, () => F.arms("rest", "point")).at(6, () => F.set({ laugh: 0.8 }).arms("cheek")).at(FALL, () => F.set({ wow: 0.7 })).at(FALL + 1, () => F.set({ wow: 0 }));
    p.tick((t) => { if (t > 10.5 && t % 2.6 < 0.03) c.jump(); if (t > 10.5) U.arm.L = U.arm.R = t % 4 < 2 ? "up" : (t2) => [0.38, 1.02 + 0.05 * sin(t2 * 8), 0.14]; });
    toys(p, [["bucketPink", 3.45, 0.55, 1.05, 0.2]]); jumpy(p, p.prop("seaStar", -0.9, 0.0, 1.75, 1.5, 0.3), sound.squeak, 0.25); jumpy(p, p.prop("seaConch", 2.4, 0, 1.6, 1.3, 0.4), sound.chime, 0.2);
    return p.tour([[0, -1.9, 1.05, 3.1, -1.8, 0.45, 0.4], [2.2, -1.4, 1.2, 4.2, -1.2, 0.62, 0.2], [6, 0.1, 1.45, 6.2, 0.15, 0.85, 0], [10, 0.75, 1.35, 5.3, 0.85, 0.72, 0.1]], 34);
  },

  // ------------------------------------------------------------------ 8
  swim() {
    const p = new Page("day"), S = beach(p, { z0: 4.4, seed: 27, boat: [4.5, -15], light: [-9.5, -31], shells: 0, sun: [-15, 14] }); p.shadowBox(6); S.calm = 0.5;
    const g = p.add(new THREE.Group()), rg = prop("swimRing"), F = frida(p).snap({ laugh: 0.7 }), I = isa(p, { x: 1.75, z: -0.55, turn: -0.65 }).snap({ laugh: 0.5 }), v = V(0, 0, 0);
    rg.scale.setScalar(1.12); g.add(rg); p.tap(rg, () => { sound.squeak(); drops(p, g.position.clone().add(V(0, 0.1, 0.4)), 10, 0.8); });
    // she lies on the water behind the ring, arms over it, legs kicking
    g.add(F.group); F.group.rotation.order = "YXZ"; F.group.rotation.set(0.86, PI / 2, 0); F.group.position.set(-1.27, -0.40, 0); F.look = V(0.6, 1.0, 8);
    F.arms(to(F, "L", (q) => g.localToWorld(q.set(-0.16, 0.19, -0.38))), to(F, "R", (q) => g.localToWorld(q.set(-0.16, 0.19, 0.38)))); F.snap();
    F.extra = (R, me, t) => { const s = t * 11; R("legL", 0.10 + 0.42 * sin(s)); R("legR", 0.10 - 0.42 * sin(s)); R("shinL", 0.25 + 0.3 * max(0, -sin(s + 0.6))); R("shinR", 0.25 + 0.3 * max(0, sin(s + 0.6))); R("footL", 0.7); R("footR", 0.7); R("spine", -0.12); R("chest", -0.12); R("head", -0.50, -0.25, 0.05 * sin(t * 2)); };
    p.tick((t) => {
      const x = -0.25 + 0.55 * sin(t * 0.33), z = 0.75; g.position.set(x, seaY(x, z) + 0.06, z); g.rotation.set(0.04 * sin(t * 1.3), -0.85 + 0.10 * sin(t * 0.4), 0.05 * sin(t * 1.7)); g.updateMatrixWorld(true);
      if (t % 0.13 < 0.034) { g.localToWorld(v.set(-1.45, -0.02, (Math.random() - 0.5) * 0.4)); drops(p, v, 4, 0.62); } if (t % 1.1 < 0.033) ring(p, v.x, v.z, 0.8); if (t % 1.7 < 0.033) ring(p, x + 0.2, z, 1.0);
      I.at.set(1.70 + 0.10 * sin(t * 0.5), sandY(1.7, -0.55) - 0.12, -0.35);
      if (t % 1.5 < 0.033) ring(p, I.at.x, I.at.z, 0.9);
    });
    // Isa walks beside, a hand on the ring
    I.arms((t) => [0.40, 0.92 + 0.03 * sin(t * 2), 0.12], to(I, "R", (q) => g.localToWorld(q.set(0.42, 0.20, -0.18)))); I.look = F.b.head; p.at(4.5, () => { I.set({ laugh: 1 }); I.arm.L = "wave"; }).at(8, () => { I.look = null; F.look = null; }).at(10, () => { I.arm.L = (t) => [0.40, 0.92, 0.12]; });
    p.at(2.3, () => { F.set({ laugh: 1 }); for (let i = 0; i < 3; i++) { g.localToWorld(v.set(-1.45, 0, (i - 1) * 0.2)); drops(p, v, 14, 1.15); } });
    const G = gull(p, { size: 1.15, turn: -0.5 }); p.tick((t) => { const x = -3.1, z = -1.6; G.group.position.set(x + 0.2 * sin(t * 0.3), seaY(x, z) - 0.14 * 1.15 + 0.0, z); G.group.rotation.z = 0.06 * sin(t * 1.4); }); G.look = [0.6, 0]; p.at(5, () => { G.call = 1; }).at(6.4, () => { G.call = 0; });
    const b = p.prop("buoy", 4.3, 0, -3.4, 1.0); let tb = -9; p.tap(b, () => { tb = p.t; sound.bells(); ring(p, 4.3, -3.4, 1.4); }); p.tick((t) => { const k = max(0, 1 - (t - tb) / 2); b.position.y = seaY(4.3, -3.4) - 0.08; b.rotation.set(0.1 * sin(t * 1.2), 0, 0.12 * sin(t * 1.5) + 0.5 * k * sin((t - tb) * 7)); });
    p.tick((t) => { if (t % 3 < 0.03) p.glitter(V(-0.3, 0.6, 1.1), 6, 0.6); });
    return p.cam([-0.9, 1.35, 5.3, -0.15, 0.55, 0], [0.3, 1.45, 5.7, 0.25, 0.62, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 9
  buried() {
    const p = new Page("day"); beach(p, { z0: -3.4, seed: 31, boat: [6, -21], clear: 3.4 }); p.shadowBox(5.5);
    const Y = 0.05, U = p.girl("ukuSwim", { onTap: (d) => { sound.giggle(d.voice); p.hearts(d.headPos()); d.wiggle = p.t; return false; } }).snap({ laugh: 0.8 }); U.lie(0.70, Y + 0.09, 0.55, 0.42); U.arms([0.22, 0.72, 0.05]).snap();
    const B = p.prop("sandBlanket", 0.24, 0, 0.52, 0.80), FULL = 5.6; let was = 0;
    p.tick((t) => { const k = smooth(0.3, FULL, t), w = t - (U.wiggle ?? -9) < 1 ? sin((t - U.wiggle) * 26) * 0.012 : 0; B.scale.set(0.80, 0.80 * lerp(0.05, 1.0, k) + w, 0.80 * lerp(0.75, 1, k)); B.rotation.z = w * 0.5; B.visible = k > 0.01; });
    // a pillow of sand under his head
    p.prop("sandHeap", -0.62, -0.02, 0.50, 0.55);
    U.extra = (R, me, t) => { R("head", 0.12, -0.62 + 0.15 * sin(t * 0.9), 0.06 * sin(t * 6) * U.now.laugh); };
    const E = p.girl("emaSwim", { x: 0.85, z: -0.55, turn: -0.12 }).snap({ laugh: 0.4 }); kneel(E, 1, 0.05); const sp = E.hold("R", prop("spadeBlue"), { at: [0.02, -0.40, 0.03], up: [0.25, 1, -0.35], size: 0.95 }); E.look = near(p, U.b.head, 1.25, 1.6);
    p.tap(sp.obj, () => { sound.crunch(); shiny(p, sp.obj, 0.2)(); });
    E.arms((t) => t < FULL ? [0.16, 0.84 + 0.07 * sin(t * 5.2), 0.33] : [0.14, 0.80, 0.30], (t) => t < FULL ? [0.20 + 0.10 * sin(t * 2.6), 0.95 + 0.12 * sin(t * 5.2), 0.32] : [0.26, 0.86, 0.2]);
    p.tick((t) => { if (t < FULL && t % 0.6 < 0.034) puffs(p, V(0.3 + 0.55 * sin(t * 2.6), 0.42, 0.45), 6, 0.30, 0.8); });
    const F = frida(p, { x: -1.75, z: -0.25, turn: 0.75 }).snap({ laugh: 0.5 }), bk = F.hold("L", prop("bucketPink"), { at: [0, -0.40, 0.02], size: 1.0 }); F.look = U.b.head; F.arms([0.20, 0.97, 0.26], "rest"); p.tap(bk.obj, () => { sound.tick(); shiny(p, bk.obj, 0.2)(); });
    p.at(2, () => F.arms([0.20, 0.97, 0.26], "point")).at(FULL, () => { U.set({ laugh: 1 }); F.set({ laugh: 1 }).arms([0.24, 0.80, 0.2], "cheek"); E.set({ laugh: 1 }); E.look = null; p.glitter(V(0.2, 0.5, 0.7), 22, 1.1); }).at(FULL + 2.4, () => { F.hop(0.25); F.arms([0.24, 0.80, 0.2], "wave"); }).at(FULL + 3.4, () => { U.set({ wow: 0.6, laugh: 0 }); }).at(FULL + 4, () => U.set({ wow: 0, laugh: 1 }));
    const c = crab(p, { x: 2.3, z: 1.25, turn: -0.35, size: 0.9 }); p.tick((t) => { const x = lerp(3.4, 1.55, smooth(7, 11, t)); c.walk = t > 7 && t < 11 ? 1 : 0; c.group.position.x = x; c.wave = t > 11 ? 1 : 0; c.laugh = t > 11 ? 1 : 0; }); c.look = [-0.2, 0];
    toys(p, [["beachBall", -2.65, 0.35, 0.95, 0.4]]); camp(p, 3.6, -1.5, { name: "beachShadeBlue", turn: 0.1 });
    return p.tour([[0, 0.3, 2.2, 5.9, 0.1, 0.75, 0], [FULL, 0, 2.1, 5.4, 0, 0.72, 0.1], [FULL + 1.8, -0.3, 1.6, 4.55, -0.25, 0.78, 0.2], [FULL + 5.2, -0.2, 1.8, 5.0, -0.1, 0.74, 0.2]], 34);
  },

  // ------------------------------------------------------------------ 10
  lunch() {
    const p = new Page("day"); beach(p, { z0: -3.5, seed: 35, boat: [7, -22], clear: 3.6 }); p.shadowBox(6);
    camp(p, -0.35, -1.05, { s: 1.08, lean: 0.03 }); p.prop("picnicBlanket", -0.25, 0, 0.15, 1.25); const bs = p.prop("picnicBasket", 0.05, 0.02, -0.35, 0.95, 0.2); jumpy(p, bs, sound.puff, 0.2, shiny(p, bs, 0.5)); p.prop("beachBag", -2.75, 0, -0.75, 1.05, 0.3);
    const sit = (n, x, z, a, o = {}) => (n === "frida" ? frida(p, { x, y: 0.03, z, turn: a, ...o }) : n === "isa" ? isa(p, { x, y: 0.03, z, turn: a, ...o }) : p.girl(`${n}Swim`, { x, y: 0.03, z, turn: a, ...o })).snap({ slide: 1, laugh: 0.2 });
    const quiet = { onTap: (d) => { sound.giggle(d.voice); p.hearts(d.headPos()); d.set({ laugh: 1 }); return false; } };
    const E = sit("ema", -2.0, -0.05, 0.6, quiet), U = sit("uku", -0.98, 0.38, 0.15, quiet), I = sit("isa", 1.42, -0.55, -0.15, quiet), F = sit("frida", 0.68, 0.42, 0.0, quiet);
    const sw = (d, side, s) => { const it = d.hold(side, prop("sandwich"), { at: [side === "L" ? -0.055 : 0.055, 0.015, 0.045], size: s, up: [0, 0.96, -0.28], front: [0, 0.28, 0.96] }); p.tap(it.obj, () => { sound.munch(); p.hearts(it.obj.getWorldPosition(V(0, 0, 0)), "❤️", 2); }); return it; };
    for (const d of [E, U, I]) { sw(d, "R", 0.95); d.arm.L = [0.27, 0.62, 0.10]; const f = eat(d, "R"); p.tick(f); }
    sw(F, "R", 1.15); const f = eat(F, "R", { slow: 3.6 }), COME = 3.0, CALL = 5.2; F.arm.L = [0.10, 0.86, 0.27];
    for (const [n, x, z, s] of [["glassJuice", -0.35, 0.82, 1.1], ["glassJuice", 1.25, 0.72, 1.1], ["sandwich", -0.02, 0.55, 1.1], ["sandwich", 0.18, 0.74, 1.05]]) { const o = p.prop(n, x, 0.035, z, s, x * 3); jumpy(p, o, n === "sandwich" ? sound.munch : sound.clink, 0.15); }
    // the seagull lands, comes closer in little steps, calls, stretches its neck; Frida holds on
    const G = gull(p, { size: 1.45 }), a = V(5.6, 3.4, -2.5), b = V(2.95, 0, 0.75), c = V(2.15, 0, 0.85), P = G.group.position;
    p.tick((t) => {
      const k = smooth(COME - 1.8, COME, t), w = smooth(COME + 0.6, CALL - 0.3, t); G.fly = t < COME; G.flap = t > COME - 0.7 ? 1.3 : 0.6;
      if (t < COME) { P.lerpVectors(a, b, k); P.y = a.y * (1 - k) ** 1.4 + 0.02; } else P.lerpVectors(b, c, w); G.walk = t > COME + 0.6 && t < CALL - 0.3 ? 1 : 0; G.group.rotation.y = -1.25 + 0.35 * smooth(CALL + 3, CALL + 4, t); G.call = (t > CALL && t < CALL + 1.7) || (t > CALL + 5 && t < CALL + 6.4) ? 1 : 0;
      G.tilt = t > CALL + 2 ? 0.35 * sin(t * 1.3) : 0; G.look = [0, t > CALL + 2 ? -0.1 : 0]; if (t > CALL + 3 && t % 2.9 < 0.03) G.jump();
      if (t < CALL) f(t);
    });
    p.at(COME, () => { puffs(p, V(b.x, 0.05, b.z), 8, 0.3); F.look = G.b.head; U.look = G.b.head; }).at(CALL, () => { F.set({ wow: 0.9, chew: 0, laugh: 0 }); F.arms([0.03, 0.92, 0.24], [0.10, 0.92, 0.24]); }).at(CALL + 1.3, () => { F.look = null; F.set({ wow: 0, laugh: 0.7 }); }).at(CALL + 4.4, () => { F.set({ laugh: 1 }); U.set({ laugh: 1 }); });
    F.extra = (R, me, t) => { const k = smooth(CALL, CALL + 0.5, t); R("spine", -0.10 * k, 0.30 * k, 0.16 * k + 0.03 * k * sin(t * 5)); }; // she leans away from it
    p.at(CALL + 1.5, () => { I.look = G.b.head; E.look = G.b.head; });
    toys(p, [["beachBall", 3.5, -0.8, 1, 0.2]]);
    crowd(p);
    return p.tour([[0, -0.5, 1.75, 6.9, -0.4, 1.02, 0], [COME, 0.3, 1.65, 6.9, 0.35, 1.0, 0], [CALL + 0.3, 1.2, 1.25, 4.9, 1.2, 0.66, 0.3], [CALL + 4.5, 0.6, 1.55, 6.8, 0.42, 0.92, 0.1]], 34);
  },

  // ------------------------------------------------------------------ 11
  shells() {
    const p = new Page("day"), S = beach(p, { z0: -1.9, seed: 39, boat: [5.5, -21], shells: 90, clear: 1.9 }), r = rand(5); p.shadowBox(5);
    const F = frida(p, { x: -0.55, z: 0.25, turn: 0.35 }).snap({ laugh: 0.4 }), U = p.girl("ukuSwim", { x: 1.25, z: 0.35, turn: -0.35 }).snap({ laugh: 0.4 });
    const TAKE = 5.4, bk = p.prop("bucketPink", 0.42, 0, 0.85, 1.25, 0.2); jumpy(p, bk, sound.tick, 0.2, shiny(p, bk, 0.4));
    kneel(F, (t) => 1 - smooth(TAKE + 1.0, TAKE + 1.6, t), 0.08); kneel(U, 1, 0.08);
    // one after the other into the bucket: from the sand to the hand, over the rim
    const v = V(0, 0, 0), items = [["shellCream", U, "R", 1.0, 0.78, 1.25], ["pebbleBlue", F, "L", -0.1, 0.95, 1.4], ["shellPeach", U, "R", 1.35, 1.0, 1.25], ["pebbleRose", F, "L", 0.05, 0.72, 1.4], ["seaConch", U, "R", 1.65, 0.9, 1.0], ["shellLilac", U, "R", 1.15, 1.05, 1.3], ["pebbleWhite", U, "R", 1.4, 0.82, 1.5], ["shellPeach", U, "R", 1.0, 0.95, 1.2]];
    const eyes = []; const T0 = (i) => 0.4 + i * 1.55 + (i > 3 ? 1.5 : 0);
    items.forEach(([n, d, side, x, z, s], i) => {
      const o = p.prop(n, x, 0.01, z, s, r() * 6), t0 = T0(i), E_ = (eyes[i] = near(p, o, 0.85, 1.5)), end = V(0.42 + (r() - 0.5) * 0.15, 0.30 + 0.012 * i, 0.85 + (r() - 0.5) * 0.12); p.tap(o, () => { sound.chime(); shiny(p, o, 0.05)(); });
      p.tick((t) => { const k = clamp((t - t0) / 1.2); if (k <= 0) return; const e = smooth(0, 1, k); o.position.set(lerp(x, end.x, e), lerp(0.01, end.y, e) + sin(k * PI) * 0.42, lerp(z, end.z, e)); o.rotation.x = k * 5; });
      p.tick((t) => { if (t > t0 - 0.55 && t < t0 + 1.15) { d.arm[side] = to(d, side, (q) => q.copy(o.position).add(V(0, 0.06, -0.02))); d.look = eyes[i]; } else if (t > t0 + 1.15 && t < t0 + 1.25) { d.arm[side] = "hold"; p.glitter(end, 3, 0.4); } });
    });
    F.arms("hold", "hold"); U.arms("hold", "hold"); p.at(T0(7) + 1.6, () => { U.look = null; U.arms("clap").set({ laugh: 1 }); });
    // the prettiest of all: she lifts it out of the sand, holds it up, it gleams
    const pk = p.prop("shellPink", -0.95, 0.02, 0.98, 1.35, 0.4), q0 = pk.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.35, 0, 0.0)), glow = p.puff(0, 0, 0, 0.9, "#ffb0d6", 0, true); p.jewels(pk, 3, { r: 0.09, y: 0.04, size: 0.17 });
    p.tap(pk, () => { sound.magic(); shiny(p, pk, 0.05)(); });
    p.at(TAKE - 0.8, () => { F.look = near(p, pk, 0.35, 0.8); F.set({ wow: 0.8, laugh: 0 }); F.arm.R = to(F, "R", (q) => q.copy(pk.position).add(V(0, 0.05, -0.03))); }).at(TAKE + 0.1, () => { F.arm.R = [0.17, 1.06, 0.27]; }).at(TAKE + 1.7, () => { F.arm.R = [0.27, 1.20, 0.19]; F.arm.L = "dress"; F.set({ wow: 0, laugh: 1 }); p.glitter(pk.position.clone(), 34, 1.4); });
    p.tick((t) => { if (t > TAKE) { const k = smooth(TAKE, TAKE + 0.4, t); F.b.handR.getWorldPosition(v); v.add(V(0, 0.115, 0.03)); pk.position.lerp(v, k); pk.quaternion.slerpQuaternions(q0, q1, k); pk.scale.setScalar(1.35 + 0.15 * smooth(TAKE + 1, TAKE + 2, t)); glow.position.copy(pk.position); glow.position.z -= 0.05; glow.material.opacity = (0.45 + 0.12 * sin(t * 3)) * smooth(TAKE + 1, TAKE + 2, t); if (t > TAKE + 1.2) F.look = t > TAKE + 3 ? null : pk; } });
    p.at(TAKE + 4.6, () => { F.twirl(); }).at(TAKE + 6, () => { F.arm.L = "wave"; }); p.tick((t) => { if (t > TAKE + 2 && t % 1.2 < 0.034) p.glitter(pk.position, 6, 0.6); F.group.rotation.y = lerp(0.35, 0.05, smooth(TAKE + 1, TAKE + 2, t)); });
    jumpy(p, p.prop("seaStar", -1.6, 0, 1.25, 1.5, 0.5), sound.squeak, 0.25); crabby(p, 2.45, 1.15, 0.85); S.calm = 1.2;
    return p.tour([[0, 0.25, 1.65, 4.7, 0.3, 0.62, 0.3], [TAKE - 0.5, -0.2, 1.5, 4.0, -0.15, 0.62, 0.3], [TAKE + 2.2, -0.1, 1.5, 5.1, -0.05, 0.92, 0.2], [TAKE + 6.5, 0.2, 1.6, 5.7, 0.25, 0.88, 0.1]], 34);
  },

  // ------------------------------------------------------------------ 12
  icecream() {
    const p = new Page("day"); beach(p, { z0: -4.2, seed: 43, boat: [-4, -23], light: null, clear: 4 }); p.shadowBox(6.5);
    const K = p.prop("beachKiosk", 2.9, 0, -1.7, 1.12, -0.32); p.tap(K, () => { sound.toot(); p.confetti(V(2.6, 3.0, -0.4), 26, 2.6); });
    const G = gull(p, { size: 1.3, x: 3.9, y: 2.72, z: -1.7, turn: -0.6 }); G.group.visible = true; p.tick((t) => { G.tilt = 0.3 * sin(t * 1.2); G.call = t % 6 > 5 ? 1 : 0; });
    const four = [[p.girl("ukuSwim", { x: 0.65, z: 1.0, turn: 0.05 }), "iceChoco", 1.0, 3.2], [frida(p, { x: -0.55, z: 0.75, turn: 0.1 }), "icePink", 1.05, 3.6], [p.girl("emaSwim", { x: -1.85, z: 0.05, turn: 0.25 }), "iceVanilla", 0.9, 4.4], [isa(p, { x: -3.05, z: 0.1, turn: 0.35 }), "iceMint", 0.95, 4.0]];
    for (const [d, n, s, slow] of four) {
      d.snap({ laugh: 0.2 }); const it = d.hold("R", prop(n), { at: [0.0, -0.055, 0.025], size: s, up: [0.12, 1, 0.10] }), f = eat(d, "R", { slow, up: [0.055, 0.845, 0.36], down: [0.17, 0.80, 0.30], chew: "blow" }); p.tick(f); d.arm.L = d.who === "isa" ? "hip" : "rest"; d.look = null;
      p.tap(it.obj, () => { sound.munch(); p.hearts(it.obj.getWorldPosition(V(0, 0, 0)), "❤️", 3); });
      // licking: the head comes down to it; and it melts: drops run down the cone and fall
      d.extra = (R, me, t) => { const c = ((t + d.seed * 1.7) % slow) / slow, u = smooth(0.2, 0.3, c) * (1 - smooth(0.5, 0.6, c)); R("head", u * (0.16 + 0.10 * sin(t * 12))); };
      const col = { iceChoco: "#ffb8d4", icePink: "#fff3dc", iceVanilla: "#fff0c8", iceMint: "#a4ecc8" }[n], geo = (p.dg ??= new THREE.SphereGeometry(1, 8, 6)), mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 }); p.trash.push(mat);
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(geo, mat), a = 0.5 + i * 1.7 + d.seed, w = V(0, 0, 0); it.obj.add(m);
        p.tick((t) => { const k = (t * 0.28 + i * 0.27 + d.seed) % 1, y = lerp(0.165, 0.045, k), q = 0.066 - 0.045 * ((0.165 - y) / 0.13); m.position.set(sin(a) * q, y, cos(a) * q); const z = 0.0095 * smooth(0, 0.15, k) * (1 - smooth(0.92, 1, k)) + 0.0001; m.scale.set(z, z * 1.7, z); if (k > 0.985 && t - (m.last ?? -9) > 1) { m.last = t; m.getWorldPosition(w); fall(p, w.clone(), geo, mat); } });
      }
    }
    p.trash.push(p.dg); toys(p, [["beachBall", -3.95, 1.0, 1, 0.3]]); crabby(p, 1.75, 1.55, 0.85); const pal = p.prop("deckChair", 5.4, 0, 0.2, 1, -0.7); jumpy(p, pal, sound.squeak, 0.1);
    p.at(9, () => { four[1][0].arm.L = "up"; four[0][0].hop(0.3); }).at(11, () => { four[1][0].arm.L = "dress"; });
    crowd(p);
    return p.tour([[0, 1.3, 1.85, 8.0, 0.9, 1.45, -0.3], [4.5, -0.3, 1.55, 6.2, -0.35, 1.18, 0.2], [10, 0.1, 1.75, 8.1, -0.1, 1.38, 0]], 34);
  },

  // ------------------------------------------------------------------ 13
  sunset() {
    const p = new Page("sunset"), S = beach(p, { z0: -2.6, seed: 47, boat: null, light: [-9.5, -30], clear: 3, gulls: 2, clouds: 7 }); p.shadowBox(6.5);
    // the red sun goes down into the sea
    const SX = 2.0, m = new THREE.MeshBasicMaterial({ color: "#ff6a3c", fog: false, toneMapped: false }), g = new THREE.CircleGeometry(5.2, 60), sun = p.add(new THREE.Mesh(g, m)), h1 = p.puff(SX, 6, -73.5, 34, "#ff9a50", 0.55, true), h2 = p.puff(SX, 6, -73, 17, "#ffb070", 0.3, true), c0 = new THREE.Color("#ff8a3c"), c1 = new THREE.Color("#ec3a2c"); p.trash.push(m, g); let tap = -9;
    S.U.uGlowX.value.set(SX * 0.45, 0.0, 2.6); sun.renderOrder = -3; h1.renderOrder = h2.renderOrder = -2;
    p.tick((t) => { const k = smooth(0.5, 15, t), y = lerp(9.6, -1.0, k); const s = 1 + 0.08 * max(0, 1 - (t - tap)) * sin((t - tap) * 9); sun.position.set(SX, y, -74); sun.scale.setScalar(s); m.color.copy(c0).lerp(c1, k); h1.position.y = h2.position.y = y; h1.material.opacity = lerp(0.42, 0.36, k); h2.material.opacity = lerp(0.22, 0.12, k); });
    p.tap(sun, () => { tap = p.t; sound.magic(); p.glitter(V(1.5, 2.2, -6), 40, 2.2, null, 0.3); });
    const b = p.prop("sailboat", -7, 0, -17, 1.3); p.tap(b, () => { sound.toot(); p.glitter(b.position.clone().add(V(0, 2, 1)), 22, 2, null, 0.3); }); p.tick((t) => { const x = -6.5 + t * 0.16; b.position.set(x, seaY(x, -17), -17); b.rotation.set(0.05 * sin(t), -0.2, 0.05 * sin(t * 0.8)); });
    // dressed again: they look at it, Frida waves and then turns to us
    const I = p.girl("isa", { x: -2.35, z: 0.1, turn: 2.45 }).snap().arms("rest"), U = p.girl("uku", { x: -1.35, z: 0.55, turn: 2.6 }).snap().arms("rest"), E = p.girl("ema", { x: 2.35, z: 0.0, turn: -2.35 }).snap().arms("rest"), F = p.girl("frida", { lo: true, x: 0.1, z: 0.35, turn: 2.35 }).snap({ laugh: 0.3 }).arms("dress", "wave"), at = V(2, 3, -20); for (const d of [I, U, E, F]) d.look = at;
    I.arm.L = to(I, "L", (v) => U.b.chest.localToWorld(v.set(-0.06, 0.14, -0.02)));
    p.at(1.5, () => F.set({ talk: 0.7 })).at(4, () => { F.set({ talk: 0, laugh: 0.6 }); U.arms("rest", "wave"); U.arm.R = "wave"; }).at(6.2, () => { E.arm.L = "wave"; }).at(8.4, () => { F.look = null; F.set({ laugh: 0.8 }); }).at(11, () => { U.look = null; E.look = F.b.head; });
    p.tick((t) => { F.group.rotation.y = lerp(2.35, 0.35, smooth(8.2, 9.2, t)); U.group.rotation.y = lerp(2.6, 0.4, smooth(10.8, 11.6, t)); });
    castle(p, 4.6, -1.0, 0.8, { turn: -0.35 }); const bag = p.prop("beachBag", -3.6, 0, 0.55, 1.05, 0.4); jumpy(p, bag, sound.puff, 0.2); const rr = p.prop("swimRing", -3.95, 0.52, 0.05, 1.05, 0.4); rr.rotation.set(1.22, 0.4, 0, "YXZ"); jumpy(p, rr, sound.squeak, 0.2);
    steps(p, [[-5.5, 2.2], [-3, 1.4], [0.0, 0.7]], { size: 1 }); steps(p, [[0.4, 2.6], [1.6, 1.4], [2.35, 0.3]], { size: 1.2, step: 0.33, wide: 0.09 });
    for (let i = 0; i < 9; i++) { const o = p.puff(0, 0, 0, 0.12, "#ffe08a", 0.9, true); p.tick((t) => { const a = t * 0.35 + i * 2.1; o.position.set(-4 + i * 1.05 + 0.5 * sin(a * 1.3), 0.5 + 0.5 * abs(sin(a)) + 0.12 * i % 0.8, 0.6 + 0.9 * cos(a)); o.material.opacity = 0.45 + 0.45 * sin(t * 2 + i * 2); }); }
    crowd(p);
    return p.cam([-0.5, 1.75, 8.4, 0.1, 1.55, 0], [0.45, 1.65, 7.0, 0.35, 1.62, 0], 9, 34);
  },

  // ------------------------------------------------------------------ 14
  bedtime() {
    const p = new Page("roomNight"); room(p, "roomBed", { curtain: "#c987c4" });
    bed(p, -1.45, 0, 0.45, "frida"); p.prop("rug", -0.4, 0.01, 2.3, 1.1); p.prop("nightstand", 0.72, 0, 0.0, 1.05);
    const cr = p.prop("crownFrida", 0.60, 0.66, -0.06, 0.85); p.jewels(cr, 2); p.tap(cr, () => { sound.chime(); shiny(p, cr, 0.15)(); }); const sh = p.prop("shellPink", 0.92, 0.675, 0.16, 1.15, 0.5); p.jewels(sh, 2, { r: 0.08, y: 0.05, size: 0.15 }); p.tap(sh, () => { sound.magic(); shiny(p, sh, 0.05)(); p.floatUp("~", V(0.9, 0.9, 0.3), 0.3); });
    toys(p, [["bucketPink", 1.45, 1.05, 1.0, 0.4]]); zzz(p, -2.1, 1.42, 0.85, 0.24, 1.9);
    // the sea of her dream: ribbons of waves roll through the room above her bed, with everything that was there today
    const g = p.add(new THREE.Group()), rib = [], cols = [["#2f62d8", "#5fa4ff"], ["#3f8cf0", "#8fd0ff"], ["#58b8f5", "#d4f4ff"]], N = 90, top = (i, x, t) => 1.98 - 0.13 * i + 0.105 * sin(x * (1.9 + 0.35 * i) - t * (0.9 + 0.15 * i) + i * 1.9) + 0.035 * sin(x * 4.1 + t * 1.2 + i);
    cols.forEach(([a, b], i) => {
      const geo = new THREE.PlaneGeometry(1, 1, N, 3), q = geo.attributes.position, col = new Float32Array(q.count * 3), A = new THREE.Color(a), B = new THREE.Color(b), W = new THREE.Color("#ffffff"), c = new THREE.Color(), mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false, depthWrite: false });
      for (let k = 0; k < q.count; k++) { const row = Math.floor(k / (N + 1)); c.copy(row === 0 ? W : row === 1 ? B : A).toArray(col, k * 3); } geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 3 + i; m.position.z = 0.25 + 0.17 * i; g.add(m); rib.push({ geo, q, m, mat }); p.trash.push(geo, mat);
    });
    p.tick((t) => {
      const s = smooth(1.5, 4.4, t);
      rib.forEach(({ q, mat }, i) => { for (let j = 0; j <= N; j++) { const u = j / N, x = lerp(-3.6, lerp(-3.6, 4.1, s), u), end = smooth(0, 0.2, u) * smooth(0, 0.2, 1 - u), y = top(i, x, t), th = (0.34 - 0.03 * i) * end; for (let r = 0; r < 4; r++) q.setXYZ(r * (N + 1) + j, x, y - th * [0, 0.12, 0.40, 1][r], 0); } q.needsUpdate = true; mat.opacity = 0.88 * smooth(1.6, 3.2, t); });
      if (t > 2 && t % 0.5 < 0.034) { const x = lerp(-3, 3.4, Math.random()); p.glitter(V(x, top(2, x, t) + 0.05, 0.75), 2, 0.3); }
    });
    // they ride on the waves
    const ride = (o, i, x0, v, t0, dy, s, tilt = 1) => { o.traverse((m) => { m.castShadow = false; }); p.tick((t) => { const w = 7.0, x = ((x0 + 3.2 + v * t) % w + w) % w - 3.2, e = smooth(t0, t0 + 1.0, t) * smooth(-3.2, -2.7, x) * (1 - smooth(3.2, 3.7, x)), y = top(i, x, t); o.position.set(x, y + dy, 0.25 + 0.17 * i - 0.07); o.rotation.z = tilt * Math.atan2(top(i, x + 0.1, t) - top(i, x - 0.1, t), 0.2); o.scale.setScalar(max(0.001, s * e)); o.visible = e > 0.01; }); return o; };
    const bt = ride(p.prop("sailboat"), 0, 1.6, 0.13, 2.4, -0.03, 0.27); p.tap(bt, () => { sound.toot(); shiny(p, bt, 0.4)(); });
    const cs = p.add(new THREE.Group()); castle(p, 0, 0, 0.34, { parent: cs, taps: false }); ride(cs, 1, -1.35, 0.13, 3.0, -0.07, 1, 0.6); p.tap(cs, () => { sound.chime(); shiny(p, cs, 0.4)(); });
    const c = crab(p, { size: 0.8 }); c.wave = 1; c.laugh = 1; const cg = p.add(new THREE.Group()); cg.add(c.group); c.group.position.set(0, 0, 0); ride(cg, 2, 3.0, 0.13, 3.6, -0.08, 1, 0.7);
    const G = gull(p, { size: 0.75, fly: true }); p.tick((t) => { const a = t * 0.5; G.group.position.set(0.4 + 1.7 * sin(a), 2.72 + 0.10 * sin(t * 1.1), 0.1 + 0.25 * cos(a)); G.group.rotation.y = a + PI / 2; const e = smooth(3.4, 4.6, t); G.group.scale.setScalar(max(0.001, 0.75 * e)); });
    p.miss = (ray) => { const at = ray.at((0.6 - ray.origin.z) / ray.direction.z, V(0, 0, 0)); if (at.y > 1.4) { sound.splash(); drops(p, at, 12, 0.7); } };
    return p.cam([-1.6, 1.75, 5.0, -1.6, 1.08, 0.4], [0.05, 1.95, 7.6, 0.05, 1.62, 0.1], 6, 34);
  },

  // ------------------------------------------------------------------ 15
  end() {
    const p = new Page("night"), S = beach(p, { z0: -2.8, seed: 51, boat: [7.5, -22], light: [-11, -29], clear: 3.4, gulls: 0 }); p.shadowBox(7); p.stars(240); p.moon(12.5, 14.0, -46, 4.0); S.U.uGlowX.value.set(7.0, -0.085, 1.7);
    const C = castle(p, -0.75, -0.3, 1.35, { turn: 0.12 }); p.puff(-11, 5.4, -28, 7, "#ffe9a0", 0.55, true); const beam = p.puff(-11, 5.4, -27.8, 15, "#ffe9a0", 0.0, true); p.tick((t) => { beam.material.opacity = 0.28 * max(0, sin(t * 1.1)) ** 3; });
    // lights in the windows of the castle, a lantern on the sand
    for (const [x, y, z, s] of [[0, 0.40, 0.42, 0.6], [0.14, 0.79, 0.30, 0.36], [-0.12, 0.79, 0.30, 0.36], [0, 1.05, 0.24, 0.32], [-0.64, 0.40, 0.76, 0.36], [0.64, 0.40, 0.76, 0.36], [0, 0.12, 0.72, 0.42]]) { const o = p.puff(x, y, z, s, "#ffcf70", 0.8, true); C.group.add(o); p.tick((t) => { o.material.opacity = 0.72 + 0.12 * sin(t * 3 + x * 9 + y * 5); }); }
    p.prop("lamp", 2.95, 0, -0.5); p.puff(2.95, 1.65, -0.3, 1.8, "#ffcf80", 0.6, true);
    // the crab has moved in, the seagull sleeps, the teddy watches the sea
    const c = crab(p, { x: 1.2, z: 1.25, turn: -0.25, size: 1.05 }); c.wave = 1; c.laugh = 1; p.tick((t) => { const x = 1.25 + 0.4 * sin(t * 0.6); c.walk = abs(cos(t * 0.6)); c.group.position.x = x; if (t > 2 && t % 4 < 0.03) c.jump(); });
    const G = gull(p, { x: -3.05, z: 0.45, turn: 0.6, size: 1.35 }); G.peck = 0.25; zzz(p, -2.85, 0.75, 0.65, 0.22, 2.0);
    toys(p, [["bucketBlue", -2.3, 1.25, 1.1, 0.3], ["spadePink", -1.95, 1.45, 1.1, 0.5, -0.2], ["seaStar", 2.2, 1.3, 1.5, 0.4], ["shellPink", 0.35, 1.7, 1.4, 0.2]]);
    steps(p, [[-5, 3.0], [-3.0, 2.2], [-0.8, 1.75], [2.6, 2.2], [5, 2.8]], { night: true });
    for (let i = 0; i < 10; i++) { const o = p.puff(0, 0, 0, 0.13, "#fff0a0", 0.9, true); p.tick((t) => { const a = t * 0.3 + i * 2.1; o.position.set(-4.5 + i * 1.0 + 0.6 * sin(a * 1.4), 0.7 + 0.8 * abs(sin(a + i)), 0.4 + 1.2 * cos(a)); o.material.opacity = 0.45 + 0.45 * sin(t * 2.2 + i * 2); }); }
    const miss = p.miss; p.miss = (ray) => { const q = ray.at(24, V(0, 0, 0)); if (q.y > 3) { sound.magic(); p.glitter(ray.at(12, V(0, 0, 0)), 30, 2, null, 0.35); } else miss(ray); };
    p.lift = -0.12;
    return p.cam([-0.5, 1.9, 7.6, -0.4, 1.35, 0], [0, 2.1, 9.2, 0, 1.55, 0], 9, 36);
  },
};

/** a drop of melted ice cream falls onto the sand */
function fall(p, at, geo, mat) { const m = new THREE.Mesh(geo, mat); m.position.copy(at); m.scale.set(0.012, 0.018, 0.012); p.scene.add(m); let v = 0; p.bits.push({ m, life: 1.4, own: [], step(dt) { v += dt * 5; m.position.y = max(0.004, m.position.y - v * dt); if (m.position.y < 0.01) m.scale.set(0.028, 0.004, 0.028); } }); }
/** a soft landing indoors */
function sandless(p, at) { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28, m = p.puff(at.x, at.y, at.z, 0.01, "#ffffff", 0.6), life = 0.6; p.bits.push({ m, life, own: [m.material], step(dt) { m.position.x += cos(a) * dt; m.position.z += sin(a) * dt * 0.6; const k = this.life / life; m.scale.setScalar(0.35 * (1.2 - k)); m.material.opacity = 0.5 * k; } }); } }
/** a crab that strolls about at the edge of the picture */
function crabby(p, x, z, size = 0.85) { const c = crab(p, { x, z, turn: -0.25, size }); p.tick((t) => { const a = (t + x) * 0.7; c.group.position.x = x + 0.22 * sin(a); c.walk = abs(cos(a)) > 0.35 ? 0.8 : 0; c.wave = t % 7 > 5.2 ? 1 : 0; }); return c; }
