// How a place looks: the renderer, the sky, sunlight, fog, light shafts, small drifting things in the air, and picture quality.
// An area's name picks its mood from BY_AREA. An area may choose for itself by returning `mood`: a name from MOODS, or an
// object { base: 'day', ...changes } with the same fields as below.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoftMaterial, CLOUD_MATS, TIME, FOCUS, LIT } from './models.js';
import { pointScale, updateFx } from './fx.js';
import { AMBIENT, softWater, softIce } from './areas/util.js';

/*
  sky      [low, middle, high]: colours from just above the horizon up to straight overhead
  fog      colour of the haze at the horizon, near, far (metres)
  sun      colour, strength, where it shines from
  hemi     light from the sky, light from the ground, strength
  env      how much soft reflected light
  disc     [sideways angle, height angle, size (radians), colour, glow 0..1]: the sun or the moon in the sky
  hills    two colours of far hills painted on the sky (near, far), or null
  cloud    colour of clouds, how much they glow
  cam      camera: height, distance, where it looks (height, metres ahead)
  air      drifting things (AMBIENT in areas/util.js); shafts: colour and strength of light beams
*/
const CAM = { up: 6.9, back: 12, lookY: 2.35, ahead: 3.8 };
const DAY = {
  sky: ['#d9f2ff', '#8fd0fb', '#4aa6ee'], fog: ['#cdeafb', 34, 98],
  sun: ['#fff0cf', 2.55, [8, 14, 9]], hemi: ['#d3ecff', '#a5c47a', 1.12], env: 0.34,
  disc: [0.62, 0.3, 0.045, '#fffbe2', 0.5], hills: ['#8cc9a2', '#9fcfe0'], cloud: ['#ffffff', 0.4], cam: CAM,
  air: ['butterflies', 'motes'], shafts: null,
};
const NIGHT = { disc: [-0.3, 0.092, 0.027, '#fff6d6', 0.5], cloud: ['#7f86c8', 0.1] };

