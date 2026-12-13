import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applicableTemplates,
  autoCloze,
  collectMediaIds,
  filterNotes,
  mergeFields,
  normalizeSearch,
  normalizeTags,
  noteStatus,
  parseFurigana,
  planCardSync,
  removedMediaIds,
  renderTemplate,
} from './notes.ts';
import type { Note, NoteType } from '../db/types.ts';

test('normalizeSearch ignores case, punctuation, spaces and full-width forms', () => {
  assert.equal(normalizeSearch('  Chuẩn, Bị！ '), 'chuẩnbị');
  assert.equal(normalizeSearch('ＡＢＣ　１２３'), 'abc123');
  assert.equal(normalizeSearch('旅行の準備。'), '旅行の準備');
  assert.equal(normalizeSearch(''), '');
});

test('normalizeTags trims, lowercases and dedupes', () => {
  assert.deepEqual(
    normalizeTags(' N5, giao tiếp ,n5, Công việc '),
    ['n5', 'giao tiếp', 'công việc'],
  );
  assert.deepEqual(normalizeTags(' , , '), []);
});

test('autoCloze wraps the first expression only when cloze is empty', () => {
  assert.equal(
    autoCloze('準備', '旅行の準備をします。', ''),
    '旅行の{{c1::準備}}をします。',
  );
  assert.equal(
    autoCloze('準備', '準備と準備', ''),
    '{{c1::準備}}と準備',
  );
  assert.equal(autoCloze('準備', '旅行の準備', '{{c1::旅行}}'), '{{c1::旅行}}');
  assert.equal(autoCloze('準備', '勉強します。', ''), '');
  assert.equal(autoCloze('準備', '', ''), '');
});

test('mergeFields keeps unknown legacy keys', () => {
  assert.deepEqual(
    mergeFields(
      { expression: '準備', legacy: 'giữ lại', media: { mediaId: 2 } },
      { expression: '準備する' },
    ),
    { expression: '準備する', legacy: 'giữ lại', media: { mediaId: 2 } },
  );
});

test('parseFurigana turns Anki syntax into ruby segments', () => {
  assert.deepEqual(parseFurigana('準備[じゅんび]をします'), [
    { text: '準備', reading: 'じゅんび' },
    { text: 'をします' },
  ]);
  assert.deepEqual(parseFurigana('A 漢字[かんじ] B'), [
    { text: 'A ' },
    { text: '漢字', reading: 'かんじ' },
    { text: ' B' },
  ]);
  assert.deepEqual(parseFurigana('準備['), [{ text: '準備[' }]);
  assert.deepEqual(parseFurigana(''), []);
});

test('renderTemplate splits text, field and media tokens and drops missing fields', () => {
  const fields = {
    expression: '準備',
    reading: 'じゅんび',
    meaning: 'Chuẩn bị',
    audio: { mediaId: 7 },
  };

  assert.deepEqual(
    renderTemplate('{{expression}}\n{{reading}}\n{{meaning}}\n{{example}}', fields),
    [
      { kind: 'field', key: 'expression', value: '準備' },
      { kind: 'text', text: '\n' },
      { kind: 'field', key: 'reading', value: 'じゅんび' },
      { kind: 'text', text: '\n' },
      { kind: 'field', key: 'meaning', value: 'Chuẩn bị' },
      { kind: 'text', text: '\n' },
    ],
  );
  assert.deepEqual(
    renderTemplate('{{audio}} {{missing}}', fields),
    [
      { kind: 'media', key: 'audio', mediaId: 7 },
      { kind: 'text', text: ' ' },
    ],
  );
  assert.deepEqual(renderTemplate('{{expression}}', {}), []);
});

test('applicableTemplates requires every field and counts media refs', () => {
  const templates = [
    { key: 'recognition', name: 'Nhật → Việt', requires: ['expression', 'meaning'], front: '', back: '' },
    { key: 'listening', name: 'Nghe → Hiểu', requires: ['audio', 'expression', 'meaning'], front: '', back: '' },
    { key: 'cloze', name: 'Cloze', requires: ['cloze'], front: '', back: '' },
    { key: 'dialogue', name: 'Tình huống', requires: ['dialogue'], front: '', back: '' },
  ];
  const fields = {
    expression: '準備',
    meaning: 'chuẩn bị',
    cloze: '{{c1::準備}}',
    audio: { mediaId: 9 },
    dialogue: '',
  };

  assert.deepEqual(applicableTemplates(fields, templates), [0, 1, 2]);
  assert.deepEqual(applicableTemplates({ expression: '準備' }, templates), []);
  assert.deepEqual(applicableTemplates({ expression: '準備', meaning: '', cloze: '' }, templates), []);
});

