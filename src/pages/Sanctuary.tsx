import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, CircleCheck, Pencil, Sprout, Star } from 'lucide-react';
import { Button, Card, EmptyState, Modal } from '../components/ui';
import EntryPanel from '../components/quests/EntryPanel';
import { usePrefs } from '../components/quests/extras';
import Check from '../components/quests/Check';
import { saveDraft, setStatus } from '../data/quests';
import ItemButton from '../components/calendar/ItemButton';
import { useItemDetails } from '../components/calendar/EventDialogs';
import { addDays, fromIso, itemsBetween, mondayOf, useCalendar } from '../data/calendar';
import { useDashboard } from '../data/useDashboard';
import { daysLabel, daysUntil, openTasks, priorityLabel, weekProgress } from '../data/dashboard';
import type { Task } from '../data/types';

const quotes = ['Small steps make big adventures.', 'One page at a time is still a journey.', 'Rest is part of every quest.', 'Begin wherever the lantern lights.'];

function greeting() {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening';
}

const Head = ({ title, to, Icon }: { title: string; to: string; Icon: typeof Star }) => (
  <div className="card__head"><h2><Icon size={20} aria-hidden />{title}</h2><Link to={to}>See all <ArrowRight size={14} /></Link></div>
);

export default function Sanctuary() {
  const { data, error, saveName } = useDashboard();
  const [task, setTask] = useState<Task>();
  const [naming, setNaming] = useState(false);

  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 15_000); return () => clearInterval(id); }, []);

  const [prefs] = usePrefs();
  const calendar = useCalendar();
  const details = useItemDetails();

  if (!data) return <p role="status">{error ? 'Your saved data couldn’t be opened. Check that the browser allows storage, then reload.' : 'Opening Codex…'}</p>;

  const { tasks, name } = data;
  const upcoming = openTasks(tasks).slice(0, 4);
  const gone = Object.entries(prefs.done ?? {}).filter(([id]) => !tasks.some((t) => t.id === id));
  const history: Task[] = [...tasks, ...gone.map(([id, completedAt]) => ({ id, completedAt, title: '', priority: 'later' as const, status: 'finished' as const }))];
  const week = weekProgress(history);
  const short = (date: string) => { const n = daysUntil(date); return n < 0 ? 'Overdue' : n === 0 ? 'Today' : `${n} day${n === 1 ? '' : 's'}`; };
  const monday = mondayOf(now);
  const events = calendar.data ? itemsBetween(monday, addDays(monday, 6), calendar.data) : [];
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void saveName(String(new FormData(e.currentTarget).get('name')).trim());
    setNaming(false);
  };

  return (
    <>
      <div className="dash">
        <div className="dash__left">
          <header className="greeting">
            <h1>
              <span className="greeting__hello">{greeting()},</span>
              <span className="greeting__name">{name || 'Antonia'}
                <Button variant="ghost" onClick={() => setNaming(true)} aria-label="Change your name"><Pencil size={16} /></Button></span>
            </h1>
            <p className="greeting__when">
              <time>{now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</time>
              <span aria-hidden>✦</span>
              <span>{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
            </p>
          </header>
          {error && <p role="alert">Something couldn’t be saved or loaded. Please try again.</p>}
          <div className="stage" />
        </div>

        <div className="widgets">
          <Card className="w-tasks">
            <Head Icon={Star} title="Upcoming Quests" to="/quests" />
            {upcoming.length ? (
              <ul className="tasks">
                {upcoming.map((t) => (
                  <li key={t.id} className={`p-${t.priority}`}>
                    <Check label={`Finish: ${t.title}`} checked={false} onChange={() => void saveDraft(setStatus({ ...t, kind: 'task' as const }, 'finished'))} />
                    <button type="button" onClick={() => setTask(t)}>
                      <strong>{t.icon} {t.title}</strong>
                      <span className={`tag tag--${t.priority}`}>{priorityLabel[t.priority]}</span>
                      <small>{t.deadline ? short(t.deadline) : '—'}</small>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <EmptyState Icon={CircleCheck} title="No quests waiting">Enjoy the quiet.</EmptyState>}
          </Card>

          <Card className="w-tasks">
            <div className="card__head"><h2><CalendarDays size={20} aria-hidden />This Week’s Events</h2><Link to="/calendar">View calendar <ArrowRight size={14} /></Link></div>
            {events.length ? (
              <div className="week-events">
                {events.map((i) => <ItemButton key={i.key} item={i} when={fromIso(i.date).toLocaleDateString('en', { weekday: 'short' })} onOpen={details.open} />)}
              </div>
            ) : <EmptyState Icon={CalendarDays} title="An open week">No quests, sessions or plans yet.</EmptyState>}
          </Card>

          <Card className="w-week">
            <div className="card__head"><h2><Sprout size={20} aria-hidden />This Week</h2></div>
            <div className="week">
              <div className="ring" role="img" aria-label={`${week.percent}% complete`} style={{ background: `conic-gradient(var(--forest) ${week.percent}%, #d9d3a8 0)` }}><span>{week.percent}%</span></div>
              <p>{week.total ? `${week.done} / ${week.total} tasks done` : 'Nothing due this week'}</p>
            </div>
          </Card>

          <Card className="quote"><Star aria-hidden /><p>“{quotes[new Date().getDate() % quotes.length]}”</p></Card>
        </div>
      </div>

      {task && <EntryPanel initial={{ ...task, kind: 'task' }} onClose={() => setTask(undefined)} />}
      {details.dialogs}
      <Modal open={naming} title="What should Gabriel call you?" onClose={() => setNaming(false)}>
        {naming && (
          <form className="details" onSubmit={submit}>
            <input className="input" name="name" aria-label="Your name" defaultValue={name || 'Antonia'} maxLength={30} />
            <Button type="submit">Save name</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
