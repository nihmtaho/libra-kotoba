import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DECK_FORMAT,
  DECK_VERSION,
  deckToJson,
  mapCsvRows,
  notesToCsv,
  parseCsv,
  validateDeckJson,
} from './deck-io.ts';
import type { Deck, Note, NoteFields, NoteType } from '../db/types.ts';

const NOTE_TYPE: NoteType = {
  id: 1,
  name: 'Japanese Phrase',
  language: 'ja',
  fields: [
    { key: 'expression', label: 'Biểu thức', kind: 'text', required: true },
    { key: 'reading', label: 'Cách đọc', kind: 'text', required: true },
    { key: 'furigana', label: 'Furigana', kind: 'furigana' },
    { key: 'meaning', label: 'Nghĩa (VI)', kind: 'textarea', required: true },
    { key: 'example', label: 'Ví dụ (JP)', kind: 'textarea' },
    { key: 'audio', label: 'Audio', kind: 'media', media: 'audio' },
    { key: 'image', label: 'Hình ảnh', kind: 'media', media: 'image' },
  ],
  templates: [],
};

const DECK: Deck = {
  id: 1,
  name: 'Kanji',
  language: 'ja',
  glyph: '漢',
  description: 'Bộ thẻ thử',
  parentId: null,
  config: { newPerDay: 20, reviewsPerDay: 100, desiredRetention: 0.9 },
};

function note(id: number, fields: NoteFields, tags: string[] = []): Note {
  return {
    id,
    deckId: 1,
    noteTypeId: 1,
    fields,
    tags,
    status: 'new',
    createdAt: 0,
    updatedAt: 0,
  };
}

test('deckToJson writes the documented shape and survives validation', () => {
  const notes = [
    note(1, { expression: '旅行', reading: 'りょこう', meaning: 'du lịch' }, ['n5']),
  ];
  const json = deckToJson(DECK, notes);

  assert.equal(json.format, DECK_FORMAT);
  assert.equal(json.version, DECK_VERSION);
  assert.deepEqual(json.deck, {
    name: 'Kanji',
    language: 'ja',
    glyph: '漢',
    description: 'Bộ thẻ thử',
  });
  assert.deepEqual(json.notes, [
    { fields: { expression: '旅行', reading: 'りょこう', meaning: 'du lịch' }, tags: ['n5'] },
  ]);
  assert.deepEqual(validateDeckJson(json), json);
});

test('validateDeckJson rejects a wrong format, version, deck or note fields', () => {
  const json = deckToJson(DECK, [note(1, { expression: '旅行' })]);

  assert.equal(validateDeckJson({ ...json, format: 'other-deck' }), null);
  assert.equal(validateDeckJson({ ...json, version: 2 }), null);
  assert.equal(validateDeckJson({ ...json, deck: { ...json.deck, language: 'fr' } }), null);
  assert.equal(validateDeckJson({ ...json, notes: [{ fields: null, tags: [] }] }), null);
  assert.equal(validateDeckJson({ ...json, notes: [{ fields: [], tags: [] }] }), null);
  assert.equal(validateDeckJson({ ...json, notes: [{ fields: {} }] }), null);

  const withoutDeck = { ...json } as Record<string, unknown>;
  delete withoutDeck.deck;
  assert.equal(validateDeckJson(withoutDeck), null);

  const withoutNotes = { ...json } as Record<string, unknown>;
  delete withoutNotes.notes;
  assert.equal(validateDeckJson(withoutNotes), null);
});

test('notesToCsv quotes commas, quotes and newlines and omits media fields', () => {
  const csv = notesToCsv(NOTE_TYPE, [
    note(1, {
      expression: 'a,b',
      reading: 'he said "hi"',
      meaning: 'line1\nline2',
    }, ['n5', 'giao tiếp']),
  ]);

  assert.match(csv, /"a,b"/);
  assert.match(csv, /"he said ""hi"""/);
  assert.match(csv, /"line1\nline2"/);
  assert.ok(!csv.includes('Audio'));
  assert.ok(!csv.includes('Hình ảnh'));

  const rows = parseCsv(csv);
  assert.deepEqual(rows[0], [
    'Biểu thức',
    'Cách đọc',
    'Furigana',
    'Nghĩa (VI)',
    'Ví dụ (JP)',
    'tags',
  ]);
  assert.deepEqual(rows[1], ['a,b', 'he said "hi"', '', 'line1\nline2', '', 'n5|giao tiếp']);
});

