// Small shared pieces that make a day livelier. None of them says anything, counts anything or changes what a day asks for.
import * as THREE from 'three';
import { sfx } from '../audio.js';
import { Dino } from '../dinos.js';

const TAU = Math.PI * 2;

/** a tap that is not the right one yet: she tilts her head, the pet finds it funny */
export function oops(game, c = null) {
  sfx.nope();
  game.player.userData.gesture('tilt', 1.2);
  if (c) c.gesture('gesture-negative');
  else if (game.pet) game.pet.gesture('laugh', 1.3);
}

/** a friend says hello: the call, a wave, and she waves back */
export function greet(game, c) {
  c.gesture('gesture-positive');
  c.hi = true; // no second hello when she walks past
  if (!c.dest) c.face(game.player.position.x, game.player.position.z);
  game.after(0.5, () => c.gesture('wave', 1.6));
  game.after(0.7, () => game.state === 'play' && game.player.userData.gesture('wave', 1.3));
}

/** friends (and she, with `me`) go round in a ring, then stop and dance facing the middle */
export function ring(game, friends, at, { r = 3.4, dur = 5, speed = 2.3, me = false, mode = 'cheer', then = 'dance' } = {}) {
  game.clearFollowers();
  const p = game.player.position;
  const turn = (x, z) => Math.atan2(z - at.z, x - at.x);
  // everybody joins at the nearest place that is free
  const all = friends.map((c) => ({ c, a: turn(c.root.position.x, c.root.position.z) }));
  if (me) all.push({ a: turn(p.x, p.z) });
  all.sort((a, b) => a.a - b.a);
  const first = all.length ? all[0].a : 0;
  let time = 0;
  let last = 0;
  friends.forEach((c) => c.play(mode));
  game.tween(dur, (k) => {
    time = k * dur;
    const dt = time - last;
    last = time;
    all.forEach((e, i) => {
      e.now = first + (i / all.length) * TAU + (time * speed) / r;
      const x = at.x + Math.cos(e.now) * r;
      const z = at.z + Math.sin(e.now) * r;
      if (e.c) {
        e.c.onArrive = null;
        e.c.dest = (e.c.dest || new THREE.Vector3()).set(x, 0, z);
        e.c.speed = Math.max(speed, Math.min(5.5, Math.hypot(x - e.c.root.position.x, z - e.c.root.position.z) / Math.max(dt, 0.016)));
      } else game.walkTo(x, z, 0.05, null);
    });
  }, () => {
    if (me) {
      game.target = null;
      game.faceToward(at);
    }
    friends.forEach((c) => {
      c.dest = null;
      c.face(at.x, at.z);
      c.play(then);
    });
  });
}

/** friends come running to see, are amazed for a moment and stay to dance */
export function visitors(game, list, at, { then = 'dance', first = 'surprised' } = {}) {
  return list.map(([species, x, z, h = 1.5], i) => {
    const c = new Dino(species, h);
    c.root.position.set(x * 2.4, 0, z + 9);
    c.heading = c.root.rotation.y = Math.PI;
    c.hi = true;
    game.area.group.add(c.root);
    game.addCritter(c);
    game.after(i * 0.35, () => c.goTo(x, z, {
      speed: 5,
      onArrive: () => {
        c.face(at.x, at.z);
        c.gesture(first);
        game.after(1.2, () => c.play(then));
      },
    }));
    return c;
  });
}

const SKY = [[0xff6bb5, 0xffffff], [0xffe66b, 0xffb347], [0x6ad7ff, 0xffffff], [0x9bff7a, 0xffffff], [0xb48cff, 0xffd0ec]];
/** fireworks over a place: a spark climbs, opens into a ball of colour, and glitters down */
export function fireworks(game, at = game.player.position, { n = 7, every = 0.65, wide = 13, from = 0.6 } = {}) {
  const { x, z } = at;
  for (let i = 0; i < n; i++)
    game.after(from + i * every, () => {
      const fx = x + (((i * 0.618) % 1) - 0.5) * wide;
      const fy = 5.5 + ((i * 0.37) % 1) * 3;
      const fz = z - 5 - ((i * 0.71) % 1) * 3;
      const colors = SKY[i % SKY.length];
      game.tween(0.55, (k) => game.sparkles.emit(fx, k * fy, fz, 1, { speed: 0.2, up: 0.3, life: 0.45, colors }), () => {
        game.sparkles.emit(fx, fy, fz, 55, { speed: 4.6, up: 2.4, life: 1.5, colors, gravity: 3, spread: 0.2 });
        sfx.sparkle();
      });
    });
}

// ------------------------------------------------------------------ things she has gathered ride on her back
const SEATS = [[-0.2, 0, 0], [0.2, 0, 0], [0, 0.27, 0], [-0.13, 0.5, 0.02], [0.14, 0.52, 0]];

/** a copy of `obj` hops onto her back and stays there until putDown() */
export function carry(game, obj, size = 0.42) {
  const load = (game.load ??= []);
  if (load.length >= SEATS.length) return;
  const m = obj.clone();
  m.visible = true;
  m.position.set(0, 0, 0);
  m.scale.copy(obj.scale);
  m.updateMatrixWorld(true);
  const box = new THREE.Box3();
  m.traverse((o) => {
    if (o.isMesh && o.visible && !o.material.transparent) box.expandByObject(o);
    else if (o.isSprite || (o.isMesh && o.material.transparent)) o.visible = false; // no glow on her back
  });
  if (box.isEmpty()) return;
  const s = box.getSize(new THREE.Vector3());
  const mid = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(s.x, s.y, s.z);
  m.position.set(-mid.x, -mid.y, -mid.z);
  const holder = new THREE.Group();
  holder.add(m);
  const [sx, sy, sz] = SEATS[load.length];
  game.player.add(holder);
  load.push(holder);
  game.tween(0.45, (q) => {
    holder.position.set(sx, 0.98 + sy + Math.sin(q * Math.PI) * 0.7, sz - 0.5);
    holder.scale.setScalar(Math.max(0.01, k * q));
    holder.rotation.y = (1 - q) * 4;
  });
}

/** whatever is on her back is gone (into the nest, the pot, the fire...) */
export function putDown(game) {
  (game.load || []).forEach((h) => h.removeFromParent());
  game.load = [];
}
