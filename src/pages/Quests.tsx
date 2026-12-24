import { newId } from '../data/newId';
import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CircleCheck, ListChecks, NotebookPen, Plus, FolderPlus, Funnel, Tags } from 'lucide-react';
import { EntryTag, usePrefs } from '../components/quests/extras';
import { useDrag } from '../components/quests/useDrag';
import Check from '../components/quests/Check';
import EntryPanel from '../components/quests/EntryPanel';
import { Choice, priorities, statuses } from '../components/quests/labels';
import { Button, Modal, SectionHeading } from '../components/ui';
import EntryBoard from '../components/quests/EntryBoard';
import { Popover, TagEditor } from '../components/quests/pickers';
import { CHANGED, repo } from '../data';
import { daysLabel } from '../data/dashboard';
import { progress, saveDraft, setStatus } from '../data/quests';
import type { Draft, Entry, Priority, Task, TaskStatus } from '../data/types';

const isDark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 140;
};
const tabs = { task: { label: 'Tasks', Icon: CircleCheck }, checklist: { label: 'Checklists', Icon: ListChecks }, note: { label: 'Notepad', Icon: NotebookPen } };
const statusKeys = Object.keys(statuses) as TaskStatus[];
const priorityKeys = Object.keys(priorities) as Priority[];

function Meta({ e }: { e: Draft }) {
  const [prefs] = usePrefs();
  const bar = e.kind === 'checklist' || !!e.subtasks?.length;
  return (
    <span className="meta">
      {!!e.attachments?.length && <small>📎 {e.attachments.length}</small>}
      {e.deadline && e.status !== 'finished' && <small><CalendarDays size={14} aria-hidden />{daysLabel(e.deadline)}</small>}
      {e.tags?.map((t) => <EntryTag key={t} name={t} style={prefs.tagStyles[t]} />)}
      {bar && <span className="bar"><progress max={100} value={progress(e)} aria-label="Progress" /><small>{progress(e)}%</small></span>}
    </span>
  );
}

