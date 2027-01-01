// Garde la dernière page pour qu'elle s'ouvre sans connexion. En ligne, c'est toujours la version récente qui est prise.
const CACHE = 'vigile';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) {
          const copy = r.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(u.pathname, copy)));
        }
        return r;
      })
      .catch(async () => (await caches.match(u.pathname)) || Response.error()),
  );
});
