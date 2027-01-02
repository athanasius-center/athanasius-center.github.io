/* service worker: بيخلي الكتب المحفوظة تتقرأ من غير نت */
const SHELL = 'shell-v1';
const ASSET = /\/files\/(pubimg|pdf|audio)\//;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(['./', './publications.html', './style.css', './app.js']).catch(() => {})));
});

self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(req, {ignoreSearch: true});
    if (ASSET.test(url.pathname)) {
      if (hit) return hit;
      try { return await fetch(req); } catch (err) {
        return new Response('', {status: 504});
      }
    }
    try {
      const res = await fetch(req);
      return res;
    } catch (err) {
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const s = await caches.match('./publications.html', {ignoreSearch: true});
        if (s) return s;
      }
      return new Response('', {status: 504});
    }
  })());
});
