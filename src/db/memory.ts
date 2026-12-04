import type { Repository } from './repository';
import { aggregateStats, DECK_HAS_NOTES_MESSAGE } from './types';
import type { DeckWithStats, Note, UpdateNoteInput } from './types';
import { mergeFields } from '../lib/notes';

let decks: DeckWithStats[] = [];
let notes: Note[] = [];
let nextId = 1;
let nextNoteId = 1;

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

  async libraryTotals() {
    return {
      deckCount: decks.length,
      newCount: 0,
      dueCount: 0,
      totalNotes: 0,
    };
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
      stats: aggregateStats({
        deckId: id,
        newCount: 0,
        dueCount: 0,
        totalNotes: 0,
      }),
    };

    decks = [...decks, deck];
    return { ok: true, value: clone(deck) };
  },

  async updateDeck(id, input) {
    const current = decks.find((deck) => deck.id === id);
    if (!current) {
      return { ok: false, error: { code: 'DB_UNAVAILABLE', message: 'Không tìm thấy bộ thẻ.' } };
    }
    if (input.language !== current.language && notes.some((note) => note.deckId === id)) {
      return {
        ok: false,
        error: { code: 'DECK_HAS_NOTES', message: DECK_HAS_NOTES_MESSAGE },
      };
    }

    const parentId = input.parentId ?? null;
    if (parentId !== null && subtreeOf(id).has(parentId)) {
      return {
        ok: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: 'Không thể chọn chính bộ thẻ hoặc bộ thẻ con làm bộ thẻ cha.',
        },
      };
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
    return { ok: true, value: clone(updated) };
  },

  async deleteDeck(id, strategy) {
    const current = decks.find((deck) => deck.id === id);
    if (!current) {
      return { ok: false, error: { code: 'DB_UNAVAILABLE', message: 'Không tìm thấy bộ thẻ.' } };
    }

    if (strategy === 'cascade') {
      const removed = subtreeOf(id);
      decks = decks.filter((deck) => !removed.has(deck.id));
      return { ok: true, value: undefined };
    }

    decks = decks
      .filter((deck) => deck.id !== id)
      .map((deck) => (
        deck.parentId === id ? { ...deck, parentId: current.parentId } : deck
      ));
    return { ok: true, value: undefined };
  },

  async listNoteTypes() {
    return [];
  },

  async listNotes(deckId) {
    return notes
      .filter((note) => note.deckId === deckId)
      .map((note) => ({ ...note, fields: { ...note.fields }, tags: [...note.tags] }));
  },

  async createNote(input) {
    const now = Date.now();
    const note: Note = {
      id: nextNoteId++,
      deckId: input.deckId,
      noteTypeId: input.noteTypeId,
      fields: { ...input.fields },
      tags: [...input.tags],
      status: 'new',
      createdAt: now,
      updatedAt: now,
    };

    notes = [...notes, note];
    return { ok: true, value: { ...note, fields: { ...note.fields }, tags: [...note.tags] } };
  },
  async updateNote(id, input: UpdateNoteInput) {
    const current = notes.find((note) => note.id === id);
    if (!current) {
      return { ok: false, error: { code: 'DB_UNAVAILABLE', message: 'Không tìm thấy ghi chú.' } };
    }
    const updated: Note = {
      ...current,
      fields: mergeFields(current.fields, input.fields),
      tags: [...input.tags],
      updatedAt: Date.now(),
    };
    notes = notes.map((note) => (note.id === id ? updated : note));
    return {
      ok: true,
      value: { ...updated, fields: { ...updated.fields }, tags: [...updated.tags] },
    };
  },
  async deleteNote(id) {
    if (!notes.some((note) => note.id === id)) {
      return { ok: false, error: { code: 'DB_UNAVAILABLE', message: 'Không tìm thấy ghi chú.' } };
    }
    notes = notes.filter((note) => note.id !== id);
    return { ok: true, value: undefined };
  },
};
