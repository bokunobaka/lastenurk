// Day 5 and the stomp mini-game: the volcano party ground. Torches to light, footprints to stomp, an eruption to finish.
import * as THREE from 'three';
import { mat, add, ball, CYL, CONE, SPHERE } from '../models.js';
import { makeRock, makeStalagmite, makeVolcano, makeTorch, makeGlow, makeFootprint, makeCrystal, makeBanner, bake } from '../scenery.js';
import { Particles, textures } from '../fx.js';
import { rng, place, ground, circleClamp, scatter, boulderRing, stars, height, makeLava, regrow, volcanoSmoke } from './util.js';

const R = 15;
export const TILE_COLORS = [0x6fd06f, 0xffb347, 0xffe66b, 0xff7aa8, 0x6ad7ff, 0xb48cff];

export function makeStompTile(color) {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.06;
  // a white footprint lying on the disc (the print is built flat in x/z; the disc is turned flat, so stand it up in the disc's frame)
  const fp = makeFootprint(0xffffff, 1.3);
  fp.rotation.x = Math.PI / 2;
  fp.position.set(0, 0, 0.02);
  fp.userData.mat.opacity = 0.9;
  disc.add(fp);
  return disc;
}

export function buildVolcano(game) {
  const g = new THREE.Group();
  const rand = rng(61);
  const colliders = [];
  const block = (x, z, r) => colliders.push({ x, z, r });

  ground(g, 0x5a4642, 0x7d6a68, R + 1);
  stars(g, 120);

  // rivers of lava come down from the volcano on both sides and end in pools beside the party ground
  const rivers = [
    { path: [[-3, -31], [-9, -26], [-13, -22.5], [-18, -19], [-20.5, -13], [-23, -8], [-22, -2]], width: 2.6 },
    { path: [[3, -31], [8, -27], [14, -23], [17, -18.5], [21.5, -14], [22, -8], [24.5, -3]], width: 2.6 },
    { path: [[-20.5, -13], [-27, -13], [-34, -17]], width: 1.7 },
    { path: [[21.5, -14], [29, -15], [36, -20]], width: 1.7 },
  ];
  for (const r of rivers) g.add(makeLava({ ...r, drape: true, y: 0.16 }));
  const pools = [[-21.5, -0.5, 3.4], [23.5, -1.5, 3.4], [0, -24, 3]];
  for (const [x, z, r] of pools) {
    const p = makeLava({ r, y: height(x, z) + 0.34 });
    p.position.x = x;
    p.position.z = z;
    g.add(p);
    const gl = makeGlow(0xff7a2e, r * 5);
    gl.position.set(x, height(x, z) + 1, z);
    g.add(gl);
  }

  const decor = new THREE.Group();
  boulderRing(decor, rand, R + 0.5, 0x5a4a46, 44);
  scatter(rand, 20, 4, R, (x, z) => place(decor, makeRock(0x5a4a46 + (rand() * 3 | 0) * 0x080808, 0.6 + rand() * 0.8, rand), x, z, { rot: rand() * 6 }), (x, z) => Math.hypot(x, z + 1) < 6.2 || z > 8);
  // stones along the rivers and round the pools, black spires behind
  const hot = (x, z) => pools.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.6) || rivers.some(({ path }) => path.some(([a, b]) => Math.hypot(x - a, z - b) < 3));
  for (const { path, width } of rivers) path.forEach(([x, z], i) => {
    for (const s of [-1, 1]) place(decor, makeRock(0x54404a, 0.7 + rand() * 0.6, rand), x + s * (width * 0.5 + 0.9), z + (i % 2) * 1.1 * s);
  });
  for (const [x, z, r] of pools) for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    place(decor, makeRock(0x54404a, 0.75 + rand() * 0.5, rand), x + Math.cos(a) * (r + 0.35), z + Math.sin(a) * (r + 0.35));
  }
  const far = (x, z) => z > 4 || Math.hypot(x, z) < R + 2.5 || hot(x, z) || (Math.abs(x) < 7 && z < 0);
  scatter(rand, 16, R + 3, R + 18, (x, z) => place(decor, makeStalagmite(0x5a424e, 3 + rand() * 4.5, 0.9 + rand() * 0.8), x, z, { rot: rand() * 6 }), far);
  scatter(rand, 8, R + 3, R + 18, (x, z) => place(decor, makeRock(0x4a3640, 2 + rand() * 2, rand), x, z, { rot: rand() * 6 }), far);
  g.add(bake(decor));

  // the big volcano (the star of the party)
  const volcano = regrow(makeVolcano(22), 0x4a323c); // a foot of ash and rock
  volcano.children[0].scale.x *= 1.15;
  place(g, volcano, 0, -58, { y: -4 });
  const eruptTop = new THREE.Vector3(0, volcano.position.y + 22.5, -58);
  const smokeUp = volcanoSmoke(g, 0, 22 - 4 - 3, -58);

  // glowing crystals and a banner
  [[-13, -5, 0xff7a1f], [13, -6, 0xffb02e], [-8, -12, 0xc9a6ff], [8, -12, 0x6ad7ff]].forEach(([x, z, c]) => {
    place(g, makeCrystal(c, 1.5), x, z);
    const gl = makeGlow(c, 5);
    gl.position.set(x, 1.2, z);
    g.add(gl);
    block(x, z, 0.8);
  });
  const banner = makeBanner([0xff7a1f, 0xffd23f, 0x6ad7ff, 0xff5fae], 10, 14);
  place(g, banner, 0, -13, { y: 4.2 });

  // torches (lit during the day's first step)
  const torchSpots = [[-6.5, -8], [6.5, -8], [0, -11.5]];
  const torches = torchSpots.map(([x, z]) => {
    const tc = makeTorch();
    place(g, tc, x, z);
    block(x, z, 0.4);
    return { group: tc, fire: tc.userData.fire, lit: false, pos: new THREE.Vector3(x, 0, z) };
  });

  // stomp tiles in a ring (shown when needed)
  const tiles = TILE_COLORS.map((c, i) => {
    const tile = makeStompTile(c);
    const ang = (i / 6) * Math.PI * 2 - Math.PI / 2;
    tile.position.set(Math.cos(ang) * 4.6, 0.06, -1 + Math.sin(ang) * 3.6);
    tile.visible = false;
    g.add(tile);
    return tile;
  });

  // embers rising from the dark
  const embers = new Particles(g, textures.glow, { max: 160, size: 0.6 });
  let acc = 0;
  const update = (dt, t) => {
    smokeUp(dt);
    embers.update(dt);
    acc += dt * 14;
    while (acc >= 1) {
      acc -= 1;
      embers.emit((Math.random() - 0.5) * 50, 0.2, -4 - Math.random() * 40, 1, { speed: 0.3, up: 1.4 + Math.random(), life: 5, colors: [0xff9a2e, 0xffd23f, 0xff5a1f], spread: 0.2 });
    }
    torches.forEach((tc, i) => {
      if (!tc.lit) return;
      const fl = tc.fire.userData.flame;
      fl[0].scale.y = 0.6 * (1 + Math.sin(t * 11 + i) * 0.14);
      fl[1].scale.y = 0.4 * (1 + Math.sin(t * 14 + i) * 0.16);
    });
  };

  return {
    name: 'volcano',
    group: g,
    bg: 0x2a1a30,
    fog: { color: 0x3a2236, near: 36, far: 100 },
    light: { hemi: 1.05, hemiColor: 0xffd2b0, hemiGround: 0x7a5a58, sun: 1.1, sunColor: 0xffd8b8 },
    camScale: 1,
    spawn: new THREE.Vector3(0, 0, 9),
    heading: Math.PI,
    clamp: circleClamp(R),
    colliders,
    update,
    torches, tiles, volcano, eruptTop, center: new THREE.Vector3(0, 0, -1),
  };
}
