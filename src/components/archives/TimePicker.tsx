import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Clock } from 'lucide-react';
import { Button, Modal } from '../ui';
import { clockText } from '../../data/calendar';

const ROW = 44; // height of one value, matching .wheel in mobile.css
const two = (n: number) => String(n).padStart(2, '0');
const hours = Array.from({ length: 12 }, (_, i) => two(i + 1));
const minutes = Array.from({ length: 60 }, (_, i) => two(i));
const halves = ['AM', 'PM'];

/** A column that is swiped, scrolled or dragged; whatever rests in the middle is chosen. */
function Wheel({ label, items, value, onPick }: { label: string; items: string[]; value: string; onPick: (v: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const at = items.indexOf(value);
  const show = (i: number, smooth = true) => box.current?.scrollTo({ top: i * ROW, behavior: smooth ? 'smooth' : 'auto' });

  useEffect(() => {
    const frame = requestAnimationFrame(() => show(at, false)); // once the dialog is on screen
    return () => cancelAnimationFrame(frame);
  }, []);

  // touch and wheel scroll by themselves; a mouse needs help to drag
  const down = (e: PointerEvent<HTMLDivElement>) => {
    moved.current = false;
    if (e.pointerType !== 'mouse' || e.button) return;
    const el = e.currentTarget, y = e.clientY, top = el.scrollTop;
    const move = (m: globalThis.PointerEvent) => {
      if (Math.abs(m.clientY - y) > 4) { moved.current = true; el.classList.add('wheel--drag'); }
      el.scrollTop = top - (m.clientY - y);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      el.classList.remove('wheel--drag');
      if (moved.current) show(Math.round(el.scrollTop / ROW));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <div className="wheel" ref={box} role="listbox" aria-label={label} tabIndex={0} onPointerDown={down}
      onScroll={(e) => { const next = items[Math.round(e.currentTarget.scrollTop / ROW)]; if (next && next !== value) onPick(next); }}
      onKeyDown={(e) => {
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (step) { e.preventDefault(); show(at + step); }
      }}>
      {items.map((x, i) => <div key={x} role="option" aria-selected={x === value} onClick={() => !moved.current && show(i)}>{x}</div>)}
    </div>
  );
}

/** Opens in its own centred card, so no form or side panel can cut it off. */
export default function TimePicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ h: '06', m: '00', half: 'PM' });

  const start = () => {
    const [h, m] = (value || '18:00').split(':').map(Number);
    setDraft({ h: two(h % 12 || 12), m: two(m), half: h < 12 ? 'AM' : 'PM' });
    setOpen(true);
  };
  const done = () => {
    onChange(`${two((Number(draft.h) % 12) + (draft.half === 'PM' ? 12 : 0))}:${draft.m}`);
    setOpen(false);
  };

  return (
    <div className="field drop"><span>{label}</span>
      <button type="button" className="pop__trigger" aria-label={label} onClick={start}><Clock size={16} aria-hidden />{value ? clockText(value) : 'Pick a time'}</button>
      {open && (
        <Modal open title={label} onClose={() => setOpen(false)}>
          <div className="wheels">
            <Wheel label="Hour" items={hours} value={draft.h} onPick={(h) => setDraft((d) => ({ ...d, h }))} />
            <Wheel label="Minutes" items={minutes} value={draft.m} onPick={(m) => setDraft((d) => ({ ...d, m }))} />
            <Wheel label="AM or PM" items={halves} value={draft.half} onPick={(half) => setDraft((d) => ({ ...d, half }))} />
          </div>
          <div className="dialog-foot">
            <Button variant="ghost" onClick={() => { onChange(''); setOpen(false); }}>Clear</Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={done}>Done</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
