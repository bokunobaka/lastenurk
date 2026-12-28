// The pictures: most are shared with Tähejaht and Leia paar, the rest are drawn here in the same style.
// Every picture fits a 200 × 200 box around (0, 0).
import { PICS as LETTERS, C } from '../../tahejaht/src/art.js';
import { PICS as PAIRS } from '../../leia-paar/src/art.js';

const ink = C.ink;
const eye = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.38}" fill="#fff"/>`;
const cheek = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff6f91" opacity=".35"/>`;
const smile = (x, y, w = 9, sw = 4) => `<path d="M${x - w} ${y} q${w} ${w * 0.9} ${2 * w} 0" stroke="${ink}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
const shine = (x, y, rx, ry, rot = -35) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#fff" opacity=".6"/>`;

const OWN = {
  luu: PAIRS.kont,

  kuu: `
    <circle r="96" fill="#4a4a8c"/>
    <circle cx="-58" cy="-34" r="4" fill="#fff"/><circle cx="62" cy="-44" r="5" fill="#fff"/><circle cx="66" cy="32" r="3.5" fill="#fff"/><circle cx="-60" cy="40" r="3.5" fill="#fff"/><circle cx="34" cy="-72" r="3" fill="#fff"/>
    <path d="M14 -68 C-34 -66 -56 -30 -50 8 C-44 50 -8 72 34 60 C6 48 -8 26 -8 -4 C-8 -34 0 -54 14 -68Z" fill="${C.yellow}"/>
    <path d="M-50 8 C-44 50 -8 72 34 60 C0 62 -34 44 -50 8Z" fill="${C.yellowD}" opacity=".5"/>
    ${eye(-26, -8, 6)}<path d="M-28 18 q8 8 16 2" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>${cheek(-34, 12, 6)}`,

  suu: `
    <path d="M-88 -8 C-60 -44 -30 -56 0 -38 C30 -56 60 -44 88 -8 C62 50 30 66 0 66 C-30 66 -62 50 -88 -8Z" fill="#ff6f7f"/>
    <path d="M-88 -8 C-62 50 -30 66 0 66 C30 66 62 50 88 -8 C60 26 30 42 0 42 C-30 42 -60 26 -88 -8Z" fill="${C.redD}" opacity=".6"/>
    <path d="M-68 -8 C-40 -26 -20 -24 0 -18 C20 -24 40 -26 68 -8 C44 30 22 38 0 38 C-22 38 -44 30 -68 -8Z" fill="#7a2743"/>
    <path d="M-54 -15 C-34 -24 -18 -23 0 -18 C18 -23 34 -24 54 -15 C36 2 -36 2 -54 -15Z" fill="#fff"/>
    <ellipse cx="0" cy="26" rx="28" ry="12" fill="#ff9fb4"/>${shine(-44, -30, 12, 5, -25)}`,

  tass: `
    <path d="M52 -22 C98 -34 100 38 46 34" stroke="${C.blueD}" stroke-width="14" fill="none"/>
    <path d="M-66 -40 H58 C60 20 46 62 22 66 H-30 C-54 62 -68 20 -66 -40Z" fill="${C.blue}"/>
    <path d="M58 -40 C60 20 46 62 22 66 H-4 C26 50 38 10 36 -40Z" fill="${C.blueD}" opacity=".45"/>
    <ellipse cx="-4" cy="-40" rx="62" ry="13" fill="#e8f7ff"/><ellipse cx="-4" cy="-38" rx="50" ry="8" fill="${C.brown}"/>
    <ellipse cx="-4" cy="76" rx="72" ry="11" fill="#d9ecf7"/>
    <circle cx="-32" cy="6" r="9" fill="#fff" opacity=".85"/><circle cx="2" cy="24" r="9" fill="#fff" opacity=".85"/><circle cx="26" cy="-4" r="9" fill="#fff" opacity=".85"/>
    <path d="M-22 -62 q-10 -12 0 -22 M10 -62 q-10 -12 0 -22" stroke="#c9d6e2" stroke-width="6" fill="none" stroke-linecap="round"/>`,

  kana: `
    <path d="M-54 -20 C-92 -58 -96 -24 -80 0 C-96 2 -92 26 -66 26Z" fill="${C.brownD}"/>
    <path d="M-70 0 C-50 30 -20 -4 10 -34 C14 -66 58 -70 64 -36 C70 20 46 64 -4 64 C-46 64 -68 36 -70 0Z" fill="#f4e8d4"/>
    <path d="M-70 0 C-68 36 -46 64 -4 64 C36 64 60 36 64 0 C44 36 -30 52 -70 0Z" fill="${C.tan}" opacity=".7"/>
    <path d="M22 -58 q-4 -20 10 -16 q6 -16 14 -2 q14 -6 10 14Z" fill="${C.red}"/>
    <path d="M62 -40 L84 -30 L62 -22Z" fill="${C.orange}"/><path d="M58 -20 q8 16 -4 18 q-8 -6 -4 -18Z" fill="${C.red}"/>
    <path d="M-40 14 C-24 38 10 34 18 8 C0 14 -20 14 -40 14Z" fill="#d9c3a0"/>
    ${eye(46, -38, 6)}${cheek(38, -22, 6)}
    <path d="M-14 64 V84 M-26 88 L-14 82 L-2 88 M16 62 V84 M4 88 L16 82 L28 88" stroke="${C.orange}" stroke-width="7" stroke-linecap="round" fill="none"/>`,

  mesi: `
    <path d="M-58 -36 C-78 -10 -78 50 -54 74 H54 C78 50 78 -10 58 -36Z" fill="#ffc23d"/>
    <path d="M58 -36 C78 -10 78 50 54 74 H20 C52 40 50 -10 34 -36Z" fill="${C.yellowD}" opacity=".6"/>
    <rect x="-64" y="-60" width="128" height="28" rx="12" fill="${C.orangeD}"/>
    <path d="M-50 -34 H34 V-8 q-8 12 -16 0 V-18 q-8 -8 -14 2 V12 q-10 14 -20 0 V-16 q-8 -8 -14 0 q-10 10 -20 -2Z" fill="#ffe59a"/>
    <rect x="-42" y="18" width="84" height="40" rx="12" fill="#fff6e2"/>
    <g transform="translate(0 38)"><ellipse cx="-6" cy="-10" rx="9" ry="7" fill="#cdeefc" transform="rotate(-25 -6 -10)"/><ellipse cx="7" cy="-10" rx="9" ry="7" fill="#cdeefc" transform="rotate(25 7 -10)"/><ellipse rx="19" ry="12" fill="${C.yellow}"/><path d="M-6 -11 V11 M5 -11 V11" stroke="${ink}" stroke-width="5"/><circle cx="15" cy="-2" r="2.5" fill="${ink}"/></g>
    <path d="M46 -96 L22 -56" stroke="${C.brown}" stroke-width="10" stroke-linecap="round"/>${shine(-50, 4, 5, 18, 0)}`,

  vesi: `
    <path d="M-50 -76 H50 L38 80 Q36 86 28 86 H-28 Q-36 86 -38 80Z" fill="#e9f7ff" stroke="#bfe2f3" stroke-width="5"/>
    <path d="M-45 -30 Q-22 -42 0 -30 T45 -30 L36 74 Q34 80 28 80 H-28 Q-34 80 -36 74Z" fill="${C.blue}"/>
    <path d="M45 -30 L36 74 Q34 80 28 80 H4 Q26 40 26 -33 Q36 -36 45 -30Z" fill="${C.blueD}" opacity=".45"/>
    <circle cx="-14" cy="16" r="6" fill="#fff" opacity=".7"/><circle cx="8" cy="40" r="4.5" fill="#fff" opacity=".7"/><circle cx="-8" cy="54" r="4" fill="#fff" opacity=".7"/><circle cx="12" cy="0" r="4" fill="#fff" opacity=".7"/>
    <path d="M-36 -62 L-30 20" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>`,

  sall: `
    <path d="M10 -20 L44 -28 L62 66 L24 74Z" fill="${C.redD}"/>
    <path d="M-66 -52 C-60 -10 60 -10 66 -52 C82 -40 80 -6 58 8 C20 28 -34 26 -62 6 C-82 -10 -80 -42 -66 -52Z" fill="${C.red}"/>
    <path d="M-66 -52 C-40 -74 40 -74 66 -52 C50 -28 -50 -28 -66 -52Z" fill="${C.redD}"/>
    <path d="M-22 4 L22 0 L24 76 L-18 80Z" fill="${C.red}"/>
    <path d="M-21 24 L23 20 L23 34 L-20 38Z M-19 52 L24 48 V62 L-18 66Z" fill="#fff"/>
    <path d="M-50 -22 q-6 16 -2 30 l14 6 q-6 -16 0 -30Z M44 -20 q8 16 2 32 l-14 6 q6 -18 -2 -32Z" fill="#fff"/>
    <path d="M-14 80 v14 M-2 79 v14 M10 78 v14 M22 77 v14 M32 73 l2 13 M44 71 l2 13 M56 68 l2 13" stroke="${C.red}" stroke-width="6" stroke-linecap="round"/>`,

  kelk: `
    <path d="M-80 54 H62 C90 54 94 22 72 14" stroke="${C.redD}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M-50 52 V14 M0 52 V14 M46 52 V14" stroke="${C.red}" stroke-width="11"/>
    <rect x="-82" y="-10" width="146" height="14" rx="7" fill="${C.orange}"/><rect x="-82" y="4" width="146" height="14" rx="7" fill="${C.brown}"/>
    <path d="M62 2 C84 -10 84 -44 50 -46" stroke="${C.blueD}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M-92 72 H92" stroke="#cfe3f2" stroke-width="12" stroke-linecap="round"/>
    <circle cx="-60" cy="-50" r="6" fill="#cfe3f2"/><circle cx="-14" cy="-66" r="5" fill="#cfe3f2"/><circle cx="16" cy="-34" r="6" fill="#cfe3f2"/>`,

  karp: `
    <path d="M-70 -14 L0 10 V84 L-70 56Z" fill="#d9a26a"/><path d="M70 -14 L0 10 V84 L70 56Z" fill="#b97f49"/>
    <path d="M-70 -14 L0 -38 L70 -14 L0 10Z" fill="#8a5a35"/>
    <path d="M-70 -14 L0 10 L-22 34 L-94 8Z" fill="#ecc08d"/><path d="M70 -14 L0 10 L22 34 L94 8Z" fill="#dba76f"/>
    <path d="M-70 -14 L0 -38 L-14 -66 L-84 -42Z" fill="#e3b27c"/><path d="M70 -14 L0 -38 L14 -66 L84 -42Z" fill="#ecc08d"/>
    <path d="M-52 38 l22 8" stroke="#b97f49" stroke-width="6" stroke-linecap="round"/>`,

  palk: `
    <path d="M-76 -28 H50 V44 H-76 C-98 40 -98 -24 -76 -28Z" fill="${C.brown}"/>
    <path d="M-88 18 H50 V44 H-76 Q-88 40 -88 18Z" fill="${C.brownD}" opacity=".6"/>
    <path d="M-66 -8 H-20 M-46 14 H20 M-4 -12 H22 M-70 30 H-34" stroke="${C.brownD}" stroke-width="5" stroke-linecap="round"/>
    <path d="M-40 -26 L-52 -58 L-32 -62 L-18 -26Z" fill="${C.brown}"/><ellipse cx="-42" cy="-60" rx="10" ry="5" fill="${C.tan}"/>
    <ellipse cx="54" cy="8" rx="28" ry="38" fill="${C.tan}"/><ellipse cx="54" cy="8" rx="18" ry="26" fill="none" stroke="#d3a571" stroke-width="5"/><ellipse cx="54" cy="8" rx="7" ry="11" fill="#d3a571"/>
    <path d="M10 -28 q6 -28 34 -26 q-4 24 -34 26Z" fill="${C.green}"/>`,

  lehm: `
    <path d="M-46 -52 C-76 -62 -74 -90 -62 -94 C-58 -78 -46 -72 -32 -68Z M46 -52 C76 -62 74 -90 62 -94 C58 -78 46 -72 32 -68Z" fill="${C.tan}"/>
    <ellipse cx="-74" cy="-34" rx="26" ry="15" transform="rotate(-14 -74 -34)" fill="#5a4a72"/><ellipse cx="74" cy="-34" rx="26" ry="15" transform="rotate(14 74 -34)" fill="#5a4a72"/>
    <path d="M-56 -30 C-56 -84 56 -84 56 -30 L46 40 C42 70 -42 70 -46 40Z" fill="#fff"/>
    <path d="M56 -30 C56 -62 34 -72 10 -71 C4 -40 20 -14 52 -4Z" fill="#5a4a72"/>
    <path d="M-52 0 C-34 2 -30 22 -44 40 L-47 34Z" fill="#5a4a72"/>
    <ellipse cx="0" cy="46" rx="56" ry="36" fill="#ffb9cc"/><ellipse cx="-20" cy="38" rx="7" ry="9" fill="${C.pinkD}"/><ellipse cx="20" cy="38" rx="7" ry="9" fill="${C.pinkD}"/>${smile(0, 58, 14)}
    ${eye(-24, -18, 8)}<circle cx="26" cy="-18" r="12" fill="#fff"/>${eye(26, -18, 8)}${cheek(-40, 4)}${cheek(42, 6)}`,

  karu: `
    <circle cx="-54" cy="-54" r="26" fill="${C.brown}"/><circle cx="-54" cy="-54" r="14" fill="${C.tan}"/>
    <circle cx="54" cy="-54" r="26" fill="${C.brown}"/><circle cx="54" cy="-54" r="14" fill="${C.tan}"/>
    <ellipse cx="0" cy="8" rx="78" ry="74" fill="${C.brown}"/><path d="M-78 8 A78 74 0 0 0 78 8 A84 60 0 0 1 -78 8Z" fill="${C.brownD}" opacity=".4"/>
    <ellipse cx="0" cy="34" rx="40" ry="32" fill="${C.tan}"/><ellipse cx="0" cy="18" rx="15" ry="11" fill="${ink}"/>
    <path d="M0 28 V40 M-16 42 Q-8 52 0 42 Q8 52 16 42" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${eye(-32, -10, 9)}${eye(32, -10, 9)}${cheek(-50, 18, 10)}${cheek(50, 18, 10)}`,

  paat: `
    <path d="M-4 -90 V26" stroke="${C.brownD}" stroke-width="9" stroke-linecap="round"/>
    <path d="M6 -84 C50 -60 70 -20 72 10 H6Z" fill="#fff" stroke="#e1e6f2" stroke-width="3"/><path d="M-14 -66 C-40 -44 -56 -16 -60 10 H-14Z" fill="${C.yellow}"/>
    <path d="M-92 22 H92 C84 56 66 70 44 70 H-44 C-66 70 -84 56 -92 22Z" fill="${C.red}"/><path d="M-84 42 H84 C76 62 62 70 44 70 H-44 C-62 70 -76 62 -84 42Z" fill="${C.redD}" opacity=".6"/>
    <path d="M-98 74 q12 -12 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 V90 H-98Z" fill="${C.blue}"/>`,

  piim: `
    <path d="M-44 -34 L-22 -72 H34 L52 -34Z" fill="#dff0fb"/><rect x="-24" y="-90" width="60" height="22" rx="5" fill="${C.blueD}"/>
    <rect x="-46" y="-36" width="70" height="122" rx="6" fill="#fff"/><path d="M22 -36 H52 V78 Q52 86 44 86 H22Z" fill="#d5e4f0"/>
    <path d="M-46 34 q18 -16 35 0 t35 0 V80 Q24 86 18 86 H-40 Q-46 86 -46 80Z" fill="${C.blue}"/><path d="M22 34 q14 -14 30 0 V78 Q52 86 44 86 H22Z" fill="${C.blueD}"/>
    <g transform="translate(-11 0) scale(.3)"><path d="M-56 -30 C-56 -84 56 -84 56 -30 L46 40 C42 70 -42 70 -46 40Z" fill="#f3eefb"/><path d="M56 -30 C56 -62 34 -72 10 -71 C4 -40 20 -14 52 -4Z" fill="#5a4a72"/><ellipse cx="-74" cy="-34" rx="26" ry="15" fill="#5a4a72"/><ellipse cx="74" cy="-34" rx="26" ry="15" fill="#5a4a72"/><ellipse cy="46" rx="56" ry="36" fill="#ffb9cc"/><circle cx="-24" cy="-16" r="11" fill="${ink}"/><circle cx="24" cy="-16" r="11" fill="${ink}"/></g>`,

  nahkhiir: `
    <path d="M-20 -10 C-40 -46 -74 -48 -98 -30 C-84 -20 -84 0 -86 14 C-74 4 -62 8 -56 22 C-46 12 -34 16 -26 32Z" fill="${C.purpleD}"/>
    <path d="M20 -10 C40 -46 74 -48 98 -30 C84 -20 84 0 86 14 C74 4 62 8 56 22 C46 12 34 16 26 32Z" fill="${C.purpleD}"/>
    <path d="M-34 -26 L-34 -72 L-6 -46Z M34 -26 L34 -72 L6 -46Z" fill="${C.purple}"/>
    <ellipse cx="0" cy="8" rx="42" ry="52" fill="${C.purple}"/><ellipse cx="0" cy="28" rx="25" ry="26" fill="#e2d4fb"/>
    ${eye(-16, -12, 8)}${eye(16, -12, 8)}${smile(0, 6, 10)}<path d="M-7 10 l3 8 l3 -7 M1 11 l3 7 l3 -8" fill="#fff"/>${cheek(-28, 4)}${cheek(28, 4)}
    <path d="M-14 58 v12 M14 58 v12" stroke="${C.purpleD}" stroke-width="7" stroke-linecap="round"/>`,

  kelluke: `
    <circle cy="66" r="17" fill="${C.orangeD}"/><circle cy="-74" r="13" fill="none" stroke="${C.yellowD}" stroke-width="9"/>
    <path d="M0 -66 C44 -66 50 -20 54 16 C56 34 68 40 74 56 H-74 C-68 40 -56 34 -54 16 C-50 -20 -44 -66 0 -66Z" fill="${C.yellow}"/>
    <path d="M0 -66 C44 -66 50 -20 54 16 C56 34 68 40 74 56 H26 C34 20 26 -40 0 -66Z" fill="${C.yellowD}" opacity=".5"/>
    <rect x="-80" y="48" width="160" height="16" rx="8" fill="${C.orange}"/>${shine(-28, -20, 7, 24, 12)}`,

  voodi: `
    <rect x="-92" y="-48" width="16" height="120" rx="8" fill="${C.brownD}"/><rect x="78" y="-10" width="16" height="82" rx="8" fill="${C.brownD}"/>
    <rect x="-80" y="28" width="162" height="24" fill="${C.brown}"/><rect x="-78" y="2" width="160" height="30" rx="10" fill="#fff"/>
    <rect x="-76" y="-22" width="52" height="30" rx="13" fill="#e2d4fb"/>
    <path d="M-30 -6 Q0 -22 30 -10 Q60 -20 82 -4 V34 H-30Z" fill="${C.pink}"/><path d="M-30 -6 Q-14 -14 -2 -14 V34 H-30Z" fill="#ffd0e3"/>
    <circle cx="18" cy="8" r="6" fill="#fff"/><circle cx="44" cy="18" r="6" fill="#fff"/><circle cx="62" cy="0" r="6" fill="#fff"/>`,
};

export const PICS = { ...PAIRS, ...LETTERS, ...OWN };
