import { api } from '../lock/session';

const sw = () => `${import.meta.env.BASE_URL}sw.js`;

/** Lets this phone or computer receive reminders, and sends one to prove it. */
export async function enableReminders() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('This browser can’t receive reminders. On iPhone, add Codex to the Home Screen first and open it from there.');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked. Allow them for this site in the browser settings.');
  await navigator.serviceWorker.register(sw());
  const registration = await navigator.serviceWorker.ready;
  const { key } = (await (await api('/push/key')).json()) as { key: string };
  const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const subscription = (await registration.pushManager.getSubscription()) ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }));
  const response = await api('/push/sub', { method: 'PUT', body: JSON.stringify({ subscription: subscription.toJSON(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
  if (!response.ok) throw new Error('The test reminder couldn’t be sent. Try again.');
}

export async function disableReminders() {
  const subscription = await (await navigator.serviceWorker?.getRegistration(sw()))?.pushManager.getSubscription();
  if (!subscription) return;
  await api('/push/sub', { method: 'DELETE', body: JSON.stringify({ subscription: subscription.toJSON() }) });
  await subscription.unsubscribe();
}
