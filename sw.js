/* Border-Belt SOS service worker: caches the whole app so it starts without internet. */
const CACHE = 'bb-sos-v3';
const ASSETS = [
  './',
  './index.html',
  './dashboard.html',
  './manifest.webmanifest',
  './css/app.css',
  './css/dashboard.css',
  './js/i18n.js',
  './js/data.js',
  './js/app.js',
  './js/dashboard.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png',
  './icons/icon-32.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Live relay API is never cached.
  if (url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    const isDash = url.pathname.endsWith('/dashboard.html');
    const target = isDash ? './dashboard.html' : './index.html';
    event.respondWith(
      caches.match(target).then((cached) => cached || fetch(req).catch(() => caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
