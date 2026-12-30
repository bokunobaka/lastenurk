// Pictures of the game for checking by eye, taken from the built game (npm run build first) with the Playwright in books/.
//   node tools/shots.mjs [out folder] [cases, e.g. scene,snow] [modes, e.g. hop,swim] [ipad|portrait|phone|phoneland] [flat]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

export const VIEWS = {
  ipad: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true },
  portrait: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, hasTouch: true },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
  phoneland: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/json', '.webp': 'image/webp' };
// a folder as a website on a free port
export async function serve(root) {
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p);
    if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
  });
  await new Promise((ok) => s.listen(0, 'localhost', ok));
  return { url: `http://localhost:${s.address().port}/`, close: () => s.close(), server: s };
}
export const chromium = () => createRequire(path.resolve(import.meta.dirname, '../../../books/package.json'))('playwright').chromium;
export const gpu = () => (process.env.CHROMIUM_GPU_ARGS || '').split(' ').filter(Boolean);

if (process.argv[1] === import.meta.filename) {
  const [out = 'shots', cases = 'friends,several,scene,ground,full,dot,line,scribble,stick,snow,blank,stamps,open', modes = 'hop,dance,swim,fly,roll,sleep', view = 'ipad', flat = ''] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const site = await serve(path.resolve(import.meta.dirname, '../dist'));
  const browser = await chromium().launch({ args: gpu() });
  const page = await (await browser.newContext(VIEWS[view])).newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && !/fonts|ERR_/.test(m.text()) && console.log('console', m.text()));
  await page.goto(`${site.url}?paper=white${flat ? '&flat' : ''}`);
  await page.waitForFunction(() => __vp.cur);
  for (const name of cases.split(',')) {
    const [id, paper = 'white'] = name.split(':');
    await page.evaluate(async ([id, paper]) => {
      if (__vp.screen === 'alive') __vp.backToDrawing();
      await __vp.fresh(paper);
      const a = await __vp.auto();
      await a.drawCase(__vp, id, 1000);
      __vp.studio.colour = 'red';
      __vp.look();
      await new Promise((r) => setTimeout(r, 1500));
    }, [id, paper]);
    await page.screenshot({ path: `${out}/${view}-${id}-0draw.png` });
    let i = 0;
    for (const m of modes.split(',')) {
      if (!m) continue;
      await page.evaluate((m) => (__vp.screen === 'alive' ? __vp.live(m) : ((__vp.cur.mode = m), __vp.magic())), m);
      await page.waitForTimeout(i++ ? 1700 : 2300);
      await page.screenshot({ path: `${out}/${view}-${id}-${m}.png` });
    }
  }
  await browser.close();
  site.close();
}
