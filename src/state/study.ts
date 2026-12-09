import { atom } from 'jotai';
import { Rating } from 'ts-fsrs';
import { repository } from '../db';
import type { ReviewMode, StudyCard } from '../db/types';
import type { Grade } from '../lib/srs';
import { dbVersionAtom } from './decks';
import { currentDeckIdAtom } from './ui';

export type StudyDirection = 'forward' | 'reverse';
export type StudyPhase = 'ask' | 'show';
export type SessionOwner = 'flash' | 'type' | 'cloze' | 'dialogue';
export type TypeMode = 'cells' | 'free';
export type ClozeMode = 'type' | 'choice';

export const sessionSeedAtom = atom(0);
export const sessionOwnerAtom = atom<SessionOwner | null>(null);
export const typeModeAtom = atom<TypeMode>('cells');
export const clozeModeAtom = atom<ClozeMode>('type');

// Deliberately no dbVersionAtom dependency: bumping it after each grade would
// refetch and reorder the queue mid-session.
export const sessionAtom = atom(async (get): Promise<StudyCard[]> => {
  get(sessionSeedAtom);
  const deckId = get(currentDeckIdAtom);
  if (deckId === null) return [];
  return repository.listStudyCards(deckId, Date.now());
});

export const clozeSessionAtom = atom(async (get): Promise<StudyCard[]> => {
  get(sessionSeedAtom);
  const deckId = get(currentDeckIdAtom);
  if (deckId === null) return [];
  return repository.listStudyCards(deckId, Date.now(), '-cloze');
});

export const dialogueSessionAtom = atom(async (get): Promise<StudyCard[]> => {
  get(sessionSeedAtom);
  const deckId = get(currentDeckIdAtom);
  if (deckId === null) return [];
  return repository.listStudyCards(deckId, Date.now(), '-dialogue');
});

export const sessionIndexAtom = atom(0);
export const sessionPhaseAtom = atom<StudyPhase>('ask');
export const sessionDirectionAtom = atom<StudyDirection>('forward');
export const sessionResultsAtom = atom({ correct: 0, again: 0, hard: 0 });
export const sessionReviewNowAtom = atom(0);

export const startSessionAtom = atom(null, (_get, set, owner: SessionOwner) => {
  set(sessionOwnerAtom, owner);
  set(sessionSeedAtom, (seed) => seed + 1);
  set(sessionIndexAtom, 0);
  set(sessionPhaseAtom, 'ask');
  set(sessionDirectionAtom, 'forward');
  set(sessionResultsAtom, { correct: 0, again: 0, hard: 0 });
  set(sessionReviewNowAtom, 0);
});

export const toggleDirectionAtom = atom(null, (_get, set) => {
  set(sessionDirectionAtom, (direction) => (
    direction === 'forward' ? 'reverse' : 'forward'
  ));
  set(sessionPhaseAtom, 'ask');
});

export type GradeMode = Extract<ReviewMode, 'flash' | 'type_cells' | 'type_free' | 'cloze' | 'dialogue'>;

export interface GradeInput {
  cardId: number;
  rating: Grade;
  elapsedMs: number;
  mode?: GradeMode;
}

export const gradeCardAtom = atom(null, async (_get, set, input: GradeInput) => {
  const result = await repository.reviewCard({
    cardId: input.cardId,
    rating: input.rating,
    mode: input.mode ?? 'flash',
    now: Date.now(),
    elapsedMs: input.elapsedMs,
  });
  if (result.ok) {
    set(dbVersionAtom, (version) => version + 1);
    set(sessionIndexAtom, (index) => index + 1);
    set(sessionPhaseAtom, 'ask');
    set(sessionResultsAtom, (results) => ({
      correct: results.correct + (input.rating === Rating.Again ? 0 : 1),
      again: results.again + (input.rating === Rating.Again ? 1 : 0),
      hard: results.hard + (input.rating === Rating.Hard ? 1 : 0),
    }));
  }
  return result;
});
