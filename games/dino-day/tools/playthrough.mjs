// Plays the whole game with a robot: all 16 days, both mini-games and every station of the valley.
//   node tools/playthrough.mjs [--days 1,5,101] [--no-hub] [--no-memory] [--real [day]] [--headed]
//                              [--root <game folder>] [--url <running game>] [--lang en]
// Things are used the way a child does it (walk there, arrive), so something that cannot be reached is caught.
// --real 3 plays day 3 with real mouse taps on the things on screen. Exit code 1 when anything is broken.
import path from 'node:path';
import fs from 'node:fs';
import { AREA_NAMES, GAME_DIR, arg, gotoGame, openBrowser, openGame, startServer, watch } from './bot.mjs';

const root = path.resolve(arg('root') || GAME_DIR);
const real = arg('real');
const only = arg('days') ? String(arg('days')).split(',').map(Number) : real ? [real === true ? 1 : Number(real)] : null;
const DAYS = only || [...Array.from({ length: 16 }, (_, i) => i + 1), 101, 102];
const withHub = !only && !arg('no-hub');
const withMemory = !only && !arg('no-memory');
const query = arg('lang') ? `?lang=${arg('lang')}` : '';

const server = arg('url') ? null : await startServer(root);
const url = arg('url') || server.url;
const browser = await openBrowser({ headed: !!arg('headed') });
const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
await page.exposeFunction('__click', (x, y) => page.mouse.click(x, y));
const log = watch(page);
const rows = [];
const notes = [];
let failures = 0;
const spoken = new Set();

const problem = (tag, text) => {
  failures++;
  notes.push(`FAIL  ${tag}: ${text}`);
  console.log(`      FAIL ${text}`);
};
const withTimeout = (p, ms, what) => {
  let h;
  return Promise.race([p, new Promise((_, no) => (h = setTimeout(() => no(new Error(`${what}: no answer in ${ms / 1000} s`)), ms)))]).finally(() => clearTimeout(h));
};
const reload = async () => {
  await gotoGame(page, url, query);
  await page.evaluate((r) => (window.__bot.real = r), !!real);
};

// run one part of the game, then collect everything the page complained about
async function part(tag, fn) {
  log.tag = tag;
  await page.evaluate(() => window.__bot.reset()).catch(() => {});
  let res;
  try {
    res = await withTimeout(fn(), 240000, tag);
  } catch (e) {
    res = { finished: false, why: e.message.split('\n')[0], crashed: true };
  }
  const b = await page.evaluate(() => {
    const { warnings, unreachable, errors, nan, lines, wrongTaps, detours, taps } = window.__bot;
    return { warnings, unreachable, errors, nan, lines, wrongTaps, detours, taps };
  }).catch(() => ({ warnings: [], unreachable: [], errors: ['the page is gone'], nan: [], lines: [], wrongTaps: 0, detours: 0, taps: 0 }));
  b.lines.forEach((l) => spoken.add(l));
  const seen = log.list.filter((e) => e.tag === tag);
  const of = (k) => seen.filter((e) => e.kind === k);
  const row = {
    tag, ok: res.finished ? 'yes' : 'NO', sec: res.seconds ?? '', wall: res.wall ? res.wall.toFixed(1) : '',
    steps: (res.steps || []).map((s) => `${s.id} ${s.seconds ?? '?'}s`).join(', ') || (res.score !== undefined ? `score ${res.score}` : ''),
    taps: b.taps, wrong: b.wrongTaps, detours: b.detours,
    console: of('console error').length, page: of('page error').length + b.errors.length, requests: of('failed request').length, nan: b.nan.length, unreachable: b.unreachable.length,
  };
  rows.push(row);
  console.log(`${row.ok === 'yes' ? 'ok  ' : 'FAIL'}  ${tag.padEnd(16)} ${String(row.sec).padStart(4)} s  ${row.steps}${b.detours ? `  (${b.detours} detours)` : ''}`);
  if (!res.finished) problem(tag, `${res.why}${res.detail ? ` [${res.detail}]` : ''}`);
  for (const k of ['console error', 'page error', 'failed request']) of(k).forEach((e) => problem(tag, `${k}: ${e.text}`));
  b.errors.forEach((e) => problem(tag, `error in game.update: ${e}`));
  b.nan.forEach((e) => problem(tag, `NaN in ${e}`));
  b.unreachable.forEach((e) => problem(tag, `unreachable: ${e}`));
  b.warnings.forEach((w) => notes.push(`warn  ${tag}: ${w}`));
  of('three warning').forEach((e) => notes.push(`warn  ${tag}: ${e.text}`));
  if (!res.finished) await reload().catch((e) => problem(tag, `reload: ${e.message.split('\n')[0]}`)); // start clean for the next part
  return res;
}

const check = (name) => part(`valley ${name}`, async () => {
  const why = await page.evaluate((n) => window.__bot.hub(n), name);
  return { finished: !why, why };
});

// dragging anywhere is a joystick
const stick = () => part('valley joystick', async () => {
  const at = () => page.evaluate(() => window.__game.player.position.toArray());
  const a = await at();
  await page.mouse.move(590, 500);
  await page.mouse.down();
  await page.mouse.move(590, 420, { steps: 4 });
  await page.waitForTimeout(700);
  await page.mouse.up();
  const b = await at();
  const moved = Math.hypot(a[0] - b[0], a[2] - b[2]);
  return { finished: moved > 1, why: `dragging up moved the player ${moved.toFixed(2)}` };
});

