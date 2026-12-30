// Frida riidekapp: dress princess Frida and Rex the dinosaur. In the levels the picture says what is needed (rain, snow, a ball, a photo to
// copy, one sock of a pair …) and the child drags or taps the things from the wardrobe. A wrong thing is tried on for a moment, with a
// shiver or a giggle, and goes back. Free dress-up: everything, in any colour and pattern, dancing, and an album of photos.
import './style.css';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import { ITEMS, COLOURS, PATTERNS, SHELVES, slotOf, fits, own, same, put } from './wear.js';
import { levels, makeRounds, PLACES, missingFirst, starsFor, patterned } from './levels.js';
import { patternDefs, look as cloth, star5, heart } from './clothes.js';
import { doll, alone, HEIGHT } from './dolls.js';
import { scene, burst, PLACE_IDS } from './places.js';
import { t, pick, lang, setLang, applyText } from './i18n.js';
import { sfx, unlock, isMuted, toggleMute } from './sound.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const q = new URLSearchParams(location.search);
const FAST = Number(q.get('fast')) || 1; // dev: everything quicker
const wait = (ms) => new Promise((r) => setTimeout(r, ms / FAST));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const arch = (k) => Math.sin(k * Math.PI);
const wave = (k, n = 1) => Math.sin(k * Math.PI * 2 * n);
function tween(ms, f) {
  return new Promise((done) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = clamp(((now - t0) * FAST) / ms, 0, 1);
      f(k);
      if (k < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}
document.body.insertAdjacentHTML('afterbegin', patternDefs());

// ---------- what is saved ----------
const load = (key, other) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? other;
  } catch {
    return other;
  }
};
const save = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
};
const SAVE = 'frida-riidekapp.best', FREE = 'frida-riidekapp.free', ALBUM = 'frida-riidekapp.album';
const PHOTOS = 12;
// saved looks: only things that (still) exist
const clean = (who, l) => Object.fromEntries(Object.entries(l || {}).filter(([s, v]) => v && ITEMS[v.id]?.slot === s && fits(who, v.id) && COLOURS[v.c] && PATTERNS.includes(v.p)));
const cleanSet = (o) => ({ frida: clean('frida', o?.frida), rex: clean('rex', o?.rex), place: PLACE_IDS.includes(o?.place) ? o.place : 'room' });
const best = load(SAVE, {}) || {};
const stickerCheck = (quiet = false) => globalThis.LastenurkStickers.progress('frida-riidekapp', { done: Object.keys(best).length }, { quiet, lang, muted: isMuted() });
stickerCheck(true);
function frontier() {
  let i = 0;
  while (i < levels.length - 1 && best[i]) i++;
  return i;
}

// ---------- state ----------
let mode = ''; // '' | 'level' | 'free'
let lv = null, rounds = [], ri = 0, round = null;
let left = []; // the things of this round that are still to go on
let mistakes = 0, busy = false, won = false, idle = 0, slipsHere = 0;
let shown = true; // memory: the photo can be seen
let peekTimer = 0;
let runId = 0; // changes when the round or the screen changes: old animations stop
let looks = { frida: {}, rex: {} };
let moods = { frida: 'happy', rex: 'happy' };
let place = 'room';
let active = 'frida'; // who is dressed
let shelf = 'clothes', current = ''; // free: the open page, the slot that the colours change
const paints = { frida: {}, rex: {} }; // free: the colour last used on each thing
let G = null;
let drag = null;

const stage = $('stage'), playEl = $('play'), rack = $('rack');

// ---------- small pictures of things ----------
const boxes = {};
const probe = document.createElementNS(NS, 'svg');
probe.setAttribute('style', 'position:absolute;width:10px;height:10px;left:-999px;top:0;overflow:hidden');
probe.setAttribute('aria-hidden', 'true');
document.body.append(probe);
function boxOf(id) {
  if (!boxes[id]) {
    probe.innerHTML = `<g>${alone(own(id))}</g>`;
    const b = probe.firstChild.getBBox();
    probe.innerHTML = '';
    if (!b.width) return [-100, -400, 200, 400];
    const s = Math.max(b.width, b.height, 60) * 1.02 + 14; // the box leaves out the thickness of the lines
    boxes[id] = [b.x + b.width / 2 - s / 2, b.y + b.height / 2 - s / 2, s, s];
  }
  return boxes[id];
}
const thing = (v) => `<svg viewBox="${boxOf(v.id).join(' ')}">${alone(v)}</svg>`;
const say = (v) => `${v.p === 'plain' || ITEMS[v.id].fixed ? '' : `${t(`pat.${v.p}`)} `}${ITEMS[v.id].fixed ? '' : `${t(`col.${v.c}`)} `}${pick(ITEMS[v.id].name)}`;
// a dressed doll in a place, as a photo
function photo(set, who, w = 300, h = 380) {
  const both = who === 'both', H = 460, W = (H * w) / h, s = scene(set.place, W + 160, 420, 40);
  const x = both ? W * 0.24 : 0;
  const d = (id, dx, k = 1) => `<g transform="translate(${dx} 0) scale(${k})">${doll(id, set[id], { mood: 'giggle' })}</g>`;
  return `<svg viewBox="${-W / 2} -420 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${s.back}${both ? d('frida', -x) + d('rex', x - 14, 0.92) : d(who, who === 'rex' ? -14 : 0, who === 'rex' ? 1.15 : 1)}</svg>`;
}

