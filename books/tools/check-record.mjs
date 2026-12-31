// Tests the parent's recordings (web/record.js) in Chromium with a fake microphone, over http://localhost, on the pages in web/
// and on a bundled book in the site layout. Run `npm run bundle` first.   node tools/check-record.mjs [folder for pictures]
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
const out = path.resolve(process.argv[2] || path.join(root, "books/out/record"));
await mkdir(out, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const site = p.match(/^\/site-test\/books\/([\w-]+)\/$/); // what scripts/build-site.sh makes of dist/<name>.html
  if (site) p = `/books/dist/${site[1]}.html`;
  else p = p.replace(/^\/site-test\//, "/site/");
  try {
    const file = path.join(root, p); // p is decoded, so it may hold ../
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, "localhost", ok));
const base = `http://localhost:${server.address().port}`;

let failed = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${name}${extra !== "" ? `  [${extra}]` : ""}`); if (!ok) failed++; };
const gpu = (process.env.CHROMIUM_GPU_ARGS || "").split(" ").filter(Boolean);
const mic = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];
const errors = [];

// what the page plays and which microphones are open is written down here
const SPY = () => {
  globalThis.__played = [];
  globalThis.__tracks = [];
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const r = { at: performance.now(), page: document.querySelectorAll("#dots span.on").length && [...document.querySelectorAll("#dots span")].findIndex((d) => d.classList.contains("on")), kind: this.src.split(":")[0] };
    __played.push(r);
    this.addEventListener("ended", () => { r.ended = true; }, { once: true });
    return play.call(this);
  };
  if (navigator.mediaDevices) {
    const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => { const s = await gum(c); __tracks.push(...s.getTracks()); return s; };
  }
  globalThis.__said = [];
  if (globalThis.speechSynthesis) speechSynthesis.speak = (u) => { if (u.text) { __said.push(u.text); setTimeout(() => u.onend?.(), 400); } };
};
// index.html as a book without the two narrators (STORY.voices): no sound files, or only plain audio/pNN.mp3
const voiceless = (ctx) => ctx.route(/\/web\/story\.js$/, async (route) => route.fulfill({ contentType: "text/javascript", body: (await readFile(path.join(root, "books/web/story.js"), "utf8")).replace(/, voices: \{[^}]*\}/, "") }));
async function open(ctx, url) {
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${url}: ${e.message}`));
  await page.addInitScript(SPY);
  await page.goto(base + url);
  await page.waitForSelector(".rec-gate");
  return page;
}
async function enter(page) {
  const b = await page.locator(".rec-gate").boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(3200);
  await page.mouse.up();
  await page.waitForSelector(".rec-panel:not([hidden])");
}
const say = (page) => page.locator(".rec-work .rec-say").textContent();
const B = { rec: ".rec-row .rec-red >> nth=0", listen: ".rec-work .rec-row >> nth=0 >> .rec-btn >> nth=2", del: ".rec-work .rec-row >> nth=0 >> .rec-btn >> nth=3", next: ".rec-round >> nth=1" };
const recorded = (page) => page.waitForFunction(() => /salvestatud \(|is saved/.test(document.querySelector(".rec-work .rec-say").textContent), null, { timeout: 8000 });
async function record(page, ms = 1500) {
  await page.click(B.rec);
  await page.waitForSelector(".rec-red.live");
  await page.waitForTimeout(ms);
  await page.click(B.rec);
  await recorded(page);
}
const micsOpen = (page) => page.evaluate(() => __tracks.filter((t) => t.readyState === "live").length);
const rows = (page) => page.evaluate(() => new Promise((ok) => {
  const q = indexedDB.open("lastenurk.narration", 1);
  q.onsuccess = () => { const g = q.result.transaction("recordings").objectStore("recordings").getAll(); g.onsuccess = () => { q.result.close(); ok(g.result.map((r) => ({ key: r.key, ms: r.ms, at: r.at, mime: r.mime, size: r.data.byteLength }))); }; };
}));
const cls = (page) => page.evaluate(() => document.body.className);

const browser = await chromium.launch({ args: [...gpu, ...mic] });
const V = { viewport: { width: 1180, height: 820 } };

// ---------- classic index.html ----------
let ctx = await browser.newContext(V);
await voiceless(ctx);
let page = await open(ctx, "/books/web/index.html?lang=et");
check("no recordings: read buttons hidden in Estonian", (await cls(page)).includes("no-voice") && !(await page.isVisible("#auto")));
await page.click(".rec-gate");
check("a short tap only shows the hint", (await page.isVisible(".rec-hint")) && !(await cls(page)).split(" ").includes("rec"), await page.textContent(".rec-hint"));
await enter(page);
check("holding opens the recording mode", await page.isVisible(".rec-panel"));
await record(page);
check("page 1 saved", true, await say(page));
check("microphone released after stop", (await micsOpen(page)) === 0);
await page.click(B.listen);
await page.waitForFunction(() => __played.at(-1)?.ended, null, { timeout: 6000 });
check("listening plays to the end", true);
await page.click(B.next);
await record(page);
// page 3: turned while recording
await page.click(B.next);
await page.click(B.rec);
await page.waitForSelector(".rec-red.live");
await page.keyboard.press("ArrowRight");
await page.mouse.move(700, 200); await page.mouse.down(); await page.mouse.move(400, 200); await page.mouse.up();
check("swipe and arrow key do not cut a recording", await page.isVisible(".rec-red.live"));
await page.waitForTimeout(1200);
await page.click(B.next);
await recorded(page);
check("next while recording saves the page it was started on", (await say(page)).includes("Lehekülg 3 ") && (await page.textContent(".rec-chip.on")).startsWith("4") && (await micsOpen(page)) === 0, await say(page));
// page 4 stays empty, 5 recorded
await page.click(B.next);
await record(page);
await page.screenshot({ path: path.join(out, "index-rec.png") });
let r = await rows(page);
check("four rows in the store", r.length === 4, r.map((x) => `${x.key} ${x.mime} ${x.size}`).join("; "));
// too short, background, redo
await page.click(B.rec); await page.waitForSelector(".rec-red.live"); await page.click(B.rec);
await page.waitForFunction(() => /liiga lühikeseks/.test(document.querySelector(".rec-work .rec-say").textContent));
check("too short: not saved, old kept", JSON.stringify(await rows(page)) === JSON.stringify(r));
await page.click(B.rec); await page.waitForSelector(".rec-red.live"); await page.waitForTimeout(900);
await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; });
check("background: told, mic off, old kept", /katkes/.test(await say(page)) && (await micsOpen(page)) === 0 && JSON.stringify(await rows(page)) === JSON.stringify(r));
await record(page, 2200);
let r2 = await rows(page);
check("redo replaces the recording", r2.length === 4 && r2.filter((x) => !r.some((y) => y.at === x.at)).length === 1);
// storage full
await page.evaluate(() => { const p = IDBObjectStore.prototype; p.__put = p.put; p.put = () => { throw new DOMException("full", "QuotaExceededError"); }; });
await page.click(B.rec); await page.waitForSelector(".rec-red.live"); await page.waitForTimeout(900); await page.click(B.rec);
await page.waitForFunction(() => /ruum on täis/.test(document.querySelector(".rec-work .rec-say").textContent));
await page.evaluate(() => { IDBObjectStore.prototype.put = IDBObjectStore.prototype.__put; });
check("storage full: told, old kept", JSON.stringify(await rows(page)) === JSON.stringify(r2));
// close while recording
await page.click(B.next);
await page.click(B.rec); await page.waitForSelector(".rec-red.live"); await page.waitForTimeout(1000);
await page.click(".rec-head .rec-main");
await page.waitForTimeout(600);
check("closing while recording: saved, mic off", (await rows(page)).length === 5 && (await micsOpen(page)) === 0);
check("reading view has no way to delete or record", !(await page.isVisible(".rec-panel")) && (await page.isVisible("#auto")));
// delete page 6 again
await enter(page);
await page.click(B.del);
await page.click("text=Ei");
check("delete asks first; No keeps", (await rows(page)).length === 5);
await page.click(B.del);
await page.click("text=Jah, kustuta");
await page.waitForFunction(() => /kustutatud/.test(document.querySelector(".rec-work .rec-say").textContent));
check("delete", (await rows(page)).length === 4);
await page.click(".rec-head .rec-main");

