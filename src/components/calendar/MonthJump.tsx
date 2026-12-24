import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Modal } from '../ui';

export default function MonthJump({ from, onPick, onClose }: { from: Date; onPick: (d: Date) => void; onClose: () => void }) {
  const [year, setYear] = useState(from.getFullYear());
  return (
    <Modal open title="Jump to a month" onClose={onClose}>
      <div className="clockface">
        <div className="yearstep">
          <Button variant="ghost" aria-label="Previous year" onClick={() => setYear(year - 1)}><ChevronLeft size={20} /></Button>
          <output aria-live="polite">{year}</output>
          <Button variant="ghost" aria-label="Next year" onClick={() => setYear(year + 1)}><ChevronRight size={20} /></Button>
        </div>
        <div className="clockface__grid clockface__grid--months">
          {Array.from({ length: 12 }, (_, m) => (
            <button type="button" key={m} aria-pressed={m === from.getMonth() && year === from.getFullYear()} onClick={() => onPick(new Date(year, m, 1))}>
              {new Date(2000, m, 1).toLocaleDateString('en', { month: 'short' })}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