// ---------- title screen ----------
function leave() {
  runId++;
  clearTimeout(peekTimer);
  stopHint();
  endDrag();
}
function showTitle() {
  leave();
  mode = '';
  for (const id of ['play', 'win', 'album']) $(id).hidden = true;
  $('title').hidden = false;
  renderGrid();
}
function renderGrid() {
  const grid = $('levelGrid');
  grid.innerHTML = '';
  const open = frontier();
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
const FIRST_LOOK = {
  frida: { dress: own('ballgown'), head: own('crown'), feet: own('partyshoes'), held: own('wand') },
  rex: { neck: { id: 'scarf', c: 'red', p: 'stripes' }, head: { id: 'conehat', c: 'purple', p: 'dots' }, feet: own('rainboots') },
};

// ---------- a level ----------
function startLevel(i, seed = q.has('seed') ? Number(q.get('seed')) : Math.floor(Math.random() * 1e6)) {
  leave();
  mode = 'level';
  lv = levels[i];
  rounds = makeRounds(lv, seed);
  ri = 0;
  mistakes = 0;
  won = false;
  $('title').hidden = $('win').hidden = true;
  playEl.hidden = false;
  playEl.classList.remove('free');
  $('badge').textContent = i + 1;
  startRound();
  if (lv.tip) toast(t(lv.tip), 6500);
}
const hasCard = () => mode === 'level' && ['copy', 'memory', 'pair', 'rule'].includes(round.kind);
const roundTip = () => (!round ? '' : round.kind === 'place' ? t(`do.${round.place}`) : t(`do.${round.kind}`));
async function startRound() {
  const id = ++runId;
  clearTimeout(peekTimer);
  stopHint();
  round = rounds[ri];
  left = [...round.want];
  active = round.who;
  place = round.place;
  looks = { frida: {}, rex: {}, [active]: { ...round.look } };
  if (round.kind === 'pair') looks[active] = put(looks[active], round.want[0]);
  moods = { frida: 'happy', rex: 'happy' };
  slipsHere = 0;
  idle = 0;
  shown = true;
  busy = true;
  setTip(roundTip());
  $('rounds').innerHTML = rounds.map((_, k) => `<i class="${k < ri ? 'done' : k === ri ? 'now' : ''}"></i>`).join('');
  drawNeeds();
  drawRack();
  layout();
  const el = mover(active);
  sfx.whoosh();
  await tween(520, (k) => id === runId && el.setAttribute('transform', `translate(${(1 - ease(k)) * G.W * 0.7} ${-Math.abs(wave(k, 1)) * 26})`));
  if (id !== runId) return;
  el.removeAttribute('transform');
  busy = false;
  if (round.kind === 'memory') peekTimer = setTimeout(hideCard, (3500 + 1300 * round.want.length) / FAST);
}

// how many things are needed, and which are on
function drawNeeds() {
  const on = round.want.filter((v) => !left.includes(v));
  $('needs').innerHTML = round.want.map((_, k) => `<i class="${on[k] ? 'on' : ''}">${on[k] ? thing(on[k]) : ''}</i>`).join('');
}

// ---------- the rack ----------
function button(v, cls = '') {
  const b = document.createElement('button');
  b.className = `thing ${cls}`;
  b.innerHTML = thing(v);
  b.setAttribute('aria-label', say(v));
  b.addEventListener('pointerdown', (e) => onDown(e, v, b));
  b.addEventListener('click', (e) => e.detail === 0 && choose(v, b)); // keyboard
  b.v = v;
  return b;
}
function drawRack() {
  rack.innerHTML = '';
  if (mode === 'free') {
    for (const id of SHELVES.find(([s]) => s === shelf)[1]) {
      if (!fits(active, id)) continue;
      const v = paints[active][id] || own(id);
      rack.append(button(v, looks[active][ITEMS[id].slot]?.id === id ? 'on' : ''));
    }
  } else for (const v of round.rack) rack.append(button(v, round.want.some((x) => same(x, v)) && !left.some((x) => same(x, v)) ? 'gone' : ''));
  sizeRack();
}
// as many columns as make the things biggest
function sizeRack() {
  const n = rack.children.length, r = rack.getBoundingClientRect(), gap = 10;
  let size = 0, cols = 1;
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c), s = Math.min((r.width - gap * (c - 1)) / c, (r.height - gap * (rows - 1)) / rows, 215);
    if (s > size + 0.5) (size = s), (cols = c);
  }
  size = Math.floor(size);
  const side = Math.max(0, (r.width - size * cols - gap * (cols - 1)) / 2 - 2);
  rack.style.setProperty('--size', `${size}px`);
  rack.style.padding = `0 ${Math.floor(side)}px`; // so that no more than `cols` fit in a row
}

