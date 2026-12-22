// Particles, rings and footprints: small bursts of joy that cost next to nothing.
import * as THREE from 'three';
import { TIME, LIT } from './models.js';

function canvasTexture(draw, size = 64, extra = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  Object.assign(t.userData, extra, { shared: true });
  return t;
}

const softRound = (stops) => (g, s) => {
  const h = s / 2;
  const grad = g.createRadialGradient(h, h, 0, h, h, h);
  for (const [k, a, v = 255] of stops) grad.addColorStop(k, `rgba(${v},${v},${v},${a})`);
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
};

const starPath = (g, h, r, inner) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const k = i % 2 ? r * inner : r;
    g.lineTo(h + Math.cos(a) * k, h + Math.sin(a) * k);
  }
  g.closePath();
};

// White shapes with a bit of grey shading; the particle's colour is multiplied in.
// userData: spin = turns while flying, flutter = flips over like paper, cover = how solid (0 = only adds light, 1 = paint)
export const textures = {
  star: canvasTexture((g, s) => {
    const h = s / 2;
    softRound([[0, 0.5], [0.4, 0.22], [1, 0]])(g, s);
    // thick round joins make the points soft
    g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineWidth = s * 0.13;
    starPath(g, h, h * 0.55, 0.56);
    g.stroke();
    g.fill();
  }, 128, { spin: 1.6, cover: 0.62 }),
  heart: canvasTexture((g, s) => {
    const grad = g.createRadialGradient(s * 0.36, s * 0.32, s * 0.04, s * 0.5, s * 0.5, s * 0.55);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(0.25, '#f4f4f4');
    grad.addColorStop(1, '#d2d2d2');
    g.fillStyle = g.strokeStyle = grad;
    g.lineJoin = 'round';
    g.lineWidth = s * 0.1;
    g.beginPath();
    g.moveTo(s * 0.5, s * 0.82);
    g.bezierCurveTo(s * 0.02, s * 0.5, s * 0.16, s * 0.1, s * 0.5, s * 0.32);
    g.bezierCurveTo(s * 0.84, s * 0.1, s * 0.98, s * 0.5, s * 0.5, s * 0.82);
    g.stroke();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.beginPath();
    g.ellipse(s * 0.33, s * 0.34, s * 0.075, s * 0.05, -0.7, 0, 7);
    g.fill();
  }, 128),
  glow: canvasTexture(softRound([[0, 0.9], [0.14, 0.62], [0.32, 0.27], [0.55, 0.075], [0.78, 0.015], [1, 0]]), 128),
  snow: canvasTexture(softRound([[0, 1], [0.55, 0.8], [1, 0]])),
  // a soft lump of dust or smoke, darker below
  puff: canvasTexture((g, s) => {
    for (const [x, y, r, v] of [[0.5, 0.56, 0.4, 214], [0.36, 0.5, 0.28, 236], [0.63, 0.46, 0.3, 244], [0.48, 0.36, 0.28, 255]]) {
      const grad = g.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s);
      grad.addColorStop(0, `rgba(${v},${v},${v},.85)`);
      grad.addColorStop(0.55, `rgba(${v},${v},${v},.5)`);
      grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
    }
  }, 64, { spin: 0.5 }),
  confetti: canvasTexture((g, s) => {
    g.fillStyle = '#fff';
    g.beginPath();
    g.roundRect(s * 0.22, s * 0.3, s * 0.56, s * 0.4, s * 0.09);
    g.fill();
  }, 64, { spin: 5, flutter: true }),
  drop: canvasTexture((g, s) => {
    const grad = g.createRadialGradient(s * 0.42, s * 0.5, 0, s * 0.5, s * 0.55, s * 0.42);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(1, 'rgba(205,205,205,.9)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(s * 0.5, s * 0.1);
    g.bezierCurveTo(s * 0.62, s * 0.34, s * 0.78, s * 0.44, s * 0.78, s * 0.62);
    g.arc(s * 0.5, s * 0.62, s * 0.28, 0, Math.PI);
    g.bezierCurveTo(s * 0.22, s * 0.44, s * 0.38, s * 0.34, s * 0.5, s * 0.1);
    g.fill();
  }),
  leaf: canvasTexture((g, s) => {
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(s * 0.12, s * 0.5);
    g.quadraticCurveTo(s * 0.45, s * 0.08, s * 0.9, s * 0.5);
    g.quadraticCurveTo(s * 0.45, s * 0.92, s * 0.12, s * 0.5);
    g.fill();
    g.strokeStyle = '#c4c4c4';
    g.lineWidth = s * 0.04;
    g.beginPath();
    g.moveTo(s * 0.04, s * 0.5);
    g.lineTo(s * 0.8, s * 0.5);
    g.stroke();
  }, 64, { spin: 2, flutter: true }),
  petal: canvasTexture((g, s) => {
    const grad = g.createLinearGradient(0, s, 0, 0);
    grad.addColorStop(0, '#d8d8d8');
    grad.addColorStop(0.6, '#fff');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(s * 0.5, s * 0.92);
    g.bezierCurveTo(s * 0.02, s * 0.6, s * 0.18, s * 0.08, s * 0.5, s * 0.2);
    g.bezierCurveTo(s * 0.82, s * 0.08, s * 0.98, s * 0.6, s * 0.5, s * 0.92);
    g.fill();
  }, 64, { spin: 1.5, flutter: true }),
  bubble: canvasTexture((g, s) => {
    const h = s / 2;
    const grad = g.createRadialGradient(h, h, h * 0.5, h, h, h * 0.92);
    grad.addColorStop(0, 'rgba(255,255,255,.1)');
    grad.addColorStop(0.75, 'rgba(255,255,255,.35)');
    grad.addColorStop(0.92, 'rgba(255,255,255,.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(h, h, h * 0.92, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(s * 0.33, s * 0.32, s * 0.1, s * 0.06, -0.8, 0, 7);
    g.fill();
  }, 64, { cover: 0.7 }),
  ring: canvasTexture(softRound([[0, 0], [0.6, 0], [0.8, 0.35], [0.9, 1], [0.96, 0.5], [1, 0]]), 128),
  // three round toes and a heel, toes towards the top
  foot: canvasTexture((g, s) => {
    g.fillStyle = '#fff';
    const dot = (x, y, a, b, r = 0) => {
      g.beginPath();
      g.ellipse(x * s, y * s, a * s, b * s, r, 0, 7);
      g.fill();
    };
    dot(0.5, 0.64, 0.21, 0.24);
    dot(0.5, 0.26, 0.1, 0.17);
    dot(0.25, 0.36, 0.09, 0.15, -0.5);
    dot(0.75, 0.36, 0.09, 0.15, 0.5);
  }),
};

// size of a point on the screen: the same rule as PointsMaterial, but it also follows the camera's zoom
const viewScale = { value: 400 };
const measure = new THREE.Vector2();
export const pointScale = (renderer) => (viewScale.value = renderer.getDrawingBufferSize(measure).y * 0.5);

export const POINT_FRAG = /* glsl */ `
  uniform sampler2D map;
  uniform float cover;
  uniform float flutter;
  varying vec4 vCol;
  varying float vRot;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vRot), s = sin(vRot);
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) * 1.02;
    float flip = mix(1.0, cos(vRot * 2.7), flutter);
    p.x /= max(0.12, abs(flip));
    if (abs(p.x) > 0.5 || abs(p.y) > 0.5) discard;
    vec4 tex = texture2D(map, vec2(p.x + 0.5, 0.5 - p.y));
    float a = tex.a * vCol.a;
    if (a < 0.01) discard;
    vec3 rgb = tex.rgb * vCol.rgb * (flip < 0.0 ? 0.82 : 1.0);
    gl_FragColor = vec4(linearToOutputTexel(vec4(rgb, 1.0)).rgb * a, a * cover);
  }`;

export function pointMaterial(map, vertexShader, uniforms = {}, cover = map.userData.cover ?? 1) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, cover: { value: cover }, flutter: { value: map.userData.flutter ? 1 : 0 }, viewScale, time: TIME, ...uniforms },
    vertexShader,
    fragmentShader: POINT_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
}

