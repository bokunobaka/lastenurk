// Dinoorkester: the dinosaurs are the instruments. Two ways to play:
//   copy the tune   the dinosaurs sing a short tune, each lit up as it sings; the child taps it back. A wrong one looks
//                   puzzled and the tune comes again (nothing is ever lost); after two slips the next one glows. When all
//                   the tunes of a level are done the whole band plays them once more as a concert.
//   free play       tap anybody, any time, with many fingers: every note fits every other. Four sets of instruments,
//                   a backing beat (tortoise, hare), and a recorder.
// Screens: title -> play (level or free) -> win.
import './style.css';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import * as A from './art.js';
import { TOKENS, SETS, FREE_PLATES } from './band.js';
import { levels, makeRounds, targets, beatsOf, bassLine, inGroove, starsFor } from './levels.js';
import { makeStage } from './stage.js';
import { t, lang, setLang, applyText } from './i18n.js';
import { sfx, note, playTune, startBeat, stopBeat, beatMs, unlock, sleep, isMuted, toggleMute, debug } from './sound.js';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const FAST = Number(q.get('fast')) || 1; // dev: everything quicker
const wait = (ms) => new Promise((r) => setTimeout(r, ms / FAST));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const load = (key, other) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || other;
  } catch {
    return other;
  }
};
const store = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
};

// ---------- saved progress: the best star count per finished level ----------
const best = load('dinoorkester.best', {});
const stickerCheck = (quiet = false) =>
  globalThis.LastenurkStickers.progress('dinoorkester', { done: Object.keys(best).length }, { quiet, lang, muted: isMuted() });
stickerCheck(true);
function frontier() {
  let i = 0;
  while (i < levels.length - 1 && best[i]) i++;
  return i;
}

// ---------- state ----------
let mode = 'title'; // title | level | free
let lv = null;
let rounds = [];
let ri = 0;
let phase = 'wait'; // wait | listen | play | count | concert | won | free
let next = 0; // the note of the phrase that comes next
let shown = 0; // while listening: how many dots are out
let slips = 0; // in this phrase
let mistakes = 0;
let taps = []; // when the child's notes came, for the rhythm
let lastTap = 0;
let idle = 0;
let run = 0; // every new thing that happens gets a number: whatever waited for the old one gives up
let tune = null;
let toastTimer = 0, toastOn = false, tipText = '';

const playEl = $('play');
const stage = makeStage($('board'), onTap);
const phrase = () => rounds[ri];

// ---------- title screen ----------
function leave() {
  clearTimeout(toastTimer);
  toastOn = false;
  run++;
  tune?.stop();
  tune = null;
  stopFree();
  stage.setBeat(0);
  stage.setListening(false);
}
function showTitle() {
  leave();
  mode = 'title';
  lv = null;
  playEl.hidden = true;
  $('win').hidden = true;
  $('title').hidden = false;
  renderGrid();
}
function renderGrid() {
  const grid = $('levelGrid'), open = frontier();
  grid.innerHTML = '';
  levels.forEach((l, i) => {
    const b = document.createElement('button');
    b.className = 'lvl';
    let mark = '';
    if (best[i]) {
      b.classList.add('done');
      mark = '★'.repeat(best[i]) + '☆'.repeat(3 - best[i]);
    } else if (i === open) b.classList.add('next');
    if (i > open) {
      b.disabled = true;
      mark = '🔒';
    }
    b.innerHTML = `${i + 1}<small>${mark}</small>`;
    b.setAttribute('aria-label', t('ui.level', { n: i + 1 }));
    b.onclick = () => startLevel(i);
    grid.append(b);
  });
}
const notes = (list) => list.map(([x, y, col, two, s = 1]) => `<g transform="translate(${x} ${y}) scale(${s})">${A.noteShape(col, two)}</g>`).join('');
$('hero').innerHTML = A.svg(
  `<ellipse cx="0" cy="2" rx="500" ry="34" fill="#b9764f"/><ellipse cx="0" cy="-4" rx="500" ry="30" fill="#d08a5f"/>${A.group([['bruuno', -330, -6, 1.12], ['pteri', 26, -250, 0.72, 'sing'], ['stella', 0, -6, 0.98], ['rex', 330, -6, 1, 'sing']])}${notes([[-170, -300, '#ffd36b', true], [200, -330, '#ff9fc8', false, 1.2], [-60, -330, '#8edb7c', false], [450, -330, '#7cc4f0', true]])}`,
  '-520 -400 1040 440'
);
$('playPic').innerHTML = A.svg(
  `<g transform="translate(-92 50) scale(.42)" class="sing">${A.dino('rex')}</g>${notes([[-22, -44, '#ffe27a', false, 0.8]])}<path d="M-6 6 h34 m-12 -12 l13 12 l-13 12" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(92 0) scale(1.15)">${A.hand}</g>`,
  '-180 -78 330 136'
);
$('freePic').innerHTML = A.svg(notes([[-110, 26, '#ff9fc8', true, 1.5], [-20, 44, '#ffe27a', false, 1.9], [58, 10, '#8fd0ff', true, 1.4], [128, 40, '#ffb15c', false, 1.5]]), '-165 -78 330 136');

