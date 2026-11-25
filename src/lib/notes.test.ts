import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applicableTemplates,
  autoCloze,
  collectMediaIds,
  mergeFields,
  normalizeSearch,
  normalizeTags,
  noteStatus,
  parseFurigana,
} from './notes.ts';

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
