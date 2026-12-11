/*!
 * French Crepes · 3D background for the staff login
 * Shows the 3D crêpe stand behind the PIN box, with buttons to view each
 * production step: blockout, model, color, texture, materials, sky.
 */
import { mount, supportsWebGL, STAGES } from "./crepe-stand.js";

const login = document.getElementById("login");
if (login && supportsWebGL()) {
  try {
    const bg = document.createElement("div");
    bg.id = "bg3d";
    login.prepend(bg);
    const view = mount(bg, { stage: "sky", distance: 11, speed: 0.08 });
    login.classList.add("has-3d");

    const bar = document.createElement("div");
    bar.className = "stages";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "3D production steps");
    const labels = {
      blockout: "Blockout",
      model: "Model",
      color: "Color",
      texture: "Texture",
      materials: "Materials",
      sky: "Sky",
    };
    bar.innerHTML = STAGES.map(
      (s, i) =>
        `<button type="button" data-stage="${s}" aria-pressed="${s === "sky"}"><b>${i + 1}</b>${labels[s]}</button>`,
    ).join("");
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      view.setStage(b.dataset.stage);
      bar.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    });
    login.append(bar);
  } catch (e) {
    console.warn("3D scene disabled:", e);
  }
}
