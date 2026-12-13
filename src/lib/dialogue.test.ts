import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTurn, parseDialogue } from './dialogue.ts';

test('parseDialogue splits a three-turn dialogue into context and answer', () => {
  const text = 'Hello there.\nHow are you?\nI am fine, thanks.';
  assert.deepEqual(parseDialogue(text), {
    context: ['Hello there.', 'How are you?'],
    answer: 'I am fine, thanks.',
  });
});

test('parseDialogue returns null for a single turn', () => {
  assert.equal(parseDialogue('Hello there.'), null);
});

test('parseDialogue ignores blank lines', () => {
  const text = 'Hello there.\n\n  \nHow are you?\n\nI am fine, thanks.\n  \n';
  assert.deepEqual(parseDialogue(text), {
    context: ['Hello there.', 'How are you?'],
    answer: 'I am fine, thanks.',
  });
});

test('parseDialogue returns null for empty or whitespace-only text', () => {
  assert.equal(parseDialogue(''), null);
  assert.equal(parseDialogue('   \n\t\n  '), null);
});

test('normalizeTurn trims and collapses internal whitespace', () => {
  assert.equal(normalizeTurn('  I   am\tfine.  '), 'I am fine.');
  assert.equal(normalizeTurn('   '), '');
});

test('parseDialogue normalizes trailing whitespace on every turn', () => {
  const text = '  Hello   there.  \n  How are you?  ';
  assert.deepEqual(parseDialogue(text), {
    context: ['Hello there.'],
    answer: 'How are you?',
  });
});
