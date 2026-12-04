import type { CreateDeckInput, CreateNoteInput, DeleteDeckStrategy, DeckWithStats, LibraryTotals, MediaRecord, Note, NoteType, PutMediaInput, Result, UpdateDeckInput, UpdateNoteInput } from './types';

export interface Repository {
  listDecks(): Promise<DeckWithStats[]>;
  libraryTotals(): Promise<LibraryTotals>;
  createDeck(input: CreateDeckInput): Promise<Result<DeckWithStats>>;
  updateDeck(id: number, input: UpdateDeckInput): Promise<Result<DeckWithStats>>;
  deleteDeck(id: number, strategy: DeleteDeckStrategy): Promise<Result<void>>;
  listNoteTypes(): Promise<NoteType[]>;
  listNotes(deckId: number): Promise<Note[]>;
  createNote(input: CreateNoteInput): Promise<Result<Note>>;
  updateNote(id: number, input: UpdateNoteInput): Promise<Result<Note>>;
  deleteNote(id: number): Promise<Result<void>>;
  putMedia(input: PutMediaInput): Promise<MediaRecord>;
  getMedia(id: number): Promise<MediaRecord | null>;
}
