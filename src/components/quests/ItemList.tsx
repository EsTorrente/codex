import type { KeyboardEvent, PointerEvent as RPointerEvent } from 'react';
import { GripVertical, ListPlus, Plus, Trash2 } from 'lucide-react';
import Check from './Check';
import { newItem, setDone } from '../../data/quests';
import type { Item } from '../../data/types';

export default function ItemList({ items, onChange, noun, nested = false }:
  { items: Item[]; onChange: (items: Item[]) => void; noun: string; nested?: boolean }) {
  const update = (at: number, item: Item) => onChange(items.map((i, n) => (n === at ? item : i)));
  const moved = (list: Item[], from: number, to: number) => {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
  };
  const drag = (id: string) => (down: RPointerEvent<HTMLElement>) => {
    down.preventDefault();
    const ul = down.currentTarget.closest('ul')!;
    const row = down.currentTarget.closest('li')!;
    let list = items;
    row.classList.add('lifted');
    const move = (e: PointerEvent) => {
      // Count the other rows whose middle is above the pointer. Unlike "row under the
      // pointer", this can't flip back and forth when a tall row (with sub-items) moves.
      const rows = [...ul.querySelectorAll(':scope > li[data-item]')].filter((r) => r !== row);
      const target = rows.filter((r) => { const box = r.getBoundingClientRect(); return e.clientY > box.top + box.height / 2; }).length;
      const from = list.findIndex((i) => i.id === id);
      if (target !== from) onChange((list = moved(list, from, target)));
    };
    const end = () => {
      row.classList.remove('lifted');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };
  const keys = (n: number) => (e: KeyboardEvent) => {
    const to = n + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
    if (to !== n && to >= 0 && to < items.length) { e.preventDefault(); onChange(moved(items, n, to)); }
  };
  return (
    <ul className="items">
      {items.map((item, n) => (
        <li key={item.id} data-item>
          <div className="item">
            <button type="button" className="grip" aria-label={`Reorder ${item.text || noun} (drag or arrow keys)`} onPointerDown={drag(item.id)} onKeyDown={keys(n)}><GripVertical size={16} /></button>
            <Check label={`Done: ${item.text || noun}`} checked={item.done} onChange={(done) => update(n, setDone(item, done))} />
            <div className="item__field">
              <input value={item.text} aria-label={noun} placeholder={noun} autoFocus={!item.text}
                onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                onChange={(e) => update(n, { ...item, text: e.target.value })} />
              {!nested && <button type="button" aria-label="Add sub-item" title="Add sub-item" onClick={() => update(n, { ...item, subs: [...(item.subs ?? []), newItem()] })}><ListPlus size={16} /></button>}
              <button type="button" aria-label={`Delete ${item.text || noun}`} onClick={() => onChange(items.filter((_, i) => i !== n))}><Trash2 size={15} /></button>
            </div>
          </div>
          {!!item.subs?.length && (
            <ItemList nested noun="Sub-item" items={item.subs}
              onChange={(subs) => update(n, { ...item, subs, done: subs.length ? subs.every((s) => s.done) : item.done })} />
          )}
        </li>
      ))}
      {!nested && <li><button type="button" className="add" onClick={() => onChange([...items, newItem()])}><Plus size={15} />Add {noun.toLowerCase()}</button></li>}
    </ul>
  );
}
