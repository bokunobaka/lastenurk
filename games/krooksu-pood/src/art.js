// Drawings for Krooksu pood, as SVG strings in the books' flat pastel style: no outlines, a darker shade underneath,
// white highlights, pink cheeks. Krooks is Numbrirada's, in a shopkeeper's hat and apron.
import { C, star5 } from '../../tahejaht/src/art.js';
export { C, star5 };
const ink = C.ink;
const F = { g: '#7ccf6a', d: '#4f9e45', belly: '#d8f5b8' };
export const svg = (inner, viewBox) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`;

// ---------- Krooks: about 320 wide, eyes at y = -200, the counter's edge at y = 70. mood: happy | yay | hmm ----------
export function krooks(mood = 'happy') {
  const eye = (cx) => {
    if (mood === 'yay') return `<circle cx="${cx}" cy="-150" r="50" fill="${F.g}"/><path d="M${cx - 24} -146 q24 -28 48 0" stroke="${ink}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
    const dx = mood === 'hmm' ? 0 : 6, dy = mood === 'hmm' ? 8 : 4;
    return `<circle cx="${cx}" cy="-150" r="50" fill="${F.g}"/><circle cx="${cx}" cy="-150" r="37" fill="#fff"/>
      <circle cx="${cx + dx}" cy="${-150 + dy}" r="19" fill="${ink}"/><circle cx="${cx + dx - 6}" cy="${-157 + dy}" r="7" fill="#fff"/>
      <ellipse cx="${cx}" cy="-150" rx="40" ry="0" fill="${F.g}"><animate attributeName="ry" values="0;0;40;0" keyTimes="0;.93;.965;1" dur="4.4s" repeatCount="indefinite"/></ellipse>`;
  };
  const mouth =
    mood === 'yay'
      ? `<path d="M-62 -66 Q0 -6 62 -66 Q0 -46 -62 -66Z" fill="#ff7a9a" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/>`
      : mood === 'hmm'
        ? `<path d="M-34 -56 Q0 -44 34 -56" stroke="${ink}" stroke-width="8" fill="none" stroke-linecap="round"/>`
        : `<path d="M-62 -66 Q0 -22 62 -66" stroke="${ink}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  return `
    <ellipse cx="0" cy="90" rx="140" ry="100" fill="${F.g}"/>
    <path d="M-86 6 H86 L112 190 H-112Z" fill="#fff"/><path d="M-86 6 H86 L89 26 H-89Z" fill="${C.red}"/>
    <ellipse cx="0" cy="-66" rx="156" ry="96" fill="${F.g}"/>
    <ellipse cx="0" cy="-20" rx="120" ry="40" fill="${F.belly}" opacity=".5"/>
    ${eye(-72)}${eye(72)}
    <circle cx="-112" cy="-62" r="17" fill="#ffb3c6"/><circle cx="112" cy="-62" r="17" fill="#ffb3c6"/>
    <circle cx="-14" cy="-96" r="4" fill="${F.d}"/><circle cx="14" cy="-96" r="4" fill="${F.d}"/>
    ${mouth}
    <path d="M0 24 L-36 6 V44Z M0 24 L36 6 V44Z" fill="${C.red}"/><circle cx="0" cy="25" r="11" fill="${C.redD}"/>
    <g transform="translate(0 -158)"><path d="M-40 -6 V-44 Q0 -56 40 -44 V-6Z" fill="${C.yellow}"/><path d="M-40 -24 V-8 H40 V-24 Q0 -32 -40 -24Z" fill="${C.red}"/><ellipse cx="0" cy="-5" rx="66" ry="12" fill="#ffe59a"/><path d="M-66 -5 a66 12 0 0 0 132 0 a66 8 0 0 1 -132 0" fill="${C.yellowD}"/></g>`;
}
export const HANDS = 118; // his hands on the edge of the counter, left and right of his middle
export const hand = (fill = F.g, s = 1) =>
  `<g transform="scale(${s})"><ellipse cx="0" cy="-8" rx="27" ry="20" fill="${fill}"/><circle cx="-18" cy="5" r="10" fill="${fill}"/><circle cx="0" cy="9" r="10" fill="${fill}"/><circle cx="18" cy="5" r="10" fill="${fill}"/><path d="M-9 4 v7 M9 4 v7" stroke="#000" stroke-opacity=".12" stroke-width="3" stroke-linecap="round"/></g>`;

// ---------- money ----------
// 1 € silver with a gold rim, 2 € gold with a silver rim and bigger, as the real coins; 5 € a small grey-green note
// (a toy one: only the number, the dots and an arch). Every piece also carries its value as dots
// (on the coins' rims: right under the number a single dot would make the 1 an exclamation mark).
export const SIZE = { 1: [88, 88], 2: [100, 100], 5: [150, 92] };
export const TINT = { 1: ['#f3b93f', '#c98d1c'], 2: ['#8fa3c4', '#647aa0'], 5: ['#7fb59a', '#548b70'] };
const dots = (n, y, r, gap, fill) => Array.from({ length: n }, (_, i) => `<circle cx="${(i - (n - 1) / 2) * gap}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
export function money(v) {
  if (v === 5)
    return `<rect x="-75" y="-41" width="150" height="88" rx="9" fill="#6f9582"/><rect x="-75" y="-46" width="150" height="88" rx="9" fill="#b7d0c2"/>
      <rect x="-68" y="-39" width="136" height="74" rx="5" fill="#d3e3d9"/>
      <path d="M41 29 V6 a11 11 0 0 1 22 0 V29 h-6 V7 a5 5 0 0 0 -10 0 V29Z" fill="#a5c4b4"/>
      <circle cx="-50" cy="-22" r="8" fill="#a5c4b4"/>
      <text class="num" x="0" y="8" text-anchor="middle" font-size="58" fill="#3f6b57">5</text>${dots(5, 23, 5.5, 16, '#3f6b57')}`;
  const two = v === 2, r = two ? 50 : 45, i = two ? 34 : 29;
  const [rim, rimD, mid, midD, ch] = two ? ['#cfd6e2', '#97a3ba', '#ffd873', '#e3ae35', '#7a4f08'] : ['#f7c653', '#c98d1c', '#e3e8f0', '#b6bfd0', '#4d587a'];
  return `<circle cy="5" r="${r}" fill="${rimD}"/><circle r="${r}" fill="${rim}"/>
    <circle r="${i + 2.5}" fill="${midD}"/><circle cy="1.5" r="${i}" fill="${mid}"/>
    <path d="M${-r * 0.62} ${-r * 0.62} A${r * 0.88} ${r * 0.88} 0 0 1 ${r * 0.1} ${-r * 0.87}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/>
    <text class="num" y="${two ? 18 : 16}" text-anchor="middle" font-size="${two ? 54 : 47}" fill="${ch}">${v}</text>${dots(v, two ? 43 : 37.5, 5.5, 18, two ? '#475a80' : '#8f5c06')}`;
}
// where a piece of money goes in an exact round
export const place = `<circle r="47" fill="#fff" fill-opacity=".55" stroke="#c39a62" stroke-width="5" stroke-dasharray="12 9"/>`;

