// The dinosaurs of the game: the Blender cast of the Rex books (assets/cast.glb) moved by animator.js, coloured by skins.js.
// `Dino` is the walking/dancing friend used in every day; `makeDinoKid` is the player (Rex as a child, with skins and hats).
import * as THREE from 'three';
import { has } from './assets.js';
import { Actor, clamp, setHero, restPositions } from './animator.js';
import { CAST, SKINS, dress, clock } from './skins.js';
import { HAT_ICONS, makeHat } from './hats.js';

export { SKINS, HAT_ICONS };

// game species -> model in cast.glb, and who stands in while a model is missing
const MODEL = {
  rex: ['rex'], tri: ['tipi'], steg: ['stella'], bronto: ['bruuno'], raptor: ['raptor', 'rex'], anky: ['anki'], para: ['para', 'rex'],
  spino: ['spino', 'rex'], pachy: ['pachy', 'rex'], ptero: ['pteri'], plesio: ['plesio', 'bruuno'], ichthyo: ['ichthyo', 'stella'], turtle: ['turtle', 'anki'],
};
export const SPECIES_LIST = Object.keys(MODEL);
export const modelOf = (species) => MODEL[species].find((n) => has(`${n}Rig`));
/** the colours each species has by itself */
export const SPECIES = Object.fromEntries(SPECIES_LIST.map((s) => {
  const c = CAST[MODEL[s][0]] ?? CAST.rex ?? { main: '#6fcb5c', belly: '#fff0b0', dark: '#3f9a3f' };
  const n = (h) => new THREE.Color(h).getHex();
  return [s, { main: n(c.main), belly: n(c.belly), accent: n(c.dark) }];
}));

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Hats and other things put on `rig.head` were made for a head of this size with its top at y = 0.3 or so (0.5 for the big-headed ones):
// the anchor puts that point on the hat seat of the real head.
const OLD_TOP = { rex: 0.5, tri: 0.5, pachy: 0.55, steg: 0.35 };
function headAnchor(actor, species) {
  const [x, y, z, lean, size] = actor.f.hatSeat;
  const a = new THREE.Group();
  const k = size * 1.15;
  a.scale.setScalar(k);
  a.rotation.z = lean;
  a.position.set(x, y, z);
  const inner = new THREE.Group(); // origin moved down, so that y = top lands on the seat
  inner.position.y = -(OLD_TOP[species] ?? 0.3);
  a.add(inner);
  actor.b.head.add(a);
  return inner;
}

// ------------------------------------------------------------------ Dino: a friend that walks, follows, dances
export class Dino {
  /** opts: main, belly, accent (colours), baby (bigger head and eyes, bouncier) */
  constructor(species, height = 1.5, opts = {}) {
    this.name = species;
    this.height = height;
    const model = modelOf(species);
    const actor = (this.actor = new Actor(model, { young: opts.baby ? 1 : 0 }));
    dress(model, actor.meshes, opts);
    this.root = new THREE.Group();
    this.model = new THREE.Group();
    this.model.add(actor.group);
    this.model.scale.setScalar(height / actor.natural);
    this.root.add(this.model);
    actor.owner = this.root;
    this.rig = { root: actor.group, body: actor.body, head: headAnchor(actor, species), bones: actor.b, species, natural: actor.natural, k: 1 };
    this.dest = null;
    this.onArrive = null;
    this.speed = 2.6;
    this.heading = 0;
    this.fly = actor.kind === 'wing';
    this.swim = actor.kind === 'swim';
    this.airborne = null; // flying ones: true = always in the air, false = never, null = when they travel or are high up
    this.floatY = 0;
    this.last = null;
    actor.update(0);
    actor.fresh = true; // whatever is played before the first frame starts at once
  }

  get mode() { return this.actor.mode; }
  set mode(m) { this.actor.play(m); }
  get currentName() { return this.actor.mode; }
  /** Vector3 or Object3D to look at, null = where it likes */
  get look() { return this.actor.look; }
  set look(at) { this.actor.look = at; }

  /** a mode that lasts (idle, dance, eat, sleep, sit, cheer, laugh, wave, surprised, sad, cold, sing, fly, swim, slide, marching, ride, carry)
      or a reaction that ends by itself (roar, hop, jump, flip, spin, stomp, shake, yawn, scratch, sniff, wag, tilt, stretch...) */
  play(name) { this.actor.play(name); }

  // a one-off reaction, also of a mode ('wave', 'laugh', 'surprised'...); the friendly one makes the dino's call
  gesture(name, secs) {
    if (name === 'gesture-positive' && Dino.callHook) Dino.callHook(this.name);
    this.actor.shoot(name, secs);
  }
  jump(h = 1) { this.actor.shoot('jump', undefined, { h: h / this.model.scale.y }); }

