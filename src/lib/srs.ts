import { fsrs, Rating, State } from 'ts-fsrs';
import type { Card } from 'ts-fsrs';
import type { CardRecord, DeckConfig } from '../db/types.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTH = 30 * DAY;

export const DEFAULT_DECK_CONFIG: DeckConfig = {
  newPerDay: 20,
  reviewsPerDay: 100,
  desiredRetention: 0.9,
};

const GRADES = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as const;

export type Grade = (typeof GRADES)[number];

export function isGrade(value: unknown): value is Grade {
  return value === Rating.Again
    || value === Rating.Hard
    || value === Rating.Good
    || value === Rating.Easy;
}

function toState(value: number): State {
  if (value === State.Learning) return State.Learning;
  if (value === State.Review) return State.Review;
  if (value === State.Relearning) return State.Relearning;
  return State.New;
}

export function toFsrsCard(card: CardRecord): Card {
  return {
    due: new Date(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsedDays,
    scheduled_days: card.scheduledDays,
    learning_steps: card.learningSteps,
    reps: card.reps,
    lapses: card.lapses,
    state: toState(card.state),
    last_review: card.lastReview === null ? undefined : new Date(card.lastReview),
  };
}

export interface CardSchedule {
  due: number;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview: number;
}

export function scheduleCard(
  card: CardRecord,
  now: number,
  rating: number,
  retention: number = DEFAULT_DECK_CONFIG.desiredRetention,
): CardSchedule {
  if (!isGrade(rating)) throw new Error('Mức chấm không hợp lệ.');
  const scheduler = fsrs({ request_retention: retention });
  const next = scheduler.repeat(toFsrsCard(card), new Date(now))[rating];
  return {
    due: next.card.due.getTime(),
    stability: next.card.stability,
    difficulty: next.card.difficulty,
    elapsedDays: next.card.elapsed_days,
    scheduledDays: next.card.scheduled_days,
    learningSteps: next.card.learning_steps,
    reps: next.card.reps,
    lapses: next.card.lapses,
    state: next.card.state,
    lastReview: next.card.last_review?.getTime() ?? now,
  };
}

export interface GradePreview {
  rating: Grade;
  due: number;
  label: string;
}

export function previewGrades(
  card: CardRecord,
  now: number,
  retention: number = DEFAULT_DECK_CONFIG.desiredRetention,
): GradePreview[] {
  const scheduler = fsrs({ request_retention: retention });
  const preview = scheduler.repeat(toFsrsCard(card), new Date(now));
  return GRADES.map((rating) => {
    const due = preview[rating].card.due.getTime();
    return { rating, due, label: formatInterval(due - now) };
  });
}

export function formatInterval(ms: number): string {
  if (!Number.isFinite(ms) || ms < MINUTE) return '1 phút';
  if (ms < HOUR) return `${Math.round(ms / MINUTE)} phút`;
  if (ms < DAY) return `${Math.round(ms / HOUR)} giờ`;
  if (ms < MONTH) return `${Math.round(ms / DAY)} ngày`;
  return `${Math.round(ms / MONTH)} tháng`;
}

function clampCount(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(9999, Math.max(0, Math.round(value)));
}

function clampRetention(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_DECK_CONFIG.desiredRetention;
  }
  return Math.min(0.99, Math.max(0.5, value));
}

export function parseDeckConfig(raw: unknown): DeckConfig {
  if (typeof raw !== 'string' || raw.trim() === '') return { ...DEFAULT_DECK_CONFIG };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return { ...DEFAULT_DECK_CONFIG };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ...DEFAULT_DECK_CONFIG };
  }
  const data = parsed as Record<string, unknown>;
  return {
    newPerDay: clampCount(data.newPerDay, DEFAULT_DECK_CONFIG.newPerDay),
    reviewsPerDay: clampCount(data.reviewsPerDay, DEFAULT_DECK_CONFIG.reviewsPerDay),
    desiredRetention: clampRetention(data.desiredRetention),
  };
}

// Old backups and migrations predate the stored step. A card already in
// learning had been stuck at step 0; put it at step 1 so the next Good graduates.
export function normalizeLearningSteps(value: unknown, state: unknown, reps: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }
  if ((state === State.Learning || state === State.Relearning)
    && typeof reps === 'number' && reps > 0) {
    return 1;
  }
  return 0;
}

export function startOfDay(now: number): number {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}
