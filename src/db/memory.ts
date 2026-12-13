import type { Repository } from './repository';
import { aggregateStats, DECK_HAS_NOTES_MESSAGE } from './types';
import type { BackupData, CardRecord, DeckWithStats, MediaRecord, Note, NoteFields, NoteTemplate, ReviewCardInput, StudyCard, UpdateNoteInput } from './types';
import { BACKUP_FORMAT, BACKUP_VERSION, CURRENT_SCHEMA_VERSION, base64ToBytes, bytesToBase64, validateBackup } from '../lib/backup';
import { collectMediaIds, mergeFields, noteStatus, removedMediaIds } from '../lib/notes';
import { DEFAULT_DECK_CONFIG, normalizeLearningSteps, parseDeckConfig, scheduleCard, startOfDay } from '../lib/srs';
import { addDays, currentStreak, dayKey } from '../lib/stats';
let decks: DeckWithStats[] = [];
let notes: Note[] = [];
let cards: CardRecord[] = [];
let reviewLogs: { cardId: number; deckId: number; reviewedAt: number; rating: number }[] = [];
let media = new Map<number, MediaRecord>();
let nextId = 1;
let nextNoteId = 1;
let nextCardId = 1;
let nextMediaId = 1;
const meta = new Map<string, string>();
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
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function parseStoredFields(value: string): NoteFields {
  let raw: unknown;
  try {
    raw = JSON.parse(value);
  } catch {
    return {};
  }
  if (!isRecord(raw)) return {};
  const fields: NoteFields = {};
  for (const [key, item] of Object.entries(raw)) {
    if (typeof item === 'string') fields[key] = item;
    else if (isRecord(item) && typeof item.mediaId === 'number') {
      fields[key] = { mediaId: item.mediaId };
    }
  }
  return fields;
}
function parseStoredTags(value: string | null): string[] {
  if (value === null) return [];
  try {
    const raw: unknown = JSON.parse(value);
    return Array.isArray(raw) ? raw.filter((tag): tag is string => typeof tag === 'string') : [];
  } catch {
    return [];
  }
}
function nextAfter(ids: number[]): number {
  return ids.reduce((max, id) => Math.max(max, id), 0) + 1;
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
function appendNote(
  deckId: number,
  noteTypeId: number,
  input: { fields: NoteFields; tags: string[] },
): Note {
  const now = Date.now();
  const note: Note = {
    id: nextNoteId++,
    deckId,
    noteTypeId,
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
    learningSteps: 0,
    reps: 0,
    lapses: 0,
    state: 0,
    lastReview: null,
  }];
  return note;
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
    const note = appendNote(input.deckId, input.noteTypeId, input);
    return { ok: true, value: { ...note, fields: { ...note.fields }, tags: [...note.tags] } };
  },
  async importNotes(deckId, incoming) {
    const deck = decks.find((item) => item.id === deckId);
    if (!deck) {
      return { ok: false, error: { code: 'DB_UNAVAILABLE', message: 'Không tìm thấy bộ thẻ.' } };
    }
    const noteTypeId = deck.language === 'en' ? 2 : 1;
    for (const input of incoming) {
      appendNote(deckId, noteTypeId, input);
    }
    return { ok: true, value: incoming.length };
  },
  async importDeck(data) {
    const id = nextId++;
    const deck: DeckWithStats = {
      id,
      name: data.deck.name,
      language: data.deck.language,
      glyph: data.deck.glyph,
      description: data.deck.description,
      parentId: null,
      config: { ...DEFAULT_DECK_CONFIG },
      stats: aggregateStats({
        deckId: id,
        newCount: 0,
        dueCount: 0,
        totalNotes: 0,
      }),
    };
    decks = [...decks, deck];
    const noteTypeId = deck.language === 'en' ? 2 : 1;
    for (const input of data.notes) {
      appendNote(id, noteTypeId, input);
    }
    return { ok: true, value: id };
  },
  async importApkg() {
    return {
      ok: false,
      error: { code: 'DB_UNAVAILABLE', message: 'Không hỗ trợ .apkg trong bộ nhớ.' },
    };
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
      reviewLogs = [...reviewLogs, {
        cardId: card.id,
        deckId: note.deckId,
        reviewedAt: input.now,
        rating: input.rating,
      }];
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
  async getStats(input) {
    const today = startOfDay(input.now);
    const since = addDays(today, -364);
    const retentionSince = addDays(today, -(input.retentionDays - 1));
    const deckIds = input.deckId === null ? null : subtreeOf(input.deckId);

    const heatmapCounts = new Map<string, number>();
    for (const log of reviewLogs) {
      if (log.reviewedAt < since) continue;
      const key = dayKey(log.reviewedAt);
      heatmapCounts.set(key, (heatmapCounts.get(key) ?? 0) + 1);
    }
    const heatmap = [...heatmapCounts.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([day, count]) => ({ day, count }));

    const scopedLogs = reviewLogs.filter((log) => (
      log.reviewedAt >= retentionSince && (deckIds === null || deckIds.has(log.deckId))
    ));
    const retention = {
      reviews: scopedLogs.length,
      remembered: scopedLogs.filter((log) => log.rating > 1).length,
    };

    const forecastCounts = new Map<string, number>();
    const end = addDays(today, 30);
    for (const card of cards) {
      if (card.state === 0 || card.due >= end) continue;
      const key = dayKey(Math.max(card.due, today));
      forecastCounts.set(key, (forecastCounts.get(key) ?? 0) + 1);
    }
    const forecast = [...forecastCounts.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([day, count]) => ({ day, count }));

    const days = [...new Set(reviewLogs.map((log) => dayKey(log.reviewedAt)))];
    return {
      now: input.now,
      heatmap,
      retention,
      forecast,
      streak: currentStreak(days, dayKey(input.now)),
    };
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
  async exportBackup() {
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: Date.now(),
      decks: decks.map((deck) => ({
        id: deck.id,
        name: deck.name,
        language: deck.language,
        glyph: deck.glyph,
        description: deck.description,
        parent_id: deck.parentId,
        config_json: JSON.stringify(deck.config),
        created_at: null,
        updated_at: null,
      })),
      noteTypes: [],
      notes: notes.map((note) => ({
        id: note.id,
        deck_id: note.deckId,
        note_type_id: note.noteTypeId,
        fields_json: JSON.stringify(note.fields),
        tags: JSON.stringify(note.tags),
        created_at: note.createdAt,
        updated_at: note.updatedAt,
      })),
      cards: cards.map((card) => ({
        id: card.id,
        note_id: card.noteId,
        template_idx: card.templateIdx,
        due: card.due,
        stability: card.stability,
        difficulty: card.difficulty,
        elapsed_days: card.elapsedDays,
        scheduled_days: card.scheduledDays,
        learning_steps: card.learningSteps,
        reps: card.reps,
        lapses: card.lapses,
        state: card.state,
        last_review: card.lastReview,
      })),
      reviewLogs: reviewLogs.map((log, index) => ({
        id: index + 1,
        card_id: log.cardId,
        mode: null,
        rating: log.rating,
        reviewed_at: log.reviewedAt,
        elapsed_ms: null,
      })),
      media: [...media.values()]
        .sort((left, right) => left.id - right.id)
        .map((record) => ({
          id: record.id,
          filename: record.filename,
          mime: record.mime,
          data: bytesToBase64(new Uint8Array(record.bytes)),
        })),
    } satisfies BackupData;
  },
  async restoreBackup(data) {
    const backup = validateBackup(data);
    if (!backup) {
      return {
        ok: false,
        error: { code: 'DB_UNAVAILABLE', message: 'Tệp sao lưu không hợp lệ hoặc khác phiên bản.' },
      };
    }
    try {
      const states = new Map<number, number[]>();
      for (const card of backup.cards) {
        if (card.note_id === null) continue;
        const list = states.get(card.note_id) ?? [];
        if (card.state !== null) list.push(card.state);
        states.set(card.note_id, list);
      }

      decks = backup.decks.map((row) => ({
        id: row.id,
        name: row.name,
        language: row.language === 'en' ? 'en' : 'ja',
        glyph: row.glyph ?? '',
        description: row.description ?? '',
        parentId: row.parent_id,
        config: parseDeckConfig(row.config_json),
        stats: aggregateStats({
          deckId: row.id,
          newCount: 0,
          dueCount: 0,
          totalNotes: 0,
        }),
      }));
      notes = backup.notes.map((row) => ({
        id: row.id,
        deckId: row.deck_id ?? 0,
        noteTypeId: row.note_type_id ?? 0,
        fields: parseStoredFields(row.fields_json),
        tags: parseStoredTags(row.tags),
        status: noteStatus(states.get(row.id) ?? []),
        createdAt: row.created_at ?? 0,
        updatedAt: row.updated_at ?? 0,
      }));
      cards = backup.cards.map((row) => ({
        id: row.id,
        noteId: row.note_id ?? 0,
        templateIdx: row.template_idx ?? 0,
        due: row.due ?? 0,
        stability: row.stability ?? 0,
        difficulty: row.difficulty ?? 0,
        elapsedDays: row.elapsed_days ?? 0,
        scheduledDays: row.scheduled_days ?? 0,
        learningSteps: normalizeLearningSteps(row.learning_steps, row.state, row.reps),
        reps: row.reps ?? 0,
        lapses: row.lapses ?? 0,
        state: row.state ?? 0,
        lastReview: row.last_review,
      }));

      const noteDeck = new Map(notes.map((note) => [note.id, note.deckId]));
      const cardNote = new Map(cards.map((card) => [card.id, card.noteId]));
      reviewLogs = backup.reviewLogs.flatMap((row) => {
        const noteId = row.card_id === null ? undefined : cardNote.get(row.card_id);
        const deckId = noteId === undefined ? undefined : noteDeck.get(noteId);
        if (row.reviewed_at === null || deckId === undefined || row.card_id === null) return [];
        return [{
          cardId: row.card_id,
          deckId,
          reviewedAt: row.reviewed_at,
          rating: row.rating ?? 0,
        }];
      });

      media = new Map(backup.media.map((row) => {
        const bytes = new Uint8Array(base64ToBytes(row.data));
        return [row.id, {
          id: row.id,
          filename: row.filename ?? '',
          mime: row.mime ?? '',
          bytes: bytes.buffer,
        }];
      }));

      nextId = nextAfter(decks.map((deck) => deck.id));
      nextNoteId = nextAfter(notes.map((note) => note.id));
      nextCardId = nextAfter(cards.map((card) => card.id));
      nextMediaId = nextAfter([...media.keys()]);
      meta.set('last_backup_at', String(Date.now()));
      return { ok: true, value: undefined };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: error instanceof Error ? error.message : 'Không khôi phục được dữ liệu.',
        },
      };
    }
  },
  async getMeta(key) {
    return meta.get(key) ?? null;
  },
  async setMeta(key, value) {
    meta.set(key, value);
    return { ok: true, value: undefined };
  },
};
