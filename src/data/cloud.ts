import { api, isOpen, subscribe } from '../components/lock/session';
import { CHANGED } from '.';
import type { Prefs, Repository } from './types';

// Records live in Cloudflare. Copies are held in memory only, and dropped on lock.
type Row = { id: string };
const lists = new Map<string, Promise<Map<string, Row>>>();
const files = new Map<string, Blob>();
const queues = new Map<string, Promise<unknown>>();

async function call(path: string, init?: RequestInit) {
  const response = await api(path, init);
  if (!response.ok && response.status !== 404) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? `Request failed (${response.status})`);
  }
  return response;
}

function warn(message: string) {
  document.querySelector('.sync-toast')?.remove();
  const toast = Object.assign(document.createElement('div'), { className: 'sync-toast', textContent: message });
  toast.setAttribute('role', 'alert');
  document.body.append(toast);
  setTimeout(() => toast.remove(), 6000);
}

/** Saves of the same item go one after another, so an older one can't land last. */
function write(path: string, init: RequestInit) {
  const next = (queues.get(path) ?? Promise.resolve()).catch(() => undefined).then(() => call(path, init).catch(async () => { await new Promise((wait) => setTimeout(wait, 2000)); return call(path, init); }));
  queues.set(path, next);
  return next.catch((error) => { warn(`That change wasn’t saved. ${navigator.onLine ? (error as Error).message : 'Check your connection.'}`); throw error; });
}

function load(store: string) {
  let list = lists.get(store);
  if (!list) {
    list = call(`/records/${store}`).then(async (r) => new Map(((await r.json()) as Row[]).map((row) => [row.id, row])));
    lists.set(store, list);
    list.catch(() => { lists.delete(store); warn('Couldn’t load your pages. Check your connection.'); });
  }
  return list;
}

// callers get copies, as they did with the browser database
const all = async <T>(store: string) => structuredClone([...(await load(store)).values()]) as T[];

// Changes show at once and travel to Cloudflare in the background.
let pending = 0;
async function send(store: string, path: string, init: RequestInit) {
  pending++;
  const sent = write(path, init)
    .catch((error) => { lists.delete(store); window.dispatchEvent(new Event(CHANGED)); throw error; }) // put the old version back
    .finally(() => { pending--; });
  if (navigator.onLine === false) await sent; // offline: let the form know, so nothing typed is lost
  else sent.catch(() => {});
}
window.addEventListener('beforeunload', (e) => { if (pending) e.preventDefault(); });

async function save(store: string, row: Row) {
  const json = JSON.stringify(row);
  const list = await load(store);
  const before = list.get(row.id);
  list.set(row.id, JSON.parse(json) as Row);
  try { await send(store, `/records/${store}/${row.id}`, { method: 'PUT', body: json }); }
  catch (error) { if (before) list.set(row.id, before); else list.delete(row.id); throw error; }
}

async function remove(store: string, id: string) {
  (await load(store)).delete(id);
  await send(store, `/records/${store}/${id}`, { method: 'DELETE' });
}

const setting = async <T>(id: string) => structuredClone(((await load('settings')).get(id) as { value?: T } | undefined)?.value);
const setSetting = (id: string, value: unknown) => save('settings', { id, value } as Row);

export const cloudRepository: Repository = {
  listTasks: () => all('tasks'),
  saveTask: (v) => save('tasks', v),
  deleteTask: (id) => remove('tasks', id),
  listBooks: () => all('books'),
  saveBook: (v) => save('books', v),
  deleteBook: (id) => remove('books', id),
  listShelves: () => all('shelves'),
  saveShelf: (v) => save('shelves', v),
  deleteShelf: (id) => remove('shelves', id),
  listEvents: () => all('events'),
  saveEvent: (v) => save('events', v),
  deleteEvent: (id) => remove('events', id),
  listArchive: () => all('archive'),
  saveArchive: (v) => save('archive', v),
  deleteArchive: (id) => remove('archive', id),
  listEntries: () => all('entries'),
  saveEntry: (v) => save('entries', v),
  deleteEntry: (id) => remove('entries', id),
  getPrefs: () => setting<Prefs>('prefs'),
  setPrefs: (p) => setSetting('prefs', p),
  getName: async () => (await setting<string>('name')) ?? '',
  setName: (name) => setSetting('name', name),
  async saveFile(id, file) {
    await write(`/files/${id}`, { method: 'PUT', body: file, headers: file.type ? { 'Content-Type': file.type } : {} });
    files.set(id, file);
  },
  async getFile(id) {
    const held = files.get(id);
    if (held) return held;
    const response = await call(`/files/${id}`);
    if (!response.ok) return undefined;
    const file = await response.blob();
    files.set(id, file);
    return file;
  },
  async deleteFile(id) {
    await write(`/files/${id}`, { method: 'DELETE' });
    files.delete(id);
  },
  async clear() {
    for (const store of ['events', 'archive', 'tasks', 'entries', 'books', 'shelves'])
      for (const id of (await load(store)).keys()) await remove(store, id);
  },
};

// Ask every 30 seconds, and on returning to the page, whether anything changed.
let version: number | undefined;
let timer = 0;
export async function sync() {
  if (!isOpen() || pending || document.visibilityState === 'hidden') return;
  try {
    const next = ((await (await call('/version')).json()) as { version: number }).version;
    if (pending) return; // our own changes are still on their way
    if (version !== undefined && next !== version) {
      lists.clear();
      window.dispatchEvent(new Event(CHANGED));
    }
    version = next;
  } catch { /* offline: try again next time */ }
}
subscribe(() => {
  window.clearInterval(timer);
  if (!isOpen()) { lists.clear(); files.clear(); queues.clear(); version = undefined; return; }
  timer = window.setInterval(() => void sync(), 30_000);
  void sync();
});
window.addEventListener('focus', () => void sync());
window.addEventListener('online', () => void sync());
document.addEventListener('visibilitychange', () => void sync());