  goTo(x, z, { speed = 2.6, onArrive = null } = {}) {
    this.dest = new THREE.Vector3(x, 0, z);
    this.speed = speed;
    this.onArrive = onArrive;
  }

  face(x, z) {
    this.heading = Math.atan2(x - this.root.position.x, z - this.root.position.z);
  }

  update(dt, keepIn) {
    const p = this.root.position;
    let moving = 0;
    if (this.dest) {
      const dx = this.dest.x - p.x;
      const dz = this.dest.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.08) {
        this.dest = null;
        const cb = this.onArrive;
        this.onArrive = null;
        cb && cb();
      } else {
        const step = Math.min(d, this.speed * dt);
        p.x += (dx / d) * step;
        p.z += (dz / d) * step;
        if (keepIn) keepIn(p);
        this.heading = Math.atan2(dx, dz);
        moving = 1;
      }
    }
    this.root.rotation.y += wrap(this.heading - this.root.rotation.y) * Math.min(1, dt * 10);

    // how fast it really goes (others move the root too: rides, flying in circles); a jump to another place does not count
    this.last ??= { x: p.x, z: p.z, r: this.root.rotation.y };
    let speed = dt > 0 ? Math.hypot(p.x - this.last.x, p.z - this.last.z) / dt : 0;
    if (speed > 14) speed = 0;
    const turn = dt > 0 ? clamp(wrap(this.root.rotation.y - this.last.r) / dt, -6, 6) : 0;
    this.last.x = p.x;
    this.last.z = p.z;
    this.last.r = this.root.rotation.y;

    const a = this.actor;
    const extra = {};
    if (this.fly) {
      const high = p.y > 5;
      a.hover = high ? 0.25 : 0.55;
      if (this.airborne ?? (moving || high || speed > 1)) extra.fly = 1;
    }
    // walking puts a pose like sitting or eating on hold
    const mode = a.mode;
    if (moving && mode !== 'slide' && mode !== 'cheer') a.mode = 'walk';
    a.update(dt, {
      walk: moving ? Math.min(1, 0.5 + this.speed / 5) : 0, run: moving ? clamp((this.speed - 2.8) / 1.4) : 0, speed, turn, scale: this.model.scale.y * this.root.scale.y, extra,
    });
    a.mode = mode;
    if (!moving) a.fidget();
    if (this.fly) this.model.position.y = this.floatY;
  }
}

// ------------------------------------------------------------------ the player: Rex as a child
const KID_HEIGHT = 1.62;

export function makeDinoKid(outfit = { skin: 0, hat: 0 }) {
  const root = new THREE.Group();
  const a = new Actor('rex', { young: 0.55 });
  const k = KID_HEIGHT / a.box.max.y;
  a.group.scale.setScalar(k);
  root.add(a.group);
  a.owner = root;
  setHero(root);

  const hats = [];
  let hat = null;
  let time = 0;
  let wasTurn = 0;
  let mode = 'idle';
  let airLeft = 0;
  const u = root.userData;
  Object.assign(u, {
    rig: { root: a.group, body: a.body, head: a.b.head, bones: a.b },
    actor: a,
    cheering: false,
    look: null, // Vector3 or Object3D to look at
    jumping: 0, // height above the ground right now (only for reading)

    setOutfit(o) {
      dress('rex', a.meshes, SKINS[o.skin % SKINS.length], restPositions);
      const n = o.hat % HAT_ICONS.length;
      if (hat) hat.visible = false;
      if (!hats[n]) {
        hats[n] = makeHat(n);
        a.b.head.add(hats[n]);
      }
      hat = hats[n];
      hat.visible = true;
    },
    /** whole turns on the spot */
    spin(dur = 1.2) { a.shoot('spin', dur, { turns: 2 }); },
    /** jump(h): a whole jump, h world units high, the root stays on the ground.
        jump(): only the pose (arms up, legs tucked), for whoever moves the root; held until land(), at most 2 s */
    jump(h) { if (h) a.shoot('jump', undefined, { h: h / k }); else airLeft = 2; },
    land() { airLeft = 0; },
    roar() { a.shoot('roar'); },
    stomp() { a.shoot('stomp'); },
    /** a lasting mode ('dance', 'sit', 'slide', 'swim', 'ride', 'idle'...) or a one-off ('flip', 'shake'...): see Dino.play */
    play(name) { a.play(name); mode = a.mode; },
    /** a mode for a short while ('wave', 'laugh', 'surprised', 'cheer'...) or any one-off */
    gesture(name, secs) { a.shoot(name, secs); },

    animate(dt, walk, t) {
      clock.value = t;
      time += dt;
      const turn = dt > 0 ? clamp(wrap(root.rotation.y - wasTurn) / dt, -7, 7) : 0;
      wasTurn = root.rotation.y;
      const extra = {};
      // cheering high up in the air = on somebody's back
      if (u.cheering) extra[root.position.y > 5 ? 'ride' : 'cheer'] = 1;
      if (u.cheering && root.position.y > 5) extra.cheer = 0.45 + 0.45 * Math.sin(time * 0.9);
      if (airLeft > 0) { airLeft -= dt; extra.air = 1; }
      a.look = u.look;
      if (walk > 0.1 && /^(idle|dance|sit|eat|sleep|wave|laugh|sing)$/.test(mode)) a.mode = 'walk';
      a.update(dt, { walk, run: clamp((walk - 0.55) / 0.4), speed: walk * 4.2, turn, scale: k * root.scale.y, extra });
      a.mode = mode;
      if (walk < 0.05 && !u.cheering) a.fidget();
      u.jumping = a.lift * k;
    },
  });
  u.setOutfit(outfit);
  a.update(0);
  a.fresh = true;
  return root;
}

