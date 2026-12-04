// Lớp toán thầy Hoàng — PWA Service Worker (Home Screen + Background Web Push + App Badge)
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

// Receive real background Web Push even when the app / browser is closed
self.addEventListener('push', (event) => {
  let data = { title: 'Lớp toán thầy Hoàng', body: 'Bạn có thông báo mới từ thầy Hoàng.' };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    if (event.data) data.body = event.data.text();
  }

  const tasks = [
    self.registration.showNotification(data.title || 'Lớp toán thầy Hoàng', {
      body: data.body || '',
      icon: data.icon || '/assets/icons/icon-192.png',
      badge: data.badge || '/assets/icons/badge-96.png',
      tag: data.tag || 'edulab-notif',
      renotify: true,
      vibrate: [100, 50, 100],
      data: data.data || { url: '/lop-hoc' },
    }),
  ];

  // Update Home Screen App Icon red badge count (iOS 16.4+ PWA & Android)
  if (self.navigator && typeof self.navigator.setAppBadge === 'function') {
    const count = Number(data.unreadCount);
    tasks.push(
      self.navigator.setAppBadge(Number.isFinite(count) && count > 0 ? count : 1).catch(() => {})
    );
  }

  event.waitUntil(Promise.all(tasks));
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
