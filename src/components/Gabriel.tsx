import { Cat } from 'lucide-react';
import { assets, type GabrielPose } from '../config/assets';

export default function Gabriel({ pose = 'idle' }: { pose?: GabrielPose }) {
  const src = assets.gabriel[pose];
  const label = `Gabriel the dragon-cat, ${pose}`;
  if (!src)
    return (
      <div className="gabriel gabriel--empty">
        <Cat size={56} strokeWidth={1.25} aria-hidden />
        <p>Gabriel’s {pose} art will appear here.</p>
      </div>
    );
  return /\.(webm|mp4)$/i.test(src) ? (
    <video key={src} className="gabriel" src={src} aria-label={label} autoPlay loop muted playsInline />
  ) : (
    <img className="gabriel" src={src} alt={label} />
  );
}
