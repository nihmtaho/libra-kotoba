import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, currentStreak, dayKey, forecastDays, heatmapDays } from './stats.ts';

const NOW = new Date(2026, 11, 9, 12, 0, 0).getTime();

test('dayKey uses the local calendar day', () => {
  assert.equal(dayKey(new Date(2026, 0, 5, 23, 59).getTime()), '2026-01-05');
  assert.equal(dayKey(new Date(2026, 0, 6, 0, 1).getTime()), '2026-01-06');
});

test('addDays crosses month and year boundaries', () => {
  const newYear = new Date(2026, 0, 1, 12).getTime();
  assert.equal(dayKey(addDays(newYear, -1)), '2025-12-31');
  assert.equal(dayKey(addDays(newYear, 31)), '2026-02-01');
});

test('heatmapDays returns 365 local days ending today', () => {
  const days = heatmapDays(NOW);
  assert.equal(days.length, 365);
  assert.equal(days[0], '2025-12-10');
  assert.equal(days[364], '2026-12-09');
});

test('forecastDays returns 30 local days starting today', () => {
  const days = forecastDays(NOW);
  assert.equal(days.length, 30);
  assert.equal(days[0], '2026-12-09');
  assert.equal(days[29], '2027-01-07');
});

test('currentStreak counts today when reviewed', () => {
  assert.equal(currentStreak(['2026-01-15', '2026-01-14', '2026-01-13'], '2026-01-15'), 3);
});

test('currentStreak keeps a streak alive when today has no review yet', () => {
  assert.equal(currentStreak(['2026-01-14', '2026-01-13'], '2026-01-15'), 2);
});

test('currentStreak stops at the first missing day', () => {
  assert.equal(currentStreak(['2026-01-15', '2026-01-13'], '2026-01-15'), 1);
  assert.equal(currentStreak(['2026-01-13'], '2026-01-15'), 0);
});

test('currentStreak is zero with no reviews', () => {
  assert.equal(currentStreak([], '2026-01-15'), 0);
});

test('currentStreak crosses the year boundary', () => {
  assert.equal(currentStreak(['2027-01-01', '2026-12-31', '2026-12-30'], '2027-01-01'), 3);
});
