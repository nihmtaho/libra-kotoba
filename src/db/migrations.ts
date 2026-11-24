import type { Database } from '@sqlite.org/sqlite-wasm';
import schemaSql from './schema.sql?raw';

// schema.sql is migration 1. It is idempotent, so re-running it is safe.
const SCHEMA_VERSION = 1;

function currentVersion(db: Database): number {
  const hasMeta = db.selectValue(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'meta'",
  );
  if (hasMeta == null) return 0;

  const value = db.selectValue("SELECT value FROM meta WHERE key = 'schema_version'");
  return value == null ? 0 : Number(value);
}

export function runMigrations(db: Database): void {
  if (currentVersion(db) >= SCHEMA_VERSION) return;

  db.exec('BEGIN');
  try {
    db.exec(schemaSql);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
