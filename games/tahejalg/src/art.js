// Drawings for Tähejälg (most are Tähejaht's: games/tahejaht/src/art.js), as SVG strings in the books' flat pastel style:
// no outlines, a darker shade underneath, white highlights, pink cheeks.
// Every picture fits a 200 × 200 box around (0, 0); the game moves and scales them.
// Tähti the owl is drawn around her middle, about 300 wide and 400 tall.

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

  dinosaurus: `
    <path d="M-30 20 C-30 -14 10 -22 30 -4 C40 -30 44 -62 60 -72 C74 -80 92 -72 90 -58 C88 -48 76 -48 70 -50 C62 -36 58 -4 56 20 C56 44 40 56 10 56 C-20 56 -40 50 -60 60 C-80 70 -96 62 -88 56 C-70 52 -40 44 -30 20Z" fill="${C.green}"/>
    <path d="M-18 46 h18 v32 q-9 6 -18 0Z M28 44 h18 v34 q-9 6 -18 0Z" fill="${C.greenD}"/>
    <path d="M-4 44 h18 v34 q-9 6 -18 0Z M44 40 h16 v38 q-8 6 -16 0Z" fill="${C.green}"/>
    <circle cx="6" cy="6" r="9" fill="${C.greenD}" opacity=".6"/><circle cx="30" cy="22" r="7" fill="${C.greenD}" opacity=".6"/><circle cx="-12" cy="28" r="6" fill="${C.greenD}" opacity=".6"/>
    ${eye(74, -62, 5)}${smile(84, -54, 4, 3)}${cheek(72, -52, 4)}`,

  elevant: `
    <ellipse cx="-58" cy="-8" rx="40" ry="50" fill="${C.grey}"/><ellipse cx="-58" cy="-6" rx="26" ry="36" fill="#f3b8c8"/>
    <ellipse cx="58" cy="-8" rx="40" ry="50" fill="${C.grey}"/><ellipse cx="58" cy="-6" rx="26" ry="36" fill="#f3b8c8"/>
    <circle cy="-14" r="50" fill="#bcb9cc"/>
    <path d="M-16 10 C-18 40 -14 66 -2 80 C10 92 32 88 34 74 C24 80 14 76 12 64 C10 50 14 30 16 10Z" fill="#bcb9cc"/>
    <path d="M-18 14 q-12 16 -26 14 M18 14 q12 16 26 14" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
    ${eye(-20, -22, 7)}${eye(20, -22, 7)}${cheek(-30, -2)}${cheek(30, -2)}
    ${shine(-20, -48, 10, 5)}`,

  eesel: `
    <path d="M-38 -40 C-56 -70 -60 -96 -48 -98 C-34 -98 -24 -70 -20 -46Z" fill="${C.grey}"/><path d="M-38 -48 C-48 -70 -50 -86 -46 -88 C-38 -84 -32 -68 -28 -52Z" fill="#f3b8c8"/>
    <path d="M38 -40 C56 -70 60 -96 48 -98 C34 -98 24 -70 20 -46Z" fill="${C.grey}"/><path d="M38 -48 C48 -70 50 -86 46 -88 C38 -84 32 -68 28 -52Z" fill="#f3b8c8"/>
    <path d="M-10 -58 q6 -14 12 -2 q6 -12 12 0" fill="${C.greyD}"/>
    <path d="M-44 -20 C-46 -52 46 -52 44 -20 L38 40 C36 64 -36 64 -38 40Z" fill="${C.grey}"/>
    <ellipse cx="0" cy="44" rx="40" ry="32" fill="#e7e3ee"/>
    <ellipse cx="-14" cy="44" rx="5" ry="7" fill="${C.greyD}"/><ellipse cx="14" cy="44" rx="5" ry="7" fill="${C.greyD}"/>
    ${smile(0, 58, 12)}${eye(-20, -16, 7)}${eye(20, -16, 7)}${cheek(-30, 6)}${cheek(30, 6)}`,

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

  hammas: `
    ${disc('#dff3ff')}
    <path d="M-50 -52 C-62 -28 -54 0 -44 18 C-36 34 -40 62 -24 66 C-10 70 -10 30 0 30 C10 30 10 70 24 66 C40 62 36 34 44 18 C54 0 62 -28 50 -52 C38 -72 14 -62 0 -56 C-14 -62 -38 -72 -50 -52Z" fill="#fff"/>
    <path d="M-44 18 C-36 34 -40 62 -24 66 C-10 70 -10 30 0 30 C10 30 10 70 24 66 C40 62 36 34 44 18 C30 28 -30 28 -44 18Z" fill="#cfe3f3"/>
    ${eye(-16, -22, 6)}${eye(16, -22, 6)}${smile(0, -6, 8, 3.5)}${cheek(-28, -8, 6)}${cheek(28, -8, 6)}
    ${star5(56, -60, 12, C.yellow)}${star5(-62, 40, 8, C.yellow)}`,

  iglu: `
    ${disc('#dff3ff')}
    <path d="M-92 50 H92 V62 Q92 70 84 70 H-84 Q-92 70 -92 62Z" fill="#fff"/>
    <path d="M-78 52 A78 82 0 0 1 78 52Z" fill="#fff"/>
    <path d="M-76 30 H76 M-64 6 H64 M-44 -16 H44 M-40 52 V30 M0 30 V6 M40 52 V30 M-30 6 V-16 M30 6 V-16 M-60 30 V6 M60 30 V6 M0 -16 V-30" stroke="#b9d9f0" stroke-width="4" stroke-linecap="round"/>
    <path d="M-26 52 V30 A26 26 0 0 1 26 30 V52Z" fill="#fff"/><path d="M-18 52 V32 A18 18 0 0 1 18 32 V52Z" fill="${C.blueD}"/>`,

  ingel: `
    <path d="M-12 -10 C-50 -40 -92 -30 -90 0 C-88 24 -50 30 -16 14Z" fill="#dcefff"/><path d="M12 -10 C50 -40 92 -30 90 0 C88 24 50 30 16 14Z" fill="#dcefff"/>
    <path d="M-16 14 C-50 30 -80 22 -86 6 C-70 16 -40 14 -14 0Z M16 14 C50 30 80 22 86 6 C70 16 40 14 14 0Z" fill="#b9dbf5"/>
    <path d="M0 -18 L46 78 Q0 92 -46 78Z" fill="${C.pink}"/>
    <path d="M0 -18 L14 12 Q0 18 -14 12Z" fill="${C.pinkD}" opacity=".35"/>
    <circle cy="-40" r="30" fill="${C.tan}"/>
    <path d="M-30 -42 C-32 -70 32 -70 30 -42 C24 -56 -24 -56 -30 -42Z" fill="${C.yellow}"/>
    <ellipse cy="-82" rx="26" ry="8" fill="none" stroke="${C.yellow}" stroke-width="6"/>
    ${eye(-10, -38, 5)}${eye(10, -38, 5)}${smile(0, -26, 6, 3)}${cheek(-18, -28, 5)}${cheek(18, -28, 5)}`,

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

  jäätis: `
    <path d="M-36 0 L0 96 L36 0Z" fill="#e8b273"/>
    <path d="M-30 14 L18 62 M-20 0 L26 46 M30 14 L-18 62 M20 0 L-26 46" stroke="#c98a4f" stroke-width="4" stroke-linecap="round"/>
    <circle cx="0" cy="-8" r="38" fill="${C.pink}"/>
    <path d="M-40 -2 q8 14 18 4 q8 12 20 2 q10 12 20 0 q10 10 22 -4 L40 -10 L-40 -10Z" fill="${C.pink}"/>
    <circle cx="0" cy="-54" r="32" fill="#a8e6cf"/>
    <path d="M-32 -50 q8 12 16 2 q8 10 16 0 q8 10 16 0 q8 8 16 -4 L32 -60 L-32 -60Z" fill="#a8e6cf"/>
    <circle cx="6" cy="-90" r="12" fill="${C.red}"/><path d="M8 -100 q4 -10 14 -12" stroke="${C.greenD}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${shine(-14, -66, 9, 5)}${shine(-18, -20, 9, 5)}
    <circle cx="-10" cy="-50" r="2.5" fill="${C.purple}"/><circle cx="12" cy="-44" r="2.5" fill="${C.yellowD}"/><circle cx="16" cy="-62" r="2.5" fill="${C.pinkD}"/>`,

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

  kell: `
    <path d="M-62 -54 A28 28 0 0 1 -22 -86Z" fill="${C.yellowD}"/><path d="M62 -54 A28 28 0 0 0 22 -86Z" fill="${C.yellowD}"/>
    <path d="M-40 66 L-52 88 M40 66 L52 88" stroke="${C.redD}" stroke-width="10" stroke-linecap="round"/>
    <circle cy="0" r="74" fill="${C.red}"/>
    <circle cy="0" r="58" fill="#fff"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const a = (i * Math.PI) / 6; return `<circle cx="${(Math.sin(a) * 47).toFixed(1)}" cy="${(-Math.cos(a) * 47).toFixed(1)}" r="${i % 3 ? 2.5 : 5}" fill="${ink}"/>`; }).join('')}
    <path d="M0 0 V-36 M0 0 L26 14" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>
    <circle r="6" fill="${C.redD}"/><rect x="-6" y="-92" width="12" height="18" rx="4" fill="${C.redD}"/>
    ${shine(-44, -44, 10, 5)}`,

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

  lusikas: `
    <g transform="rotate(-35)">
    <rect x="-9" y="-6" width="18" height="104" rx="9" fill="${C.grey}"/>
    <ellipse cx="0" cy="-50" rx="36" ry="50" fill="${C.grey}"/>
    <ellipse cx="0" cy="-48" rx="27" ry="40" fill="#cfccdc"/>
    ${shine(-12, -66, 7, 14, 10)}<rect x="-4" y="30" width="8" height="58" rx="4" fill="#cfccdc"/></g>`,

  lumememm: `
    ${disc('#dff3ff')}
    <circle cy="50" r="44" fill="#fff"/><circle cy="-14" r="32" fill="#fff"/>
    <path d="M-26 6 Q0 18 26 6 L28 16 Q0 28 -28 16Z" fill="${C.red}"/><path d="M14 14 l6 30 l12 -4 l-6 -28Z" fill="${C.red}"/>
    <rect x="-30" y="-52" width="60" height="9" rx="3" fill="${ink}"/><rect x="-20" y="-88" width="40" height="40" rx="4" fill="${ink}"/>
    <rect x="-20" y="-62" width="40" height="7" fill="${C.red}"/>
    ${eye(-11, -20, 4.5)}${eye(11, -20, 4.5)}
    <path d="M-2 -12 L26 -6 L-2 -2Z" fill="${C.orange}"/>${cheek(-18, -8, 5)}
    <circle cy="36" r="5" fill="${ink}"/><circle cy="56" r="5" fill="${ink}"/><circle cy="76" r="5" fill="${ink}"/>
    <path d="M-40 30 L-74 8 M-60 20 l-6 -14 M40 30 L74 8 M60 20 l6 -14" stroke="${C.brownD}" stroke-width="5" stroke-linecap="round"/>`,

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

  müts: `
    <circle cy="-62" r="24" fill="${C.yellow}"/><circle cx="-8" cy="-68" r="8" fill="#fff" opacity=".6"/>
    <path d="M-70 30 C-74 -30 -40 -50 0 -50 C40 -50 74 -30 70 30Z" fill="${C.red}"/>
    <path d="M-60 -6 H60 M-66 12 H66" stroke="#fff" stroke-width="7" stroke-dasharray="3 9" stroke-linecap="round"/>
    <rect x="-80" y="26" width="160" height="36" rx="16" fill="${C.redD}"/>
    ${[-60, -40, -20, 0, 20, 40, 60].map((x) => `<path d="M${x} 32 v24" stroke="#ff9a9a" stroke-width="6" stroke-linecap="round"/>`).join('')}
    ${shine(-34, -26, 12, 6)}`,

  mesilane: `
    <ellipse cx="-14" cy="-44" rx="26" ry="38" fill="#e3f4ff" transform="rotate(-25 -14 -44)"/><ellipse cx="20" cy="-44" rx="24" ry="34" fill="#e3f4ff" transform="rotate(20 20 -44)"/>
    <path d="M70 10 L92 14 L70 22Z" fill="${ink}"/>
    <ellipse cx="10" cy="14" rx="66" ry="46" fill="${C.yellow}"/>
    <path d="M-6 -30 C-14 0 -14 30 -6 58 L12 60 C4 30 4 0 12 -32Z M34 -26 C28 0 28 30 34 54 L48 48 C44 24 44 0 48 -20Z" fill="${ink}"/>
    <circle cx="-54" cy="6" r="34" fill="${C.yellow}"/>
    ${eye(-62, 0, 6)}${eye(-40, 0, 6)}${smile(-51, 14, 7, 3)}${cheek(-72, 12, 5)}${cheek(-30, 12, 5)}
    <path d="M-62 -26 q-6 -20 -18 -22 M-46 -26 q2 -20 14 -24" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="-80" cy="-48" r="5" fill="${ink}"/><circle cx="-32" cy="-50" r="5" fill="${ink}"/>`,

  nööp: `
    <circle r="76" fill="${C.purple}"/>
    <circle r="60" fill="${C.purpleD}" opacity=".35"/><circle r="56" fill="${C.purple}"/>
    <circle cx="-18" cy="-18" r="11" fill="#fff"/><circle cx="18" cy="-18" r="11" fill="#fff"/><circle cx="-18" cy="18" r="11" fill="#fff"/><circle cx="18" cy="18" r="11" fill="#fff"/>
    ${shine(-40, -46, 14, 7)}`,

  nool: `
    <g transform="rotate(-35)">
    <rect x="-90" y="-5" width="150" height="10" rx="5" fill="${C.brown}"/>
    <path d="M56 -22 L96 0 L56 22 L64 0Z" fill="${C.grey}"/>
    <path d="M-96 -24 L-62 -4 L-52 -4 L-80 -24Z M-96 24 L-62 4 L-52 4 L-80 24Z" fill="${C.red}"/>
    <path d="M-76 -24 L-48 -4 L-38 -4 L-62 -24Z M-76 24 L-48 4 L-38 4 L-62 24Z" fill="${C.redD}"/></g>`,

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

  puu: `
    <path d="M-14 90 L-10 20 L10 20 L14 90Z" fill="${C.brown}"/>
    <path d="M-2 40 L-26 16 M2 50 L24 28" stroke="${C.brown}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="-38" cy="-6" r="42" fill="${C.green}"/><circle cx="38" cy="-6" r="42" fill="${C.green}"/>
    <circle cx="0" cy="-44" r="50" fill="${C.green}"/><circle cx="0" cy="10" r="36" fill="${C.green}"/>
    <path d="M-80 0 A42 42 0 0 0 4 30 A40 40 0 0 0 80 0 A40 44 0 0 1 4 46 A42 40 0 0 1 -80 0Z" fill="${C.greenD}" opacity=".4"/>
    ${shine(-20, -66, 16, 9)}
    <path d="M-96 90 H96" stroke="${C.green}" stroke-width="8" stroke-linecap="round"/>`,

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

  raamat: `
    <path d="M0 -40 C-30 -60 -70 -60 -90 -50 L-90 60 C-70 50 -30 50 0 70 C30 50 70 50 90 60 L90 -50 C70 -60 30 -60 0 -40Z" fill="${C.blue}"/>
    <path d="M0 -46 C-26 -66 -62 -66 -82 -58 L-82 50 C-62 42 -26 44 0 60Z" fill="#fff"/>
    <path d="M0 -46 C26 -66 62 -66 82 -58 L82 50 C62 42 26 44 0 60Z" fill="#f6f1ff"/>
    <path d="M-68 -38 C-50 -44 -30 -42 -14 -34 M-68 -20 C-50 -26 -30 -24 -14 -16 M-68 -2 C-50 -8 -30 -6 -14 2 M14 -34 C30 -42 50 -44 68 -38 M14 -16 C30 -24 50 -26 68 -20" stroke="#cfc6e6" stroke-width="5" stroke-linecap="round" fill="none"/>
    <path d="M18 4 h40 v28 h-40Z" fill="${C.yellow}"/><circle cx="30" cy="14" r="5" fill="${C.orange}"/><path d="M20 30 l14 -12 l10 8 l12 -8 v14Z" fill="${C.green}"/>
    <path d="M0 -46 V60" stroke="${C.blueD}" stroke-width="4"/>`,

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

  sokk: `
    <path d="M-30 -84 H34 V20 C34 30 40 36 52 40 C80 48 90 62 84 76 C78 90 60 92 40 84 L-20 60 C-36 54 -40 40 -36 24 Z" fill="${C.green}"/>
    <rect x="-34" y="-90" width="72" height="22" rx="6" fill="#fff"/>
    <path d="M-34 -50 H34 M-36 -20 H34" stroke="${C.yellow}" stroke-width="12"/>
    <path d="M40 84 C60 92 78 90 84 76 C88 66 84 56 72 50 C60 60 50 72 40 84Z" fill="${C.purple}"/>
    <path d="M-20 60 C-36 54 -40 40 -36 24 L-10 34 C-14 44 -16 54 -20 60Z" fill="${C.purple}"/>`,

  sebra: `
    ${disc('#e6f6dc')}
    ${horse('#fff', ink, '#6e6480', false, true)}`,

  tool: `
    <rect x="-46" y="-90" width="14" height="180" rx="6" fill="${C.brownD}"/>
    <rect x="32" y="-90" width="14" height="180" rx="6" fill="${C.brownD}"/>
    <rect x="-46" y="-84" width="92" height="22" rx="8" fill="${C.brown}"/><rect x="-46" y="-48" width="92" height="14" rx="6" fill="${C.brown}"/>
    <path d="M-66 4 H66 L58 24 H-58Z" fill="${C.brown}"/><path d="M-62 4 H62 L66 4 Q70 -4 60 -6 H-60 Q-70 -4 -66 4Z" fill="#d49a6a"/>
    <rect x="-62" y="20" width="14" height="70" rx="6" fill="${C.brownD}"/><rect x="48" y="20" width="14" height="70" rx="6" fill="${C.brownD}"/>`,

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

  uss: `
    <path d="M-90 70 Q-50 76 -10 70 T70 70" stroke="#b07a4f" stroke-width="10" fill="none" stroke-linecap="round" opacity=".5"/>
    <path d="M-72 50 C-72 10 -36 10 -30 36 C-24 62 6 62 12 30 C18 -2 48 -10 58 -30" stroke="#f7a1b8" stroke-width="34" fill="none" stroke-linecap="round"/>
    <path d="M-62 30 l8 6 M-36 50 l8 -2 M-8 46 l8 -4 M18 14 l8 2 M34 -6 l8 4" stroke="#e57e9c" stroke-width="4" stroke-linecap="round"/>
    <circle cx="60" cy="-34" r="24" fill="#f7a1b8"/>
    ${eye(52, -38, 5.5)}${eye(68, -38, 5.5)}${smile(60, -26, 6, 3)}${cheek(46, -26, 5)}${cheek(74, -26, 5)}`,

  uks: `
    <path d="M-62 92 V-60 Q-62 -90 0 -90 Q62 -90 62 -60 V92Z" fill="#cfc6e6"/>
    <path d="M-48 92 V-56 Q-48 -78 0 -78 Q48 -78 48 -56 V92Z" fill="${C.brown}"/>
    <rect x="-36" y="-52" width="30" height="50" rx="6" fill="${C.brownD}"/><rect x="6" y="-52" width="30" height="50" rx="6" fill="${C.brownD}"/>
    <rect x="-36" y="14" width="30" height="62" rx="6" fill="${C.brownD}"/><rect x="6" y="14" width="30" height="62" rx="6" fill="${C.brownD}"/>
    <circle cx="34" cy="6" r="7" fill="${C.yellow}"/>
    <rect x="-80" y="88" width="160" height="8" rx="4" fill="${C.greyD}"/>`,

  vaal: `
    <path d="M-4 -46 C-10 -70 -24 -76 -30 -90 M-4 -46 C0 -72 0 -86 -2 -98 M-4 -46 C4 -70 18 -78 26 -90" stroke="${C.blue}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M-92 14 C-92 -40 -40 -48 0 -46 C50 -44 72 -10 70 20 L92 -6 Q98 10 90 24 Q98 40 92 54 L68 36 C60 58 30 68 -10 68 C-60 68 -92 50 -92 14Z" fill="${C.blueD}"/>
    <path d="M-92 14 C-92 50 -60 68 -10 68 C30 68 60 58 68 36 C40 46 -40 54 -92 14Z" fill="#dff3ff"/>
    <path d="M-80 30 q10 4 20 0 M-60 40 q10 4 20 0 M-40 48 q10 4 20 0" stroke="#a7d4f0" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${eye(-50, -4, 7)}${smile(-70, 14, 8, 3.5)}${cheek(-44, 14, 7)}
    <path d="M-96 84 q16 -10 32 0 t32 0 t32 0 t32 0 t32 0 t32 0" stroke="${C.blue}" stroke-width="7" fill="none" stroke-linecap="round"/>`,

  võti: `
    <g transform="rotate(-35)">
    <circle cx="-54" cy="0" r="38" fill="${C.yellow}"/><circle cx="-54" cy="0" r="16" fill="#fff"/>
    <rect x="-20" y="-11" width="112" height="22" rx="8" fill="${C.yellow}"/>
    <path d="M54 10 v24 h12 v-24 M76 10 v16 h12 v-16" fill="${C.yellow}"/>
    <rect x="52" y="8" width="14" height="28" rx="4" fill="${C.yellow}"/><rect x="74" y="8" width="14" height="20" rx="4" fill="${C.yellow}"/>
    <path d="M-92 0 A38 38 0 0 0 -16 0 A38 30 0 0 1 -92 0Z" fill="${C.yellowD}" opacity=".5"/>
    ${shine(-72, -18, 10, 5)}</g>`,

  vihmavari: `
    <path d="M0 -20 V62 Q0 84 -20 84 Q-36 84 -36 68" stroke="${C.brownD}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M-92 -6 C-92 -60 -50 -86 0 -86 C50 -86 92 -60 92 -6 Q77 -20 61 -6 Q46 -20 31 -6 Q15 -20 0 -6 Q-15 -20 -31 -6 Q-46 -20 -61 -6 Q-77 -20 -92 -6Z" fill="${C.purple}"/>
    <path d="M0 -86 C-20 -60 -28 -30 -31 -6 Q-15 -20 0 -6 Q15 -20 31 -6 C28 -30 20 -60 0 -86Z" fill="${C.pink}"/>
    <path d="M0 -86 C-60 -70 -80 -40 -92 -6 Q-77 -20 -61 -6 C-60 -40 -40 -70 0 -86Z M0 -86 C60 -70 80 -40 92 -6 Q77 -20 61 -6 C60 -40 40 -70 0 -86Z" fill="${C.pink}"/>
    <circle cy="-90" r="6" fill="${C.purpleD}"/>
    <path d="M-70 26 l-4 10 M-48 50 l-4 10 M60 30 l-4 10 M40 56 l-4 10" stroke="${C.blue}" stroke-width="6" stroke-linecap="round"/>`,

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

  ämber: `
    <path d="M-62 -36 C-62 -100 62 -100 62 -36" stroke="${C.greyD}" stroke-width="7" fill="none"/>
    <path d="M-66 -40 L66 -40 L50 82 Q0 94 -50 82Z" fill="${C.blue}"/>
    <path d="M-66 -40 L-50 82 Q0 94 50 82 L52 70 Q0 82 -52 70Z" fill="${C.blueD}" opacity=".35"/>
    <ellipse cx="0" cy="-40" rx="66" ry="14" fill="${C.blueD}"/>
    <ellipse cx="0" cy="-38" rx="56" ry="9" fill="#a7dcf8"/>
    <circle cx="-62" cy="-36" r="7" fill="${C.greyD}"/><circle cx="62" cy="-36" r="7" fill="${C.greyD}"/>
    ${shine(-36, 0, 8, 20, 10)}`,

  ämblik: `
    <path d="M0 -100 V-30" stroke="${C.soft}" stroke-width="3"/>
    ${[-1, 1].map((s) => [[-20, -46], [0, -26], [16, -4], [30, 20]].map(([dy, ey]) => `<path d="M0 ${dy * 0.4 + 6} Q${s * 50} ${dy + ey * 0.2 - 16} ${s * 74} ${ey + 22}" stroke="${ink}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')).join('')}
    <ellipse cx="0" cy="20" rx="42" ry="40" fill="#5b4a80"/>
    <circle cx="0" cy="-24" r="28" fill="#5b4a80"/>
    <circle cx="-11" cy="-26" r="11" fill="#fff"/><circle cx="11" cy="-26" r="11" fill="#fff"/>${eye(-10, -25, 6)}${eye(12, -25, 6)}
    ${smile(0, -10, 6, 3)}${cheek(-20, -12, 5)}${cheek(20, -12, 5)}
    ${shine(-16, 4, 10, 6)}`,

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

  üks: `
    ${disc('#e9e0ff')}
    <path d="M-38 -44 L12 -80 L30 -80 L30 54 L56 54 L56 78 L-36 78 L-36 54 L-6 54 L-6 -40 L-26 -26Z" fill="${C.purple}" stroke="${C.purple}" stroke-width="10" stroke-linejoin="round"/>
    <path d="M-36 66 L56 66 L56 78 L-36 78Z" fill="${C.purpleD}" opacity=".5"/>
    ${shine(10, -56, 6, 12, 30)}`,

  ükssarvik: `
    ${disc('#ffd3e8')}
    ${horse('#f6eefc', null, '#ead8f0', true)}`,

  tuulelohe: `
    <path d="M10 56 C0 70 20 80 6 92 M10 56 C30 64 36 80 54 82 M10 56 Q-30 80 -60 74" stroke="${C.soft}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-40 -70 L44 -50 L10 56 L-70 8Z" fill="${C.red}"/>
    <path d="M-40 -70 L44 -50 L-12 -8Z M10 56 L-70 8 L-12 -8Z" fill="${C.yellow}"/>
    <path d="M-40 -70 L10 56 M44 -50 L-70 8" stroke="${C.redD}" stroke-width="4"/>
    <path d="M-22 74 l-12 -8 v16Z M-6 74 l12 -8 v16Z" fill="${C.blue}"/><path d="M36 76 l-10 -8 v16Z M46 76 l10 -8 v16Z" fill="${C.green}"/>`,
  // ---------- new in Tähejälg ----------
  giraff: `
    ${disc('#fff3c9')}
    <path d="M-44 100 C-40 50 -22 -6 4 -40 L34 -26 C14 6 0 56 4 100Z" fill="${C.yellow}"/>
    <path d="M-44 100 C-40 50 -22 -6 4 -40 L-4 -46 C-30 -12 -50 46 -56 100Z" fill="${C.brown}"/>
    <path d="M-30 84 q10 -8 18 2 q-8 12 -18 -2Z M-20 40 q10 -10 20 0 q-10 12 -20 0Z M-6 2 q10 -8 16 2 q-8 10 -16 -2Z M-2 66 q8 -6 14 2 q-6 8 -14 -2Z" fill="${C.orangeD}"/>
    <path d="M4 -78 l-6 -26 M26 -80 l2 -26" stroke="${C.brown}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="-2" cy="-106" r="8" fill="${C.brownD}"/><circle cx="28" cy="-108" r="8" fill="${C.brownD}"/>
    <ellipse cx="-12" cy="-64" rx="16" ry="8" transform="rotate(-30 -12 -64)" fill="${C.yellowD}"/>
    <path d="M-6 -58 C-6 -86 40 -92 62 -70 C78 -54 72 -30 50 -28 C30 -26 -6 -34 -6 -58Z" fill="${C.yellow}"/>
    <path d="M44 -66 C64 -70 80 -56 74 -40 C70 -30 54 -28 44 -32Z" fill="${C.tan}"/>
    <ellipse cx="62" cy="-48" rx="3" ry="4" fill="${C.brownD}"/>
    <circle cx="18" cy="-76" r="5" fill="${C.orangeD}"/><circle cx="4" cy="-50" r="4" fill="${C.orangeD}"/>
    ${eye(26, -60, 7)}${cheek(36, -42, 7)}${smile(52, -36, 6, 3)}`,

  flamingo: `
    ${disc('#ffe3ef')}
    <path d="M-6 30 L-6 96 M-6 96 h12" stroke="${C.pinkD}" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M14 30 L22 60 L2 66" stroke="${C.pinkD}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M-56 4 C-56 -26 -20 -34 14 -24 C40 -16 52 4 40 24 C28 42 -10 44 -36 34 C-48 30 -56 20 -56 4Z" fill="${C.pink}"/>
    <path d="M-50 0 C-30 -12 -4 -8 10 6 C-6 18 -34 20 -50 0Z" fill="${C.pinkD}" opacity=".5"/>
    <path d="M30 -16 C40 -40 20 -54 18 -72 C16 -92 44 -100 56 -84" stroke="${C.pink}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="48" cy="-86" r="15" fill="${C.pink}"/>
    <path d="M58 -94 C76 -94 84 -84 82 -70 C78 -76 70 -80 60 -78Z" fill="#fff"/><path d="M82 -70 C82 -62 78 -58 74 -58 C76 -64 76 -68 72 -74Z" fill="${ink}"/>
    ${eye(48, -90, 4.5)}${cheek(44, -78, 5)}`,

  vulkaan: `
    ${disc('#e3f2ff')}
    <path d="M-30 -66 C-44 -84 -24 -100 -8 -90 C0 -108 28 -104 30 -86 C46 -90 54 -70 40 -62Z" fill="#d9d4e6"/>
    <path d="M-96 84 L-26 -30 L26 -30 L96 84Z" fill="${C.brown}"/>
    <path d="M-96 84 L-26 -30 L-6 -30 L-50 84Z" fill="${C.brownD}" opacity=".45"/>
    <path d="M-26 -30 L26 -30 L34 -16 C24 -4 20 14 12 4 C6 -6 2 18 -8 8 C-14 -2 -20 4 -26 -6 L-34 -16Z" fill="${C.red}"/>
    <path d="M-20 -30 C-16 -48 -4 -52 0 -40 C4 -54 18 -50 20 -30Z" fill="${C.orange}"/>
    <ellipse cx="0" cy="-30" rx="27" ry="6" fill="${C.yellow}"/>
    <path d="M-96 84 Q0 70 96 84 L96 96 L-96 96Z" fill="${C.green}"/>`,

  meduus: `
    ${disc('#dff3ff')}
    ${[-40, -20, 0, 20, 40].map((x, i) => `<path d="M${x} 4 q${i % 2 ? 10 : -10} 18 0 34 q${i % 2 ? -10 : 10} 18 0 34" stroke="${i % 2 ? C.pinkD : C.purple}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')}
    <path d="M-64 6 C-64 -50 -30 -72 0 -72 C30 -72 64 -50 64 6 Q48 -4 32 8 Q16 -4 0 8 Q-16 -4 -32 8 Q-48 -4 -64 6Z" fill="${C.pink}"/>
    <path d="M-64 6 Q-48 -4 -32 8 Q-16 -4 0 8 Q16 -4 32 8 Q48 -4 64 6 C62 -6 60 -14 56 -20 Q40 -14 0 -14 Q-40 -14 -56 -20 C-60 -14 -62 -6 -64 6Z" fill="${C.pinkD}" opacity=".35"/>
    ${shine(-34, -44, 14, 7)}${eye(-20, -26, 7)}${eye(20, -26, 7)}${smile(0, -12, 9)}${cheek(-36, -12)}${cheek(36, -12)}`,

  pesa: `
    ${disc('#e8f7df')}
    <ellipse cx="-24" cy="-6" rx="22" ry="28" fill="#9fd4f5"/><ellipse cx="22" cy="-10" rx="22" ry="28" fill="#bfe4fa"/><ellipse cx="0" cy="0" rx="22" ry="28" fill="${C.blue}"/>
    ${shine(-6, -12, 6, 10, -20)}
    <path d="M-84 6 C-80 56 -40 74 0 74 C40 74 80 56 84 6 C60 20 -60 20 -84 6Z" fill="${C.brown}"/>
    <path d="M-80 14 C-40 34 40 34 80 14 M-74 34 C-34 52 34 52 74 34 M-58 54 C-20 66 20 66 58 54" stroke="${C.brownD}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M-90 8 q10 -12 20 -2 M70 6 q10 -10 20 2 M-40 70 l-10 10 M40 70 l10 10" stroke="${C.brownD}" stroke-width="5" fill="none" stroke-linecap="round"/>`,

  jojo: `
    ${disc('#f1ebff')}
    <circle cx="0" cy="-86" r="10" fill="none" stroke="${C.soft}" stroke-width="5"/>
    <path d="M0 -76 L0 14" stroke="${C.soft}" stroke-width="4"/>
    <circle cx="0" cy="34" r="58" fill="${C.red}"/><circle cx="0" cy="34" r="40" fill="${C.redD}" opacity=".5"/>
    <circle cx="0" cy="34" r="30" fill="${C.yellow}"/><circle cx="0" cy="34" r="8" fill="${C.orange}"/>
    ${shine(-28, 6, 12, 7)}`,

  šokolaad: `
    ${disc('#fff0e0')}
    <g transform="rotate(-12)">
      <rect x="-62" y="-80" width="124" height="160" rx="12" fill="#7a4a2e"/>
      ${[0, 1, 2].map((r) => [0, 1].map((c) => `<rect x="${-52 + c * 54}" y="${-70 + r * 42}" width="48" height="36" rx="6" fill="#8f5a3a"/><rect x="${-48 + c * 54}" y="${-66 + r * 42}" width="40" height="6" rx="3" fill="#a8704c"/>`).join('')).join('')}
      <path d="M-66 10 L66 -10 L66 84 Q66 90 60 90 L-60 90 Q-66 90 -66 84Z" fill="${C.red}"/>
      <path d="M-66 10 L66 -10 L66 2 L-66 22Z" fill="#d9d4e6"/>
      <rect x="-40" y="40" width="80" height="26" rx="13" fill="#fff"/><circle cx="0" cy="53" r="7" fill="${C.redD}"/>
    </g>`,

  süda: `
    <path d="M0 80 C-40 50 -88 18 -88 -28 C-88 -62 -62 -82 -36 -82 C-18 -82 -6 -72 0 -58 C6 -72 18 -82 36 -82 C62 -82 88 -62 88 -28 C88 18 40 50 0 80Z" fill="${C.red}"/>
    <path d="M0 80 C-40 50 -88 18 -88 -28 C-70 10 -30 40 0 56 C30 40 70 10 88 -28 C88 18 40 50 0 80Z" fill="${C.redD}" opacity=".45"/>
    ${shine(-50, -48, 16, 9)}${eye(-24, -18, 7)}${eye(24, -18, 7)}${smile(0, 2, 12)}${cheek(-42, 4, 8)}${cheek(42, 4, 8)}`,
};

// a digit's picture: that many stars (0: an empty plate)
export function countPic(n) {
  if (!n) return `<ellipse cx="0" cy="20" rx="88" ry="40" fill="#d6e6f5"/><ellipse cx="0" cy="14" rx="66" ry="26" fill="#eef6ff"/><ellipse cx="0" cy="34" rx="70" ry="10" fill="#c3d6ea" opacity=".5"/>`;
  const rows = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [3, 3, 3] }[n];
  const wide = Math.max(...rows);
  const gap = Math.min(80, 190 / wide);
  const r = gap * 0.44;
  const top = -((rows.length - 1) * gap) / 2;
  let out = '';
  rows.forEach((k, ri) => {
    for (let i = 0; i < k; i++) out += star5((i - (k - 1) / 2) * gap, top + ri * gap, r, C.yellow);
  });
  return out;
}

