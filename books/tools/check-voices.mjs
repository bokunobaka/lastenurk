// Tests the two narrators (STORY.voices) of a book, on the page in web/ and in its bundle.   npm run bundle && node tools/check-voices.mjs
import { chromium } from "playwright";
import path from "node:path";
import { mkdirSync } from "node:fs";
const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "out/voices");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${name}  [${extra}]`); if (!ok) failed++; };
const browser = await chromium.launch({ args: [...(process.env.CHROMIUM_GPU_ARGS || "").split(" ").filter(Boolean), "--autoplay-policy=no-user-gesture-required"] });
async function book(file) {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    globalThis.__src = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const r = { src: this.src };
      __src.push(r);
      const p = play.call(this);
      p.then(() => { r.ok = true; r.seconds = this.duration; }, () => {});
      return p;
    };
  });
  const url = `file://${root}/${file}`;
  await page.goto(url + "?lang=et");
  await page.waitForSelector("#voice:not([hidden])");
  const last = async () => { await page.waitForTimeout(700); return page.evaluate(() => __src.at(-1)); };
  check(`${file}: starts with the woman`, (await page.textContent("#voice")) === "👩");
  await page.click("#read");
  const woman = await last();
  await page.click("#voice");
  const man = await last();
  check(`${file}: the button changes the voice and reads`, woman.ok && man.ok && woman.src !== man.src && (await page.textContent("#voice")) === "👨", `${woman.seconds?.toFixed(1)} s, ${man.seconds?.toFixed(1)} s`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(out, `${path.basename(file, ".html")}.png`) });
  await page.reload();
  await page.waitForSelector("#voice:not([hidden])");
  check(`${file}: the choice is remembered`, (await page.textContent("#voice")) === "👨");
  await page.click("#auto");
  await page.waitForFunction(() => __book && document.querySelectorAll("#dots span")[1].classList.contains("on"), null, { timeout: 15000 });
  await page.waitForFunction((n) => __src.length > n, await page.evaluate(() => __src.length), { timeout: 15000 });
  const second = await last();
  check(`${file}: ▶ turns the page and goes on`, second.ok && second.seconds > 6, `${second.seconds?.toFixed(1)} s`);
  await page.click("#lang");
  check(`${file}: hidden in English`, await page.isHidden("#voice"));
  check(`${file}: no errors`, !errors.length, errors.join("; "));
  await ctx.close();
}
await Promise.all(["web/winter.html", "dist/frida-kelgutamas.html"].map(book)); // side by side
const page = await browser.newPage();
await page.goto(`file://${root}/web/zoo.html?lang=et`);
await page.waitForTimeout(1500);
check("a book without voices has no button", (await page.locator("#voice").count()) === 0 && !(await page.isVisible("#read")));
await browser.close();
process.exit(failed ? 1 : 0);
