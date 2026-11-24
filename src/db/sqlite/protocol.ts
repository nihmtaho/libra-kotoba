import type { CreateDeckInput, DeleteDeckStrategy, Language, UpdateDeckInput } from '../types';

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
  | { type: 'deleteDeck'; deckId: number; strategy: DeleteDeckStrategy };

export type WorkerRequest = WorkerRequestPayload & { id: number };

export type WorkerResponse =
  | { id: number; ok: true; data: DeckRecord | DeckRecord[] | null }
  | { id: number; ok: false; error: string };
