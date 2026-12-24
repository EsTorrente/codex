import { toPlain } from '../../data/richtext';
import { useState, type ReactNode } from 'react';
import { ChevronDown, GripVertical, Palette, Trash2 } from 'lucide-react';
import Check from './Check';
import { usePrefs } from './extras';
import { useDrag } from './useDrag';
import { Popover, Swatches } from './pickers';
import { Button, EmptyState } from '../ui';
import { CHANGED, repo } from '../../data';
import { asNote, saveDraft, tickItem, withItems } from '../../data/quests';
import type { Entry, Folder, Item } from '../../data/types';

export default function EntryBoard({ kind, entries, filtered, meta, onOpen, onError, empty }:
  { kind: Entry['kind']; entries: Entry[]; filtered: (e: Entry) => boolean; meta: (e: Entry) => ReactNode; onOpen: (e: Entry) => void; onError: () => void; empty: Parameters<typeof EmptyState>[0] }) {
  const [prefs, save] = usePrefs();
  const [closed, setClosed] = useState<string[]>([]);
  const [doomed, setDoomed] = useState('');
  const folders = (prefs.folders ?? []).filter((f) => f.kind === kind);
  const all = entries.filter((e) => e.kind === kind).sort((a, b) => (a.order ?? -1) - (b.order ?? -1));
  const home = (e: Entry) => (folders.some((f) => f.id === e.folder) ? e.folder! : '');

  /** cell is "e:<entry id>" (take its place) or "f:<folder id>", empty id meaning no folder. */
  const drop = async (id: string, cell: string) => {
    const [type, target] = cell.split(':');
    const moving = all.find((e) => e.id === id);
    if (!moving || target === id) return;
    const over = type === 'e' ? all.find((e) => e.id === target) : undefined;
    if (!over && home(moving) === target) return;
    const rest = all.filter((e) => e.id !== id);
    const at = over ? rest.indexOf(over) + (all.indexOf(moving) < all.indexOf(over) ? 1 : 0) : rest.length;
    rest.splice(at, 0, { ...moving, folder: (over ? home(over) : target) || undefined });
    try {
      for (const [order, e] of rest.entries()) await repo.saveEntry({ ...e, order });
      window.dispatchEvent(new Event(CHANGED));
    } catch { onError(); }
  };
  const drag = useDrag((id, cell) => void drop(id, cell));
  const setFolders = (next: Folder[]) => void save({ folders: next }).catch(onError);
  const others = (prefs.folders ?? []).filter((f) => f.kind !== kind);

  const patch = (id: string, p: Partial<Folder>) => setFolders([...others, ...folders.map((x) => (x.id === id ? { ...x, ...p } : x))]);
  /** The folder takes the place of the one it is dropped on. */
  const place = (id: string, target: string) => {
    const from = folders.findIndex((f) => f.id === id), to = folders.findIndex((f) => f.id === target);
    if (from < 0 || to < 0 || from === to) return;
    const next = [...folders];
    next.splice(to, 0, ...next.splice(from, 1));
    setFolders([...others, ...next]);
  };
  const dragFolder = useDrag((id, cell) => {
    const [type, target] = cell.split(':');
    const over = type === 'f' ? target : all.find((e) => e.id === target);
    place(id, typeof over === 'string' ? over : over ? home(over) : '');
  });

  const rows = (e: Entry, items: Item[]) => items.map((i) => (
    <li key={i.id}>
      <div className={`row${i.done ? ' row--done' : ''}`}>
        <Check label={i.text} checked={i.done} onChange={(done) => void saveDraft(withItems(e, tickItem(e.subtasks ?? [], i.id, done))).catch(onError)} /><span>{i.text}</span>
      </div>
      {!!i.subs?.length && <ul>{rows(e, i.subs)}</ul>}
    </li>
  ));

  const grid = (folder: string) => {
    const list = all.filter((e) => home(e) === folder && filtered(e));
    return (
      <div className="entries">
        {list.map((e, n) => (
          <article key={e.id} className={`card entry entry--${e.kind}`} data-cell={`e:${e.id}`} onPointerDown={drag(e.id)}
            style={{ background: e.color ? `${e.color}b3` : undefined }}
            onKeyDown={(k) => {
              const near = list[n + (k.key === 'ArrowUp' ? -1 : k.key === 'ArrowDown' ? 1 : 0)];
              if (k.altKey && near && near !== e) { k.preventDefault(); void drop(e.id, `e:${near.id}`); }
            }}>
            <button type="button" className="entry__open" onClick={() => onOpen(e)}>
              <strong>{e.icon} {e.title}</strong>
              {e.kind === 'note' && <span className="snippet">{toPlain(asNote(e).content)}</span>}
            </button>
            {e.kind === 'checklist' && (
              <ul className="rows">
                {rows(e, e.subtasks?.slice(0, 4) ?? [])}
                {(e.subtasks?.length ?? 0) > 4 && <li><small>{e.subtasks!.length - 4} more inside</small></li>}
              </ul>
            )}
            {meta(e.kind === 'note' ? (asNote(e) as Entry) : e)}
          </article>
        ))}
        {folder && !list.length && <p className="folder__empty">Drag a {kind === 'note' ? 'note' : 'checklist'} here.</p>}
      </div>
    );
  };

  return (
    <>
      {folders.map((f, n) => {
        const shut = closed.includes(f.id);
        return (
          <section key={f.id} className="folder" data-cell={`f:${f.id}`} style={f.color ? { background: `color-mix(in srgb, ${f.color} 55%, #fbf1dc)` } : undefined}>
            <header className="folder__head" onPointerDown={(e) => { if ((e.target as Element).closest('.grip')) dragFolder(f.id)(e); }}>
              <button type="button" className="grip" aria-label={`Move folder ${f.name}: drag, or use the up and down arrows`} title="Drag to reorder"
                onKeyDown={(k) => {
                  const near = folders[n + (k.key === 'ArrowUp' ? -1 : k.key === 'ArrowDown' ? 1 : 0)];
                  if (near && near !== f) { k.preventDefault(); place(f.id, near.id); }
                }}><GripVertical size={18} aria-hidden /></button>
              <Button variant="ghost" aria-label={`${shut ? 'Open' : 'Close'} ${f.name}`} aria-expanded={!shut} onClick={() => setClosed(shut ? closed.filter((x) => x !== f.id) : [...closed, f.id])}><ChevronDown size={18} /></Button>
              <input aria-label="Folder name" defaultValue={f.name} maxLength={40} onFocus={(e) => e.target.select()}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                onBlur={(e) => patch(f.id, { name: e.target.value.trim() || f.name })} />
              <small>{all.filter((e) => home(e) === f.id).length}</small>
              <Popover label={`Colour of ${f.name}`} className="pop--down folder__colour" trigger={<Palette size={16} />}>
                {() => <Swatches value={f.color} onChange={(color) => patch(f.id, { color })} />}
              </Popover>
              <Button variant="ghost" className="danger" aria-label={`Delete folder ${f.name}`} title="Delete folder (its contents are kept)"
                onClick={() => (doomed === f.id ? setFolders([...others, ...folders.filter((x) => x.id !== f.id)]) : setDoomed(f.id))}>
                {doomed === f.id ? 'Delete folder?' : <Trash2 size={16} />}
              </Button>
            </header>
            {!shut && grid(f.id)}
          </section>
        );
      })}
      <div className="loose" data-cell="f:">{grid('')}</div>
      {!all.length && !folders.length && <EmptyState {...empty} />}
    </>
  );
}
