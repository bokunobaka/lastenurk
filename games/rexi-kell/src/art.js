// Rex, his cuckoo clock and the sky, as SVG strings in the books' flat pastel style. Rex, Tipi and Pteri are the drawings of
// Leia paar; Rex is redrawn here so that he can move: eyes, mouth, arm, head and legs are numbers.
import { PICS } from '../../leia-paar/src/art.js';
import { hourAngle, minuteAngle, mod, isDay } from './time.js';

export const C = {
  ink: '#3b2e5a', soft: '#7a6488', red: '#ff6b6b', redD: '#d64a4f', blue: '#4f9fe0', blueD: '#2f78b8', yellow: '#ffd36b', yellowD: '#e0ac2c',
  green: '#7ccf6a', greenD: '#4f9e45', pink: '#ff9fc8', pinkD: '#d9608f', purple: '#b99af0', purpleD: '#8a6cc9', orange: '#ffb15c', orangeD: '#e08f3c',
  brown: '#b07a4f', brownD: '#8a5a35', tan: '#f2cfa8', cream: '#fff6e2', night: '#2b3170',
};
const ink = C.ink;
export const svg = (inner, viewBox) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => k * k * (3 - 2 * k);
// how far k is between a and b, eased: 0 before a, 1 after b
export const seg = (k, a, b) => smooth(clamp((k - a) / (b - a)));
const n = (v) => +v.toFixed(1);

