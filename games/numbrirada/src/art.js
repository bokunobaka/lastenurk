// Drawings for Numbrirada (the pictures are Tähejaht's: games/tahejaht/src/art.js), as SVG strings in the books'
// flat pastel style: no outlines, a darker shade underneath, white highlights, pink cheeks.
// Every picture fits a 200 × 200 box around (0, 0); the game moves and scales them.
// Krooks the frog is drawn around his middle, about 320 wide and 420 tall, holding the game's card.

export const C = {
  ink: '#3b2e5a', soft: '#7a6488', white: '#fff', red: '#ff7a7a', redD: '#d95858', blue: '#7cc4f0', blueD: '#4f9fd1',
  sky: '#cdeefc', yellow: '#ffd36b', yellowD: '#e0ac2c', green: '#7ccf6a', greenD: '#4f9e45', pink: '#ff9fc8', pinkD: '#e070a2',
  purple: '#b99af0', purpleD: '#8a6cc9', orange: '#ffb15c', orangeD: '#e08f3c', brown: '#b07a4f', brownD: '#8a5a35',
  tan: '#f2cfa8', grey: '#a9a6b8', greyD: '#85829a', snow: '#eef6ff', cream: '#fff6e2',
};
const ink = C.ink;

export const svg = (inner, viewBox) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`;

// ---------- little helpers ----------
const eye = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.38}" fill="#fff"/>`;
const cheek = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff6f91" opacity=".35"/>`;
const smile = (x, y, w = 9, sw = 4) => `<path d="M${x - w} ${y} q${w} ${w * 0.9} ${2 * w} 0" stroke="${ink}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
const shine = (x, y, rx, ry, rot = -35) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#fff" opacity=".6"/>`;
const disc = (fill, r = 92) => `<circle r="${r}" fill="${fill}"/>`;
const star5 = (cx, cy, r, fill, extra = '') => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.46 : r;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${fill}" stroke="${fill}" stroke-width="${r * 0.18}" stroke-linejoin="round" ${extra}/>`;
};
const wheel = (x, y, r = 20) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#d9d4e6"/>`;