// reload, ▶ through 1 2 3 (4 missing) 5 6...
await page.reload();
await page.waitForFunction(() => !document.body.classList.contains("no-voice"));
check("recordings survive a reload", (await page.isVisible("#read")) && (await page.isVisible("#auto")));
await page.click("#auto");
const start = Date.now(), turns = [];
let at = 0;
while (Date.now() - start < 60000 && at < 5) {
  const now = await page.evaluate(() => [...document.querySelectorAll("#dots span")].findIndex((d) => d.classList.contains("on")));
  if (now !== at) { turns.push([now + 1, Date.now() - start]); at = now; }
  await page.waitForTimeout(100);
}
const silent = turns[3][1] - turns[2][1], text4 = await page.evaluate(() => STORY.PAGES[3].text.length);
const heard = await page.evaluate(() => __played.filter((p) => p.kind === "blob").map((p) => `${p.page + 1}${p.ended ? "" : "?"}`).join(" "));
check("▶ plays 1 2 3 5 to the end and passes 4", heard.startsWith("1 2 3 5"), `heard ${heard}; page turns at ${turns.map(([p, ms]) => `${p}:${(ms / 1000).toFixed(1)}s`).join(" ")}`);
check("silent page 4 stays as long as it takes to read", silent > 3000 + text4 * 60 && silent < 3000 + text4 * 110, `${(silent / 1000).toFixed(1)} s for ${text4} letters`);
await page.click("#auto");
await page.waitForTimeout(3000);
check("⏸ stops", (await page.evaluate(() => __played.at(-1).at < performance.now() - 2000)) && !(await cls(page)).includes("rec"));
check("🔊 dimmed on a silent page", await page.evaluate(() => { __book.go(3); return document.getElementById("read").disabled; }));

