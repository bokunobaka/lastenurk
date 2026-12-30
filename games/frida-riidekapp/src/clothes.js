// The drawings of everything one can wear. Each is a function of its look { f, c, d } = fill (colour or pattern), plain colour, dark
// colour, and gives parts by layer. Frida stands with her feet at (0, 0), looks at us and is 350 tall; leg, foot, arm and hand are drawn for
// the side x > 0 and mirrored. Hats, scarves and things in the hand are the same for Rex, moved to his head, neck and hand (dolls.js);
// what goes round his body, feet or eyes has its own drawing: rBody (under his front leg), rCoat (over it), rFoot, rFace, rBack, rArm (sleeve).
import { COLOURS, ITEMS } from './wear.js';

const n = (v) => +v.toFixed(1);
const ink = '#3b2e5a';
export const star5 = (x, y, r, fill, more = '') => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.48 : r;
    d += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`;
  }
  return `<path d="${d}Z" fill="${fill}" stroke="${fill}" stroke-width="${n(r * 0.22)}" stroke-linejoin="round" ${more}/>`;
};
export const heart = (x, y, s, fill, more = '') => `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" d="M0 9 C-16 -2 -10 -12 -4 -11 Q0 -10 0 -6 Q0 -10 4 -11 C10 -12 16 -2 0 9Z" fill="${fill}" ${more}/>`;

