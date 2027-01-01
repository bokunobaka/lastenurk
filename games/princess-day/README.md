# Princess Day (Printsessi päev)

A gentle 3D browser game for ages 4-6, built with three.js + Vite. No reading needed:
quests are shown as pictures, friends speak their lines, and nothing can be lost or failed.

    npm install
    npm run dev       # open the printed URL (also reachable from a tablet on the same Wi-Fi)
    npm run build     # production build in dist/ (relative paths, host it from any folder)

**Play it:** https://bokunobaka.github.io/princess-day/ (published by GitHub Pages; every push to `main`
rebuilds and redeploys it via `.github/workflows/pages.yml`, about a minute).

Two ways to move, and they work together (change it in the parent corner: *Both / Tap / Joystick*):

- **Tap** the ground to walk there; tap things to pick them up, talk to them, or use them.
- **Hold and drag** anywhere to get a floating joystick: drag *up* to walk away from the camera, *down* to come back,
  left and right to turn. The further you drag, the faster you go. Let go to stop.

Progress (finished days, outfit, sound setting) is kept in localStorage.

## Language

Estonian by default. Add `?lang=en` for English (the choice is remembered; `?lang=et` switches back).
All words live in `src/i18n.js`. Estonian lines are recorded; English ones use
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
| 1 Garden Day | garden | pick 3 pink flowers, find the hidden teapot, tea party with Teddy |
| 2 Dress-up Day | bedroom | choose a dress and crown, wake 3 sleepy friends, parade into the garden |
| 3 Kitchen Day | kitchen | find ingredients, stir, bake, decorate 6 cupcakes |
| 4 Tea Party Day | garden | invite 3 friends, seat them, serve each the treat they like |
| 5 Royal Ball | ballroom | light candles, invite friends, step on glowing tiles to dance, fireworks |
| 6 Halloween | spooky night garden | find 3 pumpkins, pick a witch or cat costume, trick-or-treat at 3 cottages |
| 7 Birthday | party room | gather balloons, find presents, light the candles, sing happy birthday to Mõmmi |
| 8 Zombie Escape | graveyard | find 3 keys, open the gate, run into the light; friendly zombies only want hugs |
| 9 Christmas | snowy garden | hang ornaments on the tree, build a snowman, give presents to friends |
| 10 Pool Day | pool deck | find pool toys, jump in (friends too), serve everyone a drink |
| 11 Mermaid Day | under the sea | open clams for pearls, befriend three little fish, open the treasure chest |
| 12 Farm Day | farm | collect eggs, milk the cow, lead chicks to the coop |
| 13 Ballet Day | ballet studio | find shoes, tutu and ribbon, dance on glowing marks, perform on stage |
| 14 Circus Day | circus ring | gather juggling balls, walk the balance beam, send the lion through the hoop |
| 15 Camping Day | campsite at dusk | find firewood, light the campfire, toast marshmallows for friends |
| 16 Ice Skating Day | ice rink | glide on slippery ice, gather snowflakes, spin on the star, skate with friends |

Days unlock in order; finished days can be replayed from the title screen or the palace signpost.

## Beyond the days

- **The palace garden** is home: a pet house, flower beds (plant, water, and the flowers grow as days are played),
  a photo booth (photos are kept in the sticker book), a dress-up mirror, the sticker book, the day map, a stable and a dance pavilion.
- **Mini-games** from the palace: a unicorn ride over a rainbow road (steer by tapping) and a dance-memory game.
- **A pet friend** (picked and named on first play) follows her everywhere and cheers when quests are done.
- **Rewards:** each finished day (and mini-game) unlocks a dress or a crown in the wardrobe.
- **Parent corner:** hold the gear button for about a second: language (Estonian/English), volume, back to the palace or title, start over.
- **Offline:** the built game installs on a tablet ("Add to Home Screen") and then works without Wi-Fi (service worker generated at build time).
Dev shortcuts: `?day=3` starts a day directly, `?unlock` unlocks all days, `?area=kitchen` previews a room.

## Code map

- `src/game.js` core: input, camera, areas, quest progress, followers, wardrobe
- `src/days/` one file per day (steps + behaviour); add a day by adding a file and listing it in `index.js`
- `src/areas/` the places: garden, palace, rooms, sea, farm, rink...
- `src/models.js` procedural princess (dress/crown outfits), Teddy, flowers, tea set
- `src/assets.js` glTF loading + animated animal friends; `src/ui.js` HUD, title, wardrobe, tray
- `src/speech.js` spoken lines: recorded clips (Estonian), the device's voice (English), the subtitle

## Credits

3D models by [Kenney](https://kenney.nl) (Cube Pets, Food Kit, Furniture Kit, Graveyard Kit, Holiday Kit), CC0 licensed.
The unicorn, princess, Teddy, houses, pool and other props are built from shapes in code.
Licence files are in `public/models/*/`.
