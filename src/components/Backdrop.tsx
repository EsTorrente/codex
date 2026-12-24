import { assets, isVideo } from '../config/assets';

export default function Backdrop() {
  const { sanctuary, sanctuaryPoster } = assets.backgrounds;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!sanctuary) return null;
  return isVideo(sanctuary) && !still
    ? <video className="backdrop" src={sanctuary} poster={sanctuaryPoster ?? undefined} autoPlay loop muted playsInline aria-hidden />
    : <img className="backdrop" src={(isVideo(sanctuary) ? sanctuaryPoster : sanctuary) ?? undefined} alt="" />;
}
