// The animator for the princesses. Every joint starts unrotated (kit.py builds the bones that way). Pages say WHAT she does with
// amounts 0..1 (`set({ walk: 1 })`, they ease in) and where her hands are (`arms("wave", "hip")`); breathing, blinking,
// a swinging skirt and hair that lags behind come by themselves.
import * as THREE from "three";
import { rig, prop } from "./models.js";

const { sin, cos, abs, max, min, PI } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const V3 = THREE.Vector3, Q = THREE.Quaternion;

// from girl.py: shoulder, elbow, wrist of her left arm; the right one is the mirror
const SH = new V3(0.15, 0.91, 0), ARM = new V3(0.19, -0.226, 0).normalize(), UP_L = 0.1554, FORE_L = 0.1398;
const CHEST = new V3(0, 0.8, 0), OPEN = (-64 * PI) / 180;
/** where a crown sits in the head bone, and its size there (a crown lying on a table is bigger) */
export const CROWN = { at: [0, 0.456, 0.01], tilt: 0.03, size: 0.72 };

// where the hand (wrist) is, seen from her body: x outwards, y up, z forward; t = time, s = her own rhythm
const POSE = {
  rest: (t, s) => [0.315, 0.68 + sin(t * 2.1 + s) * 0.006, 0.05],
  dress: (t) => [0.345, 0.66, 0.02 + 0.03 * sin(t * 1.5)], // holding the skirt out a little
  walk: (t, s, o) => [0.29, 0.69 + 0.02 * o, 0.16 * o],
  wave: (t, s) => [0.39 + sin(t * 9 + s) * 0.075, 1.17, 0.1],
  up: (t, s) => [0.4 + sin(t * 6 + s) * 0.02, 1.2, 0.05],
  high: (t, s) => [0.36, 1.27 + sin(t * 5 + s) * 0.012, 0.1],
  out: (t, s) => [0.44, 0.95 + sin(t * 3 + s) * 0.02, 0.06],
  wings: (t, s) => [0.43, 0.95 + sin(t * 7 + s) * 0.13, 0.03],
  hip: () => [0.17, 0.7, 0.07],
  hold: () => [0.1, 0.84, 0.25],
  book: () => [0.17, 0.86, 0.27],
  lap: () => [0.12, 0.72, 0.23],
  mouth: () => [0.09, 1.01, 0.25],
  cheek: () => [0.19, 1.035, 0.18],
  hush: () => [0.045, 1.04, 0.265],
  point: () => [0.27, 0.98, 0.27],
  reach: () => [0.24, 1.16, 0.26],
  clap: (t, s) => [0.03 + 0.09 * abs(sin(t * 8 + s)), 0.95, 0.3],
  stretch: (t) => [0.4 + 0.02 * sin(t * 2), 1.22, -0.02],
  crown: () => [0.23, 1.29, 0.1],
  wand: (t, s) => [0.33, 1.05 + sin(t * 2.2 + s) * 0.02, 0.2],
  wandUp: (t, s) => [0.37, 1.2 + sin(t * 3 + s) * 0.02, 0.17],
  side: () => [0.17, 0.72, 0.1],
};
const VOICE = { frida: 1, mia: 1.12, lenna: 0.94, eliise: 1.2, kertu: 1.05, ema: 0.82, isa: 0.55, uku: 1.35, santa: 0.42, elfOld: 1.3, elfYoung: 1.45, elfGirl: 1.7, hambahaldjas: 1.6, liis: 0.9, miaEma: 0.86 };
// everybody is built as tall as Frida; heads as in blender/family.py and xmas.py
const SIZE = { liis: 1.26, ema: 1.28, isa: 1.37, uku: 0.78, santa: 1.38, elfOld: 0.44, elfYoung: 0.44, elfGirl: 0.4, hambahaldjas: 0.36, miaEma: 1.26 };
const HEAD = { miaEma: 0.87, liis: 0.87, ema: 0.86, isa: 0.84, uku: 1.12 };
const SKIRT = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * PI * 2; return { d: new V3(sin(a), 0, cos(a)), axis: new V3(-cos(a), 0, sin(a)) }; });
const v = new V3(), w = new V3(), u = new V3(), f = new V3(), q1 = new Q(), q2 = new Q(), m4 = new THREE.Matrix4();