// One pool of GPU points. Cheap enough to fire bursts for every tap.
export class Particles {
  constructor(scene, map, { max = 300, size = 0.4, additive = true } = {}) {
    this.max = max;
    this.next = 0;
    this.busy = 0; // seconds until the last particle is gone
    this.pos = new Float32Array(max * 3).fill(-999);
    this.col = new Float32Array(max * 4);
    this.form = new Float32Array(max * 2); // size, turn
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max).fill(1);
    this.grav = new Float32Array(max);
    this.more = new Float32Array(max * 5); // size at birth, growth, spin, sway, drag
    this.spin = map.userData.spin ?? 0;
    this.flutter = !!map.userData.flutter;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    geo.setAttribute('form', new THREE.BufferAttribute(this.form, 2));
    const m = pointMaterial(map, /* glsl */ `
      uniform float size, viewScale;
      attribute vec4 color;
      attribute vec2 form;
      varying vec4 vCol;
      varying float vRot;
      void main() {
        vCol = color;
        vRot = form.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = size * form.x * viewScale * projectionMatrix[1][1] * 0.38 / max(0.1, -mv.z);
      }`, { size: { value: size } }, additive ? map.userData.cover ?? 0 : 1);
    this.geo = geo;
    this.points = new THREE.Points(geo, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
    scene.add(this.points);
  }