// ---------- the stage ----------
const mover = (who) => stage.querySelector(`#d-${who} .move`);
function drawDoll(who) {
  const el = mover(who);
  if (el) el.innerHTML = doll(who, looks[who], { mood: moods[who], one: mode === 'level' && round.kind === 'pair' && left.length ? slotOf(round.want[0]) : '' });
}
function layout() {
  if (!mode) return;
  sizeRack();
  const r = $('stageWrap').getBoundingClientRect(), a = Math.max(120, r.width) / Math.max(120, r.height);
  const minW = mode === 'free' ? 520 : hasCard() ? 470 : 330;
  const W = Math.max(500 * a, minW), H = W / a, B = clamp(H * 0.1, 46, 90), T = H - B;
  const card = hasCard(), x = {};
  if (mode === 'free') (x.frida = -W * 0.21), (x.rex = W * 0.23);
  else x[active] = (card ? W * 0.2 : 0) - (active === 'rex' ? 14 : 0);
  G = { W, H, T, B, x, k: { frida: 1, rex: mode === 'free' ? 0.95 : 1.12 }, card: { x: -Math.min(W * 0.27, 250), y: -Math.min(T - 150, 262), s: Math.min(1.12, (W * 0.5) / 226) } };
  const s = scene(place, W, T, B);
  stage.style.setProperty('--fall', `${H}px`); // how far rain and snow fall before they start again
  stage.setAttribute('viewBox', `${-W / 2} ${-T} ${W} ${H}`);
  stage.innerHTML = `<g id="backG">${s.back}</g><g id="cardG"></g>${Object.keys(x).map((who) => `<g id="d-${who}" class="dollG" transform="translate(${x[who]} 0) scale(${G.k[who]})"><ellipse class="spot" cy="2" rx="${who === 'rex' ? 84 : 78}" ry="13" fill="#3b2e5a" opacity=".13"/><g class="move"></g></g>`).join('')}<g id="frontG">${s.front}</g><g id="fx"></g>`;
  for (const who of Object.keys(x)) {
    drawDoll(who);
    $(`d-${who}`).addEventListener('pointerdown', (e) => onDoll(e, who));
  }
  markActive();
  playEl.classList.toggle('carded', card);
  if (card) drawCard();
}
function markActive() {
  if (mode !== 'free') return;
  for (const who of ['frida', 'rex']) {
    const el = stage.querySelector(`#d-${who} .spot`);
    el.setAttribute('fill', who === active ? '#ffd45e' : '#3b2e5a');
    el.setAttribute('opacity', who === active ? 0.95 : 0.13);
    el.setAttribute('ry', who === active ? 18 : 13);
  }
}
// the photo to copy, the missing sock, or the colour or pattern to look for
function drawCard(turn = 1) {
  const { x, y, s } = G.card;
  const frame = (inner, col = '#fff') => `<rect x="-103" y="-134" width="206" height="276" rx="18" fill="#3b2e5a" opacity=".16"/><rect x="-103" y="-140" width="206" height="276" rx="18" fill="${col}"/>${inner}<rect x="-26" y="-152" width="52" height="22" rx="4" fill="#ffd45e" opacity=".9" transform="rotate(-4)"/>`;
  let o;
  if (round.kind === 'pair') {
    const v = round.want[0], b = boxOf(v.id);
    // half of the pair, big
    const cut = b[2] / 2, h = Math.min(b[3], 200);
    o = frame(`<rect x="-88" y="-124" width="176" height="244" rx="10" fill="#fdeff9"/><g transform="translate(-44 0) scale(${Math.min(84 / (cut * 0.95), 190 / h)}) translate(${-(b[0] + b[2] * 0.73)} ${-(b[1] + b[3] / 2)})"><clipPath id="halfC"><rect x="${b[0] + cut}" y="${b[1]}" width="${cut}" height="${b[3]}"/></clipPath><g clip-path="url(#halfC)">${alone(v)}</g></g><text class="ask" x="46" y="28" text-anchor="middle">?</text>`);
  } else if (round.kind === 'rule') {
    const pat = PATTERNS.includes(round.rule), f = pat ? 'url(#ruleP)' : COLOURS[round.rule][0], d = pat ? '#8f88ad' : COLOURS[round.rule][1];
    const fig = (px, py, k) => (round.rule === 'dots' ? `<circle cx="${px}" cy="${py}" r="${15 * k}" fill="#7a6bb0"/>` : round.rule === 'hearts' ? heart(px, py, 2.1 * k, '#7a6bb0') : star5(px, py, 18 * k, '#7a6bb0'));
    const inner = !pat ? '' : round.rule === 'stripes' ? [-62, -26, 10, 46].map((py) => `<rect x="-70" y="${py}" width="140" height="17" fill="#7a6bb0"/>`).join('') : [[-36, -48], [36, -48], [0, -4], [-36, 40], [36, 40]].map(([px, py]) => fig(px, py, 1)).join('');
    o = frame(`<path d="M-78 -86 Q-39 -98 0 -86 T78 -86 V74 Q39 88 0 76 T-78 74Z" fill="${pat ? '#efeaf8' : f}" stroke="${d}" stroke-width="5" stroke-linejoin="round"/>${inner}${[...Array(round.count)].map((_, k) => `<circle cx="${(k - (round.count - 1) / 2) * 34}" cy="108" r="11" fill="${k < round.count - left.length ? '#79cf68' : '#e6def2'}"/>`).join('')}`);
  } else if (!shown) o = frame(`<rect x="-88" y="-124" width="176" height="244" rx="10" fill="#b99af0"/>${[[-44, -80], [44, -80], [-44, 76], [44, 76]].map(([a, b]) => star5(a, b, 15, '#d3bdf8')).join('')}<ellipse rx="50" ry="33" fill="#fff"/><circle r="20" fill="#5fb0ee"/><circle r="10" fill="#3b2e5a"/><circle cx="6" cy="-7" r="5" fill="#fff"/>`);
  else {
    const who = round.who, k = who === 'rex' ? 0.56 : 0.54;
    o = frame(`<clipPath id="cardC"><rect x="-90" y="-126" width="180" height="248" rx="10"/></clipPath><rect x="-90" y="-126" width="180" height="248" rx="10" fill="#dff3fc"/><g clip-path="url(#cardC)"><ellipse cy="112" rx="110" ry="30" fill="#bfe6b0"/><g transform="translate(${who === 'rex' ? 6 : 0} 108) scale(${k})">${doll(who, round.result)}</g></g>`);
  }
  $('cardG').innerHTML = `<g transform="translate(${x} ${y}) rotate(-2) scale(${s * turn} ${s})">${o}</g>`;
  $('cardG').style.cursor = round.kind === 'memory' ? 'pointer' : '';
  $('cardG').onpointerdown = round.kind === 'memory' ? peek : null;
}
async function flip(to) {
  const id = runId;
  sfx.flip();
  await tween(150, (k) => id === runId && drawCard(1 - k * 0.98));
  if (id !== runId) return;
  shown = to;
  await tween(150, (k) => id === runId && drawCard(0.02 + k * 0.98));
}
function hideCard() {
  clearTimeout(peekTimer);
  if (mode === 'level' && round.kind === 'memory' && shown && !won) flip(false);
}
function peek(e) {
  e?.preventDefault();
  unlock();
  idle = 0;
  if (won || !left.length) return;
  clearTimeout(peekTimer);
  if (shown) return hideCard();
  flip(true);
  peekTimer = setTimeout(hideCard, 3200 / FAST);
}

