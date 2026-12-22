// Printsess Frida päev: every page is a function that sets up a little 3D scene and says what moves when.
import * as THREE from "three";
import { Page, rand } from "./stage.js";
import { prop, tint } from "./models.js";
import { smooth, lerp, clamp, CROWN } from "./princess.js";
import { Dragon } from "./dragon.js";
import { sound } from "./sound.js";
import { V, ALL, COLOUR, SLIDE, PLUMS, walk, room, flames, steam, bed, zzz, row } from "./places.js";

const { sin, cos, PI, max, min, abs } = Math;
const cap = (n) => n[0].toUpperCase() + n.slice(1);

/** bunch of flowers on both sides near the reader */
function border(p) {
  for (const [n, x, z, s, a] of [["tulips", -5.6, 2.6, 1.3, 0], ["tulips", 5.7, 2.4, 1.3, 2], ["bush", -7.2, 0.6, 1.1, 1], ["bush", 7.4, 0.4, 1.15, 2]]) p.prop(n, x, 0, z, s, a);
}
/** a trail of glitter from a wand's tip */
function trail(p, item, every = 0.09, colour = null) {
  let next = 0;
  const v = V(0, 0, 0);
  p.tick((t) => { if (t > next) { next = t + every; item.obj.localToWorld(v.set(0, 0.45, 0)); p.glitter(v, 1, 0.35, colour, 0.12); } });
}
const wandOf = (d, side = "R", up = [side === "R" ? -0.25 : 0.25, 1, 0.2]) => d.hold(side, prop(`wand${cap(d.who)}`), { up, size: 1.15 });

