// Rex ja imelik hääl: a night in a tent, a strange noise, and Rex goes to look with his torch. Same cast and stage as the other Rex books.
import * as THREE from "three";
import { Page, rand } from "./stage.js";
import { smooth, lerp, clamp } from "./dino.js";
import { sound } from "./sound.js";
import { V, walk, cheerAll, cave, between, lamp, snore, thought } from "./common.js";

const { sin, cos, PI, max, min, abs, floor, tan } = Math;

/** the light of the page goes down to k (0..1) */
export function dimmer(p) {
  const a = [p.sun.intensity, p.hemi.intensity, p.scene.environmentIntensity], sky = 1;
  return (k) => { p.sun.intensity = a[0] * k; p.hemi.intensity = a[1] * lerp(0.12, 1, k); p.scene.environmentIntensity = a[2] * lerp(0.15, 1, k); p.scene.backgroundIntensity = sky * lerp(0.3, 1, k); };
}

/** the light of a torch in the air: a cone that fades away from the lamp (its top is at y = 0, the end at y = -1) */
function beamCone(p, top, end, length, opacity) {
  const geo = new THREE.CylinderGeometry(top, end, length, 32, 8, true), at = geo.attributes.position, col = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) { const k = clamp(at.getY(i) / length + 0.5); col.fill(k * k * 1.6, i * 3, i * 3 + 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshBasicMaterial({ color: "#ffeeb0", vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  p.trash.push(geo, mat);
  return p.add(new THREE.Mesh(geo, mat));
}

/** a torch in somebody's hand (or lying at `lies`). It shines at st.at, or where the reader's finger is; st.on = 0..1 */
function torch(p, d, { lies = null, power = 60, z = 0, reader = true } = {}) {
  const angle = 0.2, body = p.prop("flashlight", 0, 0, 0, 1.25);
  const light = new THREE.SpotLight("#ffe9a8", power, 26, angle, 0.55, 1.1);
  p.add(light); p.add(light.target);
  const beam = beamCone(p, 0.12, 1, 1, 0.1), mat = beam.material, glow = p.puff(0, 0, 0, 0.8, "#fff3c0", 0.8, true), hand = V(0, 0, 0), dir = V(0, 0, 0), now = V(0, 1, 3), plane = new THREE.Plane(V(0, 0, 1), -z), hit = V(0, 0, 0);
  const st = { on: 1, k: 1, at: V(0, 1, z), body, light, now, free: true };
  beam.geometry.translate(0, -0.5, 0);
  const DOWN = V(0, -1, 0), AHEAD = V(0, 0, 1);
  p.tick((t, dt) => {
    st.k += (st.on - st.k) * min(1, dt * 12);
    const ray = reader && st.free && p.finger?.(3.5);
    now.lerp(ray && ray.intersectPlane(plane, hit) ? hit : st.at, min(1, dt * 5));
    if (lies) hand.copy(lies); else { d.b.handR.getWorldPosition(hand); hand.y -= 0.04; }
    dir.copy(now).sub(hand); const L = dir.length(); dir.normalize();
    body.position.copy(hand).addScaledVector(dir, 0.12); body.quaternion.setFromUnitVectors(AHEAD, dir);
    light.position.copy(hand).addScaledVector(dir, 0.5); light.target.position.copy(now); light.intensity = power * st.k;
    beam.position.copy(light.position); beam.quaternion.setFromUnitVectors(DOWN, dir); const w = L * tan(angle) * 0.9; beam.scale.set(w, L, w);
    mat.opacity = 0.075 * st.k; glow.position.copy(light.position); glow.material.opacity = 0.75 * st.k;
  });
  if (d) { const old = d.extra; d.extra = (R, dd, t) => { old?.(R, dd, t); R("armR", -0.85, 0, 0.1); }; }
  p.tap(body, () => { st.on = st.on > 0.5 ? 0 : 1; sound.tick(); });
  return st;
}

/** a fire: k = how high it burns */
function fire(p, x, z, s = 1) {
  const st = { k: 1, base: p.prop("campfire", x, 0, z, s) }, y = 0.12 * s;
  const list = [[0, 0, 5.4], [-0.2, 0.08, 3.9], [0.22, 0.05, 4.2], [0.05, 0.2, 3.6], [-0.08, -0.18, 4.4]].map(([dx, dz, h], i) => { const o = p.prop("flame", x + dx * s, y, z + dz * s, 1); o.traverse((m) => { m.castShadow = false; }); return { o, h: h * s, i }; });
  const glow = p.puff(x, 0.7 * s, z + 0.3, 3.6 * s, "#ff9a3c", 0.5, true), l = lamp(p, x, 1.3 * s, z + 0.5, 22);
  l.distance = 13; l.decay = 1.3;
  const sparks = [0, 1, 2, 3, 4, 5].map((i) => p.puff(x, 0, z, 0.09, "#ffc85a", 1, true));
  p.tick((t) => {
    const f = 1 + sin(t * 11) * 0.06 + sin(t * 17.3) * 0.05;
    for (const { o, h, i } of list) { const w = 1 + sin(t * (9 + i) + i * 2) * 0.14; o.scale.set(h * 1.25 * (2 - w) * st.k + 0.001, h * w * st.k + 0.001, h * 1.25 * st.k + 0.001); o.rotation.z = sin(t * 5 + i * 1.7) * 0.1; o.rotation.y = t * 0.8 + i; }
    glow.material.opacity = 0.42 * f * st.k; l.intensity = 22 * f * st.k;
    sparks.forEach((m, i) => { const u = (t * 0.4 + i / 6) % 1; m.position.set(x + sin(u * 7 + i * 2) * 0.3, 0.5 + u * 2.4, z + cos(i * 2) * 0.2); m.material.opacity = (1 - u) * st.k; });
  });
  st.puff = () => { for (let i = 0; i < 14; i++) p.bits.push({ m: p.puff(x, 0.6, z, 0.12, "#ffd27a", 1, true), v: V((Math.random() - 0.5) * 2, 2.4 + Math.random() * 2, (Math.random() - 0.5) * 2), spin: [0, 0], life: 1.2, air: 0.5 }); };
  p.tap(st.base, () => { st.puff(); sound.puff(); });
  return st;
}

export const moonlight = (p, x = 12, y = 14) => { p.stars(220); p.puff(x, y, -42, 7, "#fff4cc", 1); p.puff(x, y, -43, 15, "#b4a8ff", 0.4, true); };
/** taps on these dinosaurs do this instead of a jump */
export const retap = (p, list, f) => { p.taps = p.taps.filter(([o]) => !list.some((d) => d.group === o)); list.forEach((d) => p.tap(d.group, () => f(d))); };

/** the noise: hrrr (u 0..1.5), psss (1.7..2.8), quiet. st.h / st.p = how strong right now; everything can shake by it */
function noise(p, { period = 4.4, first = 1.2 } = {}) {
  const st = { h: 0, p: 0, n: 0, first };
  p.tick((t) => {
    const c = t - st.first, u = c < 0 ? -1 : c % period;
    st.h = smooth(0, 0.3, u) * (1 - smooth(1.2, 1.6, u)); st.p = smooth(1.7, 2, u) * (1 - smooth(2.6, 3, u));
    if (u >= 0 && st.n <= floor(c / period)) { st.n = floor(c / period) + 1; st.each?.(st.n); }
  });
  return st;
}
/** big letters of the noise coming from a place */
const letters = (p, at, list = ["H", "R", "R", "R"], size = 1.1) => list.forEach((c, i) => p.at(p.t + i * 0.28, () => { p.hearts(at.clone().add(V(i * 0.25, 0, 0)), c, 1); p.bits.at(-1).float = size; }));

/** the four of them, and where they sleep in the tent: [name, x, z, turn, height on the mat] */
const BEDS = [["tipi", -3.0, -0.6, 0.35, 0.02], ["rex", -0.95, 0.35, 0.12, 0.08], ["stella", 1.25, -0.5, -0.12, 0.02], ["anki", 3.2, 0.1, -0.35, 0.02]];
function tentNight(p, { asleep = true, beds = BEDS } = {}) {
  const room = p.prop("tentRoom");
  room.traverse((o) => { o.castShadow = false; });
  p.shadowBox(6, 0, 0.5);
  const pil = ["pillowPink", "pillowBlue", "pillowYellow", "pillowPink"], who = {};
  beds.forEach(([n, x, z, turn, y], i) => {
    p.prop("mat", x, 0, z, 1, turn);
    p.prop(pil[i], x + sin(turn) * 1.05, 0.06, z + cos(turn) * 1.05, 1, turn);
    who[n] = p.dino(n, { x, y, z, turn }).snap(asleep ? { sleep: 1 } : { wag: 0.6 });
  });
  return { room, ...who, all: Object.values(who) };
}

export const camp = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = new Page("dusk").meadow({ seed: 3, flowers: 45 });
    p.shadowBox(10); moonlight(p, -12, 15);
    p.prop("tent", -3.0, 0, -1.9, 1.75, 0.3); p.prop("palm", -7.6, 0, -4.4, 1.35, 2.6); p.prop("oldTree", 6.4, 0, -4.4, 1.05, -0.3);
    fire(p, 2.2, 1.9, 0.9);
    const rex = p.dino("rex", { x: -0.2, z: 1.1, turn: 0.1, size: 1.12 }).snap({ wag: 1, wow: 0.7, open: 0.3 }), li = torch(p, rex, { z: 2.5, power: 45 });
    p.tick((t) => li.at.set(3.4 + sin(t * 0.7) * 1.6, 2.6 + sin(t * 0.5) * 0.5, 2.5));
    const tipi = p.dino("tipi", { x: -2.6, z: 1.3, turn: 0.45 }), an = p.dino("anki", { x: 4.6, z: 0.9, turn: -0.6 }), st = p.dino("stella", { x: 3.3, z: -0.7, turn: -0.3 });
    // whose eyes are these behind the tree?
    const eyes = [-0.16, 0.16].map((dx) => p.puff(6.1 + dx, 1.9, -3.4, 0.34, "#ffef8a", 0)); let blink = 0;
    p.tick((t) => { blink = t % 5 > 1.5 && t % 5 < 4.4 && abs((t % 5) - 3) > 0.09 ? 1 : 0; eyes.forEach((e) => (e.material.opacity = 0.95 * blink)); });
    p.at(2.4, () => { [rex, tipi, st, an].forEach((d) => d.set({ wow: 0.6 })); rex.hop(0.4); });
    p.lift = -0.1;
    return p.cam([1.2, 2.1, 13.4, 0.4, 2.0, 0], [0.4, 1.9, 11, 0.5, 1.9, 0], 8, 35);
  },

  // ------------------------------------------------------------------ 1
  pack() {
    const p = new Page("cave");
    cave(p);
    p.prop("nest", -2.7, 0, -0.7, 1.1);
    const rex = p.dino("rex", { x: -0.75, z: 0.3, turn: 0.45 }).snap({ wag: 1 }), S = 1.35, bx = 0.95, bz = 1.0, bag = p.prop("backpack", bx, 0, bz, S, -0.15);
    let full = -9;
    // pillow, torch, toy egg: into the bag by themselves or when they are tapped; out again for another go
    const things = [["pillowBlue", -2.0, 0, 2.0, 0.8, 0.3, 1.02], ["flashlight", 2.55, 0.1, 1.5, 1.7, 2.2, 0.8], ["egg", -0.55, 0, 2.15, 1.05, 0.4, 0.8]].map(([n, x, y, z, s, turn, deep], i) => {
      const o = p.prop(n, x, y, z, s, turn), it = { o, t0: null }; o.rotation.order = "YXZ";
      p.tick((t) => {
        if (it.t0 === null) { o.position.set(x, y, z); o.rotation.set(0, turn, 0); o.scale.setScalar(s); if (t > 2.2 + i * 2) it.t0 = t; return; }
        const k = clamp((t - it.t0) / 0.9), sit = V(bx + (i - 1) * 0.3, deep * S - 0.12, bz - 0.05);
        o.position.lerpVectors(V(x, y, z), sit, k); o.position.y += sin(k * PI) * 1.1;
        const stand = i === 0 ? PI / 2 - 0.2 : i === 1 ? -PI / 2 - 0.15 : 0; o.rotation.set(stand * smooth(0.3, 1, k), turn + (0.1 - turn) * k, i === 2 ? -0.15 * k : 0); o.scale.setScalar(s * (1 - 0.25 * k));
        if (k >= 1 && !it.in) { it.in = true; full = t; p.confetti(V(bx, 1.3, bz + 0.2), 6, 1.5); }
      });
      p.tap(o, () => { if (it.t0 === null) { it.t0 = p.t; sound.hop(); } else { it.t0 = null; it.in = false; sound.pop(); } });
      return it;
    });
    p.tick((t) => { const u = t - full, q = u < 0.5 ? sin(u * 2 * PI) * 0.1 : 0; bag.scale.set(S * (1 + q), S * (1 - q), S * (1 + q)); const a = things.find((i) => i.t0 === null) ?? null; rex.look = a?.o ?? bag; });
    p.at(0.8, () => { rex.set({ talk: 0.7, cheer: 0.6 }); }).at(2.4, () => rex.set({ talk: 0, cheer: 0, down: 0.3 })).at(8.6, () => { rex.set({ down: 0, cheer: 1 }); rex.hop(0.8); p.hearts(rex.headPos(), "❤️", 4); }).at(10.8, () => rex.set({ cheer: 0 }));
    p.tap(bag, () => { sound.pop(); full = p.t; });
    return p.cam([1.2, 2.3, 8.4, 0.1, 1.1, 0], [0.4, 2.1, 6.6, 0.15, 1.1, 0.3], 6, 35);
  },

  // ------------------------------------------------------------------ 2
  walk() {
    const p = new Page("gold").meadow({ seed: 14, clear: 9 });
    p.shadowBox(10);
    const list = [["rex", 3.0, 1.1, 1.05], ["tipi", 0.4, 0.7, 1.0], ["anki", -2.5, 1.3, 1.0], ["stella", -5.2, 0.7, 1.0]];
    const load = { rex: ["tentRoll", 1.0, 0.95, -0.42], tipi: ["pillowPink", 1.0, 1.12, -0.3], anki: ["firewood", 1.05, 0.98, -0.25], stella: ["backpack", 0.7, 0.5, 0.95] };
    list.forEach(([n, dx, z, size], i) => {
      const d = p.dino(n, { size }).snap({ walk: 1, wag: 1, open: 0.3 }), [m, s, y, zz] = load[n], o = p.prop(m, 0, 0, 0, s);
      walk(p, d, [-7 + dx, z], [1.0 + dx * 0.9, z], 0, 10.5, 0.7); d.pace = 1.15;
      d.body.add(o); o.position.set(0, y, zz); // on the back (Stella: in front of the plates, on her neck side)
      if (n === "stella") { o.position.set(0, 0.62, 0.86); o.scale.setScalar(0.5); o.rotation.x = -0.25; d.b.head.add(o); o.position.set(0, -0.62, 0.42); }
      if (n === "tipi") { const q = p.prop("pillowYellow", 0, y + 0.24, zz, s); d.body.add(q); q.rotation.y = 0.25; }
      let k = 0; p.tick((t) => { if (t < 10.2 && t > (k + 1) * 0.42 + i * 0.1) { k++; const g = d.group.position, f = p.puff(g.x - 0.3, 0.12, g.z + 0.2, 0.35, "#f3e6c0", 0.5); p.bits.push({ m: f, v: V(-0.5, 0.7, 0), spin: [0, 0], life: 0.6, air: 1 }); } });
    });
    const pt = p.dino("pteri", { size: 1.1, turn: PI / 2 - 0.4 }).snap({ fly: 1 }); p.tick((t) => { const k = smooth(0, 11, t); pt.group.position.set(lerp(-6, 3.2, k), 3.2 + sin(t * 1.5) * 0.25, -0.8); pt.group.rotation.y = lerp(PI / 2 - 0.4, 0.2, smooth(10, 11, t)); });
    for (const [x, z, s] of [[7.4, -2.6, 1.8], [9.4, -1.6, 1.7], [6.0, -4.2, 1.6]]) p.prop("tree", x, 0, z, s, x);
    p.at(10.8, () => cheerAll(p)).at(12.6, () => cheerAll(p, 0));
    return p.cam([-7.4, 2.4, 11.4, -6.6, 1.7, 0], [0.2, 2.6, 12.2, 0.0, 1.8, 0], 10.5, 37);
  },

  // ------------------------------------------------------------------ 3
  tent() {
    const p = new Page("gold").meadow({ seed: 26, clear: 9 });
    p.shadowBox(9);
    const S = 1.55, up = p.prop("tent", 0.4, 0, 0, S, 0.2), flat = p.prop("tentFlat", 0.4, 0, 0.3, 1.2, 0.1);
    const st = p.dino("stella", { x: 0.9, z: 0.6, turn: 0.1 }), rex = p.dino("rex", { x: -3.3, z: 0.9, turn: 0.9 }).snap({ wag: 1 }), an = p.dino("anki", { x: 4.6, z: 0.8, turn: -0.9 }), tipi = p.dino("tipi", { x: -4.4, z: -1.6, turn: 0.8 });
    [rex, an, tipi].forEach((d) => (d.look = up));
    // up it goes ... and down on Stella ... out she looks ... and up again
    let fall = 2.6;
    const T = { out: 2.6, again: 7.0 };
    p.tick((t) => {
      const u = t - fall, sway = u < 0 ? sin(t * 6) * 0.05 * smooth(0.4, 2.4, t) : 0, down = smooth(0, 0.35, u), rise = smooth(T.again, T.again + 0.9, u);
      const tall = u < 0 ? smooth(0, 1.2, t) : max(0.001, 1 - down, rise);
      up.visible = u < 0.35 || rise > 0.02; up.scale.set(S, S * max(0.02, tall) * (1 + (rise > 0 && rise < 1 ? 0.1 * sin(rise * PI) : 0)), S); up.rotation.z = sway;
      flat.visible = u > 0.15 && rise < 0.5; const w = flat.visible ? sin(t * 9) * 0.03 * (1 - smooth(T.out - 0.4, T.out + 0.4, u)) : 0; flat.scale.set(1.2 * (1 + w), 1.2 * (1 - w * 2) * smooth(0.1, 0.4, u) * (1 - rise * 2 > 0 ? 1 - rise : 0.01), 1.2);
      const look = smooth(T.out, T.out + 0.5, u); // her head comes out at the front
      st.group.visible = u > 0.2; st.group.position.z = lerp(-0.6, 1.15, look) + 0.9 * smooth(T.again - 1.2, T.again - 0.2, u); st.group.position.y = lerp(-0.5, 0, look);
      st.want.wow = u < T.out + 1.5 ? 1 : 0;
    });
    p.at(0.2, () => 0);
    const drop = () => { fall = p.t; p.at(p.t + 0.05, () => { p.confetti(V(0.4, 0.8, 1.2), 12, 2.5); [rex, an, tipi].forEach((d) => { d.set({ wow: 1, open: 0.7 }); d.look = flat; }); rex.hop(0.5); }); p.at(p.t + T.out + 0.6, () => { [rex, an, tipi].forEach((d) => { d.set({ wow: 0, cheer: 0.8, open: 0.5 }); d.look = st.b.head; }); st.set({ open: 0.6 }); p.hearts(rex.headPos(), "♪", 2); }); p.at(p.t + T.again + 1, () => { p.dinos.forEach((d) => { d.set({ cheer: 1 }); d.look = null; }); p.confetti(V(0.4, 3, 1), 40, 4); }); p.at(p.t + T.again + 3.5, () => cheerAll(p, 0)); };
    p.at(2.6, drop);
    p.tap(up, () => { if (p.t - fall > T.again + 1.5) { sound.puff(); drop(); } }); p.tap(flat, () => { sound.pop(); st.hop(0.3); });
    return p.cam([-1.6, 2.4, 11, 0.2, 1.4, 0], [0.5, 2.2, 9.4, 0.3, 1.35, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 4
  fire() {
    const p = new Page("dusk").meadow({ seed: 26, clear: 9, flowers: 30 });
    p.shadowBox(9); moonlight(p);
    p.prop("tent", -4.4, 0, -2.9, 1.55, 0.45);
    const f = fire(p, 0, 1.3, 1.0), br = p.dino("bruuno", { x: 3.6, z: -5.6, turn: -0.35 }).snap({ down: 0.45, wag: 0.7 }); br.look = V(0, 1, 2);
    const who = [["tipi", -3.0, 1.2, 1.2], ["rex", -1.35, -0.55, 0.45], ["stella", 1.6, -0.5, -0.45], ["anki", 3.2, 1.4, -1.25]].map(([n, x, z, turn]) => { const d = p.dino(n, { x, z, turn }).snap({ wag: 0.6 }); return d; });
    // each has a marshmallow on a stick over the fire: white, then brown, then eaten
    const X = V(0, 0, 0), mouth = V(0, 0, 0);
    who.forEach((d, i) => {
      const a = [2.75, 2.1, 0.95, 0.35][i], tip = V(cos(a) * 0.62, 1.08 + (i % 2) * 0.12, 1.3 - sin(a) * 0.5 + 0.1), stick = p.prop("roastStick", 0, 0, 0, 1.15), raw = p.prop("mallow", 0, 0, 0, 1.25), done = p.prop("mallowDone", 0, 0, 0, 1.25), it = { t0: null, born: 0 };
      p.tick((t) => {
        d.b.head.localToWorld(mouth.set(0, d.name === "rex" ? 0 : -0.05, d.name === "rex" ? 0.78 : 0.72));
        const c = t - it.born, cooked = c > 3.2 + i * 0.5; if (it.t0 === null && c > 5.6 + i * 1.1) it.t0 = t;
        const u = it.t0 === null ? -1 : t - it.t0, k = smooth(0, 0.7, u) * (1 - smooth(1.6, 2.3, u));
        const at = X.lerpVectors(tip, mouth, k); at.y += sin(t * 1.6 + i) * 0.03 * (1 - k);
        const from = d.name === "rex" ? d.b.handR.getWorldPosition(V(0, 0, 0)) : d.b.head.localToWorld(V(0.12, -0.12, 0.55));
        const dir = from.sub(at).normalize();
        for (const o of [stick, raw, done]) { o.position.copy(at); o.quaternion.setFromUnitVectors(V(0, -1, 0), dir); }
        raw.visible = !cooked; done.visible = cooked && u < 0.85; raw.scale.setScalar(1.25 * smooth(0, 0.4, c));
        d.want.open = u > 0.2 && u < 0.8 ? 0.9 : 0; d.want.chew = u > 0.9 && u < 2.2 ? 1 : 0;
        if (u > 0.85 && !it.yum) { it.yum = true; p.hearts(d.headPos(), "❤️", 1); }
        if (u > 3) { it.t0 = null; it.born = t; it.yum = false; }
      });
      for (const o of [raw, done]) p.tap(o, () => { if (it.t0 === null) { it.t0 = p.t; sound.munch(); } });
    });
    who[1].extra = (R) => R("armR", -0.5, 0, 0);
    return p.cam([1.6, 2.6, 10.6, 0.2, 1.4, 0], [0.1, 2.4, 9.4, 0.1, 1.75, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 5
  stars() {
    const p = new Page("night").meadow({ seed: 17, clear: 10, flowers: 20 });
    p.shadowBox(9); moonlight(p, -15, 12); p.stars(200, [-30, 30, 4, 20, -40]);
    const sky = V(1, 6, -4), who = [["tipi", -3.1, 1.2, 0.3], ["rex", -0.9, 1.7, 0.2], ["stella", 1.4, 1.2, -0.2], ["anki", 3.7, 1.6, -0.35]].map(([n, x, z, turn]) => { const d = p.dino(n, { x, z, turn }).snap({ wag: 0.6, open: 0.2 }); d.look = V(x + 1, 7, 7); return d; });
    lamp(p, 0, 2.4, 6, 9);
    // big stars to tap: each falls and leaves a tail of light
    const r = rand(8), big = [[-5.4, 5.6], [-2.9, 6.6], [-0.4, 5.5], [2.2, 6.7], [4.4, 5.4], [6.4, 6.4], [-7.2, 6.8]].map(([x, y], i) => {
      const o = p.prop("star", x, y, -5, 0.75), glow = p.puff(x, y, -5.1, 1.5, "#fff0a0", 0.4, true), it = { t0: null, back: 0 };
      p.tick((t) => {
        const u = it.t0 === null ? 0 : t - it.t0, k = u * u * 0.9 + u * 1.2;
        o.position.set(x + k * 3.0, y - k * 1.5, -5 + k * 0.6); o.rotation.z = sin(t * 1.2 + i) * 0.2 - k * 4; o.visible = u < 1.7; o.scale.setScalar(max(0.001, 0.75 * (1 + sin(t * 2.4 + i * 1.7) * 0.12) * smooth(0, 0.6, t - it.back) * (1 - smooth(1.1, 1.7, u))));
        glow.position.copy(o.position); glow.material.opacity = o.visible ? 0.4 : 0;
        if (u > 0 && u < 1.5) { const m = p.puff(o.position.x, o.position.y, o.position.z - 0.05, 0.34, "#ffe98a", 0.9, true); p.bits.push({ m, v: V(0, 0.3, 0), spin: [0, 0], life: 0.8, air: 1 }); }
        if (u > 3.4) { it.t0 = null; it.back = t; }
      });
      const go = () => { if (it.t0 === null) { it.t0 = p.t; p.wish?.(); } };
      p.tap(o, () => { go(); sound.chime(); });
      return go;
    });
    p.wish = () => { who[0].set({ wow: 0.8 }); who[1].set({ wow: 1, open: 0.5 }); p.at(p.t + 1.6, () => who.forEach((d) => d.set({ wow: 0 }))); };
    p.at(2.6, big[1]).at(3.0, () => { who[2].set({ talk: 0.7, wave: 1 }); }).at(5.6, () => who[2].set({ talk: 0, wave: 0 })).at(6, () => { who[1].set({ shut: 1, open: 0.05 }); p.hearts(who[1].headPos(), "❤️", 2); }).at(9, () => { who[1].set({ shut: 0 }); }).at(9.6, big[4]).at(13, big[0]);
    return p.cam([-0.4, 1.9, 9.6, 0.1, 1.7, 0], [0.2, 1.9, 12.2, 0.2, 2.75, 0], 5, 37);
  },

  // ------------------------------------------------------------------ 6
  shadows() {
    const p = new Page("tent"), dim = dimmer(p);
    const { rex, tipi, stella, anki } = tentNight(p, { asleep: false, beds: [["tipi", -3.3, 0.6, 1.0, 0.1], ["rex", 2.35, 0.7, -0.75, 0.1], ["stella", -3.4, -1.7, 1.2, 0.02], ["anki", 3.9, -1.4, -1.0, 0.02]] });
    dim(0.42);
    // the round light on the wall, the torch on the floor in front
    const wall = -3.12, geo = new THREE.CircleGeometry(1, 48), lit = new THREE.MeshBasicMaterial({ color: "#fff0b4", transparent: true, opacity: 0.93, fog: false }), dark = new THREE.MeshBasicMaterial({ color: "#6a4450", fog: false });
    const tri = new THREE.ShapeGeometry(new THREE.Shape([[0, 0.16], [1.0, 0.62], [0.72, 0.16], [0.95, -0.12], [0.5, -0.06], [0, -0.16]].map(([x, y]) => new THREE.Vector2(x, y))));
    p.trash.push(geo, lit, dark, tri);
    const cx = -0.1, cy = 2.35, disc = p.add(new THREE.Mesh(geo, lit)); disc.position.set(cx, cy, wall); disc.scale.setScalar(1.72);
    const halo = p.puff(cx, cy, wall + 0.7, 5.6, "#ffd98a", 0.35, true);
    const body = torchOnFloor(p, V(-0.1, 0.16, 1.9), V(cx, cy, wall));
    const make = (parts) => { const g = p.add(new THREE.Group()); g.position.set(cx, cy, wall + 0.05); for (const [x, y, rx, ry, a = 0, parent] of parts) { const m = new THREE.Mesh(geo, dark); m.position.set(x, y, 0); m.scale.set(rx, ry, 1); m.rotation.z = a; (parent ?? g).add(m); } return g; };
    const pivot = (g, x, y, flip = 1) => { const o = new THREE.Group(); o.position.set(x, y, 0.002); o.scale.x = flip; g.add(o); return o; };
    const blob = (o, x, y, rx, ry, a = 0, mat = dark) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, mat === dark ? 0 : 0.01); m.scale.set(rx, ry, 1); m.rotation.z = a; o.add(m); };
    // bird
    const bird = make([[0, -0.05, 0.3, 0.42], [0, 0.42, 0.2, 0.2], [0, -0.5, 0.16, 0.26]]), bw = [1, -1].map((q) => { const o = pivot(bird, q * 0.12, 0.12, q); o.add(new THREE.Mesh(tri, dark)); dark.side = THREE.DoubleSide; return o; });
    blob(bird, 0.22, 0.42, 0.13, 0.05);
    // butterfly
    const fly = make([[0, 0, 0.09, 0.5], [0, 0.52, 0.12, 0.12], [-0.12, 0.74, 0.02, 0.17, 0.5], [0.12, 0.74, 0.02, 0.17, -0.5]]), fw = [1, -1].map((q) => { const o = pivot(fly, q * 0.04, 0, q); blob(o, 0.5, 0.32, 0.48, 0.4, 0.5); blob(o, 0.4, -0.35, 0.36, 0.32, -0.5); blob(o, 0.56, 0.36, 0.14, 0.14, 0, lit); blob(o, 0.42, -0.36, 0.1, 0.1, 0, lit); return o; });
    // rabbit
    const hare = make([[0, -0.3, 0.55, 0.48], [-0.5, -0.38, 0.17, 0.2], [0.5, -0.38, 0.17, 0.2]]), ears = [1, -1].map((q) => { const o = pivot(hare, q * 0.22, 0.1, q); blob(o, 0.05, 0.5, 0.15, 0.55, -0.1); return o; });
    blob(hare, -0.2, -0.22, 0.075, 0.1, 0, lit); blob(hare, 0.2, -0.22, 0.075, 0.1, 0, lit); blob(hare, 0, -0.42, 0.09, 0.06, 0, lit); blob(hare, -0.055, -0.6, 0.05, 0.08, 0, lit); blob(hare, 0.055, -0.6, 0.05, 0.08, 0, lit);
    const all = [bird, fly, hare]; let i = 0, t0 = 0;
    const next = () => { i = (i + 1) % 3; t0 = p.t; [tipi, stella, anki].forEach((d) => { d.set({ wow: 0.8, open: 0.6 }); p.at(p.t + 1.6, () => d.set({ wow: 0, open: 0.2 })); }); };
    p.tick((t) => {
      if (t - t0 > 4) next();
      all.forEach((g, j) => { const k = j === i ? smooth(0, 0.35, t - t0) : 0; g.scale.setScalar(max(0.001, [1.15, 1.4, 1.35][j] * k)); g.visible = k > 0; g.position.set(cx + sin(t * 1.3) * 0.12, cy + sin(t * 1.9) * 0.08, wall + 0.05); });
      bw.forEach((o, q) => (o.rotation.z = (q ? -1 : 1) * sin(t * 6) * 0.5)); fw.forEach((o, q) => (o.scale.x = (q ? -1 : 1) * (0.62 + 0.38 * sin(t * 5)))); ears.forEach((o, q) => (o.rotation.z = (q ? 1 : -1) * (0.08 + 0.18 * max(0, sin(t * 2.6 + q)))));
      lit.opacity = halo.visible = body.on ? 0.93 : 0; disc.visible = !!body.on; all.forEach((g) => (g.visible &&= !!body.on));
    });
    p.spot(p.scene, cx, cy, wall + 0.6, 1.4, () => { next(); sound.chime(); });
    [tipi, stella, anki, rex].forEach((d) => (d.look = V(cx, cy, wall)));
    rex.extra = (R, d, t) => { const f = sin(t * 5) * 0.25; R("armL", -1.35, 0, 0.35 + f); R("armR", -1.35, 0, -0.35 - f); };
    return p.cam([1.0, 2.3, 9.4, 0, 1.8, 0], [0.1, 2.15, 7.9, 0, 1.75, 0], 6, 37);
  },

  // ------------------------------------------------------------------ 7
  dark() {
    const p = new Page("tent"), dim = dimmer(p), { rex, tipi, stella, anki } = tentNight(p, { asleep: false });
    const lay = [tipi, stella, anki]; lay.forEach((d) => d.snap({ sleep: 1 })); rex.snap({ open: 0.2 });
    const l = lamp(p, 0.35, 0.9, 2.2, 10), li = p.prop("flashlight", 0.35, 0.02, 1.9, 1.5, 0.4), g = p.puff(0.35, 0.55, 2.0, 1.4, "#ffe9a8", 0.7, true);
    li.rotation.order = "YXZ"; li.rotation.x = -PI / 2; li.position.y = 0.3; // it stands on its end like a lamp
    let on = 1, k = 1;
    p.tick((t, dt) => { k += (on - k) * min(1, dt * 14); dim(lerp(0.04, 0.75, k)); l.intensity = 12 * k; g.material.opacity = 0.7 * k; });
    const flip = () => { on = 1 - on; sound.tick(); rex.set(on ? { wow: 0, worry: 0 } : { wow: 0.9, worry: 0.5 }); };
    p.tap(li, flip);
    rex.extra = (R, d, t) => { const a = smooth(2.2, 2.8, t) * (1 - smooth(3.4, 4, t)); R("armR", -0.7 * a); R("spine", 0.25 * a); };
    p.at(0.8, () => rex.set({ talk: 0.7 })).at(2.4, () => rex.set({ talk: 0 })).at(3.1, () => { if (on) { on = 0; rex.set({ wow: 0.9, open: 0 }); } });
    p.tick((t) => { rex.look = t > 4 ? p.lk ??= V(0, 1.6, 5) : V(0.4, 0.4, 2.2); p.lk?.set(sin(t * 0.8) * 5, 1.8, 5); });
    retap(p, lay, (d) => p.hearts(d.headPos(), "z", 2));
    return p.cam([0.8, 2.2, 8.0, 0, 1.2, 0], [-0.1, 2.0, 6.6, -0.1, 1.1, 0], 7, 36);
  },

  // ------------------------------------------------------------------ 8
  noise() {
    const p = new Page("tent"), dim = dimmer(p), { room, rex, tipi, stella, anki } = tentNight(p, { asleep: false });
    dim(0.06); lamp(p, 0, 2.4, 5.6, 9).color.set("#93a8ff");
    tipi.snap({ sleep: 1 }); stella.snap({ sleep: 1 }); anki.snap({ sleep: 1 }); rex.snap({ worry: 0.3 });
    const n = noise(p, { first: 1.6 });
    n.each = (i) => { letters(p, V(-0.1, 1.0, 1.7), ["H", "R", "R", "R"], 0.75); rex.hop(0.35); rex.set({ wow: 1, worry: 1, open: 0.4 }); if (i === 2) { tipi.set({ sleep: 0, wow: 1, worry: 1 }); } if (i === 1) p.at(p.t + 2, () => { stella.set({ sleep: 0, wow: 1, worry: 1 }); stella.hop(0.3); }); if (i === 2) p.at(p.t + 0.8, () => anki.set({ sleep: 0, wow: 1, worry: 1 })); p.at(p.t + 1.75, () => letters(p, V(-0.1, 0.9, 1.7), ["P", "S", "S", "S"], 0.55)); };
    p.tick((t) => { // the tent trembles: in with hrrr, out with psss
      const k = 1 + 0.045 * n.p - 0.03 * n.h + sin(t * 38) * 0.004 * n.h; room.scale.set(k, k, 1); room.rotation.z = sin(t * 31) * 0.004 * n.h;
      rex.look = n.h > 0.1 ? V(5, 2, 1) : V(sin(t * 1.3) * 3, 1.6, 5);
    });
    p.tap(room, () => { sound.snore(); n.first = p.t; n.n = 0; });
    return p.cam([0.6, 2.2, 8.0, 0, 1.3, 0], [-0.1, 2.0, 6.9, 0, 1.2, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 9
  monster() {
    const p = new Page("tent"), dim = dimmer(p), { rex, tipi, stella, anki } = tentNight(p, { asleep: false, beds: [["tipi", -2.5, 1.2, 0.5, 0.1], ["rex", -0.55, 1.5, 0.15, 0.1], ["stella", 1.65, 1.2, -0.35, 0.1], ["anki", 3.8, 0.9, -0.6, 0.1]] });
    dim(0.08); lamp(p, 0, 2.4, 5.8, 12).color.set("#a5b4ff");
    [rex, tipi, stella, anki].forEach((d) => d.snap({ worry: 0.8, wow: 0.5 }));
    const g = thought(p, 0.35, 3.3, -0.5, V(-2.1, 1.6, 1.2)), k = p.prop("koll", 0, 0, 0, 0.62), st = { fat: 1, hit: -9 };
    // the bubble hangs in front of the slanting roof
  const front = (o, n) => { o.renderOrder = n; o.material = o.material.clone(); o.material.transparent = true; p.trash.push(o.material); };
  g.children.forEach((o) => { front(o, 5); o.material.depthTest = false; });
  g.add(k); k.traverse((o) => { o.castShadow = o.receiveShadow = false; if (o.isMesh) { front(o, 6); o.material.emissive?.set("#8a5ad8"); o.material.emissiveIntensity = 0.3; } });
    p.tick((t) => {
      const u = t - st.hit, jump = u < 0.6 ? sin((u / 0.6) * PI) * 0.22 : 0, fat = 1 + 0.28 * smooth(5.4, 6.4, t); // Stella thinks of a big belly
      const w = 1 + sin(t * 3) * 0.03; k.scale.set(0.78 * fat * w, 0.78 / w, 0.5 * fat); k.position.set(0, -0.68 + jump, 0.5); k.rotation.set(0, sin(t * 1.1) * 0.35, sin(t * 2.2) * 0.07);
    });
    p.tap(k, () => { st.hit = p.t; sound.pop(); p.hearts(V(0.9, 3.6, 0.2), "♪", 2); [rex, tipi, stella, anki].forEach((d) => { d.set({ worry: 0.2, cheer: 0.3 }); p.at(p.t + 1.4, () => d.set({ worry: 0.6, cheer: 0 })); }); });
    p.at(1.2, () => tipi.set({ talk: 0.6 })).at(4.6, () => tipi.set({ talk: 0 })).at(5.2, () => stella.set({ talk: 0.6 })).at(8.4, () => stella.set({ talk: 0 }));
    p.tick((t) => { rex.look = t < 5 ? tipi.b.head : t < 8.6 ? stella.b.head : null; });
    return p.cam([-1.0, 2.5, 9.2, 0.2, 2.1, 0], [0.4, 2.35, 8.4, 0.35, 2.15, 0], 7, 37);
  },

  // ------------------------------------------------------------------ 10
  brave() {
    const p = new Page("tent"), dim = dimmer(p), room = p.prop("tentRoom"); room.traverse((o) => { o.castShadow = false; });
    dim(0.12); lamp(p, 1.4, 2.4, 4.6, 12).color.set("#b9c2ff"); p.shadowBox(5);
    const rex = p.dino("rex", { z: 0.4 }).snap({ worry: 0.9, wow: 0.3 }); rex.look = V(0, 1.6, 7);
    p.taps.pop();
    // tuks-tuks: a heart that beats, fast at first and slower with every breath. A breath: in 2 s, out 2.4 s
    const g = new THREE.Group(), geo = new THREE.ShapeGeometry(heartShape(), 24), mat = new THREE.MeshBasicMaterial({ color: "#ff4f7f", transparent: true, opacity: 0.95, fog: false, depthTest: false }); p.trash.push(geo, mat);
    const h = new THREE.Mesh(geo, mat); h.renderOrder = 5; g.add(h); rex.b.spine.add(g); g.position.set(0.02, 0.16, 0.52);
    const st = { b0: 3.4, breaths: 0, ph: 0, calm: 0 }, IN = 2, ALL = 4.8;
    const breath = (t) => { const u = t - st.b0; return u < 0 || u > ALL ? 0 : u < IN ? smooth(0, IN, u) : 1 - smooth(IN + 0.3, ALL, u); };
    p.tick((t, dt) => {
      const u = t - st.b0;
      if (u > ALL + 0.4) { st.breaths++; st.b0 = t; }
      st.calm = lerp(st.calm, min(1, st.breaths * 0.5 + (u > IN ? 0.25 : 0)), min(1, dt * 1.5)); st.ph += dt * lerp(2.5, 1.0, st.calm);
      const q = st.ph % 1, beat = sin(clamp(q / 0.22) * PI) + 0.6 * sin(clamp((q - 0.26) / 0.2) * PI); h.scale.setScalar(0.17 * (1 + 0.3 * beat));
      rex.want.worry = 0.9 * (1 - st.calm); rex.want.wow = 0.35 * (1 - st.calm); rex.want.shut = u > 0.4 && u < ALL - 0.6 ? 1 : 0; rex.want.puff = breath(t) * 0.8; rex.want.blow = u > IN + 0.3 && u < ALL - 0.5 ? 0.6 : 0; rex.want.wag = st.calm;
      if (u > IN + 0.4 && u < ALL - 0.7 && floor(t * 9) !== p.k) { p.k = floor(t * 9); const m = rex.b.head.localToWorld(V(0, -0.05, 0.95)), f = p.puff(m.x, m.y, m.z, 0.2, "#eaf6ff", 0.4); p.bits.push({ m: f, v: V((Math.random() - 0.5) * 0.5, 0.1, 1.6), spin: [0, 0], life: 1.1, air: 0.8 }); }
    });
    rex.extra = (R, d, t) => { const k = breath(t); d.body.scale.x *= 1 + 0.07 * k; d.body.scale.z *= 1 + 0.09 * k; d.body.scale.y *= 1 + 0.045 * k; R("armL", -0.2 - 0.5 * k, 0, 0.4 * k); R("armR", -0.2 - 0.5 * k, 0, -0.4 * k); };
    p.tap(rex.group, () => { if (p.t - st.b0 > ALL - 0.8 || p.t < 3.4) { st.b0 = p.t; } p.hearts(rex.headPos(), "❤️", 1); sound.puff(); });
    p.at(14.2, () => { rex.set({ cheer: 0.6 }); rex.hop(0.5); p.hearts(rex.headPos(), "❤️", 4); }).at(16, () => rex.set({ cheer: 0 }));
    return p.cam([0.9, 2.0, 7.0, 0, 1.4, 0], [0.2, 1.8, 5.2, 0, 1.32, 0.3], 6, 34);
  },

  // ------------------------------------------------------------------ 11
  tiptoe() {
    const p = new Page("night").meadow({ seed: 14, clear: 8, flowers: 20 });
    p.shadowBox(10); moonlight(p, -14, 13);
    const dim = dimmer(p); dim(0.72);
    for (const [x, z, s, r] of [[-5.5, -3.6, 1.0, 0.3], [6.4, -3.4, 1.1, -0.4]]) p.prop("oldTree", x, 0, z, s, r);
    for (const [x, z, s] of [[-1.2, -4.6, 1.8], [2.4, -4.2, 1.7], [-8, -4, 1.9]]) p.prop("tree", x, 0, z, s, x);
    const who = [["rex", 0, 1.5], ["tipi", -2.3, 1.1], ["stella", -4.6, 1.5], ["anki", -6.9, 1.1]].map(([n, dx, z], i) => { const d = p.dino(n, {}).snap({ walk: 0.7, wag: 0.1, worry: 0.6, wow: 0.3 }); walk(p, d, [-2.4 + dx, z], [3.6 + dx * 0.85, z], 0, 12, 0.6); d.pace = 0.75;
      p.tick((t) => { if (t < 12) d.group.position.y = abs(sin(t * 2.8 + i)) * 0.05; }); return d; });
    const li = torch(p, who[0], { z: 0, power: 70 }), g = who[0].group.position;
    p.tick((t) => li.at.set(g.x + 3.4 + sin(t * 0.9) * 0.8, 0.8 + (0.5 + 0.5 * sin(t * 0.7)) * 1.5, -1.2));
    who[0].look = li.now;
    // little ones that the light finds: they look out and hide again
    [["bush", 1.9, -0.9, 1.0], ["bush", 5.4, -0.6, 0.95], ["bush", -3.4, -1.0, 1.0]].forEach(([b, x, z, s], i) => {
      p.prop(b, x, 0, z, s, i * 2); const m = p.dino("mouse", { x, z: z + 0.1, size: 1.1 }).snap({ wow: 1 }); p.taps.pop();
      p.tick(() => { const near = abs(li.now.x - x) < 0.9 && li.now.y < 2 ? 1 : 0; m.up = lerp(m.up ?? 0, near, 0.09); m.group.position.y = lerp(-0.7, 0.78 * s, m.up); m.group.visible = m.up > 0.03; });
      p.spot(p.scene, x, 0.7, z, 0.6, () => sound.squeak());
    });
    p.at(1, () => who[0].set({ talk: 0.5 })).at(4, () => who[0].set({ talk: 0 }));
    return p.cam([-3.6, 2.1, 9.4, -2.8, 1.4, 0], [2.0, 2.2, 10.2, 2.2, 1.5, 0], 12, 36);
  },

  // ------------------------------------------------------------------ 12
  eyes() {
    const p = new Page("night").meadow({ seed: 26, clear: 9, flowers: 20 });
    p.shadowBox(9); moonlight(p, -14, 13);
    const dim = dimmer(p); dim(0.62);
    p.prop("oldTree", 2.5, 0, -1.7, 1.15, -0.12); p.prop("tree", 6.4, 0, -4.4, 1.8); p.prop("bush", 4.7, 0, -1.2, 1.1);
    const who = [["rex", -1.4, 1.3, 0.75], ["tipi", -3.4, 0.7, 0.95], ["anki", -3.6, 2.6, 1.0], ["stella", -5.4, 1.5, 1.0]].map(([n, x, z, turn]) => p.dino(n, { x, z, turn }).snap({ worry: 0.8, wow: 0.8, wag: 0 }));
    const li = torch(p, who[0], { z: -0.6, power: 90 }); li.at.set(-0.2, 0.3, 1.2); li.free = false;
    const Y = 2.75, face = [[2.12, Y], [2.92, Y]], eye = face.map(([x, y]) => [p.puff(x, y, -0.7, 0.95, "#ffe64a", 0.95), p.puff(x, y, -0.6, 0.42, "#fff7b0", 1), p.puff(x, y, -0.5, 0.26, "#20183a", 1)]);
    const bugs = Array.from({ length: 12 }, (_, i) => { const [x, y] = face[i % 2]; const glow = p.puff(x, y, -0.6, 0.4, "#ffe95a", 0, true), core = p.puff(x, y, -0.55, 0.13, "#fffbd0", 0); return { glow, core, x, y, i }; });
    let T = 5.2;
    who.forEach((d) => (d.look = V(2.5, Y, -0.5)));
    const show = () => { li.on = 1; if (p.t < T) T = p.t; };
    p.tick((t) => {
      const u = t - T, k = smooth(0, 0.9, u), blink = abs((t % 3.1) - 2.6) < 0.1 ? 0.15 : 1;
      li.at.set(lerp(-0.2, 2.5, smooth(-0.7, 0.1, u)), lerp(0.3, 2.3, smooth(-0.7, 0.1, u)), lerp(1.2, -0.9, smooth(-0.7, 0.1, u))); if (u > 1) li.free = true;
      eye.forEach((e, j) => e.forEach((m, n) => { m.material.opacity = (n ? 1 : 0.95) * (1 - smooth(0, 0.4, u)); m.scale.set([0.95, 0.42, 0.26][n], [0.95, 0.42, 0.26][n] * blink, 1); if (n === 2) m.position.x = face[j][0] + sin(t * 1.1) * 0.05 - 0.06; }));
      bugs.forEach(({ glow, core, x, y, i }) => { const a = t * (0.5 + (i % 4) * 0.12) + i * 1.9, r = 1.2 + (i % 5) * 0.45; core.position.set(lerp(x, 1.6 + cos(a) * r * 1.5, k), lerp(y, 2.3 + sin(a * 1.4) * r * 0.55, k), -0.5 + sin(a) * k); glow.position.copy(core.position); const b = smooth(0, 0.3, u) * (0.6 + 0.4 * sin(t * 4 + i * 2)); glow.material.opacity = 0.75 * b; core.material.opacity = b; });
    });
    p.at(1.2, () => { who[2].set({ talk: 0.8, open: 0.5 }); who[2].hop(0.4); }).at(4, () => who[2].set({ talk: 0, open: 0 }));
    p.tick((t) => { if (t > T + 0.8 && !p.ok) { p.ok = true; who.forEach((d) => d.set({ worry: 0, wow: 0, cheer: 0.8, wag: 1, open: 0.4 })); p.hearts(who[0].headPos(), "❤️", 4); p.at(t + 2.6, () => who.forEach((d) => d.set({ cheer: 0 }))); } });
    p.spot(p.scene, 2.5, Y, -0.6, 0.9, () => { show(); sound.chime(); });
    return p.cam([-0.4, 1.9, 8.8, 0.4, 1.6, 0], [0.1, 1.9, 9.4, 0.2, 1.7, 0], 6, 36);
  },

  // ------------------------------------------------------------------ 13
  hill() {
    const p = new Page("night").meadow({ seed: 21, clear: 11, flowers: 20 });
    p.shadowBox(12); p.stars(220);
    const dim = dimmer(p); dim(0.3);
    p.puff(3.4, 5.6, -30, 17, "#8fa0ff", 0.5, true); p.puff(3.6, 6.4, -41, 7, "#fff4cc", 1); // the moon behind makes it black
    const br = p.dino("bruuno", { x: 2.8, z: -2.8, turn: PI / 2 + 0.2, size: 1.9 }).snap({ sleep: 1, wag: 0 }), n = noise(p, { first: 1.4 });
    const black = new THREE.MeshBasicMaterial({ color: "#0b0f33", fog: false }); p.trash.push(black); // only its outline shows
  br.group.traverse((o) => { if (o.isMesh) o.material = black; });
  br.extra = (R, d) => { d.body.scale.y *= 1 + 0.07 * n.h - 0.03 * n.p; d.body.scale.x *= 1 + 0.03 * n.h; };
    for (const [x, z, s] of [[6.9, 0.2, 2.1], [8.8, 0.6, 2.2], [5.9, 1.2, 1.4], [9.9, -0.8, 2.4]]) p.prop("bush", x, 0, z, s, x); // the head is behind these
    n.each = () => { letters(p, V(3.4, 2.7, 1.0), ["H", "R", "R", "R"], 1.3); p.at(p.t + 1.75, () => letters(p, V(3.4, 2.5, 1.0), ["P", "S", "S", "S"], 0.9)); who.forEach((d, i) => p.at(p.t + 0.1 * i, () => d.hop(0.3))); };
    const who = [["rex", -3.6, 2.3, 0.95], ["tipi", -5.3, 1.6, 1.0], ["stella", -5.6, 3.2, 1.1], ["anki", -7.4, 2.4, 1.1]].map(([m, x, z, turn]) => { const d = p.dino(m, { x, z, turn }).snap({ worry: 0.9, wow: 0.9, wag: 0 }); d.look = V(2, 2.4, -1); return d; });
    lamp(p, -4.6, 2.6, 5.4, 7);
    const li = torch(p, who[0], { z: 1, power: 26, reader: false }); li.at.set(-1.4, 0, 2.6); p.tick((t) => li.at.x = -1.3 + sin(t * 9) * 0.08); // it trembles
    retap(p, [br], () => { sound.snore(); n.first = p.t; n.n = 0; });
    return p.cam([-3.0, 2.0, 10.6, -1.6, 1.5, 0], [-0.4, 2.3, 12.4, -0.2, 1.8, 0], 7, 37);
  },

  // ------------------------------------------------------------------ 14
  reveal() {
    const p = new Page("night").meadow({ seed: 21, clear: 11, flowers: 20 });
    p.shadowBox(12); moonlight(p, -14, 13);
    const dim = dimmer(p), br = p.dino("bruuno", { x: 5.2, z: -1.4, turn: -PI / 2 + 0.2, size: 1.5 }).snap({ sleep: 1, wag: 0.2 }), n = noise(p, { first: 2.6, period: 4 });
    const who = [["rex", -3.0, 2.2, 1.0], ["tipi", -4.7, 0.8, 1.0], ["stella", -5.6, 2.7, 1.1], ["anki", -7.0, 1.0, 1.1]].map(([m, x, z, turn]) => p.dino(m, { x, z, turn }).snap({ worry: 0.7, wow: 1, wag: 0 }));
    const li = torch(p, who[0], { z: 0.6, power: 120 }), nose = V(0, 0, 0);
    p.tick((t) => {
      dim(lerp(0.3, 0.85, smooth(1, 2, t))); br.b.head.localToWorld(nose.set(0, 0.1, 0.8)); li.at.set(lerp(-1.6, nose.x + 0.5, smooth(0.6, 1.3, t)), lerp(0, nose.y + 0.2, smooth(0.6, 1.3, t)), nose.z);
      who.forEach((d) => (d.look = br.b.head));
    });
    br.extra = (R, d) => { d.body.scale.y *= 1 + 0.05 * n.h; R("jaw", 0.42 * n.h + 0.12 * n.p); R("head", -0.12 * n.h); };
    n.each = () => { br.b.head.localToWorld(nose.set(0, 0.6, 0.9)); const at = nose.clone(); letters(p, at.clone().add(V(-0.4, 0.4, 0.6)), ["H", "R", "R", "R"], 1.2); p.at(p.t + 1.75, () => letters(p, at.clone().add(V(-0.4, 0.2, 0.6)), ["P", "S", "S", "S"], 0.8));
      p.at(p.t + 1.8, () => { for (let i = 0; i < 9; i++) p.bits.push({ m: p.puff(at.x - 0.4, at.y - 0.4, at.z + 0.2, 0.3, "#dfe8ff", 0.3), v: V(-2.6 - Math.random() * 1.5, 0.3 + Math.random() * 0.5, (Math.random() - 0.3)), spin: [0, 0], life: 1.2, air: 0.8 }); }); };
    retap(p, [br], () => { sound.snore(); n.first = p.t; n.n = 0; });
    p.at(1.6, () => { who.forEach((d) => { d.set({ worry: 0, open: 0.8 }); d.hop(0.5); }); p.hearts(who[0].headPos(), "!", 2); }).at(4.4, () => who.forEach((d) => d.set({ wow: 0, cheer: 0.7, open: 0.4, wag: 1 }))).at(7, () => who.forEach((d) => d.set({ cheer: 0 })));
    return p.cam([-2.6, 2.1, 10.4, -2.0, 1.4, 0], [-0.6, 2.7, 12.6, -0.4, 1.7, 0], 5, 37);
  },

  // ------------------------------------------------------------------ 15
  laugh() {
    const p = new Page("night").meadow({ seed: 21, clear: 11, flowers: 20 });
    p.shadowBox(12); moonlight(p, -14, 13);
    lamp(p, -1, 3, 6.5, 14);
    const br = p.dino("bruuno", { x: 3.0, z: -2.2, turn: -0.5, size: 1.2 }).snap({ sleep: 0.75 });
    const who = [["rex", -1.7, 1.6, 0.35], ["tipi", -4.0, 1.1, 0.6], ["stella", 0.7, 2.3, -0.1], ["anki", 5.0, 2.0, -0.6]].map(([m, x, z, turn]) => { const d = p.dino(m, { x, z, turn }).snap({ wag: 1 }); d.look = br.b.head; return d; });
    p.at(0.8, () => br.set({ sleep: 0, down: 0.7, wow: 1 })).at(2, () => { br.set({ talk: 0.7 }); br.look = who[0].b.head; }).at(4.6, () => { br.set({ talk: 0, wow: 0 }); go(); });
    // a good laugh shakes everybody
    let h = 0, want = 0;
    const go = () => { want = 1; p.dinos.forEach((d) => { d.look = null; d.set({ open: 0.8, cheer: 0.25, shut: 0 }); }); p.at(p.t + 5, () => { want = 0.35; }); };
    p.tick((t, dt) => { h += (want - h) * min(1, dt * 3); if (h > 0.5 && floor(t * 1.6) !== p.k) { p.k = floor(t * 1.6); const d = p.dinos[p.k % 5]; p.hearts(d.headPos().add(V(0, 0.4, 0.2)), ["Hi", "Ha", "Hii"][p.k % 3], 1); } });
    p.dinos.forEach((d, i) => { d.extra = (R, dd, t) => { const w = sin(t * 15 + i * 2) * h; dd.body.position.y += abs(w) * 0.05; dd.body.scale.y *= 1 + w * 0.025; R("head", -0.12 * h + w * 0.05, 0, sin(t * 2 + i) * 0.1 * h); R("jaw", (0.5 + 0.5 * w) * 0.1 * h); }; });
    retap(p, p.dinos, (d) => { d.hop(d === br ? 0.3 : 0.7); go(); sound.hop(); });
    return p.cam([-0.8, 1.8, 9.6, 0, 1.6, 0], [0.4, 2.4, 11.4, 0.3, 2.1, 0], 5, 37);
  },

  // ------------------------------------------------------------------ 16
  snuggle() {
    const p = new Page("night").meadow({ seed: 21, clear: 11, flowers: 20 });
    p.shadowBox(11); moonlight(p, -14, 13); lamp(p, -0.5, 2.6, 6.6, 12);
    const br = p.dino("bruuno", { x: 2.6, z: -2.0, turn: -PI / 2 + 0.05, size: 1.5 }).snap({ sleep: 1 });
    br.extra = (R, d, t) => { d.body.scale.y *= 1 + 0.03 * sin(t * 1.5); };
    const pil = ["pillowPink", "pillowBlue", "pillowYellow", "pillowPink"], beds = [["tipi", -1.0, 1.5, 0.35], ["rex", 1.3, 1.4, 0.15], ["stella", 3.5, 1.3, -0.15], ["anki", 5.8, 1.5, -0.35]];
    const who = beds.map(([m, x, z, turn], i) => {
      p.prop(pil[i], x + sin(turn) * 1.0, 0, z + cos(turn) * 1.0, 1.0, turn); const d = p.dino(m, {}).snap({ wag: 0.4 }), T = 0.4 + i * 0.6;
      walk(p, d, [x - 5.5, z + 1.4], [x, z], T, T + 2.6, turn); d.look = V(0, 1, 9);
      p.at(T + 3.4, () => { d.set({ open: 1.1, shut: 1 }); }).at(T + 4.6, () => { d.set({ open: 0, sleep: 1, shut: 0 }); });
      return d;
    });
    retap(p, p.dinos, (d) => p.hearts(d.headPos(), p.t > 7 ? "z" : "❤️", 2)); snore(p, p.dinos, 1.1);
    return p.cam([-0.6, 2.4, 10.6, 0.6, 1.3, 0], [2.0, 2.4, 11.2, 2.0, 1.4, 0], 8, 37);
  },

  // ------------------------------------------------------------------ 17
  lullaby() {
    const p = new Page("night").meadow({ seed: 21, clear: 12, flowers: 20 });
    p.shadowBox(13); moonlight(p, 10, 13); p.stars(160, [-30, 30, 5, 20, -40]); lamp(p, 0, 3, 8, 12);
    p.prop("tent", -6.6, 0, -4.2, 1.6, 0.6);
    const br = p.dino("bruuno", { x: 2.4, z: -2.2, turn: -PI / 2 + 0.05, size: 1.5 }).snap({ sleep: 1 }), n = noise(p, { first: 1.2 });
    br.extra = (R, d) => { d.body.scale.y *= 1 + 0.05 * n.h; R("jaw", 0.3 * n.h); };
    const who = [["tipi", -1.0, 1.4, 0.35], ["rex", 1.2, 1.4, 0.15], ["stella", 3.4, 1.2, -0.15], ["anki", 5.6, 1.4, -0.35]].map(([m, x, z, turn], i) => { p.prop(["pillowPink", "pillowBlue", "pillowYellow", "pillowPink"][i], x + sin(turn), 0, z + cos(turn), 1, turn); return p.dino(m, { x, z, turn }).snap({ sleep: 1 }); });
    // everybody rocks on Bruuno's breath, and the notes of the lullaby go up to the stars
    p.tick((t) => who.forEach((d, i) => { d.group.position.y = 0.05 * n.h; d.group.rotation.z = sin(t * 1.43 + i * 0.2) * 0.02; }));
    n.each = () => { const m = br.b.head.localToWorld(V(0, 0.9, 0.6)); ["♪", "♫", "♪"].forEach((c, i) => p.at(p.t + i * 0.45, () => { p.hearts(m.clone().add(V(-i * 0.3, i * 0.2, 0)), c, 1); p.bits.at(-1).float = 0.8; })); p.at(p.t + 1.9, () => who.forEach((d) => p.hearts(d.headPos(), "z", 1))); };
    const star = p.prop("star", 0, 0, -6, 0.001); p.tick((t) => { const u = (t % 6) - 2; star.visible = u > 0 && u < 1.6; star.position.set(-7 + u * 6, 8.4 - u * 1.7, -6); star.scale.setScalar(0.55 * (1 - smooth(1, 1.6, u)) + 0.001); star.rotation.z = -u * 5; if (star.visible) p.bits.push({ m: p.puff(star.position.x, star.position.y, -6.05, 0.3, "#ffe98a", 0.9, true), v: V(0, 0.2, 0), spin: [0, 0], life: 0.7, air: 1 }); });
    retap(p, p.dinos, (d) => { if (d === br) { sound.snore(); n.first = p.t; n.n = 0; } else p.hearts(d.headPos(), "z", 2); });
    return p.cam([1.0, 2.5, 10.4, 1.0, 1.4, 0], [-0.2, 3.6, 14.6, -0.1, 2.7, 0], 10, 37);
  },

  // ------------------------------------------------------------------ 18
  morning() {
    const p = new Page("morning").meadow({ seed: 21, clear: 11 });
    p.shadowBox(10);
    p.dino("bruuno", { x: 5.2, z: -3.6, turn: -PI / 2 + 0.1, size: 1.4 }).snap({ sleep: 1 });
    p.prop("tent", -6.0, 0, -3.8, 1.5, 0.6);
    const X = 0.35, Z = 2.1, S = 1.35, pil = p.prop("pillowPink", X, 0, Z, S, 0.15), m = p.dino("mouse", { x: X, y: 0.24 * S, z: Z - 0.05, turn: 0.35, size: 1.25 }).snap({ sleep: 1 }), n = noise(p, { first: 1.4, period: 4 });
    const who = [["rex", -1.55, 0.9, 0.7], ["tipi", -3.7, 1.0, 0.9], ["stella", 2.7, 0.6, -0.8], ["anki", 4.4, 1.9, -1.1]].map(([k, x, z, turn]) => { const d = p.dino(k, { x, z, turn }).snap({ wag: 0.5, wow: 0.5 }); return d; });
    const look = V(0, 1, 6); who.forEach((d) => (d.look = look));
    p.tick((t) => { const u = smooth(4.4, 5, t); look.set(lerp(sin(t * 1.6) * 6, X, u), lerp(1.4, 0.5, u), lerp(5, Z, u)); if (t > 4.4) who.forEach((d) => (d.want.down = d.name === "rex" ? 0.6 : 0.2)); });
    // so small, and so loud
    m.extra = (R, d) => { const k = 1 + 0.32 * n.h - 0.1 * n.p; d.body.scale.multiplyScalar(k); R("jaw", 0.6 * n.h); R("head", -0.25 * n.h); };
    p.tick((t) => { pil.scale.set(S * (1 + 0.05 * n.h), S * (1 - 0.12 * n.h), S * (1 + 0.05 * n.h)); who.forEach((d, i) => { d.group.position.x += sin(t * 40 + i) * 0.006 * n.h; }); });
    n.each = (i) => { const at = V(X, 0.75, Z + 0.2); letters(p, at, ["H", "R", "R", "R"], 0.62); p.at(p.t + 1.75, () => { letters(p, at, ["P", "S", "S", "S"], 0.5); }); if (i > 1) p.at(p.t + 0.4, () => who.forEach((d) => d.hop(0.35))); };
    p.at(5.2, () => who.forEach((d) => d.set({ wow: 1, open: 0.6 }))).at(8.4, () => { who.forEach((d) => d.set({ wow: 0, cheer: 0.8, open: 0.5 })); p.hearts(who[0].headPos(), "❤️", 4); }).at(11.5, () => who.forEach((d) => d.set({ cheer: 0 })));
    retap(p, [m], () => { sound.snore(); n.first = p.t; n.n = 0; });
    return p.cam([-1.4, 2.3, 9.8, -0.2, 1.3, 0], [0.4, 2.0, 7.9, 0.4, 1.2, 0.4], 7.5, 36);
  },

  // ------------------------------------------------------------------ 19
  end() {
    const p = new Page("dusk").meadow({ seed: 3, flowers: 45 });
    p.shadowBox(10); moonlight(p, -12, 15);
    p.prop("tent", -5.0, 0, -2.4, 1.6, 0.4); p.prop("oldTree", 7.0, 0, -4.0, 1.0, -0.3); fire(p, 1.6, 2.4, 0.75);
    p.dino("rex", { x: 0, z: 1.2 }).snap({ wave: 1, wag: 1, open: 0.4 }); p.dino("tipi", { x: -2.2, z: 0.9, turn: 0.35 }).snap({ wave: 1 }); p.dino("anki", { x: -4.5, z: 1.4, turn: 0.55 }).snap({ wave: 1 }); p.dino("stella", { x: 3.3, z: 0.6, turn: -0.4 }).snap({ wave: 1 });
    p.dino("bruuno", { x: 5.2, z: -3.4, turn: -0.5 }); p.dino("mouse", { x: -0.95, z: 2.7, turn: 0.1, size: 1.1 }).snap({ wave: 1, wag: 1 });
    // the three-eyed koll was there after all: it waves too
    const k = p.prop("koll", 6.4, 0, -1.4, 0.95, -0.4); let hit = -9;
    p.tick((t) => { const u = t - hit, look = smooth(3, 3.8, t % 9) * (1 - smooth(7.6, 8.4, t % 9)); k.position.x = lerp(9.4, 5.9, look); k.rotation.z = sin(t * 5) * 0.1; k.position.y = u < 0.7 ? sin((u / 0.7) * PI) * 0.8 : abs(sin(t * 5)) * 0.05; });
    p.tap(k, () => { hit = p.t; sound.pop(); p.hearts(k.position.clone().add(V(0, 1.6, 0.4)), "❤️", 4); });
    p.lift = -0.1;
    return p.cam([0, 1.9, 10.8, 0, 1.9, 0], [0, 2.2, 12.4, 0.2, 2.1, 0], 9, 35);
  },
};

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.95); s.bezierCurveTo(-1.5, 0.1, -0.95, 1.15, 0, 0.45); s.bezierCurveTo(0.95, 1.15, 1.5, 0.1, 0, -0.95);
  return s;
}

/** the torch lying on the tent floor, shining at the wall; a tap switches it off and on */
function torchOnFloor(p, from, to) {
  const st = { on: 1 }, o = p.prop("flashlight", from.x, from.y, from.z, 1.7), dir = to.clone().sub(from).normalize(), L = from.distanceTo(to);
  o.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
  const beam = beamCone(p, 0.1, 1.72, L - 0.6, 0.09), mat = beam.material; beam.position.copy(from).addScaledVector(dir, L / 2 + 0.3); beam.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
  const l = lamp(p, to.x, to.y, to.z + 1.6, 14);
  p.tick((t) => { mat.opacity = st.on ? 0.085 + sin(t * 3) * 0.008 : 0; l.intensity = st.on ? 14 : 0; });
  p.tap(o, () => { st.on = 1 - st.on; sound.tick(); });
  return st;
}
