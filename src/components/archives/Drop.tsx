import { ChevronDown } from 'lucide-react';
import { Popover } from '../quests/pickers';

export default function Drop({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <Popover label={label} className="drop pop--down" trigger={<>{value || label}<ChevronDown size={16} aria-hidden /></>}>{(close) => <>
      {['', ...options].map((o) => <button type="button" key={o} aria-pressed={o === value} onClick={() => { onChange(o); close(); }}>{o || 'Any / none'}</button>)}
    </>}</Popover>
  );
}
