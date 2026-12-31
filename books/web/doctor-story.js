// "Printsess Frida arsti juures" — a gentle check-up at the doctor's, to make a first visit less scary.
// The pictures are live 3D scenes: frida3d/frida-doctor.js, source in books/frida3d/ (doctor.js).
// The 3D camera moves by itself (camera: false); stickers [[text, colour, x%, y%, seconds when it pops]].
// `text` is Estonian, `en` the English shown when the reader picks EN. Media/narration: web/doctor/media/pNN.*, audio/<voice>/pNN.mp3

const TITLE = "Printsess Frida arsti juures";
const TITLE_EN = "Princess Frida Visits the Doctor";
const CHAPTER_CARD = 2.4;

const PAGES = [
  {
    scene: "cover",
    text: "Printsess Frida arsti juures",
    en: "Princess Frida Visits the Doctor",
    camera: false,
  },
  {
    scene: "wake",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul ütles ema: „Täna läheme arsti juurde. Arst vaatab, kas sa kasvad hästi ja oled terve.” Frida võttis kaasa oma kaisukaru.",
    en: "In the morning Mum said: “Today we’re going to the doctor. The doctor will check that you’re growing well and healthy.” Frida took her teddy bear along.",
    camera: false,
    stickers: [],
  },
  {
    scene: "waiting",
    chapter: { title: "Arsti juures", en: "At the doctor’s", icon: "heart" },
    text: "Ootetoas olid mänguasjad ja raamatud. Uku ehitas klotsidest torni. Frida hoidis kaisukaru kõvasti kaisus.",
    en: "In the waiting room there were toys and books. Uku built a tower of blocks. Frida held her teddy bear tight.",
    camera: false,
  },
  {
    scene: "hello",
    text: "„Tere, Frida!” ütles doktor Liis ja naeratas. Tal oli valge kittel ja kaelas huvitav kuulamistoru.",
    en: "“Hello, Frida!” said Doctor Liis with a smile. She wore a white coat and had an interesting listening tube around her neck.",
    camera: false,
  },
  {
    scene: "measure",
    text: "Kõigepealt mõõdeti, kui pikk Frida on. Ta oli kasvanud – terve käelaiuse! Siis astus ta kaalule.",
    en: "First they measured how tall Frida was. She had grown – a whole hand’s width! Then she stepped on the scales.",
    camera: false,
  },
  {
    scene: "heart",
    text: "Doktor kuulas toruga Frida südant. „Kas tahad ka ise kuulata?” Frida kuulis: tuks-tuks, tuks-tuks!",
    en: "The doctor listened to Frida’s heart with the tube. “Would you like to listen too?” Frida heard: ba-dum, ba-dum!",
    camera: false,
    stickers: [["TUKS-TUKS!", "#ff5c8a", 85, 24, 6.6]],
  },
  {
    scene: "throat",
    text: "Siis vaatas doktor väikese lambiga Frida kõrvadesse. „Nüüd tee suu lahti ja ütle aaa!” – „Aaaa!”",
    en: "Then the doctor looked into Frida’s ears with a little light. “Now open your mouth and say ahh!” – “Ahhhh!”",
    camera: false,
    stickers: [["AAAA!", "#ff8a00", 30, 18, 5.9]],
  },
  {
    scene: "knee",
    text: "Doktor koputas pehme haamriga Frida põlvele. Jalg hüppas ise üles – hopp! Frida naeris.",
    en: "The doctor tapped Frida’s knee with a soft hammer. Her leg jumped up all by itself – hop! Frida laughed.",
    camera: false,
    stickers: [["HOPP!", "#2fb37a", 33, 16, 2.0]],
  },
  {
    scene: "teddy",
    text: "„Kas mu kaisukaru võib ka arsti juurde tulla?” küsis Frida. Doktor kuulas ka karu südant. „Karu on täiesti terve!”",
    en: "“Can my teddy see the doctor too?” asked Frida. The doctor listened to the bear’s heart as well. “Teddy is perfectly healthy!”",
    camera: false,
  },
  {
    scene: "shot",
    chapter: { title: "Julge Frida", en: "Brave Frida", icon: "star" },
    text: "Siis oli aeg väikeseks süstiks. Frida hoidis emal käest kinni ja vaatas kaisukaru. Pisike torge – ja oligi läbi!",
    en: "Then it was time for a little injection. Frida held Mum’s hand and looked at her teddy. A tiny prick – and it was all over!",
    camera: false,
  },
  {
    scene: "plaster",
    text: "Doktor pani Frida käele plaastri, millel olid tähed. „Sa olid väga julge,” ütles ta.",
    en: "The doctor put a plaster with stars on Frida’s arm. “You were very brave,” she said.",
    camera: false,
  },
  {
    scene: "sticker",
    text: "Julguse eest sai Frida kleepsu ja Uku ka. Uku kleepis enda oma otse otsaesisele!",
    en: "For being brave Frida got a sticker, and so did Uku. Uku stuck his right on his forehead!",
    camera: false,
  },
  {
    scene: "playground",
    chapter: { title: "Pärastlõuna", en: "Afternoon", icon: "ball" },
    text: "Pärast arsti juures käimist läksid nad mänguväljakule. Frida näitas kõigile oma tähtedega plaastrit.",
    en: "After the doctor’s they went to the playground. Frida showed everyone her plaster with stars.",
    camera: false,
  },
  {
    scene: "bedtime",
    text: "Õhtul mängis Frida oma kaisukaruga arsti. „Ütle aaa!” Karu oli väga julge. Head ööd!",
    en: "In the evening Frida played doctor with her teddy bear. “Say ahh!” Teddy was very brave. Good night!",
    camera: false,
  },
  {
    scene: "end",
    text: "Lõpp",
    en: "The End",
    camera: false,
  },
];

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "doctor/", stage3d: "doctor", voices: { female: "evelin", male: "joonas" } };
