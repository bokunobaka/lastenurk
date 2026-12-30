# Frida riidekapp

A dress-up game for ages 4–6. Princess Frida and Rex the dinosaur need clothes; the child drags or taps them from the wardrobe. 24 levels:

- **place**: the picture shows where we are (rain, snow, beach, bedtime, a ball, baking, cycling, the doctor's, a city that needs a hero): what do we wear?
- **copy**: put on the same clothes as in the photo; the others differ in colour, pattern or kind. **memory**: the photo turns over (tap it to peek)
- **pair**: one sock, boot or mitten is on, find the other one
- **rule**: find everything red, everything with dots …
- **order**: everything goes on, but socks before boots and the jumper before the coat

A wrong thing is tried on for a moment, with a shiver, a "phew" or a giggle, and goes back to the wardrobe. The dashed circles show how many things are
needed. Stars per level: 3 with at most two slips, 2 with up to six, else 1 (saved in the browser as `frida-riidekapp.best`). 💡 shows the next thing.

**Free dress-up**: Frida and Rex together, 50 things in 8 colours and 5 patterns, 10 places, 🎲 a surprise outfit, 💃 a dance, 📷 a photo for the album (the last 12;
tapping one puts those clothes on again, ✕ twice deletes it). Tapping something on the doll takes it off.

No voice; all sounds are made with Web Audio. Works offline once loaded (service worker).

## Commands

    npm install
    npm run dev        # ?level=12 opens a level, &seed=5 fixes its chance, &round=2 the second round, &auto plays by itself
                       # (&auto=wrong is wrong once in every round, &auto=stop stays on the win card), &fast=4 hurries; ?free
    npm run build      # dist/, relative paths
    npm run check      # clothes, places and every level over 400 random seeds
    npm run gallery    # draws both dolls in everything into gallery.png (uses the Playwright in books/)

## Files

    src/wear.js      what there is to wear: slot, colour, names, who; put(); the pages of the wardrobe
    src/clothes.js   its drawings, layer by layer, and the patterns
    src/dolls.js     Frida and Rex, their moods, putting body and clothes together
    src/places.js    the backgrounds
    src/levels.js    the levels, what suits a place, what goes on first, makeRounds()
    src/main.js      screens, dragging, trying on, hints, free dress-up, album
    src/sound.js, src/i18n.js      Web Audio sounds, texts
