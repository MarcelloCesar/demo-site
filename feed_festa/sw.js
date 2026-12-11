const CACHE_NAME = 'feedfesta-shell-v6';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

// Do NOT intercept navigate fetches with undefined fallback (avoids net::ERR_FAILED on dev/self-signed HTTPS).
// Web Push & notification click handlers remain active below.
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Hora do Feed!',
    body: 'Seja Real — mostre o que está acontecendo na sua mesa agora!',
    url: '/e/churrasco-enfermagem',
  };

  if (event.data) {
    try {
      payload = { ...payload, ...event.data.json() };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'feedfesta-mission-alert',
      renotify: true,
      vibrate: [180, 80, 180],
      data: { url: payload.url || '/e/churrasco-enfermagem' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/e/churrasco-enfermagem';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) {
            return client.navigate(targetUrl);
          }
          return client;
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