let eggsLeft = 0;
const eggs = () => part('valley nests', async () => {
  if (!(await page.evaluate(() => window.__bot.goHub()))) return { finished: false, why: 'the valley did not open' };
  eggsLeft = await page.evaluate(() => window.__bot.tendEggs());
  return { finished: true };
});

try {
  await openGame(page, url, { query });
  await page.evaluate((r) => (window.__bot.real = r), !!real);
  console.log(`${server ? root : url}\nGPU: ${await page.evaluate(() => window.__bot.gpu())}\n`);
  if (withHub) {
    await page.click('#playBtn');
    await page.waitForFunction(() => window.__game.day && window.__game.day.hub && window.__game.state === 'play', null, { timeout: 20000 });
    await page.waitForTimeout(700);
    await stick();
    for (const c of ['photo', 'book', 'map', 'wardrobe', 'pet', 'eggs']) await check(c);
    await eggs(); // warm them for the first time
    if (!eggsLeft) problem('valley nests', 'no eggs in the nests');
  }

  let prev = null;
  for (const id of DAYS) {
    const mini = id > 100;
    await part(mini ? `mini-game ${id}` : `day ${id}`, async () => {
      // the next day through the button on the end card, the mini-games through their stations in the valley
      const started = await page.evaluate(async ([id, prev]) => {
        const next = document.getElementById('nextBtn');
        const end = document.getElementById('end');
        if (id > 100) {
          if (!(await window.__bot.goHub())) return false;
          return window.__bot.enterMini(id === 101 ? 'perch' : 'dance', id);
        }
        if (prev === id - 1 && !end.hidden && !next.hidden) {
          next.click();
          return window.__bot.waitDay(id);
        }
        return window.__bot.startDay(id);
      }, [id, prev]);
      if (!started) return { finished: false, why: 'did not start' };
      return page.evaluate(() => window.__bot.play());
    });
    prev = id;
    if (withHub && eggsLeft) await eggs();
  }

  if (withHub) {
    // the eggs need three finished days; when fewer were played, finish some in a hurry
    for (let i = 0; i < 4 && eggsLeft; i++) {
      await page.evaluate(async () => {
        await window.__bot.startDay(1);
        window.__game.finishDay();
      });
      await eggs();
    }
    if (eggsLeft) problem('valley nests', `${eggsLeft} eggs did not hatch after three days`);
    await part('save', async () => {
      const s = await page.evaluate(() => JSON.parse(localStorage.getItem('dinoDay.v1')));
      if (s.unlocked.skin.length < 14 || s.unlocked.hat.length < 12) notes.push(`warn  save: after everything only ${s.unlocked.skin.length} of 14 colours and ${s.unlocked.hat.length} of 12 hats are unlocked`);
      return { finished: s.stickers.length === 16 && s.hatched === 3 && s.best.ride > 0 && s.best.dance > 0, why: `stickers ${s.stickers.length}, hatched ${s.hatched}, best ${JSON.stringify(s.best)}` };
    });
  }

  if (withMemory) {
    await part('all areas twice', async () => {
      const mem = [];
      for (let round = 0; round < 3; round++) {
        for (const a of AREA_NAMES) await page.evaluate((n) => window.__bot.showArea(n), a);
        await page.evaluate((n) => window.__bot.showArea(n), 'meadow');
        mem.push(await page.evaluate(() => window.__bot.memory()));
      }
      const show = (k) => `${k} ${mem.map((m) => m[k]).join(' > ')}`;
      const line = `memory after each round of all areas: ${show('geometries')}, ${show('textures')}, ${show('programs')}`;
      console.log('      ' + line);
      const grow = (k) => mem[2][k] - mem[1][k];
      for (const k of ['geometries', 'textures']) if (grow(k) > 5) notes.push(`warn  memory: ${k} grow by ${grow(k)} every time all ${AREA_NAMES.length} areas are visited`);
      return { finished: true };
    });
  }

  // every spoken line should have a recording
  if (!arg('lang')) {
    const missing = await page.evaluate(async (lines) => {
      const { lineId } = await import(new URL('src/hash.js', location.href).pathname);
      const m = await (await fetch('voice/et/manifest.json')).json();
      return lines.filter((l) => !m.evelin?.[lineId(l)] || !m.joonas?.[lineId(l)]);
    }, [...spoken]).catch(() => []);
    missing.forEach((l) => notes.push(`warn  voice: no recording of "${l}"`));
  }
} catch (e) {
  problem('playthrough', e.message);
} finally {
  await browser.close();
  if (server) await server.close();
}

const COLS = [['tag', 'part'], ['ok', 'finished'], ['sec', 'game s'], ['wall', 'real s'], ['taps', 'taps'], ['wrong', 'no effect'], ['detours', 'detours'], ['console', 'console'], ['page', 'page'], ['requests', 'requests'], ['nan', 'NaN'], ['unreachable', 'unreachable']];
const width = COLS.map(([k, h]) => Math.max(h.length, ...rows.map((r) => String(r[k]).length)));
console.log('\n' + COLS.map(([, h], i) => h.padEnd(width[i])).join('  '));
for (const r of rows) console.log(COLS.map(([k], i) => String(r[k]).padEnd(width[i])).join('  '));
if (notes.length) console.log('\n' + [...new Set(notes)].join('\n'));
fs.mkdirSync(path.join(GAME_DIR, 'out'), { recursive: true });
fs.writeFileSync(path.join(GAME_DIR, 'out', 'playthrough.json'), JSON.stringify({ root: server ? root : url, failures, rows, notes }, null, 1));
console.log(failures ? `\n${failures} problems` : '\nEverything works.');
process.exit(failures ? 1 : 0);
