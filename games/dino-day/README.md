# Dino Day (Dinopäev)

A gentle 3D browser game for ages 4-6, built with three.js + Vite. Same idea as
[Princess Day](https://github.com/bokunobaka/princess-day), but in a world of dinosaurs. No reading needed:
quests are shown as pictures, friends speak their lines, and nothing can be lost or failed.

    npm install
    npm run dev       # open the printed URL (also reachable from a tablet on the same Wi-Fi)
    npm run build     # production build in dist/ (relative paths, host it from any folder)

**Play it:** https://bokunobaka.github.io/dino-day/ (published by GitHub Pages; every push to `main`
rebuilds and redeploys it via `.github/workflows/pages.yml`, about a minute).

The dinosaurs and the scenery are Blender models shared with the 3D Rex books (`../../books/rex3d/blender`), about 2 MB in all.
Progress (finished days, colours and hats, eggs, pet, sound setting) is kept in localStorage.

## How to move

Two ways, and they work together (change it in the parent corner: *Both / Tap / Joystick*):

- **Tap** the ground to walk there, or tap a thing to walk to it and use it.
- **Hold and drag** anywhere to get a floating joystick: drag *up* to walk away from the camera, *down* to come back,
  left and right to turn. The further you drag, the faster you go. Let go to stop.

## Language

Estonian by default. Add `?lang=en` for English (the choice is remembered; `?lang=et` switches back).
All words live in `src/i18n.js` as `[estonian, english]` pairs. Estonian lines are recorded; English ones use
the device's voice, and if it has none the game shows the subtitle only.

## Voice (recorded Estonian)

Every Estonian line is recorded by two storytellers from jutusta.ee, **Evelin** and **Joonas**. The 👩/👨 button on the title
screen (and the parent corner) changes them; the choice (`localStorage["lastenurk.voice"]`) is shared with the picture books.
Clips are in `public/voice/et/<evelin|joonas>/<id>.mp3`, found by a hash of the exact line text, with their lengths in
`manifest.json`. A line without a clip is a subtitle only. So editing a line in `src/i18n.js` means recording it again, in both voices:

    node tools/voice-lines.mjs > lines.json      # every spoken line with its id
    node tools/voice-lines.mjs --check           # lines without a clip, and clips no line uses
    # record each line as <id>.wav in one folder per voice (silence at the ends does not matter), then:
    node tools/wav-to-mp3.mjs <folder> evelin    # writes the MP3s, equally loud, and manifest.json
    node tools/wav-to-mp3.mjs <folder> joonas

`say(text)` in `src/speech.js` speaks at once; `sayNext(text, valid)` waits until the line being spoken is over (the next hint, a new prize).

## The sixteen days

| Day | Place | What happens |
| --- | --- | --- |
| 1 Egg Day | fern meadow | find 3 lost eggs, take them to the nest of Bruuno's mum, tap them so they hatch |
| 2 Wake-up Day | home cave | pick a colour and hat at the puddle, wake 3 sleepy friends, parade into the sunshine |
| 3 Stew Day | stone kitchen | find a fern, a berry and a mushroom, stir the pot, cook it on the fire, fill 6 bowls |
| 4 Picnic Day | meadow | invite 3 friends, seat them on the blanket, serve each the food they like |
| 5 Volcano Party | night under the volcano | light 3 torches, invite 4 friends, stomp the glowing footprints, the volcano erupts fireworks |
| 6 Fossil Day | badlands dig site | dig up 3 bones, brush them clean, put the skeleton together |
| 7 Birthday | party clearing | gather balloons, find presents, light the candles, sing happy birthday to Bruuno |
| 8 Jungle Run | thick jungle | find 3 amber stones, roll the boulder gate away, run to the sunny nest; friendly raptors only want hugs |
| 9 Snow Day | snowy valley | roll up a snow dino, dress it, give presents to the shivering friends |
| 10 Waterhole Day | the waterhole | find floaty toys, jump in (friends too), serve everyone a drink |
| 11 Sea Floor | prehistoric sea | open clams for pearls, befriend 3 sea reptiles, open the treasure chest |
| 12 Farm Day | the dino farm | pick leaves, feed the hungry long-neck, lead 3 babies to their pen |
| 13 Band Day | open-air stage | find 3 instruments, stomp the glowing drums, play on stage |
| 14 Circus Day | the dino circus | gather balls, walk the log over the lava stream, send Tipi through the fiery hoop |
| 15 Camping Day | campsite at dusk | find firewood, light the campfire, toast marshmallows for friends |
| 16 Ice Day | frozen lake | glide on slippery ice, gather snowflakes, spin on the star, skate with friends |

