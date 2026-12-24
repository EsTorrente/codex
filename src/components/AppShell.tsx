import { useEffect, useState, type CSSProperties } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Lock, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useAutoDelete } from '../data/useAutoDelete';
import Ambience from './Ambience';
import Backdrop from './Backdrop';
import Gabriel from './Gabriel';
import LanguageSwitch, { useLang } from './LanguageSwitch';
import StorageWarning from './StorageWarning';
import NavItem from './NavItem';
import { lock } from './lock/session';
import { sections } from '../config/navigation';
import { assets, cssImage } from '../config/assets';

const b = assets.backgrounds;
const images = {
  '--img-blank': cssImage(b.blank),
  '--img-sidebar': cssImage(b.sidebar),
  '--img-dnd': cssImage(b.dnd),
} as CSSProperties;

const Brand = () => (
  <Link to="/" className="brand" aria-label="Codex home"><img src={assets.icon!} alt="" /><span>Codex</span></Link>
);

const LockButton = () => (
  <button type="button" className="lock-button" onClick={() => lock(true)}><Lock size={16} aria-hidden />Lock Codex</button>
);

export default function AppShell() {
  const { pathname, search } = useLocation();
  const onMap = pathname === '/archives' && search.includes('tab=map');
  const [shownOnMap, setShownOnMap] = useState(false);
  useEffect(() => { if (!onMap) setShownOnMap(false); }, [onMap]);
  const section = sections.find((s) => s.path === pathname || (s.path !== '/' && pathname.startsWith(`${s.path}/`))) ?? sections[0];

  useAutoDelete();
  const lang = useLang(); // a new key redraws the page, so dates follow the language
  // Your last choice is remembered on every page, the library included.
  const [tucked, setTucked] = useState(() => { try { return localStorage.getItem('codex:menu') === 'hidden'; } catch { return false; } });
  const open = onMap ? shownOnMap : !tucked;
  const toggle = () => {
    if (onMap) return setShownOnMap(!shownOnMap);
    setTucked(!tucked);
    try { localStorage.setItem('codex:menu', tucked ? 'shown' : 'hidden'); } catch { /* not remembered */ }
  };

  useEffect(() => {
    document.title = `${section.title} · Codex`;
    window.scrollTo(0, 0);
  }, [section]);

  return (
    <div className="shell" data-section={section.short.toLowerCase()} data-nav={open ? 'open' : 'hidden'} style={images}>
      {pathname === '/' && <><Backdrop /><Gabriel /><LanguageSwitch /></>}
      <StorageWarning />
      <Ambience />
      <button type="button" className="nav-toggle" aria-expanded={open} aria-label={open ? 'Hide menu' : 'Show menu'} onClick={toggle}>{open ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}</button>
      <aside className="sidebar">
        <Brand />
        <nav aria-label="Main">
          {sections.map((s) => <NavItem key={s.path} to={s.path} label={s.title} Icon={s.Icon} />)}
        </nav>
        <LockButton />
      </aside>
      <header className="topbar">
        <Brand />
        <LanguageSwitch />
      </header>
      <main key={lang} className="main"><Outlet /></main>
      <nav className="bottom-nav" aria-label="Main">
        {sections.map((s) => <NavItem key={s.path} to={s.path} label={s.short} Icon={s.Icon} />)}
      </nav>
    </div>
  );
}
