// The band, as SVG strings in the books' flat pastel style. The dinosaurs follow the old 2D drawings of the books (as in
// Leia paar), each with an instrument. Feet stand at y = 0. Parts that move have a class and a pivot (data-p="x y"):
// .head .tail .wingL .wingR .plate .drum; stage.js turns them. Faces come three times (.f-idle .f-sing .f-hmm) and the
// class of the dinosaur (sing | hmm) picks one, so nothing is redrawn while the music plays.
import { PLATES, TOKENS, WHO, colourOf, darkOf } from './band.js';

export const ink = '#3b2e5a';
const GOLD = '#ffc94a', GOLD_D = '#d99a1c', GOLD_L = '#ffe59a';
export const svg = (inner, viewBox) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`;

const D = {
  rex: { body: '#7ccf6a', dark: '#4f9e45', belly: '#fff1b8', spot: '#5fb552' },
  tipi: { body: '#7cc4f0', dark: '#3f8fc4', belly: '#d8efff', frill: '#ff9fc8', horn: '#fff6e0', spot: '#5aa9dd' },
  stella: { body: '#b99af0', dark: '#7d5cc4', belly: '#ece2ff', plate: '#ff8fbf', plate2: '#ffb3d1', spot: '#a283e0' },
  anki: { body: '#ffb15c', dark: '#d9822b', belly: '#ffe3bf', armor: '#e08f3a', stud: '#ffd29a', club: '#c06a1c' },
  pteri: { body: '#ff9fc8', dark: '#d9608f', belly: '#ffe0ee', wing: '#ffc6df', crest: '#ff7aa8', beak: '#ffd36b' },
  bruuno: { body: '#ffd36b', dark: '#c98a1f', belly: '#fff3c9', spot: '#f2a93b' },
};

export const star5 = (cx, cy, r, fill, extra = '') => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.46 : r;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${fill}" stroke="${fill}" stroke-width="${r * 0.18}" stroke-linejoin="round" ${extra}/>`;
};
// a note, its head at (0, 0)
export const noteShape = (fill, two = false) =>
  two
    ? `<g fill="${fill}"><ellipse rx="11" ry="8.5" transform="rotate(-20)"/><ellipse cx="34" cy="-6" rx="11" ry="8.5" transform="rotate(-20 34 -6)"/><path d="M6 -2 V-44 L45 -52 V-8 H39 V-38 L12 -32 V-2Z"/></g>`
    : `<g fill="${fill}"><ellipse rx="12" ry="9" transform="rotate(-20)"/><path d="M6 -2 V-46 C10 -34 28 -34 22 -14 C22 -24 16 -28 12 -28 V-2Z"/></g>`;