// ---------- where everybody stands ----------
const boxOf = (who, big) => (!big ? A.BOX[who] : who === 'stella' ? A.stellaBox(big.length) : A.ankiBox(big));
// one actor in a cell [x, y, w, h] of the board
function place(who, toks, cell, { big = null, quiet = false, max = 9 } = {}) {
  const box = boxOf(who, big), [x, y, w, h] = cell, foot = Math.min(26, h * 0.09);
  const scale = Math.min((w * 0.92) / box[2], (h - foot - 14) / box[3], max);
  return { who, toks, box, big, quiet, scale, cell, x: x + w / 2 - (box[0] + box[2] / 2) * scale, y: y + (h + (box[3] - 4) * scale) / 2 - foot * 0.3 };
}
function layout() {
  const r = $('boardWrap').getBoundingClientRect(), bw = Math.max(200, r.width), bh = Math.max(160, r.height);
  const wide = bw / bh > 1.12, W = wide ? (bw / bh) * 640 : 640, H = wide ? 640 : (bh / bw) * 640;
  const list = [];
  if (mode === 'free') {
    const top = 42, ch = (H - top - 6) / (wide ? 2 : 4), cw = W / (wide ? 4 : 2);
    [['bruuno', 'b'], ['tipi', 't'], ['rex', 'r'], ['pteri', 'p']].forEach(([who, k], i) => {
      const c = wide ? i : i % 2, row = wide ? 0 : i >> 1;
      list.push(place(who, [1, 2, 3].map((z) => k + z), [c * cw, top + row * ch, cw, ch], { max: 1.15 }));
    });
    const y = (i) => top + (wide ? 1 : 2 + i) * ch, x = (i) => (wide ? i * 2 * cw : 0);
    list.push(place('stella', FREE_PLATES, [x(0), y(0), 2 * cw, ch], { big: FREE_PLATES }));
    list.push(place('anki', ['a', 'k', 'c'], [x(1), y(1), 2 * cw, ch], { big: ['a', 'k', 'c'] }));
  } else {
    const toks = targets(lv), top = 148, big = toks.some((x) => TOKENS[x].plate) || lv.kind === 'rhythm';
    if (big) {
      const stella = lv.kind === 'tune', friends = stella ? [['bruuno', 'b'], ['anki', 'a']] : [['bruuno', 'b'], ['pteri', 'p']];
      const side = wide ? Math.max(150, Math.min(280, W * 0.17)) : 0, low = wide ? 0 : Math.min(260, (H - top) * 0.32);
      friends.forEach(([who, k], i) => list.push(place(who, [k], wide ? [i ? W - side : 0, top + 60, side, H * 0.42] : [(i * W) / 2, H - low, W / 2, low], { quiet: true, max: 0.9 })));
      list.push(place(stella ? 'stella' : 'anki', toks, [side, top, W - 2 * side, H - top - low], { big: toks, max: 1.7 }));
    } else {
      // as many in a row as makes them biggest
      const n = toks.length;
      let plan = null;
      for (let cols = 1; cols <= n; cols++) {
        const rows = Math.ceil(n / cols), ch = (H - top) / rows;
        const cells = toks.map((_, i) => {
          const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), cw = Math.min(W / inRow, (W / cols) * 1.25);
          return [W / 2 + ((i % cols) - inRow / 2) * cw, top + row * ch, cw, ch];
        });
        const all = toks.map((x, i) => place(TOKENS[x].who, [x], cells[i])), worst = Math.min(...all.map((a) => a.scale));
        if (!plan || worst > plan.worst * 1.02) plan = { worst, cells };
      }
      toks.forEach((x, i) => list.push(place(TOKENS[x].who, [x], plan.cells[i], { max: Math.min(1.7, plan.worst * 1.35) })));
    }
  }
  stage.build({ W, H, floorY: H * (wide ? 0.5 : 0.36), list });
  if (mode === 'level') {
    drawStrip();
    hint();
  }
}

