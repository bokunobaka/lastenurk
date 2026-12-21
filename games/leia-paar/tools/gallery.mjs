// Draws every picture (and how it looks on a card: shadow, small, colour, dots, letters) into gallery.png,
// for checking by eye. Uses the Playwright installed in ../../books.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as A from '../src/art.js';

const out = process.argv[2] || 'gallery.png';
const only = process.argv[3]?.split(','); // optional: just these pictures, drawn big
const ids = Object.keys(A.PICS).filter((id) => !only || only.includes(id));
const fig = (inner, cap) => `<figure>${A.svg(inner, '-100 -100 200 200')}<figcaption>${cap}</figcaption></figure>`;
const cards = [
  ...ids.map((id) => fig(A.PICS[id], id)),
  ...(only ? [] : [
    ...ids.slice(0, 4).map((id) => fig(A.face({ pic: id, shadow: true }), `${id} (vari)`)),
    ...ids.slice(0, 2).map((id) => fig(A.face({ pic: id, small: true }), `${id} (väike)`)),
    ...Object.keys(A.COLOURS).map((c) => fig(A.face({ colour: c }), c)),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => fig(A.face({ dots: n }), `${n} täppi`)),
    ...[1, 5, 8].map((n) => fig(A.face({ num: n }), `${n}`)),
    ...['A', 'a', 'Õ', 'õ'].map((s) => fig(A.face({ text: s }), s)),
    fig(A.back('#b99af0'), 'tagakülg'),
  ]),
].join('');
const html = `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&display=swap" rel="stylesheet">
<style>body{margin:0;font:700 17px sans-serif;background:#f4efff;display:grid;grid-template-columns:repeat(${only ? 4 : 10},1fr);gap:8px;padding:8px}
figure{margin:0;background:#fff;border-radius:14px;padding:4px}svg{width:100%;display:block}figcaption{text-align:center}</style>${A.SHADOW_DEFS}${cards}`;
const tmp = path.resolve('gallery.html');
fs.writeFileSync(tmp, html);
const require = createRequire(path.resolve('../../books/package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: (process.env.CHROMIUM_GPU_ARGS || '').split(' ').filter(Boolean) });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto('file://' + tmp);
await page.waitForTimeout(600);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
fs.unlinkSync(tmp);
console.log('wrote', out);
