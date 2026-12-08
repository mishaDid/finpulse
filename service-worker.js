const VERSION = '1.0.0';
const CACHE = `finpulse-${VERSION}`;

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/views.css',
  './js/main.js',
  './js/config.js',
  './js/state.js',
  './js/storage.js',
  './js/actions.js',
  './js/utils.js',
  './js/data.js',
  './js/ui.js',
  './js/components.js',
  './js/router.js',
  './js/guards.js',
  './js/charts.js',
  './js/currency.js',
  './js/update.js',
  './js/views/home.js',
  './js/views/stats.js',
  './js/views/goals.js',
  './js/views/history.js',
  './js/views/settings.js',
  './assets/logo.svg',
  './assets/avatar.svg',
  './assets/icon-192.svg'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(cache => {
      // cache: 'reload' — принудительно тянем из сети, минуя HTTP-кеш
      return Promise.all(
        ASSETS.map(url =>
          fetch(new Request(url, { cache: 'reload' }))
            .then(res => { if (res.ok) cache.put(url, res); })
            .catch(() => {})
        )
      );
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.pathname.endsWith('version.json')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(req, clone)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(req, clone)).catch(() => {});
        return res;
      });
    })
  );
});
