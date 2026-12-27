// Things more than one Rex book needs.
import * as THREE from "three";
import { smooth, lerp, clamp } from "./dino.js";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { sin, cos, max, PI } = Math;

/** walk a dinosaur along the ground from a to b between two moments */
export function walk(p, d, [x0, z0], [x1, z1], t0, t1, turnAfter = null) {
  const dir = Math.atan2(x1 - x0, z1 - z0);
  p.tick((t) => {
    const k = clamp((t - t0) / (t1 - t0));
    if (t < t0 - 0.05) { d.group.position.set(x0, 0, z0); d.group.rotation.y = dir; return; }
    if (k < 1) { d.want.walk = 1; d.group.position.set(lerp(x0, x1, k), 0, lerp(z0, z1, k)); d.group.rotation.y = dir; }
    else if (t < t1 + 1) { d.want.walk = 0; d.group.position.set(x1, 0, z1); if (turnAfter !== null) d.group.rotation.y = lerp(dir, turnAfter, smooth(t1, t1 + 0.6, t)); }
  });
}
export const cheerAll = (p, on = 1) => p.dinos.forEach((d) => (d.want.cheer = on));

/** Rex's cave: window on the right, moon or sun outside */
export function cave(p, night) {
  const c = p.prop("cave", 0, 0, 0, 1);
  c.traverse((o) => { o.castShadow = false; });
  p.shadowBox(6, 0, 0.5);
  if (night) {
    p.stars(70, [-6, 14, 1, 10, -16]);
    p.puff(4.9, 3.9, -9, 2.6, "#fff3c4", 0.95); p.puff(4.9, 3.9, -9.2, 5.4, "#aab4ff", 0.35, true);
  } else {
    p.puff(4.5, 3.6, -9, 6, "#fff3b0", 0.9);
    // sunbeam from the window
    const g = new THREE.CylinderGeometry(0.75, 1.9, 6.4, 24, 1, true);
    const m = new THREE.MeshBasicMaterial({ color: "#fff2b8", transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    const beam = p.add(new THREE.Mesh(g, m));
    beam.position.set(1.0, 1.05, -2.0); beam.quaternion.setFromUnitVectors(V(0, 1, 0), V(3.0, 2.6, -4.6).normalize());
    p.trash.push(g, m);
    p.tick((t) => { m.opacity = 0.075 + sin(t * 0.8) * 0.02; });
  }
  p.prop("fern", -3.9, 0.02, -1.7, 1.2); p.prop("rock", 3.9, -0.05, -1.4, 0.9, 1); p.prop("rock", -3.2, -0.05, -2.3, 0.7, 2);
  return c;
}

/** the toothbrush goes to and fro between Rex's hand and his teeth (amount 0..1) */
export function brushing(p, rex) {
  const brush = p.prop("toothbrush", 0, 0, 0, 0.92), st = { on: 1, brush, path: (t) => [sin(t * 7) * 0.15, 0.03] };
  const foam = [0, 1, 2, 3, 4, 5].map((i) => p.puff(0, 0, 0, 0.1, "#ffffff", 0.95));
  const tip = V(0, 0, 0), hand = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), m = new THREE.Matrix4();
  p.tick((t) => {
    const k = st.on, [bx, by] = st.path(t);
    rex.want.open = 0.3 * k;
    rex.b.handR.getWorldPosition(hand);
    rex.b.head.localToWorld(tip.set(lerp(-0.56, bx, k), lerp(0.0, by, k), lerp(0.66, 0.86 - Math.abs(bx) * 0.25, k)));
    Y.copy(tip).sub(hand).normalize(); // the handle points at the hand
    Z.set(-sin(rex.group.rotation.y), 0, -cos(rex.group.rotation.y)); // the bristles look at the teeth
    X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y);
    brush.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, Z));
    brush.position.copy(tip);
    foam.forEach((f, i) => { const a = (t * 0.8 + i / 6) % 1; f.position.copy(tip).add(X.set(sin(i * 2.4) * 0.16, -0.04 - a * 0.16, 0.06)); f.scale.setScalar((0.08 + 0.1 * sin(a * PI)) * (0.3 + k)); f.material.opacity = 0.95 * k * (1 - a * a); });
  });
  const old = rex.extra;
  rex.extra = (R, d, t) => { old?.(R, d, t); R("armR", -0.75 * st.on, 0, 0.25 * st.on + sin(t * 7) * 0.14 * st.on); R("armL", -0.2 * st.on); };
  return st;
}

