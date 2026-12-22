// The animator of the zoo's animals (blender/zoo.py). Like Princess: every joint starts unrotated, pages say WHAT an animal does with
// amounts 0..1 (`set({ walk: 1 })`, they ease in); breathing, blinking, flicking ears and a swinging tail come by themselves.
import * as THREE from "three";
import { rig, MATERIALS } from "./models.js";
import { clamp, lerp, smooth } from "./princess.js";
import { sound } from "./sound.js";

const { sin, cos, abs, max, min, PI } = Math;
const v = new THREE.Vector3(), w = new THREE.Vector3();
// where the eyes are above the ground (to look at things), what the walk is like: how fast, how far the legs swing
const EYE = { zooGiraffe: 3.3, zooElephant: 1.7, zooLion: 1.1, zooMonkey: 1.0, zooMonkeyBaby: 1.0, zooPenguin: 0.9, zooChick: 0.9, zooZebra: 1.7, zooPony: 1.7, zooGoat: 0.85, zooGoatBrown: 0.85, zooRabbit: 0.4, zooRabbitWhite: 0.4, zooRabbitBrown: 0.4, zooTortoise: 0.48, zooSparrow: 0.19 };
const WALK = { zooGiraffe: [3.4, 0.34], zooElephant: [3.2, 0.32], zooZebra: [5.6, 0.45], zooPony: [5.6, 0.45], zooGoat: [8.5, 0.5], zooTortoise: [3.2, 0.4], zooPenguin: [9, 0.35], zooMonkey: [8, 0.6] };

export class Animal {
  constructor(p, name, { x = 0, y = 0, z = 0, turn = 0, size = 1, seed = name.length * 1.3 + name.charCodeAt(4) * 0.7 + x, onTap = null } = {}) {
    this.name = name;
    this.p = p;
    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    this.group.rotation.y = turn;
    this.group.scale.setScalar(size);
    this.body = rig(name);
    this.group.add(this.body);
    this.b = {}; this.rest = {};
    this.body.traverse((o) => {
      if (o.isBone) { this.b[o.name] = o; this.rest[o.name] = o.position.clone(); }
      if (o.isMesh) o.castShadow = [MATERIALS.skin, MATERIALS.satin, MATERIALS.velvet].includes(o.material);
    });
    const list = (re) => Object.keys(this.b).filter((n) => re.test(n)).sort();
    this.tails = list(/^tail\d/); this.necks = list(/^neck\d/); this.trunks = list(/^trunk\d/); this.four = !!this.b.legFL;
    this.seed = seed;
    this.walkStyle = WALK[name] ?? WALK[name.replace(/Baby|Brown|White/, "")] ?? (/Chick/.test(name) ? WALK.zooPenguin : [6, 0.45]);
    this.nextBlink = 0.6 + (seed % 3);
    this.want = { sleep: 0, walk: 0, open: 0, laugh: 0, talk: 0, chew: 0, yawn: 0, down: 0, wag: 0.5, drink: 0, spray: 0, trunkUp: 0, wow: 0, dance: 0, belly: 0, flap: 0, hang: 0, sit: 0, cheer: 0 };
    this.now = { ...this.want };
    this.look = null; this.turnHead = [0, 0]; this.hopT = -9; this.hopH = 0.3; this.pace = 1; this.extra = null;
    p.dinos.push(this); p.add(this.group);
    p.tap(this.group, () => { if (onTap) return onTap(this); this.hop(0.16); this.set({ laugh: 1 }); p.at(p.t + 1.2, () => this.set({ laugh: 0 })); sound.chime(); p.hearts(this.headPos()); });
  }
  get at() { return this.group.position; }
  set(o) { Object.assign(this.want, o); return this; }
  snap(o = {}) { this.set(o); Object.assign(this.now, this.want); return this; }
  hop(h = 0.3) { if (this.t - this.hopT > 0.6) { this.hopT = this.t; this.hopH = h; } return this; }
  headPos(out = new THREE.Vector3()) { return this.b.head.getWorldPosition(out).add(w.set(0, 0.2 * this.group.scale.x, 0)); }
  /** a place on a bone, in the world; x y z from the bone's joint */
  spot(bone, x = 0, y = 0, z = 0, out = new THREE.Vector3()) { return this.b[bone].localToWorld(out.set(x, y, z)); }

