// Prints every line the game can speak in Estonian as JSON: [{ id, text }].
// Used to record the voice clips in public/voice/et (see README, "Voice").
globalThis.location = { search: '?lang=et' };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = {};
const { STRINGS, t } = await import('../src/i18n.js');
const { lineId } = await import('../src/hash.js');

const E = STRINGS.et;
const out = new Set();
const add = (s) => s && out.add(s);

// every spoken sentence: day / hub / pet / mini-game lines (not names, item words or templates with {slots})
const SPOKEN = /^(d\d+|hub|pet|tutorial|mg)\./;
const EXTRA = ['wardrobe.pick', 'wardrobe.locked', 'voice.hello', 'ui.newDress', 'ui.newCrown'];
const plain = Object.keys(E).filter(
  (k) => (EXTRA.includes(k) || SPOKEN.test(k)) && !/\.name$|\.i\./.test(k) && typeof E[k] === 'string' && !E[k].includes('{')
);
plain.forEach((k) => add(E[k]));
E.nums.forEach(add);
E.stirs.forEach(add);
E.splashes.forEach(add);
E.poses.forEach(add);
['yellow', 'white', 'purple'].forEach((c) => add(t('d1.other', { color: t('color.' + c) })));
['egg', 'flour', 'strawberry'].forEach((i) => add(t('d3.found', { x: t('d3.i.' + i) })));
const guests = [['bunny', 'carrot'], ['elephant', 'cookie'], ['panda', 'cupcake']];
for (const [a, treat] of guests) {
  const name = t('animal.' + a);
  add(t('d4.yes', { name }));
  add(t('d4.yum', { name }));
  add(t('d4.no', { name, want: t('treat.' + treat) }));
}

const swimmers = [['bunny', 'watermelon'], ['elephant', 'icecream'], ['panda', 'juice']];
for (const [a, drink] of swimmers) add(t('d10.no', { name: t('animal.' + a), want: t('drink.' + drink) }));

const lines = [...out].map((text) => ({ id: lineId(text), text }));
const ids = new Set(lines.map((l) => l.id));
if (ids.size !== lines.length) throw new Error('hash collision between voice lines');
const tooLong = lines.filter((l) => l.text.length > 300);
if (tooLong.length) throw new Error('line over 300 characters: ' + tooLong[0].text);
if (process.argv.includes('--check')) {
  // is every line recorded in both voices, and every clip used?
  const fs = await import('node:fs');
  const dir = new URL('../public/voice/et/', import.meta.url);
  const manifest = JSON.parse(fs.readFileSync(new URL('manifest.json', dir), 'utf8'));
  let bad = 0;
  for (const voice of ['evelin', 'joonas']) {
    const files = new Set(fs.readdirSync(new URL(voice, dir)).map((f) => f.replace('.mp3', '')));
    for (const l of lines) if (!files.has(l.id) || !(manifest[voice]?.[l.id] > 0.3)) bad++, console.log(`${voice}: no clip of "${l.text}"`);
    for (const f of files) if (!ids.has(f)) bad++, console.log(`${voice}: no line uses ${f}.mp3`);
  }
  console.log(bad ? `${bad} problem(s)` : `${lines.length} lines, each with a clip of Evelin and of Joonas`);
  process.exit(bad ? 1 : 0);
}
console.log(JSON.stringify(lines, null, 1));
