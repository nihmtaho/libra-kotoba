#!/bin/sh
# Fixture for src/db/srs.sql: migration 3 adds FSRS columns without losing cards.
# Silent on setup; one PASS line per assertion; exit 1 on the first mismatch.
set -eu
command -v sqlite3 >/dev/null 2>&1 ||
  { echo "FAIL sqlite3 not found; install sqlite3 to run this check" >&2; exit 1; }
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
schema="$root/src/db/schema.sql"
notes_sql="$root/src/db/notes.sql"
srs_sql="$root/src/db/srs.sql"
[ -f "$schema" ] || { echo "FAIL missing $schema" >&2; exit 1; }
[ -f "$notes_sql" ] || { echo "FAIL missing $notes_sql" >&2; exit 1; }
[ -f "$srs_sql" ] || { echo "FAIL missing $srs_sql" >&2; exit 1; }
tmp=$(mktemp -d "${TMPDIR:-/tmp}/srs-schema.XXXXXX")
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
db="$tmp/srs.db"
check() {
  [ "$2" = "$3" ] || { echo "FAIL $1: expected $3, got $2" >&2; exit 1; }
  echo "PASS $1 = $2"
}
# Fresh database goes 1 -> 2 -> 3; migration 3 runs once (ALTER is not idempotent).
sqlite3 "$db" <"$schema"
sqlite3 "$db" <"$notes_sql"
sqlite3 "$db" <"$srs_sql"
check "meta.schema_version after migration 3" \
  "$(sqlite3 "$db" "SELECT value FROM meta WHERE key = 'schema_version';")" 3
check "elapsed_days column default" \
  "$(sqlite3 "$db" "SELECT dflt_value FROM pragma_table_info('cards') WHERE name = 'elapsed_days';")" 0
check "scheduled_days column default" \
  "$(sqlite3 "$db" "SELECT dflt_value FROM pragma_table_info('cards') WHERE name = 'scheduled_days';")" 0
# A card inserted after migration 3 gets both new columns at 0.
sqlite3 "$db" <<'SQL'
INSERT INTO decks (id, name, language) VALUES (1, 'Fixture', 'ja');
INSERT INTO notes (id, deck_id, note_type_id, fields_json, tags)
VALUES (1, 1, 1, '{"expression":"準備","meaning":"chuẩn bị"}', '[]');
INSERT INTO cards (id, note_id, template_idx, due, state) VALUES (1, 1, 0, 0, 0);
SQL
check "new card elapsed_days defaults to 0" \
  "$(sqlite3 "$db" "SELECT elapsed_days FROM cards WHERE id = 1;")" 0
check "new card scheduled_days defaults to 0" \
  "$(sqlite3 "$db" "SELECT scheduled_days FROM cards WHERE id = 1;")" 0
check "idx_cards_due still exists" \
  "$(sqlite3 "$db" "SELECT COUNT(*) FROM sqlite_master WHERE type = 'index' AND name = 'idx_cards_due';")" 1
plan=$(sqlite3 "$db" "EXPLAIN QUERY PLAN SELECT id FROM cards WHERE state != 0 AND due <= 1000000 ORDER BY due;")
case "$plan" in
  *idx_cards_due*) echo "PASS due query uses idx_cards_due" ;;
  *) echo "FAIL due query does not use idx_cards_due: $plan" >&2; exit 1 ;;
esac
# Upgrade path: an existing version-2 database keeps its card and gets 0/0.
upgrade="$tmp/upgrade.db"
sqlite3 "$upgrade" <"$schema"
sqlite3 "$upgrade" <"$notes_sql"
sqlite3 "$upgrade" <<'SQL'
INSERT INTO decks (id, name, language) VALUES (9, 'Old deck', 'en');
INSERT INTO notes (id, deck_id, note_type_id, fields_json, tags)
VALUES (9, 9, 2, '{"phrase":"hello","meaning":"xin chào"}', '[]');
INSERT INTO cards (id, note_id, template_idx, due, stability, difficulty, reps, lapses, state, last_review)
VALUES (9, 9, 0, 1234, 1.5, 4.2, 3, 1, 2, 1000);
SQL
check "version-2 card survives the upgrade" \
  "$(sqlite3 "$upgrade" "SELECT COUNT(*) FROM cards WHERE id = 9;")" 1
sqlite3 "$upgrade" <"$srs_sql"
check "upgrade sets schema_version" \
  "$(sqlite3 "$upgrade" "SELECT value FROM meta WHERE key = 'schema_version';")" 3
check "upgraded card elapsed_days defaults to 0" \
  "$(sqlite3 "$upgrade" "SELECT elapsed_days FROM cards WHERE id = 9;")" 0
check "upgraded card scheduled_days defaults to 0" \
  "$(sqlite3 "$upgrade" "SELECT scheduled_days FROM cards WHERE id = 9;")" 0
check "upgraded card keeps its due" \
  "$(sqlite3 "$upgrade" "SELECT due FROM cards WHERE id = 9;")" 1234
check "upgraded card keeps its review state" \
  "$(sqlite3 "$upgrade" "SELECT state FROM cards WHERE id = 9;")" 2
echo "PASS srs-schema: migration 3 adds defaults, keeps version-2 cards, due index works"
