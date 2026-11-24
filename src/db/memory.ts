import type { Repository } from './repository';
import type { DeckWithStats } from './types';

let decks: DeckWithStats[] = [];
let nextId = 1;

function clone(deck: DeckWithStats): DeckWithStats {
  return { ...deck, stats: { ...deck.stats } };
}

export const memoryRepository: Repository = {
  async listDecks() {
    return decks.map(clone);
  },

  async createDeck(input) {
    const id = nextId++;
    const deck: DeckWithStats = {
      id,
      name: input.name,
      language: input.language,
      glyph: input.glyph,
      description: input.description,
      parentId: null,
      stats: {
        deckId: id,
        newCount: 0,
        dueCount: 0,
        totalNotes: 0,
      },
    };

    decks = [...decks, deck];
    return clone(deck);
  },
};
