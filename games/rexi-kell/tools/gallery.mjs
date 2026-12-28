// Draws every picture of the day at a few moments (waiting, on its small card, half way, at the end) and the clocks into
// gallery.png, for checking by eye. Uses the Playwright installed in ../../books.   node tools/gallery.mjs [out] [id,id]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as A from '../src/art.js';
import { SCENES } from '../src/scenes.js';

const out = process.argv[2] || 'gallery.png';
const only = process.argv[3]?.split(',');
const scenes = Object.entries(SCENES)
  .filter(([id]) => !only || only.includes(id))
  .map(([id, s]) => [0, s.pose, 0.55, 1].map((k, i) => `<figure>${A.svg(s.draw(k), '0 0 600 440')}<figcaption>${id} ${k}${i === 1 ? ' (card)' : ''}</figcaption></figure>`).join(''))
  .join('');
const clocks = [420, 450, 435, 1185, 720].map((at) => `<figure>${A.svg(A.clock(at, 80), '-100 -100 200 200')}<figcaption>${at}</figcaption></figure>`).join('');
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:700 14px sans-serif;background:#cdeefc;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px}
figure{margin:0;border-radius:14px;overflow:hidden;background:#fff}svg{width:100%;display:block}figcaption{text-align:center}</style>${scenes}${only ? '' : clocks}`;
const tmp = path.resolve('gallery.html');
fs.writeFileSync(tmp, html);
const { chromium } = createRequire(path.resolve('../../books/package.json'))('playwright');
const browser = await chromium.launch({ args: (process.env.CHROMIUM_GPU_ARGS || '').split(' ').filter(Boolean) });
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
await page.goto('file://' + tmp);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
fs.unlinkSync(tmp);
console.log('wrote', out);
