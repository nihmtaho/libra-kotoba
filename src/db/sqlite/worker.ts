import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database, Sqlite3Static, SqlValue } from '@sqlite.org/sqlite-wasm';
import wasmUrl from '@sqlite.org/sqlite-wasm/sqlite3.wasm?url';
import deckStatsSql from '../queries/deck-stats.sql?raw';
import libraryTotalsSql from '../queries/library-totals.sql?raw';
import { runMigrations } from '../migrations';
import type { AppError, CardRecord, CreateDeckInput, CreateNoteInput, DeleteDeckStrategy, Language, LibraryTotals, MediaRecord, Note, NoteField, NoteFields, NoteTemplate, NoteType, PutMediaInput, ReviewCardInput, StudyCard, UpdateDeckInput, UpdateNoteInput } from '../types';
import { DECK_HAS_NOTES_MESSAGE } from '../types';
import { applicableTemplates, autoCloze, collectMediaIds, mergeFields, normalizeTags, noteStatus, planCardSync, removedMediaIds } from '../../lib/notes';
import { parseDeckConfig, scheduleCard, startOfDay } from '../../lib/srs';
import type { DeckRecord, WorkerRequest, WorkerResponse } from './protocol';

interface InitConfig {
  locateFile: () => string;
}

let dbPromise: Promise<Database> | undefined;

function openDatabase(): Promise<Database> {
  const init = sqlite3InitModule as (config?: InitConfig) => Promise<Sqlite3Static>;

  return init({ locateFile: () => wasmUrl }).then(async (sqlite3) => {
    const pool = await sqlite3.installOpfsSAHPoolVfs({ name: 'kotoba' });
    const db = new pool.OpfsSAHPoolDb('/kotoba.db');
    db.exec('PRAGMA foreign_keys = ON');
    if (Number(db.selectValue('PRAGMA foreign_keys')) !== 1) {
      throw new Error('SQLite foreign keys are disabled; refusing to open the database.');
    }
    runMigrations(db);
    return db;
  });
}

function database(): Promise<Database> {
  dbPromise ??= openDatabase();
  return dbPromise;
}

interface StatCounts {
  newCount: number;
  dueCount: number;
  totalNotes: number;
}

function deckStats(db: Database): Map<number, StatCounts> {
  const rows = db.selectObjects(deckStatsSql, [Date.now()]);
  return new Map(rows.map((row) => [
    Number(row.deck_id),
    {
      newCount: Number(row.new_count),
      dueCount: Number(row.due_count),
      totalNotes: Number(row.total_notes),
    },
  ]));
}

function toRecord(row: Record<string, SqlValue>, stats: Map<number, StatCounts>): DeckRecord {
  const id = Number(row.id);
  return {
    id,
    name: String(row.name ?? ''),
    language: row.language === 'en' ? 'en' : 'ja',
    glyph: row.glyph == null ? null : String(row.glyph),
    description: row.description == null ? null : String(row.description),
    parentId: row.parent_id == null ? null : Number(row.parent_id),
    config: parseDeckConfig(row.config_json),
    ...(stats.get(id) ?? { newCount: 0, dueCount: 0, totalNotes: 0 }),
  };
}

const deckColumns = 'id, name, language, glyph, description, parent_id, config_json';

function listDecks(db: Database): DeckRecord[] {
  const stats = deckStats(db);
  const rows = db.selectObjects(`SELECT ${deckColumns} FROM decks ORDER BY id`);
  return rows.map((row) => toRecord(row, stats));
}

function libraryTotals(db: Database): LibraryTotals {
  const row = db.selectObject(libraryTotalsSql, [Date.now()]);
  return {
    deckCount: Number(row?.deck_count ?? 0),
    newCount: Number(row?.new_count ?? 0),
    dueCount: Number(row?.due_count ?? 0),
    totalNotes: Number(row?.total_notes ?? 0),
  };
}

