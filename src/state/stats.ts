import { atom } from 'jotai';
import { repository } from '../db';
import type { RetentionDays } from '../db/types';
import { dbVersionAtom } from './decks';

export const retentionDeckAtom = atom<number | null>(null);
export const retentionDaysAtom = atom<RetentionDays>(90);

export const statsAtom = atom(async (get) => {
  get(dbVersionAtom);
  return repository.getStats({
    deckId: get(retentionDeckAtom),
    retentionDays: get(retentionDaysAtom),
    now: Date.now(),
  });
});
