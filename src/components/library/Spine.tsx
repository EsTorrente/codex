import { useEffect, useState, type CSSProperties } from 'react';
import { repo } from '../../data';
import type { Book } from '../../data/types';

export default function Spine({ book, preview }: { book: Book; preview?: Blob }) {
  const [url, setUrl] = useState<string>();
  const [ratio, setRatio] = useState(0);
  useEffect(() => {
    let next = '', gone = false;
    setUrl(undefined);
    void (preview ? Promise.resolve(preview) : book.spine ? repo.getFile(book.spine) : Promise.resolve(undefined)).then((blob) => {
      if (blob && !gone) setUrl((next = URL.createObjectURL(blob)));
    });
    return () => { gone = true; if (next) URL.revokeObjectURL(next); };
  }, [book.spine, preview]);
  const { turn = 0, zoom = 1, x = 0, y = 0 } = book.crop ?? {};
  // Size and colour come from the id, so each book keeps its own look.
  const n = [...book.id].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7);
  const h = 150 + ((n >>> 5) % 45);
  const w = book.owned && url && ratio && !book.crop ? Math.max(20, Math.min(90, Math.round(h * ratio))) : book.pages ? Math.min(60, 30 + Math.round(book.pages / 25)) : 34 + (n % 20);
  const size = {
    '--w': `${w}px`,
    '--h': `${h}px`,
    '--r': h / w,
    '--wn': w,
    '--hn': h,
    '--c': ['#45543b', '#7d3f32', '#33506b', '#8a5a26', '#5c4067', '#2f5d55'][(n >>> 9) % 6],
  } as CSSProperties;
  return (
    <span style={size} className={`spine ${book.owned ? (url ? '' : 'spine--cloth') : 'spine--shadow'}`}>
      {book.owned && url
        ? <img src={url} alt="" onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} className={turn % 180 ? 'sideways' : ''}
            style={{ transform: `translate(-50%, -50%) translate(${x}%, ${y}%) rotate(${turn}deg) scale(${zoom})` }} />
        : <span>{book.title}</span>}
    </span>
  );
}
