// Printsess Frida loomaaias: every page is a function that sets up a little 3D scene and says what moves when.
import * as THREE from "three";
import { Page } from "./stage.js";
import { prop, many, tint, MATERIALS } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { Animal } from "./animals.js";
import { sound } from "./sound.js";
import { V, walk, room, bed, zzz } from "./places.js";

const { sin, cos, PI, max, min, abs } = Math;
const step = (a, b, x) => smooth(a, b, x);
// the same curves as in blender/zoo.py
const iceY = (x) => 0.95 * (1 - step(-0.55, 1.75, x)) - 0.12 * step(1.2, 2.1, x);
const BOUGH = new THREE.CatmullRomCurve3([[-3.7, 2.7, -0.1], [-2.6, 3.12, 0], [-1.2, 3.3, 0], [0.4, 3.24, 0], [2.0, 3.36, 0], [3.4, 3.0, -0.1]].map((q) => V(...q)));

// ---------------------------------------------------------------- helpers
const beast = (p, name, o) => new Animal(p, `zoo${name}`, o);
/** her hand goes to a place in the world: a vector or f(t) -> vector */
const w1 = V(0, 0, 0);
function grab(p, d, side, at) {
  const k = side === "L" ? 1 : -1;
  d.arm[side] = (t) => { const q = typeof at === "function" ? at(t) : at; d.body.updateWorldMatrix(true, false); d.body.worldToLocal(w1.copy(q)); return [w1.x * k, w1.y, w1.z]; };
  return d;
}
/** two people hold hands (side of the first, side of the second) at the height y */
function handInHand(p, a, sa, b, sb, y) {
  const m = V(0, 0, 0), g = (d, s) => d.group.localToWorld(V(s === "L" ? 0.3 : -0.3, 0.7, 0.02));
  const mid = () => { a.group.updateWorldMatrix(true, false); b.group.updateWorldMatrix(true, false); return m.addVectors(g(a, sa), g(b, sb)).multiplyScalar(0.5).setY(y + b.at.y); };
  grab(p, a, sa, mid); grab(p, b, sb, mid);
}
/** a sandy path along points [[x, z], ...] */
function path(p, pts, wide = 1.3, colour = "#f3dcae", edge = "#dfc08a", y = 0.012) {
  const C = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), n = 60, pos = [], col = [], ix = [], a = new THREE.Color(colour), b = new THREE.Color(edge);
  for (let i = 0; i <= n; i++) {
    const c = C.getPointAt(i / n), t = C.getTangentAt(i / n);
    [-1, -0.8, 0, 0.8, 1].forEach((k, j) => {
      const w = (wide / 2) * k * (1 + 0.07 * sin(i * 1.3 + j));
      pos.push(c.x - t.z * w, y + (abs(k) < 0.9 ? 0.004 : -0.008), c.z + t.x * w); const m = abs(k) > 0.9 ? b : a; col.push(m.r, m.g, m.b);
      if (i < n && j < 4) { const q = i * 5 + j; ix.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); }
    });
  }
  const S = C.getSpacedPoints(80); p.mown.push((x, z) => S.some((q) => Math.hypot(q.x - x, q.z - z) < wide * 0.52));
  return flat(p, pos, col, ix);
}
function flat(p, pos, col, ix, rough = 0.95) {
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ix); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }), o = p.add(new THREE.Mesh(g, m));
  o.receiveShadow = true; p.trash.push(g, m);
  return o;
}
/** an oval patch on the ground (sand, or water with rough 0.2) */
function patch(p, x, z, rx, rz, c0, c1, { y = 0.01, rough = 0.95 } = {}) {
  const pos = [x, y, z], a = new THREE.Color(c0), b = new THREE.Color(c1), col = [a.r, a.g, a.b], ix = [], n = 48;
  for (const [k, c] of [[0.86, a], [1, b]]) for (let i = 0; i < n; i++) { const w = (i / n) * PI * 2, q = k * (1 + 0.04 * sin(w * 5 + x)); pos.push(x + cos(w) * rx * q, y - (k === 1 ? 0.006 : 0), z + sin(w) * rz * q); col.push(c.r, c.g, c.b); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + n + j, 1 + i, 1 + n + j, 1 + n + i); }
  p.mown.push((a, b) => Math.hypot((a - x) / rx, (b - z) / rz) < 1);
  return flat(p, pos, col, ix, rough);
}
/** a row of fence from (x0, z0) to (x1, z1) */
function fence(p, x0, z0, x1, z1, s = 1) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = max(1, Math.round(L / (2 * s))), a = -Math.atan2(z1 - z0, x1 - x0);
  p.add(many("zooFence", Array.from({ length: n }, (_, i) => { const k = (i + 0.5) / n; return [lerp(x0, x1, k), 0, lerp(z0, z1, k), L / n / 2, a]; })));
}
/** a drop of water that flies: from a to b, `up` high */
let dropGeo, dropMat;
function drop(p, a, b, { up = 0.5, d = 0.7, s = 0.05, hit = null, colour = null } = {}) {
  if (p.bits.length > 260) return;
  dropGeo ??= new THREE.SphereGeometry(1, 8, 6); dropMat ??= new THREE.MeshStandardMaterial({ color: "#9fe0ff", emissive: "#3a9fe0", emissiveIntensity: 0.35, roughness: 0.15 });
  const o = p.add(new THREE.Mesh(dropGeo, dropMat)), A = a.clone(), B = b.clone(); let k = 0; o.scale.setScalar(s); o.position.copy(A);
  p.bits.push({ m: o, life: d + 0.05, own: [], step(dt) { k = min(1, k + dt / d); o.position.lerpVectors(A, B, k); o.position.y += 4 * k * (1 - k) * up; o.scale.set(s, s * 1.25, s); if (k >= 1 && o.visible) { o.visible = false; hit?.(B); } } });
}
const splash = (p, at, n = 14, r = 0.7, up = 0.8) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = r * (0.3 + Math.random() * 0.7); drop(p, at, V(at.x + cos(a) * q, 0.05, at.z + sin(a) * q), { up: up * (0.4 + Math.random() * 0.8), d: 0.5 + Math.random() * 0.35, s: 0.025 + Math.random() * 0.04 }); } };
/** rings that spread on water */
let ringGeo;
function ring(p, x, y, z, r = 0.7) {
  ringGeo ??= new THREE.RingGeometry(0.82, 1, 32).rotateX(-PI / 2);
  const m = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, depthWrite: false }), o = p.add(new THREE.Mesh(ringGeo, m)), life = 1.5; o.position.set(x, y, z);
  p.bits.push({ m: o, life, own: [m], step() { const k = 1 - this.life / life; o.scale.setScalar(0.08 + r * k); m.opacity = 0.6 * (1 - k); } });
}
/** soap bubbles that rise, wobble and burst when tapped */
let bubbleTex;
function bubbleMap() {
  if (bubbleTex) return bubbleTex;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 30, 64, 64, 60);
  r.addColorStop(0, "rgba(255,255,255,.05)"); r.addColorStop(0.72, "rgba(190,225,255,.22)"); r.addColorStop(0.86, "rgba(255,170,225,.6)"); r.addColorStop(0.95, "rgba(150,225,255,.9)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(42, 38, 13, 7, -0.8, 0, 7); g.fill(); g.beginPath(); g.arc(86, 90, 4, 0, 7); g.fill();
  bubbleTex = new THREE.CanvasTexture(c); bubbleTex.colorSpace = THREE.SRGBColorSpace; return bubbleTex;
}
function bubbles(p, n, [x0, x1], y, z, size = 0.2, start = 0) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.SpriteMaterial({ map: bubbleMap(), transparent: true, depthWrite: false, fog: false }), o = p.add(new THREE.Sprite(m)); p.trash.push(m);
    let t0 = start + i * 0.55 - (start ? 0 : 6), x = lerp(x0, x1, (i * 0.618) % 1), sz = size * (0.55 + ((i * 0.37) % 1) * 0.9), gone = false;
    p.tick((t) => {
      let k = (t - t0) / 6.5; if (k > 1) { t0 = t; k = 0; gone = false; x = lerp(x0, x1, Math.random()); }
      o.visible = k > 0 && !gone; if (!o.visible) return;
      o.position.set(x + sin(t * 1.1 + i) * 0.18, y + k * 2.6, z + 0.25 * sin(i * 2.1)); const q = sz * min(1, k * 9) * (1 + 0.05 * sin(t * 4 + i)); o.scale.set(q, q * (2 - (1 + 0.05 * sin(t * 4 + i))), 1); m.opacity = min(1, (1 - k) * 6);
    });
    p.tap(o, () => { if (gone) return; gone = true; sound.pop(); p.glitter(o.position, 10, 0.8); });
  }
}
/** many-coloured balloons on strings; a tap makes one bob */
function balloon(p, x, y, z, colour, s = 1, parent = null) {
  const b = prop("zooBalloon"), g = new THREE.Group(); g.add(b); p.trash.push(...tint(b, colour)); (parent ?? p.scene).add(g); g.position.set(x, y, z); g.scale.setScalar(s);
  let t0 = -9; p.tick((t) => { g.rotation.z = 0.08 * sin(t * 1.3 + x * 3) + 0.5 * sin((t - t0) * 9) * max(0, 1 - (t - t0)); g.rotation.x = 0.06 * sin(t * 1.1 + x); });
  p.tap(g, () => { t0 = p.t; sound.squeak(); p.glitter(g.localToWorld(V(0, 1.1, 0)), 12); });
  return g;
}
const signs = (p, n, x, z, a = 0, s = 1.1) => { const o = p.prop(`zooSign${n}`, x, 0, z, s, a); let t0 = -9; p.tick((t) => { o.rotation.z = 0.12 * sin((t - t0) * 12) * max(0, 1 - (t - t0)); }); p.tap(o, () => { t0 = p.t; sound.knock(); p.glitter(V(x, 1.3 * s, z + 0.1), 10); }); return o; };
/** the ice cream melts away as it is eaten: hand to the mouth and down again */
const licking = (p, d, side, cone, every = 4.4) => { p.tick((t) => { const c = ((t + d.seed * 1.7) % every) / every, u = smooth(0.1, 0.3, c) * (1 - smooth(0.6, 0.78, c)); d.arm[side] = [lerp(0.17, 0.045, u), lerp(0.72, 0.815, u), lerp(0.26, 0.29, u)]; d.want.chew = c > 0.3 && c < 0.6 ? 0.6 : 0; }); return cone; };
const laughAll = (list, k = 1) => list.forEach((d) => d.set({ laugh: k }));
/** the zoo's green ground with far trees */
const garden = (light, o = {}) => { const p = new Page(light).meadow({ clear: 8, flowers: 80, ...o }); p.lawn = []; p.scene.traverse((q) => q.isInstancedMesh && p.lawn.push(q)); p.mown = []; return p; };
/** no grass or flowers where there is a path, sand or a blanket: takes away what stands inside p.mown, a list of (x, z) -> true */
function mow(p) {
  const m = new THREE.Matrix4(), c = p.camera, at = c.stops ? c.stops.map((q) => q.slice(1)) : [c.from, c.to];
  const seen = (x, z) => at.some(([cx, , cz, lx, , lz]) => { const d = cz - z, mid = cx + ((lx - cx) / (lz - cz || -1)) * -d; return abs(x - mid) < d * 0.68 + 2.5; }); // nor any trees beside the picture
  for (const q of p.lawn ?? []) {
    let n = 0;
    for (let i = 0; i < q.count; i++) { q.getMatrixAt(i, m); const x = m.elements[12], z = m.elements[14]; if (seen(x, z) && !p.mown.some((f) => f(x, z))) q.setMatrixAt(n++, m); }
    q.count = n;
  }
  // hair, manes and the crowd's trinkets throw no shadow of their own: the head under them does
  for (const d of p.dinos) d.group.traverse((o) => { if (o.isMesh && ![MATERIALS.skin, MATERIALS.satin, MATERIALS.velvet].includes(o.material)) o.castShadow = false; });
  return p;
}
const fam = (p, o) => Object.fromEntries(Object.entries(o).map(([n, [x, z, turn = 0, y = 0]]) => [n, p.girl(n, { x, y, z, turn, lo: n === "frida" })]));