// language separation
await page.evaluate(() => __book.go(0));
await page.click("#lang");
await page.click("#read");
await page.waitForTimeout(300);
check("English does not use the Estonian recording", (await page.evaluate(() => __said.length)) === 1);
await enter(page);
check("English: nothing recorded", (await page.textContent(".rec-count")).startsWith("Recorded 0/"));
await record(page);
await page.click(".rec-head .rec-main");
await page.click("#read");
await page.waitForTimeout(400);
check("English recording wins over the device voice", (await page.evaluate(() => __said.length === 1 && __played.at(-1).kind === "blob")));
await page.click("#lang");
check("5 rows: 4 et + 1 en", (await rows(page)).filter((x) => x.key.includes("|en|")).length === 1);

// changed text
await page.evaluate(() => { STORY.PAGES[0].text = "Printsess Frida uus päev"; });
await enter(page);
check("changed text is shown", (await page.isVisible(".rec-chip.old")) && /muutunud.*Printsess Frida päev/.test(await say(page)), await say(page));
await page.screenshot({ path: path.join(out, "index-changed.png") });

// backup out
await page.click(".rec-head .rec-btn >> nth=1");
await page.waitForSelector("text=/Salvesta fail/");
await page.screenshot({ path: path.join(out, "index-backup.png") });
const [dl] = await Promise.all([page.waitForEvent("download"), page.click("text=/Salvesta fail/")]);
const file = path.join(out, "backup.json");
await dl.saveAs(file);
const json = JSON.parse(await readFile(file, "utf8"));
check("backup file", json.recordings.length === 5 && /^lastenurga-lindistused-.*\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
const full = await rows(page);
const message = () => page.locator(".rec-safe .rec-say").textContent();
const give = async (f) => { await page.setInputFiles(".rec-safe input", f); await page.waitForFunction(() => { const s = document.querySelector(".rec-safe .rec-say").textContent; return s && !/Loen|Reading/.test(s); }); };
await give(file);
check("same file: nothing to do", /juba olemas\.$/.test(await message()), await message());
const bad = path.join(out, "bad.json");
for (const [name, text] of [["not JSON", "hello"], ["other JSON", "{\"a\":1}"], ["damaged sound", JSON.stringify({ ...json, recordings: json.recordings.map((x) => ({ ...x, data: "AAAA" })) })], ["wrong version", JSON.stringify({ ...json, version: 9 })]]) {
  await writeFile(bad, text);
  await give(bad);
  check(`bad file refused (${name})`, /Midagi ei muudetud/.test(await message()));
}
check("bad files changed nothing", JSON.stringify(await rows(page)) === JSON.stringify(full));
// conflict: same page, other sound
const mixed = structuredClone(json);
mixed.recordings[0].data = json.recordings[1].data; mixed.recordings[0].at = 1700000000000;
mixed.recordings[1].lang = "xx";
mixed.recordings.push({ ...json.recordings[2], book: "teine-raamat", evil: "<img>" });
await writeFile(bad, JSON.stringify(mixed));
await give(bad);
check("conflicts are asked about", /erinevaid: 1/.test(await message()) && /Vigaseid jäi välja: 1/.test(await message()), await message());
await page.screenshot({ path: path.join(out, "index-conflict.png") });
await page.click("text=Jäta siinsed alles");
await page.waitForFunction(() => /Laetud/.test(document.querySelector(".rec-safe .rec-say").textContent));
r = await rows(page);
check("keep: only the new one is added", r.length === 6 && full.every((x) => r.some((y) => y.key === x.key && y.at === x.at)));
await give(bad);
await page.click("text=Asenda siinsed");
await page.waitForFunction(() => /Laetud/.test(document.querySelector(".rec-safe .rec-say").textContent));
check("replace: only when chosen", (await rows(page)).some((x) => x.at === 1700000000000));
await ctx.close();

// ---------- another device: load the backup, play it ----------
ctx = await browser.newContext(V);
page = await open(ctx, "/site-test/books/printsess-frida/?lang=et");
check("site layout: 🏠 and 🎤", (await page.isVisible("#home")) && (await page.isVisible(".rec-gate")));
await enter(page);
await page.click(".rec-head .rec-btn >> nth=1");
await page.waitForSelector("text=Lindistusi veel ei ole");
await page.setInputFiles(".rec-safe input", file);
await page.click("text=Lisa lindistused");
await page.waitForFunction(() => /Laetud lindistusi: 5/.test(document.querySelector(".rec-safe .rec-say").textContent));
await page.click(".rec-head .rec-main");
await page.click("#read");
await page.waitForFunction(() => __played.at(-1)?.kind === "blob" && __played.at(-1).ended, null, { timeout: 8000 });
check("backup loaded on another device plays in the bundled 3D book", true);
check("bundle asked for no extra files", (await page.evaluate(() => performance.getEntriesByType("resource").filter((e) => /record\.|audio\//.test(e.name)).length)) === 0);
await ctx.close();

// ---------- a book that has sound files of its own ----------
ctx = await browser.newContext(V);
const wav = Buffer.from(json.recordings[0].data, "base64");
await voiceless(ctx);
await ctx.route(/\/audio\/p\d\d\.mp3$/, (route) => (/p0[013]/.test(route.request().url()) ? route.fulfill({ body: wav, contentType: "audio/webm" }) : route.fulfill({ status: 404 })));
page = await open(ctx, "/books/web/index.html?lang=et");
await page.waitForFunction(() => !document.body.classList.contains("no-voice"));
await page.click("#read");
await page.waitForTimeout(600);
check("shipped file plays when there is no recording", (await page.evaluate(() => __played.at(-1).kind)) === "http");
await enter(page);
await record(page);
// the microphone is granted only after the mode was closed
await page.evaluate(() => { const g = navigator.mediaDevices.getUserMedia; navigator.mediaDevices.getUserMedia = async (c) => { await new Promise((ok) => setTimeout(ok, 800)); return g(c); }; });
await page.click(B.rec);
await page.click(".rec-head .rec-main");
await page.waitForTimeout(1300);
check("microphone granted too late is let go at once", (await micsOpen(page)) === 0 && (await rows(page)).length === 1);
await page.evaluate(() => { __played.length = 0; });
await page.click("#auto");
await page.waitForFunction(() => __played.some((p) => p.page === 2), null, { timeout: 15000 });
check("own recording first, then shipped files", /^0blob 1http 2http/.test(await page.evaluate(() => __played.map((p) => p.page + p.kind).join(" "))));
await ctx.close();

// ---------- a 3D book: sounds, pictures at many sizes ----------
ctx = await browser.newContext({ ...V, hasTouch: true });
page = await open(ctx, "/books/web/egg.html?lang=et");
await page.waitForTimeout(2500);
const loud = () => page.evaluate(() => new Promise((ok) => {
  // listen where the book's sounds go: the knob in front of the loudspeaker
  const ac = (globalThis.__ac ??= new AudioContext()), a = (globalThis.__an ??= ac.createAnalyser());
  ac.destination.connect(a);
  const o = ac.createOscillator(); o.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.4);
  setTimeout(() => { const d = new Uint8Array(a.fftSize); a.getByteTimeDomainData(d); ok(Math.max(...d) - 128); }, 250);
}));
check("book sounds are heard when reading", (await loud()) > 50);
await enter(page);
check("book sounds are silent in the recording mode", (await loud()) <= 1);
await page.click(B.next);
await record(page);
await page.click(".rec-head .rec-main");
check("and are back afterwards", (await loud()) > 50);
await enter(page);
for (const [name, width, height] of [["ipad-land", 1180, 820], ["ipad-safari", 1180, 735], ["ipad-port", 820, 1180], ["mini-port", 744, 1133], ["phone-port", 390, 844], ["phone-land", 844, 390], ["phone-small", 667, 375], ["hd", 1600, 900]]) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(700);
  const g = await page.evaluate(() => {
    const box = (s) => document.querySelector(s).getBoundingClientRect(), p = box(".rec-panel"), x = box("#text"), s = box("#stage");
    const small = [...document.querySelectorAll(".rec-panel button")].filter((b) => b.offsetParent && (b.offsetWidth < 44 || b.offsetHeight < 44)).length;
    const covers = !(x.right <= p.left + 1 || x.bottom <= p.top + 1);
    return { covers, small, off: p.bottom > innerHeight + 1 || p.right > innerWidth + 1, scroll: document.querySelector(".rec-panel").scrollHeight - Math.round(p.height), stage: `${Math.round(s.width)}x${Math.round(s.height)}`, panel: `${Math.round(p.width)}x${Math.round(p.height)}` };
  });
  check(`${name}: text free, buttons 44+, on screen`, !g.covers && !g.small && !g.off && g.scroll <= 1, JSON.stringify(g));
  await page.screenshot({ path: path.join(out, `egg-${name}.png`) });
}
await page.click(".rec-head .rec-main");
for (const [name, width, height] of [["ipad-land", 1180, 820], ["ipad-safari", 1180, 735], ["ipad-port", 820, 1180], ["phone-port", 390, 844], ["phone-land", 844, 390]]) {
  await page.setViewportSize({ width, height });
  await page.tap(".rec-gate");
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, `read-${name}.png`) });
}
await page.setViewportSize(V.viewport);
await page.click("#caps");
await enter(page);
await page.click(B.rec); await page.waitForSelector(".rec-red.live"); await page.waitForTimeout(700);
await page.screenshot({ path: path.join(out, "egg-caps-live.png") });
await ctx.close();

