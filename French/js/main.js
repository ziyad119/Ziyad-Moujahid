/*!
 * French Crepes · Public website script
 * Renders menu, opening hours, reviews and the WhatsApp order basket from js/data.js.
 * Build: v1.0.0 · December 2026
 */

const D = fcLoad();
const $ = (s) => document.querySelector(s),
  $$ = (s) => document.querySelectorAll(s);
const dirUrl =
  "https://www.google.com/maps/dir/?api=1&destination=" +
  encodeURIComponent(D.name + " " + D.address1 + " " + D.address2);
const waUrl = (t) => "https://wa.me/" + D.phoneIntl + (t ? "?text=" + encodeURIComponent(t) : "");

// fill text fields
$$("[data-f]").forEach((el) => (el.textContent = D[el.dataset.f]));
document.title = D.name + " · Fresh French crêpes in Tottenham, London N15";
$("#yr").textContent = new Date().getFullYear();
$("#ratingBadge").textContent = D.rating + " on Google · " + D.reviewCount + " reviews";
$("#revCount").textContent = D.reviewCount + " reviews on Google";
$$("[data-count]").forEach((el) => {
  if (el.dataset.count === "4.8") el.dataset.count = D.rating;
  if (el.dataset.count === "78") el.dataset.count = D.reviewCount;
});
["#dirHero", "#dirVisit", "#barDir"].forEach((s) => ($(s).href = dirUrl));
["#callBtn", "#barCall"].forEach((s) => ($(s).href = "tel:+" + D.phoneIntl));
$("#waHero").href = waUrl("Hi! I would like to order some crêpes for collection.");
$("#barWa").href = waUrl();
$("#fbLink").href = D.facebook;
if (D.instagram) {
  $("#igLink").href = D.instagram;
  $("#igLink").hidden = false;
}
$("#priceNote").hidden = D.pricesConfirmed;

// hero words animation
$("#heroTitle").innerHTML = D.tagline
  .split(" ")
  .map(
    (w, i) =>
      `<span class="w" style="animation-delay:${0.15 + i * 0.08}s">${i >= D.tagline.split(" ").length - 4 ? "<em>" + w + "</em>" : w}</span>`,
  )
  .join(" ");

// announcement
if (D.announcement.on && D.announcement.text) {
  $("#announce").hidden = false;
  $("#announceTrack").innerHTML = Array(8)
    .fill("<span>" + D.announcement.text.replace(/</g, "&lt;") + "</span>")
    .join("");
}

// status + hours
const st = fcStatus(D);
$("#dot").classList.add(st.open ? "on" : "off");
$("#statusText").textContent = st.text;
$("#hours").innerHTML = [1, 2, 3, 4, 5, 6, 0]
  .map((d) => {
    const h = D.hours[d];
    return `<li class="${d === st.day ? "today" : ""}"><span>${fcDays[d]}</span><span>${h.closed ? "Closed" : fcFmtTime(h.open) + " – " + fcFmtTime(h.close)}</span></li>`;
  })
  .join("");

// menu
let cat = "savoury";
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function renderMenu() {
  $("#menuGrid").innerHTML = D.menu
    .filter((m) => m.cat === cat)
    .map(
      (m, i) => `
    <div class="mi ${m.available ? "" : "sold"}" style="animation-delay:${i * 0.05}s">
      <div class="t"><div class="name">${esc(m.name)}${m.fav ? '<span class="tag">Favourite</span>' : ""}${m.available ? "" : '<span class="tag">Sold out</span>'}</div><div class="desc">${esc(m.desc)}</div></div>
      <div class="price">${fcMoney(m.price)}</div>
      <button class="add" data-id="${m.id}" ${m.available ? "" : "disabled"} aria-label="Add ${esc(m.name)}">+</button>
    </div>`,
    )
    .join("");
}
$$(".tab").forEach(
  (t) =>
    (t.onclick = () => {
      $$(".tab").forEach((x) => x.classList.remove("active"));
      t.classList.add("active");
      cat = t.dataset.cat;
      renderMenu();
    }),
);
renderMenu();

// gallery
const labels = [
  ["🥞", "Savoury crêpe"],
  ["🍓", "Nutella & strawberry"],
  ["☕", "Coffee"],
  ["🏪", "Our kiosk"],
];
$("#gallery").innerHTML = labels
  .map((l, i) =>
    D.photos[i]
      ? `<div class="ph rv d${i + 1}"><img src="${D.photos[i]}" alt="${l[1]}"></div>`
      : `<div class="ph g${i} rv d${i + 1}"><span>${l[0]}</span>${l[1]}</div>`,
  )
  .join("");

// reviews marquee (duplicated for seamless loop)
const revHtml = D.reviews
  .map(
    (r) =>
      `<div class="rev"><div class="stars">★★★★★</div><p>“${esc(r.text)}”</p><div class="who">${esc(r.who)} · Google review</div></div>`,
  )
  .join("");
$("#marquee").innerHTML = revHtml + revHtml;

