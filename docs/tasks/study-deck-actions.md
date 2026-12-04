---
title: Học nhanh và gộp deck cha
updated: 2026-12-05
spec: ../specs/study-deck-actions.md
---
# Học nhanh và gộp deck cha

Stopped at: all tasks done (T1–T3). DECK-1–5 complete; next feature is DATA backup/import/export.

Verified 2026-12-05: `npm run verify` (55 unit tests), `npm run build` and `npm run test:e2e` (24 tests: 7 deck + 6 notes + 11 study) pass.

## Checkpoint — after T1
`npm run verify` và `npm run test:e2e -- --grep "study: parent deck merges children"` xanh. Queue của deck cha gồm thẻ deck con, deck con chỉ gồm thẻ của nó; giới hạn ngày và thứ tự due/new giữ nguyên.

- [x] **T1 — Gộp deck con vào queue học**
      Done means: `npm run test:e2e -- --grep "study: parent deck merges children"` pass; `npm run verify` pass; tạo deck cha + deck con, note ở con, mở Flashcard của cha thấy thẻ của con; mở của con chỉ thấy thẻ con; không nhân đôi thẻ; chu trình `parent_id` không treo.
      Touches: `src/db/sqlite/worker.ts`, `src/db/memory.ts`, `e2e/study.spec.ts`
      Depends on: none

- [x] **T2 — Nút học nhanh trên card deck**
      Done means: `npm run test:e2e -- --grep "deck: quick study"` pass; `npm run verify` pass; card deck có 3 nút `Học nhanh Flashcard/Gõ từ/Cloze` kèm tên deck; bấm mở thẳng phiên đúng deck, không qua `Bắt đầu học`; deck rỗng mở empty state không lỗi.
      Touches: `src/features/decks/DeckCard.tsx`, `src/features/decks/DecksView.tsx`, `e2e/decks.spec.ts`
      Depends on: T1

- [x] **T3 — Stats cập nhật ngay + layout 390px**
      Done means: `npm run test:e2e -- --grep "deck: quick study updates stats"` pass; chấm một thẻ từ quick action, quay về Bộ thẻ thấy số `mới` giảm ngay không reload; nhóm 3 nút không tràn ngang ở 390px; regression toàn bộ e2e xanh.
      Touches: `src/features/decks/DeckCard.tsx`, `e2e/decks.spec.ts`
      Depends on: T2

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh docs/PROJECT.md docs/specs/study-deck-actions.md docs/tasks/study-deck-actions.md` xanh. Manual: 390×844, bàn phím tới 3 nút quick action.