/** sparkle around something small and precious */
export function shine(p, obj, dy = 0.2, size = 1.4, color = "#fff3b0", k = 1) {
  const g = p.puff(0, 0, 0, size, color, 0.4, true);
  g.material.depthTest = false; // the ground must not cut it in half
  const v = V(0, 0, 0);
  p.tick((t) => { obj.getWorldPosition(v); g.position.copy(v); g.position.y += dy; g.material.opacity = obj.visible ? (0.15 + sin(t * 2.2) * 0.07) * k : 0; });
  return g;
}

export const lamp = (p, x, y, z, k = 5) => { const l = new THREE.PointLight("#ffcf8a", k, 7, 1.6); l.position.set(x, y, z); p.add(l); return l; };

/** fix a thing to a dinosaur's bone at a place given in the model's own measures (call it before the first update) */
export function stick(d, bone, [x, y, z], thing) {
  d.group.updateWorldMatrix(true, true);
  d.b[bone].worldToLocal(d.body.localToWorld(thing.position.set(x, y, z)));
  d.b[bone].add(thing);
  return thing;
}

/** where a thing held in both hands is */
const l2 = V(0, 0, 0);
export function between(d, out, up = -0.24, front = 0.26) {
  d.b.handL.getWorldPosition(out); d.b.handR.getWorldPosition(l2);
  out.add(l2).multiplyScalar(0.5);
  const a = d.group.rotation.y;
  return out.add(l2.set(sin(a) * front, up, cos(a) * front));
}

/** food in front of Rex: he eats it piece by piece, or what the reader taps. items: [model, x, y, z, size, turn] */
export function feed(p, rex, items, { first = 1.8, gap = 1.9, again = 3 } = {}) {
  let next = first, busy = -9;
  const mouth = V(0, 0, 0), list = items.map(([name, x, y, z, s, turn = 0]) => ({ o: p.prop(name, x, y, z, s, turn), home: V(x, y, z), s, turn, t0: null }));
  const eat = (it) => { if (it.t0 !== null || p.t - busy < 0.7) return; it.t0 = busy = p.t; next = p.t + gap; it.crunch = false; };
  list.forEach((it) => p.tap(it.o, () => eat(it)));
  p.tick((t) => {
    if (t > next) { const it = list.find((i) => i.t0 === null); if (it) eat(it); else if (t - busy > again) list.forEach((i) => { i.t0 = null; i.back = t; }); }
    rex.b.head.localToWorld(mouth.set(0, 0.0, 0.72));
    for (const it of list) {
      const { o, home, s } = it;
      if (it.t0 === null) { o.visible = true; o.position.copy(home); o.rotation.set(0, it.turn, 0); o.scale.setScalar(max(0.001, s * smooth(0, 0.4, t - (it.back ?? -9)))); continue; }
      const k = clamp((t - it.t0) / 0.6);
      o.position.lerpVectors(home, mouth, k); o.position.y += sin(k * PI) * 0.45; o.rotation.x = k * 4;
      if (k >= 1 && !it.crunch) { it.crunch = true; o.visible = false; p.confetti(mouth, 5, 1.4); }
    }
    const u = t - busy;
    rex.want.open = u < 0.62 ? 1.2 : 0; rex.want.chew = u > 0.7 && u < 1.8 ? 1 : 0;
  });
  return list;
}

