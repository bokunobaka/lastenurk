// "Printsess Frida rannas" — Frida's family day at the seaside. The pictures are live 3D scenes:
// frida3d/frida-beach.js, source in books/frida3d/ (beach.js, the beach itself in seaside.js).
// The 3D camera moves by itself (camera: false); stickers [[text, colour, x%, y%, seconds when it pops]].
// `text` is Estonian, `en` the English shown when the reader picks EN. Media/narration: web/beach/media/pNN.*, audio/<voice>/pNN.mp3

const TITLE = "Printsess Frida rannas";
const TITLE_EN = "Princess Frida at the Beach";
const CHAPTER_CARD = 2.4;

const PAGES = [
  {
    scene: "cover",
    text: "Printsess Frida rannas",
    en: "Princess Frida at the Beach",
    camera: false,
  },
  {
    scene: "wake",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul paistis päike eriti soojalt. „Täna läheme randa!” hüüdis Frida ja hüppas voodist välja.",
    en: "In the morning the sun shone extra warm. “Today we’re going to the beach!” shouted Frida and jumped out of bed.",
    camera: false,
    stickers: [],
  },
  {
    scene: "pack",
    text: "Ema pakkis kotti rätikud ja päikesekreemi. Isa võttis kaasa labidad, ämbrid ja suure täispuhutava rõnga.",
    en: "Mum packed towels and sun cream. Dad brought spades, buckets and a big inflatable ring.",
    camera: false,
  },
  {
    scene: "arrive",
    chapter: { title: "Rand", en: "The beach", icon: "wave" },
    text: "Rannas oli liiv soe ja meri sinine. Uku jooksis paljajalu ja kilkas: „Liiv kõdistab!”",
    en: "At the beach the sand was warm and the sea was blue. Uku ran barefoot and squealed: “The sand tickles!”",
    camera: false,
  },
  {
    scene: "suncream",
    text: "Kõigepealt määris ema kõigile päikesekreemi. Ka ninaotsale! Nüüd ei saa päike nahka kõrvetada.",
    en: "First Mum put sun cream on everyone. Even on the tip of the nose! Now the sun can’t burn their skin.",
    camera: false,
  },
  {
    scene: "sandcastle",
    text: "Frida ja isa ehitasid suure liivalossi. Sellel olid tornid, müür ja vallikraav. Kõige kõrgemas tornis lehvis lipp.",
    en: "Frida and Dad built a big sandcastle. It had towers, a wall and a moat. A flag waved on the tallest tower.",
    camera: false,
  },
  {
    scene: "wave",
    text: "Siis tuli suur laine – plärts! Loss sai märjaks ja vajus kokku. Frida naeris: „Ehitame uue!”",
    en: "Then a big wave came – splat! The castle got wet and slumped down. Frida laughed: “Let’s build a new one!”",
    camera: false,
    stickers: [["PLÄRTS!", "#2f9bff", 66, 18, 3.4]],
  },
  {
    scene: "crab",
    text: "Kivi alt tuli välja väike punane krabi. Ta kõndis külg ees! Uku proovis ka külg ees kõndida ja kukkus pehmesse liiva.",
    en: "A little red crab came out from under a rock. It walked sideways! Uku tried walking sideways too and fell into the soft sand.",
    camera: false,
  },
  {
    scene: "swim",
    chapter: { title: "Vees", en: "In the water", icon: "wave" },
    text: "Frida läks koos isaga vette. Ta hoidis kõvasti rõngast kinni ja sulistas jalgadega: sulpsti-sulpsti!",
    en: "Frida went into the water with Dad. She held on tight to the ring and kicked her legs: splosh-splosh!",
    camera: false,
    stickers: [["SULPSTI!", "#2f9bff", 30, 18, 2.4]],
  },
  {
    scene: "buried",
    text: "Uku tahtis liiva sisse peitu minna. Ema kattis ta liivaga kuni kaelani. Välja paistis ainult naerev nägu!",
    en: "Uku wanted to hide in the sand. Mum covered him with sand right up to his neck. Only his laughing face peeked out!",
    camera: false,
  },
  {
    scene: "lunch",
    chapter: { title: "Lõunaaeg", en: "Lunchtime", icon: "bowl" },
    text: "Lõunaks sõid nad päikesevarju all võileibu. Üks julge kajakas tuli lähemale: „Kää-kää!” Aga Frida hoidis võileiba kõvasti kinni.",
    en: "For lunch they ate sandwiches under the sunshade. A cheeky seagull came closer: “Squawk!” But Frida held on tight to her sandwich.",
    camera: false,
    stickers: [["KÄÄ-KÄÄ!", "#ff8a00", 76, 16, 5.3]],
  },
  {
    scene: "shells",
    text: "Pärast sööki korjasid Frida ja Uku karpe ja siledaid kivikesi. Kõige ilusam karp oli roosa nagu Frida kleit.",
    en: "After eating, Frida and Uku collected shells and smooth pebbles. The prettiest shell was pink like Frida’s dress.",
    camera: false,
  },
  {
    scene: "icecream",
    text: "Rannakioskist sai jäätist. See sulas nii kiiresti, et pidi ruttu limpsima. Limps-limps!",
    en: "They got ice cream from the beach kiosk. It melted so fast that they had to lick it quickly. Lick-lick!",
    camera: false,
    stickers: [["LIMPS-LIMPS!", "#ff5c8a", 45, 14, 4.6]],
  },
  {
    scene: "sunset",
    chapter: { title: "Õhtu", en: "Evening", icon: "moon" },
    text: "Õhtul läks päike punaseks ja vajus vaikselt merre. „Head ööd, meri!” lehvitas Frida.",
    en: "In the evening the sun turned red and slowly sank into the sea. “Good night, sea!” waved Frida.",
    camera: false,
  },
  {
    scene: "bedtime",
    text: "Kodus voodis jäi Frida kohe magama. Unes kuulis ta veel lainete kohinat. Head ööd!",
    en: "At home in bed Frida fell asleep straight away. In her dreams she could still hear the waves. Good night!",
    camera: false,
  },
  {
    scene: "end",
    text: "Lõpp",
    en: "The End",
    camera: false,
  },
];

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "beach/", stage3d: "beach", voices: { female: "evelin", male: "joonas" } };
