// Choosing Frida's new face: the three heads of blender/faces.py side by side. `npm run heads` -> out/frida-pead.html (one file)
import { Page, createStage } from "./stage.js";
import { clamp } from "./princess.js";
import { load, prop } from "./models.js";
import { sound } from "./sound.js";
import { V } from "./places.js";
import day from "../models.glb";
import heads from "../models-heads.glb";

const NAMES = ["fridaA", "fridaB", "fridaC"], HEAD = { fridaC: 1.12 };
let pick = -1; // which one is close up, -1 = all
const PAGES = {
  heads() {
    const p = new Page("pink").meadow({ seed: 3, castle: [0, 0, -11.5, 1.12] });
    p.shadowBox(5);
    p.lift = 0.06;
    const girls = NAMES.map((n, i) => {
      const f = p.girl(n, { x: (i - 1) * 1.25, z: 0.6, turn: (1 - i) * 0.12, crown: false, seed: 3 + i * 1.7, onTap: () => { choose(i); return false; } });
      f.voice = 1;
      f.crown = prop("crownFrida"); f.wear(f.crown);
      const k = HEAD[n] ?? 1; f.crown.position.multiplyScalar(k); f.crown.scale.multiplyScalar(k);
      p.jewels(f.crown, 2);
      return f.arms("dress", i === 1 ? "wave" : "dress").snap();
    });
    // close up she goes through her faces: smile, wave, laugh, "oh!", talk
    let was = -2, since = 0;
    const cam = [0, 1.45, 8, 0, 0.95, 0], to = [...cam];
    p.tick((t, dt) => {
      if (pick !== was) { was = pick; since = t; girls.forEach((g, i) => g.set({ laugh: 0, wow: 0, talk: 0, sad: 0 }).arms("dress", i === pick || pick < 0 ? "wave" : "dress")); if (pick >= 0) { girls[pick].hop(0.2); p.hearts(girls[pick].headPos(), "❤️", 3); } }
      const k = t - since, wide = Math.max(1, 1.5 / (innerWidth / innerHeight));
      if (pick < 0) { to.splice(0, 6, 0, 1.4, 5.3 * wide, 0, 0.95, 0); const g = girls[Math.floor(t / 2.5) % 3]; if (t % 2.5 < 0.03) g.hop(0.2); g.set({ laugh: t % 2.5 < 1.4 ? 0.8 : 0 }); }
      else {
        const g = girls[pick], x = g.at.x, step = k % 11;
        to.splice(0, 6, x + 0.15, 1.38, 0.6 + 2.5 * Math.max(1, wide * 0.8), x, 1.2, 0.6);
        g.set({ laugh: step > 2.5 && step < 4.5 ? 1 : 0, wow: step > 5.2 && step < 6.6 ? 1 : 0, talk: step > 7.2 && step < 9.2 ? 1 : 0 }).arms(step > 5.2 && step < 6.6 ? "up" : "dress", step < 2.5 || step > 7.2 ? "wave" : step > 5.2 && step < 6.6 ? "up" : "dress");
      }
      const e = clamp(dt * 4); for (let i = 0; i < 6; i++) cam[i] += (to[i] - cam[i]) * e;
      girls.forEach((g) => { g.look = V(cam[0], cam[1], cam[2]); });
      p.camera = { from: cam, to: null, dur: 1, fov: 32 };
    });
    return p.cam(cam, null);
  },
};
globalThis.STAGE3D = createStage(PAGES);
globalThis.choose = function choose(i) {
  pick = i;
  if (i >= 0) sound.giggle(1); else sound.chime();
  document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("on", Number(b.dataset.i) === i));
};
document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); choose(Number(b.dataset.i)); }));
Promise.all([load(day), load(heads)]).then(() => STAGE3D.show(0, document.getElementById("stage")));
