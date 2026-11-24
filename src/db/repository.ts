import type { CreateDeckInput, DeleteDeckStrategy, DeckWithStats, UpdateDeckInput } from './types';

export interface Repository {
  listDecks(): Promise<DeckWithStats[]>;
  createDeck(input: CreateDeckInput): Promise<DeckWithStats>;
  updateDeck(id: number, input: UpdateDeckInput): Promise<DeckWithStats>;
  deleteDeck(id: number, strategy: DeleteDeckStrategy): Promise<void>;
}
