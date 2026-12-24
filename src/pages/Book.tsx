import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, Star } from 'lucide-react';
import { ask } from '../components/confirm';
import BookDialog from '../components/library/BookDialog';
import { TagEditor } from '../components/quests/pickers';
import Spine from '../components/library/Spine';
import { Button, Card } from '../components/ui';
import { repo } from '../data';
import { statusLabel } from '../data/dashboard';
import { changed, timesRead, useFileUrl, useLibrary } from '../data/library';
import type { Book } from '../data/types';

const tabs = ['Notes', 'Quotes', 'Links', 'History'] as const;

export default function BookPage() {
  const { id } = useParams();
  const go = useNavigate();
  const { data, error } = useLibrary();
  const [tab, setTab] = useState<(typeof tabs)[number]>('Notes');
  const [editing, setEditing] = useState<'edit' | 'got'>();
  const cover = useFileUrl(data?.books.find((b) => b.id === id)?.cover);
  if (error) return <p role="alert">This book couldn’t be opened. Reload to try again.</p>;
  const book = data?.books.find((b) => b.id === id);
  if (!data || !book) return <p>{data ? 'Book not found.' : 'Opening the book…'} <Link to="/library">Back to the library</Link></p>;

  // Every change on this page is saved at once: there is no save button to forget.
  const set = async (p: Partial<Book>) => {
    try { await repo.saveBook({ ...book, ...p }); changed(); } catch { void ask('Couldn’t save that change.', 'OK', false); }
  };
  const sessions = book.sessions ?? [];
  const fics = book.fanfics ?? [];
  const tags = book.tags ?? [];
  const quotes: { text: string; page?: string }[] = typeof book.quotes === 'string' ? book.quotes.split(/\n\s*\n/).filter(Boolean).map((text) => ({ text })) : book.quotes ?? [];
  const first = sessions.flatMap((v) => v.finish || []).sort()[0];
  const remove = async () => {
    if (!(await ask(`Delete “${book.title}” and its history?`))) return;
    await Promise.all(data.shelves.map((s) => repo.saveShelf({ ...s, bookIds: s.bookIds.filter((x) => x !== book.id) })));
    if (book.spine) await repo.deleteFile(book.spine);
    if (book.cover) await repo.deleteFile(book.cover);
    await repo.deleteBook(book.id); changed(); go('/library');
  };

  return (
    <div className="library detail">
      <Link className="btn btn--ghost back" to="/library"><ArrowLeft size={18} />Library</Link>
      <Card className="profile">
        <span className="book-art">{cover ? <img className="art" src={cover} alt={`Cover of ${book.title}`} /> : <Spine book={book} />}</span>
        <div className="form grow">
          <div><h1>{book.title}</h1><p>{book.author}{book.series && `, ${book.series}`}</p>{book.pages && <p className="hint">{book.pages} pages</p>}{book.description && <p>{book.description}</p>}</div>
          <div className="pills">
            {[1, 2, 3, 4, 5].map((n) => <button type="button" className="icon" key={n} aria-label={`Rate ${n} of 5`} onClick={() => set({ rating: book.rating === n ? 0 : n })}><Star size={22} fill={n <= (book.rating ?? 0) ? 'var(--gold)' : 'none'} /></button>)}
            <button type="button" className="icon" aria-label="Favourite" aria-pressed={!!book.favourite} onClick={() => set({ favourite: !book.favourite })}><Heart size={22} fill={book.favourite ? 'var(--orange)' : 'none'} /></button>
          </div>
          <select className="input" aria-label="Reading status" value={book.status} onChange={(e) => set({ status: e.target.value as Book['status'] })}>
            {Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <p>Times read: {timesRead(book)}</p>
          <div className="actions"><Button variant={book.owned ? 'primary' : 'ghost'} onClick={() => setEditing('edit')}>Edit details{book.owned ? ' and photo' : ''}</Button>{!book.owned && <Button onClick={() => setEditing('got')}>I have it now</Button>}</div>
        </div>
      </Card>
      <Card className="form">
        <div className="pills" role="group" aria-label="Book sections">{tabs.map((t) => <Button key={t} variant={tab === t ? 'primary' : 'ghost'} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</Button>)}</div>
        {tab === 'Notes' && <textarea className="input" rows={6} aria-label="Notes" placeholder="What did you think?" defaultValue={book.notes} onBlur={(e) => set({ notes: e.target.value })} />}
        {tab === 'Quotes' && <>
          {quotes.map((v, i) => <figure className="bookquote" key={i}>
            <blockquote>“{v.text}”</blockquote>
            {v.page && <figcaption>Page {v.page}</figcaption>}
            <Button variant="ghost" aria-label="Remove this quote" onClick={() => set({ quotes: quotes.filter((_, n) => n !== i) })}>×</Button>
          </figure>)}
          <form className="quoteform" onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget), text = String(d.get('text')).trim();
            if (text) void set({ quotes: [...quotes, { text, page: String(d.get('page')) }] });
            e.currentTarget.reset();
          }}>
            <textarea className="input" name="text" rows={2} required placeholder="A line worth keeping…" aria-label="Quote" />
            <input className="input" name="page" inputMode="numeric" placeholder="Page" aria-label="Page number" />
            <button className="btn btn--primary">Add quote</button>
          </form>
        </>}
        {tab === 'History' && <>
          {sessions.map((s, i) => <div className="actions" key={i}>
            {(['start', 'finish'] as const).map((k) => <label className="grow" key={k}>{k === 'start' ? 'Started' : 'Finished'}<input className="input" type="date" value={s[k] ?? ''} min={k === 'finish' ? s.start : undefined} max={k === 'start' ? s.finish : undefined}
              onChange={(e) => set({ sessions: sessions.map((v, n) => (n === i ? { ...v, [k]: e.target.value } : v)) })} /></label>)}
            <Button variant="ghost" aria-label="Remove this reading" onClick={() => set({ sessions: sessions.filter((_, n) => n !== i) })}>×</Button>
          </div>)}
          <Button onClick={() => set({ sessions: [...sessions, {}] })}>Add a reading</Button>
        </>}
        {tab === 'Links' && <>
          {fics.map((v, i) => <div className="actions" key={i}>
            <p className="grow"><a href={v.url} target="_blank" rel="noreferrer">{v.title}</a><br />{v.description}</p>
            <Button variant="ghost" aria-label={`Remove ${v.title}`} onClick={() => set({ fanfics: fics.filter((_, n) => n !== i) })}>×</Button>
          </div>)}
          <form className="form" onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void set({ fanfics: [...fics, { title: String(d.get('title')), url: String(d.get('url')), description: String(d.get('description')) }] });
            e.currentTarget.reset();
          }}>
            <input className="input" name="title" required placeholder="e.g. Buy on Amazon, a favourite fanfic" aria-label="Link title" />
            <input className="input" name="url" type="url" pattern="https?://.+" required placeholder="https://" aria-label="Web address" />
            <input className="input" name="description" placeholder="Description (optional)" aria-label="Link description" />
            <button className="btn btn--primary">Add link</button>
          </form>
        </>}
      </Card>
      <aside className="library">
        <Card className="form">
          <h2>Reading history</h2>
          <p>{first ? `First read: ${new Date(`${first}T00:00`).toLocaleDateString('en', { month: 'short', year: 'numeric' })}` : 'No finished readings yet.'}</p>
          <Button onClick={() => { void set({ sessions: [...sessions, {}] }); setTab('History'); }}>Add a reading</Button>
        </Card>
        <Card className="form">
          <TagEditor scope="book" tags={tags} onChange={(tags) => void set({ tags })} />
        </Card>
        <Button variant="ghost" className="danger" onClick={remove}>Delete book</Button>
      </aside>
      {editing && <BookDialog shelves={data.shelves} book={editing === 'got' ? { ...book, owned: true } : book} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
