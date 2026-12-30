// Half-finished pictures to go on with, only for those who want one, and the stamps.
// A start is drawn in a 400 × 400 box around (0, 0); `eyes` are [x, y, r] in the same units, so that the living picture uses the eyes that are there.
import { PICS } from '../../kobras-klots/src/pics.js';

const line = (d, w = 9, fill = 'none') => `<path d="${d}" fill="${fill}" stroke="#2f2a3d" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#2f2a3d" stroke-width="7"/><circle cx="${x + r * 0.15}" cy="${y}" r="${r * 0.5}" fill="#2f2a3d"/>`;
const smile = (x, y, w) => line(`M${x - w} ${y} Q${x} ${y + w} ${x + w} ${y}`, 8);

export const STARTS = [
  // what hatches out of it?
  { id: 'egg', name: ['Muna: kes sealt koorub?', 'An egg: who is hatching?'], eyes: [],
    art: line('M-118 40 C-128 150 -60 180 0 180 C60 180 128 150 118 40 L82 78 L46 34 L8 80 L-32 34 L-74 78Z', 9, '#fff6df') + line('M-70 128 h.1 M-20 148 h.1 M40 122 h.1 M76 140 h.1', 22) + line('M-96 -108 L-54 -70 L-20 -112 L20 -68 L58 -110 L94 -74 C80 -150 40 -190 0 -190 C-44 -190 -82 -160 -96 -108Z', 9, '#fff6df') },
  // a fish without its pattern
  { id: 'fish', name: ['Kala ilma mustrita', 'A fish without its pattern'], eyes: [[-104, -22, 21]],
    art: line('M-178 6 C-130 -88 -20 -112 78 -34 Q118 -84 170 -92 Q148 0 172 96 Q118 84 78 44 C-20 118 -130 98 -178 6Z', 9, '#fff') + line('M-62 -74 Q-30 0 -62 88') + line('M-10 -90 Q30 -142 76 -122 Q64 -80 56 -50') + eye(-104, -22, 21) + line('M-168 26 Q-146 40 -126 32', 8) },
  // a monster without a face
  { id: 'monster', name: ['Koll ilma näota', 'A monster without a face'], eyes: [],
    art: line('M-108 176 C-150 40 -140 -90 -84 -112 L-104 -178 L-46 -128 Q0 -140 46 -128 L104 -178 L84 -112 C140 -90 150 40 108 176 Q84 148 54 176 Q28 148 0 176 Q-28 148 -54 176 Q-84 148 -108 176Z', 9, '#fff') + line('M-134 24 Q-186 10 -184 -48') + line('M134 24 Q186 10 184 -48') },
  { id: 'butterfly', name: ['Liblikas ilma värvideta', 'A butterfly without colours'], eyes: [[-13, -84, 9], [13, -84, 9]],
    art: line('M-14 -40 C-60 -160 -190 -160 -180 -56 C-176 10 -90 20 -14 6 C-110 20 -150 60 -124 120 C-96 170 -30 120 -10 40', 9, '#fff') + line('M14 -40 C60 -160 190 -160 180 -56 C176 10 90 20 14 6 C110 20 150 60 124 120 C96 170 30 120 10 40', 9, '#fff') + line('M0 -54 C24 -54 22 120 0 132 C-22 120 -24 -54 0 -54Z', 9, '#fff') + `<circle cy="-82" r="32" fill="#fff" stroke="#2f2a3d" stroke-width="9"/>` + line('M-14 -112 Q-24 -150 -50 -154 M14 -112 Q24 -150 50 -154', 7) + `<circle cx="-13" cy="-84" r="6" fill="#2f2a3d"/><circle cx="13" cy="-84" r="6" fill="#2f2a3d"/>` + line('M-8 -68 Q0 -61 8 -68', 5) },
  { id: 'snail', name: ['Tigu ilma mustrita', 'A snail without a pattern'], eyes: [[-128, -72, 16], [-84, -80, 16]],
    art: line('M-150 40 C-160 -10 -90 -30 -72 40 Q-60 96 0 100 H168 Q170 142 130 144 H-70 C-130 140 -146 90 -150 40Z', 9, '#fff') + line('M-122 8 L-128 -56 M-96 6 L-84 -64', 8) + `<circle cx="42" cy="2" r="104" fill="#fff" stroke="#2f2a3d" stroke-width="9"/>` + eye(-128, -72, 16) + eye(-84, -80, 16) + smile(-124, 48, 14) },
  { id: 'dino', name: ['Dinosaurus ilma seljaplaatideta', 'A dinosaur without its plates'], eyes: [[-128, -62, 13]],
    art: line('M-182 -46 C-180 -96 -110 -104 -88 -62 C-70 -30 -40 -60 10 -56 C80 -50 96 10 186 58 C130 76 100 64 84 58 L88 148 H42 L36 88 H-28 L-34 148 H-80 L-84 58 C-104 20 -120 -8 -150 -10 C-176 -12 -184 -26 -182 -46Z', 9, '#fff') + eye(-128, -62, 13) + line('M-176 -30 Q-156 -18 -136 -26', 7) },
  { id: 'cone', name: ['Jäätis ilma pallideta', 'An ice cream without scoops'], eyes: [],
    art: line('M-84 26 H84 L0 190Z', 9, '#f6cf98') + line('M-52 32 L22 142 M0 32 L44 98 M52 32 L-22 142 M0 32 L-44 98', 6) + line('M-96 6 h192 v24 h-192Z', 9, '#f6cf98') },
  { id: 'castle', name: ['Loss ilma akendeta', 'A castle without windows'], eyes: [],
    art: line('M-170 170 V-20 H-90 V20 H90 V-20 H170 V170Z', 9, '#fff') + line('M-184 -20 L-130 -130 L-76 -20Z', 9, '#fff') + line('M76 -20 L130 -130 L184 -20Z', 9, '#fff') + line('M-60 20 V-60 H60 V20', 9, '#fff') + line('M-78 -60 L0 -186 L78 -60Z', 9, '#fff') + line('M-34 170 V120 Q0 74 34 120 V170Z', 9, '#fff') },
];

// [face: it has its own eyes, legs: its own feet (or wheels)]
export const STAMPS = {
  rex: [1, 1, 'Rex', 'Rex'], frida: [1, 1, 'Frida', 'Frida'], tipi: [1, 1, 'Tipi', 'Tipi'], kass: [1, 0, 'kass', 'cat'], kala: [1, 0, 'kala', 'fish'], lill: [1, 0, 'lill', 'flower'],
  päike: [1, 0, 'päike', 'sun'], täht: [1, 0, 'täht', 'star'], süda: [0, 0, 'süda', 'heart'], auto: [0, 1, 'auto', 'car'], loss: [0, 0, 'loss', 'castle'], puu: [0, 0, 'puu', 'tree'],
};
export const STAMP_IDS = Object.keys(STAMPS);
export const stampArt = (id) => PICS[id];
export const svgOf = (inner, box, px) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-box / 2} ${-box / 2} ${box} ${box}"${px ? ` width="${px}" height="${px}"` : ''}>${inner}</svg>`;
