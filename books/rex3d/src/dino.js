// One animator for the whole cast (dinosaurs and a mouse). Every joint starts unrotated (kit.py builds the bones that way), so a pose is
// just "add this much x / y / z turn to that joint": breathing + blinking always, then whatever the page asks for.
import * as THREE from "three";
import { rig, prop } from "./models.js";

const { sin, cos, abs, max, min, PI } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };

// top of the head seen from the head joint: where a party hat sits [x, y, z, lean, size]
const HAT = { rex: [0.17, 0.73, 0.1, -0.3, 1], tipi: [0, 0.4, 0.2, 0, 0.85], stella: [0.1, 0.42, 0.14, -0.25, 0.9], anki: [0, 0.4, 0.2, 0, 0.9], pteri: [0.05, 0.45, 0.04, -0.15, 0.7], bruuno: [0.3, 0.66, 0.16, -0.35, 1.5], mouse: [0, 0.27, 0, 0, 0.4], para: [0.16, 0.62, 0.14, -0.35, 0.8], piu: [0.16, 0.5, 0.14, -0.3, 0.8],
  raptor: [0.15, 0.58, 0.1, -0.3, 0.7], spino: [0.17, 0.6, 0.1, -0.3, 0.8], pachy: [0, 0.98, -0.12, 0, 0.8], turtle: [0, 0.42, 0.04, 0, 0.75], luulu: [0.16, 0.62, 0.14, -0.35, 0.8], mama: [0.12, 0.76, 0.06, -0.2, 1] };
const KIND = { rex: "two", mouse: "two", para: "two", piu: "two", pteri: "wing", bruuno: "long", raptor: "two", spino: "two", pachy: "two", luulu: "two", mama: "two", turtle: "crawl" };
const HEAD_Y = { rex: 1.8, tipi: 1.1, stella: 1.1, anki: 0.85, pteri: 1.1, bruuno: 4.5, mouse: 0.55, para: 1.9, piu: 1.9, raptor: 1.65, spino: 1.75, pachy: 1.55, luulu: 1.9, mama: 2.6, turtle: 0.8 };
export const STOMP = 1.5;
/** how high each foot is while stamping: [left, right], 0 = just came down */
export const stomping = (t) => { const f = (o) => { const u = (t * STOMP * 0.5 + o) % 1; return u < 0.5 ? sin(min(1, u / 0.36) * PI * 0.5) * (u < 0.36 ? 1 : max(0, 1 - (u - 0.36) / 0.09)) : 0; }; return [f(0), f(0.5)]; };
const v = new THREE.Vector3(), w = new THREE.Vector3();

export class Dino {
  constructor(name, { x = 0, y = 0, z = 0, turn = 0, size = 1, hat, seed = name.length * 1.7 + name.charCodeAt(0) } = {}) {
    this.name = name;
    this.kind = KIND[name] ?? "four";
    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    this.group.rotation.y = turn;
    this.group.scale.setScalar(size);
    this.body = rig(name); // squash and hops happen here, inside the group
    this.group.add(this.body);
    this.b = {};
    this.rest = {};
    this.body.traverse((o) => { if (o.isBone) { this.b[o.name] = o; this.rest[o.name] = o.position.clone(); } });
    this.seed = seed;
    this.nextBlink = 1 + (seed % 3);
    this.tails = Object.keys(this.b).filter((n) => /^tail\d/.test(n)).sort();
    this.necks = Object.keys(this.b).filter((n) => /^neck\d/.test(n)).sort();
    // what the dinosaur is doing: 0..1 amounts, set by the pages; they ease towards `want`
    this.want = { sleep: 0, walk: 0, dance: 0, talk: 0, sing: 0, blow: 0, puff: 0, fly: 0, cheer: 0, chew: 0, sad: 0, open: 0, wag: 0.4, down: 0, wave: 0, stir: 0, drum: 0, worry: 0, wow: 0, shut: 0, peepL: 0, peepR: 0, angry: 0, stomp: 0, full: 0 }; // peepL / peepR: that eye is open although it lies asleep; angry: the face only; full: a deep breath in the tummy
    this.now = { ...this.want };
    this.pace = 1;
    this.look = null; // Vector3 or Object3D to look at
    this.turnHead = [0, 0];
    this.hopT = -9;
    this.hopH = 0.7;
    this.eyeR = this.rest.browL.y / 1.06 - this.rest.eyeL.y / 1.06; // how big the eyes are: eyebrows move by that
    this.teeth = { L: 1, R: 1 }; // Rex's two front teeth: 0 = fallen out, in between = growing
    this.wobble = { L: 0, R: 0 };
    this.extra = null; // page's own last word on the pose
    if (hat) this.wear(hat);
  }
  wear(hat) {
    const [x, y, z, lean, s] = HAT[this.name];
    const h = (this.hat = prop(hat));
    h.position.set(x, y, z);
    h.rotation.z = lean;
    h.scale.setScalar(s);
    this.b.head.add(h);
    return h;
  }
  set(want) { Object.assign(this.want, want); return this; }
  /** no easing: the page opens in this pose */
  snap(want = {}) { this.set(want); Object.assign(this.now, this.want); return this; }
  hop(h = 0.7, t = this.t) { if (t - this.hopT > 0.75) { this.hopT = t; this.hopH = h; } return this; }
  get at() { return this.group.position; }
  headPos(out = new THREE.Vector3()) { return this.b.head.getWorldPosition(out); }