  // new since the redesign: size (times the pool's size), grow (times that at the end), wind [x, z], sway, drag
  emit(x, y, z, n, { colors = [0xffffff], speed = 2, up = 1.5, life = 1, gravity = 0, spread = 0.2, size = 1, grow = 1, wind = null, sway = this.flutter ? 1.1 : 0, drag = this.flutter ? 0.9 : 0 } = {}) {
    const c = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.max;
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * speed;
      this.pos[i * 3] = x + (Math.random() - 0.5) * spread;
      this.pos[i * 3 + 1] = y + (Math.random() - 0.5) * spread;
      this.pos[i * 3 + 2] = z + (Math.random() - 0.5) * spread;
      this.vel[i * 3] = Math.cos(a) * s + (wind ? wind[0] : 0);
      this.vel[i * 3 + 1] = up * (0.4 + Math.random() * 0.6);
      this.vel[i * 3 + 2] = Math.sin(a) * s + (wind ? wind[1] : 0);
      this.life[i] = this.maxLife[i] = life * (0.7 + Math.random() * 0.6);
      this.busy = Math.max(this.busy, this.life[i]);
      this.grav[i] = gravity;
      this.more.set([size * (0.75 + Math.random() * 0.5), grow, this.spin * (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random()), sway, drag], i * 5);
      this.form[i * 2 + 1] = this.flutter ? Math.random() * 6 : this.spin ? (Math.random() - 0.5) * 1.2 : 0;
      c.set(colors[(Math.random() * colors.length) | 0]);
      this.col.set([c.r, c.g, c.b, 0], i * 4);
    }
  }

  update(dt) {
    if (this.busy <= 0) return;
    this.busy -= dt;
    const { pos, vel, col, form, more, life } = this;
    for (let i = 0; i < this.max; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      if (life[i] <= 0) {
        pos[i * 3 + 1] = -999;
        col[i * 4 + 3] = 0;
        continue;
      }
      const k = life[i] / this.maxLife[i]; // 1 at birth, 0 at the end
      const m = i * 5;
      const slow = more[m + 4] ? Math.exp(-dt * more[m + 4]) : 1;
      vel[i * 3] *= slow;
      vel[i * 3 + 2] *= slow;
      vel[i * 3 + 1] = (vel[i * 3 + 1] - this.grav[i] * dt) * slow;
      const sway = more[m + 3] ? Math.sin(life[i] * 5 + i) * more[m + 3] : 0;
      pos[i * 3] += (vel[i * 3] + sway) * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      form[i * 2] = more[m] * (1 + (more[m + 1] - 1) * (1 - k)) * Math.min(1, (this.maxLife[i] - life[i]) * 9 + 0.3);
      form[i * 2 + 1] += more[m + 2] * dt;
      col[i * 4 + 3] = Math.min(1, k * 2);
    }
    for (const a of ['position', 'color', 'form']) this.geo.attributes[a].needsUpdate = true;
  }
}

// ------------------------------------------------------------------ ready-made effects for a game: any script may call these
const kits = new WeakMap();
function kit(game) {
  let k = kits.get(game);
  if (!k) {
    k = {
      dust: new Particles(game.scene, textures.puff, { max: 90, size: 0.95, additive: false }),
      drops: new Particles(game.scene, textures.drop, { max: 160, size: 0.24, additive: false }),
      leaves: new Particles(game.scene, textures.leaf, { max: 90, size: 0.34, additive: false }),
      rings: [],
    };
    kits.set(game, k);
  }
  return k;
}

/** a few soft puffs of dust at the feet: landing, stomping, stopping */
export function puff(game, x, z, { n = 6, y = 0.15, size = 1, color = 0xfff4dc } = {}) {
  kit(game).dust.emit(x, y, z, n, { colors: [color], speed: 1.7 * size, up: 0.7, life: 0.65, spread: 0.3, size, grow: 1.9, drag: 2.5 });
}

