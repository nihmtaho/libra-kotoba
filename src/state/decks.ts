import { atom } from 'jotai';
import { repository } from '../db';
import type { CreateDeckInput, DeckWithStats } from '../db/types';

export interface Totals {
  deckCount: number;
  newCount: number;
  dueCount: number;
  totalNotes: number;
}

export const emptyTotals: Totals = {
  deckCount: 0,
  newCount: 0,
  dueCount: 0,
  totalNotes: 0,
};

export function totalsOf(decks: DeckWithStats[]): Totals {
  return decks.reduce<Totals>(
    (totals, deck) => ({
      deckCount: totals.deckCount + 1,
      newCount: totals.newCount + deck.stats.newCount,
      dueCount: totals.dueCount + deck.stats.dueCount,
      totalNotes: totals.totalNotes + deck.stats.totalNotes,
    }),
    emptyTotals,
  );
}

export const dbVersionAtom = atom(0);

export const decksAtom = atom(async (get) => {
  get(dbVersionAtom);
  return repository.listDecks();
});

export const createDeckAtom = atom(null, async (_get, set, input: CreateDeckInput) => {
  const deck = await repository.createDeck(input);
  set(dbVersionAtom, (version) => version + 1);
  return deck;
});
