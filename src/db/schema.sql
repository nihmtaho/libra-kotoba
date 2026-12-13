-- Target schema for the SQLite/OPFS adapter. The memory adapter currently
-- implements the Deck/DeckStats subset used by the app shell.

CREATE TABLE IF NOT EXISTS decks (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  language TEXT NOT NULL,
  glyph TEXT,
  description TEXT,
  parent_id INTEGER REFERENCES decks(id),
  config_json TEXT,
  created_at INTEGER,
  updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS note_types (
  id INTEGER PRIMARY KEY,
  name TEXT,
  language TEXT,
  fields_json TEXT,
  templates_json TEXT
);

CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY,
  deck_id INTEGER REFERENCES decks(id) ON DELETE CASCADE,
  note_type_id INTEGER REFERENCES note_types(id),
  fields_json TEXT NOT NULL,
  tags TEXT,
  created_at INTEGER,
  updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS cards (
  id INTEGER PRIMARY KEY,
  note_id INTEGER REFERENCES notes(id) ON DELETE CASCADE,
  template_idx INTEGER,
  due INTEGER,
  stability REAL,
  difficulty REAL,
  reps INTEGER,
  lapses INTEGER,
  state INTEGER,
  last_review INTEGER
);

CREATE INDEX IF NOT EXISTS idx_cards_due ON cards(due);

CREATE TABLE IF NOT EXISTS review_logs (
  id INTEGER PRIMARY KEY,
  card_id INTEGER REFERENCES cards(id) ON DELETE CASCADE,
  mode TEXT,
  rating INTEGER,
  reviewed_at INTEGER,
  elapsed_ms INTEGER
);

CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY,
  filename TEXT,
  mime TEXT,
  data BLOB
);

CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT
);

INSERT INTO meta (key, value) VALUES ('schema_version', '1')
  ON CONFLICT(key) DO NOTHING;
