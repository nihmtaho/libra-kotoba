import test from 'node:test';
import assert from 'node:assert/strict';
import { Rating } from 'ts-fsrs';
import {
  buildChoices,
  checkCloze,
  clozeRating,
  parseCloze,
  renderCloze,
} from './cloze.ts';

const SENTENCE = '旅行の{{c1::準備}}をします。';
const PARTS = { before: '旅行の', answer: '準備', after: 'をします。' };

test('parseCloze splits one cloze into before, answer and after', () => {
  assert.deepEqual(parseCloze(SENTENCE), PARTS);
});

test('renderCloze writes the blank or the filled answer', () => {
  const parts = parseCloze(SENTENCE);
  assert.ok(parts);
  assert.equal(renderCloze(parts, false), '旅行の____をします。');
  assert.equal(renderCloze(parts, true), '旅行の準備をします。');
});

test('parseCloze rejects malformed, empty and multiple cloze markers', () => {
  assert.equal(parseCloze('旅行の準備をします。'), null);
  assert.equal(parseCloze('{{c1::}}'), null);
  assert.equal(parseCloze('{{c1::   }}'), null);
  assert.equal(parseCloze('{{c2::準備}}'), null);
  assert.equal(parseCloze('{{c1::準備}}{{c1::旅行}}'), null);
  assert.equal(parseCloze('{{c1::{{c1::準備}}}}'), null);
  assert.equal(parseCloze('{{c1::準備}'), null);
});

test('checkCloze accepts kanji or kana for Japanese', () => {
  assert.equal(checkCloze('準備', '準備', 'じゅんび', 'ja'), true);
  assert.equal(checkCloze('じゅんび', '準備', 'じゅんび', 'ja'), true);
  assert.equal(checkCloze(' 準備 ', '準備', 'じゅんび', 'ja'), true);
  assert.equal(checkCloze('じゆんび', '準備', 'じゅんび', 'ja'), false);
  assert.equal(checkCloze('', '準備', 'じゅんび', 'ja'), false);
  assert.equal(checkCloze('   ', '準備', 'じゅんび', 'ja'), false);
});

test('checkCloze ignores English case and rejects empty input', () => {
  assert.equal(checkCloze('Good Morning', 'Good morning', 'Good morning', 'en'), true);
  assert.equal(checkCloze('GOOD MORNING', 'Good morning', 'Good morning', 'en'), true);
  assert.equal(checkCloze('good evening', 'Good morning', 'Good morning', 'en'), false);
  assert.equal(checkCloze('', 'Good morning', 'Good morning', 'en'), false);
});

test('buildChoices returns the answer plus three distinct distractors', () => {
  const pool = ['旅行', '準備', '出発', '到着', '案内'];
  const choices = buildChoices('準備', pool, 42, 'ja');
  assert.ok(choices);
  assert.equal(choices.length, 4);
  assert.equal(choices.filter((choice) => choice === '準備').length, 1);
  assert.equal(new Set(choices).size, 4);
});

test('buildChoices is stable for the same seed', () => {
  const pool = ['旅行', '準備', '出発', '到着', '案内'];
  assert.deepEqual(
    buildChoices('準備', pool, 42, 'ja'),
    buildChoices('準備', [...pool].reverse(), 42, 'ja'),
  );
});

test('buildChoices dedupes and excludes the correct answer', () => {
  const choices = buildChoices(
    'Good',
    ['good', 'Day', 'day', 'Night', 'Morning', 'Morning'],
    7,
    'en',
  );
  assert.ok(choices);
  assert.equal(choices.length, 4);
  const lowered = choices.map((choice) => choice.toLowerCase());
  assert.equal(lowered.filter((choice) => choice === 'good').length, 1);
  assert.equal(new Set(lowered).size, 4);
});

test('buildChoices returns null when fewer than three distractors exist', () => {
  assert.equal(buildChoices('準備', ['準備', '旅行'], 1, 'ja'), null);
  assert.equal(buildChoices('準備', ['旅行', '旅行', '出発'], 1, 'ja'), null);
  assert.equal(buildChoices('準備', ['準備', '旅行', '出発'], 1, 'ja'), null);
});

test('clozeRating maps correct to Good and wrong to Again', () => {
  assert.equal(clozeRating(true), Rating.Good);
  assert.equal(clozeRating(false), Rating.Again);
});
