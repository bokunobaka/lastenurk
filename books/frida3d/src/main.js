// The pictures of "Printsess Frida päev": live 3D scenes. book.js puts a holder on the page, show() moves the canvas into it.
import { createStage } from "./stage.js";
import { PAGES } from "./pages.js";

globalThis.STAGE3D = createStage(PAGES);
globalThis.SCENES = Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => `<div class="s3" data-scene="${k}"></div>`]));
