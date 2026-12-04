import { atom } from 'jotai';
import { repository } from '../db';
import type { CreateNoteInput, Note, NoteStatus, UpdateNoteInput } from '../db/types';
import { dbVersionAtom } from './decks';
import { currentDeckIdAtom } from './ui';

export const notesAtom = atom(async (get) => {
  get(dbVersionAtom);
  const deckId = get(currentDeckIdAtom);
  if (deckId === null) return [] as Note[];
  return repository.listNotes(deckId);
});

export const noteTypesAtom = atom(async (get) => {
  get(dbVersionAtom);
  return repository.listNoteTypes();
});

export const searchQueryAtom = atom('');
export const tagFilterAtom = atom<string | null>(null);
export const statusFilterAtom = atom<NoteStatus | 'all'>('all');

export const createNoteAtom = atom(
  null,
  async (_get, set, input: CreateNoteInput) => {
    const result = await repository.createNote(input);
    if (result.ok) set(dbVersionAtom, (version) => version + 1);
    return result;
  },
);
export const updateNoteAtom = atom(
  null,
  async (_get, set, id: number, input: UpdateNoteInput) => {
    const result = await repository.updateNote(id, input);
    if (result.ok) set(dbVersionAtom, (version) => version + 1);
    return result;
  },
);
export const deleteNoteAtom = atom(
  null,
  async (_get, set, id: number) => {
    const result = await repository.deleteNote(id);
    if (result.ok) set(dbVersionAtom, (version) => version + 1);
    return result;
  },
);