// ---------- price tags ----------
export const TAG = [['#ff8fa8', '#d95f7f'], ['#6bb8ec', '#3f8fc6'], ['#b99af0', '#8a6cc9']];
// a card that stands on the counter; with dots (rounds without rings) it is higher. Bottom middle at (0, 0).
export function tag(p, k, withDots) {
  const [c, d] = TAG[k], w = 104, h = withDots ? (p > 10 ? 104 : p > 5 ? 90 : 76) : 54;
  let ds = '';
  if (withDots)
    for (let i = 0; i < p; i++) {
      const row = Math.floor(i / 5), n = Math.min(5, p - row * 5);
      ds += `<circle cx="${((i % 5) - (n - 1) / 2) * 17}" cy="${-h + 60 + row * 15}" r="6" fill="${d}"/>`;
    }
  return `<rect x="${-w / 2}" y="${-h + 5}" width="${w}" height="${h}" rx="13" fill="${d}"/><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="13" fill="#fff"/>
    <path d="M${-w / 2} ${-h + 46} V${-h + 13} a13 13 0 0 1 13 -13 h${w - 26} a13 13 0 0 1 13 13 V${-h + 46}Z" fill="${c}"/>
    ${withDots ? '' : `<rect x="${-w / 2}" y="${-h + 38}" width="${w}" height="${h - 38}" rx="13" fill="${c}"/>`}
    <text class="num" y="${-h + 39}" text-anchor="middle" font-size="42" fill="#fff">${p} €</text>${ds}`;
}

