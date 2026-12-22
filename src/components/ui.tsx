import { useEffect, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { X, type LucideIcon } from 'lucide-react';

export const Button = ({ variant = 'primary', className = '', ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' }) => (
  <button type="button" className={`btn btn--${variant} ${className}`} {...props} />
);

export const Card = ({ className = '', ...props }: HTMLAttributes<HTMLElement>) => (
  <section className={`card ${className}`} {...props} />
);

export const SectionHeading = ({ title, subtitle }: { title: string; subtitle: string }) => (
  <header className="heading">
    <h1>{title}</h1>
    <p>{subtitle}</p>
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

export function Modal({ open, title, onClose, children }:
  { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    if (!open) ref.current?.close();
  }, [open]);
  return (
    <dialog ref={ref} className="modal card" onClose={onClose} aria-label={title}>
      <div className="modal__head">
        <h2>{title}</h2>
        <Button variant="ghost" onClick={onClose} aria-label="Close"><X size={18} /></Button>
      </div>
      {children}
    </dialog>
  );
}