function createDeck(db: Database, input: CreateDeckInput): DeckRecord {
  const now = Date.now();

  db.exec({
    sql: `INSERT INTO decks (name, language, glyph, description, parent_id, config_json, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    bind: [
      input.name,
      input.language,
      input.glyph,
      input.description,
      input.parentId ?? null,
      JSON.stringify(input.config),
      now,
      now,
    ],
  });

  const id = Number(db.selectValue('SELECT last_insert_rowid()'));
  const row = db.selectObject(`SELECT ${deckColumns} FROM decks WHERE id = ?`, [id]);
  if (!row) throw new Error('Không tìm thấy bộ thẻ.');
  return toRecord(row, deckStats(db));
}

function isInSubtree(db: Database, deckId: number, candidateId: number): boolean {
  const row = db.selectObject(
    `WITH RECURSIVE subtree(id) AS (
       SELECT id FROM decks WHERE id = ?
       UNION ALL
       SELECT d.id FROM decks d JOIN subtree ON d.parent_id = subtree.id
     )
     SELECT 1 AS found FROM subtree WHERE id = ?`,
    [deckId, candidateId],
  );
  return row !== undefined;
}

function updateDeck(db: Database, deckId: number, input: UpdateDeckInput): DeckRecord {
  const existing = db.selectObject('SELECT id, language FROM decks WHERE id = ?', [deckId]);
  if (!existing) throw new Error('Không tìm thấy bộ thẻ.');
  if (toLanguage(existing.language) !== input.language) {
    const hasNotes = db.selectObject('SELECT 1 AS found FROM notes WHERE deck_id = ? LIMIT 1', [deckId]);
    if (hasNotes) throw new Error(DECK_HAS_NOTES_MESSAGE);
  }

  const parentId = input.parentId ?? null;
  if (parentId !== null) {
    if (isInSubtree(db, deckId, parentId)) {
      throw new Error('Không thể chọn chính bộ thẻ hoặc bộ thẻ con làm bộ thẻ cha.');
    }
    if (db.selectObject('SELECT id FROM decks WHERE id = ?', [parentId]) === undefined) {
      throw new Error('Không tìm thấy bộ thẻ cha.');
    }
  }

  db.exec({
    sql: `UPDATE decks
          SET name = ?, language = ?, glyph = ?, description = ?, parent_id = ?,
              config_json = ?, updated_at = ?
          WHERE id = ?`,
    bind: [
      input.name,
      input.language,
      input.glyph,
      input.description,
      parentId,
      JSON.stringify(input.config),
      Date.now(),
      deckId,
    ],
  });

  const row = db.selectObject(`SELECT ${deckColumns} FROM decks WHERE id = ?`, [deckId]);
  if (!row) throw new Error('Không tìm thấy bộ thẻ.');
  return toRecord(row, deckStats(db));
}

function deleteDeck(db: Database, deckId: number, strategy: DeleteDeckStrategy): void {
  const existing = db.selectObject('SELECT parent_id FROM decks WHERE id = ?', [deckId]);
  if (!existing) throw new Error('Không tìm thấy bộ thẻ.');

  db.exec('BEGIN');
  try {
    const removedDeckIds = strategy === 'promote'
      ? [deckId]
      : db.selectObjects(
        `WITH RECURSIVE subtree(id) AS (
           SELECT id FROM decks WHERE id = ?
           UNION ALL
           SELECT d.id FROM decks d JOIN subtree ON d.parent_id = subtree.id
         )
         SELECT id FROM subtree`,
        [deckId],
      ).map((row) => Number(row.id));
    const placeholders = removedDeckIds.map(() => '?').join(', ');

    const noteRows = db.selectObjects(
      `SELECT fields_json FROM notes WHERE deck_id IN (${placeholders})`,
      removedDeckIds,
    );
    for (const row of noteRows) {
      for (const mediaId of collectMediaIds(parseNoteFields(row.fields_json))) {
        db.exec({ sql: 'DELETE FROM media WHERE id = ?', bind: [mediaId] });
      }
    }

    if (strategy === 'promote') {
      db.exec({
        sql: 'UPDATE decks SET parent_id = ? WHERE parent_id = ?',
        bind: [existing.parent_id, deckId],
      });
      db.exec({ sql: 'DELETE FROM decks WHERE id = ?', bind: [deckId] });
    } else {
      // Clear the self-FK before deleting so no child points at a deleted row.
      db.exec({
        sql: `UPDATE decks SET parent_id = NULL WHERE id IN (${placeholders})`,
        bind: removedDeckIds,
      });
      db.exec({ sql: `DELETE FROM decks WHERE id IN (${placeholders})`, bind: removedDeckIds });
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const NOTE_KINDS: ReadonlySet<string> = new Set(['text', 'textarea', 'select', 'furigana', 'media']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJson(value: SqlValue): unknown {
  if (typeof value !== 'string') return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function isNoteField(value: unknown): value is NoteField {
  return isRecord(value)
    && typeof value.key === 'string'
    && typeof value.label === 'string'
    && typeof value.kind === 'string'
    && NOTE_KINDS.has(value.kind);
}

function isNoteTemplate(value: unknown): value is NoteTemplate {
  return isRecord(value)
    && typeof value.key === 'string'
    && typeof value.name === 'string'
    && Array.isArray(value.requires)
    && value.requires.every((item) => typeof item === 'string')
    && typeof value.front === 'string'
    && typeof value.back === 'string';
}

function parseNoteFields(value: SqlValue): NoteFields {
  const raw = parseJson(value);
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

function parseTags(value: SqlValue): string[] {
  const raw = parseJson(value);
  if (!Array.isArray(raw)) return [];
  return raw.filter((tag): tag is string => typeof tag === 'string');
}

function toLanguage(value: SqlValue): Language {
  return value === 'en' ? 'en' : 'ja';
}

function parseNoteFieldList(value: SqlValue): NoteField[] {
  const raw = parseJson(value);
  return Array.isArray(raw) ? raw.filter(isNoteField) : [];
}

function parseNoteTemplateList(value: SqlValue): NoteTemplate[] {
  const raw = parseJson(value);
  return Array.isArray(raw) ? raw.filter(isNoteTemplate) : [];
}

function listNoteTypes(db: Database): NoteType[] {
  const rows = db.selectObjects(
    'SELECT id, name, language, fields_json, templates_json FROM note_types ORDER BY id',
  );

  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name ?? ''),
    language: toLanguage(row.language),
    fields: parseNoteFieldList(row.fields_json),
    templates: parseNoteTemplateList(row.templates_json),
  }));
}

function listNotes(db: Database, deckId: number): Note[] {
  const rows = db.selectObjects(
    `SELECT id, deck_id, note_type_id, fields_json, tags, created_at, updated_at
     FROM notes
     WHERE deck_id = ?
     ORDER BY updated_at DESC, id DESC`,
    [deckId],
  );
  const cardRows = db.selectObjects(
    `SELECT c.note_id, c.state
     FROM cards c JOIN notes n ON n.id = c.note_id
     WHERE n.deck_id = ?`,
    [deckId],
  );

  const states = new Map<number, number[]>();
  for (const card of cardRows) {
    if (card.state == null) continue;
    const noteId = Number(card.note_id);
    const list = states.get(noteId) ?? [];
    list.push(Number(card.state));
    states.set(noteId, list);
  }

  return rows.map((row) => {
    const id = Number(row.id);
    return {
      id,
      deckId: Number(row.deck_id),
      noteTypeId: Number(row.note_type_id),
      fields: parseNoteFields(row.fields_json),
      tags: parseTags(row.tags),
      status: noteStatus(states.get(id) ?? []),
      createdAt: Number(row.created_at ?? 0),
      updatedAt: Number(row.updated_at ?? 0),
    };
  });
}

const cardColumns = 'c.id, c.note_id, c.template_idx, c.due, c.stability, c.difficulty, c.elapsed_days, c.scheduled_days, c.reps, c.lapses, c.state, c.last_review';

function toCardRecord(row: Record<string, SqlValue>): CardRecord {
  return {
    id: Number(row.id),
    noteId: Number(row.note_id),
    templateIdx: Number(row.template_idx ?? 0),
    due: Number(row.due ?? 0),
    stability: Number(row.stability ?? 0),
    difficulty: Number(row.difficulty ?? 0),
    elapsedDays: Number(row.elapsed_days ?? 0),
    scheduledDays: Number(row.scheduled_days ?? 0),
    reps: Number(row.reps ?? 0),
    lapses: Number(row.lapses ?? 0),
    state: Number(row.state ?? 0),
    lastReview: row.last_review == null ? null : Number(row.last_review),
  };
}

function listStudyCards(
  db: Database,
  deckId: number,
  now: number,
  templateSuffix?: string,
): StudyCard[] {
  const deck = db.selectObject('SELECT config_json FROM decks WHERE id = ?', [deckId]);
  if (!deck) throw new Error('Không tìm thấy bộ thẻ.');
  const config = parseDeckConfig(deck.config_json);
  const dayStart = startOfDay(now);
  const select = `SELECT ${cardColumns}, n.fields_json, n.note_type_id, nt.language, nt.templates_json
    FROM cards c
    JOIN notes n ON n.id = c.note_id
    JOIN note_types nt ON nt.id = n.note_type_id`;
  // UNION (not ALL) so a parent_id cycle terminates instead of looping.
  const subtree = `WITH RECURSIVE subtree(deck_id) AS (
      SELECT id FROM decks WHERE id = ?
      UNION
      SELECT d.id FROM decks d JOIN subtree s ON d.parent_id = s.deck_id
    )`;
  const scopedSelect = `${subtree}
    ${select}`;

  if (templateSuffix === undefined) {
    const reviewsToday = Number(db.selectValue(
      `${subtree}
       SELECT COUNT(*) FROM review_logs rl
       JOIN cards c ON c.id = rl.card_id
       JOIN notes n ON n.id = c.note_id
       WHERE n.deck_id IN (SELECT deck_id FROM subtree) AND rl.reviewed_at >= ?`,
      [deckId, dayStart],
    ) ?? 0);
    // shortcut: a new card reviewed twice today has reps > 1, so it stops counting as new.
    const newToday = Number(db.selectValue(
      `${subtree}
       SELECT COUNT(*) FROM cards c
       JOIN notes n ON n.id = c.note_id
       WHERE n.deck_id IN (SELECT deck_id FROM subtree) AND c.reps = 1 AND c.last_review >= ?`,
      [deckId, dayStart],
    ) ?? 0);
    const dueLimit = Math.max(0, config.reviewsPerDay - reviewsToday);
    const newLimit = Math.max(0, config.newPerDay - newToday);
    const dueRows = dueLimit === 0 ? [] : db.selectObjects(
      `${scopedSelect}
       WHERE n.deck_id IN (SELECT deck_id FROM subtree) AND c.state != 0 AND c.due <= ?
       ORDER BY c.due ASC, c.id ASC
       LIMIT ?`,
      [deckId, now, dueLimit],
    );
    const newRows = newLimit === 0 ? [] : db.selectObjects(
      `${scopedSelect}
       WHERE n.deck_id IN (SELECT deck_id FROM subtree) AND c.state = 0
       ORDER BY c.id ASC
       LIMIT ?`,
      [deckId, newLimit],
    );
    const result: StudyCard[] = [];
    for (const row of [...dueRows, ...newRows]) {
      const template = parseNoteTemplateList(row.templates_json)[Number(row.template_idx ?? 0)];
      if (!template) continue;
      result.push({
        card: toCardRecord(row),
        noteId: Number(row.note_id),
        fields: parseNoteFields(row.fields_json),
        template,
        language: toLanguage(row.language),
      });
    }
    return result;
  }

  const rows = db.selectObjects(
    `${scopedSelect}
     WHERE n.deck_id IN (SELECT deck_id FROM subtree)
     ORDER BY c.due ASC, c.id ASC`,
    [deckId],
  );
  const eligible: { row: Record<string, SqlValue>; template: NoteTemplate }[] = [];
  for (const row of rows) {
    const template = parseNoteTemplateList(row.templates_json)[Number(row.template_idx ?? 0)];
    if (template?.key.endsWith(templateSuffix)) eligible.push({ row, template });
  }
  const eligibleIds = new Set(eligible.map(({ row }) => Number(row.id)));
  const reviewRows = db.selectObjects(
    `${subtree}
     SELECT rl.card_id FROM review_logs rl
     JOIN cards c ON c.id = rl.card_id
     JOIN notes n ON n.id = c.note_id
     WHERE n.deck_id IN (SELECT deck_id FROM subtree) AND rl.reviewed_at >= ?`,
    [deckId, dayStart],
  );
  // Only reviews of eligible cards consume the daily limits.
  const reviewsToday = reviewRows.filter((row) => eligibleIds.has(Number(row.card_id))).length;
  // shortcut: a new card reviewed twice today has reps > 1, so it stops counting as new.
  const newToday = eligible.filter(({ row }) => (
    Number(row.reps ?? 0) === 1
    && row.last_review != null
    && Number(row.last_review) >= dayStart
  )).length;
  const dueLimit = Math.max(0, config.reviewsPerDay - reviewsToday);
  const newLimit = Math.max(0, config.newPerDay - newToday);
  const due = eligible
    .filter(({ row }) => Number(row.state ?? 0) !== 0 && Number(row.due ?? 0) <= now)
    .sort((left, right) => (
      Number(left.row.due ?? 0) - Number(right.row.due ?? 0)
      || Number(left.row.id) - Number(right.row.id)
    ))
    .slice(0, dueLimit);
  const fresh = eligible
    .filter(({ row }) => Number(row.state ?? 0) === 0)
    .sort((left, right) => Number(left.row.id) - Number(right.row.id))
    .slice(0, newLimit);
  return [...due, ...fresh].map(({ row, template }) => ({
    card: toCardRecord(row),
    noteId: Number(row.note_id),
    fields: parseNoteFields(row.fields_json),
    template,
    language: toLanguage(row.language),
  }));
}

function reviewCard(db: Database, input: ReviewCardInput): CardRecord {
  db.exec('BEGIN');
  try {
    const row = db.selectObject(
      `SELECT ${cardColumns}, d.config_json
       FROM cards c
       JOIN notes n ON n.id = c.note_id
       JOIN decks d ON d.id = n.deck_id
       WHERE c.id = ?`,
      [input.cardId],
    );
    if (!row) throw new Error('Không tìm thấy thẻ.');
    const card = toCardRecord(row);
    const config = parseDeckConfig(row.config_json);
    const schedule = scheduleCard(card, input.now, input.rating, config.desiredRetention);
    db.exec({
      sql: `UPDATE cards
            SET due = ?, stability = ?, difficulty = ?, elapsed_days = ?,
                scheduled_days = ?, reps = ?, lapses = ?, state = ?, last_review = ?
            WHERE id = ?`,
      bind: [
        schedule.due,
        schedule.stability,
        schedule.difficulty,
        schedule.elapsedDays,
        schedule.scheduledDays,
        schedule.reps,
        schedule.lapses,
        schedule.state,
        schedule.lastReview,
        input.cardId,
      ],
    });
    db.exec({
      sql: `INSERT INTO review_logs (card_id, mode, rating, reviewed_at, elapsed_ms)
            VALUES (?, ?, ?, ?, ?)`,
      bind: [input.cardId, input.mode, input.rating, input.now, input.elapsedMs],
    });
    db.exec('COMMIT');
    return { ...card, ...schedule };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function normalizeFields(input: NoteFields): NoteFields {
  const fields: NoteFields = {};
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === 'string') fields[key] = value;
    else if (isRecord(value) && typeof value.mediaId === 'number') {
      fields[key] = { mediaId: value.mediaId };
    }
  }
  return fields;
}

function applyAutoCloze(definitions: NoteField[], fields: NoteFields): void {
  const primary = definitions.find((field) => field.role === 'primary');
  const example = definitions.find((field) => field.role === 'example');
  const hasCloze = definitions.some((field) => field.key === 'cloze');
  if (!primary || !example || !hasCloze) return;

  const primaryValue = fields[primary.key];
  const exampleValue = fields[example.key];
  const clozeValue = fields.cloze;
  fields.cloze = autoCloze(
    typeof primaryValue === 'string' ? primaryValue : '',
    typeof exampleValue === 'string' ? exampleValue : '',
    typeof clozeValue === 'string' ? clozeValue : '',
  );
}

function createNote(db: Database, input: CreateNoteInput): Note {
  const deck = db.selectObject('SELECT language FROM decks WHERE id = ?', [input.deckId]);
  if (!deck) throw new Error('Không tìm thấy bộ thẻ.');

  const typeRow = db.selectObject(
    'SELECT language, fields_json, templates_json FROM note_types WHERE id = ?',
    [input.noteTypeId],
  );
  if (!typeRow) throw new Error('Không tìm thấy kiểu ghi chú.');
  if (toLanguage(typeRow.language) !== toLanguage(deck.language)) {
    throw new Error('Kiểu ghi chú không khớp ngôn ngữ bộ thẻ.');
  }

  const fields = normalizeFields(input.fields);
  const definitions = parseNoteFieldList(typeRow.fields_json);
  applyAutoCloze(definitions, fields);

  const templates = parseNoteTemplateList(typeRow.templates_json);
  const templateIndexes = applicableTemplates(fields, templates);
  const tags = normalizeTags(input.tags.join(','));
  const now = Date.now();

  let noteId = 0;
  db.exec('BEGIN');
  try {
    db.exec({
      sql: `INSERT INTO notes (deck_id, note_type_id, fields_json, tags, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)`,
      bind: [
        input.deckId,
        input.noteTypeId,
        JSON.stringify(fields),
        JSON.stringify(tags),
        now,
        now,
      ],
    });
    noteId = Number(db.selectValue('SELECT last_insert_rowid()'));

    for (const templateIdx of templateIndexes) {
      db.exec({
        sql: `INSERT INTO cards (note_id, template_idx, due, reps, lapses, state)
              VALUES (?, ?, ?, 0, 0, 0)`,
        bind: [noteId, templateIdx, now],
      });
    }

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return {
    id: noteId,
    deckId: input.deckId,
    noteTypeId: input.noteTypeId,
    fields,
    tags,
    status: 'new',
    createdAt: now,
    updatedAt: now,
  };
}

function updateNote(db: Database, noteId: number, input: UpdateNoteInput): Note {
  const row = db.selectObject(
    `SELECT id, deck_id, note_type_id, fields_json, tags, created_at
     FROM notes
     WHERE id = ?`,
    [noteId],
  );
  if (!row) throw new Error('Không tìm thấy ghi chú.');
  const noteTypeId = Number(row.note_type_id);
  const typeRow = db.selectObject(
    'SELECT fields_json, templates_json FROM note_types WHERE id = ?',
    [noteTypeId],
  );
  if (!typeRow) throw new Error('Không tìm thấy kiểu ghi chú.');
  const definitions = parseNoteFieldList(typeRow.fields_json);
  const incoming = normalizeFields(input.fields);
  const previous = parseNoteFields(row.fields_json);
  const fields = mergeFields(previous, incoming);
  for (const definition of definitions) {
    if (!(definition.key in incoming)) delete fields[definition.key];
  }
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'string' && value.trim() === '') delete fields[key];
  }
  applyAutoCloze(definitions, fields);
  const templates = parseNoteTemplateList(typeRow.templates_json);
  const wanted = applicableTemplates(fields, templates);
  const cardRows = db.selectObjects(
    'SELECT template_idx, reps, last_review FROM cards WHERE note_id = ?',
    [noteId],
  );
  const plan = planCardSync(
    cardRows.map((card) => ({
      templateIdx: Number(card.template_idx),
      reps: Number(card.reps ?? 0),
      lastReview: card.last_review == null ? null : Number(card.last_review),
    })),
    wanted,
  );
  const tags = normalizeTags(input.tags.join(','));
  const now = Date.now();
  db.exec('BEGIN');
  try {
    db.exec({
      sql: 'UPDATE notes SET fields_json = ?, tags = ?, updated_at = ? WHERE id = ?',
      bind: [JSON.stringify(fields), JSON.stringify(tags), now, noteId],
    });
    for (const templateIdx of plan.remove) {
      db.exec({
        sql: 'DELETE FROM cards WHERE note_id = ? AND template_idx = ?',
        bind: [noteId, templateIdx],
      });
    }
    for (const templateIdx of plan.add) {
      db.exec({
        sql: `INSERT INTO cards (note_id, template_idx, due, reps, lapses, state)
              VALUES (?, ?, ?, 0, 0, 0)`,
        bind: [noteId, templateIdx, now],
      });
    }
    for (const mediaId of removedMediaIds(previous, fields)) {
      db.exec({ sql: 'DELETE FROM media WHERE id = ?', bind: [mediaId] });
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  const states = db.selectObjects('SELECT state FROM cards WHERE note_id = ?', [noteId]);
  return {
    id: noteId,
    deckId: Number(row.deck_id),
    noteTypeId,
    fields,
    tags,
    status: noteStatus(states.map((card) => Number(card.state))),
    createdAt: Number(row.created_at ?? 0),
    updatedAt: now,
  };
}

function deleteNote(db: Database, noteId: number): void {
  const existing = db.selectObject('SELECT fields_json FROM notes WHERE id = ?', [noteId]);
  if (!existing) throw new Error('Không tìm thấy ghi chú.');
  const mediaIds = collectMediaIds(parseNoteFields(existing.fields_json));
  db.exec('BEGIN');
  try {
    for (const mediaId of mediaIds) {
      db.exec({ sql: 'DELETE FROM media WHERE id = ?', bind: [mediaId] });
    }
    db.exec({ sql: 'DELETE FROM cards WHERE note_id = ?', bind: [noteId] });
    db.exec({ sql: 'DELETE FROM notes WHERE id = ?', bind: [noteId] });
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function putMedia(db: Database, input: PutMediaInput): MediaRecord {
  db.exec({
    sql: 'INSERT INTO media (filename, mime, data) VALUES (?, ?, ?)',
    bind: [input.filename, input.mime, new Uint8Array(input.bytes)],
  });
  return {
    id: Number(db.selectValue('SELECT last_insert_rowid()')),
    filename: input.filename,
    mime: input.mime,
    bytes: input.bytes,
  };
}

function getMedia(db: Database, mediaId: number): MediaRecord | null {
  const row = db.selectObject(
    'SELECT id, filename, mime, data FROM media WHERE id = ?',
    [mediaId],
  );
  if (!row) return null;
  if (!(row.data instanceof Uint8Array)) throw new Error('Dữ liệu media không hợp lệ.');
  const bytes = row.data.buffer.slice(
    row.data.byteOffset,
    row.data.byteOffset + row.data.byteLength,
  ) as ArrayBuffer;
  return {
    id: Number(row.id),
    filename: String(row.filename ?? ''),
    mime: String(row.mime ?? ''),
    bytes,
  };
}

function serializeError(error: unknown): AppError {
  return {
    code: 'DB_UNAVAILABLE',
    message: error instanceof Error ? error.message : 'Không truy cập được dữ liệu cục bộ.',
  };
}

function respond(response: WorkerResponse, transfer: Transferable[] = []): void {
  self.postMessage(response, transfer);
}

async function handle(request: WorkerRequest): Promise<void> {
  try {
    const db = await database();

    switch (request.type) {
      case 'listDecks':
        respond({ id: request.id, ok: true, data: listDecks(db) });
        break;
      case 'createDeck':
        respond({ id: request.id, ok: true, data: createDeck(db, request.input) });
        break;
      case 'updateDeck':
        respond({
          id: request.id,
          ok: true,
          data: updateDeck(db, request.deckId, request.input),
        });
        break;
      case 'deleteDeck':
        deleteDeck(db, request.deckId, request.strategy);
        respond({ id: request.id, ok: true, data: null });
        break;
      case 'listNoteTypes':
        respond({ id: request.id, ok: true, data: listNoteTypes(db) });
        break;
      case 'listNotes':
        respond({ id: request.id, ok: true, data: listNotes(db, request.deckId) });
        break;
      case 'createNote':
        respond({ id: request.id, ok: true, data: createNote(db, request.input) });
        break;
      case 'updateNote':
        respond({
          id: request.id,
          ok: true,
          data: updateNote(db, request.noteId, request.input),
        });
        break;
      case 'deleteNote':
        deleteNote(db, request.noteId);
        respond({ id: request.id, ok: true, data: null });
        break;
      case 'listStudyCards':
        respond({
          id: request.id,
          ok: true,
          data: listStudyCards(db, request.deckId, request.now, request.templateSuffix),
        });
        break;
      case 'reviewCard':
        respond({ id: request.id, ok: true, data: reviewCard(db, request.input) });
        break;
      case 'putMedia': {
        const record = putMedia(db, request.input);
        respond({ id: request.id, ok: true, data: record }, [record.bytes]);
        break;
      }
      case 'getMedia': {
        const record = getMedia(db, request.mediaId);
        respond({ id: request.id, ok: true, data: record }, record ? [record.bytes] : []);
        break;
      }
      case 'libraryTotals':
        respond({ id: request.id, ok: true, data: libraryTotals(db) });
        break;
    }
  } catch (error) {
    respond({ id: request.id, ok: false, error: serializeError(error) });
  }
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  void handle(event.data);
};
