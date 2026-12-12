import assert from 'node:assert/strict';
import test from 'node:test';

test('ci gate rejects a red check', () => {
  assert.equal(1, 2);
});
