// Draws the money, the things with their funny ends, and every customer behind the counter into gallery.png, for checking by eye.
// Uses the Playwright installed in ../../books.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as A from '../src/art.js';
import { PICS, THINGS, CUSTOMERS } from '../src/goods.js';

const out = process.argv[2] || 'gallery.png';
const fig = (inner, box, text) => `<figure>${A.svg(inner, box)}<figcaption>${text}</figcaption></figure>`;
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:700 17px sans-serif;background:#dcedf5;display:grid;grid-template-columns:repeat(9,1fr);gap:8px;padding:8px}
figure{margin:0;padding:4px;overflow:hidden}svg{width:100%;display:block}figcaption{text-align:center}.num{font-family:'Baloo 2',sans-serif;font-weight:800}</style>
${['happy', 'yay', 'hmm'].map((m) => fig(A.krooks(m), '-170 -230 340 430', m)).join('')}${[1, 2, 5].map((v) => fig(A.money(v), '-80 -80 160 160', `${v} €`)).join('')}
${[4, 9, 13].map((p, k) => fig(A.tag(p, k, true), '-60 -115 120 125', `${p} €`)).join('')}
${Object.entries(CUSTOMERS).map(([id, c]) => fig(`<g transform="scale(${c.flip ? -1 : 1} 1)">${PICS[id]}<circle cx="${c.head[0]}" cy="${c.head[1]}" r="4" fill="red"/><circle cx="${c.mouth[0]}" cy="${c.mouth[1]}" r="4" fill="blue"/></g><rect x="-110" y="${c.edge}" width="220" height="60" fill="#efcd9b"/>`, '-105 -105 210 210', id)).join('')}
${Object.entries(THINGS).map(([id, g]) => fig(PICS[id], '-100 -100 200 200', `${id} · ${g}`)).join('')}`;
const tmp = path.resolve('gallery.html');
fs.writeFileSync(tmp, html);
const require = createRequire(path.resolve('../../books/package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: (process.env.CHROMIUM_GPU_ARGS || '').split(' ').filter(Boolean) });
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
await page.goto('file://' + tmp);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
fs.unlinkSync(tmp);
console.log('wrote', out);