// ---------- dragging and tapping ----------
function onDown(e, v, b) {
  if (drag) return;
  e.preventDefault();
  unlock();
  idle = 0;
  stopHint();
  drag = { v, b, id: e.pointerId, sx: e.clientX, sy: e.clientY, ghost: null };
}
function endDrag() {
  drag?.ghost?.remove();
  drag?.b.classList.remove('held');
  drag = null;
}
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 9 || (mode === 'level' && busy)) return;
    const s = drag.b.getBoundingClientRect().width * 1.15;
    drag.ghost = ghost(drag.v, s);
    drag.b.classList.add('held');
    sfx.pick();
  }
  drag.ghost.style.transform = `translate(${e.clientX - drag.ghost.s / 2}px, ${e.clientY - drag.ghost.s / 2}px)`;
});
window.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  if (!d.ghost) {
    endDrag();
    return choose(d.v, d.b);
  }
  const s = $('stageWrap').getBoundingClientRect();
  const hit = e.clientX > s.left && e.clientX < s.right && e.clientY > s.top && e.clientY < s.bottom;
  if (hit) {
    // in free play the thing goes to whoever is nearer
    if (mode === 'free') {
      const who = toStage(e.clientX, e.clientY).x < (G.x.frida + G.x.rex) / 2 ? 'frida' : 'rex';
      if (who !== active && fits(who, d.v.id)) setActive(who);
    }
    endDrag();
    return choose(d.v, d.b, true);
  }
  sfx.off();
  endDrag();
});
window.addEventListener('pointercancel', (e) => drag && e.pointerId === drag.id && endDrag());
function ghost(v, s) {
  const g = document.createElement('div');
  g.className = 'ghost';
  g.style.width = g.style.height = `${s}px`;
  g.innerHTML = thing(v);
  g.s = s;
  document.body.append(g);
  return g;
}
const toStage = (x, y) => new DOMPoint(x, y).matrixTransform(stage.getScreenCTM().inverse());
// where a thing goes on the doll, in the doll's own units
const SPOT = { head: [0, -345], face: [0, -284], neck: [0, -212], top: [0, -185], dress: [0, -150], coat: [0, -165], bottom: [0, -110], legs: [0, -40], feet: [0, -18], hands: [60, -140], held: [70, -150], back: [0, -180], waist: [0, -148] };
const RSPOT = { head: [38, -272], face: [48, -240], neck: [18, -172], hands: [74, -126], held: [78, -140], back: [-60, -150], feet: [20, -20], legs: [20, -30] };
function spot(slot, who = active) {
  const [x, y] = (who === 'rex' && RSPOT[slot]) || (who === 'rex' ? [4, -122] : SPOT[slot]);
  return { x: G.x[who] + x * G.k[who], y: y * G.k[who] };
}
function onScreen({ x, y }) {
  const p = new DOMPoint(x, y).matrixTransform(stage.getScreenCTM());
  return p;
}
async function fly(v, b) {
  const r = b.getBoundingClientRect(), g = ghost(v, r.width), to = onScreen(spot(slotOf(v)));
  await tween(260, (k) => {
    const e = ease(k);
    g.style.transform = `translate(${r.left + (to.x - r.width / 2 - r.left) * e}px, ${r.top + (to.y - r.width / 2 - r.top) * e - arch(k) * 40}px) scale(${1 + 0.15 * arch(k)})`;
  });
  g.remove();
}
const choose = (v, b, dropped = false) => (mode === 'free' ? wearFree(v, b, dropped) : tryOn(v, b, dropped));