// ---------- Tähti the owl ----------
// mood: happy | yay | hmm. The card she holds is drawn by the game between her body and her wing tips.
export function owlBack(mood = 'happy') {
  const P = C.purple, PD = C.purpleD, belly = '#ece2ff';
  const eyes =
    mood === 'yay'
      ? `<path d="M-68 -86 q20 -24 40 0 M28 -86 q20 -24 40 0" stroke="${ink}" stroke-width="9" fill="none" stroke-linecap="round"/>`
      : `<g class="pupils" ${mood === 'hmm' ? 'transform="translate(10 -6)"' : ''}>
          <circle cx="-48" cy="-86" r="21" fill="${ink}"/><circle cx="-56" cy="-94" r="8" fill="#fff"/>
          <circle cx="48" cy="-86" r="21" fill="${ink}"/><circle cx="40" cy="-94" r="8" fill="#fff"/></g>
         <g><ellipse cx="-48" cy="-86" rx="38" ry="0" fill="#fff8ec"><animate attributeName="ry" values="0;0;38;0" keyTimes="0;.93;.965;1" dur="5s" repeatCount="indefinite"/></ellipse>
          <ellipse cx="48" cy="-86" rx="38" ry="0" fill="#fff8ec"><animate attributeName="ry" values="0;0;38;0" keyTimes="0;.93;.965;1" dur="5s" repeatCount="indefinite"/></ellipse></g>`;
  const brows = mood === 'hmm' ? `<path d="M-78 -136 q26 -14 50 -2 M30 -146 q26 -6 48 8" stroke="${PD}" stroke-width="8" fill="none" stroke-linecap="round"/>` : '';
  return `
    <path d="M-104 -120 L-130 -196 L-60 -150Z" fill="${PD}"/><path d="M104 -120 L130 -196 L60 -150Z" fill="${PD}"/>
    ${star5(118, -190, 22, C.yellow)}
    <path d="M-150 -20 C-150 -150 -90 -190 0 -190 C90 -190 150 -150 150 -20 C150 110 100 180 0 180 C-100 180 -150 110 -150 -20Z" fill="${P}"/>
    <path d="M-150 -20 C-150 110 -100 180 0 180 C100 180 150 110 150 -20 C140 100 80 150 0 150 C-80 150 -140 100 -150 -20Z" fill="${PD}" opacity=".35"/>
    <ellipse cx="0" cy="60" rx="104" ry="112" fill="${belly}"/>
    <circle cx="-48" cy="-86" r="42" fill="#fff8ec"/><circle cx="48" cy="-86" r="42" fill="#fff8ec"/>
    ${eyes}${brows}
    <path d="M-16 -50 Q0 -56 16 -50 L0 -22Z" fill="${C.orange}"/>
    ${cheek(-88, -44, 13)}${cheek(88, -44, 13)}
    <ellipse cx="-70" cy="-150" rx="22" ry="10" transform="rotate(-20 -70 -150)" fill="#fff" opacity=".35"/>`;
}
// the wing tips holding the card at its sides (cx ± w/2), and the feet
export function owlFront(w = 250, cy = 70) {
  const x = w / 2;
  return `
    <path d="M-140 -40 C-176 0 -170 ${cy + 20} ${-x - 8} ${cy + 46} C${-x + 18} ${cy + 40} ${-x + 26} ${cy + 10} ${-x + 18} ${cy - 20} C-130 ${cy - 50} -120 -20 -140 -40Z" fill="${C.purpleD}"/>
    <path d="M140 -40 C176 0 170 ${cy + 20} ${x + 8} ${cy + 46} C${x - 18} ${cy + 40} ${x - 26} ${cy + 10} ${x - 18} ${cy - 20} C130 ${cy - 50} 120 -20 140 -40Z" fill="${C.purpleD}"/>
    <path d="M-56 170 l-12 22 M-44 172 v24 M-32 170 l12 22 M32 170 l-12 22 M44 172 v24 M56 170 l12 22" stroke="${C.orange}" stroke-width="10" stroke-linecap="round"/>`;
}
// the branch Tähti sits on
export const branch = (w = 320) =>
  `<rect x="${-w / 2}" y="186" width="${w}" height="22" rx="11" fill="${C.brown}"/><rect x="${-w / 2 + 14}" y="200" width="${w - 28}" height="6" rx="3" fill="${C.brownD}" opacity=".6"/>
   <path d="M${w / 2 - 40} 196 q20 -30 46 -30 q-6 26 -46 30Z" fill="${C.green}"/>`;

// a little star for the progress row
export const smallStar = (x, y, r, on) => star5(x, y, r, on ? C.yellow : '#e3dcef');

export { star5 };
