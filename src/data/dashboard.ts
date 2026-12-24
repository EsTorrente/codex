import type { Book, BookStatus, Priority, Task } from './types';

export const priorityLabel: Record<Priority, string> = { urgent: 'Urgent', important: 'Important', later: 'Not urgent' };
export const statusLabel: Record<BookStatus, string> = { 'to-read': 'To read', reading: 'Reading', finished: 'Finished' };

const utc = (y: number, m: number, d: number) => Date.UTC(y, m, d) / 86_400_000;

export function daysUntil(deadline: string, now = new Date()) {
  const [y, m, d] = deadline.split('-').map(Number);
  return utc(y, m - 1, d) - utc(now.getFullYear(), now.getMonth(), now.getDate());
}

export const formatDate = (deadline: string) =>
  new Date(`${deadline}T00:00`).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });

export function daysLabel(deadline: string) {
  const n = daysUntil(deadline);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return n > 0 ? `In ${n} days` : `Overdue by ${-n} day${n === -1 ? '' : 's'}`;
}

/** Unfinished tasks, earliest deadline first, undated last. */
export const openTasks = (tasks: Task[]) =>
  tasks.filter((t) => t.status !== 'finished')
    .sort((a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'));

/** Monday to Sunday: finished this week, against those plus open tasks due by Sunday. */
export function weekProgress(tasks: Task[], now = new Date()) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const done = tasks.filter((t) => t.status === 'finished' && t.completedAt && new Date(t.completedAt) >= monday).length;
  const left = 6 - ((now.getDay() + 6) % 7);
  const due = openTasks(tasks).filter((t) => t.deadline && daysUntil(t.deadline, now) <= left).length;
  const total = done + due;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

export function reminder(tasks: Task[], books: Book[]): { text: string; task?: Task; book?: Book } {
  const task = openTasks(tasks).find((t) => t.deadline && daysUntil(t.deadline) >= 0);
  if (task) return { task, text: `“${task.title}” is due ${daysLabel(task.deadline!).toLowerCase()}.` };
  const book = books.find((b) => b.status === 'to-read') ?? books.find((b) => b.status === 'reading') ?? books[0];
  if (book) return { book, text: `How about some time with “${book.title}”?` };
  return { text: 'Welcome! Make yourself cozy. I’m glad you’re here.' };
}

/** Tasks finished on each day of this week, Monday first. */
export function weekBars(tasks: Task[], now = new Date()) {
  const first = now.getDate() - ((now.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), first + i).toDateString();
    return tasks.filter((t) => t.status === 'finished' && t.completedAt && new Date(t.completedAt).toDateString() === day).length;
  });
}
