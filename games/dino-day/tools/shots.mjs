// Screenshots of the whole game in three screen sizes, with contact sheets, and what every place costs to draw.
//   node tools/shots.mjs [--out shots] [--days 1,5] [--areas valley,jungle] [--sizes tablet,portrait,phone,phoneup]
//                        [--no-days] [--no-areas] [--no-ui] [--no-cost] [--root <game folder>] [--url <running game>] [--headed]
// Writes out/<out>/<size>/*.jpg, out/<out>/sheet-*.jpg and out/<out>/cost.json. Without --days/--areas/... everything is taken.
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { AREA_NAMES, GAME_DIR, SAVE, arg, openBrowser, openGame, startServer, watch } from './bot.mjs';

const SIZES = { tablet: [1180, 820], portrait: [820, 1180], phone: [844, 390], phoneup: [390, 844] };
const sizes = String(arg('sizes') || 'tablet,portrait,phone').split(',').filter((s) => SIZES[s]);
const list = (v) => (v ? String(v).split(',') : null);
const pickDays = list(arg('days'));
const pickAreas = list(arg('areas'));
const some = !!(pickDays || pickAreas);
const DAYS = pickDays ? pickDays.map(Number) : some || arg('no-days') ? [] : [...Array.from({ length: 16 }, (_, i) => i + 1), 101, 102];
const AREAS = pickAreas || (some || arg('no-areas') ? [] : AREA_NAMES);
const withUi = !some && !arg('no-ui');
const withCost = AREAS.length > 0 && !arg('no-cost');

const root = path.resolve(arg('root') || GAME_DIR);
const out = path.join(GAME_DIR, 'out', String(arg('out') || 'shots'));
for (const s of sizes) fs.mkdirSync(path.join(out, s), { recursive: true });

const server = arg('url') ? null : await startServer(root);
const url = arg('url') || server.url;
const browser = await openBrowser({ headed: !!arg('headed') });
const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
const log = watch(page);
const sheets = { areas: [], days: [], ui: [] };
let code = 0;

// one moment in every size: the camera jumps to where it would settle, then the page draws a few frames
async function shoot(sheet, name, label = name) {
  // screen fades run on the real clock while the robot plays much faster
  await page.waitForFunction(() => Number(getComputedStyle(document.getElementById('fade')).opacity) < 0.02, null, { timeout: 4000 }).catch(() => {});
  for (const s of sizes) {
    const [width, height] = SIZES[s];
    await page.setViewportSize({ width, height });
    await page.evaluate(async () => {
      const g = window.__game;
      if (!g.camOverride) g.snapCamera();
      for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    });
    await page.screenshot({ path: path.join(out, s, `${name}.jpg`), type: 'jpeg', quality: 88 });
  }
  if (!sheets[sheet].some((x) => x.name === name)) sheets[sheet].push({ name, label });
}

let where = '';
await page.exposeFunction('__moment', async (what) => {
  if (where && what === 'wardrobe') return; // the valley shows it already
  await shoot(where ? 'days' : 'ui', where ? `${where}-${what}` : what);
  console.log(`  ${where || 'valley'} ${what}`);
});
await page.exposeFunction('__click', (x, y) => page.mouse.click(x, y));
const moments = (on) => page.evaluate((o) => (window.__bot.moment = o ? window.__moment : null), on);

async function contactSheet(kind, cols) {
  if (!sheets[kind].length) return;
  const p = await browser.newPage({ viewport: { width: 1600, height: 300 } });
  for (const s of sizes) {
    const n = SIZES[s][0] < SIZES[s][1] && kind !== 'days' ? cols + 2 : cols;
    const html = `<style>body{margin:8px;background:#222;display:grid;gap:8px;grid-template-columns:repeat(${n},1fr);font:16px sans-serif;color:#fff}img{width:100%;display:block}</style>`
      + sheets[kind].map((x) => `<div>${x.label}<img src="${s}/${x.name}.jpg"></div>`).join('');
    const file = path.join(out, `.sheet-${s}.html`);
    fs.writeFileSync(file, html);
    await p.goto(pathToFileURL(file).href);
    await p.screenshot({ path: path.join(out, `sheet-${kind}-${s}.jpg`), type: 'jpeg', quality: 82, fullPage: true });
    fs.rmSync(file);
  }
  await p.close();
}

try {
  await openGame(page, url);
  await page.addStyleTag({ content: '.lk-pop { display: none !important }' }); // the album's "new sticker" note covers the HUD
  console.log(`${server ? root : url} -> ${out}\nGPU: ${await page.evaluate(() => window.__bot.gpu())}`);

  if (withUi) {
    await page.waitForTimeout(1200);
    await shoot('ui', 'title');
    await page.evaluate(() => window.__bot.goHub());
    await page.waitForTimeout(600);
    await shoot('ui', 'valley');
    await moments(true);
    for (const c of ['photo', 'book', 'map', 'wardrobe', 'pet', 'eggs']) {
      const why = await page.evaluate((n) => window.__bot.hub(n), c);
      if (why) console.log(`  valley ${c}: ${why}`);
    }
    await moments(false);
  }

  for (const id of DAYS) {
    where = id > 100 ? `mini${id}` : `day${String(id).padStart(2, '0')}`;
    await moments(true);
    const res = await page.evaluate(async (d) => ((await window.__bot.startDay(d)) ? window.__bot.play() : { why: 'did not start' }), id);
    if (!res.finished) {
      code = 1;
      console.log(`  ${where} NOT FINISHED: ${res.why}`);
    }
  }
  where = '';
  await moments(false);

  if (AREAS.length) await page.addStyleTag({ content: '#subtitle { display: none }' });
  for (const a of AREAS) {
    await page.evaluate((n) => window.__bot.showArea(n), a);
    await page.evaluate(() => window.__bot.run(1.5));
    await shoot('areas', `area-${a}`, a);
  }
  await contactSheet('ui', 4);
  await contactSheet('days', 4);
  await contactSheet('areas', 4);

  if (withCost) {
    // a tablet draws two pixels for every point; the shadow pass is counted in "all" but not in "main"
    const p = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
    await openGame(p, url, { save: SAVE });
    const cost = [];
    for (const a of AREAS) {
      await p.evaluate((n) => window.__bot.showArea(n), a);
      await p.evaluate(() => window.__bot.run(0.5));
      cost.push({ area: a, ...(await p.evaluate(() => window.__bot.measure())) });
    }
    await p.close();
    console.log('\nworst of five spots, 1180x820 at 2x. all = with the shadow pass, main = without. Budget: 350k triangles, 220 calls (all)');
    console.log('area        triangles all   main     calls all  main   frame ms  worst');
    for (const c of cost) {
      const over = c.tris > 350000 || c.calls > 220;
      console.log(`${c.area.padEnd(11)} ${String(c.tris).padStart(10)} ${String(c.mainTris).padStart(9)}   ${String(c.calls).padStart(9)} ${String(c.mainCalls).padStart(5)}   ${c.ms.toFixed(1).padStart(7)} ${c.worst.toFixed(1).padStart(6)}${over ? '  OVER BUDGET' : ''}`);
    }
    fs.writeFileSync(path.join(out, 'cost.json'), JSON.stringify(cost, null, 1));
  }
} catch (e) {
  code = 1;
  console.log(`FAIL ${e.message}`);
} finally {
  await browser.close();
  if (server) await server.close();
}
for (const e of log.list) console.log(`${e.kind}: ${e.text}`);
process.exit(code);
