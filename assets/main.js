(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;


  $("#year").textContent = new Date().getFullYear();

  // Bouton de connexion : « Mon espace » si une session Supabase existe déjà sur cet appareil
  try {
    const ref = new URL(window.ZM_CONFIG.supabaseUrl).hostname.split(".")[0];
    const raw = localStorage.getItem(`sb-${ref}-auth-token`);
    const sess = raw && JSON.parse(raw);
    if (sess && sess.refresh_token) { const l = $("#navLogin"); if (l) l.textContent = "Mon espace"; }
  } catch {}

  // Navigation : bordure au scroll + menu mobile
  const nav = $(".nav"), toggle = $(".nav__toggle"), menu = $("#menu");
  addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 10), { passive: true });
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    menu.classList.toggle("open", open);
  });
  $$("a", menu).forEach(a => a.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", "false");
    menu.classList.remove("open");
  }));

  // Apparition au scroll
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: .15 });
  $$(".reveal").forEach((el, i) => { el.style.transitionDelay = `${(i % 3) * 80}ms`; io.observe(el); });

  // Compteurs
  $$("[data-count]").forEach(el => {
    const end = +el.dataset.count;
    if (reduce) { el.textContent = end; return; }
    const t0 = performance.now(), dur = 1400;
    const tick = t => {
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // Estimateur de durée
  const pages = $("#pages"), pagesOut = $("#pagesOut"), opts = $$("#estimator .opts input");
  const days = $("#estDays"), level = $("#estLevel"), meter = $("#estMeter"), field = $("#estimateField");
  const compute = () => {
    const n = +pages.value;
    const chosen = opts.filter(o => o.checked);
    const extra = chosen.reduce((s, o) => s + +o.value, 0);
    const total = Math.round(4 + n * 0.6 + extra);
    pagesOut.textContent = n;
    days.textContent = total <= 21 ? `${total} jours` : `${Math.ceil(total / 7)} semaines`;
    const lvl = total < 10 ? "Essentiel" : total < 18 ? "Avancé" : "Sur mesure";
    level.textContent = lvl;
    meter.style.width = `${Math.min(100, (total / 32) * 100)}%`;
    field.value = `${n} pages · ${chosen.map(o => o.dataset.label).join(", ") || "aucune option"} · ~${total} j (${lvl})`;
  };
  pages.addEventListener("input", compute);
  opts.forEach(o => o.addEventListener("change", compute));
  compute();

  // Formulaire de contact -> table Supabase zm_contact_messages (écriture seule)
  const form = $("#contactForm"), status = $("#formStatus");
  const setStatus = (msg, err = false) => { status.textContent = msg; status.classList.toggle("err", err); };
  const C = window.ZM_CONFIG || {};

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const d = new FormData(form);
    if (d.get("bot-field")) return;
    const btn = form.querySelector("button[type=submit]");
    const payload = {
      name: String(d.get("name")).trim().slice(0, 100),
      email: String(d.get("email")).trim().toLowerCase().slice(0, 200),
      company: String(d.get("company") || "").trim().slice(0, 150) || null,
      message: String(d.get("message")).trim().slice(0, 4000),
      estimate: String(d.get("estimate") || "").slice(0, 300) || null
    };
    if (payload.message.length < 5) { setStatus("Décrivez votre projet en quelques mots.", true); return; }
    btn.disabled = true; setStatus("Envoi en cours…");
    try {
      const r = await fetch(`${C.supabaseUrl}/rest/v1/zm_contact_messages`, {
        method: "POST",
        headers: { apikey: C.supabaseKey, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(payload)
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(/trop de messages/i.test(j.message || "") ? j.message : "server");
      }
      form.reset(); compute();
      setStatus("Merci ! Votre demande a bien été envoyée. Réponse rapide par email.");
      window.plausible?.("Contact");
    } catch (err) {
      setStatus(err.message && err.message !== "server" && !/fetch/i.test(err.message)
        ? err.message
        : "L'envoi a échoué (connexion bloquée ou indisponible). Réessayez dans un instant.", true);
    } finally { btn.disabled = false; }
  });
})();
