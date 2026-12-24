import { useState } from 'react';

export default function Check({ checked, label, celebrate = false, onChange }:
  { checked: boolean; label: string; celebrate?: boolean; onChange: (done: boolean) => void }) {
  const [burst, setBurst] = useState(celebrate);
  return (
    <label className="check">
      <input type="checkbox" checked={checked} aria-label={label}
        onChange={(e) => { setBurst(e.target.checked); onChange(e.target.checked); }} />
      {burst && (
        <span className="burst" aria-hidden onAnimationEnd={() => setBurst(false)}>
          {[0, 60, 120, 180, 240, 300].map((a) => <b key={a} style={{ rotate: `${a}deg` }}><i>✦</i></b>)}
        </span>
      )}
    </label>
  );
}
