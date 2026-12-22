// Dev-only page (npm run dev -> /gallery.html) for checking the dinosaurs.
//   ?show=species | babies | looks (other colours) | skins | hats | thumbs | kid | heads (things put on rig.head)
//   &mode=dance   a lasting mode;  &shot=roar   a reaction, again and again;  &walk=2.6   walking in place at that speed
//   &only=rex,tri   &far   the game's camera   &turn=1.2   &nobar   &t=3   stands still at that second (for pictures)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadModels } from './assets.js';
import { Dino, SPECIES_LIST, SKINS, makeDinoKid, HAT_ICONS, thumbnail } from './dinos.js';
import { MODES, SHOTS } from './animator.js';
import { PET_KINDS } from './pet.js';

const q = new URLSearchParams(location.search);
const show = q.get('show') || 'species';
await loadModels();

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe6ff);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
scene.add(new THREE.HemisphereLight(0xd7eeff, 0x9fc77a, 0.95));
const sun = new THREE.DirectionalLight(0xfff1d0, 2.7);
sun.position.set(-10, 16, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.03;
sun.shadow.camera.left = sun.shadow.camera.bottom = -18;
sun.shadow.camera.right = sun.shadow.camera.top = 18;
scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x74b85a, roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const mode = q.get('mode');
const shot = q.get('shot');
const walk = Number(q.get('walk') || 0);
const turn = Number(q.get('turn') ?? 0.45);
const actors = []; // { root, update(dt), actor, label }
const wide = { species: 5, babies: 5, looks: 4, skins: 5, hats: 4, kid: 1, heads: 5 }[show] ?? 5;
const only = q.get('only')?.split(',');

function friend(species, height, opts = {}, label = species) {
  const d = new Dino(species, height, opts);
  if (mode) d.play(mode);
  let wait = 0.6;
  add(d.root, label, d.actor, (dt) => {
    if (shot && (wait -= dt) < 0) { wait = 2.6; d.gesture(shot); }
    if (walk) { // walking on the spot: the ground slides back
      d.dest = new THREE.Vector3(d.root.position.x + Math.sin(d.root.rotation.y) * 50, 0, d.root.position.z + Math.cos(d.root.rotation.y) * 50);
      const p = d.root.position.clone();
      d.speed = walk;
      d.update(dt);
      d.root.position.copy(p);
      d.last.x = p.x; d.last.z = p.z;
    } else d.update(dt);
  });
  d.heading = turn;
  return d;
}
function kid(outfit, label) {
  const k = makeDinoKid(outfit);
  let t = 0;
  let wait = 0.6;
  if (mode) k.userData.play(mode);
  if (q.has('cheer')) k.userData.cheering = true;
  add(k, label, k.userData.actor, (dt) => {
    if (shot && (wait -= dt) < 0) { wait = 2.6; k.userData.gesture(shot); }
    k.userData.animate(dt, walk ? Math.min(1, walk / 4.2) : 0, (t += dt));
  });
}
function add(root, label, actor, update) {
  root.rotation.y = turn;
  scene.add(root);
  const tag = Object.assign(document.createElement('div'), { className: 'tag', textContent: label });
  document.body.append(tag);
  actors.push({ root, label, actor, update, tag });
}

const LOOKS = [['tri', { main: 0xff8a3d, accent: 0xe84545 }], ['tri', { main: 0xf2a65a }], ['bronto', { main: 0x8f86e8, belly: 0xe6e2ff, accent: 0xffd23f }], ['ptero', { main: 0xff9a4d, accent: 0xffd23f }], ['ptero', { main: 0x6ad7ff, accent: 0xff7aa8 }], ['raptor', { main: 0x6fbf9a, belly: 0xeaf7e6, accent: 0xf2c84b }], ['raptor', { main: 0x5aa9f5, belly: 0xdbefff, accent: 0xff7aa8 }], ['steg', { main: 0x4fc3a1 }]];
const HAT = Number(q.get('hat') ?? 11);
const wanted = (s) => !only || only.includes(String(s));
if (show === 'species' || show === 'babies' || show === 'heads') {
  for (const s of SPECIES_LIST.filter(wanted)) {
    const d = friend(s, show === 'babies' ? 1.3 : 2, { baby: show === 'babies' });
    if (show === 'heads') { // what areas/party.js and circus.js do
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 24), new THREE.MeshStandardMaterial({ color: 0xff5fae }));
      hat.position.set(0, (d.rig.head.position.y * -1) + 0.28, 0);
      d.rig.head.add(hat);
    }
  }
} else if (show === 'looks') LOOKS.forEach(([s, o], i) => friend(s, 2, o, `${s} ${i}`));
else if (show === 'skins') SKINS.forEach((s, i) => wanted(i) && kid({ skin: i, hat: HAT }, `${i} ${s.pattern}`));
else if (show === 'hats') HAT_ICONS.forEach((h, i) => wanted(i) && kid({ skin: Number(q.get('skin') ?? i % 5), hat: i }, `${i} ${h}`));
else if (show === 'kid') kid({ skin: Number(q.get('skin') || 0), hat: HAT }, 'kid');
else if (show === 'thumbs') {
  for (const k of PET_KINDS) document.getElementById('pics').append(Object.assign(new Image(), { src: thumbnail(renderer, k.id, { baby: true }) }));
}
const stepX = show === 'species' || show === 'heads' || show === 'looks' ? 3.7 : 2.3;
const stepZ = show === 'species' || show === 'heads' || show === 'looks' ? 3.6 : 2.6;
const rows = Math.ceil(actors.length / wide);
actors.forEach((a, i) => {
  const row = Math.floor(i / wide);
  const inRow = Math.min(wide, actors.length - row * wide);
  a.root.position.set((i % wide - (inRow - 1) / 2) * stepX, 0, (row - (rows - 1) / 2) * stepZ);
});

