// Draws the whole band (idle, singing, puzzled) and the big ones into gallery.png, for checking by eye.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as A from '../src/art.js';

const out = process.argv[2] || 'gallery.png';
const b = (x) => x.join(' ');
const fig = (inner, box, cls) => `<figure class="${cls}">${A.svg(inner + `<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="none" stroke="#fff" stroke-dasharray="6 6"/>`, b(box))}</figure>`;
const cells = Object.keys(A.BOX).flatMap((w) => ['', 'sing', 'hmm'].map((m) => fig(A.dino(w), A.BOX[w], m)));
const s6 = ['1', '2', '3', '5', '6', '8'], s7 = ['0', '1', '2', '3', '4', '5', '6'];
cells.push(fig(A.bigStella(s6), A.stellaBox(6), 'wide'), fig(A.bigStella(s7), A.stellaBox(7), 'wide sing'), fig(A.bigStella(['1', '2', '3']), A.stellaBox(3), 'hmm'), fig(A.bigAnki(['a', 'k', 'c']), A.ankiBox(['a', 'k', 'c']), 'wide'));
const css = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const tmp = path.resolve('gallery.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>${css}</style><style>html,body{height:auto;overflow:visible}body{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;padding:10px;background:#6a57a5}figure{margin:0}svg{width:100%;display:block;overflow:visible}.wide{grid-column:span 2}</style>${cells.join('')}`);
const { chromium } = createRequire(path.resolve('../../books/package.json'))('playwright');
const browser = await chromium.launch({ args: (process.env.CHROMIUM_GPU_ARGS || '').split(' ').filter(Boolean) });
const page = await browser.newPage({ viewport: { width: 1700, height: 900 } });
await page.goto('file://' + tmp);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
fs.unlinkSync(tmp);
console.log('wrote', out);
