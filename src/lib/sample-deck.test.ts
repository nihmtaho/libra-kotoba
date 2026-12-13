import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDeckJson } from './deck-io.ts';
import { SAMPLE_DECK } from './sample-deck.ts';

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

test('sample deck is a valid Japanese deck with required fields', () => {
  const deck = validateDeckJson(SAMPLE_DECK);
  assert.ok(deck);
  assert.equal(deck.deck.language, 'ja');
  assert.equal(deck.notes.length, 12);

  for (const note of deck.notes) {
    assert.ok(text(note.fields.expression).length > 0);
    assert.ok(text(note.fields.reading).length > 0);
    assert.ok(text(note.fields.meaning).length > 0);
    assert.ok(note.tags.length > 0);
    assert.equal(text(note.fields.audio), '');
    assert.equal(text(note.fields.image), '');
  }

  const withCloze = deck.notes.filter((note) => text(note.fields.cloze).includes('{{c1::'));
  assert.equal(withCloze.length, 12);
});
