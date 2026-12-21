// Drawings for Leia paar, as SVG strings in the books' flat pastel style:
// no outlines, a darker shade underneath, white highlights, pink cheeks.
// Every picture fits a 200 × 200 box around (0, 0) (most of them shared with Tähejaht; the dinosaurs,
// Frida and her castle follow the books' drawings). face() turns a card's description into its picture:
// the picture itself, its shadow, a small one, a colour, dots, a numeral or a letter.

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
const disc = (fill, r = 92) => `<circle class="bg" r="${r}" fill="${fill}"/>`;
const star5 = (cx, cy, r, fill, extra = '') => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.46 : r;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${fill}" stroke="${fill}" stroke-width="${r * 0.18}" stroke-linejoin="round" ${extra}/>`;
};
const wheel = (x, y, r = 20) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#d9d4e6"/>`;

// a horse's head and neck looking right (the horse, and with a horn and a rainbow mane the unicorn)
const HORSE = 'M-34 96 C-44 40 -36 -8 -10 -38 C4 -54 22 -62 38 -58 L42 -84 L54 -56 C68 -50 82 -34 90 -10 C96 8 90 24 76 26 C64 28 54 20 44 14 C36 36 34 66 40 96Z';
function horse(body, mane, muzzle, unicorn = false, zebra = false) {
  const head = HORSE;
  const manes = unicorn
    ? [C.pink, C.purple, C.blue, C.yellow].map((c, i) => `<path d="M${30 - i * 6} ${-62 + i * 4} C${0 - i * 10} ${-66 + i * 8} ${-30 - i * 8} ${-40 + i * 10} ${-42 - i * 4} 0 C${-52 - i * 4} 30 ${-52 - i * 2} 70 ${-48 + i * 2} 96 L${-34 + i * 2} 96 C${-40} 40 ${-32} -8 ${-10} -38Z" fill="${c}"/>`).reverse().join('')
    : `<path d="M38 -60 C10 -70 -24 -54 -38 -26 C-52 2 -56 50 -50 96 L-32 96 C-42 40 -34 -8 -10 -38 C4 -54 22 -62 38 -60Z" fill="${mane}"/><path d="M30 -62 C24 -74 10 -76 0 -70 C10 -64 20 -60 28 -56Z" fill="${mane}"/>`;
  const horn = unicorn
    ? `<path d="M30 -58 L40 -110 L50 -56Z" fill="${C.yellow}"/><path d="M33 -70 l14 2 M36 -84 l10 2 M38 -96 l7 1" stroke="${C.yellowD}" stroke-width="3.5" stroke-linecap="round"/>`
    : '';
  const stripes = zebra
    ? `<clipPath id="zebraHead"><path d="${head}"/></clipPath><g clip-path="url(#zebraHead)" stroke="${ink}" stroke-width="11" fill="none" stroke-linecap="round">
       ${[92, 68, 44, 20].map((y) => `<path d="M-70 ${y} Q0 ${y - 12} 40 ${y - 30}"/>`).join('')}
       <path d="M6 -46 Q22 -34 26 -16 M58 -48 Q58 -38 66 -30"/></g>
       <path d="M30 -60 C10 -66 -16 -56 -30 -36" stroke="#fff" stroke-width="5" fill="none" stroke-dasharray="6 8"/>`
    : '';
  const edge = unicorn || zebra ? `<path d="${head}" fill="none" stroke="#c9bfdc" stroke-width="4"/>` : '';
  return `<g transform="translate(4 6) scale(.9)"><path d="${head}" fill="${body}"/>${stripes}${edge}${manes}${horn}
    <path d="M90 -10 C96 8 90 24 76 26 C66 27 58 22 50 16 C58 6 74 -2 90 -10Z" fill="${muzzle}"/>
    <ellipse cx="82" cy="8" rx="3.5" ry="5" fill="${unicorn ? '#c9a8d4' : zebra ? ink : C.brownD}"/>
    ${eye(42, -28, 7)}${cheek(48, -10, 7)}
    ${unicorn || zebra ? '' : `<path d="M-34 96 C-36 70 -30 50 -20 40" stroke="${C.brownD}" stroke-width="4" fill="none" opacity=".3"/>`}</g>`;
}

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

  ahv: `
    <circle cx="-64" cy="-2" r="22" fill="${C.brown}"/><circle cx="-64" cy="-2" r="12" fill="${C.tan}"/>
    <circle cx="64" cy="-2" r="22" fill="${C.brown}"/><circle cx="64" cy="-2" r="12" fill="${C.tan}"/>
    <circle cy="0" r="62" fill="${C.brown}"/>
    <path d="M-8 -60 q4 -20 16 -8 q6 -14 14 -2" fill="${C.brown}"/>
    <ellipse cx="-20" cy="-10" rx="24" ry="26" fill="${C.tan}"/><ellipse cx="20" cy="-10" rx="24" ry="26" fill="${C.tan}"/>
    <ellipse cx="0" cy="24" rx="42" ry="30" fill="${C.tan}"/>
    ${eye(-20, -10, 8)}${eye(20, -10, 8)}
    <ellipse cx="-7" cy="14" rx="3.5" ry="2.5" fill="${C.brownD}"/><ellipse cx="7" cy="14" rx="3.5" ry="2.5" fill="${C.brownD}"/>
    ${smile(0, 28, 15)}${cheek(-30, 22)}${cheek(30, 22)}`,

  ananass: (() => {
    let marks = '';
    for (let y = -18; y <= 70; y += 17)
      for (let x = -36; x <= 36; x += 18) {
        const xx = x + (((y + 18) / 17) % 2 ? 9 : 0);
        if ((xx / 44) ** 2 + ((y - 24) / 58) ** 2 < 0.8) marks += `M${xx - 7} ${y - 4} l7 7 l7 -7 `;
      }
    return `
    <path d="M0 -30 C-14 -52 -30 -66 -44 -72 C-26 -70 -12 -62 -4 -50 C-10 -70 -10 -84 -2 -96 C6 -82 8 -68 4 -50 C12 -64 26 -72 44 -72 C30 -62 16 -50 6 -30Z" fill="${C.green}"/>
    <path d="M-2 -40 C-20 -48 -40 -46 -54 -38 C-36 -32 -18 -30 -2 -28Z M2 -40 C20 -48 40 -46 54 -38 C36 -32 18 -30 2 -28Z" fill="${C.greenD}"/>
    <ellipse cx="0" cy="26" rx="50" ry="64" fill="#ffc94d"/>
    <path d="M-50 26 A50 64 0 0 0 50 26 A54 50 0 0 1 -50 26Z" fill="${C.orangeD}" opacity=".3"/>
    <path d="${marks}" stroke="#d9952c" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${shine(-26, -8, 10, 6)}`;
  })(),

  banaan: `
    <path d="M-62 -60 C-84 -6 -58 52 4 62 C44 68 78 52 92 30 C88 24 84 22 78 24 C52 40 18 42 -8 28 C-40 10 -50 -26 -48 -58Z" fill="#ffd94d"/>
    <path d="M-60 -40 C-74 6 -50 48 4 58 C44 64 76 48 90 30 C62 52 10 56 -24 34 C-50 16 -58 -12 -60 -40Z" fill="${C.yellowD}" opacity=".45"/>
    <path d="M-62 -60 L-50 -60 L-46 -74 L-58 -76Z" fill="${C.brownD}"/>
    <circle cx="92" cy="28" r="6" fill="${C.brownD}"/>`,

  buss: `
    <rect x="-94" y="-56" width="188" height="92" rx="18" fill="${C.yellow}"/>
    <path d="M-94 12 H94 V22 Q94 36 80 36 H-80 Q-94 36 -94 22Z" fill="${C.yellowD}" opacity=".5"/>
    <rect x="-94" y="-2" width="188" height="9" fill="${C.orange}"/>
    ${[-82, -46, -10].map((x) => `<rect x="${x}" y="-44" width="28" height="30" rx="6" fill="${C.sky}"/>`).join('')}
    <rect x="26" y="-44" width="30" height="66" rx="6" fill="${C.sky}"/><path d="M41 -44 V22" stroke="${C.blueD}" stroke-width="3"/>
    <rect x="64" y="-44" width="22" height="34" rx="6" fill="${C.sky}"/>
    <circle cx="86" cy="18" r="6" fill="#fff"/>
    ${wheel(-56, 36, 19)}${wheel(52, 36, 19)}`,

  delfiin: `
    <path d="M-60 78 C-70 40 -60 -6 -24 -34 C4 -56 44 -58 66 -42 L92 -46 Q98 -44 94 -36 L70 -26 C66 0 40 20 10 26 C-20 32 -40 48 -46 78Z" fill="${C.blue}"/>
    <path d="M-60 78 C-58 44 -30 30 10 26 C40 20 62 4 70 -22 C66 10 30 36 -6 40 C-30 44 -44 58 -46 78Z" fill="#dff3ff"/>
    <path d="M-10 -40 C-14 -62 -2 -76 12 -80 C8 -66 10 -54 16 -46Z" fill="${C.blueD}"/>
    <path d="M-48 60 L-82 70 Q-86 54 -70 50 L-60 54 L-58 30 Q-44 40 -48 60Z" fill="${C.blueD}"/>
    <path d="M-28 6 C-36 20 -38 32 -30 40 C-24 30 -18 22 -12 18Z" fill="${C.blueD}"/>
    ${eye(44, -34, 6)}${smile(70, -30, 8, 3.5)}${cheek(46, -18, 6)}`,

  elevant: `
    <ellipse cx="-58" cy="-8" rx="40" ry="50" fill="${C.grey}"/><ellipse cx="-58" cy="-6" rx="26" ry="36" fill="#f3b8c8"/>
    <ellipse cx="58" cy="-8" rx="40" ry="50" fill="${C.grey}"/><ellipse cx="58" cy="-6" rx="26" ry="36" fill="#f3b8c8"/>
    <circle cy="-14" r="50" fill="#bcb9cc"/>
    <path d="M-16 10 C-18 40 -14 66 -2 80 C10 92 32 88 34 74 C24 80 14 76 12 64 C10 50 14 30 16 10Z" fill="#bcb9cc"/>
    <path d="M-18 14 q-12 16 -26 14 M18 14 q12 16 26 14" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
    ${eye(-20, -22, 7)}${eye(20, -22, 7)}${cheek(-30, -2)}${cheek(30, -2)}
    ${shine(-20, -48, 10, 5)}`,

  hobune: `
    ${disc('#e6f6dc')}
    ${horse(C.brown, C.brownD, C.tan)}`,

  hiir: `
    <path d="M60 30 C90 30 96 60 70 66 C50 70 30 60 20 70" stroke="#f3a8bf" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="-2" cy="-44" r="26" fill="${C.grey}"/><circle cx="-2" cy="-44" r="15" fill="#f3b8c8"/>
    <path d="M-80 40 C-80 -4 -40 -40 10 -36 C50 -32 70 0 70 40Z" fill="${C.grey}"/>
    <path d="M-80 40 C-78 26 -66 18 -50 20 L70 34 L70 40Z" fill="${C.greyD}" opacity=".35"/>
    <circle cx="-46" cy="-30" r="24" fill="${C.grey}"/><circle cx="-46" cy="-30" r="14" fill="#f3b8c8"/>
    <circle cx="-86" cy="14" r="7" fill="#f3a8bf"/>
    ${eye(-58, 2, 6)}
    <path d="M-80 20 l-14 -6 M-80 24 l-16 2" stroke="${C.greyD}" stroke-width="2.5" stroke-linecap="round"/>
    ${cheek(-46, 16, 6)}${shine(0, -10, 14, 6, -20)}
    <ellipse cx="-30" cy="42" rx="12" ry="6" fill="#f3b8c8"/><ellipse cx="30" cy="42" rx="12" ry="6" fill="#f3b8c8"/>`,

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

  koer: `
    <circle cy="0" r="60" fill="#e6c49a"/>
    <path d="M-52 -40 C-80 -44 -92 0 -80 34 C-74 50 -56 40 -52 20Z" fill="${C.brownD}"/>
    <path d="M52 -40 C80 -44 92 0 80 34 C74 50 56 40 52 20Z" fill="${C.brownD}"/>
    <ellipse cx="22" cy="-16" rx="20" ry="18" fill="${C.brown}"/>
    <ellipse cx="0" cy="28" rx="34" ry="26" fill="${C.cream}"/>
    <ellipse cx="0" cy="14" rx="12" ry="8" fill="${ink}"/>
    <path d="M0 22 v8 M0 30 q-9 6 -16 0 M0 30 q9 6 16 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-2 33 q2 22 12 18 q8 -4 4 -20Z" fill="#f08aa8"/>
    ${eye(-22, -14, 7)}${eye(22, -14, 7)}${cheek(-36, 14)}${cheek(36, 14)}`,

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

  lõvi: `
    ${Array.from({ length: 14 }, (_, i) => { const a = (i * Math.PI * 2) / 14; return `<circle cx="${(Math.cos(a) * 64).toFixed(1)}" cy="${(Math.sin(a) * 64 + 4).toFixed(1)}" r="30" fill="${i % 2 ? C.orangeD : '#d9792c'}"/>`; }).join('')}
    <circle cx="-38" cy="-38" r="16" fill="${C.yellow}"/><circle cx="38" cy="-38" r="16" fill="${C.yellow}"/>
    <circle cx="-38" cy="-38" r="8" fill="${C.orange}"/><circle cx="38" cy="-38" r="8" fill="${C.orange}"/>
    <circle cy="6" r="56" fill="${C.yellow}"/>
    <ellipse cx="0" cy="30" rx="30" ry="22" fill="${C.cream}"/>
    <path d="M-10 16 h20 l-10 10Z" fill="${C.brownD}"/>
    <path d="M0 26 v6 M0 32 q-8 6 -14 0 M0 32 q8 6 14 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${eye(-22, -6, 7)}${eye(22, -6, 7)}${cheek(-36, 16)}${cheek(36, 16)}`,

  mesilane: `
    <ellipse cx="-14" cy="-44" rx="26" ry="38" fill="#e3f4ff" transform="rotate(-25 -14 -44)"/><ellipse cx="20" cy="-44" rx="24" ry="34" fill="#e3f4ff" transform="rotate(20 20 -44)"/>
    <path d="M70 10 L92 14 L70 22Z" fill="${ink}"/>
    <ellipse cx="10" cy="14" rx="66" ry="46" fill="${C.yellow}"/>
    <path d="M-6 -30 C-14 0 -14 30 -6 58 L12 60 C4 30 4 0 12 -32Z M34 -26 C28 0 28 30 34 54 L48 48 C44 24 44 0 48 -20Z" fill="${ink}"/>
    <circle cx="-54" cy="6" r="34" fill="${C.yellow}"/>
    ${eye(-62, 0, 6)}${eye(-40, 0, 6)}${smile(-51, 14, 7, 3)}${cheek(-72, 12, 5)}${cheek(-30, 12, 5)}
    <path d="M-62 -26 q-6 -20 -18 -22 M-46 -26 q2 -20 14 -24" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="-80" cy="-48" r="5" fill="${ink}"/><circle cx="-32" cy="-50" r="5" fill="${ink}"/>`,

  orav: `
    <path d="M10 70 C70 80 96 30 86 -20 C80 -54 50 -76 26 -60 C10 -50 20 -30 36 -32 C56 -34 62 -10 52 16 C44 36 20 46 10 70Z" fill="#d9792c"/>
    <path d="M36 -32 C56 -34 62 -10 52 16 C44 36 26 46 16 62 C40 40 54 10 46 -14 C42 -26 36 -30 36 -32Z" fill="${C.orangeD}" opacity=".7"/>
    <ellipse cx="-20" cy="40" rx="40" ry="46" fill="${C.orangeD}"/>
    <ellipse cx="-24" cy="46" rx="22" ry="30" fill="${C.cream}"/>
    <circle cx="-32" cy="-24" r="34" fill="${C.orangeD}"/>
    <path d="M-52 -46 L-60 -84 L-36 -56Z M-14 -50 L-6 -86 L-2 -50Z" fill="${C.orangeD}"/>
    <path d="M-60 -84 l-4 -10 M-6 -86 l2 -10" stroke="${C.orangeD}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="-50" cy="-12" rx="14" ry="11" fill="${C.cream}"/><circle cx="-62" cy="-14" r="4" fill="${ink}"/>
    ${eye(-34, -30, 6)}${cheek(-24, -14, 6)}
    <ellipse cx="-32" cy="24" rx="15" ry="13" fill="${C.brown}"/><path d="M-44 18 Q-32 6 -20 18" fill="${C.brownD}"/>
    <ellipse cx="-44" cy="32" rx="8" ry="6" fill="${C.orangeD}"/><ellipse cx="-20" cy="32" rx="8" ry="6" fill="${C.orangeD}"/>`,

  pall: `
    <circle r="76" fill="#fff"/>
    <path d="M0 -76 C-34 -50 -34 50 0 76 C-60 76 -76 40 -76 0 C-76 -40 -50 -70 0 -76Z" fill="${C.red}"/>
    <path d="M0 -76 C34 -50 34 50 0 76 C10 40 10 -40 0 -76Z" fill="${C.blue}"/>
    <path d="M0 -76 C60 -72 76 -30 76 0 C76 40 50 72 0 76 C40 40 40 -40 0 -76Z" fill="${C.yellow}"/>
    <path d="M-76 0 A76 76 0 0 0 76 0 A80 60 0 0 1 -76 0Z" fill="${ink}" opacity=".08"/>
    <circle cy="-76" r="0" /><ellipse cx="0" cy="-70" rx="12" ry="7" fill="#fff"/>
    ${shine(-40, -36, 14, 8)}`,

  päike: `
    ${Array.from({ length: 12 }, (_, i) => `<path d="M-9 -64 L0 -94 L9 -64Z" fill="${C.orange}" transform="rotate(${i * 30})"/>`).join('')}
    <circle r="58" fill="${C.yellow}"/>
    ${eye(-20, -8, 7)}${eye(20, -8, 7)}${smile(0, 14, 16)}${cheek(-34, 12, 8)}${cheek(34, 12, 8)}
    ${shine(-28, -36, 12, 6)}`,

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

  porgand: `
    <g transform="rotate(30)">
    <path d="M0 -40 C-16 -62 -30 -78 -32 -96 C-14 -88 -6 -70 -2 -52 C-4 -72 2 -90 12 -100 C14 -80 8 -62 4 -46 C12 -60 24 -72 38 -76 C30 -60 18 -48 6 -40Z" fill="${C.green}"/>
    <path d="M-30 -44 C-30 -52 30 -52 30 -44 L6 92 Q0 100 -6 92Z" fill="${C.orange}"/>
    <path d="M-30 -44 L-6 92 Q0 100 6 92 L14 46 C0 50 -12 20 -30 -44Z" fill="${C.orangeD}" opacity=".35"/>
    <path d="M-22 -14 h14 M8 10 h12 M-14 34 h12 M4 58 h8" stroke="${C.orangeD}" stroke-width="4" stroke-linecap="round"/>
    ${shine(-14, -32, 8, 4, -70)}</g>`,

  pirn: `
    <path d="M2 -70 C6 -84 10 -92 18 -96" stroke="${C.brownD}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M8 -74 C24 -94 48 -92 56 -84 C42 -70 24 -68 8 -74Z" fill="${C.green}"/>
    <path d="M0 -70 C26 -70 30 -40 32 -20 C60 0 66 30 56 54 C46 80 22 88 0 88 C-22 88 -46 80 -56 54 C-66 30 -60 0 -32 -20 C-30 -40 -26 -70 0 -70Z" fill="#c8e06a"/>
    <path d="M-56 54 C-46 80 -22 88 0 88 C22 88 46 80 56 54 C40 74 -40 74 -56 54Z" fill="#a6c04a"/>
    ${shine(-22, -22, 10, 16, 20)}`,

  rong: `
    <rect x="-90" y="34" width="180" height="12" rx="6" fill="${C.brownD}"/>
    <rect x="-84" y="-60" width="64" height="78" rx="8" fill="${C.blue}"/>
    <rect x="-74" y="-48" width="44" height="34" rx="6" fill="${C.sky}"/>
    <rect x="-92" y="-72" width="80" height="16" rx="6" fill="${C.blueD}"/>
    <rect x="-24" y="-24" width="100" height="44" rx="12" fill="${C.red}"/>
    <rect x="40" y="-64" width="22" height="42" rx="4" fill="${ink}"/><rect x="34" y="-70" width="34" height="10" rx="4" fill="${ink}"/>
    <circle cx="76" cy="-90" r="14" fill="#fff" opacity=".9"/><circle cx="96" cy="-96" r="10" fill="#fff" opacity=".8"/><circle cx="56" cy="-88" r="9" fill="#fff" opacity=".9"/>
    <rect x="-90" y="12" width="180" height="14" rx="6" fill="${C.redD}"/>
    <path d="M76 6 L96 26 L76 26Z" fill="${C.yellowD}"/>
    ${wheel(-58, 32, 20)}${wheel(-10, 36, 15)}${wheel(26, 36, 15)}${wheel(62, 36, 15)}
    <circle cx="70" cy="-6" r="7" fill="${C.yellow}"/>`,

  rebane: `
    ${disc('#e6f6dc')}
    <path d="M-70 -20 L-74 -90 L-26 -54Z" fill="${C.orange}"/><path d="M-62 -40 L-66 -78 L-38 -56Z" fill="${ink}" opacity=".75"/>
    <path d="M70 -20 L74 -90 L26 -54Z" fill="${C.orange}"/><path d="M62 -40 L66 -78 L38 -56Z" fill="${ink}" opacity=".75"/>
    <path d="M-78 -24 C-74 -66 74 -66 78 -24 C78 10 40 50 0 78 C-40 50 -78 10 -78 -24Z" fill="${C.orange}"/>
    <path d="M-78 -24 C-70 10 -40 20 -16 20 C-10 40 -6 60 0 78 C-40 50 -78 10 -78 -24Z M78 -24 C70 10 40 20 16 20 C10 40 6 60 0 78 C40 50 78 10 78 -24Z" fill="${C.cream}"/>
    <ellipse cx="0" cy="70" rx="12" ry="9" fill="${ink}"/>
    ${eye(-26, -14, 7)}${eye(26, -14, 7)}${cheek(-40, 10)}${cheek(40, 10)}`,

  robot: `
    <path d="M0 -76 V-92" stroke="${C.greyD}" stroke-width="5"/><circle cy="-94" r="8" fill="${C.red}"/>
    <rect x="-50" y="-78" width="100" height="70" rx="16" fill="${C.blue}"/>
    <rect x="-38" y="-66" width="76" height="46" rx="10" fill="#e9f6ff"/>
    <circle cx="-17" cy="-46" r="10" fill="${ink}"/><circle cx="17" cy="-46" r="10" fill="${ink}"/><circle cx="-20" cy="-49" r="3.5" fill="#fff"/><circle cx="14" cy="-49" r="3.5" fill="#fff"/>
    <rect x="-14" y="-32" width="28" height="6" rx="3" fill="${ink}"/>
    <rect x="-60" y="-56" width="10" height="24" rx="4" fill="${C.greyD}"/><rect x="50" y="-56" width="10" height="24" rx="4" fill="${C.greyD}"/>
    <rect x="-44" y="-2" width="88" height="66" rx="14" fill="${C.blue}"/>
    <path d="M-44 16 L-74 36 M44 16 L74 36" stroke="${C.greyD}" stroke-width="10" stroke-linecap="round"/>
    <circle cx="-78" cy="40" r="10" fill="${C.greyD}"/><circle cx="78" cy="40" r="10" fill="${C.greyD}"/>
    <circle cx="-18" cy="20" r="8" fill="${C.yellow}"/><circle cx="6" cy="20" r="8" fill="${C.red}"/><rect x="-26" y="38" width="52" height="10" rx="5" fill="${C.blueD}"/>
    <rect x="-34" y="64" width="20" height="24" rx="5" fill="${C.greyD}"/><rect x="14" y="64" width="20" height="24" rx="5" fill="${C.greyD}"/>`,

  siil: (() => {
    let spikes = '';
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (1.05 + (i / 12) * 0.95), x = 10 + Math.cos(a) * 70, y = 20 + Math.sin(a) * 60;
      const tx = 10 + Math.cos(a) * 96, ty = 20 + Math.sin(a) * 84;
      spikes += `<path d="M${(x - Math.sin(a) * 14).toFixed(1)} ${(y + Math.cos(a) * 14).toFixed(1)} L${tx.toFixed(1)} ${ty.toFixed(1)} L${(x + Math.sin(a) * 14).toFixed(1)} ${(y - Math.cos(a) * 14).toFixed(1)}Z" fill="${i % 2 ? C.brownD : '#7a4c2a'}"/>`;
    }
    return `<g transform="translate(6 4) scale(.92)">${spikes}
    <path d="M-60 40 C-60 -20 -20 -40 10 -40 C50 -40 80 -10 80 40Z" fill="${C.brownD}"/>
    <path d="M-62 44 C-70 20 -80 10 -96 14 C-96 30 -86 46 -62 50Z" fill="${C.tan}"/>
    <path d="M-62 50 C-50 30 -40 10 -36 -6 C-50 -10 -66 4 -76 16 C-86 26 -92 30 -96 14 C-96 30 -86 46 -62 50Z" fill="${C.tan}"/>
    <circle cx="-98" cy="16" r="7" fill="${ink}"/>
    ${eye(-58, 10, 6)}${cheek(-58, 28, 6)}
    <ellipse cx="-40" cy="48" rx="12" ry="7" fill="${C.tan}"/><ellipse cx="40" cy="48" rx="12" ry="7" fill="${C.tan}"/></g>`;
  })(),

  seen: `
    <path d="M-26 0 C-30 40 -34 70 -26 84 Q0 92 26 84 C34 70 30 40 26 0Z" fill="${C.cream}"/>
    <path d="M-26 84 Q0 92 26 84 C30 70 30 50 28 40 C20 60 -6 70 -26 84Z" fill="#ecdcbc"/>
    <path d="M-88 8 C-88 -60 -40 -84 0 -84 C40 -84 88 -60 88 8 Q0 26 -88 8Z" fill="${C.red}"/>
    <path d="M-88 8 Q0 26 88 8 C80 12 0 30 -88 8Z" fill="${C.redD}"/>
    <ellipse cx="-44" cy="-30" rx="12" ry="9" fill="#fff"/><ellipse cx="10" cy="-58" rx="13" ry="9" fill="#fff"/><ellipse cx="50" cy="-22" rx="12" ry="9" fill="#fff"/>
    <ellipse cx="-12" cy="-12" rx="9" ry="6" fill="#fff"/><ellipse cx="-62" cy="-4" rx="7" ry="5" fill="#fff"/><ellipse cx="72" cy="-4" rx="7" ry="5" fill="#fff"/>
    ${eye(-11, 46, 5)}${eye(11, 46, 5)}${smile(0, 58, 6, 3)}`,

  sebra: `
    ${disc('#e6f6dc')}
    ${horse('#fff', ink, '#6e6480', false, true)}`,

  tigu: `
    <path d="M-90 62 C-90 40 -70 30 -40 34 L60 34 C80 34 84 52 80 62Z" fill="#c6e27a"/>
    <path d="M-80 40 C-80 10 -76 -20 -68 -34 M-62 40 C-60 10 -54 -16 -46 -28" stroke="#c6e27a" stroke-width="8" stroke-linecap="round" fill="none"/>
    <circle cx="-68" cy="-36" r="9" fill="#c6e27a"/><circle cx="-46" cy="-30" r="9" fill="#c6e27a"/>
    ${eye(-68, -36, 5)}${eye(-46, -30, 5)}
    <circle cx="16" cy="-6" r="62" fill="${C.purple}"/>
    <path d="M16 -6 m0 -6 a6 6 0 1 1 -6 6 a14 14 0 1 1 14 14 a24 24 0 1 1 -24 -24 a34 34 0 1 1 34 34 a46 46 0 1 1 -46 -46" stroke="${C.purpleD}" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${smile(-56, 48, 7, 3)}${cheek(-40, 50, 6)}${shine(-14, -46, 12, 6)}`,

  täht: `${star5(0, 6, 86, C.yellow)}${eye(-18, 4, 7)}${eye(18, 4, 7)}${smile(0, 22, 9)}${cheek(-30, 20)}${cheek(30, 20)}`,

  tomat: `
    <ellipse cx="0" cy="14" rx="80" ry="70" fill="${C.red}"/>
    <path d="M-80 14 A80 70 0 0 0 80 14 A84 60 0 0 1 -80 14Z" fill="${C.redD}" opacity=".45"/>
    <path d="M0 -52 L-40 -66 L-18 -46 L-50 -38 L-14 -36 L-20 -18 L0 -34 L20 -18 L14 -36 L50 -38 L18 -46 L40 -66Z" fill="${C.green}" stroke="${C.green}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M0 -50 V-78" stroke="${C.greenD}" stroke-width="8" stroke-linecap="round"/>
    ${shine(-40, -18, 14, 8)}`,

  vaal: `
    <path d="M-4 -46 C-10 -70 -24 -76 -30 -90 M-4 -46 C0 -72 0 -86 -2 -98 M-4 -46 C4 -70 18 -78 26 -90" stroke="${C.blue}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M-92 14 C-92 -40 -40 -48 0 -46 C50 -44 72 -10 70 20 L92 -6 Q98 10 90 24 Q98 40 92 54 L68 36 C60 58 30 68 -10 68 C-60 68 -92 50 -92 14Z" fill="${C.blueD}"/>
    <path d="M-92 14 C-92 50 -60 68 -10 68 C30 68 60 58 68 36 C40 46 -40 54 -92 14Z" fill="#dff3ff"/>
    <path d="M-80 30 q10 4 20 0 M-60 40 q10 4 20 0 M-40 48 q10 4 20 0" stroke="#a7d4f0" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${eye(-50, -4, 7)}${smile(-70, 14, 8, 3.5)}${cheek(-44, 14, 7)}
    <path d="M-96 84 q16 -10 32 0 t32 0 t32 0 t32 0 t32 0 t32 0" stroke="${C.blue}" stroke-width="7" fill="none" stroke-linecap="round"/>`,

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

  öökull: `
    <rect x="-96" y="62" width="192" height="14" rx="7" fill="${C.brownD}"/>
    <path d="M-50 -60 L-58 -92 L-26 -70Z M50 -60 L58 -92 L26 -70Z" fill="${C.brown}"/>
    <ellipse cx="0" cy="0" rx="62" ry="70" fill="${C.brown}"/>
    <ellipse cx="0" cy="22" rx="40" ry="44" fill="${C.tan}"/>
    <path d="M-20 10 q6 6 12 0 M8 10 q6 6 12 0 M-26 30 q6 6 12 0 M-6 30 q6 6 12 0 M14 30 q6 6 12 0 M-16 50 q6 6 12 0 M4 50 q6 6 12 0" stroke="${C.brown}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="-24" cy="-28" r="22" fill="#fff"/><circle cx="24" cy="-28" r="22" fill="#fff"/>${eye(-22, -27, 11)}${eye(26, -27, 11)}
    <path d="M-7 -12 L7 -12 L0 2Z" fill="${C.orange}"/>
    <path d="M-60 -4 C-80 20 -74 50 -50 58 C-46 34 -46 14 -60 -4Z M60 -4 C80 20 74 50 50 58 C46 34 46 14 60 -4Z" fill="${C.brownD}"/>
    <path d="M-20 66 l-6 10 M-14 66 v12 M-8 66 l6 10 M8 66 l-6 10 M14 66 v12 M20 66 l6 10" stroke="${C.orange}" stroke-width="5" stroke-linecap="round"/>`,

  ükssarvik: `
    ${disc('#ffd3e8')}
    ${horse('#f6eefc', null, '#ead8f0', true)}`,

  tuulelohe: `
    <path d="M10 56 C0 70 20 80 6 92 M10 56 C30 64 36 80 54 82 M10 56 Q-30 80 -60 74" stroke="${C.soft}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-40 -70 L44 -50 L10 56 L-70 8Z" fill="${C.red}"/>
    <path d="M-40 -70 L44 -50 L-12 -8Z M10 56 L-70 8 L-12 -8Z" fill="${C.yellow}"/>
    <path d="M-40 -70 L10 56 M44 -50 L-70 8" stroke="${C.redD}" stroke-width="4"/>
    <path d="M-22 74 l-12 -8 v16Z M-6 74 l12 -8 v16Z" fill="${C.blue}"/><path d="M36 76 l-10 -8 v16Z M46 76 l10 -8 v16Z" fill="${C.green}"/>`,

  // ---------- new for Leia paar ----------
  lennuk: `
    <path d="M-12 -22 L-40 -70 L-20 -70 L22 -22Z" fill="${C.blueD}"/>
    <path d="M-84 -4 Q-88 -26 -66 -26 L58 -26 Q90 -24 96 0 Q92 20 58 20 L-66 20 Q-88 20 -84 -4Z" fill="${C.blue}"/>
    <path d="M-84 -4 Q-86 18 -66 20 L58 20 Q90 20 96 0 Q80 10 58 10 L-66 10 Q-80 8 -84 -4Z" fill="${C.blueD}" opacity=".45"/>
    <path d="M-76 -24 L-90 -74 L-64 -74 L-42 -24Z" fill="${C.red}"/>
    <path d="M62 -22 Q84 -20 90 -6 L64 -6Z" fill="${C.sky}"/>
    ${[-46, -24, -2, 20, 42].map((x) => `<circle cx="${x}" cy="-6" r="7" fill="#fff"/>`).join('')}
    <path d="M-14 6 L-44 66 L-20 66 L26 6Z" fill="${C.red}"/><path d="M-14 6 L-30 38 L2 6Z" fill="${C.redD}" opacity=".4"/>
    ${shine(-40, -18, 14, 4, 0)}`,

  laev: `
    <path d="M-6 -70 h26 v42 h-26Z" fill="${C.yellow}"/><rect x="-6" y="-78" width="26" height="12" rx="3" fill="${C.red}"/>
    <circle cx="20" cy="-90" r="10" fill="#e8e4f2"/><circle cx="34" cy="-102" r="13" fill="#e8e4f2"/>
    <rect x="-56" y="-34" width="96" height="44" rx="8" fill="${C.cream}"/>
    ${[-40, -14, 12].map((x) => `<circle cx="${x + 6}" cy="-12" r="8" fill="${C.sky}"/>`).join('')}
    <path d="M-92 8 L94 8 L68 58 L-68 58Z" fill="${C.red}"/><path d="M-92 8 L94 8 L89 18 L-87 18Z" fill="#fff"/>
    <path d="M-74 48 L72 48 L68 58 L-68 58Z" fill="${C.redD}" opacity=".5"/>
    <path d="M-98 70 q12 -10 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" stroke="${C.blue}" stroke-width="7" fill="none" stroke-linecap="round"/>`,

  rakett: `<g transform="rotate(35)">
    <path d="M-16 52 Q0 100 16 52Z" fill="${C.orange}"/><path d="M-8 52 Q0 80 8 52Z" fill="${C.yellow}"/>
    <path d="M-28 10 L-52 58 L-24 48Z M28 10 L52 58 L24 48Z" fill="${C.red}"/>
    <path d="M0 -94 C36 -62 40 -10 28 52 L-28 52 C-40 -10 -36 -62 0 -94Z" fill="#eef1fb"/>
    <path d="M16 -70 C34 -40 36 0 28 52 L12 52 C20 0 20 -40 16 -70Z" fill="#cfd3e6"/>
    <path d="M0 -94 C14 -82 24 -68 30 -54 Q0 -62 -30 -54 C-24 -68 -14 -82 0 -94Z" fill="${C.red}"/>
    <circle cy="-14" r="19" fill="${C.blueD}"/><circle cy="-14" r="13" fill="${C.sky}"/><circle cx="-5" cy="-19" r="4" fill="#fff"/>
    <rect x="-4" y="14" width="8" height="38" rx="4" fill="${C.red}"/></g>`,

  mõmmi: `
    <circle cx="-46" cy="-62" r="24" fill="${C.brown}"/><circle cx="46" cy="-62" r="24" fill="${C.brown}"/>
    <circle cx="-46" cy="-62" r="12" fill="${C.tan}"/><circle cx="46" cy="-62" r="12" fill="${C.tan}"/>
    <ellipse cx="0" cy="58" rx="52" ry="40" fill="${C.brown}"/><ellipse cx="0" cy="64" rx="30" ry="26" fill="${C.tan}"/>
    <ellipse cx="-56" cy="42" rx="17" ry="24" fill="${C.brownD}" transform="rotate(25 -56 42)"/><ellipse cx="56" cy="42" rx="17" ry="24" fill="${C.brownD}" transform="rotate(-25 56 42)"/>
    <ellipse cx="-34" cy="92" rx="20" ry="13" fill="${C.brownD}"/><ellipse cx="34" cy="92" rx="20" ry="13" fill="${C.brownD}"/>
    <circle cy="-24" r="54" fill="${C.brown}"/>
    <ellipse cx="0" cy="-6" rx="24" ry="18" fill="${C.tan}"/><ellipse cx="0" cy="-14" rx="9" ry="6" fill="${ink}"/>
    ${eye(-21, -36, 7)}${eye(21, -36, 7)}${smile(0, -2, 8)}${cheek(-34, -12)}${cheek(34, -12)}
    <path d="M-12 22 L12 22 L0 34Z M-12 46 L12 46 L0 34Z" fill="${C.red}"/><circle cy="34" r="5" fill="${C.redD}"/>`,

  trumm: `
    <path d="M-8 -40 L-70 -96 M8 -40 L70 -96" stroke="${C.brown}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="-70" cy="-96" r="10" fill="${C.cream}"/><circle cx="70" cy="-96" r="10" fill="${C.cream}"/>
    <path d="M-76 -26 L-76 60 Q0 92 76 60 L76 -26Z" fill="${C.red}"/>
    <path d="M-76 -14 L-50 54 L-24 -8 L0 66 L24 -8 L50 54 L76 -14" stroke="${C.yellow}" stroke-width="7" fill="none" stroke-linejoin="round"/>
    <path d="M-76 52 Q0 84 76 52 L76 64 Q0 96 -76 64Z" fill="${C.yellow}"/>
    <ellipse cy="-26" rx="76" ry="24" fill="${C.cream}"/><ellipse cy="-26" rx="76" ry="24" fill="none" stroke="${C.yellow}" stroke-width="7"/>`,

  viinamarjad: `
    <path d="M0 -70 Q4 -88 16 -96" stroke="${C.brownD}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M8 -80 C30 -104 64 -96 70 -76 C46 -72 26 -70 8 -80Z" fill="${C.green}"/>
    ${[[-36, -50], [0, -52], [36, -50], [-54, -16], [-18, -16], [18, -16], [54, -16], [-36, 18], [0, 18], [36, 18], [-18, 52], [18, 52], [0, 84]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="21" fill="${C.purple}"/><circle cx="${x + 2}" cy="${y + 3}" r="19" fill="${C.purpleD}" opacity=".3"/><circle cx="${x - 7}" cy="${y - 8}" r="5" fill="#fff" opacity=".6"/>`).join('')}`,

  maasikas: `
    <path d="M0 -58 C40 -76 84 -56 80 -14 C76 30 34 78 0 90 C-34 78 -76 30 -80 -14 C-84 -56 -40 -76 0 -58Z" fill="${C.red}"/>
    <path d="M80 -14 C76 30 34 78 0 90 C30 64 56 30 62 -6Z" fill="${C.redD}" opacity=".4"/>
    ${[[-40, -24], [-6, -30], [28, -26], [54, -14], [-56, 2], [-22, 0], [12, -2], [44, 10], [-36, 30], [-4, 28], [28, 34], [-16, 56], [14, 60]]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.5" ry="5" fill="${C.yellow}"/>`).join('')}
    <path d="M0 -60 L-40 -78 L-22 -58 L-56 -50 L-16 -46 L0 -36 L16 -46 L56 -50 L22 -58 L40 -78Z" fill="${C.green}"/>
    <path d="M0 -60 Q4 -80 14 -92" stroke="${C.greenD}" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${shine(-46, -36, 12, 6)}`,

  apelsin: `
    <circle cy="10" r="80" fill="${C.orange}"/>
    <path d="M80 10 A80 80 0 0 1 -56 66 A80 76 0 0 0 66 -36Z" fill="${C.orangeD}" opacity=".35"/>
    ${[[-30, -20], [10, -36], [40, 0], [-10, 20], [-46, 30], [20, 44], [50, 40], [-20, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${C.orangeD}" opacity=".5"/>`).join('')}
    <path d="M0 -70 Q4 -84 12 -90" stroke="${C.brownD}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M6 -78 C26 -104 60 -96 64 -76 C42 -70 22 -68 6 -78Z" fill="${C.green}"/>
    ${shine(-38, -28, 18, 9)}`,

  siga: `
    <path d="M-70 -58 L-78 -98 L-34 -78Z M70 -58 L78 -98 L34 -78Z" fill="${C.pinkD}"/>
    <circle cy="0" r="80" fill="${C.pink}"/>
    <path d="M80 0 A80 80 0 0 1 -60 52 A80 74 0 0 0 66 -40Z" fill="${C.pinkD}" opacity=".25"/>
    <ellipse cx="0" cy="22" rx="34" ry="24" fill="#ffc2dc"/><ellipse cx="-11" cy="22" rx="6" ry="9" fill="${C.pinkD}"/><ellipse cx="11" cy="22" rx="6" ry="9" fill="${C.pinkD}"/>
    ${eye(-30, -20, 8)}${eye(30, -20, 8)}${smile(0, 54, 12)}${cheek(-52, 20, 10)}${cheek(52, 20, 10)}`,

  pingviin: `
    <ellipse cx="-24" cy="90" rx="20" ry="9" fill="${C.orange}"/><ellipse cx="24" cy="90" rx="20" ry="9" fill="${C.orange}"/>
    <path d="M-52 -10 Q-86 30 -70 64 Q-56 30 -46 20Z M52 -10 Q86 30 70 64 Q56 30 46 20Z" fill="#4a3d6b"/>
    <path d="M0 -92 C46 -92 62 -44 62 10 C62 60 40 88 0 88 C-40 88 -62 60 -62 10 C-62 -44 -46 -92 0 -92Z" fill="#4a3d6b"/>
    <path d="M0 -40 C30 -60 46 -30 46 14 C46 56 30 76 0 76 C-30 76 -46 56 -46 14 C-46 -30 -30 -60 0 -40Z" fill="#fff"/>
    <ellipse cx="-18" cy="-50" rx="16" ry="17" fill="#fff"/><ellipse cx="18" cy="-50" rx="16" ry="17" fill="#fff"/>
    ${eye(-16, -50, 7)}${eye(16, -50, 7)}
    <path d="M-12 -30 L12 -30 L0 -14Z" fill="${C.orange}"/>${cheek(-30, -28, 7)}${cheek(30, -28, 7)}
    ${shine(-30, -74, 10, 5)}`,

  krabi: `
    ${[-1, 1].map((s) => `<g transform="scale(${s} 1)">
      <path d="M44 16 l30 12 l8 26 M48 2 l34 4 l14 22 M40 30 l24 22 l0 26" stroke="${C.redD}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M40 -10 Q60 -34 66 -56" stroke="${C.red}" stroke-width="11" fill="none" stroke-linecap="round"/>
      <path d="M66 -54 C44 -60 40 -92 62 -98 L70 -78 L82 -96 C100 -84 92 -54 66 -54Z" fill="${C.red}"/>
      <path d="M20 -36 L26 -62" stroke="${C.red}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="26" cy="-66" r="11" fill="#fff"/><circle cx="27" cy="-65" r="6" fill="${ink}"/><circle cx="25" cy="-68" r="2" fill="#fff"/></g>`).join('')}
    <ellipse cx="0" cy="4" rx="58" ry="40" fill="${C.red}"/>
    <path d="M-58 4 A58 40 0 0 0 58 4 A58 30 0 0 1 -58 4Z" fill="${C.redD}" opacity=".45"/>
    ${smile(0, 8, 12)}${cheek(-30, 6)}${cheek(30, 6)}${shine(-28, -18, 12, 5)}`,

  juust: `
    <path d="M-88 -4 L60 -64 Q90 -40 90 -14 L90 64 L-88 64Z" fill="${C.yellow}"/>
    <path d="M-88 -4 L90 -14 L90 6 L-88 14Z" fill="${C.yellowD}" opacity=".35"/>
    <path d="M-88 -4 L60 -64 Q90 -40 90 -14Z" fill="#ffe7a3"/>
    <circle cx="-40" cy="34" r="12" fill="${C.yellowD}" opacity=".6"/><circle cx="20" cy="22" r="16" fill="${C.yellowD}" opacity=".6"/>
    <circle cx="60" cy="46" r="9" fill="${C.yellowD}" opacity=".6"/><circle cx="-4" cy="52" r="7" fill="${C.yellowD}" opacity=".6"/>
    <circle cx="30" cy="-36" r="8" fill="${C.yellowD}" opacity=".5"/>`,

  kont: `<g transform="rotate(-30)">
    <rect x="-56" y="-16" width="112" height="32" rx="12" fill="${C.cream}"/>
    ${[[-66, -20], [-66, 20], [66, -20], [66, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="${C.cream}"/>`).join('')}
    <path d="M-90 22 A26 26 0 0 0 -44 34 L44 6 A26 26 0 0 0 90 22 A26 26 0 0 1 44 40 L-44 28 A26 26 0 0 1 -90 22Z" fill="#e8d7b0" opacity=".9"/>
    <rect x="-56" y="-16" width="112" height="32" rx="12" fill="none" stroke="#e2cfa3" stroke-width="5"/>
    ${[[-66, -20], [-66, 20], [66, -20], [66, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="none" stroke="#e2cfa3" stroke-width="5"/>`).join('')}
    <rect x="-58" y="-12" width="116" height="24" rx="10" fill="${C.cream}"/>
    ${[[-66, -20], [-66, 20], [66, -20], [66, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22" fill="${C.cream}"/>`).join('')}
    ${shine(-20, -4, 22, 4, 0)}</g>`,

  tammetõru: `
    <path d="M-50 -14 C-56 46 -24 88 0 92 C24 88 56 46 50 -14Z" fill="${C.tan}"/>
    <path d="M50 -14 C56 46 24 88 0 92 C22 70 36 30 36 -14Z" fill="#d9a877" opacity=".7"/>
    <path d="M-62 -10 C-66 -52 -36 -70 0 -70 C36 -70 66 -52 62 -10 Q0 4 -62 -10Z" fill="${C.brown}"/>
    <path d="M-50 -46 l100 0 M-60 -28 l120 0 M-30 -66 l-24 54 M0 -70 l0 64 M30 -66 l24 54" stroke="${C.brownD}" stroke-width="4" opacity=".55"/>
    <path d="M0 -70 Q2 -88 14 -96" stroke="${C.brownD}" stroke-width="8" fill="none" stroke-linecap="round"/>
    ${shine(-26, 20, 9, 18, 10)}`,

  süda: `
    <path d="M0 84 C-40 52 -94 14 -90 -32 C-86 -74 -30 -86 0 -46 C30 -86 86 -74 90 -32 C94 14 40 52 0 84Z" fill="${C.pink}"/>
    <path d="M0 84 C40 52 94 14 90 -32 C86 0 50 36 0 66 C-50 36 -86 0 -90 -32 C-94 14 -40 52 0 84Z" fill="${C.pinkD}" opacity=".4"/>
    ${shine(-50, -38, 18, 10)}`,

  frida: `<g transform="translate(0 92) scale(.6)"><path d="M-42 -250 C-60 -200 -62 -150 -48 -112 Q0 -124 48 -112 C62 -150 60 -200 42 -250 Z" fill="#6b4226"/><rect x="-20" y="-50" width="13" height="48" fill="#ffdcc4"/><rect x="7" y="-50" width="13" height="48" fill="#ffdcc4"/><ellipse cx="-15" cy="-3" rx="13" ry="7" fill="#7d3cc8"/><ellipse cx="15" cy="-3" rx="13" ry="7" fill="#7d3cc8"/><path d="M-27 -152 C-40 -120 -60 -80 -80 -44 Q0 -26 80 -44 C60 -80 40 -120 27 -152 Z" fill="#a66cff"/><circle cx="-30" cy="-70" r="4" fill="#ffd447"/><circle cx="0" cy="-60" r="4" fill="#ffd447"/><circle cx="30" cy="-72" r="4" fill="#ffd447"/><circle cx="-15" cy="-100" r="4" fill="#ffd447"/><circle cx="15" cy="-102" r="4" fill="#ffd447"/><circle cx="-50" cy="-54" r="4" fill="#ffd447"/><circle cx="50" cy="-54" r="4" fill="#ffd447"/><path d="M-80 -44 Q0 -26 80 -44" stroke="#ffd447" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-27 -152 L-29 -192 Q0 -202 29 -192 L27 -152 Z" fill="#f78fb3"/><rect x="-30" y="-162" width="60" height="11" rx="5" fill="#ffd447"/><path d="M-28 -190 L-44 -150 L-50 -112" fill="none" stroke="#ffdcc4" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-50" cy="-112" r="8.5" fill="#ffdcc4"/><circle cx="-28" cy="-190" r="13" fill="#f78fb3"/><path d="M28 -190 L44 -150 L50 -112" fill="none" stroke="#ffdcc4" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="-112" r="8.5" fill="#ffdcc4"/><circle cx="28" cy="-190" r="13" fill="#f78fb3"/><rect x="-7" y="-206" width="14" height="14" fill="#ffdcc4"/><circle cx="0" cy="-238" r="40" fill="#ffdcc4"/><ellipse cx="-14" cy="-236" rx="5" ry="6.5" fill="#3a2a2a"/><circle cx="-12.2" cy="-238.5" r="1.8" fill="#fff"/><ellipse cx="14" cy="-236" rx="5" ry="6.5" fill="#3a2a2a"/><circle cx="15.8" cy="-238.5" r="1.8" fill="#fff"/><circle cx="-25" cy="-220" r="7" fill="#ff9fb0" opacity=".55"/><circle cx="25" cy="-220" r="7" fill="#ff9fb0" opacity=".55"/><path d="M-9 -219 Q0 -210 9 -219" stroke="#c2185b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-41 -236 C-44 -276 -20 -284 0 -283 C20 -284 44 -276 41 -236 C34 -252 24 -258 12 -254 C6 -262 -6 -262 -12 -256 C-24 -258 -34 -252 -41 -236 Z" fill="#6b4226"/><path d="M-41 -242 C-50 -200 -46 -168 -38 -146 L-29 -150 C-34 -180 -35 -214 -31 -242 Z" fill="#6b4226"/><path d="M41 -242 C50 -200 46 -168 38 -146 L29 -150 C34 -180 35 -214 31 -242 Z" fill="#6b4226"/><path d="M-25 -270 L-30 -304 L-14 -286 L0 -312 L14 -286 L30 -304 L25 -270 Z" fill="#ffcf33" stroke="#e0a100" stroke-width="2.5" stroke-linejoin="round"/><circle cx="-15" cy="-279" r="4.5" fill="#ff4f9a"/><circle cx="0" cy="-285" r="5.5" fill="#8e44ff"/><circle cx="15" cy="-279" r="4.5" fill="#ffc300"/></g>`,

  loss: `<g transform="translate(0 96) scale(.3)"><rect x="-200" y="-260" width="400" height="260" fill="#ffd1e6" stroke="#e7a9c8" stroke-width="5"/>${[-200, -148, -96, -44, 8, 60, 112, 164].map((x) => `<rect x="${x}" y="-290" width="34" height="32" fill="#ffd1e6" stroke="#e7a9c8" stroke-width="5"/>`).join('')}${[-230, 230].map((x) => `<rect x="${x - 45}" y="-380" width="90" height="380" fill="#ffd1e6" stroke="#e7a9c8" stroke-width="5"/><path d="M${x - 58} -380 L${x} -500 L${x + 58} -380 Z" fill="#b56cff"/><path d="M${x} -500 L${x} -545" stroke="#8d6e63" stroke-width="6"/><path d="M${x} -545 L${x + 40} -532 L${x} -520 Z" fill="#ff4f9a"/><rect x="${x - 14}" y="-340" width="28" height="40" rx="14" fill="#7ec8ff"/>`).join('')}<rect x="-45" y="-470" width="90" height="470" fill="#ffd1e6" stroke="#e7a9c8" stroke-width="5"/><path d="M-58 -470 L0 -590 L58 -470 Z" fill="#b56cff"/><path d="M0 -590 L0 -635" stroke="#8d6e63" stroke-width="6"/><path d="M0 -635 L40 -622 L0 -610 Z" fill="#ff4f9a"/><rect x="-14" y="-430" width="28" height="40" rx="14" fill="#7ec8ff"/><path d="M-55 0 L-55 -110 Q0 -170 55 -110 L55 0 Z" fill="#a1653f"/><circle cx="35" cy="-55" r="6" fill="#ffcf33"/><rect x="-150" y="-200" width="50" height="60" rx="25" fill="#7ec8ff"/><rect x="100" y="-200" width="50" height="60" rx="25" fill="#7ec8ff"/></g>`,
};

// ---------- the dinosaurs of Väikese Rexi päev (the old 2D drawings, books/web/dino-scenes.js in git history), standing still ----------
const DINO = {
  rex: { body: '#7ccf6a', dark: '#4f9e45', belly: '#fff1b8', spot: '#5fb552' },
  tipi: { body: '#7cc4f0', dark: '#3f8fc4', belly: '#d8efff', frill: '#ff9fc8', horn: '#fff6e0', spot: '#5aa9dd' },
  stella: { body: '#b99af0', dark: '#7d5cc4', belly: '#ece2ff', plate: '#ff8fbf', plate2: '#ffb3d1', spot: '#a283e0' },
  anki: { body: '#ffb15c', dark: '#d9822b', belly: '#ffe3bf', armor: '#e08f3a', stud: '#ffd29a', club: '#c06a1c' },
  pteri: { body: '#ff9fc8', dark: '#d9608f', belly: '#ffe0ee', wing: '#ffc6df', crest: '#ff7aa8', beak: '#ffd36b' },
  bruuno: { body: '#ffd36b', dark: '#c98a1f', belly: '#fff3c9', spot: '#f2a93b' },
};
const deye = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="#fff"/><circle cx="${x + r * 0.25}" cy="${y + r * 0.1}" r="${r * 0.62}" fill="#2b1d3a"/>
  <circle cx="${x + r * 0.05}" cy="${y - r * 0.25}" r="${r * 0.25}" fill="#fff"/>`;
const dcheek = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff8fa8" opacity=".5"/>`;
// a drawing with its box [x, y, w, h] scaled into the card's 184 × 184 middle
const fit = (inner, [x, y, w, h], size = 184) => {
  const s = size / Math.max(w, h);
  return `<g transform="scale(${s.toFixed(3)}) translate(${-(x + w / 2)} ${-(y + h / 2)})">${inner}</g>`;
};

PICS.rex = (() => {
  const c = DINO.rex;
  return fit(`
    <path d="M-30 -150 C-110 -140 -160 -90 -195 -36 C-140 -66 -90 -80 -20 -92 Z" fill="${c.body}"/>
    <ellipse cx="-30" cy="-60" rx="30" ry="48" fill="${c.dark}"/><ellipse cx="-26" cy="-9" rx="34" ry="11" fill="${c.dark}"/>
    <ellipse cx="0" cy="-125" rx="62" ry="78" fill="${c.body}"/>
    <ellipse cx="22" cy="-112" rx="36" ry="58" fill="${c.belly}"/>
    <path d="M-2 -140 Q22 -132 54 -140 M-6 -112 Q22 -104 56 -112 M0 -84 Q22 -76 50 -84" stroke="#f1d98a" stroke-width="3" fill="none"/>
    <circle cx="-34" cy="-150" r="9" fill="${c.spot}"/><circle cx="-44" cy="-120" r="6" fill="${c.spot}"/><circle cx="-22" cy="-178" r="6" fill="${c.spot}"/>
    <ellipse cx="18" cy="-55" rx="30" ry="48" fill="${c.body}"/><ellipse cx="28" cy="-9" rx="36" ry="11" fill="${c.body}"/>
    <circle cx="58" cy="-8" r="4" fill="#fff"/><circle cx="48" cy="-4" r="4" fill="#fff"/>
    ${[-38, -8, 22].map((x, k) => `<path d="M${x - 10} ${-262 + k * 4} L${x} ${-286 + k * 4} L${x + 10} ${-262 + k * 4} Z" fill="${c.dark}"/>`).join('')}
    <ellipse cx="45" cy="-222" rx="68" ry="55" fill="${c.body}"/><ellipse cx="95" cy="-205" rx="50" ry="37" fill="${c.body}"/>
    ${deye(48, -240, 17)}<circle cx="130" cy="-220" r="4" fill="${c.dark}"/>${dcheek(74, -202, 11)}
    <path d="M72 -190 Q106 -170 140 -194" stroke="${c.dark}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <path d="M84 -184 l5 9 l5 -8 Z M100 -180 l5 9 l5 -8 Z M116 -182 l5 8 l4 -9 Z" fill="#fff"/>
    <path d="M35 -150 L60 -142 L70 -128" stroke="${c.body}" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, [-195, -286, 341, 286]);
})();

PICS.tipi = (() => {
  const c = DINO.tipi;
  const dots = Array.from({ length: 9 }, (_, k) => {
    const a = (-150 + k * 22) * (Math.PI / 180);
    return `<circle cx="${95 + Math.cos(a) * 64}" cy="${-125 + Math.sin(a) * 64}" r="6" fill="${c.horn}"/>`;
  }).join('');
  return fit(`
    <path d="M-95 -90 C-150 -86 -190 -60 -212 -28 C-170 -46 -130 -56 -90 -60 Z" fill="${c.body}"/>
    <rect x="-80" y="-74" width="34" height="74" rx="14" fill="${c.dark}"/><rect x="50" y="-70" width="34" height="70" rx="14" fill="${c.dark}"/>
    <ellipse cx="-5" cy="-98" rx="105" ry="62" fill="${c.body}"/><ellipse cx="0" cy="-64" rx="80" ry="24" fill="${c.belly}"/>
    <circle cx="-50" cy="-120" r="10" fill="${c.spot}"/><circle cx="-20" cy="-138" r="8" fill="${c.spot}"/><circle cx="-70" cy="-92" r="7" fill="${c.spot}"/>
    <rect x="-52" y="-74" width="36" height="74" rx="14" fill="${c.body}"/><rect x="74" y="-70" width="36" height="70" rx="14" fill="${c.body}"/>
    <circle cx="-26" cy="-6" r="4" fill="#fff"/><circle cx="100" cy="-6" r="4" fill="#fff"/>
    <circle cx="95" cy="-125" r="72" fill="${c.frill}"/><circle cx="95" cy="-125" r="54" fill="#ffb8d6"/>${dots}
    <path d="M120 -140 Q132 -192 160 -210 Q150 -172 142 -136 Z" fill="${c.horn}"/>
    <path d="M146 -134 Q166 -180 194 -192 Q178 -160 164 -128 Z" fill="${c.horn}"/>
    <ellipse cx="138" cy="-100" rx="56" ry="46" fill="${c.body}"/>
    <path d="M176 -116 Q210 -98 182 -72 Z" fill="${c.dark}"/>
    <path d="M176 -120 Q186 -140 184 -152 Q194 -136 190 -116 Z" fill="${c.horn}"/>
    ${deye(140, -112, 13)}${dcheek(160, -88, 9)}
    <path d="M148 -80 Q166 -68 182 -80" stroke="${c.dark}" stroke-width="4" fill="none" stroke-linecap="round"/>`, [-212, -210, 406, 210], 208);
})();

PICS.stella = (() => {
  const c = DINO.stella;
  const plates = Array.from({ length: 6 }, (_, k) => {
    const x = -86 + k * 32;
    const yt = -110 - 68 * Math.sqrt(Math.max(0, 1 - ((x + 10) / 105) ** 2));
    const h = 30 + Math.sin((k / 5) * Math.PI) * 26;
    return `<path d="M${x - 18} ${yt + 14} L${x - 15} ${yt - h * 0.45} L${x} ${yt - h} L${x + 15} ${yt - h * 0.45} L${x + 18} ${yt + 14} Z" fill="${k % 2 ? c.plate2 : c.plate}"/>`;
  }).join('');
  return fit(`
    <path d="M-90 -95 C-150 -92 -200 -74 -232 -52 C-190 -62 -140 -62 -90 -62 Z" fill="${c.body}"/>
    <path d="M-214 -58 L-238 -96 L-204 -64 Z M-196 -62 L-208 -102 L-186 -66 Z M-214 -54 L-240 -24 L-204 -50 Z" fill="${c.plate}"/>
    <rect x="-74" y="-84" width="38" height="84" rx="15" fill="${c.dark}"/><rect x="56" y="-64" width="32" height="64" rx="13" fill="${c.dark}"/>
    ${plates}
    <ellipse cx="-10" cy="-110" rx="105" ry="68" fill="${c.body}"/><ellipse cx="-4" cy="-72" rx="78" ry="24" fill="${c.belly}"/>
    <circle cx="-40" cy="-130" r="9" fill="${c.spot}"/><circle cx="10" cy="-140" r="7" fill="${c.spot}"/><circle cx="-60" cy="-100" r="7" fill="${c.spot}"/>
    <rect x="-48" y="-84" width="38" height="84" rx="15" fill="${c.body}"/><rect x="78" y="-64" width="32" height="64" rx="13" fill="${c.body}"/>
    <circle cx="-22" cy="-6" r="4" fill="#fff"/><circle cx="102" cy="-6" r="4" fill="#fff"/>
    <path d="M70 -110 Q112 -100 136 -78" stroke="${c.body}" stroke-width="44" fill="none" stroke-linecap="round"/>
    <ellipse cx="146" cy="-74" rx="42" ry="32" fill="${c.body}"/>
    ${deye(150, -84, 11)}${dcheek(166, -64, 8)}
    <path d="M156 -62 Q172 -52 186 -64" stroke="${c.dark}" stroke-width="4" fill="none" stroke-linecap="round"/>`, [-240, -236, 428, 236], 210);
})();

PICS.anki = (() => {
  const c = DINO.anki;
  const studs = [[-70, -86], [-36, -98], [0, -102], [36, -98], [70, -86], [-50, -70], [-14, -76], [22, -76], [56, -70]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c.stud}"/>`).join('');
  const sideSpikes = [-90, -54, -18, 18, 54, 86].map((x) => `<path d="M${x - 10} -56 L${x} -38 L${x + 10} -56 Z" fill="${c.stud}"/>`).join('');
  return fit(`
    <path d="M-90 -62 Q-150 -62 -192 -52 L-192 -38 Q-150 -40 -90 -36 Z" fill="${c.body}"/>
    <ellipse cx="-206" cy="-45" rx="28" ry="22" fill="${c.club}"/><circle cx="-214" cy="-52" r="6" fill="${c.stud}"/><circle cx="-198" cy="-38" r="5" fill="${c.stud}"/>
    <rect x="-76" y="-50" width="36" height="50" rx="14" fill="${c.dark}"/><rect x="52" y="-50" width="36" height="50" rx="14" fill="${c.dark}"/>
    <ellipse cx="-5" cy="-62" rx="115" ry="52" fill="${c.body}"/>
    <path d="M-118 -60 A113 58 0 0 1 108 -60 Z" fill="${c.armor}"/>${studs}${sideSpikes}
    <ellipse cx="-4" cy="-36" rx="86" ry="16" fill="${c.belly}"/>
    <rect x="-50" y="-50" width="36" height="50" rx="14" fill="${c.body}"/><rect x="76" y="-50" width="36" height="50" rx="14" fill="${c.body}"/>
    <circle cx="-24" cy="-5" r="4" fill="#fff"/><circle cx="102" cy="-5" r="4" fill="#fff"/>
    <ellipse cx="124" cy="-56" rx="44" ry="33" fill="${c.body}"/><path d="M90 -78 Q124 -100 158 -76 Q124 -86 90 -78 Z" fill="${c.armor}"/>
    ${deye(128, -64, 11)}${dcheek(146, -44, 8)}
    <path d="M136 -42 Q152 -32 166 -44" stroke="${c.dark}" stroke-width="4" fill="none" stroke-linecap="round"/>`, [-234, -130, 402, 160], 212);
})();

PICS.pteri = (() => {
  const c = DINO.pteri;
  return fit(`
    <path d="M-12 -5 Q-80 -80 -158 -46 Q-96 -22 -30 26 Z" fill="${c.wing}" stroke="${c.dark}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M12 -5 Q80 -80 158 -46 Q96 -22 30 26 Z" fill="${c.wing}" stroke="${c.dark}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="0" cy="12" rx="26" ry="38" fill="${c.body}"/><ellipse cx="4" cy="20" rx="15" ry="24" fill="${c.belly}"/>
    <path d="M-8 48 L-12 62 M8 48 L12 62" stroke="${c.dark}" stroke-width="5" stroke-linecap="round"/>
    <path d="M-8 -60 L-62 -92 L-2 -38 Z" fill="${c.crest}"/>
    <circle cx="6" cy="-46" r="27" fill="${c.body}"/>
    <path d="M26 -54 L84 -40 L26 -32 Z" fill="${c.beak}"/>
    ${deye(12, -52, 9)}${dcheek(20, -36, 6)}`, [-160, -94, 320, 160], 196);
})();

// Bruuno the brachiosaurus: long neck up, the friendly giant
PICS.bruuno = (() => {
  const c = DINO.bruuno;
  const spot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.spot}"/>`;
  return `<g transform="translate(-6 20) scale(.82)">
    <path d="M-60 30 C-100 34 -124 54 -118 80 C-100 60 -78 54 -52 56Z" fill="${c.body}"/>
    <rect x="-52" y="30" width="26" height="64" rx="12" fill="${c.dark}"/><rect x="26" y="26" width="26" height="68" rx="12" fill="${c.dark}"/>
    <path d="M34 4 C46 -40 58 -76 64 -96" stroke="${c.body}" stroke-width="38" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="24" rx="72" ry="44" fill="${c.body}"/><ellipse cx="2" cy="46" rx="54" ry="16" fill="${c.belly}"/>
    ${spot(-32, 6, 11)}${spot(-6, -6, 13)}${spot(22, 10, 8)}${spot(-50, 28, 7)}
    <rect x="-28" y="34" width="26" height="62" rx="12" fill="${c.body}"/><rect x="46" y="30" width="26" height="66" rx="12" fill="${c.body}"/>
    <circle cx="-18" cy="92" r="4" fill="#fff"/><circle cx="58" cy="92" r="4" fill="#fff"/>
    <ellipse cx="82" cy="-100" rx="36" ry="25" fill="${c.body}"/><circle cx="68" cy="-118" r="16" fill="${c.body}"/>
    ${deye(76, -108, 10)}${dcheek(96, -88, 7)}<circle cx="110" cy="-106" r="3.5" fill="${c.dark}"/>
    <path d="M90 -86 Q102 -80 114 -90" stroke="${c.dark}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
})();

// ---------- the other faces a card can show ----------
export const COLOURS = {
  red: [C.red, C.redD], yellow: [C.yellow, C.yellowD], green: [C.green, C.greenD], blue: [C.blue, C.blueD],
  orange: [C.orange, C.orangeD], purple: [C.purple, C.purpleD], pink: [C.pink, C.pinkD], brown: [C.brown, C.brownD],
};
// a splash of paint
function splash(colour) {
  const [fill, dark] = COLOURS[colour];
  let d = '';
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = 62 + 9 * Math.sin(a * 6 + 0.5) + 5 * Math.sin(a * 3 + 2);
    d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  }
  const drops = [[72, -50, 11], [-78, 40, 9], [-62, -66, 7], [58, 70, 8], [86, 20, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
  return `${drops}<path d="${d}Z" fill="${fill}"/><path d="M-50 40 Q0 78 52 36 Q20 60 -50 40Z" fill="${dark}" opacity=".4"/>${shine(-26, -28, 18, 9)}`;
}

// dots for 1 … 9, set out like on a dice where it can be
const DOTS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  7: [[-1, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [1, 1]], 8: [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
  9: [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
};
export const MAX_DOTS = 9;
const NUM_COLOURS = [C.red, C.orange, C.yellowD, C.green, C.blue, C.purple, C.pink, C.brown, C.redD];
function dots(n) {
  const sp = 52, col = NUM_COLOURS[(n - 1) % NUM_COLOURS.length];
  return DOTS[n].map(([x, y]) => `<circle cx="${x * sp}" cy="${y * sp + 3}" r="21" fill="${col}"/><circle cx="${x * sp - 6}" cy="${y * sp - 4}" r="6" fill="#fff" opacity=".55"/>`).join('');
}
const bigText = (s, fill, fs = String(s).length > 1 ? 124 : 168) =>
  `<text class="faceText" y="${fs * 0.36}" text-anchor="middle" font-size="${fs}" fill="${fill}">${s}</text>`;

const noBg = (pic) => pic.replace(/<circle class="bg"[^>]*\/>/g, '');
// the shadow filter lives once in the page (index.html has the same <filter>; the gallery adds it too)
export const SHADOW_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lpShadow"><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .24  0 0 0 0 .44  0 0 0 .92 0"/></filter></svg>`;

// What one card shows. f is one of
//   { pic }                 the picture
//   { pic, shadow: true }   its shadow (a flat silhouette)
//   { pic, small: true }    the picture small (the baby), { pic, big: true } big (the mother), both without the round background
//   { colour }              a splash of paint ("red", see COLOURS)
//   { dots: n }, { num: n } n dots, the numeral n
//   { text }                a letter
export function face(f) {
  if (f.colour) return splash(f.colour);
  if (f.dots) return dots(f.dots);
  if (f.num) return bigText(f.num, NUM_COLOURS[(f.num - 1) % NUM_COLOURS.length]);
  if (f.text) return bigText(f.text, f.text === f.text.toUpperCase() ? C.purpleD : C.orangeD);
  const pic = PICS[f.pic];
  if (f.shadow) return `<g filter="url(#lpShadow)">${noBg(pic)}</g>`;
  if (f.small) return `<g transform="translate(0 40) scale(.52)">${noBg(pic)}</g>`;
  if (f.big) return `<g transform="scale(1.04)">${noBg(pic)}</g>`;
  return pic;
}

// how a picture moves when its pair is found (classes in style.css; anything else hops)
const MOVE = {
  drive: ['auto', 'buss', 'rong', 'laev'],
  fly: ['lennuk', 'rakett', 'pteri', 'mesilane', 'õhupall', 'tuulelohe', 'öökull'],
  spin: ['täht', 'päike', 'lill', 'pall', 'süda', 'apelsin'],
  wiggle: ['õun', 'banaan', 'pirn', 'ananass', 'tomat', 'porgand', 'viinamarjad', 'maasikas', 'juust', 'kont', 'tammetõru', 'seen', 'kroon', 'loss', 'trumm', 'robot'],
  swim: ['kala', 'vaal', 'delfiin', 'krabi'],
};
export function moveOf(f) {
  if (f.colour) return 'spin';
  if (f.dots || f.num || f.text) return 'hop';
  for (const [m, ids] of Object.entries(MOVE)) if (ids.includes(f.pic)) return m;
  return 'hop';
}

// ---------- the back of a card: a pattern in the level's colour, a star in the middle ----------
export function back(col = C.purple, dark = C.purpleD) {
  let dotsBg = '';
  for (let y = -80; y <= 80; y += 32)
    for (let x = -80 + (((y + 80) / 32) % 2) * 16; x <= 80; x += 32) dotsBg += `<circle cx="${x}" cy="${y}" r="5" fill="#fff" opacity=".28"/>`;
  return `<rect x="-100" y="-100" width="200" height="200" rx="28" fill="${col}"/>${dotsBg}
    <rect x="-84" y="-84" width="168" height="168" rx="20" fill="none" stroke="#fff" stroke-width="5" opacity=".7" stroke-dasharray="2 12" stroke-linecap="round"/>
    <circle r="46" fill="#fff" opacity=".9"/><circle r="46" fill="none" stroke="${dark}" stroke-width="5" opacity=".35"/>
    ${star5(0, 3, 30, C.yellow)}${shine(-40, -64, 26, 8, -20)}`;
}

export { star5 };
