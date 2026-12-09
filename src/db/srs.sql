-- Migration 3: FSRS scheduling columns and schema version 3.
-- Additive only. migrations.ts gates by schema_version, so these ALTERs run once.
ALTER TABLE cards ADD COLUMN elapsed_days INTEGER NOT NULL DEFAULT 0;
ALTER TABLE cards ADD COLUMN scheduled_days INTEGER NOT NULL DEFAULT 0;
INSERT INTO meta (key, value) VALUES ('schema_version', '3')
  ON CONFLICT(key) DO UPDATE SET value = '3';
