import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';

export const views = [
  'today',
  'decks',
  'notes',
  'flash',
  'type',
  'cloze',
  'dialogue',
  'stats',
  'settings',
] as const;
export type View = (typeof views)[number];

export const viewAtom = atom<View>('today');
export const currentDeckIdAtom = atom<number | null>(null);

export type ThemeMode = 'dark' | 'light';

export const themeModeAtom = atomWithStorage<ThemeMode>(
  'kotoba.theme',
  'dark',
  undefined,
  { getOnInit: true },
);
