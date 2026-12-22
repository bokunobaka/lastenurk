// Day 11: the prehistoric sea floor. Clams with pearls, swimming sea reptiles to befriend, a treasure chest.
import * as THREE from 'three';
import { mat, add, ball, CYL, CONE, SPHERE } from '../models.js';
import { Dino } from '../dinos.js';
import { makeCoral, makeSeaweed, makeShell, makeChest, makeRock, makeAmmonite, makeGlow, makeArch, makeAnemone, makeStarfish, bake } from '../scenery.js';
import { Particles, textures } from '../fx.js';
import { rng, place, ground, circleClamp, scatter } from './util.js';

const R = 15;

export function buildSeaFloor(game) {
  const g = new THREE.Group();
  const rand = rng(121);
  const colliders = [];
  const block = (x, z, r) => colliders.push({ x, z, r });

  ground(g, 0x6fb6c8, 0xe6d6a0, R + 1);

  const decor = new THREE.Group();
  const far = (x, z) => z > 4 || Math.hypot(x, z) < R + 1.5;
  const coralCols = [0xff7aa8, 0xffb347, 0xc9a6ff, 0xff6b6b, 0x7be37a];
  scatter(rand, 36, R + 1, R + 16, (x, z, i) => place(decor, makeCoral(coralCols[i % 5], rand), x, z, { scale: 1.5 + rand() * 1.5, rot: rand() * 6 }), far);
  scatter(rand, 14, R + 1.5, R + 20, (x, z) => place(decor, makeRock(0x5a7f9a, 2 + rand() * 3, rand), x, z), far);
  scatter(rand, 12, 3, R - 1, (x, z, i) => {
    place(decor, makeCoral(coralCols[(i + 2) % 5], rand), x, z, { scale: 1 + rand() * 0.8, rot: rand() * 6 });
    block(x, z, 0.5);
  }, (x, z) => z > 6 || Math.hypot(x, z + 8) < 3.5);
  scatter(rand, 10, 3, R, (x, z) => place(decor, makeAmmonite(), x, z, { y: 0.1, rot: rand() * 6 }), (x, z) => z > 7);
  // the gate of an old sunken city behind the treasure, overgrown with coral
  place(decor, makeArch(0x7fa0b4, 2.1), 0, -18.4);
  for (const [x, z, h] of [[-10.5, -17.5, 5.6], [10.8, -17.2, 3.6], [-14.5, -13.8, 2.6], [14.6, -13.4, 5]]) {
    add(decor, CYL, 0x9fb8c4, [x, h / 2, z], [0.75, h, 0.75]);
    add(decor, CYL, 0xb4cad2, [x, 0.25, z], [1.15, 0.5, 1.15]);
    add(decor, CYL, 0xb4cad2, [x, h, z], [1.1, 0.45, 1.1]);
  }
  [[-6.6, -16.4], [6.7, -16.2], [-5.2, -18], [5.4, -17.8]].forEach(([x, z], i) => place(decor, makeCoral(coralCols[i], rand), x, z, { scale: 2.3, rot: i }));
  const chestWay = (x, z) => z > 7 || Math.hypot(x, z + 9) < 3.6 || [[-8, 3.5], [9, 0.5], [-3.5, -7]].some(([a, b]) => Math.hypot(x - a, z - b) < 2);
  scatter(rand, 11, 5, R + 1, (x, z, i) => place(decor, makeAnemone([0xff8fc7, 0xffa94d, 0x9be37a, 0xb48cff][i % 4], [0xc9a6ff, 0xff7aa8, 0x5fb8c8][i % 3], 1.3 + rand() * 0.7), x, z, { rot: rand() * 6 }), chestWay);
  scatter(rand, 9, 4, R - 1, (x, z, i) => place(decor, makeStarfish([0xff8a5c, 0xff6f94, 0xffc14d][i % 3], 1 + rand() * 0.5), x, z, { rot: rand() * 6 }), chestWay);
  g.add(bake(decor));

  // swaying seaweed
  const weeds = [];
  scatter(rand, 40, 3, R + 6, (x, z) => {
    const w = makeSeaweed(rand, 1.6 + rand() * 1.6);
    place(g, w, x, z, { rot: rand() * 6 });
    weeds.push({ w, ph: rand() * 6 });
  }, (x, z) => z > 6 || Math.hypot(x, z + 8) < 3);

  // the clams
  const shellSpots = [[-8, 3.5], [9, 0.5], [-3.5, -7]];
  const shells = shellSpots.map(([x, z], i) => {
    const s = makeShell([0xffb3d9, 0xb3e0ff, 0xffe0a3][i]);
    s.scale.setScalar(1.8);
    place(g, s, x, z, { rot: rand() * 6 });
    const gl = makeGlow(0xffffff, 3);
    gl.position.set(x, 0.8, z);
    g.add(gl);
    return { group: s, glow: gl, pos: new THREE.Vector3(x, 0, z), opened: false };
  });

  // swimming friends
  const swimmers = [['plesio', 3.0, -11, -2], ['ichthyo', 2.4, 11, 3], ['turtle', 2.3, 2, -10.5]].map(([sp, h, x, z], i) => {
    const c = new Dino(sp, h);
    c.root.position.set(x, 1.6, z);
    c.heading = i;
    g.add(c.root);
    game.addCritter(c);
    return { c, wait: 1 + i, home: new THREE.Vector3(x, 0, z), phase: i * 2, free: true };
  });

  // the treasure chest
  const chest = makeChest();
  place(g, chest, 0, -11.5, { scale: 1.3 });
  block(0, -11.5, 1.6);
  const chestPos = new THREE.Vector3(0, 0, -9.8);
  const chestGlow = makeGlow(0xfff1a8, 7);
  chestGlow.position.set(0, 1.4, -11.5);
  chestGlow.visible = false;
  g.add(chestGlow);

  // bubbles from the little diver (the light beams and the other bubbles come with the mood)
  const bubbles = new Particles(g, textures.bubble, { max: 20, size: 0.3, additive: false });
  let trail = 0;

  const update = (dt, t) => {
    bubbles.update(dt);
    trail -= dt;
    const p = game.player.position;
    if (trail <= 0) {
      trail = 0.5;
      bubbles.emit(p.x, 1.6, p.z, 1, { speed: 0.2, up: 1.2, life: 3, colors: [0xffffff], spread: 0.3 });
    }
    weeds.forEach(({ w, ph }) => w.userData.segs.forEach((s, i) => (s.rotation.z = Math.sin(t * 1.4 + ph + i * 0.5) * 0.14)));
    shells.forEach((s, i) => {
      if (!s.opened) s.glow.material.opacity = 0.5 + Math.sin(t * 3 + i) * 0.2;
    });
    swimmers.forEach((s, i) => {
      s.c.root.position.y = 1.6 + Math.sin(t * 1.3 + s.phase) * 0.3;
      if (!s.free) return;
      const c = s.c;
      if (!c.dest) {
        s.wait -= dt;
        if (s.wait <= 0) {
          s.wait = 2 + Math.random() * 3;
          c.goTo(s.home.x + (Math.random() - 0.5) * 8, s.home.z + (Math.random() - 0.5) * 6, { speed: 1.6 });
        }
      }
    });
  };

  return {
    name: 'seafloor',
    group: g,
    bg: 0x5fc8e8,
    fog: { color: 0x4fb4d8, near: 10, far: 55 },
    light: { hemi: 1.0, hemiColor: 0xcffaff, hemiGround: 0x4a90a8, sun: 1.1, sunColor: 0xe0ffff },
    camScale: 1,
    spawn: new THREE.Vector3(0, 0, 9),
    heading: Math.PI,
    clamp: circleClamp(R),
    colliders,
    update,
    shells, swimmers, chest, chestPos, chestGlow,
  };
}