// the camera of the game (42 degrees, high up) or a closer one
const far = q.has('far');
const cam = new THREE.PerspectiveCamera(far ? 42 : 26, 1, 0.1, 200);
const half = Math.max(1.4, ((Math.min(wide, actors.length) - 1) * stepX) / 2 + stepX * 0.55);
const deep = Math.max(1.3, ((rows - 1) * stepZ) / 2 + 1.5);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  if (far) { cam.position.set(0, 8.5, 12); cam.lookAt(0, 0.8, 0); return; }
  const k = Math.tan((cam.fov * Math.PI) / 360);
  const dist = Math.max(half / (k * cam.aspect), (deep * 0.8) / k) * Number(q.get('zoom') || 1);
  const tilt = Number(q.get('tilt') ?? 0.36);
  cam.position.set(0, 0.9 + Math.sin(tilt) * dist, Math.cos(tilt) * dist);
  cam.lookAt(0, 0.85, 0);
}
resize();
addEventListener('resize', resize);

if (!q.has('nobar')) {
  const bar = document.getElementById('bar');
  const link = (text, set) => {
    const n = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(set)) v === null ? n.delete(k) : n.set(k, v);
    bar.append(Object.assign(document.createElement('a'), { textContent: text, href: `?${n}`, className: Object.entries(set).every(([k, v]) => q.get(k) === v) ? 'on' : '' }));
  };
  for (const s of ['species', 'babies', 'looks', 'heads', 'skins', 'hats', 'kid', 'thumbs']) link(s, { show: s, only: null });
  link('walk', { walk: '2', mode: null, shot: null });
  link('run', { walk: '4.2', mode: null, shot: null });
  for (const m of Object.keys(MODES)) link(m, { mode: m, shot: null, walk: null });
  for (const s of [...Object.keys(SHOTS)]) link(`! ${s}`, { shot: s, mode: null, walk: null });
}

const v = new THREE.Vector3();
function frame(dt) {
  actors.forEach((a) => a.update(dt));
  renderer.render(scene, cam);
  for (const a of actors) {
    v.setFromMatrixPosition(a.root.matrixWorld).project(cam);
    a.tag.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
    a.tag.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight + 8}px`;
  }
}
const clock = new THREE.Timer();
if (q.has('t')) { for (let i = 0; i < Number(q.get('t')) * 60; i++) actors.forEach((a) => a.update(1 / 60)); frame(0); } else renderer.setAnimationLoop(() => { clock.update(); frame(Math.min(0.05, clock.getDelta())); });
/** for tools: moves time on by hand */
window.__gallery = { actors, renderer, scene, cam, stop: () => renderer.setAnimationLoop(null), step(secs, dt = 1 / 60) { for (let i = 0; i < secs / dt - 0.001; i++) actors.forEach((a) => a.update(dt)); frame(0); } };
/** all play a mode or a reaction (from standing still) */
__gallery.act = (name) => actors.forEach((a) => { a.actor.shots = []; a.actor.play('idle'); a.actor.fresh = true; (a.root.userData.play ?? ((n) => a.actor.play(n)))(name); });
window.__ready = true;
