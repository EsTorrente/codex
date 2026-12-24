import { useState } from 'react';
import { Bell } from 'lucide-react';
import TimePicker from '../archives/TimePicker';
import type { Reminder } from '../../data/types';
import { disableReminders, enableReminders } from './device';

const choices = [[0, 'On the day'], [1, '1 day before'], [3, '3 days before'], [7, '1 week before']] as const;

export default function ReminderField({ value, due, onChange }: { value?: Reminder; due?: string; onChange: (r?: Reminder) => void }) {
  const [status, setStatus] = useState('');
  const r = value ?? { before: [], at: '09:00' };
  const on = r.before.length > 0;
  const toggle = (days: number) => {
    const before = r.before.includes(days) ? r.before.filter((x) => x !== days) : [...r.before, days];
    onChange(before.length ? { ...r, before } : undefined);
  };
  const run = (task: () => Promise<void>, done: string) => {
    setStatus('Working…');
    task().then(() => setStatus(done), (e: Error) => setStatus(e.message));
  };
  return (
    <fieldset className="reminder">
      <legend><Bell size={16} aria-hidden /> Remind me</legend>
      <div className="pillrow">{choices.map(([days, label]) => <button type="button" key={days} aria-pressed={r.before.includes(days)} onClick={() => toggle(days)}>{label}</button>)}</div>
      {on && <>
        {!due && <label className="field"><span>Date to count from</span><input className="input" type="date" required value={r.on ?? ''} onChange={(e) => onChange({ ...r, on: e.target.value })} /></label>}
        <TimePicker label="At" value={r.at} onChange={(at) => onChange({ ...r, at: at || '09:00' })} />
        <div className="pillrow">
          <button type="button" onClick={() => run(enableReminders, 'This device will get reminders.')}>Turn on for this device</button>
          <button type="button" onClick={() => run(disableReminders, 'This device won’t get reminders.')}>Turn off here</button>
          <button type="button" onClick={() => onChange(undefined)}>Remove reminder</button>
        </div>
      </>}
      {status && <p role="status">{status}</p>}
    </fieldset>
  );
}
