// The pictures of the book web/funfair.html: live 3D scenes, one function per page in funfair.js.
import { createStage } from "./stage.js";
import { load } from "./models.js";
import { PAGES } from "./funfair.js";
import outing from "../models-outing.glb";
import friends from "../models-friends.glb";
import own from "../models-funfair.glb";

load(outing, friends, own);
globalThis.STAGE3D = createStage(PAGES);
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
