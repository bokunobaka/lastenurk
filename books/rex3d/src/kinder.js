// Rex läheb lasteaeda: the first day at kindergarten. Rex and his mum, teacher Maie (spino), Vips (raptor), Tilda (turtle), Luulu and
// Nupsu (pachy), who hides in a box all morning: the box is somewhere in nearly every picture before she comes out.
import * as THREE from "three";
import { Page, LIGHT, rand } from "./stage.js";
import { smooth, lerp, clamp } from "./dino.js";
import { many } from "./models.js";
import { sound } from "./sound.js";
import { V, walk, cheerAll, cave, shine, between, home, snore, stick } from "./common.js";

const { sin, cos, PI, max, min, abs, floor, atan2, hypot } = Math;
Object.assign(LIGHT, {
  playroom: { sky: ["#7cc6f7", "#bfe6ff", "#eefaff"], fog: "#dff3ff", ground: ["#8ad15f", "#6dbd52"], sun: "#fff0d2", sunK: 2.1, dir: [-4, 8, 8], hemi: ["#fffaf0", "#e0bd92", 1.45], env: 0.34 },
  naproom: { sky: ["#8fb6e8", "#c3d9f5", "#e4eefc"], fog: "#cfdcf2", ground: ["#8ad15f", "#6dbd52"], sun: "#cfd8ff", sunK: 1.35, dir: [-4, 8, 8], hemi: ["#d3dcff", "#a08fae", 1.2], env: 0.26 },
});

/** one more thing the page does with a dinosaur's pose, after what is there already */
const pose = (d, f) => { const old = d.extra; d.extra = (R, dd, t) => { old?.(R, dd, t); f(R, dd, t); }; return d; };
/** taps on these dinosaurs do this instead of a jump */
const retap = (p, list, f) => { p.taps = p.taps.filter(([o]) => !list.some((d) => d.group === o)); list.forEach((d, i) => p.tap(d.group, () => f(d, i))); };
const jumpUp = (u) => sin(clamp(u) * PI);

// ------------------------------------------------------------------ who is there
const SIZE = { raptor: 0.88, turtle: 0.95, luulu: 0.76, pachy: 0.74, spino: 1.32, mama: 1 };
const kid = (p, name, opts = {}) => p.dino(name, { size: SIZE[name], ...opts });
const mum = (p, opts = {}) => { const m = kid(p, "mama", opts); retap(p, [m], () => { m.hop(0.35); sound.roar(0.7); p.hearts(m.headPos().add(V(0, 0.5, 0)), "❤️", 3); }); return m; };
function maie(p, opts = {}) {
  const d = kid(p, "spino", opts), g = p.prop("glasses");
  d.b.head.add(g); // made in the measures of her head
  retap(p, [d], () => { d.set({ wave: 1 }); p.at(p.t + 1.5, () => d.set({ wave: 0 })); sound.chime(); p.hearts(d.headPos().add(V(0, 0.5, 0)), "❤️", 2); });
  return d;
}
/** sitting on the floor with the legs in front */
const sit = (d, k = 1) => pose(d, (R, dd) => { dd.body.position.y -= 0.36 * k; R("legL", -1.32 * k); R("legR", -1.32 * k); R("tail1", 0.36 * k); R("spine", 0.04 * k); });
/** tears that roll down from somewhere: st.on = 0..1 */
export function tears(p, at, every = 1.1, size = 0.13) {
  const st = { on: 1, next: 0.6 };
  p.tick((t) => { if (t > st.next) { st.next = t + every; if (st.on > 0.5) { const m = p.puff(...at().toArray(), size, "#59b8ff", 0.95); m.material.depthTest = false; p.bits.push({ m, v: V((Math.random() - 0.5) * 0.3, 0.15, 0.25), spin: [0, 0], life: 1.1, air: 0.4 }); } } });
  return st;
}
export const eyeOf = (d, side = 1) => () => d.b[side > 0 ? "eyeL" : "eyeR"].localToWorld(V(side * 0.06, -0.14, 0.17));
/** the backpack on Rex's back */
function wearBag(p, d, s = 0.82) { const o = p.prop("backpack", 0, 0, 0, s); d.b.spine.add(o); o.position.set(0, -0.32, -0.56); o.rotation.set(0.12, PI, 0); return o; }
/** something held in both arms */
function hold(p, d, o, { up = -0.16, front = 0.2, k = () => 1 } = {}) {
  const v = V(0, 0, 0);
  pose(d, (R, dd, t) => { const q = k(t); R("armL", -0.4 * q, 0, -0.32 * q); R("armR", -0.4 * q, 0, 0.32 * q); });
  p.tick((t) => { if (k(t) > 0.99) { between(d, v, up, front); o.position.copy(v); o.rotation.y = d.group.rotation.y; } });
  return o;
}

// ------------------------------------------------------------------ the box with a tail
const BOX = 1.12;
function boxKid(p, x, z, turn = 0, { sad = false } = {}) {
  const g = p.add(new THREE.Group()), box = p.prop("cardbox", 0, 0, 0, BOX);
  g.position.set(x, 0, z); g.rotation.y = turn; g.add(box);
  const d = kid(p, "pachy", {}); g.add(d.group); d.group.position.set(0, -0.15, -0.12);
  p.taps.pop();
  d.snap({ wag: 0.9, wow: 0.3, worry: sad ? 1 : 0.2, sad: sad ? 0.7 : 0 });
  const st = { g, box, d, hit: -9, creep: 0, tilt: 0, up: 0, out: 1 };
  pose(d, (R, dd) => { for (const n of ["tail1", "tail2"]) dd.b[n].scale.setScalar(lerp(1.25, 1.42, st.out)); R("tail1", 0.1, -1.3 * st.out); R("tail2", 0.25 * st.out, -0.3 * st.out); }); // out: the tail sticks out at the side
  st.shake = () => { st.hit = p.t; };
  p.tick((t) => {
    const u = t - st.hit, q = u < 0.9 ? sin(u * 26) * 0.07 * (1 - u / 0.9) : 0;
    box.position.y = st.up + st.creep * (0.1 + 0.05 * sin(t * 13)) + (u < 0.9 ? abs(sin(u * 9)) * 0.14 * (1 - u / 0.9) : 0);
    box.rotation.set(-st.tilt, 0, q + st.creep * sin(t * 13) * 0.05);
  });
  p.tap(box, () => { st.shake(); (st.touch ?? (() => { sound.squeak(); d.set({ wow: 1 }); p.at(p.t + 1, () => d.set({ wow: 0.3 })); p.hearts(st.top(), "?", 1); }))(); });
  st.top = () => g.localToWorld(V(0, 1.75, 0.3));
  /** the box walks to another place */
  st.go = (x1, z1, t0, t1) => { const a = g.position.clone(); p.tick((t) => { const k = clamp((t - t0) / (t1 - t0)); if (t < t0 || t > t1 + 0.3) return; st.creep = k < 1 ? 1 : 0; d.want.walk = k < 1 ? 1 : 0; g.position.x = lerp(a.x, x1, k); g.position.z = lerp(a.z, z1, k); }); };
  return st;
}

// ------------------------------------------------------------------ the rooms
const CARDS = ["cardSong", "cardSand", "cardFood", "cardNap", "cardMum"];
/** the pictures of the day on the wall; star = the one we are at (the star moves on through the book) */
function board(p, { x = 0.95, y = 4.0, z = -3.86, s = 0.84, star = -1 } = {}) {
  const g = p.add(new THREE.Group()); g.position.set(x, y, z); g.scale.setScalar(s);
  const frame = p.prop("dayBoard"); g.add(frame);
  const st = { g, star: null, cards: CARDS.map((n, i) => { const o = p.prop(n, (i - 2) * 0.99, 0, 0.08); g.add(o); return { o, hit: -9 }; }) };
  if (star >= 0) { st.star = p.prop("star", 0, 0, 0.24, 0.42); g.add(st.star); st.at = star; }
  p.tick((t, dt) => {
    st.cards.forEach((c) => { const u = t - c.hit, k = u < 0.7 ? sin((u / 0.7) * PI) : 0; c.o.position.z = 0.08 + k * 0.5; c.o.scale.setScalar(1 + k * 0.28 + (c.big ?? 0)); c.o.rotation.z = k * sin(u * 14) * 0.1; });
    if (st.star) { const X = (st.at - 2) * 0.99 + 0.33; st.star.position.x += (X - st.star.position.x) * (t < 0.1 ? 1 : min(1, dt * 2.5)); st.star.position.y = 0.48 + sin(t * 2) * 0.02; st.star.rotation.z = sin(t * 1.6) * 0.15; }
  });
  st.pop = (i) => { st.cards[i].hit = p.t; };
  st.sounds = [() => sound.chime(), () => sound.whizz(), () => sound.munch(), () => sound.snore(), () => sound.roar(0.8)];
  st.cards.forEach((c, i) => p.tap(c.o, () => { st.pop(i); st.sounds[i](); p.hearts(c.o.getWorldPosition(V(0, 0, 0)).add(V(0, 0.1, 0.5)), ["♪", "★", "★", "z", "❤️"][i], 3); }));
  return st;
}
/** the playroom; outside the windows there is a green yard */
function playroom(light = "playroom", { star = -1, wall = "board", rug = true } = {}) {
  const p = new Page(light), room = p.prop("kinderRoom");
  room.traverse((o) => { o.castShadow = false; });
  p.shadowBox(7, 0, 0);
  const geo = new THREE.CircleGeometry(40, 40).rotateX(-PI / 2), mat = new THREE.MeshStandardMaterial({ color: "#7cc85a", roughness: 0.95 });
  p.trash.push(geo, mat); p.add(new THREE.Mesh(geo, mat)).position.set(0, -0.2, -44.6);
  p.add(many("tree", [[-12, -0.2, -17, 1.7, 1], [-7.5, -0.2, -21, 2, 2], [-3, -0.2, -24, 1.9, 3], [9, -0.2, -20, 1.9, 4], [13, -0.2, -17, 1.7, 5]], { shadow: false }));
  p.add(many("bush", [[-9, -0.2, -13, 1.3, 1], [-2, -0.2, -15, 1.2, 2], [6.4, -0.2, -13, 1.4, 3], [10.2, -0.2, -12, 1.2, 1]], { shadow: false }));
  if (rug) p.prop("rug", 0, 0, 0.9, 1.05);
  p.room = room;
  if (wall === "board") p.board = board(p, { star });
  return p;
}
/** a green yard with a crayon fence and the house */
function yard(light, opts, { x = 1.4, z = -4.6, s = 1, fence = true } = {}) {
  const p = new Page(light).meadow({ clear: 10, volcano: null, ...opts });
  p.shadowBox(10);
  p.house = p.prop("kinderHouse", x, -0.03, z, s);
  p.tap(p.house, () => { sound.chime(); p.confetti(V(x, 5.6 * s, z + 1), 24, 3); });
  if (fence) p.add(many("crayonFence", [-10.6, -8.6, -6.6, -4.6, 6.2, 8.2, 10.2, 12.2].map((dx) => [x + dx * s, 0, z + 1.2 + abs(dx) * 0.05, 1.05])));
  return p;
}

