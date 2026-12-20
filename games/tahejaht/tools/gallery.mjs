// Draws every picture with its Estonian and English word into gallery.png, for checking by eye,
// plus Tähti the owl in her three moods. Uses the Playwright installed in ../../books.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { WORDS } from '../src/words.js';
import * as A from '../src/art.js';

const out = process.argv[2] || 'gallery.png';
const only = process.argv[3]?.split(','); // optional: just these pictures, drawn big
const cards = Object.entries(WORDS)
  .filter(([id]) => !only || only.includes(id))
  .map(([id, [et, en]]) => `<figure>${A.svg(A.PICS[id] || '', '-100 -100 200 200')}<figcaption>${et ?? '—'} · <i>${en ?? '—'}</i></figcaption></figure>`)
  .join('');
const owl = (mood) =>
  `<figure class="owl">${A.svg(`${A.owlBack(mood)}<rect x="-125" y="-20" width="250" height="180" rx="28" fill="#fff"/><text y="110" text-anchor="middle" font-size="130" font-weight="800" fill="#3b2e5a">K k</text>${A.owlFront(250, 70)}${A.branch()}`, '-200 -220 400 440')}<figcaption>${mood}</figcaption></figure>`;
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:700 17px sans-serif;background:#f4efff;display:grid;grid-template-columns:repeat(${only ? 4 : 8},1fr);gap:8px;padding:8px}
figure{margin:0;background:#fff;border-radius:14px;padding:4px}svg{width:100%;display:block}figcaption{text-align:center}i{color:#7a6488}
.owl{grid-column:span 2}</style>${only ? '' : owl('happy') + owl('yay') + owl('hmm')}${cards}`;
const tmp = path.resolve('gallery.html');
fs.writeFileSync(tmp, html);
const require = createRequire(path.resolve('../../books/package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: (process.env.CHROMIUM_GPU_ARGS || '').split(' ').filter(Boolean) });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto('file://' + tmp);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
fs.unlinkSync(tmp);
console.log('wrote', out);
