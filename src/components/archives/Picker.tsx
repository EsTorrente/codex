import { useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import type { Archive } from '../../data/types';
import { Button } from '../ui';
import Avatar from './Avatar';
import { nodeNames, nodePlurals, nodeType } from './schema';

export default function Picker({ others, links, labels, onChange, title = 'Connections', addLabel = 'Add connection' }:
  { title?: string; addLabel?: string; others: Archive[]; links: string[]; labels: Record<string, string>; onChange: (links: string[], labels: Record<string, string>) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const picked = others.filter((r) => links.includes(r.id));
  const found = others.filter((r) => !links.includes(r.id) && (!type || nodeType(r) === type) && r.name.toLowerCase().includes(q.toLowerCase())).slice(0, 30);
  const types = (Object.keys(nodeNames) as (keyof typeof nodeNames)[]).filter((t) => others.some((r) => nodeType(r) === t));
  return (
    <fieldset className="picker">
      <legend>{title}</legend>
      {types.map((t) => { const list = picked.filter((r) => nodeType(r) === t); return list.length > 0 && <section className={`rel-group kind--${t}`} key={t}>
        {types.length > 1 && <h4><span className="dot" />{nodePlurals[t]}<b>{list.length}</b></h4>}
        <ul className="picked-list">{list.map((r) => <li className="picked" key={r.id}>
          <Avatar record={r} size={52} />
          <span className="who"><strong>{r.name}</strong><small>{nodeNames[t]}</small></span>
          <button type="button" aria-label={`Remove ${r.name}`} onClick={() => onChange(links.filter((x) => x !== r.id), labels)}><X size={16} /></button>
          <input className="input" aria-label={`Relationship with ${r.name}`} placeholder="Relationship: knows, owns…" value={labels[r.id] ?? ''} onChange={(e) => onChange(links, { ...labels, [r.id]: e.target.value })} />
        </li>)}</ul>
      </section>; })}
      <Button variant="ghost" className="picker__toggle" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <Check size={16} /> : <Plus size={16} />}{open ? 'Done adding' : addLabel}</Button>
      {open && <div className="picker__panel">
        <label className="search"><Search size={16} aria-hidden /><input type="search" autoFocus aria-label="Search records" placeholder="Search by name…" value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} /></label>
        {types.length > 1 && <div className="pillrow">
          <button type="button" aria-pressed={!type} onClick={() => setType('')}>All</button>
          {types.map((t) => <button type="button" key={t} aria-pressed={type === t} onClick={() => setType(t)}><span className={`dot kind--${t}`} />{nodeNames[t]}</button>)}
        </div>}
        <div className="results">{found.map((r) => <button type="button" key={r.id} className={`kind--${nodeType(r)}`} onClick={() => onChange([...links, r.id], labels)}>
          <Avatar record={r} size={60} /><strong>{r.name}</strong><small>{nodeNames[nodeType(r)]}</small></button>)}
          {!found.length && <small>Nothing to add here.</small>}</div>
      </div>}
    </fieldset>
  );
}
