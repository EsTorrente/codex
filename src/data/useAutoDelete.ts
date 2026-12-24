import { useEffect } from 'react';
import { CHANGED, repo } from '.';
import { removeDraft } from './quests';

const DAY = 86_400_000;

/** Runs on every page. Reads storage directly, so it can't act on stale screen state. */
export function useAutoDelete() {
  useEffect(() => {
    let timer = 0, stopped = false, queue = Promise.resolve();
    const sweep = async () => {
      clearTimeout(timer);
      const prefs = await repo.getPrefs();
      if (stopped || !prefs?.autoDelete) return;
      const wait = prefs.autoDelete < 0 ? 4000 : prefs.autoDelete * DAY;
      const due = [];
      let next = Infinity;
      for (const t of await repo.listTasks()) {
        if (t.status !== 'finished') continue;
        // tasks finished before timestamps existed start counting now
        if (!t.completedAt) { t.completedAt = new Date().toISOString(); await repo.saveTask(t); }
        const left = Date.parse(t.completedAt!) + wait - Date.now();
        if (left <= 0) due.push(t); else next = Math.min(next, left);
      }
      if (due.length) {
        const recent = Object.entries(prefs.done ?? {}).filter(([, at]) => Date.now() - Date.parse(at) < 7 * DAY);
        await repo.setPrefs({ ...prefs, done: Object.fromEntries([...recent, ...due.map((t) => [t.id, t.completedAt!])]) });
        for (const t of due) await removeDraft({ ...t, kind: 'task' });
      }
      if (!stopped && next < Infinity) timer = window.setTimeout(run, Math.min(next, 60_000));
    };
    const run = () => { queue = queue.then(sweep).catch((e) => console.error('Auto-delete failed', e)); };
    window.addEventListener(CHANGED, run);
    document.addEventListener('visibilitychange', run);
    run();
    return () => { stopped = true; clearTimeout(timer); window.removeEventListener(CHANGED, run); document.removeEventListener('visibilitychange', run); };
  }, []);
}
