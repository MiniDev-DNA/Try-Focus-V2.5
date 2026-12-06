const CACHE_NAME = 'focusspot-v2.5.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const cloned = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned)).catch(() => {});
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action || '';
  const data = (notification && notification.data) ? notification.data : {};
  const taskId = data.taskId ? String(data.taskId) : '';

  notification.close();

  event.waitUntil((async () => {
    try {
      const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (clientList && clientList.length > 0) {
        const targetClient = clientList.find((c) => c.focused) || clientList[0];
        if (!action && targetClient && typeof targetClient.focus === 'function') {
          await targetClient.focus().catch(() => {});
        }
        clientList.forEach((client) => {
          try {
            client.postMessage({
              type: 'NUQTAT_NOTIF_ACTION',
              action: action || 'open',
              taskId
            });
          } catch (_) {}
        });
        return;
      }

      if (self.clients && typeof self.clients.openWindow === 'function') {
        const query = taskId
          ? `./index.html?notifAction=${encodeURIComponent(action || 'open')}&taskId=${encodeURIComponent(taskId)}`
          : './index.html';
        await self.clients.openWindow(query);
      }
    } catch (_) {}
  })());
});
