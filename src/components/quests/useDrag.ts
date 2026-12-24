import type { PointerEvent as ReactPointerEvent } from 'react';

// iOS only lets a drag block scrolling if a non-passive listener already exists.
window.addEventListener('touchmove', () => {}, { passive: false });

/** Mouse: drag after a few pixels. Touch: press and hold, so swiping still scrolls. */
export function useDrag(onDrop: (id: string, cell: string) => void) {
  return (id: string) => (down: ReactPointerEvent<HTMLElement>) => {
    if (down.button !== 0 || (down.target as HTMLElement).closest('.check')) return;
    const card = down.currentTarget, rect = card.getBoundingClientRect(), touch = down.pointerType !== 'mouse';
    let ghost: HTMLElement | undefined, over: Element | null = null, x = down.clientX, y = down.clientY, frame = 0, timer = 0;

    const paint = () => {
      ghost!.style.translate = `${x - down.clientX}px ${y - down.clientY}px`;
      const next = document.elementFromPoint(x, y)?.closest('[data-cell]') ?? null;
      if (next !== over) { over?.classList.remove('cell--over'); next?.classList.add('cell--over'); over = next; }
    };
    const scroll = () => {
      const box = card.closest('[data-scroll]');
      const by = y < 90 ? -10 : y > window.innerHeight - 130 ? 10 : 0;
      if (by) { if (box && box.scrollHeight > box.clientHeight) box.scrollBy(0, by); else window.scrollBy(0, by); }
      paint(); frame = requestAnimationFrame(scroll);
    };
    const start = () => {
      ghost = card.cloneNode(true) as HTMLElement;
      ghost.classList.add('quest--ghost');
      Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
      ghost.style.transformOrigin = `${down.clientX - rect.left}px ${down.clientY - rect.top}px`;
      if (card.classList.contains('poster')) ghost.style.scale = '.5';
      document.body.append(ghost);
      card.classList.add('quest--lifted');
      navigator.vibrate?.(15);
      scroll();
    };
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      const far = Math.hypot(x - down.clientX, y - down.clientY) > 8;
      if (!ghost && far) touch ? end() : start();
      else if (ghost) ghost.style.translate = `${x - down.clientX}px ${y - down.clientY}px`;
    };
    const block = (e: Event) => ghost && e.preventDefault();
    const end = (e?: Event) => {
      clearTimeout(timer); cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      window.removeEventListener('touchmove', block);
      window.removeEventListener('contextmenu', block);
      if (!ghost) return;
      ghost.remove(); card.classList.remove('quest--lifted'); over?.classList.remove('cell--over');
      // swallow the click that follows a drag
      const stop = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
      window.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', stop, true), 50);
      const cell = over?.getAttribute('data-cell');
      if (e?.type === 'pointerup' && cell) onDrop(id, cell);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('touchmove', block, { passive: false });
    window.addEventListener('contextmenu', block);
    if (touch) timer = window.setTimeout(start, 280);
  };
}
