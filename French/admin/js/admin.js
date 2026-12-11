/*!
 * French Crepes · Staff area script
 * PIN login, orders, menu & prices, opening hours, texts and photos. Saves through js/data.js.
 * Build: v1.0.0 · December 2026
 */

let D = fcLoad();
const $ = (s) => document.querySelector(s),
  $$ = (s) => document.querySelectorAll(s);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const toast = (t, bad) => {
  const el = $("#toast");
  el.textContent = t;
  el.style.background = bad ? "var(--red)" : "var(--green)";
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 1800);
};
const save = (msg) => {
  fcSave(D);
  toast(msg || "Saved ✓");
  refreshDash();
};

/* login */
const pins = $$(".pin input");
pins.forEach((p, i) => {
  p.oninput = () => {
    p.value = p.value.replace(/\D/g, "");
    if (p.value && i < 3) pins[i + 1].focus();
    if ([...pins].every((x) => x.value)) tryLogin();
  };
  p.onkeydown = (e) => {
    if (e.key === "Backspace" && !p.value && i) pins[i - 1].focus();
  };
});
function tryLogin() {
  const v = [...pins].map((x) => x.value).join("");
  if (v === D.adminPin) {
    sessionStorage.setItem("fc_admin", "1");
    enter();
  } else {
    $("#lbox").classList.remove("shake");
    void $("#lbox").offsetWidth;
    $("#lbox").classList.add("shake");
    pins.forEach((x) => (x.value = ""));
    pins[0].focus();
  }
}
function enter() {
  $("#login").style.display = "none";
  $("#app").style.display = "block";
  renderAll();
}
if (sessionStorage.getItem("fc_admin")) enter();
else pins[0].focus();
$("#logout").onclick = (e) => {
  e.preventDefault();
  sessionStorage.removeItem("fc_admin");
  location.reload();
};

/* tabs */
$$("#tabs button").forEach(
  (b) =>
    (b.onclick = () => {
      $$("#tabs button").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      $$(".panel").forEach((p) => p.classList.remove("on"));
      $("#p-" + b.dataset.p).classList.add("on");
    }),
);

function renderAll() {
  refreshDash();
  renderOrders();
  renderMenu();
  renderHours();
  renderContent();
  renderPhotos();
}

/* dashboard */
const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString();
function refreshDash() {
  const o = fcOrders();
  $("#kNew").textContent = o.filter((x) => x.status === "new").length;
  const t = o.filter((x) => isToday(x.at));
  $("#kToday").textContent = t.length;
  $("#kRev").textContent = fcMoney(t.reduce((a, x) => a + x.total, 0));
  $("#kItems").textContent = D.menu.length;
  $("#qClosed").checked = D.closedToday;
  $("#qAnn").checked = D.announcement.on;
  $("#qAnnText").value = D.announcement.text;
  $("#dashOrders").innerHTML =
    o.slice(0, 3).map(orderHtml).join("") ||
    '<p class="muted">No orders yet. They appear here when customers order from the website.</p>';
}
$("#qSave").onclick = () => {
  D.closedToday = $("#qClosed").checked;
  D.announcement = { on: $("#qAnn").checked, text: $("#qAnnText").value };
  save();
};

/* orders */
const nextStatus = { new: "ready", ready: "done", done: "new" };
const statusLabel = { new: "🔴 New", ready: "🟡 Ready", done: "✅ Collected" };
function orderHtml(o) {
  return `<div class="order ${o.status}" data-oid="${o.id}">
    <div class="row" style="justify-content:space-between"><b>${esc(o.name)}</b><span class="pill">${statusLabel[o.status]}</span></div>
    <div class="muted">${new Date(o.at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })} · Pickup: ${esc(o.pickup)}</div>
    <div style="margin:8px 0">${o.items.map((i) => `${i.qty} × ${esc(i.name)}`).join("<br>")}</div>
    ${o.note ? `<div class="muted">📝 ${esc(o.note)}</div>` : ""}
    <div class="row" style="justify-content:space-between;margin-top:8px"><b>${fcMoney(o.total)}</b><button class="btn light" data-next="${o.id}">Mark ${statusLabel[nextStatus[o.status]]}</button></div>
  </div>`;
}
function renderOrders() {
  $("#orderList").innerHTML = fcOrders().map(orderHtml).join("") || '<p class="muted">No orders yet.</p>';
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-next]");
  if (!b) return;
  const o = fcOrders(),
    x = o.find((z) => z.id == b.dataset.next);
  x.status = nextStatus[x.status];
  fcSaveOrders(o);
  renderOrders();
  refreshDash();
});
$("#clearDone").onclick = () => {
  fcSaveOrders(fcOrders().filter((o) => o.status !== "done"));
  renderOrders();
  refreshDash();
  toast("Cleared");
};

