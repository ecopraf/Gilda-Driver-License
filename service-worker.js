/* Generato da tools/build_sw.py — non modificare a mano */
const VERSION = "1.2.0-88c4299ec4";
const CACHE = `gdl-${VERSION}`;
const CORE = [
  "/",
  "/assets/css/base.css",
  "/assets/css/components.css",
  "/assets/css/views.css",
  "/assets/images/diagrams/carico.svg",
  "/assets/images/diagrams/cinture.svg",
  "/assets/images/diagrams/distanza.svg",
  "/assets/images/diagrams/fermata.svg",
  "/assets/images/diagrams/incrocio-destra.svg",
  "/assets/images/diagrams/luci.svg",
  "/assets/images/diagrams/rotatoria.svg",
  "/assets/images/diagrams/sorpasso.svg",
  "/assets/images/diagrams/tipi-strada.svg",
  "/assets/images/official/102.png",
  "/assets/images/official/104.png",
  "/assets/images/official/105.png",
  "/assets/images/official/107.png",
  "/assets/images/official/108.png",
  "/assets/images/official/110.png",
  "/assets/images/official/121.png",
  "/assets/images/official/122.png",
  "/assets/images/official/127.png",
  "/assets/images/official/128.png",
  "/assets/images/official/129.png",
  "/assets/images/official/130.png",
  "/assets/images/official/141.png",
  "/assets/images/official/15.png",
  "/assets/images/official/152.png",
  "/assets/images/official/154.png",
  "/assets/images/official/157.png",
  "/assets/images/official/16.png",
  "/assets/images/official/19.png",
  "/assets/images/official/2.png",
  "/assets/images/official/200.png",
  "/assets/images/official/207.png",
  "/assets/images/official/214.png",
  "/assets/images/official/218.png",
  "/assets/images/official/224.png",
  "/assets/images/official/24.png",
  "/assets/images/official/25.png",
  "/assets/images/official/254.png",
  "/assets/images/official/26.png",
  "/assets/images/official/275.png",
  "/assets/images/official/280.png",
  "/assets/images/official/282.png",
  "/assets/images/official/3.png",
  "/assets/images/official/32.png",
  "/assets/images/official/37.png",
  "/assets/images/official/4.png",
  "/assets/images/official/40.png",
  "/assets/images/official/41.png",
  "/assets/images/official/44.png",
  "/assets/images/official/46.png",
  "/assets/images/official/5.png",
  "/assets/images/official/502.png",
  "/assets/images/official/517.png",
  "/assets/images/official/52.png",
  "/assets/images/official/54.png",
  "/assets/images/official/547.png",
  "/assets/images/official/55.png",
  "/assets/images/official/56.png",
  "/assets/images/official/563.png",
  "/assets/images/official/567.png",
  "/assets/images/official/59.png",
  "/assets/images/official/6.png",
  "/assets/images/official/62.png",
  "/assets/images/official/63.png",
  "/assets/images/official/68.png",
  "/assets/images/official/76.png",
  "/assets/images/official/8.png",
  "/assets/images/official/84.png",
  "/assets/images/official/85.png",
  "/assets/images/official/86.png",
  "/assets/images/official/92.png",
  "/assets/images/official/93.png",
  "/assets/images/official/94.png",
  "/assets/images/official/95.png",
  "/assets/images/signs/limite-30.svg",
  "/assets/images/signs/limite-50.svg",
  "/assets/images/signs/limite-90.svg",
  "/assets/js/chrome.js",
  "/assets/js/core/date.js",
  "/assets/js/core/exam.js",
  "/assets/js/core/format.js",
  "/assets/js/core/import.js",
  "/assets/js/core/quiz.js",
  "/assets/js/core/rng.js",
  "/assets/js/core/stats.js",
  "/assets/js/core/storage.js",
  "/assets/js/data.js",
  "/assets/js/db.js",
  "/assets/js/diagrams.js",
  "/assets/js/icons.js",
  "/assets/js/main.js",
  "/assets/js/router.js",
  "/assets/js/sign-visual.js",
  "/assets/js/signs-render.js",
  "/assets/js/signs-symbols.js",
  "/assets/js/store.js",
  "/assets/js/ui.js",
  "/assets/js/views/credits.js",
  "/assets/js/views/dashboard.js",
  "/assets/js/views/exam-runner.js",
  "/assets/js/views/exam-session.js",
  "/assets/js/views/exam.js",
  "/assets/js/views/learn.js",
  "/assets/js/views/lesson.js",
  "/assets/js/views/practice.js",
  "/assets/js/views/progress.js",
  "/assets/js/views/quiz.js",
  "/assets/js/views/settings-app.js",
  "/assets/js/views/settings-backup.js",
  "/assets/js/views/settings-bank.js",
  "/assets/js/views/settings-profile.js",
  "/assets/js/views/settings.js",
  "/assets/js/views/signs.js",
  "/data/assets/catalog.json",
  "/data/assets/commons-signs.json",
  "/data/assets/credits.json",
  "/data/assets/sign-map.json",
  "/data/config/app.json",
  "/data/lessons/01.json",
  "/data/lessons/02.json",
  "/data/lessons/03.json",
  "/data/lessons/04.json",
  "/data/lessons/05.json",
  "/data/lessons/06.json",
  "/data/lessons/07.json",
  "/data/lessons/08.json",
  "/data/lessons/09.json",
  "/data/lessons/10.json",
  "/data/lessons/11.json",
  "/data/lessons/12.json",
  "/data/lessons/13.json",
  "/data/lessons/14.json",
  "/data/lessons/15.json",
  "/data/lessons/16.json",
  "/data/lessons/17.json",
  "/data/lessons/18.json",
  "/data/lessons/19.json",
  "/data/lessons/20.json",
  "/data/lessons/21.json",
  "/data/lessons/22.json",
  "/data/lessons/23.json",
  "/data/lessons/24.json",
  "/data/lessons/25.json",
  "/data/lessons/index.json",
  "/data/quizzes/bank.json",
  "/data/quizzes/official.json",
  "/data/signs/signs.json",
  "/icons/apple-touch-icon.png",
  "/icons/favicon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/icon.svg",
  "/manifest.json"
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(async (url) => {
      try {
        const response = await fetch(url, { cache: 'reload' });
        if (response && response.ok) await cache.put(url, response.clone());
      } catch (error) {
        /* una risorsa mancante non deve bloccare l'installazione */
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('gdl-') && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    return new Response('Risorsa non disponibile offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cache = await caches.open(CACHE);
    return (await cache.match(request)) || (await cache.match('/index.html')) || (await cache.match('/')) ||
      new Response('Sei offline e la pagina non è in cache.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  const network = fetch(request).then((response) => {
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => null);
  return hit || (await network) || new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }
  if (url.pathname.startsWith('/data/')) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});
