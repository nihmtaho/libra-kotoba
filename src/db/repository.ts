import type { CreateDeckInput, DeleteDeckStrategy, DeckWithStats, Note, NoteType, UpdateDeckInput } from './types';

export interface Repository {
  listDecks(): Promise<DeckWithStats[]>;
  createDeck(input: CreateDeckInput): Promise<DeckWithStats>;
  updateDeck(id: number, input: UpdateDeckInput): Promise<DeckWithStats>;
  deleteDeck(id: number, strategy: DeleteDeckStrategy): Promise<void>;
  listNoteTypes(): Promise<NoteType[]>;
  listNotes(deckId: number): Promise<Note[]>;
}
