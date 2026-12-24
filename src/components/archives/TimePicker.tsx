import { useState } from 'react';
import { Clock } from 'lucide-react';
import { Button, Modal } from '../ui';
import { clockText } from '../../data/calendar';

const two = (n: number) => String(n).padStart(2, '0');
const hours = Array.from({ length: 24 }, (_, i) => two(i + 1)); // 24 is midnight, stored as 00
const minutes = Array.from({ length: 12 }, (_, i) => two(i * 5));

/** Opens in its own centred card, so no form or side panel can cut it off. */
export default function TimePicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [h, m] = value.split(':');
  const hour = h === '00' ? '24' : h;
  const set = (nextHour = hour || '18', nextMinute = m || '00') => onChange(`${nextHour === '24' ? '00' : nextHour}:${nextMinute}`);
  const grid = (name: string, list: string[], on: string | undefined, pick: (v: string) => void) => (
    <div className="field"><span>{name}</span>
      <div className="clockface__grid" role="group" aria-label={name}>
        {list.map((x) => <button type="button" key={x} aria-pressed={x === on} onClick={() => pick(x)}>{x}</button>)}
      </div>
    </div>
  );
  return (
    <div className="field drop"><span>{label}</span>
      <button type="button" className="pop__trigger" aria-label={label} onClick={() => setOpen(true)}><Clock size={16} aria-hidden />{value ? clockText(value) : 'Pick a time'}</button>
      {open && (
        <Modal open title={label} onClose={() => setOpen(false)}>
          <div className="clockface">
            <output aria-live="polite">{value ? clockText(value) : '--:--'}</output>
            {grid('Hour', hours, hour, (x) => set(x))}
            {grid('Minutes', minutes, m, (x) => set(undefined, x))}
            <footer>
              <Button variant="ghost" className="cancel" onClick={() => { onChange(''); setOpen(false); }}>Clear</Button>
              <Button onClick={() => setOpen(false)}>Done</Button>
            </footer>
          </div>
        </Modal>
      )}
    </div>
  );
}