// ---------- the dots at the top ----------
function drawStrip() {
  const g = $('strip');
  if (!g || !lv || !phrase()) return;
  const { W } = stage.size(), ph = phrase(), cy = 84, x0 = 24;
  const total = ph.at(-1).at + 1, minGap = Math.min(...ph.slice(1).map((n, i) => n.at - ph[i].at)), room = W - 2 * x0 - 96;
  const u = Math.min(room / (total + 0.2), 62 / minGap, 92), r = clamp(u * minGap * 0.41, 12, 26);
  const w = (total - 1) * u + 2 * r + 36, left = Math.max(x0 + 92, W / 2 - w / 2 + 20);
  const heights = lv.guide ? ph.map((n) => TOKENS[n.tok].midi).filter(Boolean) : [];
  const lo = Math.min(...heights), hi = Math.max(...heights), order = targets(lv);
  const listen = phase === 'listen' || phase === 'concert' || (phase === 'wait' && !next);
  const dots = ph.map((n, i) => {
    const y = heights.length && hi > lo ? cy + (0.5 - (TOKENS[n.tok].midi - lo) / (hi - lo)) * 30 : cy, x = left + 18 + r + n.at * u;
    const out = listen ? i < shown : i < next;
    const pop = out && i === (listen ? shown : next) - 1 ? ' class="dotIn"' : '';
    let s = `<circle r="${r * 0.62}" fill="#fff" opacity="${listen ? 0.16 : 0.4}"/>`;
    if (out) s = `<g${pop}><circle r="${r + 3.5}" fill="#fff"/>${A.dot(n.tok, r, order.indexOf(n.tok) + 1, true)}</g>`;
    else if (lv.guide) s = `<g transform="scale(.82)" opacity="${listen ? 0.45 : 0.95}">${A.dot(n.tok, r, order.indexOf(n.tok) + 1, true)}</g>`;
    if (!listen && i === next) s = `<circle class="nextDot" r="${r + 2}" fill="none" stroke="#fff" stroke-width="5"/>${s}`;
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${s}</g>`;
  });
  // small dots below: how many tunes there are in the level
  const pips = rounds.map((_, i) => `<circle cx="${left + w / 2 + (i - (rounds.length - 1) / 2) * 24}" cy="${cy + 52}" r="${i === ri ? 8 : 6.5}" fill="${i < ri ? '#ffd36b' : i === ri ? '#fff' : 'rgba(255,255,255,.35)'}"/>`).join('');
  g.innerHTML = `<rect x="${left}" y="${cy - 40}" width="${w}" height="80" rx="40" fill="#2c2160" opacity=".45"/><g transform="translate(${left - 46} ${cy})">${phase === 'concert' ? `<circle r="40" fill="#fff"/><g transform="translate(-6 12) scale(.9)">${A.noteShape('#e070a2')}</g>` : listen ? A.ear : A.hand}</g>${dots.join('')}${pips}`;
}

// ---------- copy the tune ----------
function startLevel(i, seed = q.has('seed') ? Number(q.get('seed')) : Math.floor(Math.random() * 1e6)) {
  leave();
  mode = 'level';
  lv = levels[i];
  rounds = makeRounds(lv, seed);
  ri = 0;
  mistakes = 0;
  shown = next = 0;
  phase = 'wait';
  $('title').hidden = true;
  $('win').hidden = true;
  $('tools').hidden = true;
  playEl.classList.remove('free');
  playEl.hidden = false;
  $('badge').hidden = $('replayBtn').hidden = false;
  $('badge').textContent = i + 1;
  skipIcon(false);
  layout();
  startRound(1100);
  if (lv.song) say(t(`song.${lv.song}`), 4000);
  if (lv.tip) say(t(lv.tip), 6000);
}
function startRound(pause = 500) {
  slips = 0;
  listen(pause);
}
// the dinosaurs sing the phrase
async function listen(pause = 500) {
  const id = ++run;
  tune?.stop();
  phase = 'listen';
  shown = next = 0;
  $('replayBtn').classList.remove('glow');
  stage.glow(null);
  stage.setListening(true);
  setTip(t('do.listen'));
  drawStrip();
  await wait(pause);
  if (id !== run) return;
  const beat = lv.beat / 1000, ph = phrase();
  tune = playTune(ph.map((n) => ({ at: n.at * beat, tok: n.tok })), (e) => {
    stage.hit(e.tok);
    shown++;
    drawStrip();
  }, { speed: FAST, length: (ph.at(-1).at + Math.min(1, ph.at(-1).len)) * beat * 0.8 });
  if (!(await tune.done) || id !== run) return;
  phase = 'play';
  next = 0;
  taps = [];
  idle = 0;
  stage.setListening(false);
  setTip(t('do.play'));
  drawStrip();
  hint();
}
// after two slips (and in the first level when the child waits) the next one glows
const hint = () => stage.glow(phase === 'play' && slips >= 2 ? phrase()[next].tok : null);

function onTap(tok, at) {
  unlock();
  idle = 0;
  if (!tok) return;
  if (mode === 'free') return freeTap(tok, at);
  if (phase === 'count') {
    // one beat too many
    note(tok);
    stage.hit(tok, { at });
    return wrong(tok);
  }
  if (phase !== 'play') return phase === 'listen' ? stage.nod(tok) : phase === 'concert' ? stage.hit(tok, { at }) : undefined;
  const now = performance.now();
  if (now - lastTap < 80) return; // a second finger or the palm
  lastTap = now;
  note(tok);
  stage.hit(tok, { at });
  if (tok !== phrase()[next].tok) return wrong(tok);
  next++;
  taps.push(now / 1000);
  drawStrip();
  if (next < phrase().length) return hint();
  right();
}
async function wrong(tok) {
  const id = ++run;
  phase = 'wait';
  slips++;
  mistakes++;
  stage.glow(null);
  await wait(260);
  if (id !== run) return;
  stage.puzzled(tok, 1500 / FAST);
  sfx.hmm();
  setTip(t('do.oops'));
  await wait(1250);
  if (id === run) listen(250);
}
async function right() {
  const id = ++run, groove = lv.kind === 'rhythm' && inGroove(phrase(), taps, lv.beat / 1000);
  phase = 'wait';
  stage.glow(null);
  const last = phrase().at(-1).tok;
  // with a single drum only the number of beats can go wrong: listen a moment for one too many (not for ever: after two
  // slips a child who loves to drum gets on all the same)
  if (lv.kind === 'rhythm' && targets(lv).length === 1 && slips < 2) {
    phase = 'count';
    await new Promise((r) => setTimeout(r, Math.max(200, 650 / FAST)));
    if (id !== run) return;
    phase = 'wait';
  } else await wait(330);
  if (id !== run) return;
  groove ? sfx.groove() : sfx.yes();
  stage.cheer();
  stage.burst(stage.spot(last), groove ? 18 : 10, groove ? 190 : 120);
  setTip(t(groove ? 'do.groove' : 'do.yes'));
  await wait(1000);
  if (id !== run) return;
  if (ri + 1 >= rounds.length) return concert();
  ri++;
  startRound(350);
}

// ---------- the whole band plays the level's tunes in one go ----------
async function concert() {
  const id = ++run, beat = (lv.beat / 1000) * 0.92;
  phase = 'concert';
  shown = 0;
  const list = lv.grow ? [rounds.at(-1), rounds.at(-1)] : lv.kind === 'rhythm' ? [...rounds.slice(-2), ...rounds.slice(-2)] : rounds;
  const on = targets(lv), { bass, beats } = bassLine(list, (k) => TOKENS[k].midi), events = [];
  let start = 0;
  list.forEach((ph, k) => {
    const row = rounds.indexOf(ph);
    ph.forEach((n, i) => events.push({ at: start + n.at, tok: n.tok, row, i }));
    start += Math.ceil(beatsOf(ph) / 4) * 4;
  });
  // the band underneath: only quietly, and nobody on the stage plays two things at once
  const drummer = !on.includes('a'), seen = (k) => (lv.kind === 'echo' || lv.band ? null : k);
  for (const b of bass) events.push({ at: b.at, inst: 'bass', midi: b.midi, vol: 1, see: seen('b') });
  for (let b = 0; b < beats; b++) {
    if (drummer) events.push({ at: b, inst: b % 2 ? 'bongo' : 'boom', vol: b % 2 ? 0.25 : 0.4, see: lv.kind === 'tune' && !(b % 2) ? seen('a') : null });
    events.push({ at: b + 0.5, inst: 'shaker', vol: 0.22 });
  }
  if (lv.kind === 'rhythm') for (let b = 0; b < beats; b++) events.push({ at: b, inst: 'flute', midi: [79, 76, 81, 79, 76, 72, 74, 76][b % 8], vol: 0.5, see: 'p' });
  events.sort((a, b) => a.at - b.at).forEach((e) => (e.at *= beat));
  say(t('do.concert'), 1e6);
  skipIcon(true);
  drawStrip();
  confetti(20);
  await wait(350);
  if (id !== run) return;
  stage.setBeat((beat * 1000) / FAST, performance.now() + 120);
  tune = playTune(events, (e) => {
    if (e.tok) {
      stage.hit(e.tok);
      ri = e.row;
      shown = e.i + 1;
      drawStrip();
    } else if (e.see) stage.hit(e.see, { notes: false });
  }, { speed: FAST, length: beats * beat });
  await tune.done;
  if (id !== run) return;
  win();
}
function win() {
  run++;
  phase = 'won';
  const i = levels.indexOf(lv), stars = starsFor(mistakes), last = i === levels.length - 1;
  stage.setBeat(0);
  skipIcon(false);
  best[i] = Math.max(best[i] || 0, stars);
  store('dinoorkester.best', best);
  sfx.win();
  confetti();
  const who = lv.kind === 'rhythm' ? ['bruuno', 'anki', 'pteri'] : lv.kind === 'tune' && !lv.band ? ['bruuno', 'stella', 'rex'] : ['tipi', 'rex', 'pteri'];
  $('winPic').innerHTML = A.svg(A.group(who.map((w, k) => [w, [-360, 0, 360][k], w === 'pteri' ? -30 : 0, k === 1 ? 1 : 0.85, 'sing'])) + notes([[-150, -290, '#ffb15c', true, 1.3], [140, -310, '#7cc4f0', false, 1.4]]), '-540 -370 1080 390');
  $('winStars').innerHTML = [0, 1, 2].map((j) => `<span class="${j < stars ? '' : 'off'}" style="animation-delay:${0.2 + j * 0.2}s">⭐</span>`).join('');
  $('winTitle').textContent = t(last ? 'win.final' : 'win.title');
  $('winSong').textContent = lv.song ? t(`song.${lv.song}`) : '';
  $('nextBtn').onclick = () => (last ? showTitle() : startLevel(i + 1));
  $('againBtn').onclick = () => startLevel(i);
  $('win').hidden = false;
  stickerCheck();
}
// the button at the top right: hear the tune again; during the concert: skip it
function skipIcon(skip) {
  const b = $('replayBtn');
  b.innerHTML = skip
    ? A.svg('<path d="M-20 -17 L4 0 L-20 17Z M4 -17 L28 0 L4 17Z" fill="#7a5cc0" stroke="#7a5cc0" stroke-width="5" stroke-linejoin="round" transform="translate(-4 0)"/>', '-40 -40 80 80')
    : A.svg(`<path d="M21 -21 A30 30 0 1 0 30 3" stroke="#7a5cc0" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M31 -36 V-12 H7Z" fill="#7a5cc0" stroke="#7a5cc0" stroke-width="4" stroke-linejoin="round"/><g transform="translate(-7 13) scale(.62)">${A.noteShape('#e070a2')}</g>`, '-40 -40 80 80');
  b.dataset.i18nAria = skip ? 'aria.skip' : 'aria.replay';
  b.setAttribute('aria-label', t(b.dataset.i18nAria));
}
$('replayBtn').onclick = () => {
  unlock();
  if (phase === 'concert') {
    if (tune) tune.stop();
    return;
  }
  if (phase === 'play' || phase === 'listen') listen(200);
};
setInterval(() => {
  if (phase !== 'play' || playEl.hidden || mode !== 'level') return;
  idle += 0.5;
  if (idle >= 7) $('replayBtn').classList.add('glow');
  if (idle >= (lv === levels[0] ? 4 : 14)) stage.glow(phrase()[next].tok);
}, 500);

// ---------- free play ----------
let set = 'band';
let beat = null; // null | slow | fast
let beatT0 = 0;
let rec = null; // { t0, events, beat0 }
let song = load('dinoorkester.song', null);
let playing = null;
const MAX_REC = 90; // seconds
let recTimer = 0;

function startFree() {
  leave();
  mode = 'free';
  phase = 'free';
  lv = null;
  $('title').hidden = true;
  $('win').hidden = true;
  playEl.hidden = false;
  $('badge').hidden = $('replayBtn').hidden = true;
  $('tools').hidden = false;
  playEl.classList.add('free');
  freeButtons();
  layout();
  setTip(t('do.free'));
  say(t('do.zones'), 5000);
}
function freeTap(tok, at) {
  note(tok, { set });
  stage.hit(tok, { at });
  if (rec) rec.events.push({ at: (performance.now() - rec.t0) / 1000, tok, set });
  if (rec?.events.length >= 900) stopRec();
}
function freeButtons() {
  for (const b of $('sets').children) b.setAttribute('aria-pressed', b.dataset.set === set);
  $('beatBtn').setAttribute('aria-pressed', !!beat);
  $('beatBtn').innerHTML = `${A.svg('<g transform="translate(0 6)"><path d="M-26 -8 V16 A26 9 0 0 0 26 16 V-8Z" fill="#ff8080"/><path d="M-26 -4 L-13 22 L0 0 L13 22 L26 -4" stroke="#fff" stroke-width="3.5" fill="none"/><ellipse cy="-8" rx="27" ry="10" fill="#c94f5c"/><ellipse cy="-9" rx="23" ry="7.5" fill="#fff6e2"/><path d="M-30 -32 L-6 -12 M30 -32 L8 -12" stroke="#b07a4f" stroke-width="5" stroke-linecap="round"/></g>', '-40 -40 80 80')}${beat ? `<b>${beat === 'slow' ? '🐢' : '🐇'}</b>` : ''}`;
  $('recBtn').setAttribute('aria-pressed', !!rec);
  $('songBtn').disabled = !song || !!rec;
  $('songBtn').classList.toggle('playing', !!playing);
}
function setBeat(kind, t0) {
  beat = kind;
  if (kind) {
    beatT0 = startBeat(kind, t0);
    stage.setBeat(beatMs(kind), beatT0);
  } else {
    stopBeat();
    stage.setBeat(0);
  }
  if (rec) rec.events.push({ at: (performance.now() - rec.t0) / 1000, beat: kind });
  freeButtons();
}
function stopRec() {
  if (!rec) return;
  clearTimeout(recTimer);
  const { events, beat0, t0 } = rec, first = events.find((e) => e.tok);
  rec = null;
  if (first) {
    // begin right before the first note, unless the beat was switched on earlier in the recording
    const cut = events[0].tok ? Math.max(0, first.at - 0.35) : 0;
    song = { v: 1, events: events.map((e) => ({ ...e, at: Math.round((e.at - cut) * 1000) / 1000 })), beat0: beat0 && { kind: beat0.kind, ms: Math.round(t0 - beat0.t0 + cut * 1000) } };
    store('dinoorkester.song', song);
  }
  setTip(t('do.free'));
  freeButtons();
}
function stopSong() {
  if (!playing) return;
  const p = playing;
  playing = null;
  p.stop();
  setBeat(null);
  setTip(t('do.free'));
}
async function playSong() {
  setBeat(null);
  setTip(t('do.song'));
  if (song.beat0) setBeat(song.beat0.kind, performance.now() + 120 - song.beat0.ms);
  const mine = (playing = playTune(song.events, (e) => (e.tok ? stage.hit(e.tok) : setBeat(e.beat)), { length: song.events.at(-1).at + 1.2 }));
  freeButtons();
  await mine.done;
  if (playing === mine) stopSong();
}
function stopFree() {
  stopRec();
  stopSong();
  if (beat) setBeat(null);
}
$('sets').innerHTML = Object.entries(SETS).map(([id, s]) => `<button type="button" class="round" data-set="${id}" data-i18n-aria="aria.${id}">${s.icon}</button>`).join('');
for (const b of $('sets').children)
  b.onclick = () => {
    set = b.dataset.set;
    freeButtons();
    // a little taste of the new sound
    ['t2', '1', '3'].forEach((tok, i) => note(tok, { set, vol: 0.7, delay: i * 0.13 }));
  };
$('beatBtn').onclick = () => {
  if (playing) stopSong();
  setBeat(beat === null ? 'slow' : beat === 'slow' ? 'fast' : null);
};
$('recBtn').onclick = () => {
  if (rec) return stopRec();
  stopSong();
  rec = { t0: performance.now(), events: [], beat0: beat && { kind: beat, t0: beatT0 } };
  recTimer = setTimeout(stopRec, MAX_REC * 1000);
  setTip(t('do.rec'));
  freeButtons();
};
$('songBtn').onclick = () => (playing ? stopSong() : playSong());

// ---------- little helpers ----------

function setTip(text) {
  tipText = text;
  if (!toastOn) $('tip').textContent = text;
}
// something for the grown-up to read; afterwards the usual line is back
function say(text, ms) {
  const el = $('tip');
  toastOn = true;
  el.textContent = text;
  el.classList.remove('say');
  void el.offsetWidth;
  el.classList.add('say');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastOn = false;
    el.classList.remove('say');
    el.textContent = tipText;
  }, ms);
}
function confetti(n = 44) {
  const box = $('confetti'), colors = ['#ff8fa8', '#ffd36b', '#7cc4f0', '#7ccf6a', '#b99af0', '#ffb15c'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    if (i % 3 === 0) {
      c.className = 'l';
      c.textContent = i % 2 ? '♪' : '♫';
      c.style.color = colors[i % colors.length];
    } else c.style.background = colors[i % colors.length];
    box.append(c);
    setTimeout(() => c.remove(), 3600);
  }
}

