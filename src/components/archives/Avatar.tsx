import type { Archive } from '../../data/types';
import FileView from './FileView';
import { iconOf, nodeType } from './schema';

/** A record's picture (or its type's icon), ringed in the type's colour. */
export default function Avatar({ record, size = 40 }: { record: Archive; size?: number }) {
  const Icon = iconOf(record);
  return (
    <span className={`avatar kind--${nodeType(record)}`} style={{ width: size, height: size }}>
      {record.files.portrait ? <FileView file={record.files.portrait} thumb /> : <Icon size={Math.round(size / 2)} aria-hidden />}
    </span>
  );
}