// ---------- the pictures ----------
export const PICS = {
  auto: `
    <path d="M-90 22 Q-90 -4 -66 -7 L-46 -9 L-28 -40 Q-22 -50 -10 -50 L30 -50 Q43 -50 50 -41 L70 -11 L82 -8 Q96 -4 96 16 L96 30 Q96 40 86 40 L-82 40 Q-90 40 -90 32Z" fill="${C.red}"/>
    <path d="M-90 20 L96 20 L96 30 Q96 40 86 40 L-82 40 Q-90 40 -90 32Z" fill="${C.redD}" opacity=".45"/>
    <path d="M-36 -11 L-20 -38 Q-17 -43 -11 -43 L3 -43 L3 -11Z" fill="${C.sky}"/>
    <path d="M11 -11 L11 -43 L30 -43 Q37 -43 41 -38 L58 -11Z" fill="${C.sky}"/>
    <rect x="-4" y="-2" width="16" height="5" rx="2.5" fill="${C.redD}"/>
    <circle cx="90" cy="4" r="6" fill="${C.yellow}"/><rect x="-92" y="2" width="8" height="10" rx="3" fill="${C.orange}"/>
    ${shine(-54, -2, 12, 4, 0)}${wheel(-52, 40, 21)}${wheel(58, 40, 21)}`,

  jänes: `
    <path d="M-30 -30 C-40 -70 -36 -100 -22 -100 C-8 -100 -6 -70 -12 -34Z" fill="${C.cream}"/><path d="M-26 -40 C-32 -70 -30 -90 -22 -90 C-14 -90 -14 -70 -16 -42Z" fill="#f7b5c6"/>
    <path d="M30 -30 C40 -70 36 -100 22 -100 C8 -100 6 -70 12 -34Z" fill="${C.cream}"/><path d="M26 -40 C32 -70 30 -90 22 -90 C14 -90 14 -70 16 -42Z" fill="#f7b5c6"/>
    <ellipse cx="0" cy="58" rx="54" ry="38" fill="${C.cream}"/>
    <circle cy="0" r="50" fill="${C.cream}"/>
    <ellipse cx="0" cy="12" rx="6" ry="4.5" fill="#f08aa8"/>
    <path d="M0 16 v8 M0 24 q-8 6 -14 0 M0 24 q8 6 14 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="-6" y="27" width="12" height="9" rx="2" fill="#fff" stroke="#e8dccb" stroke-width="1.5"/>
    <path d="M-24 14 l-24 -4 M-24 20 l-24 4 M24 14 l24 -4 M24 20 l24 4" stroke="#cdbfae" stroke-width="2.5" stroke-linecap="round"/>
    ${eye(-18, -6, 7)}${eye(18, -6, 7)}${cheek(-30, 14)}${cheek(30, 14)}
    <ellipse cx="-26" cy="88" rx="16" ry="9" fill="#efe2cc"/><ellipse cx="26" cy="88" rx="16" ry="9" fill="#efe2cc"/>`,

  kass: `
    <path d="M-60 -20 L-62 -84 L-18 -52Z" fill="${C.orange}"/><path d="M-54 -36 L-56 -70 L-30 -52Z" fill="#f7b5c6"/>
    <path d="M60 -20 L62 -84 L18 -52Z" fill="${C.orange}"/><path d="M54 -36 L56 -70 L30 -52Z" fill="#f7b5c6"/>
    <ellipse cx="0" cy="4" rx="70" ry="60" fill="${C.orange}"/>
    <path d="M-10 -56 l4 18 M10 -56 l-4 18 M0 -58 v20" stroke="${C.orangeD}" stroke-width="5" stroke-linecap="round"/>
    <path d="M-70 4 l14 2 M-68 20 l14 -2 M70 4 l-14 2 M68 20 l-14 -2" stroke="${C.orangeD}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="0" cy="30" rx="30" ry="22" fill="${C.cream}"/>
    <path d="M-6 16 h12 l-6 7Z" fill="#f08aa8"/>
    <path d="M0 23 v5 M0 28 q-7 6 -13 1 M0 28 q7 6 13 1" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-28 22 l-38 -6 M-28 30 l-38 4 M28 22 l38 -6 M28 30 l38 4" stroke="${ink}" stroke-width="2" stroke-linecap="round" opacity=".55"/>
    <ellipse cx="-26" cy="-6" rx="9" ry="11" fill="${ink}"/><ellipse cx="26" cy="-6" rx="9" ry="11" fill="${ink}"/>
    <circle cx="-29" cy="-10" r="3.5" fill="#fff"/><circle cx="23" cy="-10" r="3.5" fill="#fff"/>
    ${cheek(-40, 18)}${cheek(40, 18)}`,

  kala: `
    <path d="M50 0 L92 -36 Q98 0 92 36Z" fill="${C.orangeD}"/>
    <path d="M-86 0 C-60 -50 20 -56 62 0 C20 56 -60 50 -86 0Z" fill="${C.orange}"/>
    <path d="M-86 0 C-60 50 20 56 62 0 C30 24 -40 30 -86 0Z" fill="${C.orangeD}" opacity=".4"/>
    <path d="M-20 -38 C-10 -62 20 -62 30 -32Z" fill="${C.orangeD}"/>
    <path d="M-6 -30 q16 30 0 60 M16 -26 q14 26 0 52" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
    ${eye(-52, -8, 8)}${smile(-68, 10, 6, 3.5)}${cheek(-48, 12, 6)}
    <circle cx="-88" cy="-44" r="8" fill="none" stroke="${C.blue}" stroke-width="3.5"/><circle cx="-74" cy="-68" r="5" fill="none" stroke="${C.blue}" stroke-width="3"/>`,

  konn: `
    <ellipse cx="0" cy="20" rx="82" ry="56" fill="${C.green}"/>
    <circle cx="-38" cy="-34" r="28" fill="${C.green}"/><circle cx="38" cy="-34" r="28" fill="${C.green}"/>
    <circle cx="-38" cy="-36" r="18" fill="#fff"/><circle cx="38" cy="-36" r="18" fill="#fff"/>
    ${eye(-36, -34, 10)}${eye(40, -34, 10)}
    <path d="M-50 22 Q0 64 50 22" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="56" rx="50" ry="16" fill="#b5e8a0"/>
    ${cheek(-58, 18, 10)}${cheek(58, 18, 10)}
    <circle cx="-8" cy="2" r="3" fill="${C.greenD}"/><circle cx="8" cy="2" r="3" fill="${C.greenD}"/>`,

  kroon: `
    <path d="M-80 50 L-86 -40 L-44 0 L0 -64 L44 0 L86 -40 L80 50Z" fill="${C.yellow}"/>
    <path d="M-80 30 H80 L80 50 H-80Z" fill="${C.yellowD}"/>
    <rect x="-84" y="48" width="168" height="18" rx="6" fill="${C.yellowD}"/>
    <circle cx="-86" cy="-46" r="10" fill="${C.yellow}"/><circle cx="0" cy="-70" r="11" fill="${C.yellow}"/><circle cx="86" cy="-46" r="10" fill="${C.yellow}"/>
    <circle cx="-44" cy="24" r="11" fill="${C.red}"/><circle cx="0" cy="18" r="14" fill="${C.blue}"/><circle cx="44" cy="24" r="11" fill="${C.green}"/>
    ${shine(-54, -10, 10, 5, -60)}${shine(-4, 13, 5, 3)}`,

  lill: `
    <path d="M0 10 C-4 40 4 70 0 96" stroke="${C.greenD}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M0 66 C-30 40 -62 52 -64 62 C-40 74 -18 74 0 66Z" fill="${C.green}"/><path d="M2 54 C30 30 60 40 62 50 C40 62 20 62 2 54Z" fill="${C.green}"/>
    ${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="0" cy="-60" rx="24" ry="32" fill="${C.pink}" transform="rotate(${i * 72} 0 -26)"/>`).join('')}
    <circle cy="-26" r="22" fill="${C.yellow}"/>${eye(-8, -28, 4)}${eye(8, -28, 4)}${smile(0, -18, 5, 2.5)}`,

  maja: `
    <rect x="44" y="-74" width="18" height="40" rx="3" fill="${C.redD}"/>
    <rect x="-66" y="-12" width="132" height="94" rx="6" fill="${C.yellow}"/>
    <path d="M-66 60 H66 V76 Q66 82 60 82 H-60 Q-66 82 -66 76Z" fill="${C.yellowD}" opacity=".4"/>
    <path d="M-88 -4 L0 -84 L88 -4 Q92 4 82 6 L-82 6 Q-92 4 -88 -4Z" fill="${C.red}"/>
    <rect x="-46" y="22" width="34" height="32" rx="4" fill="${C.sky}"/><path d="M-29 22 V54 M-46 38 H-12" stroke="#fff" stroke-width="4"/>
    <path d="M14 82 V36 Q14 22 30 22 Q46 22 46 36 V82Z" fill="${C.brown}"/><circle cx="38" cy="56" r="3.5" fill="${C.yellow}"/>
    <path d="M-96 82 H96" stroke="${C.green}" stroke-width="10" stroke-linecap="round"/>`,

  muna: `
    ${disc('#fff1d6')}
    <path d="M0 -76 C40 -76 58 -10 58 24 C58 58 32 76 0 76 C-32 76 -58 58 -58 24 C-58 -10 -40 -76 0 -76Z" fill="#fff"/>
    <path d="M-58 24 C-58 58 -32 76 0 76 C32 76 58 58 58 24 C40 52 -40 52 -58 24Z" fill="#f1e2c9"/>
    ${shine(-24, -34, 10, 18, 20)}`,

  mesilane: `
    <ellipse cx="-14" cy="-44" rx="26" ry="38" fill="#e3f4ff" transform="rotate(-25 -14 -44)"/><ellipse cx="20" cy="-44" rx="24" ry="34" fill="#e3f4ff" transform="rotate(20 20 -44)"/>
    <path d="M70 10 L92 14 L70 22Z" fill="${ink}"/>
    <ellipse cx="10" cy="14" rx="66" ry="46" fill="${C.yellow}"/>
    <path d="M-6 -30 C-14 0 -14 30 -6 58 L12 60 C4 30 4 0 12 -32Z M34 -26 C28 0 28 30 34 54 L48 48 C44 24 44 0 48 -20Z" fill="${ink}"/>
    <circle cx="-54" cy="6" r="34" fill="${C.yellow}"/>
    ${eye(-62, 0, 6)}${eye(-40, 0, 6)}${smile(-51, 14, 7, 3)}${cheek(-72, 12, 5)}${cheek(-30, 12, 5)}
    <path d="M-62 -26 q-6 -20 -18 -22 M-46 -26 q2 -20 14 -24" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="-80" cy="-48" r="5" fill="${ink}"/><circle cx="-32" cy="-50" r="5" fill="${ink}"/>`,

  pall: `
    <circle r="76" fill="#fff"/>
    <path d="M0 -76 C-34 -50 -34 50 0 76 C-60 76 -76 40 -76 0 C-76 -40 -50 -70 0 -76Z" fill="${C.red}"/>
    <path d="M0 -76 C34 -50 34 50 0 76 C10 40 10 -40 0 -76Z" fill="${C.blue}"/>
    <path d="M0 -76 C60 -72 76 -30 76 0 C76 40 50 72 0 76 C40 40 40 -40 0 -76Z" fill="${C.yellow}"/>
    <path d="M-76 0 A76 76 0 0 0 76 0 A80 60 0 0 1 -76 0Z" fill="${ink}" opacity=".08"/>
    <circle cy="-76" r="0" /><ellipse cx="0" cy="-70" rx="12" ry="7" fill="#fff"/>
    ${shine(-40, -36, 14, 8)}`,

  part: `
    ${disc('#dff3ff')}
    <path d="M-92 52 q16 -10 32 0 t32 0 t32 0 t32 0 t32 0 t32 0" stroke="${C.blue}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M-76 -6 C-90 -26 -84 -46 -68 -36 C-50 -18 -10 -12 16 -14 C56 -16 74 8 70 28 C64 56 -50 58 -66 32 C-72 20 -72 8 -76 -6Z" fill="#fff"/>
    <path d="M-66 30 C-30 46 40 46 70 28 C62 56 -50 58 -66 30Z" fill="#d6e2f0"/>
    <path d="M-36 0 C-24 30 24 32 42 14 C22 8 -6 4 -36 0Z" fill="#d6e2f0"/>
    <circle cx="34" cy="-42" r="30" fill="#fff"/>
    <path d="M58 -44 C76 -50 96 -44 96 -34 C92 -26 74 -26 58 -30Z" fill="${C.orange}"/>
    <path d="M60 -34 C74 -32 88 -32 94 -34 C88 -26 72 -26 60 -30Z" fill="${C.orangeD}"/>
    ${eye(40, -48, 6)}${cheek(42, -30, 6)}`,

  pirn: `
    <path d="M2 -70 C6 -84 10 -92 18 -96" stroke="${C.brownD}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M8 -74 C24 -94 48 -92 56 -84 C42 -70 24 -68 8 -74Z" fill="${C.green}"/>
    <path d="M0 -70 C26 -70 30 -40 32 -20 C60 0 66 30 56 54 C46 80 22 88 0 88 C-22 88 -46 80 -56 54 C-66 30 -60 0 -32 -20 C-30 -40 -26 -70 0 -70Z" fill="#c8e06a"/>
    <path d="M-56 54 C-46 80 -22 88 0 88 C22 88 46 80 56 54 C40 74 -40 74 -56 54Z" fill="#a6c04a"/>
    ${shine(-22, -22, 10, 16, 20)}`,

  seen: `
    <path d="M-26 0 C-30 40 -34 70 -26 84 Q0 92 26 84 C34 70 30 40 26 0Z" fill="${C.cream}"/>
    <path d="M-26 84 Q0 92 26 84 C30 70 30 50 28 40 C20 60 -6 70 -26 84Z" fill="#ecdcbc"/>
    <path d="M-88 8 C-88 -60 -40 -84 0 -84 C40 -84 88 -60 88 8 Q0 26 -88 8Z" fill="${C.red}"/>
    <path d="M-88 8 Q0 26 88 8 C80 12 0 30 -88 8Z" fill="${C.redD}"/>
    <ellipse cx="-44" cy="-30" rx="12" ry="9" fill="#fff"/><ellipse cx="10" cy="-58" rx="13" ry="9" fill="#fff"/><ellipse cx="50" cy="-22" rx="12" ry="9" fill="#fff"/>
    <ellipse cx="-12" cy="-12" rx="9" ry="6" fill="#fff"/><ellipse cx="-62" cy="-4" rx="7" ry="5" fill="#fff"/><ellipse cx="72" cy="-4" rx="7" ry="5" fill="#fff"/>
    ${eye(-11, 46, 5)}${eye(11, 46, 5)}${smile(0, 58, 6, 3)}`,

  tigu: `
    <path d="M-90 62 C-90 40 -70 30 -40 34 L60 34 C80 34 84 52 80 62Z" fill="#c6e27a"/>
    <path d="M-80 40 C-80 10 -76 -20 -68 -34 M-62 40 C-60 10 -54 -16 -46 -28" stroke="#c6e27a" stroke-width="8" stroke-linecap="round" fill="none"/>
    <circle cx="-68" cy="-36" r="9" fill="#c6e27a"/><circle cx="-46" cy="-30" r="9" fill="#c6e27a"/>
    ${eye(-68, -36, 5)}${eye(-46, -30, 5)}
    <circle cx="16" cy="-6" r="62" fill="${C.purple}"/>
    <path d="M16 -6 m0 -6 a6 6 0 1 1 -6 6 a14 14 0 1 1 14 14 a24 24 0 1 1 -24 -24 a34 34 0 1 1 34 34 a46 46 0 1 1 -46 -46" stroke="${C.purpleD}" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${smile(-56, 48, 7, 3)}${cheek(-40, 50, 6)}${shine(-14, -46, 12, 6)}`,

  täht: `${star5(0, 6, 86, C.yellow)}${eye(-18, 4, 7)}${eye(18, 4, 7)}${smile(0, 22, 9)}${cheek(-30, 20)}${cheek(30, 20)}`,

  õun: `
    <path d="M4 -52 C4 -66 8 -76 16 -84" stroke="${C.brownD}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M10 -64 C24 -86 50 -86 60 -76 C46 -60 26 -58 10 -64Z" fill="${C.green}"/>
    <path d="M0 -46 C30 -66 82 -54 80 4 C78 56 40 84 18 76 C8 72 -8 72 -18 76 C-40 84 -78 56 -80 4 C-82 -54 -30 -66 0 -46Z" fill="${C.red}"/>
    <path d="M-80 4 C-78 56 -40 84 -18 76 C-8 72 8 72 18 76 C40 84 78 56 80 4 C60 50 -60 50 -80 4Z" fill="${C.redD}" opacity=".45"/>
    ${shine(-44, -22, 14, 8)}`,

  õhupall: `
    <path d="M0 52 C-12 66 12 74 0 88 C-10 98 6 104 2 110" stroke="${C.soft}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M0 50 L-9 60 L9 60Z" fill="${C.purpleD}"/>
    <ellipse cx="0" cy="-22" rx="58" ry="72" fill="${C.purple}"/>
    <path d="M-58 -22 A58 72 0 0 0 58 -22 A62 60 0 0 1 -58 -22Z" fill="${C.purpleD}" opacity=".45"/>
    ${shine(-24, -56, 12, 20, 25)}`,

  süda: `
    <path d="M0 80 C-40 50 -88 18 -88 -28 C-88 -62 -62 -82 -36 -82 C-18 -82 -6 -72 0 -58 C6 -72 18 -82 36 -82 C62 -82 88 -62 88 -28 C88 18 40 50 0 80Z" fill="${C.red}"/>
    <path d="M0 80 C-40 50 -88 18 -88 -28 C-70 10 -30 40 0 56 C30 40 70 10 88 -28 C88 18 40 50 0 80Z" fill="${C.redD}" opacity=".45"/>
    ${shine(-50, -48, 16, 9)}${eye(-24, -18, 7)}${eye(24, -18, 7)}${smile(0, 2, 12)}${cheek(-42, 4, 8)}${cheek(42, 4, 8)}`,
};

// things to count (ids in PICS)
export const THINGS = ['õun', 'kala', 'part', 'pall', 'lill', 'seen', 'mesilane', 'tigu', 'õhupall', 'pirn', 'muna', 'konn', 'jänes', 'auto'];

// n things in tidy rows (0: an empty plate), fitting the 200 × 200 box
const ROWS = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [3, 3, 3], 10: [5, 5] };
export function countPic(n, thing = 'täht') {
  if (!n) return `<ellipse cx="0" cy="20" rx="88" ry="40" fill="#d6e6f5"/><ellipse cx="0" cy="14" rx="66" ry="26" fill="#eef6ff"/><ellipse cx="0" cy="34" rx="70" ry="10" fill="#c3d6ea" opacity=".5"/>`;
  const rows = ROWS[n];
  const wide = Math.max(...rows);
  const gap = Math.min(80, 196 / wide, 196 / rows.length);
  const top = -((rows.length - 1) * gap) / 2;
  let out = '';
  rows.forEach((k, ri) => {
    for (let i = 0; i < k; i++) {
      const x = (i - (k - 1) / 2) * gap, y = top + ri * gap;
      out += thing === 'täht' ? star5(x, y, gap * 0.44, C.yellow) : `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((gap * 0.92) / 200).toFixed(3)})">${PICS[thing]}</g>`;
    }
  });
  return out;
}

