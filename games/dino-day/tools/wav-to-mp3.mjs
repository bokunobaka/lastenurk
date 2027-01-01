// Turns recorded WAV clips of one storyteller (named <id>.wav, ids from tools/voice-lines.mjs) into the MP3s the game plays.
//   node tools/wav-to-mp3.mjs <folder-with-wavs> <evelin|joonas> [lang=et]
// Writes public/voice/<lang>/<voice>/<id>.mp3 (silence at the ends cut, every line equally loud), deletes clips of lines the
// game no longer has and rebuilds manifest.json: { <voice>: { <id>: seconds } }. Without a folder only the last two.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Mp3Encoder } from '@breezystack/lamejs';

const KBPS = 64;
const LOUD = 0.184; // how loud the speech is, silences left out: comes to about -18 LUFS, as in the books
const PEAK = 0.84; // -1.5 dBFS
const [dir, voice, lang = 'et'] = process.argv.slice(2);
if (dir && !/^[a-z]+$/.test(voice || '')) {
  console.error('usage: node tools/wav-to-mp3.mjs <folder-with-wavs> <evelin|joonas> [lang]');
  process.exit(1);
}
const root = path.join('public', 'voice', lang);
const ids = new Set(JSON.parse(execFileSync('node', ['tools/voice-lines.mjs'], { encoding: 'utf8' })).map((l) => l.id));

function readWav(wav) {
  // minimal RIFF reader: 16-bit PCM only (what the voice service returns)
  let pos = 12;
  let fmt = null;
  let data = null;
  while (pos + 8 <= wav.length) {
    const id = wav.toString('ascii', pos, pos + 4);
    const size = wav.readUInt32LE(pos + 4);
    if (id === 'fmt ') fmt = { ch: wav.readUInt16LE(pos + 10), rate: wav.readUInt32LE(pos + 12), bits: wav.readUInt16LE(pos + 22) };
    if (id === 'data') data = wav.subarray(pos + 8, pos + 8 + size);
    pos += 8 + size + (size % 2);
  }
  if (!fmt || !data || fmt.bits !== 16) throw new Error('unsupported WAV (need 16-bit PCM)');
  const pcm = new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length - (data.length % 2)));
  const mono = fmt.ch === 1 ? pcm : pcm.filter((_, i) => i % fmt.ch === 0);
  return { rate: fmt.rate, x: Float32Array.from(mono, (v) => v / 32768) };
}

function toMp3(wav) {
  const { rate, x } = readWav(wav);
  const win = Math.round(rate * 0.02);
  const power = [];
  for (let i = 0; i + win <= x.length; i += win) {
    let q = 0;
    for (let k = i; k < i + win; k++) q += x[k] * x[k];
    power.push(q / win);
  }
  const top = Math.max(...power);
  // silence and breaths off both ends: from the first loud moment back over a soft first sound, and the same at the end
  const loud = (i) => power[i] > top * 10 ** -2.5;
  const soft = (i) => power[i] > top * 1e-4;
  let first = power.findIndex((_, i) => loud(i) && (loud(i + 1) || i + 1 >= power.length));
  let last = power.findLastIndex((_, i) => loud(i));
  for (let k = 14; k > 0; k--) if (power[last + k] > top * 10 ** -3.4) last += k, (k = 0); // the faint last letter of "kleit" or "Rex"
  for (let k = 0; k < 6 && first > 0 && soft(first - 1); k++) first--;
  for (let k = 0; k < 10 && last < power.length - 1 && soft(last + 1); k++) last++;
  const a = Math.max(0, first * win - Math.round(rate * 0.05));
  const b = Math.min(x.length, (last + 1) * win + Math.round(rate * 0.12));
  const speech = power.filter((p) => p > top * 0.03);
  const gain = LOUD / Math.sqrt(speech.reduce((s, p) => s + p, 0) / speech.length);
  // a limiter that sees a peak 4 ms before it comes
  const look = Math.round(rate * 0.004);
  const out = new Int16Array(b - a);
  const fade = Math.round(rate * 0.012);
  const need = Float32Array.from({ length: b - a }, (_, i) => Math.min(1, PEAK / Math.max(1e-9, Math.abs(x[a + i] * gain))));
  const release = Math.exp(-1 / (rate * 0.05));
  let g = 1;
  for (let i = 0; i < out.length; i++) {
    let want = 1;
    for (let k = i; k < Math.min(out.length, i + look); k++) want = Math.min(want, 1 - (1 - need[k]) * (1 - (k - i) / look));
    g = Math.min(want, 1 - (1 - g) * release);
    out[i] = Math.round(x[a + i] * gain * g * Math.min(1, (i + 1) / fade, (out.length - i) / fade) * 32767);
  }
  const enc = new Mp3Encoder(1, rate, KBPS);
  const parts = [];
  for (let i = 0; i < out.length; i += 1152) {
    const chunk = enc.encodeBuffer(out.subarray(i, i + 1152));
    if (chunk.length) parts.push(Buffer.from(chunk));
  }
  parts.push(Buffer.from(enc.flush()));
  return Buffer.concat(parts);
}

let n = 0;
if (dir) {
  fs.mkdirSync(path.join(root, voice), { recursive: true });
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.wav') && ids.has(f.slice(0, -4)))) {
    fs.writeFileSync(path.join(root, voice, f.replace('.wav', '.mp3')), toMp3(fs.readFileSync(path.join(dir, f))));
    n++;
  }
}

const manifest = {};
for (const v of fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  manifest[v] = {};
  for (const f of fs.readdirSync(path.join(root, v)).filter((f) => f.endsWith('.mp3')).sort()) {
    const file = path.join(root, v, f);
    if (ids.has(f.slice(0, -4))) manifest[v][f.slice(0, -4)] = Math.round((fs.statSync(file).size * 80) / (KBPS * 1000)) / 10;
    else fs.unlinkSync(file);
  }
  console.log(`${v}: ${Object.keys(manifest[v]).length} of ${ids.size} lines recorded`);
}
fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify(manifest));
if (dir) console.log(`converted ${n} clip(s)`);