async function tryOn(v, b, dropped) {
  if (busy || won || b.classList.contains('gone')) return;
  const id = runId, who = active;
  if (round.kind === 'memory' && shown) hideCard();
  busy = true;
  b.classList.add('held');
  if (!dropped) {
    sfx.pick();
    await fly(v, b);
  }
  b.classList.remove('held');
  if (id !== runId) return;
  const first = round.kind === 'order' ? missingFirst(v.id, left.map((x) => x.id)) : null;
  const right = left.find((x) => same(x, v));
  if (right && !first) {
    left = left.filter((x) => x !== right);
    looks[who] = put(looks[who], right);
    b.classList.add('gone');
    sfx.wear(round.want.length - left.length - 1);
    drawDoll(who);
    drawNeeds();
    if (round.kind === 'rule') drawCard();
    sparkle(spot(slotOf(v)));
    slipsHere = 0;
    $('hintBtn').classList.remove('glow');
    if (!left.length) return finishRound(id);
    busy = false;
    await tween(300, (k) => id === runId && mover(who)?.setAttribute('transform', `translate(0 ${-arch(k) * 12}) scale(${1 + arch(k) * 0.03} ${1 - arch(k) * 0.03})`));
    return;
  }
  // wrong: on for a moment, with a face to go with it
  mistakes++;
  slipsHere++;
  const why = first ? 'order' : round.kind === 'place' ? PLACES[round.place].bad[v.id] : round.kind === 'rule' ? 'rule' : 'look';
  const before = looks[who], pairOff = round.kind === 'pair';
  if (!pairOff) looks[who] = put(looks[who], v);
  moods[who] = { hot: 'hot', cold: 'cold', wet: 'wow', silly: 'giggle', order: 'giggle' }[why] || 'hmm';
  drawDoll(who);
  ({ hot: sfx.hot, cold: sfx.cold, wet: sfx.wet, silly: sfx.giggle, order: sfx.giggle })[why]?.() ?? sfx.no();
  toast(first ? t('oops.order', { a: pick(ITEMS[first].name), b: pick(ITEMS[v.id].name) }) : t(`oops.${why}`));
  const el = mover(who), head = G.x[who];
  if (why === 'hot' || why === 'wet') drops(head, -HEIGHT[who] * G.k[who] * 0.86);
  await tween(1150, (k) => {
    if (id !== runId) return;
    const m = moods[who];
    el.setAttribute('transform', m === 'cold' ? `translate(${wave(k, 13) * 4} 0)` : m === 'giggle' ? `translate(0 ${-Math.abs(wave(k, 2)) * 13}) rotate(${wave(k, 2) * 3})` : m === 'hot' ? `scale(${1 + wave(k, 1.5) * 0.025} ${1 - Math.abs(wave(k, 1.5)) * 0.04})` : `rotate(${wave(k, 2) * 4 * (1 - k)})`);
  });
  if (id !== runId) return;
  el.removeAttribute('transform');
  looks[who] = before;
  moods[who] = 'happy';
  drawDoll(who);
  sfx.off();
  b.classList.add('shake');
  setTimeout(() => b.classList.remove('shake'), 500);
  if (slipsHere >= 3) $('hintBtn').classList.add('glow');
  busy = false;
}

async function finishRound(id) {
  const who = active;
  moods[who] = 'giggle';
  if (round.kind === 'memory' && !shown) flip(true);
  await wait(250);
  if (id !== runId) return;
  drawDoll(who);
  toast(t('yes'), 2200);
  sfx.yay();
  if (who === 'rex') wait(350).then(() => id === runId && sfx.roar());
  shower();
  const el = mover(who);
  await tween(1500, (k) => {
    if (id !== runId) return;
    el.setAttribute('transform', `translate(0 ${-Math.abs(wave(k, 1.5)) * 46}) scale(${place === 'ball' ? Math.cos(k * Math.PI * 4) || 0.01 : 1} 1)`);
    wavingArms(who, Math.abs(wave(k, 2.5)));
  });
  if (id !== runId) return;
  el.removeAttribute('transform');
  wavingArms(who, 0);
  await wait(500);
  if (id !== runId) return;
  ri++;
  if (ri < rounds.length) startRound();
  else win();
}
// the arms go up (0 … 1)
function wavingArms(who, k) {
  const [x, y, a] = who === 'rex' ? [32, -148, 60] : [33, -211, 74];
  for (const [cls, s] of [['r', -1], ['l', who === 'rex' ? -0.7 : 1]]) stage.querySelector(`#d-${who} .arm.${cls}`)?.setAttribute('transform', `rotate(${s * a * k} ${who === 'rex' || s < 0 ? x : -x} ${y})`);
}

// ---------- little things in the air ----------
function air(inner) {
  const g = document.createElementNS(NS, 'g');
  g.innerHTML = inner;
  $('fx')?.append(g);
  return g;
}
function sparkle({ x, y }) {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, el = air(star5(0, 0, 8, ['#ffd45e', '#ff9fc8', '#8fd3ff'][i % 3]));
    tween(520, (k) => {
      el.setAttribute('transform', `translate(${x + Math.cos(a) * (20 + 62 * ease(k))} ${y + Math.sin(a) * (20 + 62 * ease(k))}) rotate(${k * 160}) scale(${1.2 - k})`);
    }).then(() => el.remove());
  }
}
function drops(x, y) {
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1, el = air('<path d="M0 -14 C10 0 9 11 0 11 C-9 11 -10 0 0 -14Z" fill="#6db7ec"/>');
    wait(i * 90).then(() => tween(700, (k) => (el.setAttribute('transform', `translate(${x + s * (56 + 46 * k)} ${y - arch(k) * 34 + 80 * k * k})`), el.setAttribute('opacity', 1 - k * k)))).then(() => el.remove());
  }
}
function shower() {
  const { W, T } = G;
  for (let i = 0; i < 26; i++) {
    const el = air(burst(place, i)), x = ((((i * 0.618) % 1) - 0.5) * W) * 0.9, h = T * (0.55 + 0.4 * ((i * 0.37) % 1));
    el.setAttribute('opacity', 0);
    wait((i % 9) * 60).then(() => tween(1500, (k) => (el.setAttribute('transform', `translate(${x * (0.5 + 0.5 * k)} ${-arch(k * 0.9) * h}) rotate(${k * 260 * (i % 2 ? 1 : -1)})`), el.setAttribute('opacity', k < 0.75 ? 1 : (1 - k) * 4)))).then(() => el.remove());
  }
}

// ---------- the level is finished ----------
function win() {
  won = true;
  busy = false;
  const i = lv.index, last = i === levels.length - 1, stars = starsFor(mistakes);
  best[i] = Math.max(best[i] || 0, stars);
  save(SAVE, best);
  sfx.win();
  confetti();
  $('winPics').innerHTML = rounds.map((r) => `<div class="snap">${photo({ [r.who]: r.result, place: r.place }, r.who)}</div>`).join('');
  $('winStars').innerHTML = [0, 1, 2].map((j) => `<span class="${j < stars ? '' : 'off'}" style="animation-delay:${0.2 + j * 0.2}s">⭐</span>`).join('');
  $('winTitle').textContent = t(last ? 'win.final' : 'win.title');
  $('nextBtn').onclick = () => (last ? showTitle() : startLevel(i + 1));
  $('againBtn').onclick = () => startLevel(i);
  $('win').hidden = false;
  stickerCheck();
}

