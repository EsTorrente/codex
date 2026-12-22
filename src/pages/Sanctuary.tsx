import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CircleCheck, Pencil } from 'lucide-react';
import Companion from '../components/sanctuary/Companion';
import { Button, Card, EmptyState, Modal, SectionHeading, Tag } from '../components/ui';
import { useDashboard } from '../data/useDashboard';
import { daysLabel, formatDate, openTasks, priorityLabel, reminder, statusLabel, weekProgress } from '../data/dashboard';
import type { Book, Task } from '../data/types';

const quotes = ['Small steps make big adventures.', 'One page at a time is still a journey.', 'Rest is part of every quest.', 'Begin wherever the lantern lights.'];

function greeting() {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening';
}

const Head = ({ title, to }: { title: string; to: string }) => (
  <div className="card__head"><h2>{title}</h2><Link to={to}>See all</Link></div>
);

export default function Sanctuary() {
  const { data, error, saveName } = useDashboard();
  const [task, setTask] = useState<Task>();
  const [book, setBook] = useState<Book>();
  const [naming, setNaming] = useState(false);

  if (!data) return <p role="status">{error ? 'Your saved data couldn’t be opened. Check that the browser allows storage, then reload.' : 'Opening the grimoire…'}</p>;

  const { tasks, books, name } = data;
  const upcoming = openTasks(tasks).slice(0, 4);
  const shelf = [...books].sort((a, b) => order(a) - order(b)).slice(0, 4);
  const week = weekProgress(tasks);
  const note = reminder(tasks, books);
  const open = note.task ? () => setTask(note.task) : note.book ? () => setBook(note.book) : undefined;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void saveName(String(new FormData(e.currentTarget).get('name')).trim());
    setNaming(false);
  };

  return (
    <>
      <div className="greeting">
        <SectionHeading title={`${greeting()}, ${name || 'adventurer'}`} subtitle="What shall we do today?" />
        <Button variant="ghost" onClick={() => setNaming(true)} aria-label="Change your name"><Pencil size={18} /></Button>
      </div>
      {error && <p role="alert">Something couldn’t be saved or loaded. Please try again.</p>}

      <div className="bento">
        <Companion message={note.text} onOpen={open} />

        <Card className="area-tasks">
          <Head title="Upcoming quests" to="/quests" />
          {upcoming.length ? (
            <ul className="tasks">
              {upcoming.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setTask(t)}>
                    <strong>{t.title}</strong>
                    <span className={`tag tag--${t.priority}`}>{priorityLabel[t.priority]}</span>
                    <small>{t.deadline ? `${formatDate(t.deadline)}, ${daysLabel(t.deadline).toLowerCase()}` : 'No deadline'}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : <EmptyState Icon={CircleCheck} title="No quests waiting">Enjoy the quiet.</EmptyState>}
        </Card>

        <Card className="area-week">
          <h2>This week</h2>
          <div className="ring" role="img" aria-label={`${week.percent}% complete`} style={{ background: `conic-gradient(var(--forest) ${week.percent}%, var(--raised) 0)` }}>
            <span>{week.percent}%</span>
          </div>
          <p>{week.total ? `${week.done} of ${week.total} quests done` : 'Nothing due this week'}</p>
        </Card>

        <Card className="area-reading">
          <Head title="Reading nook" to="/library" />
          {shelf.length ? (
            <div className="shelf">
              {shelf.map((b) => (
                <button type="button" key={b.id} onClick={() => setBook(b)}>
                  <span className="cover">{b.coverUrl ? <img src={b.coverUrl} alt="" /> : <BookOpen aria-hidden />}</span>
                  <strong>{b.title}</strong>
                  <small>{statusLabel[b.status]}</small>
                </button>
              ))}
            </div>
          ) : <EmptyState Icon={BookOpen} title="Your nook awaits">The first story you add will rest here.</EmptyState>}
        </Card>

        <Card className="quote"><p>“{quotes[new Date().getDate() % quotes.length]}”</p></Card>
      </div>

      <Modal open={!!task} title={task?.title ?? ''} onClose={() => setTask(undefined)}>
        {task && (
          <div className="details">
            <Tag>{priorityLabel[task.priority]}</Tag>
            <p>{task.deadline ? `Due ${formatDate(task.deadline)} (${daysLabel(task.deadline).toLowerCase()})` : 'No deadline'}</p>
            <p>Status: {task.status.replace('-', ' ')}</p>
            {task.notes && <p>{task.notes}</p>}
          </div>
        )}
      </Modal>
      <Modal open={!!book} title={book?.title ?? ''} onClose={() => setBook(undefined)}>
        {book && <div className="details">{book.author && <p>By {book.author}</p>}<Tag>{statusLabel[book.status]}</Tag></div>}
      </Modal>
      <Modal open={naming} title="What should Gabriel call you?" onClose={() => setNaming(false)}>
        {naming && (
          <form className="details" onSubmit={submit}>
            <input className="input" name="name" aria-label="Your name" defaultValue={name} maxLength={30} />
            <Button type="submit">Save name</Button>
          </form>
        )}
      </Modal>
    </>
  );
}

const order = (b: Book) => ['reading', 'to-read', 'finished'].indexOf(b.status);
