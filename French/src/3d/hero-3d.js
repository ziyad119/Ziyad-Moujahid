// Top of the home page: a real photo of the shop if we have one, otherwise the 3D stand.
// The photo is either uploaded from the staff area ("The shop") or saved as assets/img/shop.jpg.
// Try ?stage=blockout (or model, color, texture, materials) in the address bar to see the 3D steps.
import { mount, supportsWebGL, STAGES } from "./crepe-stand.js";

const art = document.querySelector(".hero .art");

function showPhoto(src) {
  const box = document.createElement("div");
  box.className = "shop-photo";
  box.innerHTML = `<img src="${src}" alt="The French Crepes kiosk on West Green Road">`;
  art.prepend(box);
  art.classList.add("has-photo");
}

function show3d() {
  if (!supportsWebGL()) return;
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

if (art) {
  const uploaded = window.fcLoad ? fcLoad().photos?.[3] : null;
  const wants3d = new URLSearchParams(location.search).has("stage");
  if (uploaded && !wants3d) showPhoto(uploaded);
  else if (wants3d) show3d();
  else {
    const probe = new Image();
    probe.onload = () => showPhoto(probe.src);
    probe.onerror = show3d;
    probe.src = "assets/img/shop.jpg";
  }
}
