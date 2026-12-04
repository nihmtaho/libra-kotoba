import type { AppError, CreateDeckInput, CreateNoteInput, DeleteDeckStrategy, Language, LibraryTotals, MediaRecord, Note, NoteType, PutMediaInput, UpdateDeckInput, UpdateNoteInput } from '../types';

export interface DeckRecord {
  id: number;
  name: string;
  language: Language;
  glyph: string | null;
  description: string | null;
  parentId: number | null;
  newCount: number;
  dueCount: number;
  totalNotes: number;
}

export type WorkerRequestPayload =
  | { type: 'listDecks' }
  | { type: 'createDeck'; input: CreateDeckInput }
  | { type: 'updateDeck'; deckId: number; input: UpdateDeckInput }
  | { type: 'deleteDeck'; deckId: number; strategy: DeleteDeckStrategy }
  | { type: 'listNoteTypes' }
  | { type: 'listNotes'; deckId: number }
  | { type: 'createNote'; input: CreateNoteInput }
  | { type: 'updateNote'; noteId: number; input: UpdateNoteInput }
  | { type: 'deleteNote'; noteId: number }
  | { type: 'putMedia'; input: PutMediaInput }
  | { type: 'getMedia'; mediaId: number }
  | { type: 'libraryTotals' };

export type WorkerRequest = WorkerRequestPayload & { id: number };

export type WorkerResponse =
  | { id: number; ok: true; data: DeckRecord | DeckRecord[] | LibraryTotals | NoteType[] | Note | Note[] | MediaRecord | null }
  | { id: number; ok: false; error: AppError };