const eyeBall = (x, y, r, dx = 0.25, dy = 0.1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="#fff"/><circle cx="${x + r * dx}" cy="${y + r * dy}" r="${r * 0.62}" fill="#2b1d3a"/><circle cx="${x + r * (dx - 0.2)}" cy="${y + r * (dy - 0.35)}" r="${r * 0.25}" fill="#fff"/>`;
const cheek = (x, y, r, o = 0.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff8fa8" opacity="${o}"/>`;
// eye [x, y, r], cheek [x, y, r], the shut mouth as a path, the singing mouth as an ellipse [x, y, rx, ry], small o for "hmm" [x, y]
function face(c, { eye: [x, y, r], ch, shut, open, hmm, skin }) {
  const w = r * 0.24;
  const mouth = (d) => `<path d="${d}" stroke="${c.dark}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  return `<g class="f-idle">${eyeBall(x, y, r)}<g class="blink"><ellipse cx="${x}" cy="${y}" rx="${r * 1.12}" ry="${r * 1.27}" fill="${skin || c.body}"/><path d="M${x - r} ${y + 2} q${r} ${r * 0.7} ${2 * r} 0" stroke="${ink}" stroke-width="${w}" fill="none" stroke-linecap="round"/></g>${cheek(...ch)}${shut ? mouth(shut) : ''}</g>
    <g class="f-sing"><path d="M${x - r} ${y + r * 0.45} q${r} ${-r * 1.5} ${2 * r} 0" stroke="${ink}" stroke-width="${w * 1.25}" fill="none" stroke-linecap="round"/>${cheek(ch[0], ch[1], ch[2] * 1.35, 0.75)}${
      open ? `<ellipse cx="${open[0]}" cy="${open[1]}" rx="${open[2]}" ry="${open[3]}" fill="#8c2f4e"/><ellipse cx="${open[0]}" cy="${open[1] + open[3] * 0.45}" rx="${open[2] * 0.62}" ry="${open[3] * 0.42}" fill="#ff8fa8"/>` : ''
    }</g>
    <g class="f-hmm">${eyeBall(x, y, r, 0.12, -0.38)}<path d="M${x - r} ${y - r * 1.65} q${r} ${-r * 0.7} ${2 * r} ${r * 0.25}" stroke="${c.dark}" stroke-width="${w * 1.2}" fill="none" stroke-linecap="round"/>${cheek(...ch)}${hmm ? mouth(`M${hmm[0] - 11} ${hmm[1] + 2} q6 -8 11 -2 t11 -2`) : ''}</g>`;
}

const rex = () => {
  const c = D.rex;
  return `<path class="tail" data-p="-40 -120" d="M-30 -150 C-110 -140 -160 -90 -195 -36 C-140 -66 -90 -80 -20 -92 Z" fill="${c.body}"/>
    <ellipse cx="-30" cy="-60" rx="30" ry="48" fill="${c.dark}"/><ellipse cx="-26" cy="-9" rx="34" ry="11" fill="${c.dark}"/>
    <ellipse cx="0" cy="-125" rx="62" ry="78" fill="${c.body}"/><ellipse cx="22" cy="-112" rx="36" ry="58" fill="${c.belly}"/>
    <path d="M-2 -140 Q22 -132 54 -140 M-6 -112 Q22 -104 56 -112 M0 -84 Q22 -76 50 -84" stroke="#f1d98a" stroke-width="3" fill="none"/>
    <circle cx="-34" cy="-150" r="9" fill="${c.spot}"/><circle cx="-44" cy="-120" r="6" fill="${c.spot}"/>
    <ellipse cx="18" cy="-55" rx="30" ry="48" fill="${c.body}"/><ellipse cx="28" cy="-9" rx="36" ry="11" fill="${c.body}"/>
    <circle cx="58" cy="-8" r="4" fill="#fff"/><circle cx="48" cy="-4" r="4" fill="#fff"/>
    <g class="head" data-p="10 -180">
      ${[[-16, -238, -52], [6, -260, -32], [34, -272, -10]].map(([x, y, a]) => `<path d="M-12 6 L0 -20 L12 6 Z" transform="translate(${x} ${y}) rotate(${a})" fill="${c.dark}"/>`).join('')}
      <ellipse cx="45" cy="-222" rx="68" ry="55" fill="${c.body}"/><ellipse cx="95" cy="-205" rx="50" ry="37" fill="${c.body}"/>
      <circle cx="130" cy="-222" r="4" fill="${c.dark}"/>
      ${face(c, { eye: [48, -240, 17], ch: [70, -204, 11], shut: 'M76 -190 Q106 -172 138 -194', open: [112, -188, 20, 17], hmm: [110, -186] })}
      <path class="f-idle" d="M86 -184 l5 9 l5 -8 Z M102 -180 l5 9 l5 -8 Z M118 -183 l5 8 l4 -9 Z" fill="#fff"/></g>
    <path d="M112 -118 L142 -158" stroke="#5a4a80" stroke-width="13" stroke-linecap="round"/><circle cx="150" cy="-168" r="19" fill="#cfd3e6"/><path d="M137 -181 L163 -155 M133 -169 L149 -153 M151 -185 L167 -169" stroke="#9aa0bd" stroke-width="3" stroke-linecap="round"/>
    <path d="M35 -150 L88 -148 L112 -122" stroke="${c.dark}" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M35 -152 L88 -150 L112 -124" stroke="${c.body}" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
};

const tipi = () => {
  const c = D.tipi;
  const dots = Array.from({ length: 9 }, (_, k) => {
    const a = (-150 + k * 22) * (Math.PI / 180);
    return `<circle cx="${(95 + Math.cos(a) * 64).toFixed(1)}" cy="${(-125 + Math.sin(a) * 64).toFixed(1)}" r="6" fill="${c.horn}"/>`;
  }).join('');
  return `<path class="tail" data-p="-90 -76" d="M-90 -100 C-140 -98 -166 -80 -178 -50 C-150 -62 -120 -62 -85 -60 Z" fill="${c.body}"/>
    <rect x="-80" y="-74" width="34" height="74" rx="14" fill="${c.dark}"/><rect x="50" y="-70" width="34" height="70" rx="14" fill="${c.dark}"/>
    <ellipse cx="-5" cy="-98" rx="105" ry="62" fill="${c.body}"/><ellipse cx="0" cy="-64" rx="80" ry="24" fill="${c.belly}"/>
    <circle cx="-50" cy="-120" r="10" fill="${c.spot}"/><circle cx="-20" cy="-138" r="8" fill="${c.spot}"/><circle cx="-70" cy="-92" r="7" fill="${c.spot}"/>
    <rect x="-52" y="-74" width="36" height="74" rx="14" fill="${c.body}"/><rect x="74" y="-70" width="36" height="70" rx="14" fill="${c.body}"/>
    <circle cx="-26" cy="-6" r="4" fill="#fff"/><circle cx="100" cy="-6" r="4" fill="#fff"/>
    <g class="head" data-p="70 -100">
      <circle cx="95" cy="-125" r="72" fill="${c.frill}"/><circle cx="95" cy="-125" r="54" fill="#ffb8d6"/>${dots}
      <path d="M120 -140 Q132 -192 160 -210 Q150 -172 142 -136 Z" fill="${c.horn}"/><path d="M146 -134 Q166 -180 194 -192 Q178 -160 164 -128 Z" fill="${c.horn}"/>
      <ellipse cx="138" cy="-100" rx="56" ry="46" fill="${c.body}"/>
      <path d="M176 -120 Q186 -140 184 -152 Q194 -136 190 -116 Z" fill="${c.horn}"/>
      ${face(c, { eye: [140, -114, 13], ch: [160, -86, 11], hmm: null })}
      <g transform="translate(186 -92) rotate(-12)">${trumpet()}</g></g>`;
};
// mouthpiece at (0, 0), pointing right
const trumpet = () => `<rect x="-6" y="-7" width="10" height="14" rx="4" fill="${GOLD_D}"/><path d="M0 0 H74" stroke="${GOLD}" stroke-width="9" stroke-linecap="round"/>
  <path d="M22 0 C10 26 66 26 56 0" stroke="${GOLD_D}" stroke-width="7" fill="none"/>${[28, 39, 50].map((x) => `<rect x="${x - 4}" y="-17" width="8" height="26" rx="3" fill="${GOLD_L}"/><circle cx="${x}" cy="-18" r="5" fill="${GOLD_D}"/>`).join('')}
  <path d="M66 -5 C84 -6 94 -16 100 -30 V30 C94 16 84 6 66 5Z" fill="${GOLD}"/><ellipse cx="101" cy="0" rx="9" ry="31" fill="${GOLD_D}"/><ellipse cx="102" cy="0" rx="5" ry="24" fill="#a8730f"/>`;

// small Stella: one note for the whole of her, but her plates already shine in the colours of the xylophone
const stella = () => {
  const c = D.stella, cols = ['1', '2', '3', '4', '5', '6'].map((k) => PLATES[k]);
  const plates = cols.map(([, col, dark], k) => {
    const x = -86 + k * 32, yt = -110 - 68 * Math.sqrt(Math.max(0, 1 - ((x + 10) / 105) ** 2)), h = 34 + Math.sin((k / 5) * Math.PI) * 26;
    return `<g class="plate" data-p="${x} ${yt.toFixed(1)}"><path d="M${x - 16} ${(yt + 22).toFixed(1)} L${x - 14} ${(yt - h * 0.45).toFixed(1)} L${x} ${(yt - h).toFixed(1)} L${x + 14} ${(yt - h * 0.45).toFixed(1)} L${x + 16} ${(yt + 22).toFixed(1)} Z" fill="${col}" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/></g>`;
  }).join('');
  return `<g class="tail" data-p="-90 -80"><path d="M-80 -100 C-130 -98 -170 -80 -196 -56 C-160 -64 -130 -64 -80 -62 Z" fill="${c.body}"/>
      <path d="M-180 -62 L-204 -98 L-170 -68 Z M-162 -66 L-174 -104 L-152 -70 Z" fill="${D.anki.stud}"/></g>
    <rect x="-74" y="-84" width="38" height="84" rx="15" fill="${c.dark}"/><rect x="56" y="-64" width="32" height="64" rx="13" fill="${c.dark}"/>
    ${plates}
    <ellipse cx="-10" cy="-110" rx="105" ry="68" fill="${c.body}"/><ellipse cx="-4" cy="-72" rx="78" ry="24" fill="${c.belly}"/>
    <circle cx="-40" cy="-130" r="9" fill="${c.spot}"/><circle cx="10" cy="-140" r="7" fill="${c.spot}"/><circle cx="-60" cy="-100" r="7" fill="${c.spot}"/>
    <rect x="-48" y="-84" width="38" height="84" rx="15" fill="${c.body}"/><rect x="78" y="-64" width="32" height="64" rx="13" fill="${c.body}"/>
    <circle cx="-22" cy="-6" r="4" fill="#fff"/><circle cx="102" cy="-6" r="4" fill="#fff"/>
    <g class="head" data-p="80 -110"><path d="M70 -110 Q112 -104 136 -92" stroke="${c.body}" stroke-width="46" fill="none" stroke-linecap="round"/><ellipse cx="148" cy="-90" rx="44" ry="35" fill="${c.body}"/>
      ${face(c, { eye: [150, -100, 12], ch: [150, -76, 9], shut: 'M162 -76 Q174 -66 187 -78', open: [175, -76, 10, 10], hmm: [174, -74] })}</g>`;
};

const drumBody = (x, y, rx, h, col, dark, head = '#fff6e2') => {
  const ry = rx * 0.27, zig = Array.from({ length: 7 }, (_, i) => `${x - rx + (i * rx) / 3} ${(y + ry * Math.sqrt(1 - ((i - 3) / 3) ** 2) + (i % 2 ? h - 5 : 7)).toFixed(1)}`).join(' L');
  return `<path d="M${x - rx} ${y} V${y + h} A${rx} ${ry} 0 0 0 ${x + rx} ${y + h} V${y}Z" fill="${col}"/><path d="M${zig}" stroke="#fff" stroke-width="4" fill="none" stroke-linejoin="round" opacity=".85"/>
    <path d="M${x - rx} ${y + h - 6} V${y + h} A${rx} ${ry} 0 0 0 ${x + rx} ${y + h} V${y + h - 6} A${rx} ${ry} 0 0 1 ${x - rx} ${y + h - 6}Z" fill="${dark}"/>
    <ellipse cx="${x}" cy="${y}" rx="${rx + 3}" ry="${ry + 3}" fill="${dark}"/><ellipse cx="${x}" cy="${y - 1}" rx="${rx - 3}" ry="${ry - 2}" fill="${head}"/>`;
};

const ankiBody = () => {
  const c = D.anki;
  const studs = [[-70, -86], [-36, -98], [0, -102], [36, -98], [70, -86], [-50, -70], [-14, -76], [22, -76], [56, -70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c.stud}"/>`).join('');
  const spikes = [-90, -54, -18, 18, 54, 86].map((x) => `<path d="M${x - 10} -56 L${x} -38 L${x + 10} -56 Z" fill="${c.stud}"/>`).join('');
  return `<g class="tail club" data-p="-86 -50"><path d="M-80 -66 Q-150 -64 -190 -54 L-190 -36 Q-150 -38 -80 -34 Z" fill="${c.body}"/><ellipse cx="-204" cy="-45" rx="30" ry="24" fill="${c.club}"/><circle cx="-212" cy="-53" r="7" fill="${c.stud}"/><circle cx="-194" cy="-38" r="5" fill="${c.stud}"/></g>
    <rect x="-76" y="-50" width="36" height="50" rx="14" fill="${c.dark}"/><rect x="52" y="-50" width="36" height="50" rx="14" fill="${c.dark}"/>
    <ellipse cx="-5" cy="-62" rx="115" ry="52" fill="${c.body}"/><path d="M-118 -60 A113 58 0 0 1 108 -60 Z" fill="${c.armor}"/>${studs}${spikes}
    <ellipse cx="-4" cy="-36" rx="86" ry="16" fill="${c.belly}"/>
    <rect x="-50" y="-50" width="36" height="50" rx="14" fill="${c.body}"/><rect x="76" y="-50" width="36" height="50" rx="14" fill="${c.body}"/>
    <circle cx="-24" cy="-5" r="4" fill="#fff"/><circle cx="102" cy="-5" r="4" fill="#fff"/>
    <g class="head" data-p="90 -60"><ellipse cx="126" cy="-66" rx="46" ry="37" fill="${c.body}"/><path d="M90 -88 Q126 -114 162 -86 Q126 -98 90 -88 Z" fill="${c.armor}"/>
      ${face(c, { eye: [130, -74, 12], ch: [134, -50, 9], shut: 'M142 -50 Q154 -40 167 -52', open: [154, -50, 10, 10], hmm: [154, -48] })}</g>`;
};
const bigDrum = (x) => `<g class="drum" data-tok="a" data-p="${x} -30">${drumBody(x, -62, 56, 46, '#ff8080', '#c94f5c')}</g>`;
const anki = () => `${bigDrum(-206)}${ankiBody()}`;

const pteri = () => {
  const c = D.pteri;
  return `<g transform="translate(0 -92)">
    <path class="wingL" data-p="-14 0" d="M-12 -5 Q-80 -80 -150 -46 Q-96 -22 -30 26 Z" fill="${c.wing}" stroke="${c.dark}" stroke-width="3" stroke-linejoin="round"/>
    <path class="wingR" data-p="14 0" d="M12 -5 Q80 -80 150 -46 Q96 -22 30 26 Z" fill="${c.wing}" stroke="${c.dark}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-8 46 L-12 62 M8 46 L12 62" stroke="${c.dark}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="0" cy="14" rx="27" ry="39" fill="${c.body}"/><ellipse cx="4" cy="22" rx="16" ry="25" fill="${c.belly}"/>
    <g class="head" data-p="0 -20"><path d="M-8 -66 L-62 -98 L-2 -42 Z" fill="${c.crest}"/><circle cx="6" cy="-50" r="30" fill="${c.body}"/>
      <path d="M28 -60 L78 -42 L28 -34 Z" fill="${c.beak}"/>
      ${face(c, { eye: [12, -57, 10.5], ch: [18, -36, 7], hmm: null })}
      <g transform="translate(66 -40) rotate(28)">${flute()}</g></g></g>`;
};
// mouthpiece at (0, 0), pointing right
const flute = () => `<rect x="-8" y="-8" width="92" height="16" rx="8" fill="#e8edf8"/><rect x="-8" y="1" width="92" height="7" rx="3.5" fill="#b9c2dd"/><rect x="8" y="-8" width="6" height="16" fill="#9aa6c8"/>${[28, 42, 56, 70].map((x) => `<circle cx="${x}" cy="-1" r="3.6" fill="#5a6796"/>`).join('')}`;

const bruuno = () => {
  const c = D.bruuno, spot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.spot}"/>`;
  return `<g transform="scale(1.25) translate(0 -96)">
    <path class="tail" data-p="-56 44" d="M-60 30 C-100 34 -124 54 -118 80 C-100 60 -78 54 -52 56Z" fill="${c.body}"/>
    <rect x="-52" y="30" width="26" height="64" rx="12" fill="${c.dark}"/><rect x="26" y="26" width="26" height="68" rx="12" fill="${c.dark}"/>
    <g class="head" data-p="36 0"><path d="M34 14 C46 -40 58 -76 64 -96" stroke="${c.body}" stroke-width="38" fill="none" stroke-linecap="round"/>
      <circle cx="68" cy="-120" r="17" fill="${c.body}"/><ellipse cx="82" cy="-102" rx="37" ry="27" fill="${c.body}"/>
      ${face(c, { eye: [76, -110, 10.5], ch: [88, -88, 7], hmm: null })}<circle cx="109" cy="-112" r="3" fill="${c.dark}"/>
      <path d="M112 -96 C136 -92 138 -52 112 -40 C98 -34 84 -34 70 -36" stroke="${GOLD_D}" stroke-width="8" fill="none" stroke-linecap="round"/><rect x="105" y="-103" width="11" height="14" rx="4" fill="${GOLD_D}" transform="rotate(12 110 -96)"/></g>
    <g class="horn" data-p="-10 -10"><path d="M-18 -40 C-8 -20 0 20 40 12 C76 4 80 -30 60 -36 C40 -42 24 -26 34 -8" stroke="${GOLD_D}" stroke-width="13" fill="none" stroke-linecap="round" transform="translate(0 3)"/>
      <path d="M-18 -40 C-8 -20 0 20 40 12 C76 4 80 -30 60 -36 C40 -42 24 -26 34 -8" stroke="${GOLD}" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M-28 -36 C-34 -66 -50 -80 -72 -88 L8 -106 C-6 -86 -10 -66 -8 -38Z" fill="${GOLD}"/><ellipse cx="-32" cy="-97" rx="43" ry="16" transform="rotate(-12 -32 -97)" fill="${GOLD_L}"/><ellipse cx="-32" cy="-97" rx="33" ry="10.5" transform="rotate(-12 -32 -97)" fill="#c1851a"/></g>
    <ellipse cx="-4" cy="26" rx="70" ry="42" fill="${c.body}"/><ellipse cx="2" cy="46" rx="54" ry="16" fill="${c.belly}"/>
    ${spot(-32, 8, 10)}${spot(-6, 0, 12)}${spot(22, 12, 8)}${spot(-50, 28, 7)}
    <rect x="-28" y="34" width="26" height="62" rx="12" fill="${c.body}"/><rect x="46" y="30" width="26" height="66" rx="12" fill="${c.body}"/>
    <circle cx="-18" cy="92" r="4" fill="#fff"/><circle cx="58" cy="92" r="4" fill="#fff"/></g>`;
};

// ---------- the big ones: one thing to tap per note ----------
const GAP = 82; // from one plate to the next
export const plateX = (n, i) => (i - (n - 1) / 2) * GAP - 6;
export function bigStella(toks) {
  const c = D.stella, n = toks.length, half = ((n - 1) / 2) * GAP + 44, w = half + 14;
  const plates = toks.map((t, i) => {
    const [, col, dark] = PLATES[t], x = plateX(n, i), k = (i - (n - 1) / 2) / Math.max(1, (n - 1) / 2);
    const base = -152 - 8 * (1 - k * k), h = 160 - i * (54 / Math.max(3, n - 1));
    const y = (v) => (base - h * v).toFixed(1);
    return `<g class="plate" data-tok="${t}" data-p="${x} ${base}"><path d="M${x - 33} ${base + 34} L${x - 31} ${y(0.62)} Q${x - 30} ${y(0.74)} ${x - 22} ${y(0.8)} L${x - 6} ${y(0.97)} Q${x} ${y(1.02)} ${x + 6} ${y(0.97)} L${x + 22} ${y(0.8)} Q${x + 30} ${y(0.74)} ${x + 31} ${y(0.62)} L${x + 33} ${base + 34}Z" fill="${col}" stroke="${dark}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M${x - 20} ${y(0.2)} L${x - 19} ${y(0.6)}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/><text class="num" x="${x + 2}" y="${(base - h * 0.4 + 15).toFixed(1)}" text-anchor="middle" font-size="44" fill="#fff" stroke="${dark}" stroke-width="7" paint-order="stroke">${i + 1}</text></g>`;
  }).join('');
  const leg = (x, col) => `<rect x="${x}" y="-86" width="50" height="86" rx="20" fill="${col}"/>`;
  return `<g class="tail" data-p="${-half + 6} -100"><path d="M${-half + 20} -140 C${-half - 40} -130 ${-half - 74} -100 ${-half - 88} -58 C${-half - 56} -84 ${-half - 20} -80 ${-half + 20} -74 Z" fill="${c.body}"/><path d="M${-half - 74} -82 l-34 -18 l24 40Z M${-half - 62} -100 l-26 -34 l42 18Z" fill="${D.anki.stud}"/></g>
    ${leg(-half + 32, c.dark)}${leg(half - 92, c.dark)}${plates}
    <rect x="${-w}" y="-172" width="${2 * w}" height="132" rx="64" fill="${c.body}"/><path d="M${-w + 40} -48 Q0 -84 ${w - 40} -48 Q0 -30 ${-w + 40} -48Z" fill="${c.belly}"/>
    ${[[-0.6, -120, 13], [-0.2, -106, 9], [0.25, -122, 12], [0.55, -100, 8]].map(([k, y, r]) => `<circle cx="${k * half}" cy="${y}" r="${r}" fill="${c.spot}"/>`).join('')}
    ${leg(-half + 74, c.body)}${leg(half - 50, c.body)}
    ${[-half + 88, -half + 102, half - 30, half - 16].map((x) => `<circle cx="${x}" cy="-6" r="5" fill="#fff"/>`).join('')}
    <g class="head" data-p="${half - 10} -110"><path d="M${half - 14} -114 Q${half + 16} -112 ${half + 44} -106" stroke="${c.body}" stroke-width="70" fill="none" stroke-linecap="round"/><ellipse cx="${half + 58}" cy="-106" rx="56" ry="46" fill="${c.body}"/>
      ${face(c, { eye: [half + 62, -120, 15], ch: [half + 60, -86, 12], shut: `M${half + 76} -88 Q${half + 92} -74 ${half + 107} -90`, open: [half + 90, -86, 12, 12], hmm: [half + 90, -84] })}</g>`;
}
export function bigAnki(toks) {
  const small = toks.includes('k') ? `<g class="drum" data-tok="k" data-p="232 -30">${drumBody(232, -74, 44, 58, '#7cc4f0', '#4f9fd1')}</g>` : '';
  // two maracas crossed in a basket
  const shaker = toks.includes('c')
    ? `<g class="drum" data-tok="c" data-p="348 -20">${[[-1, '#7ccf6a', '#4f9e45'], [1, '#ffd36b', '#d99a1c']].map(([s, col, dark]) => `<g transform="translate(${348 + s * 8} -36) rotate(${s * 20})"><rect x="-6" y="-50" width="12" height="62" rx="6" fill="#fff1d6"/><ellipse cx="0" cy="-74" rx="27" ry="34" fill="${col}"/><path d="M-26 -68 q8 9 13 0 t13 0 t13 0 t13 0" stroke="${dark}" stroke-width="6" fill="none"/><ellipse cx="-9" cy="-90" rx="5" ry="9" fill="#fff" opacity=".6" transform="rotate(20 -9 -90)"/></g>`).join('')}<path d="M306 -46 H390 L380 0 H316Z" fill="#b99af0"/><path d="M306 -46 H390 L387 -32 H309Z" fill="#8a6cc9"/></g>`
    : '';
  return `${bigDrum(-206)}${ankiBody()}${small}${shaker}`;
}

const DRAW = { rex, tipi, stella, anki, pteri, bruuno };
export const dino = (who) => DRAW[who]();
// what each drawing covers: [x, y, w, h], feet at 0
export const BOX = {
  rex: [-190, -292, 366, 296], tipi: [-180, -216, 472, 220], stella: [-206, -240, 400, 244], anki: [-268, -170, 442, 174], pteri: [-152, -196, 304, 200], bruuno: [-152, -292, 326, 296],
};
export const stellaBox = (n) => {
  const half = ((n - 1) / 2) * GAP + 44;
  return [-half - 110, -326, 2 * half + 228, 332];
};
export const ankiBox = (toks) => [-270, -178, toks.includes('c') ? 676 : toks.includes('k') ? 552 : 446, 184];

// ---------- the dots at the top: who sings and when ----------
export function dot(tok, r, i, on) {
  const v = TOKENS[tok], col = colourOf(tok), dark = darkOf(tok);
  if (v.inst === 'boom' || v.inst === 'bongo')
    return `<g class="dot"><rect x="${-r}" y="${-r * 0.8}" width="${2 * r}" height="${1.7 * r}" rx="${r * 0.35}" fill="${v.inst === 'boom' ? '#ff8080' : '#7cc4f0'}"/><ellipse cy="${-r * 0.7}" rx="${r}" ry="${r * 0.34}" fill="#fff6e2" stroke="${v.inst === 'boom' ? '#c94f5c' : '#4f9fd1'}" stroke-width="3"/></g>`;
  if (v.inst === 'shaker') return `<g class="dot"><rect x="${-r * 0.16}" y="0" width="${r * 0.32}" height="${r}" rx="3" fill="#fff1d6"/><ellipse cy="${-r * 0.3}" rx="${r * 0.62}" ry="${r * 0.75}" fill="#7ccf6a"/></g>`;
  return `<g class="dot"><circle r="${r}" fill="${dark}"/><circle cy="${-r * 0.08}" r="${r * 0.9}" fill="${col}"/><ellipse cx="${-r * 0.3}" cy="${-r * 0.42}" rx="${r * 0.28}" ry="${r * 0.16}" fill="#fff" opacity=".7" transform="rotate(-30 ${-r * 0.3} ${-r * 0.42})"/>${v.plate && on ? `<text class="num" y="${r * 0.36}" text-anchor="middle" font-size="${r * 1.15}" fill="#fff" stroke="${dark}" stroke-width="${r * 0.18}" paint-order="stroke">${i}</text>` : ''}</g>`;
}
// ear = listen, hand = your turn (no emoji: they look different on every device)
export const ear = `<g><circle r="40" fill="#fff"/><path d="M-12 14 C-24 4 -24 -26 2 -28 C24 -28 26 -4 14 6 C8 12 10 26 -2 26 C-8 26 -12 22 -12 18" stroke="#e07f5a" stroke-width="7" fill="#ffd8b5" stroke-linecap="round" stroke-linejoin="round"/><path d="M-6 -6 C-6 -18 10 -18 10 -6 C10 0 2 0 2 8" stroke="#e07f5a" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
export const hand = `<g><circle r="40" fill="#fff"/><g transform="translate(2 2)"><path d="M-8 24 C-22 12 -24 2 -20 0 C-16 -2 -12 4 -10 6 V-24 C-10 -31 0 -31 0 -24 V-6 C2 -10 8 -9 8 -4 C11 -8 16 -6 16 -1 C19 -4 23 -2 23 3 C23 16 20 20 17 26Z" fill="#ffd8b5" stroke="#e07f5a" stroke-width="4.5" stroke-linejoin="round"/></g></g>`;

// ---------- the stage ----------
export function backdrop(W, H, floorY) {
  let s = '';
  const rnd = (i) => ((Math.sin(i * 127.1) * 43758.5) % 1 + 1) % 1;
  for (let i = 0; i < 26; i++) s += `<circle cx="${(rnd(i) * W).toFixed(0)}" cy="${(rnd(i + 50) * floorY * 0.7).toFixed(0)}" r="${(1.5 + rnd(i + 90) * 2.5).toFixed(1)}" fill="#fff" opacity="${(0.35 + rnd(i + 20) * 0.5).toFixed(2)}"/>`;
  const hill = (y, h, col, k) => `<path d="M0 ${y} Q${W * 0.18} ${y - h} ${W * (0.38 + k)} ${y - h * 0.25} T${W * 0.72} ${y - h * 0.6} T${W} ${y - h * 0.3} V${H} H0Z" fill="${col}"/>`;
  const vx = W * 0.8;
  return `${s}<path d="M${vx - 130} ${floorY} L${vx - 36} ${floorY - 190} Q${vx} ${floorY - 176} ${vx + 36} ${floorY - 190} L${vx + 140} ${floorY}Z" fill="#8668b8"/><path d="M${vx - 37} ${floorY - 190} Q${vx} ${floorY - 176} ${vx + 37} ${floorY - 190} L${vx + 52} ${floorY - 162} q-12 18 -22 0 q-10 40 -30 6 q-12 24 -26 -2 q-12 14 -24 -8Z" fill="#ff9f7a"/>
    ${hill(floorY - 8, 90, '#5d4a96', 0)}${hill(floorY + 14, 56, '#4f5f9e', 0.08)}
    <rect x="0" y="${floorY}" width="${W}" height="${H - floorY + 4}" fill="#b9764f"/><path d="M0 ${floorY + 5} H${W}" stroke="#d99a6c" stroke-width="10"/>${Array.from({ length: Math.ceil((H - floorY) / 58) }, (_, i) => `<path d="M0 ${floorY + 58 * (i + 1)} H${W}" stroke="#a5653f" stroke-width="4" opacity=".6"/>`).join('')}`;
}
// lamps on a string, across the top
export function lamps(W, y = 4) {
  const n = Math.max(6, Math.round(W / 90)), cols = ['#ff8080', '#ffd36b', '#8edb7c', '#7cc4f0', '#ff9fc8'];
  const at = (i) => [((i + 0.5) / n) * W, y + 26 * Math.sin((((i + 0.5) / n) * Math.PI * 3) % Math.PI)];
  return `<g class="lamps">${Array.from({ length: n }, (_, i) => `<circle cx="${at(i)[0].toFixed(0)}" cy="${(at(i)[1] + 8).toFixed(0)}" r="9" fill="${cols[i % 5]}"/>`).join('')}</g>`;
}
export const podium = (who, w) => `<ellipse cx="0" cy="6" rx="${w}" ry="${w * 0.17}" fill="${WHO[who].dark}"/><ellipse cx="0" cy="-3" rx="${w}" ry="${w * 0.17}" fill="${WHO[who].colour}"/><ellipse cx="0" cy="-4" rx="${w * 0.88}" ry="${w * 0.135}" fill="#fff" opacity=".3"/>`;

// the three on the title screen
export const group = (list) => list.map(([who, x, y, s, cls = '']) => `<g class="${cls}" transform="translate(${x} ${y}) scale(${s})">${dino(who)}</g>`).join('');