// ten-frames: 10 to 20 as one full frame of ten (red) and a second one with the rest (blue)
export function tenFrame(n) {
  const cell = 34, w = cell * 5, h = cell * 2;
  const frame = (y, k, fill) => {
    let o = `<rect x="${-w / 2 - 6}" y="${y - h / 2 - 6}" width="${w + 12}" height="${h + 12}" rx="14" fill="#fff" stroke="#c9b8ef" stroke-width="4"/>`;
    for (let i = 0; i < 10; i++) {
      const cx = -w / 2 + cell * (i % 5) + cell / 2, cy = y - h / 2 + cell * Math.floor(i / 5) + cell / 2;
      o += `<rect x="${cx - cell / 2 + 2}" y="${cy - cell / 2 + 2}" width="${cell - 4}" height="${cell - 4}" rx="6" fill="#f4effc"/>`;
      if (i < k) o += `<circle cx="${cx}" cy="${cy}" r="${cell * 0.36}" fill="${fill}"/><circle cx="${cx - 4}" cy="${cy - 4}" r="${cell * 0.12}" fill="#fff" opacity=".6"/>`;
    }
    return o;
  };
  if (n <= 10) return frame(0, n, C.red);
  return frame(-44, 10, C.red) + frame(44, n - 10, C.blue);
}

