// Hand-drawn SVG pictures for the buttons, the colours and the mouse album. All in a 100 × 100 box, `currentColor` where one colour is enough.
const css = (n) => '#' + n.toString(16).padStart(6, '0');
const svg = (inner, box = '0 0 100 100', cls = '') => `<svg viewBox="${box}" class="${cls}" aria-hidden="true" focusable="false">${inner}</svg>`;
const line = (d, w = 10, extra = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

// Rex from the side, about to do something
const REX = 'M6 58C15 66 25 65 32 55C36 43 40 36 47 32C46 15 58 7 73 9C89 11 96 22 92 31C89 38 79 39 70 39C74 46 73 57 67 64L70 78C75 78 78 81 77 86H58L55 72H45L44 78C49 78 52 81 51 86H31L34 69C22 74 8 70 6 58Z';

const ICONS = {
  home: `<path d="M50 12 10 47c-4 4-1 9 4 9h6v26c0 5 3 8 8 8h44c5 0 8-3 8-8V56h6c5 0 8-5 4-9Z" fill="currentColor"/><path d="M38 90V72a12 12 0 0 1 24 0v18Z" fill="#fff" opacity=".92"/><circle cx="50" cy="42" r="7" fill="#fff" opacity=".92"/>`,
  sound: `<path d="M12 38h18l24-20v64L30 62H12Z" fill="currentColor" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/>${line('M68 36c7 8 7 20 0 28M80 24c14 15 14 37 0 52', 8)}`,
  mute: `<path d="M12 38h18l24-20v64L30 62H12Z" fill="currentColor" stroke="currentColor" stroke-width="7" stroke-linejoin="round" opacity=".55"/>${line('M70 40 88 60M88 40 70 60', 9)}`,
  bag: `<path d="M35 26c0-20 30-20 30 0" fill="none" stroke="#8a4a22" stroke-width="8" stroke-linecap="round"/><rect x="8" y="50" width="17" height="30" rx="8" fill="#d98a3a"/><rect x="75" y="50" width="17" height="30" rx="8" fill="#d98a3a"/><path d="M18 46c0-18 12-26 32-26s32 8 32 26v34c0 8-5 12-12 12H30c-7 0-12-4-12-12Z" fill="#f5a94a"/><path d="M18 46c0-18 12-26 32-26s32 8 32 26v6c-18 12-46 12-64 0Z" fill="#ffc56b"/><rect x="43" y="50" width="14" height="19" rx="5" fill="#fff3d6"/><rect x="30" y="68" width="40" height="17" rx="8" fill="#e08f36"/>`,
  gear: `<path fill="currentColor" d="m43 8-3 11-8 4-11-5-9 13 7 9-1 9-10 6 4 15 12 1 6 7-1 12 14 6 8-9h9l8 9 14-6-1-12 6-7 12-1 4-15-10-6-1-9 7-9-9-13-11 5-8-4-3-11ZM51 35a15 15 0 1 1 0 31 15 15 0 0 1 0-31Z" fill-rule="evenodd"/>`,
  play: `<path d="M34 20v60l50-30Z" fill="currentColor" stroke="currentColor" stroke-width="14" stroke-linejoin="round"/>`,
  close: line('M27 27 73 73M73 27 27 73', 15),
  check: line('M22 53 42 73 79 30', 15),
  lock: `<path d="M32 46V33a18 18 0 0 1 36 0v13" fill="none" stroke="currentColor" stroke-width="9"/><rect x="20" y="44" width="60" height="42" rx="13" fill="currentColor"/><circle cx="50" cy="62" r="6" fill="#fff" opacity=".85"/><path d="M47 62h6v13h-6z" fill="#fff" opacity=".85"/>`,
  star: `<path d="m50 10 12 25 27 4-20 19 5 27-24-13-24 13 5-27L11 39l27-4Z" fill="#ffd23f" stroke="#e8a51a" stroke-width="6" stroke-linejoin="round"/>`,
  map: `<path d="m8 25 27-11 30 11 27-11v61L65 86 35 75 8 86Z" fill="#fff3cf" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/><path d="M35 14v61M65 25v61" stroke="currentColor" stroke-width="5" opacity=".35"/><path d="M20 66c10-22 22 4 32-14s16-4 24-14" fill="none" stroke="#f0703f" stroke-width="7" stroke-dasharray="1 13" stroke-linecap="round"/>`,
  trash: `<path d="M20 30h60M40 28V17h20v11" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 38h46l-4 44c-1 5-3 7-7 7H38c-4 0-6-2-7-7Z" fill="currentColor"/>`,
  camera: `<rect x="8" y="28" width="84" height="56" rx="16" fill="currentColor"/><path d="M32 30l7-13h22l7 13Z" fill="currentColor"/><circle cx="50" cy="56" r="21" fill="#fff"/><circle cx="50" cy="56" r="13" fill="#4dbbe8"/><circle cx="45" cy="50" r="4" fill="#fff"/>`,
  paint: `<path d="M50 10C25 10 8 28 8 51s18 39 40 39c9 0 11-7 8-13-4-8 1-14 9-14h11c10 0 16-6 16-16C92 26 75 10 50 10Z" fill="#fff3d6" stroke="currentColor" stroke-width="6"/><circle cx="30" cy="48" r="8" fill="#ff6f61"/><circle cx="42" cy="29" r="8" fill="#ffc93c"/><circle cx="64" cy="29" r="8" fill="#5bbf52"/><circle cx="76" cy="46" r="7" fill="#4dbbe8"/>`,
  hat: `<path d="m50 14 24 58H26Z" fill="#ff7aa8" stroke="#d64f82" stroke-width="5" stroke-linejoin="round"/><path d="m43 32 21 15M35 51l33 14" stroke="#ffe27a" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="14" r="9" fill="#ffd23f"/><ellipse cx="50" cy="76" rx="36" ry="10" fill="#ffd23f"/>`,
  egg: `<path d="M50 6c21 0 36 32 36 52S70 94 50 94 14 78 14 58 29 6 50 6Z" fill="#fff3d6"/><circle cx="36" cy="42" r="9" fill="#7ccc62"/><circle cx="64" cy="56" r="11" fill="#7ccc62"/><circle cx="40" cy="74" r="8" fill="#7ccc62"/><circle cx="58" cy="27" r="6" fill="#7ccc62"/>`,
  jump: `<g transform="translate(9 -8) scale(.86)"><path d="${REX}" fill="currentColor"/><circle cx="72" cy="22" r="5" fill="#2f8a35"/></g>${line('M20 90c9-9 21-9 30 0M56 90c7-7 15-7 22 0', 7, 'opacity=".8"')}`,
  roar: `<path d="M50 14c8-9 22-4 22 8 9 6 13 16 13 28 0 23-14 38-35 38S15 73 15 50c0-12 4-22 13-28 0-12 14-17 22-8Z" fill="currentColor"/><circle cx="38" cy="27" r="6.5" fill="#8f2f1c"/><circle cx="62" cy="27" r="6.5" fill="#8f2f1c"/>
    <path d="M27 50c14-8 32-8 46 0 2 20-8 31-23 31S25 70 27 50Z" fill="#a83a22"/><path d="M36 72c6-9 22-9 28 0-7 11-21 11-28 0Z" fill="#ff9d92"/><path d="m32 47 6 11 6-12Zm36 0-6 11-6-12Z" fill="#fff"/>${line('M5 38c-4 8-4 18 0 26M95 38c4 8 4 18 0 26', 7)}`,
  dance: `<path d="M38 72V26l42-10v45" fill="none" stroke="currentColor" stroke-width="9" stroke-linejoin="round"/><path d="m38 28 42-10v13L38 41Z" fill="currentColor"/><ellipse cx="27" cy="74" rx="15" ry="12" fill="currentColor" transform="rotate(-18 27 74)"/><ellipse cx="69" cy="63" rx="15" ry="12" fill="currentColor" transform="rotate(-18 69 63)"/>`,
  mouse: '',
  // the two storytellers
  woman: `<path d="M50 9c-24 0-34 16-33 38 0 16-3 24-6 30 10 6 22 6 28 2h22c6 4 18 4 28-2-3-6-6-14-6-30C84 25 74 9 50 9Z" fill="#8a4f2a"/><path d="M22 97c2-17 13-24 28-24s26 7 28 24Z" fill="#ff7aa8"/><path d="M42 64h16v13c-3 6-13 6-16 0Z" fill="#f0b48c"/><ellipse cx="50" cy="46" rx="22" ry="25" fill="#ffd0a8"/><path d="M27 46c-1-20 8-29 24-29s24 9 22 29c-6-6-10-12-11-18-8 8-22 11-35 18Z" fill="#a8653a"/><circle cx="41" cy="48" r="3.6" fill="#3a2a24"/><circle cx="59" cy="48" r="3.6" fill="#3a2a24"/><circle cx="35" cy="56" r="4.5" fill="#ff8f8f" opacity=".6"/><circle cx="65" cy="56" r="4.5" fill="#ff8f8f" opacity=".6"/><path d="M42 58c4 6 12 6 16 0Z" fill="#c2413c"/>`,
  man: `<path d="M22 97c2-17 13-24 28-24s26 7 28 24Z" fill="#4d9fe0"/><path d="M42 64h16v13c-3 6-13 6-16 0Z" fill="#f0b48c"/><ellipse cx="50" cy="46" rx="22" ry="25" fill="#ffd0a8"/><path d="M28 40C24 18 38 10 52 11c16 0 24 11 20 29-3-7-6-10-9-12-10 4-24 3-29 0-3 3-5 7-6 12Z" fill="#6b4326"/><path d="M28 48c1 18 10 27 22 27s21-9 22-27c-3 6-6 8-9 8-8-4-18-4-26 0-3 0-6-2-9-8Z" fill="#6b4326"/><circle cx="41" cy="48" r="3.6" fill="#3a2a24"/><circle cx="59" cy="48" r="3.6" fill="#3a2a24"/><path d="M41 59c4 7 14 7 18 0Z" fill="#fff"/>`,
  hand: `<path d="M41 92c-8-9-20-22-25-31-4-8 5-14 11-7l9 10V20c0-11 15-11 15 0v24c2-7 14-6 14 2 3-6 13-4 13 4 4-4 12-2 12 6v17c0 8-3 14-6 19Z" fill="#fff8ea" stroke="#5a3a22" stroke-width="6" stroke-linejoin="round"/>`,
};

export function mouseFace(ghost = false) {
  const [fur, ear, dark, light] = ghost ? ['#c9bda6', '#d8cdb8', '#a89c86', '#ddd3bf'] : ['#b9a08c', '#ffb7b2', '#3a2a24', '#f7ead8'];
  return `<g><circle cx="25" cy="33" r="21" fill="${fur}"/><circle cx="25" cy="34" r="13" fill="${ear}"/><circle cx="75" cy="33" r="21" fill="${fur}"/><circle cx="75" cy="34" r="13" fill="${ear}"/>
    <ellipse cx="50" cy="59" rx="33" ry="29" fill="${fur}"/><ellipse cx="50" cy="71" rx="19" ry="14" fill="${light}"/>
    ${ghost ? '' : `<circle cx="37" cy="54" r="6" fill="${dark}"/><circle cx="63" cy="54" r="6" fill="${dark}"/><circle cx="39" cy="52" r="2.2" fill="#fff"/><circle cx="65" cy="52" r="2.2" fill="#fff"/>
    <circle cx="28" cy="65" r="5" fill="#ff9d92" opacity=".7"/><circle cx="72" cy="65" r="5" fill="#ff9d92" opacity=".7"/><ellipse cx="50" cy="65" rx="5" ry="4" fill="#f0708a"/><path d="M43 73c3 4 11 4 14 0" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`}</g>`;
}
ICONS.mouse = mouseFace();

export const icon = (name, cls = '') => svg(ICONS[name] || '', '0 0 100 100', `ico ${cls}`);

// the little dino's face in a skin's colours
export function dinoFace({ main, belly, accent }) {
  const m = css(main);
  const b = css(belly);
  const a = css(accent);
  return svg(`<path d="M30 30 36 9l13 15ZM42 24 51 4l10 20ZM55 25 68 11l4 20Z" fill="${a}" stroke="${a}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M50 21c24 0 40 14 40 37 0 22-17 34-40 34S10 80 10 58c0-23 16-37 40-37Z" fill="${m}"/><path d="M22 34c8-8 18-10 28-10" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35" fill="none"/>
    <circle cx="31" cy="43" r="14" fill="#fffdf6"/><circle cx="69" cy="43" r="14" fill="#fffdf6"/><circle cx="34" cy="45" r="8" fill="#2c2230"/><circle cx="66" cy="45" r="8" fill="#2c2230"/><circle cx="37" cy="41" r="3" fill="#fff"/><circle cx="69" cy="41" r="3" fill="#fff"/>
    <ellipse cx="50" cy="72" rx="29" ry="16" fill="${b}"/><circle cx="43" cy="64" r="2.4" fill="#2c2230" opacity=".7"/><circle cx="57" cy="64" r="2.4" fill="#2c2230" opacity=".7"/>
    <path d="M34 73c9 9 23 9 32 0" stroke="#7a3b3b" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="17" cy="62" r="6" fill="#ff8f8f" opacity=".5"/><circle cx="83" cy="62" r="6" fill="#ff8f8f" opacity=".5"/>`);
}

// where the mouse was found: sky, ground, cover, and a picture of the place
const SPOTS = {
  meadow: ['#bfeaff', '#8ed069', '#4fae55', '🥚'], cave: ['#6b5a72', '#a48a78', '#84706a', '💤'], kitchen: ['#d3f0ff', '#e4c98a', '#c79a5a', '🍲'], volcano: ['#5a3a5e', '#7d5a60', '#5e444c', '🌋'],
  dig: ['#ffe5b0', '#e8b872', '#c98f4a', '🦴'], party: ['#ffd9ec', '#9bd672', '#5cb85a', '🎂'], jungle: ['#c4efb8', '#5fae56', '#2f7f43', '🌴'], snow: ['#cfe8ff', '#ffffff', '#dcecf8', '⛄'],
  waterhole: ['#c6f1ff', '#6fcdea', '#e4d089', '🦆'], seafloor: ['#5fc4e8', '#f0dca4', '#ff8f9c', '🐚'], farm: ['#d5f1ff', '#c8d873', '#e0a94a', '🧺'], stage: ['#ffd3a8', '#9bd672', '#e86a8a', '🥁'],
  circus: ['#ffe3ae', '#f0c273', '#f0605d', '🎪'], camp: ['#3d4f86', '#4d7a5c', '#3a6048', '🔥'], ice: ['#d9e8ff', '#b8e4fa', '#8fcdf0', '⛸️'],
};
export function mousePicture(place, found = true) {
  const [sky, land, cover, sign] = SPOTS[place] || SPOTS.meadow;
  if (!found) return svg(`<rect width="100" height="100" fill="#e9dcc0"/><path d="M0 74c30-14 70-14 100 0v26H0Z" fill="#dccba6"/><g transform="translate(24 27) scale(.52)">${mouseFace(true)}</g><text x="50" y="66" text-anchor="middle" font-size="30" font-weight="800" fill="#8f7c58">?</text>`);
  return svg(`<rect width="100" height="100" fill="${sky}"/><path d="M0 62c30-14 70-14 100 0v38H0Z" fill="${land}"/><text x="76" y="38" text-anchor="middle" font-size="31">${sign}</text>
    <g transform="translate(16 26) scale(.58)">${mouseFace()}</g><path d="M0 80c4-10 14-12 20-7 6-9 20-9 26 0 8-5 18-2 20 7 8-2 12 6 10 20H0Z" fill="${cover}"/>`);
}
