import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Focus, Maximize, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { edgesOf, setLabel } from '../../data/archive';
import type { Archive } from '../../data/types';
import { Button } from '../ui';
import Avatar from './Avatar';
import { nodeNames, nodeType } from './schema';

type P = { x: number; y: number };

type E = { a: string; b: string };
const hash = (s: string) => [...s].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Springs pull connected nodes together, then cards are nudged apart until none overlap. */
function arrange(ids: string[], edges: E[], seed: number) {
  const degree = (id: string) => edges.filter((e) => e.a === id || e.b === id).length;
  const order = [...ids].sort((a, b) => (seed ? hash(a + seed) - hash(b + seed) : degree(b) - degree(a)));
  const at = new globalThis.Map<string, P>(order.map((id, i) => [id, { x: Math.cos(i * 2.4 + seed) * 90 * Math.sqrt(i + 1), y: Math.sin(i * 2.4 + seed) * 70 * Math.sqrt(i + 1) }]));
  const list = [...at.values()];
  const pairs = (fn: (p: P, q: P) => void) => list.forEach((p, i) => { for (let j = i + 1; j < list.length; j++) fn(p, list[j]); });
  for (let step = 220; step > 0; step--) {
    const move = (p: P, q: P, force: (d: number) => number) => {
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
      const f = (force(d) / d) * Math.min(1, step / 100);
      p.x += dx * f; p.y += dy * f; q.x -= dx * f; q.y -= dy * f;
    };
    pairs((p, q) => move(p, q, (d) => -Math.min(30, 14000 / (d * d / 4 + 1))));
    for (const p of list) { p.x *= 0.995; p.y *= 0.995; }
    for (const e of edges) move(at.get(e.a)!, at.get(e.b)!, (d) => (d - 280) * 0.03);
  }
  for (let pass = 0, hit = true; hit && pass < 200; pass++) {
    hit = false;
    pairs((p, q) => {
      const ox = 260 - Math.abs(p.x - q.x), oy = 120 - Math.abs(p.y - q.y);
      if (ox <= 0 || oy <= 0) return;
      hit = true;
      const axis = oy / 120 < ox / 260 ? 'y' : 'x';
      const push = ((axis === 'y' ? oy : ox) / 2 + 1) * (p[axis] <= q[axis] ? 1 : -1);
      p[axis] -= push; q[axis] += push;
    });
  }
  return at;
}

/** Lines crossing each other, or running under a card. */
function tangle(at: globalThis.Map<string, P>, edges: E[]) {
  const side = (p: P, q: P, r: P) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  let bad = 0;
  edges.forEach((e, i) => {
    const a = at.get(e.a)!, b = at.get(e.b)!;
    for (const o of edges.slice(i + 1)) {
      const c = at.get(o.a)!, d = at.get(o.b)!;
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) bad++;
    }
    for (const [id, p] of at) {
      if (id === e.a || id === e.b) continue;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (((b.x - a.x) ** 2 + (b.y - a.y) ** 2) || 1)));
      if (Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y)) < 70) bad += 2;
    }
  });
  return bad;
}

function layout(ids: string[], edges: E[]) {
  const tries = Array.from({ length: ids.length > 60 ? 2 : 12 }, (_, seed) => arrange(ids, edges, seed));
  return tries.map((at) => ({ at, score: tangle(at, edges) })).sort((a, b) => a.score - b.score)[0].at;
}

