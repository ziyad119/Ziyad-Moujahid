(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Adresse de réception utilisée hors Netlify (GitHub Pages) : à renseigner.
  const CONTACT_EMAIL = "";

  $("#year").textContent = new Date().getFullYear();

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

  // Formulaire de contact
  const form = $("#contactForm"), status = $("#formStatus");
  const setStatus = (msg, err = false) => { status.textContent = msg; status.classList.toggle("err", err); };
  const onNetlify = /netlify\.app$/.test(location.hostname) || document.documentElement.dataset.host === "netlify";

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const data = new FormData(form);
    if (data.get("bot-field")) return;

    if (onNetlify) {
      try {
        setStatus("Envoi en cours…");
        const r = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(data).toString()
        });
        if (!r.ok) throw new Error(r.status);
        form.reset(); compute();
        setStatus("Merci ! Votre demande a bien été envoyée.");
        window.plausible?.("Contact");
      } catch { setStatus("Oups, l'envoi a échoué. Réessayez dans un instant.", true); }
      return;
    }

    if (!CONTACT_EMAIL) { setStatus("Le formulaire n'est pas encore relié à une adresse email.", true); return; }
    const body = `Nom : ${data.get("name")}\nEmail : ${data.get("email")}\nEntreprise : ${data.get("company") || "-"}\nEstimation : ${data.get("estimate")}\n\n${data.get("message")}`;
    location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Nouveau projet — " + data.get("name"))}&body=${encodeURIComponent(body)}`;
    window.plausible?.("Contact");
    setStatus("Votre logiciel de messagerie va s'ouvrir avec le message prêt à envoyer.");
  });
})();
