// Printsess Frida ja päkapikud: every page is a function that sets up a little 3D scene and says what moves when.
import * as THREE from "three";
import { Page } from "./stage.js";
import { prop } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { sound } from "./sound.js";
import { V, walk, room, flames, steam, bed, zzz } from "./places.js";
import { sill, garland, tree, jumpy, trail, santa, elf, snowProp, rope, spray } from "./wintersets.js";

const { sin, cos, PI, max, abs } = Math;
const RED = "#e0586a";

/** the living room at Christmas with the window that the slippers stand in */
function home(light, { curtain = RED, ...s } = {}) {
  const p = new Page(light);
  room(p, "roomLiving", { curtain, snow: true });
  garland(p);
  return [p, sill(p, s)];
}
/** a sweet in the slipper, sticking out */
const treat = (p, o, n, s = 1) => { const c = prop(n); c.position.set(0, 0.115, -0.02); c.rotation.set(-0.5, 0.4, 0.9); c.scale.setScalar(s); o.add(c); return c; };
/** notes in the air */
const notes = (p, d, t0, t1, every = 0.7) => { let next = t0; p.tick((t) => { if (t > next && t < t1) { next = t + every; p.floatUp("♪", d.headPos().add(V(0.3, 0.25, 0.2)), 0.36); } }); };
const lamps = (p, d, side = "R") => { d.hold(side, prop("lantern"), { size: 1.1, at: [0, -0.33, 0] }); const g = p.puff(0, 0.1, 0, 1.1, "#ffcf70", 0.55, true); d.items.at(-1).obj.add(g); return d; };

