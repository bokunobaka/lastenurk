// The pictures of the book web/zoo.html: live 3D scenes, one function per page in zoo.js.
import { createStage } from "./stage.js";
import { load } from "./models.js";
import { PAGES } from "./zoo.js";
import outing from "../models-outing.glb";
import friends from "../models-friends.glb";
import own from "../models-zoo.glb";

load(outing, friends, own);
globalThis.STAGE3D = createStage(PAGES);
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
