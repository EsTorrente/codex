import { newId } from '../../data/newId';
import { useState, type FormEvent } from 'react';
import { BookDashed, BookOpen, Image, Sparkles } from 'lucide-react';
import { repo } from '../../data';
import { statusLabel } from '../../data/dashboard';
import { changed, useFileUrl } from '../../data/library';
import type { Book, Shelf } from '../../data/types';
import { ask } from '../confirm';
import { TagEditor } from '../quests/pickers';
import { Button, Modal } from '../ui';
import Cropper from './Cropper';

function Upload({ title, text, url, onFile }: { title: string; text: string; url?: string; onFile: (f: File) => void }) {
  return (
    <label className="upload">
      <span className="upload__art">{url ? <img src={url} alt="" /> : <Sparkles aria-hidden />}</span>
      <span className="upload__text"><strong>{title}</strong><small>{text}</small><span className="upload__btn"><Image size={16} aria-hidden />{url ? 'Replace' : 'Choose file'}</span></span>
      <input className="hidden" type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
    </label>
  );
}

/** Adds a book, or edits the details and photos of an existing one. */
export default function BookDialog({ book, shelf, shelves, books = [], onClose }: { book?: Book; shelf?: Shelf; shelves: Shelf[]; books?: Book[]; onClose: () => void }) {
  const [b, setB] = useState<Book>(book ?? { id: newId(), title: '', status: 'to-read', owned: false });
  const [on, setOn] = useState(() => shelves.filter((s) => (book ? s.bookIds.includes(book.id) : s.id === shelf?.id)).map((s) => s.id));
  const [photo, setPhoto] = useState<Blob>();
  const [raw, setRaw] = useState<{ file: File; shape: 'spine' | 'cover' }>();
  const [cover, setCover] = useState<Blob>();
  const coverUrl = useFileUrl(b.cover, cover);
  const spineUrl = useFileUrl(b.spine, photo);
  const set = (p: Partial<Book>) => setB((v) => ({ ...v, ...p }));
  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const store = async (file: Blob | undefined, old?: string) => {
        if (!file) return old;
        const id = newId();
        await repo.saveFile(id, file);
        if (old) await repo.deleteFile(old);
        return id;
      };
      await repo.saveBook({ ...b, spine: await store(photo, b.spine), cover: await store(cover, b.cover), title: b.title.trim() });
      await Promise.all(shelves.filter((s) => s.bookIds.includes(b.id) !== on.includes(s.id)).map((s) =>
        repo.saveShelf({ ...s, bookIds: on.includes(s.id) ? [...s.bookIds, b.id] : s.bookIds.filter((x) => x !== b.id) })));
      changed(); onClose();
    } catch { void ask('Couldn’t save. Your browser storage may be full.', 'OK', false); }
  };
  const field = (key: 'title' | 'author' | 'series' | 'description', label: string, placeholder = '') => (
    <label>{label}<input className="input" required={key === 'title'} placeholder={placeholder} value={b[key] ?? ''} onChange={(e) => set({ [key]: e.target.value })} /></label>
  );
  const others = books.filter((x) => shelf && !shelf.bookIds.includes(x.id));
  const coverUpload = <Upload title="Add cover photo" text="Upload a cover image" url={coverUrl} onFile={(file) => setRaw({ file, shape: 'cover' })} />;

  return (
    <Modal open icon={<BookOpen aria-hidden />} title={raw ? (raw.shape === 'cover' ? 'Cover photo' : 'Spine photo') : book ? 'Edit book' : 'Add a book'} onClose={onClose}>
      {raw ? <Cropper file={raw.file} shape={raw.shape} lock={raw.shape === 'cover' ? 2 / 3 : undefined} onRetake={(file) => setRaw({ ...raw, file })} onCancel={() => setRaw(undefined)} onDone={(blob) => {
        if (raw.shape === 'cover') setCover(blob); else { setPhoto(blob); set({ crop: undefined }); }
        setRaw(undefined);
      }} /> : <form className="form addbook" onSubmit={save}>
        {!book && others.length > 0 && (
          <label>Already in your library?<select className="input" value="" onChange={async (e) => { await repo.saveShelf({ ...shelf!, bookIds: [...shelf!.bookIds, e.target.value] }); changed(); onClose(); }}>
            <option value="">Choose a book to place here…</option>
            {others.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
          </select></label>
        )}
        {field('title', 'Title *', 'e.g. The Night Circus')}{field('author', 'Author', 'e.g. Erin Morgenstern')}
        <label>Reading status<select className="input" value={b.status} onChange={(e) => set({ status: e.target.value as Book['status'] })}>
          {Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select></label>
        <TagEditor scope="book" tags={b.tags ?? []} onChange={(tags) => set({ tags })} />
        <fieldset><legend>Do you have this book?</legend>
          <div className="owns">
            <button type="button" aria-pressed={!!b.owned} onClick={() => set({ owned: true })}><Sparkles size={18} aria-hidden />I own it</button>
            <button type="button" aria-pressed={!b.owned} onClick={() => set({ owned: false })}><BookDashed size={18} aria-hidden />Don’t own yet</button>
          </div>
        </fieldset>
        {b.owned
          ? <>{coverUpload}<Upload title="Add spine photo" text="Upload a photo of the book’s spine" url={spineUrl} onFile={(file) => setRaw({ file, shape: 'spine' })} /></>
          : <div className="own-pair">{coverUpload}<p className="upload-note">This book will appear as a placeholder on your shelves until you add a spine photo.<BookDashed size={48} aria-hidden /></p></div>}
        <details><summary>Shelves and more details</summary>
          <div className="form">
            {shelves.length > 0 && <fieldset className="choices"><legend>Shelves</legend>
              {shelves.map((s) => { const has = on.includes(s.id); return <Button key={s.id} variant={has ? 'primary' : 'ghost'} aria-pressed={has} onClick={() => setOn(has ? on.filter((x) => x !== s.id) : [...on, s.id])}>{s.name}</Button>; })}
            </fieldset>}
            {field('series', 'Series')}{field('description', 'Description')}
            <label>Pages<input className="input" type="number" min={1} value={b.pages ?? ''} onChange={(e) => set({ pages: +e.target.value || undefined })} /></label>
          </div>
        </details>
        <div className="addbook__foot"><Button variant="ghost" onClick={onClose}>Cancel</Button><button className="btn btn--primary" disabled={!b.title.trim()}>Save book ✦</button></div>
      </form>}
    </Modal>
  );
}
