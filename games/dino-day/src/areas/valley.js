// Dino Valley: home base. Stations for the pet nest, egg nests, photo spot, pterodactyl perch, stomp pad,
// fossil book, day map signpost and the colour-and-hat puddle mirror.
import * as THREE from 'three';
import { add, makeButterfly, BOX, CYL } from '../models.js';
import { Dino } from '../dinos.js';
import {
  makeFern, makePalm, makeConifer, makeBigTree, makeBush, makeMushroom, makeVolcano, makeMountains, makeEgg, makeNest, makeFootprint, bake,
  makeCaveHome, makeDen, makePerch, makeLectern, makeSignPost, makeCamera, makePond, makePhotoFrame, makeDanceFloor, makeFlagPole, makeBanner,
  makeLantern, makePinwheel, makeFlowerBush, makeGiantFlower, makeStalagmite, makePartyHat,
} from '../scenery.js';
import { rng, place, ground, circleClamp, scatter, boulderRing, tufts, skyLife, volcanoSmoke, makeWater } from './util.js';

const R = 16.5;

export const EGG_LOOKS = {
  rex: [0xfff1d6, 0x58c26b],
  tri: [0xe6f3ff, 0xf2a65a],
  steg: [0xfff0f8, 0x9a7be0],
  raptor: [0xfff6d6, 0xf0735a],
  anky: [0xf0ffe6, 0x6fbf9a],
  pachy: [0xfff0f4, 0xe880b0],
};