export class Princess {
  /** name: "frida"... or "fridaPj"; lo: the light model, for pages with everybody; crown: false = without */
  constructor(name, { x = 0, y = 0, z = 0, turn = 0, size = 1, lo = false, crown = !/Pj|Winter|Swim|^elf|^santa/.test(name), seed = name.length * 1.7 + name.charCodeAt(0) * 1.31 } = {}) {
    this.name = name;
    this.who = name.replace(/Pj|Winter|Swim/, "");
    this.voice = VOICE[this.who];
    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    this.group.rotation.y = turn;
    this.group.scale.setScalar(size * (SIZE[this.who] ?? 1));
    this.body = rig(name + (lo ? "Lo" : ""));
    this.group.add(this.body);
    this.b = {};
    this.rest = {};
    this.body.traverse((o) => { if (o.isBone) { this.b[o.name] = o; this.rest[o.name] = o.position.clone(); } });
    this.hairs = Object.keys(this.b).filter((n) => /^(hair|sash|drop)/.test(n));
    this.seed = seed;
    this.nextBlink = 0.8 + (seed % 3);
    this.want = { sleep: 0, walk: 0, run: 0, dance: 0, talk: 0, laugh: 0, jump: 0, sit: 0, slide: 0, sad: 0, wow: 0, blow: 0, chew: 0, yawn: 0, down: 0, nod: 0, tiptoe: 0, dangle: 0 };
    this.now = { ...this.want };
    this.pace = 1;
    this.look = null; // Vector3 or Object3D to look at
    this.turnHead = [0, 0];
    this.hopT = this.twirlT = -9;
    this.hopH = 0.35;
    this.arm = { L: "rest", R: "rest" };
    this.hand = { L: new V3(...POSE.rest(0, 0)), R: new V3(...POSE.rest(0, 0)) };
    this.items = [];
    this.vel = new V3(); this.last = null; this.lag = new V3(); this.lagV = new V3(); this.puff = 0; this.puffV = 0;
    this.extra = null; // the page's own last word on the pose
    if (crown) {
      this.crown = prop(`crown${this.who[0].toUpperCase()}${this.who.slice(1)}${lo ? "Lo" : ""}`);
      this.wear(this.crown);
    }
  }
  wear(crown) { this.b.head.attach(crown); const k = HEAD[this.who] ?? 1; crown.position.set(...CROWN.at).multiplyScalar(k); crown.rotation.set(CROWN.tilt, 0, 0); crown.scale.setScalar(CROWN.size * k); }
  set(want) { Object.assign(this.want, want); return this; }
  /** no easing: the page opens in this pose */
  snap(want = {}) { this.set(want); Object.assign(this.now, this.want); this.snapArms = true; return this; }
  /** hands: names from POSE, functions (t, rhythm) -> [out, up, forward], or fixed triples; right = null: the same as left */
  arms(l, r = l) { this.arm.L = l; this.arm.R = r; return this; }
  hop(h = 0.35, t = this.t) { if (t - this.hopT > 0.62) { this.hopT = t; this.hopH = h; } return this; }
  twirl() { if (this.t - this.twirlT > 1.2 && this.now.sit < 0.3 && this.now.sleep < 0.3) { this.twirlT = this.t; this.hop(0.18); } return this; }
  get at() { return this.group.position; }
  headPos(out = new V3()) { return this.b.head.localToWorld(out.set(0, 0.23, 0.08)); }
  /** puts a thing into a hand. up / front: which way the thing's +y and +z point, seen from her body; at: shift in the hand */
  hold(side, obj, { up = [0, 1, 0], front = [0, 0, 1], at = [0, 0, 0], size = 1 } = {}) {
    const y = new V3(...up).normalize(), z = new V3(...front), x = new V3().crossVectors(y, z).normalize();
    z.crossVectors(x, y);
    const it = { side, obj, q: new Q().setFromRotationMatrix(m4.makeBasis(x, y, z)), at: new V3(...at), size };
    obj.scale.setScalar(size);
    this.b[`hand${side}`].add(obj);
    this.items.push(it);
    return it;
  }
  drop(it) { it.obj.removeFromParent(); this.items = this.items.filter((i) => i !== it); }
  /** on her back in bed, head towards -x, face turned a little to the reader */
  lie(x, y, z, roll = 0.3) {
    this.group.position.set(x, y, z);
    this.group.quaternion.setFromRotationMatrix(m4.makeBasis(new V3(0, 0, -1), new V3(-1, 0, 0), new V3(0, 1, 0)));
    this.group.quaternion.premultiply(q1.setFromAxisAngle(v.set(1, 0, 0), roll));
    this.lying = true;
    return this;
  }

