import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Gabriel from '../components/Gabriel';
import { Card, SectionHeading } from '../components/ui';
import { sections } from '../config/navigation';

const notes: Record<string, string> = {
  '/quests': 'Where your tasks will live.',
  '/library': 'Your books and reading.',
  '/archives': 'Characters, campaigns and lore.',
};

function greeting() {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Sanctuary() {
  return (
    <>
      <SectionHeading title={`${greeting()}, adventurer`} subtitle="What shall we do today?" />
      <div className="sanctuary">
        <div className="hero"><Gabriel /></div>
        <div className="stack">
          {sections.filter((s) => notes[s.path]).map(({ path, title, Icon }) => (
            <Link key={path} to={path} className="card card--link">
              <Icon size={26} aria-hidden />
              <span><strong>{title}</strong><small>{notes[path]}</small></span>
              <ChevronRight size={18} aria-hidden />
            </Link>
          ))}
          <Card className="quote"><p>“Small steps make big adventures.”</p></Card>
        </div>
      </div>
    </>
  );
}
