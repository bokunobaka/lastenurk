// Day 13: an open-air stage with curtains and spotlights. Instruments to find, drum pads to stomp, an audience.
import * as THREE from 'three';
import { Dino } from '../dinos.js';
import { makeFern, makePalm, makeConifer, makeDrum, makeHorn, makeMaraca, makeGlow, makeTheatre, makeCurtain, makeSpeaker, makeFlagPole, makeFlowerBush, makeLantern, bake } from '../scenery.js';
import { rng, place, ground, circleClamp, scatter, boulderRing, tufts, skyLife } from './util.js';

const R = 15;

export function buildStage(game) {
  const g = new THREE.Group();
  const rand = rng(141);
  const colliders = [];
  const block = (x, z, r) => colliders.push({ x, z, r });

  ground(g, 0x8fdc6a, 0xc9b88a, R + 1);
  tufts(g, rand, 160, R + 3);

  const decor = new THREE.Group();
  boulderRing(decor, rand, R + 0.5, 0x9aa3ad, 44);
  const far = (x, z) => z > 4 || Math.hypot(x, z) < R + 2;
  scatter(rand, 12, R + 2.5, R + 16, (x, z) => place(decor, makePalm(rand, 4 + rand() * 2), x, z, { rot: rand() * 6 }), far);
  scatter(rand, 12, R + 3, R + 20, (x, z) => place(decor, makeConifer(rand, 5 + rand() * 4), x, z, { rot: rand() * 6 }), far);
  scatter(rand, 16, 3, R, (x, z) => place(decor, makeFern(rand, 1 + rand() * 0.5), x, z, { rot: rand() * 6 }), (x, z) => z > 7 || Math.abs(x) < 6.5 && z < -3);

  // the stage (north)
  const stagePos = new THREE.Vector3(0, 0, -7.5);
  place(decor, makeTheatre(), stagePos.x, stagePos.z);
  for (const sx of [-1, 1]) {
    place(decor, makeSpeaker(), sx * 6.5, stagePos.z + 1.2, { rot: -sx * 0.25 });
    block(sx * 6.5, stagePos.z + 1.2, 0.8);
    place(decor, makeFlagPole(sx < 0 ? 0xffd23f : 0x6ad7ff, 5.4), sx * 8.4, stagePos.z - 0.6, { rot: sx < 0 ? Math.PI : 0 });
    place(decor, makeFlowerBush(sx < 0 ? 0xff9fd0 : 0xffd75a), sx * 8.2, stagePos.z + 0.6, { scale: 0.9 });
  }
  g.add(bake(decor));
  block(stagePos.x, stagePos.z - 1, 4.0);
  // two draped curtains; the day slides them apart (position.x), and they gather in folds beside the columns
  const drape = (x) => {
    const c = new THREE.Group();
    const cloth = makeCurtain();
    c.add(cloth);
    c.position.set(x, 3.42, stagePos.z + 0.3);
    g.add(c);
    return Object.assign(c, { userData: { cloth } });
  };
  const curtL = drape(-2.2);
  const curtR = drape(2.2);
  const lamps = [-1, 1].map((s) => {
    const l = makeLantern(s < 0 ? 0xff8fc7 : 0x8fe3ff);
    l.position.set(s * 6.5, 4.5, stagePos.z + 0.9);
    g.add(l);
    return l;
  });
  // a warm spotlight on the stage
  const stageGlow = makeGlow(0xfff1a8, 11);
  stageGlow.position.set(0, 2.4, stagePos.z + 0.8);
  stageGlow.visible = false;
  g.add(stageGlow);
  const beams = [-3, 0, 3].map((x, i) => {
    // hangs from its tip behind the frill, and fades out towards the floor
    const cone = new THREE.ConeGeometry(1.5, 5.4, 20, 6, true).translate(0, -2.7, 0);
    const y = cone.attributes.position;
    cone.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: y.count * 3 }, (_, k) => (1 + y.getY((k / 3) | 0) / 5.4) ** 1.3), 3));
    const b = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: [0xff8fc7, 0xfff1a8, 0x9be7ff][i], vertexColors: true, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    b.position.set(x, 6.1, stagePos.z - 0.1);
    g.add(b);
    return b;
  });

  // instruments to find
  const spots = [[-9.5, 4], [10, 2], [-4, -2]];
  const makers = [makeDrum, makeHorn, makeMaraca];
  const kinds = ['drum', 'horn', 'shaker'];
  const finds = spots.map(([x, z], i) => {
    const o = makers[i]();
    o.scale.setScalar(1.6);
    place(g, o, x, z, { rot: rand() * 6 });
    const gl = makeGlow(0xfff1a8, 2.8);
    gl.position.set(x, 0.9, z);
    g.add(gl);
    return { group: o, glow: gl, kind: kinds[i], pos: new THREE.Vector3(x, 0, z), taken: false };
  });

  // glowing drum pads on the ground in front of the stage
  const marks = [[-4, 0.5, 0xff7aa8], [0, 2.2, 0xffe066], [4, 0.5, 0x6ad7ff]].map(([x, z, c]) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1.2, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.07, z);
    m.visible = false;
    g.add(m);
    return m;
  });

  // the audience
  const friends = [['para', 2.5, -10.8, -1.5, 1.0], ['tri', 1.7, 10.8, -0.5, -1.0], ['anky', 1.3, 8.4, 5.5, -2.2], ['pachy', 1.8, -8.6, 5.8, 2.2]].map(([sp, h, x, z, hd]) => {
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
    for (const c of [curtL, curtR]) {
      const side = Math.sign(c.position.x);
      const k = Math.min(1, Math.max(0, (Math.abs(c.position.x) - 2.2) / 4.2));
      c.userData.cloth.scale.x = 1 - 0.76 * k;
      c.userData.cloth.position.x = -side * 2.25 * k;
      c.userData.cloth.rotation.x = Math.sin(t * 1.2 + side) * 0.012;
    }
    lamps.forEach((l, i) => (l.rotation.z = Math.sin(t * 1.3 + i) * 0.09));
    finds.forEach((f, i) => {
      if (f.taken) return;
      f.glow.material.opacity = 0.7 + Math.sin(t * 4 + i) * 0.2;
      f.group.position.y = Math.sin(t * 2 + i) * 0.08;
    });
    marks.forEach((m, i) => {
      if (m.visible && m.material.opacity < 1) m.material.opacity = 0.45 + Math.sin(t * 4 + i) * 0.2;
    });
    if (stageGlow.visible) {
      stageGlow.material.opacity = 0.7 + Math.sin(t * 5) * 0.1;
      beams.forEach((b, i) => (b.material.opacity = 0.4 + Math.sin(t * 3 + i * 2) * 0.12));
      beams.forEach((b, i) => (b.rotation.z = Math.sin(t * 1.5 + i) * 0.25));
    }
  };

  return {
    name: 'stage',
    group: g,
    bg: 0xbfe6ff,
    fog: { color: 0xcdeeff, near: 36, far: 110 },
    camScale: 1,
    spawn: new THREE.Vector3(0, 0, 9),
    heading: Math.PI,
    clamp: circleClamp(R),
    colliders,
    update,
    stagePos, stageSpot: new THREE.Vector3(0, 0.85, stagePos.z + 0.2), curtL, curtR, stageGlow, beams, finds, marks, friends,
  };
}
