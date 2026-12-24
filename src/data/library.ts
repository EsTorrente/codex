import { useCallback, useEffect, useState } from 'react';
import { CHANGED, repo } from '.';
import type { Book, Shelf } from './types';

export function useLibrary() {
  const [data, setData] = useState<{ books: Book[]; shelves: Shelf[] }>();
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    try {
      const [books, shelves] = await Promise.all([repo.listBooks(), repo.listShelves()]);
      setData({ books, shelves: shelves.sort((a, b) => a.order - b.order) });
    } catch { setError(true); }
  }, []);
  useEffect(() => {
    void load();
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, [load]);
  return { data, error };
}

export const changed = () => window.dispatchEvent(new Event(CHANGED));
export const timesRead = (b: Book) => b.sessions?.filter((s) => s.finish).length ?? 0;
export function swap<T>(list: T[], i: number, step: number) {
  const next = [...list];
  [next[i], next[i + step]] = [next[i + step], next[i]];
  return next;
}

export const collections = [
  { id: 'to-read', name: 'To read', match: (b: Book) => b.status === 'to-read' },
  { id: 'reading', name: 'Currently reading', match: (b: Book) => b.status === 'reading' },
  { id: 'favourites', name: 'Favourite books', match: (b: Book) => !!b.favourite },
] as const;

/** Object URL for a stored file, or for one that is not saved yet. */
export function useFileUrl(id?: string, pending?: Blob) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let made = '', gone = false;
    setUrl(undefined);
    void (pending ? Promise.resolve(pending) : id ? repo.getFile(id) : Promise.resolve(undefined)).then((blob) => {
      if (blob && !gone) setUrl((made = URL.createObjectURL(blob)));
    });
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [id, pending]);
  return url;
}
