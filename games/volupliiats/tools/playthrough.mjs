// Tries the built game in Chromium like a child would (npm run build first; uses the Playwright in books/): every brush, stamps, bucket, undo and
// redo, many fingers, a palm and a pencil, the magic on every hard case and every way of living, the album with reload, delete and export,
// turning the device, a full and a blocked storage, offline, both languages.   node tools/playthrough.mjs [folder for pictures]
import fs from 'node:fs';
import path from 'node:path';
import { serve, chromium, gpu, VIEWS } from './shots.mjs';

const out = process.argv[2];
if (out) fs.mkdirSync(out, { recursive: true });
// the same folders as on the site, for the 🏠 button
const root = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'vp-'));
fs.cpSync(path.resolve(import.meta.dirname, '../dist'), path.join(root, 'games/volupliiats'), { recursive: true });
fs.writeFileSync(path.join(root, 'index.html'), '<title>landing</title>');
const site = await serve(root), home = `${site.url}games/volupliiats/`;
const browser = await chromium().launch({ args: gpu() });
let failed = 0;
const errors = [];
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra !== '' ? `  [${extra}]` : ''}`);
  if (!ok) failed++;
};
async function open(ctx, query = '') {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errors.push(m.text()));
  await page.goto(home + query);
  await page.waitForFunction(() => window.__vp);
  return page;
}
const shot = (page, name) => out && page.screenshot({ path: `${out}/${name}.png` });
const ink = (page) => page.evaluate(() => {
  const { data } = __vp.studio.small(256);
  let n = 0, h = 7;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 20) (n++, (h = (h * 31 + data[i] + data[i + 1] * 3 + data[i + 2] * 7 + i) % 1000003));
  return { n, h };
});
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
// touches through the browser itself, so that pointer events, capture and touch-action are real
async function touches(page) {
  const cdp = await page.context().newCDPSession(page);
  return (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([id, x, y, r = 12]) => ({ id, x, y, radiusX: r, radiusY: r })) });
}
const at = async (page, x, y) => {
  const b = await page.locator('#ink').boundingBox();
  return [b.x + (b.width * x) / 100, b.y + (b.height * y) / 100];
};
const magic = async (page, ms = 1500) => {
  await page.locator('#magicBtn').tap();
  await page.waitForTimeout(ms);
};
const back = (page) => page.locator('#backBtn').tap();

// ---------- drawing ----------
const ctx = await browser.newContext(VIEWS.ipad);
let page = await open(ctx);
await shot(page, 'title');
await page.locator('#drawBtn').tap();
await page.waitForFunction(() => __vp.cur);
check('opens on empty paper', (await ink(page)).n === 0);
const touch = await touches(page);
const strokeAt = async (id, pts) => {
  const p = await Promise.all(pts.map(([x, y]) => at(page, x, y)));
  await touch('touchStart', [[id, ...p[0]]]);
  for (let i = 1; i < p.length; i++) for (let k = 1; k <= 5; k++) await touch('touchMove', [[id, p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / 5, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / 5]]);
  await touch('touchEnd', []);
};
const tools = ['marker', 'crayon', 'rainbow', 'glitter', 'fur', 'feet'];
let was = await ink(page);
for (const [i, b] of tools.entries()) {
  await page.locator(`.tool[data-id=${b}]`).tap();
  await page.locator(`.colour`).nth(i).tap(); // for the rainbow this goes back to a pen, so choose it again
  if (b === 'rainbow') await page.locator(`.tool[data-id=${b}]`).tap();
  await strokeAt(1, [[8, 10 + i * 14], [30, 14 + i * 14], [48, 8 + i * 14]]);
  const [x, y] = await at(page, 60, 10 + i * 14);
  await touch('touchStart', [[1, x, y]]);
  await touch('touchEnd', []);
  const now = await ink(page);
  check(`brush ${b}: line and dot`, now.n > was.n + 40, now.n - was.n);
  was = now;
}
check('one undo step per stroke', (await page.evaluate(() => __vp.studio.hist.done.length)) === 12);
await shot(page, 'brushes');
await page.locator('.tool[data-id=fill]').tap();
await page.locator('.colour[data-id=yellow]').tap();
await page.touchscreen.tap(...(await at(page, 80, 50)));
let now = await ink(page);
check('bucket fills the paper', now.n > 256 * 192 * 0.97, now.n);
const full = now;
await page.locator('#undoBtn').tap();
check('undo of the bucket', (await ink(page)).h === was.h);
await page.locator('#redoBtn').tap();
check('redo of the bucket', (await ink(page)).h === full.h);
await page.locator('#undoBtn').tap();
await page.locator('.tool[data-id=stamp]').tap();
for (let i = 0; i < 12; i++) {
  await page.locator('.stamp').nth(i).tap();
  await page.touchscreen.tap(...(await at(page, 66 + (i % 4) * 9, 20 + Math.floor(i / 4) * 28)));
  await page.waitForTimeout(150);
}
now = await ink(page);
check('twelve stamps', (await page.evaluate(() => __vp.studio.marks.stamps.length)) === 12 && now.n > was.n + 2500, now.n - was.n);
await shot(page, 'stamps');
await page.locator('.tool[data-id=eraser]').tap();
await page.locator('.size').nth(2).tap();
await strokeAt(1, [[5, 5], [55, 90]]);
check('eraser', (await ink(page)).n < now.n);
let steps = 0;
while (await page.locator('#undoBtn').isEnabled()) (await page.locator('#undoBtn').tap(), steps++);
check('undo back to empty paper', (await ink(page)).n === 0, `${steps} steps`);
while (await page.locator('#redoBtn').isEnabled()) await page.locator('#redoBtn').tap();
check('redo everything', (await ink(page)).n > 1000);

// ---------- fingers, palm, pencil ----------
await page.evaluate(() => __vp.fresh());
await page.locator('.tool[data-id=marker]').tap();
await page.locator('.size').nth(1).tap();
{
  const P = async (list) => Promise.all(list.map(async ([id, x, y, r]) => [id, ...(await at(page, x, y)), r]));
  await touch('touchStart', await P([[1, 10, 20], [2, 10, 50], [3, 10, 80]]));
  for (let i = 1; i <= 10; i++) await touch('touchMove', await P([[1, 10 + i * 8, 20], [2, 10 + i * 8, 50], [3, 10 + i * 8, 80]]));
  await touch('touchEnd', []);
  const f = await page.evaluate(async () => {
    const { data, w, h } = __vp.studio.small(256);
    return Array.from({ length: h }, (_, y) => data[(y * w + (w >> 1)) * 4 + 3] > 60).join('').replace(/(true)+/g, 'X').replace(/(false)+/g, '.');
  });
  check('three fingers, three separate lines', f === '.X.X.X.', f);
  check('… and one undo step', (await page.evaluate(() => __vp.studio.hist.done.length)) === 1);
  const n0 = (await ink(page)).h;
  // a resting palm: wide touches, and small ones that do not move
  await touch('touchStart', await P([[1, 80, 90, 60], [2, 70, 92, 14]]));
  await page.waitForTimeout(900);
  await touch('touchEnd', []);
  check('a resting palm leaves nothing', (await ink(page)).h === n0);
  await touch('touchStart', await P([[1, 85, 92, 14]]));
  for (let i = 1; i <= 6; i++) await touch('touchMove', await P([[1, 85, 92, 14], [2, 20 + i * 5, 35]].slice(0, 2)));
  await touch('touchEnd', []);
  check('drawing goes on beside a resting hand', (await ink(page)).h !== n0);
  // a pencil: pressure, and the hand that came a moment before is taken back
  const pen = await page.evaluate(async () => {
    const s = document.getElementById('sheet'), r = document.getElementById('ink').getBoundingClientRect(), st = __vp.studio;
    const ev = (type, id, x, y, o) => s.dispatchEvent(new PointerEvent(type, { pointerId: id, bubbles: true, cancelable: true, clientX: r.left + (r.width * x) / 100, clientY: r.top + (r.height * y) / 100, button: type === 'pointermove' ? -1 : 0, ...o }));
    await __vp.fresh();
    const T = { pointerType: 'touch', width: 30, height: 30 }, P = (p) => ({ pointerType: 'pen', pressure: p, width: 1, height: 1 });
    ev('pointerdown', 50, 80, 80, T);
    ev('pointermove', 50, 84, 82, T);
    const palm = !st.empty();
    ev('pointerdown', 60, 10, 30, P(0.1));
    const gone = st.live === 1 && !st.fingers.has(50);
    for (let i = 1; i <= 20; i++) ev('pointermove', 60, 10 + i * 2, 30, P(0.1));
    ev('pointerup', 60, 50, 30, P(0));
    ev('pointerdown', 61, 10, 60, P(1));
    for (let i = 1; i <= 20; i++) ev('pointermove', 61, 10 + i * 2, 60, P(1));
    ev('pointerup', 61, 50, 60, P(0));
    ev('pointerdown', 51, 80, 80, T);
    ev('pointermove', 51, 90, 90, T);
    ev('pointerup', 51, 90, 90, T);
    const { data, w, h } = st.small(512), col = Math.round(w * 0.35), rows = (a, b) => Array.from({ length: h }, (_, y) => y).filter((y) => y / h > a && y / h < b && data[(y * w + col) * 4 + 3] > 100).length;
    let hand = 0;
    for (let y = Math.round(h * 0.75); y < h; y++) for (let x = Math.round(w * 0.7); x < w; x++) if (data[(y * w + x) * 4 + 3]) hand++;
    return { palm, gone, thin: rows(0.2, 0.4), thick: rows(0.5, 0.7), hand };
  });
  check('pencil: pressure makes thicker lines', pen.thick > pen.thin * 1.7, `${pen.thin} → ${pen.thick}`);
  check('pencil: the hand is ignored and its marks go', pen.palm && pen.gone && pen.hand === 0, JSON.stringify(pen));
}

// ---------- speed ----------
{
  await page.evaluate(() => __vp.fresh());
  const r = await page.evaluate(async () => {
    const st = __vp.studio, res = {};
    for (const b of ['marker', 'crayon', 'rainbow', 'glitter', 'fur', 'feet', 'eraser']) {
      st.size = 2;
      st.open();
      const s = st.stroke(b);
      let worst = 0, sum = 0, n = 0;
      for (let f = 0; f < 90; f++) {
        await new Promise(requestAnimationFrame);
        const t = performance.now();
        // a quick hand: 4 points a picture, about 5000 paper points a second
        for (let k = 0; k < 4; k++) s.add(1024 + Math.sin((f * 4 + k) * 0.05) * 900, 768 + Math.cos((f * 4 + k) * 0.037) * 640);
        const d = performance.now() - t;
        worst = Math.max(worst, d);
        sum += d;
        n++;
      }
      s.end();
      st.shut();
      res[b] = [+(sum / n).toFixed(2), +worst.toFixed(1)];
    }
    const t = performance.now();
    st.bucket(3, 3);
    res.bucket = [Math.round(performance.now() - t)];
    return res;
  });
  check('drawing keeps up (ms per picture: mean, worst)', Object.entries(r).every(([k, v]) => k === 'bucket' || v[0] < 8), JSON.stringify(r));
  const busy = await page.evaluate(async () => {
    const st = __vp.studio, { drawCase } = await __vp.auto();
    for (let i = 0; i < 25; i++) await drawCase(__vp, ['brushes', 'several', 'friends', 'scribble'][i % 4], 1000);
    await new Promise((r) => setTimeout(r, 3000)); // the graphics card catches up, the picture is saved
    const h = st.hist, t = performance.now();
    st.undo();
    const u = performance.now() - t;
    await new Promise(requestAnimationFrame);
    let last = performance.now(), worst = 0;
    const s = (st.open(), st.stroke('fur'));
    for (let f = 0; f < 60; f++) {
      await new Promise(requestAnimationFrame);
      const n = performance.now();
      if (f > 3) worst = Math.max(worst, n - last);
      last = n;
      s.add(200 + f * 25, 700 + Math.sin(f / 4) * 300);
    }
    s.end();
    st.shut();
    return { steps: h.done.length, mb: +(h.bytes() / 1048576).toFixed(1), undoMs: +u.toFixed(1), worstFrame: +worst.toFixed(1) };
  });
  check('a long, busy picture stays quick and within its memory', busy.mb <= 80 && busy.steps <= 30 && busy.worstFrame < 50, JSON.stringify(busy));
}

// ---------- magic on every hard case, in every way ----------
const hard = ['blank', 'dot', 'line', 'scribble', 'several', 'friends', 'full', 'scene', 'open', 'ground', 'snow', 'stick', 'stamps', 'brushes'];
for (const name of hard) {
  await page.evaluate(async (name) => {
    await __vp.fresh();
    await (await __vp.auto()).drawCase(__vp, name, 1000);
  }, name);
  const before = await ink(page);
  await magic(page, 1700);
  const r = await page.evaluate(async () => {
    const s = __vp.stage, bad = [];
    const seen = [];
    for (const m of ['hop', 'dance', 'swim', 'fly', 'roll', 'sleep']) {
      document.querySelector(`.mode[data-id=${m}]`).click();
      const a = s.w.creatures.map((c) => [c.x, c.y, c.sy, c.rot]);
      await new Promise((r) => setTimeout(r, 420));
      s.poke(s.w.creatures[0]);
      await new Promise((r) => setTimeout(r, 420));
      if (!s.w.creatures.some((c, i) => Math.abs(c.x - a[i][0]) + Math.abs(c.y - a[i][1]) + Math.abs(c.sy - a[i][2]) * 100 > 1)) bad.push(m);
      if (s.w.creatures.some((c) => ![c.x, c.y, c.sy, c.k].every(Number.isFinite))) bad.push(`${m} NaN`);
      seen.push(s.w.creatures.length);
    }
    return { kind: s.kind, n: seen[0], bad };
  });
  await back(page);
  check(`magic on ${name}`, r.n > 0 && !r.bad.length, `${r.kind}, ${r.n} alive ${r.bad}`);
  check(`… picture unharmed`, (await ink(page)).h === before.h);
}
// dragging and tapping with a finger, frame rate
await page.evaluate(async () => {
  await __vp.fresh();
  await (await __vp.auto()).drawCase(__vp, 'friends', 1000);
});
await magic(page, 2500);
{
  const c = () => page.evaluate(() => {
    const s = __vp.stage, c = s.w.creatures[1], r = document.getElementById('stage').getBoundingClientRect();
    return [r.left + (c.x / s.w.W) * r.width, r.top + (c.y / s.w.H) * r.height, !!c.held, c.happy];
  });
  await page.evaluate(() => __vp.live('sleep'));
  await page.waitForTimeout(1500);
  let p = await c();
  await page.touchscreen.tap(p[0], p[1]);
  check('a tap wakes and tickles', (await c())[3] > 0);
  await page.waitForTimeout(1800);
  p = await c();
  await touch('touchStart', [[1, p[0], p[1]]]);
  for (let i = 1; i <= 8; i++) {
    await touch('touchMove', [[1, p[0] - i * 30, p[1] - i * 25]]);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(300);
  const h = await c();
  check('carried by a finger', h[2] && Math.abs(h[0] - (p[0] - 240)) < 60, h.map((v) => Math.round(v)).join());
  await touch('touchEnd', []);
  check('let go', !(await c())[2]);
  const fps = await page.evaluate(async () => {
    const s = __vp.stage, d = s.draw.bind(s), res = {};
    let n = 0;
    s.draw = (...a) => (n++, d(...a));
    for (const m of ['hop', 'sleep']) {
      __vp.live(m);
      await new Promise((r) => setTimeout(r, 400));
      n = 0;
      await new Promise((r) => setTimeout(r, 2000));
      res[m] = n / 2;
    }
    return res;
  });
  check('at most 60 pictures a second, 30 asleep', fps.hop <= 62 && fps.hop > 25 && fps.sleep <= 34, JSON.stringify(fps));
}
await back(page);
check('nothing is animated while drawing', await page.evaluate(async () => {
  await new Promise((r) => setTimeout(r, 300));
  return !__vp.stage.on && __vp.stage.els.live.isConnected;
}));

// ---------- album ----------
await page.evaluate(() => __vp.save());
const sum = await ink(page);
const kept = await page.evaluate(async () => (await __vp.store.list()).length);
check('pictures are in the album', kept >= 12, kept);
await shot(page, 'drawing');
await page.reload();
await page.waitForFunction(() => window.__vp);
await page.locator('#drawBtn').tap();
await page.waitForFunction(() => __vp.cur && !__vp.studio.empty());
check('after a reload the last picture is still on the table', Math.abs((await ink(page)).n - sum.n) < 4, `${sum.n} ${(await ink(page)).n}`);
await page.locator('#albumBtn').tap();
await page.waitForSelector('.photo img');
await page.waitForTimeout(500);
await shot(page, 'album');
await page.locator('.photo').nth(2).tap();
await page.waitForSelector('#viewer:not([hidden])');
await page.waitForTimeout(300);
await shot(page, 'viewer');
await page.locator('#liveBtn').tap();
await page.waitForTimeout(1600);
check('alive again from the album', await page.evaluate(() => __vp.screen === 'alive' && document.getElementById('album').hidden));
await back(page);
await page.locator('#albumBtn').tap();
await page.locator('.photo').nth(4).tap();
await page.waitForSelector('#viewer:not([hidden])');
await page.locator('#editBtn').tap();
await page.waitForFunction(() => document.getElementById('album').hidden);
check('go on drawing an old picture', await page.evaluate(() => !__vp.studio.empty()));
await page.locator('#albumBtn').tap();
await page.locator('.photo').first().tap();
await page.waitForSelector('#viewer:not([hidden])');
const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => {
  navigator.canShare = undefined;
  document.getElementById('saveBtn').click();
})]);
const png = fs.readFileSync(await dl.path());
check('saved as PNG', png.readUInt32BE(1) >>> 8 === 0x504e47 && png.readUInt32BE(16) === 2048 && png.readUInt32BE(20) === 1536, `${dl.suggestedFilename()} ${Math.round(png.length / 1024)} KB`);
const shared = await page.evaluate(async () => {
  let f = null;
  navigator.canShare = () => true;
  navigator.share = async (d) => (f = d.files[0]);
  document.getElementById('saveBtn').click();
  await new Promise((r) => setTimeout(r, 50));
  return f && [f.name, f.type, f.size > 1000].join();
});
check('shared where the device can', /png,image\/png,true/.test(shared || ''), shared);
const n1 = await page.evaluate(async () => (await __vp.store.list()).length);
const bin = await page.locator('#binBtn').boundingBox(), B = [bin.x + 20, bin.y + 20];
const touch2 = await touches(page);
await page.touchscreen.tap(...B);
await page.waitForTimeout(300);
check('a tap does not delete', (await page.evaluate(async () => (await __vp.store.list()).length)) === n1 && (await page.locator('#viewNote').textContent()).length > 5);
await touch2('touchStart', [[1, ...B]]);
await page.waitForTimeout(900);
await shot(page, 'deleting');
await touch2('touchEnd', []);
await page.waitForTimeout(1500);
check('half a hold does not delete', (await page.evaluate(async () => (await __vp.store.list()).length)) === n1);
await touch2('touchStart', [[1, ...B]]);
await page.waitForTimeout(2300);
await touch2('touchEnd', []);
await page.waitForTimeout(400);
check('a long hold deletes', (await page.evaluate(async () => (await __vp.store.list()).length)) === n1 - 1);
await page.locator('#closeAlbum').tap();

// ---------- counting for the stickers ----------
const c1 = await page.evaluate(async () => {
  const before = __vp.done.made.length;
  await __vp.fresh();
  const st = __vp.studio;
  st.open();
  const s = st.stroke('marker');
  s.add(100, 100);
  s.add(160, 120);
  s.end();
  st.way += 60;
  st.shut();
  await __vp.save();
  __vp.home();
  await __vp.draw();
  const slip = __vp.done.made.length - before;
  await (await __vp.auto()).drawCase(__vp, 'friends', 1000);
  for (let i = 0; i < 4; i++) {
    __vp.home();
    await __vp.draw();
  }
  return { slip, once: __vp.done.made.length - before, stickers: Object.keys(JSON.parse(localStorage['lastenurk.stickers'] || '{}')).filter((k) => k.startsWith('volup')) };
});
check('a slip of the hand does not count, a picture counts once', c1.slip === 0 && c1.once === 1, JSON.stringify(c1));
check('all four stickers', c1.stickers.length === 4);

// ---------- new sheets and papers ----------
await page.locator('#newBtn').tap();
await page.waitForTimeout(200);
await shot(page, 'starts');
const choices = await page.locator('.choice').count();
for (let i = 0; i < choices; i++) {
  if (i) await page.locator('#newBtn').tap();
  await page.locator('.choice').nth(i).tap();
  await page.waitForFunction((i) => __vp.cur && (i < 5 || !__vp.studio.empty()), i);
}
check('five papers and all starts', choices === 13);
for (const id of ['egg', 'fish', 'monster', 'butterfly', 'snail', 'dino', 'cone', 'castle']) {
  await page.evaluate((id) => __vp.fresh('white', id), id);
  await magic(page, 1700);
  const n = await page.evaluate(() => __vp.stage.w.creatures.length);
  check(`start ${id} comes alive${id === 'egg' ? ' (two halves)' : ' in one piece'}`, n === (id === 'egg' ? 2 : 1), n);
  await shot(page, `start-${id}`);
  await back(page);
}
await page.locator('#paperBtn').tap();
await page.locator('.choice').nth(4).tap();
check('another paper under the drawing', (await page.evaluate(() => __vp.cur.paper)) === 'night' && (await ink(page)).n > 0);

// ---------- turning ----------
{
  const a = await ink(page);
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.waitForTimeout(400);
  const b = await ink(page), box = await page.locator('#ink').boundingBox();
  check('turning keeps the drawing', a.h === b.h && Math.abs(box.width / box.height - 4 / 3) < 0.02);
  await shot(page, 'turned');
  await page.evaluate(() => __vp.fresh());
  check('a new sheet stands upright', await page.evaluate(() => __vp.studio.H > __vp.studio.W));
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.waitForTimeout(400);
  check('an empty sheet turns along', await page.evaluate(() => __vp.studio.W > __vp.studio.H));
  await page.evaluate(async () => (await __vp.auto()).drawCase(__vp, 'friends', 1000));
  await magic(page, 1500);
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.waitForTimeout(500);
  check('turning while the picture lives', await page.evaluate(() => __vp.stage.on && __vp.stage.els.live.width > 300));
  await page.setViewportSize({ width: 1180, height: 820 });
  // the graphics card forgets everything (iPad: another app needed it)
  const lost = await page.evaluate(async () => {
    const s = __vp.stage, e = s.p.gl.getExtension('WEBGL_lose_context');
    e.loseContext();
    await new Promise((r) => setTimeout(r, 300));
    e.restoreContext();
    await new Promise((r) => setTimeout(r, 500));
    s.draw();
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = 150;
    c.getContext('2d').drawImage(s.els.live, 0, 0, 200, 150);
    return c.getContext('2d').getImageData(0, 0, 200, 150).data.filter((v, i) => i % 4 === 3 && v > 100).length;
  });
  check('comes back after a lost graphics context', lost > 500, lost);
  await back(page);
}

// ---------- languages, home ----------
for (const [l, title] of [['en', 'Magic Pencil'], ['et', 'Võlupliiats']]) {
  const p = await open(ctx, `?lang=${l}`);
  check(`language ${l}`, (await p.locator('h1').textContent()) === title && (await p.locator('#cornerBtn').getAttribute('href')) === `../../?lang=${l}` && (await p.locator('#undoBtn').getAttribute('aria-label')) === (l === 'en' ? 'Undo' : 'Võta tagasi'));
  await shot(p, `title-${l}`);
  if (l === 'et') {
    await p.locator('#cornerBtn').tap();
    await p.waitForURL(/\/\?lang=et$/);
    check('home button goes to the landing page', await p.waitForFunction(() => document.title === 'landing', null, { timeout: 5000 }).then(() => true, () => false));
  }
  await p.close();
}

// ---------- offline ----------
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForTimeout(800);
site.close();
site.server.closeAllConnections();
await ctx.setOffline(true);
await page.reload();
await page.waitForFunction(() => window.__vp, null, { timeout: 8000 }).catch(() => {});
check('works offline', await page.evaluate(async () => {
  if (!window.__vp) return false;
  document.getElementById('drawBtn').click();
  await new Promise((r) => setTimeout(r, 600));
  return !!__vp.cur;
}));
await ctx.close();

// ---------- storage that fails ----------
const site2 = await serve(root);
for (const [q, what] of [['?nostore', 'blocked'], ['?fullstore', 'full'], ['?flat', 'fine, but no WebGL']]) {
  const c = await browser.newContext(VIEWS.portrait);
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(`${q}: ${e.message}`));
  if (q === '?nostore') await p.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { get() { throw new DOMException('denied', 'SecurityError'); } });
    Storage.prototype.setItem = () => { throw new DOMException('denied'); };
  });
  await p.goto(`${site2.url}games/volupliiats/${q}`);
  await p.locator('#drawBtn').tap();
  await p.waitForFunction(() => __vp.cur);
  const r = await p.evaluate(async () => {
    const a = await __vp.auto();
    await a.drawCase(__vp, 'friends', 1000);
    await __vp.fresh();
    await a.drawCase(__vp, 'several', 1000);
    await __vp.save();
    return (await __vp.store.list()).length;
  });
  await p.locator('#albumBtn').tap();
  await p.waitForSelector('.photo');
  const note = await p.locator('#albumNote').isVisible();
  await p.waitForTimeout(300);
  await shot(p, `album-${what.slice(0, 4)}`);
  await p.locator('.photo').nth(1).tap();
  await p.waitForSelector('#viewer:not([hidden])');
  await p.locator('#liveBtn').tap();
  await p.waitForTimeout(2200);
  await shot(p, `alive-${what.slice(0, 4)}`);
  check(`storage ${what}: drawing, album and magic go on`, r === 2 && note === (q !== '?flat') && (await p.evaluate(() => __vp.stage.w.creatures.length)) === 3);
  await c.close();
}
site2.close();
await browser.close();
fs.rmSync(root, { recursive: true });
check('no page errors', !errors.length, [...new Set(errors)].slice(0, 5).join(' | '));
console.log(failed ? `${failed} failed` : 'all fine');
process.exit(failed ? 1 : 0);
