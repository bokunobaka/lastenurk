// The pictures of Rex's day, each in a 600 × 440 box. SCENES[id] = { draw(k), pose, ms, sounds }:
//   draw(k)  the whole picture at a moment: 0 = Rex waits for the right time … 1 = the end of what he does
//   pose     the moment that tells the picture best, for small cards
//   ms       how long it lasts
//   sounds   [[k, name in sound.js], …]
import { C, rex, tipi, sun, moon, star, seg, mix, clamp } from './art.js';

export const BOX = { w: 600, h: 440 };
const n = (v) => +v.toFixed(1);
const at = (x, y, s, inner, rot = 0) => `<g transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''} scale(${s})">${inner}</g>`;
const flip = (x, y, s, inner) => `<g transform="translate(${n(x)} ${n(y)}) scale(${-s} ${s})">${inner}</g>`;
const idle = (inner) => `<g class="idle">${inner}</g>`;
const wave = (k, times) => Math.sin(k * Math.PI * 2 * times);

// ---------- places ----------
let ids = 0;
function windowPane(x, y, w, h, time) {
  const id = `w${++ids}`;
  const [top, low, inner] = {
    dawn: ['#a8d8f5', '#ffd9b5', sun(x + w * 0.5, y + h * 0.62, 24)],
    noon: ['#8fd3f7', '#d9f2fd', sun(x + w * 0.5, y + h * 0.4, 24)],
    sunset: ['#a49be0', '#ffb68e', sun(x + w * 0.5, y + h * 0.86, 26)],
    night: ['#2b3170', '#4d539b', moon(x + w * 0.76, y + h * 0.27, 21) + star(x + w * 0.18, y + h * 0.25, 7) + star(x + w * 0.22, y + h * 0.68, 6) + star(x + w * 0.8, y + h * 0.7, 7)],
  }[time];
  return `<rect x="${x - 9}" y="${y - 9}" width="${w + 18}" height="${h + 18}" rx="16" fill="#fff"/><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/></clipPath>
    <g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${top}"/><path d="M${x} ${y + h * 0.6} h${w} v${h} h${-w}Z" fill="${low}"/>${inner}</g>
    <path d="M${x + w / 2} ${y} v${h} M${x} ${y + h / 2} h${w}" stroke="#fff" stroke-width="7"/><rect x="${x - 17}" y="${y + h + 5}" width="${w + 34}" height="12" rx="6" fill="#f3e6d3"/>`;
}
const room = (wall, floor, dots) =>
  `<rect width="600" height="440" fill="${wall}"/>${Array.from({ length: 24 }, (_, i) => `<circle cx="${30 + (i % 8) * 77 + (Math.floor(i / 8) % 2) * 38}" cy="${44 + Math.floor(i / 8) * 88}" r="6" fill="${dots}"/>`).join('')}<rect y="352" width="600" height="88" fill="${floor}"/><rect y="344" width="600" height="11" fill="#fff" opacity=".7"/>`;