// ---------- free dress-up ----------
let album = (load(ALBUM, []) || []).map(cleanSet);
function startFree() {
  leave();
  mode = 'free';
  round = null;
  won = busy = false;
  const saved = load(FREE, null), s = saved ? cleanSet(saved) : { frida: { top: own('tshirt'), bottom: own('trousers'), feet: own('sneakers') }, rex: { neck: own('scarf') }, place: 'room' };
  takeSet(s);
  $('title').hidden = $('win').hidden = true;
  playEl.hidden = false;
  playEl.classList.add('free');
  $('needs').innerHTML = $('rounds').innerHTML = '';
  drawTabs();
  drawRack();
  drawPaint();
  layout();
  toast(t('free.tip'), 5000);
}
function takeSet(s) {
  looks = { frida: { ...s.frida }, rex: { ...s.rex } };
  place = s.place;
  moods = { frida: 'happy', rex: 'happy' };
  for (const who of ['frida', 'rex']) for (const v of Object.values(looks[who])) paints[who][v.id] = v;
  current = '';
}
const keep = () => save(FREE, { ...looks, place });
function setActive(who) {
  active = who;
  current = '';
  markActive();
  drawTabs();
  drawRack();
  drawPaint();
}
function drawTabs() {
  $('tabs').innerHTML = '';
  const show = { head: 'crown', clothes: 'tshirt', coats: 'raincoat', feet: 'rainboots', extras: 'glasses', held: 'balloon' };
  for (const [id] of SHELVES) {
    const b = document.createElement('button');
    b.className = `tab${id === shelf ? ' on' : ''}`;
    b.innerHTML = thing(own(show[id]));
    b.setAttribute('aria-label', t(`shelf.${id}`));
    b.onclick = () => {
      unlock();
      sfx.tap();
      shelf = id;
      current = '';
      drawTabs();
      drawRack();
      drawPaint();
    };
    $('tabs').append(b);
  }
}
function drawPaint() {
  const v = looks[active][current], el = $('paint');
  el.innerHTML = '';
  el.classList.toggle('off', !v || !!ITEMS[v.id].fixed);
  const add = (cls, style, name, on, f) => {
    const b = document.createElement('button');
    b.className = `dab ${cls}${on ? ' on' : ''}`;
    b.innerHTML = style;
    b.setAttribute('aria-label', name);
    b.disabled = el.classList.contains('off');
    b.onclick = () => {
      unlock();
      f();
    };
    el.append(b);
  };
  const repaint = (change) => {
    const n = { ...looks[active][current], ...change };
    looks[active] = { ...looks[active], [current]: n };
    paints[active][n.id] = n;
    sfx.tap();
    drawDoll(active);
    sparkle(spot(current));
    drawRack();
    drawPaint();
    keep();
  };
  const dab = (c, p) => `<svg viewBox="-24 -24 48 48"><circle r="21" fill="${cloth({ c, p }).f}" stroke="${COLOURS[c][1]}" stroke-width="3"/></svg>`;
  for (const c of Object.keys(COLOURS)) add('c', dab(c, 'plain'), t(`col.${c}`), v?.c === c, () => repaint({ c }));
  for (const p of PATTERNS) add('p', dab(v && v.c !== 'white' ? v.c : 'purple', p), t(`pat.${p}`), v?.p === p, () => repaint({ p }));
  if (v && !patterned(v.id)) for (const b of el.querySelectorAll('.p')) b.disabled = true;
}
async function wearFree(v, b, dropped) {
  const who = active, slot = slotOf(v), id = runId;
  if (looks[who][slot]?.id === v.id && !dropped) return undress(who, slot);
  if (!dropped) {
    sfx.pick();
    await fly(v, b);
    if (id !== runId || mode !== 'free') return;
  }
  looks[who] = put(looks[who], v);
  paints[who][v.id] = v;
  if (who === active) current = slot;
  sfx.wear(Object.keys(looks[who]).length);
  drawDoll(who);
  sparkle(spot(slot, who));
  drawRack();
  drawPaint();
  keep();
  react(who, 'giggle');
}
function undress(who, slot) {
  looks[who] = { ...looks[who] };
  delete looks[who][slot];
  if (current === slot) current = '';
  sfx.off();
  drawDoll(who);
  drawRack();
  drawPaint();
  keep();
}
const reactions = {};
async function react(who, mood) {
  const id = (reactions[who] = (reactions[who] || 0) + 1), run = runId;
  moods[who] = mood;
  drawDoll(who);
  await tween(420, (k) => run === runId && id === reactions[who] && mover(who)?.setAttribute('transform', `translate(0 ${-arch(k) * 16})`));
  await wait(400);
  if (run !== runId || id !== reactions[who]) return;
  moods[who] = 'happy';
  drawDoll(who);
}
function onDoll(e, who) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (dancing) return;
  if (mode === 'free') {
    const slot = e.target.closest('[data-slot]')?.dataset.slot;
    if (who !== active) {
      setActive(who);
      (who === 'rex' ? sfx.roar : sfx.giggle)();
      return react(who, 'giggle');
    }
    if (slot && looks[who][slot]) return undress(who, slot);
  }
  if (busy || won) return;
  (who === 'rex' ? sfx.roar : sfx.giggle)();
  react(who, mode === 'free' || who === 'frida' ? 'giggle' : 'wow');
}
function surprise() {
  if (dancing) return;
  const who = active, one = (l) => l[Math.floor(Math.random() * l.length)], maybe = (p) => Math.random() < p;
  const cols = Object.keys(COLOURS).filter((c) => who === 'frida' || c !== 'green'), pal = [one(cols), one(cols), one(cols)];
  let l = {};
  const add = (slot, not = []) => {
    const id = one(Object.keys(ITEMS).filter((x) => ITEMS[x].slot === slot && fits(who, x) && !not.includes(x)));
    if (id) l = put(l, ITEMS[id].fixed ? own(id) : { id, c: one(pal), p: patterned(id) && maybe(0.45) ? one(PATTERNS.slice(1)) : 'plain' });
  };
  if (who === 'frida') {
    if (maybe(0.45)) add('dress');
    else add('top'), add('bottom');
    if (maybe(0.4) && l.dress?.id !== 'swimsuit') add('legs');
  } else if (maybe(0.75)) add(one(['top', 'dress', 'coat']));
  if (maybe(0.9)) add('feet');
  if (maybe(0.8)) add('head');
  for (const [s, p] of [['neck', 0.4], ['face', 0.3], ['held', 0.6], ['back', 0.3], ['hands', 0.15], ['waist', 0.08]]) if (maybe(p)) add(s);
  looks[who] = l;
  for (const v of Object.values(l)) paints[who][v.id] = v;
  current = '';
  sfx.dice();
  drawDoll(who);
  drawRack();
  drawPaint();
  keep();
  const run = runId;
  tween(520, (k) => run === runId && mover(who)?.setAttribute('transform', `scale(${Math.cos(k * Math.PI * 2) || 0.01} 1)`));
  sparkle(spot('top', who));
}
let dancing = false;
async function dance() {
  if (dancing) return;
  dancing = true;
  const run = runId;
  sfx.dance();
  moods = { frida: 'giggle', rex: 'giggle' };
  drawDoll('frida');
  drawDoll('rex');
  shower();
  await tween(4800, (k) => {
    if (run !== runId) return;
    const beat = k * 16;
    for (const [who, o] of [['frida', 0], ['rex', 0.5]]) {
      const b = beat + o, turn = beat > 7 && beat < 9 ? Math.cos(((beat - 7) / 2) * Math.PI * 2) || 0.01 : 1;
      mover(who)?.setAttribute('transform', `translate(${Math.sin((b * Math.PI) / 2) * 16} ${-Math.abs(Math.sin(b * Math.PI)) * 20}) rotate(${Math.sin((b * Math.PI) / 2) * 5}) scale(${turn} 1)`);
      wavingArms(who, 0.5 + 0.5 * Math.sin((b * Math.PI) / 2));
    }
  });
  dancing = false;
  if (run !== runId) return;
  moods = { frida: 'happy', rex: 'happy' };
  for (const who of ['frida', 'rex']) {
    mover(who)?.removeAttribute('transform');
    drawDoll(who);
  }
}
function takePhoto() {
  if (dancing) return;
  sfx.camera();
  album = [{ frida: looks.frida, rex: looks.rex, place }, ...album].slice(0, PHOTOS);
  save(ALBUM, album);
  const f = $('flash');
  f.classList.remove('go');
  void f.offsetWidth;
  f.classList.add('go');
  $('albumBtn').classList.remove('bump');
  void $('albumBtn').offsetWidth;
  $('albumBtn').classList.add('bump');
  toast(t('free.photo'));
}
function openAlbum() {
  const box = $('photos');
  box.innerHTML = album.length ? '' : `<p>${t('album.empty')}</p>`;
  album.forEach((s, i) => {
    const d = document.createElement('div');
    d.className = 'snap';
    d.innerHTML = `<button class="pic">${photo(s, 'both', 380, 320)}</button><button class="del">✕</button>`;
    const [pic, del] = d.children;
    pic.setAttribute('aria-label', `${t('ui.album')} ${i + 1}`);
    del.setAttribute('aria-label', t('aria.delete'));
    pic.onclick = () => {
      sfx.wear(3);
      takeSet(cleanSet(s));
      keep();
      $('album').hidden = true;
      drawTabs();
      drawRack();
      drawPaint();
      layout();
    };
    // the first tap only asks (it turns red and shakes), the second one deletes
    del.onclick = () => {
      if (!del.classList.contains('sure')) {
        sfx.no();
        del.classList.add('sure');
        setTimeout(() => del.classList.remove('sure'), 2500);
        return;
      }
      sfx.off();
      album = album.filter((x) => x !== s);
      save(ALBUM, album);
      openAlbum();
    };
    box.append(d);
  });
  $('album').hidden = false;
}

