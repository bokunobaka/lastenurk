// Dot-to-dot pictures: numbered dots joined in order, 1 → 2 → … → N and back to 1, make an outline; when the
// last line is drawn the picture fills in and comes alive. Points are drawn in a 200 × 200 design box and
// placed in the digits' box (src/letters.js) by SCALE and SHIFT, so tracing works in the same units.
// `art` draws the finished picture in the design box (ink as C in src/art.js).
import { lineStroke } from './letters.js';

export const SCALE = 0.6;
export const SHIFT = [5, 5];

const ink = '#3b2e5a';
const poly = (pts, fill, extra = '') => `<path d="M${pts.map((p) => p.join(' ')).join('L')}Z" fill="${fill}" stroke-linejoin="round" ${extra}/>`;
const eye = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.38}" fill="#fff"/>`;
const cheek = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff6f91" opacity=".35"/>`;
const smile = (x, y, w = 9) => `<path d="M${x - w} ${y} q${w} ${w * 0.9} ${2 * w} 0" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`;

function starPts(cx, cy, R, r, n = 5) {
  const out = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r : R;
    out.push([Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr)]);
  }
  return out;
}

export const DOTS = {
  maja: {
    word: ['maja', 'house'],
    pts: [[40, 185], [40, 95], [100, 30], [160, 95], [160, 185]],
    art: (p) => `${poly(p, '#fff1d6')}${poly([[30, 100], [100, 26], [170, 100]], '#ff7a7a')}
      <rect x="84" y="128" width="34" height="57" rx="8" fill="#b07a4f"/><circle cx="110" cy="158" r="3.5" fill="#ffd36b"/>
      <rect x="52" y="112" width="24" height="24" rx="4" fill="#7cc4f0"/><rect x="128" y="112" width="24" height="24" rx="4" fill="#7cc4f0"/>
      <path d="M64 112 v24 M52 124 h24 M140 112 v24 M128 124 h24" stroke="#fff" stroke-width="3"/>
      <rect x="128" y="44" width="16" height="34" fill="#d95858"/>
      <circle cx="140" cy="30" r="8" fill="#e8e4f0"><animate attributeName="cy" values="34;8" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="2s" repeatCount="indefinite"/></circle>`,
  },
  kroon: {
    word: ['kroon', 'crown'],
    pts: [[30, 165], [30, 65], [65, 115], [100, 40], [135, 115], [170, 65], [170, 165]],
    art: (p) => `${poly(p, '#ffd36b')}<rect x="30" y="140" width="140" height="25" fill="#e0ac2c"/>
      <circle cx="60" cy="128" r="11" fill="#ff6f91"/><circle cx="100" cy="122" r="13" fill="#b99af0"/><circle cx="140" cy="128" r="11" fill="#7cc4f0"/>
      <circle cx="30" cy="62" r="8" fill="#ffd36b"/><circle cx="100" cy="37" r="9" fill="#ffd36b"/><circle cx="170" cy="62" r="8" fill="#ffd36b"/>
      <path d="M44 90 L50 140" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>`,
  },
  paat: {
    word: ['paat', 'boat'],
    pts: [[100, 20], [165, 118], [188, 122], [158, 170], [42, 170], [12, 122], [100, 122]],
    art: () => `<path d="M100 20 L165 118 L100 118Z" fill="#fff"/><path d="M100 20 L100 122" stroke="#b07a4f" stroke-width="6"/>
      <path class="flag" d="M100 20 L76 30 L100 40Z" fill="#ff7a7a"/>
      <path d="M188 122 L158 170 L42 170 L12 122Z" fill="#7cc4f0"/><path d="M24 140 H176" stroke="#fff" stroke-width="6" opacity=".7"/>
      <circle cx="70" cy="150" r="8" fill="#fff"/><circle cx="130" cy="150" r="8" fill="#fff"/>
      <path d="M0 184 q16 -10 32 0 t32 0 t32 0 t32 0 t32 0 t32 0" stroke="#4f9fd1" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  },
  täht: {
    word: ['täht', 'star'],
    pts: starPts(100, 106, 92, 40),
    art: (p) => `${poly(p, '#ffd36b', 'stroke="#ffd36b" stroke-width="8"')}${eye(84, 104)}${eye(116, 104)}${smile(100, 122, 10)}${cheek(72, 120)}${cheek(128, 120)}`,
  },
  kala: {
    word: ['kala', 'fish'],
    pts: [[25, 100], [60, 62], [115, 58], [160, 90], [195, 55], [185, 100], [195, 145], [160, 110], [115, 142], [60, 138]],
    art: (p) => `${poly(p, '#ffb15c')}<path d="M160 90 L195 55 L185 100 L195 145 L160 110Z" fill="#e08f3c"/>
      <path d="M95 60 Q105 100 95 140 M125 64 Q135 100 125 136" stroke="#ffd36b" stroke-width="7" fill="none" stroke-linecap="round"/>
      ${eye(55, 92, 9)}${smile(40, 112, 6)}
      <circle cx="10" cy="70" r="6" fill="#fff" stroke="#7cc4f0" stroke-width="3"><animate attributeName="cy" values="80;20" dur="2.4s" repeatCount="indefinite"/></circle>`,
  },
  rakett: {
    word: ['rakett', 'rocket'],
    pts: [[100, 8], [132, 55], [134, 128], [168, 175], [128, 160], [72, 160], [32, 175], [66, 128], [68, 55]],
    art: (p) => `<path d="M84 160 Q100 215 116 160Z" fill="#ffb15c"><animate attributeName="d" values="M84 160 Q100 215 116 160Z;M88 160 Q100 195 112 160Z;M84 160 Q100 215 116 160Z" dur=".3s" repeatCount="indefinite"/></path>
      ${poly(p, '#f3f0fa')}<path d="M134 128 L168 175 L128 160Z M66 128 L32 175 L72 160Z" fill="#ff7a7a"/>
      <path d="M100 8 L132 55 L68 55Z" fill="#ff7a7a"/>
      <circle cx="100" cy="96" r="18" fill="#4f9fd1"/><circle cx="100" cy="96" r="12" fill="#cdeefc"/>`,
  },
  kass: {
    word: ['kass', 'cat'],
    pts: [[48, 178], [30, 100], [42, 22], [82, 62], [118, 62], [158, 22], [170, 100], [152, 178]],
    art: (p) => `${poly(p, '#ffb15c')}<path d="M48 36 L52 70 L74 62Z M152 36 L148 70 L126 62Z" fill="#ff9fc8"/>
      ${eye(76, 112, 9)}${eye(124, 112, 9)}<path d="M92 132 L108 132 L100 142Z" fill="#ff6f91"/>
      <path d="M100 142 q-8 10 -16 4 M100 142 q8 10 16 4" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M78 138 L40 132 M78 146 L42 154 M122 138 L160 132 M122 146 L158 154" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
      ${cheek(62, 136)}${cheek(138, 136)}`,
  },
  süda: {
    word: ['süda', 'heart'],
    pts: [[100, 180], [38, 120], [20, 75], [38, 38], [72, 30], [100, 58], [128, 30], [162, 38], [180, 75], [162, 120]],
    art: (p) => `<g class="beat">
      ${poly(p, '#ff7a9a')}<ellipse cx="55" cy="66" rx="16" ry="10" transform="rotate(-40 55 66)" fill="#fff" opacity=".5"/></g>`,
  },
  dino: {
    word: ['Rex', 'Rex'],
    pts: [[10, 125], [60, 85], [105, 62], [130, 30], [175, 28], [192, 45], [188, 62], [150, 70], [140, 100], [135, 140], [130, 178], [108, 178], [90, 145], [72, 178], [52, 178], [55, 140]],
    art: (p) => `${poly(p, '#7ccf6a')}<path d="M55 140 Q90 150 135 140 L140 100 Q110 120 60 110Z" fill="#fff1b8" opacity=".8"/>
      <circle cx="80" cy="100" r="7" fill="#5fb552"/><circle cx="100" cy="88" r="5" fill="#5fb552"/><circle cx="60" cy="108" r="5" fill="#5fb552"/>
      ${eye(160, 44, 7)}<path d="M162 62 L186 60" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M142 104 q14 4 16 16" stroke="#4f9e45" stroke-width="8" fill="none" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" values="0 142 104;-18 142 104;0 142 104" dur="1s" repeatCount="indefinite"/></path>
      ${cheek(150, 56, 6)}`,
  },
  stella: {
    word: ['Stella', 'Stella'],
    pts: [[10, 140], [38, 120], [52, 88], [66, 104], [80, 66], [95, 98], [110, 60], [125, 100], [140, 74], [152, 106], [178, 110], [196, 126], [180, 142], [155, 136], [152, 172], [134, 172], [128, 150], [80, 152], [76, 172], [56, 172]],
    art: (p) => `${poly(p, '#b99af0')}
      ${poly([[38, 120], [52, 88], [66, 104]], '#ff8fbf')}${poly([[66, 104], [80, 66], [95, 98]], '#ffb3d1')}${poly([[95, 98], [110, 60], [125, 100]], '#ff8fbf')}${poly([[125, 100], [140, 74], [152, 106]], '#ffb3d1')}
      <path d="M40 132 Q100 150 150 132" stroke="#ece2ff" stroke-width="10" fill="none" stroke-linecap="round" opacity=".8"/>
      <circle cx="90" cy="124" r="6" fill="#a283e0"/><circle cx="115" cy="120" r="5" fill="#a283e0"/>
      ${eye(178, 122, 6)}${smile(186, 132, 5)}${cheek(172, 134, 5)}`,
  },
};

// the place of design point p in the digits' box
export const place = (p) => [SHIFT[0] + p[0] * SCALE, SHIFT[1] + p[1] * SCALE];

// a picture's lines, ready for tracing: dot 1 → 2, 2 → 3, …, N → 1
export function strokesOfDots(id) {
  const pts = DOTS[id].pts.map(place);
  return pts.map((p, i) => lineStroke(p, pts[(i + 1) % pts.length]));
}

export function bboxOfDots(id) {
  const pts = DOTS[id].pts.map(place);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

// the finished picture, in the digits' box
export const artOf = (id) => `<g transform="translate(${SHIFT[0]} ${SHIFT[1]}) scale(${SCALE})">${DOTS[id].art(DOTS[id].pts)}</g>`;
