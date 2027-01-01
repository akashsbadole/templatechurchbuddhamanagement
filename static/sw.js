// Only the offline notice is cached. Pages with personal data are never stored on the device.
self.addEventListener('install', (e) => { e.waitUntil(caches.open('v1').then((c) => c.add('/offline.html'))); self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
	if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html')));
});
