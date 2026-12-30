// Contact sheets of a book: [BOOK=newtooth] node shots.mjs [out dir] [page numbers...]. Each page at 1, 4, 8 and 14 seconds.
import { chromium } from "../node_modules/playwright/index.mjs";
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
const out = process.argv[2] || "out/shots", only = process.argv.slice(3).map(Number), TIMES = (process.env.TIMES || "1,4,8,14").split(",").map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: (process.env.CHROMIUM_GPU_ARGS || "").split(" ").filter(Boolean) });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
page.on("pageerror", (e) => console.log("ERROR", e.message));
page.on("console", (m) => ["error", "warning"].includes(m.type()) && !/sticker|ERR_FILE|GPU stall/.test(m.text()) && console.log(m.type(), m.text()));
await page.goto(pathToFileURL(path.resolve(`../web/${process.env.BOOK || "party"}.html`)).href);
await page.waitForTimeout(2500);
const n = await page.evaluate(() => window.__book.pages);
const sheet = await browser.newPage({ viewport: { width: 1500, height: 100 } });
for (const i of only.length ? only : [...Array(n).keys()]) {
  await page.evaluate((i) => window.__book.go(i), i);
  await page.waitForTimeout(1300 + ((await page.evaluate((i) => MOTION.introSeconds(i), i)) + 1) * 1000);
  const pics = [];
  for (const t of TIMES) {
    await page.evaluate((t) => STAGE3D.skip(t), t);
    await page.waitForTimeout(80);
    pics.push((await page.screenshot({ type: "jpeg", quality: 88 })).toString("base64"));
  }
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;background:#222;gap:4px">${pics.map((p) => `<img style="width:100%" src="data:image/jpeg;base64,${p}">`).join("")}`);
  await sheet.screenshot({ path: `${out}/p${String(i).padStart(2, "0")}.jpg`, type: "jpeg", quality: 80, fullPage: true });
}
console.log("gpu:", await page.evaluate(() => { const g = STAGE3D.renderer.getContext(), e = g.getExtension("WEBGL_debug_renderer_info"); return e && g.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
await browser.close();