// ---------- Rex: feet at (0, 0), 286 tall, looking right ----------
const G = { body: '#7ccf6a', dark: '#4f9e45', belly: '#fff1b8', spot: '#5fb552' };
// eye: open | shut | happy; mouth 0 … 1 (how far open); arm 0 … 1 (up); head = tilt in degrees, minus is back
function rexHead({ eye = 'open', mouth = 0, head = 0, hat = '' } = {}) {
  const look =
    eye === 'open'
      ? `<ellipse cx="48" cy="-240" rx="17" ry="19.5" fill="#fff"/><circle cx="52" cy="-238" r="10.5" fill="#2b1d3a"/><circle cx="49" cy="-244" r="4.2" fill="#fff"/>`
      : `<path d="${eye === 'happy' ? 'M31 -234 Q48 -258 65 -234' : 'M31 -243 Q48 -226 65 -243'}" stroke="#2b1d3a" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  const o = mouth * 40;
  const jaw =
    mouth > 0.06
      ? `<path d="M66 -194 Q104 -182 142 -200 Q134 ${n(-176 + o)} 102 ${n(-172 + o)} Q72 ${n(-176 + o)} 66 -194Z" fill="#7a2743" stroke="${G.body}" stroke-width="7" stroke-linejoin="round"/><ellipse cx="102" cy="${n(-180 + o)}" rx="${n(18 * mouth + 4)}" ry="${n(9 * mouth)}" fill="#ff8fa8"/>
         <path d="M80 -189 l5 ${n(5 + 5 * mouth)} l6 ${n(-5 - 5 * mouth)}Z M98 -188 l5 ${n(5 + 5 * mouth)} l6 ${n(-5 - 5 * mouth)}Z M117 -191 l5 ${n(5 + 5 * mouth)} l5 ${n(-6 - 5 * mouth)}Z" fill="#fff"/>`
      : `<path d="M72 -190 Q106 -170 140 -194" stroke="${G.dark}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M84 -184 l5 9 l5 -8 Z M100 -180 l5 9 l5 -8 Z M116 -182 l5 8 l4 -9 Z" fill="#fff"/>`;
  return `<g transform="rotate(${n(head)} 14 -176)">
    ${[-152, -124, -96].map((a) => `<path transform="translate(${n(45 + Math.cos((a * Math.PI) / 180) * 66)} ${n(-222 + Math.sin((a * Math.PI) / 180) * 53)}) rotate(${a + 90})" d="M-12 4 L0 -22 L12 4Z" fill="${G.dark}"/>`).join('')}
    <ellipse cx="45" cy="-222" rx="68" ry="55" fill="${G.body}"/><ellipse cx="95" cy="-205" rx="50" ry="37" fill="${G.body}"/>
    ${look}<circle cx="130" cy="-220" r="4" fill="${G.dark}"/><circle cx="74" cy="-202" r="11" fill="#ff8fa8" opacity=".5"/>${jaw}${hat}</g>`;
}
const arm = (a, x, c) => `<path transform="rotate(${n(-a * 78)} ${x} -148)" d="M${x} -148 L${x + 27} -140 L${x + 39} -124" stroke="${c}" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
// legs: 'stand' or 'none' (in bed, in the bath); step -1 … 1 swings them; tail 0 = none
export function rex(o = {}) {
  const { legs = 'stand', step = 0, tail = 1, arm: a = 0, pack = false, boots = false, held = '' } = o;
  const boot = (c, d, x) => (boots ? `<path d="M${x - 24} -46 h44 l4 30 q22 0 24 16 h-72Z" fill="${c}"/><rect x="${x - 28}" y="-52" width="52" height="12" rx="6" fill="${d}"/>` : '');
  const back = legs === 'none' ? '' : `<g transform="rotate(${n(-step * 22)} -26 -90)"><ellipse cx="-30" cy="-60" rx="30" ry="48" fill="${G.dark}"/><ellipse cx="-26" cy="-9" rx="34" ry="11" fill="${G.dark}"/>${boot('#e08f3c', '#c8772a', -30)}</g>`;
  const front = legs === 'none' ? '' : `<g transform="rotate(${n(step * 22)} 18 -90)"><ellipse cx="18" cy="-55" rx="30" ry="48" fill="${G.body}"/><ellipse cx="28" cy="-9" rx="36" ry="11" fill="${G.body}"/><circle cx="58" cy="-8" r="4" fill="#fff"/><circle cx="48" cy="-4" r="4" fill="#fff"/>${boot('#ffb15c', '#e08f3c', 22)}</g>`;
  return `${tail ? `<path d="M-30 -150 C-110 -140 -160 -90 -195 -36 C-140 -66 -90 -80 -20 -92 Z" fill="${G.body}" transform="rotate(${n((tail - 1) * 20)} -30 -120)"/>` : ''}${back}
    ${pack ? `<rect x="-96" y="-190" width="62" height="86" rx="20" fill="${C.pink}"/><rect x="-92" y="-146" width="46" height="34" rx="10" fill="${C.pinkD}"/><circle cx="-69" cy="-129" r="5" fill="${C.yellow}"/>` : ''}
    ${arm(a, 44, G.dark)}<ellipse cx="0" cy="-125" rx="62" ry="78" fill="${G.body}"/><ellipse cx="22" cy="-112" rx="36" ry="58" fill="${G.belly}"/>
    <path d="M-2 -140 Q22 -132 54 -140 M-6 -112 Q22 -104 56 -112 M0 -84 Q22 -76 50 -84" stroke="#f1d98a" stroke-width="3" fill="none"/>
    <circle cx="-34" cy="-150" r="9" fill="${G.spot}"/><circle cx="-44" cy="-120" r="6" fill="${G.spot}"/><circle cx="-22" cy="-178" r="6" fill="${G.spot}"/>
    ${pack ? `<path d="M-30 -186 Q14 -176 6 -112" stroke="${C.pinkD}" stroke-width="11" fill="none" stroke-linecap="round"/>` : ''}
    ${front}${rexHead(o)}${held}${arm(a, 32, G.body)}`;
}
export const tipi = PICS.tipi;
export const pteri = PICS.pteri;

// ---------- the clock ----------
// The face, middle at (0, 0). The hour numbers have the colour of the hour hand; `quarters` shades the ring for the minute hand.
export function dial(r, { small = false, minutes = false } = {}) {
  const ticks = [];
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0;
    if (small && !big) continue;
    const a = (i / 60) * Math.PI * 2, r1 = r * 0.965, r2 = r * (big ? 0.905 : 0.935);
    ticks.push(`M${n(Math.sin(a) * r1)} ${n(-Math.cos(a) * r1)}L${n(Math.sin(a) * r2)} ${n(-Math.cos(a) * r2)}`);
  }
  const fs = r * (small ? 0.27 : 0.21), rr = r * (small ? 0.74 : 0.765);
  const nums = Array.from({ length: 12 }, (_, i) => {
    const h = i + 1, a = (h / 12) * Math.PI * 2;
    return `<text class="num" data-h="${h}" x="${n(Math.sin(a) * rr)}" y="${n(-Math.cos(a) * rr + fs * 0.34)}" text-anchor="middle" font-size="${n(fs)}" fill="${C.redD}">${h}</text>`;
  }).join('');
  return `<circle r="${r}" fill="#fffdf6"/><circle r="${n(r * 0.985)}" fill="none" stroke="${minutes ? '#cfe4f7' : '#efe6d2'}" stroke-width="${n(r * 0.03)}"/>
    <path d="${ticks.join('')}" stroke="${minutes ? C.blue : '#c9bda3'}" stroke-width="${n(r * (small ? 0.025 : 0.016))}" stroke-linecap="round"/>${nums}`;
}
export const HOUR_LEN = 0.44, MINUTE_LEN = 0.67;
// both end inside the ring of numbers, so no number is ever hidden
// one hand, pointing to 12 (turn it with rotate): the hour hand red, short and fat, the minute hand blue, long and slim
export function hourHand(r) {
  const w = r * 0.066, l = r * HOUR_LEN;
  return `<path d="M${n(-w)} ${n(r * 0.1)} L${n(-w)} ${n(-l * 0.66)} L${n(-w * 2)} ${n(-l * 0.66)} L0 ${n(-l)} L${n(w * 2)} ${n(-l * 0.66)} L${n(w)} ${n(-l * 0.66)} L${n(w)} ${n(r * 0.1)}Z" fill="${C.red}" stroke="${C.redD}" stroke-width="${n(r * 0.022)}" stroke-linejoin="round"/>`;
}
export function minuteHand(r, still = false) {
  const w = r * 0.032, l = r * MINUTE_LEN;
  return `<path d="M${n(-w)} ${n(r * 0.14)} L${n(-w)} ${n(-l * 0.86)} L${n(-w * 2.1)} ${n(-l * 0.86)} L0 ${n(-l)} L${n(w * 2.1)} ${n(-l * 0.86)} L${n(w)} ${n(-l * 0.86)} L${n(w)} ${n(r * 0.14)}Z" fill="${still ? '#a9cdec' : C.blue}" stroke="${still ? '#86b1d8' : C.blueD}" stroke-width="${n(r * 0.018)}" stroke-linejoin="round"/>`;
}
export const knob = (r) => `<circle r="${n(r * 0.085)}" fill="${C.ink}"/><circle r="${n(r * 0.035)}" fill="${C.yellow}"/>`;
// a whole small clock that shows a time
export function clock(at, r, { still = false, rim = C.yellow, rimD = C.yellowD } = {}) {
  return `<circle cy="${n(r * 0.05)}" r="${n(r * 1.12)}" fill="${rimD}"/><circle r="${n(r * 1.12)}" fill="${rim}"/>${dial(r, { small: true })}
    <g transform="rotate(${n(minuteAngle(at))})">${minuteHand(r * 0.9, still)}</g><g transform="rotate(${n(hourAngle(at))})">${hourHand(r * 0.94)}</g>${knob(r)}`;
}

