// The big dragon: stone or alive, head up / to the ground, wings, sleep, and its back as a slide.
import * as THREE from "three";
import { rig, stoneable } from "./models.js";
import { clamp, lerp, smooth } from "./princess.js";
import SLIDE from "./dragon-slide.json";

const { sin, abs, max, PI } = Math;
const V3 = THREE.Vector3;
const v = new V3(), w = new V3();

export class Dragon {
  constructor(page, { x = 0, y = 0, z = 0, turn = 0, size = 1, stone = false } = {}) {
    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    this.group.rotation.y = turn;
    this.group.scale.setScalar(size);
    this.body = rig("dragon");
    this.group.add(this.body);
    this.b = {}; this.rest = {}; const world = {};
    this.body.updateMatrixWorld(true);
    this.body.traverse((o) => { if (o.isBone) { this.b[o.name] = o; this.rest[o.name] = o.position.clone(); } });
    this.group.updateMatrixWorld(true);
    for (const n in this.b) world[n] = this.group.worldToLocal(this.b[n].getWorldPosition(new V3()));
    this.stone = stone ? stoneable(this.body, page.trash) : { value: 0 };
    this.slide = SLIDE.map(([bone, p, n]) => [this.b[bone], new V3(...p).sub(world[bone]), new V3(...n)]);
    this.points = SLIDE.map(() => new V3()); this.normals = SLIDE.map(() => new V3());
    this.want = { down: 0, flap: 0.1, sleep: 0, talk: 0, laugh: 0, wag: 0.3, breathe: 1, still: 0 };
    this.now = { ...this.want };
    this.look = null; this.turnHead = [0, 0];
    this.nextBlink = 2; this.wowT = -9;
    this.dangles = Object.keys(this.b).filter((n) => /^(pearl|tassel|dangle|drop)/i.test(n));
    page.add(this.group);
    page.dinos.push(this);
  }
  set(o) { Object.assign(this.want, o); return this; }
  snap(o = {}) { this.set(o); Object.assign(this.now, this.want); return this; }
  headPos(out = new V3()) { return this.b.head.getWorldPosition(out); }
  hop() {}
  tickle() { this.wowT = this.t; }

  update(t, dt) {
    this.t = t;
    const { b, now, want, rest, body } = this;
    const ease = 1 - Math.exp(-dt * 3.2);
    for (const k in want) now[k] += (want[k] - now[k]) * ease;
    for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(rest[n]); b[n].scale.set(1, 1, 1); }
    const live = 1 - clamp(max(now.still, this.stone.value > 0.5 ? 1 : 0)), S = now.sleep, awake = 1 - S;
    const R = (n, x = 0, y = 0, z = 0) => { const o = b[n]; if (o) { o.rotation.x += x; o.rotation.y += y; o.rotation.z += z; } };
    const breath = sin(t * (S > 0.5 ? 1.3 : 1.9)) * live;
    const q = 1 + breath * 0.012 * (1 + S * 0.8);
    body.scale.set(q, 1 + breath * 0.01, 1);
    const wow = clamp(1 - (t - this.wowT) / 1.4) * live;
    body.position.y = abs(sin(t * 9)) * 0.06 * wow;

