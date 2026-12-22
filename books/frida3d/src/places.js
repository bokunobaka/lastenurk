// Where things are on the models (numbers told by the Blender files) and small sets that several pages share.
import * as THREE from "three";
import { prop, many, tint, snowy } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { groundMesh, LIGHT } from "./stage.js";

const { sin, cos, PI } = Math;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FLAGS = [[0, 9.92, -1.75], [-3.5, 7.9, -0.98], [3.5, 7.9, -0.98], [-1.72, 7.2, -0.2], [1.72, 7.2, -0.2], [-2.5, 8.05, -3.0], [2.5, 8.05, -3.0], [1.0, 8.7, -1.45]];
export const SLIDE = [[-2.9, 3.6], [-2.45, 3.6], [-2.05, 3.42], [-1.2, 2.74], [-0.35, 2.12], [0.45, 1.72], [1.25, 1.16], [2.05, 0.64], [2.7, 0.42], [3.2, 0.36], [3.6, 0.35]];
export const PLUMS = [[-3.0, 4.0, 0.3], [-2.45, 5.0, 0.6], [-1.5, 5.4, 0.8], [-0.6, 4.6, 1.0], [0.3, 5.3, 1.0], [1.2, 4.9, 0.9], [2.1, 5.2, 0.7], [2.9, 4.5, 0.4], [-3.2, 3.2, 0.0], [3.2, 3.7, 0.0], [0.0, 3.8, 0.8], [-0.5, 3.2, 0.4], [0.45, 3.1, 0.4], [-2.5, 4.35, 0.6], [2.4, 4.3, 0.6], [-0.4, 5.75, 0.6]];
export const ALL = ["mia", "lenna", "frida", "eliise", "kertu"];
export const COLOUR = { frida: "#ff9fd0", mia: "#9ed6ff", lenna: "#a8e8a2", eliise: "#cdb0ff", kertu: "#ffe27a", uku: "#8fc8ff" };
const WINDOW = [2.5, 2.15, -2.6];

/** go from a to b between two moments, facing the way; then turn to `after` */
export function walk(p, d, [x0, z0], [x1, z1], t0, t1, { after = null, run = 0, back = false } = {}) {
  const dir = Math.atan2(x1 - x0, z1 - z0);
  p.tick((t) => {
    if (t < t0 - 0.05) { d.group.position.set(x0, 0, z0); d.group.rotation.y = back ? after ?? dir : dir; return; }
    if (t > t1 + 1.2) return;
    const k = clamp((t - t0) / (t1 - t0)), e = k < 1 ? lerp(k, smooth(0, 1, k), 0.35) : 1;
    d.group.position.set(lerp(x0, x1, e), 0, lerp(z0, z1, e));
    d.want[run ? "run" : "walk"] = k > 0 && k < 1 ? 1 : 0;
    d.group.rotation.y = after !== null && t > t1 ? lerp(dir, after, smooth(t1, t1 + 0.5, t)) : dir;
  });
}

