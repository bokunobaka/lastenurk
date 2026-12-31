// Web book runtime: page navigation, media swap-in, narration, tap sparkles, video mode, language.
(() => {
  const { PAGES, TITLE, TITLE_EN } = globalThis.STORY;
  const ASSETS = globalThis.STORY.assets ?? ""; // per-book folder for media/ and audio/
  const SCENES = globalThis.SCENES;
  const EMBED = globalThis.EMBED; // single-file build (tools/bundle.mjs): path -> data: URL, nothing else exists
  const asset = (path) => (EMBED ? EMBED[path] : path);
  const MOTION = globalThis.MOTION; // optional v2 motion-graphics layer (motion.js)
  const OUT_DELAY = MOTION?.outDelay ?? 0.5; // seconds the old page stays under the new one

  const params = new URLSearchParams(location.search);
  const VIDEO = params.has("video"); // set by tools/record-video.mjs
  const DURS = (params.get("durs") || "").split(",").map(Number).filter(Boolean); // seconds per page

  // ---------- language: ?lang=en|et, else the choice saved by the landing page or this toggle ----------
  // Estonian is the default; pages carry `en` text, motion.js translates chapter cards and stickers.
  const LANG_KEY = "lastenurk.lang";
  const UI = {
    et: { prev: "Eelmine lehekülg", read: "Loe ette", auto: "Loe terve raamat ette", next: "Järgmine lehekülg", lang: "In English", caps: "Suured trükitähed", small: "Tavalised tähed", home: "Tagasi lastenurka", female: "Loeb naishääl. Vaheta meeshääle vastu", male: "Loeb meeshääl. Vaheta naishääle vastu" },
    en: { prev: "Previous page", read: "Read aloud", auto: "Read the whole book", next: "Next page", lang: "Eesti keeles", caps: "ALL CAPITALS", small: "Normal letters", home: "Back to the kids’ corner" },
  };
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  let lang = VIDEO ? "et" : [params.get("lang"), store(LANG_KEY)].find((l) => l in UI) ?? "et";
  const textOf = (p) => (lang === "en" && p.en) || p.text;

  const $ = (id) => document.getElementById(id);
  const sceneEl = $("scene"), textEl = $("text"), dotsEl = $("dots"), fxEl = $("fx");
  const pad = (i) => String(i).padStart(2, "0");

  let page = 0;
  let autoRead = false;
  let advanceTimer = null;
  let turn = 0; // counts narrations, so a late answer of an earlier one is ignored
  let recorder = null; // record.js: the parent's own recordings and the grown-ups' recording mode

  if (VIDEO) document.body.classList.add("video");

  // On the published site (/books/<name>/) a home button leads back to the landing page
  const ON_SITE = /^https?:$/.test(location.protocol) && /\/books\/[^/]+\/(index\.html)?$/.test(location.pathname);
  if (ON_SITE && !VIDEO) document.body.classList.add("has-home");

  // Estonian is read aloud only from recordings (the device's Estonian voice is too poor): the parent's own (record.js, kept
  // on this device) or audio files shipped with the book. Without any, the read buttons are hidden. English also has the device voice.
  // A book with STORY.voices has two narrators, a woman and a man, in audio/<voice>/: the 👩/👨 button changes them, for every book.
  const VOICES = globalThis.STORY.voices; // { female: "evelin", male: "joonas" }
  const VOICE_KEY = "lastenurk.voice";
  let narrator = store(VOICE_KEY) === "male" ? "male" : "female";
  const shippedFiles = (i) => ["mp3", "wav"].map((ext) => asset(`${ASSETS}audio/${VOICES ? `${VOICES[narrator]}/` : ""}p${pad(i)}.${ext}`)).filter(Boolean);
  if (VOICES) $("read").before(Object.assign(document.createElement("button"), { id: "voice" }));
  let hasShipped = false;
  probeAudio(1).then((ok) => { hasShipped = ok; applyVoice(); });
  function probeAudio(i) {
    return shippedFiles(i).reduce((prev, src) => prev.then((ok) => ok || new Promise((res) => {
      const a = new Audio();
      a.preload = "metadata";
      a.onloadedmetadata = () => res(true);
      a.onerror = () => res(false);
      a.src = src;
    })), Promise.resolve(false));
  }
  // Which read buttons make sense: none, both, or only ▶ on a page without a recording in a partly recorded book
  function applyVoice() {
    const always = lang === "en" || hasShipped;
    document.body.classList.toggle("no-voice", !always && !recorder?.any(lang));
    const silent = !always && !recorder?.find(page, lang);
    document.body.classList.toggle("silent-page", silent);
    $("read").disabled = silent;
    if (!VOICES) return;
    $("voice").hidden = lang !== "et" || !hasShipped || !!recorder?.find(page, lang); // the parent's own recording comes first
    $("voice").textContent = narrator === "male" ? "👨" : "👩";
    $("voice").setAttribute("aria-label", UI.et[narrator]);
  }

  function applyLang() {
    document.documentElement.lang = lang;
    applyVoice();
    document.title = lang === "en" ? TITLE_EN : TITLE;
    for (const id of ["prev", "read", "auto", "next", "lang", "home"]) $(id).setAttribute("aria-label", UI[lang][id]);
    $("lang").textContent = lang === "en" ? "ET" : "EN";
    $("home").href = `../../?lang=${lang}`;
  }
  // AA / Aa: the story in capital letters, for children who only know those yet. Only the look changes (style.css), and the
  // choice holds for every book.
  const CAPS_KEY = "lastenurk.caps";
  let caps = !VIDEO && store(CAPS_KEY) === "1";
  function applyCaps() {
    document.body.classList.toggle("caps", caps);
    $("caps").textContent = caps ? "Aa" : "AA";
    $("caps").setAttribute("aria-label", UI[lang][caps ? "small" : "caps"]);
  }
  function setLang(l) {
    if (l !== lang) setAuto(false);
    lang = l;
    store(LANG_KEY, l);
    applyLang();
    applyCaps();
    go(page);
  }
  applyLang();
  applyCaps();
  dotsEl.innerHTML = PAGES.map(() => "<span></span>").join("");

  // ---------- media: web/media/pNN.(mp4|webm|png|jpg|webp) replaces the SVG drawing ----------
  const mediaCache = new Map();
  function probe(src, tag) {
    return new Promise((resolve) => {
      const el = document.createElement(tag);
      const done = (ok) => resolve(ok ? el : null);
      if (tag === "video") {
        Object.assign(el, { muted: true, loop: true, playsInline: true, autoplay: true, preload: "auto" });
        el.onloadeddata = () => done(true);
      } else el.onload = () => done(true);
      el.onerror = () => done(false);
      el.src = src;
    });
  }
  async function findMedia(i) {
    if (mediaCache.has(i)) return mediaCache.get(i);
    let found = null;
    for (const [ext, tag] of [["mp4", "video"], ["webm", "video"], ["png", "img"], ["jpg", "img"], ["webp", "img"]]) {
      const src = asset(`${ASSETS}media/p${pad(i)}.${ext}`);
      if (src && (found = await probe(src, tag))) break;
    }
    const src = found && found.src;
    mediaCache.set(i, src ? { src, tag: found.tagName.toLowerCase() } : null);
    return mediaCache.get(i);
  }

  async function renderScene(i) {
    const media = await findMedia(i);
    if (i !== page) return; // user flipped again while probing
    for (const old of sceneEl.children) {
      old.classList.add("out");
      if (!VIDEO) setTimeout(() => old.remove(), OUT_DELAY * 1000); // video mode removes it in renderAt
    }
    const el = document.createElement("div");
    el.className = "page";
    if (media) {
      const m = document.createElement(media.tag);
      if (media.tag === "video") Object.assign(m, { muted: true, loop: true, playsInline: true, autoplay: true });
      m.src = media.src;
      el.append(m);
    } else {
      el.innerHTML = SCENES[PAGES[i].scene]();
      el.querySelector("svg")?.setCurrentTime?.(0);
    }
    sceneEl.append(el);
    globalThis.STAGE3D?.show(i, el, (MOTION?.introSeconds(i) ?? 0) + 0.3); // 3D books (rex3d/): the picture is a live scene
    MOTION?.onScene(i, el, { dur: (DURS[i] || 12) * 1000 });
  }

  function renderText(i) {
    const p = PAGES[i];
    const isTitle = p.scene === "cover" || p.scene === "end";
    textEl.className = isTitle ? "title" : "";
    // Wrap words so speech-synthesis word boundaries can highlight them
    let pos = 0, n = 0;
    textEl.innerHTML = textOf(p)
      .split(/(\s+)/)
      .map((tok) => {
        const start = pos;
        pos += tok.length;
        return /\s/.test(tok) ? tok : `<span class="w" data-at="${start}" style="--i:${n++}">${tok}</span>`;
      })
      .join("");
    MOTION?.onText(i, textEl);
    // restart entrance animation
    textEl.style.animation = "none";
    void textEl.offsetWidth;
    textEl.style.animation = "";
  }

  // ---------- stickers: halfway and the last page each give one for the album on the landing page ----------
  // The album's list and kit live in site/ (stickers.js, sticker-kit.js): ../../ on the site, ../../site/ from
  // books/web or books/dist. Which book this is: STORY.sticker, else the site folder, else the assets folder.
  const BOOK_IDS = { "": "printsess-frida", "dino/": "rexi-paev", "zoo/": "frida-loomaaias", "beach/": "frida-rannas",
    "funfair/": "frida-lobustuspargis", "winter/": "frida-kelgutamas", "doctor/": "frida-arsti-juures", "elves/": "frida-ja-pakapikud",
    "tooth/": "frida-ja-logisev-hammas" };
  const BOOK_ID = globalThis.STORY.sticker || (ON_SITE ? location.pathname.split("/").filter(Boolean).at(-1 - /index\.html$/.test(location.pathname)) : BOOK_IDS[ASSETS]);
  let stickers = null;
  if (!VIDEO && BOOK_ID) {
    const base = ON_SITE ? "../../" : "../../site/";
    const load = (src) => new Promise((ok, fail) => {
      const el = document.createElement("script");
      el.src = base + src;
      el.onload = ok;
      el.onerror = fail;
      document.head.append(el);
    });
    load("stickers.js").then(() => load("sticker-kit.js")).then(() => {
      stickers = globalThis.LastenurkStickers;
      stickerCheck();
    }).catch(() => {}); // a book opened on its own, without the site: no stickers
  }
  function stickerCheck() {
    if (recorder?.open) return; // a parent paging through to record is not a child reading
    if (!stickers || PAGES.length < 2) return;
    // the pop goes where the words are not: the top of the screen, or the bottom on the title pages
    const title = ["cover", "end"].includes(PAGES[page].scene);
    stickers.progress(BOOK_ID, { read: page / (PAGES.length - 1) }, { lang, delay: 1200, bottom: title });
  }

  function go(i) {
    if (i < 0 || i >= PAGES.length) return;
    stopNarration();
    recorder?.turning(); // a recording under way is saved to the page (and language) it was started on
    page = i;
    applyVoice();
    stickerCheck();
    [...dotsEl.children].forEach((d, k) => d.classList.toggle("on", k === i));
    renderScene(i);
    renderText(i);
    recorder?.changed();
    if (!VIDEO && autoRead) advanceTimer = setTimeout(narrate, 900 + (MOTION?.introSeconds(i) ?? 0) * 1000);
  }

  // ---------- narration: the parent's recording, else web/audio/pNN.(mp3|wav) (Estonian), else the browser's voice (English) ----------
  // One audio element plays everything: iPad Safari lets an element that once started in a tap go on by itself, so ▶ can read
  // page after page. UNLOCK is a moment of silence for a ▶ that starts on a page without a recording.
  const voice = new Audio();
  const UNLOCK = "data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAgICAgICAgICAgICAgICA";
  function stopNarration() {
    turn++;
    clearTimeout(advanceTimer);
    voice.onended = voice.onerror = null;
    voice.pause();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    $("read").classList.remove("on");
  }

  // The narration of a page is over; `wait` = seconds before ▶ turns the page
  function finished(i, wait = 1.5) {
    clearTimeout(advanceTimer);
    $("read").classList.remove("on");
    textEl.querySelectorAll(".w.on").forEach((w) => w.classList.remove("on"));
    if (!autoRead || i !== page) return;
    advanceTimer = setTimeout(() => (page < PAGES.length - 1 ? go(page + 1) : setAuto(false)), page < PAGES.length - 1 ? wait * 1000 : 0);
  }

  // Plays the first source that works. The first play() is called at once, still inside the tap that asked for it.
  function narrate() {
    stopNarration();
    const i = page, mine = turn;
    const own = recorder?.find(i, lang);
    const sources = own ? [{ src: own.src, seconds: own.ms / 1000 }] : [];
    if (lang === "et" && hasShipped) sources.push(...shippedFiles(i).map((src) => ({ src })));
    $("read").classList.add("on");
    const next = () => {
      if (mine !== turn) return;
      const s = sources.shift();
      if (!s) return lang === "en" ? speakFallback(i) : silentPage(i);
      let over = false;
      const once = (then) => () => { if (!over && mine === turn) { over = true; voice.onended = voice.onerror = null; then(); } };
      const done = once(() => finished(i)), failed = once(next);
      voice.onended = done;
      voice.onerror = failed;
      voice.src = s.src;
      voice.play().then(() => {
        // something outside (a call, Siri) can stop the sound without an "ended": ▶ must not wait for ever
        if (s.seconds && !over && mine === turn) advanceTimer = setTimeout(done, (s.seconds + 6) * 1000);
      }, (e) => {
        if (e.name === "NotAllowedError") once(() => setAuto(false))(); // the browser wants a new tap
        else failed();
      });
    };
    next();
  }

  // ▶ in a partly recorded book: a page without a voice stays as long as it takes to read it
  function silentPage(i) {
    $("read").classList.remove("on");
    finished(i, 3 + textOf(PAGES[i]).length * 0.075);
  }

  function speakFallback(i) {
    if (!("speechSynthesis" in window)) return silentPage(i);
    const mine = turn;
    const over = () => mine === turn && finished(i);
    const u = new SpeechSynthesisUtterance(textOf(PAGES[i]));
    u.lang = "en-GB";
    u.rate = 0.85;
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang.replace("_", "-") === u.lang) ?? voices.find((v) => v.lang.toLowerCase().startsWith("en"));
    if (voice) u.voice = voice;
    u.onboundary = (e) => {
      textEl.querySelectorAll(".w").forEach((w) => w.classList.toggle("on", +w.dataset.at <= e.charIndex && e.charIndex < +w.dataset.at + w.textContent.length));
    };
    u.onend = over;
    u.onerror = over;
    speechSynthesis.speak(u);
  }

  function setAuto(on) {
    autoRead = on;
    $("auto").classList.toggle("on", on);
    $("auto").textContent = on ? "⏸" : "▶";
    if (!on) return stopNarration();
    if (!recorder?.find(page, lang)) { // the first page starts without a recording: unlock the sound for the later ones
      voice.src = UNLOCK;
      voice.play().catch(() => {});
    } else if (lang === "en" && "speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(""));
    narrate();
  }

  // ---------- video mode: the recorder steps time frame by frame ----------
  // Every animation (SVG SMIL, CSS, video clips) is paused and set to the exact frame time,
  // so the picture stays in sync with the narration no matter how slow screenshots are.
  const starts = DURS.reduce((acc, d, k) => (acc.push(k ? acc[k - 1] + DURS[k - 1] : 0), acc), []);
  async function renderAt(t) {
    let i = 0;
    while (i + 1 < starts.length && t >= starts[i + 1]) i++;
    if (i !== page || !sceneEl.children.length) {
      page = i;
      await renderScene(i);
      renderText(i);
    }
    const local = t - starts[i];
    if (local > OUT_DELAY + 0.1) sceneEl.querySelectorAll(".out").forEach((el) => el.remove());
    sceneEl.querySelectorAll(".page:not(.out) svg").forEach((svg) => {
      svg.pauseAnimations();
      svg.setCurrentTime(local);
    });
    sceneEl.querySelectorAll(".out svg").forEach((svg) => svg.pauseAnimations()); // freeze while fading out
    for (const v of sceneEl.querySelectorAll("video")) {
      v.pause();
      const target = v.duration ? local % v.duration : 0;
      if (Math.abs(v.currentTime - target) > 0.01) {
        await new Promise((res) => { v.onseeked = res; v.currentTime = target; });
      }
    }
    for (const a of document.getAnimations()) {
      a.pause();
      if (a.effect?.target?.closest?.(".out")) continue; // outgoing page stays frozen under the transition
      a.currentTime = local * 1000;
    }
  }

  // ---------- input ----------
  $("prev").onclick = () => go(page - 1);
  $("next").onclick = () => go(page + 1);
  $("read").onclick = () => narrate();
  $("auto").onclick = () => setAuto(!autoRead);
  // The new voice reads the page at once, so that the child hears who it is; ▶ goes on with it
  if (VOICES) $("voice").onclick = () => {
    narrator = narrator === "male" ? "female" : "male";
    store(VOICE_KEY, narrator);
    applyVoice();
    narrate();
  };
  $("lang").onclick = () => setLang(lang === "en" ? "et" : "en");

  $("caps").onclick = () => { caps = !caps; store(CAPS_KEY, caps ? "1" : "0"); applyCaps(); };

  addEventListener("keydown", (e) => {
    if (recorder?.open) return;
    if (e.key === "ArrowRight" || e.key === " ") go(page + 1);
    if (e.key === "ArrowLeft") go(page - 1);
  });

  let touchX = null;
  $("stage").addEventListener("pointerdown", (e) => { touchX = e.clientX; });
  $("stage").addEventListener("pointerup", (e) => {
    if (e.target.closest("button, a")) return;
    const dx = e.clientX - (touchX ?? e.clientX);
    if (recorder?.recording) return; // a swipe or a poke must not cut a recording short
    if (Math.abs(dx) > 60) go(page + (dx < 0 ? 1 : -1));
    else burst(e);
  });

  // tap anywhere on the picture: sparkles
  function burst(e) {
    const r = $("stage").getBoundingClientRect();
    const icons = ["✨", "⭐", "💖", "💜", "💛"];
    for (let k = 0; k < 7; k++) {
      const s = document.createElement("span");
      s.className = "burst";
      s.textContent = icons[k % icons.length];
      const a = (k / 7) * Math.PI * 2;
      s.style.left = `${e.clientX - r.left}px`;
      s.style.top = `${e.clientY - r.top}px`;
      s.style.setProperty("--dx", `${Math.cos(a) * 90}px`);
      s.style.setProperty("--dy", `${Math.sin(a) * 90}px`);
      fxEl.append(s);
      setTimeout(() => s.remove(), 950);
    }
  }

  // ---------- the parent's own voice: record.js + record.css, loaded here so that every book has them ----------
  // (the single-file build has both inside already)
  if (!VIDEO) {
    const part = (tag, props) => new Promise((ok, fail) => {
      document.head.append(Object.assign(document.createElement(tag), props, { onload: ok, onerror: fail }));
    });
    (globalThis.RECORDER ? Promise.resolve() : Promise.all([part("link", { rel: "stylesheet", href: "record.css" }), part("script", { src: "record.js" })]))
      .then(() => {
        recorder = globalThis.RECORDER.attach({
          // the same wherever the book is opened from (site, books/web, single file): recordings and backups are filed under it
          id: globalThis.STORY.sticker || BOOK_IDS[ASSETS] || ASSETS.replace(/\W/g, "") || "raamat",
          pages: PAGES, textOf, go, voice,
          get page() { return page; },
          get lang() { return lang; },
          toggleLang: () => setLang(lang === "en" ? "et" : "en"),
          quiet: () => setAuto(false),
          refresh: applyVoice,
        });
      }).catch(() => {}); // the book works without it
  }

  window.__book = { go, pages: PAGES.length };
  if (VIDEO) {
    page = -1;
    window.__renderAt = renderAt;
    window.__videoTotal = starts.at(-1) + DURS.at(-1);
  } else go(0);
})();
