// "Rex ja Frida" — Rex finds a glowing door and falls into Princess Frida's garden. Same engine as the other books (book.js + motion.js);
// the pictures are live three.js scenes from frida3d/frida-meet.js (source: books/frida3d/src/meet.js).

const TITLE = "Rex ja Frida";
const TITLE_EN = "Rex and Frida";
const CHAPTER_CARD = 2.4;

const PAGES = [
  { scene: "cover", text: "Rex ja Frida", en: "Rex and Frida", particles: "glitter" },
  {
    scene: "door",
    chapter: { title: "Väike uks", en: "The Little Door", icon: "door" },
    text: "Rex jalutas metsas. Äkki nägi ta puude vahel väikest ust. Uks helendas! Kuhu see küll viib?",
    en: "Rex was walking in the forest. Suddenly he saw a little door between the trees. The door was glowing! Where could it lead?",
    particles: "firefly",
  },
  {
    scene: "peek",
    text: "Kõigepealt läks uksest sisse Rexi nina. Siis pea. Siis kõht. Ja siis … hopp! Rex kukkus läbi ukse.",
    en: "First Rex’s nose went in at the door. Then his head. Then his tummy. And then … hop! Rex fell right through.",
    particles: "firefly",
    stickers: [["HOPP!", "#8e44ff", 24, 20, 8.5]],
  },
  {
    scene: "land",
    chapter: { title: "Lossi aias", en: "In the Castle Garden", icon: "crown" },
    text: "Põmaki! Rex maandus lillepeenras. Seal seisis printsess Frida. „Aaa!” kiljatas Frida. „Aaa!” kiljatas Rex.",
    en: "Bump! Rex landed in a flower bed. There stood Princess Frida. “Aaah!” squealed Frida. “Aaah!” squealed Rex.",
    particles: "petal",
    stickers: [["PÕMAKI!", "#ff8a00", 24, 20, 1.6], ["AAA!", "#ff5c8a", 76, 20, 4.0]],
  },
  {
    scene: "hide",
    text: "Frida jooksis põõsa taha peitu. Rex jooksis teise põõsa taha peitu. Frida värises. Rex värises ka. Kumb kartis rohkem?",
    en: "Frida ran and hid behind a bush. Rex ran and hid behind another bush. Frida was shaking. Rex was shaking too. Who was more scared?",
    particles: "petal",
  },
  {
    scene: "roar",
    text: "Rex tahtis tere öelda. Aga ta oskas seda ainult ühtemoodi: MÖÖRRR! Viuh! Frida kroon lendas peast.",
    en: "Rex wanted to say hello. But he knew only one way to do it: ROAAAR! Whoosh! Frida’s crown flew off her head.",
    particles: "petal",
    stickers: [["MÖÖRRR!", "#2fb37a", 26, 20, 3.8]],
  },
  {
    scene: "crown",
    text: "Kuhu kroon jäi? Rex vaatas põõsa taha. Rex vaatas kivi taha. Aga kroon oli … Rexi peas! Frida hakkas naerma.",
    en: "Where did the crown go? Rex looked behind the bush. Rex looked behind the stone. But the crown was … on Rex’s head! Frida began to laugh.",
    particles: "petal",
    stickers: [["HIHII!", "#ff5c8a", 76, 20, 5.8]],
  },
  {
    scene: "hello",
    chapter: { title: "Möörr on tere", en: "Roar Means Hello", icon: "heart" },
    text: "„Kas see oli tere?” küsis Frida. Rex noogutas. Siis tegi Frida ka: „Möörr!” See oli üks väga pisike möörr. Tee sina ka!",
    en: "“Was that a hello?” asked Frida. Rex nodded. Then Frida did it too: “Roar!” It was a very tiny roar. You do it too!",
    particles: "petal",
    stickers: [["MÖÖRR!", "#ff7ab8", 24, 20, 5.2], ["MÖÖRRR!", "#2fb37a", 76, 20, 9.0]],
  },
  {
    scene: "curtsy",
    text: "Siis tegi Frida ilusa kniksu. Rex tegi ka kniksu ja … põmaki! … istus murule. Tere saab öelda mitut moodi.",
    en: "Then Frida made a pretty curtsy. Rex made a curtsy too and … bump! … sat down on the grass. You can say hello in many ways.",
    particles: "petal",
    stickers: [["PÕMAKI!", "#ff8a00", 76, 20, 4.9]],
  },
  {
    scene: "tea",
    chapter: { title: "Frida juures", en: "At Frida’s Place", icon: "bowl" },
    text: "Frida kutsus Rexi teed jooma. Aga tass oli nii pisike ja Rexi käed nii lühikesed! Siis valas Frida tee Rexile otse suhu. Lürps!",
    en: "Frida invited Rex to tea. But the cup was so tiny and Rex’s arms were so short! So Frida poured the tea right into his mouth. Slurp!",
    particles: "petal",
    stickers: [["LÜRPS!", "#ff8a00", 76, 20, 7.0]],
  },
  {
    scene: "dragon",
    text: "Aeda tuli Frida suur lohe. Ta ei olnud kunagi dinosaurust näinud ja puges Frida selja taha peitu. Aga lohe oli ju nii suur!",
    en: "Frida’s big dragon came into the garden. She had never seen a dinosaur, so she hid behind Frida. But the dragon was so very big!",
    particles: "petal",
  },
  {
    scene: "fly",
    text: "„Möörr!” ütles Rex. „Möörr!” vastas lohe rõõmsalt. Ja juba nad lendasidki. Viuh, üle lossi ja läbi pilvede!",
    en: "“Roar!” said Rex. “Roar!” answered the dragon happily. And off they flew. Whoosh, over the castle and through the clouds!",
    particles: "star",
    stickers: [["VIUH!", "#2f9bff", 24, 20, 1.6]],
  },
  {
    scene: "through",
    chapter: { title: "Rexi juures", en: "At Rex’s Place", icon: "paw" },
    text: "„Nüüd tule sina minu juurde!” ütles Rex. Nad astusid kõrvuti ukse ette. Üks, kaks, kolm … hopp! Läbi ukse!",
    en: "“Now you come to my place!” said Rex. They stood side by side at the door. One, two, three … hop! Through the door!",
    particles: "firefly",
    stickers: [["ÜKS!", "#ff5c8a", 22, 20, 1.3], ["KAKS!", "#8e44ff", 78, 20, 2.1], ["KOLM!", "#ff8a00", 22, 32, 2.9]],
  },
  {
    scene: "tail",
    text: "„Aga kus su saba on?” küsis Tipi. Fridal ei olnud saba. Siis tegi Stella talle sõnajalgadest uhke saba. Vehi, Frida, vehi!",
    en: "“But where is your tail?” asked Tipi. Frida had no tail. So Stella made her a splendid tail out of fern leaves. Wag it, Frida, wag it!",
    particles: "petal",
  },
  {
    scene: "puddle",
    text: "„Lossis ma nii ei tohi,” ütles Frida. Ta hoidis kleidist kinni, võttis hoogu ja … LÄRTS! Otse porilompi! Rex hüppas järele.",
    en: "“I’m not allowed to do this at the castle,” said Frida. She held up her dress, took a run and … SPLASH! Right into the mud! Rex jumped in after her.",
    particles: "petal",
    stickers: [["LÄRTS!", "#a5673f", 76, 20, 3.3]],
  },
  {
    scene: "fade",
    chapter: { title: "Ruttu, ruttu!", en: "Hurry, Hurry!", icon: "door" },
    text: "Päike hakkas loojuma. „Vaata, Rex! Uks läheb väiksemaks!” hüüdis Frida. „Ma pean ruttu koju jõudma!”",
    en: "The sun began to set. “Look, Rex! The door is getting smaller!” cried Frida. “I must get home quickly!”",
    particles: "firefly",
  },
  {
    scene: "neck",
    text: "Uks oli kaugel, aga Bruuno kael oli pikk. Frida ja Rex istusid talle pea peale. Ja siis – viuh! – otse ukse juurde!",
    en: "The door was far away, but Bruuno’s neck was long. Frida and Rex sat on top of his head. And then – whoosh! – straight to the door!",
    particles: "firefly",
    stickers: [["VIUH!", "#2f9bff", 24, 20, 5.6]],
  },
  {
    scene: "gifts",
    chapter: { title: "Head aega!", en: "Goodbye!", icon: "gift" },
    text: "Frida sidus Rexi saba külge roosa lipsu. Rex andis Fridale rohelise kivi. See oli nagu süda. „Et sa mind meeles peaksid,” ütles ta.",
    en: "Frida tied a pink bow to Rex’s tail. Rex gave Frida a green stone. It was shaped like a heart. “So that you remember me,” he said.",
    particles: "firefly",
  },
  {
    scene: "bye",
    text: "„Möörr!” ütles Frida. See tähendas: head aega, sõber! Ta astus uksest sisse. Klõps! Ja uks oli kadunud.",
    en: "“Roar!” said Frida. That meant: goodbye, my friend! She stepped through the door. Click! And the door was gone.",
    particles: "firefly",
    stickers: [["MÖÖRR!", "#ff7ab8", 24, 20, 1.4], ["KLÕPS!", "#8e44ff", 24, 20, 9.0]],
  },
  {
    scene: "stone",
    chapter: { title: "Öö", en: "Night", icon: "moon" },
    text: "Öösel hakkas Frida kivi helendama. Frida pani kivi kõrva äärde. Kaugelt-kaugelt kostis tasakesi: „Möörr!”",
    en: "At night Frida’s stone began to glow. Frida held the stone to her ear. From far, far away came a quiet “Roar!”",
    particles: "star",
  },
  {
    scene: "answer",
    text: "Rexi orus helendas roosa lips. „Head ööd, Frida!” ütles Rex. Ja vaata, puude vahel … välgatas väike uks!",
    en: "In Rex’s valley the pink bow was glowing. “Good night, Frida!” said Rex. And look, between the trees … a little door flashed!",
    particles: "firefly",
  },
  { scene: "end", text: "Lõpp", en: "The End", particles: "confetti" },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "meet/", stage3d: "meet", sticker: "rex-ja-frida", voices: { female: "evelin", male: "joonas" } };
