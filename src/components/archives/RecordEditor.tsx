import { useState, type FormEvent, type ReactNode } from 'react';
import { CalendarDays, ChevronDown, Link2, Palette, Pipette, SlidersHorizontal, Upload, X } from 'lucide-react';
import { repo } from '../../data';
import { connected, saveRecord } from '../../data/archive';
import { newId } from '../../data/newId';
import type { Archive } from '../../data/types';
import Cropper from '../library/Cropper';
import { usePrefs } from '../quests/extras';
import { TagEditor } from '../quests/pickers';
import { Button, Modal } from '../ui';
import Drop from './Drop';
import Picker from './Picker';
import { themes } from './theme';
import { kinds, ownerOf, type Field, type Kind } from './schema';
import TimePicker from './TimePicker';
import { useFileUrl } from '../../data/library';

function Preview({ id, pending }: { id: string; pending?: Blob }) {
  const url = useFileUrl(id, pending);
  return url ? <img src={url} alt="Preview" /> : null;
}

const essential = ['portrait', 'race', 'class', 'level', 'status', 'dm', 'category', 'description'];

export default function RecordEditor({ initial, all, categories, onClose }:
  { initial: Archive; all: Archive[]; categories: string[]; onClose: (saved?: Archive) => void }) {
  const others = all.filter((r) => r.id !== initial.id);
  const [d, setD] = useState<Archive>(() => {
    return connected(all, initial);
  });
  const [pending] = useState(() => new globalThis.Map<string, Blob>());
  const [raw, setRaw] = useState<{ key: string; file: File }>();
  const [prefs] = usePrefs();
  const folders = prefs.loreFolders ?? [];
  const [error, setError] = useState('');
  const { one, fields } = kinds[d.kind as Kind];
  const value = (key: string, v: string) => setD((o) => ({ ...o, values: { ...o.values, [key]: v } }));
  const plan = d.schedule ?? { days: [], start: '', end: '' };
  const when = (p: Partial<typeof plan>) => setD({ ...d, schedule: { ...plan, ...p } });

  const keep = (key: string, file: Blob, name: string) => {
    const id = newId();
    pending.set(id, file);
    setD((o) => ({ ...o, files: { ...o.files, [key]: { id, name, type: file.type } } }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!d.name.trim()) return setError('Give it a name first.');
    try {
      for (const f of Object.values(d.files)) { const file = pending.get(f.id); if (file) await repo.saveFile(f.id, file); }
      for (const [key, f] of Object.entries(initial.files)) if (d.files[key]?.id !== f.id) await repo.deleteFile(f.id);
      const saved = await saveRecord(all, { ...d, name: d.name.trim() });
      onClose(saved);
    } catch { setError('That didn’t save. Check browser storage and try again.'); }
  };

  const field = ({ key, label, type, options }: Field) =>
    type === 'image' || type === 'file' ? <div key={key} className={`drop-file drop-file--${type} drop-file--${key}`}>
      <label>{type === 'image' && d.files[key] ? <Preview id={d.files[key].id} pending={pending.get(d.files[key].id)} /> : <Upload size={24} aria-hidden />}
        {!(type === 'image' && d.files[key]) && <><strong>{label}</strong><small>{d.files[key] ? d.files[key].name : type === 'image' ? 'Tap to choose' : 'Choose a PDF or image'}</small></>}
        <input className="hidden" type="file" aria-label={label} accept={type === 'image' ? 'image/*' : 'image/*,application/pdf'} onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          if (f.size > 20_000_000) return setError('Please keep files under 20 MB.');
          if (type === 'image') setRaw({ key, file: f }); else keep(key, f, f.name);
        }} /></label>
      {d.files[key] && <button type="button" aria-label={`Remove ${label}`} onClick={() => { const { [key]: _, ...files } = d.files; setD({ ...d, files }); }}><X size={16} /></button>}
    </div>
      : type === 'select' ? <div key={key} className="field"><span>{label}</span><Drop label={label} value={d.values[key] ?? ''} options={options ?? categories} onChange={(v) => value(key, v)} /></div>
        : <label key={key} className={`field${type === 'area' ? ' field--wide' : ''}`}><span>{label}</span>
          {type === 'area' ? <textarea className="input" rows={2} value={d.values[key] ?? ''} onChange={(e) => value(key, e.target.value)} />
            : <input className="input" type={type ?? 'text'} min={1} value={d.values[key] ?? ''} onChange={(e) => value(key, e.target.value)} />}
        </label>;
  const visible = fields.filter((x) => x.key !== 'player' || ownerOf(d) === 'other');
  const image = visible.find((x) => x.type === 'image')!;
  const main = visible.filter((x) => x !== image && essential.includes(x.key));
  const extra = visible.filter((x) => !essential.includes(x.key));
  const section = (Icon: typeof Upload, title: string, body: ReactNode) => (
    <details className="extra"><summary><Icon size={18} aria-hidden />{title}<ChevronDown size={18} aria-hidden /></summary><div className="fieldgrid">{body}</div></details>
  );

  return (
    <Modal open title={`${initial.name ? 'Edit' : 'New'} ${one}`} onClose={() => onClose()}>
      {raw ? <Cropper file={raw.file} shape={raw.key === 'banner' ? 'banner' : d.kind === 'campaign' ? 'wide' : 'cover'} onRetake={(file) => setRaw({ ...raw, file })} onCancel={() => setRaw(undefined)}
        onDone={(blob) => { keep(raw.key, blob, raw.file.name); setRaw(undefined); }} /> : <form className={`sheet record-form kind--${d.kind}`} onSubmit={submit}>
        {d.kind === 'character' && <div className="pillrow seg">{['Mine', 'Another player’s'].map((label, i) => { const v = i ? 'other' : 'mine'; return <button type="button" key={v} aria-pressed={ownerOf(d) === v} onClick={() => value('owner', v)}>{label}</button>; })}</div>}
        <div className={`record-form__top record-form__top--${d.kind}`}>
          {field(image)}
          <div>
            <label className="field"><span>Name</span><input className="input record-form__name" placeholder={`Name your ${one}`} autoFocus value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></label>
            {d.kind === 'lore' && <div className="field"><span>Folder</span><Drop label="Not in a folder" value={folders.find((f) => f.id === d.values.folder)?.name ?? ''} options={folders.map((f) => f.name)} onChange={(n) => value('folder', folders.find((f) => f.name === n)?.id ?? '')} /></div>}
          </div>
        </div>
        <div className="fieldgrid">{main.map(field)}</div>
        {d.kind === 'character' && <fieldset className="picker look">
          <legend><Palette size={18} aria-hidden />Page style</legend>
          {field({ key: 'banner', label: 'Banner', type: 'image' })}
          <div className="swatches" role="group" aria-label="Page colour">
            {themes.map(([c, name]) => <button type="button" key={c} title={name} aria-label={name} aria-pressed={(d.values.theme || themes[0][0]) === c} style={{ background: c }} onClick={() => value('theme', c)} />)}
            <label className={`swatch-custom${d.values.theme && !themes.some(([c]) => c === d.values.theme) ? ' swatch-custom--on' : ''}`} title="Pick a custom colour">
              <Pipette size={14} aria-hidden /><input type="color" aria-label="Custom page colour" value={d.values.theme || themes[0][0]} onChange={(e) => value('theme', e.target.value)} /></label>
          </div>
        </fieldset>}
        {d.kind === 'campaign' && d.values.status !== 'Completed' && <fieldset className="picker schedule">
          <legend><CalendarDays size={18} aria-hidden />Usual meeting time</legend>
          <div className="pillrow">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name, i) => <button type="button" key={name} aria-pressed={plan.days.includes(i)}
            onClick={() => when({ days: plan.days.includes(i) ? plan.days.filter((x) => x !== i) : [...plan.days, i] })}>{name}</button>)}</div>
          {[...plan.days].sort().map((day) => { const t = plan.times?.[day] ?? plan; const set = (p: { start?: string; end?: string }) => when({ times: { ...plan.times, [day]: { start: t.start, end: t.end, ...p } } });
            return <div className="dayrow" key={day}><strong>{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day]}</strong>
              <TimePicker label="Starts" value={t.start} onChange={(start) => set({ start })} /><TimePicker label="Ends" value={t.end} onChange={(end) => set({ end })} /></div>; })}
        </fieldset>}
        {extra.length > 0 && section(SlidersHorizontal, 'More details', extra.map(field))}
        {section(Link2, 'Connections, tags and notes', <div className="field--wide sheet-group">
          <Picker others={others} links={d.links} labels={d.labels ?? {}} onChange={(links, labels) => setD((o) => ({ ...o, links, labels }))} />
          <TagEditor scope="archive" tags={d.tags} onChange={(tags) => setD((o) => ({ ...o, tags }))} />
          <label className="field"><span>Additional notes</span><textarea className="input" rows={2} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} /></label>
        </div>)}
        {error && <p role="alert">{error}</p>}
        <footer><Button variant="ghost" onClick={() => onClose()}>Cancel</Button><Button type="submit" disabled={!d.name.trim()}>{initial.created ? 'Save' : 'Create'}</Button></footer>
      </form>}
    </Modal>
  );
}
