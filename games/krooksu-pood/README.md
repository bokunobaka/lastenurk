# Krooksu pood

A shop game about money for ages 4–6. Krooks the frog keeps a shop. A customer wants a thing with a price; the child pays with
1 € and 2 € coins and a 5 € note from the purse: drag the money onto the counter, or tap it (tap again to take it back). Next to the
price there is one ring for each euro, and the money fills the rings (a 2 € coin fills two), so it can be solved by counting. When it is
exactly right the customer gets the thing and something funny happens: the hat slides over the eyes, the balloon lifts the customer out
of the shop, it rains on Krooks only. Five or six customers make a level. 25 levels:

- **1–4** prices 1–6: only 1 € coins, only 2 €, then both
- **5, 13** which thing costs more or less (the bubble shows a big or a small pile of money)
- **6, 17** two customers want the same thing and share one purse: pay in one way, then in another
- **7–8, 10** the 5 € note, prices up to 10
- **9, 16, 24** pay with exactly as many pieces as there are places on the counter
- **11, 20** which of three things can be bought with the money in the purse
- **12, 15, 23** two things at once, up to 15 together
- **14, 21** a small purse where only one choice of money comes out right
- **18, 22** change: the customer pays with 5 €, the child gives back the rest
- **19** prices 10–13; **25** a bit of everything

- 5 € is drawn as a small note, because there is no 5 € coin. The colours of the coins follow the real ones. Everything also shows its value as dots.
- Too much money is no fail: Krooks shakes his head and something must be taken back. Stars per level: 3 with at most two slips, 2 with
  up to six, else 1 (saved in the browser as `krooksu-pood.best`).
- 💡 shows a hand that moves the next piece of money (or takes back one that is in the way). After two slips with a customer it glows.
- No reading needed; the short texts are for the grown-up. No voice, sounds are Web Audio. Works offline once loaded (service worker).

## Commands

    npm install
    npm run dev        # ?level=12 opens a level, &seed=5 fixes its rounds, &round=3 starts at the third customer, &auto plays by itself
                       # (&auto=wrong slips first, &auto=stop stays on the win card), &fast=4 hurries
    npm run build      # dist/, relative paths
    npm run check      # every round of every level: it can be paid in the way the level is about, one answer where one is expected
    npm run gallery    # draws the money, things and customers into gallery.png (uses the Playwright in books/)

## Files

    src/levels.js    the levels, written out as "price:money in the purse", their dealing, and the solver (hints and check)
    src/goods.js     the things and customers (pictures from ../kobras-klots, ../tahejaht, ../leia-paar) and what happens with each thing
    src/art.js       Krooks, money, price tags, the shop
    src/main.js      screens, layout, moving money, rings, hints, the funny ends (gag())
    src/sound.js, src/i18n.js      Web Audio sounds, texts