test('planCardSync adds missing cards and removes only unreviewed cards', () => {
  const existing = [
    { templateIdx: 0, reps: 3, lastReview: 123 },
    { templateIdx: 1, reps: 0, lastReview: null },
    { templateIdx: 2, reps: 0, lastReview: null },
  ];
  assert.deepEqual(planCardSync(existing, [1, 3]), { add: [3], remove: [2] });
  assert.deepEqual(planCardSync([], [0, 1]), { add: [0, 1], remove: [] });
  assert.deepEqual(
    planCardSync([{ templateIdx: 0, reps: 2, lastReview: 5 }], []),
    { add: [], remove: [] },
    'a reviewed card is kept even when its template is no longer applicable',
  );
  assert.deepEqual(
    planCardSync([{ templateIdx: 0, reps: 0, lastReview: 5 }], []),
    { add: [], remove: [] },
    'a card with a review timestamp is never removed',
  );
});
test('noteStatus uses the least mature card state', () => {
  assert.equal(noteStatus([]), 'new');
  assert.equal(noteStatus([0]), 'new');
  assert.equal(noteStatus([0, 2]), 'new');
  assert.equal(noteStatus([1, 2]), 'learning');
  assert.equal(noteStatus([1, 3]), 'relearning');
  assert.equal(noteStatus([2]), 'review');
  assert.equal(noteStatus([2, 3]), 'relearning');
});

test('collectMediaIds keeps valid refs once and ignores text', () => {
  assert.deepEqual(
    collectMediaIds({
      expression: '準備',
      audio: { mediaId: 3 },
      image: { mediaId: 3 },
      second: { mediaId: 7 },
    }),
    [3, 7],
  );
  assert.deepEqual(collectMediaIds({ expression: '準備' }), []);
});

test('removedMediaIds returns only refs dropped from the note', () => {
  assert.deepEqual(
    removedMediaIds(
      { expression: '準備', audio: { mediaId: 3 }, image: { mediaId: 7 } },
      { expression: '準備', audio: { mediaId: 3 } },
    ),
    [7],
  );
  assert.deepEqual(
    removedMediaIds({ audio: { mediaId: 3 } }, { audio: { mediaId: 4 } }),
    [3],
  );
  assert.deepEqual(removedMediaIds({ expression: '準備' }, { expression: '準備' }), []);
});

const filterNoteType: Pick<NoteType, 'fields'> = {
  fields: [
    { key: 'expression', label: 'Biểu thức', kind: 'text', searchable: true },
    { key: 'reading', label: 'Cách đọc', kind: 'text', searchable: true },
    { key: 'meaning', label: 'Nghĩa (VI)', kind: 'text', searchable: true },
    { key: 'furigana', label: 'Furigana', kind: 'furigana' },
  ],
};

function filterNote(
  id: number,
  fields: Note['fields'],
  tags: string[],
  status: Note['status'],
): Note {
  return {
    id,
    deckId: 1,
    noteTypeId: 1,
    fields,
    tags,
    status,
    createdAt: 0,
    updatedAt: 0,
  };
}

test('filterNotes searches searchable fields and tags ignoring case and punctuation', () => {
  const notes = [
    filterNote(1, { expression: '準備', reading: 'じゅんび', meaning: 'Chuẩn bị', furigana: 'X' }, ['n5'], 'new'),
    filterNote(2, { expression: '会議', reading: 'かいぎ', meaning: 'Cuộc họp', furigana: 'Y' }, ['công việc'], 'review'),
  ];

  assert.deepEqual(
    filterNotes(notes, filterNoteType, { query: 'CHUẨN BỊ', tag: null, status: 'all' }).map((note) => note.id),
    [1],
  );
  assert.deepEqual(
    filterNotes(notes, filterNoteType, { query: '準備。', tag: null, status: 'all' }).map((note) => note.id),
    [1],
  );
  assert.deepEqual(
    filterNotes(notes, filterNoteType, { query: 'かいぎ', tag: null, status: 'all' }).map((note) => note.id),
    [2],
  );
  assert.deepEqual(
    filterNotes(notes, filterNoteType, { query: 'công việc', tag: null, status: 'all' }).map((note) => note.id),
    [2],
  );
  assert.deepEqual(
    filterNotes(notes, filterNoteType, { query: 'x', tag: null, status: 'all' }),
    [],
    'non-searchable field must not match',
  );
});

test('filterNotes applies tag and status filters together', () => {
  const notes = [
    filterNote(1, { expression: '準備' }, ['n5'], 'new'),
    filterNote(2, { expression: '会議' }, ['n5'], 'review'),
    filterNote(3, { expression: '旅行' }, ['công việc'], 'new'),
  ];

  assert.deepEqual(
    filterNotes(notes, filterNoteType, { query: '', tag: 'n5', status: 'all' }).map((note) => note.id),
    [1, 2],
  );
  assert.deepEqual(
    filterNotes(notes, filterNoteType, { query: '', tag: null, status: 'new' }).map((note) => note.id),
    [1, 3],
  );
  assert.deepEqual(
    filterNotes(notes, filterNoteType, { query: '', tag: 'n5', status: 'review' }).map((note) => note.id),
    [2],
  );
  assert.deepEqual(
    filterNotes(notes, filterNoteType, { query: '', tag: 'missing', status: 'all' }),
    [],
  );
});
