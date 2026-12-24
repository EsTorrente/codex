import { useFileUrl } from '../../data/library';
import type { Attachment } from '../../data/types';

export default function FileView({ file, thumb }: { file: Attachment; thumb?: boolean }) {
  const url = useFileUrl(file.id);
  if (!url) return null;
  if (file.type.startsWith('image/')) return <img className={thumb ? 'thumb' : 'preview'} src={url} alt={file.name} />;
  return (
    <>
      <iframe className="preview preview--pdf" src={url} title={file.name} />
      <a href={url} target="_blank" rel="noreferrer">Open {file.name} in a new tab</a>
    </>
  );
}
