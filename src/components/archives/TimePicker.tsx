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
  const wraps = items.length > 2;
  const span = items.length * ROW;
  const rows = wraps ? [0, 1, 2, 3, 4].flatMap(() => items) : items;
  // keeps the position inside the middle copy, so there is always more above and below
  const around = (top: number) => (wraps ? 2 * span + (((top % span) + span) % span) : top);
  const box = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const at = items.indexOf(value);
  const show = (i: number, smooth = true) => box.current?.scrollTo({ top: i * ROW, behavior: smooth ? 'smooth' : 'auto' });

  useEffect(() => {
    const frame = requestAnimationFrame(() => show(wraps ? 2 * items.length + at : at, false)); // once the dialog is on screen
    return () => cancelAnimationFrame(frame);
  }, []);

  // finger and mouse share one drag, so a flick keeps rolling and slows down softly
  const frame = useRef(0);
  const timer = useRef(0);
  useEffect(() => () => { cancelAnimationFrame(frame.current); clearTimeout(timer.current); }, []);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || !e.isPrimary) return;
    const el = e.currentTarget, id = e.pointerId;
    // a touch on a rolling wheel only stops it
    moved.current = el.classList.contains('wheel--drag');
    cancelAnimationFrame(frame.current);
    clearTimeout(timer.current);
    el.classList.add('wheel--drag');
    let y = e.clientY, time = e.timeStamp, speed = 0, travelled = 0, top = el.scrollTop;

    const settle = () => {
      show(Math.round(el.scrollTop / ROW));
      timer.current = window.setTimeout(() => el.classList.remove('wheel--drag'), 350);
    };
    const move = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== id) return;
      const dy = m.clientY - y, dt = Math.max(1, m.timeStamp - time);
      y = m.clientY; time = m.timeStamp;
      travelled += Math.abs(dy);
      if (travelled > 4) moved.current = true;
      speed = 0.8 * (-dy / dt) + 0.2 * speed; // pixels per millisecond
      top = around(top - dy);
      el.scrollTop = top;
      top = el.scrollTop;
    };
    const up = (u: globalThis.PointerEvent) => {
      if (u.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (u.timeStamp - time > 80) speed = 0; // held still before letting go
      speed = Math.max(-4, Math.min(4, speed));
      let before = performance.now();
      const glide = (now: number) => {
        const dt = Math.max(0, Math.min(32, now - before));
        before = now;
        top = around(top + speed * dt);
        speed *= Math.exp(-dt / 400);
        el.scrollTop = top;
        const atEnd = !wraps && (top <= 0 || top >= el.scrollHeight - el.clientHeight);
        if (Math.abs(speed) > 0.06 && !atEnd) frame.current = requestAnimationFrame(glide); else settle();
      };
      frame.current = requestAnimationFrame(glide);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  return (
    <div className="wheel" ref={box} role="listbox" aria-label={label} tabIndex={0} onPointerDown={down}
      onScroll={(e) => {
        const el = e.currentTarget;
        if (wraps && (el.scrollTop < span || el.scrollTop >= 4 * span)) el.scrollTop = around(el.scrollTop);
        const next = items[Math.round(el.scrollTop / ROW) % items.length];
        if (next && next !== value) onPick(next);
      }}
      onKeyDown={(e) => {
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (step) { e.preventDefault(); show(Math.round(e.currentTarget.scrollTop / ROW) + step); }
      }}>
      {rows.map((x, i) => <div key={i} role="option" aria-selected={x === value} onClick={() => !moved.current && show(i)}>{x}</div>)}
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
