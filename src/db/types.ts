export type Language = 'ja' | 'en';

export interface Deck {
  id: number;
  name: string;
  language: Language;
  glyph: string;
  description: string;
  parentId: number | null;
}

export interface DeckStats {
  deckId: number;
  newCount: number;
  dueCount: number;
  totalNotes: number;
}

export interface DeckWithStats extends Deck {
  stats: DeckStats;
}

export interface CreateDeckInput {
  name: string;
  language: Language;
  glyph: string;
  description: string;
  parentId?: number | null;
}

export type UpdateDeckInput = CreateDeckInput;

export type DeleteDeckStrategy = 'cascade' | 'promote';
