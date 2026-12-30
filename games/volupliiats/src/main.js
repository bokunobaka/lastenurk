// Võlupliiats: a drawing studio. Draw freely, then one big button brings the drawing to life: it gets eyes and feet, hops, dances, swims …
// No levels, nothing is right or wrong. Every picture is kept on the device by itself (store.js).
import './style.css';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import { Studio, canvas, free, picture, toBlob } from './studio.js';
import { Stage } from './stage.js';
import { MODES } from './life.js';
import { BRUSHES, COLOURS, COLOURED, SIZES } from './brushes.js';
import { STARTS, STAMPS, STAMP_IDS, stampArt, svgOf } from './starts.js';
import { PAPERS, FIRST_MODE, paint, LONG, SHORT } from './paper.js';
import { TOOLS, UI, MODE } from './icons.js';
import * as store from './store.js';
import { t, pick, lang, setLang, applyText } from './i18n.js';
import { sfx, unlock, isMuted, toggleMute, rubbing, rubStop, rest } from './sound.js';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const load = (key, other) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? other;
  } catch {
    return other;
  }
};
const keep = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
};

// ---------- what counts for the stickers: each picture once, however often it is saved ----------
const DONE = 'volupliiats.done', OPEN = 'volupliiats.open';
const done = { made: [], alive: [], ...load(DONE, {}) };
const stickers = (quiet = false) => globalThis.LastenurkStickers.progress('volupliiats', { done: done.made.length, alive: done.alive.length }, { quiet, lang, muted: isMuted() });
function count(kind) {
  if (!cur || done[kind].includes(cur.id) || done[kind].length >= 200) return;
  done[kind].push(cur.id);
  keep(DONE, done);
  stickers();
}
// a real picture, not a slip of the hand
const real = () => studio.way > (cur?.start ? 300 : 900) || studio.strokes >= 4;
stickers(true);

// ---------- state ----------
let screen = 'title'; // title | draw | alive
let cur = null; // the open picture { id, created, paper, start, mode }
let dirty = false, saveTimer = 0, saving = Promise.resolve();
let lastColoured = 'marker';
const play = $('play'), world = $('world'), over = $('over');

const studio = new Studio($('ink'), $('sheet'), {
  change() {
    dirty = true;
    buttons();
    saveSoon();
    rubStop();
    glow();
  },
  sound(kind, ...a) {
    if (kind === 'rub') rubbing(...a);
    else sfx[kind]?.(...a);
    if (kind === 'fill') splash(...a);
  },
  glitter: twinkle,
  ghost(id, size) {
    const el = document.createElement('div'), s = (SIZES.stamp[size] / studio.W) * world.clientWidth;
    el.className = 'ghost';
    el.style.width = el.style.height = `${s}px`;
    el.innerHTML = svgOf(stampArt(id), 208);
    over.append(el);
    return {
      move: (x, y) => (el.style.transform = `translate(${(x / studio.W) * world.clientWidth - s / 2}px, ${(y / studio.H) * world.clientHeight - s / 2}px)`),
      gone: (soft) => setTimeout(() => el.remove(), soft ? 60 : 0), // until the ink is there
    };
  },
});
const stage = new Stage({ world: $('stage'), scenes: [...document.querySelectorAll('.scene')], still: $('still'), live: $('live') }, { flat: q.has('flat'), seed: Number(q.get('seed')) || 0, fast: Number(q.get('fast')) || 1 });

// ---------- little effects on the paper ----------
let twinkles = 0;
function bit(cls, x, y, ms, style = {}) {
  const i = document.createElement('i');
  i.className = cls;
  i.style.left = `${(x / studio.W) * 100}%`;
  i.style.top = `${(y / studio.H) * 100}%`;
  for (const [k, v] of Object.entries(style)) i.style.setProperty(k, v);
  over.append(i);
  setTimeout(() => {
    i.remove();
    if (cls === 'tw') twinkles--;
  }, ms);
}
function twinkle(x, y) {
  if (twinkles > 22 || Math.random() < 0.4) return;
  twinkles++;
  bit('tw', x, y, 1900, { 'animation-delay': `${Math.random() * 0.1}s` });
}
function splash(x, y) {
  for (let k = 0; k < 8; k++) bit('drop', x, y, 560, { '--x': `${Math.cos(k * 0.785) * 74}px`, '--y': `${Math.sin(k * 0.785) * 74}px` });
}
let glowTimer = 0;
function glow() {
  $('magicBtn').classList.remove('ready');
  clearTimeout(glowTimer);
  glowTimer = setTimeout(() => screen === 'draw' && $('panel').hidden && $('magicBtn').classList.add('ready'), 5000);
}

