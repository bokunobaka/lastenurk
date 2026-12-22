// Shared by playthrough.mjs and shots.mjs: starts the game (own vite server, headless browser on the GPU) and puts a
// little robot player into the page (window.__bot) that plays through window.__game without changing any game code.
import { chromium } from '../../../books/node_modules/playwright/index.mjs';
import path from 'node:path';

export const GAME_DIR = path.resolve(import.meta.dirname, '..');
export const AREA_NAMES = ['meadow', 'valley', 'cave', 'kitchen', 'volcano', 'dig', 'party', 'jungle', 'snow', 'waterhole', 'seafloor', 'farm', 'stage', 'circus', 'camp', 'ice', 'sky'];

// --name value | --flag
export function arg(name, fallback = null) {
  const i = process.argv.indexOf('--' + name);
  if (i < 0) return fallback;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith('--') ? true : v;
}

// a private server: no hot reload (others may be editing the files) and its own dependency cache
export async function startServer(root) {
  const { createServer } = await import('vite');
  const server = await createServer({
    root,
    configFile: path.join(root, 'vite.config.js'),
    logLevel: 'error',
    cacheDir: path.join(root, 'out', '.vite-bot-' + process.pid),
    server: { port: 5300 + (process.pid % 500), strictPort: false, hmr: false, watch: null, forwardConsole: false, host: '127.0.0.1' },
  });
  await server.listen();
  return {
    url: server.resolvedUrls.local[0] || server.resolvedUrls.network[0],
    close: async () => {
      await server.close();
      const fs = await import('node:fs');
      fs.rmSync(path.join(root, 'out', '.vite-bot-' + process.pid), { recursive: true, force: true });
    },
  };
}

export async function openBrowser({ headed = false } = {}) {
  const gpu = (process.env.CHROMIUM_GPU_ARGS || '--use-gl=angle --use-angle=gl-egl --ignore-gpu-blocklist').split(' ').filter(Boolean);
  return chromium.launch({
    headless: !headed,
    args: [...gpu, '--mute-audio', '--autoplay-policy=no-user-gesture-required'],
    env: { ...process.env, GALLIUM_DRIVER: process.env.GALLIUM_DRIVER || 'd3d12' },
  });
}

export const SAVE = {
  stickers: [], outfit: { skin: 0, hat: 0 }, pet: { kind: 'tri', name: 'nublu' }, tutorial: true, plots: [null, null, null],
};

// collects everything that goes wrong in the page; `log.tag` says which day it belongs to
export function watch(page) {
  const log = { tag: 'load', list: [] };
  const push = (kind, text) => {
    if (!log.list.some((e) => e.tag === log.tag && e.kind === kind && e.text === text)) log.list.push({ tag: log.tag, kind, text });
  };
  page.on('pageerror', (e) => push('page error', (e.stack || e.message).split('\n').slice(0, 3).join(' | ')));
  page.on('console', (m) => {
    if (m.type() === 'error') push('console error', m.text().slice(0, 400));
    else if (m.type() === 'warning' && /THREE/.test(m.text())) push('three warning', m.text().slice(0, 300));
  });
  page.on('requestfailed', (r) => {
    // a spoken line that is cut off by the next one is normal
    if (r.failure()?.errorText === 'net::ERR_ABORTED' && /\.(mp3|wav)/.test(r.url())) return;
    push('failed request', `${r.url()} ${r.failure()?.errorText}`);
  });
  page.on('response', (r) => r.status() >= 400 && push('failed request', `${r.url()} ${r.status()}`));
  return log;
}

export async function openGame(page, url, { save = SAVE, query = '' } = {}) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('dinoDay.v1')) localStorage.setItem('dinoDay.v1', s);
  }, JSON.stringify(save));
  await gotoGame(page, url, query);
}

export async function gotoGame(page, url, query = '') {
  await page.goto(url + query);
  // the first load also bundles three.js; the loading screen goes away when init() is done
  await page.waitForFunction(() => window.__game && window.__game.area && window.__game.state !== 'loading', null, { timeout: 60000 });
  await page.evaluate(installBot);
}

