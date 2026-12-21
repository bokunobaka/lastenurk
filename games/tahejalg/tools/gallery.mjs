// Draws every letter and digit (its strokes in order: numbered start dots, a colour per stroke, an arrow
// at each end) and every picture with its words into gallery.png, for checking by eye.
// Uses the Playwright installed in ../../books.   node tools/gallery.mjs [out.png]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { LETTERS, LINES, BOX, strokesOf, pathOf } from '../src/letters.js';
import { directionAt } from '../src/trace.js';
import { WORDS } from '../src/words.js';
import * as A from '../src/art.js';

const out = process.argv[2] || 'gallery.png';
const COLS = ['#ff6f91', '#4fa8e8', '#5cc45a', '#ffa94d', '#a878e8'];
const letter = (ch) => {
  const sts = strokesOf(ch);
  const lines = [LINES.top, LINES.mid, LINES.base, LINES.desc].map((y) => `<path d="M0 ${y} H${BOX.w}" stroke="#e3dcef" stroke-width="1"/>`).join('');
  const body = sts
    .map((s, i) => {
      const c = COLS[i % COLS.length];
      const [x, y] = s.pts[0];
      const [ex, ey] = s.pts.at(-1);
      const [dx, dy] = directionAt(s, s.len);
      const a = (Math.atan2(dy, dx) * 180) / Math.PI;
      const head = s.dot ? '' : `<path d="M-5 -4 L1 0 L-5 4" transform="translate(${ex} ${ey}) rotate(${a})" stroke="${c}" stroke-width="2" fill="none"/>`;
      return `<path d="${pathOf(s.pts)}" stroke="${c}" stroke-width="${s.dot ? 6 : 3}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>${head}
        <circle cx="${x}" cy="${y}" r="5" fill="${c}"/><text x="${x}" y="${y + 3}" font-size="8" text-anchor="middle" fill="#fff">${i + 1}</text>`;
    })
    .join('');
  return `<figure class="l">${A.svg(lines + body, `-4 -4 ${BOX.w + 8} ${BOX.h + 8}`)}<figcaption>${ch}</figcaption></figure>`;
};
const letters = Object.keys(LETTERS).map(letter).join('');
const pics = Object.entries(WORDS)
  .map(([id, [et, en]]) => `<figure>${A.svg(A.PICS[id] || '', '-100 -100 200 200')}<figcaption>${et ?? '—'} · <i>${en ?? '—'}</i></figcaption></figure>`)
  .join('');
const counts = Array.from({ length: 10 }, (_, n) => `<figure>${A.svg(A.countPic(n), '-100 -100 200 200')}<figcaption>${n}</figcaption></figure>`).join('');
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:700 15px sans-serif;background:#f4efff;display:grid;grid-template-columns:repeat(12,1fr);gap:6px;padding:8px}
figure{margin:0;background:#fff;border-radius:12px;padding:3px}svg{width:100%;display:block}figcaption{text-align:center}i{color:#7a6488}</style>${letters}${counts}${pics}`;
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
