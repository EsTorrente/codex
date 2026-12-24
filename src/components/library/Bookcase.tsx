import { useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { GripVertical, Pencil, Plus, Star, X } from 'lucide-react';
import Arrows from './Arrows';
import BookDialog from './BookDialog';
import ShelfDialog from './ShelfDialog';
import Spine from './Spine';
import { useDrag } from '../quests/useDrag';
import { assets, cssImage } from '../../config/assets';
import { repo } from '../../data';
import { changed } from '../../data/library';
import type { Book, Shelf } from '../../data/types';

const ink = (hex: string) => {
  const v = parseInt(hex.slice(1), 16);
  return 0.3 * (v >> 16) + 0.6 * ((v >> 8) & 255) + 0.1 * (v & 255) > 140 ? '#2f3524' : '#fbf1dc';
};

/** Painted case: a top, one repeating tile per shelf, and a base. */
export default function Bookcase({ books, shelves, arrange = false, readOnly = false, empty, onPeek }: { books: Book[]; shelves: Shelf[]; arrange?: boolean; readOnly?: boolean; empty: string; onPeek: (b?: Book) => void }) {
  const [adding, setAdding] = useState<Shelf>();
  const [editing, setEditing] = useState<Shelf>();
  const rows = useRef(new Map<string, HTMLUListElement>());
  const { libraryTop, libraryMiddle, libraryBottom } = assets.backgrounds;
  const saveBooks = async (s: Shelf, bookIds: string[]) => { await repo.saveShelf({ ...s, bookIds }); changed(); };
  // both values are "shelfId:bookId"; an empty target means the end of that shelf
  const drag = useDrag((from, cell) => {
    const [fromId, id] = from.split(':'), [toId, target] = cell.split(':');
    const a = shelves.find((x) => x.id === fromId), b = shelves.find((x) => x.id === toId);
    if (!a || !b || id === target) return;
    const next = b.bookIds.filter((x) => x !== id);
    const at = b.bookIds.indexOf(target);
    next.splice(at < 0 ? next.length : at, 0, id);
    void (async () => {
      if (a !== b) await repo.saveShelf({ ...a, bookIds: a.bookIds.filter((x) => x !== id) });
      await saveBooks(b, next);
    })();
  });

  const dragShelf = useDrag((from, cell) => {
    const to = cell.split(':')[0];
    const moved = shelves.find((x) => x.id === from), at = shelves.findIndex((x) => x.id === to);
    if (!moved || at < 0 || from === to) return;
    const next = shelves.filter((x) => x !== moved);
    next.splice(at, 0, moved);
    void Promise.all(next.map((s, order) => repo.saveShelf({ ...s, order }))).then(changed);
  });

  return (
    <div className="bookcase" style={{ '--tile': cssImage(libraryMiddle) } as CSSProperties}>
      {libraryTop && <img src={libraryTop} alt="" />}
      {shelves.map((s) => (
        <section key={s.id} className="case" aria-label={s.name || 'More results'} data-cell={`${s.id}:`}>
          {s.back && <span className="niche" style={{ background: s.back }} />}
          {s.name && <header className={`plate${arrange ? ' plate--drag' : ''}`} onPointerDown={arrange ? dragShelf(s.id) : undefined} style={s.tag ? { background: s.tag, color: ink(s.tag) } : undefined}>
            {arrange && <GripVertical size={16} aria-label="Drag to move this shelf" />}
            {s.icon ? <span aria-hidden>{s.icon}</span> : <Star size={16} aria-hidden />}<h2 title={s.description}>{s.name}</h2>
            {arrange && <>
              <button type="button" aria-label={`Edit shelf ${s.name}`} onClick={() => setEditing(s)}><Pencil size={14} /></button>
            </>}
          </header>}
          <ul ref={(el) => { if (el) rows.current.set(s.id, el); }}>
            {s.bookIds.flatMap((id) => books.filter((b) => b.id === id)).map((b) => (
              <li key={b.id} data-cell={`${s.id}:${b.id}`} onPointerDown={readOnly ? undefined : drag(`${s.id}:${b.id}`)} onMouseEnter={() => onPeek(b)} onFocus={() => onPeek(b)} onMouseLeave={() => onPeek()} onBlur={() => onPeek()}>
                <Link to={`/library/${b.id}`} draggable={false} title={b.title} aria-label={`${b.title}${b.owned ? '' : ', not owned yet'}`}><Spine book={b} /></Link>
                {arrange && <button type="button" className="unshelve" aria-label={`Take ${b.title} off this shelf`} onClick={() => void saveBooks(s, s.bookIds.filter((x) => x !== b.id))}><X size={14} /></button>}
              </li>
            ))}
            {!readOnly && <li data-cell={`${s.id}:`}><button type="button" className="slot" aria-label={`Add a book to ${s.name}`} onClick={() => setAdding(s)}><Plus /></button></li>}
          </ul>
          <Arrows row={() => rows.current.get(s.id)} />
        </section>
      ))}
      {Array.from({ length: Math.max(0, 2 - shelves.length) }, (_, i) => <section className="case" key={`spare${i}`}>{!shelves.length && !i && <p>{empty}</p>}</section>)}
      {libraryBottom && <img src={libraryBottom} alt="" />}
      {adding && <BookDialog shelf={adding} shelves={shelves} books={books} onClose={() => setAdding(undefined)} />}
      {editing && <ShelfDialog shelf={editing} onClose={() => setEditing(undefined)} onDelete={() => setEditing(undefined)} />}
    </div>
  );
}
