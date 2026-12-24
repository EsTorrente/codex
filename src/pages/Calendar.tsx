import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import DayView from '../components/calendar/DayView';
import ItemButton from '../components/calendar/ItemButton';
import { blankEvent, EventEditor, useItemDetails } from '../components/calendar/EventDialogs';
import MonthJump from '../components/calendar/MonthJump';
import { Button, SectionHeading } from '../components/ui';
import { addDays, fromIso, iso, itemsBetween, mondayOf, useCalendar } from '../data/calendar';
import type { CalendarEvent } from '../data/types';

export default function Calendar() {
  const { data, error } = useCalendar();
  const today = iso(new Date());
  const [selected, setSelected] = useState(today);
  const [view, setView] = useState<'month' | 'day'>('month');
  const [adding, setAdding] = useState<CalendarEvent>();
  const [jumping, setJumping] = useState(false);
  const { open, dialogs } = useItemDetails();
  if (!data) return <p role="status">{error ? 'Your calendar couldn’t be opened. Reload to try again.' : 'Opening the calendar…'}</p>;

  const day = fromIso(selected);
  const month = new Date(day.getFullYear(), day.getMonth(), 1);
  const start = mondayOf(month);
  const weeks = Math.ceil((((month.getDay() + 6) % 7) + new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate()) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
  const items = itemsBetween(start, days[days.length - 1], data);
  const on = (date: string) => items.filter((i) => i.date === date);
  const step = (n: number) => setSelected(iso(view === 'day' ? addDays(day, n) : new Date(day.getFullYear(), day.getMonth() + n, 1)));
  const pick = (date: string) => {
    setSelected(date);
    if (window.matchMedia('(min-width: 761px)').matches) setView('day'); // phones show the agenda underneath
  };

  return (
    <div className="questpage parchment calendar">
      <SectionHeading title="Calendar" subtitle="Quests, sessions and plans, all in one place." />
      <div className="toolbar">
        <div className="cal-nav">
          <Button variant="ghost" aria-label={`Previous ${view}`} onClick={() => step(-1)}><ChevronLeft size={20} /></Button>
          <h2 aria-live="polite"><button type="button" title="Choose month and year" onClick={() => setJumping(true)}>{day.toLocaleDateString('en', view === 'day' ? { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' } : { month: 'long', year: 'numeric' })}</button></h2>
          <Button variant="ghost" aria-label={`Next ${view}`} onClick={() => step(1)}><ChevronRight size={20} /></Button>
          <Button variant="secondary" onClick={() => { setSelected(today); setView('day'); }}>Today</Button>
          {view === 'day' && <Button variant="secondary" onClick={() => setView('month')}><CalendarDays size={16} />Month</Button>}
        </div>
        <Button onClick={() => setAdding(blankEvent(selected))}><Plus size={18} />New event</Button>
      </div>

      {view === 'day' ? <DayView key={selected} items={on(selected)} onOpen={open} /> : (
        <>
          <div className="month">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <b key={d}>{d}</b>)}
            {days.map((d) => {
              const date = iso(d), list = on(date);
              return (
                <div key={date} className={`month__day${d.getMonth() !== month.getMonth() ? ' month__day--out' : ''}${date === today ? ' month__day--today' : ''}${date === selected ? ' month__day--on' : ''}`}>
                  <button type="button" className="month__num" aria-label={`${d.toLocaleDateString('en', { month: 'long', day: 'numeric' })}, ${list.length} items`} onClick={() => pick(date)}>
                    <span>{d.getDate()}</span>
                    <i>{list.slice(0, 3).map((i) => <em key={i.key} style={{ background: i.color }} />)}</i>
                  </button>
                  {list.slice(0, 3).map((i) => <ItemButton key={i.key} item={i} onOpen={open} />)}
                  {list.length > 3 && <button type="button" className="linkish month__more" onClick={() => pick(date)}>+{list.length - 3} more</button>}
                </div>
              );
            })}
          </div>
          <section className="agenda">
            <h3>{day.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
            {on(selected).length ? on(selected).map((i) => <ItemButton key={i.key} item={i} when="" onOpen={open} />) : <p>Nothing planned. A quiet day.</p>}
          </section>
        </>
      )}
      {adding && <EventEditor initial={adding} onClose={() => setAdding(undefined)} />}
      {jumping && <MonthJump from={day} onClose={() => setJumping(false)} onPick={(d) => { setSelected(iso(d)); setView('month'); setJumping(false); }} />}
      {dialogs}
    </div>
  );
}
