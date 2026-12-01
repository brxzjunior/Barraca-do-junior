const CACHE_NAME = 'barraca-junior-v1';

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/catalogo.html',
  '/manifest.json',
  '/assets/css/tokens.css',
  '/assets/css/tailwind.css',
  '/assets/css/main.css',
  '/assets/js/config.js',
  '/assets/js/main.js',
  '/assets/js/catalog.js',
  '/assets/js/pwa.js',
  '/assets/js/animations.js',
  '/assets/js/i18n/index.js',
  '/assets/js/i18n/pt-BR.js',
  '/assets/js/i18n/en.js',
  '/assets/js/i18n/es.js',
  '/assets/icons/favicon.svg',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/assets/icons/apple-touch-icon.png',
  '/assets/images/hero-pastel.webp',
  '/assets/images/hero-pastel-800.webp',
  '/assets/images/hero-pastel.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return caches.match('/index.html');
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    }),
  );
});
