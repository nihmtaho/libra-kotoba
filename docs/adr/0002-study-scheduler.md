---
title: Study scheduler and card columns
updated: 2026-12-04
---
# Study scheduler and card columns

## Context
Cards are created by the notes slice with `state = 0` and an empty FSRS half. The study slice must schedule them, and the PRD fixes the `cards` columns as `due, stability, difficulty, reps, lapses, state, last_review` (SRS-2). The chosen scheduler library decides what else a card must store to be rescheduled correctly.

## Decision
- Use `ts-fsrs` pinned to `^5.4.2` (FSRS-5 API: `createEmptyCard`, `fsrs()`, `repeat`, `Rating`, `State`).
- Migration 3 adds `cards.elapsed_days` and `cards.scheduled_days` (both integer, default 0). `ts-fsrs` v5 needs them to compute the next interval; deriving them from `last_review`/`due` loses the library's own day rounding.
- Store the deck study config in the existing `decks.config_json` as `{ newPerDay: 20, reviewsPerDay: 100, desiredRetention: 0.9 }`; missing keys fall back to those defaults.

## Rejected options
- **`ts-fsrs@6` (latest).** New async `DefaultScheduler` API, `learning_steps`/`stabilityFast` card fields, and a Node 24/Temporal baseline. More migration surface for no product gain; v5 is still maintained and its card shape matches the PRD.
- **Derive `elapsed_days`/`scheduled_days` on every read.** Avoids a migration but silently changes intervals when a day boundary or timezone differs; the scheduler must see what it stored last time.
- **Store the whole FSRS card as JSON.** Hides the schedule from SQL, so due-card queries and stats cannot index it; the PRD names the columns.

## Consequences
- Migration 3 is additive and idempotent; fresh DBs run 1 → 2 → 3, existing DBs only run 3.
- Cards created before this slice keep `0/0` for the new columns, which is correct for a never-reviewed card.
- Upgrading `ts-fsrs` across a major version is a migration, not a dependency bump.
- `config_json` stays opaque text at the deck boundary and is validated into `DeckConfig` at the worker edge.