export const ELVES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("snowNight").snowfield({ seed: 3, castle: [-5.4, 0, -13, 1.0, 0.25], houses: [["houseMia", 4.2, -14, 1.2, -0.2], ["houseLenna", 9.5, -13, 1.2, -0.5]] });
    p.shadowBox(7); p.stars(200);
    tree(p, 3.9, -0.6, 1.12);
    const isa = p.girl("isaWinter", { x: -2.5, z: -0.1, turn: 0.2 }).arms("rest", "wave").snap({ laugh: 0.4 });
    const frida = p.girl("fridaWinter", { x: -1.25, z: 0.6, turn: 0.08 }).arms("out", "wave").snap({ laugh: 0.7 });
    const uku = p.girl("ukuWinter", { x: -0.15, z: 0.85 }).arms("up").snap({ laugh: 1 });
    const ema = p.girl("emaWinter", { x: 0.95, z: 0, turn: -0.12 }).arms("wave", "rest").snap({ laugh: 0.3 });
    lamps(p, elf(p, "elfOld", { x: 1.75, z: 1.5, turn: -0.2 }).arms("wave", "rest").snap());
    const girl = elf(p, "elfGirl", { x: 2.6, z: 1.35, turn: -0.3 }).arms("up").snap({ laugh: 1 });
    p.tick((t) => { if (t % 2.1 < 0.03) girl.hop(0.4); if ((t + 1) % 2.7 < 0.03) uku.hop(0.22); });
    p.at(4, () => frida.twirl()); p.at(6, () => { isa.set({ laugh: 1 }); ema.set({ laugh: 1 }); });
    p.lift = -0.13; // a title page: the words are at the top
    return p.cam([1.4, 1.75, 11.6, 0.3, 1.8, 0], [0.4, 1.5, 9.6, 0.5, 1.65, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 1: the slippers go on the window sill
  slippers() {
    const [p, S] = home("roomEvening", { bridge: true });
    p.prop("wreath", -0.6, 2.6, -2.55, 1.1); p.prop("nightstand", -0.6, 0, -2.1, 1.1); lamp(p, -0.6, 0.69, -2.1); p.prop("rug", 1.6, 0.01, 0.2, 1.1);
    const frida = p.girl("fridaPj", { x: 1.45, z: -1.45, turn: 2.5 }).snap({ laugh: 0.3 }), uku = p.girl("ukuPj", { x: 3.35, y: 0.44, z: -1.5, turn: -2.6 }).snap({ laugh: 0.4 });
    p.prop("stool", 3.35, 0, -1.5, 1.0);
    const put = (d, side, o, t0) => {
      const at = o.position.clone(), r = o.rotation.y, a = V(0, 0, 0), it = d.b[`hand${side}`];
      d.arm[side] = "hold"; d.arm[side === "L" ? "R" : "L"] = "hold"; d.snap(); d.look = o;
      const old = p.after;
      p.after = (t, dt) => { old?.(t, dt); if (t > t0 + 2) return; const k = smooth(t0, t0 + 1.3, t); it.getWorldPosition(a); a.y += 0.03; o.position.lerpVectors(a, at, k); o.position.y += sin(k * PI) * 0.12; o.rotation.y = lerp(d.group.rotation.y, r, k); };
      p.at(t0, () => d.arms("reach")).at(t0 + 1.7, () => { d.arms("rest"); p.glitter(at.clone().add(V(0, 0.15, 0.1)), 14, 0.7); });
    };
    put(frida, "R", S.Frida, 1.6); put(uku, "L", S.Uku, 3.6);
    p.tick((t) => { frida.group.rotation.y = lerp(2.5, 0.35, smooth(6, 6.8, t)); uku.group.rotation.y = lerp(-2.6, -0.4, smooth(6.4, 7.2, t)); });
    p.at(6, () => { frida.look = uku.b.head; uku.look = frida.b.head; frida.arms("hip", "hush").set({ talk: 0.6 }); }).at(7.5, () => { uku.arms("clap").set({ laugh: 1 }); }).at(10, () => { frida.set({ talk: 0, laugh: 0.6 }); frida.look = uku.look = V(2.5, 2.3, -4); });
    return p.cam([0.4, 1.9, 5.6, 1.6, 1.65, -1.6], [2.3, 1.7, 3.0, 2.4, 1.62, -1.8], 7, 34);
  },

  // ------------------------------------------------------------------ 2
  candy() {
    const [p, S] = home("room");
    p.prop("wreath", -0.6, 2.6, -2.55, 1.1); p.prop("bookcase", -3.0, 0, -2.25); p.prop("rug", 1.0, 0.01, 0.4, 1.2);
    const c = treat(p, S.Frida, "candyPink"), g = treat(p, S.Uku, "gingerMan", 1.1);
    const frida = p.girl("fridaPj", {}).snap({ laugh: 0.5 }), uku = p.girl("ukuPj", {}).snap({ laugh: 0.5 });
    p.prop("stool", 3.3, 0, -1.55, 1.0);
    walk(p, frida, [-2.4, 1.0], [1.6, -1.45], 0.2, 2.2, { run: 1, after: 2.5 }); 
    p.tick((t) => { // Uku runs after her and climbs on the stool
      const k = clamp((t - 0.6) / 2.2), h = smooth(2.8, 3.3, t);
      uku.at.set(lerp(-3.0, 3.3, k), 0.44 * h + 0.3 * sin(h * PI), lerp(2.2, -0.85, k) - 0.7 * h); uku.want.run = k > 0 && k < 1 ? 1 : 0;
      uku.group.rotation.y = lerp(t < 2.8 ? 2.0 : 2.0 + 1.7 * smooth(2.8, 3.2, t), 6.0, smooth(5.2, 6, t));
      if (t > 4.6) frida.group.rotation.y = lerp(2.5, 0.35, smooth(4.6, 5.4, t));
    });
    p.at(2.4, () => { frida.arms("rest", "reach"); frida.look = S.Frida; }).at(3.6, () => { uku.arms("reach"); uku.look = S.Uku; });
    p.at(4.2, () => { c.removeFromParent(); frida.hold("R", prop("candyPink"), { up: [0.3, 1, 0], at: [0, 0.07, 0.03], size: 1.35 }); frida.arms("rest", "wandUp").set({ laugh: 1, talk: 1 }); frida.look = null; frida.hop(0.35); p.glitter(V(1.6, 1.9, -1), 24, 1.4); });
    p.at(5.2, () => { g.removeFromParent(); uku.hold("L", prop("gingerMan"), { at: [0, 0.09, 0.03], size: 1.4 }); uku.arms("wandUp", "wave").set({ laugh: 1 }); uku.look = null; uku.hop(0.2); p.glitter(V(3.3, 1.8, -1), 24, 1.4); });
    p.at(9, () => frida.set({ talk: 0 }).twirl());
    return p.cam([-0.2, 1.9, 6.4, 0.8, 1.45, -1.0], [2.0, 1.75, 3.9, 2.35, 1.55, -1.6], 5, 34);
  },

  // ------------------------------------------------------------------ 3
  footprints() {
    const p = new Page("snowDawn").snowfield({ seed: 12, clear: 9, houses: [["houseKertu", -1.6, -15, 1.2, 0.1], ["houseEliise", 7.5, -16, 1.2, -0.2]] });
    p.shadowBox(8);
    const w = p.prop("wallOutside", -6.6, 0, -1.6, 1, 0.72); w.traverse((o) => { o.castShadow = false; });
    const big = snowProp(p, "spruceTall", 3.6, 0, -1.9, 1.05), two = snowProp(p, "spruce", 6.2, 0, -3.2, 1.15, 2); p.prop("drift", 4.9, 0, 0.3, 0.9);
    p.tap(big, () => { sound.puff(); spray(p, V(3.6, 2.6, -0.8), 14, 0.7); });
    trail(p, [[-4.6, -1.2], [-3.2, 0.2], [-1.2, 0.1], [0.4, 0.9], [2.0, 0.0], [2.6, -1.4], [3.0, -2.6]], { step: 0.2, wide: 0.05, size: 0.8 });
    trail(p, [[-4.4, -0.8], [-3.0, 0.7], [-1.0, 0.5], [0.8, 1.3], [2.3, 0.4], [3.0, -1.0]], { step: 0.2, wide: 0.05, size: 0.75 });
    const frida = p.girl("fridaWinter", {}).snap({ laugh: 0.3 }), uku = p.girl("ukuWinter", {}).snap({ laugh: 0.3 });
    walk(p, frida, [-5.0, 1.6], [-1.3, 1.5], 0.3, 3.8, { after: 1.4 }); walk(p, uku, [-6.0, 2.3], [-2.4, 2.1], 0.5, 4.2, { after: 1.35 });
    frida.set({ down: 0.6 }); uku.set({ down: 0.6 });
    // the elf looks out, sees them, and viuh!
    const e = elf(p, "elfYoung", { x: 2.6, z: -2.4, turn: -0.5 }).snap(); e.look = frida.b.head;
    p.tick((t) => {
      const peek = smooth(3.2, 3.8, t) * (1 - smooth(5.6, 5.9, t)), go = clamp((t - 6.2) / 1.0), back = smooth(10.2, 10.9, t);
      if (t < 6.2) { e.at.set(lerp(3.5, 2.15, peek), 0, -2.3); e.group.rotation.y = -0.5; e.group.rotation.z = 0.2 * peek; e.want.run = 0; e.at.y = 0; }
      else { e.group.rotation.z = -0.3 * back; e.at.set(go < 1 ? lerp(3.0, 5.9, go) : lerp(6.4, 5.05, back), 0, go < 1 ? -0.9 : -3.3); e.want.run = go > 0 && go < 1 ? 1 : 0; e.group.rotation.y = go < 1 ? PI / 2 : -0.5; }
    });
    p.at(4.2, () => { frida.set({ down: 0, wow: 1 }).arms("rest", "point"); uku.set({ down: 0, wow: 1 }).arms("cheek"); frida.look = uku.look = e.b.head; }).at(6.3, () => { spray(p, V(3.4, 0.2, -0.7), 12, 0.5); frida.set({ wow: 0, laugh: 1 }); uku.set({ wow: 0, laugh: 1 }).arms("up"); uku.hop(0.3); });
    return p.cam([-3.0, 2.0, 8.4, -2.4, 1.2, 0], [0.7, 2.0, 9.4, 0.9, 1.45, -0.6], 5, 36);
  },

  // ------------------------------------------------------------------ 4: seen from outside, in the dark
  peek() {
    const p = new Page("snowNight").snowfield({ seed: 5, clear: 12, trees: 12, fall: 200 });
    p.shadowBox(6); p.stars(120);
    const w = p.prop("wallOutside", 0, 0, 0); w.traverse((o) => { o.castShadow = false; });
    snowProp(p, "spruce", -4.3, 0, 1.2, 0.95); snowProp(p, "spruce", 4.4, 0, 1.0, 1.05, 2); p.prop("drift", -2.0, 0, 0.5, 0.9); p.prop("drift", 3.0, 0, 0.4, 0.8, 0.4);
    p.puff(0, 1.95, 0.35, 4.6, "#ffbf60", 0.3, true);
    const frida = p.girl("fridaPj", { x: -0.45, y: 0.5, z: -0.62, turn: 0.35 }).snap({ wow: 0.6 }).arms("cheek", "rest"), uku = p.girl("ukuPj", { x: 0.12, y: 0.68, z: -0.62, turn: 0.35 }).snap({ wow: 0.6 }).arms("cheek");
    p.prop("ladder", 0.95, 0, 0.3, 0.95);
    const old = elf(p, "elfOld", { x: 0.95, y: 0.86, z: 0.62, turn: -1.15, size: 1.15 }).snap({ laugh: 0.2 }).arms("hold");
    old.look = frida.b.head; frida.look = uku.look = old.b.head;
    p.tick((t) => { const k = smooth(0.4, 2.6, t); old.at.y = lerp(0.1, 0.98, k); old.at.z = lerp(0.85, 0.5, k); old.want.walk = k > 0 && k < 1 ? 1 : 0; });
    const girl = lamps(p, elf(p, "elfGirl", { x: -1.55, z: 1.5, turn: 0.5, size: 1.1 }).snap({ laugh: 0.6 }).arms("wave", "rest")), young = elf(p, "elfYoung", { x: 1.75, z: 1.3, turn: -0.6, size: 1.1 }).snap().arms("hush", "rest");
    girl.look = young.look = old.b.head;
    p.at(3.2, () => { frida.hop(0.1); frida.set({ talk: 0.5 }).arms("rest", "hush"); uku.set({ laugh: 0.7, wow: 0 }); }).at(5, () => { old.arms("hold", "wave").set({ laugh: 1 }); old.look = V(0.2, 1.9, 6); }).at(8, () => { old.look = frida.b.head; frida.set({ talk: 0, laugh: 0.8, wow: 0 }).arms("rest", "wave"); });
    return p.cam([-0.6, 2.0, 8.2, 0, 1.75, 0], [0.15, 1.85, 6.6, 0.12, 1.45, 0], 7, 34);
  },

  // ------------------------------------------------------------------ 5
  grumpy() {
    const [p] = home("roomEvening", { curtain: "#b48af0", slippers: false });
    const toys = floorToys(p);
    p.prop("toyChest", -3.1, 0, -1.6, 1.15, 0.35); p.prop("teddy", -3.6, 0, -0.1, 1.1, 0.6);
    const uku = p.girl("uku", { x: 0.35, z: 0.7, onTap: () => { sound.bump(); uku.hop(0.15); return false; } }).snap({ sad: 1 }).arms("hip"), frida = p.girl("frida", { x: -1.6, z: 0.2, turn: 0.8, lo: true }).snap().arms("rest", "point");
    frida.look = uku.b.head;
    uku.extra = (R, d, t) => { // frowning, stamping
      const on = t > 1.4 && t < 8.5 ? 1 : 0, k = max(0, sin(t * 9)) * on, k2 = max(0, -sin(t * 9)) * on;
      R("browL", 0, 0, 0.62); R("browR", 0, 0, -0.62); R("legL", -0.75 * k); R("shinL", 1.1 * k); R("legR", -0.75 * k2); R("shinR", 1.1 * k2); R("head", 0.05, sin(t * 7) * 0.25 * on);
      for (const n of ["browL", "browR"]) d.b[n] && (d.b[n].position.y -= 0.012);
    };
    p.tick((t) => { const on = t > 1.4 && t < 8.5; toys.forEach((o, i) => { o.position.y = o.userData.y0 + (on ? 0.05 * abs(sin(t * 9 + i * 0.4)) : 0); }); });
    p.at(1.4, () => uku.set({ talk: 0.8 })).at(8.5, () => { uku.set({ talk: 0 }).arms("side"); frida.arms("hip", "cheek"); });
    const e = elf(p, "elfOld", { x: 2.6, y: 0.95, z: -3.2, turn: -0.4, size: 1.1 }).snap().arms("rest"); e.look = uku.b.head;
    p.tick((t) => { e.at.y = lerp(0.3, 0.98, smooth(3.5, 4.4, t)); });
    p.at(6, () => e.arms("cheek"));
    return p.cam([0.4, 1.35, 5.0, 0.2, 0.95, 0], [0.5, 1.9, 7.0, 0.4, 1.3, -0.6], 7, 34);
  },

  // ------------------------------------------------------------------ 6: a potato!
  potato() {
    const [p, S] = home("room");
    p.prop("wreath", -0.6, 2.6, -2.55, 1.1); p.prop("rug", 1.6, 0.01, 0.2, 1.1);
    treat(p, S.Frida, "candyGreen");
    const pot = p.prop("potato", 0, 0, 0, 1.25), uku = p.girl("ukuPj", { x: 2.75, z: -0.9, turn: 2.9 }).snap().arms("rest", "reach");
    p.prop("stool", 3.7, 0, -1.7, 1.0);
    const frida = p.girl("fridaPj", { x: 1.45, z: -1.0, turn: 0.7 }).snap({ laugh: 0.3 }).arms("rest"); frida.look = uku.b.head;
    p.tap(pot, () => { sound.squeak(); hop = p.t; p.hearts(pot.position, "❤️", 3); });
    let hop = -9; const home_ = S.Uku.position.clone().add(V(0, 0.16, 0)), v = V(0, 0, 0), w = V(0, 0, 0);
    p.after = (t) => { // from the slipper into his hands; the two look at each other
      const k = smooth(2.0, 3.2, t), h = clamp((t - hop) / 0.5);
      uku.b.handL.getWorldPosition(v); uku.b.handR.getWorldPosition(w); v.lerp(w, 0.5).add(V(-0.03, 0.02, 0.06));
      pot.position.lerpVectors(home_, v, k); pot.position.y += 4 * h * (1 - h) * 0.25;
      pot.rotation.y = lerp(0, 0.95, k); pot.rotation.z = sin(t * 1.6) * 0.06 * k;
    };
    p.tick((t) => { uku.group.rotation.y = lerp(2.9, -0.95, smooth(2.1, 3.1, t)); });
    p.at(1.9, () => { uku.arms(() => [0.09, 0.74, 0.35]).set({ wow: 0.9 }); uku.look = pot; }).at(5, () => { frida.set({ laugh: 1 }).arms("rest", "mouth"); p.floatUp("?", uku.headPos().add(V(0.2, 0.3, 0)), 0.4); }).at(7, () => { uku.set({ wow: 0, sad: 0.4 }); p.floatUp("?", uku.headPos().add(V(-0.2, 0.3, 0)), 0.4); }).at(10, () => { uku.set({ sad: 0, laugh: 0.6 }); });
    return p.tour([[0, 1.6, 1.75, 4.6, 2.2, 1.35, -1.4], [3.2, 2.0, 1.45, 3.4, 2.3, 1.1, -1.0], [6, 2.35, 1.15, 1.9, 2.45, 0.84, -0.8], [9.5, 2.0, 1.45, 3.3, 2.15, 1.05, -0.9]], 32);
  },

  // ------------------------------------------------------------------ 7
  tidy() {
    const [p, S] = home("roomEvening", { curtain: "#b48af0" });
    S.Uku.visible = false;
    const chest = p.prop("toyChest", -0.1, 0, -0.9, 1.25), toys = floorToys(p); p.prop("teddy", -3.9, 0, -0.9, 1.1, 0.6);
    p.tap(chest, () => { sound.bump(); p.glitter(V(-0.1, 0.9, -0.5), 14); });
    const frida = p.girl("frida", { x: -1.45, z: 0.3, turn: 0.9, lo: true }).snap({ laugh: 0.4 }).arms("hold"), uku = p.girl("uku", { x: 1.1, z: 0.35, turn: -0.9 }).snap({ laugh: 0.4 }).arms("hold");
    // one toy after another hops into the chest
    toys.forEach((o, i) => { const a = o.position.clone(), t0 = 1.4 + i * 0.85, b = V(-0.1 + ((i % 3) - 1) * 0.3, 0.42 + 0.05 * (i % 2), -0.95 + 0.12 * (i % 2)), d = a.x < 0 ? frida : uku;
      p.tick((t) => { const k = clamp((t - t0) / 0.7); if (t < t0 || t > t0 + 1.2) return; o.position.lerpVectors(a, b, k); o.position.y = lerp(a.y, b.y, k) + 4 * k * (1 - k) * 0.95; o.rotation.x = k * PI * 2; });
      p.at(t0 - 0.3, () => { d.set({ down: 0.8 }).arms("side", "hold"); }).at(t0 + 0.15, () => { d.set({ down: 0 }).arms("rest", "high"); d.hop(0.14); }); });
    const end = 1.4 + toys.length * 0.85 + 0.6;
    p.at(end, () => { frida.arms("clap").set({ laugh: 1 }); p.glitter(V(-0.1, 1, -0.4), 30, 1.4); uku.arms("hold"); });
    // then the slipper goes back to the window
    const s = p.prop("slipperUku", 0, -9, 0, 1.1), at = S.Uku.position.clone(), v = V(0, 0, 0);
    walk(p, uku, [1.1, 0.35], [2.85, -1.35], end + 0.4, end + 2.0, { after: PI - 0.1 });
    p.tick((t) => { if (t < end + 0.3) uku.group.rotation.y = -0.9; else if (t > end + 4) uku.group.rotation.y = lerp(PI - 0.1, 0, smooth(end + 4, end + 4.7, t)); });
    p.after = (t) => { if (t < end) return; const k = smooth(end + 2.3, end + 3.2, t); uku.b.handR.getWorldPosition(v); v.y += 0.04; s.position.lerpVectors(v, at, k); s.rotation.y = lerp(uku.group.rotation.y, -0.5, k); };
    p.at(end + 2.2, () => uku.arms("high")).at(end + 4, () => { uku.arms("rest", "wave").set({ laugh: 1 }); p.glitter(at, 16); });
    return p.tour([[0, -0.4, 1.8, 6.4, -0.2, 1.1, 0], [end - 0.5, -0.2, 1.75, 6.2, 0, 1.1, 0], [end + 2.6, 1.0, 1.8, 5.8, 1.35, 1.35, -0.8]], 34);
  },

  // ------------------------------------------------------------------ 8
  note() {
    const [p, S] = home("room");
    p.prop("wreath", -0.6, 2.6, -2.55, 1.1); p.prop("rug", 1.2, 0.01, 0.4, 1.25); treat(p, S.Frida, "candyPink");
    const ema = p.girl("ema", { x: 1.1, z: -0.7, turn: 0.35 }).snap({ talk: 0.9, laugh: 0.2, down: 0.35 }).arms(() => [0.12, 0.86, 0.27]).snap();
    const n = ema.hold("R", prop("note"), { up: [0, 1, -0.35], front: [0, 0.35, 1], at: [-0.1, -0.02, 0.05], size: 1.2 }); p.jewels(n.obj, 1, { points: [[0.05, 0.1, 0.03]], size: 0.2 });
    const uku = p.girl("uku", { x: 2.75, z: 0.1, turn: -0.35 }).snap().arms("clap"), frida = p.girl("frida", { x: -0.45, z: 0.15, turn: 0.5, lo: true }).snap({ laugh: 0.4 }).arms("rest", "cheek");
    uku.look = frida.look = n.obj;
    p.at(4.4, () => { uku.look = null; uku.hold("L", prop("candyGreen"), { up: [0.3, 1, 0], at: [0, 0.08, 0.03], size: 1.5 }); uku.arms("up").set({ laugh: 1, jump: 1 }); p.confetti(V(2.7, 1.8, 0.4), 40, 3); frida.arms("clap").set({ laugh: 1 }); });
    p.at(5, () => ema.set({ talk: 0, laugh: 0.8, down: 0 })).at(9.5, () => uku.set({ jump: 0.4 }));
    p.tick((t) => { if (t > 5 && t < 10 && t % 0.5 < 0.03) p.glitter(V(2.75, 0.2, 0.3), 3, 0.7); });
    return p.cam([0.6, 1.75, 4.6, 1.0, 1.45, -0.4], [1.4, 1.7, 5.9, 1.25, 1.35, -0.4], 5, 34);
  },

  // ------------------------------------------------------------------ 9
  baking() {
    const p = new Page("room"); room(p, "roomDining", { curtain: "#ff9d9d", snow: true });
    garland(p);
    const st = p.prop("stove", -3.3, 0, -2.05, 1.2); p.prop("shelfKitchen", -0.6, 2.1, -2.55, 1.0);
    p.puff(-3.3, 0.5, -1.5, 1.9, "#ff9a3a", 0.35, true); steam(p, -3.3, 1.5, -1.5, 5); p.tap(st, () => { sound.chime(); p.hearts(V(-3.3, 1.4, -1), "❤️", 4); });
    const T = p.prop("tableBaking", 0.1, 0, 0.55, 1.12); p.tap(T, () => { sound.puff(); spray(p, V(0.05, 0.9, 0.6), 10, 0.35, 0.8); });
    const ema = p.girl("ema", { x: 0.05, z: -0.35 }).snap({ laugh: 0.5, down: 0.25 }), frida = p.girl("frida", { x: -1.15, z: -0.2, turn: 0.2, lo: true }).snap({ laugh: 0.5 }), uku = p.girl("uku", { x: 1.2, y: 0.28, z: -0.15, turn: -0.2 }).snap({ laugh: 0.6 });
    p.prop("stool", 1.2, -0.17, -0.15, 1.0);
    ema.arms((t) => [0.16, 0.72, 0.30 + 0.05 * sin(t * 3)]); // rolling the dough
    const h = frida.hold("R", prop("gingerHeart"), { at: [0, 0.1, 0.03], size: 1.35 }), m = uku.hold("L", prop("gingerMan"), { at: [0, 0.1, 0.03], size: 1.4 });
    frida.arms("hold", "wand"); uku.arms("wand", "hold");
    p.tick((t) => { m.obj.rotation.z += sin(t * 4) * 0.25; const bite = t % 5 > 3.2 && t % 5 < 3.9; uku.arm.L = bite ? "mouth" : "wand"; uku.want.chew = t % 5 > 3.8 && t % 5 < 4.9 ? 1 : 0; });
    p.at(3, () => { ema.look = uku.b.head; ema.set({ down: 0, talk: 0.7 }); }).at(6, () => { ema.look = null; ema.set({ down: 0.25, talk: 0 }); frida.set({ laugh: 1 }); frida.look = ema.b.head; }).at(8, () => { frida.look = null; p.hearts(h.obj.getWorldPosition(V(0, 0, 0)), "❤️", 3); });
    return p.cam([-1.1, 2.5, 6.0, -0.7, 1.25, 0], [0.4, 2.75, 5.1, 0.1, 1.15, 0.1], 9, 34);
  },

  // ------------------------------------------------------------------ 10
  tree() {
    const [p] = home("roomEvening", { slippers: false, bridge: true });
    const T = tree(p, 0.35, -0.75, 0.86, { star: false });
    const isa = p.girl("isa", { x: -0.95, z: 0.1, turn: 0.5, crown: false }).snap({ laugh: 0.4 }).arms((t) => [0.16, 1.03, 0.16]), uku = p.girl("uku", { x: -1.08, y: 1.62, z: -0.13, turn: 0.5 }).snap({ sit: 1, laugh: 0.5 }).arms("rest");
    const frida = p.girl("frida", { x: -2.3, z: 0.6, turn: 0.75, lo: true }).snap({ laugh: 0.4 }).arms("rest", "wave"), ema = p.girl("ema", { x: 2.05, z: 0.1, turn: -0.65 }).snap({ laugh: 0.3 }).arms("rest", "wand");
    const it = ema.hold("R", prop("gingerStar"), { at: [0, 0.1, 0.03], size: 1.2 }); 
    p.tap(it.obj, () => { sound.chime(); p.glitter(it.obj.getWorldPosition(V(0, 0, 0)), 12); });
    const st = p.prop("treeStar", 0, 0, 0, 0.86), v = V(0, 0, 0), top = T.group.localToWorld(T.star.position.clone()); let done = false;
    p.tap(st, () => { sound.magic(); p.glitter(st.position.clone().add(V(0, 0.15, 0.1)), 26, 1.4); });
    p.after = (t) => { // in his hands, up, and onto the top
      if (done) return;
      uku.b.handL.getWorldPosition(v); v.lerp(uku.b.handR.getWorldPosition(V(0, 0, 0)), 0.5); v.y += 0.06;
      const k = smooth(4.2, 5.8, t); st.position.lerpVectors(v, top, k); st.position.y += sin(k * PI) * 0.22; st.rotation.y = (1 - k) * 0.5 + k * PI * 2;
      if (k > 0 && k < 1) p.glitter(st.position.clone().add(V(0, 0.1, 0)), 1, 0.4);
      if (k >= 1) { done = true; sparkle(); }
    };
    const sparkle = () => { p.glitter(top.clone().add(V(0, 0.15, 0.2)), 60, 2.2, null, 0.2); uku.arms("up").set({ laugh: 1 }); frida.arms("up").set({ laugh: 1 }); frida.hop(0.35); ema.set({ laugh: 1 }); isa.set({ laugh: 1 }); p.jewels(T.group, 3, { points: [[0, 2.85, 0.1], [0.1, 2.9, 0.08], [-0.08, 2.8, 0.08]], size: 0.55 }); };
    uku.arms("hold").snap(); uku.look = frida.look = ema.look = st;
    p.at(2.4, () => uku.arms("high"));
    p.tick((t) => { const k = sin(t * 1.3) * 0.02; uku.at.x = -1.08 + k; uku.extra = (R) => { R("legL", 0.25, 0, 0.55); R("legR", 0.25, 0, -0.55); }; isa.extra = (R) => R("hips", 0, 0, -k); });
    p.at(8, () => { frida.look = null; frida.twirl(); });
    return p.tour([[0, -0.6, 1.6, 7.0, -0.1, 1.2, -0.3], [4.4, -0.5, 2.1, 5.2, -0.15, 1.95, -0.4], [7, -0.3, 2.1, 5.2, 0, 2.0, -0.4], [10, 0, 1.8, 7.0, 0, 1.45, -0.3]], 34);
  },

  // ------------------------------------------------------------------ 11
  dinner() {
    const p = new Page("roomEvening"); room(p, "roomDining", { curtain: RED, snow: true });
    garland(p); tree(p, -3.35, -1.5, 0.78, { gifts: true });
    const ch = p.prop("chandelier", 0, 3.95, 0.1, 0.95); flames(p, ch, CHANDELIER, 0.05);
    const star = p.prop("windowStar", 2.5, 2.98, -2.42, 0.85); p.tap(star, () => { sound.chime(); p.glitter(V(2.5, 2.6, -2.2), 18); }); p.puff(2.5, 2.62, -2.4, 1.1, "#ffd060", 0.4, true);
    p.prop("tableDining", 0, 0, 0.6); const y = 0.745;
    const w = p.prop("adventWreath", 0, y, 0.55, 0.85); flames(p, w, [45, 135, 225, 315].map((a) => [cos((a * PI) / 180) * 0.15, 0.265, sin((a * PI) / 180) * 0.15]), 0.04); p.tap(w, () => { sound.chime(); p.glitter(V(0, 1.1, 0.7), 16); });
    const f = p.prop("feast", 0.02, y, 0.93, 0.85); steam(p, 0, y + 0.18, 0.9, 3); p.tap(f, () => { sound.munch(); p.hearts(f.position.clone().add(V(0, 0.2, 0))); });
    const seats = [["isa", -1.78, 0.35, 1.05, 0.5], ["frida", -0.62, -0.2, 0.12, 0.56], ["uku", 0.62, -0.2, -0.12, 0.72], ["ema", 1.78, 0.35, -1.05, 0.5]], G = {};
    for (const [n, x, z, a, sy] of seats) {
      p.prop("chairRoyal", x - sin(a) * 0.14, 0, z - cos(a) * 0.14, n === "isa" || n === "ema" ? 1.2 : 1.08, a);
      const d = (G[n] = p.girl(n, { x, y: sy, z, turn: a, lo: n === "frida", onTap: (q) => { sound.giggle(q.voice); p.hearts(q.headPos()); q.set({ laugh: 1 }); p.at(p.t + 1.2, () => q.set({ laugh: 0.3 })); return false; } }).snap({ sit: 1, laugh: 0.3 }).arms(() => [0.2, 0.8, 0.28]).snap());
      const px = { isa: -1.1, frida: -0.58, uku: 0.58, ema: 1.1 }[n], pz = { isa: 0.68, frida: 0.3, uku: 0.3, ema: 0.68 }[n];
      p.prop("plateFeast", px, y, pz, 0.92, a); const gl = p.prop("glassMilk", px + (x < 0 ? 0.25 : -0.25), y, pz + 0.05, 0.85); p.tap(gl, () => { sound.clink(); p.hearts(gl.position, "✨", 1); });
      d.hold("R", prop("spoon"), { up: [0, 1, 0.1], front: [0, -0.1, 1], size: 1, at: [0, 0.01, 0.01] });
      p.tick((t) => { const c = ((t + d.seed) % 3.6) / 3.6, u = smooth(0.12, 0.34, c) * (1 - smooth(0.55, 0.75, c)); if (d.stop) return; d.arm.R = [lerp(0.19, 0.16, u), lerp(0.82, 1.06, u), lerp(0.34, 0.27, u)]; d.want.wow = c > 0.3 && c < 0.52 ? 0.8 : 0; d.want.chew = c > 0.6 || c < 0.08 ? 1 : 0; d.want.down = 0.4 * (1 - u); });
    }
    // Uku eats a potato, and likes it
    p.at(6, () => { G.uku.stop = true; G.uku.items[0].obj.visible = false; G.uku.set({ wow: 0, chew: 0, down: 0, laugh: 1 }).arms("rest", "wandUp"); const o = G.uku.hold("R", prop("potato"), { at: [0, 0.03, 0.03], size: 1.0 }); p.tap(o.obj, () => { sound.squeak(); p.hearts(o.obj.getWorldPosition(V(0, 0, 0))); }); G.ema.look = G.isa.look = G.frida.look = G.uku.b.head; });
    p.at(8, () => G.uku.arms("rest", "mouth").set({ chew: 1, laugh: 0 })).at(10, () => { G.uku.set({ chew: 0, laugh: 1 }).arms("rest", "wave"); p.hearts(G.uku.headPos(), "❤️", 4); for (const n of ["ema", "isa", "frida"]) G[n].set({ laugh: 1 }); });
    p.tick((t) => { p.sun.intensity = p.L.sunK * (1 + sin(t * 11) * 0.02 + sin(t * 17) * 0.015); });
    return p.cam([0, 1.8, 4.9, 0, 1.25, 0.2], [0, 2.0, 6.8, 0, 1.4, 0.1], 8, 34);
  },

  // ------------------------------------------------------------------ 12
  knock() {
    const p = new Page("roomEvening"); room(p, "roomLiving", { curtain: RED, snow: true }); garland(p, 4.0);
    const leaf = door(p, -1.6), s = santa(p, { x: -1.6, z: -2.2 }).snap({ laugh: 0.3 }).arms("rest"), sk = backpack(s); s.group.visible = false;
    const isa = p.girl("isa", { x: 0.35, z: -0.6, turn: -0.9 }).snap().arms("rest"), frida = p.girl("frida", { x: 1.35, z: 0.2, turn: -0.95, lo: true }).snap().arms("rest"), ema = p.girl("ema", { x: 2.75, z: -0.3, turn: -0.85 }).snap().arms("rest"), uku = p.girl("uku", { x: 2.1, z: 0.65, turn: -0.9 }).snap().arms("cheek");
    const all = [isa, frida, ema, uku]; all.forEach((d) => { d.look = V(-1.6, 1.4, -2.2); d.set({ wow: 0.8 }); });
    p.tick((t) => { leaf.userData.night.visible = t > 3.2; leaf.rotation.y = -1.95 * smooth(3.4, 4.6, t) + (t < 3.2 ? sin(t * 40) * 0.006 * (t % 1.4 < 0.5 ? 1 : 0) : 0); s.group.visible = t > 3.2; const k = smooth(5.2, 7.0, t); s.at.z = lerp(-2.35, -1.15, k); s.want.walk = k > 0.02 && k < 0.98 ? 1 : 0; });
    p.at(4.2, () => { s.arms("rest", "wave").set({ laugh: 1 }); all.forEach((d) => { d.set({ wow: 0, laugh: 1 }); d.look = s.b.head; }); frida.arms("up"); frida.hop(0.35); isa.arms("out", "rest"); ema.arms("clap"); spray(p, V(-1.6, 0.3, -1.6), 10, 0.5); }).at(8, () => { frida.arms("rest", "wave"); uku.arms("rest", "wave"); s.set({ laugh: 0.4 }); });
    p.tap(leaf, () => { sound.knock(); p.glitter(V(-1.9, 1.5, -1.6), 10); }); p.tap(sk, () => { sound.bells(); p.glitter(sk.getWorldPosition(V(0, 1, 0)), 16); });
    return p.cam([-1.1, 1.75, 4.6, -1.2, 1.5, -1.8], [0.35, 1.85, 6.6, 0.25, 1.5, -1.0], 5, 34);
  },

  // ------------------------------------------------------------------ 13
  poem() {
    const { p, s } = eve(); const frida = p.girl("frida", { x: 0.15, z: 0.75, turn: -0.35 }).snap({ talk: 0.9, laugh: 0.2 }).arms("dress");
    const ema = p.girl("ema", { x: 1.75, z: -0.75, turn: -0.4 }).snap({ laugh: 0.2 }).arms("clap"), uku = p.girl("uku", { x: 1.15, z: -0.2, turn: -0.4 }).snap({ laugh: 0.3 }).arms("rest");
    s.look = ema.look = uku.look = frida.b.head; ema.arms("lap");
    p.tick((t) => { if (t < 9) { const k = Math.floor(t / 1.5) % 3; frida.arms(...[["dress", "dress"], ["out", "wave"], ["dress", "point"]][k]); } });
    p.at(3.4, () => frida.hop(0.15)).at(9.2, () => { frida.set({ talk: 0, laugh: 0.4 }).arms("rest", "mouth"); }).at(10.2, () => { frida.arms("out", "out"); p.hearts(frida.headPos(), "❤️", 7); s.set({ laugh: 1 }).arms("rest", "clap"); ema.arms("clap"); uku.arms("clap"); });
    return p.cam([-0.2, 1.7, 5.4, -0.3, 1.4, 0], [-0.15, 1.8, 6.6, -0.15, 1.45, -0.2], 8, 34);
  },

  // ------------------------------------------------------------------ 14
  song() {
    const { p, s } = eve(); const ema = p.girl("ema", { x: 1.0, z: -0.1, turn: -0.35 }).snap({ laugh: 0.3 }).arms("rest"), uku = p.girl("uku", { x: 1.05, z: -0.75, turn: -0.2 }).snap().arms("cheek"), frida = p.girl("frida", { x: -0.3, z: 0.5, turn: -0.15, lo: true }).snap({ laugh: 0.3 }).arms("rest");
    p.tick((t) => { const a = smooth(1.2, 2.0, t) * (1 - smooth(2.8, 3.2, t)), b = smooth(4.0, 5.2, t); uku.at.set(1.05 + 0.5 * a + 0.95 * b, 0, -0.75 + 1.25 * b); uku.group.rotation.z = -0.2 * a * (1 - b); uku.want.walk = b > 0.02 && b < 0.98 ? 1 : 0; });
    s.look = frida.look = ema.look = uku.b.head;
    p.at(5.2, () => { uku.set({ talk: 1, laugh: 0.4, dance: 0.8 }).arms("out"); frida.set({ dance: 0.6 }).arms("clap"); }); notes(p, uku, 5.4, 12);
    p.at(8, () => { s.set({ laugh: 1, talk: 0 }).arms("lap", "clap"); }).at(12, () => { uku.set({ talk: 0, dance: 0, laugh: 1 }).arms("up"); uku.hop(0.3); ema.arms("clap"); p.confetti(V(1.9, 1.6, 0.6), 40, 3); });
    s.extra = (R, d, t) => { if (t > 8) { R("spine", -0.06 + 0.05 * sin(t * 9)); R("head", -0.12); } };
    return p.cam([0.9, 1.6, 5.2, 0.7, 1.2, -0.2], [-0.1, 1.8, 6.6, -0.05, 1.45, -0.2], 8, 34);
  },

  // ------------------------------------------------------------------ 15
  gifts() {
    const { p, s, sack } = eve({ train: true }); s.arms("rest", "wave").set({ laugh: 0.6 });
    const frida = p.girl("frida", { x: -0.05, z: -0.55, turn: 0.1 }).snap({ laugh: 0.8 }), uku = p.girl("uku", { x: 1.15, z: -0.45, turn: 0 }).snap({ laugh: 1 }).arms("up");
    const it = frida.hold("R", prop("doll"), { up: [0, 1, 0], at: [-0.09, -0.13, 0.05], size: 0.95 }); p.tap(it.obj, () => { sound.squeak(); p.hearts(it.obj.getWorldPosition(V(0, 0, 0)).add(V(0, 0.4, 0))); });
    frida.arms(() => [0.13, 0.86, 0.23], () => [0.1, 0.84, 0.25]).snap();
    frida.extra = (R, d, t) => R("chest", 0, sin(t * 1.6) * 0.16);
    p.confetti(V(-1.6, 1.6, 0.4), 60, 4); p.at(0.6, () => p.glitter(sack.position.clone().add(V(0, 1.1, 0.2)), 40, 2));
    p.at(3, () => { uku.set({ jump: 0.7 }); }).at(6, () => { uku.set({ jump: 0, down: 0.4 }).arms("point", "rest"); uku.look = p.engine; }).at(7, () => frida.twirl()).at(10, () => { frida.arms(() => [0.13, 0.86, 0.23], "wave").set({ talk: 1 }); uku.arms("rest", "wave").set({ talk: 1, down: 0 }); uku.look = null; }).at(12.5, () => { frida.set({ talk: 0 }); uku.set({ talk: 0 }); });
    const e = p.girl("ema", { x: 2.2, z: -1.15, turn: -0.3 }).snap({ laugh: 0.4 }).arms("clap"); e.look = uku.b.head;
    return p.cam([-0.6, 1.85, 6.4, -0.3, 1.25, 0], [0.4, 1.9, 6.2, 0.2, 1.1, 0.1], 9, 34);
  },

  // ------------------------------------------------------------------ 16
  bedtime() {
    const p = new Page("roomNight"); room(p, "roomBed", { curtain: "#c987c4", snow: true }); sill(p, { slippers: true, bridge: false });
    const B = bed(p, -1.55, 0, 0.45, "frida"), U = bed(p, 2.15, 0, 0.75, "uku", { s: 0.86 });
    p.prop("nightstand", 0.42, 0, 0.0, 1.0); lamp(p, 0.42, 0.63, 0.0, 0.85); p.prop("rug", 0.2, 0.01, 2.4, 1.1);
    const doll = prop("doll"); doll.position.set(-0.42, 0.9, 0.36); doll.rotation.set(-0.5, 0.5, 1.0); B.group.add(doll); p.tap(doll, () => { sound.squeak(); p.hearts(doll.getWorldPosition(V(0, 0, 0)).add(V(0, 0.3, 0))); });
    const tr = prop("trainEngine"); tr.position.set(-0.28, 1.0, 0.3); tr.rotation.set(0.15, -0.5, 0.1); U.group.add(tr); p.tap(tr, () => { sound.toot(); p.floatUp("♪", tr.getWorldPosition(V(0, 0, 0)).add(V(0, 0.3, 0)), 0.3); });
    zzz(p, -2.2, 1.45, 0.85, 0.26, 1.8); zzz(p, 1.55, 1.25, 1.1, 0.2, 1.5);
    ["elfYoung", "elfOld", "elfGirl"].forEach((n, i) => { const e = elf(p, n, { x: 1.98 + i * 0.5, y: 0.3, z: -3.1, turn: -0.35 }).snap({ laugh: 0.4 }).arms(i % 2 ? "rest" : "wave", i % 2 ? "wave" : "rest"); e.look = V(0, 1.3, 1.5);
      p.tick((t) => { e.at.y = lerp(0.15, 1.02, smooth(3 + i * 0.5, 4 + i * 0.5, t)); }); p.at(5 + i * 0.6, () => p.glitter(e.headPos(), 8, 0.5)); });
    return p.cam([-1.0, 1.75, 5.2, -0.9, 1.15, 0.2], [0.55, 1.95, 6.7, 0.65, 1.5, -0.4], 6, 34);
  },

  // ------------------------------------------------------------------ 17
  end() {
    const p = new Page("snowNight").snowfield({ seed: 9, castle: [4.4, 0, -13, 1.0, -0.25], houses: [["houseMia", -6.6, -12, 1.2, 0.35], ["houseLenna", -2.2, -15, 1.2, 0.1]] });
    p.shadowBox(7); p.stars(220); p.moon(-12, 14.5, -42, 4.4);
    tree(p, 0, -0.9, 1.1, { gifts: true });
    const E = [["elfOld", -1.75, 1.0, 0.3], ["elfYoung", 1.7, 1.0, -0.3], ["elfGirl", 2.55, 0.6, -0.45]].map(([n, x, z, a], i) => { const d = elf(p, n, { x, z, turn: a, size: 1.7 }).snap({ laugh: 0.5 }).arms("wave", i ? "wave" : "rest"); if (!i) lamps(p, d); p.tick((t) => { if ((t + i * 0.8) % 2.4 < 0.03) d.hop(0.35); }); return d; });
    lamps(p, elf(p, "elfYoung", { x: -2.75, z: 0.5, turn: 0.45, size: 1.6 }).snap().arms("wave", "rest"));
    // jõuluvana flies over with his reindeer
    const g = p.add(new THREE.Group()), sl = prop("sleigh"), R = [prop("reindeer"), prop("reindeer")], sk = prop("sack");
    g.add(sl, ...R, sk); sk.position.set(-0.05, 0.42, 0); sk.scale.setScalar(0.6); sk.position.x = -0.72; sk.position.y = 0.75;
    R.forEach((r, i) => r.position.set(1.95 + i * 1.15, 0.05, 0));
    const s = santa(p, { size: 0.62, y: 0.52, turn: PI / 2 }).snap({ sit: 1, laugh: 1 }).arms("hold", "wave"); g.add(s.group); s.at.set(0.0, 0.5, 0);
    rope(p, (v) => s.b.handL.getWorldPosition(v), (v) => R[1].localToWorld(v.set(0.2, 0.62, 0.08)), "#ffd447", 0.05);
    p.tap(g, () => { sound.bells(); sound.hoho(); p.glitter(g.position, 30, 2, null, 0.3); });
    p.tick((t) => { const k = ((t + 1.5) % 15) / 13; g.position.set(lerp(-11, 11, k), 3.9 + sin(k * PI) * 0.9, -5); g.rotation.z = cos(k * PI) * 0.16; R.forEach((r, i) => { r.position.y = 0.05 + 0.1 * sin(t * 6 + i * 1.5); r.rotation.z = 0.12 * sin(t * 6 + i * 1.5 + 1); }); if (t % 0.12 < 0.02) p.glitter(g.position.clone().add(V(-0.9, 0.3, 0)), 1, 0.3, null, 0.3); });
    p.lift = -0.1;
    return p.cam([0, 1.7, 8.8, 0, 1.9, 0], [0, 2.0, 11.4, 0, 2.7, 0], 9, 36);
  },
};

function lamp(p, x, y, z, s = 0.95) {
  const l = p.prop("lampBed", x, y, z, s), g = p.puff(x, y + 0.42, z + 0.1, 1.9, "#ffce7a", 0.42, true); let on = true;
  p.tap(l, () => { on = !on; sound.tick(); g.visible = on; });
}

/** blocks, cars and a ball all over the floor */
function floorToys(p) {
  return [["blockA", -0.75, 1.35, 0.5, 1.4], ["blockU", 1.35, 1.15, -0.4, 1.4], ["toyCar", -1.0, 0.0, 0.6, 1.7], ["blockB", 1.75, 0.1, 0.9, 1.4], ["blockF", -0.35, 0.05, 0.2, 1.4], ["trainEngine", 1.95, 1.35, 2.6, 1.35], ["wagonBalls", -1.7, 1.3, 0.5, 1.35]].map(([n, x, z, a, s]) => {
    const o = p.prop(n, x, 0, z, s, a); o.userData.y0 = 0;
    p.tap(o, () => { (n === "toyCar" || n === "trainEngine" ? sound.toot : sound.pop)(); p.glitter(o.position.clone().add(V(0, 0.3, 0)), 10); });
    return o;
  });
}

/** jõuluvana's sack over his shoulder */
function backpack(s) { const k = prop("sack"); k.position.set(-0.24, 0.52, -0.34); k.rotation.set(-0.12, 0.3, 0.18); k.scale.setScalar(0.68); s.body.add(k); return k; }

/** the front door in the back wall, the snowy night behind it; gives back the leaf (hinge left, opens into the room) */
function door(p, x) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 480;
  const g = c.getContext("2d"), sky = g.createLinearGradient(0, 0, 0, 480);
  sky.addColorStop(0, "#0e1240"); sky.addColorStop(0.55, "#3a3480"); sky.addColorStop(0.78, "#6a58a8"); g.fillStyle = sky; g.fillRect(0, 0, 256, 480);
  g.fillStyle = "#fff6d8"; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + 0.6 * ((i * 0.37) % 1); g.beginPath(); g.arc((Math.sin(i * 12.9) * 43758.5 % 1 + 1) % 1 * 256, (Math.sin(i * 78.2) * 24634.6 % 1 + 1) % 1 * 270, 0.8 + (i % 3) * 0.5, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = "#98a8e6"; g.beginPath(); g.moveTo(0, 350); g.quadraticCurveTo(80, 310, 256, 345); g.lineTo(256, 480); g.lineTo(0, 480); g.fill(); g.fillStyle = "#b4c0f2"; g.beginPath(); g.moveTo(0, 400); g.quadraticCurveTo(150, 360, 256, 410); g.lineTo(256, 480); g.lineTo(0, 480); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const S = new THREE.Shape(); S.moveTo(-0.77, 0); S.lineTo(-0.77, 2.2); S.absellipse(0, 2.2, 0.77, 0.57, PI, 0, true); S.lineTo(0.77, 0);
  const geo = new THREE.ShapeGeometry(S, 24), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.54 + 0.5, uv.getY(i) / 2.8);
  const m = new THREE.MeshBasicMaterial({ map: t, fog: false }), o = p.add(new THREE.Mesh(geo, m)); o.position.set(x, 0, -2.545); p.trash.push(t, geo, m);
  p.prop("doorFrame", x, 0, -2.56);
  const leaf = p.prop("doorLeaf", x - 0.745, 0, -2.47); leaf.userData.night = o; const w = prop("wreath"); w.position.set(0.75, 1.75, 0.06); w.scale.setScalar(0.85); leaf.add(w);
  p.snowfall(26, [x - 0.7, x + 0.7, 0.1, 2.5, -2.45, -2.1], 0.06);
  return leaf;
}

