{
  "use strict";
  const C = window.ZM_CONFIG;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
    del: k => { try { sessionStorage.removeItem(k); } catch {} }
  };
  $("#year").textContent = new Date().getFullYear();

  const views = { loading: $("#viewLoading"), auth: $("#viewAuth"), dash: $("#viewDash") };
  const show = v => Object.entries(views).forEach(([k, el]) => { el.hidden = k !== v; });

  if (!window.supabase) {
    views.loading.textContent = "Le service de connexion est momentanément indisponible. Réessayez dans un instant.";
    throw new Error("supabase-js non chargé");
  }
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  /* ---------- Messages d'erreur en français ---------- */
  const FR = [
    [/invalid login credentials/i, "Email ou mot de passe incorrect."],
    [/email not confirmed/i, "Votre email n'est pas encore vérifié. Saisissez le code reçu."],
    [/user already registered|already been registered/i, "Un compte existe déjà avec cet email. Connectez-vous."],
    [/token has expired|otp.*expired|invalid.*otp|token.*invalid/i, "Code invalide ou expiré. Demandez un nouveau code."],
    [/rate limit|too many|security purposes/i, "Trop de tentatives. Patientez une minute avant de réessayer."],
    [/password should be|weak password|password.*(short|characters)/i, "Mot de passe trop faible : 8 caractères minimum avec majuscule, chiffre et symbole."],
    [/same.*password|different from the old/i, "Le nouveau mot de passe doit être différent de l'ancien."],
    [/network|fetch/i, "Connexion impossible. Vérifiez votre connexion Internet."],
    [/abonnement actif|limite mensuelle/i, null]
  ];
  const fr = e => {
    const m = (e && (e.message || e.error_description || String(e))) || "Erreur inconnue";
    for (const [re, txt] of FR) if (re.test(m)) return txt || m;
    return "Une erreur est survenue. Réessayez.";
  };
  const alertBox = (el, msg, ok = false) => {
    if (!msg) { el.hidden = true; return; }
    el.textContent = msg; el.hidden = false; el.classList.toggle("alert--ok", ok);
  };
  const busy = (form, on) => {
    const b = $("button[type=submit]", form);
    if (!b) return;
    if (on) { b.dataset.label = b.textContent; b.textContent = "Patientez…"; }
    else if (b.dataset.label) b.textContent = b.dataset.label;
    b.disabled = on; form.setAttribute("aria-busy", String(on));
  };
  const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  /* ---------- Navigation entre panneaux ---------- */
  const authAlert = $("#authAlert");
  let pendingEmail = store.get("zm_email") || "";
  const pane = name => {
    $$(".pane").forEach(p => { p.hidden = p.dataset.pane !== name; });
    $$("#authTabs [role=tab]").forEach(t => t.setAttribute("aria-selected", String(t.dataset.tab === name)));
    $("#authTabs").hidden = !["login", "signup"].includes(name);
    $$(".js-email").forEach(e => { e.textContent = pendingEmail; });
    alertBox(authAlert, "");
    const first = $(`.pane[data-pane="${name}"] input:not([type=hidden])`);
    if (first && matchMedia("(min-width: 700px)").matches) first.focus();
  };
  $$("#authTabs [role=tab]").forEach(t => t.addEventListener("click", () => pane(t.dataset.tab)));
  $$("[data-goto]").forEach(b => b.addEventListener("click", () => pane(b.dataset.goto)));
  $$(".pw__eye").forEach(b => b.addEventListener("click", () => {
    const i = b.previousElementSibling, vis = i.type === "password";
    i.type = vis ? "text" : "password"; b.textContent = vis ? "Masquer" : "Afficher";
  }));
  $$("input.code").forEach(i => i.addEventListener("input", () => { i.value = i.value.replace(/\D/g, "").slice(0, 8); }));

  /* ---------- Force du mot de passe ---------- */
  const rules = {
    len: v => v.length >= 8, case: v => /[a-z]/.test(v) && /[A-Z]/.test(v),
    num: v => /\d/.test(v), sym: v => /[^A-Za-z0-9]/.test(v)
  };
  const score = v => Object.values(rules).filter(f => f(v)).length;
  $("#signupPw").addEventListener("input", e => {
    const v = e.target.value, s = score(v);
    $$("#pwRules li").forEach(li => li.classList.toggle("ok", rules[li.dataset.r](v)));
    const bar = $("#pwBar");
    bar.style.width = `${(s / 4) * 100}%`;
    bar.dataset.level = s <= 1 ? "weak" : s <= 3 ? "mid" : "strong";
  });

  /* ---------- Plan choisi avant inscription ---------- */
  const qsPlan = new URLSearchParams(location.search).get("plan");
  if (qsPlan && C.plans.some(p => p.id === qsPlan)) store.set("zm_plan", qsPlan);
  const wanted = store.get("zm_plan");
  if (wanted) {
    const p = C.plans.find(x => x.id === wanted);
    if (p) { const n = $("#signupPlanNote"); n.hidden = false; n.textContent = `Plan choisi : ${p.name} — ${p.price} € / mois. Le paiement se fera juste après la création du compte.`; }
  }

  /* ---------- Connexion ---------- */
  $("#loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, email = f.email.value.trim().toLowerCase(), password = f.password.value;
    if (!validEmail(email) || !password) return alertBox(authAlert, "Saisissez votre email et votre mot de passe.");
    busy(f, true);
    const { error } = await sb.auth.signInWithPassword({ email, password });
    busy(f, false);
    if (error) {
      if (/email not confirmed/i.test(error.message)) {
        pendingEmail = email; store.set("zm_email", email);
        await sb.auth.resend({ type: "signup", email }).catch(() => {});
        pane("verify"); return alertBox(authAlert, fr(error));
      }
      return alertBox(authAlert, fr(error));
    }
    window.plausible?.("Login");
  });

  /* ---------- Inscription ---------- */
  $("#signupForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    const full_name = f.full_name.value.trim(), email = f.email.value.trim().toLowerCase(), password = f.password.value;
    if (full_name.length < 2) return alertBox(authAlert, "Indiquez votre nom complet.");
    if (!validEmail(email)) return alertBox(authAlert, "Adresse email invalide.");
    if (score(password) < 4) return alertBox(authAlert, "Mot de passe trop faible : respectez les 4 règles affichées.");
    if (!f.terms.checked) return alertBox(authAlert, "Vous devez accepter les conditions pour créer un compte.");
    busy(f, true);
    const { data, error } = await sb.auth.signUp({
      email, password,
      options: { data: { full_name }, emailRedirectTo: location.origin + location.pathname }
    });
    busy(f, false);
    if (error) return alertBox(authAlert, fr(error));
    // Supabase renvoie un utilisateur sans identité si l'email existe déjà (anti-énumération).
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
      return alertBox(authAlert, "Un compte existe déjà avec cet email. Connectez-vous.");
    window.plausible?.("Signup");
    if (data.session) return; // confirmation désactivée : connecté directement
    pendingEmail = email; store.set("zm_email", email);
    pane("verify"); startCooldown();
    alertBox(authAlert, "Compte créé. Saisissez le code envoyé par email pour l'activer.", true);
  });

  /* ---------- Vérification du code d'inscription ---------- */
  $("#verifyForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, token = f.token.value.trim();
    if (!/^\d{6,8}$/.test(token)) return alertBox(authAlert, "Le code contient 6 chiffres.");
    busy(f, true);
    let { error } = await sb.auth.verifyOtp({ email: pendingEmail, token, type: "signup" });
    if (error) ({ error } = await sb.auth.verifyOtp({ email: pendingEmail, token, type: "email" }));
    busy(f, false);
    if (error) return alertBox(authAlert, fr(error));
  });

  /* ---------- Mot de passe oublié ---------- */
  $("#forgotForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, email = f.email.value.trim().toLowerCase();
    if (!validEmail(email)) return alertBox(authAlert, "Adresse email invalide.");
    busy(f, true);
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    busy(f, false);
    if (error && /rate limit|too many|security purposes/i.test(error.message)) return alertBox(authAlert, fr(error));
    // Même message que le compte existe ou non (évite de révéler les emails inscrits).
    pendingEmail = email; store.set("zm_email", email);
    pane("reset"); startCooldown();
    alertBox(authAlert, "Si un compte existe pour cet email, un code vient d'être envoyé.", true);
  });

  let recovering = false;
  $("#resetForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, token = f.token.value.trim(), pw = f.password.value;
    if (!/^\d{6,8}$/.test(token)) return alertBox(authAlert, "Le code contient 6 chiffres.");
    if (score(pw) < 4) return alertBox(authAlert, "Mot de passe trop faible : 8 caractères, majuscule, minuscule, chiffre et symbole.");
    if (pw !== f.password2.value) return alertBox(authAlert, "Les deux mots de passe ne correspondent pas.");
    busy(f, true); recovering = true;
    const v = await sb.auth.verifyOtp({ email: pendingEmail, token, type: "recovery" });
    if (v.error) { busy(f, false); recovering = false; return alertBox(authAlert, fr(v.error)); }
    const u = await sb.auth.updateUser({ password: pw });
    busy(f, false); recovering = false;
    if (u.error) return alertBox(authAlert, fr(u.error));
    flash("Mot de passe modifié. Vous êtes connecté.");
    enterDash(v.data.session);
  });

  /* ---------- Renvoi de code (avec délai) ---------- */
  let cdTimer;
  function startCooldown(sec = 60) {
    clearInterval(cdTimer);
    $$(".js-resend").forEach(b => { b.disabled = true; });
    let n = sec;
    const tick = () => {
      $$(".js-resend").forEach(b => { b.textContent = n > 0 ? `Renvoyer le code (${n} s)` : "Renvoyer le code"; b.disabled = n > 0; });
      if (n-- <= 0) clearInterval(cdTimer);
    };
    tick(); cdTimer = setInterval(tick, 1000);
  }
  $$(".js-resend").forEach(b => b.addEventListener("click", async () => {
    if (!pendingEmail) return pane("forgot");
    const { error } = b.dataset.kind === "recovery"
      ? await sb.auth.resetPasswordForEmail(pendingEmail)
      : await sb.auth.resend({ type: "signup", email: pendingEmail });
    if (error) return alertBox(authAlert, fr(error));
    startCooldown(); alertBox(authAlert, "Nouveau code envoyé.", true);
  }));

  /* ===================== TABLEAU DE BORD ===================== */
  let session = null, profile = null;
  const planById = id => C.plans.find(p => p.id === id);
  const STATUS = {
    active: ["Actif", "ok"], trialing: ["Essai", "ok"], past_due: ["Paiement en retard", "warn"],
    canceled: ["Résilié", "off"], incomplete: ["En attente", "warn"], none: ["Aucun abonnement", "off"], unpaid: ["Impayé", "warn"]
  };
  const fmtDate = d => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const flash = msg => { store.set("zm_flash", msg); };

  async function loadProfile() {
    const { data, error } = await sb.from("zm_profiles").select("*").eq("id", session.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async function render() {
    profile = await loadProfile();
    if (!profile) { // créé par trigger : peut arriver avec un léger délai
      await new Promise(r => setTimeout(r, 800));
      profile = await loadProfile();
    }
    const p = profile || { plan: "free", plan_status: "none", email: session.user.email, full_name: "" };
    const plan = planById(p.plan);
    const name = p.full_name || session.user.user_metadata?.full_name || "";
    $("#dName").textContent = name ? name.split(" ")[0] : "";
    $("#dEmail").textContent = session.user.email;
    $("#dSince").textContent = fmtDate(session.user.created_at);
    $("#nameForm").full_name.value = name;

    const [label, tone] = STATUS[p.plan_status] || [p.plan_status, "off"];
    const st = $("#dStatus"); st.textContent = plan ? label : "Aucun abonnement"; st.dataset.tone = plan ? tone : "off";
    $("#dPlan").textContent = plan ? `${plan.name} · ${plan.price} € / mois` : "Gratuit";
    $("#dRenew").textContent = plan && p.current_period_end
      ? (p.plan_status === "canceled" ? "Se termine le " : "Prochain renouvellement le ") + fmtDate(p.current_period_end)
      : plan ? "" : "Choisissez un plan pour envoyer des demandes de modification.";
    $("#dUpgrade").textContent = plan ? "Changer de plan" : "Choisir un plan";
    const portal = $("#dPortal");
    portal.hidden = !(C.billingPortal && p.stripe_customer_id);
    if (!portal.hidden) portal.href = `${C.billingPortal}?prefilled_email=${encodeURIComponent(session.user.email)}`;

    const { data: usage } = await sb.rpc("zm_my_usage");
    const used = usage?.used ?? 0, limit = usage?.limit;
    const active = plan && ["active", "trialing"].includes(p.plan_status);
    $("#dUsed").textContent = used;
    $("#dLimit").textContent = !active ? "0" : limit === null ? "∞" : limit;
    $("#dMeter").style.width = !active ? "0%" : limit === null ? "12%" : `${Math.min(100, (used / Math.max(limit, 1)) * 100)}%`;
    $("#dUsageNote").textContent = !active ? "Disponible avec un abonnement actif."
      : limit === null ? "Illimité avec Premium." : used >= limit ? "Limite atteinte : passez au plan supérieur pour continuer." : `Il vous reste ${limit - used} demande(s) ce mois-ci.`;
    $("#reqForm").querySelector("button").disabled = !active || (limit !== null && used >= limit);

    window.ZM_renderPricing($("#pricing"), { currentPlan: active ? p.plan : null, onSelect: checkout });
    await loadRequests();
  }

  async function loadRequests() {
    const { data, error } = await sb.from("zm_requests").select("created_at,title,status").order("created_at", { ascending: false }).limit(50);
    const body = $("#reqList"); body.textContent = "";
    if (error) return;
    for (const r of data) {
      const tr = document.createElement("tr");
      for (const v of [fmtDate(r.created_at), r.title, r.status]) { const td = document.createElement("td"); td.textContent = v; tr.append(td); }
      body.append(tr);
    }
    $("#reqEmpty").hidden = data.length > 0;
  }

  function checkout(planId, btn) {
    const link = C.paymentLinks[planId];
    const dashAlert = $("#dashAlert");
    if (!link) { dashAlert.classList.remove("alert--ok"); return alertBox(dashAlert, "Le paiement en ligne de ce plan sera disponible très bientôt."); }
    const u = new URL(link);
    u.searchParams.set("client_reference_id", session.user.id);
    u.searchParams.set("prefilled_email", session.user.email);
    u.searchParams.set("locale", "fr");
    store.set("zm_pending", planId); store.del("zm_plan");
    window.plausible?.("Checkout", { props: { plan: planId } });
    if (btn) btn.textContent = "Redirection vers Stripe…";
    location.href = u.toString();
  }

  // Après paiement : on attend la confirmation du webhook (quelques secondes).
  async function waitForActivation() {
    const planId = store.get("zm_pending");
    if (!planId) return;
    const dashAlert = $("#dashAlert");
    alertBox(dashAlert, "Paiement reçu ? Activation de votre abonnement en cours…", true);
    for (let i = 0; i < 20; i++) {
      await new Promise(r => setTimeout(r, 3000));
      const p = await loadProfile().catch(() => null);
      if (p && p.plan === planId && ["active", "trialing"].includes(p.plan_status)) {
        store.del("zm_pending");
        alertBox(dashAlert, `Bienvenue dans le plan ${planById(planId).name} ! Votre abonnement est actif.`, true);
        return render();
      }
    }
    store.del("zm_pending");
    alertBox(dashAlert, "Nous n'avons pas encore reçu la confirmation du paiement. Actualisez la page dans quelques minutes.");
  }

  $("#reqForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, title = f.title.value.trim(), details = f.details.value.trim();
    const box = $("#reqAlert");
    if (title.length < 3) return alertBox(box, "L'objet doit contenir au moins 3 caractères.");
    busy(f, true);
    const { error } = await sb.from("zm_requests").insert({ title, details: details || null });
    busy(f, false);
    if (error) return alertBox(box, fr(error));
    f.reset(); alertBox(box, "Demande envoyée. Elle apparaît dans l'historique.", true);
    window.plausible?.("Request");
    render();
  });

  $("#nameForm").addEventListener("submit", async e => {
    e.preventDefault();
    const v = e.target.full_name.value.trim();
    if (v.length < 2) return;
    busy(e.target, true);
    const { error } = await sb.from("zm_profiles").update({ full_name: v }).eq("id", session.user.id);
    busy(e.target, false);
    alertBox($("#dashAlert"), error ? fr(error) : "Nom mis à jour.", !error);
    if (!error) render();
  });

  $("#pwForm").addEventListener("submit", async e => {
    e.preventDefault();
    const pw = e.target.password.value;
    if (score(pw) < 4) return alertBox($("#dashAlert"), "Mot de passe trop faible : 8 caractères, majuscule, minuscule, chiffre et symbole.");
    busy(e.target, true);
    const { error } = await sb.auth.updateUser({ password: pw });
    busy(e.target, false);
    e.target.reset();
    alertBox($("#dashAlert"), error ? fr(error) : "Mot de passe modifié.", !error);
  });

  $("#logoutBtn").addEventListener("click", async () => { await sb.auth.signOut(); });

  /* ---------- Cycle de session ---------- */
  async function enterDash(s) {
    session = s;
    show("dash"); $("#logoutBtn").hidden = false;
    const msg = store.get("zm_flash"); if (msg) { store.del("zm_flash"); alertBox($("#dashAlert"), msg, true); }
    try { await render(); } catch (e) { alertBox($("#dashAlert"), fr(e)); }
    const wantedPlan = store.get("zm_plan");
    if (wantedPlan && !store.get("zm_pending")) { store.del("zm_plan"); return checkout(wantedPlan); }
    waitForActivation();
  }
  function enterAuth() {
    session = null; show("auth"); $("#logoutBtn").hidden = true;
    pane(location.hash === "#inscription" ? "signup" : "login");
  }

  sb.auth.onAuthStateChange((event, s) => {
    if (recovering) return; // on attend la fin du changement de mot de passe
    if (event === "SIGNED_OUT") return enterAuth();
    if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && s) {
      if (session?.user?.id === s.user.id) { session = s; return; }
      setTimeout(() => enterDash(s), 0); // hors du callback (recommandé par supabase-js)
    } else if (event === "INITIAL_SESSION" && !s) enterAuth();
  });
}
