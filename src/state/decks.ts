import { atom } from 'jotai';
import { repository } from '../db';
import type { CreateDeckInput, DeleteDeckStrategy, DeckWithStats, UpdateDeckInput } from '../db/types';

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
      // Parent stats already include descendants; sum roots only to avoid double counting.
      newCount: totals.newCount + (deck.parentId === null ? deck.stats.newCount : 0),
      dueCount: totals.dueCount + (deck.parentId === null ? deck.stats.dueCount : 0),
      totalNotes: totals.totalNotes + (deck.parentId === null ? deck.stats.totalNotes : 0),
    }),
    emptyTotals,
  );
}

export const totalsAtom = atom<Totals>(emptyTotals);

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

export const updateDeckAtom = atom(
  null,
  async (_get, set, id: number, input: UpdateDeckInput) => {
    const deck = await repository.updateDeck(id, input);
    set(dbVersionAtom, (version) => version + 1);
    return deck;
  },
);

export const deleteDeckAtom = atom(
  null,
  async (_get, set, id: number, strategy: DeleteDeckStrategy) => {
    await repository.deleteDeck(id, strategy);
    set(dbVersionAtom, (version) => version + 1);
  },
);
