// "Printsess Frida ja logisev hammas" drawings (1600x900 SVG, SMIL-animated). Reuses the drawing kit from scenes.js.
// New here: the hambahaldjas (fairy()), a mouse (mouse()), the tiled stove (stove()), teeth, a tooth box, a coin,
// apples and carrots, the kitchen, lasteaed, bathroom and mirror. Frida's smile with the gap is `mouth: "gap"`
// (also grin / wobble / newtooth), drawn by face() in scenes.js; zoom() shows a face close-up in a round bubble.
(() => {
  const K = globalThis.SCENE_KIT;
  const { wrap, sky, outdoor, sun, cloud, flower, bush, grass, sparkle, bob, hop, castle, room, windowFrame, curtains, princess, teddy, bed, nightstand, CAST, SKIN, GOLD, GOLD_EDGE } = K;
  const { who, place, tree, starField, SANDWICH } = K;

  const DEFS = `<radialGradient id="thGlow"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffe9a8" stop-opacity=".45"/><stop offset="1" stop-color="#ffd36e" stop-opacity="0"/></radialGradient>
    <radialGradient id="thFairy"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".35" stop-color="#d9f1ff" stop-opacity=".6"/><stop offset="1" stop-color="#c3b2ff" stop-opacity="0"/></radialGradient>
    <linearGradient id="thDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#e6f6ff"/></linearGradient>
    <linearGradient id="thDusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a5acd"/><stop offset=".55" stop-color="#ff9a8b"/><stop offset="1" stop-color="#ffd59e"/></linearGradient>
    <linearGradient id="thNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a4a"/><stop offset="1" stop-color="#3c3a85"/></linearGradient>
    <linearGradient id="thGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3fbff"/><stop offset="1" stop-color="#cfe9f7"/></linearGradient>`;
  const scene = (inner, defs = "") => wrap(inner, DEFS + defs);
  let uid = 0; // clip-path ids, unique across every scene drawn

  const glow = (x, y, r, dur = 2.6, begin = 0, fill = "thGlow") => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${fill})" opacity=".85">
    <animate attributeName="opacity" values=".65;1;.75;.95;.65" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`;

  // ---------- teeth and small things (drawn around (0,0)) ----------
  const TOOTH_D = "M-17 -20 Q-18 -30 -8 -29 Q0 -25 8 -29 Q18 -30 17 -20 Q17 -6 13 6 Q10 20 5 19 Q1 18 1 8 Q0 4 -1 8 Q-1 18 -5 19 Q-10 20 -13 6 Q-17 -6 -17 -20 Z";
  // o: { face, iron, rot }
  function tooth(s = 1, o = {}) {
    const fill = o.iron ? "#b0bec5" : "#fff", edge = o.iron ? "#78909c" : "#c9d3df";
    const face = o.face ? `<ellipse cx="-6" cy="-12" rx="2.6" ry="3.2" fill="#3a2a2a"/><ellipse cx="6" cy="-12" rx="2.6" ry="3.2" fill="#3a2a2a"/>
      <path d="M-5 -5 Q0 0 5 -5" stroke="#c2185b" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="-11" cy="-6" r="3" fill="#ff9fb0" opacity=".6"/><circle cx="11" cy="-6" r="3" fill="#ff9fb0" opacity=".6"/>` : "";
    return `<g transform="rotate(${o.rot || 0}) scale(${s})"><path d="${TOOTH_D}" fill="${fill}" stroke="${edge}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M8 -24 Q14 -18 12 -4" stroke="${o.iron ? "#eceff1" : "#e3ebf3"}" stroke-width="3" fill="none" stroke-linecap="round"/>${face}</g>`;
  }
  function apple(s = 1, bite = true) {
    const id = `thA${uid++}`, d = "M0 -20 C-10 -30 -30 -26 -30 -4 C-30 18 -14 30 0 24 C14 30 30 18 30 -4 C30 -26 10 -30 0 -20 Z";
    return `<g transform="scale(${s})"><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#e53935"/>
      <g clip-path="url(#${id})">${bite ? `<circle cx="31" cy="-6" r="9" fill="#fff4d6"/><circle cx="30" cy="8" r="9" fill="#fff4d6"/>` : ""}</g>
      <path d="M0 -20 Q2 -30 6 -35" stroke="#6d4c41" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M4 -31 Q16 -40 22 -30 Q12 -25 4 -31 Z" fill="#66bb6a"/>
      <ellipse cx="-15" cy="-8" rx="5" ry="8" fill="#fff" opacity=".35"/></g>`;
  }
  // tip at (0,0), pointing left
  function carrot(s = 1, rot = 0) {
    return `<g transform="rotate(${rot}) scale(${s})"><path d="M0 0 Q20 -9 54 -11 Q60 0 54 11 Q20 9 0 0 Z" fill="#ff8a00"/>
      <path d="M18 -4 h8 M30 4 h9 M40 -6 h7" stroke="#e06c00" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M56 -4 Q70 -22 66 -30 M56 0 Q76 -8 80 -18 M56 4 Q74 10 80 4" stroke="#43a047" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
  }
  const brush = (c = "#ff7eb6") => `<g transform="rotate(-10)"><rect x="-6" y="-6" width="60" height="12" rx="6" fill="${c}"/><rect x="40" y="-14" width="16" height="10" rx="3" fill="#fff"/><ellipse cx="48" cy="-16" rx="8" ry="4" fill="#bfe9ff"/></g>`;
  const spoon = `<g transform="rotate(-30)"><rect x="-3" y="-30" width="6" height="34" fill="#b0bec5"/><ellipse cx="0" cy="-34" rx="8" ry="10" fill="#cfd8dc"/></g>`;
  function coin(s = 1) {
    return `<g transform="scale(${s})"><circle r="17" fill="${GOLD}" stroke="${GOLD_EDGE}" stroke-width="3"/><circle r="11" fill="none" stroke="#fff3b0" stroke-width="2"/>
      <path d="M0 -7 L2 -2 L7 -2 L3 1.5 L4.5 7 L0 4 L-4.5 7 L-3 1.5 L-7 -2 L-2 -2 Z" fill="#fff3b0"/><ellipse cx="-8" cy="-9" rx="4" ry="2.4" fill="#fff" opacity=".7" transform="rotate(-35 -8 -9)"/></g>`;
  }
  // the tooth fairy's note: a folded paper with lines and a little heart
  const NOTE = `<g transform="rotate(-8)"><rect x="-22" y="-30" width="44" height="34" rx="3" fill="#fffdf2" stroke="#e8dcc0" stroke-width="2"/>
    <path d="M-14 -20 h22 M-14 -12 h28 M-14 -4 h16" stroke="#8e6cbf" stroke-width="2.5" stroke-linecap="round"/><path d="M12 -6 C4 -12 6 -18 12 -14 C18 -18 20 -12 12 -6 Z" fill="#ff5c8a"/></g>`;
  // the little tooth box, bottom centre at (0,0); `inside` peeks out when open
  function toothBox(s = 1, o = {}) {
    const lid = `<rect x="-27" y="-42" width="54" height="13" rx="5" fill="#ff8fbf"/><circle cx="0" cy="-44" r="5" fill="${GOLD}"/>`;
    return `<g transform="scale(${s})">${o.open ? `<g transform="rotate(-38 -26 -30)">${lid}</g>` : ""}
      ${o.open && o.inside ? `<g transform="translate(0 -28)">${o.inside}</g>` : ""}
      <rect x="-25" y="-31" width="50" height="31" rx="6" fill="#ffb3d1"/><rect x="-25" y="-31" width="50" height="7" fill="#ff8fbf"/>
      <path d="M0 -4 C-12 -12 -9 -21 0 -16 C9 -21 12 -12 0 -4 Z" fill="#fff"/>${o.open ? "" : lid}</g>`;
  }
  const question = (x, y, b = 0, t = "?", c = "#8e44ff") => `<g transform="translate(${x} ${y})"><g>${bob(10, 1.4, b)}<text x="0" y="0" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="64" font-weight="800" fill="${c}" stroke="#fff" stroke-width="6" paint-order="stroke">${t}</text></g></g>`;
  const note = (x, y, b = 0, c = "#8e44ff") => `<g opacity="0"><animate attributeName="opacity" values="0;1;1;0" dur="2.4s" begin="${b}s" repeatCount="indefinite"/>
    <animateTransform attributeName="transform" type="translate" values="${x} ${y};${x + 60} ${y - 140}" dur="2.4s" begin="${b}s" repeatCount="indefinite"/>
    <path d="M0 0 V-40 L24 -48 V-8" stroke="${c}" stroke-width="6" fill="none"/><ellipse cx="-6" cy="0" rx="10" ry="8" fill="${c}"/><ellipse cx="18" cy="-8" rx="10" ry="8" fill="${c}"/></g>`;

  // A round close-up bubble at (x, y): `inner` is drawn around (0,0); little dots lead back to `from` [x, y]
  function zoom(x, y, r, inner, from, bg = "#fff3f8") {
    const id = `thZ${uid++}`;
    let dots = "";
    if (from) {
      const [fx, fy] = from, dx = fx - x, dy = fy - y, d = Math.hypot(dx, dy);
      dots = [0, 1, 2].filter((k) => r + 30 + k * 36 < d - 30).map((k) => {
        const t = (r + 30 + k * 36) / d;
        return `<circle cx="${(x + dx * t).toFixed(0)}" cy="${(y + dy * t).toFixed(0)}" r="${13 - k * 3.5}" fill="#fff" stroke="#f2b6d3" stroke-width="4"/>`;
      }).join("");
    }
    return `${dots}<g transform="translate(${x} ${y})"><circle r="${r + 10}" fill="#fff" stroke="#f2b6d3" stroke-width="5"/>
      <clipPath id="${id}"><circle r="${r}"/></clipPath><g clip-path="url(#${id})"><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" fill="${bg}"/>${inner}</g></g>`;
  }
  // a face close-up for zoom(): the head scaled up, between the eyes and the mouth at (0,0)
  const closeFace = (id, s, o = {}) => princess(id, { headOnly: true, x: 0, y: 226 * s, s, crown: false, ...o });
  // little ")(" marks round the wobbly tooth in a close-up made with closeFace(id, s)
  const wobbleMarks = (s) => `<g transform="translate(${3.5 * s} ${3 * s - 4})" stroke="#8e44ff" stroke-width="4" fill="none" stroke-linecap="round">
    <path d="M-22 -16 Q-30 -8 -22 0 M22 -16 Q30 -8 22 0"><animate attributeName="opacity" values="1;.2;1" dur=".7s" repeatCount="indefinite"/></path></g>`;

  // a hand drawn over the face (arms are drawn under the head): at the cheek (pose "cheek") or at the mouth
  const HAND = (x, y) => `<circle cx="${x}" cy="${y}" r="9.5" fill="${SKIN}" stroke="#e8a98c" stroke-width="2"/>`;
  const CHEEK = HAND(42, -212), MOUTH = HAND(12, -212);

  // ---------- the hambahaldjas: a tiny glowing fairy, feet at (0,0), about 330 tall at s = 1 ----------
  CAST.haldjas = { name: "Hambahaldjas", dress: ["#c9ecff", "#dccbff", "#ffffff"], dots: "#ffffff", shoe: "#b9a8ff", hair: "#ffd97a", hairStyle: "buns" };
  const WAND = `<path d="M0 8 L0 -44" stroke="#fff" stroke-width="5" stroke-linecap="round"/><g transform="translate(0 -54)"><circle r="26" fill="url(#thGlow)"/>
    <path d="M0 -16 L5 -5 L16 -4 L7 4 L10 15 L0 9 L-10 15 L-7 4 L-16 -4 L-5 -5 Z" fill="#fff6b0" stroke="#ffd36e" stroke-width="2"><animateTransform attributeName="transform" type="rotate" values="0;360" dur="4s" repeatCount="indefinite"/></path></g>`;
  // o: { x, y, s, flip, rot, l, r, lItem, rItem, lAlt, rAlt, mouth, eyes, blink, anim }
  function fairy(o = {}) {
    const wing = (m) => `<g transform="scale(${m} 1)"><path d="M8 -178 C30 -262 128 -262 118 -196 C112 -162 60 -160 8 -168 Z" fill="#e8f7ff" opacity=".8" stroke="#fff" stroke-width="5"/>
      <path d="M8 -162 C52 -160 110 -128 88 -100 C66 -78 30 -116 8 -148 Z" fill="#efe4ff" opacity=".8" stroke="#fff" stroke-width="5"/>
      <path d="M20 -186 C50 -226 90 -236 104 -214" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/></g>`;
    const tiara = `<g transform="translate(0 -288)"><path d="M0 -15 L4.5 -5 L15 -4 L7 3 L9.5 14 L0 8 L-9.5 14 L-7 3 L-15 -4 L-4.5 -5 Z" fill="#fff6b0" stroke="#ffd36e" stroke-width="2.5"/></g>`;
    const body = princess("haldjas", { l: o.l || "stand", r: o.r || "stand", lItem: o.lItem, rItem: o.rItem, lAlt: o.lAlt, rAlt: o.rAlt, mouth: o.mouth, eyes: o.eyes, blink: o.blink, crown: false, over: tiara });
    return place(o, `<circle cx="0" cy="-170" r="230" fill="url(#thFairy)"><animate attributeName="r" values="210;245;210" dur="2s" repeatCount="indefinite"/></circle>
      <g><animateTransform attributeName="transform" type="scale" values="1 1;.55 1;1 1" dur=".32s" repeatCount="indefinite"/>${wing(1)}${wing(-1)}</g>
      ${body}${sparkle(-70, -60, 0.9)}${sparkle(80, -250, 0.7, 0.6)}${sparkle(-90, -280, 0.6, 1.1)}`);
  }
  // fairy dust: twinkling sparkles along a path of points
  const dust = (pts, s = 0.6) => pts.map(([x, y], i) => sparkle(x, y, s * (0.6 + (i % 3) * 0.25), (i * 0.27) % 1.8)).join("");

  // ---------- a little grey mouse, feet at (0,0), facing left; o: { x, y, s, flip, item (in the front paws), peek } ----------
  function mouse(o = {}) {
    const c = "#a49fb0", dark = "#7e7890";
    const head = `<circle cx="-30" cy="-44" r="23" fill="${c}"/>
      <circle cx="-46" cy="-66" r="14" fill="${c}"/><circle cx="-46" cy="-66" r="8" fill="#ffb3c7"/><circle cx="-16" cy="-70" r="14" fill="${c}"/><circle cx="-16" cy="-70" r="8" fill="#ffb3c7"/>
      <path d="M-30 -40 Q-50 -42 -58 -34 Q-46 -28 -30 -30 Z" fill="${c}"/>
      <ellipse cx="-34" cy="-50" rx="3.6" ry="4.4" fill="#2b1d3a"><animate attributeName="ry" values="4.4;4.4;.6;4.4" keyTimes="0;.92;.96;1" dur="3.4s" repeatCount="indefinite"/></ellipse><circle cx="-33" cy="-52" r="1.3" fill="#fff"/>
      <circle cx="-58" cy="-35" r="4.5" fill="#ff8fa8"/><circle cx="-24" cy="-36" r="5" fill="#ff9fb0" opacity=".55"/>
      <path d="M-52 -38 l-22 -6 M-52 -34 l-22 2 M-50 -31 l-18 8" stroke="${dark}" stroke-width="1.6" stroke-linecap="round"/>`;
    const tail = `<path d="M30 -10 Q72 -4 78 -32 Q82 -54 64 -58" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round">
      <animate attributeName="d" values="M30 -10 Q72 -4 78 -32 Q82 -54 64 -58;M30 -10 Q70 -14 70 -42 Q70 -62 50 -60;M30 -10 Q72 -4 78 -32 Q82 -54 64 -58" dur="1.8s" repeatCount="indefinite"/></path>`;
    const paws = `<ellipse cx="-44" cy="-20" rx="6" ry="5" fill="#ffc9d6"/><ellipse cx="-30" cy="-18" rx="6" ry="5" fill="#ffc9d6"/>${o.item ? `<g transform="translate(-38 -26)">${o.item}</g>` : ""}`;
    if (o.peek) return place(o, `${head}${paws}`);
    return place(o, `${tail}<ellipse cx="4" cy="-24" rx="36" ry="25" fill="${c}"/><ellipse cx="-4" cy="-18" rx="20" ry="14" fill="#c9c4d4"/>
      <ellipse cx="-12" cy="-2" rx="10" ry="5" fill="#ffc9d6"/><ellipse cx="22" cy="-2" rx="10" ry="5" fill="#ffc9d6"/>${head}${paws}`);
  }

  // ---------- rooms ----------
  // the old tiled stove (kahhelahi), base centre at (x, y), about 580 tall
  function stove(x, y, s = 1) {
    const tiles = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      const tx = -150 + c * 75, ty = -520 + r * 72;
      if (r >= 4 && c > 0 && c < 3) continue; // the fire doors go here
      tiles.push(`<rect x="${tx + 3}" y="${ty + 3}" width="69" height="66" rx="6" fill="#fbf8f1" stroke="#ded5c4" stroke-width="3"/>
        <g transform="translate(${tx + 37.5} ${ty + 36})" fill="#6c9be0"><circle r="6"/><circle cy="-15" r="4.5"/><circle cy="15" r="4.5"/><circle cx="-15" r="4.5"/><circle cx="15" r="4.5"/></g>`);
    }
    return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-172" y="-40" width="344" height="40" rx="8" fill="#a1887f"/>
      <rect x="-150" y="-528" width="300" height="490" fill="#efe8da"/>${tiles.join("")}
      <rect x="-76" y="-232" width="152" height="192" fill="#e4dccb"/>
      ${glow(0, -168, 150, 2.2, 0)}<rect x="-54" y="-214" width="108" height="82" rx="8" fill="#455a64"/><rect x="-44" y="-202" width="88" height="56" rx="5" fill="#ff8a3d">
        <animate attributeName="fill" values="#ff8a3d;#ffb347;#ff7a2d;#ff8a3d" dur="1.6s" repeatCount="indefinite"/></rect>
      <path d="M-44 -168 h88 M-44 -184 h88" stroke="#455a64" stroke-width="5"/><circle cx="40" cy="-172" r="5" fill="${GOLD}"/>
      <rect x="-44" y="-112" width="88" height="56" rx="6" fill="#546e7a"/><circle cx="30" cy="-84" r="4" fill="${GOLD}"/>
      <rect x="-172" y="-560" width="344" height="36" rx="8" fill="#e4dccb" stroke="#ded5c4" stroke-width="3"/><rect x="-150" y="-584" width="300" height="28" rx="8" fill="#efe8da"/></g>`;
  }
  const floorLines = (fy = 700, n = 11) => Array.from({ length: n }, (_, i) => `<path d="M${i * 180 - 100} ${fy + 4} L${(i * 180 - 100 - 800) * 1.5 + 800} 900" stroke="#000" stroke-opacity=".06" stroke-width="3"/>`).join("");
  const rug = (x, y, w, c = "#e57373") => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.16}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${w * 0.8}" ry="${w * 0.12}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="10 10" opacity=".6"/>`;

  // window views
  const dayView = (w, h) => `<rect width="${w}" height="${h}" fill="url(#thDay)"/>${sun(w * 0.75, h * 0.28, 26)}${cloud(w * 0.3, h * 0.3, 0.35)}
    <path d="M0 ${h * 0.78} Q${w / 2} ${h * 0.62} ${w} ${h * 0.75} V${h} H0 Z" fill="#8bd17c"/>${tree(w * 0.2, h * 0.84, 0.25)}`;
  const duskView = (w, h) => `<rect width="${w}" height="${h}" fill="url(#thDusk)"/><circle cx="${w * 0.6}" cy="${h * 0.72}" r="34" fill="#ffcf73"/>
    <path d="M0 ${h * 0.8} Q${w / 2} ${h * 0.66} ${w} ${h * 0.78} V${h} H0 Z" fill="#5b4b8a"/>${[0.15, 0.4].map((f) => `<g opacity=".85">${tree(w * f, h * 0.9, 0.22, "#4a3d78").replace(/#8d5d3b/g, "#3a2f62")}</g>`).join("")}`;
  const nightView = (w, h) => `<rect width="${w}" height="${h}" fill="url(#thNight)"/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${(i * 89) % w}" cy="${(i * 47) % (h * 0.7)}" r="${1.5 + (i % 3)}" fill="#fff"><animate attributeName="opacity" values="1;.3;1" dur="${2 + (i % 3)}s" repeatCount="indefinite"/></circle>`).join("")}
    <circle cx="${w * 0.7}" cy="${h * 0.3}" r="36" fill="#fff6c9"/><circle cx="${w * 0.7 + 16}" cy="${h * 0.3 - 10}" r="32" fill="#1f2358"/>`;
  const dawnView = (w, h) => `<rect width="${w}" height="${h}" fill="#ffe1c6"/><rect width="${w}" height="${h * 0.6}" fill="#bfe3ff" opacity=".7"/>
    <g><animateTransform attributeName="transform" type="translate" values="0 60;0 0" dur="4s" fill="freeze" calcMode="spline" keySplines=".2 0 .3 1"/>${sun(w * 0.5, h * 0.55, 34)}</g>${cloud(w * 0.2, h * 0.35, 0.35)}`;

  function kitchen(mode = "day") {
    const eve = mode === "evening";
    const tiles = Array.from({ length: 6 }, (_, i) => `<path d="M0 ${430 + i * 54} H1600" stroke="#cfe9df" stroke-width="3"/>`).join("") +
      Array.from({ length: 30 }, (_, i) => `<path d="M${i * 56} 430 V700" stroke="#cfe9df" stroke-width="3"/>`).join("");
    const jars = [[300, "#ffcf33"], [380, "#ff8a80"], [460, "#b9f6ca"]].map(([jx, c]) => `<rect x="${jx - 26}" y="168" width="52" height="64" rx="10" fill="${c}" opacity=".9"/><rect x="${jx - 28}" y="160" width="56" height="14" rx="5" fill="#a1653f"/>`).join("");
    const lamp = eve ? `<path d="M800 0 V150" stroke="#8d6e63" stroke-width="4"/>${glow(800, 200, 260, 3.4)}<path d="M740 200 Q800 130 860 200 Z" fill="#ffcc80" stroke="#f0a94e" stroke-width="4"/><circle cx="800" cy="204" r="12" fill="#fff6c9"/>` : "";
    return `<rect width="1600" height="900" fill="${eve ? "#ffe2c2" : "#fff4dc"}"/><rect y="430" width="1600" height="270" fill="${eve ? "#dff0e8" : "#e9f7f1"}"/>${tiles}
      <rect y="700" width="1600" height="200" fill="#d9a77a"/><rect y="690" width="1600" height="14" fill="#fff" opacity=".6"/>${floorLines()}
      ${windowFrame(1150, 110, 300, 240, eve ? duskView(300, 240) : dayView(300, 240))}${curtains(1150, 110, 300, 240, "#ffb3c7")}
      <rect x="240" y="232" width="300" height="14" rx="7" fill="#a1653f"/>${jars}
      <g transform="translate(610 150)"><circle r="48" fill="#fff" stroke="#ff8fbf" stroke-width="8"/><path d="M0 0 V-30" stroke="#5d4037" stroke-width="5" stroke-linecap="round"/>
        <path d="M0 0 H22" stroke="#5d4037" stroke-width="5" stroke-linecap="round">${K.spin(0, 0, 12)}</path><circle r="5" fill="#5d4037"/></g>${lamp}`;
  }
  // the front of a table with a cloth; things on it go in `top`
  const table = (x0, x1, y = 640, cloth = "#7ec8ff", top = "") => `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="40" rx="14" fill="#fff"/>
    <path d="M${x0} ${y + 20} H${x1} V${y + 120} Q${(x0 + x1) / 2} ${y + 150} ${x0} ${y + 120} Z" fill="${cloth}"/>
    <path d="M${x0} ${y + 120} Q${(x0 + x1) / 2} ${y + 150} ${x1} ${y + 120}" stroke="#fff" stroke-width="8" fill="none" stroke-dasharray="4 14"/>${top}`;
  const bowl = (x, y, c = "#ff8fbf", food = "#fff3d6") => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="-22" rx="44" ry="10" fill="${food}"/><path d="M-46 -22 Q-42 8 0 10 Q42 8 46 -22 Z" fill="${c}"/></g>`;
  const plate = (x, y, food = "") => `<g transform="translate(${x} ${y})"><ellipse rx="58" ry="14" fill="#fff" stroke="#e0e0e0" stroke-width="3"/>${food}</g>`;
  const cup = (c = "#a66cff") => `<g><rect x="-14" y="-30" width="28" height="30" rx="6" fill="${c}"/><path d="M14 -24 Q26 -20 14 -8" stroke="${c}" stroke-width="5" fill="none"/></g>`;

  function kindergarten(x, y, s = 1) {
    const win = (wx, wy, c) => `<rect x="${wx}" y="${wy}" width="86" height="76" rx="10" fill="#bfe7ff" stroke="${c}" stroke-width="9"/><path d="M${wx + 43} ${wy} V${wy + 76}" stroke="${c}" stroke-width="6"/>`;
    const flags = Array.from({ length: 9 }, (_, i) => `<path d="M${-250 + i * 56} -306 l28 0 l-14 30 Z" fill="${["#ff5c8a", "#ffd447", "#2f9bff", "#2fb37a", "#a66cff"][i % 5]}"/>`).join("");
    return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-260" y="-310" width="520" height="310" fill="#ffe082"/>
      <path d="M-292 -300 L0 -450 L292 -300 Z" fill="#ff7043"/><path d="M-260 -306 H260" stroke="#fff" stroke-width="5"/>${flags}
      <g transform="translate(0 -360)"><circle r="30" fill="#fff59d"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-4" y="-48" width="8" height="14" rx="4" fill="#fff59d" transform="rotate(${i * 45})"/>`).join("")}</g>
      ${win(-220, -240, "#ff5c8a")}${win(-110, -240, "#2fb37a")}${win(24, -240, "#2f9bff")}${win(134, -240, "#a66cff")}
      <path d="M-50 0 V-110 Q0 -150 50 -110 V0 Z" fill="#2fb37a"/><circle cx="30" cy="-56" r="6" fill="${GOLD}"/>
      ${win(-220, -130, "#ffd447")}${win(134, -130, "#ff8a00")}</g>`;
  }
  function playroom(wall = "#fff1c9") {
    const flags = Array.from({ length: 22 }, (_, i) => `<path d="M${i * 76 - 10} ${46 + Math.sin(i / 1.4) * 8} l38 0 l-19 44 Z" fill="${["#ff5c8a", "#ffd447", "#2f9bff", "#2fb37a", "#a66cff"][i % 5]}"/>`).join("");
    const drawing = (x, y, rot, inner) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-60" y="-46" width="120" height="92" fill="#fff" stroke="#eee" stroke-width="3"/>${inner}<circle cx="0" cy="-42" r="5" fill="#e53935"/></g>`;
    return `${room(wall, "#d9b48f")}${floorLines()}<path d="M-10 50 Q800 70 1610 50" stroke="#8d6e63" stroke-width="3" fill="none"/>${flags}
      ${windowFrame(1180, 150, 280, 220, dayView(280, 220))}
      ${drawing(240, 230, -6, `<circle cx="-20" cy="-10" r="18" fill="#ffd447"/><path d="M-50 30 Q0 0 50 30" stroke="#2fb37a" stroke-width="8" fill="none"/>`)}
      ${drawing(420, 210, 5, `<path d="M-30 30 V-4 L0 -30 L30 -4 V30 Z" fill="#ff8a80"/><rect x="-8" y="8" width="16" height="22" fill="#8d5d3b"/>`)}
      ${drawing(600, 236, -3, `<g transform="translate(0 34) scale(.75)">${flower(0, 0, "#ff7eb6")}</g><g transform="translate(-30 34) scale(.5)">${flower(0, 0, "#7ec8ff")}</g>`)}`;
  }
  function bathroom() {
    const tiles = Array.from({ length: 9 }, (_, i) => `<path d="M0 ${i * 80} H1600" stroke="#bfe3f5" stroke-width="3"/>`).join("") +
      Array.from({ length: 21 }, (_, i) => `<path d="M${i * 80} 0 V700" stroke="#bfe3f5" stroke-width="3"/>`).join("");
    const towel = (x, c) => `<g transform="translate(${x} 260)"><circle r="10" fill="#b0bec5"/><path d="M-50 0 H50 V170 Q0 186 -50 170 Z" fill="${c}"/><path d="M-50 140 H50" stroke="#fff" stroke-width="8" opacity=".6"/></g>`;
    return `<rect width="1600" height="900" fill="#e3f4fc"/>${tiles}<rect y="700" width="1600" height="200" fill="#9fd8f3"/>${towel(220, "#ff9fc8")}${towel(1380, "#8fd3ff")}`;
  }
  // a washbasin in front of whoever stands behind it, centred at x
  const sink = (x, y = 590, w = 520) => `<path d="M${x - w / 2 + 20} ${y} H${x + w / 2 - 20} L${x + w / 2 - 60} ${y + 110} H${x - w / 2 + 60} Z" fill="#fff"/>
    <rect x="${x - w / 2}" y="${y - 20}" width="${w}" height="30" rx="15" fill="#fff" stroke="#cfe9f7" stroke-width="3"/>
    <path d="M${x} ${y - 20} V${y - 60} H${x + 50}" stroke="#b0bec5" stroke-width="14" fill="none" stroke-linecap="round"/>
    <g transform="translate(${x + w / 2 - 50} ${y - 20})"><rect x="-26" y="-74" width="52" height="74" rx="10" fill="#ffd447"/><g transform="translate(-10 -60) rotate(-80)">${brush("#ff7eb6")}</g><g transform="translate(8 -64) rotate(-100)">${brush("#7ec8ff")}</g></g>`;
  function livingRoom(wall = "#ffe9d2") {
    const stripes = Array.from({ length: 17 }, (_, i) => `<rect x="${i * 100 + 40}" y="0" width="22" height="700" fill="#fff" opacity=".2"/>`).join("");
    return `<rect width="1600" height="900" fill="${wall}"/>${stripes}<rect y="700" width="1600" height="200" fill="#c98f5e"/><rect y="690" width="1600" height="14" fill="#fff" opacity=".6"/>${floorLines()}
      ${windowFrame(1180, 120, 300, 240, duskView(300, 240))}${curtains(1180, 120, 300, 240, "#a66cff")}
      <g transform="translate(860 150)"><rect x="-10" y="-10" width="220" height="160" rx="8" fill="#c58b5a"/><rect width="200" height="140" fill="#bfe7ff"/><path d="M0 110 Q100 90 200 110 V140 H0 Z" fill="#8bd17c"/>${castle(100, 116, 0.2)}</g>`;
  }
  function armchair(x, y, c = "#5fc3a0") {
    return `<g transform="translate(${x} ${y})"><rect x="-110" y="-250" width="200" height="220" rx="40" fill="${c}"/><rect x="-130" y="-120" width="50" height="120" rx="20" fill="${c}"/>
      <rect x="120" y="-120" width="50" height="120" rx="20" fill="${c}"/><rect x="-100" y="-60" width="250" height="60" rx="20" fill="${c}"/><path d="M-90 -230 Q-10 -250 70 -230" stroke="#fff" stroke-width="6" opacity=".3" fill="none"/></g>`;
  }
  // big round bathroom mirror; `inner` is the reflection, drawn in scene coordinates
  function bigMirror(cx, cy, rx, ry, inner) {
    const id = `thM${uid++}`;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx + 30}" ry="${ry + 30}" fill="#ffb3d1"/><ellipse cx="${cx}" cy="${cy}" rx="${rx + 14}" ry="${ry + 14}" fill="#ff8fbf"/>
      <clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>
      <g clip-path="url(#${id})"><rect x="${cx - rx}" y="${cy - ry}" width="${2 * rx}" height="${2 * ry}" fill="url(#thGlass)"/>
        ${Array.from({ length: 12 }, (_, i) => `<path d="M${cx - rx} ${cy - ry + i * 80} H${cx + rx}" stroke="#d6eef9" stroke-width="3"/>`).join("")}${inner}
        <path d="M${cx - rx * 0.7} ${cy - ry * 0.45} L${cx - rx * 0.45} ${cy - ry * 0.7} M${cx - rx * 0.72} ${cy - ry * 0.28} L${cx - rx * 0.3} ${cy - ry * 0.75}" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".55"/></g>
      ${[0, 72, 144, 216, 288].map((a, i) => { const t = (a * Math.PI) / 180; return `<circle cx="${(cx + Math.cos(t) * (rx + 22)).toFixed(0)}" cy="${(cy + Math.sin(t) * (ry + 22)).toFixed(0)}" r="9" fill="${["#ffd447", "#fff", "#a66cff", "#fff", "#7ec8ff"][i]}"/>`; }).join("")}`;
  }
  // diagram for the explain page: a baby tooth in the gum, the big tooth growing underneath
  const GUM = `<rect x="-200" y="-200" width="400" height="400" fill="#e8f6ff"/>
    <g transform="translate(-84 -12)">${tooth(1.7)}</g><g transform="translate(84 -12)">${tooth(1.7)}</g>
    <g><animateTransform attributeName="transform" type="rotate" values="-7 0 22;7 0 22;-7 0 22" dur="1s" repeatCount="indefinite"/><g transform="translate(0 -18)">${tooth(1.7)}</g></g>
    <path d="M-200 14 Q-130 0 -84 18 Q-42 34 0 18 Q42 34 84 18 Q130 0 200 14 V200 H-200 Z" fill="#ff9fb8"/>
    <path d="M-200 14 Q-130 0 -84 18 Q-42 34 0 18 Q42 34 84 18 Q130 0 200 14" stroke="#ffc2d1" stroke-width="8" fill="none"/>
    <g opacity=".85"><animateTransform attributeName="transform" type="translate" values="0 10;0 -6;0 10" dur="2.4s" repeatCount="indefinite"/><g transform="translate(0 104)">${tooth(2.3)}</g></g>
    <g fill="#2fb37a"><path d="M-62 92 l14 -22 l14 22 Z M62 92 l-14 -22 l-14 22 Z"><animate attributeName="opacity" values=".2;1;.2" dur="1.2s" repeatCount="indefinite"/></path></g>`;

  // ---------- scenes ----------
  const SCENES = {
    cover() {
      return scene(
        `${outdoor("tc")}${cloud(240, 150, 0.8)}${cloud(1080, 120, 0.6, 50)}
        ${castle(800, 640, 0.85)}${grass(650)}${bush(140, 700)}${bush(1480, 700, 1.1)}
        ${flower(330, 770, "#ff7eb6")}${flower(1260, 780, "#b56cff")}${flower(430, 810, "#ffd447", 0.8)}${flower(1150, 820, "#7ec8ff", 0.8)}
        ${who("isa", 0.85, { x: 300, y: 850, r: "wave", rAlt: { pose: "wave2", dur: 0.9 }, mouth: "open" })}
        ${who("ema", 0.85, { x: 1300, y: 850, flip: true, r: "wave", rAlt: { pose: "wave2", dur: 0.9, begin: 0.3 }, blink: 2 })}
        ${who("uku", 1.15, { x: 560, y: 860, l: "up", r: "up", mouth: "open", anim: hop(12, 1) })}
        ${who("frida", 1.25, { x: 820, y: 870, l: "stand", r: "up", rItem: `<g transform="translate(0 -26)">${glow(0, 0, 70, 2)}${tooth(1.3)}</g>`, mouth: "gap", anim: bob(6, 2) })}
        ${dust([[1010, 470], [1060, 520], [1120, 540], [1180, 520]])}
        ${fairy({ x: 1080, y: 560, s: 0.5, flip: true, r: "out", rItem: WAND, l: "stand", anim: bob(16, 2.4) })}
        ${sparkle(700, 400, 1)}${sparkle(940, 380, 0.8, 0.6)}`,
        sky("tc", "#ffc6e3", "#fff3c4"),
      );
    },

    apple() {
      const top = `${bowl(400, 650, "#7ec8ff")}${bowl(1000, 650, "#ffd447")}${bowl(1220, 650, "#a66cff")}
        <g transform="translate(800 640)"><ellipse rx="80" ry="16" fill="#c58b5a"/><g transform="translate(-30 -26)">${apple(1, false)}</g><g transform="translate(30 -24)">${apple(0.9, false)}</g><g transform="translate(0 -46)">${apple(0.95, false)}</g></g>`;
      return scene(
        `${kitchen("day")}
        ${who("isa", 0.9, { x: 360, y: 720, sit: true, r: "hold", rItem: cup("#7ec8ff"), l: "stand", blink: 1 })}
        ${who("frida", 1.05, { x: 620, y: 730, sit: true, l: "cheek", over: HAND(-42, -212), r: "hold", rItem: `<g transform="translate(0 -6)">${apple(1.2)}</g>`, mouth: "open" })}
        ${who("uku", 1.15, { x: 1000, y: 730, sit: true, flip: true, r: "mouth", rItem: spoon, rAlt: { pose: "hold", dur: 1.6 } })}
        ${who("ema", 0.9, { x: 1230, y: 720, sit: true, flip: true, r: "hold", rItem: cup("#ff8fbf"), l: "stand", blink: 2 })}
        ${table(240, 1360, 640, "#7ec8ff", top)}
        ${question(700, 390, 0, "!", "#ff5c8a")}${question(560, 360, 0.5)}`,
      );
    },

    show() {
      return scene(
        `${kitchen("day")}${who("isa", 0.85, { x: 150, y: 720, sit: true, r: "hold", rItem: cup("#7ec8ff"), l: "stand", mouth: "open" })}${table(-40, 330, 640, "#7ec8ff", bowl(120, 650, "#7ec8ff"))}
        ${who("uku", 1.3, { x: 430, y: 860, l: "up", r: "out", mouth: "open", anim: hop(10, 0.8) })}
        ${who("frida", 1.3, { x: 700, y: 860, flip: true, l: "stand", r: "cheek", over: CHEEK, mouth: "wobble" })}
        ${zoom(1150, 330, 170, closeFace("frida", 4.6, { mouth: "wobble" }) + wobbleMarks(4.6), [700, 575])}`,
      );
    },

    explain() {
      return scene(
        `${kitchen("day")}
        ${who("isa", 1, { x: 330, y: 860, r: "out", l: "stand", mouth: "open", blink: 1 })}
        ${who("frida", 1.1, { x: 620, y: 860, l: "stand", r: "cheek", over: CHEEK, mouth: "wobble" })}
        ${who("uku", 1.15, { x: 1040, y: 860, flip: true, l: "hand", r: "stand", mouth: "open" })}
        ${who("ema", 1, { x: 1200, y: 860, flip: true, r: "lowhand", l: "out", blink: 2 })}
        ${zoom(830, 230, 150, GUM, [700, 600], "#e8f6ff")}`,
      );
    },

    walk() {
      const tongue = `<ellipse cx="3.5" cy="-214" rx="4.5" ry="3" fill="#ff7a9a"><animate attributeName="cy" values="-212;-216.5;-212" dur=".7s" repeatCount="indefinite"/></ellipse>`;
      return scene(
        `${outdoor("tw")}${sun(1460, 110, 46)}${cloud(300, 130, 0.7)}${cloud(900, 90, 0.5, 46)}
        ${kindergarten(1290, 660, 0.95)}${grass(660)}${tree(110, 690, 0.75)}
        <path d="M-20 780 Q700 700 1300 676 L1360 676 Q900 760 900 900 H-20 Z" fill="#f2ddb3"/>
        ${bush(1560, 700, 0.8)}${flower(980, 760, "#ff7eb6")}${flower(1080, 790, "#ffd447", 0.8)}
        ${who("ema", 0.95, { x: 250, y: 860, r: "lowhand", l: "hold", lItem: K.BAG, blink: 1 })}
        ${who("uku", 1.1, { x: 400, y: 860, l: "hand", r: "out", mouth: "open", anim: hop(6, 0.6) })}
        ${who("frida", 1.1, { x: 720, y: 850, l: "stand", r: "cheek", mouth: "wobble", over: tongue + CHEEK, anim: hop(10, 0.9) })}
        ${zoom(1000, 290, 140, closeFace("frida", 4.2, { mouth: "wobble", over: tongue }) + wobbleMarks(4.2), [740, 600])}`,
        sky("tw", "#8fd0ff", "#e6f6ff"),
      );
    },

    friends() {
      return scene(
        `${playroom()}
        ${princess("mia", { x: 300, y: 860, s: 1.02, l: "stand", r: "cheek", over: CHEEK, mouth: "gap", anim: bob(4, 1.2) })}
        ${princess("lenna", { x: 540, y: 860, s: 1, l: "stand", r: "mouth", over: MOUTH, blink: 1 })}
        ${who("frida", 1.05, { x: 790, y: 860, l: "out", r: "cheek", over: CHEEK, mouth: "wobble" })}
        ${princess("eliise", { x: 1050, y: 860, s: 1, flip: true, l: "stand", r: "mouth", over: MOUTH, blink: 2 })}
        ${princess("kertu", { x: 1300, y: 860, s: 1, flip: true, l: "stand", r: "mouth", over: MOUTH, mouth: "open" })}
        ${question(560, 500, 0.3)}${question(1060, 500, 0.8)}${question(1320, 500, 0)}
        ${zoom(300, 270, 115, closeFace("mia", 3.8, { mouth: "gap" }), [300, 640])}`,
      );
    },

    carrot() {
      const sticks = `<g transform="translate(-30 -8)">${carrot(0.7, 10)}</g><g transform="translate(-20 0)">${carrot(0.7, -6)}</g>`;
      const top = `${plate(300, 652, sticks)}${plate(540, 652, sticks)}${plate(1020, 652, sticks)}${plate(1260, 652, sticks)}${plate(780, 652, `<g transform="translate(-26 -4)">${carrot(0.7, 4)}</g>`)}
        <g transform="translate(1440 660)"><path d="M-30 0 L-24 -60 H24 L30 0 Z" fill="#bfe7ff" opacity=".8"/><rect x="-24" y="-40" width="48" height="36" fill="#ffd27a" opacity=".8"/></g>`;
      return scene(
        `${playroom("#e8f4ff")}
        ${princess("mia", { x: 300, y: 730, s: 0.95, sit: true, r: "mouth", rItem: carrot(0.7, -90), rAlt: { pose: "hold", dur: 1.8 } })}
        ${princess("kertu", { x: 540, y: 730, s: 0.95, sit: true, r: "hold", rItem: carrot(0.7, -60), mouth: "open", blink: 1 })}
        ${who("frida", 1, { x: 780, y: 730, sit: true, l: "stand", r: "cheek", over: `<g transform="translate(13 -214)">${carrot(0.9, 6)}</g>${CHEEK}`, eyes: "closed" })}
        ${princess("lenna", { x: 1020, y: 730, s: 0.95, sit: true, flip: true, r: "mouth", rItem: carrot(0.7, -90), rAlt: { pose: "hold", dur: 2, begin: 0.6 }, blink: 2 })}
        ${princess("eliise", { x: 1260, y: 730, s: 0.95, sit: true, flip: true, r: "hold", rItem: spoon, mouth: "open" })}
        ${table(200, 1520, 640, "#ffd447", top)}`,
      );
    },

    out() {
      const ln = `stroke="#e8a98c" stroke-width="4"`;
      const palm = `<g transform="translate(0 30)">${[-78, -30, 18, 66].map((fx, i) => `<rect x="${fx - 21}" y="${-120 + Math.abs(i - 1.3) * 18}" width="42" height="130" rx="21" fill="${SKIN}" ${ln}/>`).join("")}
        <rect x="-130" y="-20" width="44" height="110" rx="22" fill="${SKIN}" ${ln} transform="rotate(-50 -108 70)"/>
        <path d="M-100 -20 Q-104 120 0 130 Q100 120 96 -20 Z" fill="${SKIN}" ${ln}/><path d="M-60 60 Q0 84 50 50" stroke="#f0b9a0" stroke-width="5" fill="none" stroke-linecap="round"/>
        <g transform="translate(0 -10)">${glow(0, 0, 90, 1.8)}${tooth(2.6)}</g></g>${sparkle(-90, -90, 1)}${sparkle(90, -100, 0.8, 0.7)}`;
      return scene(
        `${kitchen("evening")}
        ${who("isa", 0.9, { x: 1130, y: 720, sit: true, r: "hold", l: "stand", mouth: "open" })}
        ${who("uku", 1.15, { x: 1380, y: 730, sit: true, flip: true, l: "up", r: "up", mouth: "open", anim: hop(8, 0.8) })}
        ${table(1000, 1620, 640, "#ff8fbf", `${plate(1180, 652, SANDWICH)}${plate(1400, 652, `<g transform="translate(0 -8)">${apple(0.7, false)}</g>`)}`)}
        ${who("frida", 1.2, { x: 780, y: 860, l: "out", lItem: `<g transform="translate(4 -16)">${glow(0, 0, 50, 1.8)}${tooth(0.7)}</g>`, r: "hold", rItem: SANDWICH, mouth: "gap" })}
        ${zoom(380, 300, 150, palm, [668, 640], "#fff6e0")}`,
      );
    },

    mirror() {
      const fridaY = 1190, s = 3.3;
      const inner = `${who("frida", s, { x: 800, y: fridaY, l: "stand", r: "stand", mouth: "gap" })}
        ${note(870, 470, 0)}${note(900, 480, 0.8, "#ff5c8a")}${note(860, 490, 1.6, "#2f9bff")}`;
      return scene(
        `${bathroom()}
        <rect x="120" y="520" width="260" height="18" rx="8" fill="#fff"/><g transform="translate(250 520)"><rect x="-26" y="-74" width="52" height="74" rx="10" fill="#ffd447"/><g transform="translate(-10 -60) rotate(-80)">${brush("#ff7eb6")}</g><g transform="translate(8 -64) rotate(-100)">${brush("#7ec8ff")}</g></g>
        ${bigMirror(800, 420, 330, 400, inner)}
        ${sparkle(560, 200, 1)}${sparkle(1060, 260, 0.8, 0.5)}`,
      );
    },

    stove() {
      const story = `<rect x="-200" y="-200" width="400" height="400" fill="#fff3d9"/>
        ${mouse({ x: -40, y: 64, s: 1.25, item: `<g transform="translate(-2 12)">${tooth(0.6)}</g>` })}
        <path d="M48 -6 H82 M70 -20 L86 -6 L70 8" stroke="#a1887f" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <g transform="translate(110 4)">${glow(0, 0, 50, 1.6)}${tooth(1.2, { iron: true })}</g>${sparkle(120, -40, 0.6)}`;
      return scene(
        `${livingRoom()}${rug(860, 820, 520, "#ff8fa8")}
        ${mouse({ x: 592, y: 706, s: 1.05, flip: true, peek: true })}
        ${stove(400, 712, 1)}
        ${armchair(860, 800)}
        ${who("isa", 0.95, { x: 850, y: 760, sit: true, r: "out", l: "stand", mouth: "open" })}
        ${who("frida", 1.05, { x: 1110, y: 860, flip: true, l: "stand", r: "hold", rItem: `<g transform="translate(0 -12)">${tooth(0.6)}</g>` })}
        ${who("uku", 1.2, { x: 1300, y: 860, flip: true, l: "stand", r: "hold" })}
        ${who("ema", 0.95, { x: 1460, y: 860, flip: true, l: "lowhand", r: "stand", blink: 1 })}
        ${zoom(960, 220, 135, story, [880, 470], "#fff3d9")}`,
      );
    },

    rhyme() {
      return scene(
        `${livingRoom()}${rug(860, 820, 560, "#ff8fa8")}
        ${stove(300, 712, 1)}
        ${mouse({ x: 540, y: 760, s: 1, flip: true, anim: hop(10, 0.9) })}
        ${who("isa", 1, { x: 760, y: 860, flip: true, l: "out", r: "stand", mouth: "open" })}
        ${who("frida", 1.1, { x: 980, y: 860, flip: true, l: "stand", r: "hold", rItem: `<g transform="translate(0 30)">${toothBox(1.3, { open: true, inside: tooth(0.6) })}</g>`, mouth: "gap" })}
        ${who("uku", 1.2, { x: 1190, y: 860, flip: true, l: "up", r: "up", mouth: "open", anim: hop(14, 0.8) })}
        ${who("ema", 1, { x: 1400, y: 860, flip: true, l: "out", r: "stand", mouth: "open", blink: 2 })}
        ${sparkle(560, 560, 0.8)}${sparkle(920, 330, 0.9, 0.5)}${sparkle(1240, 300, 0.8, 1)}`,
      );
    },

    brush() {
      const bubbles = Array.from({ length: 9 }, (_, i) => `<circle cx="${600 + (i % 5) * 90}" cy="520" r="${6 + (i % 3) * 4}" fill="#fff" stroke="#9fd8f3" stroke-width="2">
        <animate attributeName="cy" values="520;300" dur="2.6s" begin="${i * 0.3}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="2.6s" begin="${i * 0.3}s" repeatCount="indefinite"/></circle>`).join("");
      return scene(
        `${bathroom()}
        ${who("ema", 1, { x: 1260, y: 860, flip: true, l: "stand", r: "hold", rItem: `<rect x="-30" y="-10" width="60" height="70" rx="10" fill="#ff9fc8"/>`, blink: 1 })}
        ${who("frida", 1.1, { x: 660, y: 700, pj: true, crown: false, r: "mouth", rItem: brush("#ff7eb6"), rAlt: { pose: "brush", dur: 0.5 }, mouth: "gap" })}
        ${who("uku", 1.3, { x: 920, y: 690, pj: true, crown: false, flip: true, r: "mouth", rItem: brush("#7ec8ff"), rAlt: { pose: "brush", dur: 0.4, begin: 0.2 }, mouth: "grin", blink: 1 })}
        ${sink(790, 600, 620)}${bubbles}`,
      );
    },

    pillow() {
      const b = bed(380, 760, "#c9a7ff");
      const lampGlow = `<g><animate attributeName="opacity" values="1;1;.15" keyTimes="0;.5;1" dur="5s" fill="freeze"/>${glow(1060, 520, 220, 3)}</g>`;
      return scene(
        `${room("#4b4385", "#8a6f8f")}${windowFrame(1200, 140, 260, 240, nightView(260, 240))}${curtains(1200, 140, 260, 240, "#c06aa0")}
        ${b.back}<g transform="translate(500 572)">${glow(0, -20, 60, 1.6)}${toothBox(1)}</g><ellipse cx="460" cy="595" rx="85" ry="38" fill="#fff" stroke="#f0d9e6" stroke-width="3"/>${sparkle(540, 520, 0.7)}
        ${who("frida", 1.1, { x: 610, y: 650, pj: true, crown: false, sit: true, l: "out", r: "stand", mouth: "gap" })}${b.front}
        ${teddy(860, 600, 0.75)}
        ${nightstand(1060, 760, false)}${lampGlow}
        <g transform="translate(1060 630)"><rect x="-6" y="-90" width="12" height="90" fill="#8d6e63"/><ellipse cx="0" cy="-4" rx="34" ry="9" fill="#8d6e63"/><path d="M-48 -90 L-30 -152 H30 L48 -90 Z" fill="#ffcc80" stroke="#f0a94e" stroke-width="4" stroke-linejoin="round"/></g>
        ${who("ema", 1, { x: 1240, y: 860, flip: true, r: "out", l: "stand", blink: 1 })}`,
      );
    },

    fairy() {
      const b = bed(420, 760, "#c9a7ff");
      const beam = `<path d="M1190 160 L1460 160 L760 760 L380 760 Z" fill="#fff6c9" opacity=".08"/>`;
      return scene(
        `${room("#3f3878", "#6f5c80")}${windowFrame(1180, 140, 280, 260, nightView(280, 260))}${curtains(1180, 140, 280, 260, "#a8558c")}${beam}
        ${b.back}
        ${princess("frida", { x: 430, y: 820, s: 1.05, headOnly: true, eyes: "closed", crown: false, anim: bob(3, 3) })}
        <g transform="translate(512 566)">${glow(0, 0, 60, 1.4)}${coin(0.9)}</g>
        ${b.front}${nightstand(1130, 760)}
        ${dust([[1240, 300], [1150, 290], [1060, 300], [970, 330], [890, 370], [820, 410]], 0.7)}
        ${fairy({ x: 700, y: 560, s: 0.55, flip: true, rot: -8, r: "out", rItem: WAND, l: "out", lItem: `<g transform="translate(0 -18)">${tooth(0.9)}</g>`, mouth: "open", anim: bob(14, 1.8) })}
        <text x="300" y="430" font-family="Baloo 2, sans-serif" font-size="44" font-weight="800" fill="#fff" opacity=".8">z<animate attributeName="opacity" values="0;.8;0" dur="3s" repeatCount="indefinite"/></text>`,
      );
    },

    coin() {
      const b = bed(380, 760, "#c9a7ff");
      const big = `<rect x="-200" y="-200" width="400" height="400" fill="#fff6e0"/>${glow(0, 0, 150, 2)}
        <g transform="translate(-30 80)">${toothBox(3.2, { open: true, inside: `<g transform="translate(0 -4)">${coin(1)}</g>` })}</g>
        <g transform="translate(90 -30) scale(2)">${NOTE}</g>${sparkle(-90, -60, 1.1)}${sparkle(40, -110, 0.8, 0.6)}`;
      return scene(
        `${room("#ffe7f1")}${windowFrame(1180, 140, 300, 260, dawnView(300, 260))}${curtains(1180, 140, 300, 260, "#ff9fc8")}
        ${b.back}
        ${who("frida", 1.1, { x: 560, y: 650, pj: true, crown: false, sit: true, l: "up", lItem: `<g transform="translate(0 -6) scale(1.2)">${NOTE}</g>`, r: "out", rItem: `<g transform="translate(6 24)">${toothBox(1, { open: true, inside: `<g transform="translate(0 -4)">${coin(0.7)}</g>` })}</g>`, mouth: "gap", anim: hop(8, 1.2) })}${b.front}
        ${teddy(880, 600, 0.75)}${nightstand(1060, 760)}
        ${zoom(1170, 380, 150, big, [720, 560], "#fff6e0")}`,
      );
    },

    newtooth() {
      const fs = 3.2, us = 0.78 * 3.1;
      const inner = `${who("uku", 3.1, { x: 1060, y: 450 + 238 * us, l: "stand", r: "stand", mouth: "open", blink: 1 })}
        ${who("frida", fs, { x: 720, y: 470 + 216 * fs, l: "stand", r: "stand", mouth: "newtooth" })}
        ${sparkle(770, 430, 0.6)}`;
      return scene(
        `${bathroom()}
        <rect x="120" y="520" width="260" height="18" rx="8" fill="#fff"/><g transform="translate(250 520)"><rect x="-26" y="-74" width="52" height="74" rx="10" fill="#ffd447"/><g transform="translate(-10 -60) rotate(-80)">${brush("#ff7eb6")}</g><g transform="translate(8 -64) rotate(-100)">${brush("#7ec8ff")}</g></g>
        ${bigMirror(860, 420, 400, 400, inner)}`,
      );
    },

    end() {
      return scene(
        `${outdoor("ten")}${starField(50, 560)}<circle cx="300" cy="230" r="80" fill="#fff6c9"/><circle cx="340" cy="205" r="80" fill="url(#ten)"/>
        <g opacity=".9">${castle(1150, 700, 0.7, "#3b3570", "#2a2560")}</g>
        <path d="M0 700 Q400 660 800 700 T1600 690 L1600 900 L0 900 Z" fill="#2a2560"/>
        ${dust([[420, 330], [500, 380], [580, 410], [660, 420], [740, 410]], 0.7)}
        ${fairy({ x: 860, y: 520, s: 0.55, flip: true, rot: -6, r: "wave", rAlt: { pose: "wave2", dur: 0.9 }, l: "out", lItem: WAND, mouth: "open", anim: bob(16, 2.4) })}
        <g transform="translate(560 560)">${glow(0, 0, 70, 2)}${tooth(1.6, { face: true })}</g>
        ${sparkle(1050, 220, 1)}${sparkle(800, 160, 1.3, 1.1)}`,
        sky("ten", "#1d1b4b", "#5b4b9a"),
      );
    },
  };

  globalThis.SCENES = SCENES;
})();
