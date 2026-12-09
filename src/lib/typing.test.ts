import test from 'node:test';
import assert from 'node:assert/strict';
import { Rating } from 'ts-fsrs';
import {
  buildCells,
  checkTyping,
  matchCells,
  nextHint,
  romajiToKana,
  typingRating,
} from './typing.ts';
import type { TypingAnswer } from './typing.ts';

const JUNBI: TypingAnswer = { expression: '準備', reading: 'じゅんび' };
const ENGLISH: TypingAnswer = { expression: 'Good morning!', reading: 'Good morning!' };

test('romaji table converts PRD combinations to hiragana', () => {
  assert.equal(romajiToKana('junbi'), 'じゅんび');
  assert.equal(romajiToKana('kya'), 'きゃ');
  assert.equal(romajiToKana('gakkou'), 'がっこう');
  assert.equal(romajiToKana('shinbun'), 'しんぶん');
  assert.equal(romajiToKana('n'), 'ん');
  assert.equal(romajiToKana('nn'), 'ん');
  assert.equal(romajiToKana("n'"), 'ん');
  assert.equal(romajiToKana('-'), 'ー');
});

test('romaji conversion passes direct kana through', () => {
  assert.equal(romajiToKana('じゅんび'), 'じゅんび');
  assert.equal(romajiToKana('きゃ'), 'きゃ');
  assert.equal(romajiToKana('ん'), 'ん');
  assert.equal(romajiToKana('ー'), 'ー');
});

test('buildCells splits a Japanese reading into one code point per cell', () => {
  const cells = buildCells(JUNBI, 'ja');
  assert.equal(cells.length, 4);
  assert.deepEqual(cells.map((cell) => cell.char), ['じ', 'ゅ', 'ん', 'び']);
  assert.equal(cells.every((cell) => cell.typeable), true);
});

test('buildCells keeps English spaces and punctuation prefilled', () => {
  const cells = buildCells(ENGLISH, 'en');
  assert.equal(cells.length, 13);
  assert.equal(cells.filter((cell) => cell.typeable).length, 11);
  assert.deepEqual(
    cells.filter((cell) => !cell.typeable).map((cell) => cell.char),
    [' ', '!'],
  );
});

test('matchCells marks correct, typing, wrong and empty states', () => {
  const cells = buildCells(JUNBI, 'ja');
  assert.deepEqual(matchCells(cells, 'じゅんび'), ['correct', 'correct', 'correct', 'correct']);
  assert.deepEqual(matchCells(cells, 'じゅ'), ['correct', 'correct', 'typing', 'empty']);
  assert.deepEqual(matchCells(cells, 'じか'), ['correct', 'wrong', 'empty', 'empty']);
  assert.deepEqual(matchCells(cells, ''), ['empty', 'empty', 'empty', 'empty']);
  assert.deepEqual(matchCells(cells, 'k'), ['typing', 'empty', 'empty', 'empty']);
});

test('matchCells treats prefilled English cells as already correct', () => {
  const cells = buildCells(ENGLISH, 'en');
  const states = matchCells(cells, 'Good morning!');
  assert.equal(states.every((state) => state === 'correct'), true);
});

test('checkTyping free mode accepts expression or reading', () => {
  assert.equal(checkTyping('準備', JUNBI, null, 'ja', 'free'), true);
  assert.equal(checkTyping('じゅんび', JUNBI, null, 'ja', 'free'), true);
  assert.equal(checkTyping(' 準備 ', JUNBI, null, 'ja', 'free'), true);
  assert.equal(checkTyping('じゅんび', JUNBI, '準備', 'ja', 'free'), true);
  assert.equal(checkTyping('かく', JUNBI, null, 'ja', 'free'), false);
  assert.equal(checkTyping('', JUNBI, null, 'ja', 'free'), false);
});

test('checkTyping cells mode compares converted kana with the reading', () => {
  assert.equal(checkTyping('junbi', JUNBI, null, 'ja'), true);
  assert.equal(checkTyping('じゅんび', JUNBI, null, 'ja'), true);
  assert.equal(checkTyping('gakko', JUNBI, null, 'ja'), false);
  assert.equal(checkTyping('', JUNBI, null, 'ja'), false);
});

test('checkTyping English cells and free modes ignore case', () => {
  assert.equal(checkTyping('goodmorning', ENGLISH, null, 'en'), true);
  assert.equal(checkTyping('GOOD MORNING!', ENGLISH, null, 'en', 'free'), true);
  assert.equal(checkTyping('good evening', ENGLISH, null, 'en', 'free'), false);
});

test('typingRating maps result and hint use to a grade', () => {
  assert.equal(typingRating(true, false), Rating.Good);
  assert.equal(typingRating(true, true), Rating.Hard);
  assert.equal(typingRating(false, false), Rating.Again);
  assert.equal(typingRating(false, true), Rating.Again);
});

test('nextHint reveals cells in order and stops at the end', () => {
  const cells = buildCells(JUNBI, 'ja');
  assert.equal(nextHint(cells, 0), 0);
  assert.equal(nextHint(cells, 1), 1);
  assert.equal(nextHint(cells, 3), 3);
  assert.equal(nextHint(cells, 4), null);
  assert.equal(nextHint(cells, 99), null);
});

test('nextHint skips prefilled English cells', () => {
  const cells = buildCells(ENGLISH, 'en');
  assert.equal(nextHint(cells, 0), 0);
  assert.equal(nextHint(cells, 4), 5);
  assert.equal(nextHint(cells, 11), null);
});

test('failure path: empty buffer and a wrong answer score Again', () => {
  const cells = buildCells(JUNBI, 'ja');
  assert.equal(checkTyping('', JUNBI, null, 'ja'), false);
  assert.deepEqual(matchCells(cells, ''), ['empty', 'empty', 'empty', 'empty']);
  assert.equal(typingRating(false, false), Rating.Again);
  assert.equal(checkTyping('wrong', JUNBI, null, 'ja'), false);
});
