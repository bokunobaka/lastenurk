// The band: who plays what. No DOM and no sound here, so the checks can read it too.
// A "token" is one thing that can sound. In the levels every dinosaur has one note (b t r s p) and Anki his big drum (a);
// big Stella has a plate per note (0-6, 0 = the low sol); big Anki has two more drums (k, c).
// In free play Bruuno, Tipi, Rex and Pteri have three notes each: feet low, tummy middle, head high (b1 b2 b3).

export const MIDI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const note = (name) => MIDI[name[0]] + 12 * (Number(name[1]) + 1); // "C4" -> 60

export const WHO = {
  bruuno: { colour: '#ffd36b', dark: '#e0ac2c' },
  tipi: { colour: '#7cc4f0', dark: '#4f9fd1' },
  rex: { colour: '#8edb7c', dark: '#5fb552' },
  stella: { colour: '#c3a6f7', dark: '#8a6cc9' },
  pteri: { colour: '#ff9fc8', dark: '#e070a2' },
  anki: { colour: '#ffb15c', dark: '#e08f3c' },
};

// token -> { who, inst, midi }
export const TOKENS = {
  b: { who: 'bruuno', inst: 'tuba', midi: note('C3') },
  t: { who: 'tipi', inst: 'horn', midi: note('G3') },
  r: { who: 'rex', inst: 'voice', midi: note('E4') },
  s: { who: 'stella', inst: 'marimba', midi: note('C5') },
  p: { who: 'pteri', inst: 'flute', midi: note('G5') },
  a: { who: 'anki', inst: 'boom' },
  k: { who: 'anki', inst: 'bongo', colour: '#ff8080', dark: '#d95858' },
  c: { who: 'anki', inst: 'shaker', colour: '#ffe27a', dark: '#e0ac2c' },
};
const zones = (tok, names) => names.forEach((n, i) => (TOKENS[`${tok}${i + 1}`] = { ...TOKENS[tok], midi: note(n), zone: i }));
zones('b', ['A2', 'C3', 'E3']);
zones('t', ['E3', 'G3', 'A3']);
zones('r', ['D4', 'E4', 'G4']);
zones('p', ['E5', 'G5', 'A5']);

// the plates on Stella's back, in the colours of the rainbow
export const PLATES = {
  0: ['G4', '#8f9bff', '#6572d6'],
  1: ['C5', '#ff7a7a', '#d95858'],
  2: ['D5', '#ffa94d', '#d9822a'],
  3: ['E5', '#ffdf5e', '#d9ac20'],
  4: ['F5', '#7ccf6a', '#4f9e45'],
  5: ['G5', '#58c9c9', '#2f9a9a'],
  6: ['A5', '#7fb2ff', '#4c82d6'],
  8: ['C6', '#ff9fc8', '#e070a2'],
};
for (const [id, [n, colour, dark]] of Object.entries(PLATES)) TOKENS[id] = { who: 'stella', inst: 'marimba', midi: note(n), colour, dark, plate: true };

export const colourOf = (tok) => TOKENS[tok].colour || WHO[TOKENS[tok].who].colour;
export const darkOf = (tok) => TOKENS[tok].dark || WHO[TOKENS[tok].who].dark;

// free play: every note is from the scale C D E G A, so nothing can sound wrong together
export const FREE_PLATES = ['1', '2', '3', '5', '6', '8'];
export const FREE_TOKENS = [...['b', 't', 'r', 'p'].flatMap((x) => [1, 2, 3].map((z) => x + z)), ...FREE_PLATES, 'a', 'k', 'c'];
export const PENTATONIC = [0, 2, 4, 7, 9];

// the instrument sets of free play: which sound each instrument of the band turns into
const all = (inst, drums) => ({ tuba: inst, horn: inst, voice: inst, marimba: inst, flute: inst, ...drums });
export const SETS = {
  band: { icon: '🎺', map: {} },
  bells: { icon: '🔔', map: all('bell', { boom: 'softboom', bongo: 'woodblock', shaker: 'ting' }) },
  choir: { icon: '🎤', map: { ...all('voice'), tuba: 'hum', horn: 'hum', marimba: 'aah', flute: 'aah', boom: 'dum', bongo: 'clap', shaker: 'shaker' } },
  bubbles: { icon: '🫧', map: all('bubble', { boom: 'bloop1', bongo: 'bloop2', shaker: 'bloop3' }) },
};
export const instOf = (tok, set = 'band') => SETS[set].map[TOKENS[tok].inst] || TOKENS[tok].inst;
