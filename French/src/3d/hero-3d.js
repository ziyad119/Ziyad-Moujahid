/*!
 * French Crepes · 3D hero (public site)
 * Replaces the illustrated crêpe in the hero with the live 3D crêpe stand.
 * If WebGL is not available, the illustration simply stays in place.
 * Tip: add ?stage=blockout (or model, color, texture, materials) to the URL to see a step.
 */
import { mount, supportsWebGL, STAGES } from "./crepe-stand.js";

const art = document.querySelector(".hero .art");
if (art && supportsWebGL()) {
  try {
    const holder = document.createElement("div");
    holder.className = "stage3d";
    art.prepend(holder);
    const asked = new URLSearchParams(location.search).get("stage");
    mount(holder, { stage: STAGES.includes(asked) ? asked : "sky", distance: 10.5 });
    art.classList.add("has-3d");
  } catch (e) {
    console.warn("3D scene disabled:", e);
  }
}