export default function Graph({ all, focus }: { all: Archive[]; focus: string }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const [selected, setSelected] = useState('');
  const [off, setOff] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [filtering, setFiltering] = useState(false);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [moved, setMoved] = useState<Record<string, P>>({});
  const box = useRef<HTMLDivElement>(null);
  const fingers = useRef(new globalThis.Map<number, P>());
  const shown = all.filter((r) => !hidden.includes(nodeType(r)));
  const every = edgesOf(shown);
  const typeOf = (e: { label: string }) => e.label || 'Unlabelled';
  const types = [...new Set(every.map(typeOf))].sort();
  const edges = every.filter((e) => !off.includes(typeOf(e)));
  const signature = shown.map((r) => r.id).join() + every.map((e) => e.a + e.b).join();
  const auto = useMemo(() => layout(shown.map((r) => r.id), every), [signature]);
  const pos = (id: string) => moved[id] ?? auto.get(id)!;
  const near = (id: string) => [id, ...edges.flatMap((e) => (e.a === id ? [e.b] : e.b === id ? [e.a] : []))];

  // `aside` keeps the framed records clear of the details panel
  const fit = (ids: string[], get = pos, aside = false) => {
    const pts = ids.map(get), el = box.current;
    if (!el || !pts.length) return;
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const left = Math.min(...xs) - 130, right = Math.max(...xs) + 130, top = Math.min(...ys) - 80, bottom = Math.max(...ys) + 80;
    const wide = el.clientWidth > 640;
    const w = el.clientWidth - (aside && wide ? 280 : 0), h = el.clientHeight * (aside && !wide ? 0.38 : 1);
    const k = Math.min(1.2, w / (right - left), h / (bottom - top));
    setView({ k, x: w / 2 - ((left + right) / 2) * k, y: h / 2 - ((top + bottom) / 2) * k });
  };
  const show = (id: string) => { setSelected(id); setQ(''); fit(near(id), pos, true); };
  useEffect(() => { setMoved({}); }, [signature]);
  useEffect(() => {
    const get = (id: string) => auto.get(id)!;
    if (focus && auto.has(focus)) { setSelected(focus); fit(near(focus), get, true); }
    else fit(shown.map((r) => r.id), get);
  }, [auto]);

  // zoom around a point of the box
  const zoom = (px: number, py: number, by: number) => setView((v) => {
    const k = Math.min(2.5, Math.max(0.15, v.k * by));
    return { k, x: px - ((px - v.x) / v.k) * k, y: py - ((py - v.y) / v.k) * k };
  });
  useEffect(() => {
    const el = box.current!;
    const wheel = (e: WheelEvent) => { if ((e.target as Element).closest('.graph__panel')) return; e.preventDefault(); const r = el.getBoundingClientRect(); zoom(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const down = (e: PointerEvent) => {
    if ((e.target as Element).closest('a, input, button:not(.node), form, .graph__panel, .graph__legend')) return;
    const node = (e.target as Element).closest<HTMLElement>('[data-node]')?.dataset.node;
    const el = box.current!, start = { x: e.clientX, y: e.clientY };
    let travelled = false;
    fingers.current.set(e.pointerId, start);
    const move = (m: globalThis.PointerEvent) => {
      const before = fingers.current.get(m.pointerId);
      if (!before) return;
      const now = { x: m.clientX, y: m.clientY };
      const other = [...fingers.current].find(([id]) => id !== m.pointerId)?.[1];
      fingers.current.set(m.pointerId, now);
      travelled ||= Math.hypot(now.x - start.x, now.y - start.y) > 5;
      if (other) {
        const r = el.getBoundingClientRect();
        zoom((now.x + other.x) / 2 - r.left, (now.y + other.y) / 2 - r.top, Math.hypot(now.x - other.x, now.y - other.y) / (Math.hypot(before.x - other.x, before.y - other.y) || 1));
      } else if (travelled && node) {
        setMoved((all_) => { const p = all_[node] ?? auto.get(node)!; return { ...all_, [node]: { x: p.x + (now.x - before.x) / view.k, y: p.y + (now.y - before.y) / view.k } }; });
      } else if (travelled) setView((v) => ({ ...v, x: v.x + now.x - before.x, y: v.y + now.y - before.y }));
    };
    const up = (u: globalThis.PointerEvent) => {
      if (u.pointerId !== e.pointerId) return;
      fingers.current.delete(u.pointerId);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!travelled && u.type === 'pointerup') {
        setSelected(node ?? '');
        if (node && el.clientWidth <= 640) fit(near(node), pos, true);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const chosen = shown.find((r) => r.id === selected);
  const lit = chosen ? near(chosen.id) : [];
  const hits = q ? shown.filter((r) => r.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const ties = chosen ? edges.flatMap((e) => { const id = e.a === chosen.id ? e.b : e.b === chosen.id ? e.a : ''; const r = shown.find((o) => o.id === id); return r ? [{ r, label: e.label }] : []; }) : [];

  // the better connected a node, the bigger it is (growth slows so hubs don't swamp the map)
  const nodeScale = (id: string) => 0.85 + Math.min(0.95, Math.sqrt(edgesOf(all).filter((e) => e.a === id || e.b === id).length) * 0.32);

  return (
    <div className="graph">
      <div className="graph__bar">
        <div className="graph__find">
          <label className="search"><Search size={16} aria-hidden /><input type="search" placeholder="Find on the map…" aria-label="Find on the map" value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && hits[0] && show(hits[0].id)} /></label>
          {q && <div className="graph__hits">{hits.map((r) => <button type="button" key={r.id} onClick={() => show(r.id)}><Avatar record={r} size={32} />{r.name}</button>)}{!hits.length && <small>No match.</small>}</div>}
        </div>
        <Button variant="ghost" className="graph__tool" aria-label="Frame all" onClick={() => fit(shown.map((r) => r.id))}><Maximize size={16} /><span>Frame all</span></Button>
        <Button variant="ghost" className="graph__tool" aria-label="Tidy up" onClick={() => { setMoved({}); fit(shown.map((r) => r.id), (id) => auto.get(id)!); }}><Sparkles size={16} /><span>Tidy up</span></Button>
        {types.length > 0 && <Button variant="ghost" className="graph__tool" aria-label="Connection types" aria-expanded={filtering} onClick={() => setFiltering(!filtering)}><SlidersHorizontal size={16} /><span>Connections</span>{off.length > 0 && <b>{off.length} off</b>}</Button>}
        {filtering && <div className="pillrow graph__types" role="group" aria-label="Connection types">{types.map((t) => <button type="button" key={t} aria-pressed={!off.includes(t)}
          onClick={() => setOff(off.includes(t) ? off.filter((x) => x !== t) : [...off, t])}>{t}</button>)}</div>}
      </div>
      <div className="graph__canvas" ref={box} onPointerDown={down}>
        <div className="graph__world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          <svg aria-hidden>{edges.map((e) => <line key={e.a + e.b} className={chosen ? (e.a === selected || e.b === selected ? 'lit' : 'dim') : ''} x1={pos(e.a).x} y1={pos(e.a).y} x2={pos(e.b).x} y2={pos(e.b).y} />)}</svg>
          {edges.map((e) => {
            const mine = e.a === selected || e.b === selected;
            if (!e.label && !mine) return null;
            const style = { left: (pos(e.a).x + pos(e.b).x) / 2, top: (pos(e.a).y + pos(e.b).y) / 2 };
            return <form className="edge" style={style} key={e.a + e.b + e.label} onSubmit={(ev) => { ev.preventDefault(); (ev.currentTarget[0] as HTMLInputElement).blur(); }}>
              <input aria-label="Text on this connection" placeholder="+ text" size={Math.max(6, e.label.length)} defaultValue={e.label}
                onBlur={(ev) => ev.target.value.trim() !== e.label && void setLabel(all, e, ev.target.value.trim())} />
            </form>;
          })}
          {shown.map((r) => {
            const p = pos(r.id);
            return <div key={r.id} className="node-wrap" style={{ left: p.x, top: p.y, scale: String(nodeScale(r.id)), zIndex: Math.round(nodeScale(r.id) * 10) }}>
              <button type="button" data-node={r.id} className={`node kind--${nodeType(r)}${r.id === selected ? ' node--on' : ''}${chosen && !lit.includes(r.id) ? ' node--dim' : ''}`} onClick={(e) => e.detail === 0 && setSelected(r.id)}>
                <Avatar record={r} size={44} />
                <span><strong>{r.name}</strong><small>{nodeNames[nodeType(r)]}</small></span>
              </button>
            </div>;
          })}
        </div>
        {chosen && <aside className={`graph__panel kind--${nodeType(chosen)}`} aria-label={chosen.name}>
          <button type="button" className="graph__close" aria-label="Close details" onClick={() => setSelected('')}><X size={16} /></button>
          <div className="graph__who"><Avatar record={chosen} size={56} /><span><strong>{chosen.name}</strong><small>{nodeNames[nodeType(chosen)]}</small></span></div>
          <div className="graph__actions">
          <Link className="btn btn--primary" to={`/archives/${chosen.id}`}>Open entry<ArrowRight size={16} aria-hidden /></Link>
          <Button variant="ghost" onClick={() => fit(lit, pos, true)}><Focus size={16} />Frame connections</Button>
          </div>
          {ties.length > 0 && <ul>{ties.map(({ r, label }) => <li key={r.id}><button type="button" onClick={() => show(r.id)}><Avatar record={r} size={32} /><span>{r.name}{label && <small>{label}</small>}</span></button></li>)}</ul>}
        </aside>}
        <div className="graph__legend" role="group" aria-label="Show on the map">{(Object.keys(nodeNames) as (keyof typeof nodeNames)[]).map((t) => <button type="button" key={t} className={`kind--${t}`} aria-pressed={!hidden.includes(t)}
          onClick={() => setHidden(hidden.includes(t) ? hidden.filter((x) => x !== t) : [...hidden, t])}>{nodeNames[t]}</button>)}</div>
        <div className="graph__zoom">{([['Zoom in', '+', 1.3], ['Zoom out', '−', 1 / 1.3]] as const).map(([name, sign, by]) => <button type="button" key={name} aria-label={name} onClick={() => zoom(box.current!.clientWidth / 2, box.current!.clientHeight / 2, by)}>{sign}</button>)}</div>
        {!shown.length && <p className="graph__empty">Add characters, campaigns or lore and they’ll appear here.</p>}
      </div>
    </div>
  );
}
