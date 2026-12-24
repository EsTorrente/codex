// Shows reminders, even while Codex is closed. It stores nothing.
self.addEventListener('push', (event) => {
  const { title = 'Codex', body = '', tag } = event.data?.json() ?? {};
  event.waitUntil(self.registration.showNotification(title, { body, tag, icon: 'assets/icon.png' }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.matchAll({ type: 'window' }).then(([open]) => (open ? open.focus() : clients.openWindow(self.registration.scope))));
});
