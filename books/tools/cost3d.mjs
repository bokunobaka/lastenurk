// What the 3D pages cost to draw: triangles of the picture + of the shadow map, draw calls, and the heaviest models.
//   node tools/cost3d.mjs [book ...]     (books: v2 dino party newtooth egg camp meet sleepover kinder elves winter zoo beach funfair doctor tooth; default all)
//   SEEN=file.json = instead measure how big (px per metre) every model gets at its nearest; pack.mjs thins the models by that
//   TOP=12 = how many models to list; PAGES=3,5 = only these; JSON=file writes the numbers down
import { chromium } from "playwright";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
const ALL = ["v2", "elves", "winter", "zoo", "beach", "funfair", "doctor", "tooth", "dino", "party", "newtooth", "egg", "camp", "meet", "sleepover", "kinder", "goodnight", "angry"];
const books = process.argv.length > 2 ? process.argv.slice(2) : ALL, TOP = Number(process.env.TOP ?? 12), SEEN = process.env.SEEN, only = process.env.PAGES?.split(",").map(Number);
const web = process.env.WEB ?? fileURLToPath(new URL("../web/", import.meta.url));
const browser = await chromium.launch({ args: (process.env.CHROMIUM_GPU_ARGS || "").split(" ").filter(Boolean) });
const all = {}, seenAll = SEEN && existsSync(SEEN) ? JSON.parse(readFileSync(SEEN, "utf8")) : {};
for (const book of books) {
  const page = await browser.newPage({ viewport: { width: 1376, height: 1032 } }); // the biggest iPad
  page.on("pageerror", (e) => console.log("ERROR", e.message));
  await page.goto(pathToFileURL(`${web}/${book}.html`).href);
  await page.waitForTimeout(2500);
  const n = await page.evaluate(() => window.__book.pages), rows = [], models = new Map();
  for (let i = 0; i < n; i++) {
    if (only && !only.includes(i)) continue;
    await page.evaluate((i) => window.__book.go(i), i);
    await page.waitForTimeout(1500);
    const r = await page.evaluate((seen) => {
      const S = STAGE3D, R = S.renderer, info = R.info, list = {};
      info.autoReset = false;
      const max = { all: 0, shadow: 0, calls: 0 }, near = {};
      // how big a metre of each model gets on the screen (CSS px), at the nearest corner of it that is in the picture
      const v = S.cam.position.clone(), M = S.page.scene.matrixWorld.clone(), I = M.clone(), h = innerHeight;
      const measure = () => {
        const f = h / 2 / Math.tan((S.cam.fov * Math.PI) / 360);
        S.page.scene.traverseVisible((o) => {
          const name = o.isMesh && o.userData.model;
          if (!name) return;
          const p = o.geometry.attributes.position, step = Math.max(1, (p.count / (o.isInstancedMesh ? 12 : 300)) | 0);
          for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) {
            M.copy(o.matrixWorld);
            if (o.isInstancedMesh) { o.getMatrixAt(c, I); M.multiply(I); }
            const e = M.elements, size = (b) => Math.hypot(...b.matrixWorld.elements.slice(0, 3));
            const s = o.isSkinnedMesh ? Math.max(...o.skeleton.bones.map(size)) : Math.hypot(e[0], e[1], e[2]) / o.userData.unit;
            for (let i = 0; i < p.count; i += step) {
              if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(p, i);
              v.applyMatrix4(M).applyMatrix4(S.cam.matrixWorldInverse);
              const z = -v.z;
              v.applyMatrix4(S.cam.projectionMatrix);
              if (z < 0.1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue;
              near[name] = Math.max(near[name] ?? 0, (s * f) / z);
            }
          }
        });
      };
      for (const t of seen ? [0.3, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 17, 20] : [1, 4, 8, 14]) {
        info.reset(); S.skip(t);
        const all = info.render.triangles, calls = info.render.calls;
        R.shadowMap.enabled = false; info.reset(); S.skip(t);
        if (seen) measure();
        const pic = info.render.triangles; R.shadowMap.enabled = true;
        if (all > max.all) Object.assign(max, { all, shadow: all - pic, calls });
      }
      const direct = R.renderBufferDirect;
      R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
        const n = info.render.triangles;
        direct.call(this, camera, scene, geometry, material, object, group);
        if (object.isMesh) (list[object.userData.model ?? "(made in js)"] ??= { tris: 0 }).tris += info.render.triangles - n;
      };
      S.skip(0);
      R.renderBufferDirect = direct;
      info.autoReset = true;
      return { ...max, list, near };
    }, !!SEEN);
    rows.push({ page: i, all: r.all, shadow: r.shadow, calls: r.calls });
    for (const [k, v] of Object.entries(r.near)) seenAll[k] = Math.max(seenAll[k] ?? 0, Math.round(v));
    for (const [k, v] of Object.entries(r.list)) {
      const m = models.get(k) ?? models.set(k, { tris: 0, pages: 0, max: 0, px: 0 }).get(k);
      m.tris += v.tris; m.pages++; m.max = Math.max(m.max, v.tris); m.px = Math.max(m.px, v.px);
    }
  }
  all[book] = rows;
  const K = (x) => `${Math.round(x / 1000)}k`;
  console.log(`\n${book}: ${K(rows.reduce((a, r) => a + r.all, 0) / rows.length)} on average, most ${K(Math.max(...rows.map((r) => r.all)))}`);
  console.log(rows.map((r) => `p${r.page} ${K(r.all)} (shadow ${K(r.shadow)}, ${r.calls} calls)`).join("\n"));
  for (const [k, m] of [...models].sort((a, b) => b[1].tris - a[1].tris).slice(0, TOP)) console.log(`   ${k.padEnd(22)} ${K(m.tris / m.pages).padStart(6)} a page, on ${m.pages}, up to ${K(m.max)}`);
  await page.close();
}
if (SEEN) writeFileSync(SEEN, JSON.stringify(Object.fromEntries(Object.entries(seenAll).sort()), null, 1) + "\n");
if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(all));
await browser.close();