// a rocket (the countdown), its flame flickers
export const rocket = (flame = false) => `
  ${flame ? `<path d="M-22 70 Q0 150 22 70Z" fill="${C.orange}"><animate attributeName="d" values="M-22 70 Q0 150 22 70Z;M-18 70 Q0 125 18 70Z;M-22 70 Q0 150 22 70Z" dur=".25s" repeatCount="indefinite"/></path><path d="M-12 70 Q0 115 12 70Z" fill="${C.yellow}"/>` : ''}
  <path d="M-40 30 L-72 80 L-34 70Z" fill="${C.redD}"/><path d="M40 30 L72 80 L34 70Z" fill="${C.redD}"/>
  <path d="M0 -96 C40 -64 44 -10 38 70 L-38 70 C-44 -10 -40 -64 0 -96Z" fill="#f3f0fa"/>
  <path d="M0 -96 C20 -80 30 -62 34 -44 L-34 -44 C-30 -62 -20 -80 0 -96Z" fill="${C.red}"/>
  <path d="M-10 70 L-10 30 L10 30 L10 70Z" fill="${C.redD}"/>
  <circle cx="0" cy="-6" r="20" fill="${C.blueD}"/><circle cx="0" cy="-6" r="14" fill="${C.sky}"/>${shine(-5, -11, 6, 3)}
  <path d="M-24 -66 Q-20 -30 -24 40" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7"/>`;

