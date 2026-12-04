self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET') {
    e.respondWith(fetch(e.request).catch(() => new Response('Internet nahi hai.', { status: 503 })));
  }
});