// ---------- video mode ----------
page = await browser.newPage();
await page.goto(`${base}/books/web/index.html?video&durs=1,1`);
await page.waitForTimeout(500);
check("video mode has nothing of this", await page.evaluate(() => !document.querySelector(".rec-gate") && !globalThis.RECORDER));
await page.close();

// ---------- microphone trouble ----------
for (const [name, words, init] of [
  ["no microphone", /Mikrofoni ei leitud/, () => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("", "NotFoundError"); }; }],
  ["microphone busy", /ei käivitunud/, () => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("", "NotReadableError"); }; }],
  ["old browser", /ei oska lindistada/, () => { delete globalThis.MediaRecorder; }],
  ["not https", /https/, () => { Object.defineProperty(globalThis, "isSecureContext", { value: false }); }],
  ["no storage", /ei luba siin/, () => { IDBFactory.prototype.open = () => { throw new DOMException("", "SecurityError"); }; }],
]) {
  ctx = await browser.newContext(V);
  await ctx.addInitScript(init);
  page = await open(ctx, "/books/web/index.html?lang=et");
  await enter(page);
  if (await page.isEnabled(B.rec)) await page.click(B.rec);
  await page.waitForTimeout(200);
  check(name, words.test(await say(page)), await say(page));
  await ctx.close();
}
await browser.close();

// refused for real: a browser without the fake "yes"
const strict = await chromium.launch({ channel: "chromium", args: ["--use-fake-device-for-media-stream", "--deny-permission-prompts"] }); // the headless shell knows no permissions
ctx = await strict.newContext(V);
page = await open(ctx, "/books/web/index.html?lang=en");
await enter(page);
await page.click(B.rec);
await page.waitForTimeout(800);
check("permission refused", /not allowed/.test(await say(page)), await say(page));
await strict.close();

check("no page errors", !errors.length, errors.join(" | "));
server.close();
console.log(failed ? `${failed} FAILED` : "all fine", `-> ${out}`);
process.exit(failed ? 1 : 0);
