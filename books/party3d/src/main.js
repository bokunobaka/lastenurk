// Rexi sünnipäev: every page is a function that sets up a little 3D scene and says what moves when.
import * as THREE from "three";
import { Page, createStage, hills, rand } from "./stage.js";
import { smooth, lerp, clamp } from "./dino.js";
import { sound } from "./sound.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { sin, cos, PI, abs, max } = Math;
/** walk a dinosaur along the ground from a to b between two moments */
function walk(p, d, [x0, z0], [x1, z1], t0, t1, turnAfter = null) {
  const dir = Math.atan2(x1 - x0, z1 - z0);
  p.tick((t) => {
    const k = clamp((t - t0) / (t1 - t0));
    if (t < t0 - 0.05) { d.group.position.set(x0, 0, z0); d.group.rotation.y = dir; return; }
    if (k < 1) { d.want.walk = 1; d.group.position.set(lerp(x0, x1, k), 0, lerp(z0, z1, k)); d.group.rotation.y = dir; }
    else if (t < t1 + 1) { d.want.walk = 0; d.group.position.set(x1, 0, z1); if (turnAfter !== null) d.group.rotation.y = lerp(dir, turnAfter, smooth(t1, t1 + 0.6, t)); }
  });
}
const cheerAll = (p, on = 1) => p.dinos.forEach((d) => (d.want.cheer = on));

/** table with the cake and five candles. lit: which burn; blow(i) puts one out */
function cakeTable(p, x, z, { lit = true, s = 1 } = {}) {
  p.prop("table", x, 0, z, s);
  const cake = p.prop("cake", x, 0.71 * s, z, 0.92 * s);
  const candles = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * PI * 2 + PI / 2, cx = x + cos(a) * 0.3 * s, cz = z + sin(a) * 0.3 * s, y = (0.71 + 1.14 * 0.92) * s;
    const c = p.prop(["candlePink", "candleBlue", "candleGreen"][i % 3], cx, y, cz, 1.15 * s, i);
    const f = p.prop("flame", cx, y + 0.375 * s, cz, 1.35 * s);
    const glow = p.puff(cx, y + 0.47 * s, cz, 0.62 * s, "#ffb84d", 0.5, true);
    const st = { c, f, glow, on: lit, out: -9 };
    p.tick((t) => {
      const k = st.on ? 1 : max(0, 1 - (t - st.out) * 7);
      const w = 1 + sin(t * 13 + i * 2) * 0.09 + sin(t * 23 + i) * 0.05;
      f.visible = k > 0.01; f.scale.set(1.35 * s * k * (2 - w), 1.35 * s * k * w, 1.35 * s * k);
      f.rotation.z = sin(t * 7 + i) * 0.1 + (p.wind ?? 0) * 0.5;
      glow.material.opacity = 0.45 * k * w;
    });
    st.blow = () => {
      if (!st.on) return false;
      st.on = false; st.out = p.t;
      for (let j = 0; j < 3; j++) {
        const m = p.puff(cx, y + 0.45 * s, cz, 0.1, "#ffffff", 0.7);
        p.bits.push({ m, life: 1.5, own: [], step: () => { const u = p.t - st.out - j * 0.12; if (u > 0) { m.position.y = y + 0.45 * s + u * 0.55; m.position.x = cx + sin(u * 5 + j) * 0.06; m.scale.setScalar(0.12 + u * 0.25); m.material.opacity = max(0, 0.6 - u * 0.42); } } });
      }
      return true;
    };
    return st;
  });
  return { cake, candles, top: V(x, 2 * s, z) };
}

/** the party place: two palms with bunting, balloons, presents at the back */
function partyPlace(p, { flags = true, balloons = true, gifts = true } = {}) {
  const l = p.prop("palm", -5.2, 0, -3.2, 1.35, 2.6), r = p.prop("palm", 5.4, 0, -3.4, 1.4, 0.4);
  if (flags) {
    p.bunting(V(-4.7, 3.45, -3), V(5.1, 3.55, -3.2), { n: 17, sag: 0.95, size: 1.2 });
  }
  if (balloons) {
    p.bunch([["Red", 0, 2.7, 0, 1.05], ["Yellow", 0.55, 2.35, 0.15, 0.95], ["Blue", -0.5, 2.2, 0.1, 0.95]], -4.6, -2.2);
    p.bunch([["Purple", 0, 2.7, 0, 1.05], ["Green", -0.55, 2.3, 0.15, 0.95], ["Red", 0.5, 2.2, 0.1, 0.95]], 4.7, -2.3);
  }
  if (gifts) {
    p.prop("giftBlue", -4.2, 0, -1.7, 1, 0.3); p.prop("giftBlueLid", -4.2, 0.53, -1.7, 1, 0.3);
    p.prop("giftGreen", 4.1, 0, -1.8, 1.1, -0.4); p.prop("giftGreenLid", 4.1, 0.58, -1.8, 1.1, -0.4);
  }
  return { l, r };
}