// ---------- patterns: one <pattern> for each colour, all in one hidden drawing on the page ----------
const ON = { white: '#ff8fb8', yellow: '#ff7a5c' }; // figures on light cloth; white on the rest
export function patternDefs() {
  let o = '';
  for (const [c, [fill]] of Object.entries(COLOURS)) {
    const on = ON[c] || '#ffffff', ground = (w, h) => `<rect width="${w}" height="${h}" fill="${fill}"/>`;
    const pat = (p, w, h, inner, tr = '') => `<pattern id="p-${p}-${c}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${tr && ` patternTransform="${tr}"`}>${ground(w, h)}${inner}</pattern>`;
    o += pat('dots', 22, 22, `<circle cx="5.5" cy="5.5" r="4.4" fill="${on}"/><circle cx="16.5" cy="16.5" r="4.4" fill="${on}"/>`);
    o += pat('stripes', 16, 16, `<rect y="0" width="16" height="7" fill="${on}"/>`);
    o += pat('hearts', 28, 26, heart(7, 8, 0.62, on) + heart(21, 21, 0.62, on));
    o += pat('stars', 30, 28, star5(8, 8, 6, on) + star5(23, 22, 6, on));
  }
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${o}</defs></svg>`;
}
export function look(v) {
  const [c, d] = COLOURS[v.c];
  return { f: v.p === 'plain' ? c : `url(#p-${v.p}-${v.c})`, c, d, on: v.p === 'plain' ? c : ON[v.c] || '#fff', white: v.c === 'white' };
}

// ---------- shapes used more than once ----------
const line = (d, c, w, more = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const shape = (d, f, s = '', w = 3) => `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`;
// a sleeve along the arm: w = width, to = how far down (0 … 1)
function sleeve({ f, d }, w, to = 1) {
  const path = to >= 1 ? `M33 -211 Q55 -186 65 -153` : `M33 -211 Q44 -199 ${n(33 + 27 * to)} ${n(-211 + 47 * to)}`;
  return line(path, d, w + 5) + line(path, f, w);
}
const cuff = (c, w) => line(`M${65 - w / 2} -151 L${65 + w / 2 - 2} -157`, c, 9);
const TORSO = 'M-22 -231 Q-38 -229 -41 -212 L-34 -170 L-37 -140 Q0 -132 37 -140 L34 -170 L41 -212 Q38 -229 22 -231 Q0 -216 -22 -231Z';
const LONG = (y, w) => `M-22 -232 Q-41 -230 -45 -212 L-39 -170 L${-w} ${y} Q0 ${y + 11} ${w} ${y} L39 -170 L45 -212 Q41 -230 22 -232 Q0 -218 -22 -232Z`;
const LEG = 'M4 -152 L38 -152 L31 -22 L8 -22Z';
// Rex's body: a shirt down to y, w wide at the hem
const RB = (y, w) => `M${-w} ${y} C-76 -130 -64 -204 0 -206 C64 -204 76 -130 ${w} ${y} Q0 ${y + 20} ${-w} ${y}Z`;
const rBoot = (c, d, x, tall = 48) => `<path d="M${x - 24} ${-tall + 4} h46 l3 ${tall - 20} q24 0 24 16 h-74Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/>`;

// ---------- everything, by id ----------
export const DRAW = {
  // tops
  tshirt: (v) => ({ body: shape(TORSO, v.f, v.d), arm: sleeve(v, 23, 0.55), rBody: shape(RB(-88, 60), v.f, v.d), rArm: [v, 0.5] }),
  sweater: (v) => ({
    body: shape(TORSO, v.f, v.d) + line('M-36 -141 Q0 -133 36 -141', v.d, 8) + line('M-20 -230 Q0 -216 20 -230', v.d, 8),
    arm: sleeve(v, 22) + cuff(v.d, 22),
    rBody: shape(RB(-84, 58), v.f, v.d) + line('M-57 -84 Q0 -64 57 -84', v.d, 9), rArm: [v, 1],
  }),
  // bottoms
  trousers: (v) => ({ leg: shape(LEG, v.f, v.d), hip: shape('M-38 -156 Q0 -148 38 -156 L38 -132 Q0 -118 -38 -132Z', v.f) + line('M-37 -154 Q0 -146 37 -154', v.d, 7) }),
  shorts: (v) => ({ leg: shape('M3 -152 L38 -152 L41 -100 L4 -98Z', v.f, v.d), hip: shape('M-37 -156 Q0 -148 37 -156 L37 -128 Q0 -116 -37 -128Z', v.f) + line('M-37 -154 Q0 -146 37 -154', v.d, 7) }),
  skirt: (v) => ({ skirt: shape('M-34 -168 Q0 -160 34 -168 L64 -98 Q48 -84 32 -92 Q16 -80 0 -90 Q-16 -80 -32 -92 Q-48 -84 -64 -98Z', v.f, v.d) + line('M-34 -166 Q0 -158 34 -166', v.d, 8) }),
  snowpants: (v) => ({
    leg: shape('M2 -152 L42 -152 L42 -26 Q22 -18 3 -26Z', v.f, v.d) + line('M5 -66 Q22 -60 41 -66', v.d, 3),
    hip: shape('M-41 -168 Q0 -160 41 -168 L42 -130 Q0 -112 -42 -130Z', v.f) + line('M-40 -166 Q0 -158 40 -166', v.d, 7) + line('M-26 -166 L-24 -226 M26 -166 L24 -226', v.d, 8),
  }),
  // dresses and the like
  ballgown: (v) => ({
    skirt: shape('M-32 -176 C-58 -140 -92 -84 -104 -26 Q-88 -10 -70 -22 Q-52 -6 -35 -20 Q-18 -6 0 -20 Q18 -6 35 -20 Q52 -6 70 -22 Q88 -10 104 -26 C92 -84 58 -140 32 -176Z', v.f, v.d)
      + `<g opacity=".5">${line('M-40 -156 C-60 -112 -66 -70 -68 -30 M0 -160 V-30 M40 -156 C60 -112 66 -70 68 -30', v.d, 3)}</g>`
      + [-60, -20, 20, 60].map((x) => `<circle cx="${x}" cy="${x % 60 ? -62 : -84}" r="5" fill="#ffd45e"/>`).join(''),
    body: shape('M-26 -224 Q-39 -222 -39 -208 L-32 -168 Q0 -158 32 -168 L39 -208 Q39 -222 26 -224 Q12 -212 0 -210 Q-12 -212 -26 -224Z', v.f, v.d) + line('M-31 -170 Q0 -160 31 -170', '#ffd45e', 9) + heart(0, -168, 0.9, v.d),
    arm: `<circle cx="39" cy="-205" r="17" fill="${v.f}" stroke="${v.d}" stroke-width="3"/>`,
  }),
  sundress: (v) => ({
    skirt: shape('M-32 -180 L-66 -88 Q-33 -72 0 -74 Q33 -72 66 -88 L32 -180Z', v.f, v.d) + line('M-64 -90 Q-32 -75 0 -77 Q32 -75 64 -90', v.on === v.c ? '#fff' : v.d, 6),
    body: shape('M-27 -214 Q0 -206 27 -214 L33 -174 Q0 -166 -33 -174Z', v.f, v.d) + line('M-22 -213 L-20 -231 M22 -213 L20 -231', v.d, 8) + line('M-32 -178 Q0 -168 32 -178', v.d, 6),
  }),
  pyjamas: (v) => ({
    leg: shape(LEG, v.f, v.d) + line('M8 -24 L31 -24', v.d, 7),
    body: shape(LONG(-134, 41), v.f, v.d) + line('M-21 -229 L0 -204 L21 -229', '#fff', 8) + [-190, -170, -150].map((y) => `<circle cy="${y}" r="4.5" fill="#fff" stroke="${v.d}" stroke-width="2"/>`).join(''),
    arm: sleeve(v, 22),
    rBody: shape(RB(-62, 56), v.f, v.d) + [-158, -128, -98].map((y) => `<circle cx="34" cy="${y}" r="5" fill="#fff" stroke="${v.d}" stroke-width="2"/>`).join(''), rArm: [v, 1], rLegs: v,
  }),
  swimsuit: (v) => ({ body: shape('M-24 -231 Q-37 -227 -38 -210 L-35 -168 L-38 -112 L-4 -111 L0 -130 L4 -111 L38 -112 L35 -168 L38 -210 Q37 -227 24 -231 Q0 -211 -24 -231Z', v.f, v.d) + line('M-36 -166 Q0 -157 36 -166', '#fff', 7) + line('M-37 -114 L-5 -113 M37 -114 L5 -113', '#fff', 5) }),
  // coats
  raincoat: (v) => ({
    body: shape(LONG(-104, 56), v.f, v.d) + line('M0 -216 V-98', v.d, 3) + line('M-21 -229 Q0 -214 21 -229', v.d, 9) + [-192, -162, -132].map((y) => `<circle cx="8" cy="${y}" r="5" fill="#fff" stroke="${v.d}" stroke-width="2"/>`).join('') + line('M-42 -136 L-24 -133 M42 -136 L24 -133', v.d, 5),
    arm: sleeve(v, 27) + cuff(v.d, 25),
    rCoat: shape(RB(-54, 70), v.f, v.d) + line('M40 -190 Q60 -130 46 -48', v.d, 3) + [-160, -126, -92].map((y) => `<circle cx="36" cy="${y}" r="6" fill="#fff" stroke="${v.d}" stroke-width="2"/>`).join('') + line('M-16 -96 L16 -92', v.d, 6), rArm: [v, 1],
  }),
  wintercoat: (v) => ({
    body: shape(LONG(-112, 54), v.f, v.d) + line('M0 -214 V-108', '#fff', 5) + line('M-43 -178 Q0 -166 43 -178 M-49 -144 Q0 -132 49 -144', v.d, 3) + line('M-52 -112 Q0 -100 52 -112', '#fff6e6', 15) + line('M-23 -230 Q0 -212 23 -230', '#fff6e6', 16),
    arm: sleeve(v, 31) + cuff('#fff6e6', 27),
    rCoat: shape(RB(-62, 70), v.f, v.d) + line('M-70 -136 Q0 -116 70 -136 M-70 -100 Q0 -80 70 -100', v.d, 3) + line('M42 -190 Q62 -130 50 -62', '#fff', 5) + line('M-66 -62 Q0 -42 66 -62', '#fff6e6', 17), rArm: [v, 1, 5],
  }),
  doctorcoat: () => {
    const v = { f: '#fff', d: '#b9c3dc' };
    const cross = (x, y) => `<path d="M${x - 3} ${y - 9} h6 v6 h6 v6 h-6 v6 h-6 v-6 h-6 v-6 h6Z" fill="#ff6b6b"/>`;
    return {
      body: shape(LONG(-98, 52), v.f, v.d) + line('M0 -200 V-92', v.d, 3) + line('M-20 -229 L0 -196 L20 -229', v.d, 5) + cross(22, -178) + line('M-40 -134 H-20 M20 -134 H40', v.d, 4),
      arm: sleeve(v, 25),
      rCoat: shape(RB(-52, 68), v.f, v.d) + line('M40 -190 Q60 -130 46 -46', v.d, 3) + `<g transform="translate(-6 40) scale(1.2)">${cross(10, -160)}</g>` + line('M-24 -90 H8', v.d, 5), rArm: [v, 1],
    };
  },
  apron: (v) => ({
    apron: line('M-20 -204 L-17 -231 M20 -204 L17 -231', v.d, 6) + line('M-36 -168 H36', v.d, 6) + shape('M-22 -206 Q0 -198 22 -206 L26 -170 Q40 -160 44 -98 Q0 -84 -44 -98 Q-40 -160 -26 -170Z', v.f, v.d) + shape('M-20 -148 H20 V-130 Q0 -112 -20 -130Z', '#fff', v.d),
    rCoat: line('M-58 -128 Q-20 -112 30 -124', v.d, 7) + shape('M4 -186 Q34 -176 52 -186 L62 -128 Q74 -100 64 -58 Q24 -44 -12 -58 Q-18 -100 0 -128Z', v.f, v.d) + shape('M10 -104 Q32 -96 54 -104 V-84 Q32 -64 10 -84Z', '#fff', v.d),
  }),
  // on the back
  cape: (v) => ({
    back: shape('M-24 -230 C-60 -190 -92 -110 -98 -44 Q-72 -30 -50 -42 Q-25 -26 0 -40 Q25 -26 50 -42 Q72 -30 98 -44 C92 -110 60 -190 24 -230Z', v.f, v.d),
    neck: line('M-24 -226 Q0 -208 24 -226', v.d, 9) + star5(0, -212, 11, '#ffd45e'),
    rBack: shape('M0 -200 C-50 -200 -120 -130 -170 -52 Q-140 -46 -124 -58 Q-100 -38 -80 -52 Q-50 -34 -20 -56 L20 -190Z', v.f, v.d), rNeck: line('M-36 -186 Q10 -160 48 -176', v.d, 11) + star5(30, -166, 14, '#ffd45e'),
  }),
  wings: (v) => {
    const w = (s) => `<g transform="scale(${s} 1)"><g class="flap">${shape('M8 -196 C36 -286 128 -290 122 -222 C118 -188 70 -176 8 -184Z', v.f, v.d)}${shape('M8 -186 C70 -184 112 -160 98 -126 C80 -96 36 -134 8 -176Z', v.f, v.d)}<g opacity=".65">${shape('M30 -206 C54 -254 100 -256 98 -224 C94 -204 60 -196 30 -200Z', '#fff')}</g></g></g>`;
    return { back: w(1) + w(-1), rBack: `<g transform="translate(-22 36) rotate(-14 0 -190)">${w(-1)}</g>` };
  },
  backpack: (v) => ({
    back: shape('M-56 -222 Q0 -250 56 -222 L66 -112 Q0 -94 -66 -112Z', v.f, v.d) + line('M-12 -236 Q0 -254 12 -236', v.d, 7) + shape('M-40 -158 Q0 -146 40 -158 L42 -120 Q0 -108 -42 -120Z', v.d) + line('M-46 -192 Q0 -178 46 -192', v.d, 5) + `<circle cy="-146" r="6" fill="#ffd45e"/>`,
    strap: line('M-26 -229 Q-31 -190 -34 -158 M26 -229 Q31 -190 34 -158', v.d, 10),
    rBack: `<rect x="-112" y="-198" width="78" height="96" rx="24" fill="${v.f}" stroke="${v.d}" stroke-width="3"/><rect x="-106" y="-146" width="54" height="36" rx="11" fill="${v.d}"/><circle cx="-79" cy="-128" r="6" fill="#ffd45e"/>` , rNeck: line('M-34 -192 Q18 -178 4 -106', v.d, 12),
  }),
  ring: (v) => ({
    waist: `<g transform="translate(0 -150)"><ellipse rx="70" ry="25" fill="${v.d}" cy="5"/><path fill-rule="evenodd" d="M-70 0 A70 25 0 0 0 70 0 A70 25 0 0 0 58 -14 Q40 0 0 0 Q-40 0 -58 -14 A70 25 0 0 0 -70 0Z" fill="${v.f}"/>${[-46, 0, 46].map((x) => shape(`M${x - 9} ${x ? 0 : 2} L${x + 9} ${x ? 0 : 2} L${x * 1.04 + 11} ${x ? 18 : 25} L${x * 1.04 - 11} ${x ? 18 : 25}Z`, '#fff')).join('')}<g transform="translate(62 -10)">${shape('M-8 8 C-12 -20 -6 -46 12 -46 C30 -44 28 -22 14 -20 Q10 -4 16 8Z', '#ffd45e', '#e0a92c')}<path d="M22 -38 L40 -32 L24 -26Z" fill="#ff8a3d"/><circle cx="13" cy="-34" r="4" fill="${ink}"/></g></g>`,
  }),
  // legs and feet
  socks: (v) => ({
    sock: shape('M8 -52 H28 L28 -20 Q42 -14 41 -5 Q40 1 32 1 H12 Q5 0 6 -12Z', v.f, v.d) + shape('M33 -17 Q42 -13 41 -5 Q40 1 32 1 H30 Q27 -8 33 -17Z', v.d) + shape('M6 -14 Q17 -13 17 0 H12 Q5 0 6 -12Z', v.d)
      + line('M8 -52 H28', v.d, 9) + line('M13 -55 V-49 M18 -55 V-49 M23 -55 V-49', '#fff', 2),
  }),
  tights: (v) => ({ sock: shape('M4 -150 L34 -150 L30 -14 Q38 -2 27 0 H10 Q4 -4 7 -14Z', v.f, v.d) }),
  sneakers: (v) => ({
    foot: shape('M5 -26 H29 Q30 -18 40 -13 Q46 -8 42 -3 H4 Q2 -14 5 -26Z', v.f, v.d) + line('M5 -2 H41', '#fff', 7) + line('M5 1.5 H41', v.d, 2) + line('M17 -21 L28 -17 M19 -14 L32 -11', '#fff', 3.5),
    rFoot: (x) => `<path d="M${x - 24} -26 H${x + 14} Q${x + 22} -20 ${x + 40} -14 Q${x + 50} -8 ${x + 44} 0 H${x - 26}Z" fill="${v.f}" stroke="${v.d}" stroke-width="3"/>` + line(`M${x - 24} -1 H${x + 43}`, '#fff', 7) + line(`M${x + 4} -20 l14 -4 M${x + 13} -13 l14 -4`, '#fff', 4),
  }),
  rainboots: (v) => ({
    foot: shape('M3 -64 H33 L33 -20 Q46 -16 45 -4 Q44 1 38 1 H4 Q2 -30 3 -64Z', v.f, v.d) + line('M4 -62 H32', v.d, 8) + line('M5 0 H42', v.d, 5),
    rFoot: (x) => rBoot(v.f, v.d, x) + line(`M${x - 23} -44 H${x + 21}`, v.d, 9),
  }),
  winterboots: (v) => ({
    foot: shape('M1 -52 H36 L35 -22 Q47 -18 46 -5 Q45 1 38 1 H3 Q-1 -26 1 -52Z', v.f, v.d) + line('M4 -52 H33', '#fff6e6', 15) + line('M8 -32 L28 -26 M8 -20 L30 -16', '#fff', 3.5) + line('M4 1 H42', '#7a5a52', 6),
    rFoot: (x) => rBoot(v.f, v.d, x, 44) + line(`M${x - 22} -42 H${x + 20}`, '#fff6e6', 16) + line(`M${x - 22} 1 H${x + 44}`, '#7a5a52', 6),
  }),
  sandals: (v) => ({ foot: line('M7 -1 H36', '#a06a3c', 7) + line('M9 -4 Q18 -24 33 -5 M8 -18 H28', v.f, 7) + `<circle cx="20" cy="-14" r="5" fill="#ffd45e"/>` }),
  partyshoes: (v) => ({ foot: shape('M6 -12 Q18 2 32 -12 Q43 -10 41 -2 Q40 1 34 1 H8 Q3 -2 6 -12Z', v.f, v.d) + line('M8 -15 Q18 -9 29 -15', v.d, 4) + heart(27, -9, 0.6, '#ffd45e') }),
  slippers: (v) => ({
    foot: shape('M4 -14 Q16 -26 32 -16 Q48 -12 45 -2 Q44 1 38 1 H6 Q1 -4 4 -14Z', v.f, v.d) + `<circle cx="31" cy="-15" r="7.5" fill="#fff" stroke="${v.d}" stroke-width="2"/>`,
    rFoot: (x) => `<path d="M${x - 22} -14 Q${x + 10} -34 ${x + 38} -14 Q${x + 50} -8 ${x + 44} 1 H${x - 24}Z" fill="${v.f}" stroke="${v.d}" stroke-width="3"/><circle cx="${x + 28}" cy="-19" r="9" fill="#fff" stroke="${v.d}" stroke-width="2"/>`,
  }),
  // hats: Frida's head is an ellipse 64 x 58 round (0, -290), with her hair the top is at -352
  crown: (v) => ({ hat: shape('M-40 -334 L-48 -386 L-23 -362 L0 -400 L23 -362 L48 -386 L40 -334 Q0 -322 -40 -334Z', v.f, v.d) + line('M-39 -336 Q0 -324 39 -336', v.d, 5) + `<circle cx="-24" cy="-345" r="6.5" fill="#ff5fa0"/><circle cx="0" cy="-343" r="8" fill="#8e5cff"/><circle cx="24" cy="-345" r="6.5" fill="#4fb8f0"/><circle cx="-48" cy="-388" r="5.5" fill="#fff"/><circle cx="0" cy="-402" r="6.5" fill="#fff"/><circle cx="48" cy="-388" r="5.5" fill="#fff"/>` }),
  winterhat: (v) => ({ hat: `<circle cy="-384" r="19" fill="#fff" stroke="${v.d}" stroke-width="2.5"/>` + shape('M-68 -308 C-72 -392 72 -392 68 -308Z', v.f, v.d) + line('M-62 -311 Q0 -330 62 -311', v.d, 25) + line('M-62 -312 Q0 -331 62 -312', '#fff', 19) }),
  sunhat: (v) => ({ hat: shape('M-46 -322 C-52 -392 52 -392 46 -322Z', v.f, v.d) + `<path d="M-108 -314 C-70 -350 70 -350 108 -314 C70 -292 40 -318 0 -318 C-40 -318 -70 -292 -108 -314Z" fill="${v.f}" stroke="${v.d}" stroke-width="3"/>` + line('M-47 -334 Q0 -346 47 -334', v.d, 11) + `<g transform="translate(34 -336)">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${n(Math.cos((a * Math.PI) / 180) * 8)}" cy="${n(Math.sin((a * Math.PI) / 180) * 8)}" r="6.5" fill="#fff"/>`).join('')}<circle r="5" fill="#ff8a3d"/></g>` }),
  rainhat: (v) => ({ hat: shape('M-56 -322 C-58 -388 58 -388 56 -322Z', v.f, v.d) + shape('M-88 -300 C-66 -338 66 -338 88 -300 Q46 -318 0 -318 Q-46 -318 -88 -300Z', v.f, v.d) + line('M0 -370 V-322 M-28 -364 Q-34 -346 -33 -324 M28 -364 Q34 -346 33 -324', v.d, 3) }),
  cap: (v) => ({ hat: shape('M-62 -314 C-66 -384 66 -384 62 -314 Q0 -332 -62 -314Z', v.f, v.d) + shape('M-6 -325 Q48 -334 66 -316 Q100 -314 108 -298 Q60 -308 14 -306 Q-4 -310 -6 -325Z', v.d) + `<circle cy="-368" r="6" fill="${v.d}"/>` }),
  bow: (v) => ({ hat: `<g transform="translate(26 -346) rotate(14)">${shape('M0 0 C-22 -26 -46 -22 -44 0 C-46 22 -22 26 0 0Z', v.f, v.d)}${shape('M0 0 C22 -26 46 -22 44 0 C46 22 22 26 0 0Z', v.f, v.d)}<circle r="10" fill="${v.d}"/></g>` }),
  conehat: (v) => ({ hat: shape('M-36 -336 L0 -426 L36 -336 Q0 -324 -36 -336Z', v.f, v.d) + `<circle cy="-428" r="12" fill="#ffd45e"/>` + line('M-35 -337 Q0 -325 35 -337', '#fff', 7) }),
  chefhat: () => ({ hat: shape('M-44 -340 C-84 -352 -76 -404 -40 -396 C-30 -426 30 -426 40 -396 C76 -404 84 -352 44 -340Z', '#fff', '#c3bcd6') + shape('M-46 -354 Q0 -342 46 -354 L45 -320 Q0 -332 -45 -320Z', '#fff', '#c3bcd6') + line('M-20 -376 V-360 M4 -380 V-360 M26 -376 V-360', '#ddd8ea', 4) }),
  nightcap: (v) => ({ hat: shape('M-62 -314 C-60 -392 40 -412 92 -336 L88 -316 C76 -336 64 -338 60 -314 Q0 -334 -62 -314Z', v.f, v.d) + line('M-60 -315 Q0 -335 60 -315', '#fff', 15) + `<circle cx="91" cy="-318" r="13" fill="#fff" stroke="${v.d}" stroke-width="2.5"/>` }),
  helmet: (v) => ({ hat: shape('M-70 -306 C-78 -398 78 -398 70 -306 Q0 -328 -70 -306Z', v.f, v.d) + `<g opacity=".85">${line('M-30 -362 Q-38 -346 -38 -330 M0 -368 V-334 M30 -362 Q38 -346 38 -330', '#fff', 9)}</g>` + line('M-68 -308 Q0 -330 68 -308', v.d, 7) , strap2: line('M-60 -304 Q-52 -246 0 -230 Q52 -246 60 -304', v.d, 5) }),
  wreath: (v) => ({ hat: line('M-58 -318 Q0 -352 58 -318', '#5fb552', 9) + [[-58, -316], [-30, -334], [0, -341], [30, -334], [58, -316]].map(([x, y], i) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${n(Math.cos((a * Math.PI) / 180) * 9)}" cy="${n(Math.sin((a * Math.PI) / 180) * 9)}" r="7.5" fill="${i % 2 ? '#fff' : v.f}" stroke="${i % 2 ? '#d9d2ea' : v.d}" stroke-width="1.5"/>`).join('')}<circle r="6" fill="#ffd45e"/></g>`).join('') }),
  // the face
  glasses: (v) => ({
    face: `<g fill="#fff" fill-opacity=".35" stroke="${v.c}" stroke-width="6"><circle cx="-25" cy="-284" r="19"/><circle cx="25" cy="-284" r="19"/></g>${line('M-6 -287 Q0 -292 6 -287 M-44 -288 L-60 -294 M44 -288 L60 -294', v.c, 6)}`,
    rFace: line('M30 -244 L-8 -252', v.c, 6) + `<circle cx="49" cy="-240" r="25" fill="#fff" fill-opacity=".25" stroke="${v.c}" stroke-width="7"/>` + line('M73 -246 Q84 -252 92 -246', v.c, 6),
  }),
  sunglasses: (v) => ({
    face: line('M-6 -290 Q0 -296 6 -290 M-46 -292 L-60 -297 M46 -292 L60 -297', v.d, 6) + [-1, 1].map((s) => `<g transform="translate(${s * 26} -284)"><path d="M-21 -12 Q0 -18 21 -12 Q22 16 0 17 Q-22 16 -21 -12Z" fill="#40386e" stroke="${v.c}" stroke-width="6" stroke-linejoin="round"/><path d="M-9 6 L4 -8" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/></g>`).join(''),
    rFace: line('M30 -246 L-10 -254', v.d, 7) + line('M72 -248 L92 -250', v.d, 7) + `<path d="M22 -258 Q50 -266 76 -256 Q76 -216 48 -216 Q22 -218 22 -258Z" fill="#40386e" stroke="${v.c}" stroke-width="6" stroke-linejoin="round"/><path d="M38 -230 L54 -248" stroke="#fff" stroke-width="5" opacity=".7" stroke-linecap="round"/>`,
  }),
  mask: (v) => ({
    face: `<path fill-rule="evenodd" d="M-62 -300 Q-30 -316 0 -300 Q30 -316 62 -300 Q62 -264 28 -264 Q10 -264 0 -276 Q-10 -264 -28 -264 Q-62 -264 -62 -300Z M-39 -284 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0Z M11 -284 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0Z" fill="${v.c}" stroke="${v.d}" stroke-width="3"/>`,
    rFace: `<path fill-rule="evenodd" d="M-22 -258 Q40 -276 92 -256 Q90 -224 58 -214 Q20 -210 -22 -240Z M27 -240 a21 23 0 1 0 42 0 a21 23 0 1 0 -42 0Z" fill="${v.c}" stroke="${v.d}" stroke-width="3"/>` + shape('M-20 -258 L-52 -272 L-42 -250 L-58 -238 L-20 -240Z', v.c, v.d),
  }),
  // the neck
  scarf: (v) => ({ neck: shape('M12 -222 L36 -224 L44 -156 L18 -154Z', v.f, v.d) + line('M20 -152 V-144 M29 -153 V-144 M39 -154 V-146', v.d, 4) + shape('M-36 -238 Q0 -222 36 -238 Q46 -222 34 -212 Q0 -196 -34 -212 Q-46 -222 -36 -238Z', v.f, v.d) }),
  necklace: (v) => ({ neck: [-26, -16, -5, 5, 16, 26].map((x, i) => `<circle cx="${x}" cy="${n(-226 + 18 * Math.cos((x / 26) * 1.35))}" r="6" fill="${v.c}" stroke="${v.d}" stroke-width="2"/>`).join('') + heart(0, -196, 1.15, '#ffd45e', 'stroke="#e0a92c" stroke-width="2"') }),
  stethoscope: () => ({ neck: line('M-22 -230 Q-26 -196 0 -190 Q26 -196 22 -230 M0 -190 V-172', '#4a6fb5', 7) + `<circle cy="-162" r="12" fill="#dfe6f5" stroke="#4a6fb5" stroke-width="5"/>` }),
  mittens: (v) => ({ hand: `<g transform="translate(67 -139) rotate(-20)">${shape('M-13 -14 Q-18 14 -2 18 Q14 20 14 0 L12 -14Z', v.f, v.d)}${shape('M-11 -6 Q-24 -4 -20 6 Q-16 10 -9 6Z', v.f, v.d)}${line('M-12 -14 H11', '#fff', 9)}</g>` }),
  // in the hand: the hand is at (0, 0)
  umbrella: (v) => ({ held: `<g transform="rotate(16)">${line('M0 24 V-196', '#8a5a35', 7) + line('M0 24 Q0 36 11 36 Q21 36 20 25', '#8a5a35', 7)}${shape('M-104 -176 C-96 -288 96 -288 104 -176 Q86 -190 69 -176 Q52 -190 35 -176 Q18 -190 0 -176 Q-18 -190 -35 -176 Q-52 -190 -69 -176 Q-86 -190 -104 -176Z', v.f, v.d)}<g opacity=".55">${line('M0 -258 Q-34 -230 -35 -178 M0 -258 Q34 -230 35 -178', v.d, 3)}</g>${line('M0 -260 V-272', '#8a5a35', 7)}</g>` }),
  wand: (v) => ({ held: `<g transform="rotate(12)">${line('M0 22 V-62', '#fff', 9) + line('M0 22 V-62', v.d, 4)}${star5(0, -84, 27, '#ffd45e')}${star5(0, -84, 13, v.c)}${line('M-6 -58 Q-24 -44 -18 -28 M6 -58 Q22 -46 20 -30', v.c, 5)}</g>` }),
  balloon: (v) => ({ held: `<g class="sway">${line('M0 0 Q26 -60 12 -124', '#a79fc4', 3)}<path d="M12 -126 l-8 12 h16Z" fill="${v.d}"/><ellipse cx="12" cy="-176" rx="42" ry="51" fill="${v.f}" stroke="${v.d}" stroke-width="3"/><ellipse cx="-4" cy="-196" rx="8" ry="13" fill="#fff" opacity=".65" transform="rotate(24 -4 -196)"/></g>` }),
  teddy: () => ({ held: `<g transform="translate(10 12)"><circle cx="-17" cy="-50" r="10" fill="#c98a52"/><circle cx="17" cy="-50" r="10" fill="#c98a52"/><circle cx="-17" cy="-50" r="5" fill="#f0c896"/><circle cx="17" cy="-50" r="5" fill="#f0c896"/><ellipse cx="-24" cy="0" rx="9" ry="14" fill="#c98a52" transform="rotate(30 -24 0)"/><ellipse cx="24" cy="0" rx="9" ry="14" fill="#c98a52" transform="rotate(-30 24 0)"/><ellipse cy="8" rx="23" ry="25" fill="#d99a60"/><ellipse cy="10" rx="14" ry="16" fill="#f0c896"/><circle cy="-34" r="24" fill="#d99a60"/><ellipse cy="-27" rx="11" ry="9" fill="#f0c896"/><circle cx="-9" cy="-39" r="3.4" fill="${ink}"/><circle cx="9" cy="-39" r="3.4" fill="${ink}"/><ellipse cy="-31" rx="4" ry="3" fill="${ink}"/>${line('M-5 -24 Q0 -20 5 -24', ink, 2.5)}<ellipse cx="-14" cy="32" rx="12" ry="9" fill="#c98a52"/><ellipse cx="14" cy="32" rx="12" ry="9" fill="#c98a52"/></g>` }),
  bucket: (v) => ({ held: `<g>${line('M-26 26 Q0 -22 26 26', '#8f88ad', 5)}${line('M20 30 L38 -16', '#ffb04a', 8)}<ellipse cx="41" cy="-24" rx="10" ry="14" fill="#ffb04a" transform="rotate(20 41 -24)"/>${shape('M-22 26 Q0 8 24 26Z', '#f3d28c')}${shape('M-30 26 H30 L23 70 Q0 78 -23 70Z', v.f, v.d)}${line('M-30 27 H30', v.d, 7)}</g>` }),
  whisk: () => ({ held: `<g transform="rotate(14)">${line('M0 20 V-26', '#b07a4f', 12)}<g fill="none" stroke="#9aa3bd" stroke-width="4.5"><ellipse cy="-58" rx="21" ry="33"/><ellipse cy="-58" rx="9" ry="33"/></g></g>` }),
};
export const draw = (v) => DRAW[v.id](ITEMS[v.id].fixed ? { ...look(v), f: look(v).c } : look(v));
