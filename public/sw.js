/* Lati2 — Service Worker (v9 Interactive Landing + Real Payments + PWA) */
const CACHE_NAME = 'lati2-v9-landing';
const STATIC_ASSETS = [
  '/',
  '/descargar',
  '/styles.css',
  '/descargar.css',
  '/icons.js',
  '/sounds.js',
  '/app.js',
  '/descargar.js',
  '/manifest.json',
  '/assets/brand/app-icon.jpg',
  '/assets/brand/mascot-icon.jpg',
  '/assets/brand/mascot-logo.jpg',
  '/assets/brand/aurora-bg.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.url.includes('/api/')) return;
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(request))
  );
});
