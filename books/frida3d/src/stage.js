// The 3D stage: one renderer shared by all pages. book.js calls STAGE3D.show(i, el) when a page opens.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { prop, many, ready, setShine, snowy } from "./models.js";
import { Princess, lerp, smooth, clamp } from "./princess.js";
import { sound } from "./sound.js";

export const rand = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// sky top / middle / horizon, fog, ground, sunlight, sky light
export const LIGHT = {
  day: { sky: ["#62b8f7", "#b4e0ff", "#f0f6ff"], fog: "#dcefff", ground: ["#98dc72", "#79c763"], sun: "#fff0d6", sunK: 2.5, dir: [-5, 9, 8], hemi: ["#e2efff", "#dfd3b0", 1.35], env: 0.4, shine: 1 },
  pink: { sky: ["#9a8cf0", "#ffc4e4", "#fff0d2"], fog: "#ffe0ea", ground: ["#9ddb78", "#7ec868"], sun: "#ffe6c4", sunK: 2.5, dir: [-6, 8, 8], hemi: ["#ffe8f6", "#e6d6b8", 1.35], env: 0.4, shine: 1 },
  gold: { sky: ["#7fa6f0", "#ffcfb0", "#fff0c8"], fog: "#ffe8c6", ground: ["#a2d46a", "#83c05a"], sun: "#ffdf9f", sunK: 2.6, dir: [-7, 7, 7], hemi: ["#ffeed8", "#dcc79c", 1.25], env: 0.38, shine: 1 },
  magic: { sky: ["#6e62d8", "#c9a8ff", "#ffe0f2"], fog: "#e4d0ff", ground: ["#8fcf80", "#70b873"], sun: "#ffe9f4", sunK: 2.2, dir: [-5, 8, 8], hemi: ["#e6d8ff", "#cfc6c0", 1.3], env: 0.36, shine: 1 },
  sunset: { sky: ["#6a63c8", "#ff9fb0", "#ffd9a0"], fog: "#ffc9b0", ground: ["#8fbf6c", "#70a862"], sun: "#ffc08a", sunK: 2.4, dir: [-8, 5, 6], hemi: ["#ffd3cc", "#9aa277", 1.2], env: 0.32, shine: 0.9 },
  night: { sky: ["#12123f", "#3a2f7e", "#8a5aa8"], fog: "#4b3f86", ground: ["#45745f", "#356154"], sun: "#dccbff", sunK: 1.7, dir: [4, 7, 9], hemi: ["#a09ae6", "#4a5a62", 1.2], env: 0.2, shine: 0.55 },
  room: { sky: ["#8ecbf5", "#c9ebff", "#fff6e6"], fog: "#ffeef6", ground: ["#ffffff", "#ffffff"], sun: "#fff0d8", sunK: 1.75, dir: [-3.5, 7, 9], hemi: ["#fff0f7", "#e8c9b4", 1.12], env: 0.42, shine: 1 },
  roomEvening: { sky: ["#0e1240", "#2a2a70", "#4b3f8a"], fog: "#4b3f6a", ground: ["#ffffff", "#ffffff"], sun: "#ffd9a6", sunK: 1.7, dir: [-3, 7, 9], hemi: ["#ffe6d2", "#a07a80", 1.05], env: 0.3, shine: 0.85 },
  roomNap: { sky: ["#8ecbf5", "#ffe7b8", "#ffe7b8"], fog: "#d9b8d8", ground: ["#ffffff", "#ffffff"], sun: "#ffdcc0", sunK: 1.5, dir: [-3, 7, 9], hemi: ["#e6d4ff", "#a98aa8", 1.05], env: 0.3, shine: 0.7 },
  snow: { sky: ["#5aaaf0", "#b2daff", "#ecf5ff"], fog: "#e2efff", ground: ["#e6effc", "#cfdff5"], sun: "#fff0d8", sunK: 1.95, dir: [-5, 8, 8], hemi: ["#dfecff", "#c6d5ee", 1.12], env: 0.34, shine: 1 },
  snowDawn: { sky: ["#7f8fe0", "#ffc9d8", "#fff0dc"], fog: "#f6e2ee", ground: ["#ece8fa", "#d3d4f2"], sun: "#ffdcb8", sunK: 1.95, dir: [-6, 7, 8], hemi: ["#e8e2ff", "#d0cdec", 1.1], env: 0.34, shine: 1 },
  snowNight: { sky: ["#0e1240", "#322e7a", "#7a5cac"], fog: "#4a4488", ground: ["#93a4e2", "#7384cc"], sun: "#cdd4ff", sunK: 1.55, dir: [4, 7, 9], hemi: ["#98a0ea", "#6872b4", 1.15], env: 0.22, shine: 0.7 },
  roomNight: { sky: ["#0a0d36", "#1f2160", "#3a3480"], fog: "#2c2a5c", ground: ["#ffffff", "#ffffff"], sun: "#a9b4ff", sunK: 1.25, dir: [3, 7, 8], hemi: ["#8f90ea", "#4f416e", 1.0], env: 0.2, shine: 0.5 },
};
const NIGHT = new Set(["night", "roomNight", "roomEvening", "snowNight"]);