const cloud = (x, y, s, o = 1) => `<g transform="translate(${n(x)} ${y}) scale(${s})" opacity="${o}"><ellipse rx="52" ry="20" fill="#fff"/><circle cx="-18" cy="-14" r="20" fill="#fff"/><circle cx="14" cy="-20" r="26" fill="#fff"/></g>`;
const flower = (x, y, c) => `<path d="M${x} ${y} v18" stroke="${C.greenD}" stroke-width="4" stroke-linecap="round"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${n(x + Math.sin((a * Math.PI) / 180) * 7)}" cy="${n(y - Math.cos((a * Math.PI) / 180) * 7)}" r="5.5" fill="${c}"/>`).join('')}<circle cx="${x}" cy="${y}" r="5" fill="${C.yellow}"/>`;
const meadow = (sky, inner = '') =>
  `<rect width="600" height="440" fill="${sky}"/>${inner}<ellipse cx="130" cy="350" rx="300" ry="90" fill="#a9df8f"/><ellipse cx="500" cy="360" rx="280" ry="100" fill="#99d67e"/><rect y="356" width="600" height="84" fill="#8dce72"/>`;
const shadow = (x, y, w) => `<ellipse cx="${n(x)}" cy="${y}" rx="${n(w)}" ry="${n(w * 0.14)}" fill="${C.ink}" opacity=".13"/>`;
const zzz = (x, y, k) =>
  [0, 1, 2]
    .map((i) => {
      const v = clamp(k * 3 - i * 0.7);
      return v ? `<g transform="translate(${x + i * 27} ${y - i * 27}) scale(${n(v * (0.8 + i * 0.28))})"><path class="zz z${i}" d="M-11 -12 H10 L-11 12 H11" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>` : '';
    })
    .join('');

// ---------- in bed: waking up, reading, sleeping ----------
// up 0 = lying, 1 = sitting; `r` = Rex's settings
function bedroom(time, up, r, { held = '', front = '', dark = 0, lamp = false } = {}) {
  const wall = time === 'night' ? '#8f86cf' : '#ffe9c4', dots = time === 'night' ? '#9d95d9' : '#ffdfa9';
  return `${room(wall, time === 'night' ? '#6f62a8' : '#e9bd8d', dots)}${windowPane(396, 48, 136, 128, time)}
    <rect x="30" y="196" width="26" height="194" rx="13" fill="${C.brownD}"/><rect x="42" y="316" width="506" height="52" rx="16" fill="${C.brown}"/><rect x="536" y="262" width="24" height="128" rx="12" fill="${C.brownD}"/><circle cx="43" cy="194" r="17" fill="${C.yellow}"/><circle cx="548" cy="260" r="15" fill="${C.yellow}"/>
    <rect x="54" y="296" width="484" height="36" rx="16" fill="#fff"/><ellipse cx="112" cy="282" rx="66" ry="28" fill="#fff"/><ellipse cx="112" cy="290" rx="60" ry="20" fill="#e6e0f5"/>
    ${at(mix(262, 250, up), mix(292, 312, up), 0.8, `<g transform="translate(0 60)">${rex({ legs: 'none', tail: 0, ...r })}</g>`, mix(-78, -4, up))}${held}
    <path d="M${n(mix(196, 178, up))} 334 Q${n(mix(188, 170, up))} ${n(mix(236, 262, up))} ${n(mix(262, 240, up))} ${n(mix(232, 258, up))} C360 ${n(mix(226, 246, up))} 480 252 540 270 V340 Q360 352 ${n(mix(196, 178, up))} 334Z" fill="${C.blue}"/>
    <path d="M${n(mix(196, 178, up))} 334 Q360 352 540 340 V322 Q360 336 ${n(mix(193, 176, up))} 316Z" fill="${C.blueD}" opacity=".6"/>${[[290, 270], [352, 292], [414, 274], [474, 298], [300, 312], [420, 316]].map(([x, y]) => star(x, y, 11, '#cfe8ff')).join('')}
    ${lamp ? `<path d="M86 120 L30 330 H240 L150 120Z" fill="#fff3b8" opacity=".22"/><path d="M118 40 V66" stroke="${C.ink}" stroke-width="6"/><circle cx="118" cy="38" r="9" fill="${C.ink}"/><path d="M80 116 Q84 64 118 64 Q152 64 156 116Z" fill="${C.yellow}"/><ellipse cx="118" cy="117" rx="22" ry="10" fill="#fff8d8"/>` : ''}${front}${dark ? `<rect width="600" height="440" fill="#1d2358" opacity="${n(dark)}"/>` : ''}`;
}

const wake = (k) => {
  const up = seg(k, 0.12, 0.42), stretch = seg(k, 0.4, 0.58) - seg(k, 0.82, 0.96);
  return bedroom('dawn', up, { eye: k < 0.16 ? 'shut' : stretch > 0.3 ? 'happy' : 'open', mouth: stretch * 0.95, arm: stretch, head: -12 * stretch }, { front: k < 0.16 ? zzz(196, 150, 1) : '' });
};
const story = (k) => {
  // a page turns twice, and what is in the book flies out of it
  const page = (k * 2.4) % 1, on = k > 0.02 && k < 0.84;
  const w = 74, turnX = on ? Math.cos(page * Math.PI) * w : w;
  const book = at(404, 238, 1, `<path d="M0 6 Q-44 -12 -84 2 V-80 Q-44 -94 0 -76Z M0 6 Q44 -12 84 2 V-80 Q44 -94 0 -76Z" fill="${C.redD}"/><path d="M0 0 Q-40 -16 -76 -4 V-80 Q-40 -92 0 -76Z M0 0 Q40 -16 76 -4 V-80 Q40 -92 0 -76Z" fill="#fffdf6"/>
      <path d="M-62 -26 L-44 -62 L-34 -62 L-16 -26Z" fill="${C.brown}"/><path d="M-46 -58 Q-39 -84 -32 -58Z" fill="${C.red}"/><path d="M16 -62 h42 M16 -48 h42 M16 -34 h30" stroke="#d9cfe6" stroke-width="5" stroke-linecap="round"/>
      ${on ? `<path d="M0 0 Q${n(turnX / 2)} ${n(-16 - 14 * Math.sin(page * Math.PI))} ${n(turnX)} ${n(-4 - 18 * Math.sin(page * Math.PI))} V${n(-80 - 18 * Math.sin(page * Math.PI))} Q${n(turnX / 2)} ${n(-92 - 14 * Math.sin(page * Math.PI))} 0 -76Z" fill="#f4eee0"/>` : ''}`);
  const out = [[-50, C.yellow], [-14, C.pink], [24, '#8fe3ff'], [56, C.yellow]].map(([x, c], i) => {
    const v = clamp(k * 1.7 - i * 0.18);
    return v && v < 1 ? `<g opacity="${n(Math.min(1, 3 * (1 - v)))}">${star(404 + x + wave(v, 1) * 14, 150 - v * 120, 13 + 9 * Math.sin(v * Math.PI), c)}</g>` : '';
  }).join('');
  return bedroom('night', 1, { eye: 'open', mouth: k > 0 && k < 1 ? 0.25 + 0.25 * wave(k, 7) : 0, arm: 0.22, head: 6 + 4 * wave(k, 2) }, { front: book + out, lamp: true });
};
const bed = (k) => {
  const up = 1 - seg(k, 0.1, 0.4), yawn = Math.sin(seg(k, 0, 0.22) * Math.PI);
  return bedroom('night', up, { eye: k > 0.3 || yawn > 0.4 ? 'shut' : 'open', mouth: yawn * 0.8, arm: 0.25 * yawn }, { dark: 0.3 * seg(k, 0.36, 0.5), front: '' }) + (k > 0.48 ? zzz(206, 158, seg(k, 0.48, 0.95)) : '');
};

// ---------- at the table ----------
function table(wall, dots, time, legs, dish, k, bite, extra = '') {
  // three bites: each flies from the dish into his mouth, then he chews
  let mouth = 0, fly = '';
  const eating = k > 0 && k < 0.92;
  if (eating) {
    const p = (k / 0.92) * 3, i = Math.floor(p), f = p - i;
    if (f < 0.42) {
      const v = f / 0.42;
      mouth = Math.min(1, v * 1.7);
      fly = at(mix(420, 276, v), mix(262, 220, v) - 74 * Math.sin(v * Math.PI), 1 - 0.25 * v, bite(i));
    } else mouth = 0.22 * Math.abs(wave((f - 0.42) / 0.58, 1.5));
  }
  const done = clamp(Math.floor((k / 0.92) * 3 + 0.95), 0, 3) * (k > 0);
  return `${room(wall, '#dfb488', dots)}${windowPane(410, 36, 140, 118, time)}${extra}${shadow(182, 408, 92)}
    ${at(180, 408, 0.9, idle(rex({ eye: k > 0.9 ? 'happy' : 'open', mouth, arm: 0.12 + (k > 0.92 ? 0.5 : 0), head: eating ? 3 : 0 })))}
    <path d="M296 318 L284 420 M548 318 L560 420" stroke="${C.brownD}" stroke-width="20" stroke-linecap="round"/><rect x="262" y="292" width="318" height="30" rx="15" fill="${legs}"/><rect x="262" y="310" width="318" height="12" rx="6" fill="${C.ink}" opacity=".14"/>
    ${dish(done)}${fly}`;
}
const berry = (x, y, c, r = 14) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.28}" fill="#fff" opacity=".7"/>`;
const mug = (x, c) => `<path d="M${x + 38} 250 q26 -2 22 18 q-4 14 -24 10" stroke="${c}" stroke-width="8" fill="none"/><path d="M${x} 236 h44 v44 q0 12 -12 12 h-20 q-12 0 -12 -12Z" fill="${c}"/><rect x="${x}" y="236" width="44" height="9" rx="4.5" fill="#fff" opacity=".75"/>`;
const breakfast = (k) =>
  table('#fff0b8', '#ffe594', 'dawn', '#ffb27d', (e) => `${[[378, 240, C.red], [404, 232, '#7d6be0'], [430, 230, C.red], [456, 240, '#7d6be0'], [390, 250, C.pinkD], [418, 246, '#7d6be0'], [444, 250, C.red]].slice(0, 7 - e * 2).map((b) => berry(...b)).join('')}<path d="M348 246 H486 Q482 294 446 294 H388 Q352 294 348 246Z" fill="#fff"/><path d="M352 262 H482" stroke="${C.blue}" stroke-width="8"/>${mug(508, C.pink)}<g transform="translate(312 292)"><path d="M-16 0 Q-14 -18 0 -18 Q14 -18 16 0Z" fill="${C.yellow}"/><ellipse cy="-24" rx="15" ry="19" fill="#fffaf0"/></g>`, k, (i) => berry(0, 0, [C.red, '#7d6be0', C.pinkD][i]));
