import { useState } from 'react';
import { BookOpen, CircleCheck, ScrollText, Settings } from 'lucide-react';
import { Button, Card, EmptyState, Modal, SectionHeading, Tag } from '../components/ui';

export const Quests = () => (
  <>
    <SectionHeading title="The Quest Board" subtitle="Turn your plans into adventures." />
    <div className="columns">
      {['Not started', 'In progress', 'Finished'].map((name) => (
        <Card key={name}>
          <h2>{name}</h2>
          <EmptyState Icon={CircleCheck} title="No quests yet">Task creation isn’t built yet.</EmptyState>
        </Card>
      ))}
    </div>
  </>
);

export const Library = () => (
  <>
    <SectionHeading title="The Grand Library" subtitle="A home for every story." />
    <Card className="panel panel--library">
      <EmptyState Icon={BookOpen} title="The shelves are empty">Adding books isn’t built yet.</EmptyState>
    </Card>
  </>
);

export const Archives = () => (
  <>
    <SectionHeading title="The Archives" subtitle="Heroes, campaigns and the worlds they wander." />
    <Card className="panel panel--dnd">
      <EmptyState Icon={ScrollText} title="Nothing recorded yet">Characters and lore aren’t built yet.</EmptyState>
    </Card>
  </>
);

export function Grimoire() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SectionHeading title="The Grimoire" subtitle="The workings of your magical notebook." />
      <Card className="panel">
        <EmptyState Icon={Settings} title="Settings are still being written">
          <Tag>Version 0.1</Tag>
        </EmptyState>
        <Button onClick={() => setOpen(true)}>About this grimoire</Button>
      </Card>
      <Modal open={open} title="Gabriel’s Grimoire" onClose={() => setOpen(false)}>
        <p>A cozy place for your tasks, books and adventures. Gabriel keeps you company, with no streaks and no pressure.</p>
      </Modal>
    </>
  );
}
