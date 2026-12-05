// Service worker : site utilisable hors connexion (pages déjà visitées).
// Ne met JAMAIS en cache Supabase, Stripe ou les statistiques.
const VERSION = "zm-v2";
const CORE = [
  "./", "./index.html", "./compte.html", "./manifest.webmanifest",
  "./assets/style.css", "./assets/account.css", "./assets/main.js", "./assets/account.js",
  "./assets/pricing.js", "./assets/config.js", "./assets/install.js", "./assets/favicon.svg",
  "./assets/icons/icon-192.png", "./assets/icons/icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Uniquement nos propres fichiers + polices Google ; tout le reste passe directement par le réseau.
  const ownFile = url.origin === self.location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!ownFile && !fonts) return;

  // Pages HTML : réseau d'abord (toujours à jour), cache si hors ligne.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return r; })
        .catch(() => caches.match(req).then(r => r || caches.match("./index.html")))
    );
    return;
  }
  // Fichiers statiques : cache d'abord, mise à jour en arrière-plan.
  e.respondWith(
    caches.match(req).then(cached => {
      const net = fetch(req).then(r => {
        if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return r;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
