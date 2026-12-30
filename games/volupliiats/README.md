# Võlupliiats (Magic Pencil)

A drawing studio for ages 4–6. No levels, no stars, nothing is right or wrong. Draw, press the magic button, and the drawing comes alive.

- **Drawing**: marker, crayon with grain, rainbow, glitter, a furry brush, dinosaur footprints; a paint bucket that does not leak through small gaps; 12 stamps
  from the other games; eraser; 12 colours, three thicknesses, undo and redo (30 steps), five papers. Several fingers draw at once, a resting palm leaves no mark, an
  Apple Pencil presses harder and softer (fingers are then ignored for 20 s).
- **Magic**: every separate drawing on the sheet becomes a creature of its own ink, with eyes (the drawn ones when there are two) and feet, arms, fins or wings. It hops,
  dances, swims, flies, rolls or sleeps; the child picks by picture, taps it, carries it about. A painted background stays where it is, a tiny dot grows, a picture that
  fills the paper (or an empty paper) comes alive as a whole sheet. Afterwards the picture is just as it was.
- **New sheet**: bare papers first, then eight half-finished pictures to go on with (an egg, a fish without its pattern, a monster without a face …).
- **Album**: every picture is saved on the device by itself, the unfinished one too. Go on drawing, bring to life again; for the grown-up: save as PNG (share sheet on an iPad,
  else a download) and delete (hold the bin for two seconds). Nothing is uploaded.

The album lives in the browser's IndexedDB (`volupliiats`). When storage is full or not allowed, drawing goes on and the album says so. Safari may clear a website's storage after
weeks without a visit unless the page was added to the Home Screen, so save the best ones. No voice; all sounds are made with Web Audio. Works offline once loaded.

## Commands

    npm install
    npm run dev          # ?auto draws and brings to life by itself; ?auto=dot | line | scribble | several | friends | full | scene | open | ground | snow | stick | brushes | stamps | blank,
                         # &mode=swim stays with one way of living, &stop only draws, &fast=4 hurries, &seed=5; ?start=egg, ?paper=sea; ?flat no WebGL, ?nostore, ?fullstore
    npm run build        # dist/, relative paths
    npm run check        # undo limits, bucket, finding the things, 720 lives that must stay on the paper; no browser
    npm run playthrough  # the built game in Chromium: every tool, fingers and palm, magic on every hard case, album, failing storage, offline (Playwright of books/)
    npm run shots        # pictures of the hard cases in every way of living

## Files

    src/studio.js    the ink canvas, fingers, bucket, stamps          src/history.js  undo in tiles, with limits
    src/brushes.js   the brushes                                      src/fill.js     where the bucket's paint goes
    src/shapes.js    finds what belongs together, eyes, feet, background
    src/life.js      how a creature moves and bends                   src/stage.js    cuts them out and draws them
    src/painter.js   WebGL (or plain canvas) and the small parts      src/paper.js    papers and scenes
    src/store.js     the album in IndexedDB                           src/starts.js   half-finished pictures, stamps
    src/main.js      screens, buttons, saving, album                  src/auto.js     the dev shortcut
    src/icons.js, src/sound.js, src/i18n.js
