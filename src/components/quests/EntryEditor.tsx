import { newId } from '../../data/newId';
import { useState, type FormEvent } from 'react';
import { Paperclip, Sparkles } from 'lucide-react';
import ItemList from './ItemList';
import { Files, usePrefs } from './extras';
import ReminderField from '../notify/ReminderField';
import { EmojiPicker, Swatches, TagEditor } from './pickers';
import { repo } from '../../data';
import { Choice, priorities, statuses } from './labels';
import { Button, Modal } from '../ui';
import { daysLabel } from '../../data/dashboard';
import { asNote, saveDraft, setStatus, withItems } from '../../data/quests';
import type { Draft } from '../../data/types';

const presets = ['⭐', '🌿', '📚', '🎮', '🪄'];

export default function EntryEditor({ initial, isNew, onSaved, onCancel }:
  { initial: Draft; isNew: boolean; onSaved: (d: Draft) => void; onCancel: () => void }) {
  const [d, setD] = useState(initial.kind === 'note' ? asNote(initial) : initial);
  const [pending] = useState(() => new Map<string, File>());
  const [error, setError] = useState('');
  const set = (patch: Partial<Draft>) => setD((old) => ({ ...old, ...patch }));
  const note = d.kind === 'note';
  const untitled = !d.title.trim();
  const [prefs] = usePrefs();
  const folders = (prefs.folders ?? []).filter((f) => f.kind === d.kind);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (untitled) return;
    try {
      for (const f of d.attachments ?? []) { const file = pending.get(f.id); if (file) await repo.saveFile(f.id, file); }
      for (const f of initial.attachments ?? []) if (!d.attachments?.some((a) => a.id === f.id)) await repo.deleteFile(f.id);
      onSaved(await saveDraft(d));
    }
    catch { setError('That didn’t save. Check browser storage and try again.'); }
  };

  return (
    <Modal open title={`${isNew ? 'Create' : 'Edit'} ${d.kind}`} onClose={onCancel}>
      <form className="sheet editor" onSubmit={submit}>
        <input className="title-input" aria-label="Title" aria-describedby={untitled ? 'title-hint' : undefined} placeholder="Title" autoFocus value={d.title} onChange={(e) => set({ title: e.target.value })} />
        {untitled && <small className="hint" id="title-hint">Add a title to save.</small>}
        {!!folders.length && (
          <label className="field"><span>Folder</span>
            <select className="input" value={d.folder ?? ''} onChange={(e) => set({ folder: e.target.value || undefined })}>
              <option value="">No folder</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
        )}
        <div className="pair">
          <div className="field"><span>Icon</span>
            <div className="icons">
              {presets.map((i) => <button type="button" key={i} aria-pressed={d.icon === i} onClick={() => set({ icon: d.icon === i ? '' : i })}>{i}</button>)}
              <EmojiPicker presets={presets} value={d.icon} onChange={(icon) => set({ icon })} />
            </div>
          </div>
          {<div className="field"><span>Colour</span><Swatches value={d.color} onChange={(color) => set({ color })} /></div>}
        </div>
        {note && <textarea className="input paper" rows={12} aria-label="Note" placeholder="Start writing…" value={d.content ?? ''} onChange={(e) => set({ content: e.target.value })} />}
        {d.kind === 'task' && (
          <div className="pair">
            <div className="field"><span>Priority</span><Choice label="Priority" value={d.priority!} options={priorities} onChange={(priority) => set({ priority })} /></div>
            <div className="field"><span>Status</span><Choice label="Status" value={d.status!} options={statuses} onChange={(s) => setD((old) => setStatus(old, s))} /></div>
          </div>
        )}
        {!note && (
          <>
            <div className="field">
              <span>{d.kind === 'checklist' ? 'Items' : 'Subtasks'}</span>
              <ItemList noun={d.kind === 'checklist' ? 'Item' : 'Subtask'} items={d.subtasks ?? []} onChange={(s) => setD((old) => withItems(old, s))} />
            </div>
            <div className="field"><span>Deadline</span>
              <span className="deadline"><input className="input" aria-label="Deadline" type="date" value={d.deadline ?? ''} onChange={(e) => set({ deadline: e.target.value || undefined })} />
                {d.deadline && d.status !== 'finished' && <strong className="tag">{daysLabel(d.deadline)}</strong>}</span>
            </div>
            <label className="field"><span>Additional notes</span><textarea className="input" rows={2} placeholder="Add any extra notes…" value={d.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} /></label>
          </>
        )}
        <ReminderField value={d.reminder} due={d.kind === 'task' ? d.deadline : undefined} onChange={(reminder) => set({ reminder })} />
        <TagEditor tags={d.tags ?? []} onChange={(tags) => set({ tags })} />
        <label className="attach"><Paperclip size={15} />Attach images or files (10 MB max)<input type="file" multiple onChange={(e) => {
          const added = [...(e.target.files ?? [])].filter((f) => f.size <= 10_000_000).map((f) => {
            const id = newId();
            pending.set(id, f);
            return { id, name: f.name, type: f.type };
          });
          if (added.length < (e.target.files?.length ?? 0)) setError('Files over 10 MB were skipped.');
          set({ attachments: [...(d.attachments ?? []), ...added] });
          e.target.value = '';
        }} /></label>
        <Files files={d.attachments} pending={pending} onRemove={(id) => set({ attachments: d.attachments?.filter((a) => a.id !== id) })} />
        {error && <p role="alert">{error}</p>}
        <footer>
          <Button variant="ghost" className="cancel" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={untitled}>Save {d.kind}<Sparkles size={16} /></Button>
        </footer>
      </form>
    </Modal>
  );
}
