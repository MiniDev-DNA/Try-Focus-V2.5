const CACHE_NAME = 'focusspot-v2.5.1';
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

  if (reqUrl.pathname.endsWith('/version.json') || reqUrl.pathname === '/version.json') {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request, { ignoreSearch: event.request.mode === 'navigate' });
    if (cached) return cached;

    if (event.request.mode === 'navigate') {
      const cachedIndex = (await cache.match('./index.html')) || (await cache.match('./'));
      if (cachedIndex) return cachedIndex;
    }

    try {
      const networkResponse = await fetch(event.request);
      if (networkResponse && networkResponse.status === 200) {
        cache.put(event.request, networkResponse.clone()).catch(() => {});
      }
      return networkResponse;
    } catch (err) {
      const fallback = (await cache.match('./index.html')) || (await cache.match('./'));
      if (fallback) return fallback;
      throw err;
    }
  })());
});

self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'FOCUSSPOT_UPDATE_CACHE') return;
  const port = event.ports && event.ports[0];
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      const freshEntries = await Promise.all(
        CORE_ASSETS.map(async (asset) => {
          const res = await fetch(asset, { cache: 'no-store' });
          if (!res || !res.ok) {
            throw new Error('Failed to fetch ' + asset);
          }
          return [asset, res];
        })
      );
      await Promise.all(freshEntries.map(([asset, res]) => cache.put(asset, res)));
      if (port) port.postMessage({ ok: true });
    } catch (_) {
      if (port) port.postMessage({ ok: false });
    }
  })());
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