const steam = (x, y, i) => `<path class="steam s${i}" d="M${x} ${y} q-9 -13 0 -24 q9 -12 0 -24" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>`;
const carrot = `<path d="M-22 8 Q8 -14 24 -8 Q18 10 -22 8Z" fill="${C.orange}"/><path d="M22 -8 q10 -10 16 -6 M23 -4 q12 -2 14 4" stroke="${C.greenD}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const broccoli = `<path d="M-5 0 h10 v18 h-10Z" fill="#b5dd8f"/><circle cx="-10" cy="-2" r="10" fill="${C.greenD}"/><circle cx="10" cy="-2" r="10" fill="${C.greenD}"/><circle cy="-10" r="12" fill="#63b257"/>`;
const lunch = (k) =>
  table('#d5f0d0', '#c2e6bb', 'noon', '#7cc4f0', (e) => `<ellipse cx="420" cy="288" rx="92" ry="13" fill="#fff"/><ellipse cx="420" cy="285" rx="68" ry="8" fill="#e8f1f5"/>${e < 1 ? at(372, 266, 1, carrot) : ''}${e < 2 ? at(420, 264, 1.15, broccoli) : ''}${e < 3 ? at(466, 266, 1, carrot) : ''}${mug(524, C.yellow)}${steam(404, 236, 0)}${steam(438, 236, 1)}`, k, (i) => (i === 1 ? broccoli : carrot));
const pizza = `<path d="M-30 -16 Q0 -28 30 -16 L0 32Z" fill="${C.yellow}"/><path d="M-32 -15 Q0 -29 32 -15" stroke="${C.orangeD}" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="-8" cy="-7" r="6.5" fill="${C.redD}"/><circle cx="10" cy="-4" r="5.5" fill="${C.redD}"/><circle cx="0" cy="12" r="5" fill="${C.greenD}"/>`;
const dinner = (k) =>
  table('#ffcfae', '#ffc198', 'sunset', '#b99af0', (e) => `<ellipse cx="428" cy="288" rx="104" ry="13" fill="#fff"/>${e < 1 ? at(366, 258, 0.95, pizza, -8) : ''}${e < 2 ? at(428, 256, 0.95, pizza) : ''}${e < 3 ? at(490, 258, 0.95, pizza, 8) : ''}`, k, () => pizza,
    `<path d="M318 0 V72" stroke="${C.ink}" stroke-width="5"/><path d="M276 112 Q280 70 318 70 Q356 70 360 112Z" fill="${C.redD}"/><ellipse cx="318" cy="113" rx="24" ry="12" fill="#fff3b8"/><path d="M284 118 L230 292 H420 L352 118Z" fill="#fff3b8" opacity=".25"/>`);

// ---------- washing ----------
const bathwall = (wall) => `<rect width="600" height="440" fill="${wall}"/>${Array.from({ length: 5 }, (_, i) => `<path d="M0 ${70 * (i + 1)} H600" stroke="#fff" stroke-width="4" opacity=".5"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M${75 * (i + 1)} 0 V352" stroke="#fff" stroke-width="4" opacity=".5"/>`).join('')}<rect y="352" width="600" height="88" fill="#c9b4ea"/>`;
const bubble = (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-width="3"/><circle cx="${n(x - r * 0.35)}" cy="${n(y - r * 0.35)}" r="${n(r * 0.24)}" fill="#fff"/>`;
const teeth = (k) => {
  const on = k > 0.05 && k < 0.82, x = on ? wave(k, 9) * 17 : 0;
  const brush = `<g transform="translate(${n(112 + x)} -176)"><rect x="-26" y="-15" width="34" height="12" rx="3" fill="#fff"/><rect x="-30" y="-6" width="118" height="13" rx="6.5" fill="${C.red}"/></g>`;
  const foam = on || k >= 0.82 ? [[86, -168, 11], [104, -160, 13], [124, -166, 10], [112, -174, 9]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${n(r * seg(k, 0.1, 0.4) * (1 - seg(k, 0.82, 0.9)))}" fill="#fff"/>`).join('') : '';
  const shine = seg(k, 0.84, 0.92);
  return `${bathwall('#c5ecf0')}<rect x="372" y="36" width="162" height="176" rx="70" fill="${C.yellow}"/><rect x="386" y="50" width="134" height="148" rx="58" fill="#eafaff"/><path d="M410 130 L464 68 M432 156 L496 84" stroke="#fff" stroke-width="12" stroke-linecap="round"/>
    <path d="M426 312 h54 l10 112 h-74Z" fill="#e6e0f5"/><path d="M348 270 H558 Q552 330 500 330 H406 Q354 330 348 270Z" fill="#fff"/><rect x="336" y="258" width="234" height="20" rx="10" fill="#f3f0fa"/><path d="M476 258 V226 Q476 210 458 210 H444 V224" stroke="#a9a6b8" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${on ? `<path d="M444 230 V264" stroke="#8fd3f7" stroke-width="9" stroke-linecap="round"/>` : ''}${shadow(204, 412, 96)}
    ${at(200, 412, 0.96, idle(rex({ eye: k >= 0.82 ? 'happy' : 'open', mouth: k >= 0.86 ? 0.55 : 0.12, arm: 0.42, held: (k < 0.86 ? brush : '') + foam })))}
    ${shine ? star(296, 226, 26 * shine, '#fff') + star(322, 256, 17 * shine, '#fff') + star(272, 260, 14 * shine, '#fff') : ''}`;
};
const bath = (k) => {
  const sway = k > 0 && k < 1 ? wave(k, 4) : 0, hop = Math.abs(sway) * 14;
  const foam = [[150, 268, 26], [188, 260, 32], [232, 268, 27], [338, 266, 28], [384, 260, 33], [430, 268, 25]].map(([x, y, r], i) => `<circle cx="${x}" cy="${n(y + (k > 0 && k < 1 ? wave(k + i * 0.13, 4) * 4 : 0))}" r="${r}" fill="#fff"/>`).join('');
  const fly = Array.from({ length: 11 }, (_, i) => {
    const v = clamp(k * 1.9 - i * 0.085);
    return v && v < 1 ? bubble((i % 2 ? 392 : 108) + ((i * 37) % 104) + wave(v, 1) * 12, 260 - v * 250, 9 + ((i * 7) % 12)) : '';
  }).join('');
  const drops = k > 0 && k < 1 ? [-1, 1].map((d) => [0, 1, 2].map((i) => { const v = (k * 4 + i * 0.2) % 1; return `<circle cx="${n(284 + d * (130 + v * 70 + i * 14))}" cy="${n(256 - Math.sin(v * Math.PI) * (54 + i * 16))}" r="7" fill="#7cc4f0" opacity="${n(1 - v * 0.6)}"/>`; }).join('')).join('') : '';
  const hat = `<circle cx="22" cy="-276" r="19" fill="#fff"/><circle cx="48" cy="-286" r="23" fill="#fff"/><circle cx="74" cy="-274" r="17" fill="#fff"/><circle cx="46" cy="-268" r="17" fill="#fff"/>`;
  return `${bathwall('#b5b0e6')}${windowPane(436, 40, 118, 112, 'night')}
    ${at(272 + sway * 8, 408 - hop, 0.98, idle(rex({ legs: 'none', tail: 0, eye: k > 0 ? 'happy' : 'open', mouth: k > 0 ? 0.5 : 0, arm: k > 0 && k < 1 ? 0.45 + 0.4 * wave(k, 6) : 0.5, hat })), sway * 3)}
    ${foam}<path d="M92 268 H508 L486 366 Q480 396 448 396 H152 Q120 396 114 366Z" fill="#fff"/><path d="M114 366 Q120 396 152 396 H448 Q480 396 486 366 L490 346 Q300 382 110 346Z" fill="#dcd5f0"/><rect x="78" y="258" width="444" height="26" rx="13" fill="${C.pink}"/>
    <circle cx="168" cy="404" r="16" fill="${C.yellowD}"/><circle cx="432" cy="404" r="16" fill="${C.yellowD}"/>
    ${at(466, 250 + wave(k, 5) * 5, 1, `<path d="M-30 -4 Q-34 -22 -14 -18 Q0 -14 8 -22 H28 Q34 10 4 12 Q-26 14 -30 -4Z" fill="${C.yellow}"/><circle cx="16" cy="-30" r="17" fill="${C.yellow}"/><path d="M31 -34 l17 5 l-17 7Z" fill="${C.orange}"/><circle cx="20" cy="-34" r="3.6" fill="${C.ink}"/>`)}${drops}${fly}`;
};

// ---------- outside ----------
const kinder = (k) => {
  const go = seg(k, 0, 0.72), x = mix(118, 302, go), st = k > 0 && k < 0.72 ? wave(k, 4.2) : 0, hi = k > 0.72 ? Math.abs(wave((k - 0.72) / 0.28, 1)) : 0;
  return `${meadow('#a6dcf6', sun(76, 66, 32) + cloud(236, 74, 0.9))}
    <path d="M60 440 Q300 380 470 372 L520 372 Q420 410 330 440Z" fill="#f6dfb2"/><rect x="378" y="176" width="206" height="192" rx="8" fill="#ffd9e8"/><path d="M356 182 L480 84 L606 182Z" fill="${C.purple}" stroke="${C.purple}" stroke-width="12" stroke-linejoin="round"/><circle cx="480" cy="146" r="21" fill="#fff"/>${star(480, 146, 17, C.yellow)}
    <path d="M480 84 V34" stroke="${C.brownD}" stroke-width="6"/><path d="M482 34 L526 46 L482 60Z" fill="${C.red}"/>
    <path d="M446 368 V268 Q446 236 480 236 Q514 236 514 268 V368Z" fill="${C.blue}"/><circle cx="504" cy="310" r="5" fill="${C.yellow}"/>${[404, 546].map((a) => `<rect x="${a - 20}" y="218" width="40" height="42" rx="8" fill="#fff"/><rect x="${a - 15}" y="223" width="30" height="32" rx="5" fill="#bfe8fb"/>`).join('')}
    ${['#ff7a7a', '#ffd36b', '#7ccf6a', '#7cc4f0'].map((c, i) => `<rect x="${380 + i * 15}" y="${352 - (i % 2) * 7}" width="11" height="${24 + (i % 2) * 7}" rx="4" fill="${c}"/>`).join('')}
    ${shadow(540, 402, 62)}${flip(540, 366 - hi * 24 - (k > 0 && k < 0.72 ? Math.abs(wave(k, 3)) * 10 : 0), 0.68, tipi)}${flower(40, 392, C.pink)}${flower(210, 404, '#fff')}
    ${shadow(x, 416, 82)}${at(x, 414 - Math.abs(st) * 9 - hi * 22, 0.84, idle(rex({ pack: true, step: st, arm: k > 0.72 ? 0.7 : 0.1, eye: k > 0.72 ? 'happy' : 'open', mouth: k > 0.72 ? 0.5 : 0 })))}`;
};
const ball = (k) => {
  // four throws, there and back
  const p = k * 4, i = Math.floor(p), f = p - i, on = k > 0 && k < 1, right = i % 2 === 0;
  const bx = on ? (right ? mix(236, 392, f) : mix(392, 236, f)) : 236, by = on ? 306 - Math.sin(f * Math.PI) * 190 : 306;
  const hopR = on && !right ? Math.sin(clamp(f * 2 - 1) * Math.PI) * 24 : 0, hopT = on && right ? Math.sin(clamp(f * 2 - 1) * Math.PI) * 26 : 0;
  return `${meadow('#8fd3f7', sun(520, 64, 34) + cloud(120, 74, 0.9) + cloud(350, 58, 0.7))}<g transform="translate(300 330)"><rect x="-9" y="-70" width="18" height="70" fill="${C.brown}"/><circle cx="-26" cy="-92" r="34" fill="${C.greenD}"/><circle cx="26" cy="-92" r="34" fill="${C.greenD}"/><circle cy="-120" r="38" fill="#63b257"/>${[[-28, -86], [18, -106], [30, -78], [-6, -128]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="7" fill="${C.red}"/>`).join('')}</g>
    ${flower(300, 398, C.pink)}${flower(46, 404, '#fff')}${flower(556, 412, C.yellow)}${shadow(136, 414, 82)}${shadow(474, 410, 92)}${shadow(bx, 414, 26 - (306 - by) * 0.06)}
    ${at(134, 412 - hopR, 0.86, idle(rex({ arm: on ? 0.6 + 0.3 * Math.sin(p * Math.PI) : 0.35, eye: k > 0.96 ? 'happy' : 'open', mouth: on ? 0.4 : 0 })))}${flip(470, 356 - hopT, 1.04, tipi)}
    <g transform="translate(${n(bx)} ${n(by)}) rotate(${n(on ? p * 200 : 0)})"><circle r="30" fill="${C.red}"/><path d="M-30 0 A30 30 0 0 1 0 -30 Q-6 -6 -30 0Z M30 0 A30 30 0 0 1 0 30 Q6 6 30 0Z" fill="#fff"/><path d="M-30 0 Q-6 -6 0 -30 M30 0 Q6 6 0 30" stroke="${C.redD}" stroke-width="3" fill="none"/></g>`;
};
const nap = (k) => {
  const sw = k > 0 ? wave(k, 3) * 5 : 0, asleep = k > 0.3;
  const palm = (x, d) => `<path d="M${x} 400 Q${x + d * 16} 280 ${x - d * 4} 130" stroke="${C.brown}" stroke-width="28" fill="none" stroke-linecap="round"/><path d="M${x + d * 6} 350 h${d * 12} M${x + d * 8} 300 h${d * 12} M${x + d * 6} 250 h${d * 12} M${x + d * 2} 200 h${d * 12}" stroke="${C.brownD}" stroke-width="5" stroke-linecap="round"/>
    ${[-160, -115, -65, -20, 20].map((a, i) => `<path transform="translate(${x - d * 4} 126) rotate(${a})" d="M0 0 Q50 -34 112 6 Q54 14 0 0Z" fill="${i % 2 ? '#63b257' : C.greenD}"/>`).join('')}`;
  return `${meadow('#8fd3f7', sun(306, 62, 38) + cloud(190, 104, 0.7) + cloud(424, 100, 0.8))}${flower(236, 398, C.pink)}${flower(420, 404, '#fff')}${shadow(300, 404, 130)}
    <g transform="rotate(${n(sw)} 300 150)"><path d="M72 204 Q300 268 528 204" stroke="#e8c79a" stroke-width="7" fill="none"/><path d="M96 208 Q300 268 504 208 Q420 372 300 372 Q180 372 96 208Z" fill="${C.pinkD}"/>
      ${at(330, 300, 0.76, `<g transform="translate(0 60)">${rex({ legs: 'none', tail: 0, eye: asleep ? 'shut' : 'open', mouth: k > 0.05 && k < 0.3 ? Math.sin(((k - 0.05) / 0.25) * Math.PI) * 0.8 : 0, arm: 0.1 })}</g>`, -74)}
      <path d="M92 206 Q196 300 300 302 Q404 300 508 206 Q430 392 300 392 Q170 392 92 206Z" fill="${C.pink}"/><path d="M134 266 Q300 358 466 266 M176 326 Q300 382 424 326" stroke="#fff" stroke-width="12" fill="none" opacity=".75" stroke-linecap="round"/></g>
    ${palm(60, -1)}${palm(540, 1)}${asleep ? zzz(268, 176, seg(k, 0.3, 0.9)) : ''}`;
};
const puddles = (k) => {
  const p = k * 3, f = p - Math.floor(p), on = k > 0 && k < 1, up = on ? Math.sin(f * Math.PI) : 0;
  const hit = on && k > 0.3 ? clamp(f / 0.7) : 1;
  const drops = hit < 1 ? Array.from({ length: 12 }, (_, i) => { const d = (i - 5.5) / 5.5; return `<path transform="translate(${n(300 + d * (60 + hit * 170))} ${n(380 - Math.sin(hit * Math.PI) * (90 + ((i * 37) % 70)) + hit * 20)}) rotate(${n(d * 40)})" d="M0 -14 Q11 2 0 10 Q-11 2 0 -14Z" fill="${i % 3 ? '#5fb3ea' : '#a6dcfa'}"/>`; }).join('') : '';
  const wob = on ? wave(k, 6) * 6 : 0;
  return `${meadow('#a9cfe4', cloud(130, 86, 1.25) + cloud(300, 60, 1) + cloud(478, 92, 1.3))}
    ${['#ff9a9a', '#ffd98a', '#a5e294', '#9ad2f7', '#cdb5f6'].map((c, i) => `<path d="M${40 + i * 13} 330 A${260 - i * 13} ${230 - i * 13} 0 0 1 ${560 - i * 13} 330" stroke="${c}" stroke-width="13" fill="none" opacity=".75"/>`).join('')}
    <ellipse cx="130" cy="350" rx="300" ry="70" fill="#a9df8f"/><ellipse cx="500" cy="360" rx="280" ry="80" fill="#99d67e"/><rect y="356" width="600" height="84" fill="#8dce72"/>
    <ellipse cx="300" cy="396" rx="${n(206 + wob)}" ry="34" fill="#4f9fd6"/><ellipse cx="300" cy="392" rx="${n(196 + wob)}" ry="28" fill="#7cc8f5"/><ellipse cx="240" cy="386" rx="46" ry="7" fill="#fff" opacity=".6"/><ellipse cx="300" cy="394" rx="${n(82 - up * 30)}" ry="11" fill="#4f9fd6" opacity=".6"/>
    ${at(290, 398 - up * 92, 0.9, idle(rex({ boots: true, arm: on ? 0.35 + 0.6 * up : 0.15, eye: k > 0 ? 'happy' : 'open', mouth: k > 0 ? 0.35 + 0.35 * up : 0, step: up * 0.7 })))}${drops}${flower(56, 402, C.yellow)}${flower(552, 398, C.pink)}`;
};

export const SCENES = {
  wake: { draw: wake, pose: 0.68, ms: 3400, sounds: [[0.4, 'yawn'], [0.86, 'boing']] },
  teeth: { draw: teeth, pose: 0.45, ms: 3400, sounds: [[0.06, 'brush'], [0.86, 'shine']] },
  breakfast: { draw: breakfast, pose: 0.08, ms: 3800, sounds: [[0.13, 'munch'], [0.44, 'munch'], [0.75, 'munch']] },
  kinder: { draw: kinder, pose: 0.24, ms: 3400, sounds: [[0.02, 'steps'], [0.74, 'boing']] },
  ball: { draw: ball, pose: 0.12, ms: 3800, sounds: [[0, 'bump'], [0.25, 'bump'], [0.5, 'bump'], [0.75, 'bump'], [0.98, 'bump']] },
  lunch: { draw: lunch, pose: 0, ms: 3800, sounds: [[0.13, 'munch'], [0.44, 'munch'], [0.75, 'munch']] },
  nap: { draw: nap, pose: 1, ms: 3800, sounds: [[0.05, 'yawn'], [0.4, 'snore'], [0.72, 'snore']] },
  puddles: { draw: puddles, pose: 0.43, ms: 3600, sounds: [[0, 'boing'], [0.33, 'splash'], [0.66, 'splash'], [0.98, 'splash']] },
  dinner: { draw: dinner, pose: 0, ms: 3800, sounds: [[0.13, 'munch'], [0.44, 'munch'], [0.75, 'munch']] },
  bath: { draw: bath, pose: 0.42, ms: 3600, sounds: [[0, 'splash'], [0.3, 'bubbles'], [0.6, 'splash']] },
  story: { draw: story, pose: 0.4, ms: 3800, sounds: [[0.05, 'page'], [0.42, 'page'], [0.2, 'shine'], [0.6, 'shine']] },
  bed: { draw: bed, pose: 1, ms: 4000, sounds: [[0.02, 'yawn'], [0.52, 'snore'], [0.78, 'snore']] },
};