// ---------- layout ----------
const upright = () => {
  const r = $('board').getBoundingClientRect();
  return r.height > r.width;
};
function layout() {
  if (screen === 'title') return;
  const r = $('board').getBoundingClientRect(), k = Math.min((r.width - 12) / studio.W, (r.height - 16) / studio.H);
  world.style.width = `${Math.max(40, Math.floor(studio.W * k))}px`;
  world.style.height = `${Math.max(40, Math.floor(studio.H * k))}px`;
  if (screen === 'alive') stage.resize();
}
function paintPaper() {
  const c = $('paper');
  c.width = studio.W / 2;
  c.height = studio.H / 2;
  paint(c.getContext('2d'), cur.paper, studio.W, studio.H, c.width, c.height);
}
let turning = 0;
addEventListener('resize', () => {
  studio.stopAll();
  layout();
  // an untouched sheet turns with the device; a drawing keeps its shape
  clearTimeout(turning);
  turning = setTimeout(() => {
    if (screen === 'draw' && !cur.start && !studio.hist.done.length && !studio.hist.undone.length && studio.empty() && upright() !== studio.H > studio.W) {
      studio.clear(studio.H, studio.W);
      paintPaper();
    }
    layout();
  }, 120);
});

// ---------- saving ----------
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
function saveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => (studio.live ? saveSoon() : save()), 1600);
}
// the picture as it is now goes to the album; the canvas is read at once, the rest may take its time
function save() {
  clearTimeout(saveTimer);
  if (!dirty || !cur) return saving;
  dirty = false;
  const pic = cur, meta = { id: pic.id, created: pic.created, changed: Date.now(), W: studio.W, H: studio.H, paper: pic.paper, start: pic.start || null, mode: pic.mode || null, marks: studio.marks };
  const bytes = async (p) => (await p)?.arrayBuffer();
  let job;
  if (studio.empty()) job = async () => store.remove(pic.id);
  else {
    const small = studio.whole(pic.paper, 480), ink = bytes(toBlob(studio.el, 'image/png')), thumb = bytes(toBlob(small, 'image/jpeg', 0.86)).finally(() => free(small));
    job = async () => {
      const png = await ink;
      if (!png || pic.gone) return;
      await store.put({ ...meta, thumb: await thumb }, png);
    };
  }
  keep(OPEN, { id: pic.id, at: Date.now() });
  return (saving = saving.then(job).catch(() => {}));
}
const leaving = () => {
  rest(true);
  if (screen === 'title') return;
  studio.stopAll();
  save();
};
addEventListener('pagehide', leaving);
document.addEventListener('visibilitychange', () => (document.hidden ? leaving() : rest(false)));

// ---------- opening sheets ----------
function put(meta) {
  cur = meta;
  dirty = false;
  paintPaper();
  buttons();
  layout();
}
// before another picture comes: this one is finished for now
function finish() {
  studio.stopAll();
  if (cur && real()) count('made');
  return save();
}
async function fresh(paper = 'white', start = null) {
  finish();
  const up = upright();
  studio.clear(up ? SHORT : LONG, up ? LONG : SHORT);
  put({ id: newId(), created: Date.now(), paper, start, mode: null });
  if (start) {
    await studio.start(start);
    buttons();
  }
  persistOnce();
}
let asked = false;
const persistOnce = () => {
  if (!asked) store.persist();
  asked = true;
};
async function reopen(id) {
  await finish();
  const p = await store.get(id);
  if (!p) return false;
  try {
    await studio.load(p.png, p.W, p.H, p.marks);
  } catch {
    return false;
  }
  put({ id: p.id, created: p.created, paper: p.paper, start: p.start, mode: p.mode });
  keep(OPEN, { id, at: Date.now() });
  return true;
}

