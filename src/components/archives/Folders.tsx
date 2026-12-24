import { useState, type PointerEvent, type ReactElement } from 'react';
import { Folder, FolderPlus, Inbox, LayoutGrid, Pencil, Trash2 } from 'lucide-react';
import { CHANGED, repo } from '../../data';
import { newId } from '../../data/newId';
import type { Archive, LoreFolder } from '../../data/types';
import { Button, Modal } from '../ui';
import Drop from './Drop';

export default function Folders({ folders, entries, current, onPick, onSave, drag }: {
  folders: LoreFolder[]; entries: Archive[]; current: string; onPick: (id: string) => void;
  onSave: (f: LoreFolder[]) => void; drag: (id: string) => (e: PointerEvent<HTMLElement>) => void;
}) {
  const [name, setName] = useState('');
  const [renaming, setRenaming] = useState('');
  const [doomed, setDoomed] = useState<LoreFolder>();
  const [dest, setDest] = useState('');
  const others = folders.filter((f) => f.id !== doomed?.id);
  const remove = async () => {
    const to = others.find((f) => f.name === dest)?.id ?? '';
    for (const r of entries.filter((x) => x.values.folder === doomed!.id)) await repo.saveArchive({ ...r, values: { ...r.values, folder: to } });
    onSave(others.map((f) => (f.parent === doomed!.id ? { ...f, parent: doomed!.parent } : f)));
    setDoomed(undefined); onPick('');
    window.dispatchEvent(new Event(CHANGED));
  };
  const rows = (parent: string, depth: number): ReactElement[] => folders.filter((f) => (f.parent ?? '') === parent).flatMap((f) => [
    <li key={f.id} data-cell={`f:${f.id}`} className={current === f.id ? 'on' : ''} style={{ paddingLeft: depth * 16 }}>
      {renaming === f.id
        ? <input className="input" autoFocus aria-label="Folder name" defaultValue={f.name} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            onBlur={(e) => { const v = e.target.value.trim(); if (v) onSave(folders.map((x) => (x.id === f.id ? { ...x, name: v } : x))); setRenaming(''); }} />
        : <button type="button" onClick={() => onPick(f.id)} onPointerDown={drag(`f:${f.id}`)}><Folder size={16} aria-hidden />{f.name}<small>{entries.filter((r) => r.values.folder === f.id).length}</small></button>}
      {current === f.id && <>
        <button type="button" aria-label={`Rename ${f.name}`} onClick={() => setRenaming(f.id)}><Pencil size={14} /></button>
        <button type="button" aria-label={`Delete ${f.name}`} onClick={() => { setDest(''); setDoomed(f); }}><Trash2 size={14} /></button>
      </>}
    </li>,
    ...rows(f.id, depth + 1),
  ]);
  return (
    <aside className="folders card">
      <h2>Folders</h2>
      <ul>
        <li className={current ? '' : 'on'}><button type="button" onClick={() => onPick('')}><LayoutGrid size={16} aria-hidden />All entries</button></li>
        <li className={current === 'root' ? 'on' : ''} data-cell="f:"><button type="button" onClick={() => onPick('root')}><Inbox size={16} aria-hidden />Not in a folder</button></li>
        {rows('', 0)}
      </ul>
      <form className="newfolder" onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onSave([...folders, { id: newId(), name: name.trim(), parent: folders.some((f) => f.id === current) ? current : undefined }]);
        setName('');
      }}>
        <FolderPlus size={18} aria-hidden />
        <input aria-label="New folder name" placeholder={folders.some((f) => f.id === current) ? 'New subfolder…' : 'New folder…'} value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" disabled={!name.trim()}>Add</button>
      </form>
      <small>Drag entries or folders onto a folder to move them.</small>
      <Modal open={!!doomed} title="Delete folder" onClose={() => setDoomed(undefined)}>
        <div className="folder-delete">
          <p>Entries in “{doomed?.name}” are kept. Where should they go?</p>
          <Drop label="Top level" value={dest} options={others.map((f) => f.name)} onChange={setDest} />
          <div className="dialog-foot"><Button variant="ghost" onClick={() => setDoomed(undefined)}>Cancel</Button><Button className="btn--delete" onClick={remove}>Delete folder</Button></div>
        </div>
      </Modal>
    </aside>
  );
}