export const PAGES = {
  // ------------------------------------------------------------------ 0
  cover() {
    const p = garden("day", { seed: 5, clear: 9 }); p.shadowBox(7.5, 0, -0.5);
    path(p, [[0, 6], [0, 2], [0, -2], [0.6, -6], [3, -11]], 3.0);
    const gate = p.prop("zooGate", 0, 0, -1.7, 1.0); p.tap(gate, () => { sound.chime(); for (const x of [-1.5, 0, 1.5]) p.glitter(V(x, 4, -1.4), 14, 1.5); });
    p.prop("hedge", -4.1, 0, -1.8, 1.15); p.prop("hedge", 4.3, 0, -1.8, 1.15); p.prop("hedge", -6.4, 0, -1.8, 1.15); p.prop("hedge", 6.6, 0, -1.8, 1.15);
    const gi = beast(p, "Giraffe", { x: 5.0, z: -3.1, turn: -0.5, size: 1.12 }), el = beast(p, "Elephant", { x: -4.4, z: -3.4, turn: 0.45, size: 1.1 }), mo = beast(p, "Monkey", { x: -0.2, y: 2.62, z: -1.55, turn: 0.1, size: 0.85 }).snap({ hang: 1, laugh: 0.6 });
    const pe = beast(p, "Penguin", { x: -3.5, z: 0.35, turn: 0.35, size: 0.95 }), go = beast(p, "Goat", { x: 3.35, z: 0.45, turn: -0.5, size: 1.05 });
    const { isa, ema, uku, frida } = fam(p, { isa: [-1.95, 0.1, 0.12], ema: [1.75, 0.1, -0.12], uku: [-0.85, 0.75, 0.05], frida: [0.45, 0.9] });
    isa.arms("rest", "wave").snap({ laugh: 0.3 }); ema.arms("wave", "rest").snap({ laugh: 0.3 }); uku.arms("up").snap({ laugh: 0.8 }); frida.arms("dress", "wave").snap({ laugh: 0.5 });
    gi.look = frida.b.head; el.look = uku.b.head;
    balloon(p, 2.9, 2.0, -1.2, "#ff6fae", 1.1); balloon(p, 3.15, 2.0, -1.25, "#ffd23f", 1.0).rotation.y = 1; balloon(p, -2.9, 2.0, -1.2, "#5fb8ff", 1.1);
    p.at(2.4, () => { frida.twirl(); el.set({ trunkUp: 1 }); }).at(3.6, () => { mo.set({ laugh: 1 }); pe.set({ cheer: 1 }); }).at(5, () => { frida.arms("up").hop(0.35); go.hop(0.35); go.set({ open: 0.8 }); }).at(6.2, () => { go.set({ open: 0 }); pe.set({ cheer: 0 }); el.set({ trunkUp: 0 }); frida.arms("dress", "wave"); }).at(8, () => mo.set({ laugh: 0.5 }));
    p.tick((t) => { mo.group.rotation.z = 0.12 * sin(t * 2.2); if (t % 2.1 < 0.03) uku.hop(0.25); if (t > 9 && (t % 6) < 0.03) { el.set({ trunkUp: 1 }); p.at(t + 2, () => el.set({ trunkUp: 0 })); } });
    p.butterflies(2, 0, 2.0, 0.6, 3.2);
    p.lift = -0.13; // a title page: the words are at the top
    return p.cam([1.6, 1.9, 13.2, 0, 2.15, 0], [0, 1.7, 11.4, 0, 2.05, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 1
  wake() {
    const p = new Page("room"); room(p, "roomBed");
    p.prop("rug", -0.4, 0.01, 1.9, 1.15);
    const B = bed(p, -1.75, 0, -0.75, "frida", { sleep: 1 }), frida = B.girl;
    p.prop("nightstand", 0.35, 0, -1.45, 1.05); const crown = p.prop("crownFrida", 0.35, 0.66, -1.42, 1); p.jewels(crown, 3); p.tap(crown, () => { sound.chime(); p.glitter(crown.position.clone().add(V(0, 0.15, 0)), 18); });
    p.prop("toybox", 3.75, 0, -1.6, 1, -0.3); p.prop("stool", 1.45, 0, -1.75, 1.0);
    const ted = p.prop("teddy", 1.45, 0.44, -1.75, 1.1, 0.1); p.tap(ted, () => { sound.squeak(); p.hearts(ted.position.clone().add(V(0, 0.4, 0))); });
    p.sunSprite.position.y = 1.6; p.tick((t) => { p.sunSprite.position.y = lerp(1.6, 3.7, smooth(0, 3.5, t)); });
    const q0 = frida.group.quaternion.clone(), p0 = frida.group.position.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2 - 0.85, 0)), p1 = V(-0.62, 0.62, 0.0);
    p.at(1.0, () => frida.set({ sleep: 0 }));
    p.tick((t) => {
      const k = smooth(1.3, 2.3, t);
      frida.group.quaternion.slerpQuaternions(q0, q1, k); frida.group.position.lerpVectors(p0, p1, k); frida.lying = k < 0.5; frida.want.slide = k > 0.02 ? 1 : 0;
      B.blanket.position.x = 0.16 * k; B.blanket.scale.y = 1 - 0.12 * k; if (k > 0.05) frida.now.slide = max(frida.now.slide, k);
    });
    p.at(2.3, () => frida.set({ yawn: 1 }).arms("stretch")).at(4.2, () => frida.set({ yawn: 0, wow: 0.5 }).arms("lap", "cheek")).at(5.2, () => { frida.look = V(0.6, 2.6, 0.4); frida.set({ wow: 0, laugh: 0.8 }); }).at(8, () => frida.arms("up").set({ laugh: 1 })).at(10, () => frida.arms("lap", "wave").set({ laugh: 0.5 }));
    // what she thinks of: small clouds with animals
    for (const [i, [x, y, s]] of [[-1.15, 1.85, 0.05], [-0.72, 1.95, 0.085]].entries()) { const c = thought(p, x, y, 0.2, s, 4.4 + i * 0.35); c.position.z = 0.3; }
    thought(p, 0.45, 1.98, 0.1, 0.72, 5.1, (g) => { const gi = beast(p, "Giraffe", { size: 0.24, turn: 0.25 }), el = beast(p, "Elephant", { size: 0.25, turn: 0.35 }); g.add(gi.group, el.group); gi.at.set(0.28, 0.08, 0.05); el.at.set(-0.3, 0.08, 0.05); p.at(7.5, () => el.set({ trunkUp: 1 })).at(10, () => el.set({ trunkUp: 0 })).at(12, () => { el.set({ trunkUp: 1 }); gi.set({ laugh: 1 }); }); });
    return p.cam([-1.9, 1.7, 5.4, -1.6, 1.05, -0.6], [0.0, 1.85, 8.1, -0.05, 1.62, -0.6], 5, 34);
  },

  // ------------------------------------------------------------------ 2
  family() {
    const p = garden("day", { seed: 12, castle: [-5.8, 0, -12, 1.05, 0.3], clear: 9 }); p.shadowBox(7.5);
    path(p, [[-14, -1.4], [-6, 0.4], [0, 0.5], [6, 0.5], [14, -1.5]], 2.6);
    for (const [x, z] of [[-1.5, -2.6], [4.6, -2.7]]) p.prop("lamp", x, 0, z); p.prop("hedge", 1.6, 0, -2.9, 1.1);
    p.prop("bench", -3.1, 0, -0.75, 1.15); const bagAt = V(-2.75, 0.52, -0.62);
    const { ema, isa, uku, frida } = fam(p, { ema: [-2.2, 0.35, -0.55], isa: [0.4, 0.05, 0.2], uku: [1.35, 0.45, -0.1], frida: [-0.9, 0.75, 0.1] });
    // first the bag is packed on the bench
    const bag = p.prop("zooBag", bagAt.x, bagAt.y, bagAt.z, 1.25, 0.3), T = 4.8, X0 = -2.0;
    p.tap(bag, () => { sound.munch(); p.hearts(bag.getWorldPosition(V(0, 0, 0)).add(V(0, 0.5, 0))); });
    ema.group.rotation.y = -0.75; ema.look = bag; ema.snap({ down: 0.4 });
    const sw = prop("sandwich"), it = ema.hold("R", sw, { size: 1.0, at: [0, -0.05, 0.02] });
    grab(p, ema, "R", (t) => { const k = smooth(0.2, 1.1, t) * (1 - smooth(1.5, 2.2, t)) + smooth(2.6, 3.2, t) * (1 - smooth(3.5, 4, t)); return V(lerp(-2.15, -2.72, k), lerp(1.0, 1.16, sin(k * PI) * 0.8 + k * 0.2), lerp(0.35, -0.45, k)); });
    p.tick((t) => { sw.visible = t < 1.4 || (t > 2.2 && t < 3.4); });
    frida.look = bag; frida.arms("clap").snap({ laugh: 0.5 }); uku.arms("up").snap({ laugh: 0.6 }); isa.look = uku.b.head; isa.arms("rest", "wave").snap();
    p.at(3.0, () => { isa.arms("rest"); handInHand(p, isa, "L", uku, "R", 0.66); isa.look = null; }).at(3.6, () => { frida.look = null; frida.arms("rest", "wave"); ema.look = null; ema.set({ down: 0 }); });
    // then everybody walks to the right
    const go = [[isa, 0.4, 0.05, 2.0], [uku, 1.35, 0.45, 2.9], [frida, -0.9, 0.75, 0.55], [ema, -2.2, 0.35, -1.0]], END = 16;
    let took = false;
    p.tick((t) => {
      const k = clamp((t - T) / (END - T));
      for (const [d, x0, z0, dx] of go) {
        const w = k > 0 && k < 1; d.want.walk = w ? 1 : 0; d.at.x = lerp(x0, x0 + 3.6, k); d.at.z = z0;
        const a0 = d === ema ? -0.75 : d.turn0 ?? (d.turn0 = d.group.rotation.y); d.group.rotation.y = lerp(lerp(a0, 1.12, smooth(T - 0.7, T, t)), 0.2, smooth(END, END + 0.7, t));
      }
      uku.pace = 1.35; frida.pace = 1.1;
      if (t > 4.2 && !took) { took = true; ema.drop(it); ema.hold("L", bag, { size: 0.98, at: [0, -0.62 * 0.98, 0] }); bag.position.set(0, 0, 0); ema.arms("rest"); p.hearts(ema.headPos(), "❤️", 2); }
    });
    p.at(4.7, () => frida.arms("rest")).at(7.5, () => { frida.set({ laugh: 1 }); frida.arms("up"); }).at(9.5, () => frida.arms("rest")).at(11, () => uku.set({ laugh: 1 })).at(13, () => frida.hop(0.25));
    p.butterflies(2, 2, 2.2, -0.5, 2.6);
    return p.tour([[0, -1.6, 1.75, 7.0, -1.2, 1.25, 0], [3.4, -1.3, 1.75, 7.2, -0.9, 1.3, 0], [6.5, 0.4, 1.9, 9.2, 0.6, 1.5, 0], [16, 3.2, 1.9, 9.2, 3.0, 1.5, 0], [17, 3.2, 1.9, 9.2, 3.0, 1.5, 0]], 34);
  },

  // ------------------------------------------------------------------ 3
  gate() {
    const p = garden("day", { seed: 22, clear: 10, flowers: 60 }); p.shadowBox(8, 0, -0.5);
    path(p, [[0, 7], [0, 2], [0, -2.5], [1.5, -6], [5, -11]], 3.2); path(p, [[-9, 1.6], [-3, 1.2], [3, 1.2], [9, 1.6]], 2.4, "#f3dcae", "#dfc08a", 0.008);
    const gate = p.prop("zooGate", 0, 0, -2.2, 1.1); p.tap(gate, () => { sound.toot(); for (const x of [-1.6, 0, 1.6]) p.confetti(V(x, 4.4, -1.8), 14, 2.4); });
    for (const x of [-4.4, -6.8, 4.5, 6.9]) p.prop("hedge", x, 0, -2.3, 1.2);
    const el = beast(p, "Elephant", { x: 1.1, z: -8.2, turn: 0.1, size: 1.0 }), gi = beast(p, "Giraffe", { x: -4.6, z: -5.2, turn: 0.5, size: 1.15 });
    const F = [["mia", -4.9, 0.0, 0.55], ["lenna", -3.75, -0.55, 0.4], ["eliise", 3.75, -0.5, -0.4], ["kertu", 4.9, 0.05, -0.55]].map(([n, x, z, a]) => p.girl(n, { x, z, turn: a, lo: true }).snap({ laugh: 0.5 }));
    // the fullest page: the friends and the animals behind the gate throw no real shadows, a darker spot on the grass does
    for (const d of [...F, el, gi]) d.group.traverse((o) => { o.castShadow = false; }); for (const d of F) patch(p, d.at.x + 0.08, d.at.z - 0.04, 0.5, 0.26, "#62b04c", "#7cc95c", { y: 0.02 });
    F[0].arms("rest", "wave"); F[1].arms("up"); F[2].arms("hold", "wave"); F[3].arms("up");
    const bl = balloon(p, 0, 0, 0, "#b98cff", 1); F[2].hold("L", bl, { at: [0, 0, 0] }); const b2 = balloon(p, 0, 0, 0, "#ff6fae", 1); F[0].arms("hold", "wave").hold("L", b2, {});
    const { isa, uku, ema, frida } = fam(p, { isa: [-2.0, 0.55, 0.2], ema: [2.15, 0.55, -0.2], uku: [-0.75, 1.35, 0.1], frida: [0.75, 1.15, -0.05] });
    isa.arms("wave", "rest").snap({ laugh: 0.3 }); ema.arms("rest").snap({ laugh: 0.3 }); ema.hold("L", prop("zooBag"), { size: 0.98, at: [0, -0.6, 0] }); uku.arms("up").snap({ laugh: 1 }); frida.arms("dress").snap({ laugh: 0.5 });
    isa.look = ema.look = uku.b.head;
    p.tick((t) => { if (t % 0.95 < 0.03) uku.hop(0.42); });
    p.at(2, () => uku.set({ talk: 1 })).at(3.2, () => { frida.arms("up").hop(0.3); }).at(5, () => { frida.arms("rest", "wave"); uku.arms("up", "point"); el.set({ trunkUp: 1 }); }).at(7, () => { F[1].hop(0.25); F[3].hop(0.25); uku.arms("up"); }).at(9, () => { ema.arms("rest", "wave"); el.set({ trunkUp: 0 }); }).at(11, () => { frida.twirl(); el.set({ trunkUp: 1 }); });
    return p.cam([0.8, 2.3, 13.2, 0, 2.0, 0], [0, 1.95, 10.4, 0, 1.8, 0], 8, 34);
  },

  // ------------------------------------------------------------------ 4
  giraffe() {
    const p = garden("day", { seed: 31, clear: 9.5 }); p.shadowBox(7.5, 0.5, 0);
    const tree = p.prop("zooTree", 4.3, 0, -1.62, 1.06, 0.1);
    const gi = beast(p, "Giraffe", { x: 0.95, z: -1.9, turn: 1.18, size: 1.06, onTap: (g) => { g.set({ laugh: 1 }); p.at(p.t + 1.3, () => g.set({ laugh: 0 })); sound.munch(); p.hearts(g.headPos()); } });
    fence(p, -7, 0.35, 7, 0.35); signs(p, "Giraffe", 2.75, 0.95, -0.2); p.prop("zooRock", -4.3, 0, -2.6, 1.1); p.prop("bush", 7, 0, -0.6, 1);
    path(p, [[-9, 1.6], [0, 1.7], [9, 1.6]], 2.2);
    const { isa, uku, frida, ema } = fam(p, { ema: [-4.3, 1.1, 0.8], isa: [-3.15, 1.0, 0.8], uku: [-2.05, 1.75, 0.8], frida: [-1.05, 1.35, 0.55] });
    for (const d of [isa, uku, frida, ema]) d.look = gi.b.head;
    isa.arms("rest", "point").snap(); ema.arms("cheek", "rest").snap({ laugh: 0.2 }); uku.arms("up").snap({ wow: 0.8 }); frida.arms("rest", "point").snap({ wow: 0.6 });
    // she stretches her neck to the tree, bites off a twig and chews it
    const tw = prop("zooTwig"); gi.b.head.add(tw); tw.position.set(0.0, 0.06, 0.62); tw.rotation.set(0, -1.6, -0.25); const T = 6.4, leaf = V(0, 0, 0);
    const twigs = prop("zooTwig"); p.add(twigs); twigs.position.set(3.08, 2.99, -1.16); twigs.rotation.set(0, 0, 0.12); twigs.scale.set(-1.8, 1.8, 1.8); // mirrored: it grows to the left
    gi.look = twigs; let rustle = -9;
    p.tick((t) => {
      const c = t % T, r = smooth(0.4, 1.9, c) * (1 - smooth(2.5, 3.4, c)); gi.set({ open: c > 1.5 && c < 2.35 ? 1 : 0, chew: c > 2.6 && c < 6 ? 1 : 0 });
      tw.visible = c > 2.3 && c < 5.4; tw.scale.setScalar(1.7 * (1 - 0.75 * smooth(2.9, 5.3, c))); twigs.visible = c < 2.3 || c > 5.6; { const k = 1.8 * (c > 5.6 ? max(0.01, smooth(5.6, 6.2, c)) : 1); twigs.scale.set(-k, k, k); }
      gi.reach = r; gi.look = c < 2.6 ? twigs : c > 3.2 ? frida.b.head : twigs;
      if (c > 2.28 && c < 2.33) { rustle = t; twigs.getWorldPosition(leaf); for (let i = 0; i < 9; i++) drop2(p, leaf); }
      tree.rotation.z = 0.03 * sin((t - rustle) * 16) * max(0, 1 - (t - rustle));
    });
    gi.extra = (R) => { const r = gi.reach ?? 0; R("neck1", 0.1 * r); R("neck2", 0.12 * r); R("neck3", 0.05 * r); R("head", -0.1 * r); };
    p.tap(tree, () => { rustle = p.t; sound.puff(); for (let i = 0; i < 12; i++) drop2(p, V(4 + Math.random() * 1.6, 3.2, -1.2)); });
    p.at(2.4, () => { laughAll([isa, frida, ema], 0.8); uku.set({ wow: 0, laugh: 1 }).hop(0.3); frida.set({ wow: 0 }); }).at(4, () => { frida.arms("clap"); isa.arms("hip", "rest"); }).at(6.6, () => { frida.arms("rest", "reach").set({ laugh: 0.4 }); uku.arms("rest", "wave"); }).at(9, () => { uku.arms("up").hop(0.3); frida.arms("clap").set({ laugh: 1 }); });
    return p.tour([[0, -1.6, 1.9, 9.4, -0.6, 1.9, 0], [2.0, 1.6, 2.6, 10.4, 1.4, 2.35, 0], [5, 1.2, 2.5, 10.6, 1.1, 2.3, 0], [9, 0.3, 2.3, 11.2, 0.4, 2.15, 0], [10, 0.3, 2.3, 11.2, 0.4, 2.15, 0]], 34);
  },

  // ------------------------------------------------------------------ 5
  elephant() {
    const p = garden("day", { seed: 41, clear: 9.5 }); p.shadowBox(7.5);
    patch(p, -1.5, -1.6, 5.2, 2.6, "#f0d8a4", "#cdd48a"); const pool = p.prop("zooPool", -0.12, 0.0, 0.0, 0.62, -0.1);
    p.prop("zooRock", -5.2, 0, -2.2, 1.5, 0.4); p.prop("zooRock", -5.6, 0, 0.4, 0.8, 2); signs(p, "Elephant", -3.95, 1.75, 0.25);
    fence(p, 2.05, -3.3, 2.05, 0.9); fence(p, -7.6, 1.45, -1.9, 1.45);
    path(p, [[3.6, -9], [4.3, -3], [4.2, 1], [4.6, 7]], 3.4);
    const el = beast(p, "Elephant", { x: -1.75, z: -1.35, turn: 0.86, size: 1.12, onTap: () => { t0 = p.t - 3.0; sound.toot(); } });
    const { isa, uku, frida, ema } = fam(p, { isa: [3.55, 0.45, -0.75], uku: [2.95, 1.35, -0.8], frida: [4.55, 1.2, -0.7], ema: [5.75, 0.0, -0.75] });
    for (const d of [isa, frida, ema, uku]) d.look = el.b.head; uku.arms("up", "point").snap({ wow: 0.5 }); isa.arms("hip", "rest").snap({ laugh: 0.2 }); frida.arms("cheek", "rest").snap({ wow: 0.5 }); ema.arms("rest").snap({ laugh: 0.2 });
    let t0 = 0, next = 0; const T = 8.4, a = V(0, 0, 0), b = V(0, 0, 0);
    p.tick((t) => {
      const c = (t - t0) % T, dr = c > 0.1 && c < 2.6, sp = c > 3.0 && c < 6.0;
      el.set({ drink: dr ? 1 : 0, spray: c > 2.7 && c < 6.1 ? 1 : 0, flap: sp ? 1 : 0, laugh: sp ? 1 : 0 });
      if (dr && c > 0.7 && t > next) { next = t + 0.55; el.spot("trunk5", 0, -0.05, 0.1, a); ring(p, a.x, 0.06, a.z, 0.5); }
      if (sp && c > 3.15 && t > next) { next = t + 0.035; el.spot("trunk5", 0, -0.02, 0.16, a); for (let i = 0; i < 2; i++) { b.set(lerp(-1.6, 3.6, Math.random()), 0.03, lerp(-0.6, 1.7, Math.random())); drop(p, a, b, { up: 0.9 + Math.random() * 0.8, d: 0.85 + Math.random() * 0.4, s: 0.04 + Math.random() * 0.04 }); } }
    });
    // Uku squeals and runs behind Dad, then peeps out
    const HIDE = [[2.95, 1.35], [4.0, 1.25], [4.35, 0.25], [3.95, -0.35]], C = new THREE.CatmullRomCurve3(HIDE.map(([x, z]) => V(x, 0, z)));
    p.tick((t) => { const k = smooth(3.7, 5.2, t); C.getPointAt(k, a); uku.at.set(a.x, 0, a.z); uku.want.run = k > 0.01 && k < 0.98 ? 1 : 0; if (k > 0.01 && k < 0.98) { C.getTangentAt(k, b); uku.group.rotation.y = Math.atan2(b.x, b.z); } else if (k >= 0.98) { uku.group.rotation.y = -0.55; uku.at.x = 3.95 + 0.3 * smooth(5.8, 6.4, t) * (0.72 + 0.28 * sin(t * 1.6)); } });
    p.at(3.2, () => { uku.set({ laugh: 1, wow: 0 }).arms("up").hop(0.3); frida.set({ laugh: 1, wow: 0 }).arms("up"); ema.set({ laugh: 0.8 }).arms("out"); isa.set({ laugh: 1 }); }).at(5.2, () => { uku.arms("hold", "hold"); isa.look = uku.b.head; }).at(6, () => { frida.arms("clap"); uku.arms("rest", "wave"); }).at(9, () => { frida.arms("dress").set({ laugh: 0.4 }); isa.look = el.b.head; isa.arms("hip", "point"); }).at(11.5, () => { frida.arms("up").set({ laugh: 1 }); });
    p.tap(pool, () => { sound.splat(); splash(p, V(0, 0.1, 0.1), 18); });
    return p.tour([[0, -0.9, 1.9, 8.4, -0.6, 1.35, 0], [2.6, -0.4, 1.9, 8.8, -0.1, 1.5, 0], [4.2, 1.0, 2.1, 10.6, 1.0, 1.65, 0], [12, 1.2, 2.1, 10.4, 1.2, 1.6, 0]], 34);
  },

  // ------------------------------------------------------------------ 6
  lion() {
    const p = garden("gold", { seed: 51, clear: 10.5, flowers: 40 }); p.shadowBox(8.5, 0.5, -1.5);
    patch(p, 1.6, -6.2, 8.5, 3.0, "#f4d79a", "#d8cf86"); p.prop("zooLionRock", 2.0, 0, -5.6, 1.15, -0.05); p.prop("zooTree", 6.1, 0, -7.0, 1.05, 2.2); p.prop("zooRock", -3.6, 0, -6.6, 1.5);
    // a wide ditch full of water and a fence: he is far away
    { const pos = [], col = [], ix = [], a = new THREE.Color("#3f9fe0"), b = new THREE.Color("#9fe4f4"), c = new THREE.Color(); for (let i = 0; i <= 60; i++) { const x = -15 + i * 0.5; [-3.45, -2.9, -2.2, -1.6].forEach((z, j) => { pos.push(x, 0.02, z + 0.12 * sin(i * 0.7)); c.copy(j === 1 || j === 2 ? a : b).toArray(col, col.length); if (i < 60 && j < 3) { const q = i * 4 + j; ix.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); } }); } flat(p, pos, col, ix, 0.18); }
    p.add(many("zooRock", Array.from({ length: 18 }, (_, i) => [-10 + i * 1.2, -0.12, -3.6 + 0.12 * sin(i * 2), 0.42 + 0.14 * sin(i * 1.7), i * 1.3]), { shadow: false }));
    fence(p, -8, -0.75, 8, -0.75); path(p, [[-9, 0.9], [0, 1.0], [9, 0.9]], 2.6); signs(p, "Lion", 2.65, -0.25, -0.2);
    const li = beast(p, "Lion", { x: 2.0, y: 0.81, z: -5.0, turn: -0.42, size: 1.35, onTap: (l) => { l.set({ yawn: 1 }); p.at(p.t + 2, () => l.set({ yawn: 0 })); sound.purr(); } });
    const { isa, uku, frida, ema } = fam(p, { isa: [-4.3, 0.55, 0.75], uku: [-3.3, 1.05, 0.75], ema: [-2.25, 0.5, 0.55], frida: [-1.0, 0.95, -0.15] });
    isa.arms("rest").snap({ laugh: 0.1 }); handInHand(p, isa, "L", uku, "R", 0.66); uku.look = isa.look = li.b.head; uku.snap({ wow: 0.5 }); frida.look = li.b.head; frida.arms("rest", "point").snap(); ema.look = li.b.head; ema.arms("rest").snap();
    li.snap({ sleep: 0.35 });
    const yawn = (t) => p.at(t, () => li.set({ yawn: 1, sleep: 0 })).at(t + 2.3, () => li.set({ yawn: 0 })).at(t + 4, () => li.set({ sleep: 0.3 }));
    yawn(1.2); yawn(12); p.at(8, () => { li.set({ sleep: 0 }); li.look = frida.b.head; }).at(1.9, () => uku.arms("rest", "up"));
    p.at(4.6, () => { frida.look = ema.b.head; frida.group.rotation.y = -0.5; frida.set({ talk: 1 }).arms("rest", "point"); ema.look = frida.b.head; }).at(6.6, () => { frida.set({ talk: 0 }).arms("rest"); ema.set({ talk: 1 }).arms("rest", (t) => [0.2 + 0.07 * sin(t * 5), 1.0, 0.25]); ema.extra = (R, d, t) => R("head", 0, 0.18 * sin(t * 5) * (t < 8.4 ? 1 : 0)); }).at(10, () => { ema.set({ talk: 0, laugh: 0.5 }).arms("rest"); frida.set({ laugh: 0.5 }).arms("rest", "wave"); frida.look = li.b.head; });
    p.tick((t) => { frida.group.rotation.y = lerp(0.75, -0.35, smooth(4.4, 5.0, t)) + 0.8 * smooth(10, 10.7, t); });
    p.butterflies(2, 1, 1.8, -2.2, 2.6);
    return p.tour([[0, 1.0, 2.5, 5.6, 1.9, 1.7, -5], [3.4, 1.0, 2.4, 6.4, 1.6, 1.7, -4], [5.4, -0.2, 2.2, 9.6, -0.3, 1.55, -1], [12, 0.0, 2.2, 10.2, -0.1, 1.6, -1]], 34);
  },

  // ------------------------------------------------------------------ 7
  monkeys() {
    const p = garden("day", { seed: 61, clear: 10 }); p.shadowBox(7.5, 0, -0.5);
    const Z = -1.5, tr = p.prop("zooMonkeyTree", 0, 0, Z); patch(p, 0, Z, 5.0, 1.6, "#ecd4a0", "#bfd17e"); fence(p, -8, 0.3, -2.0, 0.3); fence(p, 2.0, 0.3, 8, 0.3); fence(p, -2, 0.3, 2, 0.3);
    path(p, [[-9, 1.6], [0, 1.7], [9, 1.6]], 2.2); signs(p, "Monkey", 1.75, 0.8, -0.2); p.prop("zooRock", 5.6, 0, -2.6, 1);
    const swing = (name, u, amp, w, o, size) => {
      const q = BOUGH.getPointAt(u), g = p.add(new THREE.Group()), r = prop("zooRope"); g.add(r); g.position.set(q.x, q.y + Z * 0, Z + q.z);
      const m = beast(p, name, { size, onTap: (a) => { boost = p.t; sound.whee(); a.set({ laugh: 1 }); p.at(p.t + 1.5, () => a.set({ laugh: 0.5 })); } }).snap({ hang: 1, laugh: 0.5 }); g.add(m.group);
      m.at.set(0, -1.02 - 1.13 * size, 0.0); let boost = -9;
      p.tick((t) => { const a = amp + 0.35 * max(0, 1 - (t - boost) / 4); g.rotation.z = a * sin(t * w + o); m.group.rotation.z = 0.25 * a * cos(t * w + o); m.group.rotation.y = 0.35 * sin(t * w * 0.5 + o); });
      return m;
    };
    swing("Monkey", 0.33, 0.5, 2.3, 0, 1.0); swing("MonkeyBaby", 0.6, 0.55, 2.45, 2, 0.82);
    const ty = p.add(new THREE.Group()), q = BOUGH.getPointAt(0.8); ty.add(prop("zooTyre")); ty.position.set(q.x, q.y, Z); const mt = beast(p, "MonkeyBaby", { size: 0.72 }).snap({ sit: 1, laugh: 0.4 }); ty.add(mt.group); mt.at.set(0, -1.6, 0.04); p.tick((t) => { ty.rotation.z = 0.22 * sin(t * 1.9 + 1); });
    // one hops along the bough and back
    const top = (u) => { const c = BOUGH.getPointAt(u); return V(c.x, c.y + 0.16, c.z + Z); }, S = [0.17, 0.3, 0.43, 0.56, 0.7], hopper = beast(p, "Monkey", { size: 0.92 }).snap({ laugh: 0.4 }); let was = -1;
    p.tick((t) => {
      const n = S.length - 1, k = max(0, t - 0.6) / 1.05, i = Math.floor(k), f = clamp((k - i) / 0.55), at = (j) => { const m = j % (2 * n); return m <= n ? m : 2 * n - m; }, A = top(S[at(i)]), B = top(S[at(i + 1)]);
      hopper.at.lerpVectors(A, B, smooth(0, 1, f)); hopper.at.y += 4 * f * (1 - f) * 0.5; hopper.group.rotation.y = f < 1 ? (B.x > A.x ? 1 : -1) * 1.1 * sin(f * PI) : 0; hopper.want.cheer = f < 0.95 ? 1 : 0; if (i !== was) { was = i; if (i % 2) p.bits.length < 200 && drop2(p, A); }
    });
    const { isa, uku, frida, ema } = fam(p, { isa: [-4.0, 1.2, 0.5], ema: [4.1, 1.15, -0.5], uku: [0.15, 1.75, 0], frida: [-2.55, 1.6, 0.4] });
    isa.look = ema.look = frida.look = uku.b.head; isa.arms("rest").snap({ laugh: 0.4 }); ema.arms("rest").snap({ laugh: 0.4 }); frida.arms("rest", "point").snap({ laugh: 0.5 }); uku.look = hopper.b.head; uku.arms("up").snap({ laugh: 0.6 });
    const ape = (t, s) => [0.34 + 0.05 * sin(t * 7 + s), 1.16 + 0.1 * sin(t * 7 + s * 4), 0.08], scratch = (t) => [0.2, 0.86 + 0.03 * sin(t * 16), 0.08];
    p.at(2.6, () => { uku.look = null; uku.arms(ape).set({ talk: 1, laugh: 0 }); }).at(5.4, () => uku.arms(scratch, ape)).at(7.6, () => uku.arms(ape, scratch)).at(9.6, () => uku.arms(ape));
    uku.extra = (R, d, t) => { const k = smooth(2.6, 3, t); R("legL", 0, 0, 0.22 * k); R("legR", 0, 0, -0.22 * k); d.body.rotation.z += 0.16 * sin(t * 7) * k; d.body.position.y += 0.06 * abs(sin(t * 7)) * k; };
    p.at(3.6, () => { laughAll([isa, ema, frida]); frida.arms("clap"); }).at(8, () => { frida.arms(ape); isa.arms("hip", "rest"); }).at(11, () => { ema.arms("clap"); });
    p.tick((t) => { if (t > 3 && t % 2.6 < 0.03) uku.hop(0.25); }); p.tap(tr, () => { sound.puff(); for (let i = 0; i < 14; i++) drop2(p, V(-4 + Math.random() * 8, 3.9, -1.3)); });
    return p.tour([[0, -0.4, 2.5, 9.4, -0.2, 2.6, -1], [2.6, -0.2, 2.3, 10.4, 0, 2.3, -1], [5, 0, 2.2, 11.4, 0, 2.2, -0.5], [12, 0.3, 2.2, 11.2, 0.1, 2.2, -0.5]], 34);
  },

  // ------------------------------------------------------------------ 8
  penguins() {
    const p = garden("day", { seed: 71, clear: 11, flowers: 40 }); p.shadowBox(8.5, 0, -0.5);
    const Z = -1.3; p.prop("zooIceRock", -0.6, 0, Z, 1.0); const X = -0.6; const pool = p.prop("zooPool", 3.35, 0, Z + 0.1, 1.02); p.tap(pool, () => { sound.splat(); splash(p, V(3.5, 0.1, Z), 20, 1); ring(p, 3.5, 0.07, Z, 1.2); });
    path(p, [[-9, 2.3], [0, 2.4], [9, 2.3]], 2.4); signs(p, "Penguin", -4.2, 1.15, 0.25);
    // round and round: waddle along the rock, down on the tummy, under water, and out of sight back to the start
    const T = 12, crew = [["Penguin", 0], ["Penguin", 1.7], ["Penguin", 3.4], ["Chick", 5.0], ["Penguin", 6.7], ["Penguin", 8.6]], a = V(0, 0, 0);
    crew.forEach(([n, o], i) => {
      const s = n === "Chick" ? 0.72 : 0.95, g = beast(p, n, { size: s, onTap: (q) => { q.hop(0.3); sound.quack(); p.hearts(q.headPos()); } }); let wet = false;
      p.tick((t) => {
        const c = (t + o + 0.3) % T, W = 6.3; let vis = true;
        if (c < W) { const x = lerp(-4.1, -0.75, c / W); g.set({ walk: 1, belly: 0, laugh: 0 }); g.at.set(X + x, 0.955, Z); g.group.rotation.set(0, PI / 2 - 0.5, 0); wet = false; }
        else if (c < W + 0.5) { const k = (c - W) / 0.5; g.set({ walk: 0, belly: 1 }); g.at.set(X + lerp(-0.75, -0.45, k), 0.955 + 0.25 * sin(k * PI), Z); g.group.rotation.set(0, PI / 2 - 0.5 * (1 - k), 0); }
        else if (c < W + 1.75) { const k = (c - W - 0.5) / 1.25, x = lerp(-0.45, 2.3, k * k * 0.6 + k * 0.4), dy = iceY(x + 0.12) - iceY(x - 0.12); g.set({ belly: 1, laugh: 1 }); g.at.set(X + x, iceY(x) - 0.02, Z); g.group.rotation.set(0, PI / 2, 0); g.group.rotateX(-Math.atan2(dy, 0.24)); }
        else if (c < W + 4.6) { // in the water: only the back and the head show
          const k = (c - W - 1.75) / 2.85; if (!wet) { wet = true; splash(p, V(X + 2.6, 0.1, Z), 16, 0.8, 1.1); ring(p, X + 2.6, 0.07, Z, 1.0); }
          const w = k * PI * 1.25; g.at.set(3.35 + sin(w - 0.9) * 1.25, -0.17 + 0.03 * sin(t * 5), Z + 0.1 + 0.5 * -cos(w - 0.4) + 0.25); g.group.rotation.set(0, PI / 2 - w * 0.5 + 0.3, 0); g.set({ belly: 1, laugh: 0.4 }); if ((t + o) % 0.6 < 0.03) ring(p, g.at.x, 0.07, g.at.z, 0.45); if (k > 0.94) g.at.y -= (k - 0.94) * 12;
        } else vis = false;
        g.group.visible = vis; g.pace = 1.0;
      });
    });
    const { isa, uku, frida, ema } = fam(p, { isa: [5.9, 0.75, -0.7], ema: [6.9, 0.2, -0.75], uku: [4.75, 1.45, -0.75], frida: [2.9, 2.1, -0.3] });
    isa.arms("rest").snap({ laugh: 0.4 }); ema.arms("rest").snap({ laugh: 0.3 }); isa.look = ema.look = frida.b.head; uku.arms("up", "point").snap({ laugh: 0.5 }); uku.look = V(1.2, 0.7, Z);
    // Frida waddles too: feet a little apart, arms like flippers
    const flip = (t, s) => [0.36, 0.68 + 0.03 * sin(t * 9 + s * 4), -0.03];
    frida.arms("rest", "point").snap({ laugh: 0.4 }); frida.look = V(1.0, 0.8, Z);
    frida.extra = (R, d, t) => { const k = d.now.walk; d.body.rotation.z += 0.17 * sin((t + d.seed) * 7.2 * d.pace) * k; R("footL", 0, 0.5 * k); R("footR", 0, -0.5 * k); };
    p.at(2.4, () => { frida.look = null; frida.arms(flip).set({ laugh: 0.8 }); }).at(5, () => { laughAll([isa, ema, uku]); ema.arms("clap"); uku.look = frida.b.head; });
    p.tick((t) => { const k = max(0, t - 2.7), W = 4.3, c = k % (2 * W), f = c < W ? c / W : 2 - c / W; if (k <= 0) return; const x = lerp(2.9, -0.2, f), e = f > 0.97 || f < 0.02 ? 0 : 1; frida.at.x = x; frida.want.walk = e; frida.pace = 1.15; const go = c < W ? -PI / 2 + 0.55 : PI / 2 - 0.55; frida.group.rotation.y += (go - frida.group.rotation.y) * 0.09; });
    p.at(7.6, () => uku.arms(flip)); uku.extra = (R, d, t) => { const k = smooth(7.6, 8, t); d.body.rotation.z += 0.16 * sin(t * 8) * k; };
    return p.tour([[0, -1.6, 2.7, 9.4, -1.3, 1.2, 0], [3.2, 0.2, 2.7, 10.4, 0.3, 1.25, 0], [6, 1.0, 2.7, 11.4, 1.1, 1.3, 0], [14, 1.3, 2.7, 11.2, 1.2, 1.3, 0]], 34);
  },

  // ------------------------------------------------------------------ 9
  zebra() {
    const p = garden("day", { seed: 81, clear: 9.5 }); p.shadowBox(7);
    fence(p, -8, 0.25, 8, 0.25); path(p, [[-9, 1.5], [0, 1.6], [9, 1.5]], 2.2); signs(p, "Zebra", 5.0, 0.8, -0.3); p.prop("zooTree", 5.9, 0, -4.2, 1.1, 2.4); p.prop("zooTrough", 3.4, 0, -1.7, 1.1, -0.1); p.prop("zooRock", -4.7, 0, -2.6, 1.1);
    const z1 = beast(p, "Zebra", { x: 1.0, z: -1.0, turn: -1.12, size: 1.12 }), z2 = beast(p, "Zebra", { x: 3.35, z: -3.0, turn: 0.05, size: 1.05 }).snap({ down: 1, chew: 1 });
    const { isa, uku, frida } = fam(p, { isa: [-3.45, 0.95, 0.75], uku: [-1.2, 1.45, 0.75], frida: [-2.25, 1.45, 0.75] }), ema = p.girl("ema", { x: -4.5, z: 0.75, turn: 0.8 });
    isa.arms("hip", "rest").snap({ laugh: 0.3 }); ema.arms("rest").snap({ laugh: 0.2 }); frida.arms("rest").snap({ laugh: 0.3 }); uku.arms("rest", "point").snap(); uku.look = z1.spot("body", 0, 0.2, 0); frida.look = isa.look = ema.look = z1.b.head; z1.look = uku.b.head;
    // he counts: a glint on each stripe, a number flies up
    const N = [[3.0, "1", -0.35], [4.3, "2", -0.12], [5.6, "3", 0.1]], v = V(0, 0, 0);
    for (const [t, n, z] of N) p.at(t, () => { z1.b.body.updateWorldMatrix(true, false); z1.spot("body", 0.34, 0.15, z, v); if (v.z < z1.at.z) z1.spot("body", -0.34, 0.15, z, v); p.glitter(v, 12, 0.7); p.floatUp(n, v.clone().add(V(0, 0.35, 0.3)), 0.6); uku.arms("rest", (q) => [0.26 + 0.02 * sin(q * 9), 0.95 + 0.05 * sin(q * 9), 0.27]); uku.set({ talk: 1 }); p.at(p.t + 0.6, () => uku.set({ talk: 0 })); });
    p.at(7.2, () => { uku.arms("up").set({ laugh: 1 }).hop(0.35); laughAll([isa, frida, ema]); frida.arms("clap"); for (let i = 0; i < 9; i++) p.at(p.t + i * 0.16, () => { z1.spot("body", (i % 2 ? 1 : -1) * 0.34, 0.1 + 0.1 * (i % 3), -0.5 + i * 0.12, v); v.z += 0.4; p.glitter(v, 7, 0.9); }); });
    p.at(9, () => { uku.arms("out"); z1.set({ laugh: 1 }); }).at(10.5, () => { z1.set({ laugh: 0 }); uku.arms("rest", "point"); frida.arms("rest", "point"); z2.set({ down: 0 }); }).at(12.5, () => { z1.hop(0.2); uku.arms("up").hop(0.3); });
    p.tick((t) => { if (t > 14 && t % 3 < 0.03) uku.hop(0.3); });
    return p.tour([[0, -0.8, 1.8, 9.6, -0.6, 1.4, 0], [2.6, -0.5, 1.7, 8.4, -0.4, 1.3, 0], [6.5, -0.1, 1.7, 7.8, -0.1, 1.3, 0], [10, 0.0, 1.9, 10.4, 0.0, 1.5, 0]], 34);
  },

  // ------------------------------------------------------------------ 10
  lunch() {
    const p = garden("day", { seed: 91, clear: 7.5, flowers: 110 }); p.shadowBox(6);
    p.prop("tree", -4.4, 0, -2.8, 1.35); p.prop("treePink", 4.6, 0, -3.0, 1.3); p.prop("bush", -5.2, 0, 0.2, 0.9); p.prop("picnicBlanket", 0, 0, 0.2, 1.55); p.mown.push((x, z) => abs(x) < 3.1 && abs(z - 0.2) < 2.2);
    const bk = p.prop("picnicBasket", 0.15, 0.03, -0.75, 1.15, 0.15); p.tap(bk, () => { sound.pop(); p.hearts(V(0.2, 0.9, -0.6), "❤️", 3); }); p.prop("zooBag", 1.0, 0.03, -0.85, 1.2, -0.3);
    for (const [n, x, z, a] of [["glassJuice", -0.55, 0.45, 0], ["glassJuice", 0.62, 0.5, 1]]) { const o = p.prop(n, x, 0.035, z, 1.15, a); p.tap(o, () => { sound.clink(); p.glitter(o.position.clone().add(V(0, 0.3, 0)), 8); }); }
    for (const [x, z, a] of [[-0.15, 0.55, 0.4], [0.12, 0.62, -0.5], [0.0, 0.42, 1.8]]) p.prop("sandwich", x, 0.035, z, 1.15, a);
    const seats = { ema: [-1.75, -0.1, 0.75], frida: [-0.8, -0.35, 0.35], uku: [0.72, -0.2, -0.3], isa: [1.75, -0.2, -0.75] }, G = {};
    for (const [n, [x, z, a]] of Object.entries(seats)) {
      const d = (G[n] = p.girl(n, { lo: n === "frida", x, y: 0.055, z, turn: a, onTap: (q) => { sound.giggle(q.voice); p.hearts(q.headPos()); return false; } }).snap({ slide: 1, laugh: 0.2 }));
      const s = d.hold("R", prop("sandwich"), { up: [0, 0.25, 1], front: [0, 1, -0.25], at: [-0.04, -0.01, 0.05], size: 1.0 / d.group.scale.x ** 0.5 }); d.arms("lap", "hold"); s.obj.userData.s = s.size;
      p.tick((t) => { const c = ((t + d.seed * 1.9) % 5.2) / 5.2, u = smooth(0.08, 0.24, c) * (1 - smooth(0.42, 0.56, c)); d.arm.R = [lerp(0.13, 0.05, u), lerp(0.8, 0.945, u), lerp(0.27, 0.27, u)]; d.want.chew = c > 0.26 && c < 0.75 ? 0.8 : 0; });
    }
    // the sparrow: hops up, pecks, hops on
    const sp = beast(p, "Sparrow", { size: 2.0, seed: 3, onTap: (q) => { fly = p.t; sound.squeak(); q.set({ flap: 1 }); } }), crumbs = [[1.25, 1.35], [0.85, 1.55], [0.4, 1.35], [0.0, 1.5], [-0.45, 1.3]].map(([x, z]) => [[0, 0], [0.07, 0.04], [-0.06, 0.03], [0.02, -0.05]].map(([a, b]) => p.prop("zooCrumb", x + a, 0.04, z + b, 1.5))); let fly = -99;
    const spots = [[3.4, 1.4], [2.4, 1.6], [1.6, 1.4], [1.37, 1.36], [0.97, 1.56], [0.52, 1.36], [0.12, 1.51], [-0.33, 1.31]];
    p.tick((t) => {
      const F = t - fly; if (F < 3) { const k = F / 3; sp.at.set(lerp(sp.fx ?? sp.at.x, 1.4, smooth(0, 1, k)) + sin(k * 9) * 0.4, 0.04 + sin(k * PI) * 1.5, 1.4); sp.set({ flap: k < 0.95 ? 1 : 0 }); return; }
      sp.fx = sp.at.x; const tt = max(0, t - 1.6), seq = Math.floor(tt / 1.7), f = clamp((tt - seq * 1.7) / 0.45), i = seq < 7 ? seq : 3 + ((seq - 3) % 4), j = seq + 1 < 8 ? seq + 1 : 3 + ((seq - 2) % 4), A = spots[min(i, 7)], B = spots[min(j, 7)];
      if (t < 1.6) { sp.at.set(...[spots[0][0], 0.04, spots[0][1]]); return; }
      sp.at.set(lerp(A[0], B[0], f), 0.04 + 4 * f * (1 - f) * 0.16, lerp(A[1], B[1], f)); sp.group.rotation.y = B[0] < A[0] ? -PI / 2 + 0.55 : PI / 2 - 0.55; sp.want.flap = f < 1 ? 0.5 : 0; sp.pk = f >= 1 ? max(0, sin((tt - seq * 1.7 - 0.45) * 15)) : 0;
      crumbs.forEach((c, n) => c.forEach((o) => { if (j - 3 === n && f >= 1 && tt - seq * 1.7 > 1.3) o.visible = false; }));
    });
    sp.extra = (R) => { const k = sp.pk ?? 0; R("body", 0.55 * k); R("head", 0.6 * k); R("tail1", -0.4 * k); };
    p.at(4.6, () => { G.uku.look = sp.b.head; G.frida.look = sp.b.head; G.uku.arm.L = "point"; laughAll([G.uku, G.frida], 0.8); }).at(7, () => { G.ema.look = G.isa.look = sp.b.head; }).at(9, () => { G.uku.arm.L = "wave"; }).at(12, () => { G.frida.arm.L = "wave"; });
    p.butterflies(2, 0.5, 1.9, -0.8, 2.6);
    return p.tour([[0, -0.6, 1.9, 7.2, -0.3, 1.0, 0], [3.5, 0.5, 1.6, 6.0, 0.35, 0.85, 0.2], [7, 0.6, 1.4, 5.6, 0.35, 0.75, 0.3], [11, 0.1, 1.8, 7.0, 0.05, 0.95, 0]], 34);
  },

  // ------------------------------------------------------------------ 11
  pettingzoo() {
    const p = pen("day", 101); const barnAt = p.prop("zooBarn", 1.9, 0, -4.3, 1.15, -0.08); p.tap(barnAt, () => { sound.knock(); p.hearts(V(1.9, 2.6, -3.8), "❤️", 5); });
    p.prop("zooHay", 4.2, 0, -1.6, 1.15, -0.3); p.prop("zooHay", 4.35, 0.48, -1.65, 1.05, 0.2); p.prop("zooHay", 5.1, 0, -1.2, 1.1, 0.6); p.prop("zooTrough", 0.1, 0, -1.75, 1.15, 0.1); signs(p, "Goat", -5.7, -0.4, 0.3); signs(p, "Paw", 5.4, 1.2, -0.4);
    const g1 = beast(p, "Goat", { x: -0.35, z: -1.0, turn: 2.75, size: 1.0 }).snap({ down: 1, chew: 1 }), g2 = beast(p, "GoatBrown", { x: 1.9, z: -0.1, turn: -0.85, size: 0.95 }), po = beast(p, "Pony", { x: 3.0, z: -2.2, turn: -0.6, size: 1.05 });
    const r1 = beast(p, "Rabbit", { x: 1.35, z: 1.15, turn: -0.5, size: 0.9 }), r2 = beast(p, "RabbitWhite", { x: 2.6, z: 0.9, turn: -0.9, size: 0.82 }), r3 = beast(p, "RabbitBrown", { x: 3.5, z: 0.3, turn: -0.4, size: 0.85 });
    const { isa, uku, frida, ema } = fam(p, { isa: [-1.75, 0.55, 0.45], ema: [-4.0, 0.45, 0.65], uku: [-0.55, 1.5, 0.35], frida: [-2.85, 1.25, 0.6] });
    isa.look = uku.b.head; isa.arms("rest", "out").snap({ laugh: 0.2 }); uku.look = r1.b.head; uku.arms("up").snap({ laugh: 0.6 }); frida.look = g2.b.head; frida.arms("cheek").snap({ wow: 0.5 }); ema.arms("rest").snap({ laugh: 0.2 });
    p.at(1.2, () => { isa.set({ talk: 1 }).arms("rest", "point"); isa.look = null; }).at(3.6, () => { frida.set({ wow: 0, laugh: 0.7 }).arms("clap"); uku.hop(0.3); }).at(5.2, () => { isa.look = uku.b.head; isa.arms("rest", (t) => [0.18, 0.8 + 0.05 * sin(t * 3), 0.27]); uku.look = isa.b.head; uku.arms("hold", (t) => [0.13, 0.83 + 0.05 * sin(t * 3), 0.27]); }).at(8.6, () => { isa.set({ talk: 0, laugh: 0.5 }).arms("rest", "wave"); uku.look = r1.b.head; uku.set({ laugh: 1 }); g1.set({ down: 0, chew: 0 }); }).at(10, () => { g1.look = frida.b.head; g1.set({ open: 0.9 }); }).at(11, () => g1.set({ open: 0 }));
    // the goat trots nearer, rabbits hop about
    p.tick((t) => { const k = smooth(4, 7, t); g2.at.set(lerp(1.9, 0.65, k), 0, lerp(-0.1, 0.35, k)); g2.want.walk = k > 0.01 && k < 0.99 ? 1 : 0; });
    bunnies(p, [[r1, 1.35, 1.15, 0.45], [r2, 2.6, 0.9, 0.5], [r3, 3.5, 0.3, 0.45]]);
    return p.cam([-0.6, 2.0, 9.4, -0.5, 1.5, 0], [0.5, 2.0, 9.8, 0.4, 1.5, -0.3], 9, 34);
  },

  // ------------------------------------------------------------------ 12
  goats() {
    const p = pen("day", 111); p.prop("zooBarn", -5.4, 0, -5.0, 1.1, 0.35); p.prop("zooHay", 3.6, 0, -1.4, 1.1, -0.3); p.prop("zooHay", 2.75, 0, -1.7, 1.05, 0.2); p.prop("zooHay", 3.2, 0.44, -1.55, 1.05, 0.0); p.prop("zooTrough", -2.9, 0, -1.5, 1.1, 0.2);
    const frida = p.girl("frida", { lo: true, x: -0.75, z: -0.1, turn: 0.45 }).snap({ laugh: 0.5 }), uku = p.girl("uku", { x: 2.2, z: 0.35, turn: -0.7 }).snap({ laugh: 0.4 }), ema = p.girl("ema", { x: -2.2, z: -0.4, turn: 0.5 }).snap({ laugh: 0.2 });
    const S = 1.0, g1 = beast(p, "Goat", { size: S, onTap: () => maa(g1) }), g2 = beast(p, "GoatBrown", { size: 0.95, onTap: () => maa(g2) }), g3 = beast(p, "Goat", { x: 3.3, z: -0.75, turn: -0.6, size: 0.7, onTap: () => maa(g3) });
    const maa = (g) => { g.set({ open: 1 }); sound.toot(); g.hop(0.2); p.at(p.t + 0.9, () => g.set({ open: 0, laugh: 0 })); p.hearts(g.headPos(), "♪", 2); };
    // they come running to have a look
    const run = (g, [x0, z0], [x1, z1], a, t0, t1) => p.tick((t) => { const k = smooth(t0, t1, t), d = Math.atan2(x1 - x0, z1 - z0); g.at.set(lerp(x0, x1, k), 4 * 0.05 * abs(sin(t * 8)) * (k > 0 && k < 1 ? 1 : 0), lerp(z0, z1, k)); g.want.walk = k > 0.01 && k < 0.99 ? 1 : 0; g.group.rotation.y = lerp(d, a, smooth(t1 - 0.3, t1 + 0.4, t)); });
    run(g1, [4.2, -0.4], [-0.12, 0.42], 0.85, 0.1, 2.0); run(g2, [5.2, 0.6], [1.5, 0.75], -0.75, 0.4, 2.7);
    g1.look = frida.b.head; g2.look = frida.b.head; frida.look = g1.b.head; ema.look = frida.b.head; uku.look = g2.b.head; frida.arms("clap"); uku.arms("up"); ema.arms("rest");
    const h = V(0, 0, 0), pet = (t) => { const k = 0.5 - 0.5 * cos((t - 2.9) * 2.4); return g1.spot("body", 0.02 - 0.05, 0.205, lerp(0.05, -0.24, k), h).add(V(0, 0.015 + 0.05 * max(0, sin((t - 2.9) * 2.4)) * 0.4, 0)); };
    p.at(2.7, () => { grab(p, frida, "L", pet); frida.arm.R = "rest"; frida.set({ down: 0.4, laugh: 0.4 }); });
    frida.extra = (R, d, t) => R("spine", 0.16 * smooth(2.7, 3.3, t)); p.at(3.2, () => { grab(p, uku, "R", () => g2.spot("head", 0, 0.24, 0.0, V(0, 0, 0)).add(V(0, 0.03, 0))); uku.arm.L = "rest"; });
    p.at(3.6, () => { g1.look = V(1.2, 0.9, 5); }).at(5.0, () => { g1.set({ open: 1 }); g1.set({ laugh: 0 }); p.hearts(g1.headPos()); }).at(6.0, () => { g1.set({ open: 0, laugh: 0.6 }); frida.set({ laugh: 1 }); }).at(8.6, () => { g2.set({ open: 1 }); }).at(9.4, () => { g2.look = V(-0.5, 0.9, 5); g2.set({ open: 0 }); frida.look = null; }).at(11, () => { g1.set({ open: 1 }); g1.hop(0.12); frida.look = g1.b.head; }).at(12, () => g1.set({ open: 0 })).at(13, () => g3.hop(0.4));
    p.tick((t) => { if (t % 3.1 < 0.03) g3.hop(0.35); });
    return p.tour([[0, 0.9, 1.7, 8.0, 0.8, 1.15, 0], [2.6, 0.3, 1.5, 6.4, 0.3, 1.0, 0], [6, 0.25, 1.45, 5.3, 0.25, 0.95, 0], [12, 0.3, 1.55, 6.2, 0.3, 1.02, 0]], 34);
  },

  // ------------------------------------------------------------------ 13
  rabbits() {
    const p = pen("day", 121); p.prop("zooHay", -2.9, 0, -0.9, 1.1, 0.35); p.prop("zooHay", -3.4, 0, -1.6, 1.1, -0.1); p.prop("zooHay", 3.4, 0, -1.2, 1.15, -0.3); p.prop("zooTrough", 1.8, 0, -1.5, 1.05, 0.05); p.prop("zooBarn", 4.8, 0, -5.4, 1.05, -0.3);
    const uku = p.girl("uku", { x: -0.55, y: 0.04, z: 0.15, turn: 0.3, onTap: (q) => { sound.giggle(q.voice); p.hearts(q.headPos()); return false; } }).snap({ slide: 1, laugh: 0.3, down: 0.3 }), ema = p.girl("ema", { x: -1.75, y: 0.05, z: -0.45, turn: 0.6, onTap: (q) => { sound.giggle(q.voice); p.hearts(q.headPos()); return false; } }).snap({ slide: 1, laugh: 0.2 }), frida = p.girl("frida", { lo: true, x: 1.0, z: -0.45, turn: -0.5 }).snap({ laugh: 0.4 });
    const S = 1.0, rb = beast(p, "Rabbit", { x: -0.05, z: 0.34, turn: 0.4, size: S, onTap: (r) => { r.set({ cheer: 1 }); p.at(p.t + 1.6, () => r.set({ cheer: 0 })); sound.squeak(); p.hearts(r.headPos()); } });
    const r2 = beast(p, "RabbitWhite", { x: 1.15, z: 0.85, turn: -0.4, size: 0.85 }), r3 = beast(p, "RabbitBrown", { x: 2.3, z: 0.4, turn: -0.9, size: 0.82 }), r4 = beast(p, "RabbitWhite", { x: -2.6, z: 0.75, turn: 0.7, size: 0.65 });
    bunnies(p, [[r3, 2.3, 0.4, 0.35], [r4, -2.6, 0.75, 0.35]]);
    const c = p.prop("zooCarrot", 1.1, 0.05, 1.2, 1.0); c.rotation.set(0.15, 0.4, 1.35); p.tap(c, () => { sound.crunch(); p.glitter(c.position, 8); }); r2.set({ chew: 1, down: 0.7 }); p.prop("zooLettuce", 0.25, 0.01, 0.85, 0.75, -1.9); p.prop("zooLettuce", 1.75, 0.01, 1.1, 0.7, 1.9);
    // one finger, very carefully, along the back between the ears
    const h = V(0, 0, 0), touch = (t) => { const k = 0.5 - 0.5 * cos((t - 2.2) * 1.5), lift = 0.05 * max(0, sin((t - 2.2) * 1.5)); return rb.spot("body", -0.03, lerp(0.2, 0.13, k), lerp(-0.04, -0.2, k), h).add(V(-0.05, 0.05 + lift, 0)); };
    uku.look = rb.b.head; ema.look = uku.b.head; frida.look = rb.b.head; rb.look = V(1.2, 0.9, 5); uku.arms("lap", "hold"); ema.arms("lap", "hush"); frida.arms("cheek", "rest");
    p.at(1.6, () => { grab(p, uku, "L", touch); uku.arm.R = "lap"; }).at(4.5, () => { p.hearts(rb.headPos(), "❤️", 3); uku.set({ laugh: 0.7 }); }).at(6, () => { rb.set({ chew: 1 }); ema.arms("lap", "wave"); ema.arms("lap"); }).at(8, () => { rb.look = uku.b.head; frida.arms("clap").set({ laugh: 0.8 }); }).at(11, () => { rb.look = V(0, 1, 6); p.hearts(rb.headPos(), "❤️", 3); });
    uku.extra = (R) => R("spine", 0.22);
    // his finger: the hand makes itself pointed (all fingers shut but one is too fine to see: a little glint shows the place)
    p.tick((t) => { if (t > 2.4 && t % 1.4 < 0.03) p.glitter(touch(t), 2, 0.3, null, 0.08); if (t > 5 && t % 4.7 < 0.03) r2.hop(0.2); });
    return p.tour([[0, 0.2, 1.8, 7.2, 0.0, 1.1, 0], [3.5, 0.1, 1.3, 4.6, 0.0, 0.72, 0.2], [8, 0.1, 1.2, 4.3, 0.0, 0.7, 0.2], [12, 0.15, 1.45, 5.6, 0.0, 0.85, 0]], 34);
  },

  // ------------------------------------------------------------------ 14
  pony() {
    const p = pen("day", 131, true); p.shadowBox(6.5, 0, -0.5); p.prop("zooBarn", 4.4, 0, -7.0, 1.1, -0.25); patch(p, 0, -0.9, 4.3, 2.7, "#ecd09a", "#c9cf84", { y: 0.012 }); patch(p, 0, -0.9, 1.7, 0.85, "#8fd673", "#a9d980", { y: 0.02 }); p.prop("tulips", -0.3, 0, -1.0, 1.4); p.prop("tulips", 0.5, 0, -0.8, 1.2, 2); p.prop("bush", 0.05, 0, -1.25, 0.55);
    const po = beast(p, "Pony", { size: 1.12, onTap: (q) => { q.hop(0.15); sound.knock(); q.set({ laugh: 1 }); p.at(p.t + 1, () => q.set({ laugh: 0 })); } }), frida = p.girl("frida", { lo: true }).snap(), isa = p.girl("isa", {}).snap({ laugh: 0.3 }), uku = p.girl("uku", { x: -3.35, z: 1.8, turn: 0.75 }).snap({ laugh: 0.5 }).arms("up"), ema = p.girl("ema", { x: -4.25, z: 1.1, turn: 0.75 }).snap({ laugh: 0.3 }).arms("rest", "wave"); uku.look = ema.look = frida.b.head;
    const RX = 2.85, RZ = 1.6, A0 = 0.35, T0 = 4.2, W = 0.36, q = V(0, 0, 0), m = V(0, 0, 0), place = (a, out) => out.set(sin(a) * RX, 0, -0.9 + cos(a) * RZ), sd = V(0, 0, 0), hd = V(0, 0, 0);
    let ap = A0; const seat = () => po.spot("body", 0, 0.45, -0.1, sd);
    p.tick((t, dt) => {
      const on = smooth(1.0, 3.0, t), go = t > T0; if (go) ap += dt * W * smooth(T0, T0 + 1, t); // round and round to the right in front
      place(ap, q); place(ap + 0.05, m); const dir = Math.atan2(m.x - q.x, m.z - q.z); po.at.copy(q); po.group.rotation.y = dir; po.want.walk = go ? 1 : 0;
      po.group.updateMatrixWorld(true); seat();
      // Dad lifts her: from the ground in front of the pony up into the saddle
      const g0 = V(q.x - 0.15, 0, q.z + 0.95); frida.at.lerpVectors(g0, sd, on); frida.at.y = lerp(0, sd.y, smooth(0, 0.75, on)) + 0.18 * sin(on * PI); if (on >= 1) frida.at.copy(sd);
      frida.want.sit = t > 1.4 ? 1 : 0; frida.group.rotation.y = lerp(0.2, dir - 0.75, on); if (on >= 1) frida.group.rotation.y = dir - ride;
      if (!go) { isa.at.set(q.x - 1.0, 0, q.z + 0.75); isa.group.rotation.y = 1.0; isa.want.walk = 0; }
      else { const k = smooth(T0, T0 + 1.6, t); place(ap + 0.52, m); const x = m.x * 1.13, z = -0.9 + (m.z + 0.9) * 1.32; isa.at.set(lerp(q0.x, x, k), 0, lerp(q0.z, z, k)); isa.want.walk = 1; isa.pace = 0.75; isa.group.rotation.y = k < 1 ? lerp(1.0, dir + 0.1, k) : Math.atan2(cos(ap + 0.52) * RX, -sin(ap + 0.52) * RZ) ; }
      if (t % 0.55 < 0.03 && go) for (let i = 0; i < 2; i++) dust(p, V(q.x + (Math.random() - 0.5) * 0.6, 0.06, q.z + 0.2));
    });
    const q0 = V(0, 0, 0); { place(A0, q0); q0.x -= 1.0; q0.z += 0.75; } const ride = 0.95;
    const waist = (side) => () => { frida.group.updateWorldMatrix(true, false); return frida.group.localToWorld(hd.set(side * 0.13, frida.want.sit ? 0.3 * frida.now.sit + 0.75 * (1 - frida.now.sit) - 0.04 : 0.75, 0.02)); };
    grab(p, isa, "L", waist(1)); grab(p, isa, "R", waist(-1)); frida.arms("out"); isa.look = frida.b.head;
    const nose = () => po.spot("head", 0.17, 0.0, 0.42, V(0, 0, 0));
    p.at(3.2, () => { isa.arms("rest"); isa.look = null; frida.arms("lap"); frida.set({ laugh: 0.6 }); }).at(T0, () => { isa.arm.R = "rest"; isa.arm.L = "rest"; }).at(6, () => { frida.arms("lap", "wave").set({ laugh: 1 }); }).at(9, () => { frida.arms("lap"); uku.hop(0.3); }).at(11, () => { frida.arms("up"); }).at(13, () => frida.arms("lap", "wave"));
    reins(p, () => po.spot("head", -0.17, 0.035, 0.38, m2), () => { const s = isa.b.handR.getWorldPosition(m3), l = isa.b.handL.getWorldPosition(m4_); return s.distanceTo(m2) < l.distanceTo(m2) ? s : l; }, (t) => t > T0 + 1.2); const m2 = V(0, 0, 0), m3 = V(0, 0, 0), m4_ = V(0, 0, 0);
    p.tick((t) => { if (t > 6 && t % 2.4 < 0.03) uku.hop(0.25); });
    return p.tour([[0, 0.3, 2.0, 7.6, 0.4, 1.35, 0], [3.4, 0.4, 2.1, 7.8, 0.5, 1.45, 0], [6, 0.0, 2.7, 10.2, 0, 1.4, -0.4], [14, 0.2, 2.7, 10.2, 0, 1.4, -0.4]], 34);
  },

  // ------------------------------------------------------------------ 15
  tortoise() {
    const p = garden("day", { seed: 141, clear: 8.5, flowers: 120 }); p.shadowBox(5.5); fence(p, -8, -2.2, 8, -2.2); p.prop("zooRock", 3.8, 0, -1.2, 1.15); p.prop("zooRock", -4.2, 0, -1.3, 0.9, 2); p.prop("tulips", 3.4, 0, 0.5, 1.2); p.prop("tulips", -3.4, 0, 0.8, 1.1, 2); patch(p, 0.2, 0.3, 3.0, 1.2, "#c9e39a", "#a4d980");
    const S = 1.25, to = beast(p, "Tortoise", { x: 0.1, z: 0.45, turn: 0.95, size: S, onTap: (q) => { shy = p.t; sound.bump(); } }); let shy = -9;
    const frida = p.girl("frida", { lo: true, x: -0.35, z: -0.42, turn: 0.25 }).snap({ laugh: 0.4 }), uku = p.girl("uku", { x: -1.2, z: 0.45, turn: 0.95 }).snap({ laugh: 0.4 }), isa = p.girl("isa", { x: 2.2, z: -0.6, turn: -0.45 }).snap({ laugh: 0.2 }).arms("hip", "rest");
    frida.look = uku.look = isa.look = to.b.head;
    const h1 = V(0, 0, 0), h2 = V(0, 0, 0); let sp = 0;
    grab(p, frida, "L", (t) => to.spot("body", -0.05 - 0.06, 0.45 + 0.015 * sin(t * 2), 0.12 + 0.12 * sin(t * 2.1), h1)); grab(p, uku, "L", (t) => to.spot("body", -0.12, 0.335 + 0.03 * sin(t * 1.8 + 1), -0.36 + 0.06 * sin(t * 1.8 + 1), h2).add(V(0, 0.05, 0)));
    frida.arm.R = "rest"; uku.arm.R = "hip"; frida.extra = (R) => R("spine", 0.14);
    // a lettuce leaf goes slowly, bite by bite
    const lt = prop("zooLettuce"); to.b.head.add(lt); lt.position.set(0.0, 0.03, 0.26); lt.rotation.set(0.35, 0.0, 0.0); const pile = [[1.45, 1.0, -2.0], [1.65, 0.8, -1.4], [1.35, 0.75, -2.5]].map(([x, z, a], i) => p.prop("zooLettuce", x, 0.02 + 0.015 * i, z, 1.15, a)); p.tap(pile[0], () => { sound.crunch(); p.glitter(V(1.7, 0.2, 1), 10); });
    p.tick((t) => { const c = t % 9; lt.scale.setScalar(c < 8 ? 1.0 * (1 - 0.85 * smooth(0.8, 7.6, c)) : 0.001); to.set({ chew: c > 0.6 && c < 7.6 ? 1 : 0, down: c > 7.8 && c < 8.8 ? 1 : 0, open: c > 7.9 && c < 8.8 ? 1 : 0 }); });
    to.extra = (R, d, t) => { const k = max(0, sin(clamp((t - shy) / 2.2) * PI)); d.b.neck1.position.z -= 0.24 * k; d.b.neck1.position.y -= 0.04 * k; d.b.neck1.scale.setScalar(1 - 0.3 * k); R("neck1", 0.03 * sin(t * 0.9)); };
    // a butterfly rests on the shell: nobody is in a hurry
    p.butterflies(3, 0.4, 1.9, 0.2, 2.2);
    p.at(3, () => frida.set({ laugh: 0.8 })).at(5, () => { p.hearts(to.headPos()); uku.look = null; uku.set({ laugh: 0.8 }); }).at(7.5, () => { uku.look = to.b.head; isa.arms("hip", "wave"); isa.arms("hip", "point"); }).at(10, () => { frida.look = null; frida.arm.R = "wave"; }).at(12.5, () => { frida.arm.R = "rest"; frida.look = to.b.head; });
    return p.tour([[0, 1.0, 1.3, 5.2, 0.7, 0.75, 0.3], [4.5, 0.5, 1.45, 6.0, 0.35, 0.95, 0], [9, 0.2, 1.7, 7.2, 0.2, 1.15, 0], [15, 0.2, 1.7, 7.0, 0.2, 1.12, 0]], 34);
  },

  // ------------------------------------------------------------------ 16
  handwash() {
    const p = garden("day", { seed: 151, clear: 7.5 }); p.shadowBox(5.5); patch(p, 0, 0, 3.6, 1.9, "#e4dcf0", "#cfc4e2"); p.prop("hedge", -2.4, 0, -2.4, 1.1); p.prop("hedge", 0, 0, -2.5, 1.1); p.prop("hedge", 2.4, 0, -2.4, 1.1); p.prop("tree", -4.7, 0, -2.6, 1.25);
    const Z = 0.5, wash = p.prop("zooWash", 0, 0, Z); p.tap(wash, () => { sound.splat(); for (const x of TAPS) splash(p, V(x, 0.66, Z), 5, 0.3, 0.5); }); const TAPS = [-1.0, -0.33, 0.33, 1.0];
    p.prop("zooStep", 0.33, 0, -0.08, 1); p.prop("zooStep", -0.33, 0, -0.08, 1).scale.y = 0.5;
    const G = fam(p, { isa: [-1.02, -0.12, 0.1], frida: [-0.33, 0.0, 0.0, 0.1], uku: [0.33, 0.0, 0, 0.2], ema: [1.02, -0.1, -0.1] }), foam = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }), ball = new THREE.SphereGeometry(1, 10, 8); p.trash.push(foam, ball);
    Object.values(G).forEach((d, i) => {
      const x = [-1.0, -0.33, 0.33, 1.0][i], st = p.prop("zooStream", x, 0.93, Z - 0.02); st.traverse((o) => { o.castShadow = false; });
      p.tick((t) => { const on = t > 0.4 && !(t % 13 > 10.4); st.visible = on; st.scale.set(1 + 0.12 * sin(t * 21 + i), 0.33, 1 + 0.12 * sin(t * 17 + i)); if (on && (t + i * 0.13) % 0.5 < 0.03) { ring(p, x, 0.6, Z - 0.02, 0.16); drop(p, V(x, 0.62, Z), V(x + (Math.random() - 0.5) * 0.3, 0.6, Z + (Math.random() - 0.5) * 0.2), { up: 0.12, d: 0.35, s: 0.014 }); } });
      const rub = (k) => (t) => { const a = t * 5.2 + i, dr = smooth(10.6, 11.4, t % 13); return V(x + k * (0.045 + dr * 0.1) + 0.02 * sin(a), 0.75 + 0.022 * k * sin(a) + dr * (0.26 + 0.05 * sin(t * 11 + k)), Z - 0.09 + 0.03 * cos(a) * k); };
      grab(p, d, "L", rub(1)); grab(p, d, "R", rub(-1)); d.snap({ down: 0.35, laugh: 0.4 }); d.extra = (R) => R("spine", d.who === "uku" || d.who === "frida" ? 0.1 : 0.22);
      for (const s of ["L", "R"]) for (let j = 0; j < 4; j++) { const o = new THREE.Mesh(ball, foam); d.b[`hand${s}`].add(o); o.position.set(((j % 2) - 0.5) * 0.045 + (s === "L" ? 0.03 : -0.03), -0.03 - 0.02 * (j > 1), 0.03 * ((j % 3) - 1)); p.tick((t) => { const c = t % 13; o.scale.setScalar(max(0.001, (0.022 + 0.008 * sin(t * 3 + j)) * smooth(1.5, 3.5, c) * (1 - smooth(7.4, 9.4, c)))); }); }
    });
    bubbles(p, 16, [-1.7, 1.7], 0.8, Z + 0.15, 0.24);
    p.at(2, () => laughAll(Object.values(G), 0.7)).at(4, () => { G.uku.look = V(0.5, 2.2, 1.5); G.uku.set({ laugh: 1, down: 0 }); }).at(6, () => { G.frida.look = V(-0.6, 2.2, 1.5); G.frida.set({ laugh: 1, down: 0 }); }).at(10.6, () => { Object.values(G).forEach((d) => { d.look = null; d.set({ laugh: 1, down: 0 }); }); p.glitter(V(-0.33, 1.2, 0.6), 14); p.glitter(V(0.33, 1.2, 0.6), 14); });
    return p.tour([[0, 0.3, 1.5, 5.4, 0.1, 0.98, 0.2], [5, 0, 1.6, 5.8, 0, 1.12, 0], [10, -0.2, 1.8, 7.2, 0, 1.3, 0], [14, 0, 1.8, 7.0, 0, 1.28, 0]], 34);
  },

  // ------------------------------------------------------------------ 17
  icecream() {
    const p = garden("pink", { seed: 161, clear: 8.5 }); p.shadowBox(7); path(p, [[-9, 0.9], [0, 0.8], [9, 0.9]], 3.2);
    const st = p.prop("zooIceStand", 3.15, 0, -1.55, 1.15, -0.32); p.tap(st, () => { sound.bells(); p.confetti(V(3, 3.6, -1), 30, 2.6); });
    p.prop("bench", -4.7, 0, -1.4, 1.2, 0.35); p.prop("lamp", -2.9, 0, -2.2); balloon(p, 4.75, 1.5, -1.1, "#5fb8ff", 1.1); balloon(p, 1.75, 1.6, -1.6, "#ffd23f", 1.05); balloon(p, 4.95, 1.4, -1.3, "#ff6fae", 1.0);
    const gi = beast(p, "Giraffe", { x: -5.4, z: -4.6, turn: 0.6, size: 1.1 });
    const G = fam(p, { isa: [-3.0, 0.1, 0.35], ema: [-1.75, 0.0, 0.2], frida: [-0.5, 0.75, 0.25], uku: [0.95, 1.05, -0.15] });
    for (const [n, c] of [["isa", "iceChoco"], ["ema", "iceMint"], ["frida", "iceVanilla"]]) { const d = G[n]; d.snap({ laugh: 0.3 }).arms("rest"); const it = d.hold("R", prop(c), { size: 1.25 / d.group.scale.x ** 0.6, at: [0, -0.09, 0.02] }); licking(p, d, "R", it); p.tap(it.obj, () => { sound.munch(); p.hearts(it.obj.getWorldPosition(V(0, 0, 0)).add(V(0, 0.3, 0))); }); }
    // Uku's drips: he holds it up high to lick it from below
    const u = G.uku, cone = u.hold("L", prop("icePink"), { size: 1.35, at: [0, -0.09, 0.0], up: [0.35, 1, -0.05] }), DROP = "#ff86b4", mat = new THREE.MeshStandardMaterial({ color: DROP, roughness: 0.25 }), geo = new THREE.SphereGeometry(1, 14, 10); p.trash.push(mat, geo);
    const up = (t) => { const k = smooth(1.6, 2.4, t) * (1 - smooth(5.0, 5.8, t)); return [lerp(0.2, 0.005, k), lerp(0.8, 1.23, k), lerp(0.27, 0.37, k)]; }; u.arms(up, "rest").snap({ laugh: 0.3 });
    u.extra = (R, d, t) => R("head", -0.32 * smooth(1.8, 2.6, t) * (1 - smooth(4.6, 5.4, t)));
    const nose = new THREE.Group(); u.b.head.add(nose); nose.position.set(0, 0.156, 0.25); for (const [x, y, s] of [[0, 0.004, 0.036], [0.015, -0.026, 0.02], [-0.017, -0.014, 0.017]]) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, 0); m.scale.set(s, s, s * 0.6); nose.add(m); }
    p.tick((t) => { u.group.rotation.y = lerp(-0.15, 0.95, smooth(1.3, 2.1, t) * (1 - smooth(5.4, 6.1, t))); }); // from the side one sees the drop fall on his nose
    const d1 = p.add(new THREE.Mesh(geo, mat)), a = V(0, 0, 0), b = V(0, 0, 0); let landed = false;
    p.tick((t) => {
      const T = 3.6, k = clamp((t - T) / 0.4); cone.obj.updateWorldMatrix(true, false); u.b.head.updateWorldMatrix(true, false); cone.obj.localToWorld(a.set(0, 0.13, 0.07)); u.b.head.localToWorld(b.set(0, 0.17, 0.262));
      d1.visible = t > 2.4 && k < 1; const g = smooth(2.4, T, t); d1.position.lerpVectors(a, b, k * k); d1.scale.set(0.024 * g, 0.032 * g, 0.024 * g); nose.scale.setScalar(max(0.001, k >= 1 ? 1 + 0.25 * sin(clamp((t - T - 0.4) / 0.4) * PI) : 0.001));
      if (k >= 1 && !landed) { landed = true; sound.pop(); p.glitter(b, 14, 0.8); u.set({ wow: 1, laugh: 0 }); }
    });
    p.at(4.9, () => { u.set({ wow: 0, laugh: 1 }); G.frida.look = G.ema.look = G.isa.look = u.b.head; laughAll([G.isa, G.ema, G.frida]); G.frida.arm.L = "point"; u.arm.R = "out"; }).at(7, () => { G.frida.arm.L = "cheek"; u.hop(0.3); u.arm.R = "wave"; }).at(9.5, () => { G.ema.arm.L = "cheek"; u.arm.R = "up"; });
    p.tick((t) => { if (t > 8 && t % 3 < 0.03) u.hop(0.25); if (t > 4.9) for (const n of ["isa", "ema", "frida"]) G[n].want.laugh = 1; });
    p.tap(nose, () => { sound.squeak(); p.hearts(u.headPos()); });
    return p.tour([[0, -0.2, 1.9, 9.4, 0.1, 1.55, 0], [2.4, 0.5, 1.5, 6.2, 0.55, 1.15, 0.5], [4.6, 0.55, 1.4, 5.2, 0.5, 1.12, 0.5], [7, 0.0, 1.8, 8.6, 0, 1.45, 0], [8, 0, 1.8, 8.6, 0, 1.45, 0]], 34);
  },

  // ------------------------------------------------------------------ 18
  goinghome() {
    const p = garden("sunset", { seed: 171, clear: 9.5, flowers: 60 }); p.shadowBox(8, 0, -0.5); path(p, [[2.6, -9], [2.6, -3], [1.2, 0.6], [-3, 1.2], [-9, 1.0]], 2.8);
    p.puff(-7, 3.2, -40, 15, "#ffb56a", 0.75, true); p.puff(-7, 3.2, -39.5, 7, "#fff0c0", 0.95);
    p.prop("zooGate", 2.7, 0, -2.9, 0.98); for (const x of [0.0, 5.4, 7.7]) p.prop("hedge", x === 0 ? -0.05 : x, 0, -3.0, 1.0); p.prop("lamp", -3.4, 0, -1.9); p.puff(-3.4, 1.65, -1.75, 1.7, "#ffcf80", 0.55, true);
    const gi = beast(p, "Giraffe", { x: 5.0, z: -4.9, turn: -0.5, size: 1.1 }), pe = beast(p, "Penguin", { x: 2.0, z: -2.0, turn: -0.35, size: 0.95 }), ch = beast(p, "Chick", { x: 2.65, z: -1.75, turn: -0.4, size: 0.7 }), go = beast(p, "Goat", { x: 3.45, z: -1.75, turn: -0.6, size: 1.05 }), mo = beast(p, "MonkeyBaby", { x: 1.9, y: 3.95, z: -2.8, turn: -0.2, size: 0.72 }).snap({ sit: 1 });
    const isa = p.girl("isa", { x: -2.75, z: 0.75, turn: 0.1 }).snap(), ema = p.girl("ema", { x: -1.45, z: 0.35, turn: 0.1 }).snap({ laugh: 0.2 }), frida = p.girl("frida", { lo: true, x: 0.15, z: 1.05, turn: 0.6 }).snap({ laugh: 0.4 });
    ema.hold("L", prop("zooBag"), { size: 0.98, at: [0, -0.6, 0] }); ema.arms("rest");
    // Uku sleeps in Dad's arms
    const uku = p.girl("uku", { onTap: (d) => { sound.purr(); p.hearts(d.headPos(), "z", 2); return false; } }).snap({ sleep: 1, sit: 0.5 }).arms(() => [0.12, 0.75, 0.2]).snap(); uku.want.sit = uku.now.sit = 0.55;
    const M = new THREE.Matrix4().makeBasis(V(0, 0.35, -0.94).normalize(), V(-0.93, 0.36, 0.1).normalize(), V(0, 0, 1)), Y = V(-0.95, 0.31, 0).normalize(), Zz = V(0.2, 0.62, 0.76); Zz.addScaledVector(Y, -Zz.dot(Y)).normalize(); M.makeBasis(V(0, 0, 0).crossVectors(Y, Zz), Y, Zz); const Q = new THREE.Quaternion().setFromRotationMatrix(M);
    uku.lying = true; isa.arms((t) => [0.2, 0.81, 0.24], (t) => [0.17, 0.86, 0.24]).snap(); isa.look = uku.b.head;
    p.tick((t) => { isa.group.updateMatrixWorld(true); uku.at.copy(isa.group.localToWorld(V(0.33, 0.755 + 0.004 * sin(t * 1.5), 0.24))); uku.group.quaternion.copy(isa.group.quaternion).multiply(Q); });
    // the way home: some steps first
    p.tick((t) => { const k = smooth(0, 1, clamp(t / 3.2)), w = t < 3 ? 1 : 0; isa.at.x = lerp(-1.4, -2.75, k); ema.at.x = lerp(-0.1, -1.45, k); frida.at.x = lerp(1.5, 0.15, k); for (const [d, a] of [[isa, 0.12], [ema, 0.15], [frida, 0.55]]) { d.want.walk = w; d.group.rotation.y = lerp(-0.95, a, smooth(2.8, 3.6, t)); } isa.pace = 0.7; });
    frida.arms("rest"); p.at(3.2, () => { frida.look = V(3.2, 1.7, 1.1); frida.arms("rest", "wave").set({ laugh: 0.7, talk: 0.7 }); gi.look = frida.b.head; pe.look = go.look = frida.b.head; ema.look = uku.b.head; }).at(4.4, () => { pe.set({ cheer: 1 }); mo.set({ cheer: 1, laugh: 0.7 }); }).at(5.2, () => { go.set({ open: 0.9 }); gi.set({ laugh: 0.6 }); }).at(6.2, () => { go.set({ open: 0 }); frida.set({ talk: 0, laugh: 1 }).arms("high"); ch.hop(0.3); }).at(8.2, () => { frida.arms("rest", "wave"); ema.arms("rest", "wave"); }).at(10, () => { frida.look = null; }).at(12, () => { frida.look = V(3.2, 1.7, 1.1); frida.arms("wave"); });
    p.tick((t) => { if (t > 5 && t % 3 < 0.03) ch.hop(0.3); }); let nx = 1; const z = V(0, 0, 0); p.tick((t) => { if (t > nx) { nx = t + 1.6; p.floatUp("Z", uku.headPos(z).add(V(-0.1, 0.35, 0.2)), 0.4); } });
    fireflies(p, 14);
    return p.tour([[0, -0.6, 1.8, 8.4, -0.6, 1.5, 0], [4, -0.2, 1.9, 9.4, 0.1, 1.7, 0], [10, 0.2, 2.0, 10.2, 0.35, 1.85, 0], [11, 0.2, 2.0, 10.2, 0.35, 1.85, 0]], 34);
  },

  // ------------------------------------------------------------------ 19
  bedtime() {
    const p = new Page("roomNight"); room(p, "roomBed", { curtain: "#c987c4" });
    bed(p, -1.4, 0, 0.45, "frida"); p.prop("rug", -0.4, 0.01, 2.3, 1.1); p.prop("nightstand", 0.72, 0, 0.0, 1.05); const crown = p.prop("crownFrida", 0.72, 0.66, 0.02, 0.95); p.jewels(crown, 2); p.tap(crown, () => { sound.chime(); p.glitter(crown.position.clone().add(V(0, 0.15, 0)), 18); });
    const dream = (x, y, i, s, fill) => thought(p, x, y, 0.1, s, 2.6 + i * 1.4, fill), put = (g, n, o) => { const a = beast(p, n, { ...o, x: 0 }); a.at.set(o.x ?? 0, o.y ?? 0.07, o.z ?? 0.05); g.add(a.group); a.group.traverse((q) => { q.castShadow = false; }); return a; };
    for (const [i, [x, y, s]] of [[-1.98, 1.36, 0.05], [-1.78, 1.52, 0.08]].entries()) thought(p, x, y, 0.4, s, 1.6 + i * 0.4);
    dream(-1.15, 1.72, 0, 0.45, (g) => { const a = put(g, "Giraffe", { size: 0.27, turn: 0.45 }); p.at(5, () => a.set({ chew: 1 })).at(9, () => a.set({ chew: 0, laugh: 1 })); });
    dream(0.0, 2.15, 1, 0.55, (g) => { const a = put(g, "Elephant", { size: 0.3, turn: 0.6, x: -0.06 }); p.tick((t) => a.set({ trunkUp: t > 4 && t % 5 > 2 ? 1 : 0 })); });
    dream(1.3, 1.85, 2, 0.6, (g) => { const a = put(g, "Penguin", { size: 0.62, x: -0.24, turn: 0.2 }), b = put(g, "Chick", { size: 0.46, x: 0.2, turn: -0.3, z: 0.12 }); p.tick((t) => { a.want.walk = 0.7; b.want.walk = 0.7; if (t % 3 < 0.03) b.hop(0.1); }); });
    dream(2.5, 1.35, 3, 0.55, (g) => { const a = put(g, "Goat", { size: 0.66, turn: -0.55 }); p.at(7, () => a.set({ open: 0.8 })).at(8, () => a.set({ open: 0 })).at(11, () => a.set({ laugh: 1 })); });
    zzz(p, -2.15, 1.5, 0.85, 0.22, 2.1);
    return p.cam([-1.6, 1.75, 5.0, -1.6, 1.05, 0.4], [0.1, 1.95, 7.6, 0.05, 1.7, 0.1], 6, 34);
  },

  // ------------------------------------------------------------------ 20
  end() {
    const p = garden("night", { seed: 181, clear: 10, flowers: 70, castle: [-7.5, 0, -15, 0.9, 0.4] }); p.shadowBox(7.5); p.stars(220); p.moon(-11.5, 15.5, -42, 4.8); path(p, [[0, 7], [0, 2], [0, -2.5], [0.8, -7]], 3.0, "#d8c8b8", "#a89a98");
    p.prop("zooGate", 0, 0, -2.0, 1.0); for (const x of [-4.2, -6.5, 4.3, 6.6]) p.prop("hedge", x, 0, -2.1, 1.15); for (const x of [-3.3, 3.3]) { p.prop("lamp", x, 0, -0.9); p.puff(x, 1.65, -0.7, 1.7, "#ffcf80", 0.6, true); }
    for (const [x, y] of [[-1.9, 3.5], [-1.2, 4.0], [0, 4.25], [1.2, 4.0], [1.9, 3.5]]) p.puff(x, y, -1.7, 0.5, "#ffd98a", 0.5, true);
    const gi = beast(p, "Giraffe", { x: 3.0, z: -3.6, turn: -0.35, size: 1.12 }), el = beast(p, "Elephant", { x: -4.5, z: -0.7, turn: 0.55, size: 0.95 }), pe = beast(p, "Penguin", { x: -1.55, z: 1.0, turn: 0.2, size: 1.05 }), ch = beast(p, "Chick", { x: -0.75, z: 1.4, turn: 0.1, size: 0.75 }), go = beast(p, "Goat", { x: 0.75, z: 0.85, turn: -0.35, size: 1.2 }), ra = beast(p, "RabbitWhite", { x: 1.75, z: 1.35, turn: -0.25, size: 0.95 }), to = beast(p, "Tortoise", { x: 4.1, z: 0.4, turn: -0.6, size: 1.1 }), mo = beast(p, "MonkeyBaby", { x: 1.0, y: 4.0, z: -1.9, turn: -0.1, size: 0.78 }).snap({ sit: 1, laugh: 0.4 });
    p.at(1.6, () => pe.set({ cheer: 1 })).at(2.6, () => el.set({ trunkUp: 1 })).at(3.4, () => { go.hop(0.3); mo.set({ cheer: 1 }); }).at(4.6, () => { ra.set({ cheer: 1 }); ch.hop(0.3); }).at(6, () => { el.set({ trunkUp: 0 }); pe.set({ cheer: 0 }); gi.set({ laugh: 0.6 }); }).at(8, () => { mo.set({ cheer: 0 }); ra.set({ cheer: 0 }); gi.set({ laugh: 0 }); }).at(10, () => { to.set({ sleep: 1 }); el.set({ trunkUp: 1 }); }).at(12, () => { el.set({ trunkUp: 0 }); ch.set({ sleep: 1 }); });
    p.at(2, () => p.firework(V(-6, 10.5, -20))).at(3.6, () => p.firework(V(6.5, 11.5, -20))).at(5.4, () => p.firework(V(0.5, 13, -22)));
    p.miss = (ray) => { const q = ray.at(24, V(0, 0, 0)); if (q.y > 3) { sound.whizz(); p.firework(q); } }; p.tick((t) => { if (t % 4 < 0.03) ch.hop(0.25); if (t > 9 && t % 5 < 0.03) p.firework(V(-7 + Math.random() * 14, 10 + Math.random() * 3, -21)); });
    fireflies(p, 12); p.lift = -0.12;
    return p.cam([0, 2.0, 9.2, 0, 1.9, 0], [0, 2.4, 12.0, 0, 2.6, 0], 9, 36);
  },
};
for (const [n, f] of Object.entries(PAGES)) PAGES[n] = () => mow(f());

