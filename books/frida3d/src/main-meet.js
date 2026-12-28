// The pictures of the book web/meet.html, where the casts of the Rex and the Frida books meet: one function per page in meet.js.
// Built by build_meet.mjs (it also explains how the dinosaurs get in).
import { createStage } from "./stage.js";
import { load } from "./models.js";
import { PAGES } from "./meet.js";
import cast from "../models-meet-cast.glb";
import own from "../models-meet.glb";

load(cast, own);
globalThis.STAGE3D = createStage(PAGES);
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
