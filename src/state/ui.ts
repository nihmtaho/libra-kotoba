import { atom } from 'jotai';

export const views = ['decks', 'notes', 'flash', 'type', 'cloze', 'dialogue', 'stats'] as const;
export type View = (typeof views)[number];

export const viewAtom = atom<View>('decks');
export const currentDeckIdAtom = atom<number | null>(null);
