// Small sets that the two winter books share: things on the window sill, the Christmas tree, a snowman, a sled with its rope, snowballs.
import * as THREE from "three";
import { prop, snowy } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { V, flames } from "./places.js";
import { sound } from "./sound.js";

const { sin, cos, PI, max, abs } = Math;
const SILL = [2.5, 1.285, -2.5]; // middle of the window sill
const TREE_STAR = 2.7; // where the star sits on the tree

/** a tap makes the thing jump a little; extra(t) also happens */
export function jumpy(p, o, sfx = sound.pop, extra = null, h = 0.25) {
  let t0 = -9; const y0 = () => o.userData.y ?? (o.userData.y = o.position.y);
  p.tap(o, () => { y0(); t0 = p.t; sfx(); extra?.(); });
  p.tick((t) => { const k = (t - t0) / 0.5; if (k >= 0 && k < 1.1) { const e = clamp(k); o.position.y = y0() + 4 * e * (1 - e) * h; } });
  return o;
}
const sparkle = (p, o, y = 0.15) => () => p.glitter(o.getWorldPosition(V(0, 0, 0)).add(V(0, y, 0.1)), 14, 0.8);

/** the window sill at Christmas: slippers, the glowing star, seven candles */
export function sill(p, { slippers = true, bridge = false, star = true } = {}) {
  const [x, y, z] = SILL, out = {};
  if (slippers) for (const [n, dx, a] of [["Frida", -0.5, 0.5], ["Uku", 0.5, -0.5]]) {
    out[n] = jumpy(p, p.prop(`slipper${n}`, x + dx, y, z + 0.06, 1.1, a), sound.hop, null, 0.12);
  }
  if (star) {
    const s = p.prop("windowStar", x, 2.98, -2.42, 0.85), g = p.puff(x, 2.62, -2.4, 1.1, "#ffd060", 0.4, true);
    p.tick((t) => { s.rotation.y = sin(t * 0.7) * 0.3; g.material.opacity = 0.36 + 0.06 * sin(t * 2.1); });
    p.tap(s, () => { sound.chime(); p.glitter(V(x, 2.62, -2.2), 20); });
    out.star = s;
  }
  if (bridge) {
    const b = p.prop("candleBridge", x, y, z + 0.02, 0.86);
    flames(p, b, BRIDGE, 0.022);
    p.tap(b, () => { sound.chime(); sparkle(p, b, 0.35)(); });
    out.bridge = b;
  }
  return out;
}
const BRIDGE = [-0.27, -0.18, -0.09, 0, 0.09, 0.18, 0.27].map((x, i) => [x, 0.292 + 0.16 * (1 - abs(i - 3) / 3), 0]);

/** green garland along the top of the back wall */
export function garland(p, y = 3.98) {
  const g = p.prop("garland", 0, y, -2.5);
  p.tap(g, () => { sound.bells(); for (let i = 0; i < 6; i++) p.glitter(V(-4 + i * 1.6, y - 0.2, -2.2), 6); });
  return g;
}

/** the decorated tree; star: false = not on top yet */
export function tree(p, x, z, s = 0.82, { star = true, gifts = false, turn = 0 } = {}) {
  const g = p.add(new THREE.Group());
  g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = turn;
  g.add(prop("xmasTree"));
  const st = prop("treeStar"); st.position.y = TREE_STAR; g.add(st); st.visible = star;
  p.jewels(g, 9, { points: Array.from({ length: 40 }, (_, i) => { const k = (i * 0.618) % 1, a = i * 2.4, r = 0.95 * (1 - k) ** 0.86; return [sin(a) * r, 0.5 + 2.0 * k, abs(cos(a)) * r]; }), size: 0.26 });
  const halo = p.puff(x, 1.4 * s, z - 0.5, 3.6 * s, "#ffd98a", 0.22, true);
  p.tick((t) => { halo.material.opacity = 0.2 + 0.04 * sin(t * 1.7); });
  p.tap(g, () => { sound.bells(); for (let i = 0; i < 5; i++) p.glitter(V(x + (Math.random() - 0.5) * s, (0.5 + i * 0.45) * s, z + 0.7 * s), 7); });
  if (gifts) for (const [n, dx, dz, a, q] of [["giftPink", -0.75, 0.75, 0.3, 1], ["giftBlue", 0.7, 0.8, -0.3, 0.95], ["giftGreen", 0.05, 1.05, 0.1, 0.95], ["giftRed", -0.3, 0.95, -0.4, 0.9]]) {
    const q2 = p.prop(n, x + dx * s * 1.1, 0, z + dz * s * 1.1, q, a);
    jumpy(p, q2, sound.squeak, sparkle(p, q2, 0.4));
  }
  return { group: g, star: st };
}

/** the snowman; parts can be moved by the page */
export function snowman(p, x, y, z, s = 1, { turn = 0, scarf = true, parent = null } = {}) {
  const g = new THREE.Group();
  (parent ?? p.scene).add(g);
  g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = turn;
  const out = { group: g };
  for (const [k, n, py, pz] of [["big", "snowBig", 0, 0], ["mid", "snowMid", 1.2, 0], ["head", "snowHead", 1.74, 0], ["scarf", "snowScarf", 1.5, 0], ["hat", "topHat", 1.93, -0.01], ["carrot", "carrot", 1.73, 0.25]]) {
    const o = prop(n); o.position.set(0, py, pz); o.userData.home = o.position.clone(); g.add(o); out[k] = o;
  }
  out.scarf.visible = scarf;
  let t0 = -9;
  p.tap(g, () => { t0 = p.t; sound.giggle(0.6); p.hearts(g.localToWorld(V(0, 2, 0.4)), "❤️", 3); });
  p.tick((t) => { const k = clamp(1 - (t - t0) / 1.2); g.rotation.z = sin((t - t0) * 9) * 0.07 * k; });
  return out;
}

