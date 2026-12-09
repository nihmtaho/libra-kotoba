import type { View } from '../state/ui';
import type { IconName } from './icons';

export interface NavItem {
  view: View;
  label: string;
  shortLabel: string;
  icon: IconName;
}

export const navItems: NavItem[] = [
  { view: 'decks', label: 'Bộ thẻ', shortLabel: 'thẻ', icon: 'decks' },
  { view: 'notes', label: 'Ghi chú', shortLabel: 'ghi chú', icon: 'notes' },
  { view: 'flash', label: 'Flashcard', shortLabel: 'flash', icon: 'flash' },
  { view: 'type', label: 'Gõ từ', shortLabel: 'gõ', icon: 'type' },
  { view: 'cloze', label: 'Cloze', shortLabel: 'cloze', icon: 'cloze' },
  { view: 'dialogue', label: 'Hội thoại', shortLabel: 'thoại', icon: 'notes' },
  { view: 'stats', label: 'Thống kê', shortLabel: 'số liệu', icon: 'stats' },
];
