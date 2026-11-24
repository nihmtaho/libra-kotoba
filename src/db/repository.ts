import type { CreateDeckInput, DeckWithStats } from './types';

export interface Repository {
  listDecks(): Promise<DeckWithStats[]>;
  createDeck(input: CreateDeckInput): Promise<DeckWithStats>;
}
