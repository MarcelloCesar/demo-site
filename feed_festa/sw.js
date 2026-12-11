const CACHE_NAME = 'feedfesta-shell-v5';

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

// Serve dynamic per-event Web App Manifest for Android/Chrome PWA installability,
// while leaving all page navigations untouched (no offline fallback error).
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && url.pathname.startsWith('/ff-manifest/')) {
    const slugMatch = url.pathname.match(/^\/ff-manifest\/([^/]+)\.webmanifest$/);
    const slug = slugMatch ? decodeURIComponent(slugMatch[1]).trim().toLowerCase() : '';
    const name = url.searchParams.get('name') || 'FeedFesta';
    const gt = url.searchParams.get('gt') || '';
    const basePath = slug ? `/e/${encodeURIComponent(slug)}` : '/e/churrasco-enfermagem';
    const startUrl = gt ? `${basePath}?ff_gt=${encodeURIComponent(gt)}` : basePath;

    const manifest = {
      id: basePath,
      name,
      short_name: 'FeedFesta',
      description:
        'O feed ao vivo da sua festa. Câmera, pilha de fotos, missões e telão em tempo real.',
      start_url: startUrl,
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#F7F5F0',
      theme_color: '#121212',
      lang: 'pt-BR',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
    };

    event.respondWith(
      new Response(JSON.stringify(manifest), {
        status: 200,
        headers: {
          'Content-Type': 'application/manifest+json',
          'Cache-Control': 'no-store',
        },
      })
    );
  }
});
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