    let yaw = sin(t * 0.6) * 0.12, pitch = sin(t * 0.8) * 0.03;
    if (this.look) {
      if (this.look.isVector3) v.copy(this.look); else this.look.getWorldPosition(v);
      this.group.worldToLocal(v).sub(w.set(0, 3.6, 2.6));
      yaw = clamp(Math.atan2(v.x, v.z), -0.9, 0.9); pitch = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.3, 0.5);
    }
    const he = 1 - Math.exp(-dt * 3);
    this.turnHead[0] += (yaw * live * awake - this.turnHead[0]) * he;
    this.turnHead[1] += (pitch * live * awake * (1 - now.down) - this.turnHead[1]) * he;
    const [hy, hp] = this.turnHead;
    // head to the ground in front; asleep it also curls to its side
    const dn = max(now.down, S * 0.96);
    for (const [i, k] of [[1, 0.42], [2, 0.38], [3, 0.2], [4, 0.0]]) R(`neck${i}`, k * dn * 1.5 + sin(t * 1.1 - i * 0.5) * 0.015 * live + hp * 0.12, hy * 0.14 + 0.13 * S + sin(t * 0.7 - i * 0.4) * 0.02 * live, 0);
    R("head", -(1.35 + 0.05 * S) * dn + hp * 0.5 + breath * 0.01, hy * 0.45, 0.06 * S + sin(t * 8) * 0.05 * wow);
    const talk = (0.2 + abs(sin(t * 7)) * 0.4 + abs(sin(t * 4.3)) * 0.3) * now.talk;
    R("jaw", max(talk * 0.35, now.laugh * 0.32, wow * 0.3, now.yawn ? now.yawn * 0.6 : 0, S * (0.03 + 0.03 * max(0, breath))));
    for (const n of ["eyeL", "eyeR"]) R(n, 0, clamp(hy * 0.3, -0.25, 0.25));
    if (t > this.nextBlink + 0.2) this.nextBlink = t + 2.2 + ((t * 3.7) % 2.6);
    const lid = this.stone.value > 0.35 ? 1 : max(t > this.nextBlink ? sin(clamp((t - this.nextBlink) / 0.2) * PI) * live : 0, S, now.laugh * 0.3, wow * 0.4);
    R("lidL", (-80 * PI) / 180 * (1 - lid)); R("lidR", (-80 * PI) / 180 * (1 - lid));
    for (const [n, k] of [["L", 1], ["R", -1]]) if (b[`brow${n}`]) b[`brow${n}`].position.y += 0.06 * (now.talk * 0.5 + wow) - 0.03 * S;
    // wings: beat, or fold down to rest
    const f = now.flap, beat = t * (2.2 + 3 * f);
    for (const [n, k] of [["L", 1], ["R", -1]]) {
      R(`wing${n}1`, 0, 0, k * (sin(beat) * 0.38 * f * live + breath * 0.02 - 0.45 * S));
      R(`wing${n}2`, 0, 0, k * (sin(beat - 0.7) * 0.32 * f * live - 0.3 * S));
      R(`wing${n}3`, 0, 0, k * (sin(beat - 1.3) * 0.28 * f * live - 0.2 * S));
    }
    for (let i = 3; i <= 5; i++) R(`tail${i}`, 0, (sin(t * 1.6 - i * 0.7) * 0.05 * (i - 2) * now.wag) * live - 0.3 * S, 0);
    this.dangles.forEach((n, i) => R(n, sin(t * 2 + i) * 0.1 * live, 0, cosine(t * 1.7 + i) * 0.08 * live));
    this.extra?.(R, this, t);
    this.group.updateMatrixWorld(true);
    this.slide.forEach(([bone, p, n], i) => { bone.localToWorld(this.points[i].copy(p)); this.normals[i].copy(n).transformDirection(bone.matrixWorld); });
  }
  /** a place on the slide, k 0 (top of the head) .. 1 (tail): position, direction of travel, which way is up */
  ride(k, pos, dir, up) {
    const n = this.points.length - 1, j = clamp(k) * n, i = Math.min(n - 1, Math.floor(j)), u = j - i;
    const P = this.points, a = P[Math.max(0, i - 1)], c = P[i], d = P[i + 1], e = P[Math.min(n, i + 2)];
    for (const x of ["x", "y", "z"]) pos[x] = 0.5 * (2 * c[x] + (d[x] - a[x]) * u + (2 * a[x] - 5 * c[x] + 4 * d[x] - e[x]) * u * u + (3 * c[x] - a[x] - 3 * d[x] + e[x]) * u * u * u);
    dir.subVectors(e, a).normalize();
    up.lerpVectors(this.normals[i], this.normals[i + 1], u).normalize();
    return pos;
  }
}
const cosine = Math.cos;
export { smooth, lerp };
