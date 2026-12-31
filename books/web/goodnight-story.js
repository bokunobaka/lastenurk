// "Kus on Rexi uni?" ("Where Is Rex's Sleep?"): the bedtime book. Rex cannot fall asleep, so he and Mum go out to look for his sleep, a small shy
// cloud called Uni. The reader can see it on every page, always behind Rex's back. The pictures are live 3D scenes (source: books/rex3d/src/goodnight.js).
const TITLE = "Kus on Rexi uni?";
const TITLE_EN = "Where Is Rex’s Sleep?";

const CHAPTER_CARD = 2.2; // seconds the chapter card covers the first scene of a chapter

const PAGES = [
  { scene: "cover", text: "Kus on Rexi uni?", en: "Where Is Rex’s Sleep?", particles: "firefly" },
  {
    scene: "play",
    chapter: { title: "Õhtu", en: "Evening", icon: "sun" },
    text: "Päike läks looja ja sõbrad läksid koju. Aga Rex hüppas ikka veel: hopp-hopp-hopp!",
    en: "The sun went down and Rex’s friends went home. But Rex was still jumping: hop, hop, hop!",
    stickers: [["HOPP!", "#ff8a00", 22, 18, 1.6]],
  },
  {
    scene: "bath",
    text: "Siis käis Rex vannis. Vaht oli pea peal, nina otsas ja isegi saba küljes. Plärts!",
    en: "Then Rex had a bath. There was foam on his head, on his nose and even on his tail. Splash!",
    stickers: [["PLÄRTS!", "#2f9bff", 76, 18, 2.6]],
  },
  {
    scene: "story",
    text: "Ema luges unejuttu. „Veel üks!” palus Rex. Ja siis veel üks. Ja siis veel üks!",
    en: "Mummy read a bedtime story. “One more!” begged Rex. And then one more. And then one more!",
    particles: "bokeh",
  },
  {
    scene: "awake",
    text: "Rex heitis pessa ja pani silmad kinni. Aga plõks! Üks silm läks lahti. Plõks! Teine ka.",
    en: "Rex lay down in his nest and closed his eyes. But pop! One eye opened. Pop! The other one too.",
    particles: "star",
  },
  {
    scene: "where",
    chapter: { title: "Kus on uni?", en: "Where Is Sleep?", icon: "moon" },
    text: "„Ema, mu uni ei tule! Kus ta on?” küsis Rex. „Ta on siin lähedal,” ütles ema. „Lähme otsime!”",
    en: "“Mummy, my sleep won’t come! Where is it?” asked Rex. “It is very near,” said Mummy. “Let’s go and look!”",
    particles: "star",
  },
  {
    scene: "search",
    text: "Rex vaatas padja alla. Ei ole! Ta vaatas kivi taha. Ei ole! Kas sina näed Rexi und?",
    en: "Rex looked under the pillow. Not there! He looked behind the stone. Not there! Can you see Rex’s sleep?",
  },
  {
    scene: "path",
    text: "Õues paistis kuu. Rex ja ema kõndisid tasa-tasa. Keegi väike tuli nende järel. Kes see on?",
    en: "Outside, the moon was shining. Rex and Mummy walked softly, softly. Somebody small came after them. Who is it?",
    particles: "firefly",
  },
  {
    scene: "tipi",
    text: "Tipi tegi oma padjale pai. Pai, pai, pai … Ja Tipi uni tuligi! Tee sina ka pai.",
    en: "Tipi stroked her pillow. Softly, softly, softly … And Tipi’s sleep came! You can stroke it too.",
    particles: "firefly",
  },
  {
    scene: "stella",
    text: "Stella luges tähti. Üks, kaks, kolm, neli, viis … Ja Stella uni tuligi!",
    en: "Stella counted the stars. One, two, three, four, five … And Stella’s sleep came!",
  },
  {
    scene: "anki",
    text: "Anki kuulas öö hääli. Ritsikas tegi sirr-sirr. Puu tegi sahh-sahh. Ja Anki uni tuligi!",
    en: "Anki listened to the sounds of the night. The cricket went chirr-chirr. The tree went shhh-shhh. And Anki’s sleep came!",
    particles: "firefly",
  },
  {
    scene: "pteri",
    text: "Pteri kiikus võrkkiiges. Kiigu siia, kiigu sinna … Ja Pteri uni tuligi!",
    en: "Pteri was rocking in her hammock. Swing to me, swing to you … And Pteri’s sleep came!",
    particles: "firefly",
  },
  {
    scene: "run",
    text: "Rex jooksis ringi ja hõikas: „Uni! Uni! Kus sa oled?” Väike Uni jooksis talle järele, aga ei jõudnud.",
    en: "Rex ran round and round and called: “Sleep! Sleep! Where are you?” Little Sleep ran after him, but could not catch up.",
  },
  {
    scene: "bruuno",
    text: "Järve ääres seisis suur Bruuno. Ta tegi suu lahti ja haigutas: aaa-uuh! Nii suurt haigutust polnud keegi näinud.",
    en: "Big Bruuno was standing by the lake. He opened his mouth and yawned: aaa-ooh! Nobody had ever seen such a big yawn.",
    particles: "firefly",
    stickers: [["AAA-UUH!", "#6c5fc6", 26, 18, 2.6]],
  },
  {
    scene: "yawn",
    text: "Siis haigutas ema. Siis haigutas väike hiir. Ja siis haigutas Rex ka! Kas sina ka haigutasid?",
    en: "Then Mummy yawned. Then the little mouse yawned. And then Rex yawned too! Did you yawn as well?",
    particles: "firefly",
  },
  {
    scene: "carry",
    chapter: { title: "Head ööd", en: "Good Night", icon: "star" },
    text: "Rexi jalad olid nüüd rasked. Ema võttis ta selga ja viis koju. Tasa, tasa, tasa …",
    en: "Now Rex’s legs were heavy. Mummy took him on her back and carried him home. Softly, softly, softly …",
    particles: "firefly",
  },
  {
    scene: "tuck",
    text: "Ema pani Rexile teki peale ja kaisumuna kaissu. Musi! „Head ööd, mu väike Rex.”",
    en: "Mummy tucked Rex in and gave him his cuddly egg. Kiss! “Good night, my little Rex.”",
    particles: "star",
  },
  {
    scene: "still",
    text: "Rex ei hüpanud enam. Ta ei hõiganud enam. Ta oli täiesti vaikselt. Ja siis … tipa-tapa …",
    en: "Rex was not jumping any more. He was not calling any more. He was quite, quite still. And then … pitter-patter …",
  },
  {
    scene: "found",
    text: "„Siin ma olen,” sosistas Uni. „Ma käisin kogu aeg sinu järel. Aga sina muudkui jooksid!”",
    en: "“Here I am,” whispered Sleep. “I was following you all the time. But you kept running!”",
  },
  {
    scene: "asleep",
    text: "Uni puges Rexi kaissu. Üks silm läks kinni. Teine silm läks kinni. Ja Rex magas.",
    en: "Sleep snuggled up to Rex. One eye closed. The other eye closed. And Rex was asleep.",
  },
  {
    scene: "lights",
    text: "Kustutame tuled! Head ööd, Tipi. Head ööd, Stella. Head ööd, Anki. Head ööd, Pteri. Head ööd, Bruuno.",
    en: "Let’s turn off the lights! Good night, Tipi. Good night, Stella. Good night, Anki. Good night, Pteri. Good night, Bruuno.",
  },
  {
    scene: "you",
    text: "Ka sinu uni on siin lähedal. Ole hästi vaikselt … Näed, ta juba tuleb. Head ööd!",
    en: "Your sleep is very near too. Lie quite still … Look, here it comes. Good night!",
    particles: "star",
  },
  { scene: "end", text: "Lõpp", en: "The End" },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "goodnight/", stage3d: "goodnight", sticker: "kus-on-rexi-uni", voices: { female: "evelin", male: "joonas" } };