export default function Quests() {
  const [kind, setKind] = useState<Draft['kind']>('task');
  const [data, setData] = useState<{ tasks: Task[]; entries: Entry[] }>();
  const [editing, setEditing] = useState<Draft>();
  const [celebrate, setCelebrate] = useState('');
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const [tasks, entries] = await Promise.all([repo.listTasks(), repo.listEntries()]);
      setData({ tasks, entries });
    } catch { setError(true); }
  }, []);
  useEffect(() => {
    void load();
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, [load]);

  const [prefs, savePrefs] = usePrefs();
  const [level, setLevel] = useState('');
  const [tag, setTag] = useState('');
  const [managing, setManaging] = useState(false);
  const [landed, setLanded] = useState('');

  const move = async (task: Task, status: TaskStatus, priority = task.priority) => {
    if (status === 'finished' && task.status !== 'finished') {
      setCelebrate(task.id);
      setTimeout(() => setCelebrate(''), 900);
    }
    const next = status === task.status ? task : setStatus(task, status);
    try { await saveDraft({ ...next, priority, kind: 'task' }); } catch { setError(true); }
  };
  const drag = useDrag((id, cell) => {
    const t = data?.tasks.find((x) => x.id === id);
    const [s, pr] = cell.split('|') as [TaskStatus, Priority];
    if (!t || (t.status === s && t.priority === pr)) return;
    setLanded(id);
    void move(t, s, pr);
  });
  const shown = (e: { tags?: string[] }) => !tag || !!e.tags?.includes(tag);
  const allTags = [...new Set([...(data?.tasks ?? []), ...(data?.entries ?? [])].flatMap((e) => e.tags ?? []))];
  const create = () => setEditing({ id: newId(), kind, title: '', ...(kind === 'task' ? { status: 'not-started', priority: 'important' } : {}) });

  const card = (t: Task) => (
    <article key={t.id} className={`quest quest--${t.priority}${landed === t.id ? ' quest--landed' : ''}`} onPointerDown={drag(t.id)} style={t.color ? { background: t.color, color: isDark(t.color) ? '#fbf1dc' : undefined, ...(isDark(t.color) && { '--text': '#fbf1dc', '--muted': '#fbf1dc' }) } : undefined}>
      <button type="button" onClick={() => setEditing({ ...t, kind: 'task' })}><strong>{t.icon} {t.title}</strong><Meta e={{ ...t, kind: 'task' }} /></button>
      <Check label={`Finished: ${t.title}`} checked={t.status === 'finished'} celebrate={celebrate === t.id}
        onChange={(done) => void move(t, done ? 'finished' : 'in-progress')} />
    </article>
  );
  return (
    <div className="questpage parchment">
      <SectionHeading title="The Quest Board" />
      <div className="toolbar">
        <Choice label="Entry type" value={kind} options={tabs} onChange={setKind} />
      </div>
      <div className="filters">
        <Popover label="Filter" className={`pop--down filter${level || tag ? ' filter--on' : ''}`} trigger={<Funnel size={18} />}>{() => (<>
        {kind === 'task' && (
          <select className="input" aria-label="Filter by priority" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">All priorities</option>
            {priorityKeys.map((k) => <option key={k} value={k}>{priorities[k].label}</option>)}
          </select>
        )}
        <select className="input" aria-label="Filter by tag" value={tag} onChange={(e) => setTag(e.target.value)}>
          <option value="">All tags</option>
          {allTags.map((t) => <option key={t} value={t}>{prefs.tagStyles[t]?.emoji} {t}</option>)}
        </select>
        </>)}</Popover>
        <Button variant="ghost" className="manage" aria-label="Manage tags" onClick={() => setManaging(true)}><Tags size={18} /><span>Manage tags</span></Button>
        {kind !== 'task' && <Button variant="secondary" className="addfolder" aria-label="New folder" onClick={() => void savePrefs({ folders: [...(prefs.folders ?? []), { id: newId(), kind, name: 'New folder' }] })}><FolderPlus size={18} /><span>New folder</span></Button>}
        {kind === 'task' && (
          <label>Auto-delete finished
            <select className="input" value={prefs.autoDelete} onChange={(e) => void savePrefs({ autoDelete: Number(e.target.value) })}>
              <option value={0}>Never</option><option value={-1}>Immediately</option><option value={1}>After 1 day</option><option value={7}>After 7 days</option><option value={30}>After 30 days</option>
            </select>
          </label>
        )}
        <Button className="new" onClick={create}><Plus size={18} />New {kind}</Button>
      </div>
      <Modal open={managing} title="Manage tags" onClose={() => setManaging(false)}>
        {managing && <TagEditor manage tags={[]} onChange={() => setTag('')} />}
      </Modal>
      {error && <p role="alert">Your saved data couldn’t be read or written. Reload and try again.</p>}
      {!data ? <p role="status">Opening Codex…</p> : kind === 'task' ? (
        <div className="board">
          <span />
          {statusKeys.map((k) => { const { label, Icon } = statuses[k]; return <h2 key={k} className={`board__col col--${k}`}><Icon size={18} aria-hidden />{label}</h2>; })}
          {priorityKeys.filter((p) => !level || p === level).map((p) => { const { label, Icon } = priorities[p]; return [
            <h2 key={p} className={`board__row row--${p}`}><Icon size={20} aria-hidden />{label}</h2>,
            ...statusKeys.map((k) => {
              const here = data.tasks.filter((t) => t.status === k && t.priority === p && shown(t));
              return (
                <div key={p + k} className={`cell${here.length ? '' : ' cell--empty'}`} data-cell={`${k}|${p}`}>
                  <h3>{statuses[k].label}</h3>
                  {here.map(card)}
                </div>
              );
            }),
          ]; })}
        </div>
      ) : (
        <EntryBoard key={kind} kind={kind as Entry['kind']} entries={data.entries} filtered={shown} meta={(e) => <Meta e={e} />} onOpen={setEditing} onError={() => setError(true)}
          empty={{ Icon: tabs[kind].Icon, title: `No ${tabs[kind].label.toLowerCase()} yet`, children: `Use “New ${kind}” to start one.` }} />
      )}
      {editing && <EntryPanel key={editing.id} initial={editing} isNew={!editing.title} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
