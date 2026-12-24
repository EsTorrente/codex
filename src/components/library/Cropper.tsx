import { useRef, useState, type PointerEvent } from 'react';
import { Camera, RotateCcw, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useFileUrl } from '../../data/library';
import { Button } from '../ui';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const frames = { spine: { x: 90, y: 30, w: 80, h: 260 }, cover: { x: 40, y: 40, w: 180, h: 240 }, wide: { x: 10, y: 80, w: 240, h: 150 }, banner: { x: 10, y: 105, w: 240, h: 110 } };

export default function Cropper({ file, onDone, onCancel, onRetake, shape, lock }: { lock?: number; shape: keyof typeof frames; file: File; onDone: (b: Blob) => void; onCancel: () => void; onRetake: (f: File) => void }) {
  const [[W, H]] = useState(() => [Math.min(460, window.innerWidth - 64), Math.min(560, Math.round(window.innerHeight * 0.62))]);
  const k = Math.min(W / 260, H / 320), f = lock ? { ...frames[shape], h: frames[shape].w / lock, y: (320 - frames[shape].w / lock) / 2 } : frames[shape];
  const start = { x: (W - f.w * k) / 2, y: (H - f.h * k) / 2, w: f.w * k, h: f.h * k };
  const url = useFileUrl(undefined, file);
  const img = useRef<HTMLImageElement>(null);
  const [fit, setFit] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);
  const [box, setBox] = useState(start);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // How far the photo may slide before its own edge comes into view.
  const limit = (axis: 'x' | 'y', z = zoom) => {
    const el = img.current;
    if (!el || !fit) return 0;
    const flip = turn % 180 !== 0;
    const size = (axis === 'x') !== flip ? el.naturalWidth : el.naturalHeight;
    return Math.max(0, (size * fit * z - (axis === 'x' ? W : H)) / 2);
  };
  const within = (p: { x: number; y: number }, z = zoom) => ({ x: clamp(p.x, -limit('x', z), limit('x', z)), y: clamp(p.y, -limit('y', z), limit('y', z)) });
  const at = within(pan);

  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ gap: number; x: number; y: number; zoom: number; pan: { x: number; y: number } }>(undefined);
  const spread = () => {
    const [a, b] = [...fingers.current.values()];
    return { gap: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const touchDown = (e: PointerEvent<HTMLElement>) => {
    if (e.isPrimary) fingers.current.clear();
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size !== 2) return;
    e.stopPropagation(); // the second finger starts a pinch, not another drag
    const s = spread(), r = e.currentTarget.getBoundingClientRect();
    pinch.current = { gap: s.gap, x: s.x - r.left - W / 2, y: s.y - r.top - H / 2, zoom, pan: at };
  };
  const touchMove = (e: PointerEvent<HTMLElement>) => {
    if (!fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const from = pinch.current;
    if (!from || fingers.current.size < 2) return;
    const s = spread(), r = e.currentTarget.getBoundingClientRect();
    const next = clamp(from.zoom * (s.gap / from.gap), 0.5, 4), k = next / from.zoom;
    // the spot between the fingers stays between the fingers
    setZoom(next);
    setPan(within({ x: s.x - r.left - W / 2 - (from.x - from.pan.x) * k, y: s.y - r.top - H / 2 - (from.y - from.pan.y) * k }, next));
  };
  const touchEnd = (e: PointerEvent<HTMLElement>) => {
    fingers.current.delete(e.pointerId);
    if (fingers.current.size < 2) pinch.current = undefined;
  };

  // edge: '' moves the frame, 'photo' slides the picture, nw/ne/sw/se resize
  const drag = (edge: string) => (down: PointerEvent<HTMLElement>) => {
    down.stopPropagation();
    down.preventDefault();
    const el = down.currentTarget, from = box, was = at;
    el.setPointerCapture(down.pointerId);
    el.onpointermove = (e) => {
      if (pinch.current) return;
      const dx = e.clientX - down.clientX, dy = e.clientY - down.clientY;
      if (edge === 'photo') return setPan(within({ x: was.x + dx, y: was.y + dy }));
      let { x, y, w, h } = from;
      if (!edge) {
        x = clamp(from.x + dx, 0, W - w); y = clamp(from.y + dy, 0, H - h);
        setPan(within({ x: was.x - (from.x + dx - x), y: was.y - (from.y + dy - y) }));
      }
      if (edge.includes('w')) { x = clamp(from.x + dx, 0, from.x + from.w - 24); w = from.x + from.w - x; }
      if (edge.includes('e')) w = clamp(from.w + dx, 24, W - from.x);
      if (edge.includes('n')) { y = clamp(from.y + dy, 0, from.y + from.h - 60); h = from.y + from.h - y; }
      if (edge.includes('s')) h = clamp(from.h + dy, 60, H - from.y);
      if (lock && edge) { // only a corner resizes; dragging the frame just moves it
        // keep 2:3, growing or shrinking from the opposite corner
        const r = lock, left = edge.includes('w'), top = edge.includes('n');
        const ax = left ? from.x + from.w : from.x, ay = top ? from.y + from.h : from.y;
        const byX = from.w + (left ? -dx : dx), byY = (from.h + (top ? -dy : dy)) * r;
        const max = Math.min(left ? ax : W - ax, (top ? ay : H - ay) * r);
        w = clamp(Math.abs(byX - from.w) > Math.abs(byY - from.w) ? byX : byY, Math.min(40, max), max);
        h = w / r;
        x = left ? ax - w : ax; y = top ? ay - h : ay;
      }
      setBox({ x, y, w, h });
    };
    el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; };
  };

  // Redraw exactly what sits inside the frame, at the photo's resolution.
  const done = () => {
    const el = img.current!, k = Math.min(1 / (fit * zoom), 1000 / box.h);
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(box.w * k), height: Math.round(box.h * k) });
    const c = canvas.getContext('2d')!;
    c.scale(k, k);
    c.translate(W / 2 + at.x - box.x, H / 2 + at.y - box.y);
    c.rotate((turn * Math.PI) / 180);
    c.scale(fit * zoom, fit * zoom);
    c.drawImage(el, -el.naturalWidth / 2, -el.naturalHeight / 2);
    canvas.toBlob((b) => b && onDone(b), 'image/jpeg', 0.9);
  };

  return (
    <div className="cropper">
      <div className="cropper__stage" style={{ width: W, height: H }} onPointerDown={drag('photo')} onPointerDownCapture={touchDown} onPointerMove={touchMove} onPointerUp={touchEnd} onPointerCancel={touchEnd}>
        {url && <img ref={img} src={url} alt="Your photo" onLoad={(e) => setFit(Math.min(W / e.currentTarget.naturalWidth, H / e.currentTarget.naturalHeight))}
          style={{ width: fit ? img.current!.naturalWidth * fit : W, transform: `translate(-50%, -50%) translate(${at.x}px, ${at.y}px) rotate(${turn}deg) scale(${zoom})` }} />}
        <div className="cropper__box" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} onPointerDown={drag('')}>
          {['nw', 'ne', 'sw', 'se'].map((c) => <span key={c} className={`handle handle--${c}`} onPointerDown={drag(c)} />)}
        </div>
      </div>
      <div className="cropper__side">
        <p className="hint">Drag the frame or the photo. Pinch to zoom, and pull a corner to resize.</p>
        <div className="tool"><strong>Rotate</strong><div className="turns">
          <button type="button" aria-label="Rotate left" onClick={() => setTurn((turn + 270) % 360)}><RotateCcw size={20} /></button>
          <button type="button" aria-label="Rotate right" onClick={() => setTurn((turn + 90) % 360)}><RotateCw size={20} /></button>
          <button type="button" aria-label="Reset adjustments" onClick={() => { setTurn(0); setZoom(1); setBox(start); setPan({ x: 0, y: 0 }); }}><X size={20} /></button>
        </div></div>
        <label className="tool"><strong>Size</strong><span className="scale"><ZoomOut size={18} aria-hidden /><input type="range" min={0.5} max={4} step={0.05} value={zoom} onChange={(e) => setZoom(+e.target.value)} /><ZoomIn size={18} aria-hidden /></span></label>
        <label className="retake"><Camera size={16} aria-hidden />Choose another photo<input className="hidden" type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFit(0); setBox(start); setPan({ x: 0, y: 0 }); onRetake(f); } }} /></label>
        <div className="cropper__foot"><Button variant="ghost" onClick={onCancel}>Cancel</Button><Button disabled={!fit} onClick={done}>Use photo</Button></div>
      </div>
    </div>
  );
}