  update(t, dt) {
    this.t = t;
    const { b, rest, now, want, body, group } = this, ease = 1 - Math.exp(-dt * 6);
    for (const k in want) now[k] += (want[k] - now[k]) * ease;
    for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(rest[n]); b[n].scale.set(1, 1, 1); }
    const R = (n, x = 0, y = 0, z = 0) => { const o = b[n]; if (o) { o.rotation.x += x; o.rotation.y += y; o.rotation.z += z; } };
    const s = this.seed, tt = t + s, awake = 1 - now.sleep, breath = sin(tt * (now.sleep > 0.5 ? 1.4 : 2.1));
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
    let sq = 1 + breath * (now.sleep > 0.5 ? 0.012 : 0.007);

    // ---- walking
    const [speed, far] = this.walkStyle, ph = tt * speed * this.pace, wk = now.walk;
    if (wk > 0.01) {
      if (this.four) {
        for (const [n, o] of [["FL", 0], ["BR", 0.35], ["FR", PI], ["BL", PI + 0.35]]) {
          R(`leg${n}`, sin(ph + o) * far * wk);
          R(`shin${n}`, max(0, -cos(ph + o)) * far * 1.3 * wk);
        }
        body.position.y += abs(cos(ph)) * 0.02 * wk; body.rotation.z += sin(ph) * 0.02 * wk;
        this.necks.forEach((n) => R(n, sin(ph * 2) * 0.025 * wk));
      } else {
        R("legL", sin(ph) * far * wk); R("legR", -sin(ph) * far * wk);
        if (b.shinL) { R("shinL", max(0, -cos(ph)) * 0.6 * wk); R("shinR", max(0, cos(ph)) * 0.6 * wk); }
        body.rotation.z += sin(ph) * (b.shinL ? 0.05 : 0.15) * wk; body.position.y += abs(cos(ph)) * 0.02 * wk; // penguins rock from side to side
      }
    }
    const beat = t * PI * 2 * 0.95, d = now.dance;
    if (d > 0.01) { body.position.y += abs(sin(beat)) * 0.06 * d; body.rotation.z += sin(beat) * 0.06 * d; body.rotation.y += sin(beat / 2) * 0.25 * d; R("head", 0, 0, -sin(beat) * 0.12 * d); }

