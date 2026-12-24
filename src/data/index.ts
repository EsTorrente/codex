import { newId } from './newId';
import { indexedDbRepository } from './indexedDb';
import type { Book, Repository, Task } from './types';

export const repo: Repository = indexedDbRepository; // swap the backend here
export const CHANGED = 'grimoire:changed';

// Development only: add test data from the browser console until the editors exist.
if (import.meta.env.DEV) {
  const done = () => window.dispatchEvent(new Event(CHANGED));
  Object.assign(window, {
    grimoire: {
      addTask: (t: Partial<Task>) => repo.saveTask({ id: newId(), title: 'Test quest', priority: 'later', status: 'not-started', ...t }).then(done),
      addBook: (b: Partial<Book>) => repo.saveBook({ id: newId(), title: 'Test book', status: 'to-read', ...b }).then(done),
      clear: () => repo.clear().then(done),
    },
  });
}