export const hills = (x, z) => {
  const back = smooth(-12, -34, z), side = smooth(13, 32, Math.abs(x)) * smooth(6, -6, z);
  return Math.max(back, side) * (2.1 + 1.3 * Math.sin(x * 0.21 + 1) + 0.9 * Math.sin(x * 0.09 - z * 0.13));
};

let groundGeo;
/** patches of two colours, the same at every place */
const patch = (x, z) => clamp(0.5 + 0.35 * Math.sin(x * 0.55 + Math.sin(z * 0.4) * 1.5) + 0.3 * Math.sin(z * 0.7 + x * 0.13));
export function groundColours(p, [c1, c2]) {
  const col = new Float32Array(p.count * 3), a = new THREE.Color(c1), b = new THREE.Color(c2), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) c.copy(a).lerp(b, patch(p.getX(i), p.getZ(i))).toArray(col, i * 3);
  return new THREE.BufferAttribute(col, 3);
}
export function groundMesh(colours) {
  if (!groundGeo) {
    groundGeo = new THREE.PlaneGeometry(130, 90, 130, 90).rotateX(-Math.PI / 2).translate(0, 0, -28);
    const p = groundGeo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hills(p.getX(i), p.getZ(i)));
    groundGeo.computeVertexNormals();
  }
  const g = groundGeo.clone();
  g.setAttribute("color", groundColours(g.attributes.position, colours));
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

const PARTY = ["#ff5c9a", "#ffcf3f", "#6cc0ff", "#7fdc8c", "#a874ff", "#ffb3da"];

/** a four-pointed glint, for jewels */
const glint = (() => {
  let t;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.translate(64, 64);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(-64, -64, 128, 128);
    g.fillStyle = "#fff";
    for (const [a, L] of [[0, 60], [Math.PI / 2, 60], [Math.PI / 4, 26], [-Math.PI / 4, 26]]) {
      g.save(); g.rotate(a); g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -5, L, 0); g.quadraticCurveTo(0, 5, -L, 0); g.fill(); g.restore();
    }
    return (t = new THREE.CanvasTexture(c));
  };
})();