// ---------- the shop ----------
export function awning(W, h) {
  const n = Math.round(W / 74), w = W / n;
  let o = `<rect width="${W}" height="${h}" fill="#fff"/>`;
  for (let i = 0; i < n; i++) o += `<path d="M${i * w} 0 h${w} V${h} a${w / 2} ${w * 0.32} 0 0 1 ${-w} 0Z" fill="${i % 2 ? '#fff' : C.green}"/><path d="M${i * w} ${h} a${w / 2} ${w * 0.32} 0 0 0 ${w} 0 v-7 a${w / 2} ${w * 0.32} 0 0 1 ${-w} 0Z" fill="${i % 2 ? '#e3ecd8' : C.greenD}" opacity=".8"/>`;
  return o;
}
// a string of flags, one per customer; served ones are coloured
export function flags(n, have, w) {
  const cols = [C.red, C.yellow, C.blue, C.pink, C.purple, C.orange], y = (x) => 22 * (1 - (2 * x / w) ** 2);
  let o = `<path d="M${-w / 2} 0 Q0 44 ${w / 2} 0" stroke="#c9ab84" stroke-width="4" fill="none"/>`;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w * 0.94;
    o += `<path class="flag" d="M${x - 17} ${y(x - 17)} L${x + 17} ${y(x + 17)} L${x} ${y(x) + 38}Z" fill="${i < have ? cols[i % 6] : '#fff'}" stroke="${i < have ? cols[i % 6] : '#e6d6bb'}" stroke-width="4" stroke-linejoin="round"/>`;
  }
  return o;
}
// jars and boxes on a shelf behind the counter; the shelf's top edge at y = 0
export function shelf(w) {
  const things = [
    (x) => `<path d="M${x - 20} -46 h40 q6 0 6 8 V-6 q0 6 -6 6 h-40 q-6 0 -6 -6 V-38 q0 -8 6 -8Z" fill="#fff" opacity=".8"/><path d="M${x - 24} -26 h48 V-6 q0 4 -4 4 h-40 q-4 0 -4 -4Z" fill="${C.pink}" opacity=".75"/><rect x="${x - 20}" y="-56" width="40" height="12" rx="5" fill="${C.redD}" opacity=".7"/>`,
    (x) => `<rect x="${x - 28}" y="-40" width="56" height="40" rx="5" fill="${C.blue}" opacity=".65"/><rect x="${x - 28}" y="-26" width="56" height="12" fill="#fff" opacity=".7"/>`,
    (x) => `<path d="M${x - 18} -50 h36 v44 q0 6 -6 6 h-24 q-6 0 -6 -6Z" fill="${C.yellow}" opacity=".75"/><rect x="${x - 21}" y="-60" width="42" height="12" rx="5" fill="${C.orangeD}" opacity=".7"/>`,
    (x) => `<path d="M${x - 24} 0 L${x - 18} -30 H${x + 18} L${x + 24} 0Z" fill="${C.orangeD}" opacity=".6"/><path d="M${x} -30 q-22 -10 -20 -30 q20 2 20 30 q0 -30 20 -34 q2 24 -20 34" fill="${C.green}" opacity=".8"/>`,
  ];
  let o = `<rect x="${-w / 2}" y="0" width="${w}" height="12" rx="6" fill="#d9b583"/><rect x="${-w / 2 + 8}" y="9" width="${w - 16}" height="5" rx="2" fill="#b98f5b" opacity=".5"/>`;
  const n = Math.floor(w / 78);
  for (let i = 0; i < n; i++) o += things[i % 4]((i - (n - 1) / 2) * 76);
  return o;
}
// the counter: a light top to put things on, with a rounded edge towards the wall
export const counter = (W, y, H) => `<rect x="-20" y="${y}" width="${W + 40}" height="${H - y + 40}" fill="#efcd9b"/><rect x="-20" y="${y}" width="${W + 40}" height="10" fill="#f9e2bd"/>
  <path d="M0 ${y + 70} H${W} M0 ${y + 200} H${W} M0 ${y + 340} H${W} M0 ${y + 500} H${W}" stroke="#e2ba82" stroke-width="4" opacity=".6"/>`;
