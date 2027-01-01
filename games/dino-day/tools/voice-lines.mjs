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
const EXTRA = ['wardrobe.pick', 'wardrobe.locked', 'voice.hello', 'ui.newSkin', 'ui.newHat'];
for (const k of Object.keys(E)) {
  const v = E[k];
  if (!(EXTRA.includes(k) || SPOKEN.test(k))) continue;
  if (/\.name$|\.i\./.test(k)) continue;
  if (typeof v === 'string' && !v.includes('{')) add(v);
  if (Array.isArray(v)) v.forEach(add);
}
['nums', 'stirs', 'splashes', 'poses'].forEach((k) => (E[k] || []).forEach(add));

// templated lines, filled in with every combination the game can produce
for (const x of ['fern', 'berry', 'mushroom']) add(t('d3.found', { x: t('d3.i.' + x) }));
const picnic = [['tri', 'fern'], ['steg', 'berry'], ['raptor', 'fish']];
for (const [a, treat] of picnic) {
  const name = t('animal.' + a);
  add(t('d4.yes', { name }));
  add(t('d4.yum', { name }));
  add(t('d4.no', { name, want: t('treat.' + treat) }));
}
const swimmers = [['tri', 'coconut'], ['pachy', 'watermelon'], ['anky', 'juice']];
for (const [a, drink] of swimmers) {
  add(t('d4.yum', { name: t('animal.' + a) }));
  add(t('d10.no', { name: t('animal.' + a), want: t('drink.' + drink) }));
}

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