test('parseCsv handles CRLF, escaped quotes and newlines inside quotes', () => {
  assert.deepEqual(
    parseCsv('a,"b,c"\r\n"d""e",f\n"g\nh",i'),
    [
      ['a', 'b,c'],
      ['d"e', 'f'],
      ['g\nh', 'i'],
    ],
  );
  assert.deepEqual(parseCsv('a,b\n'), [['a', 'b']]);
});

test('CSV export then parse then map round-trips the notes', () => {
  const notes = [
    note(1, {
      expression: '旅行',
      reading: 'りょこう',
      meaning: 'du lịch',
      example: '旅行, "準備"\nします。',
    }, ['n5', 'du lịch']),
    note(2, {
      expression: '準備',
      reading: 'じゅんび',
      meaning: 'chuẩn bị',
    }),
  ];

  const result = mapCsvRows(parseCsv(notesToCsv(NOTE_TYPE, notes)), NOTE_TYPE);
  if ('error' in result) assert.fail(result.error);

  assert.deepEqual(result.notes, [
    {
      fields: {
        expression: '旅行',
        reading: 'りょこう',
        furigana: '',
        meaning: 'du lịch',
        example: '旅行, "準備"\nします。',
      },
      tags: ['n5', 'du lịch'],
    },
    {
      fields: {
        expression: '準備',
        reading: 'じゅんび',
        furigana: '',
        meaning: 'chuẩn bị',
        example: '',
      },
      tags: [],
    },
  ]);
  assert.deepEqual(result.errors, []);
});

test('mapCsvRows matches headers by label case-insensitively and by key', () => {
  const byLabel = mapCsvRows([
    ['BIỂU THỨC', 'Cách đọc', 'Nghĩa (VI)', 'Ghi chú'],
    ['旅行', 'りょこう', 'du lịch', 'bỏ qua'],
  ], NOTE_TYPE);
  if ('error' in byLabel) assert.fail(byLabel.error);
  assert.deepEqual(byLabel.notes[0].fields, {
    expression: '旅行',
    reading: 'りょこう',
    meaning: 'du lịch',
  });
  assert.ok(!('Ghi chú' in byLabel.notes[0].fields));

  const byKey = mapCsvRows([
    ['expression', 'reading', 'meaning', 'tags'],
    ['準備', 'じゅんび', 'chuẩn bị', ' n5 | Giao tiếp '],
  ], NOTE_TYPE);
  if ('error' in byKey) assert.fail(byKey.error);
  assert.deepEqual(byKey.notes[0].fields.expression, '準備');
  assert.deepEqual(byKey.notes[0].tags, ['n5', 'Giao tiếp']);
});

test('mapCsvRows reports rows missing a required field', () => {
  const result = mapCsvRows([
    ['Biểu thức', 'Cách đọc', 'Nghĩa (VI)', 'tags'],
    ['旅行', '', 'du lịch', 'n5'],
    ['準備', 'じゅんび', 'chuẩn bị', ''],
    ['', 'x', '', ''],
  ], NOTE_TYPE);
  if ('error' in result) assert.fail(result.error);

  assert.deepEqual(result.errors, [2, 4]);
  assert.equal(result.notes.length, 3);
});

test('mapCsvRows rejects a file whose required column is absent', () => {
  const result = mapCsvRows([
    ['Biểu thức', 'Nghĩa (VI)'],
    ['旅行', 'du lịch'],
  ], NOTE_TYPE);

  assert.ok('error' in result);
  if ('error' in result) assert.match(result.error, /Cách đọc/);
});

test('mapCsvRows rejects an empty file and accepts a header-only file', () => {
  const empty = mapCsvRows([], NOTE_TYPE);
  assert.ok('error' in empty);

  const headerOnly = mapCsvRows(parseCsv(notesToCsv(NOTE_TYPE, [])), NOTE_TYPE);
  if ('error' in headerOnly) assert.fail(headerOnly.error);
  assert.deepEqual(headerOnly.notes, []);
  assert.deepEqual(headerOnly.errors, []);
});

test('deck JSON omits media refs and rejects them on import', () => {
  const json = deckToJson(DECK, [
    note(1, { expression: '準備', image: { mediaId: 9 } } as NoteFields),
  ]);
  assert.deepEqual(json.notes[0].fields, { expression: '準備' });

  const withMedia = {
    ...json,
    notes: [{ fields: { expression: '準備', image: { mediaId: 9 } }, tags: [] }],
  };
  assert.equal(validateDeckJson(withMedia), null);
});
