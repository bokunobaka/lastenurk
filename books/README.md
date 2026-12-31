# Printsess Frida päev

An illustrated, animated picture book in Estonian for a 5-year-old: a whole day with Princess Frida, her friends and their magic dragon. It comes in two forms, built from one source:
- an **interactive web book** (`web/index.html`)
- an **MP4 video** with narration (`out/printsess-frida.mp4`)

Both come in two styles:
- **v1:** a classic picture book (`web/index.html`, `npm run video`)
- **v2:** the published version (`web/v2.html`). Its pictures are live 3D scenes (source and Blender models: `frida3d/`), so `record-video.mjs --v2` no longer fits it. It adds:
  - a 3D camera that moves by itself, and things to tap on every page
  - iris, star, wipe and push transitions
  - animated chapter cards (Hommik, Mängime!, Lõunaaeg, Võlulohe, Õhtu)
  - words that pop in, plus comic stickers for sound words
  - ambient particles and a crown progress bar

  The v2 tuning (camera paths, particles, stickers) lives in `web/motion.js` and `web/motion.css`. Chapters are set in `web/story.js`.

## Books

| Book | Open | Story text |
|---|---|---|
| **Printsess Frida päev** | `web/v2.html` (live 3D, source in `frida3d/`), `web/index.html` (v1, drawings) | `web/story.js` |
| **Väikese Rexi päev** (dinosaurs, 3D) | `web/dino.html` | `web/dino-story.js`, pictures in `rex3d/src/day.js` |
| **Rexi sünnipäev** (3D) | `web/party.html` | `web/party-story.js`, pictures in `rex3d/src/party.js` |
| **Rexi uus hammas** (3D) | `web/newtooth.html` | `web/newtooth-story.js`, pictures in `rex3d/src/newtooth.js` |
| **Rex ja suur muna** (3D) | `web/egg.html` | `web/egg-story.js`, pictures in `rex3d/src/egg.js` |
| **Rex ja imelik hääl** (3D) | `web/camp.html` | `web/camp-story.js`, pictures in `rex3d/src/camp.js` |
| **Rex ja Frida** (3D, both casts) | `web/meet.html` | `web/meet-story.js`, pictures in `frida3d/src/meet.js` |
| **Printsess Frida ööbib Mia juures** (3D) | `web/sleepover.html` | `web/sleepover-story.js`, pictures in `frida3d/src/sleepover.js` |
| **Rex läheb lasteaeda** (3D) | `web/kinder.html` | `web/kinder-story.js`, pictures in `rex3d/src/kinder.js` |
| **Rex on vihane** (3D) | `web/angry.html` | `web/angry-story.js`, pictures in `rex3d/src/angry.js` |
| **Kus on Rexi uni?** (3D, bedtime) | `web/goodnight.html` | `web/goodnight-story.js`, pictures in `rex3d/src/goodnight.js` |
| **Printsess Frida loomaaias** (the zoo) | `web/zoo.html` (live 3D, source in `frida3d/`) | `web/zoo-story.js` |
| **Printsess Frida rannas** (the beach) | `web/beach.html` (live 3D, source in `frida3d/`) | `web/beach-story.js` |
| **Printsess Frida lõbustuspargis** (the funfair) | `web/funfair.html` (live 3D, source in `frida3d/`) | `web/funfair-story.js` |
| **Printsess Frida kelgutamas** (sledding) | `web/winter.html` (live 3D, source in `frida3d/`) | `web/winter-story.js` |
| **Printsess Frida arsti juures** (the doctor) | `web/doctor.html` (live 3D, source in `frida3d/`) | `web/doctor-story.js` |
| **Printsess Frida ja päkapikud** (Christmas elves) | `web/elves.html` (live 3D, source in `frida3d/`) | `web/elves-story.js` |
| **Printsess Frida ja logisev hammas** (the wobbly tooth) | `web/tooth.html` (live 3D, source in `frida3d/`) | `web/tooth-story.js` |

All the Frida books share one set of 3D models (`frida3d/`): the princesses, the family, their home and garden. The drawings in
`web/scenes.js` are only used by v1 of the day book; the old drawings of the other books are in the git history.

The tools take `--dino` for the dinosaur book: `npm run narrate -- --dino`, `node tools/record-video.mjs --dino`, `node tools/screenshots.mjs --dino`.
The dinosaur book keeps its media and narration in `web/dino/media/` and `web/dino/audio/`; the other books in `web/<name>/`.
`node tools/screenshots.mjs --<name>` checks a book (`--dino`, `--zoo`, `--beach`, `--funfair`, `--winter`, `--doctor`, `--elves`, `--tooth`).

## Folders

