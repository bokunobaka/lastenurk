// Rex ja Frida: what the pages share. The two worlds, the glowing door, dinosaurs on Frida's stage, roars, mud.
import * as THREE from "three";
import { Page, LIGHT, groundMesh, hills, rand } from "./stage.js";
import { prop, many } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { sound } from "./sound.js";
import { V } from "./places.js";
import { Dino } from "../../rex3d/src/dino.js";
import { stick } from "../../rex3d/src/common.js";

const { sin, cos, PI, max, min, abs } = Math;

// Rex's valley: Frida's light, but greener and warmer
LIGHT.valley = { ...LIGHT.day, sky: ["#58b4f5", "#aadfff", "#eef9ee"], fog: "#d9f1ea", ground: ["#93d160", "#6fb950"], hemi: ["#e0f2ff", "#c9d39c", 1.35] };
LIGHT.valleyGold = { ...LIGHT.gold, ground: ["#a0cf5c", "#7db84e"] };
LIGHT.valleyDusk = { ...LIGHT.sunset, sky: ["#5a56b8", "#f58fb0", "#ffcf98"], ground: ["#8ab765", "#69a35b"] };
LIGHT.roomNight = { ...LIGHT.roomNight, sun: "#ffe0dc", sunK: 1.45, hemi: ["#cdbcf0", "#7d6282", 1.0] }; // night, with a little warmth for her face
export const REX = 0.74; // Rex beside Frida: half a head taller than her crown

export class World extends Page {
  /** a dinosaur of the Rex books; size 1 = as tall as in those */
  dino(name, { size = REX, onTap, ...o } = {}) {
    const d = new Dino(name, { size, ...o });
    this.dinos.push(d);
    this.add(d.group);
    this.tap(d.group, () => { if (onTap?.(d) === false) return; d.hop(name === "bruuno" ? 0.35 : 0.7); sound.hop(); this.hearts(d.headPos()); });
    return d;
  }
  rex(o) { return this.dino("rex", o); }
  /** the castle garden */
  garden(o = {}) { this.meadow({ castle: [-6.2, 0, -14, 1], ...o }); return this; }
  /** the dinosaurs' valley: volcano, palms, ferns, round stones */
  valley({ seed = 1, volcano = [-13, -36, 12], clear = 8, flowers = 60, clouds = 7, night = false, trees = 1, side = 0 } = {}) {
    const r = rand(seed), g = groundMesh(this.L.ground);
    this.trash.push(g.geometry, g.material);
    if (!side) this.add(g);
    if (volcano) {
      const [x, z, s] = volcano, v = this.prop("volcano", x, hills(x, z) - 1, z, s), top = v.position.y + s;
      v.traverse((o) => { o.castShadow = false; });
      this.volcano = v;
      const smoke = [0, 1, 2, 3, 4].map(() => this.puff(x, 0, z, 1, "#ffffff", 0.5));
      this.tick((t) => smoke.forEach((m, i) => { const k = (t * 0.09 + i / 5) % 1; m.position.set(x + sin(k * 5 + i) * 0.6 + k * 3, top + k * 6, z); m.scale.setScalar(1.6 + k * 4.5); m.material.opacity = (night ? 0.2 : 0.5) * sin(k * PI); }));
      this.tap(v, () => { sound.puff(); for (let i = 0; i < 3; i++) this.glitter(V(x, top + 0.5, z), 14, 5, "#ff9a4d", 1.4); });
    }
    const put = (n, x0, x1, z0, z1, s0, s1, ok = () => true) => {
      const out = [];
      for (let i = 0; i < n * 6 && out.length < n; i++) { const x = lerp(x0, x1, r()), z = lerp(z0, z1, r()); if (ok(x, z) && (!side || x > side)) out.push([x, hills(x, z) - 0.05, z, lerp(s0, s1, r()), r() * 6.28]); }
      return out;
    };
    const free = (x, z) => Math.hypot(x / 1.35, z + 1) > clear, far = { shadow: false };
    this.add(many("dinoTree", put(22 * trees, -34, 34, -34, -10, 1.1, 1.9, free), far));
    this.add(many("palm", put(7, -19, 19, -17, -7, 1, 1.5, free), far));
    this.add(many("dinoBush", put(14 * trees, -22, 22, -18, -6.5, 0.8, 1.5, free), far));
    this.add(many("rock", put(8, -14, 14, -12, -2, 0.5, 1.3, free), far));
    this.add(many("fern", put(10, -13, 13, -11, -3, 0.8, 1.4, free), far));
    if (side) return this;
    this.add(many("grass", put(210, -15, 15, -14, 5, 0.8, 1.6), far));
    for (const f of ["flowerWhite", "flowerYellow", "flowerBlue"]) this.add(many(f, put(flowers / 3, -13, 13, -12, 3.5, 0.7, 1.1, (x, z) => Math.hypot(x / 1.4, z - 0.5) > 3.4), far));
    if (clouds && !night) this.sky(clouds, r);
    return this;
  }
}

