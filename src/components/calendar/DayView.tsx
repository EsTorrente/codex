import { useEffect, useRef } from 'react';
import ItemButton from './ItemButton';
import type { Item } from '../../data/calendar';

const HOUR = 48;
const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export default function DayView({ items, onOpen }: { items: Item[]; onOpen: (i: Item) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const timed = items.filter((i) => i.start).map((item) => {
    const from = minutes(item.start), to = item.end ? minutes(item.end) : from + 60;
    return { item, from, to: to <= from ? 1440 : Math.max(to, from + 30), lane: 0 };
  });
  const ends: number[] = []; // overlapping entries sit side by side
  for (const t of timed) {
    const free = ends.findIndex((end) => end <= t.from);
    t.lane = free < 0 ? ends.length : free;
    ends[t.lane] = t.to;
  }
  useEffect(() => { if (box.current) box.current.scrollTop = ((timed[0]?.from ?? 480) / 60 - 1) * HOUR; }, []);
  const rest = items.filter((i) => !i.start);
  return (
    <>
      {!!rest.length && <div className="allday"><strong>All day</strong>{rest.map((i) => <ItemButton key={i.key} item={i} onOpen={onOpen} />)}</div>}
      <div className="timetable" ref={box}>
        <div className="timetable__grid" style={{ height: 24 * HOUR }}>
          {Array.from({ length: 25 }, (_, h) => <span key={h} className="timetable__hour" style={{ top: h * HOUR }}>{h}:00</span>)}
          <div className="timetable__events">
            {timed.map(({ item, from, to, lane }) => (
              <ItemButton key={item.key} item={item} when="" onOpen={onOpen}
                style={{ top: (from / 60) * HOUR, height: ((to - from) / 60) * HOUR, left: `${(lane / ends.length) * 100}%`, width: `${100 / ends.length}%` }} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
