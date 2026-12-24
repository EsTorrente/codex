import type { Repository } from './types';

let db: Promise<IDBDatabase> | undefined;
const open = () =>
  (db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('grimoire', 6);
    req.onupgradeneeded = () => {
      const d = req.result;
      for (const name of ['tasks', 'books', 'entries', 'shelves', 'archive', 'events'])
        if (!d.objectStoreNames.contains(name)) d.createObjectStore(name, { keyPath: 'id' });
      if (!d.objectStoreNames.contains('files')) d.createObjectStore('files');
      if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { db = undefined; reject(req.error); };
  }));

async function run<T>(store: string, mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const tx = (await open()).transaction(store, mode);
  const req = op(tx.objectStore(store));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result as T);
    tx.onabort = () => reject(tx.error);
  });
}

export const indexedDbRepository: Repository = {
  listTasks: () => run('tasks', 'readonly', (s) => s.getAll()),
  listBooks: () => run('books', 'readonly', (s) => s.getAll()),
  saveTask: (t) => run('tasks', 'readwrite', (s) => s.put(t)),
  saveBook: (b) => run('books', 'readwrite', (s) => s.put(b)),
  deleteBook: (id) => run('books', 'readwrite', (s) => s.delete(id)),
  listShelves: () => run('shelves', 'readonly', (s) => s.getAll()),
  saveShelf: (v) => run('shelves', 'readwrite', (s) => s.put(v)),
  deleteShelf: (id) => run('shelves', 'readwrite', (s) => s.delete(id)),
  listEvents: () => run('events', 'readonly', (s) => s.getAll()),
  saveEvent: (e) => run('events', 'readwrite', (s) => s.put(e)),
  deleteEvent: (id) => run('events', 'readwrite', (s) => s.delete(id)),
  listArchive: () => run('archive', 'readonly', (s) => s.getAll()),
  saveArchive: (r) => run('archive', 'readwrite', (s) => s.put(r)),
  deleteArchive: (id) => run('archive', 'readwrite', (s) => s.delete(id)),
  listEntries: () => run('entries', 'readonly', (s) => s.getAll()),
  saveEntry: (e) => run('entries', 'readwrite', (s) => s.put(e)),
  deleteEntry: (id) => run('entries', 'readwrite', (s) => s.delete(id)),
  deleteTask: (id) => run('tasks', 'readwrite', (s) => s.delete(id)),
  getPrefs: () => run('settings', 'readonly', (s) => s.get('prefs')),
  setPrefs: (p) => run('settings', 'readwrite', (s) => s.put(p, 'prefs')),
  saveFile: (id, f) => run('files', 'readwrite', (s) => s.put(f, id)),
  getFile: (id) => run('files', 'readonly', (s) => s.get(id)),
  deleteFile: (id) => run('files', 'readwrite', (s) => s.delete(id)),
  getName: async () => (await run<string | undefined>('settings', 'readonly', (s) => s.get('name'))) ?? '',
  setName: (name) => run('settings', 'readwrite', (s) => s.put(name, 'name')),
  async clear() {
    await run('events', 'readwrite', (s) => s.clear());
    await run('archive', 'readwrite', (s) => s.clear());
    await run('tasks', 'readwrite', (s) => s.clear());
    await run('entries', 'readwrite', (s) => s.clear());
    await run('files', 'readwrite', (s) => s.clear());
    await run('books', 'readwrite', (s) => s.clear());
    await run('shelves', 'readwrite', (s) => s.clear());
  },
};
