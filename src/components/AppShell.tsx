import { useEffect, type CSSProperties } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Feather, Settings } from 'lucide-react';
import NavItem from './NavItem';
import { sections } from '../config/navigation';
import { assets, cssImage } from '../config/assets';

const b = assets.backgrounds;
const images = {
  '--img-desktop': cssImage(b.sanctuaryDesktop),
  '--img-mobile': cssImage(b.sanctuaryMobile),
  '--img-sidebar': cssImage(b.sidebar),
  '--img-library': cssImage(b.libraryTile),
  '--img-dnd': cssImage(b.dnd),
  '--img-plants': cssImage(assets.decorations.bookPanelPlants),
} as CSSProperties;

const Brand = () => (
  <Link to="/" className="brand"><Feather size={26} aria-hidden />Gabriel’s Grimoire</Link>
);

export default function AppShell() {
  const { pathname } = useLocation();
  const section = sections.find((s) => s.path === pathname) ?? sections[0];

  useEffect(() => {
    document.title = `${section.title} · Gabriel’s Grimoire`;
    window.scrollTo(0, 0);
  }, [section]);

  return (
    <div className="shell" data-section={section.short.toLowerCase()} style={images}>
      <aside className="sidebar">
        <Brand />
        <nav aria-label="Main">
          {sections.map((s) => <NavItem key={s.path} to={s.path} label={s.title} Icon={s.Icon} />)}
        </nav>
      </aside>
      <header className="topbar">
        <Brand />
        <Link to="/grimoire" className="btn btn--ghost" aria-label="Open the Grimoire"><Settings size={20} /></Link>
      </header>
      <main className="main"><Outlet /></main>
      <nav className="bottom-nav" aria-label="Main">
        {sections.map((s) => <NavItem key={s.path} to={s.path} label={s.short} Icon={s.Icon} />)}
      </nav>
    </div>
  );
}
