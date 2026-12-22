import { useState } from 'react';
import Gabriel from '../Gabriel';
import { Card } from '../ui';
import type { GabrielPose } from '../../config/assets';

const poses: GabrielPose[] = ['idle', 'sleeping', 'curious'];

export default function Companion({ message, onOpen }: { message: string; onOpen?: () => void }) {
  const [pose, setPose] = useState<GabrielPose>('idle');
  return (
    <Card className="companion" aria-label="Gabriel">
      {onOpen
        ? <button type="button" className="bubble" onClick={onOpen}>{message}<strong>Take a look</strong></button>
        : <p className="bubble">{message}</p>}
      <div className="companion__stage"><Gabriel pose={pose} /></div>
      <div className="poses" role="group" aria-label="Gabriel’s mood">
        {poses.map((p) => (
          <button type="button" key={p} aria-pressed={p === pose} onClick={() => setPose(p)}>{p}</button>
        ))}
      </div>
    </Card>
  );
}
