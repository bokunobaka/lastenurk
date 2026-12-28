// The parent's own voice: a grown-ups' recording mode for every book, and the recordings it makes.
// Loaded by book.js (so no page needs a tag for it); tools/bundle.mjs puts it inside the single-file books.
//
// Recordings stay on this device: IndexedDB "lastenurk.narration", store "recordings", one record per book, language and page
//   { key: "<book>|<et|en>|<scene>", book, lang, page: scene name, index, text (as it was when recorded), mime, ms, at, data }
// The page is known by its scene name, so adding a page to a story does not shift the others. Nothing is ever sent anywhere;
// the backup is one JSON file the parent keeps (format "lastenurk-narration", sound as base64).
(() => {
  const DB = "lastenurk.narration", STORE = "recordings", FORMAT = "lastenurk-narration";
  const HOLD = 3000; // ms the 🎤 must be held to get in
  const SHORTEST = 700, LONGEST = 5 * 60000; // ms

  const T = {
    et: {
      mic: "Loe raamat oma häälega sisse (täiskasvanule)", hint: "Täiskasvanule: hoia nuppu 3 sekundit all",
      title: "Loe oma häälega", count: (n, all) => `Lindistatud ${n}/${all}`, lang: "Lindistan eesti keeles. Vaheta inglise keelele",
      backup: "Varukoopia", close: "Valmis", prev: "Eelmine lehekülg", next: "Järgmine lehekülg",
      page: (n) => `Lehekülg ${n}`, isDone: "lindistatud", isOld: "tekst on muutunud", isEmpty: "lindistamata",
      record: "Lindista", again: "Lindista uuesti", stop: "Lõpeta", listen: "Kuula", quiet: "Peata", del: "Kustuta",
      ask: (n) => `Kas kustutan ${n}. lehekülje lindistuse?`, yes: "Jah, kustuta", no: "Ei",
      empty: (n) => `Lehekülg ${n}: vajuta „Lindista” ja loe tekst ette.`,
      done: (n, len, day) => `Lehekülg ${n}: lindistatud ${day}, pikkus ${len}.`,
      old: (n) => `Lehekülg ${n}: tekst on pärast lindistamist muutunud. Kuula üle ja lindista vajaduse korral uuesti. Varasem tekst:`,
      starting: "Ootan mikrofoni…", now: (n) => `Lindistan ${n}. lehekülge. Loe nüüd!`, saving: "Salvestan…",
      saved: (n, len) => `Lehekülg ${n} on salvestatud (${len}).`, deleted: (n) => `Lehekülje ${n} lindistus on kustutatud.`,
      long: "Viis minutit sai täis ja lindistamine lõppes.", faint: "Häält peaaegu ei kostnud. Kuula üle ja räägi mikrofonile lähemal.",
      short: "Lindistus jäi liiga lühikeseks ja seda ei salvestatud.",
      cut: "Lindistamine katkes (rakendus läks tagaplaanile või mikrofon võeti ära). Seda lindistust ei salvestatud, varasem on alles. Lindista lehekülg uuesti.",
      refused: "Mikrofoni kasutamine on keelatud. Luba see brauseris ja proovi uuesti. iPadis: aadressiriba menüü → Website Settings → Microphone → Allow.",
      nomic: "Mikrofoni ei leitud. Ühenda mikrofon ja proovi uuesti.", busy: "Mikrofon ei käivitunud. Võib-olla kasutab seda mõni teine rakendus. Proovi uuesti.",
      unsupported: "See brauser ei oska lindistada. Uuenda brauserit või ava raamat Safaris või Chrome’is.",
      insecure: "Mikrofon töötab ainult turvalisel veebiaadressil (https). Ava raamat Lastenurga veebilehelt, mitte failist.",
      nostore: "Brauser ei luba siin lindistusi salvestada (näiteks privaatses aknas). Ava raamat tavalises aknas.",
      full: "Seadme salvestusruum on täis. Seda lindistust ei salvestatud, varasemad on alles. Tee ruumi ja proovi uuesti.",
      failed: "Midagi läks valesti ja lindistust ei salvestatud. Varasemad on alles. Proovi uuesti.", cantplay: "See seade ei oska seda lindistust mängida. Lindista lehekülg siin uuesti.",
      back: "Tagasi", bTitle: "Varukoopia", bInfo: "Lindistused on ainult selles seadmes ja neid ei saadeta kuhugi. Brauser võib need kustutada, kui raamatuid kaua ei avata. Hoia varukoopiat: sellest saab kõigi raamatute lindistused tagasi, ka teises seadmes.",
      kept: "Brauser lubas lindistused alles hoida.", preparing: "Koostan faili…",
      save: (n, mb) => `Salvesta fail (${n}, ${mb} MB)`, none: "Lindistusi veel ei ole", load: "Lae failist",
      reading: "Loen faili…", bad: "See ei ole Lastenurga lindistuste fail või on see katki. Midagi ei muudetud.",
      found: (n, fresh, same, clash) => `Failis on lindistusi: ${n}. Uusi: ${fresh}, juba olemas: ${same}, erinevaid: ${clash}.`,
      broken: (n) => `Vigaseid jäi välja: ${n}.`, unplayable: (n) => `Neid, mida see seade ilmselt mängida ei oska: ${n}.`,
      clash: "Erinevad on lehekülgedel, millel on siin juba teine lindistus. Kumb jätta?",
      add: "Lisa lindistused", keep: "Jäta siinsed alles, lisa ainult uued", replace: "Asenda siinsed failist", cancel: "Loobu",
      nothing: "Kõik faili lindistused on siin juba olemas.", loaded: (n) => `Laetud lindistusi: ${n}.`,
      fullLoad: "Seadme salvestusruum on täis. Failist ei laetud midagi, siinsed lindistused on alles.", failLoad: "Laadimine ei õnnestunud. Siinsed lindistused on alles.",
    },
    en: {
      mic: "Record the book in your own voice (for grown-ups)", hint: "Grown-ups: hold the button for 3 seconds",
      title: "Read in your own voice", count: (n, all) => `Recorded ${n}/${all}`, lang: "Recording in English. Change to Estonian",
      backup: "Backup", close: "Done", prev: "Previous page", next: "Next page",
      page: (n) => `Page ${n}`, isDone: "recorded", isOld: "the text has changed", isEmpty: "not recorded",
      record: "Record", again: "Record again", stop: "Stop", listen: "Listen", quiet: "Stop", del: "Delete",
      ask: (n) => `Delete the recording of page ${n}?`, yes: "Yes, delete", no: "No",
      empty: (n) => `Page ${n}: press “Record” and read the text aloud.`,
      done: (n, len, day) => `Page ${n}: recorded ${day}, length ${len}.`,
      old: (n) => `Page ${n}: the text has changed since it was recorded. Listen, and record again if needed. The text then:`,
      starting: "Waiting for the microphone…", now: (n) => `Recording page ${n}. Read now!`, saving: "Saving…",
      saved: (n, len) => `Page ${n} is saved (${len}).`, deleted: (n) => `The recording of page ${n} is deleted.`,
      long: "Five minutes were up, so the recording ended.", faint: "There was hardly any sound. Listen to it, and speak closer to the microphone.",
      short: "The recording was too short and was not saved.",
      cut: "The recording was interrupted (the app went to the background or the microphone was taken away). It was not saved; the earlier one is still there. Please record the page again.",
      refused: "The microphone is not allowed. Allow it in the browser and try again. On an iPad: address bar menu → Website Settings → Microphone → Allow.",
      nomic: "No microphone was found. Connect one and try again.", busy: "The microphone did not start. Another app may be using it. Please try again.",
      unsupported: "This browser cannot record. Update it, or open the book in Safari or Chrome.",
      insecure: "The microphone only works on a secure web address (https). Open the book from the kids’ corner website, not from a file.",
      nostore: "The browser does not let recordings be saved here (a private window, for example). Open the book in a normal window.",
      full: "The device is out of storage space. This recording was not saved; earlier ones are still there. Free some space and try again.",
      failed: "Something went wrong and the recording was not saved. Earlier ones are still there. Please try again.", cantplay: "This device cannot play this recording. Please record the page again here.",
      back: "Back", bTitle: "Backup", bInfo: "Recordings are only on this device and are never sent anywhere. The browser may delete them if the books are not opened for a long time. Keep a backup: it brings back the recordings of all books, on another device too.",
      kept: "The browser agreed to keep the recordings.", preparing: "Preparing the file…",
      save: (n, mb) => `Save the file (${n}, ${mb} MB)`, none: "No recordings yet", load: "Load from a file",
      reading: "Reading the file…", bad: "This is not a kids’ corner recordings file, or it is damaged. Nothing was changed.",
      found: (n, fresh, same, clash) => `Recordings in the file: ${n}. New: ${fresh}, already here: ${same}, different: ${clash}.`,
      broken: (n) => `Damaged ones left out: ${n}.`, unplayable: (n) => `Ones this device probably cannot play: ${n}.`,
      clash: "The different ones are for pages that already have another recording here. Which should stay?",
      add: "Add the recordings", keep: "Keep the ones here, add only the new", replace: "Replace with the ones in the file", cancel: "Cancel",
      nothing: "Everything in the file is already here.", loaded: (n) => `Recordings loaded: ${n}.`,
      fullLoad: "The device is out of storage space. Nothing was loaded; the recordings here are unchanged.", failLoad: "Loading failed. The recordings here are unchanged.",
    },
  };

  // ---------- the books' own sounds are silent in the recording mode ----------
  // The 3D books, the stickers etc. make sounds with their own AudioContext, straight to its `destination`. Every context made from now
  // on gets a volume knob there (contexts are made at the first tap, long after this file has run).
  const NativeAC = globalThis.AudioContext;
  const knobs = [];
  let muted = false;
  if (NativeAC) {
    const Wrapped = function AudioContext(...args) {
      const ac = new NativeAC(...args);
      try {
        const knob = ac.createGain();
        knob.gain.value = muted ? 0 : 1;
        knob.connect(ac.destination);
        Object.defineProperty(ac, "destination", { value: knob, configurable: true });
        knobs.push(knob);
      } catch {}
      return ac;
    };
    Wrapped.prototype = NativeAC.prototype;
    globalThis.AudioContext = Wrapped;
  }
  function mute(on) {
    muted = on;
    for (const k of knobs) k.gain.value = on ? 0 : 1;
  }

  // ---------- storage ----------
  let opening = null;
  function db() {
    return (opening ??= new Promise((ok, fail) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "key" });
      req.onsuccess = () => {
        const d = req.result;
        d.onversionchange = () => { d.close(); opening = null; };
        d.onclose = () => { opening = null; };
        ok(d);
      };
      req.onerror = () => fail(req.error);
    }).catch((e) => { opening = null; throw e; }));
  }
  // One transaction: all of it happens or nothing does. `work(store)` may return a request whose result is wanted.
  async function tx(mode, work) {
    const d = await db();
    return new Promise((ok, fail) => {
      const t = d.transaction(STORE, mode);
      const req = work(t.objectStore(STORE));
      t.oncomplete = () => ok(req?.result);
      t.onabort = t.onerror = () => fail(t.error || req?.error || new Error("aborted"));
    });
  }
  const isFull = (e) => /quota/i.test(`${e?.name} ${e?.message}`);

  // ---------- sound formats ----------
  // mp4/AAC first: that is what Safari records and every device plays
  const pickType = () => ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"]
    .find((t) => MediaRecorder.isTypeSupported?.(t));
  const MIME = /^audio\/(mp4|webm|ogg|mpeg|wav|aac|x-m4a)(;[\w\s=".,-]{0,60})?$/i;
  const playable = (mime) => new Audio().canPlayType(mime) !== "";
  function looksLikeSound(b) {
    const at = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
    return at(4, "ftyp") || at(0, "OggS") || at(0, "RIFF") || at(0, "ID3") || (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) ||
      (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
  }
  const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

  // ---------- backup file ----------
  function toBase64(buf) {
    const b = new Uint8Array(buf);
    let s = "";
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  async function makeBackup() {
    const all = await tx("readonly", (s) => s.getAll());
    const parts = [`{"format":"${FORMAT}","version":1,"created":"${new Date().toISOString()}","recordings":[`];
    all.forEach(({ key, data, ...rest }, i) => parts.push(`${i ? "," : ""}\n${JSON.stringify({ ...rest, data: toBase64(data) })}`));
    parts.push("\n]}\n");
    const d = new Date(), two = (n) => String(n).padStart(2, "0");
    const name = `lastenurga-lindistused-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
    return { count: all.length, file: new File(parts, name, { type: "application/json" }) };
  }
  // Reads and checks a backup file. Only known fields of the right kind get through; throws when it is no backup at all.
  async function readBackup(file) {
    if (file.size > 400e6) throw new Error("too big");
    const json = JSON.parse(await file.text());
    if (json?.format !== FORMAT || json.version !== 1 || !Array.isArray(json.recordings)) throw new Error("not a backup");
    const good = new Map();
    let broken = 0;
    for (const r of json.recordings) {
      try {
        const ok = [r.book, r.page, r.mime].every((v) => typeof v === "string") && /^[\w-]{1,60}$/.test(r.book) && (r.lang === "et" || r.lang === "en") && /^[\w-]{1,60}$/.test(r.page) &&
          typeof r.text === "string" && r.text.length < 5000 && MIME.test(r.mime) && typeof r.data === "string" &&
          r.ms > 0 && r.ms < 36e5 && r.at > 0 && r.at < 1e14 && Number.isInteger(r.index) && r.index >= 0;
        const bytes = ok && Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0));
        if (!ok || bytes.length < 100 || !looksLikeSound(bytes)) throw new Error("bad record");
        const key = `${r.book}|${r.lang}|${r.page}`;
        good.set(key, { key, book: r.book, lang: r.lang, page: r.page, index: r.index, text: r.text, mime: r.mime, ms: r.ms, at: r.at, data: bytes.buffer });
      } catch { broken++; }
    }
    if (!good.size && broken) throw new Error("nothing usable");
    return { list: [...good.values()], broken };
  }
  const sameSound = (a, b) => {
    if (a.data.byteLength !== b.data.byteLength) return false;
    const x = new Uint8Array(a.data), y = new Uint8Array(b.data);
    return x.every((v, i) => v === y[i]);
  };
  async function compare(list) {
    const here = new Map((await tx("readonly", (s) => s.getAll())).map((r) => [r.key, r]));
    const out = { fresh: [], same: [], clash: [] };
    for (const r of list) out[!here.has(r.key) ? "fresh" : sameSound(r, here.get(r.key)) ? "same" : "clash"].push(r);
    return out;
  }

  // ---------- one book ----------
  function attach(book) {
    const t = (k, ...a) => { const v = T[book.lang][k]; return typeof v === "function" ? v(...a) : v; };
    const keyOf = (i, lang) => `${book.id}|${lang}|${book.pages[i].scene}`;
    const mine = new Map(); // this book's recordings by key; kept in memory so that ▶ can start inside the tap
    let storeOk = true;

    function put(r) {
      drop(r.key);
      mine.set(r.key, r);
    }
    function drop(key) {
      const r = mine.get(key);
      if (r?.url) URL.revokeObjectURL(r.url);
      mine.delete(key);
    }
    async function reload() {
      try {
        const list = await tx("readonly", (s) => s.getAll(IDBKeyRange.bound(`${book.id}|`, `${book.id}|\uffff`)));
        for (const k of [...mine.keys()]) drop(k);
        list.forEach(put);
        storeOk = true;
      } catch { storeOk = false; }
      book.refresh();
      render();
    }
    const get = (i, lang) => mine.get(keyOf(i, lang));
    const find = (i, lang) => {
      const r = get(i, lang);
      return r && { ms: r.ms, src: (r.url ??= URL.createObjectURL(new Blob([r.data], { type: r.mime }))) };
    };
    const any = (lang) => book.pages.some((_, i) => mine.has(keyOf(i, lang)));

    // ---------- recording ----------
    // state: idle, starting (waiting for the microphone), recording, saving, playing, ask (delete?), backup
    let open = false, state = "idle", note = "", take = null;

    function blocked() {
      if (globalThis.isSecureContext === false) return "insecure";
      if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) return "unsupported";
      return storeOk ? "" : "nostore";
    }
    const micError = (e) => ({ NotAllowedError: "refused", SecurityError: "refused", NotFoundError: "nomic", DevicesNotFoundError: "nomic", OverconstrainedError: "nomic",
      NotSupportedError: "unsupported" })[e?.name] || "busy";

    // The microphone goes off here and nowhere else
    function release(tk) {
      clearTimeout(tk.limit);
      cancelAnimationFrame(tk.frame);
      tk.stream?.getTracks().forEach((track) => { track.onended = track.onmute = null; track.stop(); });
      tk.stream = null;
      tk.ac?.close().catch(() => {});
      tk.ac = null;
    }

    async function start() {
      if (state !== "idle") return;
      const no = blocked();
      if (no) return say(no);
      const i = book.page, lang = book.lang;
      const tk = take = { i, lang, key: keyOf(i, lang), text: book.textOf(book.pages[i]), chunks: [], peak: 0, end: null, stream: null };
      set("starting", "");
      try { tk.ac = NativeAC ? new NativeAC() : null; } catch {} // only for the level meter; made inside the tap
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
        tk.stream = stream;
        if (take !== tk) return release(tk); // the page was turned or the mode closed while the browser was asking
        if (document.hidden) return cut(tk, "cut");
        const mimeType = pickType();
        const rec = (tk.rec = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 64000 }));
        rec.ondataavailable = (e) => e.data.size && tk.chunks.push(e.data);
        rec.onstop = () => finish(tk);
        rec.onerror = () => cut(tk, "failed");
        for (const track of stream.getTracks()) track.onended = track.onmute = () => cut(tk, "cut");
        rec.start();
        tk.t0 = performance.now();
        tk.limit = setTimeout(() => { tk.long = true; stop(); }, LONGEST);
        meter(tk);
        set("recording", "");
      } catch (e) {
        release(tk);
        if (take !== tk) return;
        take = null;
        set("idle", micError(e));
      }
    }

    // Ends the recording and saves it. (While still waiting for the microphone: gives up.)
    function stop() {
      const tk = take;
      if (!tk || tk.end) return;
      if (!tk.rec) { take = null; return set("idle", ""); }
      tk.end = "save";
      tk.ms = performance.now() - tk.t0;
      set("saving", "");
      tk.limit = clearTimeout(tk.limit) || setTimeout(() => { if (tk.end === "save") { tk.end = ""; cut(tk, "failed"); } }, 4000); // the browser never answered
      if (tk.rec.state !== "inactive") tk.rec.stop(); // -> finish()
      else finish(tk);
    }
    // Ends it without saving: half a page is worse than the earlier recording
    function cut(tk, why) {
      if (!tk || tk.end) return;
      tk.end = "cut";
      release(tk);
      try { if (tk.rec && tk.rec.state !== "inactive") tk.rec.stop(); } catch {}
      if (take === tk) take = null;
      set("idle", why);
    }
    async function finish(tk) {
      if (!tk.end) return cut(tk, "cut"); // the browser stopped it by itself
      release(tk);
      if (tk.end !== "save") return;
      tk.end = "done";
      let result = "failed", args = [];
      try {
        const mime = (tk.rec.mimeType || tk.chunks[0]?.type || "audio/mp4").toLowerCase();
        const data = await new Blob(tk.chunks, { type: mime }).arrayBuffer();
        if (tk.ms < SHORTEST || data.byteLength < 100) result = "short";
        else {
          const r = { key: tk.key, book: book.id, lang: tk.lang, page: book.pages[tk.i].scene, index: tk.i, text: tk.text, mime, ms: Math.round(tk.ms), at: Date.now(), data };
          await tx("readwrite", (s) => s.put(r));
          put(r);
          result = "saved";
          args = [tk.i + 1, clock(tk.ms)];
          navigator.storage?.persist?.().catch(() => {});
        }
      } catch (e) { if (isFull(e)) result = "full"; }
      const also = result !== "saved" ? "" : tk.long ? "long" : tk.metered && tk.peak < 0.012 ? "faint" : "";
      if (take === tk) { take = null; set("idle", result, args, also); }
      book.refresh();
    }

    function meter(tk) {
      let node = null, data = null;
      if (tk.ac) {
        try {
          tk.ac.resume?.();
          node = tk.ac.createAnalyser();
          node.fftSize = 1024;
          data = new Uint8Array(node.fftSize);
          tk.ac.createMediaStreamSource(tk.stream).connect(node);
        } catch { node = null; }
      }
      const tick = () => {
        if (take !== tk || tk.end) return;
        tk.frame = requestAnimationFrame(tick);
        ui.time.textContent = clock(performance.now() - tk.t0);
        if (!node || tk.ac.state !== "running") return;
        tk.metered = true;
        node.getByteTimeDomainData(data);
        const level = data.reduce((m, v) => Math.max(m, Math.abs(v - 128)), 0) / 128;
        tk.peak = Math.max(tk.peak, level);
        ui.meter.style.setProperty("--level", Math.min(1, level * 1.6).toFixed(2));
      };
      tick();
    }

    // ---------- listening and deleting ----------
    function listen() {
      const r = find(book.page, book.lang);
      if (!r || state !== "idle") return;
      const v = book.voice;
      set("playing", "");
      const over = (why) => { if (state === "playing") { v.onended = v.onerror = null; set("idle", why); } };
      v.onended = () => over("");
      v.onerror = () => over("cantplay");
      v.src = r.src;
      v.play().catch((e) => e.name !== "AbortError" && over("cantplay"));
    }
    function hush() {
      book.voice.onended = book.voice.onerror = null;
      book.voice.pause();
      if (state === "playing") set("idle", "");
    }
    async function remove() {
      const i = book.page, key = keyOf(i, book.lang);
      try {
        await tx("readwrite", (s) => s.delete(key));
        drop(key);
        set("idle", "deleted", [i + 1]);
      } catch { set("idle", "failed"); }
      book.refresh();
    }

    // ---------- the panel ----------
    const el = (tag, cls, props = {}) => Object.assign(document.createElement(tag), { className: cls }, props);
    const button = (cls, onclick) => el("button", cls, { type: "button", onclick });
    const ui = {};
    const panel = el("section", "rec-panel", { hidden: true });
    const label = (b, icon, text) => { b.innerHTML = icon ? `<i class="rec-${icon}" aria-hidden="true"></i>` : ""; b.append(el("span", "", { textContent: text })); };

    function build() {
      const head = el("header", "rec-head");
      ui.title = el("h2", "");
      ui.count = el("span", "rec-count");
      ui.lang = button("rec-btn rec-lang", () => book.toggleLang());
      ui.backup = button("rec-btn", showBackup);
      ui.close = button("rec-btn rec-main", close);
      const name = el("div", "rec-name");
      name.append(ui.title, ui.count);
      head.append(name, ui.lang, ui.backup, ui.close);

      ui.work = el("div", "rec-work");
      ui.chips = el("div", "rec-chips");
      ui.chip = book.pages.map((_, i) => button("rec-chip", () => book.go(i)));
      ui.chips.append(...ui.chip);
      ui.text = el("p", "rec-text");
      const row = el("div", "rec-row");
      ui.prev = button("rec-btn rec-round", () => book.go(book.page - 1));
      ui.next = button("rec-btn rec-round", () => book.go(book.page + 1));
      ui.prev.textContent = "◀\ufe0e";
      ui.next.textContent = "▶\ufe0e";
      ui.record = button("rec-btn rec-red", () => (state === "recording" ? stop() : start()));
      ui.listen = button("rec-btn", () => (state === "playing" ? hush() : listen()));
      ui.del = button("rec-btn", () => set("ask", ""));
      row.append(ui.prev, ui.record, ui.listen, ui.del, ui.next);
      ui.live = el("div", "rec-live");
      ui.meter = el("div", "rec-meter");
      ui.time = el("span", "rec-time");
      ui.live.append(ui.meter, ui.time);
      ui.say = el("p", "rec-say");
      ui.say.setAttribute("role", "status");
      ui.sure = el("div", "rec-row");
      ui.yes = button("rec-btn rec-red", remove);
      ui.no = button("rec-btn", () => set("idle", ""));
      ui.sure.append(ui.no, ui.yes);
      ui.work.append(ui.chips, ui.text, row, ui.live, ui.say, ui.sure);
      ui.row = row;

      ui.safe = el("div", "rec-safe");
      panel.append(head, ui.work, ui.safe);
      document.body.append(panel);
      // the picture takes the room the panel leaves (record.css), so the words of the page are never covered
      new ResizeObserver(() => {
        if (!open) return;
        const r = panel.getBoundingClientRect();
        document.body.style.setProperty("--rec-w", `${Math.ceil(r.width)}px`);
        document.body.style.setProperty("--rec-h", `${Math.ceil(r.height)}px`);
      }).observe(panel);
    }

    let noteArgs = [], noteAlso = "";
    function set(to, message, args = [], also = "") {
      state = to;
      note = message; noteArgs = args; noteAlso = also;
      render();
    }
    const say = (message) => set("idle", message);

    function render() {
      if (!open) return;
      const i = book.page, n = i + 1, lang = book.lang, r = get(i, lang);
      const old = r && r.text !== book.textOf(book.pages[i]);
      const idle = state === "idle", live = state === "recording";
      panel.setAttribute("aria-label", t("title"));
      ui.title.textContent = t("title");
      ui.count.textContent = t("count", book.pages.filter((_, k) => get(k, lang)).length, book.pages.length);
      ui.lang.textContent = lang.toUpperCase();
      ui.lang.setAttribute("aria-label", t("lang"));
      label(ui.backup, "", t("backup"));
      label(ui.close, "", t("close"));
      ui.backup.disabled = ui.lang.disabled = !(idle || state === "playing");
      ui.work.hidden = state === "backup";
      ui.safe.hidden = state !== "backup";
      if (state === "backup") return;

      ui.chip.forEach((c, k) => {
        const q = get(k, lang), stale = q && q.text !== book.textOf(book.pages[k]);
        c.className = `rec-chip${q ? (stale ? " old" : " done") : ""}${k === i ? " on" : ""}`;
        c.innerHTML = `${k + 1}<small>${q ? (stale ? "!" : "✓") : "·"}</small>`;
        c.setAttribute("aria-label", `${t("page", k + 1)}, ${t(q ? (stale ? "isOld" : "isDone") : "isEmpty")}`);
        if (k === i) c.setAttribute("aria-current", "page"); else c.removeAttribute("aria-current");
      });
      if (shownChip !== i) {
        shownChip = i;
        ui.chips.scrollTo({ left: ui.chip[i].offsetLeft - ui.chips.clientWidth / 2 + 24, behavior: "smooth" });
      }
      ui.text.textContent = book.textOf(book.pages[i]);
      ui.prev.disabled = i === 0;
      ui.next.disabled = n === book.pages.length;
      ui.prev.setAttribute("aria-label", t("prev"));
      ui.next.setAttribute("aria-label", t("next"));
      label(ui.record, live ? "square" : "dot", t(live ? "stop" : r ? "again" : "record"));
      ui.record.classList.toggle("live", live);
      ui.record.disabled = !(idle || live) || !!blocked();
      label(ui.listen, state === "playing" ? "square" : "tri", t(state === "playing" ? "quiet" : "listen"));
      ui.listen.disabled = !(r && (idle || state === "playing"));
      label(ui.del, "", t("del"));
      ui.del.disabled = !(r && idle);
      ui.row.hidden = state === "ask";
      ui.sure.hidden = state !== "ask";
      label(ui.yes, "", t("yes"));
      label(ui.no, "", t("no"));
      ui.live.hidden = !live;

      let words;
      if (state === "ask") words = t("ask", n);
      else if (state === "starting" || state === "saving") words = t(state);
      else if (live) words = t("now", n);
      else if (note) words = [t(note, ...noteArgs), noteAlso && t(noteAlso)].filter(Boolean).join(" ");
      else if (blocked()) words = t(blocked());
      else if (old) words = `${t("old", n)} „${r.text}”`;
      else if (r) words = t("done", n, clock(r.ms), new Date(r.at).toLocaleDateString(lang === "en" ? "en-GB" : "et-EE"));
      else words = t("empty", n);
      if (ui.say.textContent !== words) ui.say.textContent = words;
      ui.say.classList.toggle("bad", !!((note && !["saved", "deleted"].includes(note)) || noteAlso || (idle && !note && (blocked() || old))));
    }
    let shownChip = -1;

    // ---------- backup view ----------
    async function showBackup() {
      hush();
      set("backup", "");
      const box = ui.safe;
      const message = el("p", "rec-say");
      message.setAttribute("role", "status");
      const save = button("rec-btn rec-main"), load = button("rec-btn"), back = button("rec-btn", () => set("idle", ""));
      const pick = el("input", "", { type: "file", accept: ".json,application/json", hidden: true });
      const row = el("div", "rec-row"), choice = el("div", "rec-row");
      label(back, "", t("back"));
      label(load, "", t("load"));
      row.append(back, save, load);
      const kept = await navigator.storage?.persisted?.().catch(() => false);
      box.replaceChildren(el("h3", "", { textContent: t("bTitle") }), el("p", "", { textContent: `${t("bInfo")}${kept ? ` ${t("kept")}` : ""}` }), row, message, choice, pick);

      // the file is made beforehand: sharing and saving must start inside the tap
      const prepare = async () => {
        save.disabled = true;
        label(save, "", t("preparing"));
        try {
          const { count, file } = await makeBackup();
          label(save, "", count ? t("save", count, Math.max(0.1, file.size / 1e6).toFixed(1).replace(".", book.lang === "et" ? "," : ".")) : t("none"));
          save.disabled = !count;
          save.onclick = () => saveFile(file);
        } catch { label(save, "", t("none")); message.textContent = t("nostore"); }
      };
      load.onclick = () => pick.click();
      pick.onchange = async () => {
        const file = pick.files[0];
        pick.value = "";
        if (!file) return;
        choice.replaceChildren();
        message.textContent = t("reading");
        load.disabled = true;
        let found = null, sorted = null;
        try { found = await readBackup(file); } catch { message.textContent = t("bad"); }
        try { if (found) sorted = await compare(found.list); } catch { message.textContent = t("nostore"); }
        load.disabled = false;
        if (!sorted) return;
        const { fresh, same, clash } = sorted, off = [...fresh, ...clash].filter((r) => !playable(r.mime)).length;
        message.textContent = [t("found", found.list.length, fresh.length, same.length, clash.length), found.broken && t("broken", found.broken), off && t("unplayable", off),
          clash.length ? t("clash") : !fresh.length && t("nothing")].filter(Boolean).join(" ");
        const run = (text, cls, list, replace) => {
          const b = button(`rec-btn ${cls}`, async () => {
            choice.replaceChildren();
            let done = 0;
            try {
              await tx("readwrite", (s) => {
                for (const r of list) {
                  const req = replace ? s.put(r) : s.add(r);
                  req.onsuccess = () => done++;
                  // recorded meanwhile in another window: that one stays
                  if (!replace) req.onerror = (e) => { if (req.error?.name === "ConstraintError") { e.preventDefault(); e.stopPropagation(); } };
                }
              });
              message.textContent = t("loaded", done);
              navigator.storage?.persist?.().catch(() => {});
            } catch (e) { message.textContent = t(isFull(e) ? "fullLoad" : "failLoad"); }
            await reload();
            prepare();
          });
          label(b, "", text);
          choice.append(b);
        };
        if (!fresh.length && !clash.length) return;
        const no = button("rec-btn", () => { choice.replaceChildren(); message.textContent = ""; });
        label(no, "", t("cancel"));
        choice.append(no);
        if (!clash.length) run(t("add"), "rec-main", fresh, false);
        else {
          run(t("keep"), "rec-main", fresh, false);
          run(t("replace"), "", [...fresh, ...clash], true);
        }
      };
      prepare();
    }
    async function saveFile(file) {
      const touch = matchMedia("(pointer: coarse)").matches;
      if (touch && navigator.canShare?.({ files: [file] })) { // iPad: the share sheet has "Save to Files", AirDrop, mail
        try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === "AbortError") return; }
      }
      const a = el("a", "", { href: URL.createObjectURL(file), download: file.name });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }

    // ---------- in and out ----------
    function enter() {
      if (open) return;
      open = true;
      book.quiet();
      mute(true);
      shownChip = -1;
      document.body.classList.add("rec");
      panel.hidden = false;
      set("idle", "");
      reload(); // another window may have recorded meanwhile
      ui.close.focus({ preventScroll: true });
    }
    function close() {
      if (!open) return;
      stop();
      hush();
      open = false;
      state = "idle";
      note = "";
      mute(false);
      panel.hidden = true;
      document.body.classList.remove("rec");
      book.refresh();
    }

    // The way in: a small 🎤 that must be held down, so a child does not get here by tapping
    const gate = button("rec-gate");
    gate.innerHTML = `<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="22" pathLength="100"/></svg><span aria-hidden="true">🎤</span>`;
    gate.style.setProperty("--hold", `${HOLD}ms`);
    const hint = el("div", "rec-hint", { hidden: true });
    hint.setAttribute("role", "status");
    let holding = null, hintOff = null;
    const press = () => {
      if (holding) return;
      gate.classList.add("holding");
      holding = setTimeout(() => { let_go(false); enter(); }, HOLD);
    };
    const let_go = (tell = true) => {
      if (!holding) return;
      clearTimeout(holding);
      holding = null;
      gate.classList.remove("holding");
      if (!tell) return void (hint.hidden = true);
      hint.textContent = t("hint");
      hint.hidden = false;
      clearTimeout(hintOff);
      hintOff = setTimeout(() => { hint.hidden = true; }, 3500);
    };
    gate.addEventListener("pointerdown", press);
    for (const e of ["pointerup", "pointercancel", "pointerleave", "blur"]) gate.addEventListener(e, () => let_go());
    gate.addEventListener("contextmenu", (e) => e.preventDefault());
    gate.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } });
    gate.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") let_go(); });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) return;
      let_go(false);
      if (!open) return;
      if (state === "recording") cut(take, "cut");
      else if (state === "playing") hush();
    });
    addEventListener("pagehide", () => { if (take) cut(take, "cut"); });

    build();
    document.body.append(gate, hint);
    const refreshGate = () => gate.setAttribute("aria-label", `${t("mic")}. ${t("hint")}`);
    refreshGate();
    reload();

    return {
      find, any,
      get open() { return open; },
      get recording() { return state === "recording" || state === "starting"; },
      // the page is about to turn: a recording ends and is saved to the page it was started on
      turning() {
        if (!open) return;
        if (take) stop();
        else if (state === "backup") return;
        else { hush(); set("idle", ""); }
      },
      changed() { refreshGate(); render(); }, // another page or language is showing
    };
  }

  globalThis.RECORDER = { attach };
})();