// ------------------------------------------------------------------ the door
const SWIRL = new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
  vertexShader: "varying vec2 q; void main() { q = position.xy - vec2(0.0, 0.88); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `varying vec2 q; uniform float t; uniform vec3 a, b;
    void main() {
      float r = length(q * vec2(1.15, 0.85)), w = atan(q.y, q.x);
      float s = 0.5 + 0.5 * sin(w * 3.0 + r * 9.0 - t * 1.7), s2 = 0.5 + 0.5 * sin(w * 2.0 - r * 13.0 + t * 1.1);
      vec3 c = mix(a, b, s * 0.7 + s2 * 0.3);
      c = mix(c, vec3(1.0, 0.98, 0.86), smoothstep(0.75, 0.0, r) * 0.85);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});
let hole;
const holeGeo = () => {
  if (hole) return hole;
  const s = new THREE.Shape();
  s.moveTo(-0.69, 0.05); s.lineTo(0.69, 0.05); s.lineTo(0.69, 1.05); s.absarc(0, 1.05, 0.69, 0, PI, false); s.closePath();
  return (hole = new THREE.ShapeGeometry(s, 24));
};
const TO = { garden: ["#ff8fd0", "#ffd36b"], valley: ["#5fd98a", "#ffe06b"] };

/** the glowing door. open 0..1 (st.open, st.want), size (st.k = part of it), to = which world shines through; tap = it rattles, knocks and glitters */
export function gate(p, x, z, { y = 0, turn = 0, size = 1, open = 0, to = "garden", glow = 1, onTap } = {}) {
  const g = p.add(new THREE.Group()), leaf = prop("meetDoorLeaf"), light = new THREE.Mesh(holeGeo(), SWIRL);
  g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(size);
  leaf.position.set(-0.68, 0, 0.02); light.position.z = -0.05;
  g.add(prop("meetDoorFrame"), leaf, light);
  SWIRL.uniforms.a.value.set(TO[to][0]); SWIRL.uniforms.b.value.set(TO[to][1]);
  const halo = p.puff(0, 1.0, -0.45, 5.2, TO[to][1], 0.5, true), geo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
  const m = new THREE.MeshBasicMaterial({ map: halo.material.map, color: TO[to][1], transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  p.trash.push(geo, m);
  const pool = new THREE.Mesh(geo, m); pool.position.set(0, 0.03, 1.0); pool.scale.set(3.4, 1, 2.6);
  g.add(halo, pool);
  const st = { g, leaf, light, open, want: open, k: 1, glow, hit: -9, size, at: (dx = 0, dy = 0, dz = 0) => g.localToWorld(V(dx, dy, dz)) };
  st.knock = () => { st.hit = p.t; };
  p.tick((t, dt) => {
    SWIRL.uniforms.t.value = t;
    st.open += (st.want - st.open) * (1 - Math.exp(-dt * 4));
    const u = t - st.hit, shake = u < 0.7 ? sin(u * 34) * (1 - u / 0.7) : 0;
    leaf.rotation.y = -1.9 * st.open - 0.05 * abs(shake) * (st.open < 0.1 ? 1 : 0) + 0.03 * shake;
    leaf.position.x = -0.68 + 0.012 * shake;
    g.scale.setScalar(max(0.001, size * st.k));
    const b = (0.85 + 0.15 * sin(t * 2.1)) * st.glow;
    halo.material.opacity = b * lerp(0.4, 0.62, st.open); m.opacity = b * lerp(0.16, 0.55, st.open);
  });
  let next = 0.4;
  p.tick((t) => { if (t > next && st.k > 0.05) { next = t + 0.32; p.glitter(st.at((Math.random() - 0.5) * 1.7, 0.2 + Math.random() * 1.9, 0.35), 1, 0.35, null, 0.16); } });
  p.tap(g, () => { if (onTap?.(st) === false) return; st.knock(); sound.knock(); sound.magic(); p.glitter(st.at(0, 1.1, 0.5), 22, 1.6, null, 0.2); });
  p.jewels(g, 2, { points: [[0.34, 1.25, 0.12], [-0.34, 1.5, 0.12], [0, 1.95, 0.32], [0.05, 0.4, 0.12]], size: 0.34 });
  return st;
}

// ------------------------------------------------------------------ a roar means hello
/** rings of sound flying from a mouth along a direction */
export function waves(p, from, dir, { size = 1, color = "#ffffff", n = 3 } = {}) {
  const geo = (p.ringGeo ??= (() => { const g = new THREE.RingGeometry(0.82, 1, 40); p.trash.push(g); return g; })()), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir);
  for (let i = 0; i < n; i++) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }), m = p.add(new THREE.Mesh(geo, mat)), t0 = p.t + i * 0.22;
    m.quaternion.copy(q); m.scale.setScalar(0.001);
    p.bits.push({ m, own: [mat], life: 1.1 + i * 0.22, step: () => { const k = clamp((p.t - t0) / 1.05); m.position.copy(from).addScaledVector(dir, k * 1.9 * size); m.scale.setScalar(max(0.001, (0.1 + k * 0.75) * size)); mat.opacity = 0.75 * smooth(0, 0.12, k) * (1 - k); } });
  }
}
/** gives a dinosaur a voice: d.roar() = breath in, MÖÖRRR!, and `hit` is called when it comes out. shake: the picture trembles */
export function roarer(p, d, { hit, size = 1, shake = 1, color } = {}) {
  let t0 = -9, out = true;
  const old = d.extra, from = V(0, 0, 0), dir = V(0, 0, 0);
  d.extra = (R, me, t) => {
    old?.(R, me, t);
    const u = t - t0;
    if (u < 0 || u > 2.6) return;
    const a = smooth(0, 0.45, u) * (1 - smooth(0.5, 0.68, u)), b = smooth(0.5, 0.68, u) * (1 - smooth(1.7, 2.3, u));
    R("spine", -0.2 * a + 0.2 * b); R("head", -0.42 * a - 0.32 * b, 0, sin(t * 31) * 0.03 * b); R("jaw", 0.72 * b + sin(t * 44) * 0.04 * b);
    R("armL", -0.4 * a - 1.0 * b, 0, 0.6 * b); R("armR", -0.4 * a - 1.0 * b, 0, -0.6 * b);
    me.body.scale.multiplyScalar(1 + 0.05 * a);
  };
  d.roaring = () => { const u = p.t - t0; return smooth(0.5, 0.65, u) * (1 - smooth(1.6, 2.1, u)); };
  p.tick((t) => {
    const u = t - t0;
    if (!out && u > 0.58) {
      out = true;
      d.b.head.localToWorld(from.set(0, 0.02, 0.75)); d.b.head.localToWorld(dir.set(0, 0.02, 1.75)).sub(from).setY(dir.y * 0.3).normalize();
      waves(p, from, dir, { size, color }); hit?.(dir);
    }
    if (shake) { const k = d.roaring() * 0.022 * shake; p.scene.position.set(sin(t * 47) * k, sin(t * 53 + 1) * k, 0); }
  });
  d.roar = () => { if (p.t - t0 > 2.2) { t0 = p.t; out = false; return true; } return false; };
  return d;
}
/** Frida's roar: hands like claws and a tiny "möörr" */
export const CLAWS = (t, s) => [0.27 + sin(t * 9 + s) * 0.015, 1.03, 0.25];
export function fridaRoar(p, f, back = "rest") {
  if (p.t - (f.roarT ?? -9) < 1.6) return false;
  f.roarT = p.t;
  const [l, r] = [f.arm.L, f.arm.R], keep = f.want.laugh;
  f.arms(CLAWS).set({ laugh: 1 }); f.hop(0.2);
  p.at(p.t + 0.25, () => { const a = f.group.rotation.y; waves(p, f.headPos().add(V(sin(a) * 0.16, -0.1, cos(a) * 0.16)), V(sin(a), 0.05, cos(a)).normalize(), { size: 0.42, color: "#ff9fd0", n: 2 }); });
  p.at(p.t + 1.3, () => { f.set({ laugh: keep }); if (back) f.arms(back); else f.arms(l, r); });
  return true;
}
/** leaves and petals blown along by a roar */
export function gust(p, from, dir, n = 26, colours = ["#8fd16a", "#ff9fc8", "#ffd86b"]) {
  p.petalGeo ??= (() => { const g = new THREE.CircleGeometry(0.075, 7); g.scale(1, 0.55, 1); p.trash.push(g); return g; })();
  p.petalMats ??= colours.map((c) => { const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }); p.trash.push(m); return m; });
  for (let i = 0; i < n; i++) {
    const m = p.add(new THREE.Mesh(p.petalGeo, p.petalMats[i % 3])), v = dir.clone().multiplyScalar(3 + Math.random() * 4).add(V(0, 0.6 + Math.random() * 1.6, (Math.random() - 0.5) * 1.8));
    m.position.copy(from).add(V((Math.random() - 0.5) * 0.8, (Math.random() - 0.7) * 1.1, (Math.random() - 0.5) * 1.2));
    p.bits.push({ m, v, spin: [Math.random() * 14, Math.random() * 14], life: 2 + Math.random(), air: 0.9 });
  }
}