  update(t, dt) {
    this.t = t;
    const { b, now, want, rest, body, group } = this;
    const ease = 1 - Math.exp(-dt * 6);
    for (const k in want) now[k] += (want[k] - now[k]) * ease;
    for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(rest[n]); b[n].scale.set(1, 1, 1); }
    const R = (n, x = 0, y = 0, z = 0) => { const o = b[n]; if (o) { o.rotation.x += x; o.rotation.y += y; o.rotation.z += z; } };
    const s = this.seed, tt = t + s, awake = 1 - now.sleep;
    const breath = sin(tt * (now.sleep > 0.5 ? 1.5 : 2.3));
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    let sq = 1 + breath * 0.006;
    R("chest", breath * 0.012);

    // ---- walking and running
    const wk = max(now.walk, now.run), rn = now.run, ph = tt * (7.2 + 3.2 * rn) * this.pace;
    if (wk > 0.01) {
      const a = 0.5 + 0.35 * rn;
      R("legL", -sin(ph) * a * wk); R("legR", sin(ph) * a * wk);
      R("shinL", max(0, cos(ph)) * (0.55 + 0.7 * rn) * wk); R("shinR", max(0, -cos(ph)) * (0.55 + 0.7 * rn) * wk);
      R("footL", max(0, -sin(ph)) * 0.3 * wk); R("footR", max(0, sin(ph)) * 0.3 * wk);
      body.position.y += abs(cos(ph)) * (0.025 + 0.05 * rn) * wk;
      body.rotation.z += sin(ph) * 0.035 * wk;
      R("hips", 0, -sin(ph) * 0.12 * wk); R("spine", 0.05 * wk + 0.12 * rn, sin(ph) * 0.16 * wk);
    }
    // ---- dancing, jumping on the spot
    const beat = t * PI * 2 * 0.95, off = s % 2 > 1 ? 1 : -1, d = now.dance;
    if (d > 0.01) {
      body.position.y += abs(sin(beat)) * 0.06 * d;
      body.rotation.z += sin(beat) * 0.07 * d * off;
      body.rotation.y += sin(beat * 0.5) * 0.4 * d * off;
      R("hips", 0, 0, -sin(beat) * 0.1 * d * off); R("head", sin(beat * 2) * 0.05 * d, 0, -sin(beat) * 0.12 * d * off);
      R("legL", 0, 0, max(0, sin(beat)) * 0.2 * d); R("legR", 0, 0, -max(0, -sin(beat)) * 0.2 * d);
    }
    const jp = now.jump;
    if (jp > 0.01) {
      const k = abs(sin(tt * 5));
      body.position.y += k * 0.24 * jp;
      R("legL", -0.35 * k * jp); R("legR", 0.25 * k * jp); R("shinL", 0.6 * k * jp); R("shinR", 0.5 * k * jp);
      sq *= 1 + (k - 0.45) * 0.07 * jp;
    }
    if (now.tiptoe > 0.01) { body.position.y += 0.05 * now.tiptoe; R("footL", 0.55 * now.tiptoe); R("footR", 0.55 * now.tiptoe); }

    // ---- sitting (on a seat at the group's height) and going down a slide
    const st = max(now.sit, now.slide), sl = now.slide;
    if (st > 0.01) {
      body.position.y -= 0.495 * st;
      const dg = now.dangle * sin(tt * 3.2) * 0.35;
      for (const [n, k] of [["L", 1], ["R", -1]]) {
        R(`leg${n}`, -1.42 * st, 0, k * 0.1 * st);
        R(`shin${n}`, lerp(1.15 + k * dg, 0.12, sl) * st);
        R(`foot${n}`, 0.1 * st);
      }
      R("spine", (-0.18 * sl + 0.04) * st);
    }

