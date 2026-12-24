import { useEffect, useState } from 'react';
import { Paperclip, X } from 'lucide-react';
import { Button } from '../ui';
import { CHANGED, repo } from '../../data';
import type { Attachment, Prefs, TagStyle } from '../../data/types';

export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>({ tagStyles: {}, autoDelete: 0 });
  useEffect(() => {
    const load = () => void repo.getPrefs().then((p) => p && setPrefs(p));
    load();
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, []);
  const save = async (patch: Partial<Prefs>) => {
    await repo.setPrefs({ ...prefs, ...(await repo.getPrefs()), ...patch });
    window.dispatchEvent(new Event(CHANGED));
  };
  return [prefs, save] as const;
}

export const EntryTag = ({ name, style }: { name: string; style?: TagStyle }) => (
  <span className="tag" style={style?.color ? { background: style.color } : undefined}>{style?.emoji} {name}</span>
);

/** Saved files load from storage; unsaved ones come from `pending`. */
function FileItem({ file, pending, onRemove }: { file: Attachment; pending?: Blob; onRemove?: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let made = '', gone = false;
    void (pending ? Promise.resolve(pending) : repo.getFile(file.id)).then((b) => {
      if (b && !gone) setUrl((made = URL.createObjectURL(b)));
    });
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [file.id, pending]);
  return (
    <li>
      <a href={url || undefined} download={file.name}>
        {file.type.startsWith('image/') && url ? <img src={url} alt={file.name} /> : <><Paperclip size={16} />{file.name}</>}
      </a>
      {onRemove && <Button variant="ghost" aria-label={`Remove ${file.name}`} onClick={onRemove}><X size={16} /></Button>}
    </li>
  );
}

export const Files = ({ files = [], pending, onRemove }: { files?: Attachment[]; pending?: Map<string, File>; onRemove?: (id: string) => void }) => (
  <ul className="files">{files.map((f) => <FileItem key={f.id} file={f} pending={pending?.get(f.id)} onRemove={onRemove && (() => onRemove(f.id))} />)}</ul>
);
