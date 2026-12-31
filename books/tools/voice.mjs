// Puts the clips of one narrator (Jutusta text_to_speech, WAV) into a book: web/<book>/audio/<voice>/pNN.mp3
//
//   node tools/voice.mjs winter evelin p00.wav p01.wav …     one clip per page, in page order ("story" = the first Frida book, web/story.js)
//
// Silence at both ends is cut and every page is brought to the same loudness (the clips differ by 5 dB and more). The book offers the voices named in STORY.voices ({ female: "evelin", male: "joonas" }).
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import ffmpeg from "ffmpeg-static";

const LOUD = -18; // LUFS
const PEAK = -1.5; // dBTP
const root = path.resolve(import.meta.dirname, "..");
const [book, voice, ...clips] = process.argv.slice(2);
if (!/^[\w-]+$/.test(book ?? "") || !/^[\w-]+$/.test(voice ?? "")) throw new Error("usage: node tools/voice.mjs <book> <voice> <clip per page …>");
const ctx = {};
vm.runInNewContext(readFileSync(path.join(root, book === "story" ? "web/story.js" : `web/${book}-story.js`), "utf8"), { globalThis: ctx });
const { PAGES, assets = "" } = ctx.STORY;
if (clips.length !== PAGES.length) throw new Error(`${PAGES.length} pages, but ${clips.length} clips`);

const tmp = mkdtempSync(path.join(os.tmpdir(), "voice-"));
const cut = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08";
const trimmed = clips.map((clip, i) => {
  const wav = path.join(tmp, `${i}.wav`);
  execFileSync(ffmpeg, ["-v", "error", "-i", clip, "-af", `${cut},areverse,${cut.replace("0.08", "0.2")},areverse`, wav]);
  return wav;
});
const loudness = (wav) => {
  const log = spawnSync(ffmpeg, ["-hide_banner", "-i", wav, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  return Number([...log.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)[1]);
};

const dir = path.join(root, "web", assets, "audio", voice);
mkdirSync(dir, { recursive: true });
for (const [i, wav] of trimmed.entries()) {
  const out = path.join(dir, `p${String(i).padStart(2, "0")}.mp3`);
  const gain = LOUD - loudness(wav);
  const limit = `volume=${gain.toFixed(2)}dB,alimiter=limit=${(10 ** (PEAK / 20)).toFixed(3)}:level=false`;
  execFileSync(ffmpeg, ["-v", "error", "-y", "-i", wav, "-af", limit, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "64k", out]);
  const info = spawnSync(ffmpeg, ["-hide_banner", "-i", out, "-af", "volumedetect,silencedetect=n=-45dB:d=1.2", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const gaps = [...info.matchAll(/silence_duration: ([\d.]+)/g)].map((m) => `${(+m[1]).toFixed(1)}s`);
  console.log(path.relative(root, out), info.match(/Duration: 00:([\d:.]+)/)[1], `gain ${gain.toFixed(1)} dB, mean ${info.match(/mean_volume: (\S+)/)[1]} dB`, `max ${info.match(/max_volume: (\S+)/)[1]} dB`, gaps.length ? `silences ${gaps}` : "");
}
rmSync(tmp, { recursive: true });
