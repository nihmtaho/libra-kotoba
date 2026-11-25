#!/bin/sh
# Fixture for src/db/notes.sql: migration 2 idempotency, note type seed and card rules.
# Silent on setup; one PASS line per assertion; exit 1 on the first mismatch.
set -eu

command -v sqlite3 >/dev/null 2>&1 ||
  { echo "FAIL sqlite3 not found; install sqlite3 to run this check" >&2; exit 1; }

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
schema="$root/src/db/schema.sql"
notes_sql="$root/src/db/notes.sql"
[ -f "$schema" ] || { echo "FAIL missing $schema" >&2; exit 1; }
[ -f "$notes_sql" ] || { echo "FAIL missing $notes_sql" >&2; exit 1; }

tmp=$(mktemp -d "${TMPDIR:-/tmp}/notes-schema.XXXXXX")
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
db="$tmp/notes.db"

check() {
  [ "$2" = "$3" ] || { echo "FAIL $1: expected $3, got $2" >&2; exit 1; }
  echo "PASS $1 = $2"
}

# Fresh database, then migration 2 twice: proves a fresh and an existing DB agree.
sqlite3 "$db" <"$schema"
sqlite3 "$db" <"$notes_sql"
sqlite3 "$db" <"$notes_sql"

check "meta.schema_version after two migration-2 runs" \
  "$(sqlite3 "$db" "SELECT value FROM meta WHERE key = 'schema_version';")" 2
check "note_types seeded once" \
  "$(sqlite3 "$db" "SELECT COUNT(*) FROM note_types;")" 2
check "ja note type language" \
  "$(sqlite3 "$db" "SELECT language FROM note_types WHERE id = 1;")" "ja"
check "en note type language" \
  "$(sqlite3 "$db" "SELECT language FROM note_types WHERE id = 2;")" "en"
check "ja templates" \
  "$(sqlite3 "$db" "SELECT json_array_length(templates_json) FROM note_types WHERE id = 1;")" 4
check "en templates" \
  "$(sqlite3 "$db" "SELECT json_array_length(templates_json) FROM note_types WHERE id = 2;")" 5
check "ja fields valid JSON" \
  "$(sqlite3 "$db" "SELECT json_valid(fields_json) FROM note_types WHERE id = 1;")" 1
check "en fields valid JSON" \
  "$(sqlite3 "$db" "SELECT json_valid(fields_json) FROM note_types WHERE id = 2;")" 1

# Upgrade path: an existing version-1 database keeps its rows and gets version 2.
upgrade="$tmp/upgrade.db"
sqlite3 "$upgrade" <"$schema"
sqlite3 "$upgrade" "INSERT INTO decks (id, name, language) VALUES (9, 'Old deck', 'en');"
sqlite3 "$upgrade" <"$notes_sql"
check "version-1 deck survives the upgrade" \
  "$(sqlite3 "$upgrade" "SELECT COUNT(*) FROM decks WHERE id = 9;")" 1
check "upgrade sets schema_version" \
  "$(sqlite3 "$upgrade" "SELECT value FROM meta WHERE key = 'schema_version';")" 2

check "unique card index exists" \
  "$(sqlite3 "$db" "SELECT COUNT(*) FROM sqlite_master WHERE type = 'index' AND name = 'idx_cards_note_template';")" 1

sqlite3 "$db" <<'SQL'
INSERT INTO decks (id, name, language) VALUES (1, 'Fixture', 'ja');
INSERT INTO notes (id, deck_id, note_type_id, fields_json, tags)
VALUES (1, 1, 1, '{"expression":"準備","meaning":"chuẩn bị"}', '["n5"]');
INSERT INTO cards (id, note_id, template_idx, due, state) VALUES (1, 1, 0, 0, 0);
SQL

if sqlite3 "$db" "INSERT INTO cards (id, note_id, template_idx, due, state) VALUES (2, 1, 0, 0, 0);" 2>/dev/null; then
  echo "FAIL duplicate (note_id, template_idx) card was accepted" >&2
  exit 1
fi
echo "PASS duplicate (note_id, template_idx) card rejected"

# Re-running migration 2 must not delete or duplicate user rows.
sqlite3 "$db" <"$notes_sql"
check "existing note survives migration rerun" \
  "$(sqlite3 "$db" "SELECT COUNT(*) FROM notes;")" 1

sqlite3 "$db" "PRAGMA foreign_keys = ON; DELETE FROM notes WHERE id = 1;"
check "deleting a note cascades its cards" \
  "$(sqlite3 "$db" "SELECT COUNT(*) FROM cards WHERE note_id = 1;")" 0

sqlite3 "$db" <<'SQL'
INSERT INTO notes (id, deck_id, note_type_id, fields_json, tags)
VALUES (2, 1, 1, '{"expression":"会議","meaning":"cuộc họp"}', '[]');
INSERT INTO cards (id, note_id, template_idx, due, state) VALUES (3, 2, 0, 0, 0);
PRAGMA foreign_keys = ON;
DELETE FROM decks WHERE id = 1;
SQL
check "deleting a deck cascades its notes" \
  "$(sqlite3 "$db" "SELECT COUNT(*) FROM notes WHERE deck_id = 1;")" 0
check "deleting a deck cascades its cards" \
  "$(sqlite3 "$db" "SELECT COUNT(*) FROM cards WHERE note_id = 2;")" 0

echo "PASS notes-schema: migration 2 seeds note types once, cards unique, cascades work"