| Path | What |
|---|---|
| `web/story.js` | The Estonian story text (one entry per page). **Edit text here.** |
| `frida3d/` | The 3D pictures of all the Frida books: Blender scripts, `src/` (three.js), built into `web/frida3d/`: `frida3d.js` (v2), `frida-winter.js` (elves, winter), `frida-<book>.js` (zoo, beach, funfair, doctor, tooth), `frida-meet.js` (Rex ja Frida), `frida-sleepover.js` (Mia juures) |
| `web/scenes.js` | Animated SVG drawings for every page of v1, and the character colours |
| `web/motion.js`, `web/motion.css`, `web/v2.html` | v2 motion-graphics layer |
| `web/media/` | Put AI art here as `pNN.png` / `pNN.jpg` / `pNN.mp4`. It replaces that page's drawing |
| `web/audio/<voice>/` | Narration as `pNN.mp3`, one folder for each narrator |
| `story/lugu.md` | Story with English translation |
| `art/characters.md` | Character bible plus character-sheet prompts |
| `art/scenes.md` | Image and motion prompts for every page |
| `tools/` | Narration, video and screenshot scripts; `cost3d.mjs` measures what the 3D pages cost to draw, `slim.mjs` and `lod.js` keep the models light |

Page numbers: `p00` = cover … `p23` = "Lõpp" (see `story/lugu.md`).

## English

Both books can be read in English: the **EN/ET** button in the book, `?lang=en`, or the language switch on
the landing page (saved in `localStorage` as `lastenurk.lang`). English text is the `en` field of each page in
`web/story.js` / `web/dino-story.js`; chapter titles have `en`, and sticker words are translated in `STICKER_EN`
(`web/motion.js`). English is read by the device's English voice (recorded narration is Estonian only).
Videos and the narration tool always use Estonian.

## Web book

Open `web/index.html` in a browser (double-click works; no server needed).
- Swipe or use ◀ ▶▶ (or the arrow keys) to turn pages
- 🔊 reads the page aloud; ▶ reads the whole book, turning pages automatically
- Tap the picture to get sparkles

Estonian narration uses recordings only: the parent's own (below) or the two narrators'; the device's Estonian voice is not used (too poor). Without recordings the 🔊/▶ buttons are hidden in Estonian.

### Two narrators

Every book is read in Estonian by a woman (Evelin) or a man (Joonas), made with Jutusta. The 👩/👨 button changes the voice and the choice is remembered
for all books. The files are in `web/<book>/audio/<voice>/pNN.mp3` (first Frida book: `web/audio/<voice>/`); `tools/voice.mjs` puts new clips into a
book and `STORY.voices` turns the button on.

### Your own voice

Every book has a small 🎤 on the left. A grown-up holds it for 3 seconds to open the recording mode:
1. Press **Lindista**, read the page aloud, press **Lõpeta** (or go straight to the next page: that saves too).
2. **Kuula** plays it, **Lindista uuesti** replaces it, **Kustuta** deletes it. The page numbers show what is done (✓) and where the text has changed since (!).
3. **Varukoopia** saves the recordings of all books to one file, and loads such a file, also on another device.
4. **Valmis** goes back to the book, where 🔊 and ▶ now use the recordings. ▶ waits on a page without one as long as it takes to read it.

The recordings stay in the browser of that device (IndexedDB) and are never sent anywhere. They need the published site or `http://localhost`;
Safari does not give a page opened as a file the microphone. The browser may clear them if the books are not opened for a long time, so keep a backup.
A recording wins over a file in `web/audio/` and, in English, over the device's voice.
The code is `web/record.js` and `web/record.css`, loaded by `book.js`. `node tools/check-record.mjs` tests it with a fake microphone (after `npm run bundle`).

To share it, upload the `web/` folder to any static host (Netlify Drop, GitHub Pages, Cloudflare Pages).

## Setup (once)

```bash
npm install
npx playwright install chromium
```

## Narration (Neurokõne, University of Tartu)

```bash
npm run narrate                                   # voice "mari"
node tools/narrate.mjs --speaker liivika --force  # try another voice; --force overwrites
```
Voices: albert, indrek, kalev, kylli, lee, liivika, luukas, mari, meelis, peeter, tambet, vesta.
These files (`web/audio/pNN.*`) are used only by a book without `STORY.voices`; now every book has its two narrators.

## Video

```bash
npm run video                                     # 1080p30 -> out/printsess-frida.mp4
node tools/record-video.mjs --music lullaby.mp3   # quiet background music
node tools/record-video.mjs --preview --fps 12    # quick low-res test
```
Each page lasts as long as its narration plus 2 s. Frames are rendered one at a time, so the sound stays in sync.

## Upgrading to AI illustrations

1. Make the character sheets (`art/characters.md`).
2. Generate each scene and animate it (`art/scenes.md`).
3. Drop the files into `web/media/` and run `npm run video` again.

`npm run shots` saves a screenshot of every page to `out/shots/`, for a quick check.

## Sharing

`npm run bundle` builds one self-contained HTML file per book (v2 motion version):
one per book in `BOOKS` (`tools/bundle.mjs`), e.g. `dist/printsess-frida.html`. Scripts, styles, the Baloo 2 font and any
files in `media/` / `audio/` are inlined, so the file works offline: send it by email or chat,
put it on a drive, or upload it to any static host. Re-run after adding narration or art.