/** water drops jumping up */
export function splash(game, x, z, { n = 14, y = 0.2, size = 1, colors = [0xbdf0ff, 0x7fd8f7, 0xffffff] } = {}) {
  kit(game).drops.emit(x, y, z, n, { colors, speed: 1.8 * size, up: 3.4 * size, life: 0.8, gravity: 8, spread: 0.4, size });
}

/** leaves shaken loose, floating down */
export function leaves(game, x, y, z, { n = 10, colors = [0x6cc75a, 0x93d95f, 0xf2c84b], spread = 1.6 } = {}) {
  kit(game).leaves.emit(x, y, z, n, { colors, speed: 1.2, up: 0.4, life: 2.4, gravity: 1.8, spread });
}

const RING_GEO = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
RING_GEO.userData.shared = true;

/** a ring of light running out over the ground */
export function ring(game, x, z, color = 0xffffff, { r = 2.2, dur = 0.6, y = 0.07, opacity = 0.85 } = {}) {
  const { rings } = kit(game);
  let o = rings.find((q) => q.t >= q.dur);
  if (!o) {
    if (rings.length < 10) {
      const mesh = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({ map: textures.ring, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      mesh.renderOrder = 4;
      game.scene.add(mesh);
      rings.push((o = { mesh }));
    } else o = rings.reduce((a, b) => (a.t / a.dur > b.t / b.dur ? a : b));
  }
  Object.assign(o, { t: 0, dur, r, opacity });
  o.mesh.material.color.set(color);
  o.mesh.position.set(x, y, z);
  o.mesh.visible = true;
  o.mesh.scale.setScalar(0.01);
  o.mesh.material.opacity = opacity;
}

/** moves everything above; World.update calls it every frame */
export function updateFx(game, dt) {
  const k = kits.get(game);
  if (!k) return;
  k.dust.update(dt);
  k.drops.update(dt);
  k.leaves.update(dt);
  for (const o of k.rings) {
    if (o.t >= o.dur) continue;
    o.t += dt;
    const p = Math.min(1, o.t / o.dur);
    o.mesh.scale.setScalar(o.r * (0.15 + 0.85 * (1 - (1 - p) ** 3)));
    o.mesh.material.opacity = o.opacity * (1 - p * p);
    if (p >= 1) o.mesh.visible = false;
  }
}

/**
 * Footprints that fade away by themselves (one draw call, nothing to update).
 *   const f = new Footprints(game.scene, { color: 0x4d7a35 });
 *   f.step(x, z, heading, side)   side -1 left foot, 1 right foot;   f.clear() when the place changes
 */
export class Footprints {
  constructor(parent, { max = 48, life = 6, size = 0.34, color = 0x5a4a30, opacity = 0.3 } = {}) {
    const g = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position);
    g.setAttribute('uv', quad.attributes.uv);
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4).fill(-999), 4); // x, z, turn, when
    g.setAttribute('spot', this.at);
    g.instanceCount = max;
    this.size = size;
    this.max = max;
    this.next = 0;
    this.color = new THREE.Color(color);
    const m = new THREE.ShaderMaterial({
      uniforms: { map: { value: textures.foot }, time: TIME, life: { value: life }, size: { value: size }, color: { value: this.color }, opacity: { value: opacity }, lit: LIT },
      vertexShader: /* glsl */ `
        uniform float time, life, size;
        attribute vec4 spot;
        varying vec2 vUv;
        varying float vA;
        void main() {
          vUv = uv;
          float age = (time - spot.w) / life;
          vA = age < 0.0 || age > 1.0 ? 0.0 : 1.0 - age * age;
          vec3 p = position * size * step(0.001, vA);
          float c = cos(spot.z), s = sin(spot.z);
          p = vec3(c * p.x + s * p.z, 0.035, -s * p.x + c * p.z);
          p.xz += spot.xy;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map;
        uniform vec3 color, lit;
        uniform float opacity;
        varying vec2 vUv;
        varying float vA;
        void main() {
          float a = texture2D(map, vUv).a * vA * opacity;
          if (a < 0.01) discard;
          gl_FragColor = vec4(color * lit, a);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    parent.add(this.mesh);
  }
  step(x, z, heading, side = 0, wide = 0.17) {
    // the print's toes point to -z, the walker's heading 0 is +z
    this.at.setXYZW(this.next, x + Math.cos(heading) * side * wide, z - Math.sin(heading) * side * wide, heading + Math.PI, TIME.value);
    this.at.needsUpdate = true;
    this.next = (this.next + 1) % this.max;
  }
  clear() {
    this.at.array.fill(-999);
    this.at.needsUpdate = true;
  }
}