/** the lake: calm shiny water with stones and ferns around */
export function lake(p, x, z, rx, rz) {
  const geo = new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), mat = new THREE.MeshStandardMaterial({ color: "#4fbdf2", roughness: 0.12, metalness: 0.1, envMapIntensity: 2.2 });
  const sand = new THREE.MeshStandardMaterial({ color: "#ecd9a0", roughness: 0.95 });
  p.trash.push(geo, mat, sand);
  for (const [m, k, y] of [[sand, 1.07, 0.02], [mat, 1, 0.045]]) { const o = p.add(new THREE.Mesh(geo, m)); o.position.set(x, y, z); o.scale.set(rx * k, 1, rz * k); o.receiveShadow = true; }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2 + 0.3; if (sin(a) > 0.2) continue; p.prop(i % 3 ? "rock" : "fern", x + cos(a) * rx * 1.08, -0.04, z + sin(a) * rz * 1.1, i % 3 ? 0.35 + (i % 4) * 0.12 : 1.1, i); }
  const rings = [0, 1, 2].map((i) => { const g = new THREE.RingGeometry(0.94, 1, 48).rotateX(-PI / 2), m = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.4, depthWrite: false }); p.trash.push(g, m); const o = p.add(new THREE.Mesh(g, m)); return { o, m, i }; });
  p.tick((t) => rings.forEach(({ o, m, i }) => { const k = (t * 0.16 + i / 3) % 1; o.position.set(x + (i - 1) * rx * 0.45, 0.06, z + (i % 2 ? 0.3 : -0.3) * rz); o.scale.setScalar(0.2 + k * rz * 0.45); m.opacity = 0.35 * (1 - k); }));
}

/** a soft white bubble with something in it, and little ones leading down to who is thinking */
export function thought(p, x, y, z, from) {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 32, 20), mat = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
  p.trash.push(geo, mat);
  for (const [dx, dy, r] of [[0, 0, 1], [-0.95, -0.1, 0.72], [0.95, -0.05, 0.75], [-0.5, 0.5, 0.7], [0.55, 0.52, 0.72], [-0.45, -0.5, 0.65], [0.5, -0.5, 0.68]]) {
    const m = new THREE.Mesh(geo, mat); m.position.set(dx, dy, 0); m.scale.set(r, r, 0.1); g.add(m);
  }
  p.add(g).position.set(x, y, z);
  const dots = [0.12, 0.24, 0.38].map((k, i) => { const m = new THREE.Mesh(geo, mat); m.position.lerpVectors(from, g.position, k); m.scale.setScalar(0.07 + i * 0.05); return p.add(m); });
  p.tick((t) => {
    g.scale.setScalar(max(0.001, smooth(1.2, 1.9, t)) * (1 + sin(t * 1.4) * 0.015));
    dots.forEach((d, i) => d.scale.setScalar(max(0.001, (0.07 + i * 0.05) * smooth(0.5 + i * 0.25, 0.8 + i * 0.25, t))));
  });
  return g;
}

/** sleepy letters rising from whoever sleeps */
export const snore = (p, list, every = 1.5) => { let k = 0; p.tick((t) => { if (t > (k + 1) * every) { const d = list[k++ % list.length]; if (d.now.sleep > 0.6) p.hearts(d.headPos().add(V(0.2, 0.1, 0)), "z", 1); } }); };

/** the home of one of the friends, with a little flag on top */
export function home(p, x, z, s, flag, turn = 0) {
  const g = p.prop("den", x, -0.03, z, s, turn);
  if (flag) {
    const geo = new THREE.CylinderGeometry(0.04, 0.05, 1.3, 10), mat = new THREE.MeshStandardMaterial({ color: "#fff3d6" });
    p.trash.push(geo, mat);
    const pole = p.add(new THREE.Mesh(geo, mat)); pole.position.set(x, 3.05 * s + 0.6, z - 0.5 * s); pole.castShadow = true;
    const f = p.prop(flag, x + 0.04, 3.05 * s + 1.05, z - 0.5 * s, 1.7); f.rotation.z = PI / 2;
    p.tick((t) => { f.rotation.y = sin(t * 2.4 + x) * 0.35; });
  }
  return g;
}