// ---------------------------------------------------------------- small sets
/** the yard of the children's zoo */
function pen(light, seed, wide = false) {
  const p = garden(light, { seed, clear: 10, flowers: 60 }); p.shadowBox(6.5);
  if (!wide) patch(p, 0.2, -0.2, 6.2, 2.6, "#efd9a6", "#cfd48c");
  const z = wide ? -4.2 : -2.9; fence(p, -9, z, 9, z); p.prop("bush", -6.4, 0, z - 0.6, 1); p.prop("tree", -5.6, 0, z - 3.2, 1.4); return p;
}
/** rabbits that hop about their places: [rabbit, x, z, how far] */
function bunnies(p, list) {
  list.forEach(([r, x, z, far], i) => {
    const at = (n) => [x + far * sin(n * 2.4 + i), z + far * 0.6 * cos(n * 1.7 + i)], T = 2.3;
    p.tick((t) => { const k = (t + i * 0.8) / T, n = Math.floor(k), f = clamp(((k - n) * T) / 0.5), [x0, z0] = at(n), [x1, z1] = at(n + 1); r.at.set(lerp(x0, x1, f), 4 * f * (1 - f) * 0.2, lerp(z0, z1, f)); const a = Math.atan2(x1 - x0, z1 - z0), b = clamp(a, -1.5, 1.5); r.group.rotation.y += (b - r.group.rotation.y) * 0.12; r.want.chew = f >= 1 ? 1 : 0; r.want.down = f >= 1 && n % 2 ? 0.8 : 0; });
  });
}
/** a leaf that sails to the ground */
let leafGeo, leafMats;
function drop2(p, at) {
  if (p.bits.length > 260) return;
  leafGeo ??= new THREE.CircleGeometry(0.07, 6).scale(1, 0.55, 1); leafMats ??= ["#5fbf63", "#a6e07a", "#7fce68"].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  const o = p.add(new THREE.Mesh(leafGeo, leafMats[(Math.random() * 3) | 0])), life = 2.6 + Math.random(), s = Math.random() * 6; o.position.copy(at).add(V((Math.random() - 0.5) * 0.7, Math.random() * 0.3, (Math.random() - 0.2) * 0.5));
  p.bits.push({ m: o, life, own: [], step(dt) { if (o.position.y > 0.05) { o.position.y -= dt * 0.95; o.position.x += sin(this.life * 4 + s) * dt * 0.7; o.rotation.x += dt * 2.6; o.rotation.y += dt * 1.8; } if (this.life < 0.4) o.scale.setScalar(this.life * 2.5); } });
}
function dust(p, at) { const m = p.puff(at.x, at.y, at.z, 0.12, "#f6e2b8", 0.5); p.bits.push({ m, life: 0.9, own: [], step(dt) { const k = 1 - this.life / 0.9; m.position.y += dt * 0.22; m.scale.setScalar(0.12 + 0.3 * k); m.material.opacity = 0.45 * (1 - k); } }); }
/** a hanging line between two places, only while `when(t)` */
function reins(p, a, b, when) {
  const n = 14, pos = new Float32Array(n * 6), g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
  const m = new THREE.MeshBasicMaterial({ color: "#ff5f9f", side: THREE.DoubleSide }), o = p.add(new THREE.Mesh(g, m)); o.frustumCulled = false; p.trash.push(g, m);
  p.tick((t) => { o.visible = when(t); if (!o.visible) return; const A = a().clone(), B = b().clone(); for (let i = 0; i < n; i++) { const k = i / (n - 1), y = lerp(A.y, B.y, k) - 0.14 * sin(k * PI); pos.set([lerp(A.x, B.x, k), y - 0.011, lerp(A.z, B.z, k), lerp(A.x, B.x, k), y + 0.011, lerp(A.z, B.z, k)], i * 6); } g.attributes.position.needsUpdate = true; });
  return o;
}
/** a little cloud with something on it that appears at t0; without `fill` just a puff of the thought */
function thought(p, x, y, z, s, t0, fill = null) {
  const g = p.add(new THREE.Group()), c = prop("cloud"); c.scale.set(s, s * 0.5, s * 0.7); c.position.y = fill ? -0.28 * s : 0; g.add(c); fill?.(g); const i = x * 3;
  g.traverse((o) => { o.castShadow = false; });
  p.tick((t) => { const k = smooth(t0, t0 + 0.9, t); g.scale.setScalar(max(0.001, k)); g.position.set(x, y + 0.04 * sin(t * 0.9 + i), z); });
  p.tap(c, () => { sound.magic(); p.glitter(g.position, 16, 1.0); });
  return g;
}
function fireflies(p, n) {
  for (let i = 0; i < n; i++) { const f = p.puff(0, 0, 0, 0.16, "#fff3a0", 0.9, true), o = i * 1.7, r = 2 + (i % 5) * 1.0; p.tick((t) => { f.position.set(sin(t * 0.23 + o) * r + sin(o) * 2.4, 0.7 + 0.6 * sin(t * 0.6 + o) + (i % 4) * 0.5, 0.4 + cos(t * 0.3 + o) * 1.8); f.material.opacity = 0.35 + 0.55 * max(0, sin(t * 2.1 + o)); }); }
}
