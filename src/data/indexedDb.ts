import type { Repository } from './types';

let db: Promise<IDBDatabase> | undefined;
const open = () =>
  (db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('grimoire', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('tasks', { keyPath: 'id' });
      req.result.createObjectStore('books', { keyPath: 'id' });
      req.result.createObjectStore('settings');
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
  getName: async () => (await run<string | undefined>('settings', 'readonly', (s) => s.get('name'))) ?? '',
  setName: (name) => run('settings', 'readwrite', (s) => s.put(name, 'name')),
  async clear() {
    await run('tasks', 'readwrite', (s) => s.clear());
    await run('books', 'readwrite', (s) => s.clear());
  },
};
