import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Check, Pencil, Pipette, Plus, Smile, Trash2, X } from 'lucide-react';
import { Button, Modal } from '../ui';
import { EntryTag, usePrefs } from './extras';
import { CHANGED, repo } from '../../data';
import { removeTag } from '../../data/quests';

export function Popover({ label, trigger, className = '', children }:
  { label: string; trigger: ReactNode; className?: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return (
    <div ref={ref} className={`pop ${className}`} onKeyDown={(e) => { if (e.key === 'Escape' && open && !(e.target as Element).closest('select')) { e.preventDefault(); e.stopPropagation(); setOpen(false); } }}>
      <button type="button" className="pop__trigger" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{trigger}</button>
      {open && <div className="pop__panel" role="group" aria-label={label}>{children(() => setOpen(false))}</div>}
    </div>
  );
}

type Emoji = { unicode: string; label: string; tags?: string[]; group?: number };
const groups = [[0, '😀', 'Smileys'], [1, '👋', 'People'], [3, '🐱', 'Nature'], [4, '🍎', 'Food'], [5, '✈️', 'Travel'], [6, '⚽', 'Activities'], [7, '💡', 'Objects'], [8, '❤️', 'Symbols'], [9, '🏳️', 'Flags']] as const;

export function EmojiPicker({ value, onChange, presets }: { value?: string; onChange: (v: string) => void; presets?: string[] }) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState<Emoji[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(0);
  useEffect(() => {
    if (open && !all) void import('emojibase-data/en/compact.json').then((m) => setAll(m.default as Emoji[]), () => setFailed(true));
  }, [open, all]);
  const q = query.trim().toLowerCase();
  const found = all?.filter((x) => x.group !== undefined && x.group !== 2 && (q ? x.label.toLowerCase().includes(q) || x.tags?.some((t) => t.includes(q)) : x.group === group));
  const pick = (v: string) => { onChange(v); setQuery(''); setOpen(false); };
  return (
    <div className="pop pop--emoji">
      <button type="button" className="pop__trigger" aria-label="Choose icon" onClick={() => setOpen(true)}>
        {presets ? (value && !presets.includes(value) ? value : <Plus size={20} />) : value || <Smile size={20} />}
      </button>
      <Modal open={open} title="Choose an icon" onClose={() => setOpen(false)}>
        {open && (
          <div className="emoji">
            <input className="input" autoFocus aria-label="Search emoji" placeholder="Search all emojis…" value={query}
              onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
            <div className="emoji-tabs" role="group" aria-label="Category">
              {groups.map(([id, icon, name]) => <button type="button" key={id} title={name} aria-label={name} aria-pressed={!q && id === group} onClick={() => { setGroup(id); setQuery(''); }}>{icon}</button>)}
            </div>
            <div className="emoji-grid" key={q ? 'search' : group}>
              {found?.map((x) => <button type="button" key={x.unicode} title={x.label} aria-label={x.label} onClick={() => pick(x.unicode)}>{x.unicode}</button>)}
            </div>
            {!found?.length && <p role="status">{failed ? 'Emojis couldn’t load. Reload and try again.' : all ? 'No emoji matches that.' : 'Loading emojis…'}</p>}
            <Button variant="ghost" onClick={() => pick('')}>No icon</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

const palette = [['', 'Default'], ['#dde8c4', 'Sage'], ['#fbd3ae', 'Apricot'], ['#e8d9ef', 'Lavender'], ['#d3e3e6', 'Sky'], ['#fbe7b0', 'Honey']];

export function Swatches({ value = '', onChange }: { value?: string; onChange: (c: string) => void }) {
  const custom = !!value && !palette.some(([c]) => c === value);
  return (
    <div className="swatches" role="group" aria-label="Colour">
      {palette.map(([c, name]) => <button type="button" key={name} title={name} aria-label={name} aria-pressed={c === value} style={{ background: c || 'var(--cream)' }} onClick={() => onChange(c)} />)}
      <label className={`swatch-custom${custom ? ' swatch-custom--on' : ''}`} title="Pick a custom colour" style={custom ? { background: value } : undefined}>
        <Pipette size={14} aria-hidden />
        <input type="color" aria-label="Custom colour" value={value || '#fbf1dc'} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

export function TagEditor({ tags, onChange, manage = false, scope = 'quest' }: { scope?: 'quest' | 'book' | 'archive'; tags: string[]; onChange: (t: string[]) => void; manage?: boolean }) {
  const [prefs, save] = usePrefs();
  const [used, setUsed] = useState<string[]>([]);
  const [others, setOthers] = useState<string[]>([]);
  const key = scope === 'quest' ? 'tagStyles' : scope === 'book' ? 'bookTagStyles' : 'archiveTagStyles';
  const own = { ...prefs[key] };
  // Older book tags keep the look they were given before the two lists were split.
  const styles = scope === 'quest' ? own : { ...prefs.tagStyles, ...own };
  const [form, setForm] = useState<{ name: string; emoji: string; color: string; editing: boolean }>();
  const [error, setError] = useState('');
  useEffect(() => {
    const load = () => void Promise.all([repo.listTasks(), repo.listEntries(), repo.listBooks(), repo.listArchive()]).then(([a, b, c, d]) => {
      const names = (list: { tags?: string[] }[]) => list.flatMap((e) => e.tags ?? []);
      const sets = { quest: names([...a, ...b]), book: names(c), archive: names(d) };
      setUsed(sets[scope]); setOthers(Object.entries(sets).flatMap(([k, v]) => (k === scope ? [] : v)));
    });
    load();
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, []);
  const all = [...new Set([...Object.keys(own).filter((t) => !others.includes(t)), ...used, ...tags])].sort();
  const toggle = (t: string) => onChange(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t]);
  const open = (name = '') => { setError(''); setForm({ name, emoji: styles[name]?.emoji ?? '', color: styles[name]?.color ?? '', editing: !!name }); };
  const create = async () => {
    const name = form!.name.trim();
    if (!name) return setError('Name your tag first.');
    const twin = !form!.editing && all.find((t) => t.toLowerCase() === name.toLowerCase());
    if (twin) {
      if (!tags.includes(twin)) toggle(twin);
      return setError(`“${twin}” already exists, so it’s been selected.`);
    }
    try {
      await save({ [key]: { ...own, [name]: { emoji: form!.emoji, color: form!.color } } });
      if (!tags.includes(name)) toggle(name);
      setForm(undefined); setError('');
    } catch { setError('The tag couldn’t be saved.'); }
  };
  const [doomed, setDoomed] = useState('');
  const destroy = async (name: string) => {
    if (doomed !== name) return setDoomed(name);
    try {
      await removeTag(name, scope);
      const { [name]: _, ...rest } = own;
      await save({ [key]: rest });
      setForm(undefined);
    } catch { setError('The tag couldn’t be deleted.'); }
  };
  const list = (
    <ul className="options">
      {all.map((t) => (
        <li key={t}>
          {manage ? <span className="tagpick"><EntryTag name={t} style={styles[t]} /></span> : (
            <button type="button" className="tagpick" aria-pressed={tags.includes(t)} onClick={() => toggle(t)}>
              <EntryTag name={t} style={styles[t]} />{tags.includes(t) && <Check size={16} aria-hidden />}
            </button>
          )}
          <Button variant="ghost" aria-label={`Edit tag ${t}`} onClick={() => open(t)}><Pencil size={14} /></Button>
          {manage && <Button variant="ghost" className="danger" aria-label={`Delete tag ${t}`} onClick={() => void destroy(t)}>{doomed === t ? 'Delete?' : <Trash2 size={14} />}</Button>}
        </li>
      ))}
      {!all.length && <li>No tags yet.</li>}
    </ul>
  );
  return (
    <fieldset className="tagger">
      {!manage && <legend>Tags</legend>}
      {manage ? list : <Popover label="Select tags" trigger={<><span>Select tags…</span><ChevronDown size={16} /></>}>{() => list}</Popover>}
      <div className="meta">
        {tags.map((t) => (
          <button type="button" key={t} className="chip" aria-label={`Remove ${t}`} onClick={() => toggle(t)}><EntryTag name={t} style={styles[t]} /><X size={14} /></button>
        ))}
        <Button variant="ghost" className="add" onClick={() => open()}><Plus size={16} />Create new tag</Button>
      </div>
      {form && (
        <div className="tagform">
          <div className="quick">
            <EmojiPicker value={form.emoji} onChange={(emoji) => setForm({ ...form, emoji })} />
            <input className="input" autoFocus aria-label="Tag name" placeholder="Tag name" readOnly={form.editing} value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void create(); } }} />
          </div>
          <Swatches value={form.color} onChange={(color) => setForm({ ...form, color })} />
          <div className="quick"><Button disabled={!form.name.trim()} onClick={() => void create()}>{form.editing ? 'Update tag' : 'Create tag'}</Button><Button variant="ghost" className="add" onClick={() => setForm(undefined)}>Close</Button></div>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}
