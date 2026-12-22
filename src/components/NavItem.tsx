import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

export default function NavItem({ to, label, Icon }: { to: string; label: string; Icon: LucideIcon }) {
  return (
    <NavLink to={to} end={to === '/'} className="nav-item">
      <Icon size={20} aria-hidden />
      <span>{label}</span>
    </NavLink>
  );
}
