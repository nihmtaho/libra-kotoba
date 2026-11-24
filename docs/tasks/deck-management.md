---
title: Quản lý bộ thẻ trên SQLite
updated: 2026-11-25
spec: ../specs/deck-management.md
---
# Quản lý bộ thẻ trên SQLite

Stopped at: all tasks done (T1–T4)

## Checkpoint — after T1
`npm run test:e2e -- --grep "create and reload"` và `npm run build` xanh. Tạo bộ thẻ trong browser, reload, bộ thẻ vẫn còn.

- [x] **T1 — SQLite worker + create/reload**
      Done means: `npm run test:e2e -- --grep "create and reload"` pass; `npm run build` pass; bộ thẻ tạo trong browser còn sau reload; DB mới chạy migration 1 và mở lại không chạy lại.
      Touches: `src/db/sqlite/`, `src/db/migrations.ts`, `src/db/repository.ts`, `src/db/types.ts`, `src/db/index.ts`, `src/state/decks.ts`, `package.json`, `vite.config.ts`, `playwright.config.ts`, `e2e/decks.spec.ts`
      Read-only: `src/db/schema.sql`
- [x] **T2 — Sửa, xoá, xác nhận**
      Done means: `npm run test:e2e -- --grep "edit and delete"` pass; sửa → reload thấy giá trị mới; xoá có con cho chọn `cascade`/`promote`; chọn cha là chính nó/con bị chặn; danh sách cập nhật ngay.
      Touches: `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/db/repository.ts`, `src/db/types.ts`, `src/db/memory.ts`, `src/state/decks.ts`, `src/features/decks/DeckDialog.tsx`, `src/features/decks/DeleteDeckDialog.tsx`, `src/features/decks/DeckCard.tsx`, `src/features/decks/DecksView.tsx`, `e2e/decks.spec.ts`
      Depends on: T1
- [x] **T3a — Query thống kê gộp + fixture sqlite3**
      Done means: `bash scripts/check-deck-stats.sh` pass; query cha = tổng con; schema chạy hai lần vẫn version 1.
      Touches: `src/db/queries/deck-stats.sql`, `scripts/check-deck-stats.sh`
- [x] **T3b — Bộ thẻ con + thống kê gộp trong app**
      Done means: `npm run test:e2e -- --grep "nested decks"` pass; card cha hiện con và số liệu gộp; `promote`/`cascade` xử lý cháu đúng.
      Touches: `src/db/queries/deck-stats.sql`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/db/types.ts`, `src/state/decks.ts`, `src/features/decks/DeckDialog.tsx`, `src/features/decks/DeckCard.tsx`, `src/features/decks/DecksView.tsx`, `e2e/decks.spec.ts`
      Depends on: T2, T3a
- [x] **T4 — Guardrails + lỗi lưu trữ**
      Done means: `npm run test:e2e` pass (gồm `persistence warning` và `storage error`); `navigator.storage.persist()` được gọi; bị từ chối → cảnh báo; worker/OPFS lỗi → màn hình lỗi có retry, shell vẫn còn, không fallback memory.
      Touches: `src/db/index.ts`, `src/db/sqlite/client.ts`, `src/state/decks.ts`, `src/App.tsx`, `src/ui/`, `e2e/decks.spec.ts`
      Depends on: T3b

## Checkpoint — after T4
`npm run build`, `npm run test:e2e`, `bash scripts/check-deck-stats.sh`, `bash scripts/check-docs.sh docs/PROJECT.md docs/GIT.md docs/specs/deck-management.md docs/tasks/deck-management.md` xanh. Manual: create → reload → edit → reload → child → parent stats → delete promote → reload.

Verified 2026-11-25: build, 5 e2e tests, deck-stats fixture, docs checker and 390px dialog/banner checks pass. Deck dialogs now mount with fresh state, removing the cold-start fill race.
