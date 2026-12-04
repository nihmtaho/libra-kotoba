import type { CreateDeckInput, CreateNoteInput, DeleteDeckStrategy, DeckWithStats, LibraryTotals, Note, NoteType, Result, UpdateDeckInput } from './types';

export interface Repository {
  listDecks(): Promise<DeckWithStats[]>;
  libraryTotals(): Promise<LibraryTotals>;
  createDeck(input: CreateDeckInput): Promise<Result<DeckWithStats>>;
  updateDeck(id: number, input: UpdateDeckInput): Promise<Result<DeckWithStats>>;
  deleteDeck(id: number, strategy: DeleteDeckStrategy): Promise<Result<void>>;
  listNoteTypes(): Promise<NoteType[]>;
  listNotes(deckId: number): Promise<Note[]>;
  createNote(input: CreateNoteInput): Promise<Result<Note>>;
}
