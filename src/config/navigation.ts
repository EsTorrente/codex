import { BookOpen, CircleCheck, House, ScrollText, Settings } from 'lucide-react';

export const sections = [
  { path: '/', title: 'The Sanctuary', short: 'Home', Icon: House },
  { path: '/quests', title: 'The Quest Board', short: 'Quests', Icon: CircleCheck },
  { path: '/library', title: 'The Grand Library', short: 'Library', Icon: BookOpen },
  { path: '/archives', title: 'The Archives', short: 'Archives', Icon: ScrollText },
  { path: '/grimoire', title: 'The Grimoire', short: 'Grimoire', Icon: Settings },
];