/** a rope from one moving place to another; both give a world point */
export function rope(p, a, b, color = "#c98a4a", sag = 0.12) {
  const N = 14, geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 5 * 3), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) { const q = i * 5 + j, r = i * 5 + ((j + 1) % 5); idx.push(q, r, q + 5, r, r + 5, q + 5); }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide }), o = p.add(new THREE.Mesh(geo, m));
  o.frustumCulled = false; p.trash.push(geo, m);
  const A = V(0, 0, 0), B = V(0, 0, 0), q = V(0, 0, 0);
  const before = p.after;
  p.after = (t, dt) => {
    before?.(t, dt);
    a(A); b(B);
    for (let i = 0; i <= N; i++) {
      const k = i / N; q.lerpVectors(A, B, k); q.y -= 4 * k * (1 - k) * sag;
      for (let j = 0; j < 5; j++) { const w = (j / 5) * PI * 2; pos.set([q.x, q.y + sin(w) * 0.014, q.z + cos(w) * 0.014], (i * 5 + j) * 3); }
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return o;
}

/** little foot marks in the snow: [x, z, turn, size] */
export function prints(p, list, night = false) {
  const g = new THREE.SphereGeometry(1, 12, 6), m = new THREE.MeshStandardMaterial({ color: night ? "#5a69b0" : "#a9c1e6", roughness: 1 });
  const im = p.add(new THREE.InstancedMesh(g, m, list.length)), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V(0, 1, 0);
  list.forEach(([x, z, a, s = 1, y = 0], i) => im.setMatrixAt(i, M.compose(V(x, y + 0.004, z), q.setFromAxisAngle(Y, a), V(0.055 * s, 0.008, 0.095 * s))));
  im.receiveShadow = true; p.trash.push(g, m);
  return im;
}
/** a trail of steps along points */
export function trail(p, pts, { step = 0.26, wide = 0.08, size = 1, night = false, upTo = null } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), n = Math.floor(c.getLength() / step), out = [], q = V(0, 0, 0), d = V(0, 0, 0);
  for (let i = 0; i < n; i++) {
    c.getPointAt(i / n, q); c.getTangentAt(i / n, d);
    const s = i % 2 ? 1 : -1; out.push([q.x + d.z * wide * s, q.z - d.x * wide * s, Math.atan2(d.x, d.z), size]);
  }
  const im = prints(p, out, night);
  if (upTo) p.tick((t) => { im.count = Math.round(clamp(upTo(t)) * n); });
  return c;
}

/** a cloud of snow dust */
export function spray(p, at, n = 8, s = 0.5, v = 1.2) {
  for (let i = 0; i < n; i++) {
    const m = p.puff(at.x, at.y, at.z, 0.01, "#ffffff", 0.85), a = Math.random() * 6.28, d = V(cos(a) * v, 0.6 + Math.random() * v, sin(a) * v * 0.6), life = 0.7 + Math.random() * 0.4;
    const b = { m, life, own: [] };
    b.step = (dt) => { d.y -= dt * 2.4; m.position.addScaledVector(d, dt); const k = b.life / life; m.scale.setScalar(s * (1.2 - k * 0.7)); m.material.opacity = 0.8 * k; };
    p.bits.push(b);
  }
}
/** a snowball flies from a to b (world points) in d seconds, then splat */
export function throwBall(p, a, b, { d = 0.75, up = 0.9, s = 0.14, hit = null, quiet = true } = {}) {
  const o = prop("snowBig"); o.scale.setScalar(s); p.add(o);
  const A = a.clone(), B = b.clone(); let k = 0;
  p.bits.push({ m: o, life: d + 0.02, own: [], step: (dt) => {
    if (k >= 1) return;
    k = Math.min(1, k + dt / d);
    o.position.lerpVectors(A, B, k); o.position.y += 4 * k * (1 - k) * up - s * 0.46; o.rotation.x += dt * 9;
    if (k >= 1) { o.visible = false; spray(p, B, 9, 0.4, 1.3); if (!quiet) sound.splat(); hit?.(); }
  } });
}

/** jõuluvana, ready to be hugged */
export function santa(p, opts = {}) {
  return p.girl("santa", { ...opts, onTap: (d) => { sound.hoho(); p.hearts(d.headPos(), "❤️", 4); d.set({ laugh: 1 }); p.at(p.t + 1.6, () => d.set({ laugh: 0.3 })); return false; } });
}
/** a päkapikk: a tap makes it hop and its bell ring */
export function elf(p, name, opts = {}) {
  return p.girl(name, { ...opts, onTap: (d) => { sound.bells(); d.hop(0.5); p.glitter(d.headPos().add(V(0, 0.3, 0.1)), 14, 0.8); return false; } });
}
export const snowProp = (p, ...a) => snowy(p.prop(...a));
