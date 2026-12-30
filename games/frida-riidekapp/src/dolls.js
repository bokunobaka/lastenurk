// Frida and Rex, dressed: doll(who, look, opts) puts body and clothes together layer by layer. Both stand with the feet at (0, 0).
// Rex is the drawing from Rexi kell, taken apart so that clothes fit in between.
import { draw } from './clothes.js';

const n = (v) => +v.toFixed(1);
const line = (d, c, w, more = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const flip = (s) => (s ? `<g transform="scale(-1 1)">${s}</g>` : '');
// where hats, scarves and things in the hand of Frida's drawing go on Rex
const REX = { hat: 'translate(33 60) rotate(-7 0 -290)', neck: 'translate(12 98) scale(1.22)', held: 'translate(73 -122)', waist: 'translate(4 28) scale(1.1 1)' };
const SKIN = '#ffdcc4', SKIN_D = '#f2bd9d', HAIR = '#6b4226', HAIR_D = '#54331c';

// what is worn, wrapped by slot so that it can be tapped; `only` = one of a pair is still missing on that slot (the x < 0 side)
function parts(look) {
  const p = {};
  for (const [slot, v] of Object.entries(look)) if (v) p[slot] = draw(v);
  return p;
}
const tag = (slot, s) => (s ? `<g data-slot="${slot}">${s}</g>` : '');

// moods: happy, wow, giggle, cold, hot, hmm, sleep
function fridaFace(mood) {
  const eye = (x) =>
    mood === 'sleep' || mood === 'giggle' || mood === 'cold'
      ? line(mood === 'sleep' ? `M${x - 10} -286 Q${x} -276 ${x + 10} -286` : `M${x - 10} -280 Q${x} -294 ${x + 10} -280`, '#3a2a2a', 5)
      : `<g class="eye"><ellipse cx="${x}" cy="-284" rx="8.5" ry="${mood === 'wow' ? 12.5 : 11}" fill="#3a2a2a"/><circle cx="${x + 3}" cy="-288.5" r="3.4" fill="#fff"/><circle cx="${x - 3}" cy="-279" r="1.7" fill="#fff"/></g>`;
  const mouth = {
    wow: '<ellipse cy="-252" rx="9" ry="10" fill="#a8324f"/><ellipse cy="-247" rx="5.5" ry="4" fill="#ff8fa8"/>',
    giggle: '<path d="M-15 -259 Q0 -255 15 -259 Q13 -240 0 -240 Q-13 -240 -15 -259Z" fill="#a8324f"/><path d="M-8 -246 Q0 -251 8 -246 Q4 -240 0 -240 Q-4 -240 -8 -246Z" fill="#ff8fa8"/>',
    cold: line('M-13 -252 l5 -5 l5 5 l5 -5 l5 5 l5 -5', '#c2185b', 4),
    hot: '<ellipse cy="-252" rx="10" ry="6" fill="#a8324f"/>',
    hmm: line('M-9 -250 Q2 -256 11 -251', '#c2185b', 4.5),
    sleep: line('M-7 -254 Q0 -249 7 -254', '#c2185b', 4),
  }[mood] || line('M-13 -258 Q0 -245 13 -258', '#c2185b', 4.5);
  return `${eye(-25)}${eye(25)}${line('M-33 -303 Q-25 -308 -17 -304 M17 -304 Q25 -308 33 -303', HAIR_D, 3.5)}
    <circle cx="-42" cy="-264" r="10.5" fill="#ff9fb0" opacity="${mood === 'hot' ? 0.95 : 0.6}"/><circle cx="42" cy="-264" r="10.5" fill="#ff9fb0" opacity="${mood === 'hot' ? 0.95 : 0.6}"/>${mouth}
    ${mood === 'cold' ? '<ellipse cy="-268" rx="6" ry="4.5" fill="#ff8fa8"/>' : ''}`;
}
export function frida(look = {}, { mood = 'happy', one = '' } = {}) {
  const p = parts(look), g = (slot, part) => tag(slot, p[slot]?.[part]);
  const pair = (slot, part) => {
    const s = p[slot]?.[part];
    return s ? `<g data-slot="${slot}">${one === slot ? '' : s}${flip(s)}</g>` : '';
  };
  const arm = (side) => {
    const s = `${line('M33 -211 Q55 -186 66 -146', SKIN, 17)}<circle cx="67" cy="-139" r="11" fill="${SKIN}"/>${['top', 'dress', 'coat'].map((x) => g(x, 'arm')).join('')}`;
    const mit = p.hands && !(one === 'hands' && side > 0) ? g('hands', 'hand') : '';
    return `<g class="arm ${side > 0 ? 'r' : 'l'}">${side > 0 ? tag('held', p.held && `<g transform="translate(67 -139)">${p.held.held}</g>`) + s + mit : flip(s + mit)}</g>`;
  };
  const coat = p.coat && look.coat.id !== 'apron';
  // boots stand over trousers, trousers over shoes
  const boots = look.feet && /boots$/.test(look.feet.id);
  const trousers = ['bottom', 'dress'].map((x) => pair(x, 'leg')).join('');
  const foot = pair('feet', 'foot');
  return `${g('back', 'back')}
    <path class="hairBack" d="M-62 -312 C-92 -240 -86 -190 -66 -158 Q-40 -146 -28 -162 L28 -162 Q40 -146 66 -158 C86 -190 92 -240 62 -312Z" fill="${HAIR_D}"/>
    ${[1, -1].map((s) => `<g transform="scale(${s} 1)"><rect x="8" y="-150" width="21" height="142" rx="9" fill="${SKIN}"/><path d="M8 -14 H29 Q40 -10 38 -3 Q36 0 30 0 H11 Q5 -2 8 -14Z" fill="${SKIN}"/></g>`).join('')}
    ${pair('legs', 'sock')}
    <path d="M-34 -160 H34 L35 -118 H4 L0 -132 L-4 -118 H-35Z" fill="#fff" stroke="#e3dcf0" stroke-width="2.5"/><path d="M-24 -230 Q-35 -226 -36 -210 L-33 -150 Q0 -143 33 -150 L36 -210 Q35 -226 24 -230 Q0 -212 -24 -230Z" fill="#fff" stroke="#e3dcf0" stroke-width="2.5"/><path d="M0 -188 C-14 -198 -9 -206 -4 -205 Q0 -204 0 -201 Q0 -204 4 -205 C9 -206 14 -198 0 -188Z" fill="#ff9fc8"/>
    ${boots ? trousers + foot : foot + trousers}
    ${g('top', 'body')}${g('bottom', 'hip')}${g('bottom', 'skirt')}${g('dress', 'skirt')}${g('dress', 'body')}
    ${coat ? g('coat', 'body') : ''}${g('coat', 'apron')}${g('back', 'strap')}
    ${arm(-1)}${g('waist', 'waist')}${arm(1)}
    <rect x="-9" y="-243" width="18" height="20" rx="6" fill="${SKIN_D}"/>${g('back', 'neck')}${g('neck', 'neck')}
    <g class="head"><circle cx="-62" cy="-282" r="10" fill="${SKIN}"/><circle cx="62" cy="-282" r="10" fill="${SKIN}"/><ellipse cy="-288" rx="62" ry="56" fill="${SKIN}"/>${fridaFace(mood)}${g('face', 'face')}
      <path d="M-68 -270 C-78 -350 -34 -354 0 -353 C34 -354 78 -350 68 -270 C62 -292 56 -306 44 -316 C30 -304 8 -306 -8 -322 C-22 -306 -46 -302 -54 -300 C-62 -292 -66 -284 -68 -270Z" fill="${HAIR}"/><path d="M-30 -340 Q-8 -348 18 -343" stroke="#8d5c38" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
      ${g('head', 'strap2')}${g('head', 'hat')}</g>`;
}

// ---------- Rex ----------
const G = { body: '#7ccf6a', dark: '#4f9e45', belly: '#fff1b8', spot: '#5fb552' };
function rexHead(mood, worn) {
  const shut = { giggle: 'M31 -234 Q48 -258 65 -234', cold: 'M31 -234 Q48 -258 65 -234', sleep: 'M31 -243 Q48 -226 65 -243' }[mood];
  const look = shut ? line(shut, '#2b1d3a', 6) : `<g class="eye"><ellipse cx="48" cy="-240" rx="17" ry="${mood === 'wow' ? 22 : 19.5}" fill="#fff"/><circle cx="52" cy="-238" r="10.5" fill="#2b1d3a"/><circle cx="49" cy="-244" r="4.2" fill="#fff"/></g>`;
  const o = { giggle: 26, wow: 30, hot: 16 }[mood];
  const jaw = o
    ? `<path d="M66 -194 Q104 -182 142 -200 Q134 ${-176 + o} 102 ${-172 + o} Q72 ${-176 + o} 66 -194Z" fill="#7a2743" stroke="${G.body}" stroke-width="7" stroke-linejoin="round"/><ellipse cx="102" cy="${-180 + o}" rx="15" ry="6" fill="#ff8fa8"/><path d="M80 -189 l5 8 l6 -8Z M98 -188 l5 8 l6 -8Z M117 -191 l5 8 l5 -9Z" fill="#fff"/>`
    : mood === 'cold'
      ? line('M72 -188 l11 7 l11 -7 l11 7 l11 -8 l11 6 l10 -9', G.dark, 4.5)
      : `${line(mood === 'hmm' ? 'M76 -184 Q108 -192 138 -186' : 'M72 -190 Q106 -170 140 -194', G.dark, 4.5)}${mood === 'hmm' ? '' : '<path d="M84 -184 l5 9 l5 -8 Z M100 -180 l5 9 l5 -8 Z M116 -182 l5 8 l4 -9 Z" fill="#fff"/>'}`;
  return `<g class="head">${[-152, -124, -96].map((a) => `<path transform="translate(${n(45 + Math.cos((a * Math.PI) / 180) * 66)} ${n(-222 + Math.sin((a * Math.PI) / 180) * 53)}) rotate(${a + 90})" d="M-12 4 L0 -22 L12 4Z" fill="${G.dark}"/>`).join('')}
    <ellipse cx="45" cy="-222" rx="68" ry="55" fill="${G.body}"/><ellipse cx="95" cy="-205" rx="50" ry="37" fill="${G.body}"/>${look}<circle cx="130" cy="-220" r="4" fill="${G.dark}"/>
    <circle cx="74" cy="-202" r="11" fill="#ff8fa8" opacity="${mood === 'hot' ? 0.95 : 0.5}"/>${jaw}${worn}</g>`;
}
export function rex(look = {}, { mood = 'happy', one = '' } = {}) {
  const p = parts(look), g = (slot, part) => tag(slot, p[slot]?.[part]);
  const moved = (slot, part, how) => tag(slot, p[slot]?.[part] && `<g transform="${REX[how]}">${p[slot][part]}</g>`);
  const legs = p.dress?.rLegs, foot = p.feet?.rFoot;
  const arm = (x, c) => {
    let s = line(`M${x} -148 L${x + 27} -140 L${x + 39} -124`, c, 13);
    for (const slot of ['top', 'dress', 'coat']) {
      const a = p[slot]?.rArm;
      if (!a) continue;
      const path = a[1] < 1 ? `M${x} -148 L${x + 17} -143` : `M${x} -148 L${x + 27} -140 L${x + 34} -131`;
      s += tag(slot, line(path, a[0].d, 21 + (a[2] || 0)) + line(path, a[0].f, 16 + (a[2] || 0)));
    }
    if (p.hands && !(one === 'hands' && x > 40)) s += tag('hands', `<g transform="translate(${x + 40} -122) scale(.95) rotate(-24)"><g transform="translate(-67 139)">${p.hands.hand}</g></g>`);
    return s;
  };
  return `<path class="tail" d="M-30 -150 C-110 -140 -160 -90 -195 -36 C-140 -66 -90 -80 -20 -92 Z" fill="${G.body}"/>
    ${g('back', 'rBack')}
    <ellipse cx="-30" cy="-60" rx="30" ry="48" fill="${legs ? legs.d : G.dark}"/><ellipse cx="-26" cy="-9" rx="34" ry="11" fill="${G.dark}"/>${foot ? `<g data-slot="feet" style="filter:brightness(.86)">${foot(-30)}</g>` : ''}
    <g class="arm l">${arm(44, G.dark)}</g><ellipse cx="0" cy="-125" rx="62" ry="78" fill="${G.body}"/><ellipse cx="22" cy="-112" rx="36" ry="58" fill="${G.belly}"/>
    ${line('M-2 -140 Q22 -132 54 -140 M-6 -112 Q22 -104 56 -112 M0 -84 Q22 -76 50 -84', '#f1d98a', 3)}<circle cx="-34" cy="-150" r="9" fill="${G.spot}"/><circle cx="-44" cy="-120" r="6" fill="${G.spot}"/><circle cx="-22" cy="-178" r="6" fill="${G.spot}"/>
    ${g('top', 'rBody')}${g('dress', 'rBody')}
    <ellipse cx="18" cy="-55" rx="30" ry="48" fill="${legs ? legs.f : G.body}"${legs ? ` stroke="${legs.d}" stroke-width="3"` : ''}/><ellipse cx="28" cy="-9" rx="36" ry="11" fill="${G.body}"/><circle cx="58" cy="-8" r="4" fill="#fff"/><circle cx="48" cy="-4" r="4" fill="#fff"/>
    ${foot && one !== 'feet' ? tag('feet', foot(22)) : ''}${g('coat', 'rCoat')}${g('back', 'rNeck')}${moved('waist', 'waist', 'waist')}${moved('neck', 'neck', 'neck')}
    ${rexHead(mood, g('face', 'rFace') + moved('head', 'hat', 'hat'))}
    <g class="arm r">${moved('held', 'held', 'held')}${arm(32, G.body)}</g>`;
}
export const doll = (who, look, o) => (who === 'rex' ? rex(look, o) : frida(look, o));

// one thing by itself, for the wardrobe: put on nobody
export function alone(v) {
  const p = draw(v), pair = (s) => (s ? s + flip(s) : '');
  const held = p.held ? `<g transform="translate(67 -139)">${p.held}</g>` : '';
  return `${p.back || ''}${pair(p.leg)}${p.hip || ''}${pair(p.sock)}${pair(p.foot)}${pair(p.arm)}${p.skirt || ''}${p.body || ''}${p.apron || ''}${p.strap2 || ''}${p.hat || ''}${p.face || ''}${p.neck || ''}${p.waist || ''}${p.hand ? `<g transform="translate(-40 0)">${p.hand}</g><g transform="translate(40 0)">${flip(p.hand)}</g>` : ''}${held}`;
}
export const HEIGHT = { frida: 353, rex: 286 };
