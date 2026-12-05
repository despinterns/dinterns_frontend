const cachePrefix = 'dinterns-offline-';
const cacheName = cachePrefix + 'v1';
const offlinePage = '/offline.html';
const offlineFiles = [offlinePage, '/status-pages.css', '/offline-reconnect.js', '/logo.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(offlineFiles))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
    .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  const fallback = request.mode === 'navigate' && request.destination === 'document'
    ? offlinePage
    : offlineFiles.includes(url.pathname) ? url.pathname : null;
  if (!fallback) return;

  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(fallback)) ?? Response.error();
  }));
});
