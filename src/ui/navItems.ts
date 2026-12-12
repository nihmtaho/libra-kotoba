import type { View } from '../state/ui';
import type { IconName } from './icons';

export interface NavItem {
  view: View;
  label: string;
  shortLabel: string;
  icon: IconName;
  activeFor?: View[];
}

export const navItems: NavItem[] = [
  {
    view: 'today',
    label: 'Hôm nay',
    shortLabel: 'Hôm nay',
    icon: 'today',
    activeFor: ['flash', 'type', 'cloze', 'dialogue'],
  },
  {
    view: 'decks',
    label: 'Thư viện',
    shortLabel: 'Thư viện',
    icon: 'library',
    activeFor: ['notes'],
  },
  { view: 'stats', label: 'Thống kê', shortLabel: 'Thống kê', icon: 'stats' },
  { view: 'settings', label: 'Cài đặt', shortLabel: 'Cài đặt', icon: 'settings' },
];

export function isNavActive(item: NavItem, view: View): boolean {
  return item.view === view || item.activeFor?.includes(view) === true;
}
