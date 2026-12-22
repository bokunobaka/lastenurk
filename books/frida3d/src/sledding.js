// Printsess Frida kelgutamas: every page is a function that sets up a little 3D scene and says what moves when.
import * as THREE from "three";
import { Page, groundColours } from "./stage.js";
import { prop, many, snowy } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { sound } from "./sound.js";
import { V, walk, room, flames, bed, zzz } from "./places.js";
import { snowman, rope, trail, spray, throwBall, snowProp } from "./wintersets.js";
import { fire } from "./elves.js";

const { sin, cos, PI, max, min, abs } = Math;
const HOUSES = [["houseMia", -7.5, -15, 1.2, 0.3], ["houseKertu", 8.5, -16, 1.2, -0.3]];
const RING = (g, s = 1) => (v) => g.localToWorld(v.set(0, 0.31, 0.6));
const hand = (d, n) => (v) => d.b[`hand${n}`].localToWorld(v.set(n === "L" ? 0.03 : -0.03, -0.035, 0));

// ---- the sledding hill: high on the left, flat on the right
const H = 4.1, slopeY = (x) => H * (1 - smooth(-6.2, 4.4, x));
const tilt = (x) => Math.atan2(slopeY(x + 0.35) - slopeY(x - 0.35), 0.7);
function hill(p) {
  const g = new THREE.PlaneGeometry(26, 15, 130, 60).rotateX(-PI / 2).translate(-3, 0, -1.6), q = g.attributes.position;
  const edge = (x, z) => smooth(5.6, 2.2, z) * smooth(-9.1, -4.0, z) * smooth(-16, -11, x);
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), e = edge(x, z); q.setY(i, slopeY(x) * e - 0.05 * (1 - e) + (e > 0.02 ? 0.02 : -0.05) + 0.03 * sin(x * 1.7 + z) * e * (abs(z) > 1.2 ? 1 : 0)); }
  g.computeVertexNormals();
  g.setAttribute("color", groundColours(q, p.L.ground));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), o = p.add(new THREE.Mesh(g, m));
  o.receiveShadow = true; p.trash.push(g, m);
  p.add(snowy(many("spruce", [[-9, H - 0.1, -3.4, 1.0, 1], [-7.2, slopeY(-7.2) - 0.15, -4.0, 1.2, 2], [-4.2, slopeY(-4.2) * 0.86 - 0.2, -4.4, 1.05, 3], [1.5, 0, -5.2, 1.2, 4], [5.0, 0, -4.4, 1.3, 1], [7.4, 0, -3.2, 1.1, 2]])));
  // where the sleds went
  const T = new THREE.MeshStandardMaterial({ color: "#b4c9ea", roughness: 1 }); p.trash.push(T);
  for (const z of [-0.3, 0.3]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => { const x = lerp(-7, 6.5, i / 29); return V(x, slopeY(x) + 0.02, z); })), t = new THREE.TubeGeometry(c, 60, 0.028, 5); p.add(new THREE.Mesh(t, T)); p.trash.push(t); }
  return p;
}
/** a sled in a group that points along +x; riders sit in the group */
function sled(p, s = 1.3) {
  const g = p.add(new THREE.Group()), k = prop("sled"); g.add(k); g.scale.setScalar(s);
  p.tap(k, () => { sound.bells(); p.glitter(g.position.clone().add(V(0, 0.5, 0.3)), 12); });
  return g;
}
/** at x on the hill, front to the right (dir 1) or to the left (-1) */
function onHill(g, x, z = 0, dir = 1) {
  g.position.set(x, slopeY(x) + 0.02, z);
  g.rotation.set(0, (dir * PI) / 2, 0); g.rotateX(-tilt(x) * dir);
  return g;
}
const sit = (g, d, z, y = 0.33, s = 1.3) => { g.add(d.group); d.group.scale.divideScalar(s); d.at.set(0, y, z); return d; };