/** Christmas Eve: jõuluvana in the armchair, the sack beside him, the tree */
function eve({ train = false } = {}) {
  const [p] = home("roomEvening", { slippers: false });
  tree(p, 3.35, -0.95, 0.88, { gifts: true });
  p.prop("fireplace", -0.35, 0, -2.3, 1.0); p.prop("rug", 0.3, 0.01, 0.8, 1.45);
  p.prop("armchair", -2.05, 0, -0.65, 1.2, 0.5);
  const s = santa(p, { x: -1.98, y: 0.66, z: -0.42, turn: 0.55 }).snap({ sit: 1, laugh: 0.3 }).arms("lap").snap();
  const k = p.prop("sack", -3.45, 0, 0.2, 1.05, 0.4); p.tap(k, () => { sound.bells(); p.glitter(k.position.clone().add(V(0, 1.1, 0)), 24, 1.6); });
  fire(p, -0.35, -2.05);
  if (train) { // round and round
    const x0 = 0.35, z0 = 1.3, a = 1.0, b = 0.55, sc = 1.12; p.prop("trainTrack", x0, 0.02, z0, sc);
    const T = ["trainEngine", "wagonGifts", "wagonBalls"].map((n) => { const o = p.prop(n, 0, 0, 0, 1.05); o.children[0].rotation.y += 0; return o; }); p.engine = T[0]; let fast = -9;
    p.tap(T[0], () => { fast = p.t; sound.toot(); p.floatUp("♪", T[0].position.clone().add(V(0, 0.4, 0)), 0.35); });
    let w = 0;
    p.tick((t, dt) => { w += dt * (0.75 + 1.4 * clamp(1 - (t - fast) / 3)); T.forEach((o, i) => { const u = -(w - i * 0.36); o.position.set(x0 + cos(u) * a * sc, 0.055, z0 + sin(u) * b * sc); o.rotation.y = Math.atan2(-(-cos(u) * b), sin(u) * a); }); });
    let next = 1; p.tick((t) => { if (t > next) { next = t + 0.5; const q = p.puff(0, 0, 0, 0.1, "#ffffff", 0.6), c = T[0].localToWorld(V(0.115, 0.3, 0)); q.position.copy(c); p.bits.push({ m: q, life: 1.2, own: [], step(dt) { q.position.y += dt * 0.4; q.scale.setScalar(0.1 + (1.2 - this.life) * 0.2); q.material.opacity = this.life * 0.45; } }); } });
  }
  return { p, s, sack: k };
}
/** flames in the fireplace */
export function fire(p, x, z, y = 0.3) {
  flames(p, p.scene, [[x - 0.18, y, z], [x, y + 0.04, z + 0.04], [x + 0.18, y, z]], 0.15);
  p.puff(x, 0.6, z + 0.35, 2.4, "#ff9a3a", 0.28, true);
}
const CHANDELIER = [0, 1, 2, 3, 4, 5].map((i) => [0.44 * sin((i * PI) / 3), -0.48, 0.44 * cos((i * PI) / 3)]);