export const PAGES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("pink").meadow({ seed: 3, castle: [0, 0, -11.5, 1.12] });
    p.shadowBox(7);
    border(p);
    const g = row(p, [["mia", -2.35, 0.5, 0.2], ["lenna", -1.25, 0.1, 0.1], ["eliise", 1.25, 0.1, -0.1], ["kertu", 2.35, 0.5, -0.2]]);
    const frida = p.girl("frida", { z: 1.0 }).arms("dress").snap();
    g.mia.arms("rest", "wave").snap(); g.kertu.arms("wave", "rest").snap(); g.lenna.arms("up").snap({ laugh: 0.6 }); g.eliise.arms("up").snap({ laugh: 0.6 });
    p.tick((t) => { if (sin(t * 1.2) > 0.96) g.lenna.hop(0.22); if (sin(t * 1.2 + 2) > 0.96) g.eliise.hop(0.22); });
    p.at(2.4, () => { frida.twirl(); p.glitter(V(0, 1.8, 1.2), 24, 1.6); }).at(4, () => frida.arms("rest", "wave"));
    p.butterflies(3, 0, 2.2, -0.6, 3.4);
    p.lift = -0.13; // a title page: the words are at the top
    return p.cam([1.2, 1.75, 11, 0, 1.75, 0], [0, 1.5, 9.0, 0, 1.6, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 1
  wake() {
    const p = new Page("room");
    room(p, "roomBed");
    p.prop("rug", -0.4, 0.01, 1.9, 1.15);
    const B = bed(p, -1.75, 0, -0.75, "frida", { sleep: 1 }), frida = B.girl;
    const ns = p.prop("nightstand", 0.35, 0, -1.45, 1.05);
    const crown = p.prop("crownFrida", 0.35, 0.66, -1.42, 1);
    p.jewels(crown, 3); p.tap(crown, () => { sound.chime(); p.glitter(crown.position.clone().add(V(0, 0.15, 0)), 18); });
    const teddy = p.prop("teddy", -0.85, 0.92, -0.35, 0.95, 0.5);
    p.tap(teddy, () => { sound.squeak(); p.hearts(teddy.position.clone().add(V(0, 0.4, 0))); });
    p.prop("toybox", 3.7, 0, -1.6, 1, -0.3);
    p.sunSprite.position.y = 1.6; p.tick((t) => { p.sunSprite.position.y = lerp(1.6, 3.7, smooth(0, 3.5, t)); });
    // she sits up in bed
    const q0 = frida.group.quaternion.clone(), p0 = frida.group.position.clone();
    const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2 - 0.85, 0)), p1 = V(-0.62, 0.62, 0.0);
    p.at(1.4, () => frida.set({ sleep: 0 }));
    p.tick((t) => {
      const k = smooth(1.7, 2.7, t);
      frida.group.quaternion.slerpQuaternions(q0, q1, k); frida.group.position.lerpVectors(p0, p1, k);
      frida.lying = k < 0.5; frida.want.slide = k > 0.02 ? 1 : 0;
      B.blanket.position.x = 0.16 * k; B.blanket.scale.y = 1 - 0.12 * k;
      if (k > 0.05) frida.now.slide = max(frida.now.slide, k);
    });
    p.at(2.7, () => frida.set({ yawn: 1 }).arms("stretch")).at(5.2, () => { frida.set({ yawn: 0, laugh: 1, talk: 1 }).arms("rest", "wave"); }).at(8.5, () => frida.set({ talk: 0, laugh: 0 }).arms("lap", "wave"));
    return p.cam([-1.9, 1.7, 5.4, -1.6, 1.05, -0.6], [0.1, 1.75, 8.1, -0.05, 1.42, -0.6], 5.5, 34);
  },

  // ------------------------------------------------------------------ 2
  teeth() {
    const p = new Page("room");
    room(p, "roomBath", { curtain: "#bfe6ff" });
    p.prop("basin", 0, 0, 0.55); p.prop("mirrorWall", 0, 2.25, -2.55, 1.15); p.prop("bathmat", 0, 0.01, -0.2);
    p.prop("towelRail", -3.5, 0, -1.9); p.prop("plant", 3.7, 0, -1.8, 0.9);
    const mug = p.prop("toothmug", 0.72, 0.73, 0.55), duck = p.prop("duck", -0.72, 0.73, 0.6, 1.1, 0.4);
    p.tap(duck, () => { sound.quack(); p.tick(((t0) => (t) => { duck.rotation.z = sin((t - t0) * 14) * 0.2 * max(0, 1 - (t - t0)); })(p.t)); });
    p.tap(mug, () => { sound.clink(); p.hearts(mug.position, "✨", 1); });
    const frida = p.girl("fridaPj", { z: -0.12, onTap: () => { sound.chime(); p.glitter(frida.headPos().add(V(0, -0.2, 0.3)), 20); return false; } }).snap({ laugh: 0.45 });
    const brush = (t) => { const side = sin(t * 1.1) > 0 ? 1 : -1; return [0.37 + 0.035 * sin(t * 13) + 0.03 * side, 1.11 + (sin(t * 0.55) > 0 ? 0.01 : -0.008), 0.265]; };
    frida.arms("hip", brush).snap();
    frida.hold("R", prop("toothbrush"), { up: [0, -0.9, -0.45], front: [0, 0.45, -0.9], size: 1.6, at: [0, 0, 0.02] });
    frida.look = V(0, 1.25, 7);
    // foam bubbles
    const geo = new THREE.SphereGeometry(1, 16, 12), mat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.32, roughness: 0.05, iridescence: 1, iridescenceIOR: 1.5, depthWrite: false });
    p.trash.push(geo, mat);
    for (let i = 0; i < 12; i++) {
      const m = p.add(new THREE.Mesh(geo, mat)); let born = i * 0.45, popped = -9;
      p.tap(m, () => { popped = p.t; sound.pop(); p.glitter(m.position, 6, 0.8); });
      p.tick((t) => { const k = ((t - born) % 5.4) / 5.4; const on = t > born && !(t - popped < 5.4 * (1 - k)); m.visible = on; m.position.set(-0.1 + sin(i * 2.4 + t * 0.9) * (0.15 + k * 0.7), 1.15 + k * 1.75, 0.55 + 0.2 * cos(i)); m.scale.setScalar((0.035 + 0.03 * (i % 3)) * smooth(0, 0.15, k)); });
    }
    p.at(8.5, () => { frida.arms("hip", "rest"); frida.set({ laugh: 1 }); frida.items[0].obj.visible = false; p.jewels(frida.b.head, 2, { points: [[0.015, 0.1, 0.23], [-0.018, 0.1, 0.23]], size: 0.2 }); });
    return p.cam([0.2, 1.7, 6.6, 0, 1.45, 0], [0, 1.5, 4.4, 0, 1.25, 0], 9, 32);
  },

  // ------------------------------------------------------------------ 3: the finery, from the shoes to the crown
  dress() {
    const p = new Page("room");
    room(p, "roomBed", { curtain: "#d5b8ff" });
    const w = p.prop("wardrobe", -2.9, 0, -1.9, 1, 0.12);
    for (const [n, x, a] of [["L", -0.8, -1.9], ["R", 0.8, 1.9]]) { const d = prop(`wardrobeDoor${n}`); d.position.set(...(DOOR[n] ?? [x, 0, 0.4])); d.rotation.y = a; w.add(d); }
    p.prop("mirrorTall", 3.1, 0, -0.9, 1, -0.45); p.prop("rug", 0, 0.01, 0.3, 1.1);
    p.prop("stool", -1.7, 0, 0.2, 1);
    const frida = p.girl("frida", { z: 0.3, crown: false }).arms("dress").snap();
    const crown = p.prop("crownFrida", 0, 3, 0.3); p.jewels(crown, 4, { size: 0.24 });
    p.tap(crown, () => { sound.magic(); p.glitter(crown.getWorldPosition(V(0, 0, 0)), 30, 1.5); });
    p.jewels(frida.b.footL, 1, { points: [[0.0, 0.01, 0.09]], size: 0.13 }); p.jewels(frida.b.footR, 1, { points: [[0, 0.01, 0.09]], size: 0.13 });
    p.jewels(frida.b.spine, 1, { points: [[0, 0, 0.13], [0.05, 0, 0.12], [-0.05, 0, 0.12]], size: 0.16 });
    let on = false;
    p.tick((t) => { // the crown floats down onto her head
      if (on) return;
      const k = smooth(7.2, 9.4, t);
      crown.position.set(sin(t * 1.4) * 0.12 * (1 - k), lerp(2.6, 1.486, k), 0.31); crown.rotation.y = (1 - k) * 5;
      crown.visible = t > 5.5; crown.scale.setScalar(max(0.001, smooth(5.5, 6.3, t) * lerp(1, CROWN.size, k)));
      if (k >= 1) { on = true; frida.wear(crown); frida.arms("dress"); p.glitter(V(0, 1.8, 0.4), 40, 1.6); frida.set({ laugh: 1, wow: 0 }); }
    });
    p.at(6, () => { frida.look = crown; frida.set({ wow: 0.8 }); }).at(9.6, () => { frida.look = null; }).at(10.4, () => frida.twirl()).at(12.5, () => frida.set({ laugh: 0 }).arms("dress", "wave"));
    p.at(0.8, () => { frida.set({ tiptoe: 1 }); }).at(2.2, () => frida.set({ tiptoe: 0 })).at(3.0, () => frida.twirl());
    return p.tour([[0, 0.55, 0.5, 2.0, 0.02, 0.16, 0.35], [2.2, 0.35, 0.42, 2.1, 0, 0.18, 0.35], [4.2, -0.5, 1.0, 3.1, 0, 0.62, 0.3], [6.2, 0.2, 1.7, 3.6, 0, 1.55, 0.3], [9.8, 0, 1.75, 3.5, 0, 1.55, 0.3], [12, 0.2, 1.5, 6.4, 0, 1.2, 0.2]], 32);
  },

  // ------------------------------------------------------------------ 4
  read() {
    const p = new Page("room");
    room(p, "roomLiving", { curtain: "#ffd9a8" });
    p.prop("bookcase", -3.0, 0, -2.25); p.prop("plant", 3.9, 0, -1.9); p.prop("rug", 0, 0.01, 1.0, 1.25);
    p.prop("armchair", 0, 0, -0.35, 1.08); p.prop("stool", 1.7, 0, 0.9, 0.9); p.prop("teddy", 1.7, 0.4, 0.9, 0.9, -0.4);
    const frida = p.girl("frida", { y: 0.6, z: -0.12, onTap: () => { sound.giggle(); frida.set({ laugh: 1 }); p.at(p.t + 1.2, () => frida.set({ laugh: 0.3 })); return false; } }).snap({ sit: 1, dangle: 1, down: 0.45, talk: 0.5 }).arms("book").snap();
    const bk = p.add(new THREE.Group()); bk.position.set(0, 0.95, 0.31); bk.rotation.x = 0.62;
    bk.add(prop("bookOpen"));
    const page = prop("bookPage"); page.position.y = 0.03; bk.add(page);
    p.tick((t) => { const k = (t % 4.2) / 4.2; page.rotation.z = smooth(0.0, 0.22, k) * PI; page.visible = k < 0.24; });
    // what is in the books comes out of them
    const show = (n, s, turn, home, sfx) => {
      const g = p.prop(n, 0, 0, 0, s, turn); let jump = -9;
      p.tap(g, () => { jump = p.t; sfx(); p.glitter(g.position.clone().add(V(0, 0.2, 0)), 14); });
      return (t, k) => {
        g.visible = k > 0.01; g.scale.setScalar(max(0.001, s * k));
        const j = clamp((t - jump) / 0.6);
        g.position.lerpVectors(V(0, 1.05, 0.4), home, smooth(0, 1, k)); g.position.y += 4 * j * (1 - j) * 0.35 + sin(t * 2.2 + home.x * 3) * 0.035;
        return g;
      };
    };
    const frog = show("frog", 1.15, 0.2, V(0.82, 1.32, 0.75), sound.ribbit), fairy = show("fairy", 1.5, 0.3, V(-0.05, 1.98, 0.5), sound.magic), drg = show("dragonSmall", 1.7, 0.7, V(-0.95, 1.4, 0.7), sound.puff);
    p.tick((t) => {
      const d = drg(t, smooth(1.2, 2.2, t)); d.rotation.y = 0.7 + sin(t * 0.9) * 0.3;
      const f = fairy(t, smooth(3.2, 4.2, t)); f.position.x += sin(t * 1.1) * 0.35; f.rotation.y = sin(t * 1.1 + 1) * 0.6; f.position.y += 0.05;
      const g = frog(t, smooth(5.4, 6.2, t)); const h = clamp(((t - 6.6) % 1.7) / 0.6); if (t > 6.6) { g.position.y += 4 * h * (1 - h) * 0.28; g.scale.y *= 1 + 0.12 * sin(h * PI * 2); }
    });
    p.jewels(bk, 2, { points: [[0.2, 0.1, 0], [-0.2, 0.12, 0.1], [0, 0.2, 0]], size: 0.2 });
    p.at(5.6, () => { frida.look = V(0.8, 1.3, 0.9); frida.set({ laugh: 1, down: 0.1, talk: 0 }); }).at(9.5, () => { frida.look = null; frida.set({ laugh: 0.3, down: 0.4 }); });
    return p.cam([0.5, 1.75, 7.2, 0, 1.2, 0], [0, 1.6, 5.1, 0, 1.3, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 5
  friends() {
    const p = new Page("day").meadow({ seed: 8, castle: [-6.4, 0, -9.5, 1.0, 0.3] });
    p.shadowBox(7.5, 0.5, 0);
    const frida = p.girl("frida", {}).snap({ laugh: 0.7 });
    walk(p, frida, [-6.4, -4.2], [-1.75, 0.7], 0.2, 3.2, { after: 0.75, run: 1 });
    p.at(3.3, () => { frida.arms("rest", "wave"); frida.hop(0.3); }).at(7, () => frida.arms("dress").twirl()).at(9, () => frida.arms("up").set({ laugh: 1 }));
    const g = row(p, [["mia", 0.45, 0.3, -0.45], ["lenna", 1.55, -0.1, -0.4], ["eliise", 2.65, 0.15, -0.5], ["kertu", 3.75, 0.55, -0.6]]);
    Object.values(g).forEach((d, i) => {
      d.look = frida.b.head; d.arms(i % 2 ? "up" : "rest", "wave").snap({ laugh: i % 2 ? 1 : 0.4, talk: 0.6 });
      p.tick((t) => { if (t < 9 && (t * 0.9 + i * 0.27) % 1.3 < 0.03) d.hop(0.2 + 0.06 * (i % 2)); });
    });
    p.at(10, () => Object.values(g).forEach((d) => d.set({ talk: 0 })));
    p.butterflies(3, 1, 2.1, -1, 3.6); border(p);
    return p.cam([-1.8, 1.7, 9, -1.2, 1.35, 0], [0.9, 1.6, 7.9, 0.95, 1.25, 0], 7, 34);
  },

  // ------------------------------------------------------------------ 6
  ball() {
    const p = new Page("day").meadow({ seed: 15, castle: [8.5, 0, -14, 0.85, -0.3] });
    p.shadowBox(7);
    const at = [["mia", -3.1, 0.7, 0.55], ["lenna", -1.7, -0.7, 0.25], ["frida", 0, -1.1, 0], ["eliise", 1.7, -0.7, -0.25], ["kertu", 3.1, 0.7, -0.55]];
    const g = row(p, at), names = at.map((a) => a[0]);
    const ball = p.prop("ball"), order = [2, 4, 1, 3, 0, 2, 0, 3, 1, 4], T = 2.0;
    let extra = -9;
    p.tap(ball, () => { extra = p.t; sound.bump(); p.glitter(ball.position, 16, 1.4); });
    const hand = (i) => V(at[i][1] + sin(at[i][3]) * 0.3, 1.95, at[i][2] + 0.35);
    let last = -1;
    p.tick((t) => {
      const n = Math.floor(t / T), k = (t / T) % 1, a = order[n % 10], b = order[(n + 1) % 10];
      ball.position.lerpVectors(hand(a), hand(b), k);
      const e = clamp((t - extra) / 1.0);
      ball.position.y += 4 * k * (1 - k) * (1.75 + 0.3 * (n % 2)) + 4 * e * (1 - e) * 0.8;
      ball.rotation.set(t * 3.2, t * 1.4, 0);
      names.forEach((m, i) => {
        const d = g[m]; d.look = ball;
        const mine = (i === b && k > 0.45) || (i === a && k < 0.22);
        d.arms(mine ? "high" : i % 2 ? "up" : "clap");
        // everybody runs a little towards the ball
        const home = at[i], pull = i === b ? 0 : 0.35;
        const tx = home[1] + clamp(ball.position.x - home[1], -1, 1) * pull, tz = home[2] + 0.25 * pull * sin(t + i);
        const dx = tx - d.at.x; d.at.x += dx * 0.05; d.at.z += (tz - d.at.z) * 0.05; d.want.walk = clamp(abs(dx) * 4) > 0.35 ? 1 : 0;
        if (n !== last) d.set({ laugh: i % 2 === n % 2 || i === b ? 1 : 0.3 });
      });
      if (n !== last) { last = n; g[names[a]].hop(0.32, t); }
    });
    p.butterflies(2, -1, 2.4, -2, 4); border(p);
    return p.cam([-2.2, 1.8, 9.2, -0.6, 1.75, 0], [1.2, 1.9, 8.8, 0.3, 1.8, 0], 11, 34);
  },

  // ------------------------------------------------------------------ 7
  slide() {
    const p = new Page("day").meadow({ seed: 21, clear: 9.5, castle: [12, 0, -17, 0.9, -0.5] });
    p.shadowBox(7.5);
    p.prop("slide"); p.prop("fence", -6.6, 0, -2.6); p.prop("fence", 6.4, 0, -2.6); p.prop("lamp", 5.4, 0, -1.7); p.prop("tulips", -4.6, 0, 1.6, 1.2); p.prop("tulips", 4.5, 0, 1.7, 1.2, 2);
    const curve = new THREE.CatmullRomCurve3(SLIDE.map(([x, y]) => V(x, y, 0)));
    const T = 10.5, pos = V(0, 0, 0), tan = V(0, 0, 0);
    ["frida", "mia", "lenna", "eliise", "kertu"].forEach((n, i) => {
      const d = p.girl(n, { lo: true }).snap();
      let was = -1;
      const place = (x, y, z, r) => { d.at.set(x, y, z); d.group.rotation.set(0, r, 0); };
      p.tick((t) => {
        const c = (((t - 1.0 - i * (T / 5)) / T) % 1 + 1) % 1, S = (a, b) => clamp((c - a) / (b - a));
        const ph = c < 0.2 ? 0 : c < 0.27 ? 1 : c < 0.34 ? 2 : c < 0.72 ? 3 : c < 0.93 ? 4 : 5;
        if (ph === 0) { // down: viuh!
          const k = S(0, 0.2), e = k < 1 ? 0.35 * k + 0.65 * k * k * (1.6 - 0.6 * k) : 1;
          curve.getPointAt(clamp(e), pos); curve.getTangentAt(clamp(e), tan);
          d.at.copy(pos).add(V(0, 0.1, 0)); d.group.rotation.set(0, PI / 2, 0); d.group.rotateX(-Math.atan2(tan.y, tan.x));
        } else if (ph === 1) { const k = S(0.2, 0.27); place(lerp(SLIDE.at(-1)[0], SLIDE.at(-1)[0] + 0.55, k), lerp(SLIDE.at(-1)[1], 0, smooth(0, 1, k)), 0, PI / 2); }
        else if (ph === 2) place(SLIDE.at(-1)[0] + 0.55, 0, lerp(0, 0.3, S(0.27, 0.34)), lerp(PI / 2, 0.2, smooth(0, 1, S(0.27, 0.34))));
        else if (ph === 3) { // back round to the ladder, behind the slide
          const k = S(0.34, 0.72), P = [[SLIDE.at(-1)[0] + 0.55, 0.3], [SLIDE.at(-1)[0] + 0.4, -1.5], [-3.6, -1.6], [LADDER[0], LADDER[2]]];
          const L = [0.16, 0.86, 1], j = k < L[0] ? 0 : k < L[1] ? 1 : 2, u = (k - (j ? L[j - 1] : 0)) / (L[j] - (j ? L[j - 1] : 0));
          place(lerp(P[j][0], P[j + 1][0], u), 0, lerp(P[j][1], P[j + 1][1], u), Math.atan2(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]));
        } else if (ph === 4) { const k = S(0.72, 0.93); place(lerp(LADDER[0], LADDER[3], k), lerp(0, 3.6, k), 0, PI / 2); }
        else { const k = S(0.93, 1); place(lerp(LADDER[3], SLIDE[0][0], smooth(0, 1, k)), 3.6 + 0.02, 0, PI / 2); }
        if (ph !== was) {
          was = ph;
          d.set({ slide: ph === 0 || ph === 5 ? 1 : 0, run: ph === 3 ? 1 : 0, walk: ph === 4 ? 1 : 0, laugh: ph < 3 ? 1 : 0.2 });
          d.arms(ph === 0 ? "high" : ph === 2 ? "up" : ph === 4 ? (t2) => [0.13, 1.05 + 0.1 * sin(t2 * 8), 0.3] : "rest");
          if (ph === 4 || ph === 5) d.arm.R = ph === 4 ? (t2) => [0.13, 1.05 - 0.1 * sin(t2 * 8), 0.3] : "rest";
          if (ph === 1) d.now.slide = min(d.now.slide, 0.6);
          if (ph === 2) { d.hop(0.35, t); p.glitter(V(d.at.x, 0.4, 0.2), 10); }
        }
      });
    });
    return p.cam([-1.4, 3.2, 12.4, -1.0, 2.9, 0], [0.8, 2.6, 12.6, 0.2, 2.6, 0], 9, 34);
  },

  // ------------------------------------------------------------------ 8
  bouncy() {
    const p = new Page("day").meadow({ seed: 26, clear: 10, castle: null });
    p.shadowBox(7.5);
    const house = p.prop("bouncy"), floor = p.prop("bouncyFloor");
    p.tick((t) => { house.scale.set(1, 1 + 0.008 * sin(t * 5), 1); floor.position.y = 0.012 * sin(t * 5); });
    ["mia", "frida", "eliise"].forEach((n, i) => {
      const d = p.girl(n, { x: [-1.7, 0, 1.7][i], y: 0.75, z: [-0.2, -0.55, -0.2][i], lo: true, seed: 3 + i * 1.7 }).arms("up").snap({ laugh: 1 });
      let was = 0;
      p.tick((t) => {
        const T = 1.15, k = ((t + i * 0.4) / T) % 1, n2 = Math.floor((t + i * 0.4) / T);
        d.at.y = 0.75 + 4 * k * (1 - k) * [0.85, 1.05, 0.8][i];
        d.want.dance = 0;
        d.extra = (R) => { const a = sin(k * PI); R("legL", -0.6 * a); R("legR", 0.35 * a); R("shinL", 0.9 * a); R("shinR", 0.7 * a); };
        if (n2 !== was) { was = n2; if (n2 % 4 === i) d.twirlT = t; }
      });
    });
    const lenna = p.girl("lenna", { ...TUNNEL, lo: true }).snap({ laugh: 1, slide: 1 }).arms("rest", "wave");
    p.tick((t) => { const k = smooth(0.2, 0.8, sin(t * 0.9)); lenna.at.z = lerp(TUNNEL.z - 0.35, TUNNEL.z + 0.15, k); lenna.group.rotation.y = sin(t * 0.9) * 0.2; });
    const kertu = p.girl("kertu", { lo: true }).snap({ slide: 1, laugh: 1 }).arms("high").snap();
    const c = new THREE.CatmullRomCurve3(BSLIDE.map(([x, y]) => V(x, y, 0))), pos = V(0, 0, 0), tan = V(0, 0, 0);
    p.tick((t) => {
      const k = (t % 4.4) / 4.4, e = clamp((k - 0.2) / 0.45) ** 1.5, end = BSLIDE.at(-1);
      c.getPointAt(e, pos); c.getTangentAt(min(0.98, e), tan);
      const out = smooth(0.65, 0.75, k);
      kertu.at.copy(pos); kertu.at.x += out * 0.6; kertu.at.y = lerp(pos.y, 0, out);
      kertu.set({ slide: k < 0.66 ? 1 : 0 });
      kertu.group.rotation.set(0, PI / 2 - out * 1.1, 0); if (out < 0.5) kertu.group.rotateX(-Math.atan2(tan.y, tan.x) * (1 - out * 2));
      kertu.group.scale.setScalar(max(0.001, smooth(0, 0.07, k) * (1 - smooth(0.94, 1, k))));
    });
    p.butterflies(2, -4.4, 2, 1, 1.6);
    return p.cam([-1.6, 2.4, 11.6, -0.2, 1.7, 0], [1.2, 2.2, 10.4, 0.7, 1.75, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 9
  plums() {
    const p = new Page("day").meadow({ seed: 33, clear: 9, flowers: 110, castle: [-13, 0, -17, 0.85, 0.5] });
    p.shadowBox(7);
    p.prop("plumTree");
    PLUMS.forEach((q, i) => {
      const m = p.prop("plum", ...q, 0.95, i); let fell = -9;
      p.tap(m, () => { if (p.t - fell > 3) { fell = p.t; sound.pop(); } });
      p.tick((t) => { const f = t - fell; m.position.y = f < 3 ? max(0.3, q[1] - 4.9 * f * f) : q[1]; m.scale.setScalar(0.95 * (f < 3 ? 1 : smooth(3, 3.6, f))); m.rotation.z = sin(t * 1.6 + i) * 0.1; });
    });
    const eat = (d, side) => {
      const it = d.hold(side, prop("plum"), { at: [0, 0.13, 0.03], size: 0.6 }); let was = false;
      p.tick((t) => { const c = ((t + d.seed) % 3.2) / 3.2, bite = c > 0.35 && c < 0.65; d.arm[side] = bite ? () => [0.085, 1.0, 0.27] : () => [0.22, 0.85, 0.26]; d.want.chew = c > 0.62 ? 1 : 0; d.want.wow = c > 0.4 && c < 0.55 ? 0.8 : 0; if (bite !== was) { was = bite; } });
      return it;
    };
    const mia = p.girl("mia", { x: -1.7, y: 2.3, z: 0.5, turn: -0.15, lo: true }).snap({ sit: 1, dangle: 1, laugh: 0.6 }).arms("side", "reach").snap(); mia.look = V(-3, 4.4, 1.4);
    const frida = p.girl("frida", { x: 1.6, y: 2.6, z: 0.5, turn: 0.1 }).snap({ sit: 1, dangle: 1 }).arms("side", "hold").snap(); eat(frida, "R");
    const lenna = p.girl("lenna", { x: -2.9, z: 1.3, turn: 0.45, lo: true }).snap().arms("hold").snap();
    const bk = prop("basket"); lenna.group.add(bk); bk.position.set(0, 0.56, 0.42); lenna.extra = null; lenna.arms(() => [0.2, 0.76, 0.27]).snap();
    lenna.look = mia.b.head;
    const eliise = p.girl("eliise", { x: 0.55, z: 1.7, turn: 0.2, lo: true }).snap({ laugh: 1 }).arms("high").snap(); eliise.look = V(0.6, 4, 1);
    p.tick((t) => { if (t % 1.25 < 0.04) eliise.hop(0.4); });
    const kertu = p.girl("kertu", { x: 3.0, z: 1.3, turn: -0.45, lo: true }).snap().arms("hip", "hold").snap(); eat(kertu, "R");
    // a plum drops into the basket now and then
    const falling = p.prop("plum", 0, -9, 0, 0.8);
    p.tick((t) => { const f = (t % 4.5) - 1.5, y0 = 3.4; const a = V(-2.4, y0, 0.9), b = V(-2.72, 0.8, 1.68); falling.visible = f > 0 && f < 0.75; if (falling.visible) { const k = f / 0.75; falling.position.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k * k), lerp(a.z, b.z, k)); } if (f > 0.75 && f < 0.8) lenna.set({ laugh: 1 }); if (f > 2) lenna.set({ laugh: 0.2 }); });
    return p.cam([0, 3.3, 10.4, 0, 2.8, 0], [0, 2.6, 11.4, 0, 2.5, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 10
  goodbye() {
    const p = new Page("gold").meadow({ seed: 41, clear: 13, flowers: 70 });
    p.shadowBox(9, 0, -2);
    const homes = { mia: [-7.6, -9.5, 0.45], lenna: [-2.7, -11.5, 0.15], eliise: [2.7, -11.5, -0.15], kertu: [7.6, -9.5, -0.45] };
    for (const n in homes) {
      const [x, z, a] = homes[n]; p.prop(`house${cap(n)}`, x, 0, z, 1.25, a);
      const start = { mia: [-2.5, 0.1], lenna: [-1.15, -0.6], eliise: [1.15, -0.6], kertu: [2.5, 0.1] }[n];
      for (let i = 1; i < 12; i++) { const k = i / 12; p.prop("stepstone", lerp(start[0] * 0.8, x + sin(a) * 1.6, k) + 0.12 * (i % 2 ? 1 : -1), 0.01, lerp(start[1], z + 1.7, k), 1.3, i); }
      const d = p.girl(n, { x: start[0], z: start[1], lo: true }).snap({ laugh: 0.6 }).arms("rest", "wave");
      const out = Math.atan2(x - start[0], z - start[1]);
      p.tick((t) => { // she goes home, looking back now and then to wave
        const k = clamp((t - 3.2) / 13), stop = t > 6.8 && t < 9;
        const kk = t < 3.2 ? 0 : t < 6.8 ? (t - 3.2) / 13 : t < 9 ? 3.6 / 13 : clamp((t - 9) / 13 + 3.6 / 13);
        d.at.set(lerp(start[0], x + sin(a) * 1.5, kk), 0, lerp(start[1], z + 1.6, kk));
        const go = t > 3.2 && !stop && kk < 1; d.want.walk = go ? 1 : 0;
        const want = go ? out : t < 3.2 ? (start[0] < 0 ? 0.5 : -0.5) : 0;
        let diff = want - d.group.rotation.y; diff = Math.atan2(sin(diff), cos(diff)); d.group.rotation.y += diff * 0.08;
        d.arms("rest", go ? "rest" : "wave"); if (t > 1 && t < 3) d.set({ talk: 1 }); else d.set({ talk: 0 });
      });
    }
    const frida = p.girl("frida", { x: 0, z: 1.5, turn: PI }).snap({ laugh: 0.7 }).arms("rest", "wave");
    p.tick((t) => { const k = smooth(9.6, 10.6, t); frida.group.rotation.y = lerp(PI, 0.1, k); });
    p.at(10.4, () => frida.set({ talk: 1 })).at(13, () => frida.set({ talk: 0 }));
    p.puff(9, 9, -44, 14, "#fff0b8", 0.9);
    return p.cam([0.9, 1.9, 7.8, 0, 1.35, -1], [-0.4, 2.3, 8.2, 0, 1.5, -2], 9, 36);
  },

  // ------------------------------------------------------------------ 11, 20
  lunch(night = false) {
    const p = new Page(night ? "roomEvening" : "room");
    room(p, "roomDining", { curtain: "#ffe08a" });
    p.prop("picture", -2.7, 2.35, -2.52, 1.35); p.prop("plant", 3.9, 0, -1.7, 1.05);
    const ch = p.prop("chandelier", 0, 3.95, 0.1, 0.95);
    p.prop("chairRoyal", 0, 0, -0.22, 1.08); p.prop("tableDining", 0, 0, 0.72);
    const y = 0.745, food = p.prop(night ? "mashPlate" : "soupBowl", 0, y, 0.62, 1.1);
    const gl = p.prop(night ? "glassMilk" : "glassJuice", 0.52, y, 0.62, 1.1), br = p.prop("breadBasket", -0.8, y, 0.7), vs = p.prop(night ? "candlestick" : "vase", 1.0, y, 0.55, 0.95);
    p.tap(gl, () => { sound.clink(); p.hearts(gl.position, "✨", 1); }); p.tap(br, () => { sound.munch(); p.hearts(br.position); }); p.tap(food, () => { sound.munch(); p.hearts(food.position.clone().add(V(0, 0.2, 0)), "❤️", 4); }); p.tap(vs, () => { sound.chime(); p.glitter(vs.position.clone().add(V(0, 0.4, 0)), 14); });
    if (night) { flames(p, vs, CANDLES, 0.05); flames(p, ch, CHANDELIER, 0.05); p.tick((t) => { p.sun.intensity = p.L.sunK * (1 + sin(t * 11) * 0.02 + sin(t * 17) * 0.015); }); }
    p.jewels(ch, 4, { r: 0.42, y: -0.7, size: 0.28 });
    steam(p, 0, y + 0.16, 0.6, 4);
    const frida = p.girl("frida", { y: 0.56, z: -0.08, onTap: () => { frida.set({ laugh: 1 }); sound.giggle(); p.hearts(frida.headPos()); p.at(p.t + 1.2, () => frida.set({ laugh: 0 })); return false; } }).snap({ sit: 1 }).snap();
    const spoon = frida.hold("R", prop("spoon"), { up: [0, 1, 0.1], front: [0, -0.1, 1], size: 1.1, at: [0, 0.01, 0.01] });
    let done = false;
    p.tick((t) => {
      const c = (t % 3) / 3, up = smooth(0.12, 0.34, c) * (1 - smooth(0.58, 0.8, c));
      if (t > 9.4) { if (!done) { done = true; frida.arms("rest", "wave").set({ laugh: 1, talk: 1, chew: 0, wow: 0, down: 0 }); spoon.obj.visible = false; p.hearts(frida.headPos(), "❤️", 5); } if (t > 12.4) frida.set({ talk: 0, laugh: 0.3 }); return; }
      frida.arm.L = [0.21, 0.79, 0.29];
      frida.arm.R = [lerp(0.19, 0.17, up), lerp(0.83, 1.085, up), lerp(0.36, 0.27, up)];
      frida.want.down = 0.7 * (1 - up); frida.want.wow = c > 0.3 && c < 0.55 ? 0.8 : 0; frida.want.chew = c > 0.62 || c < 0.08 ? 1 : 0;
    });
    return p.cam([0.9, 1.75, 6.4, 0, 1.25, 0.2], [0, 1.6, 4.6, 0, 1.22, 0.2], 8, 34);
  },

  // ------------------------------------------------------------------ 12, 21
  pajamas(night = false) {
    const p = new Page(night ? "roomEvening" : "room");
    room(p, "roomBed", { curtain: "#ffb3d6" });
    const w = p.prop("wardrobe", -2.7, 0, -1.75, 1.05, 0.25);
    const doors = {};
    for (const [n, x] of [["L", -0.8], ["R", 0.8]]) { const d = (doors[n] = prop(`wardrobeDoor${n}`)); d.position.set(...(DOOR[n] ?? [x, 0, 0.4])); w.add(d); }
    let shut = -9; const swing = (t) => { const k = shut > 0 ? 1 - smooth(shut, shut + 0.5, t) + smooth(shut + 1.2, shut + 1.8, t) : 1; doors.L.rotation.y = -1.95 * k; doors.R.rotation.y = 1.95 * k; };
    p.tick(swing); p.tap(w, () => { if (p.t - shut > 2) { shut = p.t; sound.bump(); } });
    const dress = prop("dressFrida"); dress.position.set(0, 2.08, 0.08); dress.scale.setScalar(1.12); w.add(dress);
    p.tick((t) => { dress.rotation.y = 0.25 + sin(t * 0.9) * 0.12; }); p.tap(dress, () => { sound.chime(); p.glitter(dress.getWorldPosition(V(0, 0, 0)).add(V(0.1, -0.7, 0.5)), 26, 1.3); });
    p.jewels(dress, 2, { points: [[0, -0.35, 0.16], [0.2, -0.6, 0.35], [-0.25, -0.65, 0.33]], size: 0.18 });
    p.prop("rug", 0.2, 0.01, 0.9, 1.05);
    p.prop("nightstand", 2.05, 0, -0.9, 1.1, -0.15); const crown = p.prop("crownFrida", night ? 1.88 : 2.05, 0.69, -0.86, 0.95, -0.2); p.jewels(crown, 3); p.tap(crown, () => { sound.chime(); p.glitter(crown.position.clone().add(V(0, 0.2, 0)), 20); });
    if (night) { const l = p.prop("lampBed", 2.3, 0.69, -1.0, 0.95); const g = p.puff(2.3, 1.1, -0.9, 1.9, "#ffce7a", 0.45, true); let on = true; p.tap(l, () => { on = !on; sound.tick(); p.sun.intensity = p.L.sunK * (on ? 1 : 0.55); g.visible = on; }); }
    p.prop("stool", 3.3, 0, -0.2, 1.05); const teddy = p.prop("teddy", 3.3, 0.46, -0.2, 1.05, -0.45); p.tap(teddy, () => { sound.squeak(); p.hearts(teddy.position.clone().add(V(0, 0.4, 0))); });
    const frida = p.girl("fridaPj", { x: 0.2, z: 0.75 }).arms("rest").snap();
    if (night) {
      const bk = frida.hold("L", prop("bookStory"), { up: [0, 1, -0.25], front: [0, 0.25, 1], at: [-0.1, 0.02, 0.05], size: 1 });
      frida.arms(() => [0.14, 0.82, 0.26], () => [0.14, 0.86, 0.26]).snap({ laugh: 0.3 });
      p.at(2.5, () => frida.set({ yawn: 1 })).at(4.4, () => { frida.set({ yawn: 0, laugh: 0.6 }); }).at(6, () => { frida.hop(0.2); p.glitter(V(0.2, 1, 1.2), 18); });
      p.jewels(bk.obj, 1, { points: [[0, 0.1, 0.06]], size: 0.2 });
    } else p.at(0.6, () => frida.arms("out").twirl()).at(2.4, () => frida.arms("rest", "wave").set({ laugh: 0.8 })).at(5.2, () => frida.set({ yawn: 1, laugh: 0 }).arms("stretch", "mouth")).at(7.6, () => frida.set({ yawn: 0 }).arms("cheek", "rest"));
    return p.cam([-0.9, 1.6, 6.3, -0.7, 1.25, 0], [0.4, 1.55, 6.9, 0.3, 1.25, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 13, 22
  nap(night = false) {
    const p = new Page(night ? "roomNight" : "roomNap");
    room(p, "roomBed", { curtain: "#c987c4", closed: !night });
    const B = bed(p, -1.35, 0, 0.55, "frida", { sleep: 0 }), d = B.girl;
    p.at(1.8, () => d.set({ sleep: 1 }));
    p.prop("nightstand", 0.75, 0, 0.1, 1.05); const crown = p.prop("crownFrida", 0.75, 0.66, 0.12, 0.95); p.jewels(crown, 2);
    p.prop("rug", -0.6, 0.01, 2.4, 1.1);
    const teddy = prop("teddy"); teddy.position.set(-0.32, 0.86, 0.33); teddy.rotation.set(-0.9, 0.35, 0.25); teddy.scale.setScalar(0.85); B.group.add(teddy);
    p.tap(teddy, () => { sound.squeak(); p.hearts(teddy.getWorldPosition(V(0, 0, 0)).add(V(0, 0.3, 0))); });
    zzz(p, -2.0, 1.5, 0.9, 0.26, 1.7);
    // the friends sleep at home: little beds on clouds
    const list = night ? [["mia", -1.3, 2.3, 0], ["lenna", 0.15, 2.5, 1], ["eliise", 1.6, 2.5, 2], ["kertu", 3.05, 2.3, 3]] : [["mia", -1.2, 2.25, 0], ["lenna", 0.3, 2.45, 1], ["eliise", 1.8, 2.25, 2], ["kertu", 3.0, 1.35, 3]];
    list.forEach(([n, x, y, i]) => {
      const c = p.prop("cloud", x, y - 0.12, -0.1, 0.62); c.scale.set(0.72, 0.36, 0.5);
      c.traverse((o) => { o.castShadow = false; });
      const k = bed(p, x, y, -0.1, n, { s: 0.42 });
      k.group.traverse((o) => { o.castShadow = false; });
      p.tick((t) => { const s = smooth(1.5 + i * 0.7, 2.6 + i * 0.7, t), b = sin(t * 0.9 + i * 1.6) * 0.05; k.group.scale.setScalar(max(0.001, 0.42 * s)); c.scale.set(0.72 * s + 0.001, 0.36 * s + 0.001, 0.5 * s + 0.001); k.group.position.y = y + b; c.position.y = y - 0.12 + b; });
    });
    if (night) { // and the big dragon, on a cloud of her own
      const c = p.prop("cloud", 2.7, 1.02, 0.2, 1); c.scale.set(1.15, 0.36, 0.6);
      const D = new Dragon(p, { x: 2.6, y: 1.16, z: 0.2, turn: -PI / 2 + 0.15, size: 0.19 }).snap({ sleep: 1, flap: 0 });
      for (const o of [c, D.group]) o.traverse((m) => { m.castShadow = false; });
      p.tick((t) => { const b = sin(t * 0.8 + 4) * 0.04; c.position.y = 1.02 + b; D.group.position.y = 1.16 + b; });
      p.tap(D.group, () => { sound.purr(); p.hearts(D.headPos(), "❤️", 2); });
      zzz(p, 2.0, 1.75, 0.4, 0.2, 2.1);
    }
    return p.cam([-1.5, 1.8, 5.0, -1.7, 1.0, 0.4], [0.35, 1.95, 7.9, 0.3, 1.62, 0.2], 6, 34);
  },

  // ------------------------------------------------------------------ 14
  ready() {
    const p = new Page("pink").meadow({ seed: 52, castle: [0, 0, -13, 1.05] });
    p.shadowBox(7); border(p);
    const at = [["mia", -2.7, 0.35, 0.25], ["lenna", -1.4, 0.05, 0.12], ["frida", 0, 0.45, 0], ["eliise", 1.4, 0.05, -0.12], ["kertu", 2.7, 0.35, -0.25]];
    at.forEach(([n, x, z, turn], i) => {
      const d = p.girl(n, { x, z, turn, lo: n !== "frida" }).snap({ laugh: 0.4 }).arms("dress", "wand").snap();
      const it = wandOf(d); trail(p, it, 0.22, null); p.jewels(it.obj, 1, { points: [[0, 0.43, 0.05], [0.05, 0.47, 0.04]], size: 0.3 });
      p.at(1 + i * 0.55, () => { d.twirl(); d.arms("dress", "wandUp"); p.glitter(V(x, 1.6, z + 0.3), 16, 1.4); }).at(5, () => { d.hop(0.35); d.set({ laugh: 1 }); });
      p.tick((t) => { if (t > 6 && (t + i * 0.5) % 2.6 < 0.03) d.hop(0.2); });
    });
    p.butterflies(3, 0, 2.5, -1, 4);
    return p.cam([-1.3, 1.5, 8.2, -0.7, 1.3, 0], [0, 1.65, 8.4, 0, 1.45, 0], 7, 34);
  },

  // ------------------------------------------------------------------ 15, 16
  wands() { return magic(false); },
  dragonwake() { return magic(true); },
  // ------------------------------------------------------------------ 17, 18
  dragonslide() { return dragonSlide(false); },
  afternoon() { return dragonSlide(true); },

  // ------------------------------------------------------------------ 19
  dragonsleep() {
    const p = new Page("sunset").meadow({ seed: 61, clear: 11 });
    p.shadowBox(9, 0, 0);
    p.puff(9, 5.2, -45, 13, "#ffd08a", 0.95);
    const d = new Dragon(p, { x: 3.4, z: -1.0, turn: -PI / 2 + 0.12, size: 0.86 }).snap({ down: 0.2 });
    p.tap(d.group, () => { sound.purr(); p.hearts(d.headPos().add(V(0, 0.6, 0.5)), "❤️", 3); });
    d.now.yawn = 0; d.want.yawn = 0;
    p.at(0.8, () => d.set({ yawn: 1 })).at(3.2, () => d.set({ yawn: 0, down: 1 })).at(4.2, () => d.set({ sleep: 1 }));
    p.tick((t) => { if (t > 5.5 && t % 1.7 < 0.03) p.floatUp("Z", d.headPos().add(V(0.2, 0.9, 0.3)), 0.6); });
    [["mia", -5.7, -0.3, 1.3], ["lenna", -4.9, 0.7, 1.1], ["frida", -3.9, 1.5, 0.85], ["eliise", -2.8, 2.1, 0.6], ["kertu", -1.6, 2.6, 0.3]].forEach(([n, x, z, turn], i) => {
      const g = p.girl(n, { x, z, turn, lo: true }).snap().arms("rest", i % 2 ? "hush" : "wave"); g.look = d.b.head;
      p.at(5 + i * 0.4, () => g.set({ talk: 0.5 }).arms("rest", i % 2 ? "wave" : "hush")).at(8.5 + i * 0.2, () => { g.set({ talk: 0, laugh: 0.2 }).arms("rest", "wave"); g.look = null; });
    });
    fireflies(p, 16);
    return p.cam([1.6, 2.8, 13.4, 0, 1.9, 0], [-1.6, 2.0, 11, -1.0, 1.35, 0], 9, 35);
  },

  dinner() { return this.lunch(true); },
  bedtime() { return this.pajamas(true); },
  night() { return this.nap(true); },

  // ------------------------------------------------------------------ 23
  end() {
    const p = new Page("night").meadow({ seed: 71, clear: 10, castle: [0, 0, -9, 1.1], flowers: 70 });
    p.shadowBox(7); p.stars(220); p.moon(-13, 15.5, -42, 5);
    for (const [x, y, w, h] of NIGHTWINDOWS) { const m = p.puff(x * 1.1, y * 1.1, -8.7, 1, "#ffd27a", 0.75, true); m.scale.set(w * 1.1, h * 1.1, 1); }
    p.prop("lamp", -3.4, 0, -0.6); p.prop("lamp", 3.4, 0, -0.6); p.puff(-3.4, 1.65, -0.4, 1.7, "#ffcf80", 0.6, true); p.puff(3.4, 1.65, -0.4, 1.7, "#ffcf80", 0.6, true);
    [["mia", -2.3, 0.2, 0.2], ["lenna", -1.2, -0.1, 0.1], ["frida", 0, 0.6, 0], ["eliise", 1.2, -0.1, -0.1], ["kertu", 2.3, 0.2, -0.2]].forEach(([n, x, z, turn], i) => {
      const d = p.girl(n, { x, z, turn, lo: n !== "frida" }).snap({ laugh: 0.4 }).arms(i % 2 ? "wave" : "dress", i % 2 ? "dress" : "wave");
      p.at(3 + i * 0.8, () => { d.hop(0.25); p.glitter(V(x, 2.1, z), 12); });
    });
    p.at(2, () => p.firework(V(-6, 10, -20))).at(3.2, () => p.firework(V(6, 11.5, -20))).at(4.6, () => p.firework(V(0, 12.5, -22)));
    p.miss = (ray) => { const q = ray.at(24, V(0, 0, 0)); if (q.y > 3) { sound.whizz(); p.firework(q); } };
    fireflies(p, 12);
    p.lift = -0.12;
    return p.cam([0, 2.2, 8.4, 0, 1.8, 0], [0, 2.6, 10.6, 0, 2.35, 0], 9, 36);
  },
};

function fireflies(p, n) {
  const r = rand(4);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 12, z = r() * 5 - 2.5, y = 0.5 + r() * 2.2, o = r() * 9, m = p.puff(x, y, z, 0.16, "#ffe98a", 0, true);
    p.tick((t) => { m.position.set(x + sin(t * 0.5 + o) * 0.7, y + sin(t * 0.8 + o * 2) * 0.3, z); m.material.opacity = max(0, sin(t * 1.3 + o)); });
  }
}

/** the dragon as a stone statue; five wands; one, two, three... and (awake) it comes alive */
function magic(awake) {
  const p = new Page(awake ? "day" : "magic").meadow({ seed: 57, clear: 11.5 });
  p.shadowBox(9.5, 0, 0);
  const D = new Dragon(p, { x: 3.0, z: -1.4, turn: -PI / 2 + 0.22, size: 0.9, stone: true }).snap({ still: 1, flap: 0 });
  D.stone.value = 1;
  p.tap(D.group, () => { if (D.stone.value > 0.5) { sound.step(); p.glitter(D.headPos(), 12, 1.5, null, 0.3); } else { D.tickle(); sound.purr(); p.hearts(D.headPos().add(V(0, 0.6, 0.6)), "❤️", 4); } });
  const at = [["mia", -6.0, 0.1, 1.15], ["lenna", -5.1, 1.1, 1.05], ["frida", -3.9, 1.9, 0.9], ["eliise", -2.5, 2.3, 0.65], ["kertu", -1.1, 2.4, 0.35]];
  const girls = at.map(([n, x, z, turn]) => { const d = p.girl(n, { x, z, turn, lo: true }).snap().arms("dress", awake ? "wandUp" : "wand").snap(); d.look = D.b.head; d.wand = wandOf(d, "R", [0, 1, 0.45]); return d; });
  const v = V(0, 0, 0), to = V(0, 0, 0);
  /** a stream of sparks from a wand to the dragon */
  const zap = (d, n = 10) => { d.wand.obj.localToWorld(v.set(0, 0.45, 0)); for (let i = 0; i < n; i++) {
    const s = p.puff(v.x, v.y, v.z, 0.01, COLOUR[d.who], 0.9, true), a = v.clone(), t0 = p.t + i * 0.035;
    to.copy(D.headPos()).add(V((i % 5) * 0.55 - 0.2, -(i % 4) * 0.5, 0.5)); const b = to.clone();
    p.bits.push({ m: s, life: 1.35 + i * 0.035, own: [], step: () => { const k = clamp((p.t - t0) / 1.15); s.position.lerpVectors(a, b, k); s.position.y += sin(k * PI) * 1.3; s.position.z += sin(k * 9 + i) * 0.12; s.scale.setScalar(0.2 * sin(k * PI) + 0.001); } });
  } };
  const count = (t0, i) => p.at(t0, () => { girls.forEach((d) => { d.arms("dress", "wandUp").set({ talk: 1 }); d.hop(0.16 + i * 0.05); zap(d, 9); }); });
  if (!awake) {
    [2.2, 3.4, 4.6].forEach((t0, i) => count(t0, i)); // the stickers say ÜKS, KAKS, KOLM
    p.at(6, () => girls.forEach((d) => { d.set({ talk: 0, wow: 1 }); }));
    p.tick((t) => { D.stone.value = 1 - 0.3 * smooth(5, 6.2, t) * (0.5 + 0.5 * sin(t * 4)); if (t > 5 && t % 0.3 < 0.03) p.glitter(D.headPos().add(V((Math.random() - 0.3) * 5, -1.4 * Math.random(), 1)), 4, 0.8, null, 0.32); });
    p.jewels(D.group, 6, { points: [[0, 4.4, 3.7], [0.6, 3.4, 3], [1.2, 2.1, 0], [1.1, 1.6, -1.8], [-0.5, 3.8, 3.6]], size: 0.5 });
    return p.cam([-4.4, 1.9, 9.8, -3.2, 1.6, 0], [0.2, 2.6, 13.4, -0.3, 2.05, 0], 5.5, 36);
  }
  p.at(0.3, () => girls.forEach((d) => zap(d, 14)));
  p.at(1.3, () => { p.confetti(V(-1, 3.4, 1.2), 50, 5); p.glitter(V(0.5, 3, 1), 60, 4, null, 0.4); });
  p.tick((t) => { D.stone.value = 1 - smooth(1.2, 2.7, t); });
  p.at(2.2, () => D.set({ still: 0, flap: 1 })).at(3.4, () => { D.set({ talk: 1, laugh: 0.6 }); D.look = girls[2].b.head; girls.forEach((d, i) => { d.set({ laugh: 1 }); d.hop(0.35); }); }).at(8, () => D.set({ talk: 0, laugh: 0.5, flap: 0.6 }));
  p.tick((t) => girls.forEach((d, i) => { if (t > 4 && (t + i * 0.37) % 1.5 < 0.03) d.hop(0.3); }));
  return p.cam([0.6, 2.3, 9.6, 0.2, 2.5, 0], [0, 2.6, 13.4, -0.2, 2.05, 0], 5, 36);
}

/** the dragon lifts the girls with its head and they slide down its back */
function dragonSlide(late) {
  const p = new Page(late ? "gold" : "day").meadow({ seed: late ? 66 : 64, clear: 12.5, castle: late ? null : [-15, 0, -19, 0.9, 0.5] });
  p.shadowBox(10, 0, 0);
  if (late) p.puff(10, 10, -45, 13, "#fff0b0", 0.95);
  const D = new Dragon(p, { x: 0.2, z: -0.6, turn: -PI / 2, size: 1 }).snap({ flap: 0.35, laugh: 0.4 });
  p.tap(D.group, () => { D.tickle(); sound.purr(); p.hearts(D.headPos().add(V(0, 0.6, 0.6)), "❤️", 4); });
  const T = 11, names = ["frida", "mia", "lenna", "eliise", "kertu"], pos = V(0, 0, 0), dir = V(0, 0, 0), up = V(0, 0, 0), m = new THREE.Matrix4(), x = V(0, 0, 0);
  // the head goes down for each girl and lifts her: one lift every T / 5 seconds
  const beat = T / 5, at0 = beat * 0.3;
  const lift = (e) => 1 - smooth(0.1, 0.42, e) + smooth(0.74, 0.97, e);
  p.tick((t) => { D.now.down = D.want.down = lift(((t + at0) / beat) % 1); });
  const G = names.map((n) => { const d = p.girl(n, { lo: true, onTap: () => { sound.whee(); p.hearts(d.headPos()); return false; } }).snap({ laugh: 1 }); d.was = -1; return d; });
  const ON = 0.46, OFF = 1.95, UP = 4.62; // in beats: she lets go, is down, jumps on
  p.after = (t) => G.forEach((d, i) => { // after the dragon has moved
    const e = (((((t + at0) / T - i / 5) % 1) + 1) % 1) * 5;
    let ph;
    if (e < ON) { ph = 0; D.ride(0.012, pos, dir, up); dir.set(-1, 0, 0); up.set(0, 1, 0); }
    else if (e < OFF) { ph = 1; const k = (e - ON) / (OFF - ON); D.ride(0.012 + 0.988 * (0.72 * k + 0.28 * k * k), pos, dir, up); }
    else ph = e < UP ? 2 : 3;
    if (ph < 2) {
      x.crossVectors(up, dir).normalize(); up.crossVectors(dir, x);
      d.group.quaternion.setFromRotationMatrix(m.makeBasis(x, up, dir)); d.at.copy(pos).addScaledVector(up, ph ? 0.08 : 0.03);
    } else { // she runs back past the dragon to its head and jumps on
      const tail = D.points.at(-1), P = [[tail.x + 0.4, 0.3], [tail.x - 0.2, 2.2], [HEADDOWN[0] + 1.4, 2.5], [HEADDOWN[0] - 0.2, 1.7]], L = [0, 0.16, 0.86, 1];
      const k = clamp((e - OFF) / (UP - OFF)); let j = 0; while (j < 2 && k > L[j + 1]) j++;
      const u = (k - L[j]) / (L[j + 1] - L[j]);
      d.at.set(lerp(P[j][0], P[j + 1][0], u), 0, lerp(P[j][1], P[j + 1][1], u));
      let r = Math.atan2(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]);
      if (ph === 3) {
        const h = smooth(0, 1, (e - UP) / (5 - UP));
        D.ride(0.012, pos, dir, up);
        d.at.set(lerp(P[3][0], pos.x, h), lerp(0, pos.y, h) + 4 * h * (1 - h) * 0.7, lerp(P[3][1], pos.z, h));
        r = lerp(PI, 1.5 * PI, h);
      }
      d.group.rotation.set(0, r, 0);
    }
    if (ph !== d.was) {
      d.was = ph; d.set({ slide: ph === 1 ? 1 : 0, sit: ph === 0 ? 1 : 0, run: ph === 2 ? 1 : 0, laugh: ph === 2 ? 0.4 : 1 }); d.arms(ph === 2 ? "rest" : ph === 0 ? "up" : "high");
      if (ph === 2) p.glitter(d.at, 14, 1.4);
    }
  });
  p.butterflies(2, -6, 2, 2, 2);
  return late ? p.cam([1.4, 3.6, 14.6, 0.6, 2.4, 0], [-1.2, 2.8, 15.2, -0.1, 2.35, 0], 11, 35) : p.cam([-3.6, 3.6, 11.4, -2.2, 3.0, 0], [1.6, 3.0, 14.6, 0.4, 2.4, 0], 9, 36);
}

// ---- numbers from the models, set when the parts are finished
const DOOR = { L: [-0.784, 0.285, 0.372], R: [0.784, 0.285, 0.372] };
const LADDER = [-4.62, 0, 0, -3.85]; // foot x, -, z, top x: where she stands while climbing
const TUNNEL = { x: 0, y: 0.1, z: 2.5 };
const BSLIDE = [[2.95, 2.62], [3.4, 2.24], [3.8, 1.85], [4.7, 0.93], [5.28, 0.34], [5.7, 0.3]];
const CANDLES = [[-0.17, 0.36, 0], [0, 0.44, 0], [0.17, 0.36, 0]], CHANDELIER = [0, 1, 2, 3, 4, 5].map((i) => [0.44 * Math.sin((i * PI) / 3), -0.48, 0.44 * Math.cos((i * PI) / 3)]);
const NIGHTWINDOWS = [];
const HEADDOWN = [-4.05, 0, -0.6]; // where the dragon's head touches the ground