// ---------------------------------------------------------------- everything below runs inside the page
function installBot() {
  const game = window.__game;
  const $ = (id) => document.getElementById(id);
  const shown = (id) => $(id) && !$(id).hidden;
  const raf = () => new Promise((r) => {
    const h = setTimeout(r, 200);
    requestAnimationFrame(() => (clearTimeout(h), r()));
  });
  const DT = 1 / 30;
  const PER_FRAME = 12; // game steps for every real frame: about 24 times faster than life
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const player = () => game.player.position;

  const bot = (window.__bot = { real: false, moment: null, ...fresh() });
  function fresh() {
    return { warnings: [], unreachable: [], errors: [], nan: [], lines: [], wrongTaps: 0, detours: 0, taps: 0, failed: 0 };
  }
  bot.reset = () => Object.assign(bot, fresh());
  const note = (list, text) => list.includes(text) || list.push(text);
  bot.warn = (text) => note(bot.warnings, text);

  // every spoken line passes through the subtitle
  new MutationObserver(() => $('subtitle').textContent && note(bot.lines, $('subtitle').textContent)).observe($('subtitle'), { childList: true, characterData: true, subtree: true });

  // ------------------------------------------------------------ time
  // one step of the real game loop, only without drawing (the page still draws its own frames in between)
  function step() {
    const r = game.renderer;
    const own = Object.prototype.hasOwnProperty.call(r, 'render');
    const real = r.render;
    r.render = function (scene, cam, ...rest) {
      if (scene !== game.scene) return real.call(r, scene, cam, ...rest); // thumbnails
      cam.updateMatrixWorld();
    };
    try {
      game.update(DT);
    } catch (e) {
      bot.failed++;
      note(bot.errors, (e.stack || String(e)).split('\n').slice(0, 4).join(' | '));
    } finally {
      if (own) r.render = real;
      else delete r.render;
    }
  }

  const bad = (v) => !Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z);
  let nanClock = 0;
  function checkNaN(all) {
    if (bad(player())) note(bot.nan, 'player position');
    for (const c of game.critters) if (bad(c.root.position)) note(bot.nan, `critter ${c.name} position`);
    if (!all || bot.nan.length > 5) return;
    game.scene.traverse((o) => {
      if (bad(o.position) || bad(o.quaternion) || !Number.isFinite(o.quaternion.w) || bad(o.scale)) {
        const path = [];
        for (let p = o; p && path.length < 5; p = p.parent) path.unshift(p.name || p.type);
        note(bot.nan, `${o.isBone ? 'bone' : 'object'} ${path.join('/')}`);
      }
    });
  }

  // let the game run for `sec` game seconds, or until `until()` is true; says whether that happened
  bot.run = async (sec, until = null) => {
    for (let left = Math.ceil(sec / DT); left > 0; ) {
      for (let i = 0; i < PER_FRAME && left > 0; i++, left--) {
        if (until && until()) return true;
        step();
      }
      if (bot.failed > 60) throw new Error('game.update keeps failing');
      checkNaN(++nanClock % 8 === 0);
      await raf();
    }
    return until ? !!until() : true;
  };

  // ------------------------------------------------------------ using one thing the way a child does
  const bubbleOf = (item) => item.track && game.bubbles.find((b) => b.track === item.track);
  const describe = (item) => {
    const b = bubbleOf(item);
    const c = item.track && game.critters.find((x) => x.root === item.track);
    return `${c ? c.name + ' ' : ''}${b ? b.el.textContent + ' ' : ''}(${item.pos.x.toFixed(1)}, ${item.pos.z.toFixed(1)}) reach ${item.reach}`;
  };

  // counts the runs of an item (a day may give the item a new `run` later, so look again every time)
  function spy(item) {
    if (item.run.bot) return;
    const run = item.run;
    item.run = (...a) => {
      item.runs = (item.runs || 0) + 1;
      return run(...a);
    };
    item.run.bot = true;
  }

  async function leavePhoto() {
    if (game.state !== 'photo') return;
    $('photoExit').click();
    await bot.run(0.3);
  }

  const useOnce = async (item) => {
    // the same as Game.tap() does when the tap hits this item
    if (dist(item.pos, player()) <= item.reach) game.arrive(item);
    else game.walkTo(item.pos.x, item.pos.z, item.reach - 0.1, item);
  };

  // tap on the picture of the thing with the real mouse; when it is off screen, tap the ground towards it first
  const useReal = async (item) => {
    await raf();
    await raf();
    const cv = game.canvas;
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    const v = item.hit.getWorldPosition(player().clone()).project(game.camera);
    const on = v.z < 1 && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97;
    const m = Math.max(Math.abs(v.x), Math.abs(v.y), 0.001);
    const aim = on ? v : v.z < 1 ? { x: (v.x / m) * 0.75, y: (v.y / m) * 0.75 } : { x: 0, y: -0.7 };
    // spots around the middle too: the HUD or a nearer thing may cover it
    for (const [dx, dy] of [[0, 0], [0, 18], [18, 0], [-18, 0], [0, -18], [30, 30], [-30, 30]]) {
      const x = ((aim.x + 1) / 2) * w + dx;
      const y = ((1 - aim.y) / 2) * h + dy;
      if (document.elementFromPoint(x, y) !== cv) continue;
      const before = item.runs || 0;
      await window.__click(x, y);
      await raf();
      if (!on || game.targetItem === item || (item.runs || 0) > before) return;
    }
    if (on) bot.warn(`tap on ${describe(item)} does not hit it (covered by the HUD or another thing)`);
  };

  // walk to an item and use it; true when it was reached on foot
  bot.use = async (item) => {
    spy(item);
    const name = describe(item);
    const runs = item.runs || 0;
    const done = () => (item.runs || 0) > runs;
    bot.taps++;
    let side = 1;
    for (let tries = 0; tries < (bot.real ? 16 : 9); tries++) {
      if (!item.enabled) return true;
      await (bot.real && tries < 12 ? useReal(item) : useOnce(item));
      const day = game.day;
      await bot.run(25, () => done() || !game.target || day !== game.day);
      if (done()) return true;
      if (game.state === 'photo') {
        // the way led past the camera of the photo spot
        await leavePhoto();
        continue;
      }
      if (game.state !== 'play') return true;
      if (bot.real && tries < 6) continue; // off screen: a few ground taps are normal
      // stuck behind something: walk around it, like a child tapping a bit to the side
      bot.detours++;
      const p = player();
      const d = dist(item.pos, p) || 1;
      const go = 2 + tries;
      const q = p.clone();
      q.x += ((-(item.pos.z - p.z) * side + (item.pos.x - p.x) * 0.3) / d) * go;
      q.z += (((item.pos.x - p.x) * side + (item.pos.z - p.z) * 0.3) / d) * go;
      side = -side;
      game.area.clamp(q);
      game.walkTo(q.x, q.z, 0.05, null);
      await bot.run(6, () => !game.target);
    }
    note(bot.unreachable, `${name} in ${game.area.name}, step ${game.step ? game.step.id : '-'}, stopped at (${player().x.toFixed(1)}, ${player().z.toFixed(1)})`);
    bot.warn(`teleported to ${name}`);
    const p = player();
    p.set(item.pos.x, 0, item.pos.z + Math.min(item.reach * 0.8, 3));
    game.arrive(item);
    await bot.run(0.1);
    return false;
  };

  // ------------------------------------------------------------ choosing what to do next
  const mark = () => [game.stepIndex, game.progress, JSON.stringify(game.pending), JSON.stringify(game.bag), game.state, game.day && game.day.id].join('|');

  // things the game itself points at come first, then everything else that has not been tried in this step
  function choose(tried) {
    const p = player();
    const arrow = game.arrowTarget && game.arrow.visible ? game.arrowTarget.pos : null;
    const spots = game.hintSpots ? game.hintSpots() : [];
    let best = null;
    let bestScore = 1e9;
    for (const it of game.items) {
      if (!it.enabled) continue;
      let s = dist(it.pos, p) * 0.1 + (tried.get(it) || 0) * 60 + 100;
      if (arrow && dist(it.pos, arrow) < 1.2) s -= 95;
      else if (spots.some((q) => dist(it.pos, q) < 1.6)) s -= 90;
      else if (bubbleOf(it)) s -= 50;
      if (game.pet && it.track === game.pet.root) s += 100;
      if (s < bestScore) {
        bestScore = s;
        best = it;
      }
    }
    return best;
  }

  // the tray: pick the food shown in the friend's bubble; if that is not clear, try them one after the other
  function pickFromTray(item, attempt) {
    if (!shown('tray')) return;
    const all = [...$('tray').querySelectorAll('button')];
    if (!all.length) return;
    const b = bubbleOf(item);
    (all.find((x) => b && x.textContent.trim() && x.textContent.trim() === b.el.textContent.trim()) || all[attempt % all.length]).click();
  }

  async function dressUp() {
    const pick = (row) => {
      const open = [...$(row).querySelectorAll('.swatch:not(.locked):not(.on)')];
      if (open.length) open[(Math.random() * open.length) | 0].click();
    };
    const was = JSON.stringify(game.saved.outfit);
    pick('skinRow');
    await bot.run(0.6);
    pick('hatRow');
    await bot.run(0.6);
    if (JSON.stringify(game.saved.outfit) === was) bot.warn('the wardrobe did not change the outfit');
    if (bot.moment) await bot.moment('wardrobe');
    $('wardrobeDone').click();
    await bot.run(0.2);
  }

  // play the day that has been started until its end card; returns a report
  bot.playDay = async () => {
    const day = game.day;
    const t0 = game.t;
    const w0 = performance.now();
    const half = Math.floor(day.steps.length / 2);
    const steps = [];
    let tried = new Map();
    let lastStep = -1;
    let lastProgress = game.t;
    let told = {};
    const fail = (why) => ({
      finished: false, why, seconds: Math.round(game.t - t0), wall: (performance.now() - w0) / 1000, steps,
      detail: `state ${game.state}, step ${game.step ? `${game.step.id} ${game.progress}/${game.step.count}` : '-'}, enabled: ${game.items.filter((i) => i.enabled).map(describe).join('; ')}`,
    });
    const tell = async (what) => {
      if (!bot.moment || told[what]) return;
      told[what] = true;
      await bot.moment(what);
    };
    await bot.run(1.5);
    await tell('start');

    while (game.state !== 'done') {
      if (game.t - lastProgress > 150) return fail('no progress for 150 seconds');
      if (game.stepIndex !== lastStep) {
        if (lastStep >= 0) steps[steps.length - 1].seconds = Math.round(game.t - steps[steps.length - 1].from);
        lastStep = game.stepIndex;
        lastProgress = game.t;
        tried = new Map();
        if (game.step) steps.push({ id: game.step.id, from: game.t });
        if (Math.abs(player().y) > 0.5 && game.state === 'play') bot.warn(`the player floats at y=${player().y.toFixed(2)} in step ${game.step && game.step.id}`);
      }
      if (game.stepIndex >= day.steps.length) {
        // the party: only wait for the end card
        await bot.run(2.6);
        await tell('party');
        if (!(await bot.run(60, () => game.state === 'done'))) return fail('the party never ends');
        break;
      }
      if (game.state === 'wardrobe') {
        await dressUp();
        continue;
      }
      if (game.state !== 'play') {
        if (!(await bot.run(60, () => game.state === 'play' || game.state === 'done' || game.state === 'wardrobe' || game.stepIndex >= day.steps.length))) return fail('stuck outside play');
        continue;
      }
      if (game.progress >= game.step.count) {
        await bot.run(4, () => game.stepIndex !== lastStep || game.state !== 'play'); // the next step is on its way
        continue;
      }
      if (game.stepIndex >= half && game.stepIndex > 0) {
        await bot.run(1.2);
        await tell('middle');
        if (game.state !== 'play') continue;
      }
      const item = choose(tried);
      if (!item) {
        await bot.run(1);
        continue;
      }
      const n = tried.get(item) || 0;
      if (n >= 3) {
        // nothing left to try: maybe something is still walking or flying
        await bot.run(3);
      }
      pickFromTray(item, n);
      const before = mark();
      await bot.use(item);
      const useful = await bot.run(1.2, () => mark() !== before);
      if (useful) lastProgress = game.t;
      else if (item.enabled) {
        bot.wrongTaps++;
        tried.set(item, n + 1);
      }
    }
    if (steps.length) steps[steps.length - 1].seconds ??= Math.round(game.t - steps[steps.length - 1].from);
    await bot.run(1);
    if (!shown('end')) return fail('no end card');
    await tell('end');
    if (!game.saved.stickers.includes(day.id)) return fail('the day was not saved');
    return { finished: true, seconds: Math.round(game.t - t0), wall: (performance.now() - w0) / 1000, steps };
  };

  // ------------------------------------------------------------ mini-games
  bot.playMini = async () => {
    const day = game.day;
    const t0 = game.t;
    const w0 = performance.now();
    const out = (finished, why) => ({ finished, why, seconds: Math.round(game.t - t0), wall: (performance.now() - w0) / 1000, steps: [], score: game.score });
    await bot.run(1.5);
    if (bot.moment) await bot.moment('start');
    let halfway = false;
    let fooled = false;
    while (game.state !== 'done') {
      if (game.t - t0 > 240) return out(false, 'the mini-game does not end');
      if (game.t - t0 > 14 && !halfway) {
        halfway = true;
        if (bot.moment) await bot.moment('middle');
      }
      if (day.minigame === 'ride') {
        // steer towards the next gem on the screen
        const z = player().z;
        const next = (game.area.stars || []).filter((s) => !s.taken && s.group.position.z < z - 1).sort((a, b) => b.group.position.z - a.group.position.z)[0];
        if (next) {
          const v = next.group.position.clone().project(game.camera);
          const x = Math.max(-0.9, Math.min(0.9, v.x * 1.6));
          if (bot.real) await window.__click(((x + 1) / 2) * innerWidth, innerHeight * 0.6);
          else day.onTap(game, { x, y: 0 });
        }
        await bot.run(0.25, () => game.state === 'done');
      } else {
        if (!Array.isArray(day.seq)) return out(false, 'cannot read the tune (day.seq)');
        if (!(await bot.run(40, () => day.listening || game.state === 'done'))) return out(false, 'never my turn');
        if (game.state === 'done') break;
        const tile = (i) => {
          const p = game.area.tiles[i].position;
          return game.items.find((it) => dist(it.pos, p) < 0.3);
        };
        let n = day.seq[day.idx];
        if (!fooled) {
          // one wrong stomp: it must only replay the tune
          fooled = true;
          n = (n + 1) % game.area.tiles.length;
        }
        const it = tile(n);
        if (!it) return out(false, `no item on footprint ${n}`);
        await bot.use(it);
        await bot.run(0.5);
      }
    }
    await bot.run(1);
    if (!shown('end')) return out(false, 'no end card');
    if (bot.moment) await bot.moment('end');
    return out(true);
  };

  bot.play = () => (game.day.minigame ? bot.playMini() : bot.playDay());

  // begin a day through the same call the day buttons use
  bot.startDay = async (id) => {
    game.beginDay(id);
    return bot.waitDay(id);
  };
  bot.waitDay = async (id) => {
    const ok = await waitReal(() => game.day && game.day.id === id && (game.state === 'play' || game.state === 'minigame'));
    if (ok) await waitReal(() => !$('fade').classList.contains('on'));
    return ok;
  };
  // screen fades run on the real clock
  async function waitReal(fn, ms = 8000) {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (fn()) return true;
      await bot.run(0.1);
    }
    return fn();
  }

  // ------------------------------------------------------------ the valley
  bot.goHub = async () => {
    if (shown('end')) $('homeBtn').click();
    else game.goHub();
    return waitReal(() => game.day && game.day.hub && game.state === 'play' && !$('fade').classList.contains('on'));
  };

  const station = (key) => {
    const st = game.area.stations[key];
    const at = key === 'booth' ? st.spot : st.pos;
    return game.items.filter((i) => i.enabled).sort((a, b) => dist(a.pos, at) - dist(b.pos, at))[0];
  };
  const plotItem = (i) => {
    const at = game.area.stations.plots[i].pos;
    return game.items.filter((x) => x.enabled).sort((a, b) => dist(a.pos, at) - dist(b.pos, at))[0];
  };

  // each check returns nothing when it went well, or says what is wrong
  const CHECKS = {
    async book() {
      await bot.use(station('book'));
      await bot.run(0.5);
      if (!shown('book')) return 'the book did not open';
      if (bot.moment) await bot.moment('book');
      const thumb = document.querySelector('#bookBody img.thumb');
      if (thumb) {
        const n = game.saved.photos.length;
        thumb.click();
        if (!shown('photoView')) return 'the photo did not open';
        $('photoDelete').click();
        if (game.saved.photos.length !== n - 1) return 'the photo was not deleted';
      }
      $('bookClose').click();
      if (!thumb) return 'no photo in the book';
      if (game.state !== 'play') return 'closing the book does not go back to play';
    },
    async map() {
      await bot.use(station('map'));
      await bot.run(0.5);
      if (!shown('map')) return 'the day map did not open';
      if (bot.moment) await bot.moment('map');
      const n = document.querySelectorAll('#mapRow button').length;
      $('mapClose').click();
      if (n !== 16) return `${n} day buttons, not 16`;
      if (game.state !== 'play') return 'closing the map does not go back to play';
    },
    async photo() {
      const n = game.saved.photos.length;
      await bot.use(station('booth'));
      await bot.run(1.5);
      if (game.state !== 'photo') return 'the photo spot did not start';
      for (const b of $('backdropRow').querySelectorAll('button')) {
        b.click();
        await bot.run(0.4);
      }
      if (bot.moment) await bot.moment('photo');
      $('shutter').click();
      await bot.run(1);
      const got = game.saved.photos.length === n + 1;
      $('photoExit').click();
      await bot.run(0.5);
      if (!got) return 'no photo was saved';
      if (game.state !== 'play') return `state ${game.state} after leaving the photo spot`;
    },
    async wardrobe() {
      await bot.use(station('mirror'));
      await bot.run(0.8);
      if (game.state !== 'wardrobe' || !shown('wardrobe')) return 'the wardrobe did not open';
      const locked = document.querySelector('#skinRow .swatch.locked');
      const skin = game.saved.outfit.skin;
      if (locked) locked.click();
      if (game.saved.outfit.skin !== skin) return 'a locked colour could be chosen';
      await dressUp();
      if (game.state !== 'play') return 'closing the wardrobe does not go back to play';
    },
    async pet() {
      const kinds = ['rex', 'tri', 'steg', 'raptor', 'anky', 'pachy'];
      for (const kind of [kinds[1], kinds[5]]) {
        await bot.use(station('kennel'));
        await bot.run(0.5);
        if (!shown('petPick')) return 'the pet chooser did not open';
        const b = $('petGrid').querySelector(`[aria-label="${kind}"]`);
        if (!b) return `no ${kind} in the pet chooser`;
        b.click();
        if (bot.moment && kind === 'pachy') {
          await raf();
          await bot.moment('petpick');
        }
        $('petNames').querySelector('button').click();
        if (!(await waitReal(() => game.state === 'play' && game.day && game.day.hub && !$('fade').classList.contains('on'), 12000))) return 'did not get back to the valley';
        if (!game.pet || game.saved.pet.kind !== kind) return 'the pet did not change';
      }
      // five taps on the pet: the silly trick
      const it = game.items.find((i) => i.track === game.pet.root);
      if (!it) return 'the pet cannot be tapped';
      for (let i = 0; i < 5; i++) await bot.use(it);
      await bot.run(2);
      if (Math.abs(game.pet.root.position.y) > 0.3) return 'the pet does not land after its trick';
    },
    async eggs() {
      for (let i = 0; i < 3; i++) {
        if (!game.saved.plots[i]) await bot.use(plotItem(i));
        await bot.run(0.4);
        if (!game.saved.plots[i] || !game.area.stations.plots[i].egg) return `no egg in nest ${i}`;
      }
    },
  };
  bot.hubChecks = Object.keys(CHECKS);
  bot.hub = async (name) => {
    if (!(game.day && game.day.hub) && !(await bot.goHub())) return 'the valley did not open';
    const why = await CHECKS[name]();
    // whatever happened, leave the valley ready for the next check
    for (const id of ['book', 'map', 'photoView', 'petPick']) if (shown(id)) $(id).hidden = true;
    if (game.state === 'photo') $('photoExit').click();
    if (game.state === 'wardrobe') $('wardrobeDone').click();
    if (game.state === 'menu') game.state = 'play';
    await bot.run(0.5);
    return why || null;
  };

  // warm the eggs, or hatch the ones that are ready; returns the number of nests still busy
  bot.tendEggs = async () => {
    const S = game.saved;
    for (let i = 0; i < 3; i++) {
      const st = S.plots[i];
      if (!st) continue;
      const n = S.hatched;
      await bot.use(plotItem(i));
      await bot.run(0.4);
      if (st.stage < 3 && !(S.plots[i] && S.plots[i].warmed)) throw new Error(`egg ${i} did not get warm`);
      if (st.stage >= 3) {
        if (S.hatched !== n + 1) throw new Error(`egg ${i} did not hatch`);
        await bot.run(1.6);
        if (S.plots[i]) throw new Error(`nest ${i} is not empty after hatching`);
      }
    }
    if (bot.moment) await bot.moment(`eggs`);
    return S.plots.filter(Boolean).length;
  };

  // from the valley into a mini-game through its station
  bot.enterMini = async (key, id) => {
    await bot.use(station(key));
    return bot.waitDay(id);
  };

  // ------------------------------------------------------------ places, for memory and speed
  bot.showArea = async (name) => {
    for (const id of ['title', 'end', 'hud']) $(id).hidden = true;
    game.day = null;
    game.camOverride = null;
    game.loadArea(name);
    game.state = 'play';
    game.snapCamera();
    await raf();
    await raf();
  };
  bot.memory = () => ({ geometries: game.renderer.info.memory.geometries, textures: game.renderer.info.memory.textures, programs: (game.renderer.info.programs || []).length });

  // triangles and draw calls with and without the shadow pass (worst of five spots), and the time one frame takes
  bot.measure = () => {
    const r = game.renderer;
    const info = r.info;
    const gl = r.getContext();
    const px = new Uint8Array(4);
    const home = player().clone();
    const count = () => {
      info.reset();
      game.update(1 / 60);
      return { tris: info.render.triangles, calls: info.render.calls };
    };
    info.autoReset = false;
    let all = { tris: 0, calls: 0 };
    let main = all;
    for (const [x, z] of game.area.name === 'sky' ? [[0, 0]] : [[0, 0], [-8, -4], [8, -4], [0, -12], [0, -7]]) {
      if (x || z) {
        player().set(x, home.y, z);
        game.area.clamp(player());
        game.snapCamera();
      }
      const a = count();
      if (a.tris <= all.tris) continue;
      all = a;
      r.shadowMap.enabled = true;
      r.shadowMap.autoUpdate = false;
      main = count();
      r.shadowMap.autoUpdate = true;
    }
    info.autoReset = true;
    player().copy(home);
    game.snapCamera();
    const times = [];
    for (let i = 0; i < 45; i++) {
      const t = performance.now();
      game.update(1 / 60);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // waits for the GPU
      if (i >= 10) times.push(performance.now() - t);
    }
    times.sort((a, b) => a - b);
    return { tris: all.tris, calls: all.calls, mainTris: main.tris, mainCalls: main.calls, ms: times[times.length >> 1], worst: times[times.length - 2], player: player().toArray() };
  };
  bot.gpu = () => {
    const gl = game.renderer.getContext();
    const e = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  };
}
