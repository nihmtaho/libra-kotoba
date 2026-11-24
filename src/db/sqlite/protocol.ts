import type { CreateDeckInput, Language } from '../types';

export interface DeckRecord {
  id: number;
  name: string;
  language: Language;
  glyph: string | null;
  description: string | null;
  parentId: number | null;
}

export type WorkerRequestPayload =
  | { type: 'listDecks' }
  | { type: 'createDeck'; input: CreateDeckInput };

export type WorkerRequest = WorkerRequestPayload & { id: number };

export type WorkerResponse =
  | { id: number; ok: true; data: DeckRecord | DeckRecord[] }
  | { id: number; ok: false; error: string };
