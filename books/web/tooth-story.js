// "Printsess Frida ja logisev hammas" — Frida's first wobbly tooth: it wobbles at breakfast, Ema and Isa explain,
// friends compare gaps at lasteaed, it comes out in the evening, the old "hiir, hiir" rhyme by the stove, and at night
// the hambahaldjas (tooth fairy) leaves a coin. Brushing teeth is the calm thread. The pictures are live 3D scenes:
// frida3d/frida-tooth.js, source in books/frida3d/ (tooth.js).
// The 3D camera moves by itself (camera: false); stickers [[text, colour, x%, y%, seconds when it pops]].
// `text` is Estonian, `en` the English shown when the reader picks EN. Media/narration: web/tooth/media/pNN.*, audio/<voice>/pNN.mp3

const TITLE = "Printsess Frida ja logisev hammas";
const TITLE_EN = "Princess Frida and the Wobbly Tooth";
const CHAPTER_CARD = 2.4;

const RHYME = "Hiir, hiir, võta mu luine hammas, anna mulle raudne hammas!";
const RHYME_EN = "Mouse, mouse, take my tooth of bone, give me a tooth of iron!";

const PAGES = [
  {
    scene: "cover",
    text: "Printsess Frida ja logisev hammas",
    en: "Princess Frida and the Wobbly Tooth",
    camera: false,
  },
  {
    scene: "apple",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul sõi Frida õuna. Krõmps! Äkki tundis ta suus midagi imelikku. Üks eesmine hammas liikus!",
    en: "In the morning Frida was eating an apple. Crunch! Suddenly something felt funny in her mouth. One of her front teeth was moving!",
    camera: false,
    stickers: [["KRÕMPS!", "#ff5c8a", 62, 18, 1.3]],
  },
  {
    scene: "show",
    text: "„Mu hammas logiseb!” ütles Frida. Uku tuli kohe vaatama. „Näita! Näita!” Frida tegi suu lahti: aaa! Hammas kõikus edasi ja tagasi.",
    en: "“My tooth is wobbly!” said Frida. Uku came straight over to look. “Show me! Show me!” Frida opened wide: aaah! The tooth wiggled back and forth.",
    camera: false,
  },
  {
    scene: "explain",
    text: "„See on piimahammas,” ütles ema. „Selle all kasvab suur hammas ja teeb endale ruumi.” „See ei tee palju haiget,” ütles isa. „Nii see käib, kui suureks kasvad.”",
    en: "“That’s a baby tooth,” said Mum. “A big tooth is growing underneath, making room for itself.” “It doesn’t hurt much,” said Dad. “That’s what happens when you grow up.”",
    camera: false,
  },
  {
    scene: "walk",
    chapter: { title: "Logi-logi!", en: "Wibble-wobble!", icon: "star" },
    text: "Lasteaeda minnes katsus Frida hammast keelega. Logi-logi! Hammas kõikus ja kõdistas natuke. Frida itsitas.",
    en: "On the way to kindergarten Frida kept touching the tooth with her tongue. Wibble-wobble! It wiggled and tickled a little. Frida giggled.",
    camera: false,
    stickers: [["LOGI-LOGI!", "#a66cff", 44, 16, 2.4]],
  },
  {
    scene: "friends",
    text: "Lasteaias näitas Frida sõpradele oma hammast. „Minul on juba auk!” naeris Mia. Lenna, Eliise ja Kertu katsusid oma hambaid. Kas need ka logisevad?",
    en: "At kindergarten Frida showed her friends her tooth. “I’ve already got a gap!” laughed Mia. Lenna, Eliise and Kertu felt their own teeth. Were they wobbly too?",
    camera: false,
  },
  {
    scene: "carrot",
    text: "Lõunaks oli porgand. Frida hammustas ettevaatlikult, suu küljega. Krõmps-krõmps! Logisev hammas jäi rahule.",
    en: "There were carrots for lunch. Frida bit carefully, with the side of her mouth. Crunch-crunch! The wobbly tooth was left in peace.",
    camera: false,
    stickers: [["KRÕMPS-KRÕMPS!", "#ff8a00", 74, 16, 1.8]],
  },
  {
    scene: "out",
    chapter: { title: "Õhtu", en: "Evening", icon: "heart" },
    text: "Õhtul sõi Frida võileiba. Äkki – plõks! Peos oli midagi pisikest ja valget. Hammas! „Oi!” ütles Frida. See ei teinudki haiget.",
    en: "In the evening Frida was eating a sandwich. Suddenly – pop! There was something tiny and white in her hand. Her tooth! “Oh!” said Frida. It didn’t even hurt.",
    camera: false,
    stickers: [["PLÕKS!", "#2f9bff", 46, 12, 3.8]],
  },
  {
    scene: "mirror",
    text: "Frida jooksis peegli juurde. Seal, kus enne oli hammas, oli nüüd auk! Frida naeris. Läbi augu sai isegi vilistada: fiu-fiuu!",
    en: "Frida ran to the mirror. Where the tooth had been, there was now a gap! Frida laughed. She could even whistle through it: tweet-tweet!",
    camera: false,
    stickers: [["FIU-FIUU!", "#ff5c8a", 80, 22, 6.8]],
  },
  {
    scene: "stove",
    chapter: { title: "Hiir, hiir", en: "Mouse, mouse", icon: "paw" },
    text: `Isa jutustas: „Vanasti viskasid lapsed hamba ahju taha ja hõikasid hiirele: ${RHYME}”`,
    en: `Dad told a story: “In the old days, children threw their tooth behind the stove and called to the mouse: ${RHYME_EN}”`,
    camera: false,
  },
  {
    scene: "rhyme",
    text: `Siis ütlesid kõik koos: „${RHYME}” Uku ka! Aga Frida pani oma hamba pisikesse karpi.`,
    en: `Then everyone said it together: “${RHYME_EN}” Uku too! But Frida put her tooth in a tiny box.`,
    camera: false,
  },
  {
    scene: "brush",
    text: "Enne magamaminekut pesid Frida ja Uku hambaid. Üles-alla, ringiratast. Augu ümber pesi Frida eriti õrnalt.",
    en: "Before bed Frida and Uku brushed their teeth. Up and down, round and round. Around the gap Frida brushed extra gently.",
    camera: false,
  },
  {
    scene: "pillow",
    text: "Voodis pani Frida hambakarbi padja alla. „See on hambahaldjale,” sosistas ta. Ema kustutas tule. Head ööd!",
    en: "In bed Frida put the tooth box under her pillow. “It’s for the tooth fairy,” she whispered. Mum turned off the light. Good night!",
    camera: false,
  },
  {
    scene: "fairy",
    chapter: { title: "Öö", en: "Night", icon: "moon" },
    text: "Öösel lendas aknast sisse pisike helendav haldjas. See oli hambahaldjas! Ta võttis vaikselt hamba ja jättis midagi asemele. Viuh!",
    en: "In the night a tiny glowing fairy flew in through the window. It was the tooth fairy! She quietly took the tooth and left something in its place. Whoosh!",
    camera: false,
    stickers: [["VIUH!", "#a66cff", 56, 18, 1.2]],
  },
  {
    scene: "coin",
    text: "Hommikul vaatas Frida kohe padja alla. Karbis oli läikiv münt ja pisike kiri: „Aitäh hamba eest! Pese hambaid hoolega!”",
    en: "In the morning Frida looked under her pillow straight away. In the box was a shiny coin and a tiny note: “Thank you for the tooth! Brush your teeth well!”",
    camera: false,
    stickers: [["JEE!", "#ff5c8a", 50, 14, 5.6]],
  },
  {
    scene: "newtooth",
    text: "Peeglis nägi Frida midagi uut: augus piilus juba suur hammas! „Vaata, Uku, ma kasvan!” naeris Frida.",
    en: "In the mirror Frida saw something new: a big tooth was already peeking into the gap! “Look, Uku, I’m growing!” laughed Frida.",
    camera: false,
    stickers: [["VAU!", "#ffb000", 84, 20, 2.4]],
  },
  {
    scene: "end",
    text: "Lõpp",
    en: "The End",
    camera: false,
  },
];

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "tooth/", stage3d: "tooth", voices: { female: "evelin", male: "joonas" } };