export const SLEDDING = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("snow").snowfield({ seed: 3, castle: [-5.6, 0, -13, 1.0, 0.25], houses: [["houseMia", 4.8, -15, 1.2, -0.2]] });
    p.shadowBox(7);
    snowman(p, 3.6, 0, -0.3, 1.08, { turn: -0.25 });
    const isa = p.girl("isaWinter", { x: -2.6, z: -0.2, turn: 0.2 }).arms("rest", "wave").snap({ laugh: 0.4 }), frida = p.girl("fridaWinter", { x: 0.35, z: 0.75 }).arms("out", "wave").snap({ laugh: 0.8 }), ema = p.girl("emaWinter", { x: 1.65, z: 0, turn: -0.12 }).arms("wave", "rest").snap({ laugh: 0.3 });
    const g = sled(p); g.position.set(-1.15, 0, 0.95); g.rotation.y = 0.8;
    const uku = sit(g, p.girl("ukuWinter", {}).arms("up").snap({ slide: 1, laugh: 1 }), -0.05);
    p.at(3, () => frida.twirl()).at(5, () => frida.arms("up").hop(0.35)).at(7, () => { isa.set({ laugh: 1 }); ema.set({ laugh: 1 }); });
    p.tick((t) => { g.rotation.z = 0.025 * sin(t * 5); if (uku.hopT < t - 4) uku.hopT = -9; });
    p.lift = -0.13; // a title page: the words are at the top
    return p.cam([1.4, 1.75, 11.6, 0.3, 1.8, 0], [0.3, 1.5, 9.4, 0.4, 1.65, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 1
  window() {
    const p = new Page("room"); room(p, "roomBed", { curtain: "#ff9fc8", snow: true });
    bed(p, -2.2, 0, -0.9, "frida", { girl: false }); p.prop("rug", 1.2, 0.01, 0.4, 1.2); p.prop("stool", 0.75, 0, -1.8, 1.0);
    const ted = p.prop("teddy", 0.75, 0.44, -1.8, 1.1, 0.3); p.tap(ted, () => { sound.squeak(); p.hearts(ted.position.clone().add(V(0, 0.4, 0))); });
    const frida = p.girl("fridaPj", {}).snap();
    walk(p, frida, [-1.0, 1.1], [2.0, -1.45], 0.3, 2.6, { after: 2.75 });
    p.tick((t) => { if (t > 6.6) frida.group.rotation.y = lerp(2.75, 0.45, smooth(6.6, 7.5, t)); });
    p.at(2.8, () => { frida.set({ tiptoe: 1, wow: 1 }).arms("reach"); frida.look = V(3.4, 1.6, -9); }).at(5, () => { frida.arms("cheek"); frida.hop(0.2); }).at(6.8, () => { frida.set({ tiptoe: 0, wow: 0, laugh: 1 }).arms("rest", "point"); frida.look = null; }).at(8.6, () => { frida.arms("up").hop(0.35); p.glitter(V(2.0, 1.6, -0.9), 24, 1.4); }).at(10.5, () => frida.arms("rest", "wave").set({ laugh: 0.5 }));
    return p.cam([-0.2, 1.8, 6.4, 0.6, 1.4, -0.8], [1.8, 1.72, 4.3, 2.15, 1.6, -1.8], 6, 34);
  },

  // ------------------------------------------------------------------ 2
  dressup() {
    const p = new Page("room"); room(p, "roomLiving", { curtain: "#ffe08a", snow: true });
    p.prop("coatRack", -0.75, 2.35, -2.56, 1.0); p.prop("rug", 0.1, 0.01, 0.6, 1.45); p.prop("stool", 3.7, 0, -1.4, 1.0); p.prop("plant", -4.0, 0, -1.9, 0.9);
    const isa = p.girl("isaWinter", { x: -2.35, z: -0.3, turn: 0.3 }).snap({ laugh: 0.2 }).arms("rest"), frida = p.girl("fridaWinter", { x: -0.95, z: 0.45, turn: 0.15 }).snap({ laugh: 0.5 }).arms("rest"), ema = p.girl("emaWinter", { x: 2.05, z: -0.35, turn: -0.45 }).snap({ laugh: 0.2 }).arms("rest");
    const uku = p.girl("ukuWinter", { x: 0.7, z: 0.65 }).snap({ laugh: 0.4 }).arms("wings"); uku.group.scale.multiply(V(1.28, 1, 1.28)); // as round as a ball
    // the last things: hat, mittens
    p.at(1, () => { frida.arms("crown"); isa.arms("clap"); ema.look = uku.b.head; ema.arms("reach", "rest"); }).at(3.6, () => { frida.arms("out").twirl(); isa.arms("hip", "wave"); }).at(5.4, () => { ema.arms("cheek", "rest").set({ laugh: 1 }); isa.set({ laugh: 1 }); isa.look = frida.look = uku.b.head; frida.set({ laugh: 1 }).arms("rest", "point"); });
    uku.extra = (R, d, t) => { const k = smooth(4.8, 5.4, t); d.body.rotation.z += sin(t * 4.2) * 0.16 * k; d.body.position.y += abs(sin(t * 4.2)) * 0.04 * k; d.body.rotation.y += sin(t * 2.1) * 0.35 * k; };
    p.at(7, () => uku.set({ laugh: 1 })).at(9, () => uku.hop(0.3)).at(10, () => { frida.look = null; frida.arms("up").hop(0.35); });
    return p.tour([[0, -1.2, 1.65, 5.6, -1.1, 1.25, 0], [4, -0.6, 1.65, 5.6, -0.5, 1.25, 0], [6.4, 0.7, 1.35, 4.2, 0.7, 0.95, 0.3], [10, 0, 1.75, 6.9, 0, 1.35, 0]], 34);
  },

  // ------------------------------------------------------------------ 3
  outside() {
    const p = new Page("snow").snowfield({ seed: 8, castle: [5.6, 0, -14, 1.0, -0.3], houses: [["houseLenna", -6.5, -14, 1.2, 0.3]] });
    p.shadowBox(8);
    const g = sled(p), X = (t) => lerp(-3.6, 2.6, clamp(t / 15)), go = (t) => t < 15;
    const isa = p.girl("isaWinter", { z: 0.2, turn: PI / 2 }).snap().arms("rest"), uku = sit(g, p.girl("ukuWinter", {}).snap({ slide: 1, laugh: 0.5 }).arms("rest", "wave"), -0.1);
    const frida = p.girl("fridaWinter", { z: 1.1, turn: PI / 2 }).snap({ laugh: 0.5 }), ema = p.girl("emaWinter", { z: -0.75, turn: PI / 2 }).snap();
    g.rotation.y = PI / 2;
    p.tick((t) => {
      const x = X(t), w = go(t) ? 1 : 0;
      isa.at.set(x + 1.5, 0, 0.2); g.position.set(x - 0.75, 0.02, 0.2); frida.at.set(x + 0.35, 0, 1.25); ema.at.set(x - 0.2, 0, -0.95);
      for (const d of [isa, frida, ema]) { d.want.walk = w; d.group.rotation.y = lerp(PI / 2 - 0.35, 0.3, smooth(15, 15.8, t)); }
      if (w && t % 0.42 < 0.03) { spray(p, V(frida.at.x, 0.05, 1.3), 2, 0.16, 0.5); spray(p, V(isa.at.x, 0.05, 0.3), 2, 0.2, 0.5); }
    });
    trail(p, [[-9, 0.5], [2.6, 0.5]], { step: 0.36, wide: 0.12, size: 1.3, upTo: (t) => (X(t) + 1.35 + 9) / 11.6 }); trail(p, [[-9, 1.25], [3.0, 1.25]], { step: 0.27, wide: 0.08, size: 0.95, upTo: (t) => (X(t) + 0.2 + 9) / 12 });
    isa.arms((t) => [0.24, 0.74, -0.2], (t, s, o) => [0.29, 0.7, 0.16 * o]);
    rope(p, hand(isa, "L"), RING(g), "#e0344a", 0.1);
    p.at(2, () => { uku.arms("up").set({ laugh: 1 }); }).at(5, () => { frida.arms("rest", "wave"); uku.arms("rest", "wave"); }).at(8, () => { isa.set({ laugh: 0.8 }); uku.arms("hip", "wandUp"); }).at(11, () => { uku.arms("up"); frida.arms("rest"); });
    return p.tour([[0, -4.0, 1.7, 8.0, -3.0, 1.25, 0], [15, 2.0, 1.7, 8.2, 2.3, 1.3, 0], [16, 2.0, 1.7, 8.2, 2.3, 1.3, 0]], 34);
  },

  // ------------------------------------------------------------------ 4
  snowman() {
    const p = new Page("snow").snowfield({ seed: 14, houses: HOUSES }); p.shadowBox(6);
    const S = snowman(p, 0.2, 0, -0.2, 1.1), G = { frida: p.girl("fridaWinter", { x: -1.45, z: 0.45, turn: 0.75 }).snap({ laugh: 0.4 }), ema: p.girl("emaWinter", { x: 1.75, z: 0.2, turn: -0.75 }).snap({ laugh: 0.2 }), uku: p.girl("ukuWinter", { x: 2.75, z: 1.1, turn: -0.7 }).snap({ laugh: 0.4 }) };
    p.prop("drift", -3.4, 0, -1.2, 0.8); snowProp(p, "spruce", -4.6, 0, -2.4, 1.1); snowProp(p, "spruce", 5.0, 0, -2.6, 1.2, 2);
    trail(p, [[-4.4, 1.6], [-2.6, 1.0], [-1.4, 0.6]], {}); trail(p, [[4.4, 2.0], [3.4, 1.5], [2.7, 1.2]], { size: 0.8 });
    // piece by piece: [part, seconds, from where]
    const v = V(0, 0, 0);
    for (const [k, t0, from, d] of [["big", 0.1, [-2.6, 0, 1.2], 1.6], ["mid", 1.9, [2.4, 0.4, 1.4], 0.9], ["head", 3.2, [-2.0, 0.6, 1.0], 0.9], ["carrot", 4.8, [-1.0, 1.0, 1.0], 0.8], ["hat", 6.2, [-1.2, 1.5, 0.9], 0.8], ["scarf", 7.8, [1.4, 1.5, 0.7], 0.9]]) {
      const o = S[k], h = o.userData.home;
      p.tick((t) => {
        const e = smooth(t0, t0 + d, t); o.visible = t > t0 - 0.02;
        v.set(...from); o.position.lerpVectors(v, h, e);
        if (k === "big") o.rotation.set(0, 0, (1 - e) * -5.5), (o.position.y = 0); else o.position.y += sin(e * PI) * 0.75;
        if (k === "mid" || k === "head") o.rotation.y = (1 - e) * 5;
        if (k === "carrot") o.rotation.x = (1 - e) * 6;
        const s = 1 + 0.12 * sin(clamp((t - t0 - d) / 0.4) * PI); o.scale.set(s, 2 - s, s);
      });
      p.at(t0 + d, () => { if (k === "scarf") p.hearts(S.group.localToWorld(V(0, 1.8, 0.4)), "❤️", 5); else spray(p, S.group.localToWorld(h.clone()).add(V(0, 0, 0.3)), k === "carrot" ? 3 : 7, 0.35, 0.8); });
    }
    p.at(0.1, () => G.frida.arms("point")).at(1.8, () => { G.ema.arms("high"); G.frida.arms("rest"); }).at(3.1, () => { G.frida.arms("high"); G.ema.arms("rest"); }).at(4.7, () => G.frida.arms("rest", "reach")).at(6.1, () => G.frida.arms("high")).at(7.2, () => { G.frida.arms("clap").set({ laugh: 1 }); G.ema.arms("reach"); }).at(9, () => { G.ema.arms("rest", "wave"); G.uku.arms("up").set({ laugh: 1 }); });
    p.tick((t) => { for (const n in G) G[n].look ??= S.head; if (t > 9 && t % 1.5 < 0.03) G.uku.hop(0.28); });
    return p.tour([[0, -0.4, 1.7, 7.4, 0.1, 1.1, 0], [4.4, -0.7, 1.9, 5.4, 0.15, 1.65, 0], [8.8, 0.8, 1.9, 5.2, 0.25, 1.6, 0], [11, 0.4, 1.8, 7.2, 0.5, 1.35, 0]], 34);
  },

  // ------------------------------------------------------------------ 5
  sledding() {
    const p = hill(new Page("snow").snowfield({ seed: 21, clear: 13, houses: [["houseMia", 10.5, -16, 1.2, -0.3]] })); p.shadowBox(9, -1, 0);
    const g = sled(p, 1.35), T = 7.5, isa = sit(g, p.girl("isaWinter", {}).snap({ slide: 1, laugh: 0.8 }).arms("out"), -0.32, 0.33, 1.35), frida = sit(g, p.girl("fridaWinter", {}).snap({ slide: 1, laugh: 1 }).arms("up"), 0.2, 0.33, 1.35);
    const uku = p.girl("ukuWinter", { x: -8.3, y: H, z: 1.4, turn: 0.6 }).snap({ laugh: 0.6 }).arms("up"), ema = p.girl("emaWinter", { x: -9.2, y: H, z: 0.9, turn: 0.6 }).snap().arms("rest", "wave"); uku.look = ema.look = g;
    let was = -1;
    p.tick((t) => {
      const c = ((t + 0.0) % T) / T, k = clamp((c - 0.12) / 0.52), e = k * k * (1.9 - 0.9 * k), x = lerp(-6.4, 6.2, e), sc = 1.35 * max(0.001, smooth(0, 0.04, c) * (1 - smooth(0.93, 0.99, c)));
      onHill(g, x); g.scale.setScalar(sc); if (k > 0 && k < 1) g.rotation.z += sin(t * 17) * 0.015;
      if (k > 0.12 && k < 0.98 && t % 0.07 < 0.034) spray(p, V(x - 0.7, slopeY(x) + 0.08, 0.35 * (Math.random() - 0.3)), 2, 0.4, 0.7);
      const n = Math.floor(t / T); if (n !== was) { was = n; }
      isa.arms(k > 0.15 && k < 0.95 ? "out" : "rest", k >= 0.95 ? "wave" : "out"); frida.arms(k > 0.1 ? "high" : "hold");
    });
    p.tick((t) => { if (t % 2.2 < 0.03) uku.hop(0.25); });
    return p.cam([-4.6, 4.6, 9.4, -4.4, 3.3, 0], [0.6, 3.3, 13.8, -0.6, 2.1, 0], 4.6, 36);
  },

  // ------------------------------------------------------------------ 6
  tumble() {
    const p = hill(new Page("snow").snowfield({ seed: 23, clear: 13, houses: [["houseKertu", 11, -16, 1.2, -0.3]] })); p.shadowBox(7, 1, 0);
    const g = sled(p, 1.1), ema = p.girl("emaWinter", {}).snap({ laugh: 0.6 }), uku = p.girl("ukuWinter", {}).snap({ laugh: 0.6 });
    p.prop("drift", 4.9, 0, 1.0, 0.85); const HIT = 3.0, X1 = 3.0, q = V(0, 0, 0); let landed = false;
    p.tick((t) => {
      const k = clamp((t - 0.2) / (HIT - 0.2)), x = lerp(-5.2, X1, k * k * 0.4 + k * 0.6), f = smooth(HIT, HIT + 0.45, t);
      onHill(g, x); g.rotation.x += 0; g.rotateZ(-1.35 * f); g.position.y += 0.2 * f;
      if (k > 0.1 && k < 1 && t % 0.08 < 0.034) spray(p, V(x - 0.5, slopeY(x) + 0.08, 0.1), 2, 0.35, 0.6);
      const a = clamp((t - HIT) / 0.8);
      for (const [d, z, to, turn] of [[ema, -0.32, [2.5, 1.5], 0.3], [uku, 0.18, [4.5, 1.7], 0.05]]) {
        if (t < HIT) { g.updateMatrixWorld(true); g.localToWorld(q.set(0, 0.33, z)); d.at.copy(q); d.group.quaternion.copy(g.quaternion); }
        else { // through the air into the snow
          d.at.set(lerp(X1 + z * 1.4, to[0], a), slopeY(lerp(X1, to[0], a)) + 0.1 * (1 - a) + 4 * a * (1 - a) * (d === uku ? 1.1 : 0.45), lerp(0, to[1], a));
          d.group.rotation.set(0, lerp(PI / 2, turn, a), 0); if (d === uku) d.group.rotateX(a * PI * 2);
        }
      }
      if (t > HIT + 0.8 && !landed) { landed = true; spray(p, V(4.5, 0.2, 1.9), 22, 0.7, 1.8); spray(p, V(2.5, 0.5, 1.7), 10, 0.5, 1.2); uku.set({ laugh: 1 }).arms("up"); ema.set({ laugh: 1, slide: 0 }).arms("cheek"); }
    });
    ema.snap({ slide: 1 }).arms("hold"); uku.snap({ slide: 1 }).arms("rest");
    p.at(HIT, () => { uku.set({ wow: 1, laugh: 0 }).arms("up"); ema.set({ wow: 1, laugh: 0 }).arms("out"); }).at(HIT + 0.8, () => { uku.set({ wow: 0 }); ema.set({ wow: 0 }); });
    p.at(7, () => { uku.set({ slide: 0 }).arms("wave", "point"); uku.hop(0.3); }).at(8.5, () => { uku.set({ talk: 0.8 }); ema.look = uku.b.head; }).at(11, () => uku.set({ talk: 0 }));
    p.tick((t) => { if (t > 8 && t % 1.2 < 0.03) uku.hop(0.3); });
    const frida = p.girl("fridaWinter", { x: 6.2, z: 0.6, turn: -0.7 }).snap({ laugh: 0.4 }).arms("rest", "wave"); frida.look = uku.b.head; p.at(HIT + 0.2, () => frida.arms("cheek").set({ wow: 0.8 })).at(HIT + 2, () => frida.arms("clap").set({ wow: 0, laugh: 1 }));
    return p.tour([[0, -2.4, 3.2, 10.0, -2.2, 1.9, 0], [2.8, 2.6, 2.2, 9.8, 2.6, 1.3, 0], [5, 4.2, 1.7, 7.6, 4.2, 1.25, 0.9], [9, 4.3, 1.75, 8.2, 4.3, 1.3, 0.8]], 34);
  },

  // ------------------------------------------------------------------ 7
  climb() {
    const p = hill(new Page("snow").snowfield({ seed: 27, clear: 13 })); p.shadowBox(8, -2, 0);
    const g = sled(p, 1.25), frida = p.girl("fridaWinter", { z: 0.1 }).snap().arms("rest"), T = 15;
    const isa = p.girl("isaWinter", { x: -8.0, y: H, z: 0.3, turn: 0.75 }).snap({ laugh: 0.3 }).arms("rest", "wave"), uku = p.girl("ukuWinter", { x: -7.0, y: H - 0.05, z: 1.0, turn: 0.75 }).snap({ laugh: 0.7 }).arms("up"); isa.look = uku.look = frida.b.head;
    const v = V(0, 0, 0); let next = 0;
    p.tick((t) => {
      const c = t % T, up = clamp(c / 10.5), x = c < 10.5 ? lerp(3.4, -5.4, up) : lerp(-5.4, 5.6, clamp((c - 11.6) / 2.8) ** 1.7), ride = c > 11;
      if (!ride) {
        frida.group.scale.setScalar(1); frida.at.set(x, slopeY(x), 0.1); frida.group.rotation.set(0, -PI / 2 + 0.3, 0); onHill(g, x + 1.55, 0.1, -1);
        frida.set({ walk: 1, slide: 0, laugh: 0.1 }); frida.pace = 0.72; frida.arms((t2) => [0.1, 0.8, -0.05], (t2) => [0.05, 0.84, 0.12]);
        frida.extra = (R) => { R("spine", 0.3); R("head", -0.12); };
        if (t > next) { next = t + 1.4; p.puffy?.(); v.copy(frida.headPos()); const m = p.puff(v.x - 0.25, v.y - 0.1, v.z + 0.1, 0.1, "#ffffff", 0.5); p.bits.push({ m, life: 1, own: [], step(dt) { m.position.x -= dt * 0.35; m.position.y += dt * 0.15; m.scale.setScalar(0.12 + (1 - this.life) * 0.3); m.material.opacity = 0.5 * this.life; } }); }
      } else { // and down again
        onHill(g, x, 0.1); g.updateMatrixWorld(true); frida.at.copy(g.localToWorld(v.set(0, 0.33, 0))); frida.group.quaternion.copy(g.quaternion); frida.extra = null;
        frida.set({ walk: 0, slide: 1, laugh: 1 }); if (c > 11.6) { frida.arms("high"); if (t % 0.08 < 0.034) spray(p, V(x - 0.6, slopeY(x) + 0.05, 0.1), 2, 0.35, 0.6); }
      }
    });
    const r = rope(p, hand(frida, "L"), RING(g), "#e0344a", 0.08); p.tick((t) => { r.visible = t % T < 11; });
    p.tick((t) => { if (t % 2.5 < 0.03) uku.hop(0.25); });
    return p.tour([[0, 2.6, 2.0, 9.0, 2.6, 1.3, 0], [9.5, -4.4, 5.0, 10.0, -5.2, 4.0, 0], [11.6, -3.6, 4.8, 11.5, -4.0, 3.4, 0], [14.8, 1, 3.4, 13.5, -0.6, 2.0, 0]], 35);
  },

  // ------------------------------------------------------------------ 8: seen from above
  angels() {
    const p = new Page("snow").snowfield({ seed: 31, clear: 11, fall: 160 }); p.shadowBox(5);
    const M = new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)), flat = new THREE.Quaternion().setFromRotationMatrix(M);
    for (const [n, x, z, s, a] of [["fridaWinter", -1.15, 0.95, 1, 0.16], ["ukuWinter", 1.05, 0.7, 0.82, -0.14]]) {
      const d = p.girl(n, { onTap: (q) => { sound.giggle(q.voice); p.glitter(V(x, 0.5, 0.2), 20, 1); return false; } }).snap({ laugh: 0.9 }), pr = p.prop("snowAngel", x, 0.004, z - 0.62 * s, 1.12 * s, a);
      d.group.quaternion.setFromAxisAngle(V(0, 1, 0), a).multiply(flat); d.at.set(x, 0.13, z); d.lying = true;
      const w = (t) => 0.5 + 0.5 * sin(t * 2.6 + d.seed);
      d.arms((t) => { const k = w(t), g = lerp(-0.85, 1.05, k); return [0.15 + cos(g) * 0.29, 0.91 + sin(g) * 0.29, -0.02]; }).snap();
      d.extra = (R, me, t) => { const k = w(t); R("legL", 0, 0, 0.42 * k); R("legR", 0, 0, -0.42 * k); if (!d.spun) { d.spun = 1; } };
      p.tick((t) => { pr.visible = true; pr.scale.setScalar(1.12 * s * lerp(0.86, 1, smooth(0.5, 6, t))); if (t > 1 && t % 0.6 < 0.03) spray(p, V(x + (Math.random() - 0.5) * 1.4, 0.05, z - 0.8 * s), 2, 0.2, 0.4); });
    }
    const isa = p.girl("isaWinter", { x: 2.6, z: 0.6, turn: -0.9 }).snap({ laugh: 0.4 }).arms("rest", "wave"); isa.look = V(0, 0.2, 0.3);
    trail(p, [[3.0, -4.2], [3.3, -2.0], [2.95, 0.5]], { size: 1.3, wide: 0.12, step: 0.36 }); trail(p, [[-2.8, -3.6], [-2.2, -1.9], [-1.2, -0.8]], {}); p.at(6, () => isa.arms("clap").set({ laugh: 1 }));
    return p.cam([0.5, 4.8, 5.0, 0.5, 0.1, 0.2], [0.5, 5.2, 5.2, 0.55, 0.25, 0.0], 9, 34);
  },

  // ------------------------------------------------------------------ 9
  snowballs() {
    const p = new Page("snow").snowfield({ seed: 35, houses: HOUSES }); p.shadowBox(7);
    p.prop("drift", -2.6, 0, 1.0, 0.72); p.prop("drift", 3.0, 0, 1.0, 0.72, 0.1); snowProp(p, "spruce", 0.2, 0, -4.2, 1.15);
    const frida = p.girl("fridaWinter", { x: -2.0, z: 0.1, turn: 1.1 }).snap({ laugh: 0.5 }), uku = p.girl("ukuWinter", { x: -3.2, z: 0.25, turn: 1.1 }).snap({ laugh: 0.5 }), isa = p.girl("isaWinter", { x: 2.4, z: 0.0, turn: -1.1 }).snap({ laugh: 0.4 }), ema = p.girl("emaWinter", { x: 3.7, z: -0.2, turn: -1.05 }).snap({ laugh: 0.4 });
    const all = { frida, uku, isa, ema }, v = V(0, 0, 0);
    frida.look = uku.look = isa.b.head; isa.look = ema.look = frida.b.head;
    const heap = (x, z) => [[0, 0], [0.2, 0.05], [-0.18, 0.06], [0.02, 0.18]].forEach(([a, b]) => p.prop("snowBig", x + a, 0, z + b, 0.17)); heap(-1.2, 1.3); heap(1.3, 1.3);
    const fling = (a, b, quiet = true) => {
      a.arms("rest", (t) => [0.3, 1.2, -0.12]);
      p.at(p.t + 0.5, () => { a.arms("rest", "point"); a.b.handR.getWorldPosition(v); b.b.chest.getWorldPosition(w); w.z += 0.22; throwBall(p, v, w, { quiet, hit: () => { b.hop(0.18); b.set({ wow: 0.9 }); p.at(p.t + 0.6, () => b.set({ wow: 0, laugh: 1 })); } }); });
      p.at(p.t + 1.2, () => a.arms("rest"));
    }, w = V(0, 0, 0);
    p.at(1.0, () => fling(isa, frida)); p.at(3.6, () => fling(frida, isa));
    const order = [["uku", "isa"], ["ema", "frida"], ["frida", "ema"], ["isa", "uku"], ["uku", "ema"], ["frida", "isa"], ["ema", "uku"], ["isa", "frida"]]; let next = 6, i = 0;
    p.tick((t) => { if (t > next) { next = t + 0.8; const [a, b] = order[i++ % order.length]; fling(all[a], all[b]); } });
    for (const n in all) { const d = all[n], foe = { frida: "isa", uku: "ema", isa: "frida", ema: "uku" }[n]; p.taps.find(([o]) => o === d.group)[1] = () => { sound.hop(); fling(d, all[foe], false); }; }
    p.miss = (ray) => { const q = ray.origin.clone().addScaledVector(ray.direction, 0.9), k = ray.direction.y < -0.02 ? min(16, -ray.origin.y / ray.direction.y) : 11; throwBall(p, q, ray.at(k, V(0, 0, 0)), { quiet: false, up: 0.3, d: 0.6 }); };
    return p.cam([-0.5, 1.7, 8.2, -0.1, 1.25, 0], [0.8, 1.8, 8.4, 0.4, 1.35, 0], 9, 34);
  },

  // ------------------------------------------------------------------ 10
  cocoa() {
    const p = new Page("room"); room(p, "roomLiving", { curtain: "#ffcf8a", snow: true });
    p.prop("fireplace", -2.4, 0, -2.3, 1.1); fire(p, -2.4, -2.02, 0.33); p.prop("rug", 0, 0.01, 0.9, 1.4);
    p.prop("tableDining", 0, 0, 0.65); const y = 0.745;
    const seats = [["isa", -1.78, 0.4, 1.0, 0.5, "mugBlue"], ["frida", -0.6, -0.12, 0.1, 0.56, "mugPink"], ["uku", 0.55, -0.12, -0.1, 0.72, "mugBlue"], ["ema", 1.78, 0.4, -1.0, 0.5, "mugPink"]];
    for (const [n, x, z, a, sy, mug] of seats) {
      p.prop("chairRoyal", x - sin(a) * 0.14, 0, z - cos(a) * 0.14, n === "isa" || n === "ema" ? 1.2 : 1.08, a);
      const d = p.girl(n, { x, y: sy, z, turn: a, lo: n === "frida", onTap: (q) => { sound.giggle(q.voice); p.hearts(q.headPos()); q.set({ laugh: 1 }); p.at(p.t + 1.2, () => q.set({ laugh: 0.3 })); return false; } }).snap({ sit: 1, laugh: 0.3 });
      const m = d.hold("R", prop(mug), { at: [-0.09, -0.05, 0.04], size: 1.15 / d.group.scale.x }); p.tap(m.obj, () => { sound.clink(); p.hearts(m.obj.getWorldPosition(V(0, 0, 0)), "❤️", 2); });
      const st = p.puff(0, 0.2, 0, 0.2, "#ffffff", 0.35); m.obj.add(st); p.tick((t) => { const k = (t * 0.5 + d.seed) % 1; st.position.y = 0.15 + k * 0.3; st.scale.setScalar(0.1 + 0.2 * k); st.material.opacity = 0.4 * sin(k * PI); });
      p.tick((t) => { const c = ((t + d.seed * 1.7) % 4.4) / 4.4, u = smooth(0.1, 0.3, c) * (1 - smooth(0.55, 0.72, c)); d.arm.R = [lerp(0.1, 0.075, u), lerp(0.88, 1.0, u), lerp(0.27, 0.29, u)]; d.arm.L = [lerp(0.13, 0.11, u), lerp(0.87, 0.99, u), lerp(0.27, 0.29, u)]; d.want.blow = c > 0.25 && c < 0.55 ? 0.7 : 0; d.want.laugh = c > 0.7 ? 0.7 : 0.1; });
      // a red nose from the cold
      const nose = p.puff(0, 0.165, 0.245, 0.12, "#ff5a5a", 0.4); d.b.head.add(nose); p.tick((t) => { nose.material.opacity = 0.42 * (1 - smooth(6, 13, t)); });
    }
    const pl = p.prop("adventWreath", 0, y, 0.75, 0.72); flames(p, pl, [45, 135, 225, 315].map((a) => [cos((a * PI) / 180) * 0.15, 0.265, sin((a * PI) / 180) * 0.15]), 0.04); p.tap(pl, () => { sound.chime(); p.glitter(V(0, 1.1, 0.8), 14); });
    for (const [n, x, z, a] of [["gingerHeart", -0.42, 1.05, 0.4], ["gingerStar", 0.42, 1.05, -0.3], ["gingerMan", 0.72, 0.95, 0.2]]) { const o = p.prop(n, x, y + 0.02, z, 1.1); o.rotation.set(-PI / 2, 0, a); p.tap(o, () => { sound.munch(); p.hearts(o.position); }); }
    return p.cam([0, 1.7, 4.7, 0, 1.25, 0.2], [0, 1.95, 6.7, 0, 1.4, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 11
  evening() {
    const p = new Page("roomEvening"); room(p, "roomBed", { curtain: "#c987c4", snow: true });
    snowman(p, 3.0, 0.15, -6.0, 1.0, { turn: -0.35 }); p.puff(3.0, 1.4, -6.6, 4.2, "#a9b8ff", 0.35, true);
    p.prop("stool", 0.55, 0, -1.9, 1.0); const ted = p.prop("teddy", 0.55, 0.44, -1.9, 1.1, 0.4); p.tap(ted, () => { sound.squeak(); p.hearts(ted.position.clone().add(V(0, 0.4, 0))); });
    bed(p, -2.3, 0, -0.9, "frida", { girl: false }); p.prop("rug", 1.3, 0.01, 0.4, 1.2);
    const frida = p.girl("fridaPj", { x: 1.55, z: -1.35, turn: 2.45 }).snap({ laugh: 0.2 }).arms("rest", "wave"); frida.look = V(3, 1.8, -6);
    p.tick((t) => { frida.group.rotation.y = lerp(2.45, 0.5, smooth(7.5, 8.4, t)); });
    p.at(4, () => { frida.arms("cheek"); p.hearts(V(2.9, 1.9, -2.9), "❤️", 3); }).at(7.6, () => { frida.look = null; frida.set({ yawn: 1 }).arms("rest", "mouth"); }).at(9.8, () => frida.set({ yawn: 0, laugh: 0.4 }).arms("rest", "wave"));
    return p.cam([0.2, 1.85, 5.4, 1.0, 1.55, -1.4], [2.1, 1.75, 3.3, 2.35, 1.68, -2.0], 7, 34);
  },

  // ------------------------------------------------------------------ 12
  bedtime() {
    const p = new Page("roomNight"); room(p, "roomBed", { curtain: "#c987c4", snow: true });
    const B = bed(p, -1.4, 0, 0.45, "frida"); p.prop("rug", -0.4, 0.01, 2.3, 1.1);
    p.prop("nightstand", 0.72, 0, 0.0, 1.05); const crown = p.prop("crownFrida", 0.72, 0.66, 0.02, 0.95); p.jewels(crown, 2); p.tap(crown, () => { sound.chime(); p.glitter(crown.position.clone().add(V(0, 0.15, 0)), 18); });
    zzz(p, -2.05, 1.45, 0.85, 0.26, 1.7);
    // her dreams on clouds
    const cloud = (x, y, i, s, fill) => {
      const g = p.add(new THREE.Group()), c = prop("cloud"); c.scale.set(s, s * 0.45, s * 0.7); c.position.y = -0.1; g.add(c); fill(g);
      g.traverse((o) => { o.castShadow = false; });
      p.tick((t) => { const k = smooth(1.2 + i * 0.9, 2.4 + i * 0.9, t); g.scale.setScalar(max(0.001, k)); g.position.set(x, y + sin(t * 0.9 + i * 1.7) * 0.05, 0.1); });
      return g;
    };
    cloud(-2.6, 2.35, 0, 0.55, (g) => snowman(p, 0, 0.02, 0.05, 0.36, { turn: 0.3, parent: g }));
    const m = cloud(2.55, 1.1, 2, 0.6, (g) => { const u = prop("mugPink"); u.scale.setScalar(2.6); u.position.y = 0.02; u.rotation.y = -0.4; g.add(u); }); p.tap(m, () => { sound.clink(); p.hearts(m.position.clone().add(V(0, 0.4, 0))); });
    // down the longest hill of all: a road of light, and she on her sled
    const C = new THREE.CatmullRomCurve3([V(-1.7, 3.0, -0.5), V(-0.7, 2.95, -0.3), V(0.3, 2.35, 0), V(1.3, 2.25, 0.1), V(2.3, 1.75, 0.2), V(3.6, 1.7, 0.2)]), geo = new THREE.TubeGeometry(C, 80, 0.2, 10), mat = new THREE.MeshStandardMaterial({ color: "#e4ecff", emissive: "#a9b4ff", emissiveIntensity: 0.45, roughness: 0.9 }), gp = geo.attributes.position, cc = V(0, 0, 0);
    for (let i = 0; i < gp.count; i++) { C.getPointAt(Math.floor(i / 11) / 80, cc); gp.setXYZ(i, lerp(cc.x, gp.getX(i), 0.4), lerp(cc.y, gp.getY(i), 0.4) + 0.02 * sin(i * 1.7), cc.z + (gp.getZ(i) - cc.z) * 1.9); } geo.computeVertexNormals();
    const road = p.add(new THREE.Mesh(geo, mat)); p.trash.push(geo, mat);
    const g = sled(p, 0.42), d = p.girl("fridaWinter", { size: 0.42 }).snap({ slide: 1, laugh: 1 }).arms("high"), q = V(0, 0, 0), tan = V(0, 0, 0); g.traverse((o) => { o.castShadow = false; }); d.group.traverse((o) => { o.castShadow = false; });
    p.tick((t) => {
      geo.setDrawRange(0, Math.floor(80 * smooth(2.0, 4.6, t)) * 60);
      const k = ((max(0, t - 4.2)) % 7) / 7, s = 0.42 * smooth(0, 0.08, k) * (1 - smooth(0.9, 1, k)) + 0.001; C.getPointAt(k, q); C.getTangentAt(k, tan);
      g.position.copy(q).add(V(0, 0.08, 0)); g.rotation.set(0, PI / 2, 0); g.rotateX(-Math.atan2(tan.y, tan.x)); g.scale.setScalar(s); d.group.scale.setScalar(s); g.updateMatrixWorld(true); d.at.copy(g.localToWorld(V(0, 0.33, 0))); d.group.quaternion.copy(g.quaternion);
      if (t > 4.3 && t % 0.12 < 0.034) p.glitter(q.clone().add(V(-0.2, 0.25, 0.1)), 1, 0.3);
    });
    return p.cam([-1.6, 1.75, 5.0, -1.6, 1.05, 0.4], [0.2, 1.95, 7.6, 0.2, 1.65, 0.1], 6, 34);
  },

  // ------------------------------------------------------------------ 13
  end() {
    const p = new Page("snowNight").snowfield({ seed: 41, castle: [3.4, 0, -12, 1.1, -0.2], houses: [["houseMia", -6.4, -13, 1.2, 0.35]] });
    p.shadowBox(7); p.stars(220); p.moon(-11, 15, -42, 4.6);
    const S = snowman(p, -0.9, 0, 0.6, 1.1, { turn: 0.12 }); snowProp(p, "spruce", -4.0, 0, -1.6, 1.15); snowProp(p, "spruceTall", 6.6, 0, -2.2, 1.0, 2);
    const g = sled(p, 1.1); g.position.set(1.5, 0, 0.9); g.rotation.y = -0.6; const ted = prop("teddy"); ted.position.set(0, 0.32, -0.1); ted.scale.setScalar(0.95); g.add(ted); p.tap(ted, () => { sound.squeak(); p.hearts(ted.getWorldPosition(V(0, 0, 0)).add(V(0, 0.4, 0))); });
    p.prop("lamp", 2.9, 0, -0.4); p.puff(2.9, 1.65, -0.2, 1.7, "#ffcf80", 0.6, true);
    p.tick((t) => { const k = sin(t * 1.4); S.head.rotation.z = 0.07 * k; S.mid.rotation.z = -0.03 * k; S.hat.position.set(-0.07 * 0.2 * k, S.hat.userData.home.y, S.hat.userData.home.z); S.hat.rotation.z = 0.07 * k; });
    trail(p, [[-6, 3.4], [-3.5, 2.0], [-1.6, 1.6]], { night: true }); p.miss = (ray) => { const q = ray.at(24, V(0, 0, 0)); if (q.y > 3) { sound.magic(); p.glitter(ray.at(12, V(0, 0, 0)), 30, 2, null, 0.35); } };
    p.lift = -0.12;
    return p.cam([-0.4, 2.0, 7.4, -0.3, 1.6, 0], [0, 2.4, 10.8, 0, 2.5, 0], 9, 36);
  },
};
