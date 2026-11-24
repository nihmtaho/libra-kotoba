import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type { Database, Sqlite3Static, SqlValue } from '@sqlite.org/sqlite-wasm';
import wasmUrl from '@sqlite.org/sqlite-wasm/sqlite3.wasm?url';
import { runMigrations } from '../migrations';
import type { CreateDeckInput } from '../types';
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
    runMigrations(db);
    return db;
  });
}

function database(): Promise<Database> {
  dbPromise ??= openDatabase();
  return dbPromise;
}

function toRecord(row: Record<string, SqlValue>): DeckRecord {
  return {
    id: Number(row.id),
    name: String(row.name ?? ''),
    language: row.language === 'en' ? 'en' : 'ja',
    glyph: row.glyph == null ? null : String(row.glyph),
    description: row.description == null ? null : String(row.description),
    parentId: row.parent_id == null ? null : Number(row.parent_id),
  };
}

function listDecks(db: Database): DeckRecord[] {
  const rows = db.selectObjects(
    'SELECT id, name, language, glyph, description, parent_id FROM decks ORDER BY id',
  );
  return rows.map(toRecord);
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

  return {
    id: Number(db.selectValue('SELECT last_insert_rowid()')),
    name: input.name,
    language: input.language,
    glyph: input.glyph,
    description: input.description,
    parentId: input.parentId ?? null,
  };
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
    }
  } catch (error) {
    respond({ id: request.id, ok: false, error: serializeError(error) });
  }
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  void handle(event.data);
};
