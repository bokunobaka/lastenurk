import * as audio from './audio.js';
import { save, load } from './save.js';
import { SKINS, HAT_ICONS } from './dinos.js';
import { icon, dinoFace, mousePicture } from './icons.js';
import { t, applyStatic, lang } from './i18n.js';
import { say, hasVoices, getNarrator, setNarrator } from './speech.js';

const $ = (id) => document.getElementById(id);
const BAG_ICONS = {
  egg: '🥚', fern: '🌿', berry: '🍇', mushroom: '🍄', bone: '🦴', balloon: '🎈', present: '🎁', amber: '🔶', snowball: '⚪',
  ornament: '🔔', toy: '🦆', shell: '🐚', pearl: '🦪', leaf: '🍃', drum: '🥁', horn: '🎺', ball: '🎾', wood: '🪵',
  star: '⭐', snowflake: '❄️', stick: '🥢', crystal: '💎',
};

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// an element whose content is one of our own drawings
function art(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.innerHTML = html;
  return e;
}
const restart = (e, cls) => {
  e.classList.remove(cls);
  void e.offsetWidth;
  e.classList.add(cls);
};

// a swatch wears the pattern of its skin around the little face
const painted = (b, i) => {
  b.classList.add('skin');
  b.style.background = SKINS[i].css;
  return b;
};