// ---------- screens ----------
function show(name) {
  screen = name;
  $('title').hidden = name !== 'title';
  play.hidden = name === 'title';
  play.classList.toggle('alive', name === 'alive');
  $('stage').hidden = name !== 'alive';
  $('sheet').hidden = name === 'alive';
  $('magicBtn').classList.remove('ready');
  clearTimeout(glowTimer);
}
async function draw() {
  show('draw');
  if (cur) return layout();
  // yesterday's picture is in the album; one that was left a moment ago is still on the table
  const last = load(OPEN, null);
  if (!(last && Date.now() - last.at < 12 * 3600e3 && (await reopen(last.id)))) await fresh();
}
function home() {
  finish();
  if (screen === 'alive') stage.close();
  show('title');
}
let casting = false;
// the sound and a flash come at once, looking at the drawing takes a moment longer
function cast() {
  if (casting || screen !== 'draw' || !cur) return;
  casting = true;
  sfx.magic();
  world.classList.add('cast');
  requestAnimationFrame(() => setTimeout(() => {
    casting = false;
    world.classList.remove('cast');
    if (screen === 'draw') magic(true);
  }, 30));
}
function magic(heard) {
  if (screen === 'alive') return;
  finish();
  rubStop();
  const mode = MODES.includes(cur.mode) ? cur.mode : FIRST_MODE[cur.paper];
  cur.mode = mode;
  show('alive');
  layout();
  if (heard !== true) sfx.magic();
  const f = stage.open(studio, cur.paper, mode);
  modeButtons();
  if (f.kind !== 'empty') count('alive');
}
function live(mode) {
  if (mode !== cur.mode) dirty = true;
  cur.mode = mode;
  sfx.colour(MODES.indexOf(mode));
  stage.setMode(mode);
  modeButtons();
}
function backToDrawing() {
  sfx.back();
  stage.close();
  show('draw');
  layout();
}

// ---------- buttons ----------
for (const el of document.querySelectorAll('[data-ui]')) el.innerHTML = UI[el.dataset.ui];
const make = (cls, inner, label, f) => {
  const b = document.createElement('button');
  b.className = cls;
  b.innerHTML = inner;
  if (label) (b.dataset.i18nAria = label), b.setAttribute('aria-label', t(label));
  b.onclick = () => {
    unlock();
    f(b);
  };
  return b;
};
const press = (list, on) => [...list].forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === on));
const add = (host, id, b) => {
  b.dataset.id = id;
  host.append(b);
};
for (const id of [...BRUSHES, 'fill', 'stamp', 'eraser'])
  add($('tools'), id, make(`tool${['feet', 'fill', 'stamp', 'eraser'].includes(id) ? ' flat' : ''}`, TOOLS[id], `tool.${id}`, () => {
    sfx.tool();
    choose(id);
  }));
Object.keys(COLOURS).forEach((id, i) =>
  add($('colours'), id, make('colour', '', `col.${id}`, () => {
    sfx.colour(i);
    studio.colour = id;
    // the eraser and the rainbow have no use for a colour: the last pen that has comes back
    if (!COLOURED.includes(studio.tool)) choose(lastColoured);
    else look();
  })));
for (const b of $('colours').children) b.style.setProperty('--own', COLOURS[b.dataset.id]);
[14, 26, 42].forEach((px, i) =>
  add($('sizes'), String(i), make('size', `<i style="width:${px}px;height:${px}px"></i>`, `size.${i}`, () => {
    sfx.tap();
    studio.size = i;
    look();
  })));
for (const id of STAMP_IDS)
  add($('stamps'), id, make('stamp', svgOf(stampArt(id), 208), '', () => {
    sfx.tap();
    studio.stamp = id;
    look();
  }));
MODES.forEach((id) => add($('modes'), id, make('mode', MODE[id], `mode.${id}`, () => live(id))));

