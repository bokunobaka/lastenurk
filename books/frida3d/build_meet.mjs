// Builds web/frida3d/frida-meet.js, the pictures of "Rex ja Frida":   node build_meet.mjs   (npm run build:meet)
// The dinosaurs' animator lives in ../rex3d/src and asks its own models.js for figures. Here that file is swapped for this folder's one, so both
// casts come from one library, with the same materials, and the Rex books' models are not packed in.
import { build } from "esbuild";
import path from "node:path";
import { statSync } from "node:fs";

const here = import.meta.dirname, rex = path.resolve(here, "../rex3d/src"), outfile = path.resolve(here, "../web/frida3d/frida-meet.js");
await build({
  entryPoints: [path.join(here, "src/main-meet.js")], outfile, absWorkingDir: here, nodePaths: [path.join(here, "node_modules")],
  bundle: true, minify: true, format: "iife", target: "es2020", legalComments: "none", loader: { ".glb": "binary", ".png": "dataurl" },
  plugins: [{
    name: "one-library",
    setup(b) {
      b.onResolve({ filter: /^\.\/models\.js$/ }, (a) => (path.resolve(a.resolveDir) === rex ? { path: path.join(here, "src/models.js") } : null));
      // one three.js for everybody, also when rex3d/ has node_modules of its own
      b.onResolve({ filter: /^three($|\/)/ }, (a) => (a.pluginData?.own ? null : b.resolve(a.path, { resolveDir: here, kind: a.kind, pluginData: { own: true } })));
    },
  }],
});
console.log(`${path.relative(process.cwd(), outfile)}  ${(statSync(outfile).size / 1048576).toFixed(1)} MB`);
