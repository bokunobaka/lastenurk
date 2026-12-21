// Rexi uus hammas: Rex loses his first tooth and a new one grows. Same cast and stage as Rexi sünnipäev (party.js).
import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { Page, rand } from "./stage.js";
import { smooth, lerp, clamp } from "./dino.js";
import { sound } from "./sound.js";
import { V, walk, cheerAll, cave } from "./common.js";

const { sin, cos, PI, max, floor } = Math;
const UP = V(0, 1, 0);

/** Rex with his left front tooth loose, gone (0) or new. A tap on it wobbles it. */
function looseTooth(p, rex, amount = 0.25) {
  const st = { base: amount, kick: 0 };
  p.tick((t, dt) => { st.kick = max(0, st.kick - dt * 0.9); rex.wobble.L = st.base + st.kick; });
  p.spot(rex.b.toothL, 0, -0.04, 0.03, 0.13, () => { st.kick = 1; sound.tick(); p.hearts(rex.b.toothL.getWorldPosition(V(0, 0, 0)).add(V(0, -0.45, 0)), "!", 1); });
  return st;
}

/** the toothbrush goes to and fro between Rex's hand and his teeth (amount 0..1) */
function brushing(p, rex) {
  const brush = p.prop("toothbrush", 0, 0, 0, 0.92), st = { on: 1, brush };
  const foam = [0, 1, 2, 3, 4, 5].map((i) => p.puff(0, 0, 0, 0.1, "#ffffff", 0.95));
  const tip = V(0, 0, 0), hand = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), m = new THREE.Matrix4();
  p.tick((t) => {
    const k = st.on;
    rex.want.open = 0.3 * k;
    rex.b.handR.getWorldPosition(hand);
    rex.b.head.localToWorld(tip.set(lerp(-0.56, sin(t * 7) * 0.15, k), lerp(0.0, 0.03, k), lerp(0.66, 0.86, k)));
    Y.copy(tip).sub(hand).normalize(); // the handle points at the hand
    Z.set(-sin(rex.group.rotation.y), 0, -cos(rex.group.rotation.y)); // the bristles look at the teeth
    X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y);
    brush.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, Z));
    brush.position.copy(tip);
    foam.forEach((f, i) => { const a = (t * 0.8 + i / 6) % 1; f.position.copy(tip).add(X.set(sin(i * 2.4) * 0.16, -0.04 - a * 0.16, 0.06)); f.scale.setScalar((0.08 + 0.1 * sin(a * PI)) * (0.3 + k)); f.material.opacity = 0.95 * k * (1 - a * a); });
  });
  const old = rex.extra;
  rex.extra = (R, d, t) => { old?.(R, d, t); R("armR", -0.75 * st.on, 0, 0.25 * st.on + sin(t * 7) * 0.14 * st.on); R("armL", -0.2 * st.on); };
  return st;
}

/** an apple in both of Rex's hands; bite() takes a piece out of it */
function applesInHands(p, rex) {
  const whole = p.prop("apple", 0, 0.83, 0.72, 0.92), bitten = p.prop("appleBite", 0, 0.83, 0.72, 0.92);
  rex.body.add(whole, bitten);
  bitten.visible = false;
  const st = { up: 0, turn: PI, whole, bitten, done: false };
  p.tick(() => {
    for (const a of [whole, bitten]) { a.position.set(0, 0.8 + st.up * 0.26, 0.74 + st.up * 0.06); a.rotation.set(0, st.turn, 0); }
  });
  rex.extra = (R) => { R("armL", -0.25 - st.up * 0.55, 0, -0.1); R("armR", -0.25 - st.up * 0.55, 0, 0.1); R("head", st.up * 0.16); };
  st.bite = () => {
    st.done = true; whole.visible = false; bitten.visible = true;
    sound.munch();
    const at = bitten.getWorldPosition(V(0, 0, 0)).add(V(0, 0.45, 0.2));
    for (let i = 0; i < 12; i++) p.bits.push({ m: p.puff(at.x, at.y, at.z, 0.09 + Math.random() * 0.1, i % 3 ? "#fff3cf" : "#ff6a6a", 1), v: V((Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, 1 + Math.random() * 1.5), spin: [0, 0], life: 1.1, air: 0.6 });
  };
  return st;
}

/** a soft white bubble with something in it, and little ones leading down to who is thinking */
function thought(p, x, y, z, from) {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 32, 20), mat = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
  p.trash.push(geo, mat);
  for (const [dx, dy, r] of [[0, 0, 1], [-0.95, -0.1, 0.72], [0.95, -0.05, 0.75], [-0.5, 0.5, 0.7], [0.55, 0.52, 0.72], [-0.45, -0.5, 0.65], [0.5, -0.5, 0.68]]) {
    const m = new THREE.Mesh(geo, mat); m.position.set(dx, dy, 0); m.scale.set(r, r, 0.1); g.add(m);
  }
  p.add(g).position.set(x, y, z);
  const dots = [0.12, 0.24, 0.38].map((k, i) => { const m = new THREE.Mesh(geo, mat); m.position.lerpVectors(from, g.position, k); m.scale.setScalar(0.07 + i * 0.05); return p.add(m); });
  p.tick((t) => {
    g.scale.setScalar(max(0.001, smooth(1.2, 1.9, t)) * (1 + sin(t * 1.4) * 0.015));
    dots.forEach((d, i) => d.scale.setScalar(max(0.001, (0.07 + i * 0.05) * smooth(0.5 + i * 0.25, 0.8 + i * 0.25, t))));
  });
  return g;
}

/** sparkle around something small and precious */
function shine(p, obj, dy = 0.2, size = 1.4, color = "#fff3b0", k = 1) {
  const g = p.puff(0, 0, 0, size, color, 0.4, true);
  g.material.depthTest = false; // the ground must not cut it in half
  const v = V(0, 0, 0);
  p.tick((t) => { obj.getWorldPosition(v); g.position.copy(v); g.position.y += dy; g.material.opacity = obj.visible ? (0.15 + sin(t * 2.2) * 0.07) * k : 0; });
  return g;
}