function choose(tool) {
  studio.stopAll();
  studio.tool = tool;
  if (COLOURED.includes(tool)) lastColoured = tool;
  if (tool === 'stamp') STAMP_IDS.forEach((id) => studio.stampPic(id));
  look();
}
function look() {
  press($('tools').children, studio.tool);
  press($('colours').children, COLOURED.includes(studio.tool) ? studio.colour : '');
  press($('sizes').children, String(studio.size));
  press($('stamps').children, studio.stamp);
  $('stamps').hidden = studio.tool !== 'stamp';
  $('colours').hidden = studio.tool === 'stamp';
  $('sizes').style.visibility = studio.tool === 'fill' ? 'hidden' : '';
  document.documentElement.style.setProperty('--c', COLOURS[studio.colour]);
}
const modeButtons = () => press($('modes').children, cur.mode);
function buttons() {
  $('undoBtn').disabled = !studio.hist.done.length;
  $('redoBtn').disabled = !studio.hist.undone.length;
}
const click = (id, f) =>
  ($(id).onclick = () => {
    unlock();
    f();
  });
click('drawBtn', () => {
  sfx.page();
  draw();
});
click('homeBtn', () => {
  sfx.tap();
  home();
});
click('undoBtn', () => (studio.undo() ? sfx.undo() : sfx.no()));
click('redoBtn', () => (studio.redo() ? sfx.redo() : sfx.no()));
click('magicBtn', cast);
click('backBtn', backToDrawing);
click('newBtn', () => {
  sfx.tap();
  choices(true);
});
click('paperBtn', () => {
  sfx.tap();
  choices(false);
});
const muteBtn = $('muteBtn');
const mutePic = () => (muteBtn.textContent = isMuted() ? '🔇' : '🔊');
muteBtn.onclick = () => {
  unlock();
  toggleMute();
  mutePic();
};
mutePic();

// ---------- a new sheet (bare papers first, then pictures to go on with), or another paper under this drawing ----------
function choices(sheets) {
  const box = $('choices');
  box.innerHTML = '';
  box.classList.toggle('starts2', sheets);
  const close = () => ($('panel').hidden = true);
  for (const id of PAPERS) {
    const c = canvas(240, 180);
    paint(c.getContext('2d'), id, LONG, SHORT, 240, 180);
    const b = make('choice', '', `paper.${id}`, () => {
      close();
      sfx.page();
      if (sheets) return fresh(id);
      if (cur.paper === id) return;
      cur.paper = id;
      cur.mode = null;
      paintPaper();
      if (!studio.empty()) (dirty = true), saveSoon();
    });
    b.append(c);
    if (!sheets) b.setAttribute('aria-pressed', cur.paper === id);
    box.append(b);
  }
  if (sheets)
    for (const s of STARTS) {
      const b = make('choice', svgOf(s.art, 400), '', () => {
        close();
        sfx.page();
        fresh('white', s.id);
      });
      b.setAttribute('aria-label', pick(s.name));
      box.append(b);
    }
  $('panel').hidden = false;
}
$('panel').onclick = (e) => {
  if (e.target === $('panel')) $('panel').hidden = true;
};

