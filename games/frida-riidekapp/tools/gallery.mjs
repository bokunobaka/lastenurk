// Draws Frida and Rex in every thing, the moods and the patterns into gallery.png, for checking by eye.
// Uses the Playwright installed in ../../books.   node tools/gallery.mjs [out]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ITEMS, own, put, fits, PATTERNS } from '../src/wear.js';
import { doll, alone } from '../src/dolls.js';
import { patternDefs } from '../src/clothes.js';

const out = process.argv[2] || 'gallery.png';
const fig = (inner, cap, box = '-160 -440 320 470') => `<figure><svg viewBox="${box}">${inner}</svg><figcaption>${cap}</figcaption></figure>`;
const wear = (who, ids, o, p = 'plain') => doll(who, ids.reduce((l, id) => put(l, { ...own(id), p }), {}), o);
let html = '';
for (const id of Object.keys(ITEMS)) for (const who of ['frida', 'rex']) if (fits(who, id)) html += fig(wear(who, [id]), `${who} ${id}`, who === 'rex' ? '-200 -400 400 430' : undefined);
for (const m of ['happy', 'wow', 'giggle', 'cold', 'hot', 'hmm', 'sleep']) html += fig(wear('frida', ['tshirt', 'trousers', 'sneakers'], { mood: m }), m) + fig(wear('rex', ['scarf'], { mood: m }), m, '-200 -400 400 430');
for (const p of PATTERNS) html += fig(wear('frida', ['sweater', 'skirt', 'tights', 'rainboots', 'winterhat', 'scarf', 'mittens', 'umbrella'], {}, p), p) + fig(wear('rex', ['raincoat', 'rainboots', 'rainhat', 'umbrella'], {}, p), p, '-200 -420 400 450');
html += fig(wear('frida', ['tights', 'sweater', 'snowpants', 'wintercoat', 'winterboots', 'winterhat', 'scarf', 'mittens']), 'snow') + fig(wear('frida', ['ballgown', 'crown', 'necklace', 'wings', 'wand', 'partyshoes']), 'ball') + fig(wear('rex', ['wintercoat', 'winterboots', 'winterhat', 'scarf', 'mittens']), 'snow', '-200 -400 400 430') + fig(wear('rex', ['cape', 'mask', 'rainboots']), 'hero', '-200 -400 400 430') + fig(wear('frida', ['tshirt', 'socks'], { one: 'legs' }), 'one sock');
for (const id of Object.keys(ITEMS)) html += fig(alone(own(id)), id);
const tmp = path.resolve('gallery.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:700 12px sans-serif;background:#cdeefc;display:grid;grid-template-columns:repeat(12,1fr);gap:5px;padding:5px}figure{margin:0;border-radius:10px;overflow:hidden;background:#fdf4ff}svg{width:100%;display:block}figcaption{text-align:center}</style>${patternDefs()}${html}`);
const { chromium } = createRequire(path.resolve('../../books/package.json'))('playwright');
const browser = await chromium.launch({ args: (process.env.CHROMIUM_GPU_ARGS || '').split(' ').filter(Boolean) });
const page = await browser.newPage({ viewport: { width: 1800, height: 900 } });
await page.goto('file://' + tmp);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
fs.unlinkSync(tmp);
console.log('wrote', out);