// ------------------------------------------------------------------ a small picture of a dino for the pet picker
let studio;
export function thumbnail(renderer, species, opts = {}, size = 160) {
  if (!studio) {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xe8f4ff, 0xd8b890, 1.5));
    const key = new THREE.DirectionalLight(0xfff0d2, 2.5);
    key.position.set(-3, 5, 5);
    const back = new THREE.DirectionalLight(0xbfdcff, 1.6);
    back.position.set(4, 3, -4);
    scene.add(key, back);
    studio = { scene, cam: new THREE.PerspectiveCamera(24, 1, 0.1, 50) };
  }
  const { scene, cam } = studio;
  const d = new Dino(species, 1.6, opts);
  d.root.rotation.y = d.heading = 0.55;
  const face = new THREE.Vector3(0.6, 1.1, 7);
  d.look = face;
  scene.add(d.root);
  scene.updateMatrixWorld(true);
  d.play('cheer');
  d.actor.t = 0.17; // a hop with the mouth open
  d.actor.nextBlink = 99;
  d.update(0.0001);
  d.actor.body.position.y = 0;
  scene.updateMatrixWorld(true);
  // fill the picture with the dinosaur
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  for (const n in d.actor.f.hull) if (!/^tail[2-9]/.test(n)) d.actor.points(n, (x, y, z) => box.expandByPoint(v.set(x, y, z).applyMatrix4(d.actor.group.matrixWorld)));
  const c = box.getCenter(new THREE.Vector3());
  const r = Math.max(box.max.y - box.min.y, (box.max.x - box.min.x) * 1.12) * 0.56;
  cam.position.set(c.x, c.y + 0.9, c.z + r / Math.tan((12 * Math.PI) / 180) + 0.4);
  cam.lookAt(c);

  const big = size * 2;
  const rt = new THREE.WebGLRenderTarget(big, big, { samples: 4, type: THREE.HalfFloatType });
  const prev = renderer.getRenderTarget();
  const wasColor = renderer.getClearColor(new THREE.Color());
  const wasAlpha = renderer.getClearAlpha();
  const wasShadow = renderer.shadowMap.enabled;
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = false;
  renderer.clear();
  renderer.render(scene, cam);
  const buf = new Uint16Array(big * big * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, big, big, buf);
  renderer.setRenderTarget(prev);
  renderer.setClearColor(wasColor, wasAlpha);
  renderer.shadowMap.enabled = wasShadow;
  rt.dispose();
  scene.remove(d.root);

  const canvas = (n) => Object.assign(document.createElement('canvas'), { width: n, height: n });
  const full = canvas(big);
  const g = full.getContext('2d');
  const img = g.createImageData(big, big);
  const f = THREE.DataUtils.fromHalfFloat;
  for (let y = 0; y < big; y++) {
    for (let x = 0; x < big; x++) {
      const i = ((big - 1 - y) * big + x) * 4;
      const o = (y * big + x) * 4;
      const a = f(buf[i + 3]);
      if (!a) continue;
      for (let q = 0; q < 3; q++) {
        const l = f(buf[i + q]) / a; // light -> screen colour
        img.data[o + q] = 255 * (l < 0.0031308 ? l * 12.92 : 1.055 * Math.min(1, l) ** (1 / 2.4) - 0.055);
      }
      img.data[o + 3] = 255 * a;
    }
  }
  g.putImageData(img, 0, 0);
  const small = canvas(size);
  const s = small.getContext('2d');
  s.imageSmoothingQuality = 'high';
  s.drawImage(full, 0, 0, size, size);
  return small.toDataURL('image/png');
}
