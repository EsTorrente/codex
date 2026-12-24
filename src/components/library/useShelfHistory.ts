import { useEffect, useRef, useState } from 'react';
import { repo } from '../../data';
import { changed } from '../../data/library';
import type { Shelf } from '../../data/types';

/** While arranging, remembers each state of the shelves so it can be brought back. */
export default function useShelfHistory(shelves: Shelf[] | undefined, on: boolean) {
  const [{ steps, at }, set] = useState<{ steps: Shelf[][]; at: number }>({ steps: [], at: 0 });
  const busy = useRef(false);

  useEffect(() => {
    if (!on || !shelves) return set({ steps: [], at: 0 });
    if (busy.current) return;
    set((h) => {
      if (h.steps.length && JSON.stringify(h.steps[h.at]) === JSON.stringify(shelves)) return h;
      const next = [...h.steps.slice(0, h.at + 1), shelves];
      return { steps: next, at: next.length - 1 };
    });
  }, [on, shelves]);

  const go = async (to: number) => {
    const target = steps[to];
    if (!target || to === at || busy.current) return;
    busy.current = true;
    try {
      for (const s of shelves ?? []) if (!target.some((t) => t.id === s.id)) await repo.deleteShelf(s.id);
      for (const t of target) if (JSON.stringify(t) !== JSON.stringify(shelves?.find((s) => s.id === t.id))) await repo.saveShelf(t);
      set({ steps, at: to });
    } finally {
      busy.current = false;
      changed();
    }
  };

  return {
    canUndo: at > 0,
    canRedo: at < steps.length - 1,
    undo: () => go(at - 1),
    redo: () => go(at + 1),
    revert: () => go(0),
  };
}
