// Lớp toán thầy Hoàng — Lightweight PWA Service Worker (Home Screen + Notifications)
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Keep network-first for all requests so live exams/grades/posts are never stale
self.addEventListener('fetch', () => {
  // Pass through to browser network stack directly
});

// Handle future Web Push payloads if push server is attached
self.addEventListener('push', (event) => {
  let data = { title: 'Lớp toán thầy Hoàng', body: 'Bạn có thông báo mới.' };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    if (event.data) data.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Lớp toán thầy Hoàng', {
      body: data.body || '',
      icon: '/assets/icons/icon-192.png',
      badge: '/assets/icons/icon-192.png',
      tag: data.tag || 'edulab-notif',
      data: data.data || { url: '/lop-hoc' },
    })
  );
});

// Focus or open the class portal when student taps a notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetData = event.notification.data || {};
  const targetUrl = targetData.url || '/lop-hoc';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'EDULAB_NOTIF_CLICK', payload: targetData });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
