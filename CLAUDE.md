# Lastenurk: working notes

Estonian picture books and games for a 5-year-old reader (ages 4–6). Live at
https://bokunobaka.github.io/lastenurk/ — every push to `main` rebuilds and redeploys (about 1–2 min).
See README.md for layout and commands.

## Audience and language
- All child-facing text is Estonian, short sentences, read aloud by a parent or the device.
- Sound words in the books: "viuh" (not "vuhh"), "hopp" (not "hüpp").

## Books (`books/`)
- Hand-built SVG scenes (1600×900 viewBox) animated with SMIL, plus a v2 motion layer
  (`motion.js`/`motion.css`: camera, transitions, chapter cards, kinetic text, stickers, particles).
- Classic scripts with globals (`STORY`, `SCENES`, `SCENE_KIT`, `MOTION`, `EMBED`) so pages open from `file://`.
- Frida book: `web/story.js`, entry `web/v2.html` = live 3D (see "3D Frida book"); v1 classic `web/index.html` uses the drawings in `web/scenes.js`,
  (only v1 still uses them; every other Frida book is 3D and its old drawings are in git history).
  Cast: Frida (pink/purple/yellow, crown with 3 jewels, long brown hair), Mia, Lenna, Eliise, Kertu, and the dragon.
- Dino book "Väikese Rexi päev": `web/dino.html` + `web/dino-story.js`, 3D since Dec 2026 (see the 3D Rex books below); the old SVG drawings are in
  git history (`books/web/dino-scenes.js`). Cast: Rex (T-rex), Tipi (triceratops), Stella (stegosaurus), Anki (ankylosaurus), Pteri (pteranodon), Bruuno (brachiosaurus).
- Zoo book: `web/zoo.html`, `web/zoo-story.js`, assets `web/zoo/`. Frida with Ema (queen), Isa (king, beard) and little brother Uku (~3).
  Lion is look-only; goats, rabbits, pony, tortoise are petted.
- Four more family books built the same way: `beach`, `funfair`, `doctor` (Doctor Liis: white coat, glasses), `tooth` (`web/<name>.html`,
  `-story.js`, assets `web/<name>/`). Pictures of all five: see "Outing books" below.
- English: each page has `en` next to `text`; chapter cards have `en`; stickers via `STICKER_EN` in `motion.js`.
  Language comes from `?lang=` or `localStorage["lastenurk.lang"]` (shared with the landing page).
- AA/Aa button in every book: all text in capitals (`body.caps` in `style.css`, saved in `localStorage["lastenurk.caps"]`); the story texts stay in normal case.
- On the published site a 🏠 button (books: top-left; games: title screen) goes back to the landing page,
  passing `?lang=`. It is hidden for `file://`, the bundle opened directly, and the games' standalone sites.
- Two winter books in live 3D: Christmas `web/elves.html`, `elves-story.js`, assets `web/elves/`, out name `frida-ja-pakapikud`; sledding
  `web/winter.html`, `winter-story.js`, assets `web/winter/`, out name `frida-kelgutamas`. Pictures: see "Winter books" below (the old drawings are in git history).