function cave(p, night) {
  const c = p.prop("cave", 0, 0, 0, 1);
  c.traverse((o) => { o.castShadow = false; });
  p.shadowBox(6, 0, 0.5);
  if (night) {
    p.scene.traverse((o) => o.isMesh && o.receiveShadow);
    p.stars(70, [-6, 14, 1, 10, -16]);
    p.puff(4.9, 3.9, -9, 2.6, "#fff3c4", 0.95); p.puff(4.9, 3.9, -9.2, 5.4, "#aab4ff", 0.35, true);
  } else {
    p.puff(4.5, 3.6, -9, 6, "#fff3b0", 0.9);
    // sunbeam from the window
    const g = new THREE.CylinderGeometry(0.75, 1.9, 6.4, 24, 1, true);
    const m = new THREE.MeshBasicMaterial({ color: "#fff2b8", transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    const beam = p.add(new THREE.Mesh(g, m));
    beam.position.set(1.0, 1.05, -2.0); beam.quaternion.setFromUnitVectors(V(0, 1, 0), V(3.0, 2.6, -4.6).normalize());
    p.trash.push(g, m);
    p.tick((t) => { m.opacity = 0.075 + sin(t * 0.8) * 0.02; });
  }
  p.prop("fern", -3.9, 0.02, -1.7, 1.2); p.prop("rock", 3.9, -0.05, -1.4, 0.9, 1); p.prop("rock", -3.2, -0.05, -2.3, 0.7, 2);
  return c;
}

const FRIENDS = ["tipi", "stella", "anki", "pteri", "bruuno"];

const PAGES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("day").meadow({ seed: 3 });
    p.shadowBox(9);
    p.prop("palm", -7.4, 0, -4.4, 1.35, 2.6); p.prop("palm", 7.6, 0, -4.6, 1.4, 0.4);
    const rex = p.dino("rex", { z: 1.2, hat: "hatRed" }).snap({ wave: 1, wag: 1 });
    p.dino("tipi", { x: -2.1, z: 0.3, turn: 0.4, hat: "hatBlue" });
    p.dino("anki", { x: -4.4, z: 0.2, turn: 0.65, hat: "hatPurple" });
    p.dino("stella", { x: 2.3, z: 0.2, turn: -0.5, hat: "hatPurple" });
    p.dino("bruuno", { x: 4.9, z: -3.4, turn: -0.55, size: 0.92, hat: "hatBlue" });
    const pt = p.dino("pteri", { x: -4.2, y: 2.4, z: -0.6, turn: 0.5, size: 1.1, hat: "hatRed" }).snap({ fly: 1 });
    p.tick((t) => { pt.group.position.set(-4.3 + sin(t * 0.7) * 0.5, 2.3 + sin(t * 1.1) * 0.2, -0.6); });
    p.bunch([["Red", 0, 2.2, 0, 1], ["Yellow", 0.6, 1.85, 0.1, 0.9], ["Blue", 0.1, 1.5, 0.3, 0.85]], 4.4, 0.6);
    p.at(1.2, () => p.confetti(V(-3.5, 0.6, 2), 50, 6)).at(1.5, () => p.confetti(V(3.5, 0.6, 2), 50, 6));
    p.at(2.4, () => rex.hop(0.8));
    p.lift = -0.1; // a title page: the words are at the top
    return p.cam([1.4, 2.0, 14, 0, 2.0, 0], [0, 1.9, 11.4, 0, 1.95, 0], 8, 35);
  },

  // ------------------------------------------------------------------ 1
  wake() {
    const p = new Page("cave");
    cave(p);
    const nest = p.prop("nest", -1.3, 0, 0, 1.25);
    const egg = p.prop("egg", -2.25, 0.3, 0.72, 1.15, 0.5); egg.rotation.z = 0.3;
    p.tap(egg, () => { sound.chime(); p.hearts(egg.position); });
    const rex = p.dino("rex", { x: -1.3, y: 0.3, z: 0.15, turn: 0.35 }).snap({ sleep: 1 });
    p.at(1.6, () => rex.set({ sleep: 0 }));
    p.tick((t) => {
      const k = smooth(3.4, 4.1, t);
      rex.group.position.set(lerp(-1.3, 1.45, k), 0.3 * (1 - k), lerp(0.15, 1.0, k));
      rex.group.rotation.y = lerp(0.35, -0.15, k);
      if (t > 3.3 && t < 3.4) rex.hop(1.0);
    });
    p.at(4.5, () => { rex.set({ cheer: 1, talk: 1, wag: 1 }); p.confetti(V(1.4, 2, 1.2), 30, 3); }).at(8.5, () => rex.set({ cheer: 0, talk: 0, wave: 1 }));
    return p.cam([-1.8, 2.0, 7.6, -1.0, 1.0, 0], [0.5, 1.9, 8.6, 0.35, 1.25, 0], 5, 34);
  },

  // ------------------------------------------------------------------ 2
  empty() {
    const p = new Page("morning").meadow({ seed: 8 });
    const rex = p.dino("rex", {}).snap({ wag: 0.2 });
    walk(p, rex, [-7, -1.5], [0, 0.8], 0, 3.2, 0);
    const look = V(0, 1.5, 8);
    rex.look = look;
    p.tick((t) => { // left ... right ... left
      const k = t < 3.6 ? 0 : sin((t - 3.6) * 1.25);
      look.set(-k * 9, 1.4, 5);
      if (t > 3.9) rex.group.rotation.y = -k * 0.45;
      rex.want.talk = t > 4.2 && t < 9 && sin(t * 1.25) > -0.3 ? 1 : 0;
      rex.want.sad = smooth(9, 10, t) * 0.9;
    });
    // somebody is hiding: Tipi's frill behind a bush, seen only by careful readers
    p.prop("bush", 4.4, 0, -2.8, 1.35, 1); p.prop("bush", 5.7, 0, -2.6, 1.1, 3);
    const tipi = p.dino("tipi", { x: 4.8, y: -0.62, z: -3.8, turn: -0.7 });
    p.tick((t) => { tipi.group.position.y = -0.9 + 0.55 * smooth(0.2, 0.8, sin(t * 0.8 - 1.2)); });
    return p.cam([0, 1.9, 11, 0.6, 1.3, 0], [0, 1.8, 8.6, 0.6, 1.3, 0], 10, 34);
  },

  // ------------------------------------------------------------------ 3
  tracks() {
    const p = new Page("day").meadow({ seed: 14, flowers: 40 });
    const list = [];
    const track = (n, x0, z0, dx, dz, s, w) => {
      for (let i = 0; i < n; i++) list.push([x0 + dx * i + (i % 2 ? w : -w) * 0.4, z0 + dz * i + (i % 2 ? w : -w), s, Math.atan2(dx, dz) + PI]);
    };
    track(9, -3.6, 1.0, 1.05, -0.32, 1.1, 0.24); track(6, -3.4, 2.5, 1.7, -0.75, 2.6, 0.45); track(13, -4.2, 0.2, 0.66, -0.12, 0.62, 0.13);
    list.forEach(([x, z, s, turn], i) => {
      const f = p.prop("print", x, 0.02, z, s, turn);
      let hit = -9;
      f.traverse((o) => { o.castShadow = false; });
      p.tap(f, () => { hit = p.t; sound.step(); p.hearts(V(x, 0.1, z), "!", 1); });
      p.tick((t) => { const b = max(0, 1 - (t - hit) * 2.5); f.scale.setScalar(s * (smooth(0, 0.35, t - 0.3 - i * 0.05) + 0.3 * sin(b * PI))); });
    });
    const rex = p.dino("rex", {}).snap({ down: 1, wag: 0.6 });
    walk(p, rex, [-6.2, 0.9], [-1.2, -0.5], 0.4, 5.2, 0.9);
    p.at(5.6, () => { rex.set({ down: 0, talk: 1 }); rex.look = V(9, 1.6, -4); }).at(8.2, () => { rex.set({ talk: 0 }); rex.hop(0.5); });
    for (const [x, z, s] of [[4.6, -3.4, 1.7], [6, -2.6, 1.4], [3.1, -4.3, 1.3], [7.2, -3.6, 1.8]]) p.prop("bush", x, 0, z, s, x);
    p.prop("tree", 5.4, 0, -5.2, 1.6); p.prop("tree", 7.8, 0, -4.8, 1.8, 2);
    // a balloon escapes from behind the trees
    const b = p.balloon("Red", 3.0, 0.6, -5.0, 0.95);
    p.tick((t) => { b.home.y = 0.4 + max(0, t - 4.6) * 0.42; });
    return p.cam([-2.6, 3.0, 9.0, -1.8, 0.8, 0], [0.8, 2.3, 10, 0.9, 1.25, -0.8], 8, 34);
  },

  // ------------------------------------------------------------------ 4
  secret() {
    const p = new Page("day").meadow({ seed: 21 });
    p.prop("palm", -4.6, 0, -2.6, 1.2, 2.6); p.prop("palm", 5.0, 0, -2.8, 1.25, 0.4);
    p.bunting(V(-4.2, 2.9, -2.4), V(4.6, 3.0, -2.6), { n: 13, sag: 0.7, size: 1.15 });
    const tipi = p.dino("tipi", { x: 0, z: 1.3, turn: 0 });
    const anki = p.dino("anki", { x: -3.5, z: 0 }), stella = p.dino("stella", { x: 3.3, z: 0, turn: -0.5 });
    // presents travel on Anki's back; Stella carries a balloon
    walk(p, anki, [-7.5, -0.6], [-3.0, 0], 0, 4, 0.6);
    const g = p.prop("giftRed", 0, 0, 0, 0.8), l = p.prop("giftRedLid", 0, 0, 0, 0.8);
    p.tick(() => {
      const a = anki.group; const y = 0.95 + anki.body.position.y;
      for (const [o, h] of [[g, 0], [l, 0.42]]) { o.position.set(a.position.x - sin(a.rotation.y) * 0.25, y + h, a.position.z - cos(a.rotation.y) * 0.25); o.rotation.set(0, a.rotation.y, anki.body.rotation.z); }
    });
    p.bunch([["Yellow", 0, 2.4, 0, 1], ["Purple", 0.5, 2.0, 0.2, 0.9]], 4.5, -0.6);
    tipi.want.talk = 0;
    p.at(1.5, () => { tipi.set({ wave: 1, talk: 1 }); tipi.look = V(0.5, 1.6, 9); }).at(4.6, () => { tipi.set({ wave: 0, talk: 0 }); p.dinos.forEach((d) => (d.look = V(-9, 1, 3))); })
      .at(6.6, () => p.dinos.forEach((d, i) => { d.look = i ? tipi.group : null; })).at(7.6, () => p.dinos.forEach((d) => d.hop(0.4)));
    const pt = p.dino("pteri", { x: 1.6, y: 2, z: -1.4 }).snap({ fly: 1 });
    p.tick((t) => pt.group.position.set(1.4 + sin(t * 0.8) * 1.2, 2.0 + sin(t * 1.7) * 0.2, -1.5));
    return p.cam([1.2, 1.9, 9.8, 0, 1.4, 0], [-0.6, 1.7, 8.2, 0, 1.35, 0], 8, 36);
  },

  // ------------------------------------------------------------------ 5
  balloons() {
    const p = new Page("day").meadow({ seed: 5 });
    const st = p.dino("stella", { x: -0.9, z: 0.4, turn: 0.95 });
    st.look = V(4, 1.3, 1.9);
    const col = ["Red", "Yellow", "Blue", "Green", "Purple"];
    p.bunch([["Red", 0, 2.6, 0, 1.1], ["Yellow", 0.75, 2.2, 0.1, 1.0], ["Blue", -0.7, 2.1, 0, 1], ["Green", 0.2, 1.7, 0.4, 0.95], ["Purple", 1.3, 1.6, 0.1, 0.95]], 3.6, -1.3);
    p.bunch([["Yellow", 0, 2.5, 0, 1], ["Purple", -0.7, 2.0, 0.1, 0.95]], -4.4, -1.6);
    // three puffs fill one balloon, it floats off and the next begins
    let made = 0, start = 1.0, cur = null;
    const mouth = V(0.42, 1.0, 1.42);
    p.tick((t) => {
      const u = t - start;
      if (u < 0) return;
      cur ??= Object.assign(p.balloon(col[(made + 2) % 5], 0, 0, 0, 0.01), { held: true });
      const puffs = clamp(u / 0.95, 0, 3), n = Math.floor(puffs), in1 = smooth(0.15, 0.75, puffs - n);
      st.want.puff = u < 2.9 && puffs - n > 0.1 && puffs - n < 0.8 ? 1 : 0;
      st.want.open = st.want.puff ? 0 : 0.15;
      const size = 0.12 + ((n + (n < 3 ? in1 : 0)) / 3) * 0.72;
      if (u < 3.1) { cur.s = size; cur.group.position.set(mouth.x + 0.36 * size, mouth.y + 0.12, mouth.z + 0.3 * size); cur.group.rotation.set(0.5, 0, -1.0); }
      else if (u < 5) {
        const k = u - 3.1;
        cur.group.position.set(mouth.x + 0.3 + k * 0.5, mouth.y + 0.12 + k * k * 0.75, mouth.z + 0.25); cur.group.rotation.set(0.5 * max(0, 1 - k), 0, -max(0, 1 - k));
      } else {
        const g = cur.group.position; // stays in the air above
        cur.home.copy(g); cur.held = false; cur = null; made++; start = made >= 4 ? 1e9 : t + 0.2; st.want.puff = 0;
      }
    });
    // one drifts on to Stella's plates
    const bad = p.balloon("Red", -3.6, 3.2, -0.4, 1);
    p.tick((t) => { if (bad.gone < 0 && t < 7) bad.home.set(lerp(-4.2, -1.35, smooth(2.5, 6.4, t)), lerp(3.4, 2.05, smooth(2.5, 6.4, t)), lerp(-0.9, 0.1, smooth(2.5, 6.4, t))); });
    p.at(6.5, () => { bad.pop(); bad.gone = 1e9; st.hop(0.5); st.set({ open: 1 }); }).at(7.6, () => st.set({ open: 0 }));
    const pt = p.dino("pteri", { x: 3, z: 0.6, turn: -0.75, size: 1.1 });
    pt.look = st.group; p.at(6.6, () => { pt.hop(0.8); pt.set({ cheer: 1 }); }).at(8.6, () => pt.set({ cheer: 0 }));
    return p.cam([0.6, 1.9, 9.4, 0.2, 1.5, 0], [0.5, 1.7, 7.9, 0.2, 1.45, 0], 8, 36);
  },

  // ------------------------------------------------------------------ 6
  baking() {
    const p = new Page("day").meadow({ seed: 11 });
    // Anki stands with his tail in the bowl
    const bowl = p.prop("bowl", -1.72, 0, 1.12, 1.05);
    const anki = p.dino("anki", { x: -3.25, z: 0.45, turn: -PI / 2 - 0.42 }).snap({ stir: 1, wag: 0 });
    anki.extra = (R, d) => { R("tail1", 0.85); R("tail2", -0.35); R("tail3", -1.15); };
    anki.look = V(-6, 1.2, 6);
    p.tick((t) => { bowl.rotation.z = sin(t * 4.2) * 0.03; bowl.rotation.x = cos(t * 4.2) * 0.03; });
    p.tick((t) => { if (Math.floor(t / 1.5) !== p.k) { p.k = Math.floor(t / 1.5); if (p.k > 0 && p.k < 9) for (let i = 0; i < 4; i++) { const m = p.puff(-1.72, 0.6, 1.12, 0.12, "#ffe9b8", 1); p.bits.push({ m, v: V((Math.random() - 0.5) * 2, 2.6 + Math.random(), (Math.random() - 0.5) * 2), spin: [0, 0], life: 1, air: 0.5 }); } } });
    p.prop("table", 2.3, 0, -0.5, 0.9);
    const cake = p.prop("cake", 2.3, 0.64, -0.5, 0.85);
    // Tipi tosses strawberries from her horn on to the cake
    const tipi = p.dino("tipi", { x: 0.0, z: -0.45, turn: 1.5 });
    tipi.look = V(2.3, 1.6, -0.5);
    const seats = [0, 1, 2, 3, 4, 5].map((i) => V(2.3 + cos(i * 1.05) * 0.27, 0.64 + 1.14 * 0.85, -0.5 + sin(i * 1.05) * 0.27));
    seats[5].set(2.3, 0.64 + 1.14 * 0.85, -0.5);
    seats.forEach((to, i) => {
      const b = p.prop("strawberry", 0, 0, 0, 1.35, i);
      const t0 = 2 + i * 1.35, from = V(1.3, 1.45, -0.4), pile = V(0.35 + (i % 3) * 0.24, 0, 1.2 + (i > 2 ? 0.22 : 0));
      p.tick((t) => {
        const u = (t - t0) / 0.7;
        if (u < -0.6) b.position.copy(pile);
        else if (u < 0) { const k = smooth(-0.6, 0, u); b.position.lerpVectors(pile, from, k); b.position.y += sin(k * PI) * 0.5; }
        else if (u < 1) { b.position.lerpVectors(from, to, u); b.position.y += sin(u * PI) * 0.8; b.rotation.z = u * 6.28; }
        else if (!b.done) { b.done = true; b.position.copy(to); b.rotation.z = 0; }
      });
      p.at(t0 - 0.12, () => tipi.hop(0.3));
      p.tap(b, () => { sound.munch(); p.confetti(b.position, 8, 1.6); b.visible = false; p.at(p.t + 1.5, () => { b.visible = true; }); });
    });
    p.tap(cake, () => { sound.chime(); p.confetti(V(2.3, 1.8, -0.5), 26, 3); });
    p.at(10.5, () => { tipi.set({ cheer: 1 }); anki.set({ cheer: 0.6 }); p.confetti(V(2.3, 2, -0.5), 40, 3.4); }).at(13, () => { tipi.set({ cheer: 0 }); anki.set({ cheer: 0 }); });
    return p.cam([-1.4, 1.9, 8.6, -0.7, 0.95, 0], [0.7, 1.9, 7.8, 0.1, 1.0, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 7
  bunting() {
    const p = new Page("day").meadow({ seed: 17 });
    p.shadowBox(10);
    const br = p.dino("bruuno", { x: 3.6, z: -1.6, turn: -0.75 });
    p.prop("palm", -5.2, 0, -2.4, 1.75, 2.8);
    const a = V(-5, 1, -2), b = V(3, 4, 0), jaw = V(0, 0, 0);
    p.bunting(a, b, { n: 14, sag: 0.9, size: 1.35 });
    const pt = p.dino("pteri", { x: -2, y: 2, z: -0.5, turn: -0.9, size: 1.25 }).snap({ fly: 1 });
    p.tick((t) => {
      const k = smooth(0.5, 7, t);
      pt.group.position.set(lerp(0.4, -3.5, k), lerp(1.0, 4.3, k) + sin(t * 1.6) * 0.1, lerp(0.8, -1.1, k));
      pt.group.rotation.y = lerp(-1.1, -0.5, k) + (t > 7.4 ? smooth(7.4, 8.2, t) * 0.7 : 0);
      a.copy(pt.group.position).add(V(-0.05, -0.0, 0.25));
      br.b.head.getWorldPosition(jaw); b.copy(jaw).add(V(-0.72, 0.02, 0.72));
    });
    br.look = pt.group;
    const an = p.dino("anki", { x: -0.6, z: 0.9, turn: -0.2 }); an.look = pt.group;
    p.at(7.6, () => { an.hop(0.6); an.set({ cheer: 1 }); pt.look = V(0, 3, 9); p.confetti(V(-0.5, 4, 0), 40, 3); }).at(10, () => an.set({ cheer: 0 }));
    return p.cam([-0.6, 1.4, 11.5, -0.4, 1.5, 0], [-0.6, 2.9, 12.6, -0.3, 2.75, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 8
  surprise() {
    const p = new Page("day").meadow({ seed: 21 });
    partyPlace(p, { gifts: false });
    const rex = p.dino("rex", {}).snap({ wag: 0.3 });
    walk(p, rex, [-7, 1.6], [-2.3, 1.3], 0, 3.0, 0.9);
    rex.look = V(3, 1, -1);
    const T = 4.0;
    const who = [["tipi", 0.9, -2.0, -0.5, "hatBlue"], ["stella", 3.0, -2.1, -0.55, "hatPurple"], ["anki", 4.9, -1.5, -0.8, "hatRed"]];
    who.forEach(([n, x, z, turn, hat], i) => {
      p.prop("bush", x, 0, z + 1.4, 1.25, i * 2);
      const d = p.dino(n, { x, z, turn, hat }); d.look = rex.group;
      p.tick((t) => {
        const k = smooth(T, T + 0.25, t);
        d.group.position.y = -1.6 * (1 - k); d.group.position.z = z + [2.9, 2.75, 2.6][i] * smooth(T + 0.12, T + 0.75, t);
        d.group.visible = t > T - 0.1;
      });
      p.at(T + 0.05 + i * 0.07, () => { d.hop(1.5); d.set({ cheer: 1, talk: 0.4, open: 0.6 }); });
    });
    const pt = p.dino("pteri", { x: -0.6, y: 6, z: -1.5, turn: -0.2, size: 1.15, hat: "hatPurple" }).snap({ fly: 1, open: 0.8 }); pt.look = rex.group;
    p.tick((t) => pt.group.position.set(-0.9 + sin(t) * 0.3, lerp(7, 2.9, smooth(T, T + 0.8, t)) + sin(t * 1.5) * 0.12, -1.4));
    const br = p.dino("bruuno", { x: 2.2, y: -6, z: -6.5, turn: -0.25, hat: "hatBlue" }); br.look = rex.group;
    p.tick((t) => { br.group.position.y = lerp(-6, 0, smooth(T, T + 0.7, t)); br.group.visible = t > T - 0.1; });
    p.at(T, () => {
      for (const x of [-3, 0.5, 4]) p.confetti(V(x, 1, 0.8), 55, 6.5);
      rex.hop(1.1); rex.set({ open: 1, wag: 1 });
    }).at(T + 1.6, () => { rex.set({ open: 0.2, cheer: 1 }); p.confetti(V(1, 3.5, 0), 50, 4); }).at(T + 5, () => { rex.set({ cheer: 0, open: 0.2 }); p.dinos.slice(1).forEach((d) => d.set({ cheer: 0, open: 0, talk: 0, dance: 0.5 })); });
    p.tap(rex.group, () => p.confetti(V(1, 2.6, 1), 40, 4));
    return p.cam([-2.8, 1.7, 8.6, -0.8, 1.2, 0], [0.8, 2.2, 11.0, 0.6, 1.95, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 9
  song() {
    const p = new Page("day").meadow({ seed: 21 });
    partyPlace(p);
    const { cake, candles, top } = cakeTable(p, 0, 1.6, { s: 0.55 });
    const rex = p.dino("rex", { z: 0, size: 1.12, hat: "hatRed" }).snap({ wag: 1 });
    rex.look = V(0, 1.5, 5);
    const pos = [["tipi", -2.6, -0.4, 0.55, "hatBlue"], ["anki", -4.3, 1.0, 0.9, "hatPurple"], ["stella", 2.7, -0.4, -0.6, "hatPurple"], ["pteri", 4.1, 1.0, -0.8, "hatRed"], ["bruuno", 3.3, -6.6, -0.35, "hatBlue"]];
    pos.forEach(([n, x, z, turn, hat]) => { const d = p.dino(n, { x, z, turn, hat }).snap({ sing: 1, dance: 0.35 }); d.look = rex.group; });
    let k = -1;
    p.tick((t) => { const n = Math.floor(t / 0.8); if (n !== k && n > 0) { k = n; const d = p.dinos[1 + (n % 5)]; p.hearts(d.headPos().add(V(0, 0.4, 0)), n % 2 ? "♪" : "♫", 1); } });
    p.at(9, () => { rex.set({ cheer: 1 }); }).at(11, () => rex.set({ cheer: 0 }));
    p.tap(cake, () => { sound.chime(); p.confetti(top, 26, 3); });
    return p.cam([-1.6, 2.3, 10.6, 0, 1.5, 0], [1.2, 2.2, 9.8, 0, 1.55, 0], 12, 36);
  },

  // ------------------------------------------------------------------ 10
  candles() {
    const p = new Page("gold").meadow({ seed: 21 });
    partyPlace(p, { gifts: false });
    const { candles, top, cake } = cakeTable(p, 0, 1.7, { s: 0.66 });
    const warm = new THREE.PointLight("#ffb45a", 4, 7, 1.8); warm.position.set(0, 1.9, 2.3); p.add(warm);
    const rex = p.dino("rex", { z: 0.1, y: 0.1, hat: "hatRed", size: 1.15 }); rex.look = V(0, 1.6, 3.4);
    for (const [n, x, z, turn, hat] of [["tipi", -2.3, -0.1, 0.75, "hatBlue"], ["stella", 2.4, -0.1, -0.75, "hatPurple"], ["anki", -3.5, 1.6, 1.15, "hatPurple"], ["pteri", 3.2, 1.6, -1.1, "hatRed"]]) { const d = p.dino(n, { x, z, turn, hat }); d.look = top; }
    // the reader counts and blows them out by tapping; after a while Rex does it himself
    let done = false;
    const lit = () => candles.filter((c) => c.on).length;
    const relight = () => { candles.forEach((c) => (c.on = true)); done = false; };
    p.tick((t) => {
      warm.intensity = 4 * (lit() / 5) * (0.93 + 0.07 * sin(t * 11));
      if (!lit() && !done) { done = true; cheerAll(p); p.confetti(V(-1.5, 2, 1.4), 45, 5); p.confetti(V(1.5, 2, 1.4), 45, 5); p.hearts(rex.headPos(), "❤️", 5); p.at(t + 3, () => cheerAll(p, 0)); }
      p.wind = rex.now.blow;
    });
    const huff = (t0) => p.at(t0, () => rex.set({ open: 0.5, cheer: 0 })).at(t0 + 0.9, () => rex.set({ open: 0, blow: 1, puff: 0.6 }))
      .at(t0 + 1.2, () => candles[1].blow()).at(t0 + 1.35, () => candles[2].blow()).at(t0 + 1.5, () => candles[0].blow()).at(t0 + 1.65, () => candles[3].blow()).at(t0 + 1.8, () => candles[4].blow())
      .at(t0 + 2.3, () => rex.set({ blow: 0, puff: 0 }));
    huff(13);
    // they stand close together, so any tap on the cake or a candle blows out the nearest one still burning
    const puff = (i) => {
      const next = candles[i].on ? candles[i] : [...candles].sort((m, n) => m.c.position.distanceTo(candles[i].c.position) - n.c.position.distanceTo(candles[i].c.position)).find((c) => c.on);
      if (next) { next.blow(); sound.puff(); } else { relight(); sound.chime(); }
    };
    candles.forEach((c, i) => p.tap(c.c, () => puff(i)));
    p.tap(cake, () => puff(1));
    return p.cam([0, 2.6, 9, 0, 1.45, 0], [0, 2.45, 6.9, 0, 1.5, 0.4], 6, 36);
  },

  // ------------------------------------------------------------------ 11
  eating() {
    const p = new Page("gold").meadow({ seed: 21 });
    partyPlace(p, { gifts: false });
    p.prop("table", 0, 0, 1, 1.05);
    const eat = (d, x, z, s = 1, y = 0.75) => {
      const c = p.prop("slice", x, y, z, s, Math.atan2(d.at.x - x, d.at.z - z) - PI / 2);
      let bites = 0;
      p.tap(c, () => { sound.munch(); bites++; p.confetti(c.position, 6, 1.5); d.set({ chew: 1 }); d.hop(0.25); c.scale.setScalar(s * max(0.25, 1 - bites * 0.25)); if (bites > 3) { bites = 0; p.at(p.t + 1, () => c.scale.setScalar(s)); } });
      return c;
    };
    const rex = p.dino("rex", { x: 0, z: -1.35, hat: "hatRed" });
    const at = [["tipi", -2.7, -0.2, 0.9, "hatBlue", -1.1, 0.7], ["stella", 2.75, -0.3, -0.95, "hatPurple", 1.1, 0.7], ["anki", -2.9, 2.0, 1.75, "hatPurple", -1.1, 1.65], ["pteri", 2.3, 2.2, -2.0, "hatRed", 1.05, 1.7]];
    rex.look = eat(rex, 0, 0.25, 1.15);
    at.forEach(([n, x, z, turn, hat, sx, sz]) => { const d = p.dino(n, { x, z, turn, hat }); d.look = eat(d, sx, sz); });
    // and the biggest piece for Bruuno, who comes down from above
    const br = p.dino("bruuno", { x: 3.6, z: -3.9, turn: -0.75, hat: "hatBlue" });
    const big = eat(br, 0.1, 1.45, 2.1); br.look = big;
    p.tick((t) => { br.want.down = 0.8 * smooth(1.5, 4, t); });
    p.dinos.forEach((d, i) => p.tick((t) => { d.want.chew = t > 1.5 && (t + i * 0.7) % 4 < 2.7 ? 1 : 0; d.want.wag = 0.8; }));
    let k = 0;
    p.tick((t) => { if (t > 2 + k * 1.1) { k++; const d = p.dinos[k % 6]; p.hearts(d.headPos(), "❤️", 1); } });
    return p.cam([-1.2, 3.1, 10.4, 0, 1.3, 0], [0.8, 2.9, 9.2, 0.3, 1.4, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 12
  gifts() {
    const p = new Page("gold").meadow({ seed: 21 });
    partyPlace(p, { gifts: false });
    const rex = p.dino("rex", { x: 0, z: -0.9, size: 1.1, hat: "hatRed" }).snap({ wag: 1 });
    p.dino("tipi", { x: -3.5, z: -0.7, turn: 0.6, hat: "hatBlue" }); p.dino("stella", { x: 2.1, z: -2.0, turn: -0.35, hat: "hatPurple" }); const anki = p.dino("anki", { x: 3.75, z: 0.0, turn: -0.75, hat: "hatPurple" });
    const sets = [["giftRed", "ball", -1.9, 1.35, 4.2, 1.1], ["giftBlue", "drum", 0, 1.75, 6.4, 1], ["giftGreen", "stone", 1.95, 1.35, 8.8, 1.55]];
    sets.forEach(([g, inside, x, z, when, s], i) => {
      const box = p.prop(g, x, 0, z, 1.15, 0.2 - i * 0.2), lid = p.prop(`${g}Lid`, x, 0.6, z, 1.15, 0.2 - i * 0.2), thing = p.prop(inside, x, 0.1, z, s);
      let t0 = null;
      const open = () => { if (t0 !== null) return; t0 = p.t; p.confetti(V(x, 0.9, z), 34, 4); rex.look = thing; rex.hop(0.7); if (inside === "stone") { p.at(p.t + 0.9, () => { p.hearts(V(x, 1.6, z), "❤️", 6); rex.set({ cheer: 1 }); anki.set({ cheer: 1 }); }); p.at(p.t + 4, () => { rex.set({ cheer: 0 }); anki.set({ cheer: 0 }); }); } };
      thing.visible = false;
      p.tick((t) => {
        if (t0 === null) { // rustling before it opens
          const r = max(0, sin(t * 1.7 + i * 2.1)) ** 6;
          box.rotation.z = lid.rotation.z = sin(t * 38) * 0.035 * r; lid.position.y = 0.6 + 0.05 * r;
          if (t > when) open();
          return;
        }
        const u = t - t0, k = clamp(u / 0.9);
        thing.visible = true;
        box.rotation.z = 0;
        lid.position.set(x + (i - 1 || 0.4) * 0.95 * k, 0.6 + sin(k * PI) * 2.1 - 0.6 * k, z - 0.9 * k - 0.1);
        lid.rotation.set(-k * PI * 2, lid.rotation.y, 0);
        const up = smooth(0.05, 0.8, u);
        thing.position.y = lerp(0.1, 0.72, up) + sin(clamp(u / 0.8) * PI) * 0.7 + (inside === "stone" ? 0.1 : 0) + sin(t * 2 + i) * 0.05;
        thing.rotation.y = inside === "stone" ? sin(t * 1.2) * 0.5 : t * 0.7;
      });
      p.tap(box, () => { if (t0 === null) sound.pop(); open(); });
      p.tap(thing, () => { ({ ball: sound.hop, drum: sound.drum, stone: sound.chime })[inside](); p.hearts(thing.position, inside === "drum" ? "♪" : "❤️", 2); });
    });
    p.tick((t) => { rex.want.talk = t > 9.8 && t < 13 ? 0.8 : 0; });
    rex.look = V(-1.9, 0.6, 1.4);
    return p.cam([-1.6, 2.5, 9.6, 0, 1.15, 0], [0.4, 2.5, 8.9, 0.1, 1.15, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 13
  dance() {
    const p = new Page("sunset").meadow({ seed: 21 });
    partyPlace(p, { gifts: false });
    const drum = p.prop("drum", 0, 0, 1.75, 1.45);
    const rex = p.dino("rex", { z: 0.35, hat: "hatRed" }).snap({ drum: 1, dance: 0.5, wag: 1 }); rex.look = V(0, 1.1, 5);
    for (const [n, x, z, turn, hat] of [["tipi", -2.5, 0.4, 0.4, "hatBlue"], ["stella", 2.6, 0.3, -0.4, "hatPurple"], ["anki", -4.3, 0.9, 0.7, "hatPurple"], ["pteri", 4.2, 0.8, -0.6, "hatRed"], ["bruuno", 3.0, -6.4, -0.3, "hatBlue"]]) p.dino(n, { x, z, turn, hat }).snap({ dance: 1, open: 0.35 });
    let hit = -9, beat = -1;
    p.tick((t) => {
      const n = Math.floor(t * 1.9);
      if (n !== beat) { beat = n; hit = t; if (n % 2 === 0) p.hearts(V((Math.random() - 0.5) * 5, 1.8, 0.5), ["♪", "♫"][(n / 2) % 2], 1); if (n % 9 === 8) p.confetti(V((Math.random() - 0.5) * 6, 3.6, 0), 24, 2.5); }
      const k = max(0, 1 - (t - hit) * 4); drum.scale.set(1.45 * (1 + 0.05 * k), 1.45 * (1 - 0.09 * k), 1.45 * (1 + 0.05 * k));
    });
    p.tap(drum, () => { sound.drum(); hit = p.t; p.dinos.forEach((d) => d.hop(0.5)); });
    // Tipi spins, Anki swings his tail
    const tipi = p.dinos[1], anki = p.dinos[3];
    p.tick((t) => { const u = t % 6; tipi.group.rotation.y = 0.4 + smooth(3, 4.6, u) * PI * 2; });
    anki.extra = (R, d, t) => { R("tail1", 0.1, sin(t * 6) * 0.35); R("tail2", 0, sin(t * 6 - 0.6) * 0.35); };
    return p.cam([-2.4, 1.7, 9.8, 0, 1.5, 0], [2.4, 2.0, 9.8, 0, 1.55, 0], 14, 37);
  },

  // ------------------------------------------------------------------ 14
  fireworks() {
    const p = new Page("dusk").meadow({ seed: 26, volcano: [0.5, -34, 9.5], flowers: 30 });
    p.stars();
    const V0 = V(0.5, p.volcano.position.y + 9.3, -34);
    // everybody sits with their backs to us and looks up
    const seat = [["rex", -0.2, 1.4, 0, "hatRed"], ["tipi", -2.3, 1.0, -0.12, "hatBlue"], ["stella", 2.2, 1.1, 0.12, "hatPurple"], ["anki", -4.5, 1.5, -0.3, "hatPurple"], ["pteri", 4.0, 0.9, 0.25, "hatRed"]];
    const sky = V(0.5, 11, -30);
    seat.forEach(([n, x, z, turn, hat]) => { p.dino(n, { x, z, turn: PI + turn, hat }).snap({ wag: 1, fly: n === "pteri" ? 1 : 0 }).look = sky; });
    p.dinos[4].group.position.y = 1.7;
    const br = p.dino("bruuno", { x: 7.6, z: -4.2, turn: PI + 0.55, hat: "hatBlue" }); br.look = sky;
    const glow = p.puff(V0.x, V0.y, -33, 9, "#ff8a3c", 0.5, true);
    const lava = new THREE.PointLight("#ff9a4a", 5, 60, 1); lava.position.set(0.5, 14, -24); p.add(lava);
    const COL = ["#ff6f8f", "#ffd84d", "#6fc6ff", "#8ff08a", "#c79aff", "#ffb0dc"];
    let n = 0;
    const shoot = (to) => { // a spark climbs out of the volcano, then bursts
      const col = COL[n++ % 6], s = p.puff(V0.x, V0.y, -33, 1.1, "#fff0b0", 1, true), t0 = p.t;
      p.bits.push({ m: s, life: 0.85, own: [], step: () => { const k = (p.t - t0) / 0.85; s.position.lerpVectors(V0, to, 1 - (1 - k) ** 2); s.scale.setScalar(1.3 - k * 0.7); } });
      p.at(p.t + 0.84, () => { p.firework(to, col, 90, 6 + Math.random() * 2.5); if (Math.random() < 0.5) p.firework(to, "#ffffff", 26, 3.4); lava.color.set(col); lava.intensity = 16; });
    };
    let next = 0.8;
    const r = rand(4);
    p.tick((t, dt) => {
      if (t > next) { next = t + 0.45 + r() * 0.6; shoot(V(-13 + r() * 26, 13.5 + r() * 4.5, -33)); if (r() < 0.35) p.dinos[Math.floor(r() * 5)].hop(0.5); }
      lava.intensity = lerp(lava.intensity, 5, Math.min(1, dt * 1.6));
      glow.material.opacity = 0.45 + sin(t * 3) * 0.1;
    });
    p.miss = (ray) => { const k = (-33 - ray.origin.z) / ray.direction.z; if (k > 0) { const to = ray.at(k, V(0, 0, 0)); if (to.y > 5) { shoot(to); sound.whizz(); } } };
    p.tap(p.volcano, () => { shoot(V(-10 + Math.random() * 20, 16, -33)); sound.whizz(); });
    p.lift = 0.1;
    return p.cam([0, 2.2, 10.5, 0, 2.9, -4], [0, 2.4, 12.5, 0, 3.5, -4], 9, 42);
  },

  // ------------------------------------------------------------------ 15
  hugs() {
    const p = new Page("sunset").meadow({ seed: 21 });
    partyPlace(p, { gifts: false });
    const rex = p.dino("rex", { z: 0.9, hat: "hatRed" }).snap({ wag: 1 });
    const near = [["tipi", -1.75, 0.35, 0.5, "hatBlue"], ["stella", 1.6, 0.4, -0.6, "hatPurple"], ["anki", -2.7, 1.8, 0.95, "hatPurple"], ["pteri", 1.95, 1.75, -0.75, "hatRed"]];
    near.forEach(([n, x, z, turn, hat], i) => {
      const d = p.dino(n, { x, z, turn, hat }).snap({ wag: 1 }); d.look = rex.group;
      p.tick((t) => { const k = 1 - smooth(0.3 + i * 0.35, 2 + i * 0.35, t); d.group.position.set(x * (1 + k * 1.1), 0, z); d.want.walk = k > 0.02 && k < 0.98 ? 1 : 0; });
    });
    const br = p.dino("bruuno", { x: 2.4, z: -4.4, turn: -0.42, hat: "hatBlue" }); br.look = rex.group;
    p.tick((t) => { br.want.down = 0.42 * smooth(2, 5, t); });
    p.at(3.6, () => { rex.set({ cheer: 1 }); p.hearts(rex.headPos(), "❤️", 6); }).at(5.4, () => rex.set({ cheer: 0, talk: 1 })).at(8.5, () => rex.set({ talk: 0, sleep: 0 }));
    let k = 0;
    p.tick((t) => { if (t > 4 + k * 0.9) { k++; p.hearts(p.dinos[k % 5].headPos(), "❤️", 1); } });
    p.tap(rex.group, () => p.hearts(rex.headPos(), "❤️", 8));
    return p.cam([0, 2.4, 11.6, 0, 1.8, 0], [0, 2.2, 9.0, 0, 1.75, 0], 9, 36);
  },

  // ------------------------------------------------------------------ 16
  night() {
    const p = new Page("caveNight");
    cave(p, true);
    p.prop("nest", 0, 0, 0.3, 1.35);
    const rex = p.dino("rex", { x: -0.1, y: 0.32, z: 0.25, turn: 0.5 }).snap({ down: 0.5, talk: 0 });
    p.at(2.6, () => rex.set({ sleep: 1, down: 0 }));
    const stone = p.prop("stone", 1.12, 0.36, 1.28, 1.25, -0.2), egg = p.prop("egg", -1.02, 0.34, 1.2, 1.1, 0.6); egg.rotation.z = 0.25;
    const glow = p.puff(1.12, 0.62, 1.2, 1.5, "#c9b8ff", 0.35, true);
    p.tick((t) => { glow.material.opacity = 0.28 + sin(t * 1.6) * 0.12; });
    p.tap(stone, () => { sound.chime(); p.hearts(stone.position, "❤️", 3); }); p.tap(egg, () => { sound.chime(); p.hearts(egg.position, "❤️", 2); });
    // the presents and a sleepy balloon keep him company
    const hat = p.prop("hatRed", 2.55, 0, 1.3, 1, 0); hat.rotation.z = 0;
    p.prop("ball", -2.75, 0.02, 1.0, 1.05, 1); p.prop("drum", 2.95, 0, -0.4, 1.15);
    p.balloon("Blue", -2.6, 2.5, -1.2, 1); p.balloon("Yellow", -3.2, 2.1, -1.0, 0.9);
    const lamp = new THREE.PointLight("#ffcf8a", 5, 7, 1.6); lamp.position.set(1.2, 1.8, 2.6); p.add(lamp);
    // the wish: his friends in a dream made of stars
    p.tick((t) => { if (t > 5 && Math.floor(t * 0.8) !== p.k) { p.k = Math.floor(t * 0.8); p.hearts(rex.headPos().add(V(0.2, 0.1, 0)), "z", 1); } });
    return p.cam([1.4, 2.4, 9.2, 0.6, 1.45, 0], [0.1, 1.9, 6.6, 0.1, 1.05, 0.3], 10, 36);
  },

  // ------------------------------------------------------------------ 17
  end() {
    const p = new Page("dusk").meadow({ seed: 3, flowers: 45 });
    p.stars(220);
    p.shadowBox(9);
    p.puff(13, 15, -42, 7, "#fff4cc", 1); p.puff(13, 15, -43, 15, "#b4a8ff", 0.4, true);
    p.dino("rex", { z: 1.0, hat: "hatRed" }).snap({ wave: 1, wag: 1 });
    p.dino("tipi", { x: -2.1, z: 0.5, turn: 0.35, hat: "hatBlue" }).snap({ wave: 1 }); p.dino("anki", { x: -4.4, z: 0.6, turn: 0.55, hat: "hatPurple" }).snap({ wave: 1 });
    p.dino("stella", { x: 2.2, z: 0.4, turn: -0.4, hat: "hatPurple" }).snap({ wave: 1 }); p.dino("pteri", { x: 4.1, z: 1.0, turn: -0.5, hat: "hatRed", size: 1.1 }).snap({ wave: 1 });
    p.dino("bruuno", { x: 5.6, z: -4, turn: -0.5, hat: "hatBlue" });
    const r = rand(12);
    // lanterns: stars drifting up
    for (let i = 0; i < 14; i++) {
      const s = p.prop("star", 0, 0, 0, 0.5 + r() * 0.5), x = -9 + r() * 18, z = -4 - r() * 5, o = r() * 9, v = 0.35 + r() * 0.3;
      p.tick((t) => { const y = (t * v + o) % 9; s.position.set(x + sin(t * 0.6 + i) * 0.4, y, z); s.rotation.y = t * 0.8 + i; s.scale.setScalar((0.5 + (i % 3) * 0.2) * smooth(0, 1, y) * smooth(9, 7.5, y)); });
      p.tap(s, () => { sound.chime(); p.confetti(s.position, 14, 2); });
    }
    p.lift = -0.1;
    return p.cam([0, 1.9, 10.8, 0, 1.9, 0], [0, 2.2, 12.4, 0, 2.1, 0], 9, 35);
  },
};

const stage = createStage(PAGES);
globalThis.STAGE3D = stage;
// book.js puts this holder on the page; show() moves the 3D canvas into it
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