    // ---- the head: looks at something, or about
    let yaw = sin(tt * 0.6) * 0.16 + sin(tt * 0.23) * 0.1, pitch = sin(tt * 0.8) * 0.04;
    if (this.look) {
      if (this.look.isVector3) v.copy(this.look); else this.look.getWorldPosition(v);
      group.updateWorldMatrix(true, false);
      group.worldToLocal(v).y -= EYE[this.name] ?? 1;
      yaw = clamp(Math.atan2(v.x, max(0.05, v.z)), -0.95, 0.95); pitch = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.5, 0.6);
    }
    const he = 1 - Math.exp(-dt * 4);
    this.turnHead[0] += (yaw - this.turnHead[0]) * he; this.turnHead[1] += (pitch - this.turnHead[1]) * he;
    const [hy, hp] = this.turnHead, N = this.necks.length;
    this.necks.forEach((n, i) => R(n, (sin(tt * 0.9 - i * 0.4) * 0.018 + (hp * 0.25) / N + now.down * (this.name === "zooGiraffe" ? 0.62 : 0.55) * (i ? 0.8 : 1)) * awake + now.sleep * 0.1, ((hy * 0.4) / N) * awake));
    R("head", (hp * (N ? 0.5 : 0.8) + now.down * (N ? -0.2 : 0.5) + breath * 0.01 - now.yawn * 0.3 - now.laugh * 0.06 + 0.09 * sin(t * 5) * now.chew * 0.3) * awake + now.sleep * 0.22, hy * (N ? 0.45 : 0.75) * awake, (sin(tt * 0.7) * 0.03 + sin(t * 5 + s) * 0.05 * now.laugh) * awake);

    // ---- the mouth: a smile, or open (it hangs from the same place)
    const talk = now.talk * (0.35 + 0.65 * abs(sin(t * 6 + s)));
    let open = max(now.open, now.laugh * (0.75 + 0.12 * sin(t * 10)), talk, now.yawn, now.cheer * 0.8) * awake;
    const chew = now.chew * (0.5 + 0.5 * sin(t * 8.5)) * awake;
    open = max(open, chew * 0.35);
    if (b.mOpen) {
      const o = open > 0.1;
      b.mOpen.scale.set(o ? (0.72 + 0.28 * open) * (chew > 0.05 ? 0.7 : 1) : 0.001, o ? open : 0.001, o ? 0.6 + 0.4 * open : 0.001);
      b.smile.scale.set(1 - 0.25 * chew, 1, 1);
      if (o) b.mOpen.position.z += (this.name === "zooLion" ? 0.05 : 0.012) * (1 - open) + (this.name === "zooLion" ? 0.012 : 0); // half open it would sink into the round chin
    } else if (b.jaw) R("jaw", 0.42 * open + 0.2 * chew);
    if (now.chew > 0.05 && this.four) R("head", 0, 0, sin(t * 4.25) * 0.035 * now.chew);

    // ---- blinking: the eye squeezes flat, then the line of the shut eye shows
    if (t > this.nextBlink + 0.2) this.nextBlink = t + 1.8 + ((s * 7.3 + t * 3.1) % 3.4);
    const blink = t > this.nextBlink ? sin(clamp((t - this.nextBlink) / 0.2) * PI) : 0, lid = clamp(max(blink, now.sleep, now.yawn * 0.95, now.laugh * 0.12) - 0.05 * now.wow), shut = lid > 0.72;
    for (const n of ["L", "R"]) {
      b[`eye${n}`]?.scale.set(shut ? 0.001 : 1 + 0.08 * lid, shut ? 0.001 : 1 - 0.9 * lid + 0.1 * now.wow, shut ? 0.001 : 1);
      b[`shut${n}`]?.scale.setScalar(shut ? 1 : 0.001);
      if (b[`brow${n}`]) b[`brow${n}`].position.y += (0.012 * now.wow + 0.012 * now.yawn + 0.006 * now.laugh - 0.008 * lid) * (this.name === "zooElephant" ? 2.4 : 1.4);
    }

    // ---- ears and tails
    const flick = max(0, sin(tt * 1.1)) ** 14, flick2 = max(0, sin(tt * 1.3 + 2)) ** 14;
    for (const [n, k, f] of [["L", 1, flick], ["R", -1, flick2]]) {
      if (this.name === "zooElephant") R(`ear${n}`, 0, k * (0.12 + 0.16 * sin(tt * 1.5) + 0.35 * now.flap * sin(t * 7)), 0);
      else if (/Rabbit/.test(this.name)) { R(`ear${n}`, -0.06 + 0.1 * sin(tt * 0.9 + k) + 0.35 * now.down - 0.4 * now.sleep, 0, -k * (0.05 + 0.5 * f)); R(`tip${n}`, -0.12 - 0.5 * f - 0.3 * now.sleep, 0, -k * 0.1); }
      else R(`ear${n}`, 0.25 * f + sin(ph * 2) * 0.05 * wk, k * 0.5 * f, k * (0.25 * f - 0.1 * now.sleep - (/Goat/.test(this.name) ? 0.12 * sin(ph * 2) * wk : 0)));
      if (b[`wing${n}`]) R(`wing${n}`, 0, 0, k * (0.06 + 0.06 * sin(tt * 1.7) + 0.55 * wk + now.belly * 0.35 + now.cheer * (0.9 + 0.35 * sin(t * 13)) + now.flap * (0.9 + 0.7 * sin(t * 26))));
    }
    const wag = now.wag * (1 - 0.7 * now.sleep);
    if (/Rabbit|Goat|Sparrow/.test(this.name)) R("tail1", 0, sin(t * (14 + 4 * now.cheer)) * 0.35 * (max(0, sin(tt * 1.4)) ** 3 + now.cheer + now.laugh * 0.8), 0);
    else this.tails.forEach((n, i) => R(n, sin(tt * 1.5 - i * 0.6) * 0.05, sin(tt * 1.9 - i * 0.7) * (0.12 + 0.1 * i) * wag, this.name === "zooLion" ? 0 : sin(tt * 1.9 - i * 0.7) * 0.16 * wag));

    // ---- a trunk: hangs and swings, drinks from the ground, goes up to spray. Each joint: turn forward (minus) or back
    if (this.trunks.length) {
      const REST = [0.05, 0.1, 0.02, -0.08, -0.35], DRINK = [-0.1, 0.18, 0.12, 0.05, 0.1], UP = [-1.25, -0.75, -0.35, 0.1, 0.35], SPRAY = [-1.05, -0.95, -0.6, -0.1, 0.45];
      this.trunks.forEach((n, i) => R(n, REST[i] * (1 - now.drink - now.trunkUp - now.spray) + DRINK[i] * now.drink + UP[i] * now.trunkUp + SPRAY[i] * now.spray + sin(tt * 1.2 - i * 0.6) * 0.05 * (1 + i * 0.3) + now.chew * (i + 1) * 0.05, 0, sin(tt * 0.9 - i * 0.7) * 0.06 * (1 - now.drink) + now.spray * sin(t * 3.2 - i * 0.3) * 0.12));
      if (now.drink > 0.01) { R("head", 0.2 * now.drink); }
      R("head", -0.24 * now.spray - 0.16 * now.trunkUp);
    }

    // ---- two-legged friends with arms (monkeys): arms hang down, reach up, or hold on; sitting folds the legs
    if (b.foreL) {
      const g = now.hang, sit = now.sit;
      for (const [n, k] of [["L", 1], ["R", -1]]) {
        const sw = sin(ph) * k * 0.5 * wk;
        R(`arm${n}`, -sw, 0, k * (lerp(-1.22, 1.88, g) + 0.05 * sin(tt * 1.4 + k) + 0.9 * now.cheer * (1 - g) + 0.7 * now.dance * abs(sin(beat)) * (1 - g)));
        R(`fore${n}`, 0, -k * 0.15 * (1 - g), k * (-0.25 * (1 - g) + 0.12 * g + now.cheer * (1 - g) * (0.6 + 0.4 * sin(t * 9 + k))));
        R(`leg${n}`, -1.35 * sit - g * (0.35 + 0.35 * sin(t * 2.4 + k * 0.5)), 0, k * 0.16 * sit);
        R(`shin${n}`, 1.35 * sit + 0.2 * sit * sin(tt * 2.6 + k) + g * 0.5);
      }
      body.position.y -= 0.3 * sit;
      this.tails.forEach((n, i) => R(n, 0.1 * g * sin(t * 2.4 - i * 0.5)));
    }
    // ---- a rabbit sits up and wiggles its nose
    if (b.pawL) { const c = now.cheer; R("body", -0.55 * c); R("head", 0.4 * c); R("pawL", -0.5 * c); R("pawR", -0.5 * c); b.head.position.y += 0.002 * sin(t * 16) * (0.4 + now.chew); b.smile?.scale.set(1, 1, 1); }

    // ---- a hop
    const h = (t - this.hopT) / 0.55;
    if (h >= 0 && h < 1.25) { const a = clamp(h); body.position.y += 4 * a * (1 - a) * this.hopH / group.scale.y; sq *= h < 1 ? 1 + 0.08 * sin(a * PI * 2 + 0.4) : 1 - 0.07 * sin(((h - 1) / 0.25) * PI); if (this.four) { R("legFL", -0.5 * sin(a * PI)); R("legFR", -0.4 * sin(a * PI)); R("legBL", 0.5 * sin(a * PI)); R("legBR", 0.4 * sin(a * PI)); } }
    if (now.belly > 0.01) { body.rotation.x += (PI / 2 - 0.08) * now.belly; body.position.y += 0.24 * now.belly; body.position.z -= 0.45 * now.belly; R("head", -1.05 * now.belly); R("legL", 1.2 * now.belly); R("legR", 1.2 * now.belly); }
    body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.extra?.(R, this, t);
  }
}
export { smooth };