// cart
let cart = JSON.parse(sessionStorage.getItem("fc_cart") || "{}");
const saveCart = () => {
  sessionStorage.setItem("fc_cart", JSON.stringify(cart));
  drawCart();
};
const item = (id) => D.menu.find((m) => m.id === id);
function toast(t) {
  const el = $("#toast");
  el.textContent = t;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 1800);
}
function drawCart() {
  const ids = Object.keys(cart).filter((id) => item(id));
  const n = ids.reduce((a, id) => a + cart[id], 0);
  $("#cartN").textContent = n;
  $("#barN").textContent = n;
  $("#cartItems").innerHTML = ids.length
    ? ids
        .map(
          (id) => `
    <div class="ci"><div class="t">${esc(item(id).name)}<br><small style="color:var(--muted)">${fcMoney(item(id).price)}</small></div>
    <div class="qty"><button data-q="-1" data-id="${id}">−</button><b>${cart[id]}</b><button data-q="1" data-id="${id}">+</button></div></div>`,
        )
        .join("")
    : '<div class="empty">🥞<br>Your order is empty.<br>Add something tasty from the menu!</div>';
  $("#cartTotal").textContent = fcMoney(ids.reduce((a, id) => a + cart[id] * item(id).price, 0));
}
document.addEventListener("click", (e) => {
  const a = e.target.closest(".add");
  if (a) {
    cart[a.dataset.id] = (cart[a.dataset.id] || 0) + 1;
    saveCart();
    toast("Added: " + item(a.dataset.id).name);
    $("#cartBtn").classList.remove("bump");
    void $("#cartBtn").offsetWidth;
    $("#cartBtn").classList.add("bump");
  }
  const q = e.target.closest("[data-q]");
  if (q) {
    cart[q.dataset.id] += +q.dataset.q;
    if (cart[q.dataset.id] <= 0) delete cart[q.dataset.id];
    saveCart();
  }
});
const openCart = () => {
  $("#drawer").classList.add("open");
  $("#overlay").classList.add("open");
};
const closeCart = () => {
  $("#drawer").classList.remove("open");
  $("#overlay").classList.remove("open");
};
$("#cartBtn").onclick = openCart;
$("#barCart").onclick = openCart;
$("#closeCart").onclick = closeCart;
$("#overlay").onclick = closeCart;

// pickup times (next slots today, in 15-min steps)
(function () {
  const { day, mins } = fcLondonNow(),
    h = D.hours[day];
  const opts = ["As soon as possible"];
  if (!h.closed && !D.closedToday)
    for (let m = Math.max(fcToMins(h.open), Math.ceil((mins + 15) / 15) * 15); m < fcToMins(h.close); m += 15)
      opts.push(
        "Today " +
          fcFmtTime(String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0")),
      );
  opts.push("Tomorrow (I will say the time)");
  $("#oTime").innerHTML = opts.map((o) => `<option>${o}</option>`).join("");
})();

$("#sendOrder").onclick = () => {
  const ids = Object.keys(cart).filter((id) => item(id));
  if (!ids.length) {
    toast("Add a crêpe first 🥞");
    return;
  }
  const name = $("#oName").value.trim();
  if (!name) {
    $("#oName").focus();
    toast("Please add your name");
    return;
  }
  const total = ids.reduce((a, id) => a + cart[id] * item(id).price, 0);
  const lines = ids.map((id) => `• ${cart[id]} × ${item(id).name}`).join("\n");
  const msg =
    `Hi ${D.name}! New order 🥞\n\n${lines}\n\nTotal: ${fcMoney(total)}\nName: ${name}\nPickup: ${$("#oTime").value}` +
    ($("#oNote").value.trim() ? `\nNote: ${$("#oNote").value.trim()}` : "");
  const orders = fcOrders();
  orders.unshift({
    id: Date.now(),
    at: new Date().toISOString(),
    name,
    pickup: $("#oTime").value,
    note: $("#oNote").value.trim(),
    items: ids.map((id) => ({ name: item(id).name, qty: cart[id], price: item(id).price })),
    total,
    status: "new",
  });
  fcSaveOrders(orders);
  window.open(waUrl(msg), "_blank");
  cart = {};
  saveCart();
  closeCart();
  toast("Order sent! See you soon 👋");
};
drawCart();

// nav shadow
addEventListener("scroll", () => $("#nav").classList.toggle("scrolled", scrollY > 10), { passive: true });

// reveal + counters
const io = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-count]").forEach(countUp);
      if (e.target.dataset.count) countUp(e.target);
      io.unobserve(e.target);
    }),
  { threshold: 0.15 },
);
function countUp(el) {
  if (el._done) return;
  el._done = true;
  const to = +el.dataset.count,
    dec = +(el.dataset.dec || 0),
    t0 = performance.now();
  const step = (t) => {
    const p = Math.min((t - t0) / 1200, 1),
      v = to * (1 - Math.pow(1 - p, 3));
    el.textContent = v.toFixed(dec);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
$$(".rv, .score .big").forEach((el) => io.observe(el));

addEventListener("load", () => setTimeout(() => $("#loader").classList.add("done"), 350));
setTimeout(() => $("#loader").classList.add("done"), 2500);
