import { atom } from 'jotai';
import { repository } from '../db';
import type { Result } from '../db/types';
import { SAMPLE_DECK } from '../lib/sample-deck';
import { dbVersionAtom } from './decks';
import { currentDeckIdAtom } from './ui';

let importing: Promise<Result<number>> | null = null;

export const addSampleDeckAtom = atom(
  null,
  async (_get, set): Promise<Result<number>> => {
    if (!importing) {
      importing = repository.importDeck(SAMPLE_DECK)
        .then((result) => {
          if (result.ok) {
            set(dbVersionAtom, (version) => version + 1);
            set(currentDeckIdAtom, result.value);
          }
          return result;
        })
        .finally(() => {
          importing = null;
        });
    }
    return importing;
  },
);
