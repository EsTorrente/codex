import { BookOpen, CircleCheck, House, ScrollText, CalendarDays } from 'lucide-react';

export const sections = [
  { path: '/', title: 'The Sanctuary', short: 'Home', Icon: House },
  { path: '/quests', title: 'The Quest Board', short: 'Quests', Icon: CircleCheck },
  { path: '/library', title: 'The Grand Library', short: 'Library', Icon: BookOpen },
  { path: '/archives', title: 'The Archives', short: 'Archives', Icon: ScrollText },
  { path: '/calendar', title: 'Calendar', short: 'Calendar', Icon: CalendarDays },
];
