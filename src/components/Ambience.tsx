import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { usePrefs } from './quests/extras';
import { play } from './sound';

/** Interaction sounds, drifting stars and pointer parallax for every page. */
export default function Ambience() {
  const [{ sound, motion }] = usePrefs();
  const canvas = useRef<HTMLCanvasElement>(null);
  const home = useLocation().pathname === '/';

  useEffect(() => {
    if (sound === false) return;
    const click = (e: Event) => {
      const el = (e.target as Element).closest('button, a[href], summary, select, label.upload, input[type="checkbox"]');
      if (!el || el.closest('.gabriel-hit, .dash .check')) return; // Gabriel answers these himself
      if (el instanceof HTMLInputElement) play(el.checked ? 'chime' : 'tap');
      else play(el.matches('a[href]') ? 'page' : 'tap');
    };
    document.addEventListener('click', click, true);
    return () => document.removeEventListener('click', click, true);
  }, [sound]);

  useEffect(() => {
    const el = canvas.current, g = el?.getContext('2d');
    // phones only animate on the home page, so the busier pages stay quick
    const small = window.matchMedia('(max-width: 760px)').matches;
    if (!el || !g || motion === false || (small && !home) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // the star is drawn once, then stamped: flat, with four straight-sided points
    const star = document.createElement('canvas');
    star.width = star.height = 64;
    const d = star.getContext('2d')!;
    const tip = 30, waist = tip * 0.19;
    d.translate(32, 32);
    d.beginPath();
    [[0, -tip], [waist, -waist], [tip, 0], [waist, waist], [0, tip], [-waist, waist], [-tip, 0], [-waist, -waist]]
      .forEach(([x, y]) => d.lineTo(x, y));
    d.fillStyle = '#d6b37f';
    d.fill();

    let w = 0, h = 0, frame = 0, last = 0, slow = 0, lean = 0;
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -999, y: -999 };
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      el.width = w * sharp; el.height = h * sharp;
    };
    resize();
    const make = () => ({
      x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0,
      size: 5 + Math.random() ** 2 * 9, speed: 10 + Math.random() * 18, phase: Math.random() * 6.3,
      angle: Math.random() * 6.3, spin: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.8),
    });
    const stars = Array.from({ length: w < 760 ? 18 : 38 }, make);

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const gap = last ? now - last : 16;
      last = now;
      if (document.querySelector('dialog[open]')) return; // rest while a pop-up blurs the page
      // a struggling device gets half as many
      slow = gap > 28 && gap < 500 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 60 && stars.length > 8) { stars.length = Math.ceil(stars.length / 2); slow = 0; }
      const dt = Math.min(gap, 50) / 1000, drag = 0.94 ** (dt * 60);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, el.width, el.height);
      for (const s of stars) {
        const dx = s.x - mouse.x, dy = s.y - mouse.y, dist = Math.hypot(dx, dy);
        if (dist < 130 && dist > 1) {
          const push = (1 - dist / 130) * 260 * dt;
          s.vx += (dx / dist) * push; s.vy += (dy / dist) * push;
        }
        s.vx *= drag; s.vy *= drag;
        s.phase += dt;
        s.angle += (s.spin + s.vx * 0.04) * dt; // brushing past one sets it spinning
        s.x += (s.speed + Math.sin(s.phase) * 9 + s.vx * 3) * dt;
        s.y += (-s.speed * 0.4 + Math.cos(s.phase * 0.7) * 11 + s.vy * 3) * dt;
        s.x = (s.x + w + 60) % (w + 40) - 20;
        s.y = (s.y + h + 60) % (h + 40) - 20;
        const twinkle = Math.sin(s.phase * 1.8);
        const scale = (s.size / 30) * (0.85 + 0.15 * twinkle) * sharp;
        const cos = Math.cos(s.angle) * scale, sin = Math.sin(s.angle) * scale;
        g.globalAlpha = 0.85 + 0.15 * twinkle;
        g.setTransform(cos, sin, -sin, cos, s.x * sharp, s.y * sharp);
        g.drawImage(star, -32, -32);
      }
    };
    frame = requestAnimationFrame(draw);

    const root = document.documentElement.style;
    const follow = (x: number, y: number) => {
      mouse.x = x; mouse.y = y;
      const now = performance.now();
      if (now - lean < 100) return; // CSS smooths the steps in between
      lean = now;
      root.setProperty('--px', ((x / w) * 2 - 1).toFixed(2));
      root.setProperty('--py', ((y / h) * 2 - 1).toFixed(2));
    };
    const pointer = (e: PointerEvent) => follow(e.clientX, e.clientY);
    const touch = (e: TouchEvent) => follow(e.touches[0].clientX, e.touches[0].clientY);
    const away = () => { mouse.x = mouse.y = -999; };
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('touchmove', touch, { passive: true });
    window.addEventListener('touchend', away);
    document.documentElement.addEventListener('mouseleave', away);
    return () => {
      cancelAnimationFrame(frame);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, el.width, el.height);
      root.removeProperty('--px');
      root.removeProperty('--py');
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', pointer);
      window.removeEventListener('touchmove', touch);
      window.removeEventListener('touchend', away);
      document.documentElement.removeEventListener('mouseleave', away);
    };
  }, [motion, home]);

  return <canvas ref={canvas} className="motes" aria-hidden />;
}
