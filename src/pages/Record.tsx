import { useState, type FormEvent, type CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive as Box, ArrowLeft, BookOpen, CalendarDays, Crown, Ellipsis, FileText, HeartCrack, Leaf, Link2, MapPin, NotebookPen, Pencil, Scale, ScrollText, Smile, Sparkles, Star, Swords, Trash2, Upload, UserRound, Users, Waypoints } from 'lucide-react';
import Avatar from '../components/archives/Avatar';
import FileView from '../components/archives/FileView';
import Picker from '../components/archives/Picker';
import RecordEditor from '../components/archives/RecordEditor';
import { readable } from '../components/archives/theme';
import { categoryIcon, iconOf, kinds, loreDefaults, nodeNames, nodePlurals, nodeType, ownerOf, type Kind } from '../components/archives/schema';
import { ask } from '../components/confirm';
import { EntryTag, usePrefs } from '../components/quests/extras';
import { Popover } from '../components/quests/pickers';
import { Button } from '../components/ui';
import { CHANGED, repo } from '../data';
import { connected, saveRecord, useArchive } from '../data/archive';
import { clockText } from '../data/calendar';
import { newId } from '../data/newId';
import type { Archive } from '../data/types';

const fieldIcons: Record<string, typeof Star> = { background: BookOpen, backstory: ScrollText, traits: Smile, ideals: Sparkles, bonds: Link2, flaws: HeartCrack };
const tabIcons: Record<string, typeof Star> = { Overview: BookOpen, 'Character sheet': FileText, Party: Users, Notes: NotebookPen, Events: CalendarDays, Connections: Waypoints };
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const timeOn = (s: NonNullable<Archive['schedule']>, day: number) => s.times?.[day] ?? { start: s.start, end: s.end };
const span = (t: { start: string; end: string }) => [t.start, t.end].filter(Boolean).map(clockText).join('–');

/** The next day on the usual schedule that hasn't started yet. */
function nextSession(s: NonNullable<Archive['schedule']>) {
  for (let i = 0; i < 8; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const [h, m] = (timeOn(s, d.getDay()).start || '23:59').split(':').map(Number);
    d.setHours(h, m, 0, 0);
    if (s.days.includes(d.getDay()) && d > new Date()) return `${d.toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })} • ${span(timeOn(s, d.getDay()))}`;
  }
}

