import type { Repository } from './repository';
import { aggregateStats, DECK_HAS_NOTES_MESSAGE } from './types';
import type { CardRecord, DeckWithStats, MediaRecord, Note, NoteTemplate, ReviewCardInput, StudyCard, UpdateNoteInput } from './types';
import { collectMediaIds, mergeFields, removedMediaIds } from '../lib/notes';
import { DEFAULT_DECK_CONFIG, scheduleCard, startOfDay } from '../lib/srs';
let decks: DeckWithStats[] = [];
let notes: Note[] = [];
let cards: CardRecord[] = [];
let reviewLogs: { cardId: number; deckId: number; reviewedAt: number }[] = [];
let media = new Map<number, MediaRecord>();
let nextId = 1;
let nextNoteId = 1;
let nextCardId = 1;
let nextMediaId = 1;
const MEMORY_TEMPLATE: NoteTemplate = {
  key: 'memory',
  name: 'Thẻ',
  requires: [],
  front: '',
  back: '',
};
function clone(deck: DeckWithStats): DeckWithStats {
  return { ...deck, config: { ...deck.config }, stats: { ...deck.stats } };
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
      config: { ...input.config },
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
      config: { ...input.config },
    };
    decks = decks.map((deck) => (deck.id === id ? updated : deck));
    return { ok: true, value: clone(updated) };
  },
  async deleteDeck(id, strategy) {
    const current = decks.find((deck) => deck.id === id);
    if (!current) {
      return { ok: false, error: { code: 'DB_UNAVAILABLE', message: 'Không tìm thấy bộ thẻ.' } };
    }
    const removed = strategy === 'cascade' ? subtreeOf(id) : new Set([id]);
    const removedNoteIds = new Set(
      notes.filter((note) => removed.has(note.deckId)).map((note) => note.id),
    );
    for (const note of notes) {
      if (!removed.has(note.deckId)) continue;
      for (const mediaId of collectMediaIds(note.fields)) media.delete(mediaId);
    }
    notes = notes.filter((note) => !removed.has(note.deckId));
    cards = cards.filter((card) => !removedNoteIds.has(card.noteId));
    reviewLogs = reviewLogs.filter((log) => !removed.has(log.deckId));
    if (strategy === 'cascade') {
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
    cards = [...cards, {
      id: nextCardId++,
      noteId: note.id,
      templateIdx: 0,
      due: now,
      stability: 0,
      difficulty: 0,
      elapsedDays: 0,
      scheduledDays: 0,
      reps: 0,
      lapses: 0,
      state: 0,
      lastReview: null,
    }];
    return { ok: true, value: { ...note, fields: { ...note.fields }, tags: [...note.tags] } };
  },
  async updateNote(id, input: UpdateNoteInput) {
    const current = notes.find((note) => note.id === id);
    if (!current) {
      return { ok: false, error: { code: 'DB_UNAVAILABLE', message: 'Không tìm thấy ghi chú.' } };
    }
    const fields = mergeFields(current.fields, input.fields);
    for (const mediaId of removedMediaIds(current.fields, fields)) media.delete(mediaId);
    const updated: Note = {
      ...current,
      fields,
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
    const current = notes.find((note) => note.id === id);
    if (!current) {
      return { ok: false, error: { code: 'DB_UNAVAILABLE', message: 'Không tìm thấy ghi chú.' } };
    }
    for (const mediaId of collectMediaIds(current.fields)) media.delete(mediaId);
    const removedCardIds = new Set(
      cards.filter((card) => card.noteId === id).map((card) => card.id),
    );
    notes = notes.filter((note) => note.id !== id);
    cards = cards.filter((card) => card.noteId !== id);
    reviewLogs = reviewLogs.filter((log) => !removedCardIds.has(log.cardId));
    return { ok: true, value: undefined };
  },
  async listStudyCards(deckId, now, templateSuffix) {
    const deck = decks.find((item) => item.id === deckId);
    if (!deck) return [];
    const deckIds = subtreeOf(deckId);
    const eligible = cards.filter((card) => (
      notes.some((note) => note.id === card.noteId && deckIds.has(note.deckId))
      && (templateSuffix === undefined || MEMORY_TEMPLATE.key.endsWith(templateSuffix))
    ));
    const eligibleIds = new Set(eligible.map((card) => card.id));
    const dayStart = startOfDay(now);
    // Only reviews of eligible cards consume the daily limits.
    const reviewsToday = reviewLogs.filter((log) => (
      deckIds.has(log.deckId)
      && log.reviewedAt >= dayStart
      && eligibleIds.has(log.cardId)
    )).length;
    const newToday = eligible.filter((card) => (
      card.reps === 1 && card.lastReview !== null && card.lastReview >= dayStart
    )).length;
    const due = eligible
      .filter((card) => card.state !== 0 && card.due <= now)
      .sort((a, b) => a.due - b.due || a.id - b.id)
      .slice(0, Math.max(0, deck.config.reviewsPerDay - reviewsToday));
    const fresh = eligible
      .filter((card) => card.state === 0)
      .sort((a, b) => a.id - b.id)
      .slice(0, Math.max(0, deck.config.newPerDay - newToday));
    const result: StudyCard[] = [];
    for (const card of [...due, ...fresh]) {
      const note = notes.find((item) => item.id === card.noteId);
      result.push({
        card: { ...card },
        noteId: card.noteId,
        fields: note ? { ...note.fields } : {},
        template: { ...MEMORY_TEMPLATE },
        language: deck.language,
      });
    }
    return result;
  },
  async reviewCard(input: ReviewCardInput) {
    const card = cards.find((item) => item.id === input.cardId);
    const note = card ? notes.find((item) => item.id === card.noteId) : undefined;
    if (!card || !note) {
      return { ok: false, error: { code: 'DB_UNAVAILABLE', message: 'Không tìm thấy thẻ.' } };
    }
    try {
      const deck = decks.find((item) => item.id === note.deckId);
      const schedule = scheduleCard(
        card,
        input.now,
        input.rating,
        deck?.config.desiredRetention ?? DEFAULT_DECK_CONFIG.desiredRetention,
      );
      const updated: CardRecord = { ...card, ...schedule };
      cards = cards.map((item) => (item.id === updated.id ? updated : item));
      reviewLogs = [...reviewLogs, { cardId: card.id, deckId: note.deckId, reviewedAt: input.now }];
      return { ok: true, value: { ...updated } };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: error instanceof Error ? error.message : 'Không chấm được thẻ.',
        },
      };
    }
  },
  async putMedia(input) {
    const record: MediaRecord = {
      id: nextMediaId++,
      filename: input.filename,
      mime: input.mime,
      bytes: input.bytes.slice(0),
    };
    media.set(record.id, record);
    return { ...record, bytes: record.bytes.slice(0) };
  },
  async getMedia(id) {
    const record = media.get(id);
    return record ? { ...record, bytes: record.bytes.slice(0) } : null;
  },
};
