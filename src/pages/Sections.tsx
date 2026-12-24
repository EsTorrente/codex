import { useState } from 'react';
import { Settings } from 'lucide-react';
import { usePrefs } from '../components/quests/extras';
import { Button, Card, EmptyState, Modal, SectionHeading, Tag } from '../components/ui';

export function Grimoire() {
  const [open, setOpen] = useState(false);
  const [prefs, save] = usePrefs();
  const toggle = (key: 'sound' | 'motion', label: string) => {
    const on = prefs[key] !== false;
    return <Button variant={on ? 'primary' : 'ghost'} aria-pressed={on} onClick={() => void save({ [key]: !on })}>{label}: {on ? 'on' : 'off'}</Button>;
  };
  return (
    <>
      <SectionHeading title="The Grimoire" subtitle="The workings of your magical notebook." />
      <Card className="panel">
        <EmptyState Icon={Settings} title="Settings are still being written">
          <Tag>Version 0.1</Tag>
        </EmptyState>
        <div className="pills">{toggle('sound', 'Sounds')}{toggle('motion', 'Moving effects')}</div>
        <Button variant="ghost" onClick={() => setOpen(true)}>About Codex</Button>
      </Card>
      <Modal open={open} title="Codex" onClose={() => setOpen(false)}>
        <p>A cozy place for your tasks, books and adventures. Gabriel keeps you company, with no streaks and no pressure.</p>
      </Modal>
    </>
  );
}