export const ui = {
  onHome: null,
  onQuestTap: null,

  init() {
    applyStatic();
    document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = icon(e.dataset.icon)));
    $('bagArt').innerHTML = icon('bag');
    // the name of the game in clay letters
    $('logo').setAttribute('aria-label', t('ui.title'));
    $('logo').innerHTML = [...t('ui.title')].map((c, i) => (c === ' ' ? '<br>' : `<span aria-hidden="true" style="--i:${i}">${c}</span>`)).join('');
    $('bagBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      audio.sfx.tap();
      $('bagPanel').hidden = !$('bagPanel').hidden;
    });
    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('#bagPanel, #bagBtn')) $('bagPanel').hidden = true;
    });
    $('muteBtn').addEventListener('click', () => {
      const m = !audio.isMuted();
      audio.setMuted(m);
      this.showMute();
      const data = load();
      data.muted = m;
      save(data);
    });
    $('quest').addEventListener('click', () => this.onQuestTap && this.onQuestTap());
    // going home from the middle of a day asks for a second tap: the house turns into a tick first
    let sure = 0;
    const home = $('goHome');
    const calmDown = () => {
      clearTimeout(sure);
      sure = 0;
      home.classList.remove('sure');
      home.innerHTML = icon('home');
    };
    home.addEventListener('click', () => {
      audio.sfx.tap();
      if (sure) {
        calmDown();
        this.onHome && this.onHome();
        return;
      }
      home.classList.add('sure');
      home.innerHTML = icon('home') + `<b>${icon('check')}</b>`;
      sure = setTimeout(calmDown, 3200);
    });
    const tabs = (a, b, rowA, rowB) => {
      $(a).onclick = () => {
        audio.sfx.tap();
        $(a).classList.add('on');
        $(b).classList.remove('on');
        $(rowA).hidden = false;
        $(rowB).hidden = true;
      };
    };
    tabs('tabSkin', 'tabHat', 'skinRow', 'hatRow');
    tabs('tabHat', 'tabSkin', 'hatRow', 'skinRow');
    window.addEventListener('resize', () => !$('map').hidden && this.drawMap && this.drawMap());
    const saved = load();
    if (saved.muted) audio.setMuted(true);
    audio.setVolume(saved.volume);
    this.showMute();
    this.initVoice();
  },

  // the storyteller: a woman or a man (Estonian only; the same choice as in the books)
  initVoice() {
    this.showVoice();
    const choose = (who) => {
      audio.unlock();
      setNarrator(who);
      this.showVoice();
      say(t('voice.hello'));
    };
    $('voiceBtn').onclick = () => choose(getNarrator() === 'male' ? 'female' : 'male');
    $('voiceF').onclick = () => choose('female');
    $('voiceM').onclick = () => choose('male');
  },

  showVoice() {
    const who = getNarrator();
    $('voiceBtn').hidden = $('voiceRow').hidden = !hasVoices;
    $('voiceBtn').innerHTML = icon(who === 'male' ? 'man' : 'woman');
    $('voiceBtn').setAttribute('aria-label', `${t('parent.voice')}: ${t('aria.' + who)}`);
    $('voiceF').classList.toggle('on', who === 'female');
    $('voiceM').classList.toggle('on', who === 'male');
  },

  showMute() {
    const m = audio.isMuted();
    $('muteBtn').innerHTML = icon(m ? 'mute' : 'sound');
    $('muteBtn').classList.toggle('off', m);
  },

  // ------------------------------------------------------------ jump, roar, dance
  bindActions(on) {
    for (const [id, name] of [['jumpBtn', 'jump'], ['roarBtn', 'roar'], ['danceBtn', 'dance']]) {
      const b = $(id);
      // at once, and also while another finger is steering
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        audio.unlock();
        this.pressAction(name);
        on[name]();
      });
      b.addEventListener('click', (e) => e.detail === 0 && on[name]()); // keyboards and screen readers
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  },

  pressAction(name) {
    restart($(`${name}Btn`), 'boing');
  },

  setActions(on) {
    const hide = !(on && $('tray').hidden);
    if ($('actions').hidden !== hide) $('actions').hidden = hide;
  },

  // ------------------------------------------------------------ a find flies into the bag
  flyToBag(kind, x, y) {
    const bag = $('bagBtn').getBoundingClientRect();
    if (calm || !bag.width) return this.bumpBag();
    const f = el('div', 'fly', BAG_ICONS[kind] || '⭐');
    $('flying').appendChild(f);
    const tx = bag.left + bag.width / 2;
    const ty = bag.top + bag.height / 2;
    const at = (px, py, s, r) => `translate(${px}px, ${py}px) translate(-50%, -50%) scale(${s}) rotate(${r}deg)`;
    const frames = [];
    for (let i = 0; i <= 14; i++) {
      const k = i / 14;
      const e = k * k * (3 - 2 * k);
      frames.push({ transform: at(x + (tx - x) * e, y + (ty - y) * e - Math.sin(k * Math.PI) * 90, 0.5 + Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.6) * 1.1 - k * 0.45, 360 * e) });
    }
    f.animate(frames, { duration: 780, easing: 'linear' }).onfinish = () => {
      f.remove();
      audio.sfx.bubble(3);
      this.bumpBag();
    };
  },

  // ------------------------------------------------------------ the hidden mouse was found: its picture pops up
  showFound(place, fresh, prize = '') {
    const f = $('found');
    f.innerHTML = prize ? `<b>${prize}</b>` : mousePicture(place);
    f.classList.toggle('again', !fresh);
    f.hidden = false;
    restart(f, 'go');
    clearTimeout(this._found);
    this._found = setTimeout(() => (f.hidden = true), fresh ? 2600 : 1700);
  },

  hideFound() {
    clearTimeout(this._found);
    $('found').hidden = true;
  },

  // ------------------------------------------------------------ loading / fade
  setLoading(p) {
    $('barFill').style.width = `${Math.round(p * 100)}%`;
    $('loading').style.setProperty('--p', p);
    if (p >= 1) $('loading').hidden = true;
  },

  fade(on) {
    $('fade').classList.toggle('on', on);
    return new Promise((r) => setTimeout(r, 480));
  },

  // ------------------------------------------------------------ title + day map
  showTitle(saved, days, onPlay, onPick) {
    $('playBtn').onclick = onPlay;
    $('mapBtn').onclick = () => {
      audio.unlock();
      audio.sfx.chime();
      this.showDayMap(saved, days, onPick);
    };
    $('title').hidden = false;
    $('parentBtn').hidden = false;
  },

  hideTitle() {
    $('title').hidden = true;
    $('map').hidden = true;
  },

  // stepping stones wind up to the volcano: one per day
  showDayMap(saved, days, onPick, onClose) {
    $('mapClose').onclick = () => {
      $('map').hidden = true;
      onClose && onClose();
    };
    $('map').hidden = false;
    this.drawMap = () => this.dayPath($('mapRow'), saved, days, (id) => {
      $('map').hidden = true;
      onPick(id);
    });
    this.drawMap();
  },

  dayPath(box, saved, days, onPick) {
    const done = saved.stickers;
    const unlockAll = new URLSearchParams(location.search).has('unlock');
    const w = box.clientWidth;
    const h = box.clientHeight;
    const n = days.length;
    // as many stones in a row as makes the cells about square, zigzagging upwards from the bottom left
    const fit = (c) => Math.abs(Math.log((w / c) / (h / Math.ceil(n / c)))) + (Math.ceil(n / c) * c - n) * 0.07;
    const cols = [3, 4, 5, 6, 8].reduce((a, b) => (fit(b) < fit(a) ? b : a));
    const rows = Math.ceil(n / cols);
    const cw = w / (cols + 0.15);
    const ch = h / (rows + 0.12);
    const size = Math.max(52, Math.min(cw * 0.8, ch * 0.74, 104));
    const at = days.map((d, i) => {
      const row = Math.floor(i / cols);
      const k = i % cols;
      const col = row % 2 ? cols - 1 - k : k;
      return [cw * (col + 0.575), h - ch * (row + 0.56) + Math.sin(i * 1.9) * ch * 0.07];
    });
    let d = `M${at[0]}`;
    for (let i = 1; i < n; i++) {
      const [ax, ay] = at[Math.max(0, i - 2)];
      const [bx, by] = at[i - 1];
      const [cx, cy] = at[i];
      const [ex, ey] = at[Math.min(n - 1, i + 1)];
      const s = 0.22;
      d += `C${bx + (cx - ax) * s},${by + (cy - ay) * s} ${cx - (ex - bx) * s},${cy - (ey - by) * s} ${cx},${cy}`;
    }
    // bushes and flowers between the stones, always in the same places
    let green = '';
    for (let r = 0; r < rows; r++)
      for (let c = 0; c <= cols; c++) {
        const x = cw * (c + 0.07);
        const y = h - ch * (r + 0.05) - 3;
        const s = size * (0.16 + ((c * 7 + r * 5) % 4) * 0.035);
        green += (c + r) % 3
          ? `<g transform="translate(${x} ${y}) scale(${s / 20})"><path d="M-22 0c-6-14 8-20 13-12 2-13 19-13 21 0 7-7 17 2 12 12Z" fill="#4fae4f"/><path d="M-9-12c2-13 19-13 21 0-5-5-14-5-21 0Z" fill="#74cc62"/></g>`
          : `<g transform="translate(${x} ${y - 5}) scale(${s / 22})"><circle cx="-6" r="6" fill="#fff"/><circle cx="6" r="6" fill="#fff"/><circle cy="-6" r="6" fill="#fff"/><circle cy="6" r="6" fill="#fff"/><circle r="5" fill="#ffc93c"/></g>`;
      }
    box.innerHTML = `<svg class="path" viewBox="0 0 ${w} ${h}" aria-hidden="true">${green}<path d="${d}" stroke="#b98a4e" stroke-width="${size * 0.44}" transform="translate(0 ${size * 0.07})"/><path d="${d}" stroke="#f3d79a" stroke-width="${size * 0.42}"/><path d="${d}" stroke="#fff1c9" stroke-width="${size * 0.1}" stroke-dasharray="1 ${size * 0.27}"/></svg>`;
    const next = days.find((q) => !done.includes(q.id));
    days.forEach((q, i) => {
      const isDone = done.includes(q.id);
      const open = unlockAll || q.id === 1 || done.includes(q.id - 1) || isDone;
      const b = el('button', 'dayBtn' + (isDone ? ' done' : '') + (open ? '' : ' locked') + (q === next ? ' next' : ''));
      b.setAttribute('aria-label', t('ui.day', { n: q.id }));
      b.style.cssText = `left:${at[i][0]}px;top:${at[i][1]}px;--s:${size}px;--i:${i}`;
      b.append(isDone ? el('span', 'pic', q.sticker) : open ? el('span', 'num', q.id) : art('span', 'pic', icon('lock')), el('b', '', q.id));
      if (isDone) b.append(art('i', 'won', icon('star')));
      if (q === next) b.append(art('i', 'me', dinoFace(SKINS[saved.outfit.skin])));
      b.onclick = () => (open ? onPick(q.id) : (audio.sfx.nope(), restart(b, 'no')));
      box.appendChild(b);
    });
  },

  // ------------------------------------------------------------ HUD
  showHud(day) {
    $('hud').hidden = false;
    const hub = !day.steps.length;
    $('quest').hidden = hub;
    $('dayBadge').textContent = t('ui.day', { n: day.id });
    this.showMute();
    $('steps').innerHTML = '';
    $('bagPanel').hidden = true;
    $('bagBtn').hidden = hub || !!day.minigame;
    $('goHome').hidden = !!day.hub;
    $('hud').classList.toggle('mini', !!day.minigame);
    $('parentBtn').hidden = false;
  },

  setScore(n) {
    const sc = $('score');
    sc.hidden = n === null;
    if (n === null) return;
    sc.innerHTML = `${icon('star')}<b>${n}</b>`;
    if (n) restart(sc, 'bump');
  },

  hideHud() {
    $('hud').hidden = true;
  },

  setSteps(list, current, progress) {
    const box = $('steps');
    if (box.children.length !== list.length) {
      box.innerHTML = '';
      for (const s of list) {
        const chip = el('div', 'chip');
        chip.append(el('span', 'ic', s.icon), el('span', 'pips'));
        box.appendChild(chip);
      }
    }
    list.forEach((s, i) => {
      const chip = box.children[i];
      chip.classList.toggle('done', i < current);
      chip.classList.toggle('current', i === current);
      chip.classList.toggle('future', i > current);
      const pips = chip.querySelector('.pips');
      pips.innerHTML = '';
      if (s.count > 1) {
        for (let k = 0; k < s.count; k++) {
          const pip = document.createElement('i');
          if (i < current || (i === current && k < progress)) pip.className = 'on';
          pips.appendChild(pip);
        }
      }
    });
  },

  setBag(bag) {
    const items = Object.entries(bag).filter(([, n]) => n > 0);
    const total = items.reduce((a, [, n]) => a + n, 0);
    $('bagCount').textContent = total;
    $('bagCount').hidden = total === 0;
    const box = $('bagItems');
    box.innerHTML = '';
    if (!items.length) box.appendChild(el('div', 'empty', t('ui.empty')));
    for (const [k, n] of items) {
      const d = el('div', 'bagItem');
      d.append(el('span', '', BAG_ICONS[k] || '⭐'), el('b', '', n));
      box.appendChild(d);
    }
  },

  bumpBag() {
    restart($('bagBtn'), 'bump');
  },

  // ------------------------------------------------------------ end of day
  showEnd(day, stars, hasNext, onNext, onHome, rewards = []) {
    this.hideHand();
    this.hideFound();
    $('hud').hidden = true;
    $('tray').hidden = true;
    $('end').hidden = false;
    $('endSticker').textContent = day.sticker;
    $('endTitle').textContent = day.final ? t('ui.final') : t('ui.complete', { name: day.name });
    $('endStars').innerHTML = Array.from({ length: day.minigame ? Math.min(stars, 16) : 16 }, (_, i) => `<i style="--i:${i}"${i < stars ? '' : ' class="dim"'}>${icon('star')}</i>`).join('');
    const box = $('endRewards');
    box.innerHTML = '';
    for (const r of rewards) {
      const card = el('div', 'rewardCard');
      const sw = r.type === 'skin' ? painted(art('div', 'swatch big', dinoFace(SKINS[r.index])), r.index) : el('div', 'swatch big', HAT_ICONS[r.index]);
      // it comes wrapped, then the wrapping flies off
      card.append(el('i', 'wrap', '🎁'), sw, el('span', '', t(r.type === 'skin' ? 'ui.newSkin' : 'ui.newHat')));
      box.appendChild(card);
    }
    $('nextBtn').hidden = !hasNext;
    $('nextBtn').onclick = onNext;
    $('homeBtn').onclick = onHome;
  },

  hideEnd() {
    $('end').hidden = true;
  },

  // ------------------------------------------------------------ wardrobe (locked pieces show a padlock)
  showWardrobe(outfit, unlocked, onChange, onDone, onLocked) {
    const cur = { ...outfit };
    const skinRow = $('skinRow');
    const hatRow = $('hatRow');
    const render = () => {
      skinRow.innerHTML = '';
      SKINS.forEach((d, i) => {
        const open = unlocked.skin.includes(i);
        const b = art('button', 'swatch' + (cur.skin === i ? ' on' : '') + (open ? '' : ' locked'), open ? dinoFace(d) : icon('lock'));
        if (open) painted(b, i);
        b.setAttribute('aria-label', t('aria.skin'));
        b.onclick = () => {
          if (!open) return onLocked && onLocked();
          cur.skin = i;
          onChange({ ...cur });
          render();
        };
        skinRow.appendChild(b);
      });
      hatRow.innerHTML = '';
      HAT_ICONS.forEach((hat, i) => {
        const open = unlocked.hat.includes(i);
        const b = art('button', 'swatch' + (cur.hat === i ? ' on' : '') + (open ? '' : ' locked'), open ? hat : icon('lock'));
        b.setAttribute('aria-label', t('aria.hat'));
        b.onclick = () => {
          if (!open) return onLocked && onLocked();
          cur.hat = i;
          onChange({ ...cur });
          render();
        };
        hatRow.appendChild(b);
      });
    };
    render();
    $('tabSkin').click();
    $('wardrobeDone').onclick = () => {
      $('wardrobe').hidden = true;
      $('hud').classList.remove('dim');
      document.body.classList.remove('wardrobe-open');
      onDone();
    };
    $('hud').classList.add('dim');
    document.body.classList.add('wardrobe-open');
    $('wardrobe').hidden = false;
  },

  // ------------------------------------------------------------ treat tray
  showTray(treats, onSelect) {
    const tray = $('tray');
    tray.innerHTML = '';
    treats.forEach((item) => {
      const b = el('button', 'treat', item.icon);
      b.setAttribute('aria-label', item.word);
      b.onclick = () => {
        tray.querySelectorAll('.treat').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        onSelect(item.id);
      };
      tray.appendChild(b);
    });
    tray.hidden = false;
  },

  hideTray() {
    $('tray').hidden = true;
  },

  pulseTray() {
    restart($('tray'), 'pulse');
  },

  // ------------------------------------------------------------ bubbles
  makeBubble(html) {
    const b = el('div', 'bubble');
    b.appendChild(el('span', '', html));
    $('bubbles').appendChild(b);
    return b;
  },

  // ------------------------------------------------------------ pet chooser
  showPetPicker(kinds, names, onDone, onHover) {
    const box = $('petPick');
    const grid = $('petGrid');
    const nameRow = $('petNames');
    let kind = null;
    grid.innerHTML = '';
    nameRow.innerHTML = '';
    nameRow.hidden = true;
    grid.classList.remove('chosen');
    kinds.forEach((k) => {
      const b = el('button', 'petBtn', k.img ? '' : k.icon);
      if (k.img) {
        const im = new Image();
        im.src = k.img;
        im.alt = '';
        b.appendChild(im);
      }
      b.setAttribute('aria-label', k.id);
      b.onclick = () => {
        kind = k.id;
        grid.querySelectorAll('.petBtn').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        onHover && onHover('kind', k.id);
        nameRow.hidden = false;
        grid.classList.add('chosen');
        nameRow.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      };
      grid.appendChild(b);
    });
    names.forEach((n) => {
      const b = el('button', 'nameBtn', n.name);
      b.onclick = () => {
        if (!kind) return;
        box.hidden = true;
        onDone({ kind, name: n.id });
      };
      nameRow.appendChild(b);
    });
    box.hidden = false;
  },

  // ------------------------------------------------------------ sticker book
  showBook(saved, days, onClose, onOpenPhoto) {
    const body = $('bookBody');
    const tabs = $('bookTabs');
    body.innerHTML = tabs.innerHTML = '';
    this.bookPage = this.bookPage || 0;
    // a page with a picture tab; everything is there at once, only one page shows
    const page = (pic, title) => {
      const i = tabs.children.length;
      const s = el('section', 'bookSec');
      s.appendChild(el('h3', '', title));
      const g = el('div', 'bookGrid');
      s.appendChild(g);
      s.hidden = i !== this.bookPage;
      body.appendChild(s);
      const b = art('button', 'tab' + (i === this.bookPage ? ' on' : ''), icon(pic));
      b.setAttribute('aria-label', title);
      b.onclick = () => {
        audio.sfx.tap();
        this.bookPage = i;
        [...tabs.children].forEach((x, k) => x.classList.toggle('on', k === i));
        [...body.children].forEach((x, k) => (x.hidden = k !== i));
        body.scrollTop = 0;
      };
      tabs.appendChild(b);
      return g;
    };
    const stick = page('star', t('book.stickers'));
    days.forEach((d, i) => {
      const done = saved.stickers.includes(d.id);
      const s = el('div', 'sticker-slot' + (done ? ' got' : ''), done ? d.sticker : d.id);
      s.style.setProperty('--tilt', `${((i * 37) % 13) - 6}deg`);
      stick.appendChild(s);
    });
    const stats = el('div', 'stats');
    for (const [pic, n] of [['🥚', saved.hatched], ['🦅', saved.best.ride], ['👣', saved.best.dance]]) {
      const s = el('div', 'stat', pic);
      s.appendChild(el('b', '', n));
      stats.appendChild(s);
    }
    stick.parentNode.appendChild(stats);

    const mice = page('mouse', t('book.mice'));
    mice.classList.add('mice');
    for (const place of [...new Set(days.map((d) => d.area))]) {
      const found = saved.mice.includes(place);
      mice.appendChild(art('div', 'mousePic' + (found ? ' got' : ''), mousePicture(place, found)));
    }

    const wear = page('hat', t('book.outfits'));
    SKINS.forEach((d, i) => {
      const open = saved.unlocked.skin.includes(i);
      const s = art('div', 'swatch mini' + (open ? '' : ' locked'), open ? dinoFace(d) : icon('lock'));
      wear.appendChild(open ? painted(s, i) : s);
    });
    HAT_ICONS.forEach((hat, i) => {
      const open = saved.unlocked.hat.includes(i);
      wear.appendChild(art('div', 'swatch mini' + (open ? '' : ' locked'), open ? hat : icon('lock')));
    });

    const pics = page('camera', t('book.photos'));
    if (!saved.photos.length) pics.appendChild(el('div', 'empty', t('book.noPhotos')));
    saved.photos.forEach((src, i) => {
      const b = new Image();
      b.src = src;
      b.className = 'thumb';
      b.alt = '';
      b.style.setProperty('--tilt', `${((i * 5) % 7) - 3}deg`);
      b.onclick = () => onOpenPhoto(i);
      pics.appendChild(b);
    });
    $('bookClose').onclick = () => {
      $('book').hidden = true;
      onClose && onClose();
    };
    $('book').hidden = false;
  },

  showPhotoView(src, onDelete, onClose) {
    $('photoImg').src = src;
    $('photoDelete').onclick = () => {
      $('photoView').hidden = true;
      onDelete();
    };
    $('photoClose').onclick = () => {
      $('photoView').hidden = true;
      onClose && onClose();
    };
    $('photoView').hidden = false;
  },

  // ------------------------------------------------------------ photo booth controls
  showPhotoUi(backdrops, onBackdrop, onShoot, onClose) {
    const row = $('backdropRow');
    row.innerHTML = '';
    backdrops.forEach((pic, i) => {
      const b = el('button', 'swatch' + (i === 0 ? ' on' : ''), pic);
      b.onclick = () => {
        row.querySelectorAll('.swatch').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        onBackdrop(i);
      };
      row.appendChild(b);
    });
    $('shutter').onclick = onShoot;
    $('photoExit').onclick = onClose;
    $('hud').classList.add('dim');
    document.body.classList.add('wardrobe-open');
    $('photoUi').hidden = false;
  },

  hidePhotoUi() {
    $('photoUi').hidden = true;
    document.body.classList.remove('wardrobe-open');
    $('hud').classList.remove('dim');
  },

  flash() {
    restart($('flash'), 'go');
  },

  toast(text) {
    const tt = $('toast');
    tt.textContent = text;
    tt.classList.add('show');
    clearTimeout(this._toast);
    this._toast = setTimeout(() => tt.classList.remove('show'), 2200);
  },

  // ------------------------------------------------------------ parent corner (opened by holding the gear)
  bindHold(btn, fn, ms = 900) {
    let timer = 0;
    const start = (e) => {
      e.preventDefault();
      btn.classList.add('holding');
      timer = setTimeout(() => {
        btn.classList.remove('holding');
        fn();
      }, ms);
    };
    const stop = () => {
      clearTimeout(timer);
      btn.classList.remove('holding');
    };
    btn.addEventListener('pointerdown', start);
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, stop);
  },

  showParent({ volume, controls, onControls, onVolume, onLang, onHome, onReset, onTitle, onClose }) {
    $('volRange').value = Math.round(volume * 100);
    $('volRange').oninput = (e) => onVolume(Number(e.target.value) / 100);
    const ctl = (mode) => {
      for (const [id, m] of [['ctlBoth', 'both'], ['ctlTap', 'tap'], ['ctlStick', 'stick']]) $(id).classList.toggle('on', m === mode);
    };
    ctl(controls);
    for (const [id, m] of [['ctlBoth', 'both'], ['ctlTap', 'tap'], ['ctlStick', 'stick']])
      $(id).onclick = () => {
        ctl(m);
        onControls(m);
      };
    $('langEt').classList.toggle('on', lang === 'et');
    $('langEn').classList.toggle('on', lang === 'en');
    $('langEt').onclick = () => onLang('et');
    $('langEn').onclick = () => onLang('en');
    $('parentHome').onclick = () => {
      $('parent').hidden = true;
      onHome();
    };
    $('parentTitle').onclick = () => {
      $('parent').hidden = true;
      onTitle();
    };
    const reset = $('parentReset');
    reset.textContent = t('parent.reset');
    reset.classList.remove('armed');
    reset.onclick = () => {
      if (!reset.classList.contains('armed')) {
        reset.classList.add('armed');
        reset.textContent = t('parent.resetSure');
        return;
      }
      onReset();
    };
    $('parentClose').onclick = () => {
      $('parent').hidden = true;
      onClose && onClose();
    };
    $('parent').hidden = false;
  },

  // ------------------------------------------------------------ the little pointing hand for the first tap
  showHand(x, y) {
    const h = $('hand');
    h.style.transform = `translate(${x}px, ${y}px)`;
    h.hidden = false;
  },

  hideHand() {
    $('hand').hidden = true;
  },

  // ------------------------------------------------------------ the floating joystick
  showStick(x, y) {
    const st = $('stick');
    st.style.left = `${x}px`;
    st.style.top = `${y}px`;
    this.moveStick(0, 0);
    st.hidden = false;
  },

  moveStick(x, y) {
    $('stickKnob').style.transform = `translate(${x * 40}px, ${y * 40}px)`;
  },

  hideStick() {
    $('stick').hidden = true;
  },
};
