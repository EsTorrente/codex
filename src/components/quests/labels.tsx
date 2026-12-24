import { Circle, CircleCheck, Flame, Play, Sprout, Star } from 'lucide-react';
import type { Priority, TaskStatus } from '../../data/types';

export const statuses: Record<TaskStatus, { label: string; Icon: typeof Circle }> = {
  'not-started': { label: 'Not started', Icon: Circle },
  'in-progress': { label: 'Started', Icon: Play },
  finished: { label: 'Finished', Icon: CircleCheck },
};
export const priorities: Record<Priority, { label: string; Icon: typeof Circle }> = {
  urgent: { label: 'Urgent', Icon: Flame },
  important: { label: 'Important', Icon: Star },
  later: { label: 'Not urgent', Icon: Sprout },
};

export function Choice<T extends string>({ label, value, options, onChange }:
  { label: string; value: T; options: Record<T, { label: string; Icon?: typeof Circle }>; onChange: (v: T) => void }) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {(Object.keys(options) as T[]).map((k) => {
        const { label: text, Icon } = options[k];
        return (
          <button type="button" key={k} className={`choice--${k}`} aria-pressed={k === value} onClick={() => onChange(k)}>
            {Icon && <Icon size={16} aria-hidden />}{text}
          </button>
        );
      })}
    </div>
  );
}
