// The 3D stage: one renderer shared by all pages. book.js calls STAGE3D.show(i, el) when a page opens.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { prop, many, ready } from "./models.js";
import { Dino, lerp, smooth, clamp } from "./dino.js";
import { sound } from "./sound.js";

export const rand = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// sky top / middle / horizon, fog, ground, sunlight, sky light
export const LIGHT = {
  day: { sky: ["#58b4f5", "#a5dbff", "#e6f7ff"], fog: "#d5efff", ground: ["#8ad15f", "#6dbd52"], sun: "#fff1d0", sunK: 2.7, dir: [-6, 9, 7], hemi: ["#d7eeff", "#9fc77a", 1.25], env: 0.35 },
  morning: { sky: ["#7cc3f2", "#ffd9b8", "#fff0d6"], fog: "#ffe8d0", ground: ["#97d468", "#78c056"], sun: "#ffe2b0", sunK: 2.8, dir: [-8, 6, 6], hemi: ["#ffeedd", "#a9c77a", 1.2], env: 0.35 },
  sunset: { sky: ["#6a6fce", "#ff9d8a", "#ffd79a"], fog: "#ffc49a", ground: ["#8abf62", "#6aa656"], sun: "#ffbf80", sunK: 2.6, dir: [-8, 5, 5], hemi: ["#ffd0c0", "#8a9a6a", 1.15], env: 0.3 },
  gold: { sky: ["#5fa8ee", "#ffd9a8", "#ffeccb"], fog: "#ffe3bd", ground: ["#93cf5e", "#74b850"], sun: "#ffdf9f", sunK: 2.7, dir: [-7, 7, 6], hemi: ["#ffe9cf", "#a5bf70", 1.15], env: 0.33 },
  dusk: { sky: ["#171a4d", "#46388a", "#d9749a"], fog: "#5f4a92", ground: ["#4f7f68", "#3c6a5c"], sun: "#a9b4ff", sunK: 1.3, dir: [6, 8, 5], hemi: ["#8f8fe8", "#4a5a5a", 1.25], env: 0.22 },
  cave: { sky: ["#8ecbf5", "#c9ebff", "#fff0d6"], fog: "#e9c8a2", ground: ["#d9b48c", "#d9b48c"], sun: "#ffe2b0", sunK: 2.2, dir: [-3, 6, 8], hemi: ["#fff0dd", "#c79a72", 1.5], env: 0.35 },
  caveNight: { sky: ["#0e1240", "#232a6b", "#3b3f8a"], fog: "#33305f", ground: ["#6b6592", "#6b6592"], sun: "#a8b8ff", sunK: 1.25, dir: [4, 7, 7], hemi: ["#8f95e6", "#4a3f66", 1.0], env: 0.16 },
  night: { sky: ["#070a2c", "#161c58", "#34408c"], fog: "#1b2159", ground: ["#33655f", "#295250"], sun: "#9fb0ff", sunK: 0.95, dir: [6, 8, 5], hemi: ["#7884e6", "#2d3d55", 0.85], env: 0.12 },
  tent: { sky: ["#ffb98a", "#ffb98a", "#ffb98a"], fog: "#ffc79a", ground: ["#7fb7d9", "#7fb7d9"], sun: "#ffe0b0", sunK: 1.5, dir: [-2, 6, 9], hemi: ["#ffe9cf", "#c98f7a", 1.35], env: 0.28 },
};
const DARK = [LIGHT.dusk, LIGHT.night]; // no clouds

const colour = (x, z) => clamp(0.5 + 0.35 * Math.sin(x * 0.55 + Math.sin(z * 0.4) * 1.5) + 0.3 * Math.sin(z * 0.7 + x * 0.13));
export const hills = (x, z) => {
  const back = smooth(-7, -30, z), side = smooth(11, 30, Math.abs(x)) * smooth(6, -6, z);
  return Math.max(back, side) * (2.1 + 1.3 * Math.sin(x * 0.21 + 1) + 0.9 * Math.sin(x * 0.09 - z * 0.13));
};