// The big cuckoo clock in a 500 × 640 box: a little house, its face at CLOCK, and a round window in the gable where the sun
// or the moon shows and where Pteri comes out to call the hour.
export const CLOCK = { w: 500, h: 640, x: 250, y: 402, r: 212, wx: 250, wy: 108, wr: 46 };
export function house(minutes) {
  const { x, y, r } = CLOCK;
  return `<path d="M34 166 H466 V600 Q466 628 438 628 H62 Q34 628 34 600Z" fill="#c98f5e"/><path d="M34 560 V600 Q34 628 62 628 H438 Q466 628 466 600 V560 Q250 640 34 560Z" fill="${C.brownD}" opacity=".35"/>
    <path d="M70 190 V600 M430 190 V600" stroke="#b67d4e" stroke-width="6" stroke-linecap="round"/>
    <path d="M250 22 L478 178 H22Z" fill="#d9a06d" stroke="#d9a06d" stroke-width="10" stroke-linejoin="round"/>
    <path d="M14 184 L250 20 L486 184" stroke="${C.redD}" stroke-width="30" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 178 L250 14 L486 178" stroke="${C.red}" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${[[112, 158, -20], [388, 158, 20]].map(([a, b, t]) => `<g transform="translate(${a} ${b}) rotate(${t})"><ellipse cx="-14" rx="16" ry="8" fill="${C.green}"/><ellipse cx="14" rx="16" ry="8" fill="${C.greenD}"/><circle r="8" fill="${C.yellow}"/></g>`).join('')}
    <circle cx="${x}" cy="${y + 8}" r="${r + 18}" fill="${C.yellowD}"/><circle cx="${x}" cy="${y}" r="${r + 18}" fill="${C.yellow}"/>
    <g transform="translate(${x} ${y})">${dial(r, { minutes })}</g>`;
}
// the round window: the sky at this time
export function skyWindow(at) {
  const { wx, wy, wr } = CLOCK, day = isDay(at), [top, low] = skyColors(at), id = `sw${day ? 'd' : 'n'}`;
  return `<circle cx="${wx}" cy="${wy}" r="${wr + 9}" fill="${C.brownD}"/><clipPath id="${id}"><circle cx="${wx}" cy="${wy}" r="${wr}"/></clipPath>
    <g clip-path="url(#${id})"><rect x="${wx - wr}" y="${wy - wr}" width="${2 * wr}" height="${2 * wr}" fill="${top}"/><path d="M${wx - wr} ${wy + 14} h${2 * wr} v${wr} h${-2 * wr}Z" fill="${low}"/>
    <g transform="translate(${wx} ${wy - 2}) scale(.62)">${day ? sun(0, 0, 40) : moon(0, 0, 42)}</g>${day ? '' : [[-28, -18, 5], [27, -20, 4], [29, 16, 5], [-26, 22, 4]].map(([a, b, s]) => star(wx + a, wy + b, s)).join('')}</g>`;
}

