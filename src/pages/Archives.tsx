import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, SlidersHorizontal, Tags, UserRound, Users, Waypoints, X } from 'lucide-react';
import Drop from '../components/archives/Drop';
import FileView from '../components/archives/FileView';
import Graph from '../components/archives/Graph';
import RecordEditor from '../components/archives/RecordEditor';
import Folders from '../components/archives/Folders';
import { categoryIcon, iconOf, kinds, loreDefaults, nodeType, ownerOf, type Kind } from '../components/archives/schema';
import { usePrefs } from '../components/quests/extras';
import { TagEditor } from '../components/quests/pickers';
import { useDrag } from '../components/quests/useDrag';
import { CHANGED, repo } from '../data';
import { Button, EmptyState, Modal, SectionHeading } from '../components/ui';
import { edgesOf, useArchive } from '../data/archive';
import { newId } from '../data/newId';
import type { Archive } from '../data/types';

const sorts = ['A to Z', 'Z to A', 'Newest first', 'Oldest first'];

export default function Archives() {
  const { all, error } = useArchive();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') ?? 'character') as Kind | 'map';
  const [query, setQuery] = useState('');
  const [f, setF] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<Archive>();
  const [newCategory, setNewCategory] = useState('');
  const [managing, setManaging] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const [adding, setAdding] = useState(false);
  const drag = useDrag((from, cell) => {
    if (!cell.startsWith('f:')) return;
    const to = cell.slice(2), list = prefs.loreFolders ?? [];
    if (from.startsWith('f:')) {
      const moved = list.find((x) => x.id === from.slice(2)), target = list.find((x) => x.id === to);
      // never drop a folder into itself or its own subfolders
      for (let p = target; p; p = list.find((x) => x.id === p!.parent)) if (p === moved) return;
      if (!moved) return;
      const next = list.filter((x) => x !== moved);
      next.splice(target ? next.indexOf(target) : next.length, 0, { ...moved, parent: target?.parent });
      return void save({ loreFolders: next });
    }
    const r = all?.find((x) => x.id === from);
    if (r) void repo.saveArchive({ ...r, values: { ...r.values, folder: to } }).then(() => window.dispatchEvent(new Event(CHANGED)));
  });
  const [prefs, save] = usePrefs();
  const go = useNavigate();
  const categories = prefs.loreCategories ?? loreDefaults;
  if (!all) return <p>{error ? 'The archives couldn’t be opened. Reload to try again.' : 'Opening the archives…'}</p>;

  const kind = tab === 'map' ? 'character' : tab;
  const { label, one, Icon } = kinds[kind];
  const mine = all.filter((r) => r.kind === kind);
  const edges = edgesOf(all);
  const campaignsOf = (r: Archive) => all.filter((c) => c.kind === 'campaign' && edges.some((e) => (e.a === r.id && e.b === c.id) || (e.b === r.id && e.a === c.id))).map((c) => c.name);
  const uniq = (v: (string | undefined)[]) => [...new Set(v.filter(Boolean) as string[])].sort();
  const found = mine.filter((r) => [r.name, r.notes, ...r.tags, ...Object.values(r.values)].join(' ').toLowerCase().includes(query.toLowerCase())
    && (!f.tag || r.tags.includes(f.tag)) && (!f.class || r.values.class === f.class) && (!f.race || r.values.race === f.race)
    && (!f.category || r.values.category === f.category) && (!f.campaign || campaignsOf(r).includes(f.campaign))
    && (kind !== 'character' || !f.owner || ownerOf(r) === f.owner) && (kind !== 'campaign' || !!r.values.archived === !!f.archived)
    && (kind !== 'lore' || !f.folder || (r.values.folder || 'root') === f.folder))
    .sort((a, b) => (f.sort === sorts[1] ? b.name.localeCompare(a.name) : f.sort === sorts[2] ? (b.created ?? '').localeCompare(a.created ?? '')
      : f.sort === sorts[3] ? (a.created ?? '').localeCompare(b.created ?? '') : a.name.localeCompare(b.name)));
  const filter = (key: string, name: string, options: string[]) => <Drop label={name} value={f[key] ?? ''} options={options} onChange={(v) => setF({ ...f, [key]: v })} />;

  const groups: [string, Archive[]][] = kind === 'character' ? [['My characters', found.filter((r) => ownerOf(r) === 'mine')], ['Other players’ characters', found.filter((r) => ownerOf(r) === 'other')]] : [['', found]];
  const seg = (key: string, options: string[][]) => <div className="pillrow seg">{options.map(([v, text]) => <button type="button" key={v} aria-pressed={(f[key] ?? '') === v} onClick={() => setF({ ...f, [key]: v })}>{text}</button>)}</div>;
  const applied = ['sort', 'campaign', 'class', 'race', 'tag'].filter((k) => f[k]).length;
  const create = () => setEditing({ id: newId(), kind, name: '', tags: [], notes: '', values: kind === 'campaign' ? { status: 'Ongoing' } : kind === 'lore' ? { ...(f.folder && f.folder !== 'root' && { folder: f.folder }), ...(f.category && { category: f.category }) } : {}, files: {}, links: [] });
  const addCategory = () => {
    const name = newCategory.trim();
    if (name && !categories.includes(name)) void save({ loreCategories: [...categories, name] });
    setNewCategory('');
    setAdding(false);
  };
  const meta = (r: Archive) => (kind === 'character' ? [r.values.race, r.values.class].filter(Boolean).join(' • ') : kind === 'campaign' ? r.values.dm && `DM: ${r.values.dm}` : r.values.category);
  const chip = (r: Archive) => (kind === 'character' ? r.values.level && `Lv. ${r.values.level}` : kind === 'campaign' ? r.values.status ?? 'Ongoing' : '');

  return (
    <div className={`archives${tab === 'map' ? ' archives--map' : ''}`}>
      {tab !== 'map' && <SectionHeading title="The Archives" subtitle="Heroes, campaigns and the worlds they wander." />}
      <nav className="arc-tabs" aria-label="Archive section">
        {(['character', 'campaign', 'lore', 'map'] as const).map((k) => { const TabIcon = k === 'map' ? Waypoints : kinds[k].Icon; const total = k === 'map' ? edges.length : all.filter((r) => r.kind === k).length; return <button type="button" key={k} className={`arc-tab kind--${k}`} aria-pressed={tab === k}
          onClick={() => { setParams({ tab: k }, { replace: true }); setF({}); setQuery(''); }}>
          <span className="arc-tab__icon"><TabIcon size={22} aria-hidden /></span>
          <strong>{k === 'map' ? 'Map' : kinds[k].label}</strong><small aria-label={`${total} ${k === 'map' ? 'links' : 'entries'}`}>{total}</small></button>; })}
      </nav>
      {tab === 'map' ? <Graph all={all} focus={params.get('focus') ?? ''} /> : <div className={`arc-body kind--${kind}`}>
        <div className="arc-tools">
          <label className="search"><Search size={18} aria-hidden /><input type="search" aria-label={`Search ${label}`} placeholder={`Search ${label.toLowerCase()}…`} value={query} onChange={(e) => setQuery(e.target.value)} /></label>
          <Button variant="ghost" aria-expanded={filtering} onClick={() => setFiltering(!filtering)}><SlidersHorizontal size={18} />Filters{applied > 0 && <b>{applied}</b>}</Button>
          <Button className="arc-new" onClick={create}><Plus size={18} />New {one}</Button>
        </div>
        {filtering && <div className="arc-filters">
          {filter('sort', 'Sort', sorts)}
          {kind === 'character' && <>{filter('campaign', 'Campaign', all.filter((r) => r.kind === 'campaign').map((r) => r.name))}{filter('class', 'Class', uniq(mine.map((r) => r.values.class)))}{filter('race', 'Race', uniq(mine.map((r) => r.values.race)))}</>}
          {filter('tag', 'Tag', uniq(mine.flatMap((r) => r.tags)))}
          {applied > 0 && <Button variant="ghost" onClick={() => setF({ ...f, sort: '', campaign: '', class: '', race: '', tag: '' })}><X size={16} />Clear</Button>}
          <Button variant="ghost" onClick={() => setManaging(true)}><Tags size={16} />Manage tags</Button>
        </div>}
        <div className="arc-box card">
        {kind === 'character' && seg('owner', [['', 'Everyone'], ['mine', 'Mine'], ['other', 'Other players']])}
        {kind === 'campaign' && seg('archived', [['', 'Current'], ['1', 'Archived']])}
        {kind === 'lore' && <div className="cats">
          {['', ...categories].map((c) => { const CatIcon = c ? categoryIcon(c) : kinds.lore.Icon; return <button type="button" key={c} aria-pressed={(f.category ?? '') === c} onClick={() => setF({ ...f, category: c })}><span><CatIcon size={16} aria-hidden /></span>{c || 'All'}</button>; })}
          {adding
            ? <input className="input addcat" autoFocus aria-label="New category name" placeholder="Name, then Enter" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} onBlur={addCategory} onKeyDown={(e) => e.key === 'Enter' && addCategory()} />
            : <button type="button" className="cats__add" onClick={() => setAdding(true)}><span><Plus size={16} aria-hidden /></span>Category</button>}
        </div>}
        <div className={kind === 'lore' ? 'lore' : ''}>
          {kind === 'lore' && <Folders folders={prefs.loreFolders ?? []} entries={mine} current={f.folder ?? ''} drag={drag} onPick={(folder) => setF({ ...f, folder })} onSave={(loreFolders) => void save({ loreFolders })} />}
          {found.length ? <div className="groups">{groups.map(([title, list]) => list.length > 0 && <section key={title}>
            {title && <h2>{title === 'My characters' ? <UserRound size={20} aria-hidden /> : <Users size={20} aria-hidden />}{title}<b>{list.length}</b></h2>}
            <div className="gallery">{list.map((r) => { const Art = kind === 'lore' && r.values.category ? categoryIcon(r.values.category) : iconOf(r); const Badge = categoryIcon(r.values.category); return <Link key={r.id} className={`poster poster--${kind} kind--${nodeType(r)}`} to={r.id} draggable={false} onPointerDown={kind === 'lore' ? drag(r.id) : undefined}>
              {r.files.portrait ? <FileView file={r.files.portrait} thumb /> : <Art size={52} strokeWidth={1.5} aria-hidden />}
              {kind === 'lore' && <em className="poster__icon"><Badge size={18} aria-hidden /></em>}
              {chip(r) && <em className={`poster__chip status--${chip(r)!.replace(' ', '-').toLowerCase()}`}>{chip(r)}</em>}
              <span><strong>{r.name}</strong>{meta(r) && <small>{meta(r)}</small>}</span>
            </Link>; })}</div>
          </section>)}</div> : <EmptyState Icon={Icon} title={mine.length ? 'Nothing here' : `No ${label.toLowerCase()} yet`}>{mine.length ? 'Try another filter or folder.' : `Use “New ${one}” to start your collection.`}</EmptyState>}
        </div>
        </div>
      </div>}
      <Modal open={managing} title="Archive tags" onClose={() => setManaging(false)}>
        {managing && <TagEditor scope="archive" manage tags={[]} onChange={() => {}} />}
      </Modal>
      {editing && <RecordEditor key={editing.id} initial={editing} all={all} categories={categories} onClose={(saved) => { setEditing(undefined); if (saved) go(saved.id); }} />}
    </div>
  );
}