// ---------- hints: a hand takes the next thing to the doll ----------
let hintRun = 0;
function stopHint() {
  hintRun++;
  $('hand').hidden = true;
}
const nextThing = () => left.find((v) => round.kind !== 'order' || !missingFirst(v.id, left.map((x) => x.id)));
const buttonOf = (v) => [...rack.children].find((b) => same(b.v, v));
async function showHint() {
  if (mode !== 'level' || won || busy || drag || !left.length) return;
  stopHint();
  const id = hintRun, v = nextThing(), b = buttonOf(v), hand = $('hand');
  const r = b.getBoundingClientRect(), a = { x: r.left + r.width / 2, y: r.top + r.height / 2 }, z = onScreen(spot(slotOf(v)));
  const go = (k) => {
    hand.style.left = `${a.x + (z.x - a.x) * k - 20}px`;
    hand.style.top = `${a.y + (z.y - a.y) * k - 4}px`;
  };
  b.classList.add('glow');
  setTimeout(() => b.classList.remove('glow'), 2600);
  go(0);
  hand.hidden = false;
  for (let k = 0; k < 2 && id === hintRun; k++) {
    go(0);
    await wait(420);
    await tween(850, (u) => id === hintRun && go(ease(u)));
    await wait(250);
  }
  if (id === hintRun) stopHint();
}
// at the very beginning the hand comes by itself when the child waits
setInterval(() => {
  if (mode !== 'level' || won || busy || drag || document.hidden) return;
  idle += 0.25;
  if (idle > (lv.index < 5 ? 7 : 16)) {
    idle = -6;
    if (lv.index < 5) showHint();
    else $('hintBtn').classList.add('glow');
  }
}, 250);

