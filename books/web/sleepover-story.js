// "Printsess Frida ööbib Mia juures" — Frida's first night away from home. Same engine as the other books (book.js + motion.js);
// the pictures are live three.js scenes from frida3d/frida-sleepover.js (source: books/frida3d/src/sleepover.js).

const TITLE = "Printsess Frida ööbib Mia juures";
const TITLE_EN = "Princess Frida Sleeps Over at Mia’s";
const CHAPTER_CARD = 2.4;

const PAGES = [
  { scene: "cover", text: "Printsess Frida ööbib Mia juures", en: "Princess Frida Sleeps Over at Mia’s", particles: "star" },
  {
    scene: "invite",
    chapter: { title: "Mia kutse", en: "Mia’s Invitation", icon: "heart" },
    text: "„Frida, tule täna minu juurde ööseks!” hüüdis Mia. Ööseks? Terveks ööks? Frida ei olnud veel kunagi mujal maganud. „Jaa!” hüüdis ta.",
    en: "“Frida, come and sleep over at my house tonight!” called Mia. Sleep over? The whole night? Frida had never slept away from home before. “Yes!” she cried.",
    particles: "petal",
    stickers: [["JEE!", "#ff5c8a", 24, 20, 6.2]],
  },
  {
    scene: "pack",
    text: "Frida pakkis kohvri. Hopp, pidžaama! Hopp, sussid! Hopp, hambahari! „Nüüd on kõik olemas,” ütles Frida. Kas ikka on?",
    en: "Frida packed her suitcase. Hop, pyjamas! Hop, slippers! Hop, toothbrush! “Now I have everything,” said Frida. Are you sure?",
    particles: "bokeh",
    stickers: [["HOPP!", "#8e44ff", 24, 20, 2.0]],
  },
  {
    scene: "uku",
    text: "Frida tahtis kohvri kinni panna. Aga kohver itsitas! Seal sees istus väike vend Uku. „Mina tulen ka ööseks!” ütles Uku.",
    en: "Frida wanted to close the suitcase. But the suitcase giggled! In it sat her little brother Uku. “I’m sleeping over too!” said Uku.",
    particles: "bokeh",
    stickers: [["HIHII!", "#2f9bff", 24, 20, 1.4]],
  },
  {
    scene: "signal",
    text: "„Ema, aga kui ma sind igatsen?” küsis Frida. Emal oli plaan. „Vaata õhtul lossi poole. Ma vilgutan sulle lampi kolm korda: head – ööd – Frida!”",
    en: "“Mum, but what if I miss you?” asked Frida. Mum had a plan. “Look towards the castle in the evening. I’ll blink the lamp for you three times: good – night – Frida!”",
    particles: "bokeh",
  },
  {
    scene: "road",
    chapter: { title: "Teele!", en: "Off We Go!", icon: "case" },
    text: "Põrr-põrr-põrr, veeres kohver mööda teed. Fridal oli kõhus imelik tunne. Natuke rõõmus ja natuke kõhe.",
    en: "Rumble-rumble-rumble, rolled the suitcase along the road. Frida had a funny feeling in her tummy. A little bit happy and a little bit nervous.",
    particles: "petal",
    stickers: [["PÕRR-PÕRR!", "#a66cff", 24, 20, 1.2]],
  },
  {
    scene: "hug",
    text: "„Head aega, ema!” ütles Frida. Üks kalli. Siis veel üks kalli. Ja siis veel üks päris viimane kalli! Ema lehvitas ja läks koju.",
    en: "“Goodbye, Mum!” said Frida. One hug. Then one more hug. And then one very, very last hug! Mum waved and went home.",
    particles: "petal",
  },
  {
    scene: "supper",
    chapter: { title: "Mia kodus", en: "At Mia’s House", icon: "house" },
    text: "Õhtusöögiks olid spagetid. Frida imes ühte pikka spagetti. Mia imes ka. Lürps-lürps-lürps … tonks! See oli üks ja sama spagett!",
    en: "There was spaghetti for supper. Frida sucked in one long string. Mia sucked one in too. Slurp-slurp-slurp … bonk! It was the very same string!",
    particles: "bokeh",
    stickers: [["LÜRPS!", "#ff8a00", 24, 20, 2.2], ["TONKS!", "#ff5c8a", 76, 20, 6.4]],
  },
  {
    scene: "wash",
    text: "Mia juures oli kõik natuke teistmoodi. Kraan oli nagu kala! Ja hambapasta maitses nagu maasikas. „Meil kodus on piparmünt,” ütles Frida.",
    en: "At Mia’s house everything was a little bit different. The tap was a fish! And the toothpaste tasted of strawberry. “At home we have peppermint,” said Frida.",
    particles: "bubble",
  },
  {
    scene: "pillows",
    chapter: { title: "Padjasõda", en: "Pillow Fight", icon: "star" },
    text: "Viuh! Mats! Viuh! Mats! Algas padjasõda. Üks padi läks katki ja suled lendasid ringi nagu lumi.",
    en: "Whoosh! Thump! Whoosh! Thump! The pillow fight began. One pillow burst, and the feathers flew around like snow.",
    particles: "bokeh",
    stickers: [["VIUH!", "#2f9bff", 24, 20, 1.6], ["MATS!", "#ff5c8a", 76, 20, 2.8]],
  },
  {
    scene: "fort",
    text: "„Ehitame onni!” ütles Mia. Nad võtsid tekid, padjad ja kaks harjavart. Sellest tuli maailma kõige parem onn.",
    en: "“Let’s build a den!” said Mia. They took blankets, pillows and two broomsticks. It became the best den in the whole world.",
    particles: "firefly",
  },
  {
    scene: "shadow",
    text: "Onnis oli hämar. Frida tegi taskulambiga varju: jänes! Mia tegi varju: lind! Ja siis tuli üks väga suur vari. Suured kõrvad. Pikad vurrud. Kes see on?",
    en: "It was dim in the den. Frida made a shadow with the torch: a rabbit! Mia made a shadow: a bird! And then came one very big shadow. Big ears. Long whiskers. Who is that?",
    particles: "firefly",
    stickers: [["OI!", "#8e44ff", 24, 20, 8.6]],
  },
  {
    scene: "nurru",
    text: "„Näu!” See oli Mia kass Nurru. Väikesel kassil oli lihtsalt väga suur vari! Frida ja Mia naersid nii, et kõht oli kõver.",
    en: "“Meow!” It was Mia’s cat Nurru. The little cat just had a very big shadow! Frida and Mia laughed until their tummies hurt.",
    particles: "firefly",
    stickers: [["NÄU!", "#ff8a00", 24, 20, 1.2]],
  },
  {
    scene: "goodnight",
    chapter: { title: "Öö", en: "Night", icon: "moon" },
    text: "Mia ema luges unejuttu ja tegi mõlemale pai. „Head ööd, tüdrukud!” ütles ta. Klõps! Tuli kustus ära.",
    en: "Mia’s mum read a bedtime story and stroked both girls’ hair. “Good night, girls!” she said. Click! The light went out.",
    particles: "star",
    stickers: [["KLÕPS!", "#8e44ff", 24, 20, 8.4]],
  },
  {
    scene: "awake",
    text: "Toas oli vaikne ja hämar. Kell tegi tikk-takk, tikk-takk. Padi lõhnas teistmoodi. Mia juba magas. Aga Frida ei maganud.",
    en: "The room was quiet and dim. The clock went tick-tock, tick-tock. The pillow smelled different. Mia was already asleep. But Frida was not.",
    particles: "star",
  },
  {
    scene: "miss",
    text: "Frida otsis oma kaisukaru. Aga karu oli koju jäänud! Kurgus oli klomp ja silmad said märjaks. „Ma igatsen ema,” sosistas Frida.",
    en: "Frida looked for her teddy bear. But the teddy was still at home! There was a lump in her throat, and her eyes were wet. “I miss Mum,” whispered Frida.",
    particles: "star",
  },
  {
    scene: "comfort",
    text: "Mia tegi silmad lahti. „Mina igatsesin ka, kui ma vanaema juures ööbisin,” ütles ta. „Igatseda võib. Tule, ma teen sulle kalli.”",
    en: "Mia opened her eyes. “I missed Mum too, when I slept over at Grandma’s,” she said. “It’s all right to miss somebody. Come here, I’ll give you a hug.”",
    particles: "star",
  },
  {
    scene: "window",
    chapter: { title: "Kolm vilgutust", en: "Three Blinks", icon: "star" },
    text: "Siis tuli Fridale midagi meelde! Aknast paistis loss. Ja lossi aknas vilkus tuli: üks … kaks … kolm! Vilguta sina ka vastu!",
    en: "Then Frida remembered something! From the window she could see the castle. And in the castle window a light was blinking: one … two … three! You blink back too!",
    particles: "firefly",
  },
  {
    scene: "home",
    text: "Lossis seisis akna juures ema. Head – ööd – Frida, ütles lamp. Uku hoidis Frida karu kaisus. „Mina valvan karu,” ütles ta.",
    en: "In the castle Mum stood at the window. Good – night – Frida, said the lamp. Uku was hugging Frida’s teddy. “I’m looking after Teddy,” he said.",
    particles: "firefly",
  },
  {
    scene: "asleep",
    text: "Nüüd oli Fridal kõhus soe. Nurru puges talle kaissu. Nurr-nurr-nurr. Ja Frida jäi magama.",
    en: "Now Frida felt warm inside. Nurru snuggled up to her. Purr-purr-purr. And Frida fell asleep.",
    particles: "star",
  },
  {
    scene: "morning",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul paistis päike. Oi, missugused juuksed! „Mia! Ma magasin terve öö!” hüüdis Frida. „Terve pika öö!”",
    en: "In the morning the sun was shining. Oh, what hair! “Mia! I slept the whole night!” cried Frida. “The whole long night!”",
    particles: "bokeh",
    stickers: [["TERE HOMMIKUST!", "#ffb000", 76, 20, 1.6]],
  },
  {
    scene: "pancakes",
    text: "Mia ema tegi pannkooke. Viuh, lendas pannkook üles. Plärts! See maandus Frida pea peal. „Mul on pannkoogist kroon!” naeris Frida.",
    en: "Mia’s mum made pancakes. Whoosh, up flew a pancake. Splat! It landed on Frida’s head. “I have a pancake crown!” laughed Frida.",
    particles: "bokeh",
    stickers: [["VIUH!", "#2f9bff", 24, 20, 2.4], ["PLÄRTS!", "#ff8a00", 76, 20, 3.9]],
  },
  {
    scene: "both",
    text: "Kop-kop! Ema, Uku ja karu tulid Fridale järele. „Ma igatsesin sind,” ütles Frida. „Ja mul oli nii tore!” Mõlemad olid tõsi.",
    en: "Knock-knock! Mum, Uku and Teddy came to fetch Frida. “I missed you,” said Frida. “And I had so much fun!” Both were true.",
    particles: "petal",
    stickers: [["KOP-KOP!", "#a66cff", 50, 14, 0.8]],
  },
  {
    scene: "case",
    text: "Aga miks on kohver nii raske? Frida tegi kohvri lahti. Seal sees istus Mia! „Nüüd tulen mina sinu juurde ööseks!”",
    en: "But why is the suitcase so heavy? Frida opened it. In it sat Mia! “Now I’m coming to sleep over at your house!”",
    particles: "petal",
    stickers: [["ÜLLATUS!", "#ff5c8a", 24, 20, 4.8]],
  },
  { scene: "end", text: "Lõpp", en: "The End", particles: "confetti" },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "sleepover/", stage3d: "sleepover", sticker: "frida-mia-juures", voices: { female: "evelin", male: "joonas" } };
