#!/bin/sh
# Fixture for src/db/queries/deck-stats.sql: schema idempotency + recursive stats.
# Silent on setup; one PASS line per assertion; exit 1 on the first mismatch.
set -eu

command -v sqlite3 >/dev/null 2>&1 ||
  { echo "FAIL sqlite3 not found; install sqlite3 to run this check" >&2; exit 1; }

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
schema="$root/src/db/schema.sql"
query_file="$root/src/db/queries/deck-stats.sql"
library_file="$root/src/db/queries/library-totals.sql"
[ -f "$schema" ] || { echo "FAIL missing $schema" >&2; exit 1; }
[ -f "$query_file" ] || { echo "FAIL missing $query_file" >&2; exit 1; }
[ -f "$library_file" ] || { echo "FAIL missing $library_file" >&2; exit 1; }

tmp=$(mktemp -d "${TMPDIR:-/tmp}/deck-stats.XXXXXX")
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
db="$tmp/deck-stats.db"

check() {
  [ "$2" = "$3" ] || { echo "FAIL $1: expected $3, got $2" >&2; exit 1; }
  echo "PASS $1 = $2"
}

# Twice: proves the schema can run on an existing database.
sqlite3 "$db" <"$schema"
sqlite3 "$db" <"$schema"
check "meta.schema_version after two schema runs" \
  "$(sqlite3 "$db" "SELECT value FROM meta WHERE key = 'schema_version';")" 1

sqlite3 "$db" <<'SQL'
INSERT INTO note_types (id, name, language, fields_json, templates_json)
VALUES (1, 'Basic', 'en', '["Front","Back"]', '[]');

INSERT INTO decks (id, name, language, parent_id) VALUES
  (1, 'Parent', 'en', NULL),
  (2, 'Child', 'en', 1),
  (3, 'Grandchild', 'en', 2);

-- Parent: own note with new, due (1000 <= now) and not-due (9000 > now) cards.
INSERT INTO notes (id, deck_id, note_type_id, fields_json) VALUES (1, 1, 1, '{}');
INSERT INTO cards (id, note_id, due, state) VALUES
  (1, 1, 0, 0),
  (2, 1, 1000, 2),
  (3, 1, 9000, 2);
-- Child: own note with one new and one due card.
INSERT INTO notes (id, deck_id, note_type_id, fields_json) VALUES (2, 2, 1, '{}');
INSERT INTO cards (id, note_id, due, state) VALUES
  (4, 2, 0, 0),
  (5, 2, 4000, 1);
-- Grandchild: two own notes; one card due exactly at now, one not due.
INSERT INTO notes (id, deck_id, note_type_id, fields_json) VALUES
  (3, 3, 1, '{}'),
  (4, 3, 1, '{}');
INSERT INTO cards (id, note_id, due, state) VALUES
  (6, 3, 0, 0),
  (7, 4, 5000, 3),
  (8, 4, 6000, 3);
SQL

now=5000
query=$(sed "s/?/$now/" "$query_file")
query=${query%;} # embedded as a subquery
stat_value() {
  sqlite3 "$db" "SELECT $2 FROM ($query) WHERE deck_id = $1;"
}

parent_own_notes=1 parent_own_new=1 parent_own_due=1
child_own_notes=1 child_own_new=1 child_own_due=1
grandchild_own_notes=2 grandchild_own_new=1 grandchild_own_due=1

g=$(stat_value 3 total_notes)
check "grandchild total_notes" "$g" "$grandchild_own_notes"
c=$(stat_value 2 total_notes)
check "child total_notes = own + grandchild" "$c" "$((child_own_notes + g))"
p=$(stat_value 1 total_notes)
check "parent total_notes = own + child" "$p" "$((parent_own_notes + c))"

g=$(stat_value 3 new_count)
check "grandchild new_count" "$g" "$grandchild_own_new"
c=$(stat_value 2 new_count)
check "child new_count = own + grandchild" "$c" "$((child_own_new + g))"
p=$(stat_value 1 new_count)
check "parent new_count = own + child" "$p" "$((parent_own_new + c))"

g=$(stat_value 3 due_count)
check "grandchild due_count" "$g" "$grandchild_own_due"
c=$(stat_value 2 due_count)
check "child due_count = own + grandchild" "$c" "$((child_own_due + g))"
p=$(stat_value 1 due_count)
check "parent due_count = own + child" "$p" "$((parent_own_due + c))"

# Library totals use one flat query; they must equal the root deck's aggregate stats.
library=$(sed "s/?/$now/" "$library_file" | sed 's/;$//')
library_value() {
  sqlite3 "$db" "SELECT $1 FROM ($library);"
}
check "library deck_count" "$(library_value deck_count)" 3
root_notes=$(stat_value 1 total_notes)
check "library total_notes = root deck stats" "$(library_value total_notes)" "$root_notes"

root_new=$(stat_value 1 new_count)
check "library new_count = root deck stats" "$(library_value new_count)" "$root_new"
root_due=$(stat_value 1 due_count)
check "library due_count = root deck stats" "$(library_value due_count)" "$root_due"

echo "PASS deck-stats: schema idempotent, parent/child/grandchild stats aggregate correctly"
