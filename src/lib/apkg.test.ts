import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inferLanguage,
  mapAnkiDecks,
  mapAnkiModel,
  mapAnkiNote,
  slugFieldName,
  splitAnkiTags,
  stripHtml,
} from './apkg.ts';
import type { AnkiModel } from './apkg.ts';

const MODEL: AnkiModel = {
  id: 1,
  name: 'Basic',
  flds: [
    { name: 'Front', ord: 0 },
    { name: 'Back', ord: 1 },
  ],
  tmpls: [
    {
      name: 'Card 1',
      qfmt: '{{Front}}',
      afmt: '{{FrontSide}}<hr>{{Back}}',
    },
  ],
};

test('stripHtml removes tags, keeps text and decodes entities', () => {
  assert.equal(
    stripHtml('<div>Hello <b>world</b>&nbsp;&amp; friends</div>'),
    'Hello world & friends',
  );
  assert.equal(stripHtml('line1<br>line2<br />line3'), 'line1\nline2\nline3');
  assert.equal(stripHtml('<p>a</p><p>b</p>'), 'a\nb');
  assert.equal(stripHtml('&lt;tag&gt; &quot;q&quot; &#39;s&#39;'), '<tag> "q" \'s\'');
});

test('stripHtml collapses excess blank lines', () => {
  assert.equal(stripHtml('a<br><br><br><br>b'), 'a\n\nb');
});

test('inferLanguage detects kana and kanji, otherwise English', () => {
  assert.equal(inferLanguage(['こんにちは']), 'ja');
  assert.equal(inferLanguage(['漢字']), 'ja');
  assert.equal(inferLanguage(['hello', 'world']), 'en');
  assert.equal(inferLanguage([]), 'en');
});

test('slugFieldName makes a stable lowercase key', () => {
  assert.equal(slugFieldName('Front'), 'front');
  assert.equal(slugFieldName('Example Translation'), 'example_translation');
});

test('mapAnkiModel maps fields and a template with requires', () => {
  const mapped = mapAnkiModel(MODEL, 'ja');
  assert.ok(mapped);
  assert.equal(mapped.name, 'Basic');
  assert.equal(mapped.language, 'ja');
  assert.deepEqual(mapped.fields, [
    { key: 'front', label: 'Front', kind: 'text', required: false, role: 'primary' },
    { key: 'back', label: 'Back', kind: 'textarea', required: false, role: 'meaning' },
  ]);
  assert.deepEqual(mapped.templates, [
    {
      key: 'basic-0',
      name: 'Card 1',
      requires: ['front', 'back'],
      front: '{{Front}}',
      back: '{{FrontSide}}\n{{Back}}',
    },
  ]);
});

test('mapAnkiModel ignores FrontSide, Tags, Type and unknown fields', () => {
  const mapped = mapAnkiModel(
    {
      ...MODEL,
      tmpls: [
        {
          name: 'Card 1',
          qfmt: '{{Front}}{{Tags}}{{Type}}{{FrontSide}}{{Missing}}',
          afmt: '{{Back}}',
        },
      ],
    },
    'en',
  );

  assert.ok(mapped);
  assert.deepEqual(mapped.templates[0].requires, ['front', 'back']);
});

test('mapAnkiModel returns null when fields or templates are missing', () => {
  assert.equal(mapAnkiModel({ ...MODEL, flds: [] }, 'ja'), null);
  assert.equal(mapAnkiModel({ ...MODEL, tmpls: [] }, 'ja'), null);
});

test('mapAnkiNote splits flds on \\x1f, trims and drops empties', () => {
  const mapped = mapAnkiModel(MODEL, 'ja');
  assert.ok(mapped);

  assert.deepEqual(mapAnkiNote(' 旅行 \x1f du lịch ', mapped.fields), {
    front: '旅行',
    back: 'du lịch',
  });
  assert.deepEqual(mapAnkiNote('旅行\x1f', mapped.fields), { front: '旅行' });
});

test('splitAnkiTags lowercases, dedupes and drops empties', () => {
  assert.deepEqual(splitAnkiTags('  N5   Grammar  n5 '), ['n5', 'grammar']);
});

test('mapAnkiDecks keeps the :: hierarchy as parent keys', () => {
  const raw = JSON.stringify({
    '1': { id: 1, name: 'JLPT' },
    '2': { id: 2, name: 'JLPT::N5' },
    '3': { id: 3, name: 'JLPT::N5::Kanji' },
    '4': { id: 4, name: 'Travel' },
  });

  assert.deepEqual(mapAnkiDecks(raw), [
    { key: 'JLPT', name: 'JLPT', parentKey: null },
    { key: 'JLPT::N5', name: 'N5', parentKey: 'JLPT' },
    { key: 'JLPT::N5::Kanji', name: 'Kanji', parentKey: 'JLPT::N5' },
    { key: 'Travel', name: 'Travel', parentKey: null },
  ]);
});

test('mapAnkiDecks tolerates invalid JSON', () => {
  assert.deepEqual(mapAnkiDecks('not json'), []);
});