// ---------- album ----------
let urls = [];
const url = (data, type) => {
  const u = URL.createObjectURL(new Blob([data], { type }));
  urls.push(u);
  return u;
};
async function album() {
  if (screen === 'draw') finish();
  await saving;
  const list = await store.list();
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
  const box = $('photos');
  box.innerHTML = '';
  list.forEach((p, i) => {
    const b = make('photo', '', '', () => {
      if (performance.now() < lifted) return;
      sfx.tap();
      view(p.id);
    });
    b.setAttribute('aria-label', t('aria.picture', { n: list.length - i }));
    const im = new Image();
    im.width = p.W;
    im.height = p.H;
    im.style.width = 'auto';
    im.alt = '';
    im.draggable = false;
    im.loading = 'lazy';
    im.src = url(p.thumb, 'image/jpeg');
    b.append(im);
    box.append(b);
  });
  if (!list.length) box.innerHTML = `<p class="note">${t('album.empty')}</p>`;
  const note = store.state.full ? 'album.full' : !store.state.lasting ? 'album.memory' : '';
  $('albumNote').hidden = !note;
  if (note) $('albumNote').textContent = t(note);
  $('album').hidden = false;
}
function closeAlbum() {
  closeView();
  $('album').hidden = true;
  $('photos').innerHTML = '';
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
}
let shown = null; // the picture in the viewer: { id, blob, src }
async function view(id) {
  const p = await store.get(id);
  if (!p) return album();
  const src = URL.createObjectURL(new Blob([p.png], { type: 'image/png' }));
  let blob = null;
  try {
    const im = await picture(src), c = canvas(p.W, p.H), cc = c.getContext('2d');
    paint(cc, p.paper, p.W, p.H);
    cc.drawImage(im, 0, 0, p.W, p.H);
    blob = await toBlob(c, 'image/png');
    free(c);
  } catch {}
  URL.revokeObjectURL(src);
  closeView();
  shown = { id, blob, src: URL.createObjectURL(blob || new Blob([p.thumb], { type: 'image/jpeg' })) };
  $('viewPic').src = shown.src;
  $('viewNote').textContent = '';
  $('viewer').hidden = false;
}
function closeView() {
  if (shown) URL.revokeObjectURL(shown.src);
  shown = null;
  letGo();
  $('viewer').hidden = true;
  $('viewPic').removeAttribute('src');
}
async function openShown(alive) {
  const { id } = shown;
  if (screen === 'alive') stage.close();
  show('draw');
  if (cur?.id === id || (await reopen(id))) {
    closeAlbum();
    layout();
    if (alive) magic();
    return;
  }
  sfx.no();
  if (!cur) await fresh();
}
click('albumBtn0', () => {
  sfx.page();
  album();
});
click('albumBtn', () => {
  sfx.page();
  album();
});
click('closeAlbum', () => {
  sfx.tap();
  closeAlbum();
});
click('closeView', () => {
  sfx.tap();
  closeView();
});
click('editBtn', () => openShown(false));
click('liveBtn', () => openShown(true));
// for the grown-up: the share sheet where there is one (iPad), else a download
click('saveBtn', async () => {
  if (!shown?.blob) return;
  const name = `volupliiats-${new Date().toISOString().slice(0, 10)}.png`;
  const file = new File([shown.blob], name, { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [file] })) return void (await navigator.share({ files: [file] }));
  } catch (e) {
    if (e.name === 'AbortError') return;
  }
  try {
    const a = document.createElement('a');
    a.href = shown.src;
    a.download = name;
    a.click();
  } catch {
    $('viewNote').textContent = t('save.failed');
  }
});
// deleting: hold the bin until the ring is full; a tap only tells how
const bin = $('binBtn');
let holdFrame = 0;
function letGo() {
  cancelAnimationFrame(holdFrame);
  holdFrame = 0;
  bin.style.setProperty('--held', 0);
}
function hold() {
  if (holdFrame) return;
  unlock();
  $('viewNote').textContent = t('album.hold');
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 1800);
    bin.style.setProperty('--held', k);
    if (k < 1) return void (holdFrame = requestAnimationFrame(step));
    letGo();
    erase();
  };
  holdFrame = requestAnimationFrame(step);
}
bin.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  hold();
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'blur', 'keyup']) bin.addEventListener(ev, letGo);
bin.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), e.repeat || hold()));
// the finger is still down when the picture goes: lifting it must not open the one below
let lifted = 0;
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => lifted === Infinity && (lifted = performance.now() + 400), true);
async function erase() {
  if (!shown) return;
  lifted = Infinity;
  const { id } = shown;
  sfx.tear();
  if (cur?.id === id) {
    cur.gone = true;
    dirty = false;
    clearTimeout(saveTimer);
    cur = null;
    studio.clear();
    keep(OPEN, null);
  }
  closeView();
  saving = saving.then(() => store.remove(id));
  await saving;
  await album();
  if (!cur && screen !== 'title') await fresh();
}

