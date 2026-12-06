/* NoxForm Background Alarm Push Handler */
self.addEventListener('push', (event) => {
  let payload = {
    title: 'NoxForm Workout Alarm',
    body: 'Time to start your scheduled training session.',
    alarmId: 'alarm',
    splitId: '',
    soundId: 'horizon',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: `noxform-alarm-${payload.alarmId}`,
    renotify: true,
    requireInteraction: true,
    vibrate: [240, 120, 240, 120, 360],
    data: {
      url: `/?ringAlarm=${encodeURIComponent(payload.alarmId)}`,
      alarmId: payload.alarmId,
      splitId: payload.splitId,
      soundId: payload.soundId,
    },
    actions: [
      { action: 'open-alarm', title: 'Open & Ring' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;

  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({
            type: 'NOXFORM_RING_ALARM',
            alarmId: event.notification.data?.alarmId,
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