  update(t, dt) {
    this.t = t;
    const { b, now, want, rest } = this;
    const ease = 1 - Math.exp(-dt * 6);
    for (const k in want) now[k] += (want[k] - now[k]) * ease;
    for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(rest[n]); b[n].scale.set(1, 1, 1); }
    const R = (n, x = 0, y = 0, z = 0) => { const o = b[n]; if (o) { o.rotation.x += x; o.rotation.y += y; o.rotation.z += z; } };
    const s = this.seed, tt = t + s;
    const awake = 1 - now.sleep;
    const breath = sin(tt * (now.sleep > 0.5 ? 1.5 : 2.3));
    const { body } = this;
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    let sq = 1 + breath * 0.012;

    // ---- walking
    const ph = tt * 7.5 * this.pace, wk = now.walk;
    if (this.kind === "two" || this.kind === "wing") {
      R("legL", sin(ph) * 0.62 * wk); R("legR", -sin(ph) * 0.62 * wk);
      R("shinL", max(0, -cos(ph)) * 0.6 * wk); R("shinR", max(0, cos(ph)) * 0.6 * wk);
      body.position.y += abs(cos(ph)) * 0.07 * wk;
      body.rotation.z += sin(ph) * 0.06 * wk;
      R("spine", 0.06 * wk, sin(ph) * 0.1 * wk);
    } else {
      const a = this.kind === "long" ? 0.3 : 0.5;
      R("legFL", sin(ph) * a * wk); R("legBR", sin(ph) * a * wk);
      R("legFR", -sin(ph) * a * wk); R("legBL", -sin(ph) * a * wk);
      body.position.y += abs(cos(ph)) * 0.04 * wk;
      body.rotation.z += sin(ph) * 0.035 * wk;
      if (this.kind === "crawl") for (const [n, q] of [["L", 1], ["R", -1]]) { // a turtle rows along the floor
        const go = sin(ph * 0.6) * q, up = 0.5 + 0.5 * cos(ph * 0.6) * q, happy = max(now.cheer, now.dance);
        R(`finF${n}`, 0, go * 0.4 * wk, q * (up * 0.3 * wk + (0.35 + 0.35 * sin(tt * 9)) * happy)); R(`finB${n}`, 0, -go * 0.3 * wk);
        if (q < 0) R("finFR", 0, 0, -(0.75 + sin(t * 9) * 0.35) * now.wave);
      }
    }

    // ---- stamping with both feet in turn (two-legged ones; STOMP steps a second)
    if (now.stomp > 0.01 && (this.kind === "two" || this.kind === "wing")) {
      const [l, r] = stomping(t), k = now.stomp;
      R("legL", -0.75 * l * k); R("legR", -0.75 * r * k); R("shinL", 0.5 * l * k); R("shinR", 0.5 * r * k);
      body.rotation.z += (r - l) * 0.11 * k; body.position.y += max(l, r) * 0.1 * k;
      sq += (max(l, r) - 0.6) * 0.07 * k;
    }

