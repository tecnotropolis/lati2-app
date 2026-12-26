/* Lati2 — Service Worker (v10 Real-Time Auto-Update + Top Latidos Global) */
const CACHE_NAME = 'lati2-v10-realtime';
const STATIC_ASSETS = [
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

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.url.includes('/api/')) return;

  const isDocOrCode =
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    request.destination === 'script' ||
    request.destination === 'style';

  // Always fetch fresh HTML/CSS/JS from network with no-store so live deploys apply instantly
  const netReq = isDocOrCode ? new Request(request, { cache: 'no-store' }) : request;

  event.respondWith(
    fetch(netReq)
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
