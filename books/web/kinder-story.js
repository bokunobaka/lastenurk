// "Rex läheb lasteaeda" — the first day at kindergarten: missing Mum, and a box with a tail. Same engine as the other books
// (book.js + motion.js); the pictures are live three.js scenes from rex3d/rex3d.js (source: books/rex3d/src/kinder.js).

const TITLE = "Rex läheb lasteaeda";
const TITLE_EN = "Rex Starts Kindergarten";
const CHAPTER_CARD = 2.4;

const PAGES = [
  { scene: "cover", text: "Rex läheb lasteaeda", en: "Rex Starts Kindergarten", particles: "glitter" },
  {
    scene: "pack",
    chapter: { title: "Suur päev", en: "The Big Day", icon: "sun" },
    text: "Täna läks Rex esimest korda lasteaeda. Sussid, õun ja kaisumuna – kõik kotti! Kott oli raske. Plumps!",
    en: "Today Rex was going to kindergarten for the very first time. Slippers, an apple and his cuddly egg – into the bag! The bag was heavy. Flop!",
    particles: "bokeh",
    stickers: [["PLUMPS!", "#ff5c8a", 76, 22, 9.4]],
  },
  {
    scene: "tummy",
    text: "Rex oli rõõmus. Aga kõhus oli imelik tunne, nagu lendaksid seal liblikad. „Minul on ka vahel nii,” ütles emme.",
    en: "Rex was happy. But his tummy felt funny, as if butterflies were flying in there. “Mine feels like that sometimes too,” said Mummy.",
    particles: "petal",
  },
  {
    scene: "walk",
    text: "Emme ja Rex hakkasid minema. Trampsti-trampsti! Tipi ja Anki käisid teises lasteaias. „Toredat päeva, Rex!” hüüdsid nad.",
    en: "Mummy and Rex set off. Stomp-stomp! Tipi and Anki went to another kindergarten. “Have a lovely day, Rex!” they called.",
    particles: "petal",
    stickers: [["TRAMPSTI!", "#ff8a00", 24, 20, 2.4]],
  },
  {
    scene: "teacher",
    chapter: { title: "Lasteaed", en: "Kindergarten", icon: "house" },
    text: "Ukse ees ootas õpetaja Maie. „Tere, Rex! Kui tore, et sa tulid!” Aga Rex puges emme saba taha.",
    en: "Teacher Maie was waiting at the door. “Hello, Rex! How lovely that you came!” But Rex hid behind Mummy’s tail.",
    particles: "petal",
    stickers: [["TERE!", "#2f9bff", 78, 18, 1.4]],
  },
  {
    scene: "hook",
    text: "Igal lapsel oli oma nagi ja oma pilt. Rexi pilt oli muna – täpselt nagu tema kaisumuna!",
    en: "Every child had their own hook and their own picture. Rex’s picture was an egg – just like his cuddly egg!",
    particles: "bokeh",
    stickers: [["HOPP!", "#2fb37a", 22, 20, 3.0]],
  },
  {
    scene: "board",
    text: "„Vaata, siin on meie päev,” ütles õpetaja. „Laul, õu, lõuna ja uni. Ja siis tuleb emme!”",
    en: "“Look, this is our day,” said the teacher. “A song, the yard, lunch and a nap. And then Mummy comes!”",
  },
  {
    scene: "goodbye",
    chapter: { title: "Head aega, emme!", en: "Bye-Bye, Mummy!", icon: "heart" },
    text: "Nina vastu nina, saba vastu saba ja üks pisike möiratus. Nii tegid nad alati. „Ma tulen pärast lõunaund,” lubas emme.",
    en: "Nose to nose, tail to tail and one tiny roar. That was how they always did it. “I will come after your nap,” promised Mummy.",
    stickers: [["RAAH!", "#2fb37a", 24, 20, 5.8]],
  },
  {
    scene: "window",
    text: "Rex lehvitas aknast, kuni emmet enam ei paistnud. Üks pisar veeres alla. „Emmet võib igatseda,” ütles õpetaja Maie.",
    en: "Rex waved from the window until he could not see Mummy any more. A tear rolled down. “It’s all right to miss Mummy,” said Teacher Maie.",
  },
  {
    scene: "edge",
    text: "Vips jooksis, Luulu laulis ja Tilda ladus klotse. Rex seisis seina ääres ja vaatas. Aga oot … kas see kast liikus?",
    en: "Vips was running, Luulu was singing and Tilda was piling up blocks. Rex stood by the wall and watched. But wait … did that box move?",
    stickers: [["OI!", "#ff8a00", 76, 24, 7.2]],
  },
  {
    scene: "song",
    chapter: { title: "Lasteaiapäev", en: "A Kindergarten Day", icon: "note" },
    text: "Siis tehti ring ja lauldi: „Tere-tere, Rex on siin!” Luulu laulis kõige kõvemini. Tuut-tuut!",
    en: "Then they made a circle and sang: “Hello, hello, Rex is here!” Luulu sang the loudest of all. Toot-toot!",
    stickers: [["TUUT-TUUT!", "#2f9bff", 78, 20, 4.4]],
  },
  {
    scene: "slide",
    text: "Õues oli liumägi. Viuh! Rex sõitis alla ja otse liiva sisse. Plärts! Ta naeris nii, et kõht värises.",
    en: "In the yard there was a slide. Whoosh! Rex slid down and right into the sand. Splat! He laughed until his tummy shook.",
    particles: "petal",
    stickers: [["VIUH!", "#2f9bff", 24, 20, 1.9], ["PLÄRTS!", "#ff8a00", 78, 24, 3.2]],
  },
  {
    scene: "lunch",
    text: "Lõunaks oli supp. Lürps! Aga mis see on? Üks porgand jalutas laualt minema … ja otse kasti alla! Krõmps!",
    en: "There was soup for lunch. Slurp! But what is this? One carrot walked away from the table … and straight under the box! Crunch!",
    stickers: [["KRÕMPS!", "#ff8a00", 78, 20, 7.6]],
  },
  {
    scene: "nap",
    chapter: { title: "Uneaeg", en: "Nap Time", icon: "moon" },
    text: "Siis oli uneaeg. Nüüd igatses Rex emmet kõige rohkem. „Ainult üks pilt on veel jäänud,” sosistas õpetaja. „Emme pilt!”",
    en: "Then it was nap time. Now Rex missed Mummy most of all. “There is only one picture left,” whispered the teacher. “Mummy’s picture!”",
  },
  {
    scene: "sniff",
    text: "Äkki kuulis Rex: nuuks-nuuks! Keegi nuttis. Kast nuttis! Kastil oli saba … ja kaks kurba silma.",
    en: "Suddenly Rex heard: sniff-sniff! Someone was crying. The box was crying! The box had a tail … and two sad eyes.",
    stickers: [["NUUKS!", "#2f9bff", 78, 20, 1.6]],
  },
  {
    scene: "offer",
    text: "Rex teadis, mis tunne see on. Ta läks kasti juurde. „Mina igatsen ka emmet,” sosistas ta. „Tahad mu kaisumuna hoida?”",
    en: "Rex knew just how that feels. He went over to the box. “I miss my mummy too,” he whispered. “Would you like to hold my cuddly egg?”",
  },
  {
    scene: "out",
    text: "Kast tõusis püsti. Selle all oli Nupsu! „Mina olen ka esimest päeva siin,” ütles Nupsu. „Ma peitsin ennast natuke.”",
    en: "The box stood up. Under it was Nupsu! “It’s my first day here too,” said Nupsu. “I was hiding, just a little.”",
    particles: "bokeh",
    stickers: [["TERE!", "#ff5c8a", 76, 20, 4.2]],
  },
  {
    scene: "tower",
    chapter: { title: "Uus sõber", en: "A New Friend", icon: "paw" },
    text: "Pärast und ehitasid nad maailma kõige kõrgemat torni. Üks klots, veel üks klots … Pane sina ka!",
    en: "After the nap they built the tallest tower in the world. One block, one more block … You put one on too!",
    particles: "bokeh",
  },
  {
    scene: "crash",
    text: "Nupsu lükkas viimase klotsi paika oma kõva peaga. Kolks! Terve torn kukkus kokku. Kõik jäid vait … ja hüüdsid: „Veel!”",
    en: "Nupsu pushed the last block into place with her hard head. Clonk! The whole tower fell down. Everyone went quiet … and shouted: “Again!”",
    stickers: [["KOLKS!", "#ff5c8a", 24, 20, 3.0], ["VEEL!", "#2fb37a", 76, 20, 6.2]],
  },
  {
    scene: "mum",
    chapter: { title: "Emme tuli!", en: "Mummy Is Here!", icon: "heart" },
    text: "Ja siis paistis uksest tuttav nina. Emme tuli, täpselt nagu lubas! Nina vastu nina, saba vastu saba ja üks SUUR möiratus!",
    en: "And then a nose Rex knew looked in at the door. Mummy came, just as she had promised! Nose to nose, tail to tail and one BIG roar!",
    stickers: [["RAAAH!", "#2fb37a", 24, 20, 9.4]],
  },
  {
    scene: "more",
    text: "„Lähme nüüd koju,” ütles emme. „Veel üks torn!” palus Rex. Siis tuli Nupsu emme ka. Ja emmed ehitasid kaasa!",
    en: "“Let’s go home now,” said Mummy. “One more tower!” begged Rex. Then Nupsu’s mummy came as well. And the mummies built too!",
    particles: "bokeh",
  },
  {
    scene: "home",
    text: "Koduteel rääkis Rex Nupsust, tornist ja porgandist. Liblikad olid kõhust minema lennanud. „Homme lähen jälle!”",
    en: "On the way home Rex talked about Nupsu, the tower and the carrot. The butterflies had flown out of his tummy. “I’m going again tomorrow!”",
    particles: "petal",
  },
  { scene: "end", text: "Lõpp", en: "The End", particles: "petal" },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "kinder/", stage3d: "kinder", sticker: "rex-laheb-lasteaeda", voices: { female: "evelin", male: "joonas" } };