// the picture behind the photo place: 0 = a volcano at sunset, 1 = the jungle, 2 = a starry night
function backdropTexture(kind) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 576;
  const g = c.getContext('2d');
  const wash = (...stops) => {
    const f = g.createLinearGradient(0, 0, 0, 576);
    stops.forEach((x, i) => f.addColorStop(i / (stops.length - 1), x));
    return f;
  };
  const blob = (x, y, rx, ry, color, turn = 0) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx, ry, turn, 0, 7);
    g.fill();
  };
  const hills = (y, h, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, 576);
    for (let x = 0; x <= 768; x += 16) g.lineTo(x, y - Math.sin(x * 0.012 + y) * h - Math.sin(x * 0.027) * h * 0.4);
    g.lineTo(768, 576);
    g.fill();
  };
  g.fillStyle = [wash('#ff8f6b', '#ffc27a', '#fff0c0'), wash('#8fdcff', '#d8f7ff', '#f2ffe0'), wash('#241f5e', '#4a3f9a', '#a06cc8')][kind] || '#8fdcff';
  g.fillRect(0, 0, 768, 576);
  if (kind === 0) {
    blob(620, 150, 62, 62, '#fff3c4');
    hills(430, 24, '#e58a78');
    g.fillStyle = wash('#c9697a', '#a85a78', '#7f4a70');
    g.beginPath();
    g.moveTo(70, 576);
    g.bezierCurveTo(250, 460, 280, 290, 316, 214);
    g.quadraticCurveTo(384, 250, 452, 214);
    g.bezierCurveTo(490, 290, 520, 460, 700, 576);
    g.fill();
    blob(384, 216, 69, 20, '#ff7a2e');
    g.strokeStyle = '#ff8a35';
    g.lineCap = 'round';
    for (const [x, y, w] of [[350, 330, 30], [398, 400, 34], [434, 300, 24]]) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(384 + (x - 384) * 0.6, 222);
      g.quadraticCurveTo(x, y - 60, x, y);
      g.stroke();
    }
    for (let i = 0; i < 16; i++) blob(384 + Math.sin(i * 1.9) * (40 + i * 7), 176 - ((i * 41) % 130), 11 + (i % 3) * 5, 11 + (i % 3) * 5, i % 2 ? '#ffd05a' : '#ff7a3a');
    hills(520, 16, '#7fc86a');
  } else if (kind === 1) {
    blob(600, 120, 60, 60, '#ffe98a');
    hills(400, 30, '#a5e3a0');
    hills(470, 24, '#7fd07c');
    for (const [x, h, k] of [[110, 330, 1], [250, 400, 0.8], [560, 370, 0.9], [690, 310, 1.05]]) {
      g.strokeStyle = '#a8704a';
      g.lineWidth = 26 * k;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x, 576);
      g.quadraticCurveTo(x + 24, 576 - h / 2, x, 576 - h);
      g.stroke();
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        blob(x + Math.cos(a) * 66 * k, 576 - h + Math.sin(a) * 26 * k + 14, 72 * k, 19 * k, i % 2 ? '#4cb85a' : '#66cc66', Math.cos(a) * 0.55 * (Math.sin(a) < -0.5 ? 0.4 : 1));
      }
      blob(x - 12, 590 - h, 13, 13, '#8a5a3c');
      blob(x + 14, 592 - h, 13, 13, '#9b6b43');
    }
    hills(540, 14, '#5fbb5a');
  } else {
    for (let i = 0; i < 70; i++) blob((i * 211) % 768, (i * 97) % 440, 1.5 + (i % 4), 1.5 + (i % 4), i % 5 ? '#fff6d8' : '#ffd6f0');
    blob(590, 140, 70, 70, '#fff3c4');
    blob(568, 122, 13, 13, '#f1dca4');
    blob(612, 160, 18, 18, '#f1dca4');
    hills(460, 26, '#4d4398');
    hills(520, 18, '#383078');
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildValley(game) {
  const g = new THREE.Group();
  const rand = rng(5);
  const colliders = [];
  const block = (x, z, r) => colliders.push({ x, z, r });

  ground(g, 0x8fdc6a, 0xa0e87a, R + 1.5);
  tufts(g, rand, 300, R + 3);

  const decor = new THREE.Group();
  boulderRing(decor, rand, R + 0.6, 0x8e98a3, 48);
  // stepping stones from the gate to the geyser
  for (let i = 0; i < 10; i++) {
    const s = add(decor, CYL, 0xe7d8b4, [Math.sin(i * 1.3) * 0.5, 0.03, 10 - i * 1.3], [0.6, 0.05, 0.45]);
    s.castShadow = false;
    s.receiveShadow = true;
  }
  // trees inside the big building or behind the camera are grown (the dice!) but not planted
  const plant = (tree, x, z) => {
    const rot = rand() * 6;
    if (!(Math.abs(x) < 12 && z < -15 && z > -33 || z > 13)) place(decor, tree, x, z, { rot });
  };
  const far = (x, z) => z > 6 || Math.hypot(x, z) < R + 2;
  scatter(rand, 14, R + 2.5, R + 18, (x, z) => plant(makePalm(rand, 4 + rand() * 2), x, z), far);
  scatter(rand, 14, R + 3, R + 22, (x, z) => plant(makeConifer(rand, 5 + rand() * 4), x, z), far);
  scatter(rand, 8, R + 2, R + 14, (x, z) => plant(makeBigTree(rand, 5 + rand() * 2), x, z), far);
  const nearStation = (x, z) => [[-12, -3], [11.5, -3], [-6.3, -11], [7.5, -12.5], [-9, 6], [9, 6.5], [-4.5, 7], [4, 7.5], [0, -4.5], [0, 10]].some(([a, b]) => Math.hypot(x - a, z - b) < 3.6);
  scatter(rand, 30, 3, R + 1, (x, z) => place(decor, makeFern(rand, 1 + rand() * 0.5), x, z, { rot: rand() * 6 }), nearStation);
  scatter(rand, 10, 4, R, (x, z, i) => place(decor, makeMushroom([0xff6b6b, 0xffb347, 0xc9a6ff][i % 3], 1 + rand() * 0.5), x, z), nearStation);
  scatter(rand, 6, 4, R - 1, (x, z, i) => {
    place(decor, makeBush(i % 2 ? 0x5b6bff : 0xff4d6d, rand), x, z, { rot: rand() * 6, scale: 1.1 });
    block(x, z, 0.8);
  }, (x, z) => nearStation(x, z) || z > 5);
  g.add(bake(decor, { cast: 18.5 }));

  // far away: mountains, the big volcano and sky life
  g.add(makeMountains(rand, 10, 56));
  place(g, makeVolcano(24), -22, -58);
  const smokeUp = volcanoSmoke(g, -22, 27, -58);
  const sky = skyLife(game, g, rand, { flyers: 3 });

  // everything that stands still goes in here and is drawn together
  const still = new THREE.Group();
  const spot = (x, z) => {
    const o = new THREE.Group();
    o.position.set(x, 0, z);
    g.add(o);
    return o;
  };

  // home: Rex's big green cave with flags, lanterns and flowers round the door
  place(still, makeCaveHome(1.5), 0, -24);
  place(still, makeBanner([0xff5fae, 0xffd23f, 0x6ad7ff, 0x7be37a], 11, 9.4), 0, -16.9, { y: 6.6 });
  for (const s of [-1, 1]) {
    place(still, makeFlagPole(s < 0 ? 0xff7aa8 : 0x5ac8f5, 6.8), s * 4.8, -16.9, { rot: s < 0 ? Math.PI : 0 });
    place(still, makeFlowerBush(s < 0 ? 0xffd75a : 0xff9fd0), s * 6.6, -16.8, { scale: 1.3 });
  }
  const lamps = [-1, 1].map((s) => {
    const l = makeLantern(0xffb347);
    l.position.set(s * 2.9, 5.9, -16.7);
    l.scale.setScalar(1.3);
    g.add(l);
    return l;
  });
  // two giant flowers nod where the lawn ends
  const blooms = [[-14.6, 3.6, 0xff7aa8], [14.4, 1.8, 0xffb347]].map(([x, z, c]) => {
    const f = makeGiantFlower(c, 1.1);
    place(g, f, x, z);
    return f.userData.bloom;
  });
  const wheels = [[6.8, 4.4, 0.9], [-7.2, 8.2, 0.8]].map(([x, z, s]) => {
    const w = makePinwheel(s);
    place(g, w, x, z, { rot: x < 0 ? 0.3 : -0.3 });
    return w.userData.wheel;
  });

  const stations = {};

  // ---- geyser pool (centre)
  const pool = makePond(2.1);
  pool.userData.water.removeFromParent();
  place(still, pool, 0, -4.5);
  const water = makeWater({ r: 1.8, color: 0x5fcdf2, y: 0.2 });
  water.position.z = -4.5;
  g.add(water);
  place(still, makeStalagmite(0xb7b2c4, 0.75, 0.42), 0, -4.5);
  block(0, -4.5, 2.4);

  // ---- pterodactyl perch (west)
  {
    place(still, makePerch(), -12.2, -3);
    block(-12.2, -3, 1.9);
    const bird = new Dino('ptero', 3.4);
    bird.root.position.set(-12.2, 3.7, -3);
    bird.root.rotation.y = Math.PI / 2;
    bird.heading = Math.PI / 2;
    g.add(bird.root);
    game.addCritter(bird);
    stations.perch = { pos: new THREE.Vector3(-9.6, 0, -3), group: bird.root, bird };
  }

  // ---- the dance floor (east)
  {
    const d = new THREE.Group();
    d.add(makeDanceFloor());
    [0x6fd06f, 0xffb347, 0xffe66b, 0xff7aa8, 0x6ad7ff, 0xb48cff].forEach((c, i) => {
      const a = (i / 6) * Math.PI * 2;
      const fp = makeFootprint(c, 1.1);
      fp.position.set(Math.cos(a) * 1.95, 0.12, Math.sin(a) * 1.95);
      fp.rotation.y = -a + Math.PI;
      fp.userData.mat.opacity = 0.9;
      d.add(fp);
    });
    place(g, d, 11.5, -3);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      place(still, makeFlagPole([0xff5fae, 0xffd23f, 0x6ad7ff, 0x7be37a][i], 3.2), 11.5 + Math.cos(a) * 3.4, -3 + Math.sin(a) * 3.4);
    }
    stations.dance = { pos: new THREE.Vector3(8.2, 0, -3), group: d };
  }

  // ---- egg nests (north-west)
  const plots = [];
  [-9.5, -6.3, -3.1].forEach((x, i) => {
    const nest = makeNest(1.25);
    place(g, nest, x, -11);
    const holder = new THREE.Group();
    holder.position.set(x, 0.28, -11);
    g.add(holder);
    plots.push({ bed: nest, holder, pos: new THREE.Vector3(x, 0, -9.4), x, z: -11, shown: '' });
    block(x, -11, 1.3);
  });
  const setPlot = (i, state) => {
    const p = plots[i];
    const key = state ? `${state.type}${state.stage}` : '';
    if (p.shown === key) return;
    p.shown = key;
    p.holder.clear();
    p.egg = null;
    p.baby = null;
    if (!state) return;
    const [shell, spot] = EGG_LOOKS[state.type] || EGG_LOOKS.rex;
    if (state.stage < 3) {
      const egg = makeEgg(shell, spot, [0.8, 1.0, 1.25][state.stage]);
      if (state.stage === 2) {
        // a crack across the shell
        for (let k = 0; k < 4; k++) {
          const c = add(egg, BOX, 0x4a3326, [(k % 2 ? 0.05 : -0.05) * 1.3, 0.66 + k * 0.05, 0.3 - k * 0.012], [0.12, 0.025, 0.02]);
          c.rotation.z = k % 2 ? 0.7 : -0.7;
          c.castShadow = false;
        }
      }
      p.holder.add(egg);
      p.egg = egg;
    } else {
      const baby = new Dino(state.type, 1.15, { baby: true });
      baby.root.rotation.y = Math.PI / 2 + i * 0.4;
      baby.heading = baby.root.rotation.y;
      p.holder.add(baby.root);
      p.baby = baby;
    }
  };
  stations.plots = plots;

  // ---- photo spot (north-east)
  const booth = new THREE.Group();
  const panelMat = new THREE.MeshBasicMaterial({ map: backdropTexture(0) });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.5), panelMat);
  panel.position.set(0, 2.6, 0);
  booth.add(panel);
  place(g, booth, 7.5, -12.5);
  place(still, makePhotoFrame(), 7.5, -12.5);
  place(still, makeCamera(), 4.6, -8.2, { rot: 0.5 + Math.PI });
  stations.booth = {
    pos: new THREE.Vector3(7.5, 0, -8.4),
    spot: new THREE.Vector3(4.6, 0, -8.2), // the camera on its tripod: tap it or walk up to it
    exitAt: new THREE.Vector3(7, 0, -6.2), // where the dino steps out (beyond the walk-up radius)
    standAt: new THREE.Vector3(7.5, 0, -10.3),
    camPos: new THREE.Vector3(7.5, 2.6, -4.9),
    camLook: new THREE.Vector3(7.5, 1.6, -10.3),
    group: spot(4.6, -8.2),
    setBackdrop: (i) => {
      panelMat.map = backdropTexture(i);
      panelMat.needsUpdate = true;
    },
  };

  // ---- fossil book on a stone desk (south-west)
  place(still, makeLectern(), -9, 6, { rot: 0.4 });
  block(-9, 6, 0.8);
  stations.book = { pos: new THREE.Vector3(-9, 0, 6), group: spot(-9, 6) };

  // ---- day map signpost (south-east)
  place(still, makeSignPost(), 9, 6.5, { rot: -0.4, scale: 1.2 });
  block(9, 6.5, 0.6);
  stations.map = { pos: new THREE.Vector3(9, 0, 6.5), group: spot(9, 6.5) };

  // ---- pet corner: a snug little cave (south)
  place(still, makeDen(), -4.5, 7, { rot: 0.15 });
  block(-4.5, 7, 1.4);
  stations.kennel = { pos: new THREE.Vector3(-4.5, 0, 7), group: spot(-4.5, 7) };

  // ---- colour-and-hat puddle (south): a hat floats on it, as the sign
  {
    const m = makePond(1.5, 0xa6ecff);
    const hat = makePartyHat('hatPurple', 1.5);
    m.add(hat);
    place(g, m, 4, 7.5);
    block(4, 7.5, 1.4);
    stations.mirror = { pos: new THREE.Vector3(4, 0, 7.5), group: m, water: m.userData.water, hat };
  }
  g.add(bake(still));

  const flies = [0xff9a4d, 0xffd166, 0x9bd1ff, 0xc8a6ff].map((c, i) => {
    const b = makeButterfly(c);
    g.add(b);
    return { mesh: b, a: rand() * 6, r: 5 + rand() * 8, h: 1.3 + rand(), sp: 0.2 + rand() * 0.2, i };
  });

  let geyserClock = 0;
  const update = (dt, t) => {
    sky(dt, t);
    smokeUp(dt);
    for (const b of flies) {
      b.a += dt * b.sp;
      b.mesh.position.set(Math.cos(b.a) * b.r, b.h + Math.sin(t * 2 + b.i) * 0.3, Math.sin(b.a * 1.3) * b.r * 0.8 - 2);
      b.mesh.rotation.y = -b.a * 1.3 + Math.PI / 2;
      const flap = Math.sin(t * 22 + b.i) * 0.9;
      b.mesh.userData.wings[0].rotation.z = flap;
      b.mesh.userData.wings[1].rotation.z = -flap;
    }
    lamps.forEach((l, i) => {
      l.rotation.z = Math.sin(t * 1.4 + i) * 0.07;
      l.userData.glow.material.opacity = 0.75 + Math.sin(t * 3.1 + i * 2) * 0.12;
    });
    blooms.forEach((b, i) => {
      b.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.08;
      b.scale.setScalar(1 + Math.sin(t * 1.7 + i) * 0.035);
    });
    wheels.forEach((w, i) => (w.rotation.z -= dt * (1.6 + Math.sin(t * 0.7 + i) * 0.8)));
    geyserClock -= dt;
    if (geyserClock <= 0) {
      geyserClock = 0.07;
      game.sparkles.emit(0, 1.4, -4.5, 2, { speed: 0.8, up: 4.2, life: 1.1, colors: [0x9be7ff, 0xffffff], gravity: 7, spread: 0.1 });
    }
    stations.mirror.hat.position.y = 0.2 + Math.sin(t * 2) * 0.05;
    stations.mirror.hat.rotation.z = Math.sin(t * 1.6) * 0.12;
    stations.mirror.hat.rotation.y = t;
    for (const p of plots) {
      if (p.egg) {
        const k = p.shown.endsWith('1') ? 0.08 : p.shown.endsWith('2') ? 0.18 : 0.0;
        p.egg.rotation.z = Math.sin(t * 7 + p.x) * k;
      }
      if (p.baby) p.baby.update(dt);
    }
  };

  return {
    name: 'valley',
    group: g,
    bg: 0xbfe6ff,
    fog: { color: 0xcdeeff, near: 34, far: 100 },
    camScale: 1,
    spawn: new THREE.Vector3(0, 0, 10.5),
    heading: Math.PI,
    clamp: circleClamp(R),
    colliders,
    update,
    stations,
    setPlot,
  };
}
