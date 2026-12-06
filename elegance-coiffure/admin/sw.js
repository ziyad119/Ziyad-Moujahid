/* Elegance Coiffure — espace gérant : application installable + notifications.
   Les réservations ne sont JAMAIS mises en cache (Supabase n'est pas intercepté). */
const CACHE = 'ec-admin-v3';
const CORE = ['./', 'index.html', 'css/admin.css', 'js/config.js', 'js/data.js', 'js/admin.js',
  'assets/favicon.svg', 'assets/icons/icon-192.png', 'assets/icons/apple-touch-icon.png', 'manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ec-admin') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
// clic sur une notification « Nouvelle réservation » → ramène l'espace gérant au premier plan
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = e.notification.data && e.notification.data.id;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const win = list.find((c) => 'focus' in c);
    if (win) { win.postMessage({ type: 'focus', id }); return win.focus(); }
    return self.clients.openWindow('./');
  }));
});
