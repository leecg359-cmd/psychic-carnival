const CACHE_NAME = 'vendor-receipt-lite-pwa-v9';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME && k !== 'shared-inbox').map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method === 'POST' && new URL(req.url).pathname.endsWith('/share-target')) {
    event.respondWith((async () => {
      const files = (await req.formData()).getAll('docs');
      const inbox = await caches.open('shared-inbox');
      let i = 0;
      for (const f of files) {
        const type = f.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : f.type;
        await inbox.put('./inbox/' + Date.now() + '-' + i++, new Response(f, {
          headers: { 'content-type': type, 'x-name': encodeURIComponent(f.name) }
        }));
      }
      return Response.redirect('./', 303);
    })());
    return;
  }
  event.respondWith(caches.match(req).then(cached => cached || fetch(req)));
});