// ------------------------------------------------------------------ mud
/** spots of mud on somebody, put where a ray from outside meets the body: [bone, angle (0 = front, +: her left), height, size]. st.n = how many show */
export function muddy(p, d, list, n = list.length) {
  p.mudGeo ??= (() => { const g = new THREE.SphereGeometry(1, 12, 8); p.trash.push(g); return g; })();
  p.mudMat ??= (() => { const m = new THREE.MeshStandardMaterial({ color: "#8a5a38", roughness: 0.5 }); p.trash.push(m); return m; })();
  d.group.updateMatrixWorld(true); // not updateWorldMatrix: only this one also prepares skinned meshes for rays
  const ray = new THREE.Raycaster(), c = V(0, 0, 0), s = d.group.scale.x, st = { n }, meshes = [];
  d.body.traverse((o) => { if (o.isSkinnedMesh) { o.computeBoundingSphere(); meshes.push(o); } });
  const spots = list.map(([bone, a, y, r]) => {
    d.body.localToWorld(c.set(0, y, 0));
    const from = d.body.localToWorld(V(sin(a) * 2.5, y, cos(a) * 2.5));
    ray.set(from, c.clone().sub(from).normalize());
    const hit = ray.intersectObjects(meshes, false).find((h) => h.distance < 2.5 * s) ?? null, o = new THREE.Mesh(p.mudGeo, p.mudMat);
    if (!hit || !d.b[bone]) return null;
    p.scene.add(o);
    o.position.copy(hit.point);
    o.lookAt(from);
    d.b[bone].attach(o);
    const k = o.scale.x * r * s;
    return { o, k };
  }).filter(Boolean);
  const size = spots.map((_, i) => (i < n ? 1 : 0));
  p.tick((t, dt) => spots.forEach(({ o, k }, i) => { size[i] += ((i < st.n ? 1 : 0) - size[i]) * min(1, dt * 9 + (t < 0.01 ? 1 : 0)); const w = max(0.001, k * size[i]); o.scale.set(w * (1 + 0.25 * (i % 2)), w, w * 0.17); }));
  st.max = spots.length;
  return st;
}
export const MUD_FRIDA = [["skB1", 0.55, 0.3, 0.05], ["skB0", -0.2, 0.42, 0.06], ["skB7", -0.75, 0.25, 0.045], ["chest", 0.35, 0.84, 0.022], ["skB0", 0.15, 0.2, 0.04], ["head", 0.62, 1.16, 0.02], ["skA1", 0.8, 0.52, 0.035], ["skB6", -1.4, 0.35, 0.055], ["head", -0.75, 1.06, 0.016], ["skB2", 1.5, 0.3, 0.05], ["skB4", 3.0, 0.35, 0.06]];
export const MUD_REX = [["hips", 0.3, 0.72, 0.1], ["spine", -0.35, 1.15, 0.08], ["head", 0.8, 1.7, 0.07], ["hips", -0.8, 0.8, 0.09], ["head", -0.5, 1.62, 0.055], ["hips", 1.3, 0.9, 0.1]];
/** brown drops flying up from a puddle */
export function splash(p, x, z, n = 18) {
  p.dropGeo ??= (() => { const g = new THREE.SphereGeometry(1, 10, 8); p.trash.push(g); return g; })();
  p.mudMat ??= (() => { const m = new THREE.MeshStandardMaterial({ color: "#8a5a38", roughness: 0.5 }); p.trash.push(m); return m; })();
  if (p.bits.length > 260) return;
  for (let i = 0; i < n; i++) {
    const m = p.add(new THREE.Mesh(p.dropGeo, p.mudMat)), a = Math.random() * 6.28, s = 0.8 + Math.random() * 1.4;
    m.scale.setScalar(0.025 + Math.random() * 0.05); m.position.set(x + cos(a) * 0.3, 0.1, z + sin(a) * 0.22);
    p.bits.push({ m, v: V(cos(a) * s, 2.2 + Math.random() * 2.2, sin(a) * s), spin: [0, 0], life: 1.4, air: 0.4 });
  }
}

