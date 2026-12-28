// Klots the beaver, his log house and the letter blocks, as SVG strings.
import { C, star5 } from '../../tahejaht/src/art.js';
export { C, star5 };
const ink = C.ink;
export const svg = (inner, viewBox) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`;

// Klots: feet at (0, 0), about 240 wide and 300 tall. mood: happy | yay | hmm
export function beaver(mood = 'happy') {
  const B = '#b5794a', D = '#8a5632', L = '#f0cfa2';
  const eyes =
    mood === 'yay'
      ? `<path d="M-46 -190 q14 -18 28 0 M18 -190 q14 -18 28 0" stroke="${ink}" stroke-width="7" fill="none" stroke-linecap="round"/>`
      : `<g ${mood === 'hmm' ? 'transform="translate(5 -4)"' : ''}><circle cx="-32" cy="-190" r="12" fill="${ink}"/><circle cx="-36" cy="-195" r="4.5" fill="#fff"/><circle cx="32" cy="-190" r="12" fill="${ink}"/><circle cx="28" cy="-195" r="4.5" fill="#fff"/></g>
         <g fill="${B}"><ellipse cx="-32" cy="-190" rx="15" ry="0"><animate attributeName="ry" values="0;0;15;0" keyTimes="0;.93;.965;1" dur="4.6s" repeatCount="indefinite"/></ellipse><ellipse cx="32" cy="-190" rx="15" ry="0"><animate attributeName="ry" values="0;0;15;0" keyTimes="0;.93;.965;1" dur="4.6s" repeatCount="indefinite"/></ellipse></g>`;
  const mouth =
    mood === 'hmm'
      ? `<path d="M-12 -138 q12 -8 24 0" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`
      : `<path d="M-22 -146 Q0 ${mood === 'yay' ? -112 : -126} 22 -146Z" fill="#7a2743"/>`;
  const arms =
    mood === 'yay'
      ? `<path d="M-64 -92 C-96 -112 -106 -140 -104 -160" stroke="${D}" stroke-width="28" fill="none" stroke-linecap="round"/><path d="M64 -92 C96 -112 106 -140 104 -160" stroke="${D}" stroke-width="28" fill="none" stroke-linecap="round"/>`
      : `<path d="M-66 -92 C-88 -74 -84 -52 -62 -46" stroke="${D}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M66 -92 C88 -74 84 -52 62 -46" stroke="${D}" stroke-width="26" fill="none" stroke-linecap="round"/>`;
  return `
    <g><animateTransform attributeName="transform" type="rotate" values="0 60 -10;-7 60 -10;0 60 -10" dur="2.2s" repeatCount="indefinite"/>
      <path d="M50 -34 C84 -96 134 -108 144 -78 C152 -46 110 -4 58 -4Z" fill="#7a5a52"/>
      <path d="M72 -30 L118 -84 M92 -20 L138 -62 M72 -58 L108 -22 M96 -84 L132 -46" stroke="#5f443e" stroke-width="4" stroke-linecap="round" opacity=".7"/></g>
    <ellipse cx="0" cy="-66" rx="76" ry="68" fill="${B}"/><ellipse cx="0" cy="-56" rx="50" ry="50" fill="${L}"/>
    <ellipse cx="-38" cy="-6" rx="34" ry="14" fill="${D}"/><ellipse cx="38" cy="-6" rx="34" ry="14" fill="${D}"/>
    ${arms}
    <circle cx="-68" cy="-222" r="17" fill="${D}"/><circle cx="68" cy="-222" r="17" fill="${D}"/>
    <ellipse cx="0" cy="-178" rx="80" ry="68" fill="${B}"/>
    ${eyes}
    <ellipse cx="0" cy="-152" rx="42" ry="28" fill="${L}"/>${mouth}
    ${mood === 'hmm' ? '' : `<path d="M-12 -146 H12 V-126 Q12 -121 7 -121 H-7 Q-12 -121 -12 -126Z" fill="#fff"/><path d="M0 -146 V-122" stroke="#d9d4e6" stroke-width="2.5"/>`}
    <ellipse cx="0" cy="-166" rx="15" ry="10" fill="${ink}"/><ellipse cx="-4" cy="-169" rx="4.5" ry="2.5" fill="#fff" opacity=".7"/>
    <circle cx="-58" cy="-160" r="11" fill="#ff6f91" opacity=".35"/><circle cx="58" cy="-160" r="11" fill="#ff6f91" opacity=".35"/>
    <path d="M-66 -222 C-62 -284 62 -284 66 -222Z" fill="${C.yellow}"/><path d="M24 -264 C52 -254 64 -242 66 -222 H34 C38 -240 34 -254 24 -264Z" fill="${C.yellowD}" opacity=".5"/>
    <path d="M-12 -268 h24 v44 h-24Z" fill="#ffe59a"/><rect x="-82" y="-230" width="164" height="15" rx="7.5" fill="${C.yellowD}"/>`;
}

// The log house, floor in the middle of its bottom edge at (0, 0): `n` pieces in all, `have` of them built.
// The last piece is the roof; the pieces not there yet show as a dashed plan.
export const HOUSE = { w: 170, log: 27 };
export function houseSize(n) {
  return { w: 210, h: (n - 1) * HOUSE.log + 92 };
}
export function housePiece(k, n) {
  const { w, log } = HOUSE;
  const top = -(n - 1) * log;
  if (k === n - 1)
    return `<rect x="30" y="${top - 74}" width="26" height="46" fill="#c98a6a"/><path d="M${-w / 2 - 22} ${top + 6} L0 ${top - 74} L${w / 2 + 22} ${top + 6}Z" fill="${C.red}" stroke="${C.red}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M${-w / 2 - 22} ${top + 6} H${w / 2 + 22}" stroke="${C.redD}" stroke-width="10" stroke-linecap="round"/><circle cx="0" cy="${top - 30}" r="15" fill="#fff6e2"/><path d="M0 ${top - 45} v30 M-15 ${top - 30} h30" stroke="${C.redD}" stroke-width="4"/>`;
  const y = -(k + 1) * log;
  return `<rect x="${-w / 2}" y="${y}" width="${w}" height="${log}" rx="${log / 2}" fill="${k % 2 ? '#c08a58' : '#cd9966'}"/><rect x="${-w / 2 + 8}" y="${y + log - 9}" width="${w - 16}" height="6" rx="3" fill="${C.brownD}" opacity=".35"/>
    <circle cx="${-w / 2 + log / 2}" cy="${y + log / 2}" r="${log / 2 - 3}" fill="${C.tan}"/><circle cx="${w / 2 - log / 2}" cy="${y + log / 2}" r="${log / 2 - 3}" fill="${C.tan}"/><circle cx="${-w / 2 + log / 2}" cy="${y + log / 2}" r="4" fill="#d3a571"/><circle cx="${w / 2 - log / 2}" cy="${y + log / 2}" r="4" fill="#d3a571"/>`;
}
export function house(n, have) {
  const { w, log } = HOUSE;
  const top = -(n - 1) * log;
  const plan = `<path d="M${-w / 2} 0 V${top} L0 ${top - 74} L${w / 2} ${top} V0Z" fill="#fff" fill-opacity=".45" stroke="#9fb9c9" stroke-width="4" stroke-dasharray="9 9" stroke-linejoin="round"/>`;
  const pieces = Array.from({ length: Math.min(have, n) }, (_, k) => `<g class="piece">${housePiece(k, n)}</g>`).join('');
  const done = have >= n ? `<path d="M-22 0 V-52 A22 22 0 0 1 22 -52 V0Z" fill="${C.brownD}"/><circle cx="12" cy="-32" r="4" fill="${C.yellow}"/>` : '';
  return `${have >= n ? '' : plan}${pieces}${done}`;
}

// a wooden letter block, s = its side. Vowels are red, the other letters blue; `still` = a letter that was there from the start
export function block(ch, vowel, s, still = false) {
  const [c, d] = vowel ? ['#ff8080', '#d95858'] : ['#6bb8ec', '#3f8fc6'];
  const h = s / 2, r = s * 0.2, fs = s * 0.78;
  const [bg, edge, fill] = still ? ['#fffaf0', '#e2cfae', vowel ? d : d] : [c, d, '#fff'];
  return `<rect x="${-h}" y="${-h + s * 0.07}" width="${s}" height="${s}" rx="${r}" fill="${edge}"/><rect x="${-h}" y="${-h}" width="${s}" height="${s}" rx="${r}" fill="${bg}"/>
    ${still ? '' : `<rect x="${-h + s * 0.08}" y="${-h + s * 0.08}" width="${s * 0.84}" height="${s * 0.84}" rx="${r * 0.75}" fill="none" stroke="#fff" stroke-width="${s * 0.03}" opacity=".45"/>`}
    <text class="letter" y="${fs * 0.34}" text-anchor="middle" font-size="${fs}" fill="${fill}">${ch}</text>`;
}
// an empty place for a block; with a letter it shows faintly (levels with a guide)
export function slot(s, ch = '', next = false) {
  const h = s / 2, fs = s * 0.78;
  return `<rect class="hole${next ? ' next' : ''}" x="${-h}" y="${-h}" width="${s}" height="${s}" rx="${s * 0.2}"/>
    ${ch ? `<text class="letter" y="${fs * 0.34}" text-anchor="middle" font-size="${fs}" fill="#b9cbd6">${ch}</text>` : ''}`;
}
