// The pictures of the book web/sleepover.html (Frida's first night away, at Mia's): one function per page in sleepover.js.
import { createStage } from "./stage.js";
import { load } from "./models.js";
import { PAGES } from "./sleepover.js";
import cast from "../models-sleepover-cast.glb";
import own from "../models-sleepover.glb";

load(cast, own);
globalThis.STAGE3D = createStage(PAGES);
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
