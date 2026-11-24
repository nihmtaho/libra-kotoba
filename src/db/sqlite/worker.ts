import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database, Sqlite3Static, SqlValue } from '@sqlite.org/sqlite-wasm';
import wasmUrl from '@sqlite.org/sqlite-wasm/sqlite3.wasm?url';
import deckStatsSql from '../queries/deck-stats.sql?raw';
import { runMigrations } from '../migrations';
import type { CreateDeckInput, DeleteDeckStrategy, UpdateDeckInput } from '../types';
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
    ...(stats.get(id) ?? { newCount: 0, dueCount: 0, totalNotes: 0 }),
  };
}

const deckColumns = 'id, name, language, glyph, description, parent_id';

function listDecks(db: Database): DeckRecord[] {
  const stats = deckStats(db);
  const rows = db.selectObjects(`SELECT ${deckColumns} FROM decks ORDER BY id`);
  return rows.map((row) => toRecord(row, stats));
}

function createDeck(db: Database, input: CreateDeckInput): DeckRecord {
  const now = Date.now();

  db.exec({
    sql: `INSERT INTO decks (name, language, glyph, description, parent_id, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    bind: [
      input.name,
      input.language,
      input.glyph,
      input.description,
      input.parentId ?? null,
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
  const existing = db.selectObject('SELECT id FROM decks WHERE id = ?', [deckId]);
  if (!existing) throw new Error('Không tìm thấy bộ thẻ.');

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
          SET name = ?, language = ?, glyph = ?, description = ?, parent_id = ?, updated_at = ?
          WHERE id = ?`,
    bind: [input.name, input.language, input.glyph, input.description, parentId, Date.now(), deckId],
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
    if (strategy === 'promote') {
      db.exec({
        sql: 'UPDATE decks SET parent_id = ? WHERE parent_id = ?',
        bind: [existing.parent_id, deckId],
      });
      db.exec({ sql: 'DELETE FROM decks WHERE id = ?', bind: [deckId] });
    } else {
      const rows = db.selectObjects(
        `WITH RECURSIVE subtree(id) AS (
           SELECT id FROM decks WHERE id = ?
           UNION ALL
           SELECT d.id FROM decks d JOIN subtree ON d.parent_id = subtree.id
         )
         SELECT id FROM subtree`,
        [deckId],
      );
      const ids = rows.map((row) => Number(row.id));
      const placeholders = ids.map(() => '?').join(', ');

      // Clear the self-FK before deleting so no child points at a deleted row.
      db.exec({
        sql: `UPDATE decks SET parent_id = NULL WHERE id IN (${placeholders})`,
        bind: ids,
      });
      db.exec({ sql: `DELETE FROM decks WHERE id IN (${placeholders})`, bind: ids });
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function serializeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function respond(response: WorkerResponse): void {
  self.postMessage(response);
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
    }
  } catch (error) {
    respond({ id: request.id, ok: false, error: serializeError(error) });
  }
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  void handle(event.data);
};