// ---------- the rest ----------
document.addEventListener('contextmenu', (e) => e.preventDefault());
for (const ev of ['gesturestart', 'gesturechange', 'dblclick', 'selectstart', 'dragstart']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('keydown', (e) => {
  if (screen !== 'draw' || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
  e.preventDefault();
  $(e.shiftKey ? 'redoBtn' : 'undoBtn').click();
});
function showLang() {
  for (const b of document.querySelectorAll('.langs button')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  for (const b of $('stamps').children) b.setAttribute('aria-label', pick(STAMPS[b.dataset.id].slice(2)));
  $('cornerBtn').href = `../../?lang=${lang}`;
}
for (const b of document.querySelectorAll('.langs button'))
  b.onclick = () => {
    setLang(b.dataset.lang);
    showLang();
  };
applyText();
showLang();
look();
buttons();
const INKLINE = 'fill="none" stroke="#2f2a3d" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"';
$('hero').innerHTML = `<svg viewBox="0 0 560 330"><g transform="rotate(-2 280 165)"><rect x="50" y="22" width="460" height="290" rx="20" fill="#cbbde6" transform="translate(0 9)"/><rect x="50" y="22" width="460" height="290" rx="20" fill="#fffefb"/>
  <path d="M74 270 q30 -14 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t52 0" stroke="#7ccf6a" stroke-width="12" fill="none" stroke-linecap="round"/>
  <g class="body"><path d="M176 236 L168 262 M232 236 L242 262" stroke="#b03a62" stroke-width="11" stroke-linecap="round"/><path d="M150 266 q0 -16 20 -14 q12 2 10 14Z M236 266 q-2 -14 12 -14 q20 0 18 14Z" fill="#b03a62"/>
    <path d="M150 120 C164 78 246 74 262 122 C274 164 258 240 206 242 C150 244 138 166 150 120Z" fill="#ff9fc8"/><path d="M150 120 C164 78 246 74 262 122 C274 164 258 240 206 242 C150 244 138 166 150 120Z M168 96 L152 56 L192 82 M222 80 L258 52 L246 98" ${INKLINE}/>
    <circle cx="186" cy="134" r="22" fill="#fff" stroke="#2f2a3d" stroke-width="5"/><circle cx="230" cy="134" r="22" fill="#fff" stroke="#2f2a3d" stroke-width="5"/><circle cx="191" cy="136" r="10" fill="#2f2a3d"/><circle cx="235" cy="136" r="10" fill="#2f2a3d"/><path d="M190 178 q18 18 36 0" ${INKLINE}/></g>
  <g class="fish"><path d="M330 120 C360 78 420 86 442 118 L476 92 L472 152 L442 128 C420 164 360 164 330 120Z" fill="#58bff2"/><path d="M330 120 C360 78 420 86 442 118 L476 92 L472 152 L442 128 C420 164 360 164 330 120Z M396 92 Q412 122 396 152" ${INKLINE}/><circle cx="364" cy="112" r="14" fill="#fff" stroke="#2f2a3d" stroke-width="5"/><circle cx="361" cy="113" r="6" fill="#2f2a3d"/></g>
  <path d="M312 214 q22 -36 44 0 t44 0 t44 0" stroke="#ff9a35" stroke-width="13" fill="none" stroke-linecap="round"/></g>
  <g transform="translate(462 208) rotate(-38)"><rect x="0" y="-17" width="120" height="34" rx="6" fill="#9a5fdc" stroke="#2f2a3d" stroke-width="6"/><path d="M0 -17 L-32 0 L0 17Z" fill="#ffe1c0" stroke="#2f2a3d" stroke-width="6" stroke-linejoin="round"/><path d="M-32 0 L-20 -7 L-20 7Z" fill="#ff9a35"/><path d="M100 -17 V17" stroke="#2f2a3d" stroke-width="6"/></g>
  <g fill="#ffd21f"><path d="M438 176 l5 13 13 5 -13 5 -5 13 -5 -13 -13 -5 13 -5Z"/><path d="M288 44 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/><path d="M96 96 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/></g></svg>`;

// on the lastenurk site (/games/<name>/) the title screen gets a button back to the landing page
if (/\/games\/[^/]+\/(index\.html)?$/.test(location.pathname)) $('cornerBtn').hidden = false;

// lets a test script (and auto.js) reach everything
const api = { studio, stage, store, get cur() { return cur; }, get screen() { return screen; }, get dirty() { return dirty; }, done, choose, fresh, magic, live, backToDrawing, save, home, draw, album, look, count, auto: () => import('./auto.js') };
window.__vp = api;
// dev shortcuts, see auto.js and README.md
if (q.has('auto') || q.has('start') || q.has('paper')) import('./auto.js').then((m) => m.run(api, q));

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