// the mat the money goes on
export const mat = (w, h) => `<rect x="${-w / 2}" y="${-h / 2 + 5}" width="${w}" height="${h}" rx="26" fill="#a8cf95"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="26" fill="#cdeabc"/>
  <rect x="${-w / 2 + 9}" y="${-h / 2 + 9}" width="${w - 18}" height="${h - 18}" rx="19" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="14 10" opacity=".9"/>`;
export const purse = (w, h) => `<rect x="${-w / 2}" y="${-h / 2 + 7}" width="${w}" height="${h}" rx="34" fill="#9c4b5f"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="34" fill="#c96a80"/>
  <rect x="${-w / 2 + 10}" y="${-h / 2 + 10}" width="${w - 20}" height="${h - 20}" rx="25" fill="#7d3a4d"/><rect x="${-w / 2 + 10}" y="${-h / 2 + 15}" width="${w - 20}" height="${h - 25}" rx="25" fill="#8d4558"/>
  <rect x="${-w / 2 + 26}" y="${-h / 2 - 5}" width="${w - 52}" height="11" rx="5.5" fill="${C.yellow}"/><circle cx="-9" cy="${-h / 2 - 7}" r="11" fill="${C.yellow}"/><circle cx="10" cy="${-h / 2 - 7}" r="11" fill="${C.yellowD}"/>`;
export const till = (w, h) => `<rect x="${-w / 2}" y="${-h / 2 + 7}" width="${w}" height="${h}" rx="16" fill="#5f7a9c"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="16" fill="#8fabcc"/>
  <rect x="${-w / 2 + 11}" y="${-h / 2 + 11}" width="${w - 22}" height="${h - 22}" rx="10" fill="#4f688a"/><rect x="${-w / 2 + 11}" y="${-h / 2 + 17}" width="${w - 22}" height="${h - 28}" rx="10" fill="#5f7a9c"/>
  <rect x="-44" y="${h / 2 - 7}" width="88" height="10" rx="5" fill="#dfe8f3"/>`;

// what the customer thinks of: a big and a small pile of money, the wanted one in colour with a tick
export function piles(want) {
  const pile = (x, n, on) => {
    let o = '';
    for (let i = 0; i < n; i++) o += `<ellipse cx="${x}" cy="${-i * 11 + 4}" rx="27" ry="10" fill="${on ? C.yellowD : '#d2cddd'}"/><ellipse cx="${x}" cy="${-i * 11}" rx="27" ry="10" fill="${on ? C.yellow : '#e8e4ef'}"/>`;
    return o + (on ? `<g transform="translate(${x} ${-n * 11 - 16})"><circle r="15" fill="${C.green}"/><path d="M-7 0 L-2 6 L8 -6" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>` : '');
  };
  return `<g transform="translate(0 40)">${pile(-38, 6, want === 'more')}${pile(38, 2, want === 'less')}</g>`;
}
// what the customer thinks of when the purse decides: the purse itself and a tick
export const smallPurse = (n) => `<g transform="translate(0 6)"><rect x="-52" y="-24" width="104" height="58" rx="20" fill="#c96a80"/><rect x="-46" y="-32" width="92" height="12" rx="6" fill="${C.yellow}"/><circle cx="-7" cy="-36" r="8" fill="${C.yellow}"/><circle cx="7" cy="-36" r="8" fill="${C.yellowD}"/><text class="num" y="20" text-anchor="middle" font-size="36" fill="#fff">${n} €</text></g>`;
export const bubble = (w, h) => `<path d="M${w / 2 - 34} ${h / 2 - 22} L${w / 2 + 26} ${h / 2 + 16} L${w / 2 - 70} ${h / 2 - 6}Z" fill="#fff"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="34" fill="#fff"/>`;

export const cloud = `<ellipse cx="-34" cy="0" rx="40" ry="28" fill="#aebfd6"/><ellipse cx="30" cy="2" rx="46" ry="30" fill="#aebfd6"/><ellipse cx="0" cy="-18" rx="40" ry="32" fill="#c3d1e4"/>`;
export const note = (c) => `<ellipse cx="-8" cy="14" rx="10" ry="7.5" fill="${c}" transform="rotate(-20 -8 14)"/><path d="M0 12 V-22 q12 4 14 16" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
export const drop = `<path d="M0 -12 C6 -2 9 2 9 7 A9 9 0 0 1 -9 7 C-9 2 -6 -2 0 -12Z" fill="${C.blue}"/>`;
