import { useEffect, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { X, type LucideIcon } from 'lucide-react';

export const Button = ({ variant = 'primary', className = '', ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) => (
  <button type="button" className={`btn btn--${variant} ${className}`} {...props} />
);

export const Card = ({ className = '', ...props }: HTMLAttributes<HTMLElement>) => (
  <section className={`card ${className}`} {...props} />
);

export const SectionHeading = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <header className="heading">
    <h1>{title}</h1>
    {subtitle && <p>{subtitle}</p>}
  </header>
);

export const Tag = ({ children }: { children: ReactNode }) => <span className="tag">{children}</span>;

export const EmptyState = ({ Icon, title, children }:
  { Icon: LucideIcon; title: string; children: ReactNode }) => (
  <div className="empty">
    <Icon size={40} strokeWidth={1.25} aria-hidden />
    <h2>{title}</h2>
    <p>{children}</p>
  </div>
);

type Mouse = { target: EventTarget; currentTarget: HTMLElement; clientX: number; clientY: number };
const outside = (e: Mouse) => {
  if (e.target !== e.currentTarget) return false;
  const r = e.currentTarget.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
};
const backdrop = (pressed: { current: boolean }, close: () => void) => ({
  onMouseDown: (e: Mouse) => { pressed.current = outside(e); },
  onClick: (e: Mouse) => { if (pressed.current && outside(e)) close(); },
});

export function Modal({ open, title, icon, onClose, children }:
  { open: boolean; title: string; icon?: ReactNode; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    if (!open) ref.current?.close();
  }, [open]);
  // a press that starts and ends on the dimmed backdrop closes the pop-up
  const pressed = useRef(false);
  return (
    <dialog ref={ref} {...backdrop(pressed, onClose)} className="modal card" onClose={(e) => e.target === e.currentTarget && onClose()} aria-label={title}>
      <div className="modal__head">
        <h2>{icon}{title}</h2>
        <Button variant="ghost" onClick={onClose} aria-label="Close"><X size={18} /></Button>
      </div>
      {children}
    </dialog>
  );
}
