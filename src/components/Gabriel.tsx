import { useEffect, useRef, useState, type MouseEvent, type PointerEvent as Press } from 'react';
import { Heart } from 'lucide-react';
import { usePrefs } from './quests/extras';
import { assets, gabrielRig as rig, type GabrielPose } from '../config/assets';

// Safari and iOS can't show transparent WebM, so they get the still art instead.
const noAlpha = /iPad|iPhone|iPod/.test(navigator.userAgent) || /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
// Sleeping is switched off until its animation is redrawn.
const lateNow = (): boolean => false;
const poses: GabrielPose[] = ['idle', 'pets'];

export default function Gabriel() {
  const [{ sound, motion, pets = 0 }, savePrefs] = usePrefs();
  const [fresh, setFresh] = useState(0); // counted here, not yet saved
  useEffect(() => {
    if (!fresh) return;
    const later = setTimeout(() => { void savePrefs({ pets: pets + fresh }); setFresh(0); }, 4000);
    return () => clearTimeout(later);
  }, [fresh]);
  const reduced = motion === false || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = reduced || noAlpha;
  const [late, setLate] = useState(lateNow);
  const [petting, setPetting] = useState(false);
  const pose: GabrielPose = petting ? 'pets' : late ? 'sleeping' : 'idle';
  const [shown, setShown] = useState(pose);
  const canvas = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const clips = useRef<Partial<Record<GabrielPose, HTMLVideoElement | null>>>({});
  const pupils = useRef<(HTMLImageElement | null)[]>([]);
  const timer = useRef(0);

  const squash = () => {
    if (!reduced) body.current?.animate([{ scale: '1 1' }, { scale: '1.05 .93', offset: 0.3 }, { scale: '.97 1.04', offset: 0.65 }, { scale: '1 1' }], { duration: 420, easing: 'ease-out' });
  };
  const purr = useRef<HTMLAudioElement>(undefined);
  const rest = () => {
    clearTimeout(timer.current); timer.current = 0; setPetting(false);
    purr.current?.pause(); purr.current = undefined;
  };
  // stroking: purr and pet art loop for exactly as long as the hand keeps moving
  const pet = () => {
    if (!petting) setFresh((n) => n + 1);
    clearTimeout(timer.current); timer.current = 0;
    if (clips.current.pets) clips.current.pets.loop = true;
    if (sound !== false && !purr.current) {
      purr.current = new Audio(assets.sounds.purr);
      purr.current.loop = true;
      void purr.current.play().catch(() => {});
    }
    setPetting(true);
  };
  // a finished task or a keyboard press: one short, self-ending reaction
  const react = (kind: keyof typeof assets.sounds) => {
    if (sound !== false) void new Audio(assets.sounds[kind]).play().catch(() => {});
    if (petting) return squash();
    if (clips.current.pets) clips.current.pets.loop = false;
    setPetting(true);
    timer.current = window.setTimeout(rest, still ? 2500 : 11_000);
  };
  // holding and stroking pets him; a plain click just gets a trill
  const stroke = useRef<{ x: number; y: number; far: number }>(undefined);
  const touch = {
    onPointerDown: (e: Press<HTMLButtonElement>) => {
      if (e.button) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      stroke.current = { x: e.clientX, y: e.clientY, far: 0 };
    },
    onPointerMove: (e: Press<HTMLButtonElement>) => {
      const s = stroke.current;
      if (!s) return;
      s.far += Math.hypot(e.clientX - s.x, e.clientY - s.y);
      s.x = e.clientX; s.y = e.clientY;
      if (s.far <= 40) return;
      pet();
      timer.current = window.setTimeout(rest, 400); // hand held still (long enough to ride over a change of direction)
    },
    onPointerUp: () => {
      if (stroke.current && stroke.current.far > 40) rest();
      else if (stroke.current) {
        if (sound !== false) void new Audio(assets.sounds.trill).play().catch(() => {});
        squash();
      }
      stroke.current = undefined;
    },
    onPointerCancel: () => { stroke.current = undefined; rest(); },
    // a keyboard can't stroke, so Enter or Space pets him
    onClick: (e: MouseEvent) => { if (!e.detail) react('purr'); },
  };
  const latest = useRef(react);
  latest.current = react;

  useEffect(() => {
    const clock = setInterval(() => setLate(lateNow()), 60_000);
    // any box ticked on this page is something finished: task, subtask or checklist item
    const done = (e: Event) => { if (e.target instanceof HTMLInputElement && e.target.type === 'checkbox' && e.target.checked) latest.current('trill'); };
    document.addEventListener('click', done, true);
    return () => { clearInterval(clock); clearTimeout(timer.current); purr.current?.pause(); document.removeEventListener('click', done, true); };
  }, []);

  useEffect(() => {
    if (pose === shown) return;
    squash();
    const swap = setTimeout(() => setShown(pose), reduced || shown === 'pets' ? 0 : 120); // change art at the flattest point
    return () => clearTimeout(swap);
  }, [pose, shown]);

  useEffect(() => {
    for (const p of poses) {
      const clip = clips.current[p];
      if (!clip) continue;
      if (p !== shown) clip.pause();
      else { clip.currentTime = 0; void clip.play().catch(() => {}); }
    }
  }, [shown, still]);

  useEffect(() => {
    if (reduced) return;
    let pointer: { x: number; y: number } | undefined, dart = [0, 0], wait = 0;
    const steps: number[] = [];
    const aim = () => {
      const box = canvas.current!.getBoundingClientRect(), k = box.width / 3840;
      rig.pupils.forEach((p, i) => {
        let x = 0, y = 0;
        if (pointer) {
          x = ((pointer.x - box.left) / k - p.x - p.size / 2) / rig.reach.x;
          y = ((pointer.y - box.top) / k - p.y - p.size / 2) / rig.reach.y;
          const long = Math.max(1, Math.hypot(x, y));
          x /= long; y /= long;
        }
        pupils.current[i]!.style.translate = `${(x * rig.travel.x + dart[0]) * k}px ${(y * rig.travel.y + dart[1]) * k}px`;
      });
    };
    const follow = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; aim(); };
    // a quick little triangle now and then
    const flick = () => {
      [[4, 0], [-1, -3], [0, 0]].forEach((d, i) => steps.push(window.setTimeout(() => { dart = d; aim(); }, i * 550)));
      wait = window.setTimeout(flick, 2500 + Math.random() * 4000);
    };
    wait = window.setTimeout(flick, 2000);
    window.addEventListener('pointermove', follow, { passive: true });
    window.addEventListener('pointerdown', follow, { passive: true });
    return () => { clearTimeout(wait); steps.forEach(clearTimeout); window.removeEventListener('pointermove', follow); window.removeEventListener('pointerdown', follow); };
  }, [reduced]);

  return (
    <>
      <div className="backdrop gabriel-layer" aria-hidden>
        <div className="gabriel-canvas" ref={canvas}>
          <div className="gabriel-body" ref={body} style={{ transformOrigin: `${rig.paws.x}% ${rig.paws.y}%` }}>
            <img src={assets.eyes.whites} alt="" />
            <div className="gabriel-pupils">
              {rig.pupils.map((p, i) => <img key={i} ref={(el) => { pupils.current[i] = el; }} src={i ? assets.eyes.right : assets.eyes.left} alt=""
                style={{ left: `${p.x / 38.4}%`, top: `${p.y / 21.6}%`, width: `${p.size / 38.4}%` }} />)}
            </div>
            {still ? <img src={assets.gabriel[shown].still!} alt="" /> : poses.map((p) => (
              <video key={p} ref={(el) => { clips.current[p] = el; }} className={p === shown ? '' : 'off'} src={assets.gabriel[p].clip!} muted playsInline preload="auto" loop={p === 'idle'}
                onEnded={(e) => {
                  if (p === 'pets') return rest();
                  e.currentTarget.currentTime = rig.sleepLoopFrom; // stay asleep
                  void e.currentTarget.play();
                }} />
            ))}
          </div>
        </div>
      </div>
      <div className="backdrop gabriel-layer gabriel-layer--hit">
        <div className="gabriel-canvas">
          {petting && !reduced && <div className="hearts" aria-hidden style={{
            left: `${rig.pupils.reduce((n, p) => n + p.x + p.size / 2, 0) / rig.pupils.length / 38.4}%`,
            top: `${rig.pupils.reduce((n, p) => n + p.y, 0) / rig.pupils.length / 21.6}%`,
          }}>
            {[-6, 3, -2, 7, -8, 1, 5].map((x, i) => <Heart key={i} style={{ left: `${x}vmin`, animationDelay: `${i * 0.28}s` }} />)}
          </div>}
          <button type="button" className="gabriel-hit" aria-label="Pet Gabriel" {...touch} /></div>
      </div>
      <p className="petcount" aria-live="polite">♥ {pets + fresh} {pets + fresh === 1 ? 'happy trill' : 'happy trills'}</p>
    </>
  );
}