/* menu */
function renderMenu() {
  $("#pConf").checked = D.pricesConfirmed;
  $("#menuList").innerHTML = D.menu
    .map(
      (m, i) => `
    <div class="mrow" data-i="${i}">
      <input data-k="name" value="${esc(m.name)}" placeholder="Name">
      <input data-k="desc" value="${esc(m.desc)}" placeholder="Description">
      <input data-k="price" type="number" step=".1" value="${m.price}" placeholder="£">
      <select data-k="cat">${["savoury", "sweet", "drinks"].map((c) => `<option ${c === m.cat ? "selected" : ""}>${c}</option>`).join("")}</select>
      <div class="actions">
        <label title="Available" class="row" style="gap:4px"><label class="switch"><input type="checkbox" data-k="available" ${m.available ? "checked" : ""}><span></span></label></label>
        <label title="Favourite" style="font-size:20px;cursor:pointer"><input type="checkbox" data-k="fav" ${m.fav ? "checked" : ""} hidden>${m.fav ? "⭐" : "☆"}</label>
        <button class="btn light" data-del="${i}" title="Delete">🗑️</button>
      </div>
    </div>`,
    )
    .join("");
}
function readMenu() {
  $$(".mrow").forEach((r) => {
    const m = D.menu[r.dataset.i];
    r.querySelectorAll("[data-k]").forEach(
      (f) => (m[f.dataset.k] = f.type === "checkbox" ? f.checked : f.type === "number" ? +f.value : f.value),
    );
  });
  D.pricesConfirmed = $("#pConf").checked;
}
$("#menuList").addEventListener("change", (e) => {
  if (e.target.dataset.k === "fav") {
    readMenu();
    renderMenu();
  }
});
$("#menuList").addEventListener("click", (e) => {
  const d = e.target.closest("[data-del]");
  if (d && confirm("Delete this item?")) {
    readMenu();
    D.menu.splice(+d.dataset.del, 1);
    renderMenu();
  }
});
$("#addItem").onclick = () => {
  readMenu();
  D.menu.push({
    id: "x" + Date.now(),
    cat: "sweet",
    name: "",
    desc: "",
    price: 0,
    fav: false,
    available: true,
  });
  renderMenu();
  $$(".mrow")[D.menu.length - 1].querySelector("input").focus();
};
$("#saveMenu").onclick = () => {
  readMenu();
  D.menu = D.menu.filter((m) => m.name.trim());
  renderMenu();
  save("Menu saved ✓");
};

/* hours */
function renderHours() {
  $("#hoursList").innerHTML = [1, 2, 3, 4, 5, 6, 0]
    .map((d) => {
      const h = D.hours[d];
      return `
    <div class="hrow" data-d="${d}"><b>${fcDays[d]}</b>
      <input type="time" data-k="open" value="${h.open}"><input type="time" data-k="close" value="${h.close}">
      <label class="row" style="gap:6px;font-size:13px"><label class="switch"><input type="checkbox" data-k="closed" ${h.closed ? "checked" : ""}><span></span></label>Closed</label></div>`;
    })
    .join("");
}
$("#saveHours").onclick = () => {
  $$(".hrow").forEach((r) => {
    const h = D.hours[r.dataset.d];
    r.querySelectorAll("[data-k]").forEach(
      (f) => (h[f.dataset.k] = f.type === "checkbox" ? f.checked : f.value),
    );
  });
  save("Hours saved ✓");
};

/* content */
const cmap = {
  cTag: "tagline",
  cIntro: "intro",
  cPhone: "phone",
  cIntl: "phoneIntl",
  cA1: "address1",
  cA2: "address2",
  cFb: "facebook",
  cIg: "instagram",
  cRating: "rating",
  cRevs: "reviewCount",
};
function renderContent() {
  for (const k in cmap) $("#" + k).value = D[cmap[k]];
}
$("#saveContent").onclick = () => {
  for (const k in cmap) {
    const el = $("#" + k);
    D[cmap[k]] = el.type === "number" ? +el.value : el.value.trim();
  }
  D.phoneIntl = D.phoneIntl.replace(/\D/g, "");
  save("Text saved ✓");
};

/* photos */
const pl = ["Savoury crêpe", "Sweet crêpe", "Coffee", "The kiosk"];
function renderPhotos() {
  $("#photos").innerHTML = pl
    .map(
      (l, i) =>
        `<div class="photo">${D.photos[i] ? `<img src="${D.photos[i]}"><button class="rm" data-rm="${i}">×</button>` : `<span style="font-size:28px">📷</span>${l}`}<input type="file" accept="image/*" data-ph="${i}"></div>`,
    )
    .join("");
}
$("#photos").addEventListener("change", (e) => {
  const i = e.target.dataset.ph,
    f = e.target.files[0];
  if (!f) return;
  const img = new Image(),
    r = new FileReader();
  r.onload = () => {
    img.onload = () => {
      // resize to max 900px to keep storage small
      const s = Math.min(1, 900 / Math.max(img.width, img.height)),
        c = document.createElement("canvas");
      c.width = img.width * s;
      c.height = img.height * s;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      D.photos[i] = c.toDataURL("image/jpeg", 0.8);
      try {
        save("Photo saved ✓");
      } catch (err) {
        D.photos[i] = null;
        toast("Photo too big for storage", true);
      }
      renderPhotos();
    };
    img.src = r.result;
  };
  r.readAsDataURL(f);
});
$("#photos").addEventListener("click", (e) => {
  const b = e.target.closest("[data-rm]");
  if (b) {
    e.preventDefault();
    D.photos[b.dataset.rm] = null;
    save("Photo removed");
    renderPhotos();
  }
});

/* settings */
$("#savePin").onclick = () => {
  const p = $("#newPin").value;
  if (!/^\d{4}$/.test(p)) return toast("PIN must be 4 digits", true);
  D.adminPin = p;
  $("#newPin").value = "";
  save("PIN changed ✓");
};
$("#exportBtn").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ data: D, orders: fcOrders() }, null, 2)], { type: "application/json" }),
  );
  a.download = "french-crepes-backup.json";
  a.click();
};
$("#importBtn").onchange = (e) => {
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      D = Object.assign(fcLoad(), j.data);
      fcSave(D);
      if (j.orders) fcSaveOrders(j.orders);
      renderAll();
      toast("Restored ✓");
    } catch (err) {
      toast("Invalid file", true);
    }
  };
  r.readAsText(e.target.files[0]);
};
$("#resetBtn").onclick = () => {
  if (confirm("Reset all text, menu, hours and photos to default?")) {
    fcReset();
    D = fcLoad();
    renderAll();
    toast("Reset done");
  }
};
