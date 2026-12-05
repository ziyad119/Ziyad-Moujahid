// Rendu des cartes d'abonnement (source unique : ZM_CONFIG.plans).
// Utilisé sur l'accueil et dans l'espace client.
window.ZM_renderPricing = function (root, opts = {}) {
  const { plans } = window.ZM_CONFIG;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const current = opts.currentPlan || null;
  const testBanner = window.ZM_CONFIG.stripeMode === "test"
    ? `<p class="testmode" role="note"><b>Mode test</b> — aucun vrai paiement. Carte de test : 4242 4242 4242 4242, date future, CVC au choix.</p>`
    : "";
  root.innerHTML = testBanner + plans.map(p => {
    const isCurrent = current === p.id;
    const cta = isCurrent
      ? `<span class="btn btn--full btn--ghost is-current">Votre plan actuel</span>`
      : opts.onSelect
        ? `<button type="button" class="btn btn--full${p.featured ? "" : " btn--ghost"}" data-plan="${esc(p.id)}">Choisir ${esc(p.name)}</button>`
        : `<a class="btn btn--full${p.featured ? "" : " btn--ghost"}" href="compte.html?plan=${encodeURIComponent(p.id)}#inscription">Choisir ${esc(p.name)}</a>`;
    return `
    <article class="plan${p.featured ? " plan--featured" : ""}${isCurrent ? " plan--current" : ""}">
      ${p.featured ? `<span class="plan__badge">Recommandé</span>` : ""}
      <h3>${esc(p.name)}</h3>
      <p class="plan__tag">${esc(p.tagline)}</p>
      <p class="plan__price"><strong>${esc(p.price)}&nbsp;€</strong><span>/ mois TTC</span></p>
      ${cta}
      <ul class="plan__list">
        ${p.features.map(f => `<li class="ok">${esc(f)}</li>`).join("")}
        ${p.limits.map(f => `<li class="no">${esc(f)}</li>`).join("")}
      </ul>
    </article>`;
  }).join("");
  if (opts.onSelect) root.querySelectorAll("[data-plan]").forEach(b => b.addEventListener("click", () => opts.onSelect(b.dataset.plan, b)));
};
document.addEventListener("DOMContentLoaded", () => {
  const el = document.getElementById("pricing");
  if (el && !el.dataset.manual) window.ZM_renderPricing(el);
});