// ---------- Krooks the frog (from Konn Krooks), peeking over the card he holds ----------
// mood: happy | yay | hmm. The card is drawn by the game between his back and his hands.
const F = { g: '#7ccf6a', d: '#4f9e45', belly: '#d8f5b8' };
export function frogBack(mood = 'happy') {
  const eye = (cx) => {
    if (mood === 'yay') return `<circle cx="${cx}" cy="-150" r="50" fill="${F.g}"/><path d="M${cx - 24} -146 q24 -28 48 0" stroke="${ink}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
    const dx = mood === 'hmm' ? 10 : 4, dy = mood === 'hmm' ? -8 : 2;
    return `<circle cx="${cx}" cy="-150" r="50" fill="${F.g}"/><circle cx="${cx}" cy="-150" r="37" fill="#fff"/>
      <circle cx="${cx + dx}" cy="${-150 + dy}" r="19" fill="${ink}"/><circle cx="${cx + dx - 6}" cy="${-150 + dy - 7}" r="7" fill="#fff"/>
      <ellipse cx="${cx}" cy="-150" rx="40" ry="0" fill="${F.g}"><animate attributeName="ry" values="0;0;40;0" keyTimes="0;.93;.965;1" dur="4.4s" repeatCount="indefinite"/></ellipse>`;
  };
  const mouth =
    mood === 'yay'
      ? `<path d="M-62 -66 Q0 -6 62 -66 Q0 -46 -62 -66Z" fill="#ff7a9a" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/>`
      : mood === 'hmm'
        ? `<path d="M-30 -52 Q0 -60 30 -52" stroke="${ink}" stroke-width="8" fill="none" stroke-linecap="round"/>`
        : `<path d="M-62 -66 Q0 -22 62 -66" stroke="${ink}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  return `
    <ellipse cx="-118" cy="168" rx="56" ry="28" fill="${F.d}"/><ellipse cx="118" cy="168" rx="56" ry="28" fill="${F.d}"/>
    <ellipse cx="0" cy="90" rx="140" ry="100" fill="${F.g}"/>
    <ellipse cx="0" cy="-66" rx="156" ry="96" fill="${F.g}"/>
    <ellipse cx="0" cy="-20" rx="120" ry="40" fill="${F.belly}" opacity=".5"/>
    ${eye(-72)}${eye(72)}
    <ellipse cx="-96" cy="-196" rx="16" ry="7" transform="rotate(-30 -96 -196)" fill="#fff" opacity=".4"/>
    <circle cx="-112" cy="-62" r="17" fill="#ffb3c6" opacity=".95"/><circle cx="112" cy="-62" r="17" fill="#ffb3c6" opacity=".95"/>
    <circle cx="-14" cy="-96" r="4" fill="${F.d}"/><circle cx="14" cy="-96" r="4" fill="${F.d}"/>
    ${mouth}`;
}
// his hands holding the card at its sides (cx ± w/2), and his front feet
export function frogFront(w = 250, cy = 70) {
  const x = w / 2;
  const hand = (sx) => `<g transform="translate(${sx * (x - 4)} ${cy + 30})">
    <ellipse cx="${sx * 14}" cy="0" rx="24" ry="30" fill="${F.g}"/>
    <circle cx="${-sx * 4}" cy="-20" r="10" fill="${F.g}"/><circle cx="${-sx * 8}" cy="0" r="10" fill="${F.g}"/><circle cx="${-sx * 4}" cy="20" r="10" fill="${F.g}"/></g>`;
  return `${hand(-1)}${hand(1)}
    <ellipse cx="-56" cy="184" rx="36" ry="14" fill="${F.d}"/><ellipse cx="56" cy="184" rx="36" ry="14" fill="${F.d}"/>`;
}
// the lily pad he sits on
export const lilyPad = (w = 340) =>
  `<path d="M0 200 L${w / 2 - 6} 186 A${w / 2} 26 0 1 0 ${w / 2 - 6} 214 Z" fill="#5fae52" transform="translate(0 6)"/>
   <path d="M0 200 L${w / 2 - 6} 186 A${w / 2} 26 0 1 0 ${w / 2 - 6} 214 Z" fill="#8fd47a"/>`;

// a little star for the progress row
export const smallStar = (x, y, r, on) => star5(x, y, r, on ? C.yellow : '#dfeadb');

export { star5 };