let groundGeo;
function groundMesh([c1, c2], rise) {
  if (!groundGeo) {
    groundGeo = new THREE.PlaneGeometry(130, 90, 130, 90).rotateX(-Math.PI / 2).translate(0, 0, -28);
    const p = groundGeo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hills(p.getX(i), p.getZ(i)));
    groundGeo.computeVertexNormals();
  }
  const p = groundGeo.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(c1), b = new THREE.Color(c2), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    c.copy(a).lerp(b, colour(x, z));
    c.toArray(col, i * 3);
  }
  const g = groundGeo.clone();
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  if (rise) { // a hill of the page's own
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + rise(q.getX(i), q.getZ(i)));
    g.computeVertexNormals();
  }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  m.receiveShadow = true;
  return m;
}

function skyTexture(cols) {
  const c = document.createElement("canvas");
  c.width = 4; c.height = 256;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
  cols.forEach((k, i) => gr.addColorStop([0, 0.36, 0.62][i], k));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const softDot = (() => {
  let t;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (t = new THREE.CanvasTexture(c));
  };
})();

const PARTY = ["#ff5c7a", "#ffcf3f", "#4ba9f0", "#5fcf7a", "#a874ff", "#ff9fd0"];

/** What a page function gets: helpers to fill the scene, a clock, a camera, taps. */
export class Page {
  constructor(light) {
    this.scene = new THREE.Scene();
    this.dinos = [];
    this.ticks = [];
    this.taps = [];
    this.bits = [];
    this.waits = [];
    this.trash = [];
    this.camera = { from: [0, 2, 10, 0, 1, 0], to: null, dur: 9, fov: 32 };
    this.t = 0;
    const L = (this.L = LIGHT[light]);
    const sky = skyTexture(L.sky);
    this.trash.push(sky);
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(L.fog, 26, 78);
    this.scene.environmentIntensity = L.env;
    this.scene.add((this.hemi = new THREE.HemisphereLight(...L.hemi)));
    const sun = (this.sun = new THREE.DirectionalLight(L.sun, L.sunK));
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 0.03;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun, sun.target);
    this.shadowBox(8);
  }
  /** the part of the ground that gets shadows: half size, centre */
  shadowBox(r, x = 0, z = 0) {
    const c = this.sun.shadow.camera, d = this.L.dir;
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x + d[0] * 2, d[1] * 2, z + d[2] * 2);
    Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 60 });
    c.updateProjectionMatrix();
    return this;
  }
  add(o) { this.scene.add(o); return o; }
  prop(name, x = 0, y = 0, z = 0, s = 1, turn = 0) {
    const p = prop(name);
    p.position.set(x, y, z);
    p.scale.setScalar(s);
    p.rotation.y = turn;
    return this.add(p);
  }
  dino(name, opts = {}) {
    const d = new Dino(name, opts);
    this.dinos.push(d);
    this.add(d.group);
    this.tap(d.group, () => { d.hop(name === "bruuno" ? 0.35 : 0.8); sound.hop(); this.hearts(d.headPos()); });
    return d;
  }
  /** an unseen ball to tap, fixed to something (a tooth, a hand) */
  spot(parent, x, y, z, r, f) {
    this.spotGeo ??= new THREE.SphereGeometry(1, 8, 6);
    this.spotMat ??= new THREE.MeshBasicMaterial({ visible: false });
    const m = new THREE.Mesh(this.spotGeo, this.spotMat);
    m.position.set(x, y, z); m.scale.setScalar(r);
    parent.add(m);
    return this.tap(m, f);
  }
  tick(f) { this.ticks.push(f); return this; }
  /** run f once at t seconds */
  at(t, f) { this.waits.push([t, f]); return this; }
  tap(object, f) { this.taps.push([object, f]); return this; }
  cam(from, to, dur = 9, fov = 32) { this.camera = { from, to, dur, fov }; return this; }

  meadow({ seed = 1, volcano = [-13, -36, 12], trees = true, clear = 7.5, flowers = 60, front = true, rise = null } = {}) {
    const r = rand(seed);
    const g = groundMesh(this.L.ground, rise);
    this.trash.push(g.geometry, g.material);
    this.add(g);
    if (volcano) {
      const [x, z, s] = volcano;
      this.volcano = this.prop("volcano", x, hills(x, z) - 1, z, s);
      this.volcano.traverse((o) => { o.castShadow = false; });
      this.smoke = [0, 1, 2, 3, 4].map((i) => this.puff(x, 0, z, 1, "#ffffff", 0.5));
      const top = this.volcano.position.y + s;
      this.tick((t) => this.smoke.forEach((m, i) => {
        const k = (t * 0.09 + i / 5) % 1;
        m.position.set(x + Math.sin(k * 5 + i) * 0.6 + k * 3, top + k * 6, z);
        m.scale.setScalar(1.6 + k * 4.5);
        m.material.opacity = 0.5 * Math.sin(k * Math.PI);
      }));
    }
    const put = (n, x0, x1, z0, z1, s0, s1, ok = () => true) => {
      const out = [];
      for (let i = 0; i < n * 6 && out.length < n; i++) {
        const x = lerp(x0, x1, r()), z = lerp(z0, z1, r());
        if (ok(x, z)) out.push([x, hills(x, z) + (rise?.(x, z) ?? 0) - 0.05, z, lerp(s0, s1, r()), r() * 6.28]);
      }
      return out;
    };
    const free = (x, z) => Math.hypot(x / 1.35, z + 1) > clear;
    if (trees) {
      this.add(many("tree", put(26, -34, 34, -34, -9, 1.1, 2, free)));
      this.add(many("palm", put(7, -19, 19, -16, -7, 1, 1.5, free)));
      this.add(many("bush", put(18, -22, 22, -18, -6.5, 0.8, 1.6, free)));
      this.add(many("rock", put(9, -14, 14, -12, -2, 0.5, 1.4, free)));
      this.add(many("fern", put(10, -13, 13, -11, -3, 0.9, 1.6, free)));
    }
    const near = (x, z) => z < 5;
    this.add(many("grass", put(230, -15, 15, -14, 5, 0.8, 1.7, near), { shadow: false }));
    for (const f of ["flowerPink", "flowerWhite", "flowerBlue"]) this.add(many(f, put(flowers / 3, -13, 13, -12, 3.5, 0.8, 1.3, (x, z) => Math.hypot(x / 1.4, z - 0.5) > 3.4), { shadow: false }));
    this.clouds = [];
    if (!DARK.includes(this.L)) for (let i = 0; i < 7; i++) {
      const c = this.prop("cloud", -30 + i * 10 + r() * 5, 10 + r() * 7, -40 - r() * 6, 2.4 + r() * 2);
      c.traverse((o) => { o.castShadow = o.receiveShadow = false; if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; o.material.emissive = new THREE.Color("#ffffff"); o.material.emissiveIntensity = 0.28; this.trash.push(o.material); } });
      this.clouds.push(c);
    }
    this.tick((t, dt) => this.clouds.forEach((c, i) => { c.position.x += dt * (0.12 + 0.05 * (i % 3)); if (c.position.x > 40) c.position.x = -40; }));
    return this;
  }
  stars(n = 160, zone = [-45, 45, 6, 34, -48]) {
    const r = rand(9), pos = [];
    for (let i = 0; i < n; i++) pos.push(lerp(zone[0], zone[1], r()), lerp(zone[2], zone[3], r()), zone[4]);
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size: 0.75, map: softDot(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: "#fff6d8" });
    this.trash.push(g, m);
    this.tick((t) => { m.opacity = 0.8 + 0.2 * Math.sin(t * 2); });
    return this.add(new THREE.Points(g, m));
  }
  /** a soft round sprite */
  puff(x, y, z, s, color = "#ffffff", opacity = 1, add = false) {
    const m = new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, opacity, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.trash.push(m);
    const p = new THREE.Sprite(m);
    p.position.set(x, y, z);
    p.scale.setScalar(s);
    return this.add(p);
  }

  /** flags on a string between two points (Vector3, may move); sag in metres */
  bunting(a, b, { n = 9, sag = 0.8, size = 1 } = {}) {
    const names = ["flagRed", "flagYellow", "flagBlue", "flagGreen", "flagPurple"];
    const flags = Array.from({ length: n }, (_, i) => this.prop(names[i % 5], 0, 0, 0, size));
    const N = 24, geo = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
    const mat = new THREE.LineBasicMaterial({ color: "#ffffff" });
    this.trash.push(geo, mat);
    const line = this.add(new THREE.Line(geo, mat));
    line.frustumCulled = false;
    const at = (k, o) => { o.lerpVectors(a, b, k); o.y -= 4 * k * (1 - k) * me.sag; return o; };
    const v = new THREE.Vector3(), w = new THREE.Vector3();
    const me = { a, b, sag, flags };
    this.tick((t) => {
      const p = geo.attributes.position;
      for (let i = 0; i < N; i++) { at(i / (N - 1), v); p.setXYZ(i, v.x, v.y, v.z); }
      p.needsUpdate = true;
      flags.forEach((f, i) => {
        const k = (i + 0.7) / (n + 0.4);
        at(k, f.position); at(k + 0.02, w).sub(f.position);
        f.rotation.set(Math.sin(t * 2.1 + i * 0.8) * 0.22, -Math.atan2(w.z, w.x), Math.atan2(w.y, Math.hypot(w.x, w.z)), "YXZ");
      });
    });
    return me;
  }

  /** a balloon on a string; tap = pop, and a new one floats up a little later */
  balloon(color, x, y, z, s = 1) {
    const b = this.prop(`balloon${color}`, x, y, z, s);
    const st = { group: b, home: new THREE.Vector3(x, y, z), born: -9, gone: -1, s, sway: x * 3 + z };
    this.tick((t) => {
      if (st.gone >= 0 && t - st.gone > 2.5) { st.gone = -1; st.born = t; b.visible = true; }
      const k = smooth(0, 0.9, t - st.born);
      b.scale.setScalar(st.s * Math.max(0.01, k));
      if (st.held) return;
      b.position.set(st.home.x + Math.sin(t * 0.9 + st.sway) * 0.09, st.home.y + Math.sin(t * 1.3 + st.sway) * 0.07, st.home.z);
      b.rotation.z = Math.sin(t * 0.9 + st.sway + 0.6) * 0.1;
    });
    st.pop = () => {
      if (st.gone >= 0) return;
      st.gone = this.t; b.visible = false;
      this.confetti(b.getWorldPosition(new THREE.Vector3()), 22, 2.2);
    };
    this.tap(b, () => { st.pop(); sound.pop(); });
    return st;
  }
  bunch(list, x, z) { return list.map(([c, dx, y, dz, s]) => this.balloon(c, x + dx, y, z + dz, s)); }

  /** paper bits flying from a point */
  confetti(p, n = 60, speed = 4, spread = 1) {
    if (this.bits.length > 420) return;
    this.bitGeo ??= new THREE.PlaneGeometry(0.09, 0.14);
    this.bitMats ??= PARTY.map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.bitGeo, this.bitMats[i % PARTY.length]);
      m.position.copy(p);
      const a = Math.random() * 6.283, up = Math.random();
      const v = new THREE.Vector3(Math.cos(a) * spread, 0.5 + up * 1.4, Math.sin(a) * spread).multiplyScalar(speed * (0.4 + Math.random() * 0.6));
      this.scene.add(m);
      this.bits.push({ m, v, spin: [Math.random() * 8, Math.random() * 8], life: 3.6 + Math.random(), air: 1.7 });
    }
  }
  /** things that fly up and fade: hearts, notes, stars */
  hearts(p, text = "❤️", n = 3) {
    for (let i = 0; i < n; i++) {
      const s = emoji(text);
      const m = new THREE.Sprite(s);
      m.position.copy(p).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.4, 0.5));
      m.scale.setScalar(0.01);
      this.scene.add(m);
      this.bits.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 0.5, 0), life: 1.7, float: 0.42, sway: Math.random() * 6 });
    }
  }
  /** a firework: rays of glowing dots */
  firework(p, color = PARTY[(Math.random() * 6) | 0], n = 44, size = 5) {
    const pos = new Float32Array(n * 3), dirs = [];
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y);
      dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size: 3.4, map: softDot(), color, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const o = this.add(new THREE.Points(g, m));
    o.frustumCulled = false;
    const t0 = this.t;
    this.bits.push({ m: o, life: 2.1, own: [g, m], step: () => {
      const k = Math.min(1, (this.t - t0) / 2.1), e = 0.12 + 0.88 * (1 - (1 - k) ** 3);
      dirs.forEach(([x, y, z], i) => { pos[i * 3] = p.x + x * e * size; pos[i * 3 + 1] = p.y + y * e * size - k * k * 2.2; pos[i * 3 + 2] = p.z + z * e * size; });
      g.attributes.position.needsUpdate = true;
      m.opacity = (1 - k * k) * Math.min(1, 0.15 + k * 6);
      m.size = 3.4 * (1 - k * 0.5);
    } });
  }

  update(dt) {
    this.t += dt;
    const { t } = this;
    for (const w of this.waits) if (!w[2] && t >= w[0]) { w[2] = true; w[1](); }
    for (const f of this.ticks) f(t, dt);
    for (const d of this.dinos) d.update(t, dt);
    this.bits = this.bits.filter((b) => {
      b.life -= dt;
      if (b.life <= 0) { b.m.removeFromParent(); b.own?.forEach((o) => o.dispose()); return false; }
      if (b.step) { b.step(); return true; }
      if (b.float) {
        b.m.position.addScaledVector(b.v, dt);
        b.m.position.x += Math.sin(t * 4 + b.sway) * dt * 0.3;
        b.m.scale.setScalar(b.float * Math.min(1, (1.7 - b.life) * 5) * Math.min(1, b.life * 2));
      } else {
        b.v.y -= 5.5 * dt;
        b.v.multiplyScalar(1 - dt * b.air);
        b.m.position.addScaledVector(b.v, dt);
        b.m.rotation.x += b.spin[0] * dt; b.m.rotation.y += b.spin[1] * dt;
        if (b.m.position.y < 0.03) { b.m.position.y = 0.03; b.v.set(0, 0, 0); b.spin = [0, 0]; b.m.rotation.x = -Math.PI / 2; }
        b.s ??= b.m.scale.x;
        if (b.life < 0.5) b.m.scale.setScalar(b.s * b.life * 2);
      }
      return true;
    });
  }
  dispose() {
    this.trash.forEach((x) => x.dispose());
    this.bitGeo?.dispose(); this.spotGeo?.dispose(); this.spotMat?.dispose(); this.bitMats?.forEach((m) => m.dispose());
    this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); });
    this.sun.shadow.dispose();
  }
}

