import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Writes dist/sw.js: the service worker with the list of every built file, so the game works offline.
function offlineCache() {
  return {
    name: 'kobras-klots-offline-cache',
    apply: 'build',
    closeBundle() {
      const dist = 'dist';
      const files = [];
      (function walk(dir) {
        for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
          const p = path.join(dir, f.name);
          if (f.isDirectory()) walk(p);
          else files.push(path.relative(dist, p).split(path.sep).join('/'));
        }
      })(dist);
      const list = files.filter((f) => f !== 'sw.js' && !f.endsWith('.txt'));
      const tpl = fs.readFileSync('tools/sw-template.js', 'utf8');
      const hash = crypto.createHash('md5');
      for (const f of list) hash.update(f).update(fs.readFileSync(path.join(dist, f)));
      hash.update(tpl); // a changed worker also gets a new cache name
      fs.writeFileSync(
        path.join(dist, 'sw.js'),
        tpl.replace('%%VERSION%%', hash.digest('hex').slice(0, 10)).replace('%%FILES%%', JSON.stringify(['./', ...list]))
      );
    },
  };
}

// Optional recordings: public/audio/<letter or word>.mp3 (Estonian) and public/audio/en/<word>.mp3.
// The folder may be missing. The game is told which files exist, so it never asks for one that is not there.
function audioList() {
  const dir = 'public/audio';
  const out = [];
  if (fs.existsSync(dir))
    (function walk(d) {
      for (const f of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, f.name);
        if (f.isDirectory()) walk(p);
        else if (f.name.endsWith('.mp3')) out.push(path.relative(dir, p).split(path.sep).join('/').normalize('NFC'));
      }
    })(dir);
  return out;
}

// relative base so the built game can be hosted from any folder; the dev server may also serve ../../site/
// (the sticker album) and the pictures shared with Tähejaht and Leia paar, which the game imports
export default defineConfig({
  base: './',
  plugins: [offlineCache()],
  define: { __AUDIO__: JSON.stringify(audioList()) },
  server: { fs: { allow: ['.', '../../site', '../tahejaht/src', '../leia-paar/src'] } },
});
