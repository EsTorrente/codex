import { API_URL } from '../../config/server';

// The pass lives in memory only, so reloading or reopening the page forgets it.
let token = '';
const listeners = new Set<() => void>();
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('grimoire-lock') : undefined;
const set = (next: string) => { token = next; listeners.forEach((f) => f()); };

export const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const isOpen = () => !!token;
export const expired = () => Date.now() > Number(token.split('.')[0]);

/** `everywhere` also locks other open tabs on this device. */
export function lock(everywhere = false) {
  document.querySelectorAll<HTMLDialogElement>('dialog.confirm').forEach((d) => d.close());
  set('');
  if (everywhere) channel?.postMessage('lock');
}
if (channel) channel.onmessage = () => lock();

export async function unlock(password: string) {
  let response: Response;
  try {
    response = await fetch(`${API_URL.replace(/\/+$/, '')}/unlock`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
  } catch {
    throw new Error('Couldn’t reach the lock. Check your internet connection.');
  }
  const data = (await response.json().catch(() => ({}))) as { token?: string; error?: string };
  if (!response.ok || !data.token) throw new Error(data.error ?? 'Something went wrong. Try again.');
  set(data.token);
}

/** A request to the private backend, carrying the pass. */
export async function api(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_URL.replace(/\/+$/, '')}${path}`, { ...init, headers });
  if (response.status === 401) lock();
  return response;
}
