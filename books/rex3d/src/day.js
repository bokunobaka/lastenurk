// Väikese Rexi päev: the first dinosaur book, now with the same 3D cast as the other Rex books.
import * as THREE from "three";
import { Page, rand } from "./stage.js";
import { smooth, lerp, clamp } from "./dino.js";
import { sound } from "./sound.js";
import { V, walk, cheerAll, cave, brushing, shine, lamp, stick, between, feed, lake } from "./common.js";

const { sin, cos, PI, max, floor, abs } = Math;

/** Rex's mushroom lamp */
function mushroom(p, x, y, z, s = 0.9) {
  const m = p.prop("mushroom", x, y, z, s), glow = p.puff(x, y + 0.7 * s, z + 0.1, 2.6 * s, "#ffd27a", 0.4, true), l = lamp(p, x, y + 1.3 * s, z + 0.9, 7);
  glow.material.depthTest = false;
  let on = 1, want = 1;
  p.tick((t, dt) => { on += (want - on) * Math.min(1, dt * 8); glow.material.opacity = (0.2 + sin(t * 1.7) * 0.04) * on; l.intensity = 7 * on; });
  p.tap(m, () => { want = 1 - want; sound.tick(); });
  return m;
}

/** sleepy letters rising from whoever sleeps */
const snore = (p, list, every = 1.5) => { let k = 0; p.tick((t) => { if (t > (k + 1) * every) { const d = list[k++ % list.length]; if (d.now.sleep > 0.6) p.hearts(d.headPos().add(V(0.2, 0.1, 0)), "z", 1); } }); };

/** brown drops flying up from a puddle */
function splash(p, x, z, n = 16, color = "#7d4f30") {
  p.dropGeo ??= new THREE.SphereGeometry(1, 10, 8);
  p.dropMat ??= new THREE.MeshStandardMaterial({ color, roughness: 0.3 });
  p.trash.push(p.dropGeo, p.dropMat);
  for (let i = 0; i < n; i++) {
    const m = p.add(new THREE.Mesh(p.dropGeo, p.dropMat)), a = Math.random() * 6.28, s = 1 + Math.random() * 1.6;
    m.scale.setScalar(0.04 + Math.random() * 0.07); m.position.set(x + cos(a) * 0.4, 0.1, z + sin(a) * 0.3);
    p.bits.push({ m, v: V(cos(a) * s, 2.6 + Math.random() * 2.4, sin(a) * s), spin: [0, 0], life: 1.5, air: 0.4 });
  }
}

/** the home of one of the friends, with a little flag on top */
function home(p, x, z, s, flag, turn = 0) {
  const g = p.prop("den", x, -0.03, z, s, turn);
  if (flag) {
    const geo = new THREE.CylinderGeometry(0.04, 0.05, 1.3, 10), mat = new THREE.MeshStandardMaterial({ color: "#fff3d6" });
    p.trash.push(geo, mat);
    const pole = p.add(new THREE.Mesh(geo, mat)); pole.position.set(x, 3.05 * s + 0.6, z - 0.5 * s); pole.castShadow = true;
    const f = p.prop(flag, x + 0.04, 3.05 * s + 1.05, z - 0.5 * s, 1.7); f.rotation.z = PI / 2;
    p.tick((t) => { f.rotation.y = sin(t * 2.4 + x) * 0.35; });
  }
  return g;
}

const BIG = 1.5; // Bruuno by the lake is really big

/** Bruuno stands sideways, head to the left */
const bruuno = (p, x, z) => p.dino("bruuno", { x, z, turn: -PI / 2, size: BIG });

// the slide: from the top of his head down the neck, the back and the tail (places on the model)
const ROAD = [["head", 4.9, 1.42], ["head", 4.68, 1.0], ["neck4", 4.05, 1.0], ["neck3", 3.45, 0.88], ["neck2", 2.9, 0.68], ["neck1", 2.48, 0.38], ["body", 2.36, -0.1], ["body", 2.24, -0.65], ["body", 1.9, -1.2], ["tail1", 1.42, -1.75], ["tail2", 0.98, -2.35], ["tail3", 0.74, -3.0], ["tail4", 0.76, -3.55]];

/** the friends ride one after another: up on his head, down the slide, and back to the queue behind him */
function slide(p, br, riders, { start = 1.5, period = 6.5 } = {}) {
  const spots = ROAD.map(([bone, y, z]) => stick(br, bone, [0, y, z], new THREE.Object3D()));
  const pts = [...spots.map(() => V(0, 0, 0)), V(0, 0, 0), V(0, 0, 0)], road = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const T = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), UP = V(0, 1, 0), at = V(0, 0, 0), m = new THREE.Matrix4(), bx = br.group.position.x, bz = br.group.position.z;
  const all = riders.length * period;
  let pose;
  riders.forEach((d, i) => {
    d.look = null;
    d.ride = 0;
    d.extra = (R) => { const k = d.ride; for (const n of ["legL", "legR", "legFL", "legFR", "legBL", "legBR"]) R(n, -1.25 * k); };
  });
  p.tick((t) => {
    spots.forEach((o, i) => o.getWorldPosition(pts[i]));
    const n = pts.length;
    pts[n - 2].set(bx + 6.5, 0.32, bz + 0.1); pts[n - 1].set(bx + 8.1, 0.3, bz + 0.2);
    road.updateArcLengths();
    const q = (t - start) % period;
    br.want.down = t < start - 1.3 ? 0 : t < start ? 1.45 : q < 1.15 || q > period - 1.1 ? 1.45 : 0;
    riders.forEach((d, i) => {
      const s = t < start + i * period ? -1 : (t - start - i * period) % all, qx = bx - 6.6 - i * 1.25, qz = bz + 1.5 + (i % 2) * 0.9;
      const g = d.group, quad = d.kind === "four";
      d.want.walk = 0; d.want.cheer = 0; d.want.open = 0;
      if (s < 0) { g.position.set(qx, 0, qz); g.rotation.set(0, 1.2, 0); d.ride = 0; d.look = br.b.head; return; }
      const seat = (u) => { // sitting on the road at u
        road.getPointAt(clamp(u, 0, 1), at); road.getTangentAt(clamp(u, 0.001, 0.999), T);
        const flat = u < 0.02 ? 1 : 1 - smooth(0.02, 0.09, u);
        T.lerp(X.set(-1, 0, 0), flat).normalize(); // on the head they look the way he looks
        if (flat > 0.4 && flat < 0.6) T.set(0, 0, 1);
        X.crossVectors(UP, T).normalize(); Y.crossVectors(T, X);
        g.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, T));
        g.position.copy(at).addScaledVector(Y, (quad ? -0.2 : -0.3) * g.scale.x);
      };
      if (s < 0.9) { const k = smooth(0.1, 0.9, s); seat(0); pose = g.position.clone(); g.position.set(lerp(qx, pose.x, k), lerp(0, pose.y, k) + sin(k * PI) * 1.3, lerp(qz, pose.z, k)); g.rotation.set(0, lerp(1.2, 0, k), 0); d.ride = k; d.look = null; }
      else if (s < 2.9) { seat(0); d.ride = 1; d.want.open = 0.6; }
      else if (s < 5.3) { const k = (s - 2.9) / 2.4; seat(k * k * (1.6 - 0.6 * k)); d.ride = 1; d.want.cheer = 1; }
      else if (s < 6.9) { d.ride = 1 - smooth(5.3, 5.7, s); g.position.set(bx + 8.1, lerp(0.1, 0, smooth(5.3, 5.6, s)), bz + 0.2 + smooth(5.4, 6.4, s) * 0.8); g.rotation.set(0, lerp(PI / 2, 0.2, smooth(5.3, 6, s)), 0); d.want.cheer = 1; if (d.landed !== floor((t - start - i * period) / all)) { d.landed = floor((t - start - i * period) / all); p.confetti(V(bx + 7.6, 0.6, bz + 0.6), 18, 3); } }
      else { // round the back to the queue
        const k = clamp((s - 6.9) / 5), a = [bx + 8.1, bz + 1], b = [bx + 6.4, bz - 3.4], c = [bx - 6, bz - 3], e = [qx, qz], P = [a, b, c, e];
        const w = [0, 0.2, 0.8, 1], j = k < 0.2 ? 0 : k < 0.8 ? 1 : 2, f = clamp((k - w[j]) / (w[j + 1] - w[j]));
        const dir = Math.atan2(P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]);
        g.position.set(lerp(P[j][0], P[j + 1][0], f), 0, lerp(P[j][1], P[j + 1][1], f)); d.ride = 0; d.want.walk = k < 1 ? 1 : 0; d.pace = 1.6;
        g.rotation.set(0, k < 1 ? dir : 1.2, 0);
      }
    });
  });
}

