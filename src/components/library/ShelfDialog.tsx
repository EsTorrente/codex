import { useState, type FormEvent } from 'react';
import { repo } from '../../data';
import { changed } from '../../data/library';
import type { Shelf } from '../../data/types';
import { Button, Modal } from '../ui';
import { ask } from '../confirm';
import { EmojiPicker, Swatches } from '../quests/pickers';

export default function ShelfDialog({ shelf, onClose, onDelete }: { shelf: Shelf; onClose: () => void; onDelete?: () => void }) {
  const [s, setS] = useState(shelf);
  const save = async (e: FormEvent) => { e.preventDefault(); await repo.saveShelf(s); changed(); onClose(); };
  const remove = async () => {
    if (!(await ask('Delete this shelf? Its books stay in your library.'))) return;
    await repo.deleteShelf(s.id); changed(); onClose(); onDelete?.();
  };
  return (
    <Modal open title={onDelete ? 'Edit shelf' : 'New shelf'} onClose={onClose}>
      <form className="form" onSubmit={save}>
        <div className="shelfname">
          <EmojiPicker value={s.icon} onChange={(icon) => setS({ ...s, icon })} />
          <label>Shelf name<input className="input" required placeholder="e.g. Fantasy" value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} /></label>
        </div>
        <label>Description (optional)<textarea className="input" rows={2} placeholder="A little description…" value={s.description ?? ''} onChange={(e) => setS({ ...s, description: e.target.value })} /></label>
        <fieldset><legend>Inside colour</legend><Swatches value={s.back} onChange={(back) => setS({ ...s, back })} /></fieldset>
        <fieldset><legend>Name tag colour</legend><Swatches value={s.tag} onChange={(tag) => setS({ ...s, tag })} /></fieldset>
        <div className="dialog-foot">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <button className="btn btn--primary" disabled={!s.name.trim()}>{onDelete ? 'Save shelf' : 'Create shelf'}</button>
          {onDelete && <Button variant="ghost" className="btn--delete" onClick={remove}>Delete</Button>}
        </div>
      </form>
    </Modal>
  );
}