// ---------- wiring ----------
$('playBtn').onclick = () => {
  unlock();
  startLevel(frontier());
};
$('freeBtn').onclick = () => {
  unlock();
  startFree();
};
$('levelsBtn').onclick = showTitle;
const muteBtn = $('muteBtn');
muteBtn.textContent = isMuted() ? '🔇' : '🔊';
muteBtn.onclick = () => (muteBtn.textContent = toggleMute() ? '🔇' : '🔊');
// a turned tablet, but also a top row that got lower
let size = '';
new ResizeObserver(([e]) => {
  const now = `${Math.round(e.contentRect.width)} ${Math.round(e.contentRect.height)}`;
  if (!playEl.hidden && now !== size && mode !== 'title') layout();
  size = now;
}).observe($('boardWrap'));
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click']) window.addEventListener(ev, unlock, { capture: true, passive: true });
// another app, or the screen locked: everything stops; a level waits and sings its tune again
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'free') stopFree();
    else if (phase === 'listen') {
      run++;
      tune?.stop();
    } else if (phase === 'concert') tune?.stop();
    sleep();
  } else {
    unlock();
    if (mode === 'level' && phase === 'listen') listen(900);
  }
});
document.addEventListener('contextmenu', (e) => e.preventDefault());

function showLang() {
  for (const b of document.querySelectorAll('.langs button')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  $('cornerBtn').href = `../../?lang=${lang}`;
}
for (const b of document.querySelectorAll('.langs button'))
  b.onclick = () => {
    setLang(b.dataset.lang);
    showLang();
    renderGrid();
  };
applyText();
showLang();

// on the lastenurk site (/games/<name>/) the title screen gets a button back to the landing page
if (/\/games\/[^/]+\/(index\.html)?$/.test(location.pathname)) $('cornerBtn').hidden = false;

// dev shortcuts: ?level=5 opens that level straight away, ?free opens free play; &seed=N fixes the tunes; &fast=4 hurries;
// &auto plays by itself (taps the right ones), &auto=wrong slips once in every tune first, &auto=stop stays on the win card
if (q.has('level')) startLevel(clamp(Number(q.get('level')) - 1, 0, levels.length - 1));
else if (q.has('free')) startFree();
else showTitle();
if (q.has('auto')) {
  const tap = (tok) => {
    const p = stage.toScreen(stage.spot(tok)), el = document.elementFromPoint(p.x, p.y);
    el?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1, clientX: p.x, clientY: p.y }));
  };
  let tried = '';
  setInterval(() => {
    if (phase === 'won' && !$('win').hidden && q.get('auto') !== 'stop') return $('nextBtn').click();
    const key = `${levels.indexOf(lv)}/${ri}`;
    if (phase === 'count' && q.get('auto') === 'wrong' && tried !== key) {
      tried = key;
      return tap(targets(lv)[0]);
    }
    if (mode !== 'level' || phase !== 'play') return;
    const want = phrase()[next].tok;
    if (q.get('auto') === 'wrong' && tried !== key) {
      const other = targets(lv).find((x) => x !== want);
      if (other) {
        tried = key;
        return tap(other);
      }
    }
    tap(want);
  }, Math.max(90, 420 / FAST));
}

// lets a test script see the state
window.__do = () => ({ mode, phase, lv, level: levels.indexOf(lv), rounds, ri, next, slips, mistakes, best, set, beat, rec, song, playing: !!playing, sound: debug(), spot: (tok) => stage.toScreen(stage.spot(tok)) });

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