    // ---- dancing and cheering
    const beat = t * PI * 2 * 0.95, d = now.dance, off = s % 2 > 1 ? 1 : -1;
    body.position.y += abs(sin(beat)) * 0.13 * d;
    sq += (abs(sin(beat)) - 0.5) * 0.09 * d;
    body.rotation.z += sin(beat) * 0.1 * d * off;
    body.rotation.y += sin(beat * 0.5) * 0.32 * d * off;
    R("head", sin(beat * 2) * 0.09 * d, 0, -sin(beat) * 0.16 * d * off);
    const c = now.cheer;
    body.position.y += abs(sin(tt * 6.2)) * 0.16 * c;
    R("head", -0.18 * c);

    // ---- arms
    const armUp = clamp(c + d * (0.5 + 0.5 * sin(beat)) * 0.8);
    for (const [n, q] of [["L", 1], ["R", -1]]) {
      R(`arm${n}`, -1.5 * armUp + sin(ph + (q > 0 ? PI : 0)) * 0.4 * wk + breath * 0.04, 0, q * (0.75 * armUp + sin(tt * 13) * 0.18 * c));
    }
    R("armR", -1.9 * now.wave, 0, (-0.7 + sin(t * 9) * 0.4) * now.wave);
    if (now.drum > 0.01) {
      R("armL", (-0.35 + 0.65 * sin(beat * 2)) * now.drum); R("armR", (-0.35 - 0.65 * sin(beat * 2)) * now.drum);
      R("handL", 0.3 * now.drum); R("handR", 0.3 * now.drum);
    }
    if (this.kind === "four" && now.wave > 0.01) R("legFR", (-0.9 + sin(t * 9) * 0.25) * now.wave, 0, -0.25 * now.wave);

    // ---- wings: folded behind the back on the ground, beating in the air
    if (this.kind === "wing") {
      const f = now.fly, fold = (1 - f) * (1 - clamp(c + d * 0.7 + now.wave)) ;
      const flap = sin(tt * 8.5) * f + sin(tt * 12) * 0.5 * (1 - f) * clamp(c + d * 0.7 + now.wave);
      for (const [n, q] of [["L", 1], ["R", -1]]) {
        R(`wing${n}`, 0, q * 1.05 * fold, q * (flap * 0.55 + 0.08 * f - 0.25 * fold));
        R(`tip${n}`, 0, q * 1.1 * fold, q * (sin(tt * 8.5 - 0.9) * 0.5 * f - 0.3 * fold));
        R(`leg${n}`, 0.9 * f);
      }
      body.position.y += -sin(tt * 8.5) * 0.07 * f + sin(tt * 1.4) * 0.08 * f;
      body.rotation.x += 0.35 * f;
      R("head", -0.35 * f);
    }

    // ---- tail and neck
    const wag = now.wag * awake;
    this.tails.forEach((n, i) => R(n, sin(tt * 1.7 - i * 0.5) * 0.04, sin(tt * (2.2 + 4 * max(c, d)) - i * 0.6) * (0.12 + 0.12 * i) * (wag + max(c, d) * 0.7 + 0.2) + sin(ph * 0.5 - i * 0.7) * 0.12 * wk, 0));
    if (now.stir > 0.01) this.tails.forEach((n, i) => R(n, cos(t * 4.2) * 0.07 * now.stir, sin(t * 4.2) * 0.1 * now.stir));
    this.necks.forEach((n, i) => R(n, sin(tt * 0.9 - i * 0.4) * 0.03 + now.down * 0.5 + d * sin(beat - i * 0.6) * 0.05, sin(tt * 0.6 - i * 0.3) * 0.03, d * sin(beat - i * 0.5) * 0.07));
    if (this.necks.length) R("head", -now.down * 1.6);
    else if (this.kind === "four") R("head", now.down * 0.45);
    else R("head", now.down * 0.4);

