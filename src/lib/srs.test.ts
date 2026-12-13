import test from 'node:test';
import assert from 'node:assert/strict';
import { Rating, State } from 'ts-fsrs';
import {
  DEFAULT_DECK_CONFIG,
  formatInterval,
  isGrade,
  normalizeLearningSteps,
  parseDeckConfig,
  previewGrades,
  scheduleCard,
  startOfDay,
  toFsrsCard,
} from './srs.ts';
import type { CardRecord } from '../db/types.ts';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 0, 1, 0, 0, 0);

function newCard(overrides: Partial<CardRecord> = {}): CardRecord {
  return {
    id: 1,
    noteId: 1,
    templateIdx: 0,
    due: NOW,
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
    learningSteps: 0,
    reps: 0,
    lapses: 0,
    state: 0,
    lastReview: null,
    ...overrides,
  };
}

test('a never-reviewed card maps to State.New with its stored dates', () => {
  const card = toFsrsCard(newCard());
  assert.equal(card.state, State.New);
  assert.equal(card.due.getTime(), NOW);
  assert.equal(card.elapsed_days, 0);
  assert.equal(card.scheduled_days, 0);
  assert.equal(card.last_review, undefined);
  assert.equal(card.reps, 0);
});

test('fixed-date preview yields four strictly increasing due dates', () => {
  const preview = previewGrades(newCard(), NOW);
  assert.deepEqual(
    preview.map((item) => item.rating),
    [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy],
  );
  assert.deepEqual(
    preview.map((item) => item.label),
    ['1 phút', '6 phút', '10 phút', '8 ngày'],
  );
  for (let index = 1; index < preview.length; index += 1) {
    assert.ok(
      preview[index].due > preview[index - 1].due,
      `grade ${preview[index].rating} must be later than ${preview[index - 1].rating}`,
    );
  }
});

test('retention changes the Good preview interval on a fixed date', () => {
  const reviewed = newCard({
    state: State.Review,
    due: NOW,
    stability: 10,
    difficulty: 5,
    elapsedDays: 10,
    scheduledDays: 10,
    reps: 3,
    lastReview: NOW - 10 * DAY,
  });

  function goodDue(retention: number): number {
    const preview = previewGrades(reviewed, NOW, retention)
      .find((item) => item.rating === Rating.Good);
    assert.ok(preview);
    return preview.due;
  }

  const strict = goodDue(0.99);
  const lenient = goodDue(0.7);
  assert.notEqual(strict, lenient);
  // A higher target retention asks for the next review sooner.
  assert.ok(strict < lenient);
});

test('interval labels use Vietnamese minutes, hours, days and months', () => {
  assert.equal(formatInterval(30_000), '1 phút');
  assert.equal(formatInterval(10 * 60_000), '10 phút');
  assert.equal(formatInterval(59 * 60_000), '59 phút');
  assert.equal(formatInterval(90 * 60_000), '2 giờ');
  assert.equal(formatInterval(23 * 3_600_000), '23 giờ');
  assert.equal(formatInterval(8 * DAY), '8 ngày');
  assert.equal(formatInterval(29 * DAY), '29 ngày');
  assert.equal(formatInterval(30 * DAY), '1 tháng');
  assert.equal(formatInterval(365 * DAY), '12 tháng');
});

test('deck config falls back to defaults for missing or broken values', () => {
  assert.deepEqual(parseDeckConfig(null), DEFAULT_DECK_CONFIG);
  assert.deepEqual(parseDeckConfig(''), DEFAULT_DECK_CONFIG);
  assert.deepEqual(parseDeckConfig('not json'), DEFAULT_DECK_CONFIG);
  assert.deepEqual(parseDeckConfig('[]'), DEFAULT_DECK_CONFIG);
  assert.deepEqual(parseDeckConfig('{}'), DEFAULT_DECK_CONFIG);
});

test('deck config keeps valid values and clamps out-of-range values', () => {
  assert.deepEqual(parseDeckConfig('{"newPerDay":5,"reviewsPerDay":7,"desiredRetention":0.85}'), {
    newPerDay: 5,
    reviewsPerDay: 7,
    desiredRetention: 0.85,
  });
  assert.deepEqual(parseDeckConfig('{"newPerDay":-3,"reviewsPerDay":1000000,"desiredRetention":2}'), {
    newPerDay: 0,
    reviewsPerDay: 9999,
    desiredRetention: 0.99,
  });
  assert.deepEqual(parseDeckConfig('{"desiredRetention":0.1}'), {
    newPerDay: 20,
    reviewsPerDay: 100,
    desiredRetention: 0.5,
  });
});

test('scheduleCard applies a grade and stores the review time', () => {
  const scheduled = scheduleCard(newCard(), NOW, Rating.Good);
  assert.equal(scheduled.state, State.Learning);
  assert.equal(scheduled.learningSteps, 1);
  assert.equal(scheduled.reps, 1);
  assert.equal(scheduled.elapsedDays, 0);
  assert.equal(scheduled.lastReview, NOW);
  assert.ok(scheduled.due > NOW);
});

test('consecutive Good grades graduate a card into review', () => {
  const first = scheduleCard(newCard(), NOW, Rating.Good);
  assert.equal(first.state, State.Learning);
  assert.equal(first.learningSteps, 1);

  // The preview and the next grade must use the stored step, not restart at 0.
  const preview = previewGrades({ ...newCard(), ...first }, first.due)
    .find((item) => item.rating === Rating.Good);
  assert.ok(preview);
  assert.ok(preview.due - first.due >= 86_400_000);

  const second = scheduleCard({ ...newCard(), ...first }, first.due, Rating.Good);
  assert.equal(second.state, State.Review);
  assert.ok(second.scheduledDays >= 1);
});

test('old backups and learning cards get a usable learning step', () => {
  assert.equal(normalizeLearningSteps(undefined, State.Learning, 2), 1);
  assert.equal(normalizeLearningSteps(undefined, State.Relearning, 1), 1);
  assert.equal(normalizeLearningSteps(undefined, State.Review, 5), 0);
  assert.equal(normalizeLearningSteps(undefined, State.New, 0), 0);
  assert.equal(normalizeLearningSteps(2, State.Learning, 2), 2);
  assert.equal(normalizeLearningSteps(-1, State.Learning, 2), 1);
});

test('unknown ratings are rejected before any scheduling', () => {
  assert.equal(isGrade(Rating.Good), true);
  assert.equal(isGrade(Rating.Manual), false);
  assert.throws(() => scheduleCard(newCard(), NOW, Rating.Manual), /Mức chấm/);
  assert.throws(() => scheduleCard(newCard(), NOW, 99), /Mức chấm/);
});

test('startOfDay returns local midnight', () => {
  const midnight = startOfDay(NOW);
  const date = new Date(midnight);
  assert.equal(date.getHours(), 0);
  assert.equal(date.getMinutes(), 0);
  assert.equal(date.getSeconds(), 0);
  assert.equal(date.getMilliseconds(), 0);
});
