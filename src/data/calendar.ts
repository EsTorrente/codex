import { useCallback, useEffect, useState } from 'react';
import { CHANGED, repo } from '.';
import type { Archive, CalendarEvent, Task } from './types';

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = (s: string) => new Date(`${s}T00:00`);
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

export type Item = { key: string; date: string; start: string; end: string; title: string; color: string } &
  ({ type: 'quest'; task: Task } | { type: 'session'; campaign: Archive } | { type: 'event'; event: CalendarEvent });

/** Midnight reads as 24. */
export const clockText = (t: string) => t.replace(/^00:/, '24:');

export const typeColor = { quest: '#dde3bd', session: '#c6d8c6', event: '#f3c9b5' };

export interface Sources { tasks: Task[]; records: Archive[]; events: CalendarEvent[] }

/** Everything dated between two days (inclusive). Sessions are worked out from the schedule, never stored. */
export function itemsBetween(from: Date, to: Date, { tasks, records, events }: Sources): Item[] {
  const first = iso(from), last = iso(to), inside = (d: string) => d >= first && d <= last;
  const out: Item[] = [];
  for (const task of tasks) if (task.status !== 'finished' && task.deadline && inside(task.deadline))
    out.push({ type: 'quest', task, key: task.id, date: task.deadline, start: '', end: '', title: task.title, color: typeColor.quest });
  // yearly events appear on the same day of every year from their first one; 29 February falls back to the 28th
  const dates = (e: CalendarEvent) => {
    if (e.repeat !== 'yearly') return [e.date];
    const [year, month, day] = e.date.split('-').map(Number);
    const found: string[] = [];
    for (let y = Math.max(year, from.getFullYear()); y <= to.getFullYear(); y++)
      found.push(iso(new Date(y, month - 1, Math.min(day, new Date(y, month, 0).getDate()))));
    return found;
  };
  for (const event of events) for (const date of dates(event)) if (inside(date))
    out.push({ type: 'event', event, key: `${event.id}:${date}`, date, start: event.start ?? '', end: event.end ?? '', title: event.title, color: event.color || typeColor.event });
  const running = records.filter((r) => r.kind === 'campaign' && (r.values.status || 'Ongoing') === 'Ongoing' && !r.values.archived && r.schedule?.days.length);
  for (let d = from; iso(d) <= last; d = addDays(d, 1)) for (const campaign of running) {
    const s = campaign.schedule!, date = iso(d);
    if (!s.days.includes(d.getDay()) || (campaign.created && date < iso(new Date(campaign.created)))) continue;
    const time = s.times?.[d.getDay()] ?? s;
    out.push({ type: 'session', campaign, key: `${campaign.id}:${date}`, date, start: time.start, end: time.end, title: campaign.name, color: typeColor.session });
  }
  return out.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start) || a.title.localeCompare(b.title));
}

export function useCalendar() {
  const [data, setData] = useState<Sources>();
  const [error, setError] = useState(false);
  const load = useCallback(() => {
    Promise.all([repo.listTasks(), repo.listArchive(), repo.listEvents()])
      .then(([tasks, records, events]) => setData({ tasks, records, events }), () => setError(true));
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, [load]);
  return { data, error };
}
