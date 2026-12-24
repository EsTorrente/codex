import type { CSSProperties } from 'react';
import { CalendarDays, CircleCheck, Swords } from 'lucide-react';
import { clockText, type Item } from '../../data/calendar';

const icons = { quest: CircleCheck, session: Swords, event: CalendarDays };
export const typeName = { quest: 'Quest', session: 'D&D session', event: 'Event' };

export default function ItemButton({ item, when, style, onOpen }: { item: Item; when?: string; style?: CSSProperties; onOpen: (i: Item) => void }) {
  const Icon = icons[item.type];
  const time = [item.start, item.end].filter(Boolean).map(clockText).join('–');
  return (
    <button type="button" className="cal-item" style={{ background: item.color, ...style }} title={`${typeName[item.type]}: ${item.title} ${time}`} onClick={() => onOpen(item)}>
      {item.type === 'event' && item.event.icon
        ? <b role="img" aria-label="Event">{item.event.icon}</b>
        : <Icon size={14} aria-label={typeName[item.type]} />}
      <span>{item.title}</span>
      {when !== undefined && <small>{[when, time].filter(Boolean).join(' · ')}</small>}
    </button>
  );
}
