// The pictures of the book web/beach.html: live 3D scenes, one function per page in beach.js.
import { createStage } from "./stage.js";
import { load } from "./models.js";
import { PAGES } from "./beach.js";
import outing from "../models-outing.glb";
import own from "../models-beach.glb";

load(outing, own);
globalThis.STAGE3D = createStage(PAGES);
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
