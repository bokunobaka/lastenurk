// The places Frida and Rex dress for. scene(id, W, T, B) = { back, front }: the picture behind the doll and what falls in front of it.
// The ground under the feet is y = 0, the picture goes from -T to B and from -W/2 to W/2. Moving parts have a class (style.css).
import { star5, heart } from './clothes.js';

const line = (d, c, w, more = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const cloud = (x, y, s, c = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="-34" r="24"/><circle cy="-14" r="34"/><circle cx="36" cy="-2" r="26"/><rect x="-56" y="0" width="116" height="25" rx="12"/></g>`;
const tree = (x, y, s, c, d) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-70" width="18" height="74" rx="6" fill="#a97650"/><circle cx="-26" cy="-96" r="34" fill="${d}"/><circle cx="26" cy="-100" r="36" fill="${c}"/><circle cy="-128" r="38" fill="${c}"/></g>`;
const fir = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="-20" width="16" height="24" fill="#8a6248"/>${[0, 34, 66].map((d, i) => `<path d="M${-56 + i * 11} ${-16 - d} L0 ${-88 - d} L${56 - i * 11} ${-16 - d}Z" fill="#5da583"/><path d="M${-30 + i * 6} ${-49 - d} L0 ${-88 - d} L${30 - i * 6} ${-49 - d} Q${14 - i * 3} ${-58 - d} 0 ${-49 - d} Q${-14 + i * 3} ${-58 - d} ${-30 + i * 6} ${-49 - d}Z" fill="#fff"/>`).join('')}</g>`;
const spread = (n, W, f) => Array.from({ length: n }, (_, i) => f(((i + 0.5) / n - 0.5) * W, i, (i * 0.618) % 1)).join('');
const sun = (x, y, r) => `<g transform="translate(${x} ${y})"><g class="turn">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M-7 ${-r - 8} L0 ${-r - 26} L7 ${-r - 8}Z" fill="#ffc94a"/>`).join('')}</g><circle r="${r}" fill="#ffd966"/></g>`;
const papered = (W, T, wall, dot, floor, edge) => `<rect x="${-W / 2}" y="${-T}" width="${W}" height="${T}" fill="${wall}"/>${spread(Math.ceil(W / 90), W, (x, i) => [0, 1, 2, 3].map((r) => `<circle cx="${x + (r % 2) * 45}" cy="${-T + 50 + r * 95}" r="8" fill="${dot}"/>`).join(''))}<rect x="${-W / 2}" y="-52" width="${W}" height="400" fill="${floor}"/><rect x="${-W / 2}" y="-60" width="${W}" height="10" fill="${edge}"/>`;
const open = (W, T, sky, low, ground) => `<rect x="${-W / 2}" y="${-T}" width="${W}" height="${T + 400}" fill="${sky}"/><rect x="${-W / 2}" y="${-T * 0.45}" width="${W}" height="${T}" fill="${low}" opacity=".6"/><path d="M${-W / 2} -70 Q${-W / 4} -120 0 -80 Q${W / 4} -40 ${W / 2} -90 V400 H${-W / 2}Z" fill="${ground}"/>`;
const rug = (c, d) => `<ellipse cy="4" rx="170" ry="30" fill="${d}"/><ellipse cy="1" rx="170" ry="30" fill="${c}"/><ellipse cy="1" rx="140" ry="22" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round"/>`;
const at = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;

const S = {
  room: (W, T) => ({
    back: papered(W, T, '#f7e6fb', '#ecd2f4', '#eccfa6', '#fff')
      + at(-W / 2 + 80, -T + 130, 1, `<rect x="-52" y="-64" width="104" height="128" rx="14" fill="#fff"/><rect x="-42" y="-54" width="84" height="108" rx="8" fill="#a9dcf7"/>${cloud(4, -4, 0.42)}<path d="M0 -54 V54 M-42 0 H42" stroke="#fff" stroke-width="7"/>`)
      + at(W / 2 - 76, -20, 1, `<rect x="-50" y="-250" width="100" height="240" rx="50" fill="#ffd45e"/><rect x="-40" y="-240" width="80" height="220" rx="40" fill="#cfeefb"/><path d="M-20 -80 L22 -190" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".8"/><path d="M-36 -6 L-26 -30 M36 -6 L26 -30" stroke="#e0a92c" stroke-width="9" stroke-linecap="round"/>`)
      + rug('#ffb9d6', '#ea93bb'),
  }),
  rain: (W, T, B) => ({
    back: open(W, T, '#9fb6cf', '#c6d4e2', '#86bf7c') + tree(-W / 2 + 70, -70, 0.9, '#79b86d', '#61a158') + tree(W / 2 - 60, -80, 0.75, '#79b86d', '#61a158')
      + spread(Math.ceil(W / 170) + 1, W * 1.1, (x, i, r) => cloud(x, -T + 40 + r * 34, 1.1 + r * 0.4, i % 2 ? '#7e93b0' : '#8da2be'))
      + `<ellipse cx="0" cy="6" rx="190" ry="26" fill="#7fb0dc"/><ellipse cx="-20" cy="2" rx="130" ry="14" fill="#a5cdee"/><g class="ripple"><ellipse cx="-110" cy="6" rx="22" ry="6" fill="none" stroke="#fff" stroke-width="3"/></g><g class="ripple late"><ellipse cx="120" cy="10" rx="22" ry="6" fill="none" stroke="#fff" stroke-width="3"/></g>`,
    front: `<g class="rainfall">${[0, 1].map((k) => spread(Math.ceil(W / 34), W, (x, i, r) => line(`M${x + r * 20} ${-T - k * (T + B) + r * (T + B)} l-5 26`, '#e6f3ff', 4, 'opacity=".75"'))).join('')}</g>`,
  }),
  snow: (W, T, B) => ({
    back: open(W, T, '#a8d3f0', '#dff0fb', '#ffffff') + fir(-W / 2 + 74, -66, 1.05) + fir(W / 2 - 60, -80, 0.85) + (W > 620 ? fir(W / 2 - 150, -74, 0.6) : '')
      + `<ellipse cy="8" rx="190" ry="22" fill="#e3eefb"/>`,
    front: `<g class="snowfall">${[0, 1].map((k) => spread(Math.ceil(W / 40), W, (x, i, r) => `<circle cx="${x + r * 30}" cy="${-T - k * (T + B) + r * (T + B)}" r="${4 + r * 5}" fill="#fff"/>`)).join('')}</g>`,
  }),
  beach: (W, T) => ({
    back: `<rect x="${-W / 2}" y="${-T}" width="${W}" height="${T}" fill="#8fdcfa"/>${sun(W / 2 - 90, -T + 90, 44)}${cloud(-W / 2 + 110, -T + 80, 0.9)}<rect x="${-W / 2}" y="-190" width="${W}" height="200" fill="#46b3e6"/><g class="wave">${line(spread(Math.ceil(W / 80) + 3, W + 240, (x) => `M${x - 26} -150 q13 -12 26 0 t26 0 M${x + 14} -112 q13 -12 26 0 t26 0`), '#bfeafc', 5)}</g><path d="M${-W / 2} -78 Q${-W / 4} -98 0 -78 T${W / 2} -78 V400 H${-W / 2}Z" fill="#f9e2a6"/>${line(`M${-W / 2} -78 Q${-W / 4} -98 0 -78 T${W / 2} -78`, '#fff', 9)}`
      + at(-W / 2 + 80, 6, 1, `<path d="M0 0 L22 -190" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M-70 -168 C-50 -250 80 -260 112 -146 Z" fill="#ff7b8f"/><path d="M-26 -160 C-14 -210 12 -224 22 -226 C40 -222 62 -196 66 -152Z" fill="#fff"/>`)
      + at(W / 2 - 70, 14, 0.8, `${star5(0, 0, 24, '#ff9a5c')}<circle cx="-5" cy="-3" r="3" fill="#7a3b1c"/><circle cx="6" cy="-3" r="3" fill="#7a3b1c"/>`),
  }),
  bed: (W, T) => ({
    back: papered(W, T, '#5a5aa6', '#6c6cb8', '#8d6f96', '#7777bd')
      + at(-W / 2 + 84, -T + 130, 1.1, `<rect x="-54" y="-64" width="108" height="128" rx="14" fill="#fff"/><rect x="-44" y="-54" width="88" height="108" rx="8" fill="#232a63"/><path d="M16 -36 A24 24 0 1 0 24 6 A20 20 0 0 1 16 -36Z" fill="#ffe28a"/>${star5(-26, -30, 5, '#fff')}${star5(-24, 30, 4, '#fff')}${star5(26, 34, 5, '#fff')}`)
      + at(W / 2 - 104, 10, 1, `<rect x="-120" y="-168" width="18" height="172" rx="9" fill="#9b6a43"/><rect x="92" y="-214" width="20" height="218" rx="10" fill="#9b6a43"/><rect x="-112" y="-70" width="216" height="52" rx="10" fill="#b98052"/><path d="M-106 -72 V-104 Q-100 -122 -78 -122 H98 V-72Z" fill="#fff"/><path d="M-108 -56 V-112 Q-70 -136 24 -126 V-56Z" fill="#ff9fc8"/><ellipse cx="66" cy="-128" rx="34" ry="18" fill="#fff" stroke="#e5dcf2" stroke-width="3"/>${heart(-60, -88, 1.1, '#fff')}${heart(-14, -92, 1.1, '#fff')}`)
      + rug('#8f8fdc', '#7272bf'),
  }),
  ball: (W, T) => ({
    back: `<rect x="${-W / 2}" y="${-T}" width="${W}" height="${T}" fill="#ffe3ef"/>${spread(Math.max(2, Math.round(W / 210)), W, (x) => `<rect x="${x - 44}" y="${-T + 60}" width="88" height="250" rx="44" fill="#fff"/><rect x="${x - 34}" y="${-T + 70}" width="68" height="232" rx="34" fill="#c9b7f5"/><path d="M${x} ${-T + 70} V${-T + 300}" stroke="#fff" stroke-width="6"/>`)}<rect x="${-W / 2}" y="-60" width="${W}" height="400" fill="#f5c9dd"/>${spread(Math.ceil(W / 90), W, (x, i) => `<path d="M${x - 45} -52 h45 l${x * 0.12 + 5} 32 h-52Z" fill="#fbdceb" ${i % 2 ? 'opacity=".5"' : ''}/>`)}`
      + at(0, -T, 1, `${line('M0 0 V24', '#e0a92c', 6)}<path d="M-70 24 Q0 74 70 24" stroke="#ffd45e" stroke-width="9" fill="none" stroke-linecap="round"/>${[-70, -36, 0, 36, 70].map((x) => `<g transform="translate(${x} ${x ? (Math.abs(x) > 40 ? 20 : 38) : 46})"><rect x="-5" y="-16" width="10" height="16" rx="3" fill="#fff"/><path class="blink" d="M0 -34 Q9 -22 0 -16 Q-9 -22 0 -34Z" fill="#ffb84a"/></g>`).join('')}`)
      + `<ellipse cy="4" rx="180" ry="26" fill="#e7a6c5"/><ellipse cy="1" rx="180" ry="26" fill="#ff8fb8"/><ellipse cy="1" rx="160" ry="20" fill="none" stroke="#ffd45e" stroke-width="5"/>`,
  }),
  kitchen: (W, T) => ({
    back: papered(W, T, '#fff1cf', '#ffe3a6', '#d9b48a', '#fff')
      + at(-W / 2 + 84, -20, 1, `<rect x="-62" y="-160" width="124" height="166" rx="12" fill="#eef2f8" stroke="#c7d0e0" stroke-width="4"/><rect x="-46" y="-108" width="92" height="76" rx="10" fill="#4b4f78"/><rect x="-36" y="-98" width="72" height="56" rx="6" fill="#ffb35c"/><circle cx="-32" cy="-138" r="8" fill="#ff7b7b"/><circle cx="0" cy="-138" r="8" fill="#ff7b7b"/><circle cx="32" cy="-138" r="8" fill="#ff7b7b"/><rect x="-44" y="-204" width="66" height="42" rx="8" fill="#7ea9e0"/><path d="M-50 -204 H28" stroke="#5a84bd" stroke-width="8" stroke-linecap="round"/><g class="steam">${line('M-26 -220 q-10 -14 0 -28 t0 -28 M4 -220 q-10 -14 0 -28 t0 -28', '#fff', 7)}</g>`)
      + at(W / 2 - 84, -20, 1, `<rect x="-76" y="-120" width="152" height="126" rx="8" fill="#c98f5e"/><rect x="-84" y="-132" width="168" height="18" rx="8" fill="#f2d5a6"/><ellipse cy="-138" rx="50" ry="10" fill="#fff"/><rect x="-36" y="-184" width="72" height="46" rx="10" fill="#f7b7c9"/><path d="M-36 -176 Q-24 -160 -12 -174 T12 -174 T36 -176 V-180 Q0 -198 -36 -180Z" fill="#fff"/><circle cy="-196" r="10" fill="#ff5f6d"/>`)
      + rug('#ff9d8a', '#e57a68'),
  }),
  bike: (W, T) => ({
    back: open(W, T, '#a8e0fb', '#e4f7ff', '#96d47d') + sun(W / 2 - 80, -T + 80, 36) + cloud(-W / 2 + 130, -T + 90, 0.9) + tree(-W / 2 + 60, -84, 0.9, '#7ccf6a', '#5fb552')
      + `<path d="M${-W / 2} -26 H${W / 2} V60 H${-W / 2}Z" fill="#c9c4d8"/>${line(`M${-W / 2 + 20} 40 H${W / 2}`, '#fff', 7, 'stroke-dasharray="40 34"')}`
      + at(W / 2 - 130, -6, 0.95, `<g fill="none" stroke="#3b2e5a" stroke-width="8"><circle cx="-56" cy="-42" r="38"/><circle cx="60" cy="-42" r="38"/></g><path d="M-56 -42 L-28 -100 H36 L4 -42 H-56 M4 -42 L-34 -112 M60 -42 L30 -122" stroke="#ff6b6b" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${line('M-52 -114 H-18 M30 -122 L52 -130', '#3b2e5a', 11)}`),
  }),
  doctor: (W, T) => ({
    back: papered(W, T, '#dff5f1', '#c5ebe4', '#cfd8e6', '#fff')
      + at(-W / 2 + 80, -T + 130, 1, '<rect x="-46" y="-60" width="92" height="120" rx="12" fill="#fff" stroke="#b9dcd6" stroke-width="4"/><path d="M-10 -36 h20 v22 h22 v20 h-22 v22 h-20 v-22 h-22 v-20 h22Z" fill="#ff6b6b"/>')
      + at(W / 2 - 100, -10, 1, `<rect x="-90" y="-84" width="180" height="24" rx="12" fill="#7fc9e8"/><path d="M-70 -60 V4 M70 -60 V4" stroke="#9fb0c4" stroke-width="10" stroke-linecap="round"/><g transform="translate(-10 -118)"><circle cx="-15" cy="-46" r="10" fill="#c98a52"/><circle cx="15" cy="-46" r="10" fill="#c98a52"/><ellipse cy="10" rx="24" ry="25" fill="#d99a60"/><circle cy="-30" r="23" fill="#d99a60"/><circle cx="-8" cy="-33" r="3.5" fill="#3b2e5a"/><circle cx="8" cy="-33" r="3.5" fill="#3b2e5a"/><path d="M-22 -48 L20 -38" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M-6 -20 Q0 -25 6 -20" stroke="#3b2e5a" stroke-width="3" fill="none" stroke-linecap="round"/></g>`)
      + rug('#a7dcef', '#82c0d8'),
  }),
  hero: (W, T) => ({
    back: `<rect x="${-W / 2}" y="${-T}" width="${W}" height="${T + 400}" fill="#6f8de0"/><rect x="${-W / 2}" y="${-T * 0.6}" width="${W}" height="${T}" fill="#ffb7a8" opacity=".55"/>${cloud(-W / 2 + 120, -T + 90, 0.8, '#ffe9e4')}${spread(Math.ceil(W / 92), W, (x, i, r) => { const h = 110 + r * 150; return `<rect x="${x - 44}" y="${-h}" width="88" height="${h + 20}" rx="5" fill="${i % 2 ? '#5b4f96' : '#6a5caa'}"/>${[0, 1, 2, 3].map((k) => (h - 34 - k * 42 > 30 ? `<rect x="${x - 27}" y="${-h + 18 + k * 42}" width="18" height="22" rx="3" fill="#ffe28a" ${(i + k) % 3 ? '' : 'opacity=".25"'}/><rect x="${x + 9}" y="${-h + 18 + k * 42}" width="18" height="22" rx="3" fill="#ffe28a" ${(i + k) % 2 ? '' : 'opacity=".25"'}/>` : '')).join('')}`; })}`
      + `<rect x="${-W / 2}" y="-24" width="${W}" height="100" fill="#c98f7a"/>${line(`M${-W / 2} -24 H${W / 2}`, '#e6b39f', 12)}${line(`M${-W / 2 + 10} 16 H${W / 2}`, '#b57a66', 5, 'stroke-dasharray="60 12"')}`,
  }),
};
export const PLACE_IDS = Object.keys(S);
export const scene = (id, W, T, B) => ({ front: '', ...S[id](W, T, B) });
// what bursts out when the doll is ready
export const BURST = {
  rain: (i) => `<path d="M0 -14 C10 0 9 11 0 11 C-9 11 -10 0 0 -14Z" fill="${i % 2 ? '#d8efff' : '#6db7ec'}"/>`,
  snow: () => '<circle r="10" fill="#fff" stroke="#cfe3f5" stroke-width="2"/>',
  beach: (i) => (i % 2 ? '<circle r="9" fill="#8fdcfa"/>' : star5(0, 0, 11, '#ff9a5c')),
  bed: () => star5(0, 0, 11, '#ffe28a'),
  hero: () => star5(0, 0, 13, '#ffd45e'),
};
export const burst = (id, i) => (BURST[id] || ((k) => (k % 2 ? heart(0, 0, 1.2, '#ff7fae') : star5(0, 0, 12, '#ffd45e'))))(i);