const emojiCache = new Map();
function emoji(text) {
  if (!emojiCache.has(text)) {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const g = c.getContext("2d");
    g.textAlign = "center"; g.textBaseline = "middle";
    if (text === "❤️") { // drawn, so that it looks the same everywhere
      g.fillStyle = "#ff4f7f"; g.strokeStyle = "#fff"; g.lineWidth = 6; g.lineJoin = "round";
      g.beginPath(); g.moveTo(48, 82); g.bezierCurveTo(-8, 44, 14, 4, 48, 28); g.bezierCurveTo(82, 4, 104, 44, 48, 82); g.stroke(); g.fill();
    } else {
      g.font = "800 76px 'Baloo 2', sans-serif"; g.lineWidth = 10; g.lineJoin = "round";
      g.strokeStyle = "#fff"; g.strokeText(text, 48, 52); g.fillStyle = PARTY[emojiCache.size % 5]; g.fillText(text, 48, 52);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    emojiCache.set(text, new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  }
  return emojiCache.get(text);
}

// ------------------------------------------------------------------ the renderer
export function createStage(PAGES) {
  let renderer, cam, page = null, last = 0, holder = null, wait = 0, wanted = null, slow = 0, ratio = 1, frames = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, t: -99 }; // t: when (in the page's seconds) it last moved
  const speed = Number(new URLSearchParams(location.search).get("fast")) || 1; // dev: ?fast=3

  function init() {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false; // draw() says when
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.02;
    ratio = Math.min(devicePixelRatio || 1, 1.75);
    const pm = new THREE.PMREMGenerator(renderer);
    renderer.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 140);
    const stage = document.getElementById("stage");
    stage.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      pointer.t = page?.t ?? -99;
    });
    let down = null;
    stage.addEventListener("pointerdown", (e) => { down = e.clientX; const r = stage.getBoundingClientRect(); aim.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); pointer.t = page?.t ?? -99; });
    stage.addEventListener("pointermove", (e) => { const r = stage.getBoundingClientRect(); aim.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); });
    stage.addEventListener("pointerup", (e) => {
      if (e.target.closest("button, a") || Math.abs(e.clientX - (down ?? e.clientX)) > 60) return; // a swipe turns the page
      tap(e, stage.getBoundingClientRect());
    });
    holding();
    requestAnimationFrame(loop);
  }

  // Pages one presses and holds (page.hold(true / false), breathing in angry.js). A long press is no swipe and no tap, so its end is kept
  // from everybody else; quick taps and swipes go on as always.
  let press = null;
  function holding() {
    const over = (e) => { if (!press || e.pointerId !== press.id) return; const { on, t } = press; press = null; if (on === page) on.hold(false); if (e.type === "pointerup" && performance.now() - t > 500) e.stopPropagation(); };
    const stage = document.getElementById("stage");
    stage.addEventListener("pointerdown", (e) => { if (page?.hold && page.t > 0 && !press && !e.target.closest("button, a")) { press = { id: e.pointerId, on: page, t: performance.now() }; page.hold(true); } });
    addEventListener("pointerup", over, true); addEventListener("pointercancel", over, true);
    stage.addEventListener("contextmenu", (e) => { if (page?.hold) e.preventDefault(); });
  }

  const ray = new THREE.Raycaster(), aim = new THREE.Vector2(), aimRay = new THREE.Raycaster();
  /** the ray under the finger, if it moved less than `s` seconds ago (a torch follows it) */
  function finger(s = 4) { if (!page || page.t - pointer.t > s) return null; aimRay.setFromCamera(aim, cam); return aimRay.ray; }
  function tap(e, r) {
    if (!page || page.t <= 0) return;
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), cam);
    let best = null, bestD = Infinity;
    const box = new THREE.Box3(), hit = new THREE.Vector3();
    for (const [o, f] of page.taps) {
      if (!o.visible || !o.parent) continue;
      box.setFromObject(o).expandByScalar(0.06); // small fingers, big targets
      if (!ray.ray.intersectBox(box, hit)) continue;
      const size = box.getSize(new THREE.Vector3()).length();
      const d = hit.distanceTo(ray.ray.origin) + size * 0.6; // small things in front of big ones win
      if (d < bestD) { best = f; bestD = d; }
    }
    if (best) best();
    else page.miss?.(ray.ray);
  }

  function fit() {
    const w = holder.clientWidth, h = holder.clientHeight;
    if (!w || !h) return;
    const el = renderer.domElement, pw = Math.round(w * ratio), ph = Math.round(h * ratio);
    if (el.width !== pw || el.height !== ph) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
    // the words cover the bottom of the picture, so everything sits a little higher
    cam.aspect = w / h;
    cam.setViewOffset(w, h, 0, h * (page.lift ?? 0.085), w, h);
  }

  const look = new THREE.Vector3();
  function draw(dt, shadows = true) {
    const c = page.camera, k = c.to ? smooth(0, 1, clamp(page.t / c.dur)) : 0;
    const v = (i) => lerp(c.from[i], (c.to ?? c.from)[i], k);
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
    const far = Math.hypot(v(0) - v(3), v(2) - v(5));
    cam.fov = c.fov;
    cam.position.set(v(0) + pointer.sx * 0.045 * far, v(1) - pointer.sy * 0.02 * far + Math.sin(page.t * 0.5) * 0.02, v(2));
    look.set(v(3), v(4), v(5));
    cam.lookAt(look);
    fit();
    renderer.shadowMap.needsUpdate = shadows;
    renderer.render(page.scene, cam);
  }

  // Battery: never more than 60 pictures a second (new tablets ask for 120), and 30 once nobody has touched the page for a while and the
  // camera has come to rest. A touch or a new page brings the 60 back at once.
  const CALM = 6;
  let awake = 0;
  const calm = (now) => now - awake > CALM * 1000 && page.t > (page.camera.stops?.at(-1)[0] ?? (page.camera.to ? page.camera.dur : 0));
  for (const e of ["pointerdown", "pointermove", "keydown"]) addEventListener(e, () => { awake = performance.now(); }, { passive: true });

  function loop(now) {
    requestAnimationFrame(loop);
    if (!page || !holder?.isConnected || document.hidden) return;
    const rest = calm(now);
    if (now - last < (rest ? 1000 / 30 : 1000 / 60) - 3) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    const real = now - last;
    last = now;
    if (wait > 0) { wait -= dt * speed; page.update(0.00001); } else page.update(dt * speed);
    draw(dt, rest || frames % 2 === 0); // at 60 pictures a second the shadows follow in every other one
    // a slow tablet gets a smaller picture instead of a jerky one
    frames++;
    if (frames > 20 && !rest) slow = slow * 0.95 + (real > 40 ? 0.05 : 0);
    if (slow > 0.5 && ratio > 0.7) { ratio *= 0.8; slow = 0; frames = 0; if (ratio < 1) renderer.shadowMap.type = THREE.BasicShadowMap; }
  }

  async function show(i, el, delay = 0) {
    const box = el.querySelector(".s3");
    wanted = box;
    await ready;
    if (wanted !== box) return;
    try { if (!renderer) init(); } catch (e) { console.warn("no WebGL:", e.message); box.classList.add("no3d"); return; }
    if (page && holder) { // the old page stays under the transition as a still picture
      draw(0);
      const still = document.createElement("canvas");
      still.width = renderer.domElement.width; still.height = renderer.domElement.height;
      still.getContext("2d").drawImage(renderer.domElement, 0, 0);
      holder.replaceChildren(still);
      page.dispose();
    }
    holder = box;
    frames = 0;
    awake = performance.now();
    pointer.t = -99;
    page = PAGES[box.dataset.scene]();
    page.finger = finger;
    page.scene.environment = renderer.envTex;
    wait = delay;
    box.append(renderer.domElement);
    page.update(0.00001);
    draw(0);
  }

  /** dev and screenshots: jump to t seconds into the page */
  function skip(t) { wait = 0; while (page.t < t) page.update(1 / 30); draw(0); }

  return { show, skip, ready, get page() { return page; }, get renderer() { return renderer; }, get cam() { return cam; }, sound };
}
