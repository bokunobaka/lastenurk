// Kleebisealbum kit: keeps the earned stickers, shows the "Uus kleebis!" pop (the sticker peels on, a little
// chime plays) and draws stickers for the album. A classic script that needs stickers.js loaded first:
//   landing page   <script src="stickers.js"></script><script src="sticker-kit.js"></script>
//   books          book.js loads both (site: ../../, books/web or books/dist: ../../site/)
//   games (Vite)   import '../../../site/stickers.js'; import '../../../site/sticker-kit.js';
//                  then globalThis.LastenurkStickers.progress('<game>', { done: <levels finished> }, { muted })
// Everything is saved in localStorage "lastenurk.stickers" = { "<item>:<sticker>": time earned }; the whole site
// is one origin, so books, games and the album share it. Storage that fails (private mode) is simply skipped.
(() => {
  if (globalThis.LastenurkStickers) return;
  const KEY = "lastenurk.stickers";
  const SEEN = "lastenurk.stickers.seen"; // when the album was last opened: newer stickers peel on there
  const TEXT = { et: { fresh: "Uus kleebis!" }, en: { fresh: "New sticker!" } };

  const items = () => globalThis.LASTENURK_STICKERS || [];
  const item = (id) => items().find((it) => it.id === id) || null;
  function find(key) {
    for (const it of items()) for (const s of it.stickers) if (s.key === key) return s;
    return null;
  }
  function all() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      return v && typeof v === "object" ? v : {};
    } catch {
      return {};
    }
  }
  function store(k, v) {
    try {
      localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
    } catch {}
  }
  const has = (key) => key in all();
  const langOf = (o) => ((o && o.lang) || document.documentElement.lang) === "en" ? "en" : "et";
  const nameOf = (s, lang) => s.name[lang === "en" ? 1 : 0];

  // ---------- earning ----------
  // o: { quiet: no pop (stickers earned earlier, given out on load), lang, muted, delay: ms before the pop,
  //      bottom: show it at the bottom of the screen instead of the top }
  function grant(list, o = {}) {
    const got = all();
    const fresh = list.filter((s) => s && !(s.key in got));
    if (!fresh.length) return [];
    const now = Date.now();
    fresh.forEach((s, i) => (got[s.key] = now + i));
    store(KEY, got);
    if (!o.quiet) for (const s of fresh) pop(s, o);
    return fresh;
  }
  // gives every sticker of an item whose value has been reached, e.g. progress("robot-piiks", { done: 8 });
  // without values the item's read() from stickers.js is used
  function progress(id, values, o) {
    const it = item(id);
    if (!it) return [];
    const v = values || (it.read && it.read()) || {};
    return grant(it.stickers.filter((s) => (Number(v[s.on]) || 0) >= s.at), o);
  }
  const award = (id, stickerId, o) => grant([find(`${id}:${stickerId}`)], o);
  // the album: hand out what the games' saved progress already earned
  function syncAll() {
    for (const it of items()) if (it.read && !it.soon) progress(it.id, null, { quiet: true });
  }
  const seen = () => {
    try {
      return Number(localStorage.getItem(SEEN)) || 0;
    } catch {
      return 0;
    }
  };
  const markSeen = () => store(SEEN, String(Date.now()));

  // ---------- drawing ----------
  // die-cut look: a white cut line round the shape and a soft shadow (SVG filters, defined once per page)
  const DEFS = `<svg id="lk-sticker-defs" width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">
    <filter id="lk-cut" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="d"/>
      <feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="w"/>
      <feGaussianBlur in="d" stdDeviation="1.6"/><feOffset dy="2.2" result="b"/>
      <feFlood flood-color="#4a2c5e" flood-opacity=".3"/><feComposite in2="b" operator="in" result="s"/>
      <feMerge><feMergeNode in="s"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="lk-ghost" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="d"/>
      <feFlood flood-color="#fff" flood-opacity=".8"/><feComposite in2="d" operator="in" result="w"/>
      <feFlood flood-color="#e6dcee"/><feComposite in2="SourceAlpha" operator="in" result="g"/>
      <feMerge><feMergeNode in="w"/><feMergeNode in="g"/></feMerge>
    </filter>
    <filter id="lk-back" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="d"/>
      <feFlood flood-color="#f7f2fa"/><feComposite in2="d" operator="in" result="w"/>
      <feGaussianBlur in="d" stdDeviation="2.4"/><feOffset dx="1.5" dy="3" result="b"/>
      <feFlood flood-color="#4a2c5e" flood-opacity=".35"/><feComposite in2="b" operator="in" result="s"/>
      <feMerge><feMergeNode in="s"/><feMergeNode in="w"/></feMerge>
    </filter></svg>`;

  const CSS = `
.lk-pop { position: fixed; left: 0; right: 0; top: max(10px, env(safe-area-inset-top)); z-index: 2147483000;
  display: flex; justify-content: center; pointer-events: none; font-family: "Baloo 2", system-ui, sans-serif; }
.lk-pop .lk-card { pointer-events: auto; cursor: pointer; display: flex; align-items: center; gap: clamp(8px, 2vmin, 16px);
  max-width: calc(100vw - 20px); padding: 6px clamp(18px, 4vmin, 30px) 6px 8px; border-radius: 999px; background: #fff; color: #4a2c5e;
  box-shadow: 0 5px 0 #f1d6b8, 0 14px 34px rgba(74, 44, 94, .28); animation: lk-drop .55s cubic-bezier(.3, 1.5, .5, 1) both; }
.lk-pop.out .lk-card { animation: lk-away .4s ease-in forwards; }
.lk-pop.bottom { top: auto; bottom: max(14px, env(safe-area-inset-bottom)); }
.lk-pop.bottom .lk-card { animation-name: lk-rise; }
.lk-pop.bottom.out .lk-card { animation-name: lk-sink; }
.lk-pop .lk-art { position: relative; flex: none; width: clamp(78px, 17vmin, 120px); height: clamp(78px, 17vmin, 120px); transform: rotate(-7deg); }
.lk-pop .lk-art.stuck { animation: lk-press .4s ease-out; }
.lk-pop .lk-art > svg { display: block; width: 100%; height: 100%; }
.lk-pop .lk-words { display: flex; flex-direction: column; line-height: 1.05; min-width: 0; }
.lk-pop b { font-weight: 800; font-size: clamp(1.35rem, 4vmin, 2rem); white-space: nowrap; }
.lk-pop .lk-name { font-weight: 600; font-size: clamp(1rem, 2.8vmin, 1.35rem); color: #7a6488; }
.lk-spark { position: absolute; left: 50%; top: 50%; font-size: clamp(14px, 3vmin, 22px); line-height: 1; pointer-events: none;
  animation: lk-spark .9s ease-out forwards; }
@keyframes lk-drop { from { transform: translateY(-150%) scale(.8); } to { transform: none; } }
@keyframes lk-away { to { transform: translateY(-150%) scale(.9); opacity: 0; } }
@keyframes lk-rise { from { transform: translateY(150%) scale(.8); } to { transform: none; } }
@keyframes lk-sink { to { transform: translateY(150%) scale(.9); opacity: 0; } }
@keyframes lk-press { 45% { transform: rotate(-7deg) scale(1.14); } }
@keyframes lk-spark { from { transform: translate(-50%, -50%) scale(.3); opacity: 1; }
  to { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.1); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .lk-pop .lk-card, .lk-pop.out .lk-card { animation-duration: .01s; } }`;

  function ensure() {
    if (!document.body || document.getElementById("lk-sticker-defs")) return;
    document.body.insertAdjacentHTML("beforeend", DEFS);
    const st = document.createElement("style");
    st.id = "lk-sticker-style";
    st.textContent = CSS;
    document.head.append(st);
  }

  const artOf = (s) =>
    s.art || `<text x="50" y="54" font-size="66" text-anchor="middle" dominant-baseline="middle">${s.emoji || "⭐"}</text>`;
  // a sticker as an <svg> string: earned (die-cut) or locked (a soft grey silhouette)
  function svg(s, { locked = false } = {}) {
    ensure();
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><g filter="url(#${locked ? "lk-ghost" : "lk-cut"})">${artOf(s)}</g></svg>`;
  }

  // the peel: a fold line x + y = c sweeps from the top-left corner to the bottom-right; the part past it is
  // still folded back (its white back mirrored over the fold), the part before it is stuck down
  let uid = 0;
  function peelSvg(s) {
    ensure();
    const n = ++uid;
    return `<svg viewBox="0 0 100 100" aria-hidden="true" class="lk-peel">
      <defs><clipPath id="lk-a${n}"><polygon class="lk-a" points="0,0 0,0 0,0"/></clipPath>
        <clipPath id="lk-b${n}"><polygon class="lk-b" points="0,0 0,0 0,0"/></clipPath></defs>
      <g clip-path="url(#lk-a${n})"><g filter="url(#lk-cut)">${artOf(s)}</g></g>
      <g class="lk-flap" opacity="0"><g clip-path="url(#lk-b${n})"><g filter="url(#lk-back)">${artOf(s)}</g></g></g></svg>`;
  }
  // runs the peel on an element made by peelSvg; resolves when the sticker is down
  function peel(el, ms = 950) {
    const a = el.querySelector(".lk-a"), b = el.querySelector(".lk-b"), flap = el.querySelector(".lk-flap");
    if (!a || !b || !flap) return Promise.resolve();
    const L = -30, H = 130; // a bit past the box on every side
    const set = (c) => {
      a.setAttribute("points", `${L},${L} ${c - L},${L} ${L},${c - L}`);
      b.setAttribute("points", `${H},${H} ${c - H},${H} ${H},${c - H}`);
      flap.setAttribute("transform", `matrix(0 -1 -1 0 ${c} ${c})`);
      flap.setAttribute("opacity", Math.min(1, c / 40, (200 - c) / 30));
    };
    set(0);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) ms = 1;
    return new Promise((done) => {
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms);
        set(200 * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
        if (k < 1) requestAnimationFrame(step);
        else {
          flap.remove();
          a.setAttribute("points", `${L},${L} ${2 * H},${L} ${L},${2 * H}`);
          done();
        }
      };
      requestAnimationFrame(step);
    });
  }

  function sparkle(host, n = 8) {
    for (let i = 0; i < n; i++) {
      const sp = document.createElement("span");
      sp.className = "lk-spark";
      sp.textContent = ["✨", "⭐", "💖", "🌟"][i % 4];
      const ang = (i / n) * Math.PI * 2 + 0.3;
      const r = host.offsetWidth * (0.6 + (i % 2) * 0.2);
      sp.style.setProperty("--dx", `${Math.cos(ang) * r}px`);
      sp.style.setProperty("--dy", `${Math.sin(ang) * r}px`);
      sp.style.animationDelay = `${(i % 3) * 0.05}s`;
      host.append(sp);
      setTimeout(() => sp.remove(), 1100);
    }
  }

  // ---------- sound: a short rising chime (Web Audio, no files) ----------
  let ac = null;
  function ctx() {
    if (!ac) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return null;
      try {
        ac = new AC();
      } catch {
        return null;
      }
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  }
  // iPads only allow sound after a tap: wake the audio on the first one
  addEventListener("pointerdown", () => ctx(), { once: true, capture: true });
  function tone(c, f, t, len, vol, type = "triangle", to = 0) {
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + len * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + len + 0.05);
  }
  function chime(o) {
    if (o && o.muted) return;
    const c = ctx();
    if (!c) return;
    const t = c.currentTime + 0.03;
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(c, f, t + i * 0.085, 0.55, 0.16));
    tone(c, 2637, t + 0.36, 0.7, 0.07, "sine");
  }
  function tick(o) {
    if (o && o.muted) return;
    const c = ctx();
    if (c) tone(c, 700, c.currentTime + 0.01, 0.16, 0.12, "sine", 1250);
  }

  // ---------- the pop: one at a time, never in the way (only the card itself takes taps) ----------
  const queue = [];
  let busy = false;
  function pop(s, o = {}) {
    queue.push([s, o]);
    if (!busy) next();
  }
  function next(wait) {
    const job = queue.shift();
    if (!job) return void (busy = false);
    busy = true;
    const [s, o] = job;
    setTimeout(() => show(s, o), wait ?? o.delay ?? 700);
  }
  function show(s, o) {
    if (!document.body) return next(0);
    ensure();
    const lang = langOf(o);
    const el = document.createElement("div");
    el.className = o.bottom ? "lk-pop bottom" : "lk-pop";
    el.setAttribute("role", "status");
    el.innerHTML = `<div class="lk-card"><div class="lk-art">${peelSvg(s)}</div>
      <div class="lk-words"><b>${TEXT[lang].fresh}</b><span class="lk-name"></span></div></div>`;
    el.querySelector(".lk-name").textContent = nameOf(s, lang);
    document.body.append(el);
    const art = el.querySelector(".lk-art");
    let gone = false;
    const close = () => {
      if (gone) return;
      gone = true;
      el.classList.add("out");
      setTimeout(() => {
        el.remove();
        next(250);
      }, 420);
    };
    el.querySelector(".lk-card").addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      close();
    });
    setTimeout(() => {
      if (gone) return;
      chime(o);
      peel(art.querySelector("svg")).then(() => {
        if (gone) return;
        art.classList.add("stuck");
        sparkle(art);
        setTimeout(close, 2300);
      });
    }, 380);
  }

  globalThis.LastenurkStickers = { KEY, items, item, find, all, has, progress, award, syncAll, seen, markSeen, svg, peelSvg, peel, sparkle, chime, tick, langOf, nameOf, ensure };
})();
