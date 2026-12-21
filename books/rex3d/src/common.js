// Things more than one Rex book needs.
import * as THREE from "three";
import { smooth, lerp, clamp } from "./dino.js";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { sin } = Math;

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