export const MOODS = {
  day: DAY,
  morning: { ...DAY, sky: ['#fff1da', '#aedcf6', '#62b4f0'], fog: ['#fdecd6', 34, 100], sun: ['#ffe3b0', 2.65, [-10, 11, 8]], hemi: ['#ffeedd', '#a9c77a', 1.08], disc: [-0.42, 0.075, 0.04, '#fffbe8', 0.75], hills: ['#9fd09a', '#b4d6cf'], cloud: ['#fffaf2', 0.42], air: ['fluff', 'butterflies'] },
  gold: { ...DAY, sky: ['#ffe6b0', '#b9dff0', '#5aaaf0'], fog: ['#fbe0b0', 34, 100], sun: ['#ffdfa6', 2.35, [-9, 12, 9]], hemi: ['#ffecd2', '#a9bd70', 1.08], disc: [0.36, 0.08, 0.042, '#fffbe2', 0.8], hills: ['#a9cc86', '#c3d2ae'], cloud: ['#fff8ea', 0.42], air: ['petals', 'butterflies'] },
  sunset: { ...DAY, sky: ['#ffcf8f', '#ff9f88', '#7a78cf'], fog: ['#ffc592', 30, 92], sun: ['#ffbb78', 2.5, [-10, 9, 8]], hemi: ['#ffd3c0', '#98a06c', 1.12], env: 0.3, disc: [0.3, 0.045, 0.055, '#fff1c0', 0.95], hills: ['#c98f80', '#eba98a'], cloud: ['#ffd0b8', 0.25], air: ['fireflies', 'motes'] },
  tropic: { ...DAY, sky: ['#d8fbf4', '#7fdcf0', '#2f9fe6'], fog: ['#c8f1ee', 34, 98], hills: ['#8fd3b8', '#b0e2d8'], air: ['butterflies', 'motes'] },
  jungle: { ...DAY, sky: ['#e6f6b8', '#a4dfa8', '#62b99a'], fog: ['#a9d8a0', 19, 66], sun: ['#fff0b8', 3.1, [6, 15, 7]], hemi: ['#d8f2c8', '#5d9a55', 1.0], env: 0.28, disc: null, hills: ['#7dbb86', '#94cc97'], air: ['leaves', 'motes', 'butterflies'], shafts: ['#fff2a0', 0.13] },
  desert: { ...DAY, sky: ['#ffeed0', '#bfe3f2', '#58aeea'], fog: ['#f8dfb6', 32, 98], sun: ['#ffe6b4', 2.45, [9, 13, 8]], hemi: ['#ffeed8', '#d9ae78', 0.92], hills: ['#e2ab82', '#f0cda2'], cloud: ['#fff6e6', 0.3], air: ['sand'] },
  snow: { ...DAY, sky: ['#e8f4ff', '#a9d6f8', '#5ea9e8'], fog: ['#d6eafa', 28, 86], sun: ['#ffefd2', 2.3, [9, 11, 8]], hemi: ['#cfe3ff', '#b3c6e8', 0.98], env: 0.26, disc: [0.4, 0.09, 0.036, '#fffdf0', 0.7], hills: ['#a9c6ea', '#bcd3ef'], cloud: ['#ffffff', 0.25], air: ['snow'] },
  ice: { ...DAY, sky: ['#ffe3dc', '#c9c7f3', '#6f9fe6'], fog: ['#e6dcf0', 28, 86], sun: ['#ffe0c4', 2.15, [-9, 10, 8]], hemi: ['#d2dcff', '#a9bfe8', 0.98], env: 0.3, disc: [-0.3, 0.07, 0.042, '#fff6e2', 0.9], hills: ['#bcc4e8', '#d6cfec'], cloud: ['#ffeef0', 0.25], air: [] },
  aurora: { ...DAY, sky: ['#7488d6', '#2c3a88', '#141a50'], fog: ['#93a5e0', 26, 92], sun: ['#ffe2ec', 1.75, [-9, 11, 8]], hemi: ['#c2ceff', '#8fa8e6', 1.12], env: 0.3, disc: null, hills: ['#6f80c8', '#8494d6'], cloud: ['#aab4ee', 0.15], air: ['snow'] },
  dusk: { ...DAY, ...NIGHT, sky: ['#d9789e', '#5b479c', '#1a1f58'], fog: ['#574a8f', 26, 88], sun: ['#b9c4ff', 1.7, [-9, 13, 8]], hemi: ['#a4a2f2', '#56707a', 1.42], env: 0.24, hills: ['#4a4386', '#74508f'], air: ['fireflies'] },
  volcano: { ...DAY, sky: ['#ff9259', '#a03f6a', '#2a1a4a'], fog: ['#8c4058', 30, 96], sun: ['#ffcfa2', 2.35, [7, 13, 9]], hemi: ['#f2a9c8', '#c0603a', 1.42], env: 0.28, disc: null, hills: ['#5a2c4e', '#8c4258'], cloud: ['#c07a88', 0.1], air: ['motes'] },
  cave: { ...DAY, sky: ['#5a4038', '#3d2c30', '#2a1f28'], fog: ['#46322f', 22, 58], sun: ['#ffd2a0', 2.1, [4, 14, 9]], hemi: ['#ffdcc0', '#a87a5c', 1.12], env: 0.26, disc: null, hills: null, air: ['motes'] },
  under: { ...DAY, sky: ['#7fe0ea', '#45bfe0', '#1f8fcb'], fog: ['#58c4dd', 13, 62], sun: ['#e6fff4', 2.15, [5, 15, 6]], hemi: ['#b8f4ff', '#6fb0a8', 1.12], env: 0.3, disc: null, hills: ['#4db4d2', '#5cc3da'], air: ['fish', 'caustics', 'bubbles'], shafts: ['#bff6ff', 0.17] },
  sky: { ...DAY, sky: ['#e4f6ff', '#9ad6fc', '#4aa6ee'], fog: ['#d8f0fd', 42, 140], cam: { up: 5.4, back: 10.5, lookY: 0.6, ahead: 5 }, air: [] },
};

