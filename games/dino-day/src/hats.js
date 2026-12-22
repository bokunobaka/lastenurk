// The player's 12 hats: rounded toys made for Rex's head. Origin = the head bone; the head is a ball of about 0.45 around (0, 0.36, 0.06),
// the eyes stand up at (±0.225, 0.54, 0.42) and reach 0.72, the first back plate sticks up at (0, 0.8, -0.04).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MATERIALS } from './assets.js';

export const HAT_ICONS = ['🧢', '🎉', '🌸', '⛑️', '👑', '🏴‍☠️', '🚀', '🤠', '👨‍🍳', '🧙', '🍃', '😎'];
const { PI, sin, cos } = Math;
const TAU = PI * 2;
const v2 = (x, y) => new THREE.Vector2(x, y);
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// collects pieces and melts them into one mesh for matt and one for shiny parts
class Toy {
  constructor() { this.parts = { skin: [], gloss: [] }; }
  add(geo, color, pos = [0, 0, 0], { rot = [0, 0, 0], size = 1, gloss = false, paint, bend } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    if (bend) {
      for (let i = 0; i < p.count; i++) { bend(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); }
    }
    // colours per vertex (`paint` may change the colour by place)
    const c = new THREE.Color();
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.set((paint && paint(v.fromBufferAttribute(p, i))) ?? color).toArray(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (bend) {
      // smooth normals again after bending: the points that fall together share one
      g.computeVertexNormals();
      const n = g.attributes.normal;
      const sum = new Map();
      const key = (i) => `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
      for (let i = 0; i < p.count; i++) { const k = key(i); if (!sum.has(k)) sum.set(k, new THREE.Vector3()); sum.get(k).add(v.fromBufferAttribute(n, i)); }
      for (let i = 0; i < p.count; i++) { v.copy(sum.get(key(i))).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    }
    const s = typeof size === 'number' ? [size, size, size] : size;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s)));
    this.parts[gloss ? 'gloss' : 'skin'].push(g);
    return this;
  }
  ball(c, pos, size, o = {}) { return this.add(new THREE.SphereGeometry(1, o.seg ?? 20, o.rings ?? 14), c, pos, { size, ...o }); }
  /** a turned shape: profile points [radius, height] from bottom to top, rounded off by a curve */
  lathe(c, pts, pos = [0, 0, 0], o = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
    return this.add(new THREE.LatheGeometry(curve.getPoints(o.fine ?? pts.length * 4).map((p) => v2(Math.max(0, p.x), p.y)), o.seg ?? 32), c, pos, o);
  }
  ring(c, r, tube, pos, o = {}) { return this.add(new THREE.TorusGeometry(r, tube, o.rings ?? 10, o.seg ?? 32), c, pos, { rot: [PI / 2, 0, 0], ...o }); }
  tube(c, pts, r, o = {}) {
    const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(path, o.fine ?? 14, r, 10), c, [0, 0, 0], {
      ...o, bend: o.taper && ((v) => { // thinner towards the end
        const t = nearest(path, v);
        const q = path.getPoint(t);
        v.sub(q).multiplyScalar(1 - o.taper * t).add(q);
      }),
    });
  }
  /** a flat shape with soft edges */
  plate(c, shape, depth, pos, o = {}) {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: o.bevel ?? 0.012, bevelSize: o.bevel ?? 0.012, bevelSegments: 3, curveSegments: 16 });
    return this.add(g.translate(0, 0, -depth / 2), c, pos, o);
  }
  done() {
    const g = new THREE.Group();
    for (const [kind, list] of Object.entries(this.parts)) {
      if (!list.length) continue;
      const m = new THREE.Mesh(mergeGeometries(list), MATERIALS[kind]);
      m.geometry.userData.shared = true; // hats live as long as the player
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }
}
function nearest(path, v) {
  let best = 0;
  let d = 9;
  for (let i = 0; i <= 28; i++) { const e = path.getPoint(i / 28).distanceTo(v); if (e < d) { d = e; best = i / 28; } }
  return best;
}
function starShape(r, k = 0.55, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU; const q = i % 2 ? r * k : r; s[i ? 'lineTo' : 'moveTo'](sin(a) * q, cos(a) * q); }
  s.closePath();
  return s;
}
const seat = (g, y, z = -0.03, lean = -0.2, size = 1) => { g.position.set(0, y, z); g.rotation.x = lean; g.scale.setScalar(size); return g; };

const MAKE = [
  // 0 cap: red and white panels, a soft peak over the eyes
  () => {
    const t = new Toy();
    const dome = [[0.46, 0], [0.47, 0.1], [0.42, 0.25], [0.27, 0.36], [0, 0.4]];
    t.lathe(0xf0453f, dome, [0, 0, 0], { paint: (p) => (Math.abs(((Math.atan2(p.x, p.z) / TAU) * 6 + 6.5) % 1 - 0.5) < 0.035 ? 0xffb0a0 : Math.abs(Math.atan2(p.x, p.z)) < TAU / 12 + 0.04 ? 0xfff6ea : undefined), seg: 72 });
    t.ring(0xc92f33, 0.46, 0.022, [0, 0.01, 0]);
    t.ball(0xffd23f, [0, 0.4, 0], [0.055, 0.035, 0.055]);
    const peak = new THREE.Shape().moveTo(-0.44, 0.1).bezierCurveTo(-0.5, 1.0, 0.5, 1.0, 0.44, 0.1).bezierCurveTo(0.3, 0.42, -0.3, 0.42, -0.44, 0.1);
    t.plate(0xf0453f, peak, 0.02, [0, 0.03, 0.02], { rot: [PI / 2, 0, 0], bevel: 0.016, bend: (p) => { p.z += p.x * p.x * 0.45 - 0.05 * p.y; } });
    t.plate(0xf0453f, starShape(0.1), 0.02, [0, 0.19, 0.435], { rot: [-0.32, 0, 0] });
    return seat(t.done(), 0.66, -0.05, -0.3, 0.98);
  },
  // 1 party hat with stripes, a pompon and a frill
  () => {
    const t = new Toy();
    const cols = [0xff5fae, 0xffe35a, 0x5cc8ff];
    t.lathe(0xff5fae, [[0.3, 0], [0.292, 0.03], [0.15, 0.36], [0.03, 0.62], [0, 0.63]], [0, 0, 0], { seg: 48, fine: 40, paint: (p) => cols[Math.floor((((Math.atan2(p.x, p.z) / TAU) * 3 + p.y * 2.6) % 3) + 3) % 3] });
    for (let i = 0; i < 14; i++) t.ball(i % 2 ? 0xffffff : 0xffe35a, [sin((i / 14) * TAU) * 0.3, 0.01, cos((i / 14) * TAU) * 0.3], [0.07, 0.05, 0.07], { seg: 10, rings: 8 });
    for (let i = 0; i < 18; i++) { const y = 1 - (i / 17) * 2; const r = Math.sqrt(1 - y * y); t.ball(i % 2 ? 0xffffff : 0xfff2a8, [cos(i * 2.4) * r * 0.06, 0.65 + y * 0.06, sin(i * 2.4) * r * 0.06], 0.045, { seg: 8, rings: 6 }); }
    const g = seat(t.done(), 0.72, -0.02, -0.12, 1);
    g.rotation.z = -0.16;
    g.position.x = 0.05;
    return g;
  },
  // 2 flower crown
  () => {
    const t = new Toy();
    t.ring(0x5fae4a, 0.42, 0.03, [0, 0, 0]);
    const cols = [0xff8fc7, 0xffffff, 0xffc93f, 0xc49bff, 0xff7a6b];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      const c = cols[i % 5];
      const at = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyEuler(new THREE.Euler(-0.75, 0, 0)).applyEuler(new THREE.Euler(0, a, 0)); return [v.x + sin(a) * 0.43, v.y + 0.03, v.z + cos(a) * 0.43]; };
      const big = i % 2 ? 0.8 : 1.05;
      for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU; t.ball(c, at(cos(b) * 0.066 * big, 0.01, sin(b) * 0.066 * big), 0.05 * big, { seg: 10, rings: 7 }); }
      t.ball(c === 0xffc93f ? 0xff8a3d : 0xffd84d, at(0, 0.045, 0), 0.04 * big, { seg: 10, rings: 7 });
      t.ball(0x6fcb5c, at(0.1, -0.01, -0.03), [0.065, 0.025, 0.045], { rot: [0, a, 0], seg: 8, rings: 6 });
    }
    return seat(t.done(), 0.66, -0.06, -0.24, 0.95);
  },
  // 3 viking helmet with big round horns
  () => {
    const t = new Toy();
    t.lathe(0xb9c4d4, [[0.47, 0], [0.47, 0.12], [0.4, 0.28], [0.24, 0.39], [0, 0.43]], [0, 0, 0], { gloss: true });
    t.ring(0xd99a3c, 0.47, 0.045, [0, 0.02, 0], { gloss: true });
    t.tube(0xd99a3c, [[0, 0.03, 0.48], [0, 0.22, 0.43], [0, 0.39, 0.22], [0, 0.45, 0], [0, 0.39, -0.22], [0, 0.22, -0.43], [0, 0.03, -0.48]], 0.04, { gloss: true, fine: 24 });
    for (let i = 0; i < 8; i++) t.ball(0xffe6a0, [sin((i + 0.5) / 8 * TAU) * 0.5, 0.02, cos((i + 0.5) / 8 * TAU) * 0.5], 0.032, { gloss: true, seg: 8, rings: 6 });
    for (const s of [-1, 1]) {
      t.tube(0xfff1d0, [[s * 0.42, 0.16, 0], [s * 0.62, 0.2, 0], [s * 0.74, 0.36, 0.02], [s * 0.7, 0.58, 0.05]], 0.105, { taper: 0.86, fine: 18, paint: (p) => (p.y > 0.5 ? 0xf0b070 : undefined) });
      t.ball(0xf0b070, [s * 0.705, 0.575, 0.048], 0.018, { seg: 8, rings: 6 });
      t.ring(0xd99a3c, 0.1, 0.03, [s * 0.47, 0.165, 0], { rot: [0, PI / 2, 0], gloss: true, seg: 16 });
    }
    return seat(t.done(), 0.64, -0.06, -0.28, 0.97);
  },
  // 4 crown: gold, velvet inside, jewels
  () => {
    const t = new Toy();
    const n = 7;
    t.add(new THREE.CylinderGeometry(0.35, 0.31, 0.2, 84, 6, true), 0xffc62e, [0, 0.12, 0], { gloss: true, bend: (p) => { const k = (p.y + 0.1) / 0.2; p.y += k * (0.5 + 0.5 * cos(Math.atan2(p.x, p.z) * n)) ** 1.5 * 0.2; } });
    t.add(new THREE.CylinderGeometry(0.325, 0.285, 0.2, 84, 6, true).scale(-1, 1, 1), 0xe8a51e, [0, 0.12, 0], { gloss: true, bend: (p) => { const k = (p.y + 0.1) / 0.2; p.y += k * (0.5 + 0.5 * cos(Math.atan2(p.x, p.z) * n)) ** 1.5 * 0.2; } });
    t.ball(0xd63a6e, [0, 0.12, 0], [0.31, 0.15, 0.31]);
    t.ring(0xffd95a, 0.32, 0.04, [0, 0.02, 0], { gloss: true });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      t.ball(0xffe27a, [sin(a) * 0.375, 0.44, cos(a) * 0.375], 0.045, { gloss: true, seg: 12, rings: 8 });
      t.ball([0xff3f7a, 0x46b8ff, 0x57d98a][i % 3], [sin(a) * 0.345, 0.15, cos(a) * 0.345], [0.045, 0.055, 0.045], { gloss: true, seg: 12, rings: 8 });
    }
    return seat(t.done(), 0.68, -0.04, -0.16, 1.02);
  },
  // 5 pirate hat: the brim folded up front and back, a smiling skull
  () => {
    const t = new Toy();
    const navy = 0x2f2a55;
    t.lathe(navy, [[0.4, 0], [0.4, 0.14], [0.33, 0.28], [0.18, 0.35], [0, 0.37]]);
    const flap = new THREE.Shape().moveTo(-0.72, 0.02).bezierCurveTo(-0.6, 0.2, -0.36, 0.3, 0, 0.5).bezierCurveTo(0.36, 0.3, 0.6, 0.2, 0.72, 0.02).bezierCurveTo(0.4, -0.1, -0.4, -0.1, -0.72, 0.02);
    for (const s of [1, -1]) {
      const wrap = (p) => { p.z += -p.x * p.x * 0.85; };
      t.plate(0xffc93f, flap, 0.02, [0, -0.005, s * 0.45], { rot: [0, s < 0 ? PI : 0, 0], size: [1.04, 1.07, 1], bend: wrap, bevel: 0.015 });
      t.plate(navy, flap, 0.03, [0, 0, s * 0.468], { rot: [0, s < 0 ? PI : 0, 0], bend: wrap, bevel: 0.02 });
    }
    t.ball(0xffffff, [0, 0.22, 0.5], [0.115, 0.1, 0.04]).ball(0xffffff, [0, 0.13, 0.5], [0.065, 0.05, 0.035]);
    for (const s of [-1, 1]) {
      t.ball(navy, [s * 0.042, 0.215, 0.533], [0.028, 0.034, 0.014], { seg: 10, rings: 8 });
      t.tube(0xffffff, [[-0.17, 0.05 + s * 0.045, 0.478], [0, 0.055, 0.505], [0.17, 0.05 - s * 0.045, 0.478]], 0.017);
    }
    return seat(t.done(), 0.66, -0.06, -0.26, 0.92);
  },
  // 6 astronaut helmet: a clear bubble around the whole head
  () => {
    const t = new Toy();
    t.ring(0xf4f6fb, 0.52, 0.085, [0, -0.17, 0.02]).ring(0xff8a3d, 0.53, 0.035, [0, -0.085, 0.02], { gloss: true });
    for (const s of [-1, 1]) {
      t.ball(0xf4f6fb, [s * 0.74, 0.42, 0.1], [0.075, 0.17, 0.17]).ball(0xff8a3d, [s * 0.8, 0.42, 0.1], [0.045, 0.1, 0.1], { gloss: true });
    }
    t.tube(0xc9d2e0, [[0.8, 0.5, 0.1], [0.86, 0.8, 0.06], [0.82, 1.08, 0.02]], 0.018).ball(0xff4f7f, [0.82, 1.12, 0.02], 0.06, { gloss: true });
    const g = t.done();
    const glass = new THREE.MeshStandardMaterial({ color: 0xd6efff, roughness: 0.04, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 1.4 });
    glass.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float edge = pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.6);
        diffuseColor.a = 0.05 + edge * 0.6; outgoingLight += vec3(0.75, 0.9, 1.0) * edge * 0.5;
        // two soft window reflections
        vec2 q = normal.xy; float w = smoothstep(0.05, 0.0, abs(length(q - vec2(-0.1, 0.05)) - 0.72) - 0.045) * smoothstep(0.35, 0.6, q.y) * smoothstep(0.0, 0.2, -q.x); diffuseColor.a += w * 0.6; outgoingLight += w;
        #include <opaque_fragment>`);
    };
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.79, 40, 28), glass);
    bubble.geometry.userData.shared = true;
    bubble.position.set(0, 0.42, 0.12);
    bubble.scale.set(0.94, 0.86, 1);
    bubble.renderOrder = 3;
    g.add(bubble);
    return g;
  },
  // 7 cowboy hat: rolled brim, a dent on top
  () => {
    const t = new Toy();
    const dent = (p) => { const top = smooth(0.15, 0.4, p.y); p.x *= 1 - top * 0.12; p.y -= top * 0.12 * Math.exp(-(p.x * p.x) / 0.012); const pinch = top * Math.exp(-((p.z - 0.25) ** 2) / 0.02); p.x *= 1 - 0.25 * pinch; };
    t.lathe(0xb9793e, [[0.4, 0], [0.38, 0.16], [0.35, 0.33], [0.24, 0.42], [0, 0.43]], [0, 0, 0], { bend: dent, seg: 48, fine: 28 });
    t.lathe(0x5b2f1c, [[0.4, 0.02], [0.408, 0.06], [0.395, 0.11]], [0, 0, 0]);
    t.plate(0xffd23f, starShape(0.08), 0.02, [0, 0.07, 0.42], { gloss: true });
    const roll = (p) => { const r = Math.hypot(p.x, p.z); const k = smooth(0.42, 0.75, r); p.y += k * (0.42 * (p.x / r) ** 2 - 0.07 * (p.z / r) ** 2) * (0.6 + k); p.x *= 1 - k * 0.1; };
    t.lathe(0xb9793e, [[0.36, -0.018], [0.6, -0.02], [0.73, -0.012], [0.75, 0.006], [0.73, 0.022], [0.6, 0.02], [0.36, 0.022]], [0, 0, 0], { bend: roll, seg: 56, fine: 24 });
    return seat(t.done(), 0.69, -0.07, -0.22, 0.9);
  },
  // 8 chef's hat: a puffy cloud on a band
  () => {
    const t = new Toy();
    t.lathe(0xffffff, [[0.36, 0], [0.365, 0.08], [0.35, 0.22]], [0, 0, 0], { seg: 48, paint: (p) => (Math.abs(((Math.atan2(p.x, p.z) / TAU) * 24 + 24) % 1 - 0.5) < 0.12 ? 0xdfe6f5 : undefined) });
    t.ring(0xff6b5e, 0.36, 0.028, [0, 0.03, 0]);
    for (let i = 0; i < 7; i++) t.ball(0xffffff, [sin((i / 7) * TAU) * 0.26, 0.34 + (i % 2) * 0.03, cos((i / 7) * TAU) * 0.26], 0.2);
    t.ball(0xffffff, [0, 0.46, 0], [0.32, 0.2, 0.32]);
    const g = seat(t.done(), 0.67, -0.05, -0.2, 1);
    g.rotation.z = 0.08;
    return g;
  },
  // 9 wizard hat: floppy tip, stars and a moon
  () => {
    const t = new Toy();
    const flop = (p) => { const k = Math.max(0, p.y - 0.28); p.x += k * k * 0.75; p.z -= k * k * 0.25; p.y -= k * k * 0.32; p.x += sin(p.y * 13) * 0.012 * smooth(0.1, 0.4, p.y); };
    t.lathe(0x5a45c4, [[0.4, 0], [0.37, 0.06], [0.27, 0.35], [0.15, 0.68], [0.04, 0.98], [0, 1.0]], [0, 0, 0], { bend: flop, fine: 44, seg: 36 });
    t.lathe(0xffc93f, [[0.395, 0.03], [0.4, 0.08], [0.365, 0.13]]);
    t.lathe(0x4b38a8, [[0.34, -0.015], [0.6, -0.045], [0.69, -0.03], [0.7, -0.01], [0.68, 0.005], [0.34, 0.03]], [0, 0, 0], { bend: (p) => { const r = Math.hypot(p.x, p.z); p.y += 0.035 * sin(Math.atan2(p.x, p.z) * 3 + 0.6) * smooth(0.42, 0.7, r); }, seg: 56 });
    const on = (a, y, geo, c, turn = 0) => { const q = new THREE.Vector3(0, y, 0); flop(q); const r = 0.395 - y * 0.36 + 0.004; t.add(geo, c, [q.x + sin(a) * r, q.y, q.z + cos(a) * r], { rot: [-0.36, a, turn, 'YXZ'], gloss: true }); };
    const star = (r) => new THREE.ExtrudeGeometry(starShape(r), { depth: 0.012, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 });
    on(0.35, 0.3, star(0.075), 0xffe066, 0.2);
    on(-0.7, 0.42, star(0.05), 0xffe066, -0.3);
    on(1.7, 0.36, star(0.065), 0xffe066);
    on(-1.9, 0.27, star(0.07), 0xffe066, 0.4);
    on(3.1, 0.38, star(0.07), 0xffe066);
    on(-0.12, 0.56, star(0.045), 0xffe066, 0.5);
    const moon = new THREE.Shape().absarc(0, 0, 0.075, 0.6, TAU - 0.6, false).quadraticCurveTo(-0.03, 0, 0.062, 0.042);
    on(-0.3, 0.25, new THREE.ExtrudeGeometry(moon, { depth: 0.012, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), 0xfff2b8, -0.4);
    return seat(t.done(), 0.7, -0.06, -0.24, 0.9);
  },
  // 10 leaf crown with berries
  () => {
    const t = new Toy();
    t.ring(0x8a5a34, 0.42, 0.03, [0, 0, 0]);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const tall = i % 2 ? 0.17 : 0.24;
      const leaf = new THREE.SphereGeometry(1, 14, 10);
      t.add(leaf, i % 2 ? 0x8edb5f : 0x46a84a, [sin(a) * 0.45, tall * 0.62, cos(a) * 0.45], {
        size: [1, 1, 1], rot: [0.32, a, i % 2 ? 0.28 : -0.16, 'YXZ'],
        bend: (p) => { const w = (1 - p.y * p.y) ** 0.75 * (1 - 0.35 * p.y); const x = p.x; p.x = Math.sign(p.x) * Math.abs(p.x) * 0.085 * Math.max(0.25, w); p.z = p.z * 0.02 + x * x * 0.03; p.y *= tall; },
      });
    }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.35; for (const [dx, dy] of [[-0.035, 0], [0.035, 0], [0, 0.055]]) t.ball(0xf0453f, [sin(a + dx * 2.2) * 0.49, 0.02 + dy, cos(a + dx * 2.2) * 0.49], 0.043, { gloss: true, seg: 12, rings: 8 }); }
    return seat(t.done(), 0.65, -0.06, -0.25, 0.95);
  },
  // 11 sunglasses, on the eyes
  () => {
    const t = new Toy();
    for (const s of [-1, 1]) {
      const yaw = s * 0.2;
      const at = [s * 0.225, 0.535, 0.615];
      t.ball(0x1d1838, at, [0.178, 0.165, 0.03], { rot: [0, yaw, 0], gloss: true, seg: 28, paint: (p) => new THREE.Color(0x2a1d5c).lerp(new THREE.Color(0xff5a9e), smooth(0.35, -0.85, p.y) * 0.9) });
      t.add(new THREE.TorusGeometry(0.178, 0.032, 12, 36), 0xffd23f, at, { rot: [0, yaw, 0], size: [1.02, 0.95, 1], gloss: true });
      t.tube(0xffd23f, [[s * 0.4, 0.56, 0.575], [s * 0.5, 0.56, 0.42], [s * 0.53, 0.54, 0.1], [s * 0.49, 0.45, -0.08]], 0.024, { gloss: true });
      t.tube(0xffffff, [[s * 0.225 - 0.09, 0.56, 0.648], [s * 0.225 - 0.065, 0.61, 0.645], [s * 0.225 - 0.02, 0.632, 0.643]], 0.011, { gloss: true });
    }
    t.tube(0xffd23f, [[-0.055, 0.55, 0.648], [0, 0.575, 0.655], [0.055, 0.55, 0.648]], 0.026, { gloss: true });
    return t.done();
  },
];

/** hat number i, made when it is first worn */
export const makeHat = (i) => MAKE[i % MAKE.length]();