// ---------- the sky ----------
const SKY = [
  [0, '#20265c', '#4a5096'], [5, '#2f3573', '#7a66a6'], [6, '#7fa6e2', '#ffc9ac'], [7.5, '#9fd4f5', '#ffe3bd'], [10, '#8fd3f7', '#e0f5fe'], [15, '#92d5f6', '#e8f7fb'],
  [17, '#9accee', '#ffeac0'], [18, '#8f9fe0', '#ffbf96'], [19, '#5b5cab', '#ea9fae'], [20, '#363c82', '#8a70b2'], [21, '#262d66', '#545a9f'], [24, '#20265c', '#4a5096'],
];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const blend = (a, b, k) => `#${hex(a).map((v, i) => Math.round(mix(v, hex(b)[i], k)).toString(16).padStart(2, '0')).join('')}`;
// [top, bottom] at a time
export function skyColors(at) {
  const h = mod(at, 1440) / 60, i = SKY.findIndex((s) => s[0] > h), a = SKY[i - 1], b = SKY[i], k = (h - a[0]) / (b[0] - a[0]);
  return [blend(a[1], b[1], k), blend(a[2], b[2], k)];
}
// half way down the sky: a little lighter than a plain mix, which would be grey at dawn
export const between = (top, low) => blend(blend(top, low, 0.5), '#ffffff', 0.28);
export const starry = (at) => {
  const h = mod(at, 1440) / 60;
  return h > 12 ? clamp((h - 18.4) / 1.6) : clamp((6 - h) / 1);
};
export function sun(x, y, r) {
  return `<g transform="translate(${n(x)} ${n(y)})"><g class="rays">${Array.from({ length: 10 }, (_, i) => `<path transform="rotate(${i * 36})" d="M${n(-r * 0.13)} ${n(-r * 1.2)} L0 ${n(-r * 1.58)} L${n(r * 0.13)} ${n(-r * 1.2)}Z" fill="#ffc93f" stroke="#ffc93f" stroke-width="${n(r * 0.12)}" stroke-linejoin="round"/>`).join('')}</g><circle r="${r}" fill="${C.yellow}"/><circle cx="${n(-r * 0.32)}" cy="${n(-r * 0.36)}" r="${n(r * 0.22)}" fill="#ffeeb8"/></g>`;
}
export function moon(x, y, r) {
  return `<path transform="translate(${n(x)} ${n(y)}) rotate(-22)" d="M${n(r * 0.3)} ${n(-r * 0.95)} A${r} ${r} 0 1 0 ${n(r * 0.3)} ${n(r * 0.95)} A${n(r * 0.78)} ${n(r * 0.78)} 0 1 1 ${n(r * 0.3)} ${n(-r * 0.95)}Z" fill="#fff0b3"/>`;
}
export const star = (x, y, r, c = '#fff6cf') => `<path d="M${n(x)} ${n(y - r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)}Z" fill="${c}"/>`;