export const day = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("morning").meadow({ seed: 3 });
    p.shadowBox(9);
    p.prop("palm", -7.4, 0, -4.4, 1.35, 2.6); p.prop("palm", 7.2, 0, -4.2, 1.4, 0.4);
    const rex = p.dino("rex", { x: 0.2, z: 1.3, size: 1.12 }).snap({ wave: 1, wag: 1, open: 0.4 });
    p.dino("tipi", { x: -2.2, z: 0.4, turn: 0.4 }); p.dino("anki", { x: -4.6, z: 0.2, turn: 0.6 }); p.dino("stella", { x: 2.7, z: 0.3, turn: -0.45 });
    p.dino("bruuno", { x: 5.4, z: -3.6, turn: -0.5 });
    const pt = p.dino("pteri", { x: -4.2, y: 2.5, z: -0.8, turn: 0.5, size: 1.1 }).snap({ fly: 1 });
    p.tick((t) => pt.group.position.set(-3.9 + sin(t * 0.7) * 0.6, 2.4 + sin(t * 1.1) * 0.2, -0.7));
    p.at(2.4, () => rex.hop(0.8));
    p.lift = -0.1;
    return p.cam([1.4, 2.0, 14, 0, 2.0, 0], [0, 1.9, 11.4, 0, 1.95, 0], 8, 35);
  },

  // ------------------------------------------------------------------ 1
  wake() {
    const p = new Page("cave");
    cave(p);
    p.prop("nest", -0.9, 0, 0.1, 1.3);
    const egg = p.prop("egg", -1.95, 0.32, 0.95, 1.2, 0.5); egg.rotation.z = 0.25;
    p.tap(egg, () => { sound.chime(); p.hearts(egg.position); });
    const rex = p.dino("rex", { x: -0.9, y: 0.3, z: 0.2, turn: 0.4 }).snap({ sleep: 1 });
    p.at(1.6, () => rex.set({ sleep: 0 })).at(2.8, () => rex.set({ open: 1.5, shut: 1 })).at(5.2, () => rex.set({ open: 0.3, wag: 1, wave: 1, talk: 0.6, shut: 0 })).at(8.5, () => rex.set({ talk: 0, wave: 0 }));
    // a long stretch with short arms, eyes shut, while he yawns
    rex.extra = (R, d, t) => { const k = smooth(2.6, 3.4, t) * (1 - smooth(4.8, 5.4, t)); R("armL", -1.7 * k, 0, 0.9 * k); R("armR", -1.7 * k, 0, -0.9 * k); R("head", -0.3 * k); };
    return p.cam([1.0, 2.0, 8.6, 0.2, 1.3, 0], [0.1, 1.9, 6.4, -0.3, 1.35, 0], 6, 34);
  },

  // ------------------------------------------------------------------ 2
  teeth() {
    const p = new Page("cave");
    cave(p);
    p.prop("rock", 1.95, -0.12, 0.6, 1.15, 1); const cup = p.prop("cup", 1.9, 0.62, 0.65, 1.15, -0.5);
    p.tap(cup, () => { sound.pop(); p.hearts(V(1.9, 0.9, 0.9), "💧", 2); });
    const rex = p.dino("rex", { x: 0, z: 0.9, turn: 0.05 }).snap({ wag: 1 }), b = brushing(p, rex);
    // top, bottom, left, right ... then they sparkle
    b.path = (t) => [[sin(t * 7) * 0.1, 0.05], [sin(t * 7) * 0.1, -0.12], [0.17 + sin(t * 8) * 0.05, 0.0], [-0.17 + sin(t * 8) * 0.05, 0.0]][floor(max(0, t - 0.5) / 1.6) % 4];
    const spark = [[-0.2, -0.03, 0.72], [-0.07, -0.06, 0.86], [0.07, -0.06, 0.86], [0.2, -0.03, 0.72]].map((at) => { const s = p.prop("star", 0, 0, 0, 0.001), glow = p.puff(...at, 0.26, "#ffffff", 0, true); rex.b.head.add(s, glow); s.position.set(...at); glow.position.set(...at); glow.position.z += 0.08; return { s, glow }; });
    const shiny = { t: 99 };
    p.tick((t) => {
      b.on = 1 - smooth(7, 7.6, t); if (t > 7) rex.want.open = 0.55;
      spark.forEach(({ s, glow }, i) => { const u = (t - shiny.t) * 1.3 - i * 0.35, k = u > 0 ? max(0, sin((u % 2.4) * PI)) * (u % 2.4 < 1 ? 1 : 0) : 0; s.scale.setScalar(max(0.001, 0.2 * k)); s.rotation.z = u * 2; glow.material.opacity = 0.45 * k; });
    });
    p.at(7.8, () => { shiny.t = p.t; rex.set({ wag: 1 }); });
    p.spot(rex.b.head, 0, 0, 0.75, 0.3, () => { shiny.t = p.t; sound.chime(); });
    return p.cam([0.9, 1.9, 6.4, 0.2, 1.35, 0], [0.35, 1.72, 4.5, 0.12, 1.42, 0.4], 6, 34);
  },

  // ------------------------------------------------------------------ 3
  breakfast() {
    const p = new Page("morning").meadow({ seed: 6 });
    home(p, -4.4, -2.6, 1.15, null, 0.45);
    const flat = p.prop("rock", 0.75, -0.12, 1.6, 1.7, 0.4); flat.scale.set(1.9, 0.95, 1.5);
    p.prop("leaf", 0.85, 0.39, 1.62, 1.05, 0.15);
    const rex = p.dino("rex", { x: 0.6, z: -0.15, turn: 0.05 }).snap({ wag: 1 });
    const at = [[-0.45, 0.02], [-0.2, 0.2], [0.05, -0.06], [0.3, 0.17], [0.52, -0.02], [0.2, 0.33], [-0.1, -0.2]];
    feed(p, rex, at.map(([x, z], i) => [i % 2 ? "berryBlue" : "berryRed", 0.85 + x, 0.51 + abs(x) * 0.1, 1.62 + z, 1.05, i]), { first: 1.8, gap: 1.5 });
    p.at(13, () => { rex.set({ cheer: 0.6 }); p.hearts(rex.headPos()); }).at(14.5, () => rex.set({ cheer: 0 }));
    return p.cam([-1.2, 2.3, 9.4, 0, 1.2, 0], [0.9, 2.2, 6.6, 0.55, 1.15, 0.5], 7, 35);
  },

  // ------------------------------------------------------------------ 4
  read() {
    const p = new Page("cave");
    cave(p);
    const rex = p.dino("rex", { x: 0, z: -0.45 }).snap({ wag: 1, down: 0.4 });
    const y = 0.02, bk = p.prop("bookOpen", 0, y, 1.55, 1.45);
    p.prop("bookBlue", -3.1, 0, 0.3, 1.15, 0.5); p.prop("bookGreen", -2.65, 0, -0.1, 1.15, 0.3);
    // a pop-up book: the volcano smokes, and out of the egg comes a baby
    const vol = p.prop("volcano", -0.85, 0.2, 1.4, 0.5); let boom = -9;
    const smoke = [0, 1, 2, 3].map(() => p.puff(0, 0, 0, 0.3, "#ffffff", 0.7));
    p.tick((t) => {
      const e = max(0, 1 - (t - boom) * 0.8); vol.scale.set(0.5, 0.5 * (smooth(0.6, 1.3, t) * (1 + 0.12 * sin(t * 30) * e) + 0.001), 0.5);
      smoke.forEach((m, i) => { const k = (t * 0.35 + i / 4) % 1; m.position.set(-0.85 + sin(k * 6 + i) * 0.06, 0.72 + k * 0.7, 1.4); m.scale.setScalar(0.12 + k * 0.4); m.material.opacity = 0.7 * sin(k * PI) * smooth(1.4, 2, t); });
    });
    p.tap(vol, () => { boom = p.t; sound.drum(); p.firework(V(-0.85, 0.9, 1.4), "#ff9a3c", 26, 0.9); });
    const low = p.prop("eggLow", 0.9, 0.2, 1.55, 1.5), top = p.prop("eggTop", 0.9, 0.2, 1.55, 1.5), baby = p.dino("rex", { x: 0.9, y: 0.3, z: 1.55, size: 0.24 }).snap({ open: 0.4, wave: 1 });
    p.taps.pop(); // (the baby is tapped together with its egg)
    let born = 4.2;
    p.tick((t) => {
      const u = t - born, k = smooth(0, 0.35, u), r = u < 0 && u > -1.6 ? sin(t * 34) * 0.08 * smooth(-1.6, -0.4, u) : 0;
      low.rotation.z = r * 0.6; baby.group.visible = u > 0; baby.group.position.y = 0.2 + 0.18 * k; baby.group.position.x = 0.9;
      top.position.set(0.9, lerp(0.2, baby.group.position.y + 0.25, k) + sin(clamp(u / 0.7) * PI) * 0.5, 1.55); top.rotation.set(0, 0, r + sin(clamp(u / 0.7) * PI) * 0.8 + 0.15 * k);
      rex.look = t > born ? baby.group : vol;
    });
    const hatch = () => { if (p.t < born) { if (born - p.t > 0.5) born = p.t + 0.4; } else born = p.t + 1.4; sound.tick(); };
    p.tap(low, hatch); p.tap(top, hatch); p.tap(bk, () => rex.hop(0.3));
    p.at(4.6, () => { rex.set({ cheer: 0.5, open: 0.6 }); p.hearts(V(0.9, 0.9, 1.6), "❤️", 2); }).at(7.5, () => rex.set({ cheer: 0, open: 0.3 }));
    return p.cam([-0.8, 3.0, 7.6, 0, 1.0, 0.4], [0.35, 2.7, 5.9, 0.1, 0.92, 0.7], 6, 35);
  },

  // ------------------------------------------------------------------ 5
  friends() {
    const p = new Page("day").meadow({ seed: 11 });
    p.shadowBox(9);
    home(p, -5.6, -1.7, 1.2, null, 0.35);
    const rex = p.dino("rex", {}).snap({ wag: 1 });
    walk(p, rex, [-5.1, -0.4], [-2.9, 1.3], 0.8, 2.4, 0.7);
    const who = [["tipi", 0.0, 0.9, -0.45], ["stella", 2.6, 0.3, -0.5], ["anki", 5.0, 0.9, -0.6]].map(([n, x, z, turn], i) => { const d = p.dino(n, {}).snap({ wag: 1 }); walk(p, d, [x + 5, z - 0.8], [x, z], 0, 2.6 + i * 0.3, turn); d.look = rex.group; return d; });
    const pt = p.dino("pteri", { x: 2, y: 3, z: -1, size: 1.1, turn: -0.4 }).snap({ fly: 1 });
    p.tick((t) => pt.group.position.set(1.3 + sin(t * 0.7) * 1.4, 2.7 + sin(t * 1.6) * 0.2, -1.2));
    // everybody says hello when the text names them
    [...who, pt].forEach((d, i) => p.at(4.2 + i * 1.5, () => { d.hop(0.6); d.set({ wave: 1, talk: 0.8 }); d.look = V(0, 1.6, 12); p.hearts(d.headPos(), "♪", 1); }).at(5.6 + i * 1.5, () => { d.set({ wave: 0, talk: 0 }); d.look = rex.group; }));
    p.at(2.6, () => { rex.set({ wave: 1 }); }).at(10.5, () => { rex.hop(0.8); cheerAll(p); }).at(12.5, () => cheerAll(p, 0));
    return p.cam([-3.4, 1.9, 8.8, -2.6, 1.4, 0], [1.0, 2.1, 10.6, 0.7, 1.55, 0], 8, 36);
  },

  // ------------------------------------------------------------------ 6
  ball() {
    const p = new Page("day").meadow({ seed: 21 });
    const tipi = p.dino("tipi", { x: -3.3, z: 0.6, turn: 1.25 }), anki = p.dino("anki", { x: 3.5, z: 0.5, turn: 1.75 }), rex = p.dino("rex", { x: 0.1, z: -1.4 }).snap({ wag: 1 }), st = p.dino("stella", { x: 3.6, z: -2.3, turn: -0.6 });
    const pt = p.dino("pteri", { x: -2, y: 3.2, z: -2.2, turn: 0.4 }).snap({ fly: 1 });
    p.tick((t) => pt.group.position.set(-2.4 + sin(t * 0.8) * 0.8, 3 + sin(t * 1.7) * 0.2, -2.4));
    const ball = p.prop("ball", 0, 0, 0, 1.15), at = [V(-1.65, 1.5, 0.85), V(1.75, 0.55, 0.75), V(0.1, 2.05, -0.9)], D = 1.3;
    let leg = 0, t0 = 0, high = 0, swing = -9;
    p.tick((t) => {
      const len = D * (1 + high * 0.5); let k = (t - t0) / len;
      if (k >= 1) {
        leg++; t0 = t; k = 0; high = 0;
        const n = leg % 3;
        if (n === 0) tipi.hop(0.35); if (n === 1) { swing = t; p.confetti(at[1], 10, 2.5); } if (n === 2) rex.hop(0.5);
      }
      const a = at[leg % 3], b = at[(leg + 1) % 3];
      ball.position.lerpVectors(a, b, k); ball.position.y += sin(k * PI) * (1.7 + high * 2.4) - 0.3; ball.rotation.set(t * 5, t * 2, 0);
    });
    anki.extra = (R, d, t) => { const u = t - swing, k = u < 0.5 ? sin(u * 2 * PI) : 0, w = clamp(((t - t0) / D - 0.6) / 0.4) * (leg % 3 === 0 ? 1 : 0); R("tail1", 0, -0.45 * w + 0.7 * k); R("tail2", 0, -0.35 * w + 0.5 * k); };
    tipi.extra = (R, d) => R("head", 0.25 * smooth(0.6, 0.95, (p.t - t0) / D) * (leg % 3 === 2 ? 1 : 0));
    p.dinos.forEach((d) => (d.look = ball)); anki.look = V(8, 1, 6);
    p.tap(ball, () => { high = 1; sound.hop(); p.hearts(ball.position, "!", 1); });
    p.at(9, () => st.set({ cheer: 1 })).at(11, () => st.set({ cheer: 0 }));
    return p.cam([-1.6, 1.9, 9.6, -0.6, 1.5, 0], [0.8, 1.9, 9.0, 0.3, 1.5, 0], 9, 37);
  },

  // ------------------------------------------------------------------ 7
  puddles() {
    const p = new Page("day").meadow({ seed: 5, flowers: 40 });
    const at = [["rex", 0, 1.5, 0, 1.25], ["tipi", -3.0, 0.7, 0.45, 1.2], ["anki", 3.1, 0.7, -0.45, 1.3]];
    const mud = new THREE.MeshStandardMaterial({ color: "#7d4f30", roughness: 0.45 }), geo = new THREE.SphereGeometry(1, 14, 10);
    p.trash.push(mud, geo);
    const SPOTS = { rex: [["spine", 0.2, 1.12, 0.34, 0.08], ["hips", -0.24, 0.72, 0.36, 0.1], ["head", 0.36, 1.75, 0.42, 0.07], ["head", -0.2, 1.62, 0.78, 0.06], ["hips", 0.38, 0.8, 0.16, 0.08]], tipi: [["body", 0.44, 0.75, 0.05, 0.1], ["body", -0.45, 0.8, -0.1, 0.09], ["head", 0.36, 1.0, 0.85, 0.07], ["head", -0.2, 0.9, 1.2, 0.06]], anki: [["body", -0.56, 0.6, 0.1, 0.1], ["head", 0.3, 0.8, 0.96, 0.07], ["body", 0.5, 0.7, 0.1, 0.09], ["head", -0.26, 0.64, 1.14, 0.06]] };
    const jump = at.map(([n, x, z, turn, s], i) => {
      p.prop("puddle", x, 0, z, s, i);
      const d = p.dino(n, { x, z, turn }).snap({ wag: 1 });
      const dots = SPOTS[n].map(([bone, px, py, pz, r]) => { const o = stick(d, bone, [px, py, pz], new THREE.Mesh(geo, mud)); o.scale.setScalar(0.001); return { o, r }; });
      let n0 = 0;
      const go = () => { if (p.t - d.hopT < 0.9) return; d.hop(1.2); d.set({ open: 0.6 }); const t0 = p.t; p.at(t0 + 0.7, () => { splash(p, x, z + 0.4, 22); n0 = Math.min(dots.length, n0 + 1); }); };
      p.tick(() => dots.forEach(({ o, r }, j) => { const v = o.scale.x, w = j < n0 ? r : 0.001; o.scale.setScalar(v + (w - v) * 0.3); }));
      p.taps.pop(); p.tap(d.group, () => { go(); sound.splash(); });
      return go;
    });
    const st = p.dino("stella", { x: 5.4, z: -1.7, turn: -0.7 }); st.look = p.dinos[0].group;
    const pt = p.dino("pteri", { x: 0, y: 3, z: -2, size: 1.1 }).snap({ fly: 1 }); p.tick((t) => pt.group.position.set(-1.6 + sin(t * 0.8), 2.9 + sin(t * 1.6) * 0.2, -1.8));
    for (let i = 0; i < 12; i++) p.at(1.3 + i * 1.35, () => jump[i % 3]());
    return p.cam([0.8, 2.3, 9.8, 0, 1.25, 0], [-0.2, 2.2, 8.4, 0, 1.2, 0.2], 7, 36);
  },

  // ------------------------------------------------------------------ 8
  hide() {
    const p = new Page("day").meadow({ seed: 26 });
    p.shadowBox(9);
    const rex = p.dino("rex", {}).snap({ wag: 0.6 });
    walk(p, rex, [6.4, 1.4], [3.5, 1.7], 2.4, 5.2, -0.9);
    // three hiding places, and in each of them something sticks out
    const hide = [["stella", 0.5, 0.2, -1.45, -0.12], ["tipi", -3.7, 0.5, 0.75, -0.5], ["anki", -2.2, -3.6, -1.3, -0.1]].map(([n, x, z, turn, y], i) => {
      for (const [dx, dz, s] of [[-0.65, 0.85, 1.35], [0.1, 1.0, 1.5], [0.8, 0.85, 1.35]]) p.prop("fern", x + dx, 0, z + dz, s, dx * 5 + i);
      const d = p.dino(n, { x, y, z, turn });
      p.taps.pop();
      const st = { found: null, d };
      const spot = p.spot(p.scene, x, 0.8, z + 0.9, 1.1, () => { sound.hop(); st.show(); });
      p.tick((t) => {
        const k = st.found === null ? 0 : smooth(0, 0.35, t - st.found) * (1 - smooth(3.4, 4, t - st.found));
        d.group.position.y = lerp(y, 0.0, k); d.group.position.z = z + 1.9 * k; d.group.position.x = x + (n === "tipi" ? 0.8 * k : 0); d.group.rotation.y = lerp(turn, 0.15, k); d.want.cheer = k > 0.5 ? 1 : 0;
        if (k < 0.01) d.group.position.x = x + (sin(t * 1.3 + i * 2) ** 8) * 0.12;
      });
      st.show = () => { if (st.found === null || p.t - st.found > 4.2) { st.found = p.t; d.hop(0.8); p.confetti(V(x, 1.3, z + 1.8), 24, 3); } };
      return st;
    });
    rex.look = hide[0].d.group;
    p.at(6.2, () => { rex.set({ wave: 1, cheer: 0.6, open: 0.6 }); rex.hop(0.7); }).at(6.5, () => hide[0].show()).at(9, () => rex.set({ wave: 0, cheer: 0, open: 0.2 })).at(11, () => hide[1].show()).at(12.4, () => hide[2].show());
    const pt = p.dino("pteri", { x: 1.6, y: 2.6, z: -2.4, turn: -0.3 }).snap({ fly: 1 }); p.tick((t) => pt.group.position.set(2.6 + sin(t * 0.6) * 0.5, 2.9 + sin(t * 1.5) * 0.15, -2.4));
    return p.cam([1.8, 2.1, 9.6, 0.6, 1.1, 0], [-0.1, 2.1, 9.8, -0.1, 1.25, 0], 8, 36);
  },

  // ------------------------------------------------------------------ 9
  apples() {
    const p = new Page("day").meadow({ seed: 17, trees: true, clear: 8.5 });
    p.shadowBox(8);
    const S = 2.7, tx = 0.1, tz = -3.0;
    p.prop("tree", tx, 0, tz, S);
    // apples on the front of the round leaf balls
    const red = [];
    for (const [cx, cy, cz, r, list] of [[0, 2.05, 0, 0.78, [[-0.35, 0.25], [0.3, 0.3], [0.0, 0.62], [-0.05, 0.05]]], [-0.55, 1.75, 0.12, 0.52, [[-0.5, 0.1], [-0.1, -0.35], [0.15, 0.2]]], [0.6, 1.72, 0.05, 0.55, [[0.5, 0.1], [0.1, -0.35], [-0.05, 0.3]]], [0.1, 1.7, 0.45, 0.45, [[-0.35, -0.3], [0.35, -0.35], [0.0, 0.1]]]])
      for (const [a, b] of list) { const z = Math.sqrt(max(0, 1 - a * a - b * b)); red.push(V(tx + (cx + a * r) * S, (cy + b * r) * S, tz + (cz + z * r) * S)); }
    const apples = red.map((v, i) => ({ o: p.prop("apple", v.x, v.y - 0.25, v.z, 0.62, i), home: v.clone().add(V(0, -0.25, 0)), fall: null }));
    const G = 9;
    apples.forEach((a, i) => {
      p.tick((t) => {
        if (a.taken) return;
        if (a.fall === null) { a.o.rotation.z = sin(t * 1.5 + i) * 0.12; return; }
        const u = t - a.fall, h = a.home.y, tf = Math.sqrt((2 * h) / G);
        a.o.position.y = u < tf ? h - (G * u * u) / 2 : abs(sin((u - tf) * 5)) * 0.9 * max(0, 1 - (u - tf) * 0.8); a.o.position.z = a.home.z + Math.min(u, 2) * 0.7; a.o.rotation.x = Math.min(u, 2) * 3;
        if (u > 5) { a.fall = null; a.o.position.copy(a.home); a.o.rotation.x = 0; }
      });
      p.tap(a.o, () => { if (a.fall === null && !a.taken) { a.fall = p.t; sound.whizz(); } });
    });
    const rex = p.dino("rex", { x: -0.9, z: 1.0, turn: 0.1 }).snap({ wag: 1 }), tipi = p.dino("tipi", { x: -3.2, z: 0.8, turn: 0.5 }), st = p.dino("stella", { x: 1.7, z: 0.8, turn: -0.35 }), an = p.dino("anki", { x: 4.1, z: 0.9, turn: -0.65 });
    const pt = p.dino("pteri", { x: 3, y: 3, z: 0, size: 1.15 }).snap({ fly: 1 });
    // Rex tries to reach them himself first
    p.at(0.8, () => { rex.hop(1.1); rex.set({ cheer: 0.7 }); }).at(1.8, () => rex.hop(1.1)).at(2.6, () => rex.set({ cheer: 0 }));
    const plan = [[rex, 5], [tipi, 4], [st, 8], [an, 7]], mouth = V(0, 0, 0), to = V(3, 3, 0);
    plan.forEach(([d, i], n) => {
      const a = apples[i], t0 = 3.2 + n * 2.3;
      a.taken = true;
      d.look = a.o;
      p.tick((t) => {
        const u = t - t0;
        if (u > -1.3 && u < 0.4) to.copy(a.home).add(V(0, 0.15, 0.55));
        if (u < 0) return;
        d.b.head.localToWorld(mouth.set(0, 0.05, d === rex ? 0.7 : 0.55));
        const k = clamp(u / 1.0);
        a.o.position.lerpVectors(a.home, mouth, k); a.o.position.y += sin(k * PI) * 0.6; a.o.rotation.x = k * 6; a.o.scale.setScalar(0.62 * (1 - 0.3 * k));
        d.want.open = u < 1 ? 1 : 0; d.want.chew = u > 1.05 && u < 3 ? 1 : 0; a.o.visible = u < 1.02;
        if (u > 1 && !a.eaten) { a.eaten = true; p.confetti(mouth, 9, 1.8); d.look = null; d.hop(0.3); }
      });
    });
    p.tick((t, dt) => { if (t > 12.6) to.set(2.4, 3.4, 0.4); pt.group.position.lerp(to, Math.min(1, dt * 3.2)); pt.group.position.y += sin(t * 1.7) * 0.004; pt.group.rotation.y = -0.2; });
    return p.cam([0, 3.9, 9.4, 0.2, 3.6, 0], [0.2, 2.6, 11.4, 0.2, 2.45, 0], 7, 38);
  },

  // ------------------------------------------------------------------ 10
  goodbye() {
    const p = new Page("gold").meadow({ seed: 6, clear: 13, volcano: [0.5, -38, 11] });
    p.shadowBox(11, 0, -1);
    const rex = p.dino("rex", { x: 0, z: 2.4, turn: 0.2 }).snap({ wave: 1, wag: 1 });
    const list = [["tipi", -2.4, 1.6, -7.4, -4.6, "flagBlue", 0.45], ["stella", 2.2, 1.5, 3.1, -5.2, "flagPurple", -0.1], ["anki", 4.2, 1.9, 7.9, -4.2, "flagYellow", -0.45]];
    list.forEach(([n, x, z, hx, hz, flag, turn], i) => {
      home(p, hx, hz, 0.85, flag, turn);
      const d = p.dino(n, {}), start = Math.atan2(-x, 2.4 - z + 3), T = 4 + i * 0.5;
      const door = [hx + sin(turn) * 1.4, hz + 1.3];
      walk(p, d, [x, z], door, T, T + 5, 0.2);
      d.want.wave = 1; d.look = V(0, 1.5, 9);
      p.tick((t) => { if (t < T - 0.05) d.group.rotation.y = start * 0.4; if (t > T && t < T + 5) d.want.wave = 0; if (t > T + 5.6) d.want.wave = 1; });
    });
    home(p, -2.6, -5.8, 0.75, "flagRed", 0.1);
    const pt = p.dino("pteri", { x: -2, y: 2.4, z: 0, size: 1.1 }).snap({ fly: 1, wave: 1 });
    p.tick((t) => { const k = smooth(4, 9, t); pt.group.position.set(lerp(-0.9, -2.55, k), lerp(3.0, 3.1, k) + sin(t * 1.6) * 0.12, lerp(-0.4, -4.4, k)); });
    p.tick((t) => { rex.group.rotation.y = 0.2 + smooth(4.2, 5, t) * (PI - 0.4) * (1 - smooth(10, 10.8, t)); });
    p.at(1, () => p.dinos.forEach((d) => d.set({ talk: 0.6 }))).at(3.6, () => p.dinos.forEach((d) => d.set({ talk: 0 })));
    return p.cam([0, 2.0, 9.6, 0, 1.5, 0], [0.4, 3.6, 12.6, 0.3, 1.9, -1], 8, 37);
  },

  // ------------------------------------------------------------------ 11
  lunch() {
    const p = new Page("cave");
    cave(p);
    p.prop("table", 0, 0, 1.05, 1.0);
    const rex = p.dino("rex", { x: 0, z: -0.95 }).snap({ wag: 1 });
    p.prop("leaf", 0, 0.7, 1.05, 0.95, 0.1); const cup = p.prop("cup", 0.98, 0.72, 0.85, 0.75, -0.4); p.tap(cup, () => { sound.pop(); rex.set({ down: 0.4 }); p.at(p.t + 0.8, () => rex.set({ down: 0 })); });
    feed(p, rex, [["carrot", -0.42, 0.79, 1.0, 0.85, 0.3], ["broccoli", 0.25, 0.77, 0.95, 0.95, 0], ["carrot", 0.0, 0.79, 1.32, 0.85, -0.2], ["broccoli", -0.12, 0.77, 0.85, 0.9, 1], ["carrot", 0.5, 0.8, 1.22, 0.8, 0.5], ["broccoli", -0.55, 0.8, 1.28, 0.8, 2]], { first: 2.0, gap: 1.8, again: 5 });
    p.at(13.2, () => { rex.set({ cheer: 0.7, talk: 0.6 }); p.hearts(rex.headPos(), "❤️", 4); }).at(15.5, () => rex.set({ cheer: 0, talk: 0 }));
    return p.cam([1.0, 2.5, 7.8, 0.2, 1.2, 0], [0.3, 2.3, 6.1, 0.1, 1.25, 0.3], 6, 35);
  },

  // ------------------------------------------------------------------ 12
  nest() {
    const p = new Page("cave");
    cave(p);
    p.prop("nest", -0.75, 0, 0.5, 1.35);
    const rex = p.dino("rex", { x: 1.35, z: -0.55, turn: -0.4 }).snap({ wag: 1 });
    // leaves fly from the heap into the nest
    const r = rand(5), N = 9, put = [];
    for (let i = 0; i < N; i++) {
      const from = V(2.9 + r() * 0.5, 0.05 + i * 0.045, 1.2 + r() * 0.4), a = i * 2.4, d = 0.18 + (i / N) * 0.55, to = V(-0.75 + cos(a) * d, 0.34 + i * 0.012, 0.5 + sin(a) * d * 0.8), o = p.prop("leaf", 0, 0, 0, 0.42, a);
      const st = { t0: null };
      p.tick((t) => { if (st.t0 === null) { if (t > 1.4 + i * 0.75) st.t0 = t; o.position.copy(from); return; } const k = clamp((t - st.t0) / 0.9); o.position.lerpVectors(from, to, k); o.position.y += sin(k * PI) * 0.6; o.rotation.set(sin(k * PI) * 1.5, a + k * 3, 0); });
      p.tap(o, () => { if (st.t0 === null) { st.t0 = p.t; sound.hop(); } }); put.push(st);
    }
    const egg = p.prop("egg", 0, 0, 0, 1.15), a = V(0, 0, 0), on = V(-1.9, 0, 1.75);
    let hug = -9;
    p.tick((t) => {
      const k = smooth(8.8, 9.7, t); between(rex, a, -0.34, 0.26);
      egg.position.lerpVectors(on, a, k); egg.position.y += sin(k * PI) * 0.8; egg.rotation.z = sin(t * 2) * 0.08 * (1 + max(0, 1 - (t - hug)) * 3);
      rex.want.down = t < 8.6 ? 0.5 : 0; rex.look = t < 8.6 ? V(-0.75, 0.4, 0.5) : t < 9.8 ? egg : null;
    });
    rex.extra = (R, d, t) => { const k = smooth(8.9, 9.6, t), w = t < 8.4 ? 1 : 0; R("armL", -0.5 * k - (0.5 + 0.4 * sin(t * 5)) * w, 0, -0.1 * k); R("armR", -0.5 * k - (0.5 - 0.4 * sin(t * 5)) * w, 0, 0.1 * k); };
    p.tap(egg, () => { hug = p.t; sound.chime(); p.hearts(egg.position, "❤️", 3); });
    p.at(10, () => { p.hearts(rex.headPos(), "❤️", 4); rex.set({ cheer: 0, wag: 1 }); });
    return p.cam([1.0, 2.6, 8.4, 0.3, 1.1, 0], [0.4, 2.3, 6.7, 0.3, 1.15, 0.2], 7, 35);
  },

  // ------------------------------------------------------------------ 13
  nap() {
    const p = new Page("gold").meadow({ seed: 21, clear: 9 });
    p.shadowBox(10);
    // the sleepy hour after lunch: everybody in a nest in the shade
    for (const [x, z, s, r] of [[-6.4, -2.6, 1.3, 2.6], [-1.6, -3.4, 1.5, 1.2], [3.2, -3.4, 1.4, 0.2], [7.2, -2.2, 1.35, 0.5]]) p.prop("palm", x, 0, z, s, r);
    const place = [["rex", 0.0, 1.6, 0.45, 1.35, 0.32], ["tipi", -3.5, 0.0, 0.6, 1.4, 0.16], ["stella", 3.5, 0.0, -0.5, 1.4, 0.16], ["anki", -6.6, 1.0, 0.8, 1.4, 0.16], ["pteri", 6.2, 1.2, -0.6, 0.95, 0.26]];
    place.forEach(([n, x, z, turn, s, y]) => { p.prop("nest", x, 0, z, s, x); const d = p.dino(n, { x: x - (n === "rex" ? 0.1 : 0) - sin(turn) * (n === "pteri" || n === "rex" ? 0 : 0.2), y, z: z - (n === "pteri" ? 0 : 0.1), turn }).snap({ sleep: n === "rex" ? 0 : 1 }); });
    const rex = p.dinos[0]; rex.set({ down: 0.4, open: 0.9 });
    p.at(1.8, () => rex.set({ sleep: 1, down: 0, open: 0 }));
    const egg = p.prop("egg", 0.98, 0.36, 2.5, 1.05, 0.5); egg.rotation.z = -0.2; p.tap(egg, () => { sound.chime(); p.hearts(egg.position, "❤️", 2); });
    p.taps.splice(0, 5); // asleep: a tap only makes them breathe out a "z"
    p.dinos.forEach((d) => p.tap(d.group, () => p.hearts(d.headPos(), "z", 2)));
    snore(p, p.dinos, 0.9);
    return p.cam([0, 2.4, 7.0, 0, 0.9, 1.2], [0, 3.1, 12.0, 0, 1.3, 0], 8, 37);
  },

  // ------------------------------------------------------------------ 14
  ready() {
    const p = new Page("day").meadow({ seed: 14, clear: 10 });
    p.shadowBox(10);
    lake(p, 7.6, -1.6, 5.2, 2.3);
    const run = [["rex", 0, 1.6], ["tipi", -2.4, 0.6], ["anki", -3.4, 2.2], ["stella", -5.0, 0.9]].map(([n, dx, z], i) => { const d = p.dino(n, {}).snap({ walk: 1, open: 0.5, wag: 1 }); walk(p, d, [-9.5 + dx, z], [3.3 + dx * 0.75, z], 0, 7.4, 0.9); d.pace = 1.45; return d; });
    let k = -1; // the ground dust jumps under their feet
    p.tick((t) => { const n = floor(t * 3.4); if (n !== k && t < 7.2) { k = n; const g = run[n % 4].group.position; const m = p.puff(g.x - 0.4, 0.15, g.z + 0.2, 0.4, "#f3e6c0", 0.55); p.bits.push({ m, v: V(-0.6, 0.9, 0), spin: [0, 0], life: 0.7, air: 1 }); } });
    const pt = p.dino("pteri", { x: -8, y: 3, z: -0.4, turn: PI / 2 - 0.35, size: 1.15 }).snap({ fly: 1 });
    p.tick((t) => { const s = smooth(0, 7.6, t); pt.group.position.set(lerp(-9, 4.4, s), 2.6 + sin(t * 1.6) * 0.25, -0.6); pt.group.rotation.y = lerp(PI / 2 - 0.35, 0.1, smooth(7, 8, t)); });
    p.at(7.6, () => { run.forEach((d) => { d.set({ open: 0.2 }); d.look = V(9, 1, -2); d.hop(0.6); }); }).at(9, () => cheerAll(p)).at(11, () => cheerAll(p, 0));
    return p.cam([-5.6, 2.0, 9.6, -5.0, 1.4, 0], [3.4, 2.4, 11.0, 3.0, 1.5, 0], 8, 37);
  },

  // ------------------------------------------------------------------ 15
  roar() {
    const p = new Page("day").meadow({ seed: 14, clear: 13 });
    p.shadowBox(12);
    lake(p, 7.8, -5.0, 7, 2.4);
    const br = bruuno(p, 4.2, -1.4).snap({ sleep: 1 });
    p.taps.pop();
    const who = [["rex", -4.5, 1.9, 1.15], ["tipi", -6.6, 1.2, 1.3], ["stella", -2.6, 3.0, 0.9], ["anki", -5.2, 3.7, 1.3]].map(([n, x, z, turn]) => { const d = p.dino(n, { x, z, turn }).snap({ wag: 1 }); d.look = br.b.head; return d; });
    const pt = p.dino("pteri", { x: -3.4, y: 3.4, z: -0.6, turn: 1, size: 1.1 }).snap({ fly: 1 }); p.tick((t) => pt.group.position.set(-3.6 + sin(t * 0.9) * 0.5, 3.5 + sin(t * 1.6) * 0.2, -0.8));
    const call = (n) => { [...who, pt].forEach((d) => { d.set({ open: 1.1 }); d.hop(0.5); }); p.hearts(V(-4, 2.6, 2), String(n), 1); p.at(p.t + 0.8, () => [...who, pt].forEach((d) => d.set({ open: 0.1 }))); };
    p.at(2, () => call(1)).at(3.4, () => call(2)).at(4.8, () => call(3));
    let peek = -9; // then one eye opens a little, and shuts again
    p.at(6.2, () => { peek = p.t; });
    br.extra = (R, d, t) => { const k = smooth(0, 0.4, t - peek) * (1 - smooth(2, 2.6, t - peek)); R("lidL", -1.4 * k); R("lidR", -1.4 * k); };
    p.tap(br.group, () => { peek = p.t; sound.drum(); p.hearts(br.headPos(), "?", 1); });
    snore(p, [br], 1.3);
    p.at(9, () => cheerAll(p)).at(11, () => cheerAll(p, 0));
    return p.cam([-3.4, 2.2, 10.4, -3.0, 1.4, 0], [0.6, 3.3, 14.6, 0.4, 1.75, 0], 7, 37);
  },

  // ------------------------------------------------------------------ 16
  bruunowake() {
    const p = new Page("day").meadow({ seed: 14, clear: 13 });
    p.shadowBox(12);
    lake(p, 7.8, -5.0, 7, 2.4);
    const br = bruuno(p, 3.6, -1.4).snap({ sleep: 1 });
    const who = [["rex", -3.7, 1.9, 0.9], ["tipi", -5.9, 1.0, 1.1], ["stella", -1.6, 2.9, 0.6], ["anki", -4.6, 3.8, 0.9]].map(([n, x, z, turn]) => { const d = p.dino(n, { x, z, turn }).snap({ wag: 1 }); d.look = br.b.head; return d; });
    const pt = p.dino("pteri", { x: -3.4, y: 3.4, z: -0.6, turn: 0.8, size: 1.1 }).snap({ fly: 1 }); p.tick((t) => pt.group.position.set(-4.4 + sin(t * 0.9) * 0.5, 4.4 + sin(t * 1.6) * 0.2, -0.8));
    // slowly: he is so long
    p.tick((t) => { br.want.sleep = 1 - smooth(1.2, 4, t); br.now.sleep = lerp(br.now.sleep, br.want.sleep, 0.2); });
    p.at(4.2, () => { br.set({ open: 0.4, talk: 0.7, wag: 1 }); br.look = V(-4.5, 1.5, 6); who.forEach((d) => d.set({ cheer: 1 })); who[0].hop(1); }).at(7, () => { who.forEach((d) => d.set({ cheer: 0 })); }).at(8.4, () => br.set({ talk: 0 }));
    // tap: he bows down and says hello
    p.taps.splice(0, 1); p.tap(br.group, () => { br.set({ down: 1.1, open: 0.5 }); sound.hop(); p.hearts(br.headPos(), "❤️", 4); p.at(p.t + 1.6, () => br.set({ down: 0 })); });
    return p.cam([-1.6, 2.2, 12.6, -1.4, 1.6, 0], [-0.2, 3.7, 16.4, -0.1, 3.5, 0], 5, 37);
  },

  // ------------------------------------------------------------------ 17
  bruunoslide() {
    const p = new Page("day").meadow({ seed: 14, clear: 14 });
    p.shadowBox(13);
    lake(p, 5.8, -6.0, 8, 2.2);
    const br = bruuno(p, -0.4, -1.2).snap({ open: 0.4 });
    slide(p, br, ["rex", "tipi", "anki", "stella"].map((n) => p.dino(n, {}).snap({ wag: 1 })), { start: 1.6, period: 6.2 });
    return p.cam([-4.0, 3.0, 13.4, -3.4, 2.5, 0], [0.4, 4.0, 17.4, 0.3, 3.65, 0], 5.5, 37);
  },

  // ------------------------------------------------------------------ 18
  afternoon() {
    const p = new Page("gold").meadow({ seed: 14, clear: 14 });
    p.shadowBox(13);
    lake(p, 5.8, -6.0, 8, 2.2);
    const br = bruuno(p, -0.4, -1.2).snap({ open: 0.4, wag: 1 });
    slide(p, br, ["stella", "rex", "anki", "tipi"].map((n) => p.dino(n, {}).snap({ wag: 1 })), { start: 0.2, period: 5.8 });
    const pt = p.dino("pteri", { y: 5, size: 1.3 }).snap({ fly: 1, open: 0.5 });
    p.tick((t) => { const a = t * 0.55; pt.group.position.set(1.2 + sin(a) * 5.5, 5.4 + sin(a * 2) * 0.9, 0.9 + cos(a) * 1.3); pt.group.rotation.y = cos(a) > 0 ? lerp(pt.group.rotation.y, 1.15, 0.06) : lerp(pt.group.rotation.y, -1.15, 0.06); });
    let k = 0; p.tick((t) => { if (t > 2 + k * 1.6) { k++; p.hearts(pt.headPos(), k % 2 ? "♪" : "♫", 1); } });
    return p.cam([4.6, 3.4, 15.4, 2.4, 3.0, 0], [-0.4, 4.2, 17.2, 0.2, 3.6, 0], 10, 37);
  },

  // ------------------------------------------------------------------ 19
  bruunosleep() {
    const p = new Page("sunset").meadow({ seed: 14, clear: 13 });
    p.shadowBox(12);
    lake(p, 7.8, -5.0, 7, 2.4);
    p.puff(-13, 5.5, -44, 11, "#fff0b8", 0.95);
    const br = bruuno(p, 4.2, -1.4).snap({ open: 0.2 });
    p.at(0.8, () => br.set({ open: 1.7, sad: 0.4 })).at(2.6, () => br.set({ open: 0, sad: 0 }));
    p.tick((t) => { br.want.sleep = smooth(2.8, 5.8, t); br.now.sleep = lerp(br.now.sleep, br.want.sleep, 0.2); });
    const who = [["rex", -4.0, 2.0, 1.0], ["tipi", -6.2, 1.1, 1.1], ["stella", -2.2, 3.2, 0.8], ["anki", -4.9, 3.8, 1.1]].map(([n, x, z, turn]) => { const d = p.dino(n, { x, z, turn }).snap({ wag: 0.5 }); d.look = br.b.head; return d; });
    const pt = p.dino("pteri", { x: -1.0, z: 4.2, turn: 0.7, size: 1.1 }); pt.look = br.b.head;
    p.at(7, () => who.forEach((d) => d.set({ talk: 0.35, wave: 1 }))).at(10, () => who.forEach((d) => d.set({ talk: 0, wave: 0 })));
    p.taps.splice(0, 1); p.tap(br.group, () => { p.hearts(br.headPos(), br.now.sleep > 0.6 ? "z" : "❤️", 3); });
    snore(p, [br], 1.3);
    return p.cam([-0.4, 3.6, 16.4, -0.2, 3.3, 0], [0.4, 3.1, 14.4, 0.2, 1.75, 0], 6, 37);
  },

  // ------------------------------------------------------------------ 20
  dinner() {
    const p = new Page("caveNight");
    cave(p, true);
    p.prop("table", 0, 0, 1.05, 1.0); mushroom(p, -2.6, 0, 0.5, 1.25); lamp(p, 1.2, 2.6, 3.4, 8);
    const rex = p.dino("rex", { x: 0, z: -0.85 }).snap({ wag: 1 });
    const bowl = p.prop("soup", 0, 0.71, 0.92, 0.95); p.prop("cup", 1.0, 0.72, 0.95, 0.75, -0.4);
    for (let i = 0; i < 5; i++) { const m = p.puff(0, 0, 0, 0.3, "#ffffff", 0.3); p.tick((t) => { const k = (t * 0.28 + i / 5) % 1; m.position.set(sin(k * 7 + i * 2) * 0.14 + (i - 2) * 0.13, 1.1 + k * 1.0, 1.0); m.scale.setScalar(0.2 + k * 0.5); m.material.opacity = 0.3 * sin(k * PI); }); }
    // the snout goes down to the bowl: slurp
    let t0 = 2.2;
    const slurp = () => { if (p.t - t0 > 2) t0 = p.t; };
    p.tap(bowl, () => { slurp(); sound.puff(); });
    p.tick((t) => { const u = t - t0, k = smooth(0, 0.5, u) * (1 - smooth(1.4, 1.9, u)); rex.sl = k; rex.want.chew = u > 0.4 && u < 1.5 ? 1 : 0; rex.want.open = u > 1.9 && u < 2.8 ? 0.7 : 0.1; if (u > 3.4 && t < 14) t0 = t; bowl.rotation.z = sin(t * 16) * 0.012 * k; });
    rex.extra = (R) => { const k = rex.sl ?? 0; R("spine", 0.3 * k); R("head", 0.2 * k); R("armL", -0.5); R("armR", -0.5); };
    return p.cam([1.0, 2.5, 7.8, 0, 1.2, 0], [0.2, 2.3, 6.1, -0.05, 1.25, 0.3], 6, 35);
  },

  // ------------------------------------------------------------------ 21
  bedtime() {
    const p = new Page("caveNight");
    cave(p, true);
    p.prop("nest", -2.7, 0, -0.5, 1.15); mushroom(p, -1.75, 0, 1.15, 0.8); lamp(p, 1.2, 2.4, 3.4, 8);
    const flat = p.prop("rock", 2.25, -0.1, 0.35, 1.4, 1); flat.scale.set(1.9, 0.8, 1.2);
    const rex = p.dino("rex", { x: 0.1, z: 0.9, turn: 0.1 }).snap({ wag: 1 }), b = brushing(p, rex), old = rex.extra;
    b.path = (t) => [sin(t * 7) * 0.15, floor(t / 1.4) % 2 ? -0.1 : 0.05];
    let mine = null, since = -9;
    const names = ["bookBlue", "bookPink", "bookGreen"], a = V(0, 0, 0);
    const books = names.map((n, i) => { const home = V(1.55 + i * 0.68, 0.34, 0.5 + (i % 2) * 0.1), o = p.prop(n, home.x, home.y, home.z, 0.95, -0.15); const st = { o, home, k: 0 }; p.tap(o, () => { if (p.t > 5.4 || p.t > 1) { mine = st; since = p.t; b.stop = true; sound.chime(); } }); return st; });
    p.tick((t, dt) => {
      if (t > 7.6 && !mine) { mine = books[1]; since = t; }
      const done = b.stop || t > 5.4; b.on = lerp(b.on, done ? 0 : 1, Math.min(1, dt * 6)); if (done) rex.want.open = 0.35;
      b.brush.scale.setScalar(max(0.001, 0.92 * smooth(0.02, 0.3, b.on)));
      between(rex, a, -0.52, 0.3);
      for (const st of books) { st.k = clamp(st.k + (st === mine ? dt : -dt) * 1.3); const k = smooth(0, 1, st.k); st.o.position.lerpVectors(st.home, a, k); st.o.position.y += sin(k * PI) * 0.6; st.o.rotation.y = lerp(-0.15, 0.1, k); if (!mine && t > 5.6) st.o.position.y += max(0, sin((t - 5.6) * 4 - books.indexOf(st))) * 0.12; }
      rex.look = mine ? null : t > 5.6 ? books[floor(t * 1.5) % 3].o : null;
      if (mine && t - since > 0.9 && !mine.glad) { mine.glad = true; p.hearts(rex.headPos(), "❤️", 3); }
    });
    rex.extra = (R, d, t) => { old(R, d, t); const k = mine ? smooth(0, 0.8, t - since) : 0; R("armL", -0.45 * k, 0, 0); R("armR", -0.45 * k, 0, 0); };
    return p.cam([-0.3, 2.2, 7.8, 0.1, 1.2, 0], [0.6, 2.0, 6.1, 0.45, 1.25, 0.3], 7, 35);
  },

  // ------------------------------------------------------------------ 22
  night() {
    const p = new Page("dusk").meadow({ seed: 6, clear: 12, flowers: 30 });
    p.stars(220); p.shadowBox(11, 0, -0.5);
    p.puff(12, 14, -42, 7, "#fff4cc", 1); p.puff(12, 14, -43, 15, "#b4a8ff", 0.4, true);
    // homes in the dark, everybody asleep in front of their own door
    for (const [n, x, z, turn, flag] of [["tipi", -7.0, -3.2, 0.5, "flagBlue"], ["stella", -2.6, -4.6, 0.2, "flagPurple"], ["anki", 7.6, -2.6, -0.5, "flagYellow"]]) {
      home(p, x, z - 1.4, 0.85, flag, turn * 0.6); p.prop("nest", x + turn * 0.8, 0, z + 0.9, 1.2, x);
      p.dino(n, { x: x + turn * 0.6, y: 0.15, z: z + 0.85, turn: turn + 0.2, size: 0.92 }).snap({ sleep: 1 });
    }
    p.prop("nest", 3.0, 0, -1.2, 0.85); p.dino("pteri", { x: 3.0, y: 0.24, z: -1.2, turn: -0.3 }).snap({ sleep: 1 });
    p.dino("bruuno", { x: 7.5, z: -8.5, turn: -PI / 2 + 0.25, size: 1.3 }).snap({ sleep: 1 });
    p.prop("nest", -0.2, 0, 1.7, 1.35);
    const rex = p.dino("rex", { x: -0.3, y: 0.32, z: 1.6, turn: 0.45 }).snap({ down: 0.5 });
    p.at(2.6, () => rex.set({ sleep: 1, down: 0 }));
    const egg = p.prop("egg", 0.82, 0.36, 2.6, 1.05, 0.5); egg.rotation.z = -0.2; p.tap(egg, () => { sound.chime(); p.hearts(egg.position, "❤️", 2); });
    mushroom(p, -2.3, 0, 2.2, 0.85);
    p.taps = p.taps.filter(([o]) => !p.dinos.some((d) => d.group === o));
    p.dinos.forEach((d) => p.tap(d.group, () => p.hearts(d.headPos(), "z", 2)));
    snore(p, p.dinos, 1.1);
    return p.cam([-0.2, 2.2, 7.6, -0.1, 1.0, 1.0], [0.3, 3.6, 13.4, 0.2, 2.1, 0], 9, 37);
  },

  // ------------------------------------------------------------------ 23
  end() {
    const p = new Page("dusk").meadow({ seed: 3, flowers: 45 });
    p.stars(240); p.shadowBox(9);
    p.puff(-12, 15, -42, 7, "#fff4cc", 1); p.puff(-12, 15, -43, 15, "#b4a8ff", 0.4, true);
    p.dino("rex", { z: 1.2 }).snap({ wave: 1, wag: 1, open: 0.4 });
    p.dino("tipi", { x: -2.2, z: 0.5, turn: 0.35 }).snap({ wave: 1 }); p.dino("anki", { x: -4.5, z: 0.6, turn: 0.55 }).snap({ wave: 1 }); p.dino("stella", { x: 2.3, z: 0.4, turn: -0.4 }).snap({ wave: 1 }); p.dino("pteri", { x: 4.2, z: 1.0, turn: -0.5, size: 1.1 }).snap({ wave: 1 });
    p.dino("bruuno", { x: 5.6, z: -4, turn: -0.5 });
    const r = rand(12);
    for (let i = 0; i < 12; i++) {
      const s = p.prop("star", 0, 0, 0, 0.5), x = -9 + r() * 18, z = -4 - r() * 5, o = r() * 9, v = 0.35 + r() * 0.3;
      p.tick((t) => { const y = (t * v + o) % 9; s.position.set(x + sin(t * 0.6 + i) * 0.4, y, z); s.rotation.y = t * 0.8 + i; s.scale.setScalar(max(0.001, (0.5 + (i % 3) * 0.2) * smooth(0, 1, y) * smooth(9, 7.5, y))); });
      p.tap(s, () => { sound.chime(); p.confetti(s.position, 14, 2); });
    }
    p.lift = -0.1;
    return p.cam([0, 1.9, 10.8, 0, 1.9, 0], [0, 2.2, 12.4, 0, 2.1, 0], 9, 35);
  },
};