/** what Mum and Rex always do: nose to nose, tail to tail, and a roar. Mum on the left (flip: on the right). Starts at t0; st.again() = once more */
const RITE = { nose: [0.2, 2.2], turn: [2.4, 3.3], tails: [3.3, 5.0], back: [5.0, 5.8], roar: [6.0, 7.3] };
function ritual(p, m, rex, t0, { x = 0, z = 0.6, big = false, flip = false } = {}) {
  const st = { t0, said: 0 }, f = flip ? -1 : 1;
  const k = (u, [a, b], s = 0.45) => smooth(a, a + s, u) * (1 - smooth(b - s * 0.3, b + s * 0.7, u));
  const go = (t) => t - st.t0;
  p.tick((t) => {
    const u = go(t);
    if (u < 0) return;
    const r = smooth(...RITE.turn, u) * (1 - smooth(...RITE.back, u)), n = k(u, RITE.nose), sw = k(u, RITE.tails), bump = sw * sin(u * 7.4);
    m.group.position.set(x + f * (lerp(-1.62, -1.28, n) - 0.55 * r), 0, z); rex.group.position.set(x + f * (lerp(1.2, 0.98, n) + 0.62 * r), 0, z + 0.12);
    const face = smooth(RITE.roar[0] - 0.4, RITE.roar[0] + 0.3, u) * 0.9; // they roar towards the reader
    m.group.rotation.y = f * (PI / 2 - r * PI - face); rex.group.rotation.y = -f * (PI / 2 - r * PI - face);
    st.lean = n; st.sway = bump; st.tail = sw;
    const loud = k(u, RITE.roar, 0.25);
    for (const d of [m, rex]) { d.want.open = loud * (big ? 1.5 : 0.55); d.want.wag = 0.4 + r; d.want.shut = n > 0.6 ? 1 : 0; if (big) d.want.cheer = loud > 0.5 ? 0.7 : 0; }
    const step = u > RITE.nose[0] + 0.5 && u < 2 ? 1 : u > RITE.tails[0] && u < 5 ? 2 : u > RITE.roar[0] ? 3 : 0;
    if (step > st.said) {
      st.said = step;
      if (step === 1) p.hearts(V(x - 0.05, 2.0, z + 0.5), "❤️", 3);
      if (step === 2) [0, 0.85].forEach((w) => p.at(t + 0.2 + w, () => p.confetti(V(x + 0.05, 0.7, z), 5, 1.4)));
      if (step === 3) { if (st.heard) sound.roar(big ? 1.4 : 0.6); if (big) { p.confetti(V(x, 2.6, z), 60, 4.6); p.hearts(V(x, 2.6, z + 0.6), "❤️", 7); } else p.hearts(V(x, 2.4, z + 0.6), "♪", 2); st.done?.(); }
    }
  });
  pose(m, (R) => { const n = st.lean ?? 0; R("spine", 0.6 * n); R("head", -0.12 * n); R("tail1", 0, 0.3 * (st.sway ?? 0)); R("tail2", 0, 0.2 * (st.sway ?? 0)); });
  pose(rex, (R) => { const n = st.lean ?? 0; R("head", -0.12 * n); R("tail1", 0.08 * (st.tail ?? 0), 0.3 * (st.sway ?? 0)); R("tail2", 0, 0.24 * (st.sway ?? 0)); });
  st.again = () => { if (go(p.t) > RITE.roar[1] + 0.6) { st.t0 = p.t; st.said = 0; st.heard = true; sound.chime(); } else p.hearts(rex.headPos().add(V(0, 0.4, 0)), "❤️", 2); };
  retap(p, [m, rex], st.again);
  return st;
}

/** a butterfly: g to place, flaps by itself */
function butterfly(p, col, s = 1) {
  const g = p.add(new THREE.Group()), wings = [1, -1].map((q) => { const w = p.prop(`bfly${col}`); w.scale.x = q; g.add(w); return w; });
  g.add(p.prop("bflyBody")); g.scale.setScalar(s);
  const w0 = Math.random() * 6; let k = 0;
  p.tick((t) => { k = sin(t * 13 + w0) * 0.75 + 0.35; wings[0].rotation.z = k; wings[1].rotation.z = -k; });
  return g;
}

/** toy blocks */
const COLS = ["blockRed", "blockYellow", "blockBlue", "blockGreen"], B = 0.42, BS = B / 0.5;
/** a small pile of blocks somebody is building */
const pile = (p, x, z, list) => list.map(([dx, y, dz, c, turn = 0]) => { const o = p.prop(COLS[c], x + dx, y * B, z + dz, BS, turn); let hit = -9; p.tick((t) => { o.position.y = y * B + jumpUp((t - hit) / 0.5) * 0.5; }); p.tap(o, () => { hit = p.t; sound.clack(); }); return o; });

