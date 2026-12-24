import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { assets, cssImage } from '../../config/assets';
import { expired, isOpen, lock, subscribe, unlock } from './session';

const IDLE = 15 * 60_000; // minutes of no activity before locking

export default function LockGate({ children }: { children: ReactNode }) {
  const open = useSyncExternalStore(subscribe, isOpen);
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // a page brought back whole by the Back button still holds its pass, so drop it
    const restored = (e: PageTransitionEvent) => { if (e.persisted) lock(); };
    window.addEventListener('pageshow', restored);
    return () => window.removeEventListener('pageshow', restored);
  }, []);

  useEffect(() => {
    if (!open) { document.title = 'Locked · Codex'; return; }
    let last = Date.now();
    // compares clock times, so it still works after the computer has slept
    const check = () => { if (Date.now() - last > IDLE || expired()) lock(); };
    const active = () => { check(); last = Date.now(); };
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];
    events.forEach((name) => window.addEventListener(name, active, { passive: true }));
    document.addEventListener('visibilitychange', check);
    const timer = window.setInterval(check, 15_000);
    return () => {
      events.forEach((name) => window.removeEventListener(name, active));
      document.removeEventListener('visibilitychange', check);
      window.clearInterval(timer);
    };
  }, [open]);

  if (open) return <>{children}</>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { await unlock(password); setPassword(''); setShow(false); }
    catch (problem) { setError((problem as Error).message); }
    setBusy(false);
  };

  return (
    <main className="lockscreen" style={{ backgroundImage: cssImage(assets.backgrounds.sanctuaryPoster) }}>
      <form className="lockscreen__card" onSubmit={submit}>
        <img src={assets.icon!} alt="" />
        <h1>Gabriel’s Codex</h1>
        <p>The pages are closed.</p>
        <div className="lockscreen__field">
          <input className="input" type={show ? 'text' : 'password'} aria-label="Password" placeholder="Password" autoComplete="current-password" autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
        <p className="lockscreen__error" role="alert">{error}</p>
        <button className="btn btn--primary" disabled={busy || !password}>{busy ? 'Opening…' : 'Open the Codex'}</button>
      </form>
    </main>
  );
}