export default function RecordPage() {
  const { id } = useParams();
  const { all, error } = useArchive();
  const [prefs] = usePrefs();
  const [tab, setTab] = useState('Overview');
  const [editing, setEditing] = useState(false);
  const go = useNavigate();
  const r = all?.find((x) => x.id === id);
  if (!all || !r) return <p>{error ? 'This couldn’t be opened.' : all ? 'Not found.' : 'Opening…'} <Link to="/archives">Back to the archives</Link></p>;

  const { fields, label } = kinds[r.kind as Kind];
  const Icon = iconOf(r);
  const full = connected(all, r);
  const v = r.values;
  const campaign = r.kind === 'campaign';
  const save = (patch: Partial<Archive>) => saveRecord(all, { ...full, ...patch }).catch(() => void ask('That change couldn’t be saved.', 'OK', false));
  const link = (links: string[], labels: Record<string, string>) => void save({ links, labels });
  const related = full.links.flatMap((x) => all.find((o) => o.id === x) ?? []);
  const characters = all.filter((o) => o.kind === 'character' && o.id !== r.id);
  const tabs = campaign ? ['Overview', 'Party', 'Notes', 'Events', 'Connections'] : ['Overview', ...(r.kind === 'character' ? ['Character sheet'] : []), 'Notes', 'Connections'];
  const count: Record<string, number> = { Party: related.filter((o) => o.kind === 'character').length, Connections: related.length };
  const badges = (r.kind === 'character' ? [[Leaf, v.race], [Swords, v.class], [Sparkles, v.subclass], [Star, v.level && `Level ${v.level}`], [Scale, v.alignment], [UserRound, ownerOf(r) === 'other' && v.player && `Player: ${v.player}`]]
    : campaign ? [[Crown, v.dm && `DM: ${v.dm}`]] : [[categoryIcon(v.category), v.category]]) as [typeof Star, string | false | undefined][];
  const status = campaign ? v.status ?? 'Ongoing' : '';
  const inCampaigns = campaign ? [] : related.filter((o) => o.kind === 'campaign');
  const party = related.filter((o) => o.kind === 'character');
  const places = related.filter((o) => nodeType(o) === 'location');
  const details = fields.filter((x) => x.tab === 'Overview' && x.key !== 'description' && v[x.key]);
  const heading = (Icon: typeof Star, text: string) => <h3><span><Icon size={18} aria-hidden /></span>{text}</h3>;
  const faces = (list: Archive[]) => <div className="faces">{list.map((o) => <Link key={o.id} to={`/archives/${o.id}`} onClick={() => setTab('Overview')}><Avatar record={o} size={64} /><small>{o.name}</small></Link>)}</div>;
  const plan = campaign && (v.status ?? 'Ongoing') === 'Ongoing' && !v.archived && r.schedule?.days.length ? r.schedule : undefined;

  const remove = async () => {
    if (!(await ask(`Delete “${r.name}”?`))) return;
    for (const file of Object.values(r.files)) await repo.deleteFile(file.id);
    for (const o of all) if (o.links.includes(r.id)) await repo.saveArchive({ ...o, links: o.links.filter((x) => x !== r.id) });
    await repo.deleteArchive(r.id);
    window.dispatchEvent(new Event(CHANGED));
    go(`/archives?tab=${r.kind}`);
  };
  const attach = async (file?: File) => {
    if (!file) return;
    const old = r.files.sheet, fileId = newId();
    await repo.saveFile(fileId, file);
    await save({ files: { ...r.files, sheet: { id: fileId, name: file.name, type: file.type } } });
    if (old) await repo.deleteFile(old.id);
  };
  // session notes and events are dated entries; older free text shows as the first one
  const log = (key: 'sessions' | 'events', placeholder: string) => {
    const items = r.log?.[key] ?? (v[key] ? [{ text: v[key], date: '' }] : []);
    const store = (next: typeof items) => void save({ log: { ...r.log, [key]: next }, values: { ...v, [key]: '' } });
    return <>
      <form className="logform" onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const text = String(new FormData(e.currentTarget).get('text')).trim();
        if (text) store([{ text, date: new Date().toLocaleDateString('en', { dateStyle: 'medium' }) }, ...items]);
        e.currentTarget.reset();
      }}>
        <textarea className="input" name="text" rows={2} required aria-label={placeholder} placeholder={placeholder} />
        <Button type="submit">Add</Button>
      </form>
      {items.map((x, i) => <article className="logitem" key={i}><small>{x.date}</small><p>{x.text}</p>
        <button type="button" aria-label="Remove entry" onClick={async () => { if (await ask('Remove this entry?', 'Remove')) store(items.filter((_, n) => n !== i)); }}><Trash2 size={14} /></button></article>)}
    </>;
  };
  const free = (key: string, title: string) => <details open={!!v[key]}><summary>{title}</summary><textarea className="input" rows={3} aria-label={title} defaultValue={v[key]} onBlur={(e) => e.target.value !== (v[key] ?? '') && void save({ values: { ...v, [key]: e.target.value } })} /></details>;

  // a character's own colour tints this page only; anything with a kind keeps that kind's colour
  const theme = r.kind === 'character' ? readable(v.theme) : undefined;
  const cover = r.kind === 'character' ? r.files.banner : undefined;

  return (
    <div className={`record-page kind--${nodeType(r)}${theme ? ' themed' : ''}`} key={r.id} style={theme ? { '--node': theme } as CSSProperties : undefined}>
      <div className="record-page__bar">
        <Link className="btn btn--ghost" to={`/archives?tab=${r.kind}`}><ArrowLeft size={18} />{label}</Link>
        <div className="record-page__actions">
          <Button onClick={() => setEditing(true)}><Pencil size={16} />Edit</Button>
          <Popover label="More actions" className="more-menu pop--down" trigger={<Ellipsis size={20} aria-hidden />}>{(close) => <>
            {campaign && <button type="button" onClick={() => { close(); void save({ values: { ...v, archived: v.archived ? '' : '1' } }); }}><Box size={16} aria-hidden />{v.archived ? 'Restore campaign' : 'Archive campaign'}</button>}
            <button type="button" className="danger" onClick={() => { close(); void remove(); }}><Trash2 size={16} aria-hidden />Delete</button>
          </>}</Popover>
        </div>
      </div>
      <header className={`banner banner--${r.kind}${cover ? ' banner--cover' : ''}`}>
        {cover && <div className="banner__cover"><FileView file={cover} thumb /></div>}
        <div className="banner__art">{r.files.portrait ? <FileView file={r.files.portrait} thumb /> : <Icon size={64} strokeWidth={1.5} aria-hidden />}</div>
        <div className="banner__text">
          <div className="arc-badges"><span className="type-chip"><Icon size={14} aria-hidden />{nodeNames[nodeType(r)]}</span>
            {status && <span className={`badge status--${status.replace(' ', '-').toLowerCase()}`}>{status}</span>}</div>
          <h1>{r.name}</h1>
          <div className="arc-badges">{badges.filter(([, text]) => text).map(([BadgeIcon, text]) => <span className="badge" key={text as string}><BadgeIcon size={14} aria-hidden />{text}</span>)}</div>
          {v.description && <p>{v.description}</p>}
          {inCampaigns.length > 0 && <div className="arc-badges">{inCampaigns.map((c) => <Link className="joined" key={c.id} to={`/archives/${c.id}`}><Avatar record={c} size={32} />{c.name}</Link>)}</div>}
        </div>
        {plan && <aside className="session"><strong><CalendarDays size={18} aria-hidden />Next session</strong>
          <span>{nextSession(plan)}</span>
          {plan.days.map((d) => <small key={d}>Every {weekdays[d]} {span(timeOn(plan, d))}</small>)}</aside>}
      </header>
      <div className="pillrow seg record-tabs">{tabs.map((t) => { const TabIcon = tabIcons[t]; return <button type="button" key={t} aria-pressed={tab === t} onClick={() => setTab(t)}><TabIcon size={16} aria-hidden />{t}{count[t] ? <b>{count[t]}</b> : null}</button>; })}</div>
      <div className={`record-page__body${tab === 'Overview' ? ' record-page__body--split' : ''}`}>
        <section>
          {tab === 'Overview' && <div className="info-grid">
            {campaign && <article className="info info--wide">{heading(Users, 'Party members')}
              {party.length ? faces(party) : <p className="hint">No one has joined yet.</p>}
              <Button variant="ghost" onClick={() => setTab('Party')}>{party.length ? 'Manage party' : 'Add characters'}</Button></article>}
            {campaign && <article className="info info--wide">{heading(MapPin, 'Important locations')}{places.length > 0 && faces(places)}{free('locations', 'Location notes')}</article>}
            {details.filter((x) => !campaign || x.key !== 'locations').map((x) => <article className="info" key={x.key}>{heading(fieldIcons[x.key] ?? ScrollText, x.label)}<p>{v[x.key]}</p></article>)}
            {r.files.file && <article className="info info--wide">{heading(FileText, 'Attached file')}<FileView file={r.files.file} /></article>}
            {!campaign && !details.length && !r.files.file && <article className="info info--wide">{heading(BookOpen, 'Nothing more yet')}<p>Add a backstory, details and more.</p><Button variant="ghost" onClick={() => setEditing(true)}><Pencil size={16} />Add details</Button></article>}
          </div>}
          {tab !== 'Overview' && <div className="card panel-tab">
            {tab === 'Party' && <>
              <Picker title="Party members" addLabel="Add character" others={characters} links={full.links} labels={full.labels ?? {}} onChange={link} />
              {free('party', 'Other party members')}{free('npcs', 'Important NPCs')}
            </>}
            {tab === 'Events' && log('events', 'What happened?')}
            {tab === 'Notes' && (campaign ? log('sessions', 'Notes from a session…') : <textarea className="input" rows={8} aria-label="Notes" placeholder="Write anything worth remembering…" defaultValue={r.notes} onBlur={(e) => e.target.value !== r.notes && void save({ notes: e.target.value })} />)}
            {tab === 'Character sheet' && <>
              {r.files.sheet && <FileView file={r.files.sheet} />}
              <label className="upload-row"><Upload size={20} aria-hidden />{r.files.sheet ? 'Replace sheet' : 'Attach a PDF or image'}<input className="hidden" type="file" accept="image/*,application/pdf" onChange={(e) => void attach(e.target.files?.[0])} /></label>
              {r.files.sheet && <Button variant="ghost" onClick={async () => { if (!(await ask('Remove the character sheet?', 'Remove'))) return; const { sheet, ...files } = r.files; await save({ files }); await repo.deleteFile(sheet.id); }}><Trash2 size={16} />Remove sheet</Button>}
            </>}
            {tab === 'Connections' && <Picker others={all.filter((o) => o.id !== r.id)} links={full.links} labels={full.labels ?? {}} onChange={link} />}
          </div>}
        </section>
        {tab === 'Overview' && <aside className="card links-card">
          {heading(Waypoints, 'Connections')}
          {(Object.keys(nodeNames) as (keyof typeof nodeNames)[]).map((t) => { const list = related.filter((o) => nodeType(o) === t); return list.length > 0 && <div className={`rel-group kind--${t}`} key={t}>
            <h4>{nodePlurals[t]}</h4>
            {list.map((o) => <Link className="rel" key={o.id} to={`/archives/${o.id}`} onClick={() => setTab('Overview')}><Avatar record={o} size={44} /><span><strong>{o.name}</strong>{full.labels?.[o.id] && <small>{full.labels[o.id]}</small>}</span></Link>)}
          </div>; })}
          <Button variant="ghost" onClick={() => setTab('Connections')}>{related.length ? 'Manage connections' : 'Add a connection'}</Button>
          <Link className="btn btn--ghost" to={`/archives?tab=map&focus=${r.id}`}><Waypoints size={16} />View on the map</Link>
          {r.tags.length > 0 && <><h4>Tags</h4><div className="arc-badges">{r.tags.map((t) => <EntryTag key={t} name={t} style={prefs.archiveTagStyles?.[t] ?? prefs.tagStyles[t]} />)}</div></>}
        </aside>}
      </div>
      {editing && <RecordEditor initial={r} all={all} categories={prefs.loreCategories ?? loreDefaults} onClose={() => setEditing(false)} />}
    </div>
  );
}
