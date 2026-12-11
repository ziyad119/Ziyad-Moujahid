/* Nuit Étoilée — fonctionnement hors connexion */
var CACHE = 'nuit-etoilee-v1';
var FICHIERS = [
  './', 'index.html', 'carte.html', 'constellations.html', 'systeme-solaire.html', 'lune.html', 'quiz.html',
  'css/style.css', 'js/astro.js', 'js/stars.js', 'js/commun.js', 'js/accueil.js', 'js/carte.js',
  'js/constellations.js', 'js/systeme.js', 'js/lune.js', 'js/quiz.js', 'icone.svg', 'manifest.webmanifest'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Réseau d'abord (pour avoir la dernière version), cache si hors connexion
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var copie = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copie); }); }
    return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); });
  }));
});
