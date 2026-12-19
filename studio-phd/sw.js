/* Studio PHD — service worker : l'app marche même sans Internet une fois installée. */
const CACHE = 'studio-phd-v10';
const SHELL = ['./', 'index.html', 'css/style.css', 'js/i18n.js', 'js/scenes.js', 'js/music.js', 'js/swarm.js', 'js/engine.js', 'js/settings.js', 'js/chat.js', 'js/auth.js', 'js/editor.js', 'js/director.js', 'js/app.js', 'icons/server.svg',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  // réseau d'abord (pour avoir les mises à jour), cache si hors-ligne
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
