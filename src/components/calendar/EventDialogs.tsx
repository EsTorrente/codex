import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import EntryPanel from '../quests/EntryPanel';
import ReminderField from '../notify/ReminderField';
import TimePicker from '../archives/TimePicker';
import { EmojiPicker, Swatches } from '../quests/pickers';
import { Button, Modal } from '../ui';
import { ask } from '../confirm';
import { CHANGED, repo } from '../../data';
import { clockText, fromIso, type Item } from '../../data/calendar';
import { newId } from '../../data/newId';
import type { CalendarEvent } from '../../data/types';

const changed = () => window.dispatchEvent(new Event(CHANGED));
export const blankEvent = (date: string): CalendarEvent => ({ id: newId(), title: '', date });

export function EventEditor({ initial, onClose }: { initial: CalendarEvent; onClose: () => void }) {
  const [d, setD] = useState(initial);
  const [error, setError] = useState('');
  const set = (patch: Partial<CalendarEvent>) => setD((o) => ({ ...o, ...patch }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!d.title.trim() || !d.date) return setError('An event needs a title and a date.');
    if (d.end && !d.start) return setError('Add a start time, or clear the end time.');
    if (d.end && d.end !== '00:00' && d.end <= d.start!) return setError('The end time should be after the start.');
    try { await repo.saveEvent({ ...d, title: d.title.trim() }); changed(); onClose(); }
    catch { setError('That didn’t save. Check browser storage and try again.'); }
  };
  return (
    <Modal open title={initial.title ? 'Edit event' : 'New event'} onClose={onClose}>
      <form className="sheet" onSubmit={submit}>
        <div className="namerow">
          <EmojiPicker value={d.icon} onChange={(icon) => set({ icon })} />
          <input className="title-input" aria-label="Title" placeholder="Title" autoFocus value={d.title} onChange={(e) => set({ title: e.target.value })} />
        </div>
        <label className="field"><span>Date</span><input className="input" type="date" value={d.date} onChange={(e) => set({ date: e.target.value })} /></label>
        <div className="field"><span>Repeats</span>
          <div className="pillrow seg">{([[undefined, 'One time'], ['yearly', 'Yearly']] as const).map(([repeat, label]) => <button type="button" key={label} aria-pressed={d.repeat === repeat} onClick={() => set({ repeat })}>{label}</button>)}</div>
        </div>
        <div className="pair">
          <TimePicker label="Starts (optional)" value={d.start ?? ''} onChange={(start) => set({ start })} />
          <TimePicker label="Ends (optional)" value={d.end ?? ''} onChange={(end) => set({ end })} />
        </div>
        {(d.start || d.end) && <button type="button" className="linkish" onClick={() => set({ start: '', end: '' })}>Clear times</button>}
        <div className="field"><span>Colour</span><Swatches value={d.color} onChange={(color) => set({ color })} /></div>
        <ReminderField value={d.reminder} due={d.date} onChange={(reminder) => set({ reminder })} />
        <label className="field"><span>Notes (optional)</span><textarea className="input" rows={3} value={d.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} /></label>
        {error && <p role="alert">{error}</p>}
        <footer><Button variant="ghost" className="cancel" onClick={onClose}>Cancel</Button><Button type="submit">Save event</Button></footer>
      </form>
    </Modal>
  );
}

/** Opens whatever was clicked: the quest panel, the campaign page or the event card. */
export function useItemDetails() {
  const [item, setItem] = useState<Item>();
  const [editing, setEditing] = useState<CalendarEvent>();
  const go = useNavigate();
  const close = () => setItem(undefined);
  const open = (i: Item) => (i.type === 'session' ? go(`/archives/${i.campaign.id}`) : setItem(i));
  const remove = async (e: CalendarEvent) => {
    if (!(await ask(`Delete “${e.title}”?`))) return;
    try { await repo.deleteEvent(e.id); close(); changed(); } catch { void ask('That couldn’t be deleted.', 'OK', false); }
  };
  const dialogs = (
    <>
      {item?.type === 'quest' && <EntryPanel initial={{ ...item.task, kind: 'task' }} onClose={close} />}
      {item?.type === 'event' && (
        <Modal open title={item.type === 'event' && item.event.icon ? `${item.event.icon} ${item.title}` : item.title} onClose={close}>
          <div className="sheet">
            <p><strong>{fromIso(item.date).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</strong> {[item.start, item.end].filter(Boolean).map(clockText).join('–')}</p>
            {item.event.repeat === 'yearly' && <p>Every year</p>}
            {item.event.notes && <p className="paper">{item.event.notes}</p>}
            <footer>
              <Button variant="ghost" className="danger" onClick={() => void remove(item.event)}><Trash2 size={16} />Delete</Button>
              <Button onClick={() => { setEditing(item.event); close(); }}><Pencil size={16} />Edit</Button>
            </footer>
          </div>
        </Modal>
      )}
      {editing && <EventEditor initial={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
  return { open, dialogs };
}
