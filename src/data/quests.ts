import { newId } from './newId';
import { CHANGED, repo } from '.';
import type { Draft, Entry, Item, Task, TaskStatus } from './types';

export const newItem = (): Item => ({ id: newId(), text: '', done: false });

const leaves = (items: Item[] = []) => items.flatMap((i) => (i.subs?.length ? i.subs : [i]));

export function progress(e: { subtasks?: Item[]; status?: TaskStatus }) {
  const all = leaves(e.subtasks);
  if (!all.length) return e.status === 'finished' ? 100 : 0;
  return Math.round((all.filter((i) => i.done).length / all.length) * 100);
}

export const setDone = (i: Item, done: boolean): Item => ({ ...i, done, subs: i.subs?.map((s) => ({ ...s, done })) });

export const setStatus = <T extends { status?: TaskStatus; completedAt?: string; subtasks?: Item[] }>(t: T, status: TaskStatus): T => ({
  ...t,
  status,
  completedAt: status === 'finished' ? t.completedAt ?? new Date().toISOString() : undefined,
  subtasks: status === 'finished' ? t.subtasks?.map((i) => setDone(i, true)) : t.subtasks,
});

/** Ticks an item or sub-item and keeps the parent in step. */
export const tickItem = (items: Item[], id: string, done: boolean) => items.map((i): Item => {
  if (i.id === id) return setDone(i, done);
  const subs = i.subs?.map((s) => (s.id === id ? { ...s, done } : s));
  return { ...i, subs, done: subs?.length ? subs.every((s) => s.done) : i.done };
});

/** Drops blank rows; an item with subtasks is done only when all of them are. */
const clean = (items: Item[] = []): Item[] =>
  items.filter((i) => i.text.trim() || i.subs?.some((s) => s.text.trim())).map((i) => {
    const subs = i.subs?.filter((s) => s.text.trim());
    return { ...i, subs, done: subs?.length ? subs.every((s) => s.done) : i.done };
  });

/** Notes are just title, text and tags; anything older is folded into the text so nothing is lost. */
export const asNote = (d: Draft): Draft => ({
  id: d.id, kind: 'note', folder: d.folder, order: d.order, title: d.title, tags: d.tags, icon: d.icon, color: d.color, attachments: d.attachments,
  content: [d.content, d.notes, d.subtasks?.map((i) => `- ${i.text}`).join('\n')].filter(Boolean).join('\n\n'),
});

/** Changing subtasks can reopen a finished task. */
export const withItems = (d: Draft, subtasks: Item[]): Draft => ({
  ...d, subtasks,
  ...(d.status === 'finished' && subtasks.some((i) => i.text && !i.done) ? { status: 'in-progress' as const, completedAt: undefined } : {}),
});

export async function saveDraft(draft: Draft) {
  const d = draft.kind === 'note' ? asNote(draft) : draft;
  const value = { ...d, title: d.title.trim(), subtasks: d.kind === 'note' ? undefined : clean(d.subtasks), tags: [...new Set(d.tags?.map((t) => t.trim()).filter(Boolean))] };
  if (d.kind === 'task') await repo.saveTask(value as Task);
  else await repo.saveEntry(value as Entry);
  window.dispatchEvent(new Event(CHANGED));
  return value;
}

export async function removeTag(name: string, scope: 'quest' | 'book' | 'archive' = 'quest') {
  if (scope === 'archive') {
    for (const r of await repo.listArchive())
      if (r.tags.includes(name)) await repo.saveArchive({ ...r, tags: r.tags.filter((t) => t !== name) });
    window.dispatchEvent(new Event(CHANGED));
    return;
  }
  if (scope === 'book') {
    for (const b of await repo.listBooks())
      if (b.tags?.includes(name)) await repo.saveBook({ ...b, tags: b.tags.filter((t) => t !== name) });
    return;
  }
  const tasks = (await repo.listTasks()).map((t) => ({ ...t, kind: 'task' as const }));
  for (const d of [...tasks, ...(await repo.listEntries())])
    if (d.tags?.includes(name)) await saveDraft({ ...d, tags: d.tags.filter((t) => t !== name) });
}

export async function removeDraft(d: Draft) {
  for (const f of d.attachments ?? []) await repo.deleteFile(f.id);
  await (d.kind === 'task' ? repo.deleteTask(d.id) : repo.deleteEntry(d.id));
  window.dispatchEvent(new Event(CHANGED));
}
