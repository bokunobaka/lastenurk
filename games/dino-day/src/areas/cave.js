// Day 2: the cosy home cave. Hay beds, a fire, glowing crystals, a colour puddle, and the sunny way out.
import * as THREE from 'three';
import { Dino } from '../dinos.js';
import { makeCampfire, makeCrystal, makeGlow, makeRock, makeCaveWall, makeStalagmite, makeHayBed, makePond, makeArch, makeSlab, makeLantern, makeMushroom, bake } from '../scenery.js';
import { rng, place, ground, circleClamp } from './util.js';

const R = 11;
const ROPE = new THREE.CylinderGeometry(0.03, 0.03, 6, 5);
ROPE.userData.shared = true;
const ropeMat = new THREE.MeshBasicMaterial({ color: 0x5a4048 });
ropeMat.userData.shared = true;

function paintingTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.strokeStyle = '#a8492c';
  g.fillStyle = '#a8492c';
  g.lineWidth = 7;
  g.lineCap = 'round';
  // sun
  g.beginPath();
  g.arc(80, 70, 28, 0, 7);
  g.stroke();
  for (let i = 0; i < 10; i++) {
    g.beginPath();
    g.moveTo(80 + Math.cos(i * 0.63) * 38, 70 + Math.sin(i * 0.63) * 38);
    g.lineTo(80 + Math.cos(i * 0.63) * 56, 70 + Math.sin(i * 0.63) * 56);
    g.stroke();
  }
  // a long-neck dino and a little one
  g.beginPath();
  g.ellipse(250, 170, 60, 32, 0, 0, 7);
  g.stroke();
  g.beginPath();
  g.moveTo(300, 150);
  g.quadraticCurveTo(330, 80, 360, 70);
  g.stroke();
  g.beginPath();
  g.arc(368, 68, 9, 0, 7);
  g.stroke();
  g.beginPath();
  g.moveTo(195, 168);
  g.quadraticCurveTo(150, 175, 125, 205);
  g.stroke();
  for (const x of [215, 240, 275, 295]) {
    g.beginPath();
    g.moveTo(x, 195);
    g.lineTo(x, 235);
    g.stroke();
  }
  g.beginPath();
  g.ellipse(430, 205, 28, 18, 0, 0, 7);
  g.stroke();
  g.beginPath();
  g.arc(462, 192, 10, 0, 7);
  g.stroke();
  // hand prints
  for (const [x, y] of [[420, 70], [460, 100], [400, 110]]) {
    g.beginPath();
    g.arc(x, y, 14, 0, 7);
    g.fill();
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(x - 12 + i * 8, y - 18, 4, 0, 7);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// what you see through the way out: sky, sun and a green hill
function outsideTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, '#8fd8ff');
  sky.addColorStop(1, '#fff6cf');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 256);
  const sun = g.createRadialGradient(150, 92, 8, 150, 92, 90);
  sun.addColorStop(0, '#ffffff');
  sun.addColorStop(0.25, '#fff3b0');
  sun.addColorStop(1, 'rgba(255,243,176,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, 256, 256);
  for (const [y, h, k] of [[182, 12, '#b9e89a'], [208, 9, '#8fd670']]) {
    g.fillStyle = k;
    g.beginPath();
    g.moveTo(0, 256);
    for (let x = 0; x <= 256; x += 8) g.lineTo(x, y - Math.sin(x * 0.025 + y) * h);
    g.lineTo(256, 256);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// a soft pool of light: bright by the door, gone at the edges
function beamTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const d = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const v = y / 127, u = Math.abs(x / 63.5 - 1) / (0.5 + 0.5 * v);
    const a = Math.max(0, 1 - u * u) ** 1.5 * (1 - v) ** 1.2 * Math.min(1, v * 8 + 0.3);
    d.data.set([255, 255, 255, a * 255], (y * 128 + x) * 4);
  }
  g.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
}

