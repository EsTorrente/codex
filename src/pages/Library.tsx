import { newId } from '../data/newId';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, BookPlus, Check, Pencil, Plus, SlidersHorizontal, Star, Tags, Redo2, Undo2 } from 'lucide-react';
import BookDialog from '../components/library/BookDialog';
import Bookcase from '../components/library/Bookcase';
import ShelfDialog from '../components/library/ShelfDialog';
import Spine from '../components/library/Spine';
import { EntryTag, usePrefs } from '../components/quests/extras';
import { Popover, TagEditor } from '../components/quests/pickers';
import { Button, Modal } from '../components/ui';
import { statusLabel } from '../data/dashboard';
import useShelfHistory from '../components/library/useShelfHistory';
import { useFileUrl, useLibrary } from '../data/library';
import type { Book, Shelf } from '../data/types';

const none = { status: '', author: '', tag: '', series: '', fav: '' };

export default function Library() {
  const { data, error } = useLibrary();
  const [adding, setAdding] = useState<'shelf' | 'book' | 'tags'>();
  const [arrange, setArrange] = useState(false);
  const [sort, setSort] = useState<'title' | 'author' | 'rating'>('title');
  const [q, setQ] = useState('');
  const [f, setF] = useState(none);
  const [peek, setPeek] = useState<Book>();
  const shown = data?.books.find((b) => b.id === peek?.id);
  const cover = useFileUrl(shown?.cover);
  const [prefs] = usePrefs();
  const history = useShelfHistory(data?.shelves, arrange);
  // only a real pointer on a wide screen gets the preview; on touch it swallowed the first tap
  const look = (b?: Book) => { if (window.matchMedia('(hover: hover) and (min-width: 761px)').matches) setPeek(b); };
  if (error) return <p role="alert">The library couldn’t be opened. Reload to try again.</p>;
  if (!data) return <p>Opening the library…</p>;
  const { books, shelves } = data;
  const searching = !!(q || f.status || f.author || f.tag || f.series || f.fav) || sort !== 'title';
  const found = books.filter((b) => `${b.title} ${b.author ?? ''}`.toLowerCase().includes(q.toLowerCase())
    && (!f.status || b.status === f.status) && (!f.author || b.author === f.author)
    && (!f.tag || b.tags?.includes(f.tag)) && (!f.series || b.series === f.series) && (!f.fav || b.favourite))
    .sort((a, b) => (sort === 'rating' ? (b.rating ?? 0) - (a.rating ?? 0) : (a[sort] ?? '').localeCompare(b[sort] ?? '')) || a.title.localeCompare(b.title));
  const select = (key: 'author' | 'tag' | 'series', label: string, values: (string | undefined)[]) => (
    <label>{label}<select className="input" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}>
      <option value="">Any</option>
      {[...new Set(values.filter(Boolean))].sort().map((v) => <option key={v}>{v}</option>)}
    </select></label>
  );
  const count = `${found.length} ${found.length === 1 ? 'book' : 'books'} found`;
  const results: Shelf[] = Array.from({ length: Math.ceil(found.length / 7) }, (_, i) => ({ id: `found-${i}`, name: i ? '' : count, look: 'oak', order: i, bookIds: found.slice(i * 7, i * 7 + 7).map((b) => b.id) }));
  const pill = (tone: string, label: string, on: boolean, patch: Partial<typeof none>) => (
    <button type="button" className={`tone--${tone}`} key={label} aria-pressed={on} onClick={() => setF({ ...f, ...patch })}>{label}</button>
  );
  const active = !!(f.author || f.tag || f.series) || sort !== 'title';

  return (
    <div className="game">
      <div className="hud">
        <div className="hud__panel parchment">
        <header><h1>The Grand Library</h1><p>A thousand stories, one home.</p></header>
        <div className="searchbar">
          <input className="input" type="search" placeholder="Search books…" aria-label="Search books" value={q} onChange={(e) => setQ(e.target.value)} />
          <Popover label="Filter and sort" className={active ? 'lib-filters lib-filters--on' : 'lib-filters'} trigger={<SlidersHorizontal size={18} />}>{() => <div className="form">
            {select('tag', 'Tag', books.flatMap((b) => b.tags ?? []))}
            {select('author', 'Author', books.map((b) => b.author))}
            {select('series', 'Series', books.map((b) => b.series))}
            <label>Sort by<select className="input" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="title">Title</option><option value="author">Author</option><option value="rating">Rating</option>
            </select></label>
            <Button variant="ghost" onClick={() => { setF(none); setSort('title'); }}>Clear all</Button>
          </div>}</Popover>
        </div>
        <div className="chips" role="group" aria-label="Show">
          {pill('all', 'All', !f.status && !f.fav, { status: '', fav: '' })}
          {Object.entries(statusLabel).map(([v, l]) => pill(v, l, f.status === v, { status: v, fav: '' }))}
          {pill('favourites', 'Favourites', !!f.fav, { status: '', fav: 'yes' })}
        </div>
        <div className="hud__actions">
          <Button onClick={() => setAdding('shelf')}><Plus size={18} />New shelf</Button>
          <Button variant="secondary" onClick={() => setAdding('book')}><BookPlus size={18} />Add book</Button>
          <Button variant="ghost" aria-label="Manage tags" title="Manage tags" onClick={() => setAdding('tags')}><Tags size={18} /></Button>
        </div>
        </div>
        {shown && <aside className="peek" aria-label="Book preview" key={shown.id}>
          <div className="peek__cover">{cover ? <img src={cover} alt={`Cover of ${shown.title}`} /> : <><BookOpen size={40} aria-hidden /><p>No cover yet</p></>}</div>
          <div className="peek__info">
            <h2>{shown.title}</h2>
            {shown.author && <p className="peek__author">{shown.author}</p>}
            {shown.series && <p>{shown.series}</p>}
            <span className="peek__stars" role="img" aria-label={`${shown.rating ?? 0} of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={18} fill={n <= (shown.rating ?? 0) ? 'var(--gold)' : 'none'} />)}</span>
            <hr />
            <span className="badges"><span className={shown.owned ? 'tone--finished' : 'tone--to-read'}>{shown.owned ? 'On my shelf' : 'Don’t have it'}</span><span className={`tone--${shown.status}`}>{statusLabel[shown.status]}</span></span>
            {!!shown.tags?.length && <span className="badges">{shown.tags.map((t) => <EntryTag key={t} name={t} style={prefs.bookTagStyles?.[t] ?? prefs.tagStyles[t]} />)}</span>}
            {shown.description && <p className="peek__text">{shown.description}</p>}
          </div>
        </aside>}
      </div>
      <div className="case-wrap">
        <div className="lib-scroll" data-scroll>
          {searching
            ? <Bookcase key="found" books={found} shelves={results} readOnly empty="No books match. Try another word or filter." onPeek={look} />
            : <Bookcase books={books} shelves={shelves} arrange={arrange} empty="Create your first shelf, then fill it with stories." onPeek={look} />}
        </div>
        {!searching && !arrange && shelves.length > 0 && <button type="button" className="fab" aria-pressed={arrange} aria-label={arrange ? 'Done arranging' : 'Arrange and edit shelves'} title={arrange ? 'Done' : 'Arrange and edit shelves'} onClick={() => setArrange(!arrange)}>{arrange ? <Check /> : <Pencil />}</button>}
        {!searching && arrange && <div className="arrange-bar" role="toolbar" aria-label="Arranging">
          <button type="button" aria-label="Undo" disabled={!history.canUndo} onClick={() => void history.undo()}><Undo2 size={18} aria-hidden /><span>Undo</span></button>
          <button type="button" aria-label="Redo" disabled={!history.canRedo} onClick={() => void history.redo()}><Redo2 size={18} aria-hidden /><span>Redo</span></button>
          <button type="button" disabled={!history.canUndo} onClick={async () => { await history.revert(); setArrange(false); }}>Cancel changes</button>
          <button type="button" onClick={() => setArrange(false)}><Check size={18} aria-hidden />Done</button>
        </div>}
      </div>
      <Modal open={adding === 'tags'} icon={<Tags aria-hidden />} title="Book tags" onClose={() => setAdding(undefined)}>
        {adding === 'tags' && <TagEditor scope="book" manage tags={[]} onChange={() => {}} />}
      </Modal>
      {adding === 'book' && <BookDialog shelves={shelves} books={books} onClose={() => setAdding(undefined)} />}
      {adding === 'shelf' && <ShelfDialog shelf={{ id: newId(), name: '', look: 'oak', order: shelves.length, bookIds: [] }} onClose={() => setAdding(undefined)} />}
    </div>
  );
}
