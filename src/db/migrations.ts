import type { Database } from '@sqlite.org/sqlite-wasm';
import schemaSql from './schema.sql?raw';
import notesSql from './notes.sql?raw';
import srsSql from './srs.sql?raw';
import srsLearningStepsSql from './srs-learning-steps.sql?raw';

// Each migration runs once, in order; schema.sql is 1, notes.sql is 2, srs.sql is 3, srs-learning-steps.sql is 4.
const migrations = [
  { version: 1, sql: schemaSql },
  { version: 2, sql: notesSql },
  { version: 3, sql: srsSql },
  { version: 4, sql: srsLearningStepsSql },
];

function currentVersion(db: Database): number {
  const hasMeta = db.selectValue(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'meta'",
  );
  if (hasMeta == null) return 0;

  const value = db.selectValue("SELECT value FROM meta WHERE key = 'schema_version'");
  return value == null ? 0 : Number(value);
}

export function runMigrations(db: Database): void {
  for (const migration of migrations) {
    if (currentVersion(db) >= migration.version) continue;

    db.exec('BEGIN');
    try {
      db.exec(migration.sql);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}
