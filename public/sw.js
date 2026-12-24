// St. Kidane Mehret Finote Semaetat Service Worker for Mobile Attendance PWA
// Bump CACHE_NAME on every sw.js change — activate() wipes every other store,
// which is how stale precaches get flushed from already-installed clients.
const CACHE_NAME = 'jkm-attendance-v4';
// Only truly static files are precached. HTML is deliberately excluded:
// precaching it can bake a stale app shell into installed clients.
const ASSETS_TO_CACHE = [
  '/manifest.json',
  '/logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Let API requests pass directly to network
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  if (event.request.method !== 'GET') {
    return;
  }

  // Hashed build assets are immutable — serve cache-first so repeat visits
  // don't wait on the network (the manifest hash changes per deploy).
  if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // Network-first for HTML/navigation: always try to serve the freshest
  // build so deployed fixes reach installed PWAs. cache:'no-cache' forces
  // revalidation past any stale browser HTTP-cache entry. Fall back to
  // cache when genuinely offline.
  event.respondWith(
    fetch(new Request(event.request, { cache: 'no-cache' }))
      .then((response) => {
        if (response.ok && url.origin === self.location.origin) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          return cachedResponse || caches.match('/index.html');
        });
      })
  );
});
