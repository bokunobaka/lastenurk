// Day 10: the waterhole. A round lake with sandy shores, palms, floaty toys on the sand and thirsty friends.
import * as THREE from 'three';
import { mat, add, ball, CYL, CONE, BOX, SPHERE } from '../models.js';
import { Dino } from '../dinos.js';
import { makeFern, makePalm, makeConifer, makeRock, makeDuck, makeSwimRing, makeBeachBall, makeGlow, makeReeds, makeLilyPad, makeBoulder, makeCaveWall, bake } from '../scenery.js';
import { rng, place, ground, circleClamp, scatter, boulderRing, tufts, skyLife, makeWater, makeWaterfall, height } from './util.js';

const R = 16;
const POOL = { x: 0, z: -3, r: 6.6 };

export function buildWaterhole(game) {
  const g = new THREE.Group();
  const rand = rng(111);
  const colliders = [];
  const block = (x, z, r) => colliders.push({ x, z, r });

  ground(g, 0x8fdc6a, 0xf0dca0, R + 1);
  tufts(g, rand, 120, R + 3);

  // the lake
  const water = makeWater({ r: POOL.r + 0.25, color: 0x3fc0e6, y: 0.07 });
  water.position.x = POOL.x;
  water.position.z = POOL.z;
  g.add(water);
  // a waterfall tumbles off a mossy cliff at the back and runs into the lake
  const FALL = { z: -18.2, h: 6.2 };
  const brook = makeWater({ path: [[0.2, FALL.z - 0.4], [0.7, -15.5], [-0.5, -12.5], [0, -8.8]], width: 3, color: 0x3fc0e6, flow: [0, -0.7], y: 0.05 });
  g.add(brook);
  const basin = makeWater({ r: 3, color: 0x3fc0e6, y: 0.06 });
  basin.position.z = FALL.z + 0.7;
  g.add(basin);
  const fall = makeWaterfall(3.4, FALL.h);
  fall.position.set(0, 0.05, FALL.z);
  g.add(fall);
  const ripples = [0, 1, 2].map((i) => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
    r.rotation.x = -Math.PI / 2;
    r.position.set(POOL.x + (i - 1) * 2.4, 0.1, POOL.z + (i % 2 ? 1.5 : -1.5));
    g.add(r);
    return r;
  });

  const decor = new THREE.Group();
  for (const [x, z, r, h] of [[-3.6, -19.6, 2.4, 6.6], [3.8, -19.8, 2.5, 7], [0, -21.6, 3.2, 7.4], [-7.2, -20.4, 2.5, 4.6], [7.6, -20.6, 2.6, 4.4], [-10.6, -20.4, 2, 2.8], [11, -20.4, 2, 2.6]]) place(decor, makeCaveWall(0x9aa6a0, r, h), x, z, { rot: x, y: -height(x, z) * 0.7 });
  [[-3.2, -16.6, 0.9], [3.4, -16.8, 1], [-5.6, -17.4, 1.2], [5.8, -17.5, 1.1]].forEach(([x, z, s]) => place(decor, makeBoulder(0x9aa6a0, s), x, z, { rot: z }));
  // rocks around the shore (open where the brook comes in and where one steps in), lily pads on the water
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    if (Math.sin(a) < -0.95) continue;
    place(decor, makeRock(0x9aa3ad, 0.6 + rand() * 0.5, rand), POOL.x + Math.cos(a) * (POOL.r + 0.3), POOL.z + Math.sin(a) * (POOL.r + 0.3));
  }
  for (let i = 0; i < 7; i++) {
    const a = rand() * Math.PI * 2;
    const r = rand() * (POOL.r - 1.5);
    if (i > 4) continue;
    place(decor, makeLilyPad(0.9 + rand() * 0.4), POOL.x + Math.cos(a) * r, POOL.z + Math.sin(a) * r, { rot: a, y: 0.09 });
  }
  [[-2.6, -10.6], [2.7, -11.4], [-6.9, -6.6], [-7.6, -4.4], [7, -6.4], [7.7, -3.6], [2.4, -13.8], [-2.8, -13.6]].forEach(([x, z], i) => {
    for (let k = 0; k < 3; k++) place(decor, makeReeds(0.9 + rand() * 0.5), x + (rand() - 0.5) * 0.9, z + (rand() - 0.5) * 0.9, { rot: i + k });
  });
  const ringed = new THREE.Group();
  boulderRing(ringed, rand, R + 0.5, 0x9aa3ad, 44);
  for (const k of [...ringed.children]) if (Math.abs(k.position.x) > 3.4 || k.position.z > 0) decor.add(k); // open for the brook
  const far = (x, z) => z > 4 || Math.hypot(x, z) < R + 2 || (Math.abs(x) < 12 && z > -25);
  scatter(rand, 14, R + 2.5, R + 16, (x, z) => place(decor, makePalm(rand, 4 + rand() * 2), x, z, { rot: rand() * 6 }), far);
  scatter(rand, 12, R + 3, R + 20, (x, z) => place(decor, makeConifer(rand, 5 + rand() * 4), x, z, { rot: rand() * 6 }), far);
  scatter(rand, 8, 3, R, (x, z) => place(decor, makePalm(rand, 4 + rand() * 1.5), x, z, { rot: rand() * 6 }), (x, z) => Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 3 || z > 4 || Math.abs(x) < 6);
  scatter(rand, 15, 3, R, (x, z) => place(decor, makeFern(rand, 1 + rand() * 0.5), x, z, { rot: rand() * 6 }), (x, z) => Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 2 || z > 8 || Math.abs(x) < 3.5 || z > 2 && Math.abs(x) < 7);
  g.add(bake(decor));
  // a few palms inside need blocking
  [[-11, 2], [11, 1], [-8, -10], [9, -11]].forEach(([x, z]) => {
    place(g, makePalm(rand, 5), x, z, { rot: rand() * 6 });
    block(x, z, 0.5);
  });

  // the floaty toys lying on the sand
  const toySpots = [[-9.5, 5], [10, 4.5], [-10.5, -6], [10.5, -9]];
  const makers = [makeDuck, makeSwimRing, makeBeachBall, () => { const d = makeDuck(); d.traverse((o) => o.isMesh && (o.material = mat(o.material.color.getHex() === 0xffe14d || o.material.color.getHex() === 0xffd21f ? 0xff8fc7 : o.material.color.getHex()))); return d; }];
  const toys = toySpots.map(([x, z], i) => {
    const o = makers[i]();
    o.scale.setScalar(1.3);
    place(g, o, x, z, { rot: rand() * 6 });
    const gl = makeGlow(0xfff1a8, 2.6);
    gl.position.set(x, 0.8, z);
    g.add(gl);
    return { group: o, glow: gl, pos: new THREE.Vector3(x, 0, z), taken: false };
  });

  // thirsty friends
  const friends = [['tri', 1.7, -12.5, -1, 1.2], ['pachy', 1.8, 12.8, -2, -1.2], ['anky', 1.3, 6, -14, 0.2]].map(([sp, h, x, z, hd]) => {
    const c = new Dino(sp, h);
    c.root.position.set(x, 0, z);
    c.heading = hd;
    c.root.rotation.y = hd;
    g.add(c.root);
    game.addCritter(c);
    return c;
  });

  const sky = skyLife(game, g, rand, { flyers: 2 });
  const update = (dt, t) => {
    sky(dt, t);
    ripples.forEach((r, i) => {
      const k = (t * 0.35 + i / 3) % 1;
      r.scale.setScalar(1 + k * 2.4);
      r.material.opacity = 0.45 * (1 - k);
    });
    toys.forEach((o, i) => {
      if (o.taken) return;
      o.glow.material.opacity = 0.7 + Math.sin(t * 4 + i) * 0.2;
      o.group.position.y = Math.sin(t * 2 + i) * 0.06;
    });
  };

  return {
    name: 'waterhole',
    group: g,
    bg: 0xbfe6ff,
    fog: { color: 0xcdeeff, near: 36, far: 110 },
    camScale: 1,
    spawn: new THREE.Vector3(0, 0, 10),
    heading: Math.PI,
    clamp: circleClamp(R),
    colliders,
    update,
    POOL, edgePos: new THREE.Vector3(0, 0, POOL.z + POOL.r + 0.7), toys, friends,
  };
}