/** the reader's own face-to-face with Rex's mouth */
const closeUp = (p, y = 1.5) => p.cam([0.9, y + 0.35, 5.4, 0, y + 0.12, 0.4], [0.32, y + 0.1, 3.75, 0, y + 0.06, 0.4], 4.5, 32);

const lamp = (p, x, y, z, k = 5) => { const l = new THREE.PointLight("#ffcf8a", k, 7, 1.6); l.position.set(x, y, z); p.add(l); return l; };

export const newtooth = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("morning").meadow({ seed: 6 });
    p.prop("palm", -6.4, 0, -3.8, 1.3, 2.6); p.prop("palm", 6.6, 0, -4, 1.35, 0.4);
    const rex = p.dino("rex", { x: -0.5, z: 1.0, turn: 0.12, size: 1.15 }).snap({ wag: 1, open: 0.55 });
    rex.teeth.L = 0;
    const tooth = p.prop("tooth", 1.75, 0, 1.5, 2.7, -0.25);
    shine(p, tooth, 0.6, 3.2);
    let spin = -9;
    p.tick((t) => { const k = clamp((t - spin) / 0.9); tooth.rotation.y = -0.25 + smooth(0, 1, k) * PI * 2; tooth.position.y = sin(k * PI) * 0.7 + 0.02; tooth.rotation.z = sin(t * 1.5) * 0.05; });
    p.tap(tooth, () => { spin = p.t; sound.chime(); p.confetti(V(1.75, 1.2, 1.6), 24, 3); });
    const mouse = p.dino("mouse", { x: 2.75, z: 1.9, turn: -0.45, size: 1.05 }).snap({ wave: 1, wag: 1 });
    p.dino("tipi", { x: -3.3, z: -0.4, turn: 0.55 }); p.dino("stella", { x: 4.3, z: -1.0, turn: -0.6 });
    p.at(1.6, () => { spin = p.t; }).at(2.2, () => rex.hop(0.6)).at(3, () => mouse.hop(0.3)).at(6, () => rex.set({ wave: 1 }));
    p.lift = -0.1;
    return p.cam([1.0, 1.9, 11, 0.4, 1.7, 0], [0.4, 1.8, 9.2, 0.35, 1.65, 0], 7, 35);
  },

  // ------------------------------------------------------------------ 1
  brush() {
    const p = new Page("cave");
    cave(p);
    p.prop("nest", -2.35, 0, -0.5, 1.15);
    p.prop("rock", 1.85, -0.12, 0.7, 1.15, 1); const cup = p.prop("cup", 1.8, 0.62, 0.75, 1.15, -0.5);
    p.tap(cup, () => { sound.pop(); p.hearts(V(1.8, 0.9, 0.9), "💧", 2); });
    const rex = p.dino("rex", { x: 0.15, z: 0.9, turn: 0.1 }).snap({ wag: 1 });
    const b = brushing(p, rex), w = looseTooth(p, rex, 0);
    p.at(6.4, () => { rex.set({ wow: 1 }); }).at(8, () => rex.set({ wow: 0, worry: 0.6 }));
    p.tick((t) => { b.on = 1 - smooth(5.6, 6.2, t); w.base = 0.55 * smooth(6.2, 6.5, t); });
    return p.cam([-0.6, 2.0, 7.4, -0.1, 1.15, 0], [0.35, 1.8, 4.9, 0.2, 1.35, 0.4], 7, 34);
  },

  // ------------------------------------------------------------------ 2
  wobble() {
    const p = new Page("morning").meadow({ seed: 8 });
    const rex = p.dino("rex", {}).snap({ open: 0.6, worry: 0.7, wow: 0.4 });
    const w = looseTooth(p, rex, 0.3);
    rex.look = V(0, 1.55, 6);
    p.tick((t) => { if (floor(t / 2.4) !== p.k) { p.k = floor(t / 2.4); if (p.k) w.kick = 0.7; } });
    p.at(2.5, () => rex.set({ talk: 0.6, open: 0.35 })).at(5, () => rex.set({ talk: 0, open: 0.6 }));
    return closeUp(p);
  },

  // ------------------------------------------------------------------ 3
  worry() {
    const p = new Page("morning").meadow({ seed: 14 });
    const rex = p.dino("rex", { x: -1.5, z: 0.7, turn: 0.35 }).snap({ worry: 1, sad: 0.5, wag: 0 });
    looseTooth(p, rex, 0.2);
    rex.look = V(1.8, 2.0, 1.6);
    const g = thought(p, 1.95, 2.1, 0, V(-0.95, 1.95, 1.2));
    // in the bubble teeth are falling like rain
    for (let i = 0; i < 7; i++) {
      const s = p.prop("tooth", 0, 0, 0, 0.8), o = i / 7;
      let jump = -9;
      g.add(s);
      s.traverse((m) => { m.castShadow = false; });
      p.tick((t) => {
        const k = (t * 0.16 + o) % 1, u = clamp((t - jump) / 0.6);
        s.position.set(-1.05 + ((i * 3) % 7) * 0.35, 0.75 - k * 1.5 + sin(u * PI) * 0.3, 0.32);
        s.rotation.set(0, t * 0.6 + i, sin(t * 1.3 + i * 2) * 0.6 + u * PI * 2);
        s.scale.setScalar(max(0.001, 0.85 * smooth(0, 0.14, k) * smooth(1, 0.86, k)));
      });
      p.tap(s, () => { jump = p.t; sound.tick(); });
    }
    p.at(3, () => rex.set({ talk: 0.5 })).at(6.5, () => rex.set({ talk: 0 }));
    return p.cam([-0.4, 1.9, 9.6, 0.2, 1.6, 0], [0.2, 1.8, 7.9, 0.25, 1.65, 0], 7, 35);
  },

  // ------------------------------------------------------------------ 4
  bruuno() {
    const p = new Page("day").meadow({ seed: 11 });
    const rex = p.dino("rex", { x: -1.7, z: 1.0, turn: 0.55 }).snap({ worry: 0.9, sad: 0.4, wag: 0 });
    looseTooth(p, rex, 0.2);
    const br = p.dino("bruuno", { x: 3.7, z: -3.3, turn: -0.75 });
    p.tick((t) => { br.want.down = 0.82 * smooth(0.6, 3, t); });
    br.look = rex.group; rex.look = br.b.head;
    p.at(3, () => br.set({ talk: 0.8 })).at(8.6, () => br.set({ talk: 0 })).at(6, () => { rex.set({ worry: 0, sad: 0, wow: 0.7, wag: 1 }); }).at(8.6, () => { rex.set({ wow: 0, cheer: 1 }); p.hearts(rex.headPos(), "❤️", 4); }).at(10.6, () => rex.set({ cheer: 0 }));
    p.dino("tipi", { x: -4.0, z: -0.8, turn: 0.8 }).look = rex.group;
    return p.cam([-1.4, 2.4, 11.6, 0.1, 2.1, 0], [0.0, 2.1, 8.6, 0.0, 1.6, 0], 5, 36);
  },

  // ------------------------------------------------------------------ 5
  jump() {
    const p = new Page("day").meadow({ seed: 21 });
    const rex = p.dino("rex", { z: 0.9 }).snap({ wag: 1, open: 0.45 }), w = looseTooth(p, rex, 0.25);
    const tipi = p.dino("tipi", { x: -2.6, z: 0.2, turn: 0.45 }), anki = p.dino("anki", { x: 2.7, z: 0.2, turn: -0.5 });
    const pt = p.dino("pteri", { x: 0, y: 3, z: -1.4, size: 1.1 }).snap({ fly: 1 });
    p.tick((t) => pt.group.position.set(sin(t * 0.8) * 2.2, 2.6 + sin(t * 1.7) * 0.2, -1.6));
    [tipi, anki, pt].forEach((d) => (d.look = rex.group));
    let n = 0;
    p.tick((t) => { // hop, hop, hop ... rest ... hop, hop, hop
      const u = t % 5.4, k = floor(t / 5.4) * 3 + (u < 1 ? 0 : u < 1.95 ? 1 : u < 2.9 ? 2 : 3);
      if (t < 14 && k > n) { n = k; const d = [rex, tipi, anki]; d.forEach((x) => x.hop(x === rex ? 1.15 : 0.6)); w.kick = 0.8; }
    });
    p.at(4.2, () => rex.set({ worry: 0.5 })).at(5.5, () => rex.set({ worry: 0 }));
    return p.cam([1.2, 1.6, 9.6, 0, 1.5, 0], [-0.6, 1.5, 7.6, 0, 1.5, 0], 8, 36);
  },

  // ------------------------------------------------------------------ 6
  sneeze() {
    const p = new Page("day").meadow({ seed: 5 });
    const rex = p.dino("rex", { x: -0.95, z: 0.5, turn: 0.75 }).snap({ wag: 0.5 });
    const w = looseTooth(p, rex, 0.2);
    const st = p.dino("stella", { x: 2.35, z: 0.9, turn: -1.4 });
    st.look = rex.b.head; rex.look = V(2.4, 1.6, 2.2);
    // a flower between Stella's lips, right under Rex's nose
    const fl = p.prop("flowerPink", 0, 0, 0, 2.3);
    let gone = -1;
    const nose = V(0, 0, 0), from = V(0, 0, 0);
    p.tick((t) => {
      st.b.head.localToWorld(from.set(0, -0.09, 0.62)); rex.b.head.localToWorld(nose.set(0, 0.22, 0.98));
      if (gone < 0) {
        const d = nose.sub(from); fl.position.copy(from); fl.quaternion.setFromUnitVectors(UP, d.normalize()); fl.rotateY(t * 3); fl.rotateZ(sin(t * 6) * 0.12);
      } else { const u = t - gone; fl.position.set(1.0 + u * 2.4, 1.5 + u * 2.6 - u * u * 1.8, 1.2 + u * 0.4); fl.rotation.z = -u * 7; fl.visible = u < 2.2; }
    });
    const sneeze = () => {
      gone = p.t; sound.sneeze(); w.kick = 1;
      rex.set({ open: 1, blow: 1, sleep: 0 }); p.at(p.t + 0.5, () => rex.set({ open: 0.2, blow: 0, wow: 1 })); p.at(p.t + 2, () => rex.set({ wow: 0, open: 0 }));
      st.hop(0.7); st.set({ wow: 1 }); p.at(p.t + 1.6, () => st.set({ wow: 0, cheer: 1 })); p.at(p.t + 3.4, () => st.set({ cheer: 0 }));
      const m = rex.b.head.localToWorld(V(0, 0.08, 0.95));
      for (let i = 0; i < 16; i++) p.bits.push({ m: p.puff(m.x, m.y, m.z, 0.18 + Math.random() * 0.3, i % 4 ? "#ffffff" : "#ff9fd0", 0.75), v: V(3 + Math.random() * 3, Math.random() * 1.6, 1.5 + (Math.random() - 0.5) * 3), spin: [0, 0], life: 1.3, air: 2 });
    };
    p.tap(rex.group, () => { if (gone < 0 || p.t - gone > 3) { sneeze(); } });
    p.at(2.6, () => gone < 0 && rex.set({ puff: 0.8, wow: 0.6 })).at(4.8, () => gone < 0 && rex.set({ puff: 0, sleep: 0.3, open: 0.8, wow: 0 })).at(5.7, () => { if (gone < 0) sneeze(); });
    return p.cam([-0.6, 1.9, 8.8, 0.4, 1.3, 0], [0.5, 1.7, 6.6, 0.4, 1.35, 0.3], 5, 35);
  },

  // ------------------------------------------------------------------ 7
  apple() {
    const p = new Page("day").meadow({ seed: 17 });
    p.prop("tree", -2.9, 0, -2.6, 1.6, 1);
    for (const [x, z, s] of [[-2.0, 0.9, 0.7], [-2.7, 1.5, 0.62], [2.2, 0.4, 0.66]]) { const a = p.prop("apple", x, 0, z, s, x); p.tap(a, () => { sound.hop(); a.position.y = 0; let v0 = p.t; p.tick((t) => { const k = clamp((t - v0) / 0.7); if (k < 1) a.position.y = sin(k * PI) * 0.7; }); }); }
    const rex = p.dino("rex", { x: 0, z: 0.8 }).snap({ wag: 1 });
    const w = looseTooth(p, rex, 0.2), a = applesInHands(p, rex);
    let bite = 6;
    p.spot(rex.body, 0, 1.05, 0.8, 0.36, () => { if (p.t < bite - 1.4) bite = p.t + 1.4; });
    p.tick((t) => {
      const near = smooth(bite - 1.5, bite - 0.3, t) * (1 - smooth(bite + 0.35, bite + 0.9, t));
      a.up = near; rex.want.open = t < bite ? 1.5 * near : 0;
      if (t > bite && !a.done) { a.bite(); rex.teeth.L = 0; rex.now.open = 0; rex.want.chew = 1; w.base = 0; }
      if (a.done) { a.turn = PI * (1 - smooth(bite + 1.4, bite + 2.2, t)); if (t > bite + 2) rex.want.chew = 0; rex.want.wow = smooth(bite + 2.1, bite + 2.3, t); rex.want.open = 0.25 * smooth(bite + 2.1, bite + 2.4, t); }
    });
    return p.cam([1.2, 1.9, 8.4, 0, 1.25, 0], [0.4, 1.75, 5.4, 0, 1.3, 0.4], 6, 34);
  },

  // ------------------------------------------------------------------ 8
  gap() {
    const p = new Page("day").meadow({ seed: 17 });
    const rex = p.dino("rex", {}).snap({ open: 0.6, wow: 1 });
    rex.teeth.L = 0; rex.look = V(0, 1.55, 6);
    p.spot(rex.b.head, 0.066, 0.05, 0.8, 0.12, () => { sound.pop(); rex.set({ wow: 1 }); p.hearts(rex.b.head.localToWorld(V(0.07, -0.35, 0.9)), "?", 2); });
    p.at(2.2, () => rex.set({ talk: 0.7, open: 0.4 })).at(5, () => rex.set({ talk: 0, open: 0.6, wow: 0.2, worry: 0.7 })).at(8, () => rex.set({ worry: 0 }));
    p.tick((t) => { const k = t > 5 ? sin((t - 5) * 1.6) : 0; rex.look.set(k * 4, 1.5 - Math.abs(k) * 2, 6); });
    return closeUp(p);
  },

  // ------------------------------------------------------------------ 9
  search() {
    const p = new Page("day").meadow({ seed: 26, flowers: 40 });
    p.shadowBox(9);
    const rex = p.dino("rex", { x: 0.3, z: -0.3, turn: -0.5 }).snap({ down: 1, wag: 0.8, worry: 0.6 }); rex.teeth.L = 0;
    const tipi = p.dino("tipi", { x: -3.4, z: 0.4, turn: 0.9 }).snap({ down: 1 }), anki = p.dino("anki", { x: 3.6, z: 0.3, turn: -0.8 }).snap({ down: 0.8 });
    // under every bush and stone somebody or something is hiding, only not the tooth
    const hide = [["bush", -1.7, 1.5, 0.95, "mouse"], ["rock", 1.75, 1.9, 0.95, "shell"], ["bush", 5.3, 1.2, 1.1, "flowerBlue"], ["rock", -4.6, 2.0, 0.85, "egg"]];
    hide.forEach(([cover, x, z, s, inside], i) => {
      const c = p.prop(cover, x, 0, z, s, i);
      const it = inside === "mouse" ? p.dino("mouse", { x, z: z - 0.1, size: 0.95 }).snap({ wave: 1, wow: 0.5 }) : null;
      const o = it ? it.group : p.prop(inside, x, 0, z - 0.1, inside === "flowerBlue" ? 2.2 : 0.9);
      let t0 = i === 0 ? 5.5 : -99;
      p.tick((t) => {
        const u = t - t0, k = smooth(0, 0.35, u) * (1 - smooth(2.2, 2.7, u));
        c.rotation.z = u > 0 && u < 0.6 ? sin(u * 30) * 0.07 : sin(t * 2.3 + i * 2) ** 12 * 0.04;
        if (cover === "rock") c.position.y = 0.85 * k;
        o.position.y = inside === "mouse" ? lerp(-0.6, 0.85 * s, k) : cover === "rock" ? 0 : lerp(-0.6, 0.75, k);
        o.visible = k > 0.02;
      });
      p.tap(c, () => { if (p.t - t0 > 2.7) { t0 = p.t; inside === "mouse" ? sound.squeak() : sound.hop(); p.hearts(V(x, 1.2, z), "?", 1); } });
    });
    // ... and right in front lies the apple, with something white in it
    const apple = p.prop("appleBite", 0.15, 0, 2.7, 0.8, 0.55), t = p.prop("tooth", 0, 0.2, 0.24, 0.6); t.rotation.set(0.5, 0, 0.35); apple.add(t);
    const g = p.puff(0.3, 0.32, 3.0, 0.5, "#ffffff", 0, true);
    p.tick((t) => { g.material.opacity = max(0, sin(t * 1.4)) ** 8; });
    p.tap(apple, () => { sound.chime(); p.hearts(V(0.15, 0.6, 2.8), "!", 2); cheerAll(p); p.at(p.t + 2, () => cheerAll(p, 0)); });
    p.at(4.5, () => rex.set({ down: 0 })).at(6.5, () => rex.set({ down: 1 }));
    p.tick((t) => { rex.group.rotation.y = lerp(-0.6, 0.6, smooth(3.8, 5, t)); tipi.group.position.x = -3.4 + sin(t * 0.5) * 0.4; });
    return p.cam([-1.6, 2.4, 10.4, 0.2, 1.05, 0.4], [0.9, 2.3, 8.8, 0.3, 1.0, 0.6], 9, 36);
  },

  // ------------------------------------------------------------------ 10
  found() {
    const p = new Page("day").meadow({ seed: 26 });
    const apple = p.prop("appleBite", 0.95, 0, 1.9, 1.55, -0.05), tooth = p.prop("tooth", 0, 0.2, 0.24, 0.6);
    tooth.rotation.set(0.5, 0, 0.35); apple.add(tooth);
    shine(p, tooth, 0.05, 1.3);
    const rex = p.dino("rex", { x: -0.75, z: 0.3, turn: 0.4 }).snap({ down: 0.7, wow: 1, open: 0.4 }); rex.teeth.L = 0;
    const others = [p.dino("tipi", { x: -3.1, z: 0.2, turn: 0.9 }), p.dino("anki", { x: 3.4, z: 0.6, turn: -0.95 }), p.dino("stella", { x: 3.1, z: -2.3, turn: -0.5 })];
    p.dinos.forEach((d) => (d.look = apple));
    let jump = 5;
    p.tick((t) => { // out of the apple and into the air
      const u = t - jump, k = smooth(0, 0.6, u);
      tooth.position.set(0, lerp(0.2, 0.86 + sin(t * 2) * 0.03, k), lerp(0.24, 0.12, k)); tooth.rotation.set(0.5 * (1 - k), sin(max(0, u) * 1.5) * 0.7, 0.35 * (1 - k)); tooth.scale.setScalar(lerp(0.6, 0.85, k));
    });
    p.tap(apple, () => { if (p.t < jump) jump = p.t; else { sound.chime(); p.confetti(V(0.95, 1.6, 1.9), 20, 3); } });
    p.at(5.2, () => { rex.set({ down: 0.2, wow: 0, cheer: 1 }); others.forEach((d) => { d.set({ cheer: 1, open: 0.4 }); d.hop(0.5); }); p.confetti(V(0.95, 1.6, 1.9), 40, 4); }).at(8.6, () => { cheerAll(p, 0); p.dinos.forEach((d) => d.set({ open: 0.3, dance: 0.4 })); });
    return p.cam([0.7, 1.5, 6.2, 0.4, 0.85, 1.0], [0.2, 1.9, 8.6, 0.2, 1.25, 0.6], 6, 35);
  },

  // ------------------------------------------------------------------ 11
  evening() {
    const p = new Page("caveNight");
    cave(p, true);
    p.prop("nest", -0.6, 0, 0, 1.3);
    const rex = p.dino("rex", { x: -0.55, y: 0.2, z: 0.1, turn: 0.35 }).snap({ wag: 0.6 }); rex.teeth.L = 0;
    lamp(p, 1.8, 2.2, 3.2, 9);
    const tooth = p.prop("tooth", 0, 0, 0, 0.75), a = V(0, 0, 0), b = V(1.4, 0.02, 0.95), l = V(0, 0, 0);
    shine(p, tooth, 0.12, 1.1);
    p.tick((t) => {
      rex.b.handL.getWorldPosition(a); rex.b.handR.getWorldPosition(l); a.add(l).multiplyScalar(0.5).add(V(0.06, -0.3, 0.24));
      const k = smooth(5.6, 7, t);
      tooth.position.lerpVectors(a, b, k); tooth.position.y += sin(k * PI) * 0.35; tooth.rotation.set(0, sin(t) * 0.4, 0.5 * k);
      rex.want.down = 0.5 * smooth(5.4, 6.2, t);
      rex.look = tooth;
    });
    rex.extra = (R, d) => { const k = 1 - 0.5 * smooth(6, 7, d.t); R("armL", -0.35 * k, 0, -0.2 * k); R("armR", -0.35 * k, 0, 0.2 * k); };
    p.at(1.4, () => rex.set({ talk: 0.7 })).at(5.4, () => rex.set({ talk: 0 })).at(9.5, () => rex.set({ sing: 0 }));
    p.tap(tooth, () => { sound.chime(); p.hearts(tooth.position, "⭐", 3); });
    // two ears are listening behind the rock already
    const mouse = p.dino("mouse", { x: 3.05, z: -0.7, turn: -0.6, size: 0.95 }); mouse.look = tooth;
    p.prop("rock", 3.1, -0.1, -0.1, 0.95, 2);
    p.tick((t) => { mouse.group.position.y = lerp(-0.35, 0.28, smooth(0.1, 0.7, sin(t * 0.7 - 0.8))); });
    return p.cam([1.2, 2.3, 8.6, 0.5, 1.2, 0], [0.5, 2.0, 6.2, 0.35, 1.2, 0.3], 7, 35);
  },

  // ------------------------------------------------------------------ 12
  mouse() {
    const p = new Page("caveNight");
    cave(p, true);
    p.prop("nest", -1.1, 0, -0.1, 1.35);
    const rex = p.dino("rex", { x: -1.2, y: 0.32, z: -0.15, turn: 0.55 }).snap({ sleep: 1 }); rex.teeth.L = 0;
    lamp(p, 1.6, 1.9, 3, 5);
    const X = 0.62, Z = 1.55; // where the tooth lies
    const tooth = p.prop("tooth", X, 0.02, Z, 0.75, 0.3), shell = p.prop("shell", 0, 0, 0, 0.62);
    const glow = shine(p, shell, 0.12, 1.3, "#ffd0ea"); shine(p, tooth, 0.1, 0.9);
    const m = p.dino("mouse", { x: 4.6, z: 1.7, size: 1.12 }).snap({ wag: 1 });
    let freeze = -9;
    // in with the shell, out with the tooth. `s` is the mouse's own time: a tap makes it stop and stare
    let s = 0;
    const c = V(0, 0, 0);
    p.tick((t, dt) => {
      const still = t - freeze < 1.3;
      if (!still) s += dt;
      const inn = clamp((s - 0.8) / 2.6), out = clamp((s - 9.4) / 2.6);
      const x = out > 0 ? lerp(X + 0.62, 5.2, out) : lerp(4.8, X + 0.62, inn);
      m.group.position.set(x, 0, Z + 0.1 + sin(x * 3) * 0.06);
      const run = !still && ((inn > 0 && inn < 1) || (out > 0 && out < 1));
      m.want.walk = run ? 1 : 0; m.pace = 1.9;
      const face = -PI / 2 + smooth(3.4, 3.8, s) * (PI / 2 - 0.35) - smooth(5.2, 5.6, s) * (PI / 2 - 0.45) + smooth(7.8, 8.2, s) * (PI / 2 - 0.3) + smooth(9, 9.4, s) * (PI / 2 + 0.2);
      m.group.rotation.y = still ? 0.1 : out > 0 ? PI / 2 : face;
      m.want.wow = still || (s > 3.6 && s < 5) ? 1 : 0;
      // what it carries: shell over its head on the way in, the tooth on the way out
      const drop = smooth(5.6, 6.2, s), take = smooth(6.8, 7.4, s);
      m.group.localToWorld(c.set(0, 0.86, 0.04));
      shell.position.set(lerp(c.x, X - 0.15, drop), lerp(c.y, 0.03, drop) + sin(drop * PI) * 0.25, lerp(c.z, Z + 0.42, drop)); shell.rotation.y = lerp(m.group.rotation.y, 0.35, drop);
      tooth.position.set(lerp(X, c.x, take), lerp(0.02, c.y, take) + sin(take * PI) * 0.3, lerp(Z, c.z, take)); tooth.rotation.y = 0.3;
      tooth.visible = m.group.visible = out < 1;
      glow.material.opacity *= 0.4 + 0.6 * drop;
    });
    m.extra = (R, d, t) => { const up = max(1 - smooth(5.6, 6.2, s), smooth(6.8, 7.4, s)); R("armL", -2.5 * up, 0, 0.3 * up); R("armR", -2.5 * up, 0, -0.3 * up); };
    p.taps.length = 0; // the sleeping Rex must not be woken: he only smiles
    p.tap(rex.group, () => p.hearts(rex.headPos(), "z", 1));
    p.tap(m.group, () => { freeze = p.t; sound.squeak(); p.hearts(m.headPos(), "!", 1); });
    p.tap(shell, () => { sound.chime(); p.hearts(shell.position, "⭐", 2); });
    p.tick((t) => { if (floor(t * 0.6) !== p.k) { p.k = floor(t * 0.6); p.hearts(rex.headPos().add(V(0.2, 0.1, 0)), "z", 1); } });
    return p.cam([1.0, 1.9, 7.4, 0.7, 0.95, 0], [0.5, 1.45, 5.6, 0.45, 0.8, 0.6], 6, 35);
  },

  // ------------------------------------------------------------------ 13
  shell() {
    const p = new Page("cave");
    cave(p);
    p.prop("nest", -1.5, 0, -0.4, 1.3);
    const rex = p.dino("rex", { x: 0.0, z: 0.5, turn: 0.15 }).snap({ wow: 1, open: 0.4, wag: 1, down: 0.6 }); rex.teeth.L = 0;
    const shell = p.prop("shell", 0.55, 0, 1.75, 0.95, 0.3), a = V(0, 0, 0), l = V(0, 0, 0);
    shine(p, shell, 0.25, 1.9, "#ffd9ee", 0.4);
    let turn = -9;
    p.tick((t) => {
      const k = smooth(3.2, 4.4, t), u = clamp((t - turn) / 0.9);
      rex.b.handL.getWorldPosition(a); rex.b.handR.getWorldPosition(l); a.add(l).multiplyScalar(0.5).add(V(0.06, -0.24, 0.24));
      shell.position.set(lerp(0.55, a.x, k), lerp(0, a.y, k), lerp(1.75, a.z, k)); shell.rotation.y = 0.3 + sin(t * 0.9) * 0.35 + smooth(0, 1, u) * PI * 2;
      shell.scale.setScalar(lerp(0.95, 0.8, k));
      rex.want.down = 0.6 * (1 - smooth(4, 5, t));
      rex.look = t < 5 ? shell : null;
    });
    rex.extra = (R, d) => { const k = smooth(2.8, 4.2, d.t); R("armL", -0.4 * k, 0, -0.12 * k); R("armR", -0.4 * k, 0, 0.12 * k); };
    p.tap(shell, () => { turn = p.t; sound.chime(); p.hearts(shell.position, "⭐", 3); });
    p.at(5, () => { rex.set({ wow: 0, talk: 0.7 }); p.hearts(rex.headPos(), "❤️", 4); rex.hop(0.6); }).at(8.5, () => rex.set({ talk: 0, open: 0.3 }));
    // the mouse looks in at the edge of the page
    const m = p.dino("mouse", { x: 3.6, z: 0.9, turn: -0.9, size: 1.05 }); m.look = rex.b.head;
    p.tick((t) => { m.group.position.x = lerp(4.6, 2.15, smooth(6.6, 7.6, t)); m.want.walk = t > 6.6 && t < 7.6 ? 1 : 0; m.want.wave = t > 8 ? 1 : 0; });
    return p.cam([0.9, 1.7, 7.2, 0.3, 0.95, 0], [0.4, 1.8, 5.9, 0.35, 1.2, 0.3], 6, 35);
  },

  // ------------------------------------------------------------------ 14
  wait() {
    const p = new Page("day").meadow({ seed: 11, flowers: 40 });
    p.shadowBox(7);
    // a pond that really mirrors
    const geo = new THREE.CircleGeometry(1, 48), mir = new Reflector(geo, { textureWidth: 768, textureHeight: 512, color: 0xb9dcec, clipBias: 0.002 });
    mir.rotation.x = -PI / 2; mir.scale.set(2.5, 1.15, 1); mir.position.set(0.35, 0.03, 2.3); p.add(mir);
    p.trash.push(geo, { dispose: () => mir.dispose() });
    const rim = [];
    for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; if (sin(a) > 0.55 && i % 2) continue; rim.push([0.35 + cos(a) * 2.62, sin(a) * 1.25 + 2.3, i]); }
    rim.forEach(([x, z, i]) => p.prop("rock", x, -0.06, z, 0.24 + (i % 3) * 0.05, i));
    const rex = p.dino("rex", { x: 0, z: 0.35 }).snap({ wag: 0.5, open: 0.5 }); rex.teeth.L = 0;
    rex.look = V(0.3, 0.2, 4);
    // three days and three nights go by
    const DAY = 4.2, L = p.L, sun = p.puff(0, 0, -34, 6, "#fff2a8", 1), moon = p.puff(0, 0, -34, 4.4, "#eef0ff", 1), stars = p.stars(120);
    const day = new THREE.Color(L.sun), night = new THREE.Color("#8f9cff"), hd = p.hemi.color.clone(), hn = new THREE.Color("#7f86e0"), fd = p.scene.fog.color.clone(), fn = new THREE.Color("#2d3170");
    p.tick((t) => {
      const c = Math.min(t / DAY, 3.35), a = (c % 1) * PI * 2, dark = smooth(0.42, 0.56, c % 1) * (1 - smooth(0.86, 1, c % 1));
      sun.position.set(-cos(a * 0.95 + 0.25) * 17, 4 + sin(a * 0.95 + 0.25) * 13, -44); moon.position.set(-cos(a * 0.95 + 0.25 + PI) * 17, 4 + sin(a * 0.95 + 0.25 + PI) * 12, -44);
      p.sun.color.copy(day).lerp(night, dark); p.sun.intensity = lerp(L.sunK, 0.75, dark);
      p.hemi.color.copy(hd).lerp(hn, dark); p.hemi.intensity = lerp(1.25, 0.6, dark);
      p.scene.fog.color.copy(fd).lerp(fn, dark); p.scene.backgroundIntensity = lerp(1, 0.16, dark); p.scene.environmentIntensity = lerp(L.env, 0.1, dark);
      stars.visible = dark > 0.3;
      p.clouds.forEach((k) => (k.visible = dark < 0.6));
      const u = c % 1;
      rex.want.down = 0.9 * smooth(0.04, 0.12, u) * (1 - smooth(0.36, 0.44, u)); rex.want.sleep = dark > 0.4 ? 0.36 : 0; rex.want.open = dark > 0.4 ? 0 : 0.5; rex.want.worry = u > 0.24 && u < 0.45 ? 0.7 : 0;
      const n = floor(c) + 1;
      if (n !== p.k && u > 0.1) { p.k = n; if (n < 4) p.hearts(rex.headPos().add(V(1.1, -0.9, 0)), String(n), 1); }
    });
    const tipi = p.dino("tipi", { x: -3.3, z: -0.9, turn: 0.7 }); tipi.look = rex.group;
    p.tap(mir, () => { sound.pop(); p.hearts(V(0.4, 0.2, 2.6), "💧", 3); });
    p.lift = 0.2; // the mirror must not be under the words
    return p.cam([0.8, 2.6, 9.4, 0.2, 1.1, 0.6], [0.2, 2.5, 8.3, 0.15, 1.05, 0.8], 6, 36);
  },

  // ------------------------------------------------------------------ 15
  grow() {
    const p = new Page("morning").meadow({ seed: 8 });
    const rex = p.dino("rex", {}).snap({ open: 0.62, wag: 1 });
    rex.teeth.L = 0; rex.look = V(0, 1.55, 6);
    const glow = p.puff(0, 0, 0, 0.7, "#fff6c0", 0, true), at = V(0, 0, 0);
    let want = 0, step = 0;
    const grow = () => { // four steps; the reader's tap is one step
      if (step >= 4) { sound.chime(); p.confetti(rex.b.toothL.getWorldPosition(V(0, 0, 0)), 14, 2); return; }
      step++; want = [0, 0.28, 0.52, 0.78, 1.04][step]; p.lastGrow = p.t; sound.chime(); p.hearts(rex.b.toothL.getWorldPosition(V(0, 0, 0)).add(V(0.1, -0.45, 0.1)), "⭐", 1);
      rex.set({ wow: 1 }); p.at(p.t + 0.9, () => rex.set({ wow: step >= 4 ? 0.3 : 0 }));
      if (step === 4) { p.at(p.t + 0.7, () => { rex.set({ cheer: 0.5 }); p.confetti(V(0, 2.4, 0.6), 40, 3.5); }); p.at(p.t + 3, () => rex.set({ cheer: 0 })); }
    };
    p.tick((t, dt) => {
      const T = rex.teeth; T.L += (want - T.L) * Math.min(1, dt * 4);
      if (step < 4 && t > (step ? p.lastGrow + 2.2 : 2)) { const s = sound.chime; sound.chime = () => {}; grow(); sound.chime = s; } // by itself it grows silently
      rex.b.toothL.getWorldPosition(at); glow.position.copy(at); glow.position.z += 0.12; glow.material.opacity = 0.55 * max(0, 1 - (t - (p.lastGrow ?? -9)) * 0.9);
    });
    p.spot(rex.b.head, 0.066, 0.05, 0.8, 0.14, grow);
    return closeUp(p);
  },

  // ------------------------------------------------------------------ 16
  bite() {
    const p = new Page("gold").meadow({ seed: 17 });
    const rex = p.dino("rex", { x: 0, z: 0.8 }).snap({ wag: 1 }), a = applesInHands(p, rex);
    const fr = [p.dino("tipi", { x: -2.5, z: 0.2, turn: 0.6 }), p.dino("anki", { x: 2.6, z: 0.4, turn: -0.7 }), p.dino("stella", { x: 3.6, z: -1.8, turn: -0.5 }), p.dino("bruuno", { x: -4.6, z: -5.2, turn: 0.6 }).snap({ down: 0.7 })];
    fr.forEach((d) => (d.look = rex.b.head));
    let bite = 4.4;
    p.spot(rex.body, 0, 1.05, 0.8, 0.36, () => { if (p.t < bite - 1.4) bite = p.t + 1.4; else sound.munch(); });
    p.tick((t) => {
      const near = smooth(bite - 1.5, bite - 0.3, t) * (1 - smooth(bite + 0.35, bite + 0.9, t));
      a.up = near; if (t < bite) rex.want.open = 1.5 * near;
      if (t > bite && !a.done) { a.bite(); rex.set({ open: 0, chew: 1 }); rex.now.open = 0; p.at(t + 2, () => { rex.set({ chew: 0, open: 0.55 }); rex.hop(0.6); fr.forEach((d) => d.set({ cheer: 1 })); p.confetti(V(-1.5, 2, 1), 40, 4.5); p.confetti(V(1.5, 2, 1), 40, 4.5); p.hearts(rex.headPos(), "❤️", 4); }); p.at(t + 5, () => { cheerAll(p, 0); fr.forEach((d) => d.set({ dance: 0.6 })); }); }
      if (a.done) a.turn = PI * (1 - smooth(bite + 1.2, bite + 2, t));
    });
    return p.cam([-1.0, 2.0, 7.6, 0, 1.3, 0], [0.3, 1.9, 7.0, 0, 1.4, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 17
  another() {
    const p = new Page("caveNight");
    cave(p, true);
    p.prop("nest", -2.35, 0, -0.5, 1.15);
    lamp(p, 1.6, 2.2, 3.4, 10);
    p.prop("rock", 1.85, -0.12, 0.7, 1.15, 1); p.prop("cup", 1.62, 0.62, 0.72, 1.0, -0.5); const sh = p.prop("shell", 2.08, 0.62, 0.8, 0.6, 0.2);
    p.tap(sh, () => { sound.chime(); p.hearts(V(2.1, 1, 0.9), "⭐", 2); });
    const rex = p.dino("rex", { x: 0.15, z: 0.9, turn: 0.1 }).snap({ wag: 1 });
    const b = brushing(p, rex);
    p.tick((t, dt) => { p.kick = max(0, (p.kick ?? 0) - dt); b.on = 1 - smooth(5, 5.6, t); rex.wobble.R = 0.6 * smooth(5.6, 5.9, t) + p.kick; });
    p.spot(rex.b.toothR, 0, -0.04, 0.03, 0.13, () => { p.kick = 1; sound.tick(); });
    p.at(5.8, () => rex.set({ wow: 1 })).at(7.6, () => { rex.set({ wow: 0, cheer: 0.8 }); rex.hop(0.6); p.hearts(rex.headPos(), "❤️", 5); }).at(10, () => rex.set({ cheer: 0 }));
    p.tick((t) => { if (t > 5.8) rex.want.open = 0.5; });
    const m = p.dino("mouse", { x: 2.95, z: 1.7, turn: -0.7, size: 0.95 }); m.look = rex.b.head;
    p.tick((t) => { m.group.position.x = lerp(4.8, 2.6, smooth(6.6, 7.8, t)); m.want.walk = t > 6.6 && t < 7.8 ? 1 : 0; m.want.wave = t > 8.2 ? 1 : 0; });
    return p.cam([-0.6, 2.0, 7.0, 0.1, 1.15, 0], [0.6, 1.95, 6.3, 0.55, 1.35, 0.4], 6, 34);
  },

  // ------------------------------------------------------------------ 18
  end() {
    const p = new Page("dusk").meadow({ seed: 6, flowers: 45 });
    p.stars(220); p.shadowBox(9);
    p.puff(13, 15, -42, 7, "#fff4cc", 1); p.puff(13, 15, -43, 15, "#b4a8ff", 0.4, true);
    p.dino("rex", { z: 1.0 }).snap({ wave: 1, wag: 1, open: 0.4 });
    p.dino("mouse", { x: 1.15, z: 1.9, turn: -0.15, size: 0.95 }).snap({ wave: 1, wag: 1 });
    p.dino("tipi", { x: -2.1, z: 0.5, turn: 0.35 }).snap({ wave: 1 }); p.dino("anki", { x: -4.4, z: 0.6, turn: 0.55 }).snap({ wave: 1 });
    p.dino("stella", { x: 2.6, z: 0.2, turn: -0.4 }).snap({ wave: 1 }); p.dino("pteri", { x: 4.4, z: 1.0, turn: -0.5, size: 1.1 }).snap({ wave: 1 });
    p.dino("bruuno", { x: 5.6, z: -4, turn: -0.5 });
    const r = rand(12);
    for (let i = 0; i < 12; i++) { // little teeth and stars drift up into the sky
      const s = p.prop(i % 3 ? "star" : "tooth", 0, 0, 0, 0.5), x = -9 + r() * 18, z = -4 - r() * 5, o = r() * 9, v = 0.35 + r() * 0.3, size = i % 3 ? 0.5 + (i % 2) * 0.3 : 1.3;
      p.tick((t) => { const y = (t * v + o) % 9; s.position.set(x + sin(t * 0.6 + i) * 0.4, y, z); s.rotation.y = t * 0.8 + i; s.scale.setScalar(max(0.001, size * smooth(0, 1, y) * smooth(9, 7.5, y))); });
      p.tap(s, () => { sound.chime(); p.confetti(s.position, 14, 2); });
    }
    p.lift = -0.1;
    return p.cam([0, 1.9, 10.8, 0, 1.9, 0], [0, 2.2, 12.4, 0, 2.1, 0], 9, 35);
  },
};