export const BY_AREA = {
  meadow: 'day', valley: 'day', cave: 'cave', kitchen: 'gold', volcano: 'volcano', dig: 'desert', party: 'gold', jungle: 'jungle',
  snow: 'snow', waterhole: 'tropic', seafloor: 'under', farm: 'morning', stage: 'sunset', circus: 'day', camp: 'dusk', ice: 'aurora', sky: 'sky',
};

function moodOf(area) {
  const own = area.mood ?? BY_AREA[area.name];
  if (typeof own === 'string') return MOODS[own] ?? DAY;
  if (own) return { ...(MOODS[own.base] ?? DAY), ...own };
  // an unknown place: day, in its own colours
  const css = (c) => `#${new THREE.Color(c).getHexString()}`;
  return { ...DAY, ...(area.fog && { fog: [css(area.fog.color), area.fog.near, area.fog.far] }) };
}

// ------------------------------------------------------------------ the sky: colours, sun or moon, far hills, all in one shader
const col = (c) => ({ value: new THREE.Color(c) });
function skyDome() {
  const m = new THREE.ShaderMaterial({
    uniforms: { low: col('#fff'), mid: col('#fff'), high: col('#fff'), haze: col('#fff'), discCol: col('#fff'), disc: { value: new THREE.Vector4(0, 1, 0, 0) }, discDir: { value: new THREE.Vector3(0, 1, 0) }, hillA: col('#fff'), hillB: col('#fff'), hillK: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w * 0.99999;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 low, mid, high, haze, discCol, discDir, hillA, hillB;
      uniform vec4 disc; // size, glow
      uniform float hillK;
      varying vec3 vDir;
      float ridge(float a, float n) { return 0.5 + 0.22 * sin(a * n) + 0.18 * sin(a * n * 2.3 + 1.7) + 0.1 * sin(a * n * 5.1 + 0.6); }
      void main() {
        vec3 d = normalize(vDir);
        float e = asin(clamp(d.y, -1.0, 1.0));
        vec3 c = mix(low, mid, smoothstep(0.0, 0.2, e));
        c = mix(c, high, smoothstep(0.14, 0.75, e));
        float off = acos(clamp(dot(d, discDir), -1.0, 1.0));
        c += discCol * disc.y * (0.3 * exp(-off * 5.0) + 0.3 * exp(-off * 16.0)) * step(0.001, disc.x);
        c = mix(c, discCol * 1.05, smoothstep(disc.x, disc.x * 0.9, off) * step(0.001, disc.x));
        float a = atan(d.x, -d.z);
        float far = 0.012 + 0.062 * ridge(a, 9.0), near = 0.002 + 0.04 * ridge(a + 2.0, 13.0);
        c = mix(c, mix(haze, hillB, 0.3 + 0.7 * smoothstep(-0.09, far, e)), hillK * smoothstep(far, far - 0.004, e));
        c = mix(c, mix(haze, hillA, smoothstep(-0.13, near, e)), hillK * smoothstep(near, near - 0.004, e));
        c = mix(haze, c, mix(smoothstep(-0.012, 0.012, e), smoothstep(-0.13, -0.08, e), hillK));
        gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), m);
  dome.frustumCulled = false;
  dome.renderOrder = -100;
  return dome;
}

// slanting sunbeams, brighter at the top, breathing slowly; one draw call
function shaftMesh() {
  const N = 7;
  const g = new THREE.PlaneGeometry(1, 1);
  const pos = [], uv = [], id = [], index = [];
  for (let i = 0; i < N; i++) {
    const x = -17 + i * 5.6 + Math.sin(i * 7.3) * 1.6, z = -7 - ((i * 5) % 9) * 1.5, w = 1.6 + ((i * 3) % 4) * 0.7;
    for (let k = 0; k < 4; k++) {
      const u = g.attributes.uv.getX(k), v = g.attributes.uv.getY(k);
      pos.push(x + (u - 0.5) * w * (1.5 - 0.5 * v) + (v - 0.5) * 6, v * 15 - 0.3, z);
      uv.push(u, v);
      id.push(i);
    }
    for (const q of [0, 2, 1, 2, 3, 1]) index.push(i * 4 + q);
  }
  g.dispose();
  const out = new THREE.BufferGeometry().setIndex(index);
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setAttribute('id', new THREE.Float32BufferAttribute(id, 1));
  const mesh = new THREE.Mesh(out, new THREE.ShaderMaterial({
    uniforms: { time: TIME, color: col('#fff'), k: { value: 0 } },
    vertexShader: 'attribute float id; varying vec2 vUv; varying float vId; void main() { vUv = uv; vId = id; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float time, k;
      uniform vec3 color;
      varying vec2 vUv;
      varying float vId;
      void main() {
        float side = smoothstep(0.0, 0.42, vUv.x) * smoothstep(1.0, 0.58, vUv.x);
        float a = side * smoothstep(0.02, 0.6, vUv.y) * k * (0.65 + 0.35 * sin(time * 0.5 + vId * 2.1));
        gl_FragColor = vec4(color * a, 1.0);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
  }));
  mesh.renderOrder = 8;
  mesh.frustumCulled = false;
  return mesh;
}

// ------------------------------------------------------------------ picture quality: [part of full sharpness, shadow size]
const LEVELS = [[1, 2048], [0.85, 2048], [0.72, 2048], [0.72, 1024], [0.6, 1024], [0.5, 512]];
const MAX_RATIO = 1.75;

export class World {
  constructor(canvas) {
    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.02;

    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color();
    scene.fog = new THREE.Fog(0xffffff, 30, 100);
    const pm = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pm.fromScene(room, 0.04, 0.1, 100, { size: 128 }).texture;
    room.dispose();
    pm.dispose();

    this.hemi = new THREE.HemisphereLight();
    const sun = (this.sun = new THREE.DirectionalLight());
    sun.castShadow = true;
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.035;
    Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 75 });
    this.dome = skyDome();
    this.shafts = shaftMesh();
    scene.add(this.hemi, sun, sun.target, this.dome, this.shafts);
    this.dir = new THREE.Vector3(8, 14, 9).normalize();
    this.cam = CAM;

    // ?quality=0..5 holds one level (0 = best), for screenshots and for looking at the lower ones
    const q = new URLSearchParams(location.search).get('quality');
    this.fixed = q !== null;
    this.level = this.fixed ? Math.min(LEVELS.length - 1, Math.max(0, Number(q) || 0)) : 0;
    this.pace = { n: 0, sum: 0, good: 0, patience: 20, before: 0, raised: -1e9, clock: 0 };
    this.size = [1, 1];
    this.now = this.read(DAY);
    this.show(this.now);
    this.applyLevel();
  }

  // ---------------------------------------------------------------- moods
  read(m) {
    const c = (x) => new THREE.Color(x);
    const [az, el, r, dc, glow] = m.disc ?? [0, 0.5, 0, '#000000', 0];
    return {
      low: c(m.sky[0]), mid: c(m.sky[1]), high: c(m.sky[2]), fog: c(m.fog[0]), near: m.fog[1], far: m.fog[2],
      sun: c(m.sun[0]), sunK: m.sun[1], dir: new THREE.Vector3(...m.sun[2]).normalize(),
      hemi: c(m.hemi[0]), ground: c(m.hemi[1]), hemiK: m.hemi[2], env: m.env,
      discDir: new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), discR: r, disc: c(dc), glow,
      hillA: c(m.hills?.[0] ?? m.fog[0]), hillB: c(m.hills?.[1] ?? m.fog[0]), hillK: m.hills ? 1 : 0,
      cloud: c(m.cloud[0]), cloudK: m.cloud[1], shaft: c(m.shafts?.[0] ?? '#000000'), shaftK: m.shafts?.[1] ?? 0,
    };
  }

  show(s) {
    const { scene, hemi, sun } = this;
    const u = this.dome.material.uniforms;
    u.low.value.copy(s.low);
    u.mid.value.copy(s.mid);
    u.high.value.copy(s.high);
    u.haze.value.copy(s.fog);
    u.disc.value.set(s.discR, s.glow, 0, 0);
    u.discDir.value.copy(s.discDir).normalize();
    u.discCol.value.copy(s.disc);
    u.hillA.value.copy(s.hillA);
    u.hillB.value.copy(s.hillB);
    u.hillK.value = s.hillK;
    scene.background.copy(s.fog);
    scene.fog.color.copy(s.fog);
    scene.fog.near = s.near;
    scene.fog.far = s.far;
    scene.environmentIntensity = s.env;
    hemi.color.copy(s.hemi);
    hemi.groundColor.copy(s.ground);
    hemi.intensity = s.hemiK;
    sun.color.copy(s.sun);
    sun.intensity = s.sunK;
    this.dir.copy(s.dir).normalize();
    LIT.value.copy(s.sun).multiplyScalar(s.sunK * 0.26).add(new THREE.Color().copy(s.hemi).multiplyScalar(s.hemiK * 0.32)).addScalar(s.env * 0.2);
    for (const m of CLOUD_MATS) {
      m.color.copy(s.cloud);
      m.emissive.copy(s.cloud);
      m.emissiveIntensity = s.cloudK;
    }
    const sh = this.shafts;
    sh.visible = s.shaftK > 0.001;
    sh.material.uniforms.color.value.copy(s.shaft);
    sh.material.uniforms.k.value = s.shaftK;
  }

  /** a new place: its light, its air, and matching materials for anything still made by hand */
  enter(area) {
    const mood = moodOf(area);
    this.cam = { ...CAM, ...mood.cam };
    this.fade = null;
    this.now = this.read(mood);
    this.show(this.now);
    this.soften(area);
    this.packClouds(area);
    this.air = [];
    for (const what of area.air ?? mood.air) {
      const make = AMBIENT[what];
      if (make) make(area.group, area);
    }
  }

  /** frees the memory of the place we left; shared shapes stay, bones and copies come back by themselves if used again */
  leave(group) {
    group.traverse((o) => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      if (o.isSkinnedMesh) o.skeleton.dispose();
      const map = o.material?.map; // a picture painted for this place
      if (map && !map.userData.shared) map.dispose();
    });
  }

  /** change the light while playing (evening falls, the sun comes back): mood name or object, seconds */
  setMood(mood, seconds = 0) {
    const to = this.read(moodOf({ mood }));
    if (seconds <= 0) return void this.show((this.now = to));
    this.fade = { from: this.now, to, t: 0, dur: seconds };
  }

  // a sky full of standing clouds (the flight): one draw call for each stretch of 60 metres instead of one per cloud
  packClouds(area) {
    const all = area.group.children.filter((o) => o.userData.cloud);
    if (all.length < 20) return;
    const chunks = new Map();
    for (const c of all) {
      c.updateMatrixWorld(true);
      c.traverse((o) => {
        if (!o.isMesh) return;
        const key = `${Math.floor(c.position.z / 60)}|${o.geometry.uuid}`;
        if (!chunks.has(key)) chunks.set(key, []);
        chunks.get(key).push(o);
      });
      c.removeFromParent();
    }
    for (const list of chunks.values()) {
      const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length);
      list.forEach((o, i) => im.setMatrixAt(i, o.matrixWorld));
      area.group.add(im);
    }
  }

  soften(area) {
    const done = new Map();
    area.group.traverse((o) => {
      if (!o.isMesh || !o.material.isMeshToonMaterial) return;
      const old = o.material;
      let m = done.get(old);
      if (!m) {
        const wet = old.emissive.getHex() !== 0 && (o.geometry.type === 'CircleGeometry' || old.transparent || old.emissive.getHex() === 0x4aa8d8);
        if (wet && !area.slippery) m = softWater(o, old.color);
        else {
          m = new SoftMaterial({ color: old.color, emissive: old.emissive, emissiveIntensity: old.emissiveIntensity * 0.4, transparent: old.transparent, opacity: old.opacity, side: old.side, map: old.map });
          if (wet) softIce(m);
        }
        done.set(old, m);
        old.dispose();
      }
      o.material = m;
    });
  }

  // ---------------------------------------------------------------- every frame
  update(game, dt) {
    TIME.value += dt;
    const p = game.player.position;
    FOCUS.value.copy(p);
    pointScale(this.renderer);
    updateFx(game, dt);

    const f = this.fade;
    if (f) {
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const e = k * k * (3 - 2 * k);
      const s = {};
      for (const key of Object.keys(f.to)) {
        const a = f.from[key], b = f.to[key];
        s[key] = typeof b === 'number' ? a + (b - a) * e : a.clone().lerp(b, e);
      }
      this.show((this.now = s));
      if (k >= 1) this.fade = null;
    }

    // the shadow area sits a little ahead of the player and moves in whole shadow pixels, so edges do not crawl
    const { sun, dir } = this;
    const step = 38 / sun.shadow.mapSize.x;
    const right = R1.crossVectors(UP, dir).normalize();
    const up = R2.crossVectors(dir, right);
    const c = R3.set(p.x, p.y > 3 ? 0 : 0, p.z - 4.5);
    const a = c.dot(right), b = c.dot(up);
    c.addScaledVector(right, Math.round(a / step) * step - a).addScaledVector(up, Math.round(b / step) * step - b);
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(dir, 38);
    this.watchPace(dt);
  }

  /** the sky goes where the camera goes; call after the camera has moved */
  follow(camera) {
    this.dome.position.copy(camera.position);
  }

  // ---------------------------------------------------------------- picture quality
  resize(w, h) {
    this.size = [w, h];
    this.applyLevel();
  }

  applyLevel() {
    const [part, shadow] = LEVELS[this.level];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_RATIO) * part);
    this.renderer.setSize(...this.size, false);
    const s = this.sun.shadow;
    if (s.mapSize.x !== shadow) {
      s.mapSize.set(shadow, shadow);
      s.map?.dispose();
      s.map = null;
    }
  }

  setLevel(n) {
    this.level = n;
    this.applyLevel();
    Object.assign(this.pace, { n: -12, sum: 0, good: 0 }); // the first frames after a change do not count
  }

  // Slow frames: a less sharp picture first, then smaller shadows. After a calm while, carefully one step back up; if that
  // was too much, wait twice as long before the next try. If a smaller picture does not help (a screen that only
  // does 30 frames a second), go back to the sharp one.
  watchPace() {
    if (this.fixed) return;
    const p = this.pace;
    const t = performance.now();
    const ms = t - p.clock;
    p.clock = t;
    if (ms > 250 || document.hidden) return; // a pause, not a slow frame
    if (++p.n <= 0) return;
    p.sum += ms;
    if (p.n < 45) return;
    const avg = p.sum / p.n;
    p.n = p.sum = 0;
    if (avg > 25) {
      p.good = 0;
      if (t - p.raised < 12000) p.patience = Math.min(600, p.patience * 2);
      if (this.level === 0) p.before = avg;
      if (p.capped && avg < 45) return;
      if (this.level >= 3 && avg > p.before * 0.88 && avg < 36) {
        p.capped = true;
        return this.setLevel(0);
      }
      if (this.level < LEVELS.length - 1) this.setLevel(this.level + 1);
    } else if (avg < 19 && this.level > 0) {
      p.good += (45 * avg) / 1000;
      if (p.good > p.patience) {
        p.raised = t;
        this.setLevel(this.level - 1);
      }
    }
  }
}
const UP = new THREE.Vector3(0, 1, 0);
const R1 = new THREE.Vector3();
const R2 = new THREE.Vector3();
const R3 = new THREE.Vector3();