- 3D Rex books: "Väikese Rexi päev" (`web/dino.html`, out name `rexi-paev`), "Rexi sünnipäev" (`web/party.html`, `party-story.js`, out name `rexi-sunnipaev`), "Rexi uus hammas"
  (`web/newtooth.html`, `newtooth-story.js`, out name `rexi-uus-hammas`), "Rex ja suur muna" (`web/egg.html`, out name `rex-ja-suur-muna`: baby Piu hatches, the mum is found),
  "Rex läheb lasteaeda" (`web/kinder.html`, out name `rex-laheb-lasteaeda`: the first day at kindergarten, a box with a tail)
  "Rex ja imelik hääl" (`web/camp.html`, out name `rex-ja-imelik-haal`: a night in a tent, the scary noise is Bruuno snoring)
  "Rex on vihane" (`web/angry.html`, out name `rex-on-vihane`: anger is a little volcano on the head, breathing makes it small)
  and the bedtime book "Kus on Rexi uni?" (`web/goodnight.html`, out name `kus-on-rexi-uni`: Rex looks for his sleep), style `stage3d.css`. The pictures are live three.js scenes.
  All eight share one cast, one set of props and one script, `web/rex3d/rex3d.js`: a BUILT file that is committed (so `file://` and CI
  need no build); `STORY.stage3d` says which pages it shows. Improving a model changes every Rex book, so check them all.
  Source in `books/rex3d/`: `blender/` (kit.py = soft shapes from distance functions, dinos.py = six dinosaurs and the mouse with bones,
  props.py), `models.glb` (packed), `src/` (stage.js = renderer, lights, taps, `Page` helpers; dino.js = animator, amounts like
  `sleep`/`dance`/`cheer`/`worry`/`wow` 0..1, Rex's front teeth `teeth`/`wobble` L and R; common.js = cave, walking; party.js and
  newtooth.js and day.js = one function per page; `STORY.stage3d` is party, newtooth, day, egg, camp, kinder, goodnight or angry).
  Props of egg and camp: `blender/stories.py` (egg with cracks and halves, tent outside/collapsed/inside, campfire, torch, the three-eyed koll); Piu and Para (mum) in `friends.py`.
  Props and people of kinder: `blender/kinder.py` (Rex's mum `mama`, the child `luulu`, playroom, house, box, blocks, butterflies). Teacher Maie = spino with glasses,
  Vips = raptor, Tilda = turtle, Luulu = a blue para child, Nupsu = pachy, the new friend: until page "out" she sits in the box, `boxKid()` in kinder.js, in nearly every picture.
  kinder.js: `ritual()` = nose to nose, tail to tail, roar (goodbye and when Mum comes), `board()` = pictures of the day, the star moves on. `want.down` looks wrong on mama, spino, raptor, luulu: bend `spine` with `pose()`.
  camp.js: `torch()` = light cone in Rex's hand that follows the reader's finger (`p.finger()`), `noise()` = the snore everything shakes by, `dimmer()` = darker page.
  goodnight.js: Uni ("sleep", a cloud in a nightcap, model `uni` in `blender/goodnight.py` with the tub, duck, quilt, hammock) is on EVERY page behind Rex's back until "still"; keep it
  findable. `uni(p, { who })` = somebody's own sleep, recoloured by `dye()`; `peeking()` = looks out from hiding places; `ownSleep()` = comes and settles on a head (`PERCH`); `yawner()`.
  The book must calm down: few stickers, soft sounds (`sound.lull`), pages get darker. `want.peepL/peepR` = an eye open while `sleep` is on (lying awake).
  angry.js: `volcano(p, d, size)` = the anger of whoever has it (`st.want` 0..1.5), `tower()` = the blocks standing / falling / lying (`clear` keeps them away from feet),
  `breathing()` = the reader breathes along (hold = in, let go = out, a tap = one whole breath, untouched it goes by itself), `dandy()` = dandelion clock, `castle()`, `lohe()` = kite;
  models in `blender/angry.py`. A page with `p.hold = (on) => ..` gets press and let go from `stage.js` and a long press never turns the page. Amounts for the face and body:
  `angry`, `stomp`, `full` (deep breath in the tummy). The anger must stay funny: brows and volcano, never bared teeth or red eyes.
  common.js also has `feed()` (Rex eats what is tapped), `stick()` (fix a thing to a bone), `lake()`; day.js has the ride down Bruuno, `slide()`.
  After changing `src/`: `npm run build`; after changing models: `npm run models && npm run build` (needs Blender, ~30 s), in `books/rex3d/`.
  All bones stand upright, so joints start unrotated in three.js. `BOOK=newtooth|dino|party|egg|camp|kinder|goodnight|angry node shots.mjs [out] [pages]` = contact sheets at 1, 4, 8, 14 s
  (`TIMES=`); dev: `STAGE3D.skip(t)`, `?fast=3`. Pages have `camera: false`; a sticker's 5th value = seconds when it pops.
  `blender -b -P blender/preview.py -- <out dir> rex tipi` renders the cast with Cycles (`LOOK=x,y,z,tx,ty,tz` close-up; CUDA works here, OptiX does not).
- 3D Frida book: `web/frida3d/frida3d.js` is a BUILT, committed file (15 MB, mostly models). Source in `books/frida3d/`, same pipeline as rex3d
  but its own cast and materials. `blender/`: kit.py (class `Toy`: skirts, ruffles, lace, gems, beads, filigree, hair locks; global `LOD`), girl.py
  (body, bones, shoes), frida.py / mia_lenna.py / eliise_kertu.py (hair, dress, shoes, crown, wand per princess), pyjamas.py, dragon.py (writes
  `src/dragon-slide.json`), outdoors.py, rooms.py. Frida is built full and light (`fridaLo`), the friends only light; `pack.mjs` thins and packs to `models.glb`.
  `src/`: pages.js (one function per page), places.js (where things are on the models, rooms, beds), princess.js (`arms("wave", "dress")`, amounts like
  `sit`/`slide`/`run`/`laugh`), dragon.js (`ride(k)` = place on the slide down her back), models.js (glitter, gem, pearl, lace, stone shaders), stage.js.
  After changing `src/`: `npm run build`; models: `npm run models && npm run build` (~5 min). `node shots.mjs [out] [pages]` = contact sheets.
  `blender -b -P blender/build.py -- mia crownMia` builds only those; `blender/preview.py` renders with Cycles (`LOOK=`, `YAW=`, `LOD=`).
  Heads: `blender/head.py` is the one cartoon head everybody has (settings `S`; chosen by the user's child, the realistic one looked scary: do not
  go back to it). Eyes are flat buttons, no lids: `sleepy()` in places.js / the `shut` lashes close them. Hairdos are drawn round a bigger head and
  squeezed onto it by `small()`, crowns by `CROWN` in princess.js. Things near the face (hands, food, glasses, stickers) must be checked close up.
  Do not add lights to single pages: another number of lights recompiles every shader (seconds of standstill).
- Winter books in 3D: both use `web/frida3d/frida-winter.js` (BUILT, committed, 17 MB) from `books/frida3d/`, `STORY.stage3d` = `elves` or `sledding` picks the pages
  (`src/elves.js`, `src/sledding.js`; shared sets in `src/wintersets.js`: window sill, tree, snowman, rope, tracks, snowballs). They share `stage.js`, `princess.js`,
  `places.js`, `models.js` with the day book, so check that one too after changes there (`node shots.mjs`; these: `BOOK=elves|winter node shots.mjs`).
  Models: `blender/family.py` (Ema, Isa, Uku, their pyjamas/winter clothes, `fridaWinter`) and `blender/xmas.py` (three päkapikud, jõuluvana, all props), packed with
  the shared day-book models listed in `cast.py` (`SHARED`) into `models-winter.glb`: `npm run models:winter && npm run build` (~6 min).
  Everybody is modelled as tall as Frida; `SIZE` and `HEAD` in princess.js make them bigger or smaller. `Page.snowfield()` = white hills, `snowy(obj)` = snow on
  everything that looks up (a uniform in every shader, no new shaders), `room(p, name, { snow: true })` = winter behind the window.
- Outing books in 3D (zoo, beach, funfair, doctor, tooth): each has its own `src/<book>.js` + `src/main-<book>.js` -> `web/frida3d/frida-<book>.js` (BUILT, committed,
  12-20 MB) and its own `blender/<book>.py` -> `models-<book>.glb`. They also load `models-outing.glb` (family, Frida full and light, home, garden, picnic: list
  `OUTING` in `cast.py` + `blender/outing.py`) and, for zoo, funfair and tooth, `models-friends.glb`. Zoo animals move with `src/animals.js`, the sea and sand are `src/seaside.js`.
  `npm run models:set <outing|friends|book>` then `npm run build:one <book>`; `npm run build` builds all seven bundles. `BOOK=<book> node shots.mjs`.
  `lo: true` gives the light Frida and is right for nearly every page.
- Crossover "Rex ja Frida" (`web/meet.html`, `meet-story.js`, out name `rex-ja-frida`, `STORY.stage3d` = `meet`): Frida's stage with dinosaurs on it -> `web/frida3d/frida-meet.js`
  (BUILT, committed, 6 MB). `src/meet.js` = pages, `src/meetsets.js` = `World` (a `Page` with `dino()`, `garden()`, `valley()`), `gate()` = the glowing door, `roarer()`, `muddy()`,
  `fernTail()`, `tailBow()`. `build_meet.mjs` takes the animator `dino.js` + `common.js` from `../rex3d/src/` and gives them Frida's `models.js`; so a change to either pipeline's
  `src/` can touch this book. Models: `models-meet-cast.glb` = copies picked by `pack_meet.mjs` out of the packed `models.glb`, `models-outing.glb` and `../rex3d/models.glb`
  (run it again after those change; Rex's tree and bush are `dinoTree`, `dinoBush`), `models-meet.glb` = its own things (`blender/meet.py`).
  `npm run models:meet && npm run build:meet`, `BOOK=meet node shots.mjs`. Rex is 0.74 of his size in the Rex books, half a head taller than Frida.
- "Printsess Frida ööbib Mia juures" (`web/sleepover.html`, `sleepover-story.js`, out name `frida-mia-juures`, `STORY.stage3d` = `sleepover`): Frida's first night away. She misses Mum; what helps is
  a friend and the light signal with the castle window (three blinks, agreed on page "signal"). `src/sleepover.js` -> `web/frida3d/frida-sleepover.js` (BUILT, committed, 11 MB); it borrows small helpers from
  `tooth.js` (`talk`, `toy`, `bubble` ..), so that file touches this book too. Models: `blender/sleepover.py` (cat Nurru `nurruRig`/`nurruCurl`, Mia's mum `miaEma`, Mia's room = Frida's furniture recoloured by
  `blue()`, suitcase, den, torch, supper) -> `models-sleepover.glb`; `models-sleepover-cast.glb` = copies picked by `node pack_meet.mjs sleepover` out of the other packs (run it again after those change).
  `npm run models:sleepover && npm run build:one sleepover`, `BOOK=sleepover node shots.mjs`. `beacon()` = a light that blinks, `dimmer(p, true)` = the page gets darker and blue,
  `shadows()` = shadow pictures on the back of the den, `pout()` = the smile turns over when `sad`. A sad page must have comfort on the next.
- Drawing cost of the 3D books (they drained the iPad's battery, thinned Dec 2026): aim for ~400k triangles a page with shadows, 620k at most.
  `node tools/cost3d.mjs [book ...]` in `books/` lists triangles, draw calls and the heaviest models per page. Both `pack.mjs` thin with
  `tools/slim.mjs`: each model by how near it is ever seen (`seen.json`, pixels per metre), with stricter rules for faces and thin details, and add
  lighter versions of it that `tools/lod.js` picks by size on the screen (as `drawRange`: baking or merging a model's geometry must take only its
  first range, see `tooth.js`). After a new page, or a camera that goes nearer to something: `SEEN=frida3d/seen.json node tools/cost3d.mjs <its book>`
  (`rex3d/` for Rex), then `npm run pack [set]` and build. A model missing there counts as seen at 400 px/m. Too coarse: `SPECIAL` in `slim.mjs`.
  `stage.js` draws at most 60 pictures a second, 30 when nobody has touched the page for 6 s and the camera rests (`CALM`), shadows at most 30.
- Optional art/narration: drop `media/pNN.(png|jpg|webp|mp4)` and `audio/pNN.(mp3|wav)`; the bundle inlines them.
- Narration (`tools/narrate.mjs`, TartuNLP Neurokõne) returned HTTP 500 on every try (Nov 2026). The device's Estonian
  voice was removed (user found it bad): Estonian reads aloud only from recordings (next point), else 🔊/▶ are hidden; English keeps the device voice.
- Two narrators in every book, a woman and a man (Jutusta MCP `text_to_speech`, voices `evelin` and `joonas`). `STORY.voices = { female, male }` names the folders
  `web/<book>/audio/<voice>/pNN.mp3` (first Frida book: `web/audio/<voice>/`); the 👩/👨 button (made by `book.js`, Estonian only) changes them, saved in `localStorage["lastenurk.voice"]`.
  New book, or a page whose text changed: one clip per page with `instructions` (warm, unhurried storyteller; soft and slow for evening pages), then
  `node tools/voice.mjs <book> <voice> <clips in page order>` (cuts silence, same loudness), add `voices` to the story. Test: `npm run bundle && node tools/check-voices.mjs`.
  The voices sometimes add a sound or a whole stray sentence (an advert!), mostly with `[paus]` tags: use no pause tags and compare a transcript (`transcribe_url`, `format_numbers: false`)
  with the text before a clip goes in. It hears "Rex" as "Reks" and skips short words like "viuh"; that is the transcript, not the clip. Texts over ~1000 letters can time out.
- Parent's own voice: `web/record.js` + `record.css`, loaded by `book.js` in every book (no tags in the pages; `bundle.mjs` inlines them). 🎤 held for 3 s
  opens the recording mode. Stored on the device only: IndexedDB `lastenurk.narration`, store `recordings`, key `<book id>|<et|en>|<scene name>`, with the text
  as it was then (so do not rename scenes or `STORY.sticker`: the recording would be lost to the page). Order of voices: parent, the narrator's clip (Estonian), device (English).
  Backup = one JSON file (`format: "lastenurk-narration"`). `record.js` wraps `AudioContext` so that the books' sounds can be muted from outside while recording.
  `book.js` plays all narration through one audio element (iPad needs that for ▶). Test: `npm run bundle && node tools/check-record.mjs` in `books/`.
- The user said videos are no longer needed: do not render videos unless asked.
- Check pages: `node tools/screenshots.mjs [--v2|--dino|--zoo|--beach|--funfair|--winter|--doctor|--elves|--tooth|--party|--newtooth|--egg|--camp|--sleepover|--kinder|--goodnight|--angry]` (needs `npm i` + `npx playwright install chromium` in books/).

## Games (`games/`)
- Vite + three.js, `base: './'`, own offline service worker. Imported with history from the old
  `bokunobaka/princess-day` and `bokunobaka/dino-day` repos, which still publish their own Pages sites.
- Dinopäev (`games/dino-day/`) was redone in Dec 2026 with Blender models shared with the 3D Rex books: `src/assets/cast.glb`
  (book cast + raptor, para, spino, pachy, plesio, ichthyo, turtle from `books/rex3d/blender/friends.py`) and `world.glb` (props,
  `gameprops.py`); rebuild with `npm run game:cast` / `game:world` in `books/rex3d/` after changing the book models too. Jump, roar,
  toys and the hidden mouse are in `src/play.js`; light and sky in `src/world.js`. Spoken lines are recorded (next point);
  new fun is wordless. `npm run playthrough` plays all 16 days by itself (run it after any change),
  `npm run shots` = pictures and drawing cost (budget 350k triangles, 220 calls), `/gallery.html` = every dinosaur, skin and hat.
- Printsessi päev: nearly everything is the shared `SPHERE` (`src/models.js`), which has three finenesses picked by size on the screen.
  Both 3D games draw at most 60 pictures a second.
- Voices of the two 3D games: every Estonian line is recorded by Evelin and Joonas (Jutusta, as in the books; 👩/👨 on the title screen and in the parent corner, the same
  `localStorage["lastenurk.voice"]`). A clip is found by a hash of the exact text, so a changed line in `src/i18n.js` needs a new clip in both voices: see the game's README,
  `node tools/voice-lines.mjs --check` in the game finds what is missing. Lines were recorded many at a time and cut apart with a forced aligner (torchaudio `MMS_FA`, knows Estonian);
  a transcript alone is too coarse to cut by. No Estonian device voice. `src/speech.js` and `tools/wav-to-mp3.mjs` are the same file in both games.
  The dinosaurs have their names from the Rex books (Tipi, Stella, Anki, Bruuno, Vips, Nupsu); the hero is Rex. The princess is just "printsess", not Frida.
- Robot Piiks (`games/robot-piiks/`): 2D puzzle game (plain Vite, no three.js). Arrow cards -> robot drives to the battery.
  Art is hand-drawn SVG in `src/art.js`; levels in `src/levels.js` (map letters, slots = solver's minimum + `slack`).
  `npm run check` verifies every level is solvable with all stars. No voice: text is for the grown-up; sounds are Web Audio beeps.
  Also belts (> < ^ v carry for free), teleport pad pairs (1, 2) and key K + gate D; the check verifies each is needed.
  `tools/find-levels.mjs` searches random boards for a spec and prints layouts where every mechanic is needed.
- Rong Tuut (`games/rong-tuut/`): same build and style as Robot Piiks. Tap track pieces to turn them; track joined to the
  start lights up; ▶ runs the train, animals by the track board wagons. Levels in `src/levels.js` are drawn SOLVED with
  box-drawing characters (light = turnable, heavy = fixed, ┼ crossing; also = ‖ bridges, h v tunnels, Q q double curves,
  Y switches listed in `switches`) and scrambled by a seeded random. The maps are generated from the PLAN in
  `tools/generate-levels.mjs` (rerun it after changing the plan), then `npm run check`.
- Kujundipusle (`games/kujundipusle/`): same build and style. Drag shapes from the tray onto a shadow, tap turns them a
  quarter turn; the finished picture comes alive (details per picture in `src/art.js`, motion classes in `style.css`).
  Pictures in `src/levels.js` as `[shape, w, h, x, y, turn, colour]` (shapes in `src/shapes.js`); turning from level 6,
  no outlines from 13, an extra piece that fits nowhere from 16. `npm run check` (no overlaps, all touching, on board);
  `npm run gallery` draws every picture into gallery.png (uses the Playwright in books/).
- Konn Krooks (`games/konn-krooks/`): adding and taking away, same build and style. Cards (+3, −2, with dots) make the
  frog jump along numbered lily pads to the fly; the sum builds up below. Levels in `src/levels.js`
  (`{ N, start, fly, cards, gaps }`; gaps = missing pads, splash). `npm run check` solves each level.
- Krooksu pood (`games/krooksu-pood/`): paying in Krooks's shop, same build and style. Money (1 and 2 € coins, 5 € is a note as in real life) is
  tapped or dragged from the purse to the counter and fills one ring per euro; too much must be taken back. Rounds are written out in
  `src/levels.js` as `"price:money"` with a `kind` (pay, tight, share, exact, two, afford, more, less, change; key at the top of the file).
  Things and customers in `src/goods.js` use pictures from Kobras Klots, Tähejaht and Leia paar (check this game after changing theirs); each
  thing has a funny end in `gag()` in `src/main.js`. `npm run check` proves every round, `npm run gallery`. Dev: `?level=N&seed=S&round=R&auto` (`=wrong`, `=stop`, `&fast=4`).
- Näljased kastid (`games/naljased-kastid/`): sorting, same build and style. Things ride a belt; drag each into the hungry
  box that eats it (wrong box spits it back, off the end it comes round again). Levels in `src/levels.js` as
  `{ rule, boxes, items }` with things like `"ball:red"`, `"cookie:tri:pink"`; facts per thing in `KINDS`, drawings in
  `THINGS` (`src/art.js`). Rubbish bins use the Estonian colours (bio brown, paper blue, packaging yellow, glass green).
- Mustriröövik (`games/mustriroovik/`): patterns, same build and style. A caterpillar's body is a pattern with gaps;
  drag or tap pieces from the leaf. Levels in `src/levels.js` as `{ unit, len, gaps }` or `{ seq, grow, gaps }`, optional
  `wrong: [index, segment]` (tap it away first); segments are words ("red", "blue star", "small", "3", "up").
  Tapping the head sings the pattern (one note per kind). `npm run check`: answers on the leaf, gaps follow from what shows.
- Dinoorkester (`games/dinoorkester/`): music, same build and style. Tokens in `src/band.js` say who plays what (b t r s p = one note each, a k c = Anki's
  drums, 0-8 = plates on big Stella, b1-b3 … = free play, only notes of C D E G A). Levels in `src/levels.js`: `echo` (made up from a seed), `rhythm`
  (`pool` of drum patterns; only order and count are judged), `tune` (old, free songs as `"3 2 1-"`; if in doubt about a song's rights leave it out).
  All sound is `src/synth.js` (no page needed); `src/sound.js` = context, timing, backing beat. `npm run check` = levels, `npm run check:sound` = every
  instrument through an OfflineAudioContext (pitch, loudness, clipping, clicks); after changing an instrument run it with `-- --gains` and paste its line
  into `LEVEL`. `src/stage.js` moves the drawings of `src/art.js` (parts have a class and a pivot `data-p`; faces idle/sing/hmm are switched by class).
  `npm run build && npm run playthrough` plays all levels, free play, recorder, offline. `npm run gallery`. Dev: `?level=N&seed=S&auto` (`=wrong`, `=stop`, `&fast=4`), `?free`.
- Põrr-auto (`games/porr-auto/`): driving game, same build and style but drawn on a canvas every frame. Tilt steers
  (`src/tilt.js`: deviceorientation turned into screen-relative lean, zeroed at the start of each drive; iOS and newer
  Chrome need `requestPermission()` inside a tap, done on ▶/level buttons), a finger or the arrow keys also steer.
  Roads in `src/levels.js` are plans (`theme`, `length`, `curvy`, `mix` of star/cone/rock/puddle/snowman/ramp/duck/cow/car,
  `slip`, `night`, `seed`) built by `src/track.js`; `npm run check` verifies every star is reachable and there is always a way
  past. Dev: `?level=N&auto` drives itself toward the stars. ∞ Endless mode: `endless()` in `track.js` builds 5000-long
  stretches from `ENDLESS` (one per landscape, round and round, faster each stretch, rows spaced by speed), random seed
  each drive; 🏠 ends it with the stars and the 🏆 record (`porr-auto.record`). Dev: `?endless&auto&at=Y`.
- Lepatriinu labürint (`games/lepatriinu/`): tilt maze, same build and style, drawn on a canvas (still parts once per
  level in `garden()`, the rest each frame). Two-axis tilt in `src/tilt.js` (right edge and top edge dip, zeroed when a
  level starts); a finger pulls her towards it, arrow keys too. Maps in `src/levels.js` as rows of letters (key in
  `src/maze.js`: # hedge, * spot, O hole, T mushroom, i ice, m honey, a/A button and gate); a wide map on a tall screen is
  drawn turned (mirrored on the diagonal). `npm run check`: everything reachable, every gate needed.
  Dev: `?level=N&auto&fast=4` plays itself (shortest way to the nearest spot, button, then home).
- Tähejaht (`games/tahejaht/`): first letters and sounds, same build and style. Tähti the owl holds a letter; tap the picture
  that starts with it (also: find all, which letter, catch bubbles). Words in `src/words.js` as `id: [et, en]` (null = not
  used in that language), pictures in `PICS` in `src/art.js`. Levels in `src/levels.js` are plans (`mode`, `letters: { et, en }`,
  `n`, `case`, `easy`, `pair`); `makeRounds(lv, lang, seed)` builds the rounds. `npm run check` tests every level in both
  languages over 400 seeds (right count, no sound-alike wrong answers, English c/k/ch). Optional recordings
  `public/audio/<letter|word>.mp3` (and `audio/en/`) are listed at build time, so missing ones are never requested; otherwise
  silent (English: device voice). Dev: `?level=N&seed=S&auto`.
- Kobras Klots (`games/kobras-klots/`): word building, same build and style. Klots the beaver; letter blocks (vowels red) are tapped in order or
  dragged into the places under a picture; a ready word makes the picture move (`MOVES` in `src/main.js`) and adds a log to his house. Words in
  `src/words.js` as `id: [et, en, move]`; pictures in `src/pics.js` are imported from Tähejaht and Leia paar (so check this game after changing
  theirs) plus its own. Levels in `src/levels.js` are plans (`gap`, `guide`, `extra`, `chains` where one letter changes, `case`); a word
  used in a level must be in `words.js`. After 3 slips in a word the letters show faintly. `npm run check` (400 seeds, both languages), `npm run gallery`.
  Voice as in Tähejaht (`public/audio/<word>.mp3`, else silent in Estonian). Dev: `?level=N&seed=S&auto` (`=wrong`, `=stop`, `&fast=4`).
- Tähejälg (`games/tahejalg/`): letter tracing, same build and style, Tähti and pictures copied from Tähejaht. The finger
  pulls a dot along each stroke's dotted road; ink follows the road only (`src/trace.js`, no DOM, shared with the check).
  Strokes in `src/letters.js` (A–Z, ŠŽÕÄÖÜ, lowercase, 0–9, normalised box), levels in `src/levels.js` (`et`/`en` letters,
  words, `noRoad`). `npm run check` traces every stroke with a wobbly simulated finger. Dev: `?level=N&auto` (`=slip`, `&fast=3`).
- Numbrirada (`games/numbrirada/`): numbers 0–20, Tähejälg's tracing with Krooks the frog (Konn Krooks) holding the card.
  After a number: tap to count (1–9), empty plate (0), ten-frames (10–20), missing number in a row (`seq`), rocket countdown.
  Dot-to-dot pictures in `src/dots.js` (200-box design points, each line a stroke; `endR`/`endAt` in `src/trace.js` end a line
  at the next dot). Levels in `src/levels.js` (`items`, `count`, `seq`, `dots`, `guide`, `rocket`). `npm run check`. Dev: `?level=N&auto`.
- Rexi kell (`games/rexi-kell/`): telling the time, same build and style. Turn the hands of a cuckoo clock (Pteri is the cuckoo) to the time on the card
  and Rex does what he does then; the sky goes along. Levels in `src/levels.js`: `mode` set / later / find / pick / order, `cue` clock / kell / digital, `step`
  60 / 30 / 15 minutes, rounds as `"wake 7:00"` on the 24-hour clock. Everything about time without drawing is in `src/time.js` (`timeWords`: 7:30 = "pool kaheksa",
  7:15 "veerand kaheksa", 7:45 "kolmveerand kaheksa"). Pictures in `src/scenes.js` are functions of a moment `draw(k)`, 0 waiting … 1 done; Rex with moving parts is
  `rex()` in `src/art.js`; Tipi and Pteri come from Leia paar (check this game after changing them there). The right time counts when the hand is let go; a wrong one only after
  it has rested 2.6 s. `npm run check` (time words against tables, hands, levels over 400 seeds), `npm run gallery`. Dev: `?level=N&seed=S&auto` (`=wrong`, `=stop`, `&fast=4`).
- Frida riidekapp (`games/frida-riidekapp/`): dress-up, same build and style. Frida and Rex are dressed by drag or tap; a wrong thing is tried on for a second (hot, cold,
  wet, silly) and goes back. `src/wear.js` = every thing (`ITEMS`: slot, colour, names, who) and `put()`; a worn thing is `{ id, c, p }` (colour, pattern).
  `src/clothes.js` = drawings by layer (parts with `r…` are Rex's own; hats, scarves and held things are shared and moved by `REX` in `src/dolls.js`), patterns are
  `<pattern>`s in one hidden svg on the page. `src/places.js` = backgrounds. Levels in `src/levels.js` as words (`"f place rain raincoat,rainboots +2"`; kinds place, copy,
  memory, pair, rule, order); `PLACES` lists what is good and what is clearly wrong somewhere, `FIRST` what goes on before what. Rex never gets green clothes in a level.
  Free dress-up is saved in `frida-riidekapp.free`, its photos in `frida-riidekapp.album` (looks, not images: do not rename things). `npm run check`, `npm run gallery`
  (look at it after touching a drawing). Dev: `?level=N&seed=S&round=R&auto` (`=wrong`, `=stop`, `&fast=4`), `?free`.
- Võlupliiats (`games/volupliiats/`): free drawing, no levels. Pictures are 2048×1536 points (or upright). `src/studio.js` = ink canvas, fingers (palm, pencil), bucket, stamps;
  `src/brushes.js` = strokes (tell `before()` the box first, undo copies those tiles: `src/history.js`). The magic: `src/shapes.js` finds the things on a 512-cell copy (what
  belongs together, painted background, drawn eyes, feet), `src/life.js` = how they move (`warp()` bends the ink, springs, always on the paper), `src/stage.js` cuts them out and
  gives them eyes, feet, wings, `src/painter.js` = WebGL or plain canvas (`?flat`). Album in IndexedDB `volupliiats` (`src/store.js`); stamps come from Kobras Klots' pictures
  (check this game after changing them). Sticker counts in `volupliiats.done` = ids of pictures, so nothing counts twice. `npm run check` (no page), `npm run build &&
  npm run playthrough` (every tool, hard case, album, failing storage, offline), `npm run shots`. Dev: `?auto=friends|scene|full|dot|…` (`&mode=swim`, `&stop`, `&fast=4`),
  `?start=egg`, `?paper=sea`, `?nostore`, `?fullstore`.
- Leia paar (`games/leia-paar/`): memory pairs, same build and style. Levels in `src/levels.js` (themes, pair count, more pairs
  than dealt; non-identical pairs: shadow, mother/baby, dots/numeral, colour/thing, animal/food, case); grid per screen in
  `src/grid.js`; stars by turns, never a fail. Dino and Frida card art copied from the books. `npm run check` deals and plays
  each level. Dev: `?level=N&auto`.
- Chrome's `DeviceOrientationEvent.requestPermission()` can answer "prompt"; both tilt games listen anyway (only "denied" counts as no).

## Sticker album (Kleebisealbum)
- Every book (halfway and the end) and game (every few levels) gives stickers, shown in the 🌟 tab on the landing page and
  stored in `localStorage["lastenurk.stickers"]`. Catalogue `site/stickers.js`: `at` = levels/days finished, `on: "read"` for
  books, `soon: true` hides an item, `read()` reads a game's own save so earlier progress is granted. Pictures are SVG in `ART`.
- A game imports `../../../site/stickers.js` + `sticker-kit.js` and calls `LastenurkStickers.progress(id, { done }, { quiet, lang, muted })`
  on load (quiet) and after each win; its vite.config allows `../../site` in `server.fs`. Books: `book.js` (`BOOK_IDS`).
- If a game's level count or save key changes, update its `at` values and `read()` in `site/stickers.js`.

## Testing in a browser
- Headless Chromium gets the real GPU with `GALLIUM_DRIVER=d3d12` and `--use-gl=angle --use-angle=gl-egl --ignore-gpu-blocklist`;
  both are exported in ~/.bashrc (`CHROMIUM_GPU_ARGS`), and the repo's Playwright tools pass `$CHROMIUM_GPU_ARGS` to `chromium.launch()`.

## Viewing on the user's Windows machine (WSL)
    cd /mnt/c && "/mnt/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" "<url or file://wsl.localhost/Ubuntu-24.04/...>"
