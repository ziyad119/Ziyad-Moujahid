// Application téléchargeable (PWA) : enregistrement du service worker + bouton « Télécharger l'application ».
{
  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);
  const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let deferred = null;

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  const buttons = () => document.querySelectorAll(".js-install");
  const refresh = () => buttons().forEach(b => { b.hidden = installed(); });

  addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; refresh(); });
  addEventListener("appinstalled", () => {
    deferred = null; refresh(); closeModal();
    window.plausible?.("AppInstalled");
  });

  // ----- Fenêtre d'aide (iPhone / navigateurs sans installation automatique) -----
  let modal;
  function steps() {
    if (isIOS) return [
      "Ouvrez ce site dans <b>Safari</b>.",
      "Appuyez sur le bouton <b>Partager</b> (le carré avec une flèche vers le haut).",
      "Choisissez <b>« Sur l'écran d'accueil »</b>, puis <b>Ajouter</b>."
    ];
    if (isAndroid) return [
      "Ouvrez le menu <b>⋮</b> de Chrome (en haut à droite).",
      "Appuyez sur <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.",
      "Confirmez : l'icône ZM apparaît sur votre écran."
    ];
    return [
      "Utilisez <b>Chrome</b> ou <b>Edge</b>.",
      "Cliquez sur l'icône <b>Installer</b> à droite de la barre d'adresse (ou menu <b>⋮</b> › <b>Installer</b>).",
      "L'application s'ouvre dans sa propre fenêtre, comme un logiciel."
    ];
  }
  function openModal() {
    if (!modal) {
      modal = document.createElement("div");
      modal.className = "install-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "installTitle");
      modal.innerHTML = `
        <div class="install-modal__card">
          <img src="assets/icons/icon-192.png" alt="" width="64" height="64">
          <h2 id="installTitle">Installer l'application</h2>
          <ol class="install-modal__steps"></ol>
          <button type="button" class="btn btn--full js-close">J'ai compris</button>
        </div>`;
      modal.addEventListener("click", e => { if (e.target === modal || e.target.closest(".js-close")) closeModal(); });
      document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
      document.body.append(modal);
    }
    modal.querySelector(".install-modal__steps").innerHTML = steps().map(s => `<li>${s}</li>`).join("");
    modal.hidden = false;
    modal.querySelector(".js-close").focus();
  }
  function closeModal() { if (modal) modal.hidden = true; }

  async function install() {
    window.plausible?.("InstallClick");
    if (deferred) {
      deferred.prompt();
      const { outcome } = await deferred.userChoice.catch(() => ({ outcome: "dismissed" }));
      if (outcome === "accepted") deferred = null;
      return;
    }
    openModal();
  }

  document.addEventListener("click", e => {
    const b = e.target.closest(".js-install");
    if (b) { e.preventDefault(); install(); }
  });
  document.addEventListener("DOMContentLoaded", refresh);
  refresh();
}