/** What a page function gets: helpers to fill the scene, a clock, a camera, taps. */
export class Page {
  constructor(light) {
    this.scene = new THREE.Scene();
    this.light = light;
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
    setShine(L.shine);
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
  /** a princess (or "fridaPj"); tap = she twirls, giggles and her crown glitters */
  girl(name, opts = {}) {
    const d = new Princess(name, opts);
    this.dinos.push(d);
    this.add(d.group);
    if (d.crown) this.jewels(d.crown, opts.lo ? 1 : 2);
    this.tap(d.group, () => { if (opts.onTap?.(d) === false) return; d.twirl(); sound.giggle(d.voice); this.hearts(d.headPos(), "❤️", 3); this.glitter(d.headPos().add(new THREE.Vector3(0, 0.55, 0.1)), 14); });
    return d;
  }
  /** glints that wander over a crown or another shiny thing: spots on a ring (radius r, height y) or given points */
  jewels(obj, n = 2, { r = 0.2, y = 0.09, size = 0.2, points = null, front = true } = {}) {
    const rnd = rand((this.jewelSeed = (this.jewelSeed ?? 5) + 7));
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: glint(), color: "#fffbe6", transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
      this.trash.push(m);
      const s = new THREE.Sprite(m);
      s.scale.setScalar(0.001);
      obj.add(s);
      const period = 1.7 + rnd() * 1.6, off = rnd() * 3;
      let was = -1;
      this.tick((t) => {
        const k = ((t + off) / period) % 1, turn = Math.floor((t + off) / period);
        if (turn !== was) {
          was = turn;
          if (points) s.position.set(...points[(rnd() * points.length) | 0]);
          else { const a = front ? (rnd() - 0.5) * 2.4 : rnd() * 6.28; s.position.set(Math.sin(a) * r * 1.08, y * (0.2 + rnd() * 1.6), Math.cos(a) * r * 1.08); }
        }
        const v = Math.max(0, Math.sin(Math.min(1, k * 2.6) * Math.PI));
        m.opacity = v; m.rotation = k * 1.2; s.scale.setScalar(Math.max(0.001, size * v));
      });
    }
    return obj;
  }
  /** a burst of tiny glints */
  glitter(p, n = 20, speed = 1.1, color = null, size = 0.13) {
    if (this.bits.length > 420) return;
    this.glitterMats ??= ["#ffd9f0", "#fff2b0", "#d9c8ff", "#ffffff"].map((c) => new THREE.SpriteMaterial({ map: glint(), color: c, transparent: true, depthWrite: false, fog: false, blending: this.sparkBlend ?? THREE.AdditiveBlending }));
    const own = color && (this.tinted ??= new Map()), key = color;
    if (own && !own.has(key)) own.set(key, new THREE.SpriteMaterial({ map: glint(), color, transparent: true, depthWrite: false, fog: false }));
    for (let i = 0; i < n; i++) {
      const m = new THREE.Sprite(own ? own.get(key) : this.glitterMats[i % 4]);
      m.position.copy(p);
      const a = Math.random() * 6.283, u = Math.random() * 2 - 0.6;
      const v = new THREE.Vector3(Math.cos(a), u, Math.sin(a)).multiplyScalar(speed * (0.3 + Math.random()));
      const life = 0.9 + Math.random() * 0.8, sz = size * (0.5 + Math.random());
      m.scale.setScalar(0.001);
      this.scene.add(m);
      const b = { m, life, own: [], step: null };
      b.step = (dt) => { v.multiplyScalar(1 - dt * 1.6); v.y -= dt * 0.5; m.position.addScaledVector(v, dt); m.scale.setScalar(sz * Math.sin(Math.min(1, b.life / life) * Math.PI) + 0.001); };
      this.bits.push(b);
    }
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
  /** camera through several places: [[seconds, x, y, z, look x, y, z], ...] */
  tour(stops, fov = 32) { this.camera = { from: stops[0].slice(1), stops, fov }; return this; }

  meadow({ seed = 1, trees = true, clear = 8, flowers = 90, castle = null, clouds = 7, night = NIGHT.has(this.light) } = {}) {
    const r = rand(seed);
    const g = groundMesh(this.L.ground);
    this.trash.push(g.geometry, g.material);
    this.add(g);
    if (castle) this.castle(...castle);
    const put = (n, x0, x1, z0, z1, s0, s1, ok = () => true) => {
      const out = [];
      for (let i = 0; i < n * 6 && out.length < n; i++) {
        const x = lerp(x0, x1, r()), z = lerp(z0, z1, r());
        if (ok(x, z)) out.push([x, hills(x, z) - 0.05, z, lerp(s0, s1, r()), r() * 6.28]);
      }
      return out;
    };
    const cx = castle ? castle[0] : 99, cz = castle ? castle[2] : 99, cs = castle ? castle[3] ?? 1 : 0;
    const free = (x, z) => Math.hypot(x / 1.35, z + 1) > clear && !(Math.abs(x - cx) < 6.5 * cs && z > cz - 5 * cs);
    if (trees) {
      this.add(many("tree", put(20, -34, 34, -34, -10, 1.1, 1.9, free), { shadow: false }));
      this.add(many("treePink", put(12, -26, 26, -26, -9, 1, 1.6, free), { shadow: false }));
      this.add(many("bush", put(16, -20, 20, -18, -6.5, 0.8, 1.5, free), { shadow: false }));
    }
    this.add(many("grass", put(230, -15, 15, -14, 5, 0.8, 1.6), { shadow: false }));
    for (const f of ["flowerPink", "flowerWhite", "flowerBlue", "flowerYellow"]) this.add(many(f, put(flowers / 4, -13, 13, -12, 3.6, 0.7, 1.15, (x, z) => Math.hypot(x / 1.5, z - 0.4) > 3.3), { shadow: false }));
    this.add(many("tulips", put(9, -11, 11, -7, 1.5, 0.8, 1.2, (x, z) => Math.hypot(x / 1.6, z - 0.4) > 3.6), { shadow: false }));
    if (!night) this.sky(clouds, r);
    return this;
  }
  /** a winter landscape: white hills, spruces with snow on them, houses, falling snow */
  snowfield({ seed = 1, clear = 8, castle = null, houses = [], fall = 260, trees = 26, clouds = 6 } = {}) {
    const r = rand(seed), g = groundMesh(this.L.ground);
    this.trash.push(g.geometry, g.material);
    this.add(g);
    if (castle) snowy(this.castle(...castle));
    const near = [castle && [castle[0], castle[2], 6.5 * (castle[3] ?? 1)], ...houses.map(([, x, z, s = 1.25]) => [x, z, 2.4 * s])].filter(Boolean);
    for (const [n, x, z, s = 1.25, a = 0] of houses) {
      snowy(this.prop(n, x, hills(x, z), z, s, a));
      if (NIGHT.has(this.light)) this.puff(x, hills(x, z) + 1.1 * s, z + 1.6 * s, 3 * s, "#ffcf80", 0.4, true);
    }
    const put = (n, x0, x1, z0, z1, s0, s1, flat = 0.05) => {
      const out = [];
      for (let i = 0; i < n * 8 && out.length < n; i++) {
        const x = lerp(x0, x1, r()), z = lerp(z0, z1, r());
        if (Math.hypot(x / 1.35, z + 1) > clear && !near.some(([a, b, d]) => Math.abs(x - a) < d && z > b - d)) out.push([x, hills(x, z) - flat, z, lerp(s0, s1, r()), r() * 6.28]);
      }
      return out;
    };
    this.add(snowy(many("spruce", put(trees, -32, 32, -34, -8, 1.0, 1.9), { shadow: false })));
    this.add(snowy(many("spruceTall", put(trees / 2, -30, 30, -34, -11, 0.9, 1.5), { shadow: false })));
    this.add(many("drift", put(12, -18, 18, -14, -3, 0.8, 1.9, 0.12), { shadow: false }));
    if (!NIGHT.has(this.light)) this.sky(clouds, r);
    if (fall) this.snowfall(fall);
    // the snow glitters here and there
    const spots = Array.from({ length: 60 }, () => { const x = lerp(-9, 9, r()), z = lerp(-7, 5, r()); return [x, hills(x, z) + 0.05, z]; });
    this.jewels(this.scene, 12, { points: spots, size: 0.2 });
    return this;
  }
  /** snowflakes in a box [x0, x1, y0, y1, z0, z1] */
  snowfall(n = 260, [x0, x1, y0, y1, z0, z1] = [-11, 11, 0, 9, -12, 6], size = 0.13) {
    const r = rand(77), pos = new Float32Array(n * 3), f = Array.from({ length: n }, () => [r(), r(), r(), 0.5 + r() * 0.6, r() * 6.28]);
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size, map: softDot(), transparent: true, depthWrite: false, fog: false, color: "#ffffff" });
    this.trash.push(g, m);
    const o = this.add(new THREE.Points(g, m));
    o.frustumCulled = false;
    this.tick((t) => {
      f.forEach(([a, b, c, v, w], i) => {
        const y = (b * (y1 - y0) - t * v * 0.9) % (y1 - y0);
        pos[i * 3] = lerp(x0, x1, a) + Math.sin(t * 0.8 + w) * 0.35; pos[i * 3 + 1] = (y < 0 ? y + y1 - y0 : y) + y0; pos[i * 3 + 2] = lerp(z0, z1, c);
      });
      g.attributes.position.needsUpdate = true;
    });
    return o;
  }
  sky(clouds, r) {
    this.clouds = [];
    for (let i = 0; i < clouds; i++) {
      const c = this.prop("cloud", -30 + i * 10 + r() * 5, 10 + r() * 7, -42 - r() * 6, 3 + r() * 2.4);
      c.traverse((o) => { o.castShadow = o.receiveShadow = false; if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; o.material.emissive = new THREE.Color(/^(day|snow)$/.test(this.light) ? "#ffffff" : "#ffd9ea"); o.material.emissiveIntensity = 0.3; this.trash.push(o.material); } });
      this.clouds.push(c);
    }
    this.tick((t, dt) => this.clouds.forEach((c, i) => { c.position.x += dt * (0.12 + 0.05 * (i % 3)); if (c.position.x > 40) c.position.x = -40; }));
  }
  castle(x, y, z, s = 1, turn = 0) {
    const c = this.prop("castle", x, y, z, s, turn);
    FLAGS.forEach((f, i) => { const g = prop("flag"); g.position.set(...f); g.scale.setScalar(1.1); c.add(g); this.tick((t) => { g.rotation.y = Math.sin(t * 1.7 + i) * 0.35; }); });
    return c;
  }
  /** butterflies fluttering round a point */
  butterflies(n, x, y, z, spread = 3) {
    for (let i = 0; i < n; i++) {
      const b = new THREE.Group(), body = prop("butterfly"), L = prop("butterflyWing"), R = prop("butterflyWing");
      R.scale.x = -1;
      b.add(body, L, R); b.scale.setScalar(1.5);
      this.add(b);
      const o = i * 2.4;
      let hop = -9;
      this.tick((t) => {
        const f = Math.sin(t * 13 + o) * 0.95 + 0.25, up = Math.max(0, 1 - (t - hop) * 0.6) * (t > hop ? 1.2 : 0);
        L.rotation.z = f; R.rotation.z = -f;
        const a = t * 0.45 + o;
        b.position.set(x + Math.sin(a) * spread * (0.6 + 0.4 * Math.sin(o)), y + Math.sin(t * 1.3 + o) * 0.35 + up, z + Math.cos(a * 1.3) * spread * 0.45);
        b.rotation.set(-0.5, a + Math.PI / 2 + Math.sin(t + o) * 0.6, 0, "YXZ");
      });
      this.tap(b, () => { hop = this.t; sound.chime(); this.glitter(b.position, 10); });
    }
    return this;
  }
  stars(n = 160, zone = [-45, 45, 6, 34, -48], size = 0.75) {
    const r = rand(9), pos = [];
    for (let i = 0; i < n; i++) pos.push(lerp(zone[0], zone[1], r()), lerp(zone[2], zone[3], r()), zone[4]);
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size, map: softDot(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: "#fff6d8" });
    this.trash.push(g, m);
    this.tick((t) => { m.opacity = 0.8 + 0.2 * Math.sin(t * 2); });
    return this.add(new THREE.Points(g, m));
  }
  /** a crescent moon */
  moon(x, y, z, r) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#fff3c4"; g.beginPath(); g.arc(60, 64, 50, 0, 7); g.fill();
    g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(84, 50, 44, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false });
    this.trash.push(t, m);
    this.puff(x, y, z - 0.2, r * 3.4, "#cfc8ff", 0.35, true);
    const s = new THREE.Sprite(m);
    s.position.set(x, y, z); s.scale.setScalar(r * 2);
    return this.add(s);
  }
  /** a letter or picture that floats up slowly: Z z z */
  floatUp(text, p, size = 0.4) {
    const m = new THREE.Sprite(emoji(text)), life = 3.4, a = Math.random() * 6;
    m.scale.setScalar(0.001); m.position.copy(p); this.scene.add(m);
    const b = { m, life, own: [] };
    b.step = (dt) => { const k = 1 - b.life / life; m.position.y += dt * 0.38; m.position.x += Math.sin(k * 7 + a) * dt * 0.22; m.scale.setScalar(size * (0.5 + k * 0.7) * Math.min(1, k * 6) * Math.min(1, (1 - k) * 4) + 0.001); };
    this.bits.push(b);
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
    this.after?.(t, dt);
    for (const d of this.dinos) d.update(t, dt);
    this.bits = this.bits.filter((b) => {
      b.life -= dt;
      if (b.life <= 0) { b.m.removeFromParent(); b.own?.forEach((o) => o.dispose()); return false; }
      if (b.step) { b.step(dt); return true; }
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
    this.glitterMats?.forEach((m) => m.dispose()); this.tinted?.forEach((m) => m.dispose()); this.bitGeo?.dispose(); this.spotGeo?.dispose(); this.spotMat?.dispose(); this.bitMats?.forEach((m) => m.dispose());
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
import { FLAGS } from "./places.js";

export function createStage(PAGES) {
  let renderer, cam, page = null, last = 0, holder = null, wait = 0, wanted = null, slow = 0, ratio = 1, frames = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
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
    setShine(1, renderer.envTex);
    pm.dispose();
    cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 140);
    const stage = document.getElementById("stage");
    stage.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    });
    let down = null;
    stage.addEventListener("pointerdown", (e) => { down = e.clientX; });
    stage.addEventListener("pointerup", (e) => {
      if (e.target.closest("button, a") || Math.abs(e.clientX - (down ?? e.clientX)) > 60) return; // a swipe turns the page
      tap(e, stage.getBoundingClientRect());
    });
    requestAnimationFrame(loop);
  }

  const ray = new THREE.Raycaster();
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
    let v = (i) => lerp(c.from[i], (c.to ?? c.from)[i], k);
    if (c.stops) {
      const S = c.stops, n = S.length;
      let j = 0;
      while (j < n - 2 && page.t > S[j + 1][0]) j++;
      const u = smooth(S[j][0], S[j + 1][0], page.t);
      v = (i) => lerp(S[j][i + 1], S[j + 1][i + 1], u);
    }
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
    page = PAGES[box.dataset.scene]();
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