Days unlock in order; finished days can be replayed from the title screen or the signpost in the valley.

## Beyond the days

- **Dino Valley** is home: a pet cave, three egg nests (lay an egg, keep it warm, and after a few days of play it
  hatches into a baby dino), a photo spot (photos are kept in the fossil book), the colour-and-hat puddle,
  the fossil book, the day signpost, a pterodactyl perch and a stomp pad.
- **Mini-games** from the valley: a pterodactyl flight over the land (steer by dragging or tapping) and a footprint-memory
  stomp party.
- **A baby dino pet** (picked and named on first play) follows along and cheers when quests are done.
- **Rewards:** each finished day (and mini-game) unlocks a body colour or a hat. 14 colours, 12 hats.
- **Parent corner:** hold the gear button for about a second: language, volume, movement style (tap / joystick / both),
  back to the valley or title, start over.
- **Offline:** the built game installs on a tablet ("Add to Home Screen") and then works without Wi-Fi (service worker
  generated at build time).

Dev shortcuts: `?day=3` starts a day directly (`101` pterodactyl flight, `102` stomp party), `?unlock` unlocks all days,
`?area=jungle` previews a place. `/gallery.html` (dev server only) shows every dinosaur and hat.

Robot checks (they start their own server and use the Playwright in `../../books/`; output goes to `out/`):
`npm run playthrough` plays all 16 days, both mini-games and every valley station and exits with 1 when something is broken
or cannot be reached (`-- --days 3,8` some days, `--real 3` with real mouse taps, `--headed`). `npm run shots` takes screenshots
of every place, day and panel in three screen sizes with contact sheets, and prints triangles, draw calls and frame time per
place (`-- --areas valley --days 1 --out before`).

## Code map

- `src/game.js` core: input (tap + joystick), camera, areas, quest progress, followers, wardrobe
- `src/assets.js` loads `src/assets/cast.glb` (dinosaurs with bones, palettes in `cast.json`) and `world.glb` (166 props)
- `src/dinos.js` the `Dino` friends and the player, `animator.js` poses and moods, `skins.js` 14 patterned colours, `hats.js` 12 hats
- `src/world.js` renderer, light moods, sky and picture quality that follows the device's speed (`?quality=0..5` fixes it)
- `src/play.js` jump / roar / dance, toys sprinkled in every place, the hidden mouse, Bruuno's slide and the valley's neighbours
- `src/days/` one file per day (steps + behaviour), `party.js` shared finales; add a day by adding a file and listing it in `index.js`
- `src/areas/` the places; `util.js` has the ground, water, weather and butterflies
- `src/scenery.js` a `make...()` for every plant, rock, food, toy... and `bake()` which merges static scenery into a few draw calls
- `src/fx.js` particles; `src/ui.js`, `icons.js` HUD, title, wardrobe, tray; `src/audio.js` synthesized sounds, dino calls and music

`gallery.html` (dev server) shows every dinosaur, skin and hat: `?show=species|babies|skins|hats&mode=dance`.

## Models

In `books/rex3d/` (needs Blender): `npm run game:cast` after changing `blender/dinos.py` or `friends.py` (the seven dinosaurs
only the game has), `npm run game:world` after changing `blender/props.py` or `gameprops.py`. Each writes its file into
`src/assets/`. Recolouring uses the vertex attribute `_ZONE` (how much main, accent and belly colour a vertex has).
Tablet budget per place, with shadows: 350,000 triangles and 220 draw calls (`npm run shots` prints it).

## Testing on a GPU (WSL2 + NVIDIA)

A software-rendered browser is far too slow for a 3D game. With WSL2 and an NVIDIA card, start Chrome on the GPU and
point your automation at it (checked with `WEBGL_debug_renderer_info`, which should name the NVIDIA card, not SwiftShader):

    MESA_D3D12_DEFAULT_ADAPTER_NAME=NVIDIA GALLIUM_DRIVER=d3d12 LD_LIBRARY_PATH=/usr/lib/wsl/lib \
      chrome --remote-debugging-port=9222 --no-sandbox --ignore-gpu-blocklist --enable-gpu-rasterization \
             --use-gl=angle --use-angle=gl-egl

`window.__game` is exposed, so a script can drive a whole day by running the enabled items in `__game.items`;
every day and both mini-games were played through that way (60 fps in every place on a GTX 1080 Ti).

## Credits

Everything (dinosaurs, scenery, sounds) is made in code; there are no third-party assets.
Built on the structure of Princess Day.
