import { atom } from 'jotai';
import { unwrap } from 'jotai/utils';
import { repository, resetRepository } from '../db';
import type { CreateDeckInput, DeleteDeckStrategy, LibraryTotals, UpdateDeckInput } from '../db/types';

export const emptyTotals: LibraryTotals = {
  deckCount: 0,
  newCount: 0,
  dueCount: 0,
  totalNotes: 0,
};

export const dbVersionAtom = atom(0);

export type PersistenceState = 'unknown' | 'granted' | 'denied';

export const persistenceAtom = atom<PersistenceState>('unknown');

export const requestPersistAtom = atom(null, async (_get, set) => {
  try {
    if (!navigator.storage?.persist) {
      set(persistenceAtom, 'denied');
      return;
    }
    set(persistenceAtom, (await navigator.storage.persist()) ? 'granted' : 'denied');
  } catch {
    set(persistenceAtom, 'denied');
  }
});

export const retryDecksAtom = atom(null, (_get, set) => {
  resetRepository();
  set(dbVersionAtom, (version) => version + 1);
});

export const decksAtom = atom(async (get) => {
  get(dbVersionAtom);
  return repository.listDecks();
});

const libraryTotalsSource = atom(async (get) => {
  get(dbVersionAtom);
  try {
    return await repository.libraryTotals();
  } catch {
    // Chrome stats are decorative; the deck list surfaces the real storage error.
    return emptyTotals;
  }
});

export const totalsAtom = unwrap(libraryTotalsSource, () => emptyTotals);

export const createDeckAtom = atom(null, async (_get, set, input: CreateDeckInput) => {
  const result = await repository.createDeck(input);
  if (result.ok) set(dbVersionAtom, (version) => version + 1);
  return result;
});

export const updateDeckAtom = atom(
  null,
  async (_get, set, id: number, input: UpdateDeckInput) => {
    const result = await repository.updateDeck(id, input);
    if (result.ok) set(dbVersionAtom, (version) => version + 1);
    return result;
  },
);

export const deleteDeckAtom = atom(
  null,
  async (_get, set, id: number, strategy: DeleteDeckStrategy) => {
    const result = await repository.deleteDeck(id, strategy);
    if (result.ok) set(dbVersionAtom, (version) => version + 1);
    return result;
  },
);
