import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  CURRENT_SCHEMA_VERSION,
  backupFileName,
  shouldRemind,
  validateBackup,
} from './backup.ts';
import type { BackupData } from '../db/types.ts';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 5, 12, 0, 0);

function sample(): BackupData {
  return {
    format: 'kotoba-backup',
    version: 1,
    schemaVersion: 4,
    exportedAt: NOW,
    decks: [{
      id: 1,
      name: 'Kanji',
      language: 'ja',
      glyph: '漢',
      description: '',
      parent_id: null,
      config_json: '{}',
      created_at: NOW,
      updated_at: NOW,
    }],
    noteTypes: [{
      id: 1,
      name: 'Basic',
      language: 'ja',
      fields_json: '[]',
      templates_json: '[]',
    }],
    notes: [{
      id: 1,
      deck_id: 1,
      note_type_id: 1,
      fields_json: '{}',
      tags: '[]',
      created_at: NOW,
      updated_at: NOW,
    }],
    cards: [{
      id: 1,
      note_id: 1,
      template_idx: 0,
      due: NOW,
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      learning_steps: 0,
      reps: 0,
      lapses: 0,
      state: 0,
      last_review: null,
    }],
    reviewLogs: [{
      id: 1,
      card_id: 1,
      mode: 'flash',
      rating: 3,
      reviewed_at: NOW,
      elapsed_ms: 1200,
    }],
    media: [{
      id: 1,
      filename: 'anh.png',
      mime: 'image/png',
      data: 'iVBORw0KGgo=',
    }],
  };
}

function payload(overrides: Record<string, unknown> = {}): unknown {
  return { ...sample(), ...overrides };
}

test('a well-formed backup payload is accepted', () => {
  assert.equal(BACKUP_FORMAT, 'kotoba-backup');
  assert.equal(BACKUP_VERSION, 1);
  assert.equal(CURRENT_SCHEMA_VERSION, 4);
  assert.deepEqual(validateBackup(payload()), sample());
});

test('a wrong format or version is rejected', () => {
  assert.equal(validateBackup(payload({ format: 'other-backup' })), null);
  assert.equal(validateBackup(payload({ version: 2 })), null);
});

test('a mismatched schema version is rejected', () => {
  assert.equal(validateBackup(payload({ schemaVersion: 2 })), null);
});

test('a schema 3 backup is still accepted for restore', () => {
  const old = payload({ schemaVersion: 3 });
  assert.notEqual(validateBackup(old), null);
});

test('a missing array is rejected', () => {
  const missing = { ...sample() } as Record<string, unknown>;
  delete missing.decks;
  assert.equal(validateBackup(missing), null);
});

test('a row without a numeric id is rejected', () => {
  assert.equal(validateBackup(payload({ cards: [{ note_id: 1 }] })), null);
});

test('shouldRemind is true when never backed up', () => {
  assert.equal(shouldRemind(null, NOW), true);
});

test('shouldRemind is false at 6 days and true at 8 days', () => {
  assert.equal(shouldRemind(NOW - 6 * DAY, NOW), false);
  assert.equal(shouldRemind(NOW - 8 * DAY, NOW), true);
});

test('backupFileName uses the local date', () => {
  const noon = new Date(2026, 11, 5, 12, 0, 0).getTime();
  assert.equal(backupFileName(noon), 'kotoba-2026-12-05.json.gz');
  assert.match(backupFileName(NOW), /^kotoba-\d{4}-\d{2}-\d{2}\.json\.gz$/);
});