export function buildCave(game) {
  const g = new THREE.Group();
  const rand = rng(21);
  const colliders = [];
  const block = (x, z, r) => colliders.push({ x, z, r });

  ground(g, 0x6e5a48, 0xcdb48a, R + 0.5);
  const decor = new THREE.Group();

  // cave walls: a ring of big rocks (open at the camera side)
  const wallC = [0x9c7f7c, 0x8b6d70, 0xad8f86];
  for (let i = 0; i < 46; i++) {
    const a = Math.PI - 0.15 + (i / 45) * (Math.PI + 0.3);
    const r = R + 1.2 + rand() * 1.4;
    const h = 5 + rand() * 5;
    const wx = 2.6 + rand() * 1.4;
    rand();
    if (i % 2 || Math.abs(a - Math.PI * 1.5) < 0.24) continue; // every second one is enough; none in the way out
    const rk = makeCaveWall(wallC[(i / 2) % 3], wx, h);
    rk.traverse((o) => (o.castShadow = false));
    place(decor, rk, Math.cos(a) * (r + 0.7), Math.sin(a) * (r + 0.7), { rot: i * 1.3 });
  }
  // the stone ring on the floor edge
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    place(decor, makeRock(0xa58c86, 0.8 + rand() * 0.6, rand), Math.cos(a) * (R + 0.2), Math.sin(a) * (R + 0.2));
  }
  // stalagmites
  for (let i = 0; i < 14; i++) {
    const a = Math.PI + 0.3 + rand() * (Math.PI - 0.6);
    const r = 8 + rand() * 2.2;
    const h = 1 + rand() * 1.6;
    const w = 0.5 + rand() * 0.3;
    rand();
    if (Math.abs(a - Math.PI * 1.5) > 0.3 && Math.abs(a - Math.PI * 1.26) > 0.26) place(decor, makeStalagmite(i % 2 ? 0xb89a94 : 0xa68a90, h, w), Math.cos(a) * r, Math.sin(a) * r);
  }
  // glowing mushrooms in the corners
  [[-9.6, 1.2, 0x7fe3ff, 1.3], [-9.2, 0.2, 0xc9a6ff, 0.9], [9.9, 1.6, 0xff9ac7, 1.2], [9.4, 2.5, 0x7fe3ff, 0.8]].forEach(([x, z, c, k]) => place(decor, makeMushroom(c, k), x, z));

  // the sunny way out (north): a stone gate, and the light it lets in
  place(decor, makeArch(0xb99a92, 1.62), 0, -R - 0.7);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6), new THREE.MeshBasicMaterial({ map: outsideTexture(), fog: false }));
  outside.position.set(0, 2.7, -R - 1.5);
  g.add(outside);
  const light = beamTexture();
  const beamMat = new THREE.MeshBasicMaterial({ map: light, color: 0xffe6a0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 11).rotateX(-Math.PI / 2), beamMat);
  beam.position.set(0, 0.05, -R + 4.6);
  g.add(beam);
  const dg = makeGlow(0xb89a5a, 11);
  dg.position.set(0, 3.2, -R + 0.6);
  g.add(dg);
  const doorPos = new THREE.Vector3(0, 0, -R + 1.6);

  // paintings on smooth standing stones
  const picture = new THREE.MeshBasicMaterial({ map: paintingTexture(), transparent: true, depthWrite: false, fog: false });
  for (const [x, z, rot] of [[-5.9, -6.3, 0.72]]) {
    block(x, z, 1.5);
    const slab = makeSlab();
    place(decor, slab, x, z, { rot });
    const paint = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), picture);
    paint.position.set(0, 1.75, 0.29).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(new THREE.Vector3(x, 0, z));
    paint.rotation.y = rot;
    g.add(paint);
  }

  // a fire in the middle
  const fire = makeCampfire();
  fire.userData.fire.visible = true;
  place(g, fire, 0, 1.5, { scale: 1.2 });
  block(0, 1.5, 1.4);
  const fireGlow = makeGlow(0xffa94d, 9);
  fireGlow.position.set(0, 1.2, 1.5);
  g.add(fireGlow);

  // glowing crystals
  [[-9, -3, 0x6ad7ff], [9.2, -4, 0xc9a6ff], [-7, 6, 0xff9ac7], [8, 5, 0x7be37a], [4, -9.4, 0x6ad7ff], [-3.5, -9.6, 0xffd23f]].forEach(([x, z, c], i) => {
    place(g, makeCrystal(c, 1.4), x, z);
    const gl = makeGlow(c, 4.2);
    gl.position.set(x, 1.0, z);
    g.add(gl);
    block(x, z, 0.8);
  });

  // hay beds: one for each sleeper
  const bedSpots = [[-6.5, 2.2], [6.5, -0.8], [-1.5, -6.5]];
  bedSpots.forEach(([x, z], i) => {
    const bed = makeHayBed(1.8);
    place(decor, bed, x, z, { rot: i * 2 });
  });

  // the sleepy friends
  const sleepers = [['tri', 1.6, 1], ['steg', 1.7, -1], ['pachy', 1.7, 0.4]].map(([sp, h, hd], i) => {
    const c = new Dino(sp, h);
    c.root.position.set(bedSpots[i][0], 0.14, bedSpots[i][1]);
    c.heading = hd;
    c.root.rotation.y = hd;
    c.play('sleep');
    g.add(c.root);
    game.addCritter(c);
    return c;
  });

  // the colour puddle (our mirror)
  const pond = makePond(1.75, 0x9fe6ff);
  place(g, pond, 6, 6.5);
  block(6, 6.5, 1.6);
  g.add(bake(decor));

  // lanterns hang from the dark
  const lamps = [[-5.2, 5.1, -3.5, 0xffb347], [5.4, 4.7, -5, 0xff9ac7], [-8.2, 4.4, 1, 0x8fe3ff], [8.6, 4.8, 0.5, 0xffd75a]].map(([x, y, z, c]) => {
    const l = makeLantern(c);
    l.position.set(x, y, z);
    l.scale.setScalar(1.25);
    l.traverse((o) => (o.castShadow = false));
    const rope = new THREE.Mesh(ROPE, ropeMat);
    rope.position.y = 3;
    l.add(rope);
    g.add(l);
    return l;
  });

  const wardrobePos = new THREE.Vector3(6, 0, 6.5);

  const update = (dt, t) => {
    fireGlow.material.opacity = 0.75 + Math.sin(t * 9) * 0.15;
    beamMat.opacity = 0.5 + Math.sin(t * 1.2) * 0.07;
    lamps.forEach((l, i) => {
      l.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.06;
      l.userData.glow.material.opacity = 0.7 + Math.sin(t * 2.7 + i * 2) * 0.12;
    });
    const fl = fire.userData.fire.userData.flame;
    fl[0].scale.y = 0.6 * 1.5 * (1 + Math.sin(t * 11) * 0.12);
    fl[1].scale.y = 0.4 * 1.5 * (1 + Math.sin(t * 14 + 1) * 0.15);
  };

  return {
    name: 'cave',
    group: g,
    bg: 0x2a1f24,
    fog: { color: 0x2a1f24, near: 22, far: 60 },
    light: { hemi: 0.75, hemiColor: 0xffe2c4, hemiGround: 0x8a6a50, sun: 0.95, sunColor: 0xffd9a8 },
    camScale: 0.9,
    spawn: new THREE.Vector3(0, 0, 8),
    heading: Math.PI,
    clamp: circleClamp(R),
    colliders,
    update,
    sleepers, doorPos, wardrobePos,
  };
}
