import { useCallback, useEffect, useState } from 'react';
import { CHANGED, repo } from '.';
import type { Book, Task } from './types';

export function useDashboard() {
  const [data, setData] = useState<{ tasks: Task[]; books: Book[]; name: string }>();
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const [tasks, books, name] = await Promise.all([repo.listTasks(), repo.listBooks(), repo.getName()]);
      setData({ tasks, books, name });
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void load();
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, [load]);

  const saveName = async (name: string) => {
    try { await repo.setName(name); await load(); } catch { setError(true); }
  };
  return { data, error, saveName };
}
