import { toHtml } from '../../data/richtext';
import { useState, type FormEvent } from 'react';
import { CalendarDays, Pencil, Trash2 } from 'lucide-react';
import Check from './Check';
import { Choice, priorities, statuses } from './labels';
import { EntryTag, Files, usePrefs } from './extras';
import { Button, Modal } from '../ui';
import { daysLabel, formatDate } from '../../data/dashboard';
import { asNote, newItem, progress, removeDraft, saveDraft, setStatus, tickItem, withItems } from '../../data/quests';
import type { Draft, Item } from '../../data/types';

export default function EntryView({ initial, onClose, onEdit }:
  { initial: Draft; onClose: () => void; onEdit: (d: Draft) => void }) {
  const [d, setD] = useState(initial.kind === 'note' ? asNote(initial) : initial);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);
  const [prefs] = usePrefs();
  const items = d.subtasks ?? [];
  const noun = d.kind === 'checklist' ? 'item' : 'subtask';

  const update = (next: Draft) => { setD(next); saveDraft(next).catch(() => setError(true)); };
  const tick = (id: string, done: boolean) => update(withItems(d, tickItem(items, id, done)));
  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get('text')).trim();
    if (text) update(withItems(d, [...items, { ...newItem(), text }]));
    e.currentTarget.reset();
  };
  const rows = (list: Item[]) => list.map((i) => (
    <li key={i.id}>
      <div className={`row${i.done ? ' row--done' : ''}`}>
        <Check label={i.text} checked={i.done} onChange={(done) => tick(i.id, done)} /><span>{i.text}</span>
      </div>
      {!!i.subs?.length && <ul>{rows(i.subs)}</ul>}
    </li>
  ));

  return (
    <Modal open title={`${d.icon ?? ''} ${d.title}`} onClose={onClose}>
      <div className="sheet">
        {d.deadline && (
          <p className="due"><CalendarDays size={18} aria-hidden />{formatDate(d.deadline)}{d.status !== 'finished' && <strong>{daysLabel(d.deadline)}</strong>}</p>
        )}
        {d.kind === 'task' && (
          <div className="pair">
            <Choice label="Status" value={d.status!} options={statuses} onChange={(s) => update(setStatus(d, s))} />
            <Choice label="Priority" value={d.priority!} options={priorities} onChange={(priority) => update({ ...d, priority })} />
          </div>
        )}
        {d.kind === 'note' ? <div className="paper" style={{ background: d.color || undefined }} dangerouslySetInnerHTML={{ __html: toHtml(d.content || 'This page is still blank.') }} /> : (
          <section>
            <div className="sheet__progress"><h3>{d.kind === 'checklist' ? 'Items' : 'Subtasks'}</h3><span>{progress(d)}%</span></div>
            <progress max={100} value={progress(d)} aria-label="Progress" />
            <ul className="rows">{rows(items)}</ul>
            <form className="quick" onSubmit={add}>
              <input className="input" name="text" aria-label={`New ${noun}`} placeholder={`Add a ${noun}`} />
              <Button type="submit">Add</Button>
            </form>
          </section>
        )}
        {d.notes && <section><h3>Notes</h3><div className="paper">{d.notes}</div></section>}
        {!!d.tags?.length && <div className="meta">{d.tags.map((t) => <EntryTag key={t} name={t} style={prefs.tagStyles[t]} />)}</div>}
        <Files files={d.attachments} />
        {error && <p role="alert">That change couldn’t be saved.</p>}
        <footer>
          <Button variant="ghost" className="danger" onClick={() => (confirming ? removeDraft(d).then(onClose, () => setError(true)) : setConfirming(true))}>
            <Trash2 size={16} />{confirming ? 'Confirm delete' : 'Delete'}
          </Button>
          <Button onClick={() => onEdit(d)}><Pencil size={16} />Edit</Button>
        </footer>
      </div>
    </Modal>
  );
}