// ---------- little helpers ----------
let toastTimer = 0;
function setTip(text) {
  clearTimeout(toastTimer);
  $('tip').classList.remove('say');
  $('tip').textContent = text;
}
function toast(text, ms = 2800) {
  const el = $('tip');
  el.textContent = text;
  el.classList.remove('say');
  void el.offsetWidth;
  el.classList.add('say');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => setTip(mode === 'level' && !won ? roundTip() : ''), ms);
}
function confetti() {
  const box = $('confetti');
  const colors = Object.values(COLOURS).map((c) => c[0]);
  for (let i = 0; i < 44; i++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    c.style.background = colors[i % colors.length];
    box.append(c);
    setTimeout(() => c.remove(), 3600);
  }
}

// ---------- wiring ----------
const click = (id, f) =>
  ($(id).onclick = () => {
    unlock();
    f();
  });
click('playBtn', () => startLevel(frontier()));
click('freeBtn', startFree);
click('levelsBtn', showTitle);
click('hintBtn', () => {
  $('hintBtn').classList.remove('glow');
  idle = 0;
  showHint();
});
click('diceBtn', surprise);
click('danceBtn', dance);
click('photoBtn', takePhoto);
click('albumBtn', () => {
  sfx.flip();
  openAlbum();
});
click('closeAlbum', () => ($('album').hidden = true));
click('placeBtn', () => {
  if (dancing) return;
  place = PLACE_IDS[(PLACE_IDS.indexOf(place) + 1) % PLACE_IDS.length];
  sfx.whoosh();
  keep();
  layout();
});
const muteBtn = $('muteBtn');
muteBtn.textContent = isMuted() ? '🔇' : '🔊';
muteBtn.onclick = () => (muteBtn.textContent = toggleMute() ? '🔇' : '🔊');
window.addEventListener('resize', () => {
  if (!mode || playEl.hidden) return;
  stopHint();
  endDrag();
  layout();
});
window.addEventListener('pointerdown', unlock, { once: true });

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
$('hero').innerHTML = `<svg viewBox="-250 -412 500 432">${`<g transform="translate(-118 0)">${doll('frida', FIRST_LOOK.frida)}</g><g transform="translate(118 0)">${doll('rex', FIRST_LOOK.rex, { mood: 'giggle' })}</g>`}</svg>`;
$('playPic').innerHTML = `<svg viewBox="-150 -70 300 140"><g transform="translate(-88 0) scale(.62)"><g fill="#fff"><circle cx="-34" r="24"/><circle cy="-14" r="34"/><circle cx="36" cy="-2" r="26"/><rect x="-56" width="116" height="25" rx="12"/></g><path d="M-30 44 l-8 26 M4 44 l-8 26 M38 44 l-8 26" stroke="#fff" stroke-width="9" stroke-linecap="round"/></g><path d="M-30 0 h44 m-16 -16 l18 16 l-18 16" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(92 200) scale(1.1)">${alone(own('raincoat'))}</g></svg>`;
$('freePic').innerHTML = `<svg viewBox="-150 -70 300 140"><g transform="translate(-96 158) scale(.95)">${alone({ id: 'skirt', c: 'pink', p: 'dots' })}</g><g transform="translate(0 186)">${alone({ id: 'tshirt', c: 'yellow', p: 'stars' })}</g><g transform="translate(98 330) scale(.95)">${alone({ id: 'winterhat', c: 'blue', p: 'stripes' })}</g></svg>`;

// on the lastenurk site (/games/<name>/) the title screen gets a button back to the landing page
if (/\/games\/[^/]+\/(index\.html)?$/.test(location.pathname)) $('cornerBtn').hidden = false;

// dev shortcuts: ?level=5 opens that level straight away; &seed=N fixes its chance; &round=2 starts at the second round; &fast=4 hurries;
// &auto plays by itself, &auto=wrong makes a mistake first in every round, &auto=stop stays on the win card; ?free opens the free dress-up
if (q.has('level')) {
  startLevel(clamp(Number(q.get('level')) - 1, 0, levels.length - 1));
  if (q.has('round')) {
    ri = clamp(Number(q.get('round')) - 1, 0, rounds.length - 1);
    startRound();
  }
} else if (q.has('free')) startFree();
else showTitle();
if (q.has('auto')) {
  let tried = -1;
  setInterval(() => {
    if (won && !$('win').hidden && q.get('auto') !== 'stop') return $('nextBtn').click();
    if (mode !== 'level' || won || busy || drag || playEl.hidden || !left.length) return;
    if (q.get('auto') === 'wrong' && tried !== runId) {
      tried = runId;
      const ids = left.map((x) => x.id), b = [...rack.children].find((x) => !x.classList.contains('gone') && (!left.some((v) => same(v, x.v)) || (round.kind === 'order' && missingFirst(x.v.id, ids))));
      if (b) return choose(b.v, b);
    }
    const v = nextThing();
    choose(v, buttonOf(v));
  }, 300 / FAST);
}

// lets a test script see the state
window.__fr = () => ({ mode, lv, round, ri, left, looks, place, active, busy, won, mistakes, best, shown, album, dancing });

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
