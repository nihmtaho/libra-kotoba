---
title: Flashcard review và FSRS
updated: 2026-12-04
spec: ../specs/study-flashcards.md
---
# Flashcard review và FSRS

Stopped at: all tasks done (T1–T3). Flashcard + FSRS slice complete; next feature is typing (STUDY-5–13).

Verified 2026-12-04: `npm run verify` (26 unit tests), `npm run build`, `npm run test:e2e` (13 tests: 5 deck + 6 notes + 2 study), `check-notes-schema.sh`, `check-srs-schema.sh`, `check-deck-stats.sh` and `check-docs.sh` pass.

## Checkpoint — after T1
`npm run verify`, `npm run build` và `bash scripts/check-srs-schema.sh` xanh. Card mới/đến hạn được trả đúng, `reviewCard` cập nhật card + ghi `review_logs` trong một transaction; migration 3 chạy một lần trên DB version 2.

- [x] **T1 — SRS core + migration 3 + write path**
      Done means: `npm run verify` pass (unit test `src/lib/srs.ts`); `bash scripts/check-srs-schema.sh` pass; `npm run build` pass; card chưa ôn map đúng sang `ts-fsrs`, 4 khoảng Again<Hard<Good<Easy tăng dần với mốc thời gian cố định; `reviewCard` lưu `due/stability/difficulty/elapsed_days/scheduled_days/reps/lapses/state/last_review` và một row `review_logs`; lỗi DB rollback không để log mồ côi.
      Touches: `package.json`, `package-lock.json`, `src/db/srs.sql`, `src/db/migrations.ts`, `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/lib/srs.ts`, `src/lib/srs.test.ts`, `scripts/check-srs-schema.sh`
      Reads: `docs/adr/0002-study-scheduler.md`, `src/db/schema.sql`, `src/db/notes.sql`
      Depends on: none

- [x] **T2 — Phiên flashcard: lật, chiều, 4 mức, media**
      Done means: `npm run test:e2e -- --grep "study: review flashcard"` pass; `npm run verify` pass; mở Flashcard cho deck hiện tại thấy thẻ, Space/click lật, phím 1–4 chấm, mỗi nút hiện khoảng thời gian, tổng kết hiện sau thẻ cuối; deck stats giảm `mới` và thẻ vừa chấm không lặp sau reload; direction toggle đổi front/back; back hiện ví dụ + bản dịch + nút nghe; `{{audio}}` phát được blob.
      Touches: `src/state/study.ts`, `src/state/ui.ts`, `src/lib/notes.ts`, `src/lib/notes.test.ts`, `src/features/study/FlashcardsView.tsx`, `src/features/study/Flashcard.tsx`, `src/features/study/GradeBar.tsx`, `src/features/study/SessionSummary.tsx`, `src/features/study/TemplateText.tsx`, `src/App.tsx`, `e2e/study.spec.ts`
      Depends on: T1

- [x] **T3 — Giới hạn/retention theo deck + tổng kết**
      Done means: `npm run test:e2e -- --grep "study: limits and summary"` pass; sửa deck đặt `thẻ mới/ngày`, `lượt ôn/ngày`, `retention`; phiên chỉ nạp đúng giới hạn; đổi retention đổi khoảng ôn; tổng kết đúng số đúng/sai; reload giữ cấu hình; `npm run verify` pass.
      Touches: `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/state/decks.ts`, `src/state/study.ts`, `src/features/decks/DeckDialog.tsx`, `src/features/study/FlashcardsView.tsx`, `src/features/study/SessionSummary.tsx`, `e2e/study.spec.ts`
      Depends on: T2

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e`, `bash scripts/check-notes-schema.sh`, `bash scripts/check-srs-schema.sh`, `bash scripts/check-deck-stats.sh` và `bash scripts/check-docs.sh docs/PROJECT.md docs/GIT.md docs/adr/0002-study-scheduler.md docs/specs/study-flashcards.md docs/tasks/study-flashcards.md` xanh. Manual: 390×844, bàn phím 1–4/Space, `prefers-reduced-motion`, Web Speech thật.
