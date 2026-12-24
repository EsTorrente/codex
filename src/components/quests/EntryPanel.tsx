import { useState } from 'react';
import EntryEditor from './EntryEditor';
import EntryView from './EntryView';
import type { Draft } from '../../data/types';

/** Existing entries open for reading; new ones open in the editor. */
export default function EntryPanel({ initial, isNew = false, onClose }:
  { initial: Draft; isNew?: boolean; onClose: () => void }) {
  const [entry, setEntry] = useState(initial);
  const [editing, setEditing] = useState(isNew);
  return editing ? (
    <EntryEditor initial={entry} isNew={isNew}
      onSaved={(saved) => (isNew ? onClose() : (setEntry(saved), setEditing(false)))}
      onCancel={() => (isNew ? onClose() : setEditing(false))} />
  ) : (
    <EntryView initial={entry} onClose={onClose} onEdit={(latest) => { setEntry(latest); setEditing(true); }} />
  );
}
