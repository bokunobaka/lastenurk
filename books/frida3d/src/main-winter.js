// The pictures of "Printsess Frida ja päkapikud" and "Printsess Frida kelgutamas": one bundle, STORY.stage3d says which book.
import { createStage } from "./stage.js";
import { load } from "./models.js";
import { ELVES } from "./elves.js";
import { SLEDDING } from "./sledding.js";
import glb from "../models-winter.glb";

load(glb);
const PAGES = { elves: ELVES, sledding: SLEDDING }[globalThis.STORY.stage3d];
globalThis.STAGE3D = createStage(PAGES);
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