    // ---- head: look at something, tilt a little
    let yaw = sin(tt * 0.7) * 0.12, pitch = sin(tt * 0.9) * 0.04;
    if (this.look) {
      (this.look.isVector3 ? v.copy(this.look) : this.look.getWorldPosition(v));
      this.group.updateWorldMatrix(true, false);
      this.group.worldToLocal(v);
      w.set(0, HEAD_Y[this.name], 0.3);
      v.sub(w);
      yaw = clamp(Math.atan2(v.x, v.z), -1.05, 1.05);
      pitch = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.6, 0.55);
    }
    const he = 1 - Math.exp(-dt * 5);
    this.turnHead[0] += (yaw - this.turnHead[0]) * he;
    this.turnHead[1] += (pitch - this.turnHead[1]) * he;
    const [hy, hp] = this.turnHead;
    if (b.neck) R("neck", hp * 0.4 * awake, hy * 0.35 * awake);
    R("head", (hp * 0.8 + breath * 0.015) * awake, hy * 0.75 * awake, sin(tt * 0.8) * 0.04 * awake);
    const see = max(awake, now.peepL, now.peepR);
    for (const n of ["eyeL", "eyeR"]) R(n, clamp(hp * 0.3, -0.18, 0.18) * see, clamp(hy * 0.4, -0.28, 0.28) * see);

    // ---- mouth
    const talk = (abs(sin(t * 9 + s)) * 0.6 + abs(sin(t * 5.3 + s)) * 0.4) * 0.32;
    const sing = (0.5 + 0.5 * sin(t * PI * 2 * 0.95 + 0.6)) * 0.42;
    let jaw = talk * now.talk + sing * now.sing + now.open * 0.42 + abs(sin(t * 7)) * 0.24 * now.chew + 0.22 * c - 0.1 * now.puff + 0.06 * now.blow;
    jaw = lerp(jaw, -0.04 + 0.05 * max(0, breath), now.sleep);
    R("jaw", jaw);
    R("head", -jaw * 0.22 * awake);
    if (now.sing > 0.01) R("head", -0.1 * now.sing, 0, sin(beat * 0.5) * 0.14 * now.sing);
    if (now.puff > 0.01) R("head", -0.25 * now.puff);
    if (now.blow > 0.01) { R("head", 0.12 * now.blow); R("spine", 0.16 * now.blow); }
    if (now.sad > 0.01) { R("head", 0.28 * now.sad); R("armL", 0.25 * now.sad); R("armR", 0.25 * now.sad); }

    // ---- a deep breath: the tummy gets big and round, the chest a little; what hangs on it keeps its size
    if (now.full > 0.01 && b.hips && b.spine) {
      const f = now.full, h = [1 + 0.2 * f, 1 + 0.07 * f, 1 + 0.22 * f], c = [1 + 0.11 * f, 1 + 0.05 * f, 1 + 0.11 * f];
      b.hips.scale.set(...h); b.spine.scale.set(...c.map((v, i) => v / h[i]));
      for (const n of ["tail1"]) b[n]?.scale.set(...h.map((v) => 1 / v));
      for (const n of ["head", "neck1", "armL", "armR"]) if (b[n]?.parent === b.spine) b[n].scale.set(...c.map((v) => 1 / v));
      R("spine", -0.07 * f); R("head", -0.1 * f);
    }

    // ---- eyelids
    if (t > this.nextBlink + 0.16) this.nextBlink = t + 1.6 + ((s * 7.3 + t * 3.1) % 3.2);
    const blink = t > this.nextBlink ? sin(clamp((t - this.nextBlink) / 0.16) * PI) : 0;
    const lids = {};
    for (const n of ["L", "R"]) {
      const lid = (lids[n] = max(blink, now.shut, now.sleep * (1 - now[`peep${n}`]), now.sad * 0.3, now.chew * 0.12, now.angry * 0.2));
      R(`lid${n}`, 2.45 * lid);
      b[`lash${n}`].scale.setScalar(lid > 0.85 ? 1 : 0.001); b[`eye${n}`].scale.setScalar(1 - 0.08 * smooth(0.6, 0.9, lid));
    }

    // ---- eyebrows and front teeth
    const worry = max(now.worry, now.sad), er = this.eyeR;
    for (const [n, q] of [["L", 1], ["R", -1]]) {
      b[`brow${n}`].position.y += er * (0.5 * now.wow + 0.28 * c + 0.12 * worry - 0.42 * now.angry - 0.3 * lids[n] + 0.05 * sin(tt * 0.9));
      R(`brow${n}`, 0, 0, -q * (0.5 * worry - 0.12 * c - 0.55 * now.angry));
      if (now.angry > 0.01) { b[`brow${n}`].scale.set(1 + 0.3 * now.angry, 1 + 0.9 * now.angry, 1 + 0.5 * now.angry); b[`brow${n}`].position.z += er * 0.16 * now.angry; }
      if (now.wow > 0.01) b[`eye${n}`].scale.multiplyScalar(1 + 0.07 * now.wow);
      const tooth = b[`tooth${n}`], wo = this.wobble[n];
      if (tooth) { tooth.scale.setScalar(max(0.001, this.teeth[n])); R(`tooth${n}`, sin(t * 11) * 0.45 * wo, 0, sin(t * 8.3) * 0.4 * wo); }
    }

    // ---- asleep on the tummy, chin on the ground
    if (now.sleep > 0.01) {
      const k = now.sleep;
      if (this.kind === "two") {
        body.rotation.x += 1.02 * k;
        body.position.y += -0.08 * k; body.position.z += -0.55 * k;
        R("spine", 0.22 * k); R("head", (-0.95 + breath * 0.02) * k, 0.25 * k, 0.12 * k);
        R("legL", -1.25 * k); R("legR", -1.25 * k);
        R("armL", -0.5 * k); R("armR", -0.5 * k);
        this.tails.forEach((n, i) => R(n, (i ? 0.02 : -0.9) * k, 0.55 * k));
      } else if (this.kind === "four") {
        const drop = { tipi: 0.26, stella: 0.28, anki: 0.13 }[this.name];
        body.position.y -= drop * k;
        for (const [n, x] of [["legFL", -1.2], ["legFR", -1.2], ["legBL", -1.1], ["legBR", -1.1]]) { R(n, x * k); b[n].position.y += drop * 0.55 * k; }
        R("head", 0.32 * k, 0, 0.1 * k); R("neck", 0.3 * k);
      } else if (this.kind === "long") { // Bruuno lies down: legs folded forwards, neck and chin on the grass
        body.position.y -= 0.62 * k;
        for (const n of ["legFL", "legFR", "legBL", "legBR"]) R(n, -1.42 * k);
        this.necks.forEach((n, i) => R(n, [1.42, 0.26, 0.04, -0.28][i] * k));
        R("head", -1.42 * k + breath * 0.012 * k);
        this.tails.forEach((n, i) => R(n, [0.3, 0.02, -0.06, -0.12][i] * k, 0.16 * k));
      } else if (this.kind === "crawl") { // the turtle just lays its head on the floor
        R("neck", 0.2 * k); R("head", 0.5 * k, 0, 0.12 * k);
        R("finFL", 0, -0.5 * k); R("finFR", 0, 0.5 * k);
      } else { // Pteri tucks her beak down
        body.position.y -= 0.14 * k;
        R("head", 0.5 * k, 0, 0.12 * k);
        R("legL", -1.2 * k); R("legR", -1.2 * k);
      }
    }

    // ---- hop
    const h = (t - this.hopT) / 0.72;
    if (h >= 0 && h < 1.25) {
      const air = clamp(h);
      body.position.y += 4 * air * (1 - air) * this.hopH;
      sq *= h < 1 ? 1 + 0.16 * sin(air * PI * 2 + 0.4) * (1 - air * 0.5) : 1 - 0.14 * sin(((h - 1) / 0.25) * PI);
      const k = sin(clamp(h) * PI);
      R("armL", -1.6 * k, 0, 0.7 * k); R("armR", -1.6 * k, 0, -0.7 * k);
      R("jaw", 0.3 * k);
      R("legL", 0.3 * k); R("legR", -0.3 * k);
    }
    body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    if (this.name === "piu") b.head.scale.setScalar(1.4); // a baby: big head
    if (this.name === "luulu") b.head.scale.setScalar(1.2);
    this.extra?.(R, this, t);
  }
}
