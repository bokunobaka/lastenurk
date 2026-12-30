// One script for all the 3D Rex books: they share the cast, the props and the stage. The page's story says which book
// it is (STORY.stage3d), the pictures of each book are in a file of their own.
import { createStage } from "./stage.js";
import { party } from "./party.js";
import { newtooth } from "./newtooth.js";
import { day } from "./day.js";
import { egg } from "./egg.js";
import { camp } from "./camp.js";
import { kinder } from "./kinder.js";
import { goodnight } from "./goodnight.js";
import { angry } from "./angry.js";

const PAGES = { party, newtooth, day, egg, camp, kinder, goodnight, angry }[globalThis.STORY.stage3d];
globalThis.STAGE3D = createStage(PAGES);
// book.js puts this holder on the page; show() moves the 3D canvas into it
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
