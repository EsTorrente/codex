import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Scroll arrows in the wooden sides of the case; each shows only when there is somewhere to go. */
export default function Arrows({ row }: { row: () => HTMLElement | undefined }) {
  const [can, setCan] = useState({ left: false, right: false });
  const [taps, setTaps] = useState({ '-1': 0, '1': 0 });
  useEffect(() => {
    const el = row();
    if (!el) return;
    const check = () => {
      const left = el.scrollLeft > 4, right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
      setCan((c) => (c.left === left && c.right === right ? c : { left, right }));
    };
    check();
    el.addEventListener('scroll', check, { passive: true });
    const size = new ResizeObserver(check);
    size.observe(el);
    return () => { el.removeEventListener('scroll', check); size.disconnect(); };
  });
  const arrow = (dir: -1 | 1) => (
    <button type="button" className={`more more--${dir < 0 ? 'left' : 'right'}`} aria-label={dir < 0 ? 'Scroll back' : 'See more books'}
      onClick={() => {
        const el = row();
        el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
        setTaps((t) => ({ ...t, [dir]: t[`${dir}`] + 1 }));
      }}>
      <span key={taps[`${dir}`]} className={taps[`${dir}`] ? 'more__tap' : ''}>{dir < 0 ? <ChevronLeft /> : <ChevronRight />}</span>
    </button>
  );
  return <>{can.left && arrow(-1)}{can.right && arrow(1)}</>;
}
