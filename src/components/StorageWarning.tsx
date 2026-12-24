import { useEffect, useState } from 'react';
import { api } from './lock/session';

/** Appears after unlocking when the free space is nearly used up. */
export default function StorageWarning() {
  const [full, setFull] = useState(0);
  useEffect(() => {
    void api('/usage').then((r) => (r.ok ? r.json() : null)).then((u: { files: number; records: number } | null) => {
      if (u) setFull(Math.max(u.files / 1e9, u.records / 5e8));
    }).catch(() => {});
  }, []);
  if (full < 0.8) return null;
  return (
    <div className="storage-warning" role="alert">
      <p><strong>Storage is {Math.min(100, Math.round(full * 100))}% full.</strong> Delete old books, attachments or finished quests so new things can still be saved.</p>
      <button type="button" onClick={() => setFull(0)}>Got it</button>
    </div>
  );
}