// ------------------------------------------------------------------ keepsakes and little things
/** the fern tail Stella made; it wags when she likes something (st.wag) */
export function fernTail(p, f, on = true) {
  const o = stick(f, "hips", [0, 0.71, -0.13], prop("meetTail")), st = { o, wag: 0.5, k: on ? 1 : 0, want: on ? 1 : 0 };
  let ph = 0;
  p.tick((t, dt) => { ph += dt * (3 + 7 * st.wag); st.k += (st.want - st.k) * min(1, dt * 6); o.rotation.set(sin(ph * 0.5) * 0.05, sin(ph) * (0.12 + 0.3 * st.wag), 0); o.scale.setScalar(max(0.001, st.k)); });
  return st;
}
/** the pink bow on Rex's tail */
export function tailBow(p, rex, on = true) {
  const o = stick(rex, "tail3", TAILBOW, prop("meetBow")), st = { o, k: on ? 1 : 0, want: on ? 1 : 0 };
  o.rotation.y = PI;
  p.tick((t, dt) => { st.k += (st.want - st.k) * min(1, dt * 6); o.scale.setScalar(max(0.001, st.k * 1.25)); });
  return st;
}
export const TAILBOW = [0, 0.5, -1.22];
/** Frida's crown on Rex's head */
export function crownOn(p, rex, crown = prop("crownFridaLo")) {
  rex.b.head.add(crown);
  crown.position.set(...REXCROWN); crown.rotation.set(0, 0, -0.16); crown.scale.setScalar(1.05);
  return crown;
}
export const REXCROWN = [0.08, 0.72, 0.1];
/** Rex sits on the ground: amount 0..1 in d.seat */
export function sitter(d) {
  const old = d.extra; d.seat = 0;
  d.extra = (R, me, t) => { old?.(R, me, t); const k = me.seat; if (k < 0.01) return; R("legL", -1.3 * k, 0, 0.12 * k); R("legR", -1.3 * k, 0, -0.12 * k); me.body.position.y -= SITDOWN * k; me.body.rotation.x -= 0.12 * k; R("tail1", 0.35 * k); };
  return d;
}
const SITDOWN = 0.32;
export { stick, prop, many };
