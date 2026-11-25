import type { Repository } from './repository';
import type { DeckWithStats } from './types';

let decks: DeckWithStats[] = [];
let nextId = 1;

function clone(deck: DeckWithStats): DeckWithStats {
  return { ...deck, stats: { ...deck.stats } };
}

function subtreeOf(id: number): Set<number> {
  const ids = new Set([id]);
  let changed = true;

  while (changed) {
    changed = false;
    for (const deck of decks) {
      if (deck.parentId !== null && ids.has(deck.parentId) && !ids.has(deck.id)) {
        ids.add(deck.id);
        changed = true;
      }
    }
  }

  return ids;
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
      parentId: input.parentId ?? null,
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

  async updateDeck(id, input) {
    const current = decks.find((deck) => deck.id === id);
    if (!current) throw new Error('Không tìm thấy bộ thẻ.');

    const parentId = input.parentId ?? null;
    if (parentId !== null && subtreeOf(id).has(parentId)) {
      throw new Error('Không thể chọn chính bộ thẻ hoặc bộ thẻ con làm bộ thẻ cha.');
    }

    const updated: DeckWithStats = {
      ...current,
      name: input.name,
      language: input.language,
      glyph: input.glyph,
      description: input.description,
      parentId,
    };

    decks = decks.map((deck) => (deck.id === id ? updated : deck));
    return clone(updated);
  },

  async deleteDeck(id, strategy) {
    const current = decks.find((deck) => deck.id === id);
    if (!current) throw new Error('Không tìm thấy bộ thẻ.');

    if (strategy === 'cascade') {
      const removed = subtreeOf(id);
      decks = decks.filter((deck) => !removed.has(deck.id));
      return;
    }

    decks = decks
      .filter((deck) => deck.id !== id)
      .map((deck) => (
        deck.parentId === id ? { ...deck, parentId: current.parentId } : deck
      ));
  },

  async listNoteTypes() {
    return [];
  },

  async listNotes() {
    return [];
  },
};