export const kinder = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = yard("morning", { seed: 6 }, { x: 0.6, z: -4.4, s: 1.05 });
    maie(p, { x: 0.7, z: -1.2, size: 1.15 }).snap({ wave: 1, wag: 1 });
    mum(p, { x: -3.4, z: 0.2, turn: 0.45 }).snap({ wag: 0.8, open: 0.2 });
    const rex = p.dino("rex", { x: -1.05, z: 1.7, turn: 0.2, size: 1.1 }).snap({ wag: 1, open: 0.4 }); wearBag(p, rex);
    kid(p, "raptor", { x: 3.3, z: -0.5, turn: -0.4 }).snap({ wag: 1 }); kid(p, "turtle", { x: 2.1, z: 1.9, turn: -0.35 }).snap({ wag: 1 }); kid(p, "luulu", { x: 4.7, z: 0.5, turn: -0.5 }).snap({ wag: 1 });
    const b = boxKid(p, -5.2, -0.8, 0.6);
    for (const c of ["Pink", "Blue", "Yellow"]) { const f = butterfly(p, c, 1.1), w = c.length; p.tick((t) => { f.position.set(2.7 + sin(t * 0.5 + w * 2) * 1.3, 2.35 + sin(t * 1.1 + w * 2) * 0.3, 1.6 + cos(t * 0.6 + w) * 0.6); f.rotation.set(0.7, t * 0.5 + w, 0); }); p.tap(f, () => { sound.chime(); p.hearts(f.position, "❤️", 1); }); }
    let k = 0; p.tick((t) => { if (t > 2.4 + k * 4) { k++; b.shake(); if (k === 1) rex.hop(0.5); } });
    p.lift = -0.1;
    return p.cam([1.2, 2.3, 13.2, 0.4, 2.1, 0], [0.5, 2.1, 10.8, 0.4, 2.0, 0], 8, 35);
  },

  // ------------------------------------------------------------------ 1
  pack() {
    const p = new Page("cave"); cave(p);
    p.prop("nest", 3.6, 0, -1.9, 1.0);
    const m = mum(p, { x: -2.45, z: -0.7, turn: 0.6, size: 0.95 }).snap({ wag: 0.6 }), rex = p.dino("rex", { x: 0.15, z: 0.6, turn: 0.4 }).snap({ wag: 1, open: 0.3 });
    const S = 1.15, bx = 1.65, bz = 1.05, bag = p.prop("backpack", bx, 0, bz, S, -0.15), worn = wearBag(p, rex, 1.02), IN = 6.6, FALL = 8.6;
    let full = -9, st = { rock: -9 };
    [["slippers", -0.85, 0, 2.2, 1.7, 1.0], ["apple", 3.3, 0, 1.5, 1.2, 0.4], ["egg", 0.55, 0, 2.6, 1.1, 0.4]].forEach(([n, x, y, z, s, turn], i) => {
      const o = p.prop(n, x, y, z, s, turn), it = { t0: null };
      p.tick((t) => {
        if (it.t0 === null) { o.position.set(x, y, z); if (t > 1.6 + i * 1.5) it.t0 = t; return; }
        const k = clamp((t - it.t0) / 0.9); o.position.lerpVectors(V(x, y, z), V(bx, 0.62 * S, bz), k); o.position.y += sin(k * PI) * 1.3; o.rotation.z = sin(k * PI) * 0.9; o.scale.setScalar(s * (1 - 0.4 * k)); o.visible = k < 1;
        if (k >= 1 && !it.in) { it.in = true; full = t; p.confetti(V(bx, 1.2, bz + 0.2), 6, 1.5); }
      });
      p.tap(o, () => { if (it.t0 === null) { it.t0 = p.t; sound.hop(); } });
    });
    const down = (t) => { const u = t - FALL; return u < 0 ? 0 : clamp(u / 0.55) ** 2 * (1 - smooth(5.4, 6.4, u)); };
    p.tick((t) => {
      const u = t - full, q = u < 0.5 ? sin(u * 2 * PI) * 0.1 : 0, on = smooth(IN, IN + 0.7, t);
      bag.scale.set(S * (1 + q), S * (1 - q), S * (1 + q)); bag.visible = on < 1; worn.visible = on >= 1;
      if (on > 0 && on < 1) { const w = rex.b.spine.localToWorld(V(0, -0.32, -0.56)); bag.position.lerpVectors(V(bx, 0, bz), w, on); bag.position.y += sin(on * PI) * 0.7; bag.rotation.y = lerp(-0.15, rex.group.rotation.y + PI, on); }
      m.look = t > FALL ? rex.b.head : bag; rex.look = t < IN ? V(bx, 0.6, bz) : null;
      rex.want.wow = t > FALL && t < FALL + 3 ? 1 : 0;
    });
    // so heavy that he falls over backwards; the feet wave in the air until Mum helps
    pose(rex, (R, d, t) => { const k = down(t), w = sin(t * 7) * k, r = t - st.rock < 1 ? sin((t - st.rock) * 12) * 0.16 * k : 0; d.body.rotation.x -= 1.22 * k; d.body.position.y += 0.42 * k; d.body.position.z += 0.5 * k; d.body.rotation.z += r; R("legL", w * 0.5); R("legR", -w * 0.5); R("armL", -0.7 * k + w * 0.4); R("armR", -0.7 * k - w * 0.4); R("head", 0.35 * k); R("tail1", 0.75 * k); });
    pose(m, (R, d, t) => { const k = smooth(FALL + 4, FALL + 5, t) * (1 - smooth(FALL + 6.3, FALL + 7, t)); R("spine", 0.35 * k); R("armL", -0.9 * k); R("armR", -0.9 * k); });
    p.at(FALL + 0.5, () => { p.confetti(V(0.1, 0.3, 0.6), 14, 2.2); m.set({ wow: 0.7, open: 0.5 }); }).at(FALL + 3.2, () => { m.set({ wow: 0 }); rex.set({ cheer: 0.3, open: 0.8 }); }).at(FALL + 6.6, () => { rex.set({ cheer: 0, open: 0.4 }); m.set({ open: 0.1 }); p.hearts(rex.headPos(), "❤️", 4); });
    retap(p, [rex], () => { if (down(p.t) > 0.8) { st.rock = p.t; sound.squeak(); p.hearts(rex.headPos(), "!", 1); } else { rex.hop(0.6); sound.hop(); p.hearts(rex.headPos()); } });
    p.tap(bag, () => { full = p.t; sound.pop(); });
    return p.cam([1.2, 2.5, 9.2, 0.1, 1.35, 0], [0.4, 2.3, 7.8, 0.1, 1.3, 0.2], 6, 36);
  },

  // ------------------------------------------------------------------ 2
  tummy() {
    const p = new Page("morning").meadow({ seed: 11 });
    home(p, -4.6, -3.0, 1.2, null, 0.45);
    const rex = p.dino("rex", { x: -0.35, z: 1.2, turn: 0.1 }).snap({ wag: 0.8, open: 0.15 }), m = mum(p, { x: 1.95, z: 0.2, turn: -0.55 }).snap({ wag: 0.6 });
    wearBag(p, rex); m.look = rex.b.head;
    const belly = V(0, 0, 0), glow = p.puff(0, 0, 0, 1.6, "#ffd1ec", 0.35, true); let wild = -9;
    pose(rex, (R, d, t) => { const k = 0.6 + 0.4 * sin(t * 2); R("armL", -0.25 - 0.12 * k, 0, -0.35); R("armR", -0.25 - 0.12 * k, 0, 0.35); d.b.hips.scale.setScalar(1 + sin(t * 8) * 0.012); });
    // they come out of his tummy, dance round it and go back in
    for (let i = 0; i < 9; i++) {
      const f = butterfly(p, ["Pink", "Blue", "Yellow"][i % 3], 0.85), w = i * 2.4; let away = -9;
      p.tick((t) => {
        rex.b.spine.localToWorld(belly.set(0, -0.08, 0.36)); glow.position.copy(belly).add(V(0, 0, 0.2)); glow.material.opacity = 0.3 + sin(t * 3) * 0.12;
        const u = (t * 0.13 + i / 9) % 1, k = sin(u * PI), far = (0.35 + 0.75 * k) * (1 + 0.9 * jumpUp((t - wild) / 2.2)), a = w + t * 0.9 * (i % 2 ? 1 : -1), up = jumpUp((t - away) / 2.4);
        f.position.set(belly.x + cos(a) * far * 1.15, belly.y - 0.12 + sin(a) * far * 0.36 + up * 1.9, belly.z + 0.32 + abs(sin(a * 0.5)) * 0.4 + k * 0.2);
        f.scale.setScalar(0.85 * max(0.001, smooth(0.02, 0.2, u) * smooth(0.98, 0.8, u))); f.rotation.set(1.0, 0, -a * 0.2 + sin(t * 2 + w) * 0.5);
      });
      p.tap(f, () => { away = p.t; sound.chime(); p.hearts(f.position, "♪", 1); });
    }
    retap(p, [rex], () => { wild = p.t; rex.hop(0.5); sound.squeak(); p.hearts(belly.clone().add(V(0, 0.3, 0.6)), "❤️", 2); rex.set({ wow: 1, open: 0.6 }); p.at(p.t + 1.6, () => rex.set({ wow: 0, open: 0.15 })); });
    p.at(1.4, () => { rex.set({ wow: 0.8, worry: 0.5 }); rex.look = V(-0.3, 0.2, 3.4); }).at(5.2, () => { rex.look = m.b.head; rex.set({ wow: 0.1 }); m.set({ talk: 0.6 }); }).at(8.6, () => { m.set({ talk: 0, wave: 0 }); rex.set({ worry: 0.15, open: 0.35 }); p.hearts(m.headPos(), "❤️", 3); }).at(10, () => { rex.look = null; });
    pose(m, (R, d, t) => { const k = smooth(4.4, 5.4, t); R("spine", 0.24 * k); R("armR", -0.55 * k, 0, 0.2 * k); }); // she lays a hand on her own tummy
    return p.cam([-0.9, 2.1, 8.6, 0.4, 1.4, 0], [0.7, 1.95, 7.0, 0.55, 1.4, 0.2], 7, 36);
  },

  // ------------------------------------------------------------------ 3
  walk() {
    const p = new Page("morning").meadow({ seed: 14, clear: 9 });
    p.shadowBox(10);
    const m = mum(p).snap({ walk: 1, wag: 0.7 }), rex = p.dino("rex").snap({ walk: 1, wag: 1, open: 0.3 });
    walk(p, m, [-8.4, 0.2], [-1.2, 0.2], 0, 9, 0.7); walk(p, rex, [-6.0, 1.3], [1.0, 1.4], 0, 9, 0.55); m.pace = 0.8; rex.pace = 1.2;
    wearBag(p, rex); rex.look = null; m.look = rex.b.head;
    // the old friends are on their way to a kindergarten of their own
    const tipi = p.dino("tipi", { x: 3.0, z: -1.7, turn: -0.35 }).snap({ wag: 1 }), an = p.dino("anki", { x: 5.6, z: -0.9, turn: -0.5 }).snap({ wag: 1 });
    for (const [d, n, y, x] of [[tipi, "satchelYellow", 1.12, 0.52], [an, "satchelGreen", 0.98, 0.62]]) stick(d, "body", [x, y, -0.1], p.prop(n, 0, 0, 0, 0.85)).rotation.y = PI / 2;
    [tipi, an].forEach((d) => (d.look = rex.b.head));
    p.at(3.2, () => { [tipi, an].forEach((d) => d.set({ wave: 1, open: 0.4, talk: 0.4 })); }).at(7.5, () => { [tipi, an].forEach((d) => d.set({ talk: 0 })); }).at(9.6, () => { rex.set({ wave: 1, open: 0.5 }); rex.look = tipi.b.head; tipi.hop(0.4); }).at(13, () => rex.set({ wave: 0 }));
    for (const [x, z, s] of [[-6.8, -3.4, 1.7], [7.8, -3.4, 1.8], [0.4, -5.2, 1.6]]) p.prop("tree", x, 0, z, s, x);
    const f = butterfly(p, "Pink", 1.1); p.tick((t) => { f.position.set(rex.group.position.x + 1.7 + sin(t * 1.3) * 0.4, 2.45 + sin(t * 2.1) * 0.25, 1.8); f.rotation.set(0.7, sin(t) * 0.8, 0); });
    p.tap(f, () => { sound.chime(); p.hearts(f.position, "♪", 1); });
    return p.cam([-5.6, 2.4, 10.8, -5.0, 1.8, 0], [1.4, 2.4, 10.8, 1.2, 1.7, 0], 9.2, 36);
  },

  // ------------------------------------------------------------------ 4
  teacher() {
    const p = yard("morning", { seed: 8 }, { x: 2.0, z: -4.8 });
    const t1 = maie(p, { x: 2.1, z: -0.5, turn: -0.55 }).snap({ wave: 1, open: 0.3, wag: 0.8 }), m = mum(p, { x: -0.7, z: 0.1, turn: 0.95 }).snap({ wag: 0 }), rex = p.dino("rex", { x: -2.7, z: -0.75, turn: 0.75 }).snap({ worry: 0.7, wow: 0.3, wag: 0 });
    wearBag(p, rex); t1.look = m.b.head;
    let peep = -9;
    const out = (t) => max(smooth(4.6, 5.4, t) * (0.55 + 0.45 * sin(t * 0.9)), jumpUp((t - peep) / 2.6)); // he looks out from behind the tail and goes back
    p.tick((t) => { const k = out(t); rex.group.position.set(lerp(-1.75, -2.9, k), 0, lerp(-1.2, -0.75, k)); rex.look = t1.b.head; });
    pose(rex, (R, d, t) => { const k = out(t); d.body.rotation.z += 0.14 * (1 - k); d.body.position.y -= 0.14 * (1 - k); R("legL", -0.4 * (1 - k)); R("legR", -0.4 * (1 - k)); R("shinL", 0.7 * (1 - k)); R("shinR", 0.7 * (1 - k)); });
    pose(m, (R, d, t) => { R("tail1", 0, -0.25); R("tail2", 0, -0.2); R("head", 0, -0.5 * smooth(4.8, 5.6, t) * (1 - smooth(8.4, 9.2, t))); });
    retap(p, [rex], () => { peep = p.t; sound.peep(); p.hearts(rex.headPos().add(V(0, 0.4, 0)), "❤️", 2); });
    p.at(1.2, () => t1.set({ talk: 0.6 })).at(4.4, () => { t1.set({ talk: 0, wave: 0 }); t1.look = rex.b.head; }).at(8, () => { p.hearts(rex.headPos(), "?", 1); });
    const v = kid(p, "raptor", { x: 5.6, z: -0.9, turn: -0.7 }).snap({ wag: 1 }); v.look = rex.b.head;
    p.at(6, () => v.set({ wave: 1 })).at(8.4, () => v.set({ wave: 0 }));
    return p.cam([1.6, 2.7, 12.2, 1.2, 2.1, 0], [-0.1, 2.3, 9.8, 0.25, 1.75, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 5
  hook() {
    const p = playroom("playroom", { wall: "hooks", rug: false }), HX = 0.95, HY = 3.05, HZ = -3.86, HS = 0.88;
    p.prop("hooks", HX, HY, HZ, HS);
    const at = (i) => V(HX + (-2.4 + 1.2 * i) * HS, HY - 0.44 * HS, HZ + 0.24 * HS), swing = [0, 1, 2, 3, 4].map(() => -9);
    [["satchelRed", 0], ["satchelYellow", 4], ["satchelGreen", 3]].forEach(([n, i]) => { const o = p.prop(n, ...at(i).toArray(), 1.05); p.tick((t) => { const u = t - swing[i]; o.rotation.z = u < 1.6 ? sin(u * 8) * 0.35 * (1 - u / 1.6) : 0; }); });
    const S = 0.85, bag = p.prop("backpack", 0, 0, 0, S), rex = p.dino("rex", { x: 0.05, z: -1.7, turn: 0.9 }).snap({ wag: 1 }), from = V(0.65, 0.35, -1.2), T = 2.9, goal = at(2).add(V(0, -0.82 * S, 0.1));
    p.tick((t) => {
      const k = clamp((t - T) / 0.7), u = t - max(T + 0.7, swing[2]);
      if (k <= 0) { between(rex, from, -0.55, 0.4); bag.position.copy(from); bag.rotation.y = 0.9; return; }
      bag.position.lerpVectors(from, goal, k); bag.position.y += sin(k * PI) * 0.8; bag.rotation.set(0, lerp(0.9, 0, k), k >= 1 && u < 1.6 ? sin(u * 8) * 0.18 * (1 - u / 1.6) : 0);
    });
    rex.look = V(...at(2).toArray());
    pose(rex, (R, d, t) => { const k = 1 - smooth(T, T + 0.3, t); R("armL", -0.5 * k); R("armR", -0.5 * k); });
    // Rex shows: it is the same as mine
    const egg = p.prop("egg", 0, 0, 0, 1.0); egg.visible = false;
    hold(p, rex, egg, { up: -0.3, k: (t) => (t > 6 ? 1 : 0) });
    p.at(T, () => rex.hop(0.7)).at(4.2, () => { p.hearts(at(2).add(V(0, 0.5, 0.5)), "❤️", 3); rex.set({ wow: 0.6, open: 0.5 }); }).at(6, () => { egg.visible = true; p.confetti(rex.headPos().add(V(0.3, -0.7, 0.5)), 8, 1.5); }).at(6.6, () => { rex.set({ wow: 0, cheer: 0.25, open: 0.4 }); }).at(9, () => rex.set({ cheer: 0 }));
    p.tick((t) => { rex.group.rotation.y = lerp(0.9, 0.25, smooth(5.6, 6.4, t)); if (t > 6) rex.look = null; });
    // each picture answers: a sound, and what belongs to it swings
    [["★", () => sound.whizz()], ["♪", () => sound.toot()], ["❤️", () => sound.peep()], ["z", () => sound.squeak()], ["?", () => sound.drum()]].forEach(([sign, f], i) => p.spot(p.scene, at(i).x, HY + 0.12, HZ + 0.2, 0.44, () => { f(); swing[i] = p.t; p.hearts(at(i).add(V(0, 0.4, 0.6)), sign, 2); if (i === 4) b.shake(); if (i === 0) vips.hop(0.7); }));
    const t1 = maie(p, { x: -2.4, z: -1.5, turn: 0.75, size: 1.15 }).snap({ wag: 0.6 }); t1.look = rex.b.head;
    const vips = kid(p, "raptor", { x: 2.45, z: -2.0, turn: -0.6 }).snap({ wag: 1 }); vips.look = rex.b.head;
    const b = boxKid(p, 4.0, -0.5, -0.6); p.at(5, b.shake); b.go(3.6, -0.3, 8, 9.4);
    return p.cam([1.8, 2.7, 7.4, 0.9, 2.2, -2], [0.8, 2.5, 6.6, 0.85, 2.0, -2], 5, 37);
  },

  // ------------------------------------------------------------------ 6
  board() {
    const p = playroom("playroom", { wall: "none" }), b = (p.board = board(p, { x: 0.55, y: 3.35, z: -3.2, s: 1.12 }));
    const t1 = maie(p, { x: 4.0, z: -1.3, turn: -0.75, size: 1.2 }).snap({ wag: 0.5 }), rex = p.dino("rex", { x: -1.0, z: 0.1, turn: 2.75, size: 0.95 }).snap({ wag: 0.8 }), m = mum(p, { x: -3.2, z: -0.7, turn: 1.0 }).snap({ wag: 0.5 });
    // Rex looks back over his shoulder now and then, so that his face shows
    const word = [3.4, 4.3, 5.2, 6.1, 8.0]; let on = -1;
    word.forEach((s, i) => p.at(s, () => { b.pop(i); on = i; if (i === 4) { b.cards[4].big = 0.14; p.hearts(b.cards[4].o.getWorldPosition(V(0, 0, 0)).add(V(0, 0.2, 0.5)), "❤️", 5); rex.hop(0.6); } }));
    p.at(0.6, () => t1.set({ talk: 0.6 })).at(9, () => { t1.set({ talk: 0 }); rex.set({ cheer: 0.3, open: 0.4 }); m.set({ wave: 1 }); }).at(11, () => { rex.set({ cheer: 0 }); m.set({ wave: 0 }); });
    const eye = V(0, 3, -3); p.tick((t) => { if (on >= 0) b.cards[on].o.getWorldPosition(eye); for (const d of [t1, m]) d.look = eye; rex.look = t > 8.8 ? m.b.head : null; rex.group.rotation.y = lerp(2.55, 0.35, smooth(8.6, 9.4, t)); });
    pose(t1, (R) => { R("armR", -1.15, 0, -0.75); }); // she points
    return p.cam([1.2, 2.9, 8.2, 0.55, 2.5, -2], [0.45, 2.7, 6.9, 0.5, 2.35, -2], 6, 37);
  },

  // ------------------------------------------------------------------ 7
  goodbye() {
    const p = playroom("playroom", { star: 0 });
    const m = mum(p, { x: -1.6, z: 0.6, turn: PI / 2 }).snap({ wag: 0.4 }), rex = p.dino("rex", { x: 1.2, z: 0.7, turn: -PI / 2 }).snap({ wag: 0.6 });
    const r = ritual(p, m, rex, 0.8, { x: -0.25 });
    let first = true; r.done = () => { if (!first) return; first = false; p.at(p.t + 1.8, () => { m.set({ talk: 0.6 }); rex.set({ sad: 0.35, worry: 0.6 }); }); p.at(p.t + 5, () => { m.set({ talk: 0, wave: 1 }); rex.set({ wave: 1 }); p.hearts(m.headPos(), "❤️", 3); }); p.at(p.t + 8, () => { m.set({ wave: 0 }); rex.set({ wave: 0, sad: 0.1 }); }); };
    const t1 = maie(p, { x: 3.9, z: -1.7, turn: -0.75, size: 1.2 }); t1.look = rex.b.head;
    const b = boxKid(p, -5.0, -1.9, 0.8); p.at(9.4, b.shake); // even the box roars a little
    return p.cam([1.0, 2.4, 9.4, -0.1, 1.6, 0], [0, 2.3, 8.6, -0.1, 1.75, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 8
  window() {
    const p = playroom("playroom", { star: 0, rug: false });
    const rex = p.dino("rex", { x: -1.05, z: -2.75, turn: -1.75 }).snap({ sad: 0.4, worry: 0.7, wag: 0, wave: 1 }), m = kid(p, "mama").snap({ walk: 1 }), t1 = maie(p, { x: 1.4, z: -2.5, turn: -1.05, size: 1.2 }).snap({ wag: 0.2 });
    m.pace = 0.7; p.taps.splice(p.taps.findIndex(([o]) => o === m.group), 1);
    // Mum walks away over the grass and turns round to wave, again whenever the window is tapped
    let turn = 3.4; const v = V(0, 0, 0);
    p.tick((t) => {
      const wait = smooth(turn - 0.5, turn, t) * (1 - smooth(turn + 2, turn + 2.5, t)), k = clamp((t - (t > turn + 2.2 ? 2.4 : 0)) / 13);
      if (wait < 0.05) m.group.position.set(lerp(-1.9, -7.4, k), -0.2, lerp(-6.6, -15.5, k));
      m.want.walk = wait > 0.3 || k >= 1 ? 0 : 1; m.want.wave = wait > 0.5 ? 1 : 0; m.group.rotation.y = lerp(-2.6, 0.2, wait);
      rex.look = m.headPos(v); if (t > 9) rex.look = null;
      rex.group.rotation.y = lerp(-1.75, 0.35, smooth(8.6, 9.8, t));
    });
    p.spot(p.scene, -2.45, 2.75, -3.9, 1.0, () => { if (p.t > turn + 3) turn = p.t + 0.5; sound.chime(); p.hearts(V(-2.2, 2.6, -3.2), "❤️", 3); });
    p.spot(p.scene, -4.9, 2.75, -3.9, 1.0, () => { if (p.t > turn + 3) turn = p.t + 0.5; sound.chime(); p.hearts(V(-4.4, 2.6, -3.2), "❤️", 3); });
    const cry = tears(p, eyeOf(rex, -1), 1.5); cry.on = 0; p.at(5.6, () => (cry.on = 1)).at(13, () => (cry.on = 0));
    p.at(6.4, () => rex.set({ wave: 0, sad: 0.8 })).at(8.8, () => { t1.set({ talk: 0.6 }); }).at(12, () => { t1.set({ talk: 0 }); p.hearts(t1.headPos(), "❤️", 3); rex.set({ sad: 0.2, worry: 0.3 }); });
    t1.look = rex.b.head;
    pose(t1, (R, d, t) => { const k = smooth(7.6, 8.8, t); R("spine", 0.3 * k); R("armR", -0.75 * k, 0, 0.25 * k + sin(t * 3) * 0.08 * k); R("armL", -0.35 * k); });
    return p.cam([-1.7, 2.6, 5.2, -1.7, 2.15, -3], [-0.7, 2.4, 4.5, -0.95, 1.9, -3], 9, 37);
  },

  // ------------------------------------------------------------------ 9
  edge() {
    const p = playroom("playroom", { star: 0 });
    const rex = p.dino("rex", { x: -4.4, z: -0.5, turn: 0.75 }).snap({ worry: 0.6, sad: 0.25, wag: 0 });
    const vips = kid(p, "raptor").snap({ walk: 1, wag: 1, open: 0.5 }), lu = kid(p, "luulu", { x: 1.5, z: -1.5, turn: -0.25 }).snap({ sing: 1, wag: 1 }), ti = kid(p, "turtle", { x: -1.35, z: 1.5, turn: 0.75 }).snap({ wag: 1 });
    vips.pace = 1.9; let fast = -9;
    let a = 0; p.tick((t, dt) => { a += dt * (t - fast < 2 ? 2.6 : 1.25); vips.group.position.set(0.25 + sin(a) * 2.7, 0, 0.1 + cos(a) * 1.75); vips.group.rotation.y = atan2(cos(a) * 2.7, -sin(a) * 1.75); vips.body.rotation.z = -0.1; });
    retap(p, [vips], () => { fast = p.t; sound.whizz(); p.hearts(vips.headPos(), "!", 1); });
    retap(p, [lu], () => { sound.toot(); lu.hop(0.4); p.hearts(lu.headPos().add(V(0, 0.4, 0)), "♪", 3); });
    pile(p, -0.1, 2.2, [[0, 0, 0, 0, 0.2], [0.02, 1, 0, 1, 0.5], [0.5, 0, 0.12, 2, 0.1], [0, 2, 0.02, 3, 0.1]]); ti.look = V(0, 0.8, 2.2);
    pose(ti, (R, d, t) => R("finFL", 0, 0, 0.2 + 0.25 * max(0, sin(t * 2.4))));
    const b = boxKid(p, 4.7, -0.4, -0.85); b.go(3.7, 0.7, 5.6, 7.0);
    let k = 0; p.tick((t) => { rex.look = t < 5.8 ? vips.b.head : t < 11 ? b.box : null; if (t > 1 + k * 1.4) { k++; p.hearts(lu.headPos().add(V(0.1, 0.5, 0.2)), k % 2 ? "♪" : "♫", 1); } });
    p.at(7.0, () => { rex.set({ wow: 1, sad: 0, worry: 0.2 }); p.hearts(rex.headPos().add(V(0, 0.4, 0)), "?", 2); }).at(10, () => { rex.set({ wow: 0.2 }); b.shake(); });
    return p.cam([-1.4, 2.7, 10.2, -0.9, 1.7, 0], [0.2, 2.6, 9.6, 0, 1.6, 0], 8, 37);
  },

  // ------------------------------------------------------------------ 10
  song() {
    const p = playroom("playroom", { star: 0 });
    const t1 = maie(p, { x: 0.1, z: -1.75 }).snap({ sing: 0.8, wag: 0.8 });
    const rex = p.dino("rex", { x: -1.75, z: 1.5, turn: 0.75 }).snap({ wag: 0.6, worry: 0.3 }), lu = kid(p, "luulu", { x: 1.75, z: 1.35, turn: -1.05 }).snap({ sing: 1, wag: 1 });
    const vips = kid(p, "raptor", { x: 3.8, z: -0.3, turn: -0.75 }).snap({ sing: 1, wag: 1 }), ti = kid(p, "turtle", { x: -3.1, z: 0.0, turn: 0.85 }).snap({ sing: 1, wag: 1 }), all = [ti, rex, t1, vips, lu];
    [ti, vips, lu].forEach((d) => (d.look = rex.b.head)); rex.look = t1.b.head;
    all.forEach((d) => pose(d, (R, dd, t) => { dd.body.rotation.z += sin(t * PI * 0.95) * 0.07; }));
    // Luulu toots so hard that Rex is nearly blown over
    let blow = 4.2; const T = V(0, 0, 0);
    const wind = (t) => smooth(blow, blow + 0.25, t) * (1 - smooth(blow + 1.1, blow + 1.6, t));
    pose(lu, (R, d, t) => { const k = wind(t); R("head", -0.25 * k); R("jaw", 0.3 * k); d.body.rotation.x -= 0.1 * k; }); pose(rex, (R, d, t) => { const k = wind(t); d.body.rotation.x -= (0.32 + sin(t * 22) * 0.04) * k; R("armL", -0.8 * k, 0, 0.5 * k); R("armR", -0.8 * k, 0, -0.5 * k); });
    p.tick((t, dt) => { if (wind(t) > 0.4 && Math.random() < dt * 26) { lu.b.head.localToWorld(T.set(0, 0.05, 0.9)); const m = p.puff(T.x, T.y, T.z, 0.26, "#ffffff", 0.7); p.bits.push({ m, v: V(-3.6, (Math.random() - 0.5) * 1.1, 0.35), spin: [0, 0], life: 0.8, air: 0.6 }); } });
    const toot = () => { blow = p.t; rex.set({ shut: 1 }); p.at(p.t + 1.3, () => { rex.set({ shut: 0, open: 0.6, cheer: 0.5, worry: 0 }); }); p.at(p.t + 3, () => rex.set({ cheer: 0, sing: 1 })); };
    p.at(4.2, () => { toot(); [0, 0.35, 0.7].forEach((w) => p.at(p.t + w, () => p.hearts(lu.headPos().add(V(-0.3, 0.6, 0.3)), "♪", 1))); }).at(10.2, () => { rex.hop(0.6); });
    let k = 0; p.tick((t) => { if (t > 0.8 + k * 0.95) { const d = all[[2, 0, 3, 4][k % 4]]; k++; p.hearts(d.headPos().add(V(0, 0.35, 0.2)), k % 2 ? "♪" : "♫", 1); } });
    retap(p, [ti, rex, t1, vips], (d) => { sound.note(all.indexOf(d)); d.hop(0.4); p.hearts(d.headPos().add(V(0, 0.4, 0)), "♪", 2); }); // five notes to play a tune with
    retap(p, [lu], () => { sound.toot(); toot(); });
    const b = boxKid(p, -5.3, -1.0, 0.75); p.tick((t) => { b.box.rotation.z += sin(t * PI * 0.95) * 0.08; });
    b.touch = () => { sound.note(4); p.hearts(b.top(), "♪", 2); };
    return p.cam([0.9, 2.9, 10.0, -0.2, 1.75, 0], [-0.3, 2.6, 9.0, -0.35, 1.65, 0], 8, 37);
  },

  // ------------------------------------------------------------------ 11
  slide() {
    const p = yard("day", { seed: 21, clear: 11 }, { x: 5.4, z: -7.0, s: 0.9 }), TURN = 0.95, SX = -2.6, SZ = -1.0, SL = 1.35;
    const sl = p.prop("kinderSlide", SX, 0, SZ, SL, TURN), way = (z) => 1.6 * (1 - smooth(-0.5, 2.5, z)) + 0.15, W = (z, y, x = 0) => sl.localToWorld(V(x, y, z)); sl.updateMatrixWorld(true);
    const land = W(4.5, 0), pit = [land.x + 0.35, land.z + 0.1]; p.prop("sandpit", pit[0], 0, pit[1], 1.0); p.prop("bucket", pit[0] + 1.35, 0.15, pit[1] - 0.55, 1.1); p.prop("bucket", pit[0] + 2.9, 0, pit[1] + 0.4, 1.1, 1);
    // each climbs up, sits down, slides, flies into the sand and hops back: when tapped, or one after another
    const list = [["rex", -4.9, 1.2, 0.8, 1], ["turtle", -6.0, -0.4, 0.8, 3.6], ["raptor", 3.6, -1.6, -0.7, 0.8]].map(([n, x, z, turn, dur]) => {
      const d = n === "rex" ? p.dino("rex", { x, z, turn }) : kid(p, n, { x, z, turn }), it = { d, t0: null, dur, k: 0 }, home = V(x, 0, z), v = V(0, 0, 0), top = W(-0.75, way(-0.75) + 0.06);
      d.snap({ wag: 1 });
      pose(d, (R) => { const k = it.k; if (n === "turtle") { d.body.rotation.x += 0.35 * it.on; return; } R("legL", -1.25 * k); R("legR", -1.25 * k); d.body.position.y -= 0.33 * k * d.group.scale.x; d.body.rotation.x += 0.18 * it.on - 0.2 * k; R("tail1", 0.4 * k); R("armL", -1.6 * it.on, 0, 0.7 * it.on); R("armR", -1.6 * it.on, 0, -0.7 * it.on); });
      p.tick((t) => {
        it.on = 0;
        if (it.t0 === null) { d.group.position.copy(home); d.group.rotation.set(0, turn, 0); return; }
        const u = t - it.t0, A = 0.8, S1 = A + dur, F = S1 + 0.55, E = F + 2.6, G = E + 0.8;
        if (u < A) { const k = u / A; d.group.position.lerpVectors(home, top, smooth(0, 1, k)); d.group.position.y += sin(k * PI) * 1.4; it.k = smooth(0.6, 1, k); d.group.rotation.y = lerp(turn, TURN, k); }
        else if (u < S1) { const k = (u - A) / dur, z = lerp(-0.75, 2.8, n === "turtle" ? k : k * k * 0.6 + k * 0.4); d.group.position.copy(W(z, way(z) + 0.06)); it.k = 1; it.on = 1; d.group.rotation.y = TURN; }
        else if (u < F) { const k = (u - S1) / 0.55; d.group.position.lerpVectors(W(2.8, way(2.8) + 0.06), v.set(pit[0], 0.12, pit[1]), k); d.group.position.y += sin(k * PI) * 0.7; it.k = 1; it.on = 1; }
        else if (u < E) { d.group.position.set(pit[0], 0.12, pit[1]); it.k = 1; if (!it.sand) { it.sand = true; for (let i = 0; i < 20; i++) p.bits.push({ m: p.puff(pit[0], 0.35, pit[1] + 0.4, 0.2 + Math.random() * 0.16, "#f3d58e", 1), v: V((Math.random() - 0.5) * 4, 1.6 + Math.random() * 2.4, (Math.random() - 0.3) * 2.4), spin: [0, 0], life: 1.0, air: 0.7 }); d.set({ cheer: 0.6, open: 0.8 }); p.hearts(d.headPos(), "❤️", 3); } d.group.rotation.y = lerp(TURN, 0.2, smooth(0, 0.5, u - F)); }
        else if (u < G) { const k = (u - E) / 0.8; d.group.position.lerpVectors(v.set(pit[0], 0.12, pit[1]), home, k); d.group.position.y += sin(k * PI) * 1.6; it.k = 1 - k; d.set({ cheer: 0, open: 0.3 }); d.group.rotation.y = lerp(0.2, turn, k); }
        else { it.t0 = null; it.sand = false; it.k = 0; }
      });
      it.go = () => { if (it.t0 === null && !list.some((o) => o.t0 !== null && p.t - o.t0 < o.dur + 3.6)) { it.t0 = p.t; return true; } return false; };
      return it;
    });
    retap(p, list.map((i) => i.d), (d, i) => { if (list[i].go()) sound.whizz(); else { d.hop(0.4); sound.hop(); p.hearts(d.headPos()); } });
    p.tap(sl, () => { if (list.some((i) => i.go())) sound.whizz(); });
    let n = 0; p.at(1.0, () => list[0].go()); p.tick((t) => { if (t > 6.6 && list.every((i) => i.t0 === null) && t > (p.next ?? 0)) { p.next = t + 1; list[++n % 3].go(); } });
    const t1 = maie(p, { x: 5.2, z: 0.2, turn: -0.75, size: 1.2 }).snap({ wag: 0.8 }); t1.look = list[0].d.b.head;
    const b = boxKid(p, 2.2, -3.0, -0.5); p.at(4.4, b.shake); // the box has come out to play as well
    return p.cam([-1.8, 3.2, 12.8, -0.4, 2.3, 0], [0.4, 2.9, 11.4, -0.1, 1.5, 0], 7, 37);
  },

  // ------------------------------------------------------------------ 12
  lunch() {
    const p = playroom("playroom", { star: 2, rug: false }), TS = 1.12, TY = 0.62 * TS, TZ = 1.0, X0 = -0.7;
    p.prop("kidTable", X0, 0, TZ, TS);
    const t1 = maie(p, { x: 2.85, z: -1.6, turn: -0.4, size: 1.2 }).snap({ wag: 0.6 });
    const who = [["turtle", -2.75, 0.85], ["rex", -1.35, 0], ["raptor", 0.1, 0], ["luulu", 1.4, 0]].map(([n, x, y]) => {
      const d = n === "rex" ? p.dino("rex", { x, z: -0.2 }) : kid(p, n, { x, z: -0.2 - (n === "turtle" ? 0.35 : 0) }); d.snap({ wag: 0.8 });
      if (y) { d.group.position.y = 0.42; p.prop("pillowPink", x, 0, -0.75, 1.5, 0.1); p.prop("pillowBlue", x, 0.24, -0.7, 1.35, -0.1); } // Tilda sits on pillows
      const o = p.prop("soup", x, TY, TZ - 0.22, 0.6), it = { d, o, x, t0: -9 };
      p.tick((t) => { const u = t - it.t0, k = jumpUp(u / 1.3); d.want.open = u > 0.2 && u < 0.75 ? 0.9 : 0; d.want.chew = u > 0.8 && u < 1.8 ? 1 : 0; o.position.y = TY + k * 0.36; o.position.z = TZ - 0.22 - k * 0.22; o.rotation.x = -k * 0.42; });
      it.eat = () => { if (p.t - it.t0 > 1.9) it.t0 = p.t; };
      p.tap(o, () => { it.eat(); sound.splash(); });
      return it;
    });
    who.forEach((w, i) => { let k = 0; p.tick((t) => { if (t > 1.0 + i * 0.7 + k * 6.4 && !(t > 4.4 && t < 8.4)) { k = floor((t - 1 - i * 0.7) / 6.4) + 1; w.eat(); } }); });
    // the carrot that walks away
    const b = boxKid(p, 4.0, 1.0, -0.7), PATH = [V(X0 + 1.9, TY, TZ + 0.45), V(X0 + 2.85, TY, TZ + 0.5), V(3.0, 0, 1.75), V(3.6, 0, 1.55)], LOOP = 9;
    const car = p.prop("carrot", 0, 0, 0, 0.95); let t0 = 4.4;
    p.prop("carrot", X0 + 1.5, TY, TZ + 0.52, 0.8, 0.5); p.prop("carrot", X0 - 0.05, TY, TZ + 0.55, 0.8, -0.3); p.prop("strawberry", X0 - 1.5, TY, TZ + 0.5, 1); p.prop("strawberry", X0 - 1.25, TY, TZ + 0.56, 1);
    p.tick((t) => {
      const u = t - t0, hop = abs(sin(t * 8));
      if (u < 0) { car.position.copy(PATH[0]); car.rotation.set(0, 0.1, 0); car.visible = true; return; }
      const k = u < 1.4 ? lerp(0, 1, u / 1.4) : u < 2.0 ? 1 + (u - 1.4) / 0.6 : 2 + clamp((u - 2.0) / 0.8), i = min(2, floor(k)), f = k - i;
      car.position.lerpVectors(PATH[i], PATH[i + 1], f); car.position.y += i === 1 ? sin(f * PI) * 0.5 : hop * 0.14; car.rotation.set(0, i === 2 ? -0.3 : 0.1, sin(t * 16) * 0.22); car.visible = u < 2.9;
      b.tilt = 0.24 * smooth(2.0, 2.4, u) * (1 - smooth(2.9, 3.1, u));
      if (u > 3.0 && !b.ate) { b.ate = true; b.shake(); if (p.heard) sound.munch(); for (let j = 0; j < 9; j++) p.bits.push({ m: p.puff(b.g.position.x - 0.4, 1.2, b.g.position.z + 0.9, 0.12, "#ff9a3c", 1), v: V((Math.random() - 0.5) * 2.4, 1.4 + Math.random(), 1), spin: [0, 0], life: 0.9, air: 0.6 }); }
      if (u > LOOP) { t0 = t + 2; b.ate = false; }
      const eyes = u < 3.4 ? car : u < 6 ? b.box : null; who.forEach((w) => (w.d.look = eyes)); t1.look = eyes;
    });
    p.tap(car, () => { p.heard = true; if (p.t < t0) t0 = p.t; sound.hop(); }); b.touch = () => { p.heard = true; sound.munch(); if (p.t < t0) t0 = p.t; };
    p.at(5.0, () => who.forEach((w) => w.d.set({ wow: 1 }))).at(8.6, () => { who.forEach((w) => w.d.set({ wow: 0, cheer: 0.3 })); p.hearts(who[1].d.headPos(), "?", 3); }).at(10.6, () => who.forEach((w) => w.d.set({ cheer: 0 })));
    return p.cam([-0.4, 2.8, 9.4, -0.3, 1.5, 0], [0.7, 2.7, 9.0, 0.6, 1.5, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 13
  nap() {
    const p = playroom("naproom", { star: 3, rug: false });
    const bed = (x, z, turn, pil) => { p.prop("mat", x, 0, z, 1, turn); p.prop(pil, x + sin(turn) * 1.05, 0.06, z + cos(turn) * 1.05, 1, turn); };
    bed(-4.1, -0.7, 0.35, "pillowPink"); bed(2.75, 0.4, -0.2, "pillowYellow"); bed(5.0, -0.7, -0.45, "pillowPink"); bed(-0.75, 1.0, 0.1, "pillowBlue");
    const ti = kid(p, "turtle", { x: -4.1, y: 0.1, z: -0.8, turn: 0.35 }), vips = kid(p, "raptor", { x: 2.75, y: 0.08, z: 0.4, turn: -0.2 }), lu = kid(p, "luulu", { x: 5.0, y: 0.08, z: -0.7, turn: -0.45 }), zz = [ti, vips, lu];
    zz.forEach((d) => d.snap({ sleep: 1 })); retap(p, zz, (d) => { p.hearts(d.headPos(), "z", 2); sound.snore(); });
    const rex = p.dino("rex", { x: -0.75, y: 0.1, z: 0.8, turn: 0.15 }).snap({ sad: 0.7, worry: 1, wag: 0 }); sit(rex);
    const egg = p.prop("egg", 0, 0, 0, 1.1); hold(p, rex, egg, { up: -0.24 }); egg.renderOrder = 1;
    p.tap(egg, () => { sound.peep(); p.hearts(egg.position, "❤️", 3); });
    const t1 = maie(p, { x: 1.6, z: -1.2, turn: -0.85, size: 1.15 }).snap({ wag: 0.2 }); t1.look = rex.b.head;
    pose(t1, (R, d, t) => { R("spine", 0.42); R("armR", -0.8, 0, 0.3 + sin(t * 2.6) * 0.12); R("armL", -0.6); });
    const cry = tears(p, eyeOf(rex, 1), 1.7);
    const thinks = V(0, 4, -3.6); p.tick((t) => { rex.look = t > 7.2 && t < 11 ? p.board.cards[4].o.getWorldPosition(thinks) : V(-0.4, 0.4, 3.4); });
    p.at(5.0, () => t1.set({ talk: 0.35 })).at(7, () => { t1.look = p.board.cards[4].o; p.board.pop(4); p.hearts(V(2.5, 4.1, -3), "❤️", 4); cry.on = 0; }).at(9, () => { t1.set({ talk: 0 }); t1.look = rex.b.head; rex.set({ sad: 0.2, worry: 0.4 }); p.board.pop(4); }).at(11, () => { rex.set({ open: 0.15, wag: 0.3, worry: 0.2 }); p.hearts(rex.headPos(), "❤️", 2); });
    const card = p.puff(2.6, 4.0, -3.5, 1.9, "#fff0a8", 0.4, true); p.tick((t) => { card.material.opacity = (0.3 + sin(t * 2) * 0.1) * smooth(6.4, 7.4, t); });
    boxKid(p, -2.5, -2.6, 0.6, { sad: true });
    snore(p, zz, 1.6);
    return p.cam([-0.6, 2.9, 9.4, 0.2, 2.0, 0], [0.4, 2.6, 7.9, 0.35, 1.95, 0], 8, 37);
  },

  // ------------------------------------------------------------------ 14
  sniff() {
    const p = playroom("naproom", { star: 3, rug: false });
    p.prop("mat", -2.0, 0, 0.7, 1, 0.3); p.prop("pillowBlue", -1.7, 0.06, 1.7, 1, 0.3);
    const rex = p.dino("rex", { x: -2.0, y: 0.1, z: 0.6, turn: 0.7 }).snap({ wag: 0, worry: 0.4 }); sit(rex); hold(p, rex, p.prop("egg", 0, 0, 0, 1.1), { up: -0.24 });
    const b = boxKid(p, 1.45, 0.6, -0.55, { sad: true });
    pose(b.d, (R, d, t) => { const u = (t % 3.2) - 1.6, k = u > 0 && u < 0.9 ? sin(u * 21) * 0.06 : 0; R("head", k); d.body.position.y += abs(k) * 0.5; });
    rex.look = b.box;
    const slot = (q) => () => b.g.localToWorld(V(q * 0.2, 0.86, 0.86)); tears(p, slot(1), 1.5, 0.17); tears(p, slot(-1), 1.9, 0.17);
    const sniff = () => { b.shake(); p.hearts(b.top(), "!", 1); };
    p.at(1.6, () => { sniff(); rex.set({ wow: 1 }); }).at(4.8, () => { sniff(); rex.set({ wow: 0.5, worry: 0.9 }); }).at(8, sniff).at(11.2, sniff);
    b.touch = () => { sound.sniff(); p.hearts(b.top(), "❤️", 1); };
    const ti = kid(p, "turtle", { x: 4.9, z: -1.4, turn: -0.5 }).snap({ sleep: 1 }); p.prop("mat", 4.9, 0, -1.4, 1, -0.5); ti.group.position.y = 0.1; retap(p, [ti], () => { p.hearts(ti.headPos(), "z", 2); sound.snore(); }); snore(p, [ti], 2);
    return p.cam([-1.0, 2.3, 8.0, -0.4, 1.3, 0], [0.6, 1.9, 5.7, 0.35, 1.1, 0.2], 7, 36);
  },

  // ------------------------------------------------------------------ 15
  offer() {
    const p = playroom("naproom", { star: 3, rug: false });
    const b = boxKid(p, 1.15, 0.6, -0.5, { sad: true }), rex = p.dino("rex").snap({ worry: 0.4, wag: 0.1 }), egg = p.prop("egg", 0, 0, 0, 1.15);
    walk(p, rex, [-4.6, 0.2], [-1.0, 0.9], 0.3, 3.0, 0.95); rex.pace = 0.7; rex.look = b.box;
    hold(p, rex, egg, { up: -0.26, front: 0.28, k: (t) => (it.t0 === null ? 1 : 0) });
    const it = { t0: null }, from = V(0, 0, 0), to = b.g.localToWorld(V(-0.1, 0.02, 0.55)), mid = V(0.15, 0, 1.75);
    const give = () => { if (it.t0 === null) { it.t0 = p.t; from.copy(egg.position); p.at(p.t + 3.0, () => { b.d.set({ sad: 0, worry: 0, wow: 0.5 }); cry.forEach((c) => (c.on = 0)); b.shake(); p.hearts(b.top(), "❤️", 6); rex.set({ worry: 0, open: 0.4, wag: 1 }); if (it.tapped) sound.peep(); }); } };
    // the egg rolls over the floor, the box lifts its edge and lets it in
    p.tick((t) => {
      if (it.t0 === null) return;
      const u = t - it.t0, a = clamp(u / 0.8), k = smooth(1.3, 2.4, u);
      if (u < 0.8) { egg.position.lerpVectors(from, mid, a); egg.position.y += sin(a * PI) * 0.15; } else { egg.position.lerpVectors(mid, to, k); egg.rotation.z = -sin(k * PI) * 1.2 * (1 - k); egg.position.y = 0.02 + sin(k * PI) * 0.05; }
      b.tilt = 0.42 * smooth(0.9, 1.4, u) * (1 - smooth(2.6, 3.0, u)); egg.visible = u < 2.95;
    });
    pose(rex, (R, d, t) => { const k = it.t0 === null ? 0 : jumpUp((t - it.t0) / 1.8); R("spine", 0.3 * k); R("armL", -0.5 * k); R("armR", -0.5 * k); });
    const cry = [1, -1].map((q, i) => tears(p, () => b.g.localToWorld(V(q * 0.2, 0.86, 0.86)), 1.7 + i * 0.4, 0.16));
    p.at(3.4, () => rex.set({ talk: 0.4 })).at(5.8, () => { rex.set({ talk: 0 }); b.d.set({ wow: 0.8 }); }).at(6.6, () => rex.set({ talk: 0.4 })).at(8.8, () => { rex.set({ talk: 0 }); give(); });
    p.tap(egg, () => { if (p.t > 3) { it.tapped = true; sound.chime(); give(); } });
    b.touch = () => { it.t0 !== null && p.t - it.t0 > 3 ? sound.peep() : sound.sniff(); p.hearts(b.top(), "❤️", 2); };
    shine(p, egg, 0.25, 1.5, "#fff0b0", 0.8);
    return p.cam([-1.4, 2.2, 7.6, -0.7, 1.25, 0], [0.1, 1.9, 6.0, 0.1, 1.1, 0.2], 7, 36);
  },

  // ------------------------------------------------------------------ 16
  out() {
    const p = playroom("playroom", { star: 3 });
    const b = boxKid(p, 1.15, 0.8, -0.35), nu = b.d, rex = p.dino("rex", { x: -1.1, z: 0.8, turn: 0.8 }).snap({ wag: 0.8, wow: 0.3 }); rex.look = nu.b.head;
    const egg = p.prop("egg", 0, 0, 0, 1.0); hold(p, nu, egg, { up: -0.1, front: 0.15 }); egg.visible = false;
    // up goes the box, like a hat; then it falls off behind her
    const UP = 1.2, OFF = 3.4;
    p.tick((t) => {
      const k = smooth(UP, UP + 0.8, t), u = clamp((t - OFF) / 0.8), bounce = abs(sin(clamp((t - OFF - 0.8) / 0.5) * PI)) * 0.16;
      b.out = 1 - k; nu.group.position.set(0, lerp(-0.15, 0, k), lerp(-0.12, 0, k)); egg.visible = t > UP + 0.5;
      if (t < OFF) { b.up = 0.98 * k + sin(t * 9) * 0.03 * k; b.box.position.z = 0; }
      else { b.up = 0; b.box.position.set(lerp(0, 0.75, u), lerp(0.98, 0, u * u) + sin(u * PI) * 0.35 + bounce, lerp(0, -1.95, u)); b.box.rotation.set(0, u * 0.5, sin(u * PI) * 0.6); }
    });
    retap(p, [nu], () => { nu.hop(0.8); sound.hop(); p.hearts(nu.headPos().add(V(0, 0.5, 0)), "❤️", 3); });
    p.at(UP, () => { nu.set({ wow: 0.8, wag: 0.8 }); rex.set({ wow: 1, open: 0.6 }); }).at(OFF + 0.4, () => { nu.set({ wow: 0, open: 0.3, wave: 0 }); }).at(OFF + 1, () => { p.confetti(V(1.1, 1.8, 1), 26, 3); rex.set({ wow: 0, cheer: 0.7 }); rex.hop(0.6); }).at(6, () => { rex.set({ cheer: 0 }); nu.set({ talk: 0.5 }); }).at(10.4, () => { nu.set({ talk: 0, cheer: 0.35 }); p.hearts(nu.headPos().add(V(0, 0.4, 0)), "❤️", 4); }).at(12, () => nu.set({ cheer: 0 }));
    nu.look = rex.b.head; b.touch = () => { sound.pop(); };
    const vips = kid(p, "raptor", { x: 3.45, z: 0.9, turn: -0.95 }).snap({ wag: 1 }), t1 = maie(p, { x: -3.4, z: -1.5, turn: 0.75, size: 1.15 }); vips.look = t1.look = nu.b.head;
    p.at(2.4, () => vips.set({ wow: 1, open: 0.6 })).at(5, () => vips.set({ wow: 0 }));
    return p.cam([1.2, 2.2, 7.8, 0.2, 1.5, 0], [0.15, 2.1, 7.4, 0.1, 1.45, 0.2], 6, 36);
  },

  // ------------------------------------------------------------------ 17
  tower() {
    const p = playroom("playroom", { star: 4 }), TX = 0, TZ = 1.1, N = 9;
    const rex = p.dino("rex", { x: -1.55, z: 0.7, turn: 0.75 }).snap({ wag: 1 }), nu = kid(p, "pachy", { x: 1.6, z: 0.8, turn: -0.75, size: 0.8 }).snap({ wag: 1 });
    const r = rand(7), list = [], st = { n: 0, last: 0.4, done: -9 };
    for (let i = 0; i < N; i++) {
      const left = i % 2, x = left ? -2.5 - (i % 3) * 0.62 : 2.6 + (i % 3) * 0.62, z = 1.9 + floor(i / 3) * 0.32 - (i % 3) * 0.2, turn = r() * 1.4, o = p.prop(i === N - 1 ? "blockRoof" : COLS[i % 4], x, 0, z, BS, turn), it = { o, home: V(x, 0, z), turn, t0: null, k: 0, slot: 0 };
      list.push(it);
      p.tick((t) => {
        if (it.t0 === null) { const q = clamp((t - (it.back ?? -9)) / 0.8); if (q < 1) { o.position.lerpVectors(it.from, it.home, q); o.position.y += sin(q * PI) * 0.8; } else o.position.copy(it.home); o.rotation.set(0, turn, 0); return; }
        const k = clamp((t - it.t0) / 0.75), high = it.slot * B, sway = sin(t * 1.7) * 0.004 * it.slot * it.slot;
        o.position.set(lerp(it.home.x, TX + sway + sin(it.slot * 2.1) * 0.035, k), lerp(0, high, k) + sin(k * PI) * (0.7 + 0.1 * it.slot), lerp(it.home.z, TZ, k)); o.rotation.set(0, lerp(turn, sin(it.slot * 3.3) * 0.16, k), 0);
        const u = t - it.t0 - 0.75; if (u > 0 && u < 0.25) o.scale.set(BS * (1 + 0.1 * sin(u * 4 * PI)), BS * (1 - 0.12 * sin(u * 4 * PI)), BS); else o.scale.setScalar(BS);
      });
    }
    const put = (i) => { // the roof always comes last
      const it = list[i]; if (it.t0 !== null || (i === N - 1 && st.n < N - 1) || st.n >= N) return false;
      it.slot = st.n++; it.t0 = st.last = p.t; const me = st.n % 2 ? rex : nu; me.hop(0.35); if (st.n === N) p.at(p.t + 0.9, () => { st.done = p.t; cheerAll(p); p.confetti(V(TX, 4.2, TZ), 60, 4); p.hearts(V(TX, 3.4, TZ + 0.5), "★", 5); p.at(p.t + 3, () => cheerAll(p, 0)); }); return true;
    };
    const free = () => list.findIndex((i) => i.t0 === null);
    list.forEach((it, i) => p.tap(it.o, () => { sound.clack(); if (it.t0 === null) { if (!put(i)) put(free()); if (st.n === N) p.at(p.t + 0.9, () => sound.chime()); } else if (st.n < N) put(free()); else if (p.t - st.done > 2 && st.done > 0) { list.forEach((q) => { q.from = q.o.position.clone(); q.t0 = null; q.back = p.t; }); st.n = 0; st.last = p.t + 1; st.done = -9; sound.crash(); } }));
    p.tick((t) => { if (st.n < N && t - st.last > 1.45) put(free()); const y = V(TX, st.n * B, TZ); for (const d of p.dinos) d.look = y; });
    const ti = kid(p, "turtle", { x: -4.2, z: -0.9, turn: 0.75 }), lu = kid(p, "luulu", { x: 4.3, z: -1.0, turn: -0.75 }), vips = kid(p, "raptor", { x: 3.5, z: -2.4, turn: -0.5 }); [ti, lu, vips].forEach((d) => d.snap({ wag: 1 }));
    p.prop("cardbox", -2.9, 0, -2.8, BOX, 0.4);
    return p.cam([0.9, 2.3, 8.4, 0, 1.6, 0], [0, 2.7, 10.0, 0, 2.15, 0], 10, 37);
  },

  // ------------------------------------------------------------------ 18
  crash() {
    const p = playroom("playroom", { star: 4 }), TX = -0.1, TZ = 1.0, N = 8, HIT = 2.9;
    const nu = kid(p, "pachy", { x: 1.75, z: 0.95, turn: -PI / 2, size: 0.8 }).snap({ wag: 1 }), rex = p.dino("rex", { x: -2.4, z: 0.6, turn: 0.95 }).snap({ wag: 1 });
    const others = [kid(p, "turtle", { x: -4.4, z: -0.7, turn: 0.75 }), kid(p, "raptor", { x: 3.5, z: -1.9, turn: -0.5 }), kid(p, "luulu", { x: 4.8, z: -0.9, turn: -0.75 })], all = [nu, rex, ...others];
    const r = rand(5), st = { hit: HIT, n: 0, build: 0 }, NEXT = 9.5, FLOOR = B / 2;
    // the blocks: each flies its own way, bounces and lies still; later they jump back up one by one
    const list = Array.from({ length: N + 1 }, (_, i) => {
      const roof = i === N, g = p.add(new THREE.Group()), o = p.prop(roof ? "blockRoof" : COLS[i % 4], 0, roof ? -B * 0.3 : -B / 2, 0, BS); g.add(o);
      const it = { g, i, home: V(TX + sin(i * 2.1) * 0.035, (i + 0.5) * B, TZ), v: V(0, 0, 0), spin: V(0, 0, 0), fly: false, from: V(0, 0, 0), rot: new THREE.Euler() };
      p.tap(g, () => touch());
      return it;
    });
    const smash = () => { st.n++; list.forEach((it) => { const h = it.i / N; it.fly = true; it.v.set(-(0.8 + h * 2.6) * (0.6 + r() * 0.7), 1.0 + r() * 2.4, (r() - 0.35) * 2.6); it.spin.set((r() - 0.5) * 9, (r() - 0.5) * 6, 3 + r() * 6); }); p.confetti(V(TX, 2.2, TZ), 16, 3); all.forEach((d) => d.set({ wow: 1, open: 0, cheer: 0 })); rex.hop(0.4); if (st.heard) sound.crash();
      p.at(p.t + 3.2, () => { all.forEach((d) => d.set({ wow: 0, cheer: 1, open: 0.8 })); p.confetti(V(0, 3, 1), 40, 4); p.hearts(rex.headPos(), "!", 2); p.hearts(nu.headPos().add(V(0, 0.4, 0)), "❤️", 3); }); p.at(p.t + 5.6, () => all.forEach((d) => d.set({ cheer: 0, open: 0.3 }))); };
    const again = () => { st.hit = p.t + 2.6; st.build = p.t; list.forEach((it) => { it.fly = false; it.from.copy(it.g.position); it.rot.copy(it.g.rotation); }); };
    const touch = () => { if (p.t - st.hit > 4) { st.heard = true; sound.clack(); again(); } else if (p.t < st.hit - 0.8 && p.t - st.build > 1.8) { st.heard = true; st.hit = p.t + 0.6; } else sound.clack(); };
    retap(p, [nu], () => { touch(); p.hearts(nu.headPos().add(V(0, 0.4, 0)), "❤️", 2); });
    p.tick((t, dt) => {
      if (t > st.hit && !list[0].fly) smash();
      if (t > st.hit + NEXT) again();
      for (const it of list) {
        const { g, v, spin } = it, half = it.i === N ? 0.16 : FLOOR;
        if (it.fly) {
          v.y -= 9.5 * dt; g.position.addScaledVector(v, dt); g.rotation.x += spin.x * dt; g.rotation.y += spin.y * dt; g.rotation.z += spin.z * dt;
          g.position.z = clamp(g.position.z, -1.2, 3.0); g.position.x = max(-4.4, g.position.x);
          if (g.position.y < half) { g.position.y = half; v.y = abs(v.y) > 1.2 ? -v.y * 0.42 : 0; v.x *= 0.6; v.z *= 0.6; spin.multiplyScalar(0.45); if (v.y === 0) { spin.set(0, 0, 0); v.set(0, 0, 0); const q = PI / 2; g.rotation.x += (Math.round(g.rotation.x / q) * q - g.rotation.x) * min(1, dt * 14); g.rotation.z += (Math.round(g.rotation.z / q) * q - g.rotation.z) * min(1, dt * 14); } }
        } else if (st.n === 0) { const push = it.i === N ? smooth(st.hit - 1.6, st.hit - 0.9, t) : 1; g.position.copy(it.home); if (it.i === N) g.position.set(lerp(1.0, it.home.x, push), it.home.y + (1 - push) * 0.35, TZ); g.rotation.set(0, sin(it.i * 3.3) * 0.16, 0); g.position.x += sin(t * 2.2) * 0.005 * it.i * it.i * 0.5; }
        else { const k = clamp((t - st.build - it.i * 0.13) / 0.7); g.position.lerpVectors(it.from, it.home, k); g.position.y += sin(k * PI) * 0.6; g.rotation.set(it.rot.x * (1 - k), it.rot.y * (1 - k), it.rot.z * (1 - k)); }
      }
      const y = V(TX, list[0].fly ? 0.4 : 2.6, TZ); others.concat(rex).forEach((d) => (d.look = y)); nu.look = list[0].fly && t - st.hit > 0.7 ? rex.b.head : null;
    });
    // she runs up and bumps it with her dome
    const bump = (t) => { const u = t - st.hit; return u < 0 ? smooth(-0.55, 0, u) : 1 - smooth(0.25, 1.0, u); };
    p.tick((t) => { const k = bump(t), back = smooth(st.hit + 1.2, st.hit + 2, t); nu.group.position.x = lerp(1.95, 1.05, k); nu.group.rotation.y = lerp(-PI / 2, -0.55, st.hit < t ? back : 0); nu.want.walk = t > st.hit - 0.6 && t < st.hit ? 1 : 0; });
    pose(nu, (R, d, t) => { const k = bump(t); R("spine", 0.55 * k); R("head", 0.35 * k); });
    return p.cam([0.8, 2.6, 10.0, 0, 2.05, 0], [-0.1, 2.3, 9.0, -0.1, 1.75, 0], 7, 37);
  },

  // ------------------------------------------------------------------ 19
  mum() {
    const p = playroom("playroom", { star: 4 }); p.at(3, () => p.board.pop(4));
    const m = mum(p).snap({ wag: 1, open: 0.3 }), rex = p.dino("rex").snap({ wag: 0.4 }), nu = kid(p, "pachy", { x: -4.0, z: 0.2, turn: 0.9, size: 0.8 }).snap({ wag: 0.8 }), t1 = maie(p, { x: -3.2, z: -2.0, turn: 0.7, size: 1.15 });
    pile(p, -3.3, 2.0, [[0, 0, 0, 0, 0.3], [0.55, 0, 0.1, 2, 0.8], [0.25, 1, 0.05, 1, 0.5]]);
    // first her nose in the door, then all of her; Rex runs to meet her
    const X = 0.1, T0 = 5.2, run = [3.1, 4.8];
    p.tick((t) => {
      if (t >= T0) return;
      const a = smooth(0.8, 1.8, t), k = clamp((t - 2.7) / 2.4);
      if (k <= 0) { m.group.position.set(lerp(7.4, 6.1, a), 0, -5.2); m.group.rotation.y = -1.15; m.want.walk = t > 0.8 && t < 1.8 ? 1 : 0; }
      else if (k < 0.55) { const q = k / 0.55; m.group.position.set(lerp(6.1, 4.3, q), 0, lerp(-5.2, -2.6, q)); m.group.rotation.y = lerp(-1.15, -0.5, min(1, q * 3)); m.want.walk = 1; }
      else { const q = (k - 0.55) / 0.45; m.group.position.set(lerp(4.3, X + 1.62, q), 0, lerp(-2.6, 0.6, q)); m.group.rotation.y = lerp(-0.7, -PI / 2, smooth(0.5, 1, q)); m.want.walk = q < 0.98 ? 1 : 0; }
      const u = clamp((t - run[0]) / (run[1] - run[0])); rex.group.position.set(lerp(-1.7, X - 1.2, u), 0, lerp(1.5, 0.72, u)); rex.group.rotation.y = lerp(0.5, PI / 2, smooth(1.8, 2.4, t)); rex.want.walk = u > 0 && u < 1 ? 1 : 0; rex.pace = 1.8;
      m.look = rex.b.head; rex.look = t > 1.6 ? m.b.head : null;
    });
    p.at(T0, () => { m.look = rex.look = null; });
    p.at(1.9, () => { rex.set({ wow: 1, open: 0.8 }); rex.hop(0.6); p.hearts(rex.headPos(), "!", 2); }).at(3.3, () => rex.set({ wow: 0, cheer: 0.5 })).at(5, () => rex.set({ cheer: 0 }));
    const rt = ritual(p, m, rex, T0, { x: X, big: true, flip: true }); rt.done = () => { nu.hop(0.8); nu.set({ cheer: 1 }); p.at(p.t + 2, () => nu.set({ cheer: 0 })); };
    nu.look = t1.look = m.b.head;
    p.spot(p.scene, 4.5, 2.0, -4.0, 1.2, () => { sound.tick(); p.hearts(V(4.2, 2.6, -3), "❤️", 3); });
    return p.cam([2.4, 2.7, 8.8, 1.8, 2.0, -1], [0, 2.3, 8.4, 0.0, 1.65, 0], 6, 37);
  },

  // ------------------------------------------------------------------ 20
  more() {
    const p = playroom("playroom", { star: 4 }), TX = 0.1, TZ = 1.3;
    const rex = p.dino("rex", { x: -1.35, z: 1.25, turn: 0.9 }).snap({ wag: 1 }), m = mum(p, { x: -2.95, z: -0.4, turn: 0.75 }).snap({ wag: 0.7 }), nu = kid(p, "pachy", { x: 1.6, z: 1.45, turn: -0.9, size: 0.8 }).snap({ wag: 1 });
    const nm = kid(p, "pachy", { size: 1.35 }).snap({ wag: 0.7 }), fl = p.prop("flowerBlue", 0, 0, 0, 0.7); stick(nm, "head", [0.42, 1.95, 0.1], fl); fl.rotation.z = -0.5;
    walk(p, nm, [4.4, -6.5], [4.2, -2.9], 3.4, 5.4, -0.5);
    p.tick((t) => { const k = clamp((t - 5.6) / 1.4); if (t < 5.6) return; nm.group.position.set(lerp(4.2, 3.35, k), 0, lerp(-2.9, -0.3, k)); nm.want.walk = k < 1 ? 1 : 0; nm.group.rotation.y = lerp(-0.4, -0.8, k); });
    retap(p, [nm], () => { nm.hop(0.35); sound.drum(); p.hearts(nm.headPos().add(V(0, 0.6, 0)), "❤️", 3); });
    // the tower grows: Rex, Nupsu, Rex's mum, Nupsu's mum
    const who = [rex, nu, rex, nu, m, nm, m, nm], N = 8, st = { n: 0, last: 5.4 }, list = Array.from({ length: N }, (_, i) => {
      const c = COLS[(i * 3 + 1) % 4], x = i % 2 ? 2.1 + (i >> 1) * 0.5 : -0.75 - (i >> 1) * 0.55, home = V(x, 0, 2.55 + (i % 4 > 1 ? 0.25 : 0)), o = p.prop(c, 0, 0, 0, BS), it = { o, t0: null };
      p.tick((t) => { if (it.t0 === null) { o.position.copy(home); o.rotation.y = i; return; } const k = clamp((t - it.t0) / 0.8); o.position.lerpVectors(home, V(TX + sin(i * 2.3) * 0.035, i * B, TZ), k); o.position.y += sin(k * PI) * 0.9; o.rotation.y = lerp(i, sin(i * 3) * 0.15, k); });
      p.tap(o, () => { sound.clack(); put(); });
      return it;
    });
    const put = () => { if (st.n >= N) return; const d = who[st.n]; list[st.n].t0 = st.last = p.t; st.n++; d.hop(d === m || d === nm ? 0.15 : 0.35); d.set({ open: 0.5 }); p.at(p.t + 0.8, () => d.set({ open: 0.1 })); if (st.n === N) p.at(p.t + 1, () => { cheerAll(p); p.confetti(V(TX, 3.8, TZ), 60, 4); p.at(p.t + 2.6, () => cheerAll(p, 0)); }); };
    p.tick((t) => { if (t > 5.8 && t - st.last > 1.25) put(); const y = V(TX, 0.6 + st.n * B, TZ); if (t > 5.6) [rex, nu, m, nm].forEach((d) => (d.look = y)); });
    pose(m, (R, d, t) => { const k = t > 9.5 && t < 14 ? 1 : 0; R("spine", 0.16); R("armR", -0.5 * k); }); pose(rex, (R, d, t) => { const k = smooth(2.4, 2.8, t) * (1 - smooth(5, 5.4, t)); R("armL", -1.0 * k, 0, -0.25 * k); R("armR", -1.0 * k, 0, 0.25 * k); });
    rex.look = m.b.head; m.look = rex.b.head; nu.look = rex.b.head;
    p.at(0.7, () => m.set({ talk: 0.6 })).at(2.4, () => { m.set({ talk: 0 }); rex.set({ talk: 0.6 }); rex.hop(0.3); }).at(5, () => { rex.set({ talk: 0 }); }).at(4.2, () => { nu.look = nm.b.head; nu.hop(0.7); nu.set({ cheer: 0.8 }); p.hearts(nu.headPos().add(V(0, 0.4, 0)), "❤️", 5); }).at(5.8, () => nu.set({ cheer: 0 }));
    const egg = p.prop("egg", 0.75, 0, 2.75, 1.0, 0.3); p.tap(egg, () => { sound.peep(); p.hearts(egg.position, "❤️", 2); });
    p.prop("cardbox", -5.2, 0, -1.6, BOX, 0.7);
    return p.cam([-0.9, 2.5, 8.8, -0.5, 1.75, 0], [0.4, 2.6, 9.4, 0.25, 1.85, 0], 6, 37);
  },

  // ------------------------------------------------------------------ 21
  home() {
    const p = new Page("gold").meadow({ seed: 5, clear: 9 });
    p.shadowBox(10); p.puff(-13, 7, -44, 11, "#fff0b8", 0.9);
    p.prop("kinderHouse", -13.2, 0, -6.8, 0.9, 0.35);
    const m = mum(p).snap({ walk: 1, wag: 1 }), rex = p.dino("rex").snap({ walk: 1, wag: 1, talk: 0.8 }); wearBag(p, rex); m.pace = 0.75; rex.pace = 1.25;
    walk(p, m, [-8.4, -0.1], [-0.9, -0.1], 0, 11, 0.6); walk(p, rex, [-6.4, 1.1], [1.15, 1.2], 0, 11, 0.35); m.look = rex.b.head;
    const egg = p.prop("egg", 0, 0, 0, 1); hold(p, rex, egg, { up: -0.3 });
    // what he tells about floats over his head
    const tell = [["cardbox", 0.42], ["blockRed", 0.8], ["blockYellow", 0.8], ["carrot", 0.95]].map(([n, s], i) => { const o = p.prop(n, 0, 0, 0, s); let hit = -9; p.tick((t) => { const u = t - 1.6 - i * 2.3, k = smooth(0, 0.5, u) * (1 - smooth(9.4, 10, u)), a = t * 0.7 + (i / 4) * PI * 2; o.visible = k > 0.01; o.position.set(rex.group.position.x + cos(a) * 0.95, 2.95 + sin(t * 1.6 + i) * 0.1 + jumpUp((t - hit) / 0.8) * 0.8, rex.group.position.z + sin(a) * 0.35); o.rotation.y = t + i; o.scale.setScalar(max(0.001, s * k)); }); p.tap(o, () => { hit = p.t; i === 3 ? sound.munch() : sound.clack(); }); return o; });
    // the butterflies leave
    for (let i = 0; i < 7; i++) { const f = butterfly(p, ["Pink", "Blue", "Yellow"][i % 3], 0.95), s = 6.6 + i * 0.35; p.tick((t) => { const u = t - s, k = max(0, u), g = rex.group.position; f.visible = u > 0 && u < 9; f.position.set(g.x + 0.2 + k * (0.28 + 0.12 * (i % 3)) + sin(t * 2 + i) * 0.2, 1.0 + k * 0.42 + sin(t * 3 + i) * 0.1, g.z + 0.7 - k * 0.28); f.rotation.set(0.8, 0.8 + sin(t + i) * 0.5, 0); }); p.tap(f, () => { sound.chime(); p.hearts(f.position, "♪", 1); }); }
    p.at(11.6, () => { rex.set({ talk: 0, cheer: 1, open: 0.6 }); rex.hop(1); p.hearts(rex.headPos(), "❤️", 5); }).at(14, () => rex.set({ cheer: 0 }));
    for (const [x, z, s] of [[6.8, -3.4, 1.8], [-3.6, -4.6, 1.7], [9, -2.4, 1.6]]) p.prop("tree", x, 0, z, s, x);
    return p.cam([-6.4, 2.6, 10.2, -5.9, 2.0, 0], [0.7, 2.5, 9.8, 0.6, 1.95, 0], 11, 36);
  },

  // ------------------------------------------------------------------ 22
  end() {
    const p = yard("gold", { seed: 3 }, { x: 0, z: -5.6, s: 1.05 }), w = { wave: 1, wag: 1, open: 0.4 };
    p.dino("rex", { x: -0.95, z: 1.7, turn: 0.1 }).snap(w); kid(p, "pachy", { x: 0.95, z: 1.75, turn: -0.1, size: 0.82 }).snap(w);
    mum(p, { x: -2.9, z: -0.2, turn: 0.25 }).snap(w); maie(p, { x: 0.1, z: -1.7, size: 1.2 }).snap(w);
    kid(p, "luulu", { x: 2.75, z: 0.6, turn: -0.25 }).snap(w); kid(p, "raptor", { x: 4.5, z: 0.1, turn: -0.4 }).snap(w); kid(p, "turtle", { x: -4.8, z: 0.9, turn: 0.5 }).snap(w);
    p.prop("cardbox", 6.5, 0, -1.3, BOX, -0.5);
    const r = rand(12); // blocks float up like balloons
    for (let i = 0; i < 9; i++) { const o = p.prop(["blockRed", "star", "blockBlue", "blockYellow", "blockGreen"][i % 5], 0, 0, 0, 0.9), x = -9 + r() * 18, z = -3 - r() * 3, q = r() * 9, v = 0.35 + r() * 0.3; p.tick((t) => { const y = (t * v + q) % 9; o.position.set(x + sin(t * 0.6 + i) * 0.4, y, z); o.rotation.set(t * 0.3, t * 0.7 + i, 0); o.scale.setScalar(max(0.001, 0.95 * smooth(0, 1, y) * smooth(9, 7.5, y))); }); p.tap(o, () => { sound.clack(); p.confetti(o.position, 14, 2); }); }
    p.lift = -0.1;
    return p.cam([0, 2.0, 11.2, 0, 1.95, 0], [0, 2.3, 13.0, 0.3, 2.1, 0], 9, 35);
  },
};