    // ---- head: look at something, tilt a little
    let yaw = sin(tt * 0.7) * 0.1, pitch = sin(tt * 0.9) * 0.03;
    if (this.look) {
      if (this.look.isVector3) v.copy(this.look); else this.look.getWorldPosition(v);
      group.updateWorldMatrix(true, false);
      group.worldToLocal(v).sub(w.set(0, 1.25 - 0.49 * st, 0.1));
      yaw = clamp(Math.atan2(v.x, v.z), -1.0, 1.0);
      pitch = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.45, 0.4);
    }
    const he = 1 - Math.exp(-dt * 5);
    this.turnHead[0] += (yaw - this.turnHead[0]) * he;
    this.turnHead[1] += (pitch - this.turnHead[1]) * he;
    const [hy, hp] = this.turnHead;
    R("chest", 0, hy * 0.18 * awake);
    R("head", (hp * 0.75 + breath * 0.008 + 0.3 * now.down + 0.12 * now.sad + 0.14 * sin(t * 5) * now.nod) * awake, hy * 0.6 * awake, (sin(tt * 0.8) * 0.035 + sin(t * 4 + s) * 0.05 * now.laugh) * awake);
    if (b.lidL) for (const n of ["eyeL", "eyeR"]) R(n, clamp(hp * 0.35 + 0.22 * now.down, -0.2, 0.24) * awake, clamp(hy * 0.35, -0.26, 0.26) * awake);

    // ---- mouth: a smile, or open, or an "o"
    const talk = (0.25 + abs(sin(t * 9 + s)) * 0.5 + abs(sin(t * 5.3 + s)) * 0.3) * now.talk;
    let open = max(talk, now.laugh * (0.85 + 0.15 * sin(t * 11)), now.yawn * 1.15);
    const o = max(now.wow, now.blow * 0.75, now.chew * (0.35 + 0.35 * abs(sin(t * 6.5))));
    if (this.hopping) open = max(open, 0.8);
    open *= awake;
    const S = (n, x, y) => b[n]?.scale.set(max(0.001, x), max(0.001, y), 1);
    const isO = o > 0.25 && o > open, isOpen = !isO && open > 0.12;
    S("mSmile", isO || isOpen ? 0 : 1 - 0.35 * now.sleep, isO || isOpen ? 0 : 1 - 0.3 * now.sad - 0.3 * now.sleep);
    S("mOpen", isOpen ? 0.82 + 0.18 * open : 0, isOpen ? 0.3 + 0.75 * open : 0);
    S("mO", isO ? 0.75 + 0.5 * o : 0, isO ? 0.7 + 0.6 * o : 0);

    // ---- eyelids (built closed, so 0 = shut) and eyebrows
    if (t > this.nextBlink + 0.17) this.nextBlink = t + 1.6 + ((s * 7.3 + t * 3.1) % 3.2);
    const blink = t > this.nextBlink ? sin(clamp((t - this.nextBlink) / 0.17) * PI) : 0;
    const lid = clamp(max(blink, now.sleep, now.yawn * 0.8, now.sad * 0.25, now.laugh * 0.22, now.down * 0.3) - 0.06 * now.wow);
    R("lidL", OPEN * (1 - lid)); R("lidR", OPEN * (1 - lid));
    const flat = !b.lidL; // eyes that are buttons lying on the face (blender/head.py): no lids, they are squeezed flat
    for (const n of ["L", "R"]) { // the lashes come down with the lid; from halfway on they are the ones of the closed eye
      const shut = lid > 0.55;
      b[`lash${n}`]?.scale.setScalar(shut ? 0.001 : 1); b[`shut${n}`]?.scale.setScalar(shut ? 1 : 0.001);
      if (b[`lash${n}`]) b[`lash${n}`].position.y -= (flat ? 0 : 0.045) * max(0, lid);
      if (flat) {
        const open_ = shut ? 0.001 : 1 - 0.85 * max(0, lid) + 0.08 * now.wow, e = b[`eye${n}`], w_ = b[`white${n}`];
        e.scale.set(shut ? 0.001 : 1, open_, 1); w_?.scale.copy(e.scale);
        if (!shut) b[`lash${n}`].scale.y = open_;
        // she looks by moving them a little
        { const far = w_ ? 0.003 : 0.006; e.position.x += clamp(hy * 0.012, -far, far); } e.position.y -= clamp(hp * 0.01, -0.004, 0.004);
      }
    }
    for (const [n, k] of [["L", 1], ["R", -1]]) {
      if (!b[`brow${n}`]) continue;
      b[`brow${n}`].position.y += 0.015 * now.wow + 0.008 * now.laugh + 0.014 * now.yawn + 0.006 * now.sad - 0.004 * lid + 0.0015 * sin(tt * 0.9);
      R(`brow${n}`, 0, 0, -k * 0.3 * now.sad);
    }
    if (now.yawn > 0.01) R("head", -0.2 * now.yawn);
    if (now.blow > 0.01) R("head", 0.08 * now.blow);

    // ---- a twirl and a hop
    const tw = (t - this.twirlT) / 0.95;
    let spread = 0;
    if (tw >= 0 && tw < 1) { const k = smooth(0, 1, tw); body.rotation.y += k * PI * 2; spread = sin(tw * PI) * 0.5; }
    const h = (t - this.hopT) / 0.6;
    this.hopping = h >= 0 && h < 1 && this.hopH > 0.3;
    if (h >= 0 && h < 1.25) {
      const air = clamp(h);
      body.position.y += 4 * air * (1 - air) * this.hopH;
      sq *= h < 1 ? 1 + 0.09 * sin(air * PI * 2 + 0.4) * (1 - air * 0.5) : 1 - 0.07 * sin(((h - 1) / 0.25) * PI);
      const k = sin(air * PI);
      if (st < 0.5) { R("legL", -0.4 * k); R("shinL", 0.8 * k); R("legR", 0.25 * k); R("shinR", 0.4 * k); }
    }
    body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));

    // ---- hands
    for (const n of ["L", "R"]) {
      let p = this.arm[n];
      const swing = sin(ph) * (n === "L" ? 1 : -1);
      if (wk > 0.4 && p === "rest") p = "walk";
      const g = Array.isArray(p) ? p : (typeof p === "function" ? p : POSE[p] ?? POSE.rest)(t, s + (n === "L" ? 0 : 0.7), swing);
      if (tw >= 0 && tw < 1 && (this.arm[n] === "rest" || this.arm[n] === "dress")) g.splice(0, 3, 0.43, 0.92, 0.04);
      const hand = this.hand[n];
      if (this.snapArms) hand.set(...g); else hand.lerp(v.set(...g), 1 - Math.exp(-dt * 9));
      this.reach(n, hand);
    }
    this.snapArms = false;

    // ---- cloth and hair lag behind when she moves
    body.getWorldPosition(v);
    if (this.last && dt > 1e-4) {
      w.subVectors(v, this.last).divideScalar(dt);
      if (w.length() > 14) w.set(0, 0, 0); // she was put somewhere else
      this.vel.lerp(w, 1 - Math.exp(-dt * 14));
      group.getWorldQuaternion(q1).invert();
      u.copy(this.vel).applyQuaternion(q1).multiplyScalar(0.13).clampLength(0, 0.55); // in her own directions
      const n = min(4, Math.ceil(dt / 0.012)), h2 = dt / n;
      for (let i = 0; i < n; i++) {
        this.lagV.addScaledVector(f.subVectors(u, this.lag), 90 * h2).multiplyScalar(1 - 8 * h2);
        this.lag.addScaledVector(this.lagV, h2);
        this.puffV += (clamp(-u.y * 1.5, -0.12, 0.62) - this.puff) * 80 * h2; this.puffV *= 1 - 8 * h2;
        this.puff += this.puffV * h2;
      }
    }
    (this.last ??= new V3()).copy(v);
    if (b.skA0) SKIRT.forEach(({ d: dir, axis }, i) => {
      const front = max(0, dir.z), back = max(0, -dir.z), sd = abs(dir.x);
      const step_ = wk * 0.13 * (front + back) * abs(sin(ph)) + wk * 0.05 * sin(ph * 2 + i);
      let a = spread + this.puff * 0.75 - (this.lag.x * dir.x + this.lag.z * dir.z) * 0.9 + step_ + d * 0.07 * sin(beat * 2 + i * 0.8) + sin(tt * 1.3 + i * 0.9) * 0.012;
      let c = this.puff * 0.35 - (this.lag.x * dir.x + this.lag.z * dir.z) * 0.5 + spread * 0.2;
      a = lerp(a, front * 1.02 + sd * 0.55 + back * 0.42 + this.puff * 0.3, st);
      c = lerp(c, -(front * lerp(0.95, 0.35, sl) + sd * 0.35) + back * 0.35, st);
      if (this.lying) { a = 0.02 + 0.1 * sd; c = -0.25; }
      b[`skA${i}`].quaternion.setFromAxisAngle(axis, clamp(a, -0.2, 1.25));
      b[`skB${i}`].quaternion.setFromAxisAngle(axis, clamp(c, -1.1, 0.7));
    });
    for (const n of this.hairs) {
      const i = Number(n.at(-1)) || 1, k = (n.startsWith("sash") ? 0.6 : 0.42) / (i > 1 ? 1.3 : 1);
      if (this.lying) { R(n, i === 1 ? 0.05 : 0); continue; }
      const sideways = rest[n].x || (n[4] === "L" ? 0.2 : n[4] === "R" ? -0.2 : 0);
      R(n, this.lag.z * k + this.puff * 0.35 * (n.includes("B") || n.startsWith("sash") ? 1 : 0) + sin(tt * 1.6 + i) * 0.015 - (n === "hairB1" || n === "hairL1" || n === "hairR1" ? b.head.rotation.x * 0.6 : 0),
        0, -this.lag.x * k + Math.sign(sideways) * max(0, this.puff) * 0.4 + sin(tt * 1.9 + i * 1.3) * 0.02 - (i === 1 ? b.head.rotation.z * 0.7 : 0));
    }

    this.extra?.(R, this, t);
    // ---- things in her hands keep their direction whatever the arm does
    if (this.items.length) {
      body.updateWorldMatrix(true, true);
      group.getWorldQuaternion(q2);
      if (this.lying) q2.copy(group.quaternion);
      for (const it of this.items) {
        b[`hand${it.side}`].getWorldQuaternion(q1).invert();
        it.obj.quaternion.copy(q1).multiply(q2).multiply(q3.setFromEuler(body.rotation)).multiply(it.q);
        const k = it.side === "L" ? 1 : -1;
        it.obj.position.set(ARM.x * 0.042 * k, ARM.y * 0.042, 0.004).add(v.copy(it.at).applyQuaternion(it.obj.quaternion));
      }
    }
  }

  /** two-bone reach: shoulder and elbow turned so that the wrist is at p (out, up, forward) */
  reach(n, p) {
    const k = n === "L" ? 1 : -1;
    v.set(p.x * k - SH.x * k, p.y - SH.y, p.z - SH.z);
    const D = max(0.06, v.length()), stretch = clamp(D / ((UP_L + FORE_L) * 0.985), 1, 1.5);
    const a = UP_L * stretch, c = FORE_L * stretch, dist = min(D, (a + c) * 0.999);
    v.normalize();
    const ca = clamp((a * a + dist * dist - c * c) / (2 * a * dist), -1, 1), sa = Math.sqrt(1 - ca * ca);
    w.set(0.75 * k, -0.75, -0.55); // the elbow points out, down and back
    w.addScaledVector(v, -w.dot(v)).normalize();
    u.copy(v).multiplyScalar(ca).addScaledVector(w, sa); // upper arm
    f.copy(v).multiplyScalar(dist).addScaledVector(u, -a).normalize(); // forearm
    w.set(ARM.x * k, ARM.y, 0);
    q1.setFromUnitVectors(w, u);
    q2.setFromUnitVectors(w, f);
    const { b } = this;
    b[`arm${n}`].quaternion.copy(q1);
    b[`arm${n}`].scale.setScalar(1 + (stretch - 1) * 0.999);
    b[`fore${n}`].quaternion.copy(q1.invert().multiply(q2));
    b[`hand${n}`].scale.setScalar(1 / stretch);
  }
}
const q3 = new Q();
