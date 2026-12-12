-- Migration 4: persist the FSRS learning step index.
-- Additive only. Cards already stuck in learning get step 1 so the next Good graduates.
ALTER TABLE cards ADD COLUMN learning_steps INTEGER NOT NULL DEFAULT 0;
UPDATE cards SET learning_steps = 1 WHERE state IN (1, 3) AND reps > 0;
INSERT INTO meta (key, value) VALUES ('schema_version', '4')
  ON CONFLICT(key) DO UPDATE SET value = '4';
