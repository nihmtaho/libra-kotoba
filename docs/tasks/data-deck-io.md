---
title: Xuất/nhập deck bằng JSON và CSV
updated: 2026-12-05
spec: ../specs/data-deck-io.md
---
# Xuất/nhập deck bằng JSON và CSV

Stopped at: all tasks done (T1–T3). Deck JSON/CSV export-import complete; only Anki `.apkg` remains in DATA.

Verified 2026-12-05: `npm run verify` (73 unit tests), `npm run build` and `npm run test:e2e` (30 tests: 7 deck + 6 notes + 11 study + 4 data + 2 deck-io) pass.

## Checkpoint — after T1
`npm run verify` và `npm run build` xanh. JSON deck format, CSV encode/parse và ánh xạ cột có unit test; chưa có RPC/UI.

- [ ] **T1 — Format JSON/CSV thuần**
      Done means: `npm run verify` pass (unit test `src/lib/deck-io.ts`); `npm run build` pass; JSON round-trip `{format:'kotoba-deck',version:1,deck,notes}`; `validateDeckJson` từ chối sai format/version/field; CSV quote, dấu phẩy trong field, newline trong field; map header theo nhãn (không phân biệt hoa thường) và key; `tags` tách bằng `|`; dòng thiếu field bắt buộc trả danh sách số dòng lỗi.
      Touches: `src/lib/deck-io.ts`, `src/lib/deck-io.test.ts`
      Reads: `docs/specs/data-deck-io.md`, `src/db/notes.sql`
      Depends on: none

- [x] **T2 — Export/import + UI + e2e**
      Done means: `npm run test:e2e -- --grep "deck: export and import"` pass; `npm run verify` pass; `npm run build` pass; xuất JSON/CSV của deck hiện tại; nhập JSON tạo deck mới có note + card; nhập CSV vào deck hiện tại; dữ liệu đúng sau reload.
      Touches: `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/features/notes/NotesView.tsx`, `src/features/decks/DecksView.tsx`, `e2e/deck-io.spec.ts`
      Depends on: T1

- [x] **T3 — Lỗi, transaction, 390px**
      Done means: `npm run test:e2e -- --grep "deck: import errors|deck: export layout"` pass; CSV thiếu field bắt buộc từ chối cả file kèm số dòng; JSON sai format không tạo deck; import lỗi không để dữ liệu dở dang; nút xuất/nhập không tràn 390px; regression toàn bộ e2e xanh.
      Touches: `src/lib/deck-io.ts`, `src/lib/deck-io.test.ts`, `src/features/notes/NotesView.tsx`, `src/features/decks/DecksView.tsx`, `e2e/deck-io.spec.ts`
      Depends on: T2

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh docs/PROJECT.md docs/specs/data-deck-io.md docs/tasks/data-deck-io.md` xanh. Manual: CSV từ Excel/Google Sheets, file JSON chia sẻ giữa hai trình duyệt, 390×844.