/** a room from the box "roomX": sky and treetops behind the window, curtains in a colour, a sunbeam */
export function room(p, name, { curtain = "#ffb3d6", closed = false, snow = false } = {}) {
  const c = p.prop(name);
  c.traverse((o) => { o.castShadow = false; });
  p.shadowBox(5.6, 0, 0.6);
  if (curtain) { const k = p.prop(closed ? "curtainsClosed" : "curtains"); p.trash.push(...tint(k, curtain)); p.curtains = k; }
  const dark = /Night|Evening/.test(p.light);
  const [x, y] = WINDOW;
  if (snow) winterView(p, dark);
  if (dark) {
    p.stars(80, [-4, 13, 0, 11, -17], 0.3);
    if (snow) p.moon(x + 2.1, y + 1.75, -12, 0.7); else p.moon(x + 1.5, y + 1.6, -10, 1.25);
  } else if (snow) {
    if (!closed) p.sunSprite = p.puff(x + 3.4, y + 2.2, -20, 5, "#fff3c8", 0.7);
  } else {
    p.add(many("tree", [[1.5, -2.6, -12, 1.3], [4.4, -2.9, -13, 1.5, 2], [7.2, -2.4, -12, 1.2, 1]]));
    p.add(many("treePink", [[3, -2.7, -10.5, 1.1], [6, -2.9, -11, 1.2, 2]]));
    p.sunSprite = p.puff(x + 1.1, y + 1.5, -9, 3.4, "#fff3b0", 0.8);
    if (!closed) {
      const g = new THREE.CylinderGeometry(0.6, 1.6, 6, 28, 1, true), col = g.attributes.position.array.map((v, i, a) => (a[i - (i % 3) + 1] > 0 ? 1 : 0)); // fades out towards the floor
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const m = new THREE.MeshBasicMaterial({ color: "#fff2c4", vertexColors: true, transparent: true, opacity: 0.02, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
      for (const w of [1, 0.88, 0.75, 0.6, 0.45]) { // one in another: soft edges
        const beam = p.add(new THREE.Mesh(g, m));
        beam.position.set(x - 1.5, y - 1.0, -0.4); beam.quaternion.setFromUnitVectors(V(0, 1, 0), V(3.0, 2.3, -4.4).normalize()); beam.scale.set(w, 1, w);
      }
      p.trash.push(g, m);
      p.tick((t) => { m.opacity = 0.02 + sin(t * 0.8) * 0.004; });
    }
  }
  return c;
}

/** what is behind the window in the winter books: white hills, spruces, houses with lights, falling snow. The ground is at y 0.2 */
function winterView(p, dark) {
  const g = groundMesh(LIGHT[dark ? "snowNight" : "snow"].ground);
  p.trash.push(g.geometry, g.material);
  g.position.set(0, 0.2, -20.6); g.receiveShadow = false;
  p.add(g);
  p.add(snowy(many("spruce", [[2.6, 0.1, -13, 0.85], [6.6, 0.1, -12, 1.0, 2], [9.6, 0.1, -14, 1.2, 1], [-0.6, 0.1, -14, 1.1, 3], [-4, 0.1, -13, 1.1, 4], [12, 0.1, -13, 1, 1]], { shadow: false })));
  for (const [n, x, z, a] of [["houseMia", 4.4, -17, 0.1], ["houseLenna", 9.4, -19, -0.2], ["houseKertu", 0.4, -19, 0.2]]) {
    snowy(p.prop(n, x, 0.15, z, 1.0, a)).traverse((o) => { o.castShadow = false; });
    if (dark) p.puff(x, 1.1, z + 1.6, 2.6, "#ffcf80", 0.5, true);
  }
  p.snowfall(150, [-3, 13, 0.3, 5, -10, -3.2], 0.1);
}

/** flames for candles: list of [x, y, z] in the parent's coordinates */
export function flames(p, parent, list, s = 0.05) {
  list.forEach(([x, y, z], i) => {
    const a = p.puff(x, y + s * 0.9, z, 1, "#ffb648", 0.95), b = p.puff(x, y + s * 0.7, z, 1, "#fff6cf", 1), g = p.puff(x, y + s, z, 1, "#ffb45e", 0.28, true);
    parent.add(a, b, g);
    p.tick((t) => {
      const w = 1 + sin(t * 13 + i * 2) * 0.1 + sin(t * 23 + i) * 0.06;
      a.scale.set(s * 1.5, s * 3.2 * w, 1); b.scale.set(s * 0.8, s * 1.7 * w, 1); g.scale.setScalar(s * 11 * w);
      a.position.x = x + sin(t * 5 + i) * s * 0.08;
    });
  });
}

/** steam over something warm */
export function steam(p, x, y, z, n = 4) {
  for (let i = 0; i < n; i++) {
    const m = p.puff(x, y, z, 0.1, "#ffffff", 0);
    p.tick((t) => { const k = (t * 0.32 + i / n) % 1; m.position.set(x + sin(k * 5 + i * 2) * 0.06 + (i - (n - 1) / 2) * 0.07, y + k * 0.55, z); m.scale.setScalar(0.1 + k * 0.26); m.material.opacity = 0.4 * sin(k * PI); });
  }
}

/** a bed with a girl in it, asleep or not yet */
export function bed(p, x, y, z, name, { s = 1, colour = COLOUR[name], girl = true, sleep = 1, turn = 0, blanket = true } = {}) {
  const g = p.add(new THREE.Group());
  g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = turn;
  g.add(prop("bed"));
  let b = null;
  if (blanket) {
    b = prop("blanket");
    p.trash.push(...tint(b, colour));
    g.add(b);
  }
  let d = null;
  if (girl) {
    d = p.girl(`${name}Pj`, { onTap: (q) => { sleepy(p, q); return false; } }).lie(name === "uku" ? 0.25 : 0.52, 0.735, 0.02, 0.32).snap({ sleep });
    d.arms(() => [0.2, 0.74, 0.2]).snap();
    g.add(d.group);
    p.tick((t) => { if (b) b.scale.y = 1 + 0.025 * sin((t + d.seed) * 1.5) * d.now.sleep; });
  }
  return { group: g, blanket: b, girl: d };
}
/** a sleeping girl who is tapped: one eye opens, she smiles, sleeps on */
export function sleepy(p, d) {
  if (d.want.sleep < 0.5) { d.set({ laugh: 1 }); p.at(p.t + 1, () => d.set({ laugh: 0 })); return; }
  const t0 = p.t;
  p.hearts(d.headPos(), "z", 2);
  const old = d.extra;
  d.extra = (R, me, t) => { old?.(R, me, t); const k = sin(clamp((t - t0) / 1.4) * PI); if (k > 0.45) { for (const n of ["eyeL", "whiteL", "lashL"]) me.b[n].scale.set(1, 0.35 + 0.65 * k, 1); me.b.shutL.scale.setScalar(0.001); } if (t - t0 > 1.5) d.extra = old; };
}
/** Z z z floating up */
export function zzz(p, x, y, z, s = 0.4, every = 1.5) {
  let next = 0.8;
  p.tick((t) => { if (t > next) { next = t + every; p.floatUp("Z", V(x, y, z), s); } });
}
/** a ring of girls' names in a row: [[name, x, z, turn]...] with the light models */
export function row(p, list, opts = {}) { return Object.fromEntries(list.map(([n, x, z, turn = 0]) => [n, p.girl(n, { x, z, turn, lo: true, ...opts })])); }
