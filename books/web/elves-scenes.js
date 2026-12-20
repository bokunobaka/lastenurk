// "Printsess Frida ja päkapikud" drawings (1600x900 SVG, SMIL-animated). Reuses the drawing kit from scenes.js.
// New here: päkapikud (elf()), jõuluvana (santa()), the Christmas tree (kuusk()), slippers, candles and a snowy village.
(() => {
  const K = globalThis.SCENE_KIT;
  const { wrap, sky, outdoor, sparkle, bob, hop, castle, room, windowFrame, curtains, princess, teddy, bed, SKIN, GOLD, GOLD_EDGE } = K;
  const { who, place, eye, cheek, swing, starField } = K;

  const SNOW = "#f4f9ff", SNOW_SHADE = "#d6e6f5", NSNOW = "#d3ddf3", NSHADE = "#aebbe0";
  const LIT = "#ffd77a";
  const DEFS = `<radialGradient id="elGlow"><stop offset="0" stop-color="#fff6c4" stop-opacity=".95"/><stop offset=".4" stop-color="#ffd36e" stop-opacity=".4"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <linearGradient id="elNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a4a"/><stop offset="1" stop-color="#40408c"/></linearGradient>
    <linearGradient id="elDawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb0e6"/><stop offset=".7" stop-color="#ffd3c4"/><stop offset="1" stop-color="#ffe9c9"/></linearGradient>`;
  const scene = (inner, defs = "") => wrap(inner, DEFS + defs);

  // a soft warm light that breathes
  const glow = (x, y, r, dur = 2.6, begin = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#elGlow)" opacity=".85">
    <animate attributeName="opacity" values=".7;1;.8;.95;.7" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`;
  const fallingSnow = (w, h, n = 18, r0 = 3) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 97 + 31) % w}" cy="-10" r="${r0 + (i % 3) * 2}" fill="#fff" opacity=".9">
    <animate attributeName="cy" values="-10;${h + 10}" dur="${4 + (i % 4)}s" begin="${-((i * 0.9) % 5)}s" repeatCount="indefinite"/></circle>`).join("");

  // ---------- päkapikk: a little elf, feet at (0,0), about 270 tall with the cap ----------
  // o: { x, y, s, flip, coat, cap, beard, l, r, lAlt, rAlt, lItem, rItem, eyes, mouth, anim, headOnly, hands (on a sill) }
  const ELF_ARMS = {
    stand: [[30, -80], [32, -58]], wave: [[40, -130], [44, -160]], wave2: [[48, -124], [62, -150]],
    up: [[32, -138], [34, -168]], hold: [[28, -84], [10, -92]], out: [[44, -100], [64, -96]],
    carry: [[40, -140], [18, -178]], mouth: [[30, -92], [8, -130]], low: [[34, -84], [46, -64]],
  };
  function elfArm(side, pose, coat, item, alt) {
    const m = side === "l" ? -1 : 1;
    const at = (p) => { const [[ex, ey], [hx, hy]] = ELF_ARMS[p]; return { d: `M${m * 22} -108 L${m * ex} ${ey} L${m * hx} ${hy}`, hx: m * hx, hy }; };
    const a = at(pose);
    let anim = "", hAnim = "", iAnim = "";
    if (alt) {
      const b = at(alt.pose), t = `dur="${alt.dur}s" begin="${alt.begin || 0}s" repeatCount="indefinite"`;
      anim = `<animate attributeName="d" values="${a.d};${b.d};${a.d}" ${t}/>`;
      hAnim = `<animate attributeName="cx" values="${a.hx};${b.hx};${a.hx}" ${t}/><animate attributeName="cy" values="${a.hy};${b.hy};${a.hy}" ${t}/>`;
      iAnim = `<animateTransform attributeName="transform" type="translate" values="${a.hx} ${a.hy};${b.hx} ${b.hy};${a.hx} ${a.hy}" ${t}/>`;
    }
    return `<path d="${a.d}" fill="none" stroke="${coat}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">${anim}</path>
      <circle cx="${a.hx}" cy="${a.hy}" r="7.5" fill="${SKIN}">${hAnim}</circle>${item ? `<g transform="translate(${a.hx} ${a.hy})">${iAnim}${item}</g>` : ""}`;
  }
  function elfHead(o) {
    const cap = o.cap || "#e53935", tuft = o.beard ? "#f3f3f3" : o.hair || "#a0522d";
    const mouth = o.mouth === "open" ? `<ellipse cx="0" cy="${o.beard ? -124 : -132}" rx="5" ry="5" fill="#c2185b"/>`
      : o.beard ? "" : `<path d="M-8 -134 Q0 -127 8 -134" stroke="#c2185b" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    return `<ellipse cx="-31" cy="-148" rx="7" ry="10" fill="${SKIN}"/><ellipse cx="31" cy="-148" rx="7" ry="10" fill="${SKIN}"/>
      <circle cx="0" cy="-150" r="32" fill="${SKIN}"/>
      <ellipse cx="-25" cy="-166" rx="11" ry="9" fill="${tuft}"/><ellipse cx="25" cy="-166" rx="11" ry="9" fill="${tuft}"/>
      ${eye(-11, -157, 4.5, o)}${eye(11, -157, 4.5, o)}${cheek(-20, -141, 7)}${cheek(20, -141, 7)}
      ${o.beard ? `<path d="M-30 -150 Q-34 -112 -14 -98 Q0 -88 14 -98 Q34 -112 30 -150 Q20 -134 0 -137 Q-20 -134 -30 -150 Z" fill="#fff"/>
        <path d="M-15 -138 Q-7 -147 0 -141 Q7 -147 15 -138 Q7 -133 0 -137 Q-7 -133 -15 -138 Z" fill="#fff"/>` : ""}
      ${mouth}<circle cx="0" cy="-146" r="7" fill="#ff9e80"/><circle cx="-2" cy="-148" r="2" fill="#fff" opacity=".7"/>
      <path d="M-34 -176 C-30 -222 -8 -258 16 -264 C32 -266 46 -254 50 -236 C40 -242 30 -238 26 -228 C22 -210 30 -192 34 -176 Z" fill="${cap}"/>
      <path d="M-26 -190 C-20 -224 -2 -248 14 -256" stroke="#fff" stroke-width="5" fill="none" opacity=".18" stroke-linecap="round"/>
      <rect x="-38" y="-184" width="76" height="16" rx="8" fill="#fff"/><circle cx="50" cy="-236" r="10" fill="#fff"/>`;
  }
  function elf(o = {}) {
    const coat = o.coat || "#9e9e9e", pants = o.pants || "#6d4c41";
    if (o.headOnly) {
      const hands = o.hands ? `<circle cx="-30" cy="-104" r="9" fill="${SKIN}"/><circle cx="30" cy="-104" r="9" fill="${SKIN}"/>` : "";
      return place(o, `${elfHead(o)}${hands}`);
    }
    const legs = o.sit
      ? `<rect x="-20" y="-52" width="50" height="16" rx="7" fill="${pants}"/><ellipse cx="34" cy="-42" rx="9" ry="12" fill="#4e342e"/>`
      : `<rect x="-17" y="-52" width="13" height="44" rx="5" fill="${pants}"/><rect x="4" y="-52" width="13" height="44" rx="5" fill="${pants}"/>
        <ellipse cx="-14" cy="-7" rx="14" ry="8" fill="#4e342e"/><ellipse cx="14" cy="-7" rx="14" ry="8" fill="#4e342e"/>`;
    const body = `<path d="M-26 -116 Q0 -124 26 -116 Q38 -82 38 -46 Q0 -38 -38 -46 Q-38 -82 -26 -116 Z" fill="${coat}"/>
      <rect x="-15" y="-60" width="12" height="11" rx="2" fill="${o.patch || "#c58b5a"}" opacity=".9"/>
      <rect x="-35" y="-76" width="70" height="10" rx="5" fill="#4e342e"/><rect x="-7" y="-78" width="14" height="14" rx="3" fill="none" stroke="${GOLD}" stroke-width="3"/>`;
    const inner = `${legs}${body}${elfArm("l", o.l || "stand", coat, o.lItem, o.lAlt)}${elfArm("r", o.r || "stand", coat, o.rItem, o.rAlt)}${elfHead(o)}${o.over || ""}`;
    return place(o, o.sit ? `<g transform="translate(0 40)">${inner}</g>` : inner);
  }
  const LANTERN = `<path d="M0 0 V14" stroke="#5d4037" stroke-width="3"/><rect x="-11" y="14" width="22" height="28" rx="5" fill="#ffe082" stroke="#5d4037" stroke-width="3"/>
    <circle cx="0" cy="28" r="34" fill="url(#elGlow)"><animate attributeName="opacity" values=".6;1;.6" dur="1.6s" repeatCount="indefinite"/></circle>`;

  // ---------- jõuluvana: feet at (0,0), about 470 tall ----------
  const SANTA_ARMS = {
    stand: [[76, -240], [82, -182]], wave: [[96, -372], [102, -430]], wave2: [[112, -360], [136, -410]],
    belly: [[86, -250], [38, -214]], hold: [[80, -248], [46, -262]], out: [[106, -290], [150, -284]], sack: [[74, -372], [36, -400]],
  };
  function santaArm(side, pose, item, alt) {
    const m = side === "l" ? -1 : 1;
    const at = (p) => { const [[ex, ey], [hx, hy]] = SANTA_ARMS[p]; return { d: `M${m * 52} -308 L${m * ex} ${ey} L${m * hx} ${hy}`, hx: m * hx, hy }; };
    const a = at(pose);
    let anim = "", hAnim = "", iAnim = "";
    if (alt) {
      const b = at(alt.pose), t = `dur="${alt.dur}s" begin="${alt.begin || 0}s" repeatCount="indefinite"`;
      anim = `<animate attributeName="d" values="${a.d};${b.d};${a.d}" ${t}/>`;
      hAnim = `<animateTransform attributeName="transform" type="translate" values="${a.hx} ${a.hy};${b.hx} ${b.hy};${a.hx} ${a.hy}" ${t}/>`;
      iAnim = hAnim;
    }
    return `<path d="${a.d}" fill="none" stroke="#d32f2f" stroke-width="32" stroke-linecap="round" stroke-linejoin="round">${anim}</path>
      <g transform="translate(${a.hx} ${a.hy})">${hAnim}<circle r="19" fill="#fff"/><circle r="14" fill="#2f7d4f"/></g>
      ${item ? `<g transform="translate(${a.hx} ${a.hy})">${iAnim}${item}</g>` : ""}`;
  }
  function santa(o = {}) {
    const mouth = o.mouth === "open" ? `<ellipse cx="0" cy="-350" rx="11" ry="9" fill="#c2185b"/>` : `<path d="M-10 -354 Q0 -346 10 -354" stroke="#c2185b" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    const sackBack = o.sack ? `<g transform="translate(-60 -300)"><path d="M10 -40 Q-90 -150 -150 -40 Q-190 70 -110 130 Q-30 160 20 60 Z" fill="#8d5d3b"/>
      <path d="M-120 -20 Q-100 40 -60 90" stroke="#6d4c41" stroke-width="5" fill="none" opacity=".5"/>
      ${gift(-80, -78, 56, 44, "#2f9bff", "#ffd447")}${gift(-28, -92, 44, 40, "#ff5c8a", "#fff")}</g>` : "";
    return place(o, `${sackBack}
      <rect x="-46" y="-40" width="40" height="40" rx="10" fill="#3e2723"/><rect x="6" y="-40" width="40" height="40" rx="10" fill="#3e2723"/>
      <rect x="-42" y="-130" width="34" height="100" fill="#c62828"/><rect x="8" y="-130" width="34" height="100" fill="#c62828"/>
      <path d="M-62 -322 Q0 -342 62 -322 Q96 -220 90 -108 Q0 -92 -90 -108 Q-96 -220 -62 -322 Z" fill="#d32f2f"/>
      <path d="M-92 -116 Q0 -98 92 -116 L94 -88 Q0 -70 -94 -88 Z" fill="#fff"/><rect x="-13" y="-326" width="26" height="224" rx="10" fill="#fff"/>
      <rect x="-90" y="-212" width="180" height="24" rx="6" fill="#3e2723"/><rect x="-22" y="-218" width="44" height="36" rx="6" fill="none" stroke="${GOLD}" stroke-width="7"/>
      ${santaArm("l", o.l || "stand", o.lItem, o.lAlt)}${santaArm("r", o.r || "stand", o.rItem, o.rAlt)}
      <ellipse cx="-46" cy="-384" rx="16" ry="22" fill="#f5f5f5"/><ellipse cx="46" cy="-384" rx="16" ry="22" fill="#f5f5f5"/>
      <circle cx="0" cy="-392" r="48" fill="${SKIN}"/>
      <path d="M-52 -392 Q-70 -330 -44 -286 Q-20 -250 0 -252 Q20 -250 44 -286 Q70 -330 52 -392 Q34 -362 0 -366 Q-34 -362 -52 -392 Z" fill="#fff"/>
      ${[[-40, -300], [-18, -270], [18, -270], [40, -300], [0, -262]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="16" fill="#fff"/>`).join("")}
      ${eye(-17, -404, 6, o)}${eye(17, -404, 6, o)}
      <path d="M-30 -420 Q-18 -430 -6 -420 M6 -420 Q18 -430 30 -420" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
      ${cheek(-30, -384, 11)}${cheek(30, -384, 11)}${mouth}
      <path d="M-30 -366 Q-14 -382 0 -370 Q14 -382 30 -366 Q14 -356 0 -364 Q-14 -356 -30 -366 Z" fill="#fff"/>
      <circle cx="0" cy="-382" r="12" fill="#ff9e80"/><circle cx="-3" cy="-385" r="3.5" fill="#fff" opacity=".7"/>
      <path d="M-50 -436 C-44 -500 10 -532 58 -504 C78 -492 88 -462 86 -430 C74 -446 62 -452 52 -446 C48 -448 46 -440 48 -436 Z" fill="#d32f2f"/>
      <rect x="-58" y="-450" width="116" height="30" rx="15" fill="#fff"/><circle cx="86" cy="-428" r="17" fill="#fff"/>`);
  }

  // ---------- small Christmas things ----------
  function gift(x, y, w, h, c, rib) {
    return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="4" fill="${c}"/>
      <rect x="${-w / 2 - 3}" y="${-h}" width="${w + 6}" height="${h * 0.22}" rx="3" fill="${c}"/><rect x="${-w / 2 - 3}" y="${-h}" width="${w + 6}" height="${h * 0.22}" rx="3" fill="#000" opacity=".08"/>
      <rect x="-5" y="${-h}" width="10" height="${h}" fill="${rib}"/>
      <path d="M0 ${-h} Q-22 ${-h - 22} -16 ${-h - 4} Z M0 ${-h} Q22 ${-h - 22} 16 ${-h - 4} Z" fill="${rib}" stroke="${rib}" stroke-width="5" stroke-linejoin="round"/></g>`;
  }
  const komm = (c = "#ff5c8a", s = 1) => `<g transform="scale(${s})"><path d="M-14 0 L-28 -10 L-26 0 L-28 10 Z M14 0 L28 -10 L26 0 L28 10 Z" fill="${c}"/>
    <ellipse rx="16" ry="11" fill="${c}"/><path d="M-6 -10 Q-12 0 -6 10 M4 -10 Q-2 0 4 10" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/></g>`;
  const ICING = `stroke="#fff" stroke-width="2.6" fill="none" stroke-dasharray="1 4.2" stroke-linecap="round"`;
  function pipar(shape = "man", s = 1, rot = 0) {
    const B = "#c47a3a";
    let d;
    if (shape === "star") d = "M0 -22 L6 -8 L21 -7 L10 3 L13 18 L0 10 L-13 18 L-10 3 L-21 -7 L-6 -8 Z";
    else if (shape === "heart") d = "M0 18 C-30 -2 -22 -26 0 -12 C22 -26 30 -2 0 18 Z";
    else d = "M0 -24 A9 9 0 1 1 0 -6.1 L14 -6 Q20 -5 18 0 L8 2 L14 20 Q14 24 8 23 L0 12 L-8 23 Q-14 24 -14 20 L-8 2 L-18 0 Q-20 -5 -14 -6 L0 -6 Z";
    const face = shape === "man" ? `<circle cx="-3" cy="-17" r="1.6" fill="#fff"/><circle cx="3" cy="-17" r="1.6" fill="#fff"/><path d="M-3 -12 Q0 -10 3 -12" stroke="#fff" stroke-width="1.5" fill="none"/>
      <circle cx="0" cy="0" r="1.8" fill="#ff5c8a"/><circle cx="0" cy="7" r="1.8" fill="#2fb37a"/>` : "";
    return `<g transform="rotate(${rot}) scale(${s})"><path d="${d}" fill="${B}"/><path d="${d}" ${ICING} transform="scale(.8)"/>${face}</g>`;
  }
  function kartul(s = 1, face = true) {
    return `<g transform="scale(${s})"><path d="M-32 4 Q-38 -22 -8 -27 Q24 -31 34 -9 Q42 15 10 19 Q-24 23 -32 4 Z" fill="#c9a06a"/>
      <path d="M-24 -12 Q-8 -22 14 -20" stroke="#e3c08d" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${[[-20, 8], [24, 4], [8, 12], [-6, -16]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#9c7446"/>`).join("")}
      ${face ? `<circle cx="-4" cy="-4" r="3.2" fill="#3a2a2a"/><circle cx="10" cy="-5" r="3.2" fill="#3a2a2a"/><path d="M-1 5 Q3 8 7 5" stroke="#3a2a2a" stroke-width="2" fill="none" stroke-linecap="round"/>` : ""}</g>`;
  }
  const NOTE = `<g transform="rotate(-8)"><rect x="-22" y="-30" width="44" height="34" rx="3" fill="#fffdf2" stroke="#e8dcc0" stroke-width="2"/>
    <path d="M-14 -20 h22 M-14 -12 h28 M-14 -4 h16" stroke="#8d6e63" stroke-width="2.5" stroke-linecap="round"/><path d="M12 -6 C4 -12 6 -18 12 -14 C18 -18 20 -12 12 -6 Z" fill="#ff5c8a"/></g>`;
  // a slipper seen from the side, toe to the right; `inside` peeks out of the opening
  function suss(x, y, s, c, inside = "") {
    return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-24" cy="-42" rx="26" ry="8" fill="#000" opacity=".25"/>
      ${inside ? `<g transform="translate(-24 -58)">${inside}</g>` : ""}
      <path d="M-62 -4 Q-66 -38 -50 -40 Q-24 -34 2 -40 Q12 -44 40 -36 Q72 -26 70 -6 Q68 4 50 4 H-52 Q-62 4 -62 -4 Z" fill="${c}"/>
      <path d="M-50 -40 Q-24 -32 2 -40" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
      <rect x="-64" y="-2" width="136" height="9" rx="4" fill="#fff" opacity=".85"/><circle cx="46" cy="-34" r="11" fill="#fff"/></g>`;
  }
  // jõuluvana's sack standing on the floor, presents peeking out
  const bigSack = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-80 0 Q-120 -120 -56 -176 Q0 -206 56 -176 Q120 -120 80 0 Z" fill="#8d5d3b"/>
    ${gift(-22, -160, 56, 44, "#2fb37a", "#ffd447")}${gift(30, -150, 44, 40, "#ff5c8a", "#fff")}<path d="M-50 -170 Q0 -146 50 -170" stroke="#6d4c41" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M-70 -60 Q-40 -20 -20 -8" stroke="#6d4c41" stroke-width="5" fill="none" opacity=".5"/></g>`;
  // a candle: flame flickers, glow breathes
  function candle(x, y, s = 1, c = "#fff8e1", begin = 0) {
    return `<g transform="translate(${x} ${y}) scale(${s})">${glow(0, -84, 80, 2.2, begin)}
      <rect x="-10" y="-70" width="20" height="70" rx="4" fill="${c}"/><path d="M-10 -66 Q-6 -56 -4 -66" stroke="#fff" stroke-width="4" opacity=".7" fill="none"/>
      <path d="M0 -70 V-76" stroke="#3a2a2a" stroke-width="2.5"/>
      <g transform="translate(0 -74)"><path d="M0 -30 Q12 -14 8 -5 Q0 4 -8 -5 Q-12 -14 0 -30 Z" fill="#ffb300"><animateTransform attributeName="transform" type="scale" values="1 1;.9 1.12;1.05 .94;1 1" dur="${0.9 + (begin % 0.4)}s" begin="${begin}s" repeatCount="indefinite"/></path>
        <path d="M0 -18 Q5 -9 3 -4 Q0 0 -3 -4 Q-5 -9 0 -18 Z" fill="#fff3b0"/></g></g>`;
  }
  // electric candle bridge (küünlasild), a must in Estonian December windows
  function candleBridge(x, y, s = 1) {
    const hs = [0, 22, 44, 66, 44, 22, 0], W = 50, B = 26; // step rise per candle, step width, band
    const outer = hs.map((h, i) => `L${-175 + i * W} ${-40 - h} L${-125 + i * W} ${-40 - h}`).join(" ");
    const inner = hs.map((h, i) => `L${-175 + i * W + (i ? 0 : B)} ${-40 - h + B} L${-125 + i * W - (i === 6 ? B : 0)} ${-40 - h + B}`).join(" ");
    return `<g transform="translate(${x} ${y}) scale(${s})">${glow(0, -110, 190, 3)}
      <path d="M-175 0 ${outer} L175 0 Z M${-175 + B} 0 ${inner} L${175 - B} 0 Z" fill="#c58b5a" fill-rule="evenodd"/>
      <rect x="-182" y="-12" width="364" height="14" rx="5" fill="#8d5d3b"/>
      ${hs.map((h, i) => `<rect x="${-156 + i * W}" y="${-40 - h - 26}" width="12" height="26" rx="3" fill="#fff8e1"/>
        <circle cx="${-150 + i * W}" cy="${-40 - h - 36}" r="16" fill="url(#elGlow)"/>
        <ellipse cx="${-150 + i * W}" cy="${-40 - h - 36}" rx="7" ry="10" fill="#ffe082"><animate attributeName="opacity" values="1;.75;1" dur="${1.4 + (i % 3) * 0.3}s" repeatCount="indefinite"/></ellipse>`).join("")}</g>`;
  }
  // paper star lamp hanging in the window
  function starLamp(x, y, s = 1) {
    const p = "M0 -48 L13 -16 L46 -15 L20 6 L29 40 L0 21 L-29 40 L-20 6 L-46 -15 L-13 -16 Z";
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -140 V-48" stroke="#8d6e63" stroke-width="3"/>${glow(0, 0, 120, 3.4)}
      <path d="${p}" fill="#fff1c1" stroke="#ffcf6b" stroke-width="4" stroke-linejoin="round"/><path d="M0 -48 V21 M-46 -15 L20 6 M46 -15 L-20 6" stroke="#ffcf6b" stroke-width="2" opacity=".6"/></g>`;
  }
  const BAUBLE_C = ["#e53935", "#ffcf33", "#2f9bff", "#ff5c8a", "#a66cff", "#ffffff"];
  const bauble = (c, r = 12) => `<path d="M0 ${-r - 8} V${-r}" stroke="#c9a54a" stroke-width="2"/><rect x="-4" y="${-r - 4}" width="8" height="5" fill="${GOLD_EDGE}"/>
    <circle r="${r}" fill="${c}"/><circle cx="${-r * 0.35}" cy="${-r * 0.35}" r="${r * 0.28}" fill="#fff" opacity=".7"/>`;
  const TREE_STAR = `<path d="M0 -44 L12 -14 L42 -13 L18 6 L27 38 L0 20 L-27 38 L-18 6 L-42 -13 L-12 -14 Z" fill="#ffd447" stroke="${GOLD_EDGE}" stroke-width="4" stroke-linejoin="round"/>`;

  // The Christmas tree, base of the stand at (0,0), tip at about -560. o: { deco: 0|1|2, lights, star, gifts, glowing }
  function kuusk(x, y, s = 1, o = {}) {
    const deco = o.deco ?? 2;
    const tiers = [[230, -80, -270], [185, -200, -385], [140, -320, -495], [92, -430, -572]];
    const tierPath = ([w, b, t]) => `M${-w} ${b} Q${-w * 0.5} ${b + 22} 0 ${b} Q${w * 0.5} ${b + 22} ${w} ${b} L0 ${t} Z`;
    let decoSvg = "";
    if (deco) {
      const garland = tiers.slice(0, 3).map(([w, b, t]) => {
        const y0 = b - 26, y1 = b - (b - t) * 0.42;
        return `<path d="M${-w * 0.8} ${y0} Q0 ${y0 + 18} ${w * 0.62} ${y1}" stroke="${GOLD}" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="2 9"/>`;
      }).join("");
      const balls = [];
      tiers.forEach(([w, b], ti) => [-0.72, -0.24, 0.24, 0.72].forEach((f, k) => {
        if (deco === 1 && (ti + k) % 2) return;
        if (ti === 3 && Math.abs(f) > 0.5) return;
        balls.push(`<g transform="translate(${(w * f).toFixed(0)} ${b - 2 + (k % 2) * 6})">${bauble(BAUBLE_C[(ti * 4 + k) % BAUBLE_C.length], ti === 3 ? 10 : 13)}</g>`);
      }));
      decoSvg = garland + balls.join("");
    }
    let lights = "";
    if (o.lights) {
      const LC = ["#fff176", "#ff8a80", "#80d8ff", "#b9f6ca", "#ff80ab"];
      tiers.forEach(([w, b, t], ti) => {
        for (let k = 0; k < 7 - ti; k++) {
          const f = (k + 0.5) / (7 - ti), yy = b - 40 - ((b - t) * 0.5) * ((k * 37) % 7) / 7;
          const half = w * (1 - (b - 40 - yy) / (b - t)) * 0.9;
          const lx = (f * 2 - 1) * half, c = LC[(k + ti * 2) % LC.length], d = (1.2 + ((k * 7 + ti * 3) % 5) * 0.25).toFixed(2);
          lights += `<circle cx="${lx.toFixed(0)}" cy="${yy.toFixed(0)}" r="13" fill="${c}" opacity=".35"><animate attributeName="opacity" values=".35;.05;.35" dur="${d}s" begin="${((k + ti) * 0.17).toFixed(2)}s" repeatCount="indefinite"/></circle>
            <circle cx="${lx.toFixed(0)}" cy="${yy.toFixed(0)}" r="5.5" fill="${c}"><animate attributeName="opacity" values="1;.35;1" dur="${d}s" begin="${((k + ti) * 0.17).toFixed(2)}s" repeatCount="indefinite"/></circle>`;
        }
      });
    }
    const star = o.star ? `<g transform="translate(0 -584)">${glow(0, 0, 110, 2)}${TREE_STAR}${sparkle(40, -40, 0.8)}${sparkle(-46, 10, 0.6, 0.7)}</g>` : "";
    const gifts = o.gifts ? `${gift(-170, 6, 90, 70, "#e53935", "#ffd447")}${gift(-70, 14, 70, 56, "#2f9bff", "#fff")}${gift(150, 6, 96, 64, "#2fb37a", "#ff5c8a")}${gift(70, 16, 60, 48, "#ffcf33", "#e53935")}` : "";
    return `<g transform="translate(${x} ${y}) scale(${s})">${o.lights ? glow(0, -300, 330, 3.5) : ""}
      <rect x="-14" y="-96" width="28" height="50" fill="#6d4c41"/>
      ${tiers.map((t, i) => `<path d="${tierPath(t)}" fill="${i % 2 ? "#2a7a4b" : "#2e8b57"}"/><path d="M0 ${t[2]} L${-t[0] * 0.55} ${t[1] - 6} Q${-t[0] * 0.3} ${t[1] + 6} 0 ${t[1]} Z" fill="#000" opacity=".07" transform="scale(-1 1)"/>`).join("")}
      ${decoSvg}${lights}
      <path d="M-46 -50 L46 -50 L36 0 L-36 0 Z" fill="#c62828"/><rect x="-52" y="-58" width="104" height="14" rx="6" fill="#e53935"/>${star}${gifts}</g>`;
  }

  // a house in the village, snow on the roof, lit windows at night
  function hut(x, y, s = 1, o = {}) {
    const wall = o.wall || "#f2c48d", roof = o.roof || "#a1453a", lit = o.night !== false;
    const win = (wx) => `${lit ? glow(wx + 20, -92, 46, 3 + (wx % 3) * 0.4) : ""}<rect x="${wx}" y="-112" width="40" height="40" rx="4" fill="${lit ? LIT : "#bfe3f5"}" stroke="#fff" stroke-width="4"/><path d="M${wx + 20} -112 V-72 M${wx} -92 H${wx + 40}" stroke="#fff" stroke-width="3"/>`;
    const smoke = o.smoke === false ? "" : [0, 1, 2].map((i) => `<circle cx="66" cy="-250" r="${12 + i * 3}" fill="#fff" opacity="0">
      <animate attributeName="cy" values="-250;-340" dur="3.6s" begin="${i * 1.2}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.7;0" dur="3.6s" begin="${i * 1.2}s" repeatCount="indefinite"/>
      <animate attributeName="cx" values="66;90" dur="3.6s" begin="${i * 1.2}s" repeatCount="indefinite"/></circle>`).join("");
    return `<g transform="translate(${x} ${y}) scale(${s})">${smoke}<rect x="52" y="-232" width="28" height="70" fill="#8d5d3b"/><rect x="48" y="-240" width="36" height="14" rx="6" fill="#fff"/>
      <rect x="-90" y="-150" width="180" height="150" fill="${wall}"/>
      <path d="M-112 -146 L0 -246 L112 -146 Z" fill="${roof}"/><path d="M-118 -142 L0 -250 L118 -142 Q100 -132 84 -142 Q64 -128 46 -146 Q22 -186 0 -206 Q-22 -186 -46 -146 Q-64 -128 -84 -142 Q-100 -132 -118 -142 Z" fill="#fff"/>
      ${win(-74)}${win(34)}<rect x="-20" y="-70" width="40" height="70" rx="18" fill="#8d5d3b"/><circle cx="12" cy="-34" r="4" fill="${GOLD}"/>
      <path d="M-96 0 Q0 -16 96 0 V8 H-96 Z" fill="#fff"/></g>`;
  }
  function pine(x, y, s = 1, night = false) {
    const g = night ? "#24405a" : "#2e7d4f";
    return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-12" y="-50" width="24" height="50" fill="#6d4c41"/>
      ${[[0, 130], [1, 104], [2, 78]].map(([i, w]) => `<path d="M0 ${-130 - i * 80} L${w} ${-40 - i * 80} H${-w} Z" fill="${g}"/>
        <path d="M0 ${-130 - i * 80} L${w * 0.5} ${-85 - i * 80} Q0 ${-72 - i * 80} ${-w * 0.5} ${-85 - i * 80} Z" fill="#fff"/>`).join("")}</g>`;
  }
  function lamp(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})">${glow(0, -260, 110, 3)}<rect x="-6" y="-250" width="12" height="250" fill="#37474f"/>
      <path d="M-24 -252 H24 L16 -290 H-16 Z" fill="#ffe082" stroke="#37474f" stroke-width="5"/><path d="M-28 -290 H28 L0 -310 Z" fill="#37474f"/><path d="M-26 -292 Q0 -312 26 -292" stroke="#fff" stroke-width="6" fill="none"/></g>`;
  }
  // footprints of tiny boots, in pairs
  const elfSteps = (pts, c = SNOW_SHADE) => pts.map(([x, y], i) => `<ellipse cx="${x + (i % 2 ? 9 : -9)}" cy="${y}" rx="7" ry="4.5" fill="${c}"/>`).join("");

  // the view out of a window: "night" | "dawn" | "day"; extra is drawn after the houses
  function view(w, h, mode = "night", extra = "") {
    const night = mode === "night";
    const k = w / 1600;
    return `<rect width="${w}" height="${h}" fill="${night ? "url(#elNight)" : "url(#elDawn)"}"/>
      ${night ? Array.from({ length: 12 }, (_, i) => `<circle cx="${(i * 89) % w}" cy="${(i * 47) % (h * 0.45)}" r="${1.5 + (i % 3)}" fill="#fff"><animate attributeName="opacity" values="1;.3;1" dur="${2 + (i % 3)}s" repeatCount="indefinite"/></circle>`).join("") + `<circle cx="${w * 0.78}" cy="${h * 0.2}" r="${26}" fill="#fff6c9"/>` : `<circle cx="${w * 0.22}" cy="${h * 0.62}" r="34" fill="#fff1c9" opacity=".9"/>`}
      <path d="M0 ${h * 0.66} Q${w / 2} ${h * 0.56} ${w} ${h * 0.64} V${h} H0 Z" fill="${night ? NSNOW : "#fff"}"/>
      <g transform="translate(0 ${h * 0.66}) scale(${k * 1.4})">${hut(260, 0, 0.9, { night, roof: "#a1453a" })}${hut(820, -30, 0.7, { night, wall: "#cfe0f5", roof: "#2f6f8f" })}${pine(560, 10, 0.9, night)}${pine(1080, 0, 0.7, night)}</g>
      <path d="M0 ${h * 0.8} Q${w / 2} ${h * 0.72} ${w} ${h * 0.8} V${h} H0 Z" fill="${night ? NSNOW : "#fff"}"/>${extra}${fallingSnow(w, h, 14)}`;
  }
  // window seen from inside: frame, view, curtains, sill, optional candle bridge, star lamp and slippers
  // slippers: [[x on sill, colour, inside], ...]
  function homeWindow(x, y, w, h, o = {}) {
    const sillY = y + h + 10;
    return `${windowFrame(x, y, w, h, view(w, h, o.mode, o.extra))}${curtains(x, y, w, h, o.curtain || "#d8575f")}
      ${o.lamp === false ? "" : starLamp(x + w / 2, y + 120, 0.9)}
      <rect x="${x - 30}" y="${sillY}" width="${w + 60}" height="28" rx="10" fill="#fff"/><rect x="${x - 30}" y="${sillY + 22}" width="${w + 60}" height="10" rx="5" fill="#d9c7b8"/>
      ${o.bridge ? candleBridge(x + w / 2, sillY, 0.8) : ""}
      ${(o.slippers || []).map(([sx, c, inside]) => suss(x + sx, sillY + 2, 0.9, c, inside)).join("")}${o.sill || ""}`;
  }
  // wallpaper + fir garland with red bows along the top
  function xmasRoom(wall, floor = "#c98f5e", fy = 700) {
    const stripes = Array.from({ length: 17 }, (_, i) => `<rect x="${i * 100 + 40}" y="0" width="22" height="${fy}" fill="#fff" opacity=".18"/>`).join("");
    const garland = `<path d="M-20 40 Q200 110 400 50 Q600 110 800 50 Q1000 110 1200 50 Q1400 110 1620 40" stroke="#2e7d4f" stroke-width="26" fill="none" stroke-linecap="round"/>
      <path d="M-20 40 Q200 110 400 50 Q600 110 800 50 Q1000 110 1200 50 Q1400 110 1620 40" stroke="#3f9c62" stroke-width="10" fill="none" stroke-dasharray="6 14"/>
      ${[400, 800, 1200].map((bx) => `<g transform="translate(${bx} 52)"><path d="M0 0 L-24 -14 L-24 14 Z M0 0 L24 -14 L24 14 Z" fill="#e53935"/><path d="M0 0 L-10 30 M0 0 L10 30" stroke="#e53935" stroke-width="7" stroke-linecap="round"/><circle r="8" fill="#c62828"/></g>`).join("")}
      ${[200, 600, 1000, 1400].map((bx, i) => `<g transform="translate(${bx} 84)">${bauble(BAUBLE_C[i], 11)}</g>`).join("")}`;
    return `<rect width="1600" height="900" fill="${wall}"/><rect y="${fy}" width="1600" height="${900 - fy}" fill="${floor}"/>${stripes}
      <rect y="${fy - 10}" width="1600" height="14" fill="#fff" opacity=".6"/>
      ${Array.from({ length: 11 }, (_, i) => `<path d="M${i * 180 - 100} ${fy + 4} L${(i * 180 - 100 - 800) * 1.5 + 800} 900" stroke="#000" stroke-opacity=".06" stroke-width="3"/>`).join("")}${garland}`;
  }
  function wreath(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><circle r="46" fill="none" stroke="#2e7d4f" stroke-width="20"/><circle r="46" fill="none" stroke="#3f9c62" stroke-width="8" stroke-dasharray="4 10"/>
      ${[20, 80, 140, 200, 260, 320].map((a) => `<circle cx="${(Math.cos((a * Math.PI) / 180) * 46).toFixed(1)}" cy="${(Math.sin((a * Math.PI) / 180) * 46).toFixed(1)}" r="7" fill="#e53935"/>`).join("")}
      <path d="M0 -46 L-20 -60 L-20 -32 Z M0 -46 L20 -60 L20 -32 Z" fill="#e53935"/><circle cy="-46" r="7" fill="#c62828"/></g>`;
  }
  // a little table by the wall, with whatever stands on it
  const sideTable = (x, y, top = "") => `<g transform="translate(${x} ${y})"><rect x="-70" y="-150" width="140" height="18" rx="8" fill="#a1653f"/>
    <rect x="-58" y="-134" width="12" height="134" fill="#8d5d3b"/><rect x="46" y="-134" width="12" height="134" fill="#8d5d3b"/><g transform="translate(0 -150)">${top}</g></g>`;
  function picture(x, y, w, h, inner) {
    return `<g transform="translate(${x} ${y})"><rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" rx="8" fill="#c58b5a"/>
      <clipPath id="pic${x}${y}"><rect width="${w}" height="${h}"/></clipPath><g clip-path="url(#pic${x}${y})">${inner}</g></g>`;
  }
  const rug = (x, y, w, c = "#e57373") => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.16}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${w * 0.8}" ry="${w * 0.12}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="10 10" opacity=".6"/>`;

  // toys
  const block = (x, y, c, letter, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-26" y="-52" width="52" height="52" rx="6" fill="${c}"/>
    <text x="0" y="-14" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="34" font-weight="800" fill="#fff">${letter}</text></g>`;
  const toyCar = (x, y, c, s = 1, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><path d="M-50 -20 L-44 -44 Q-40 -52 -30 -52 H10 Q20 -52 28 -40 L36 -30 H46 Q54 -30 54 -20 V-10 H-50 Z" fill="${c}"/>
    <path d="M-34 -46 H4 L18 -32 H-36 Z" fill="#bfe7ff"/><circle cx="-28" cy="-8" r="12" fill="#37474f"/><circle cx="30" cy="-8" r="12" fill="#37474f"/><circle cx="-28" cy="-8" r="5" fill="#cfd8dc"/><circle cx="30" cy="-8" r="5" fill="#cfd8dc"/></g>`;
  const ball = (x, y, r = 34) => `<g transform="translate(${x} ${y - r})"><circle r="${r}" fill="#ffd447"/><path d="M${-r} 0 A${r} ${r} 0 0 0 ${r} 0 Z" fill="#ff5c8a"/><path d="M0 ${-r} V${r}" stroke="#2f9bff" stroke-width="8"/></g>`;
  function toyTrain(s = 1) {
    const wheel = (wx) => `<circle cx="${wx}" cy="-8" r="11" fill="#37474f"/><circle cx="${wx}" cy="-8" r="4" fill="#ffd447"/>`;
    return `<g transform="scale(${s})"><rect x="-150" y="-58" width="70" height="44" rx="6" fill="#ffcf33"/>${wheel(-132)}${wheel(-98)}<path d="M-80 -30 H-60" stroke="#5d4037" stroke-width="5"/>
      <rect x="-60" y="-58" width="70" height="44" rx="6" fill="#2f9bff"/>${wheel(-42)}${wheel(-8)}<path d="M10 -30 H22" stroke="#5d4037" stroke-width="5"/>
      <rect x="22" y="-60" width="80" height="46" rx="6" fill="#e53935"/><rect x="62" y="-100" width="44" height="86" rx="6" fill="#e53935"/><rect x="70" y="-92" width="28" height="24" rx="4" fill="#bfe7ff"/>
      <rect x="32" y="-86" width="16" height="28" fill="#37474f"/><rect x="28" y="-92" width="24" height="10" rx="4" fill="#37474f"/>${wheel(42)}${wheel(88)}</g>`;
  }
  const DOLL = (s = 0.28) => princess("mia", { s, crown: false, l: "out", r: "out", y: 40 });
  // a little table lamp for night rooms
  const lampshade = (x, y, h = 90) => `<g transform="translate(${x} ${y})">${glow(0, -h - 20, 150, 3)}<rect x="-6" y="${-h}" width="12" height="${h}" fill="#8d6e63"/><ellipse cx="0" cy="-4" rx="34" ry="9" fill="#8d6e63"/>
    <path d="M-48 ${-h} L-30 ${-h - 62} H30 L48 ${-h} Z" fill="#ffcc80" stroke="#f0a94e" stroke-width="4" stroke-linejoin="round"/></g>`;
  // Uku's grumpy face, drawn over the normal one
  const GRUMPY = `<ellipse cx="0" cy="-216" rx="12" ry="7" fill="${SKIN}"/><path d="M-10 -211 Q0 -222 10 -211" stroke="#c2185b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M-24 -251 L-8 -246 M24 -251 L8 -246" stroke="#3a2a2a" stroke-width="4" stroke-linecap="round"/><circle cx="-26" cy="-220" r="9" fill="#ff7f8f" opacity=".5"/><circle cx="26" cy="-220" r="9" fill="#ff7f8f" opacity=".5"/>`;
  const question = (x, y, b = 0) => `<g transform="translate(${x} ${y})"><g>${bob(10, 1.4, b)}<text x="0" y="0" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="64" font-weight="800" fill="#8e44ff" stroke="#fff" stroke-width="6" paint-order="stroke">?</text></g></g>`;
  const note = (x, y, b = 0, c = "#8e44ff") => `<g transform="translate(${x} ${y})" opacity="0"><animate attributeName="opacity" values="0;1;1;0" dur="2.4s" begin="${b}s" repeatCount="indefinite"/>
    <animateTransform attributeName="transform" type="translate" values="${x} ${y};${x + 30} ${y - 120}" dur="2.4s" begin="${b}s" repeatCount="indefinite"/>
    <path d="M0 0 V-40 L24 -48 V-8" stroke="${c}" stroke-width="5" fill="none"/><ellipse cx="-6" cy="0" rx="9" ry="7" fill="${c}"/><ellipse cx="18" cy="-8" rx="9" ry="7" fill="${c}"/></g>`;

  // ---------- scenes ----------
  const SCENES = {
    cover() {
      return scene(
        `${outdoor("ec")}${starField(24, 300)}<circle cx="1490" cy="215" r="50" fill="#fff6c9"/>${glow(1490, 215, 120, 4)}
        ${castle(250, 650, 0.6, "#ffe7f1", "#8e6cbf").replace(/#7ec8ff/g, LIT)}
        ${hut(560, 640, 0.75, { wall: "#cfe0f5", roof: "#2f6f8f" })}${pine(80, 660, 0.8)}
        <path d="M0 650 Q400 610 800 650 T1600 640 V900 H0 Z" fill="${SNOW}"/><path d="M0 730 Q500 690 1000 740 T1600 720" stroke="${SNOW_SHADE}" stroke-width="10" fill="none" opacity=".7"/>
        ${kuusk(1360, 830, 0.82, { lights: true, star: true })}
        ${elf({ x: 1050, y: 836, s: 0.8, beard: true, coat: "#8d7b6a", r: "wave", rAlt: { pose: "wave2", dur: 0.9 }, anim: hop(10, 1.1) })}
        ${elf({ x: 1200, y: 856, s: 0.74, coat: "#9e9e9e", flip: true, l: "carry", r: "carry", rItem: gift(0, 0, 40, 34, "#2f9bff", "#ffd447"), anim: bob(6, 1.4, 0.3) })}
        ${who("isa", 0.85, { x: 300, y: 850, winter: true, r: "wave", rAlt: { pose: "wave2", dur: 0.9 } })}
        ${who("ema", 0.85, { x: 880, y: 850, winter: true, flip: true, r: "wave", rAlt: { pose: "wave2", dur: 0.9, begin: 0.3 }, blink: 2 })}
        ${who("uku", 1.2, { x: 720, y: 860, winter: true, l: "up", r: "up", mouth: "open", anim: hop(10, 0.9) })}
        ${who("frida", 1.15, { x: 520, y: 860, winter: true, l: "out", r: "out", anim: bob(8, 2) })}
        ${sparkle(700, 420, 1)}${sparkle(980, 380, 0.8, 0.6)}`,
        sky("ec", "#232a6e", "#c79ad6"),
      );
    },

    slippers() {
      const elfFar = `<g><animateTransform attributeName="transform" type="translate" values="-40 0;520 0" dur="14s" repeatCount="indefinite"/>${elf({ x: 0, y: 360, s: 0.22, beard: true, r: "out", rItem: LANTERN, anim: hop(4, 0.5) })}</g>`;
      return scene(
        `${xmasRoom("#ffe3c4")}${homeWindow(300, 130, 600, 410, { mode: "night", bridge: true, slippers: [[100, "#ff8fbf"]], extra: elfFar })}
        ${wreath(1400, 300)}${sideTable(1420, 770, `${lampshade(-20, 0, 60)}${teddy(40, 0, 0.45)}`)}
        ${who("uku", 1.35, { x: 880, y: 860, pj: true, crown: false, flip: true, l: "up", r: "up", rItem: suss(-16, -6, 0.9, "#6fb6e8"), anim: hop(8, 1.2) })}
        ${who("frida", 1.15, { x: 1140, y: 860, pj: true, crown: false, flip: true, l: "stand", r: "out", mouth: "open", blink: 1 })}`,
      );
    },

    candy() {
      const prints = elfSteps([[330, 562], [372, 556], [420, 562], [468, 556]], "#c9b2a0");
      const plate = `<ellipse cx="0" cy="-4" rx="54" ry="12" fill="#fff" stroke="#e0e0e0" stroke-width="3"/><g transform="translate(-20 -18)">${pipar("star", 0.9, -10)}</g><g transform="translate(20 -20)">${pipar("heart", 0.9, 8)}</g>`;
      return scene(
        `${xmasRoom("#fff0d9")}${homeWindow(300, 130, 600, 410, { mode: "dawn", bridge: false, slippers: [[150, "#ff8fbf", komm("#ff5c8a", 1.3)], [440, "#6fb6e8", pipar("man", 1.5, -10)]], sill: prints })}
        ${wreath(1400, 300)}${sideTable(1420, 770, plate)}
        ${who("uku", 1.35, { x: 900, y: 860, pj: true, crown: false, flip: true, l: "out", r: "out", mouth: "open", anim: hop(14, 0.8) })}
        ${who("frida", 1.15, { x: 1150, y: 860, pj: true, crown: false, flip: true, l: "stand", r: "up", rItem: komm("#ffcf33", 1.2), mouth: "open", anim: hop(18, 0.9, 0.3) })}
        ${sparkle(450, 470, 0.9)}${sparkle(740, 470, 0.8, 0.5)}${sparkle(1040, 420, 0.9, 0.9)}`,
      );
    },

    footprints() {
      const prints = elfSteps(Array.from({ length: 12 }, (_, i) => [470 + i * 56, 724 - i * 7 + Math.sin(i / 2) * 8]), "#b9cde6");
      const peeker = `<g><animateTransform attributeName="transform" type="translate" values="0 150;0 0;0 0;0 150;0 150" keyTimes="0;.15;.55;.7;1" dur="3.4s" repeatCount="indefinite"/>
        ${elf({ x: 1120, y: 724, s: 0.62, headOnly: true, blink: 1 })}</g>`;
      return scene(
        `${outdoor("ef")}${glow(1240, 230, 200, 5)}<circle cx="1240" cy="230" r="58" fill="#fff2c4"/>
        ${hut(640, 572, 0.55)}${pine(780, 584, 0.5)}${hut(920, 580, 0.45, { wall: "#cfe0f5", roof: "#2f6f8f" })}${pine(1500, 600, 0.6)}
        <path d="M360 580 Q800 530 1200 575 T1620 565 V900 H360 Z" fill="${SNOW}"/>
        <rect x="-20" y="80" width="400" height="640" fill="#ffe7f1" stroke="#e7a9c8" stroke-width="4"/>
        ${Array.from({ length: 5 }, (_, i) => `<rect x="${-10 + i * 80}" y="50" width="50" height="40" fill="#ffe7f1" stroke="#e7a9c8" stroke-width="4"/>`).join("")}
        ${windowFrame(90, 200, 220, 200, `<rect width="220" height="200" fill="#ffe3c4"/>${starLamp(110, 70, 0.5)}<rect y="172" width="220" height="28" fill="#fff"/>${suss(60, 176, 0.6, "#ff8fbf")}${suss(160, 176, 0.6, "#6fb6e8")}`)}
        <path d="M60 410 H340 V426 H60 Z" fill="#fff"/>
        <path d="M-20 700 Q400 690 800 720 T1620 700 V900 H-20 Z" fill="${SNOW}"/>
        ${prints}
        ${peeker}${pine(1320, 720, 1.25)}<path d="M990 724 Q1010 660 1080 652 Q1150 636 1210 666 Q1260 680 1290 724 Z" fill="${SNOW}" stroke="${SNOW_SHADE}" stroke-width="6"/><path d="M1030 676 Q1080 660 1120 662" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
        ${who("uku", 1.25, { x: 140, y: 860, winter: true, r: "up", l: "up", mouth: "open", anim: hop(8, 0.9) })}
        ${who("frida", 1.05, { x: 320, y: 850, winter: true, r: "out", l: "stand", mouth: "open", anim: bob(4, 1.6) })}`,
        sky("ef", "#a9c4ea", "#fde4d8"),
      );
    },

    peek() {
      const inside = `<rect width="480" height="340" fill="#ffd9a8"/>${glow(240, 120, 260, 3)}${starLamp(240, 90, 0.6)}
        ${who("frida", 1.1, { x: 120, y: 520, pj: true, crown: false, headOnly: true, mouth: "open" })}
        ${who("uku", 1.25, { x: 280, y: 500, pj: true, crown: false, headOnly: true, mouth: "open", blink: 1 })}
        <rect x="0" y="300" width="480" height="40" fill="#fff"/>`;
      const bricks = Array.from({ length: 13 }, (_, r) => Array.from({ length: 9 }, (_, c) => `<rect x="${300 + c * 120 + (r % 2) * 60}" y="${70 + r * 50}" width="110" height="42" rx="6" fill="#fff" opacity=".06"/>`).join("")).join("");
      const ladder = `<g stroke="#8d5d3b" stroke-width="10" stroke-linecap="round"><path d="M934 880 L956 600 M1044 880 L1024 600"/>
        ${[842, 797, 752, 707, 662].map((ry) => { const k = (880 - ry) / 280; return `<path d="M${934 + 22 * k} ${ry} L${1044 - 20 * k} ${ry}"/>`; }).join("")}</g>`;
      return scene(
        `${outdoor("ep")}${starField(40, 360)}<circle cx="1450" cy="230" r="58" fill="#fff6c9"/><circle cx="1476" cy="210" r="52" fill="url(#ep)"/>
        <rect x="300" y="60" width="1000" height="680" fill="#a98bbd"/>${bricks}
        ${Array.from({ length: 9 }, (_, i) => `<rect x="${300 + i * 120}" y="26" width="70" height="40" fill="#a98bbd"/><rect x="${296 + i * 120}" y="20" width="78" height="14" rx="7" fill="#fff"/>`).join("")}
        ${glow(800, 400, 420, 3.5)}
        ${windowFrame(560, 220, 480, 340, inside)}
        <rect x="530" y="560" width="540" height="26" rx="10" fill="#fff"/>${[580, 640, 700, 1050].map((ix, i) => `<path d="M${ix} 586 l8 ${22 + (i % 2) * 14} l8 ${-22 - (i % 2) * 14} Z" fill="#e3f2fd"/>`).join("")}
        <path d="M0 720 Q400 690 800 720 T1600 710 V900 H0 Z" fill="${NSNOW}"/>
        ${pine(170, 740, 1, true)}${pine(1460, 750, 0.9, true)}
        ${elfSteps([[1400, 800], [1340, 790], [1280, 800], [1220, 790], [1160, 800], [1100, 792]], NSHADE)}
        ${ladder}
        ${elf({ x: 990, y: 662, s: 0.9, beard: true, l: "out", r: "out", blink: 2, anim: `<animateTransform attributeName="transform" type="translate" values="0 6;0 -4;0 6" dur="2.2s" repeatCount="indefinite"/>` })}
        ${elf({ x: 860, y: 868, s: 0.95, coat: "#8d7b6a", r: "out", l: "stand", mouth: "open" })}
        ${elf({ x: 1230, y: 800, s: 0.82, coat: "#9e9e9e", flip: true, l: "hold", r: "out", rItem: LANTERN, eyes: "closed", mouth: "open", anim: bob(4, 0.6) })}`,
        sky("ep", "#141a4a", "#3c3a85"),
      );
    },

    grumpy() {
      const watcher = elf({ x: 150, y: 252, s: 0.62, headOnly: true, hands: true, beard: true, blink: 1 });
      const painting = `<rect width="220" height="160" fill="#bfe7ff"/><path d="M0 130 Q110 110 220 130 V160 H0 Z" fill="#fff"/>${castle(110, 136, 0.22)}`;
      return scene(
        `${xmasRoom("#e9e1ff", "#c98f5e", 560)}${picture(470, 150, 220, 160, painting)}
        ${windowFrame(1150, 160, 300, 220, view(300, 220, "night", watcher))}${curtains(1150, 160, 300, 220, "#a66cff")}
        <rect x="1120" y="386" width="360" height="24" rx="10" fill="#fff"/>
        ${rug(800, 700, 560, "#ffb3c7")}
        <g transform="translate(400 640)"><path d="M-110 -110 L-130 -190 L90 -190 L110 -110 Z" fill="#a1653f"/><rect x="-110" y="-110" width="220" height="110" rx="10" fill="#8d5d3b"/><rect x="-110" y="-110" width="220" height="24" rx="8" fill="#a1653f"/>
          <path d="M-26 -50 C-52 -76 -34 -94 0 -72 C34 -94 52 -76 26 -50 L0 -30 Z" fill="#ff8fbf"/></g>
        ${block(560, 690, "#ff5c8a", "A", -12)}${block(640, 740, "#2f9bff", "B", 20)}${block(1110, 720, "#2fb37a", "C", 8)}${block(1260, 660, "#ffd447", "D", -18)}
        ${toyCar(1010, 760, "#e53935", 1)}${ball(1380, 740, 30)}${teddy(1490, 700, 0.6)}${toyCar(620, 620, "#2fb37a", 0.7, true)}
        <g transform="translate(1180 620) rotate(10)">${toyTrain(0.5)}</g>
        ${who("ema", 0.95, { x: 200, y: 860, r: "out", l: "stand", mouth: "open", blink: 1 })}
        ${who("uku", 1.4, { x: 820, y: 860, pj: true, crown: false, l: "hold", r: "hold", over: GRUMPY, anim: `<animateTransform attributeName="transform" type="translate" values="0 0;0 -14;0 0;0 0;0 -14;0 0" dur="1s" repeatCount="indefinite"/>` })}`,
      );
    },

    potato() {
      const gigglers = `${elf({ x: 230, y: 470, s: 0.64, headOnly: true, hands: true, eyes: "closed", mouth: "open", anim: bob(4, 0.4) })}${elf({ x: 380, y: 476, s: 0.6, headOnly: true, hands: true, beard: true, eyes: "closed", anim: bob(4, 0.4, 0.2) })}`;
      const plate = `<ellipse cx="0" cy="-4" rx="54" ry="12" fill="#fff" stroke="#e0e0e0" stroke-width="3"/><g transform="translate(-20 -18)">${pipar("star", 0.9, -10)}</g><g transform="translate(20 -20)">${pipar("heart", 0.9, 8)}</g>`;
      return scene(
        `${xmasRoom("#fff0d9")}${homeWindow(240, 130, 600, 410, { mode: "dawn", slippers: [[100, "#ff8fbf", komm("#ffcf33", 1.2)], [500, "#6fb6e8"]], extra: gigglers })}
        ${wreath(1400, 300)}${sideTable(1420, 770, plate)}
        ${who("uku", 1.45, { x: 760, y: 870, pj: true, crown: false, l: "hold", r: "hold", rItem: `<g transform="translate(-10 -14)">${kartul(1.3)}</g>`, mouth: "open" })}
        ${question(650, 330)}${question(880, 300, 0.5)}
        ${who("frida", 1.15, { x: 1110, y: 870, pj: true, crown: false, flip: true, r: "mouth", l: "stand", eyes: "closed", over: `<circle cx="12" cy="-212" r="9.5" fill="${SKIN}" stroke="#e8a98c" stroke-width="2"/>`, anim: `<animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur=".35s" repeatCount="indefinite"/>` })}`,
      );
    },

    tidy() {
      const fly = (path, item, b) => `<g><animateMotion path="${path}" dur="2s" begin="${b}s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.6;1" calcMode="linear"/>
        <g><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.58;0.62;1" dur="2s" begin="${b}s" repeatCount="indefinite"/>${item}</g></g>`;
      const painting = `<rect width="200" height="150" fill="#ffe7f1"/>${sparkle(40, 40, 0.8)}<g transform="translate(100 140)">${pine(0, 0, 0.42)}</g>`;
      return scene(
        `${xmasRoom("#e9e1ff", "#c98f5e", 560)}${picture(230, 140, 200, 150, painting)}
        ${homeWindow(1110, 190, 320, 200, { mode: "dawn", lamp: false, slippers: [[160, "#6fb6e8"]], curtain: "#a66cff" })}
        ${rug(780, 710, 560, "#ffb3c7")}
        <g transform="translate(790 700)"><path d="M-130 -150 L-150 -230 L110 -230 L130 -150 Z" fill="#a1653f"/>
          ${block(-60, -140, "#ff5c8a", "A", -10)}${block(10, -146, "#ffd447", "D", 6)}${ball(70, -136, 26)}<rect x="-130" y="-150" width="260" height="150" rx="10" fill="#8d5d3b"/><rect x="-130" y="-150" width="260" height="24" rx="8" fill="#a1653f"/>
          <path d="M-30 -80 C-60 -110 -40 -130 0 -104 C40 -130 60 -110 30 -80 L0 -56 Z" fill="#ff8fbf"/></g>
        ${fly("M1010 650 Q920 460 800 560", `<g transform="translate(0 26)">${block(0, 0, "#2fb37a", "C")}</g>`, 0)}
        ${fly("M600 660 Q690 470 770 560", `<g transform="translate(0 20)">${toyCar(0, 0, "#e53935", 0.8)}</g>`, 1)}
        ${block(1180, 700, "#2f9bff", "B", 16)}${toyCar(1290, 660, "#2fb37a", 0.7)}${teddy(1440, 700, 0.6)}
        ${who("frida", 1.1, { x: 520, y: 860, l: "stand", r: "out", rAlt: { pose: "up", dur: 2, begin: 1 }, mouth: "open" })}
        ${who("uku", 1.4, { x: 1050, y: 860, flip: true, l: "stand", r: "out", rAlt: { pose: "up", dur: 2 }, mouth: "open", anim: hop(8, 1) })}`,
      );
    },

    note() {
      const waver = elf({ x: 120, y: 360, s: 0.34, beard: true, r: "wave", rAlt: { pose: "wave2", dur: 0.8 }, anim: hop(4, 0.8) });
      return scene(
        `${xmasRoom("#fff0d9")}${homeWindow(220, 130, 560, 400, { mode: "dawn", slippers: [[100, "#ff8fbf"], [420, "#6fb6e8", komm("#2fb37a")]], extra: waver })}
        ${who("frida", 1.1, { x: 470, y: 870, l: "hold", r: "hold", lAlt: { pose: "out", dur: 0.5 }, rAlt: { pose: "out", dur: 0.5 }, mouth: "open" })}
        ${who("uku", 1.4, { x: 830, y: 870, l: "up", r: "up", rItem: komm("#2fb37a", 1.2), mouth: "open", anim: hop(40, 0.7) })}
        ${who("ema", 1, { x: 1180, y: 870, flip: true, r: "hold", rItem: `<g transform="translate(-4 -8) scale(1.4)">${NOTE}</g>`, l: "hold", blink: 1 })}
        ${sparkle(830, 330, 1)}${sparkle(940, 400, 0.7, 0.4)}${sparkle(720, 410, 0.8, 0.9)}${teddy(1440, 800, 0.7)}`,
      );
    },

    baking() {
      const tiles = Array.from({ length: 12 }, (_, i) => `<path d="M0 ${i * 60} H1600" stroke="#f3dcc0" stroke-width="3"/>`).join("") +
        Array.from({ length: 27 }, (_, i) => `<path d="M${i * 60} 0 V700" stroke="#f3dcc0" stroke-width="3"/>`).join("");
      const smell = [0, 1, 2].map((i) => `<g opacity="0"><animate attributeName="opacity" values="0;.7;0" dur="3s" begin="${i}s" repeatCount="indefinite"/>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -70" dur="3s" begin="${i}s" repeatCount="indefinite"/>
        <path d="M${1380 + i * 60} 360 q-18 -26 0 -52 q18 -26 0 -52 q-18 -26 0 -52" stroke="#e8b07a" stroke-width="8" fill="none" stroke-linecap="round"/>
        <path transform="translate(${1380 + i * 60} 190) scale(.5)" d="M0 18 C-30 -2 -22 -26 0 -12 C22 -26 30 -2 0 18 Z" fill="#ff8fa8"/></g>`).join("");
      const oven = `<g transform="translate(1440 700)"><rect x="-140" y="-330" width="280" height="330" rx="16" fill="#eceff1"/><rect x="-140" y="-330" width="280" height="50" rx="12" fill="#cfd8dc"/>
        ${[-90, -40, 10].map((kx) => `<circle cx="${kx}" cy="-305" r="11" fill="#90a4ae"/>`).join("")}
        <rect x="-110" y="-250" width="220" height="170" rx="14" fill="#5d4037"/>${glow(0, -165, 140, 2.4)}<rect x="-96" y="-236" width="192" height="142" rx="10" fill="#ffb74d" opacity=".75"/>
        <rect x="-80" y="-150" width="160" height="10" fill="#8d6e63"/>${[-50, 0, 50].map((px, i) => `<g transform="translate(${px} -162)">${pipar(["star", "heart", "man"][i], 0.9)}</g>`).join("")}
        <rect x="-100" y="-276" width="200" height="12" rx="6" fill="#90a4ae"/></g>`;
      const tray = `<g transform="translate(1180 598)"><rect x="-110" y="-8" width="220" height="14" rx="6" fill="#90a4ae"/>
        ${[[-76, "star"], [-30, "heart"], [14, "man"], [58, "star"], [94, "heart"]].map(([px, sh], i) => `<g transform="translate(${px} -22)">${pipar(sh, 1, (i % 2) * 14 - 7)}</g>`).join("")}</g>`;
      const dough = `<ellipse cx="760" cy="606" rx="170" ry="26" fill="#e0b071"/><ellipse cx="760" cy="602" rx="160" ry="20" fill="#e8bd80"/>
        ${[[690, 602, "heart"], [770, 598, "star"]].map(([dx, dy, sh]) => `<g transform="translate(${dx} ${dy}) scale(1 .45)"><path d="${sh === "heart" ? "M0 18 C-30 -2 -22 -26 0 -12 C22 -26 30 -2 0 18 Z" : "M0 -22 L6 -8 L21 -7 L10 3 L13 18 L0 10 L-13 18 L-10 3 L-21 -7 L-6 -8 Z"}" fill="#c99556"/></g>`).join("")}`;
      const pin = `<g transform="rotate(-4)"><rect x="-70" y="-10" width="140" height="20" rx="10" fill="#e0b071"/><rect x="-96" y="-5" width="28" height="10" rx="5" fill="#a1653f"/><rect x="68" y="-5" width="28" height="10" rx="5" fill="#a1653f"/></g>`;
      return scene(
        `<rect width="1600" height="900" fill="#fff6e6"/>${tiles}<rect y="700" width="1600" height="200" fill="#d9a77a"/>
        ${windowFrame(120, 120, 300, 240, view(300, 240, "night"))}${curtains(120, 120, 300, 240, "#e57373")}
        <rect x="520" y="200" width="360" height="16" rx="8" fill="#a1653f"/>${[[570, "#ffcf33"], [650, "#ff8a80"], [730, "#b9f6ca"], [810, "#80d8ff"]].map(([jx, c]) => `<rect x="${jx - 24}" y="128" width="48" height="72" rx="10" fill="${c}" opacity=".85"/><rect x="${jx - 26}" y="120" width="52" height="16" rx="5" fill="#a1653f"/>`).join("")}
        ${oven}${smell}
        ${who("ema", 1, { x: 760, y: 800, l: "hold", r: "hold", rItem: pin, rAlt: { pose: "out", dur: 1.2 }, blink: 1, mouth: "open" })}
        ${who("frida", 1, { x: 480, y: 760, l: "stand", r: "out", rItem: `<g transform="translate(6 -14)">${pipar("heart", 1.3)}</g>`, mouth: "open" })}
        ${who("uku", 1.2, { x: 1000, y: 750, flip: true, r: "out", rItem: pipar("man", 1.3, 10), l: "stand", rAlt: { pose: "mouth", dur: 1.6 } })}
        <rect x="300" y="610" width="1000" height="30" rx="12" fill="#b28b6e"/><rect x="320" y="640" width="960" height="70" fill="#a1785a"/><rect x="340" y="700" width="30" height="200" fill="#8d5d3b"/><rect x="1230" y="700" width="30" height="200" fill="#8d5d3b"/>
        ${dough}${tray}
        <g transform="translate(360 600)"><path d="M-46 0 Q-46 -46 0 -46 Q46 -46 46 0 Z" fill="#fff" stroke="#e0e0e0" stroke-width="3"/><ellipse cx="0" cy="-46" rx="46" ry="10" fill="#fff8e1"/></g>`,
      );
    },

    tree() {
      // Uku sits on Isa's shoulders: drawn behind Isa's head, leaning to the tree, legs dangling in front
      const isaX = 1040, isaY = 868, isaS = 1.36 * 1.02, top = isaY - 278 * isaS;
      const ukuS = 0.78 * 1.2;
      const ukuLegs = [-1, 1].map((m) => `<g transform="translate(${isaX + m * 50} ${isaY - 210 * isaS})"><rect x="-13" y="-6" width="26" height="36" rx="10" fill="#3f7fd0" stroke="#24508f" stroke-width="3"/><rect x="-7" y="28" width="14" height="38" fill="${SKIN}"/><ellipse cx="${m * 5}" cy="68" rx="14" ry="8" fill="#24508f"/></g>`).join("");
      return scene(
        `${xmasRoom("#ffe9d2")}${windowFrame(130, 160, 280, 300, view(280, 300, "night"))}${curtains(130, 160, 280, 300, "#d8575f")}
        <rect x="100" y="470" width="340" height="24" rx="10" fill="#fff"/>${candleBridge(270, 470, 0.6)}
        ${rug(860, 820, 560, "#e57373")}
        ${kuusk(915, 820, 0.86, { lights: true, star: false, gifts: true })}
        <g transform="translate(1440 720)"><rect x="-90" y="-60" width="180" height="60" rx="8" fill="#a1653f"/><rect x="-80" y="-56" width="160" height="10" rx="5" fill="#8d5d3b"/>
          ${[[-40, -70, "#2f9bff"], [10, -72, "#ffcf33"], [55, -68, "#e53935"]].map(([bx, by, c]) => `<g transform="translate(${bx} ${by})">${bauble(c, 16)}</g>`).join("")}</g>
        ${who("ema", 1, { x: 1330, y: 868, flip: true, l: "hold", r: "hold", lAlt: { pose: "out", dur: 0.6 }, rAlt: { pose: "out", dur: 0.6 }, mouth: "open" })}
        ${who("frida", 1.1, { x: 600, y: 868, l: "stand", r: "out", rItem: `<g transform="translate(6 14)">${bauble("#ff5c8a", 14)}</g>`, mouth: "open" })}
        <g transform="rotate(-22 ${isaX} ${top})">${who("uku", 1.2, { x: isaX, y: top + 112 * ukuS, flip: true, l: "out", r: "reach", rItem: `<g transform="translate(0 -20) scale(.7)">${glow(0, 0, 90, 1.6)}${TREE_STAR}</g>`, mouth: "open" })}</g>
        ${who("isa", 1.02, { x: isaX, y: isaY, flip: true, l: "low", r: "low", crown: false, mouth: "open" })}${ukuLegs}
        ${sparkle(820, 230, 1)}${sparkle(1000, 260, 0.8, 0.5)}`,
      );
    },

    dinner() {
      const plate = (x, food) => `<g transform="translate(${x} 642)"><ellipse rx="62" ry="16" fill="#fff" stroke="#e0e0e0" stroke-width="3"/>${food}</g>`;
      const sausage = `<path d="M-30 -6 Q-30 -26 0 -26 Q30 -26 30 -6" stroke="#6d2b2b" stroke-width="14" fill="none" stroke-linecap="round"/>`;
      const potatoes = `<g transform="translate(10 -10) scale(.5)">${kartul(1, false)}</g><g transform="translate(-22 -8) scale(.42)">${kartul(1, false)}</g>`;
      return scene(
        `${xmasRoom("#f7d6c4")}${windowFrame(600, 130, 400, 300, view(400, 300, "night"))}${curtains(600, 130, 400, 300, "#d8575f")}
        ${starLamp(800, 240, 0.7)}
        ${kuusk(1480, 760, 0.58, { lights: true, star: true, gifts: true })}
        ${who("isa", 0.9, { x: 360, y: 720, sit: true, r: "hold", l: "stand", mouth: "open" })}
        ${who("frida", 1, { x: 600, y: 730, sit: true, r: "mouth", rAlt: { pose: "hold", dur: 2 }, rItem: `<g transform="rotate(-30)"><rect x="-3" y="-30" width="6" height="34" fill="#b0bec5"/>${pipar("star", 0.6)}</g>` })}
        ${who("uku", 1.15, { x: 1000, y: 730, sit: true, flip: true, r: "up", rItem: `<g transform="rotate(30)"><rect x="-3" y="-4" width="6" height="40" fill="#b0bec5"/><g transform="translate(0 -12) scale(.42)">${kartul(1, false)}</g></g>`, rAlt: { pose: "mouth", dur: 1.6 }, mouth: "open" })}
        ${who("ema", 0.9, { x: 1230, y: 720, sit: true, flip: true, r: "hold", l: "stand", blink: 1 })}
        <rect x="240" y="640" width="1120" height="40" rx="14" fill="#fff"/><path d="M240 660 H1360 V760 Q800 790 240 760 Z" fill="#e53935"/><path d="M240 760 Q800 790 1360 760" stroke="#fff" stroke-width="8" fill="none" stroke-dasharray="4 14"/>
        ${plate(400, sausage + potatoes)}${plate(1220, sausage + potatoes)}${plate(620, `<g transform="translate(0 -10)">${pipar("heart", 0.8)}</g>`)}${plate(990, potatoes)}
        <g transform="translate(800 650)"><ellipse rx="110" ry="20" fill="#2e7d4f"/>${[-70, -30, 30, 70].map((bx, i) => `<circle cx="${bx}" cy="${-6 + (i % 2) * 6}" r="8" fill="#e53935"/>`).join("")}
          ${candle(-56, -6, 0.9, "#fff8e1", 0)}${candle(0, -14, 1.05, "#e53935", 0.5)}${candle(56, -6, 0.9, "#fff8e1", 0.9)}</g>`,
      );
    },

    knock() {
      const outside = `<rect width="320" height="560" fill="url(#elNight)"/>${Array.from({ length: 8 }, (_, i) => `<circle cx="${(i * 71) % 320}" cy="${(i * 37) % 200}" r="2" fill="#fff"/>`).join("")}
        <path d="M0 440 Q160 410 320 440 V560 H0 Z" fill="${NSNOW}"/>${pine(260, 450, 0.5, true)}${fallingSnow(320, 560, 16)}`;
      return scene(
        `${xmasRoom("#ffe8cc", "#b9875c")}
        <rect x="280" y="180" width="380" height="540" fill="#8d5d3b"/><g transform="translate(310 160)"><clipPath id="elDoor"><rect width="320" height="560"/></clipPath><g clip-path="url(#elDoor)">${outside}</g></g>
        ${santa({ x: 470, y: 760, s: 1, sack: true, r: "wave", rAlt: { pose: "wave2", dur: 1 }, l: "sack", mouth: "open" })}
        <path d="M630 160 L760 120 L760 780 L630 720 Z" fill="#a1653f"/><circle cx="738" cy="450" r="10" fill="${GOLD}"/>
        <g transform="translate(696 300)"><circle r="46" fill="none" stroke="#2e7d4f" stroke-width="18"/>${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="${Math.cos(a * Math.PI / 180) * 46}" cy="${Math.sin(a * Math.PI / 180) * 46}" r="7" fill="#e53935"/>`).join("")}<path d="M0 40 L-16 62 M0 40 L16 62" stroke="#e53935" stroke-width="8" stroke-linecap="round"/></g>
        <path d="M290 720 H650 V740 H290 Z" fill="#fff"/>
        ${who("isa", 0.95, { x: 870, y: 860, flip: true, r: "out", l: "stand", mouth: "open" })}
        ${who("frida", 1.1, { x: 1080, y: 860, flip: true, l: "up", r: "up", mouth: "open", anim: hop(14, 0.8) })}
        ${who("uku", 1.25, { x: 1400, y: 856, flip: true, l: "hold", r: "hold", mouth: "open", anim: `<animateTransform attributeName="transform" type="translate" values="30 0;0 0;0 0;30 0" keyTimes="0;.3;.7;1" dur="3s" repeatCount="indefinite"/>` })}
        ${who("ema", 0.95, { x: 1300, y: 860, flip: true, l: "lowhand", r: "hand", blink: 1 })}`,
      );
    },

    poem() {
      const stool = `<g transform="translate(760 860)"><rect x="-80" y="-60" width="160" height="22" rx="8" fill="#a1653f"/><rect x="-66" y="-40" width="16" height="40" fill="#8d5d3b"/><rect x="50" y="-40" width="16" height="40" fill="#8d5d3b"/></g>`;
      return scene(
        `${xmasRoom("#ffe9d2")}${windowFrame(560, 150, 300, 260, view(300, 260, "night"))}${curtains(560, 150, 300, 260, "#d8575f")}
        ${rug(800, 840, 560, "#e57373")}
        ${kuusk(1400, 820, 0.78, { lights: true, star: true, gifts: true })}
        ${bigSack(150, 790)}
        ${santa({ x: 380, y: 860, s: 0.98, l: "belly", r: "belly", blink: 1 })}
        ${stool}
        ${who("frida", 1.12, { x: 760, y: 806, l: "hold", r: "hold", mouth: "open", anim: bob(5, 1.4) })}
        ${who("ema", 0.92, { x: 1060, y: 860, flip: true, l: "hand", r: "hand", blink: 2 })}
        ${who("uku", 1.2, { x: 1170, y: 860, flip: true, l: "stand", r: "hand" })}
        ${sparkle(640, 300, 0.9)}${sparkle(900, 260, 0.8, 0.6)}${sparkle(780, 200, 1, 1.1)}`,
      );
    },

    song() {
      return scene(
        `${xmasRoom("#ffe9d2")}${windowFrame(560, 150, 300, 260, view(300, 260, "night"))}${curtains(560, 150, 300, 260, "#d8575f")}
        ${rug(800, 840, 560, "#e57373")}
        ${kuusk(1420, 820, 0.78, { lights: true, star: true, gifts: true })}
        ${bigSack(150, 790)}
        ${santa({ x: 380, y: 860, s: 0.98, l: "belly", r: "out", rItem: gift(0, 20, 60, 50, "#ff5c8a", "#ffd447"), eyes: "closed", mouth: "open", anim: `<animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur=".4s" repeatCount="indefinite"/>` })}
        ${who("frida", 1.1, { x: 660, y: 860, flip: true, l: "hold", r: "hold", rItem: `<g transform="translate(0 30)">${gift(0, 0, 54, 48, "#a66cff", "#fff")}</g>`, mouth: "open", blink: 1 })}
        ${who("uku", 1.25, { x: 1090, y: 860, flip: true, l: "wave", lAlt: { pose: "wave2", dur: 0.7 }, r: "stand", mouth: "open", anim: `<animateTransform attributeName="transform" type="rotate" values="-6 0 0;-12 0 0;-6 0 0" dur="1.6s" repeatCount="indefinite"/>` })}
        ${who("ema", 0.98, { x: 980, y: 860, flip: true, l: "hand", r: "stand", blink: 2 })}
        ${note(1150, 500, 0)}${note(1210, 540, 0.8, "#ff5c8a")}${note(1110, 540, 1.6, "#2f9bff")}`,
      );
    },

    gifts() {
      const scraps = [[560, 640, "#ff5c8a", 20], [1260, 650, "#2f9bff", -15], [700, 600, "#ffd447", 40], [380, 700, "#2fb37a", -30]].map(([sx, sy, c, r]) => `<path transform="translate(${sx} ${sy}) rotate(${r})" d="M-40 -10 L20 -24 L44 6 L-10 20 Z" fill="${c}" opacity=".9"/>`).join("");
      const tunnel = (x) => `<g transform="translate(${x} 724)"><path d="M-56 4 V-60 Q-56 -110 0 -110 Q56 -110 56 -60 V4 Z" fill="#2fb37a"/><path d="M-34 4 V-50 Q-34 -80 0 -80 Q34 -80 34 -50 V4 Z" fill="#1b5e20"/>
        <path d="M-56 -60 Q-56 -110 0 -110 Q56 -110 56 -60" stroke="#fff" stroke-width="10" fill="none" opacity=".6"/></g>`;
      const train = `<g><animateMotion path="M640 716 H1290" dur="5s" repeatCount="indefinite"/><g>${toyTrain(0.62)}</g></g>`;
      return scene(
        `${xmasRoom("#ffe9d2", "#c98f5e", 560)}${windowFrame(140, 120, 300, 240, view(300, 240, "night"))}${curtains(140, 120, 300, 240, "#d8575f")}
        ${kuusk(1420, 700, 0.72, { lights: true, star: true, gifts: true })}
        ${rug(840, 700, 560, "#e57373")}${scraps}
        ${santa({ x: 760, y: 630, s: 0.72, sack: true, l: "sack", r: "wave", rAlt: { pose: "wave2", dur: 0.9 }, mouth: "open" })}
        ${who("uku", 1.2, { x: 1080, y: 690, flip: true, l: "up", r: "up", mouth: "open", anim: hop(10, 0.8) })}
        <path d="M600 720 H1330" stroke="#8d6e63" stroke-width="12"/><path d="M600 720 H1330" stroke="#d7ccc8" stroke-width="4" stroke-dasharray="8 14"/>
        ${train}${tunnel(620)}${tunnel(1320)}
        ${who("frida", 1.15, { x: 430, y: 860, l: "hold", r: "hold", rItem: `<g transform="translate(-14 26)">${DOLL(0.3)}</g>`, anim: `<animateTransform attributeName="transform" type="rotate" values="-4 0 0;4 0 0;-4 0 0" dur="1.4s" repeatCount="indefinite"/>`, eyes: "closed" })}
        ${sparkle(380, 470, 0.9)}${sparkle(1120, 430, 0.8, 0.6)}`,
      );
    },

    bedtime() {
      const fb = bed(170, 780, "#c9a7ff");
      const ub = bed(0, 0, "#8fd3ff");
      const wavers = [[70, 0.36, 0], [150, 0.3, 0.3], [230, 0.34, 0.6]].map(([ex, s, b], i) => elf({ x: ex, y: 250, s, beard: i === 1, coat: ["#9e9e9e", "#8d7b6a", "#a1887f"][i], r: "wave", rAlt: { pose: "wave2", dur: 0.9, begin: b }, l: i === 1 ? "out" : "stand", lItem: i === 1 ? LANTERN : "" })).join("");
      return scene(
        `${room("#4b4385", "#8a6f8f")}${Array.from({ length: 17 }, (_, i) => `<rect x="${i * 100 + 40}" y="0" width="22" height="700" fill="#fff" opacity=".05"/>`).join("")}
        ${windowFrame(650, 140, 300, 300, view(300, 300, "night", wavers))}${curtains(650, 140, 300, 300, "#c06aa0")}
        ${starLamp(800, 250, 0.6)}
        ${fb.back}${who("frida", 1.05, { x: 180, y: 840, headOnly: true, eyes: "closed", crown: false, anim: bob(3, 3) })}${fb.front}
        ${princess("mia", { x: 262, y: 700, s: 0.34, headOnly: true, eyes: "closed", crown: false })}
        <g transform="translate(990 790) scale(.8)">${ub.back}${who("uku", 1.3, { x: 10, y: 64, headOnly: true, eyes: "closed", crown: false, anim: bob(3, 3, 1) })}
          <g transform="translate(170 -150) rotate(-8)">${toyTrain(0.7)}</g>${ub.front}</g>
        ${lampshade(840, 760)}
        <text x="1460" y="420" font-family="Baloo 2, sans-serif" font-size="48" font-weight="800" fill="#fff" opacity=".8">z<animate attributeName="opacity" values="0;.8;0" dur="3s" repeatCount="indefinite"/></text>
        <text x="420" y="430" font-family="Baloo 2, sans-serif" font-size="40" font-weight="800" fill="#fff" opacity=".8">z<animate attributeName="opacity" values="0;.8;0" dur="3s" begin="1.5s" repeatCount="indefinite"/></text>`,
      );
    },

    end() {
      const deer = (dx) => `<g transform="translate(${dx} 0)"><ellipse cx="0" cy="0" rx="40" ry="17" fill="#a1785a"/><path d="M28 -8 L44 -36 L56 -34 L48 -4 Z" fill="#a1785a"/><circle cx="56" cy="-34" r="5" fill="${dx > -300 ? "#e53935" : "#3a2a2a"}"/>
        <path d="M44 -38 l-8 -18 m4 8 l-8 -2 M50 -38 l8 -18 m-4 8 l8 -2" stroke="#6d4c41" stroke-width="4" stroke-linecap="round" fill="none"/>
        <path d="M-26 10 L-30 38 M-12 12 L-14 38 M12 12 L14 38 M26 10 L30 38" stroke="#a1785a" stroke-width="6" stroke-linecap="round"/></g>`;
      const sleigh = `<g><animateMotion path="M1750 420 Q1200 300 760 330 T-400 250" dur="18s" repeatCount="indefinite"/>
        <g transform="scale(.55)">
          ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${130 + i * 46}" cy="${-10 + (i % 2) * 14}" r="${7 - i}" fill="#fff6b0"><animate attributeName="opacity" values="1;.2;1" dur="${0.8 + i * 0.2}s" repeatCount="indefinite"/></circle>`).join("")}
          ${deer(-230)}${deer(-330)}<path d="M-190 -8 L-90 -14 M-290 -6 L-250 -6" stroke="#ffd447" stroke-width="3"/>
          <path d="M-100 -40 Q-80 10 0 10 L80 10 Q104 8 110 -16 L100 -52 L56 -52 L46 -22 L-50 -22 Z" fill="#e53935"/><path d="M-110 26 H100 Q126 26 120 2" stroke="${GOLD}" stroke-width="7" fill="none" stroke-linecap="round"/>
          <path d="M-90 10 V26 M60 10 V26" stroke="${GOLD}" stroke-width="5"/>
          <rect x="-2" y="-70" width="44" height="50" rx="14" fill="#d32f2f"/><circle cx="20" cy="-86" r="17" fill="${SKIN}"/><path d="M4 -84 Q20 -52 36 -84 Z" fill="#fff"/>
          <path d="M3 -96 L22 -126 L40 -94 Z" fill="#d32f2f"/><circle cx="22" cy="-126" r="6" fill="#fff"/><rect x="2" y="-100" width="38" height="9" rx="4" fill="#fff"/>
          ${gift(-40, -22, 40, 34, "#2f9bff", "#ffd447")}</g></g>`;
      return scene(
        `${outdoor("een")}${starField(50, 560)}<circle cx="300" cy="230" r="80" fill="#fff6c9"/><circle cx="340" cy="205" r="80" fill="url(#een)"/>
        ${sleigh}
        <g opacity=".95">${castle(1260, 640, 0.58, "#3b3570", "#e8eef8").replace(/#7ec8ff/g, LIT).replace(/#e7a9c8/g, "#5b4b9a")}</g>
        ${hut(330, 650, 0.7, { wall: "#4b4385", roof: "#2a2560" })}${hut(640, 664, 0.55, { wall: "#4b4385", roof: "#2a2560" })}
        <path d="M0 660 Q400 620 800 660 T1600 650 V900 H0 Z" fill="${NSNOW}"/><path d="M0 760 Q600 720 1100 770 T1600 750" stroke="${NSHADE}" stroke-width="10" fill="none" opacity=".7"/>
        ${pine(110, 700, 0.9, true)}${pine(1530, 700, 0.75, true)}${kuusk(930, 740, 0.45, { lights: true, star: true })}
        ${elfSteps([[240, 860], [310, 850], [380, 860], [450, 850], [520, 860]], NSHADE)}
        ${elf({ x: 600, y: 830, s: 0.72, beard: true, coat: "#8d7b6a", r: "wave", rAlt: { pose: "wave2", dur: 1 }, l: "out", lItem: LANTERN })}
        ${elf({ x: 780, y: 850, s: 0.62, r: "wave", rAlt: { pose: "wave2", dur: 1, begin: 0.4 }, blink: 1 })}
        ${elf({ x: 1100, y: 836, s: 0.68, coat: "#a1887f", flip: true, r: "wave", rAlt: { pose: "wave2", dur: 1, begin: 0.8 }, blink: 2 })}
        ${sparkle(560, 420, 1.1)}${sparkle(1000, 470, 0.9, 0.6)}${sparkle(800, 520, 1, 1.1)}`,
        sky("een", "#141a4a", "#4b3f8f"),
      );
    },
  };

  globalThis.SCENES = SCENES;
})();
