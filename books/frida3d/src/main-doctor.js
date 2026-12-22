// The pictures of the book web/doctor.html: live 3D scenes, one function per page in doctor.js.
import { createStage } from "./stage.js";
import { load } from "./models.js";
import { PAGES } from "./doctor.js";
import outing from "../models-outing.glb";
import own from "../models-doctor.glb";

load(outing, own);
globalThis.STAGE3D = createStage(PAGES);
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
