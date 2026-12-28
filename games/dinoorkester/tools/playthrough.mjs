// Plays the built game by itself in headless Chromium (the Playwright in ../../books): every level in both languages, also
// with a slip in every tune, then free play with several fingers, the recorder, and the game without a network.
// `npm run build` first. Prints every page error; none is allowed.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, '../../../books/package.json'))('playwright');
const PORT = 4187, URL_ = `http://localhost:${PORT}/`;
const server = spawn(process.execPath, [path.join(here, '../node_modules/vite/bin/vite.js'), 'preview', '--port', PORT, '--strictPort'], { cwd: path.join(here, '..'), stdio: 'ignore' });
for (let i = 0; i < 50 && !(await fetch(URL_).catch(() => null)); i++) await new Promise((r) => setTimeout(r, 100));
const browser = await chromium.launch({ args: [...(process.env.CHROMIUM_GPU_ARGS || '').split(' ').filter(Boolean), '--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
const ok = (cond, what) => (cond || bad++, console.log(`  ${cond ? '✓' : '✗'} ${what}`));
const errors = [];
async function open(url, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${url}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/fonts\.g|ERR_/.test(m.text()) && errors.push(`${url}: ${m.text()}`));
  await page.goto(URL_ + url);
  return page;
}
const state = (page) => page.evaluate(() => {
  const s = __do();
  return { mode: s.mode, phase: s.phase, level: s.level, mistakes: s.mistakes, best: s.best, beat: s.beat, rec: !!s.rec, song: s.song, playing: s.playing, sound: s.sound };
});

try {
  // every level, one after the other, from the first to the last win card
  await Promise.all(
    ['et', 'en'].flatMap((lang) => ['1', 'wrong'].map(async (auto) => {
      const page = await open(`?level=1&seed=${auto === '1' ? 5 : 8}&lang=${lang}&fast=8&auto=${auto}`, { viewport: lang === 'et' ? { width: 1180, height: 820 } : { width: 390, height: 844 } });
      const done = await page.waitForFunction(() => __do().mode === 'title' && Object.keys(__do().best).length === 25, null, { timeout: 420000 }).then(() => true, () => false);
      const s = await state(page), stars = Object.values(s.best);
      ok(done, `${lang}, ${auto === '1' ? 'no mistakes' : 'a slip in every tune'}: ${stars.length} levels, stars ${stars.join('')}`);
      if (auto === '1') ok(stars.every((x) => x === 3), `${lang}: three stars everywhere`);
      const got = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('lastenurk.stickers') || '{}')).filter((k) => k.startsWith('dinoorkester')).length);
      ok(got === 4, `${lang}: ${got} stickers in the album`);
      await page.context().close();
    }))
  );

  // a wrong one: puzzled, the tune again; after two slips the next one glows; the replay button
  let page = await open('?level=9&seed=3');
  const spot = (tok) => page.evaluate((t) => __do().spot(t), tok);
  const tap = async (tok) => {
    const p = await spot(tok);
    await page.touchscreen.tap(p.x, p.y);
  };
  const phase = (p) => page.waitForFunction((p) => __do().phase === p, p, { timeout: 15000 });
  for (let k = 0; k < 2; k++) {
    await phase('play');
    const wrong = await page.evaluate(() => 'btrsp'.split('').find((t) => t !== __do().rounds[__do().ri][__do().next].tok));
    await tap(wrong);
    await page.waitForSelector('.actor.hmm', { state: 'attached', timeout: 3000 });
    await phase('listen');
  }
  await phase('play');
  ok(await page.locator('.hintGlow').count(), 'after two slips the next dinosaur glows');
  await page.locator('#replayBtn').click();
  ok((await state(page)).phase === 'listen', 'the button plays the tune again');
  await page.locator('#levelsBtn').click();
  ok((await state(page)).mode === 'title', 'home button');

  // free play: four fingers at once
  await page.locator('#freeBtn').click();
  const cdp = await page.context().newCDPSession(page);
  const chord = async (toks) => {
    await page.waitForTimeout(550); // those of the chord before are quiet again
    const pts = [];
    for (const [id, t] of toks.entries()) pts.push({ ...(await spot(t)), id });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts });
    const singing = await page.locator('.actor.sing').count();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    return singing;
  };
  ok((await chord(['b1', 't3', 'r2', 'p2'])) === 4, 'four fingers: four dinosaurs sing at once');
  ok((await chord(['1', '3', '5', 'a', 'k'])) === 2, 'three plates and two drums at once');
  ok((await state(page)).sound.state === 'running', 'the sound is on');
  await page.locator('#beatBtn').click();
  await page.waitForTimeout(700);
  await page.locator('#recBtn').click({ force: true });
  await chord(['b2', '3']);
  await page.waitForTimeout(300);
  await page.locator('[data-set=bells]').click();
  await chord(['r1', 'p3', 'c']);
  await page.waitForTimeout(300);
  await page.locator('#beatBtn').click();
  await chord(['2']);
  await page.locator('#recBtn').click({ force: true });
  let s = await state(page);
  ok(s.song.events.filter((e) => e.tok).length === 6 && s.song.beat0?.kind === 'slow' && s.song.events.some((e) => e.beat === 'fast'), 'recorded: six notes, the beat and its change');
  await page.locator('#songBtn').click();
  await page.waitForTimeout(250);
  ok((await state(page)).playing && (await state(page)).beat === 'slow', 'plays it back, with the beat');
  await page.waitForFunction(() => !__do().playing, null, { timeout: 8000 });
  ok(!(await state(page)).beat, 'and stops by itself');
  await page.goto(URL_);
  await page.locator('#freeBtn').click();
  ok(await page.locator('#songBtn').isEnabled(), 'the recording is still there after a reload');
  await page.locator('#muteBtn').click();
  ok((await chord(['b1', '3'])) === 2, 'muted: they still light up');

  // turning the tablet, then no network
  await page.setViewportSize({ width: 820, height: 1180 });
  ok((await chord(['b3', '8', 'c'])) === 3, 'works after turning the tablet');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => (await caches.keys()).length > 0);
  await page.reload();
  await page.context().setOffline(true);
  server.kill();
  await page.reload();
  await page.locator('#playBtn').click();
  ok((await state(page)).mode === 'level', 'opens and plays without a network');
} catch (e) {
  bad++;
  console.log('  ✗', e.message);
}
ok(!errors.length, `${errors.length} page errors`);
errors.slice(0, 10).forEach((e) => console.log('   ', e));
await browser.close();
server.kill();
console.log(bad ? `\n${bad} problem(s)` : '\nEverything works.');
process.exit(bad ? 1 : 0);
