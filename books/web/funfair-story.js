// "Printsess Frida lõbustuspargis" — Frida's family day at the funfair. The pictures are live 3D scenes:
// frida3d/frida-funfair.js, source in books/frida3d/ (funfair.js).
// The 3D camera moves by itself (camera: false); stickers [[text, colour, x%, y%, seconds when it pops]].
// `text` is Estonian, `en` the English shown when the reader picks EN. Media/narration: web/funfair/media/pNN.*, audio/<voice>/pNN.mp3

const TITLE = "Printsess Frida lõbustuspargis";
const TITLE_EN = "Princess Frida at the Funfair";
const CHAPTER_CARD = 2.4;

const PAGES = [
  {
    scene: "cover",
    text: "Printsess Frida lõbustuspargis",
    en: "Princess Frida at the Funfair",
    camera: false,
  },
  {
    scene: "wake",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul ütles isa: „Täna on üllatus! Me läheme lõbustusparki!” Frida ja Uku hüppasid rõõmust.",
    en: "In the morning Dad said: “Today there’s a surprise! We’re going to the funfair!” Frida and Uku jumped for joy.",
    camera: false,
    stickers: [],
  },
  {
    scene: "arrive",
    chapter: { title: "Lõbustuspark", en: "The funfair", icon: "star" },
    text: "Lõbustuspargis mängis muusika ja vilkusid tuled. Igal pool oli nii palju vaadata!",
    en: "At the funfair music was playing and lights were flashing. There was so much to see everywhere!",
    camera: false,
  },
  {
    scene: "carousel",
    text: "Kõigepealt sõitsid nad karusselliga. Frida istus valge hobuse selga ja Uku kollase lõvi selga. Ringiratast, ringiratast!",
    en: "First they rode the carousel. Frida sat on a white horse and Uku on a yellow lion. Round and round and round!",
    camera: false,
  },
  {
    scene: "teacups",
    text: "Siis keerlesid nad suurte teetasside sees. Isa keeras rooli ja tass pöörles – vurr-vurr! Pea hakkas natuke ringi käima.",
    en: "Then they spun round in big teacups. Dad turned the wheel and the cup spun – whirr-whirr! Their heads felt a little dizzy.",
    camera: false,
    stickers: [["VURR-VURR!", "#a66cff", 72, 16, 3.2]],
  },
  {
    scene: "bumpercars",
    text: "Põrkautodes sõitsid Frida ja ema koos. Põmm! Isa ja Uku sõitsid neile pehmelt otsa. Kõik naersid.",
    en: "Frida and Mum drove a bumper car together. Boom! Dad and Uku bumped into them gently. Everyone laughed.",
    camera: false,
    stickers: [["PÕMM!", "#ff5c8a", 50, 22, 3.1]],
  },
  {
    scene: "ducks",
    text: "Mängutelgis sai õngega parte püüda. Uku püüdis kollase pardi ja võitis auhinna – väikese kaisukaru!",
    en: "In the games tent you could catch ducks with a fishing rod. Uku caught a yellow duck and won a prize – a little teddy bear!",
    camera: false,
  },
  {
    scene: "candyfloss",
    chapter: { title: "Maiustus", en: "A treat", icon: "bowl" },
    text: "Siis osteti suhkruvatti. See oli roosa ja pehme nagu pilv. Fridal ja Ukul jäid ninad kleepuvaks!",
    en: "Then they bought candyfloss. It was pink and soft like a cloud. Frida’s and Uku’s noses got all sticky!",
    camera: false,
  },
  {
    scene: "bigwheel",
    chapter: { title: "Kõrgel", en: "Up high", icon: "star" },
    text: "Vaateratas viis nad kõrgele-kõrgele. Üleval nägid nad kogu parki ja kaugel isegi Frida lossi!",
    en: "The big wheel took them high, high up. From the top they could see the whole park, and far away even Frida’s castle!",
    camera: false,
  },
  {
    scene: "coaster",
    text: "Siis sõitsid Frida ja isa väikese ameerika mäega. Üles-üles ja siis alla – viuh! „Veel!” hüüdis Frida. Uku oli veel liiga väike ja vaatas emaga alt.",
    en: "Then Frida and Dad rode the little rollercoaster. Up, up and then down – whoosh! “Again!” shouted Frida. Uku was still too small and watched with Mum.",
    camera: false,
    stickers: [["VIUH!", "#2f9bff", 58, 18, 5.2]],
  },
  {
    scene: "mirrors",
    text: "Peeglimajas olid naljakad peeglid. Ühes oli Frida pikk ja peenike, teises lai ja ümmargune. Hihii!",
    en: "In the house of mirrors there were funny mirrors. In one Frida was tall and thin, in another wide and round. Hee-hee!",
    camera: false,
    stickers: [["HIHII!", "#ff5c8a", 50, 14, 2.4]],
  },
  {
    scene: "balloons",
    text: "Igaüks sai ühe õhupalli. Uku õhupall tahtis ära lennata, aga isa sai sellest viimasel hetkel kinni!",
    en: "Everyone got a balloon. Uku’s balloon tried to fly away, but Dad caught it just in time!",
    camera: false,
  },
  {
    scene: "lights",
    chapter: { title: "Õhtu", en: "Evening", icon: "moon" },
    text: "Õhtul süttisid pargis tuhanded tuled. Vaateratas helkis nagu suur täht. „Aitäh, isa! See oli parim päev!” ütles Frida.",
    en: "In the evening thousands of lights came on in the park. The big wheel sparkled like a big star. “Thank you, Dad! This was the best day!” said Frida.",
    camera: false,
  },
  {
    scene: "bedtime",
    text: "Voodis kallistas Uku oma uut kaisukaru. Frida sulges silmad ja tundis, kuidas karussell unes ikka veel ringi käis. Head ööd!",
    en: "In bed Uku hugged his new teddy. Frida closed her eyes and felt the carousel still going round in her dreams. Good night!",
    camera: false,
  },
  {
    scene: "end",
    text: "Lõpp",
    en: "The End",
    camera: false,
  },
];

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "funfair/", stage3d: "funfair", voices: { female: "evelin", male: "joonas" } };
