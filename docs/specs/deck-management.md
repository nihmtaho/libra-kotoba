---
title: Quản lý bộ thẻ trên SQLite
updated: 2026-11-25
---
# Quản lý bộ thẻ trên SQLite

## Problem
Shell tạo được bộ thẻ nhưng dữ liệu nằm trong mảng module ở `src/db/memory.ts` và mất khi reload. Người tự học chưa thể giữ thư viện, sửa lỗi chính tả, hoặc tổ chức bộ thẻ cha/con; đây là chặn đầu tiên trước note và phiên học.

## Use cases
1. Tạo bộ thẻ với tên, ngôn ngữ, ký hiệu, mô tả; reload trang và vẫn thấy đúng bộ thẻ đó.
2. Sửa hoặc xoá bộ thẻ. Xoá phải xác nhận; nếu có bộ thẻ con, chọn xoá luôn hoặc chuyển con lên cấp trên. Danh sách và số liệu cập nhật ngay, không reload.
3. Tạo bộ thẻ con dưới một bộ thẻ cha; bộ thẻ cha hiển thị số liệu gộp của chính nó và các con.

## Structure
- `src/db/sqlite/worker.ts` — worker mở `@sqlite.org/sqlite-wasm` với `opfs-sahpool`, chạy migration, nhận RPC `listDecks`, `createDeck`, `updateDeck`, `deleteDeck`; trả `{ id, ok, data | error }`.
- `src/db/sqlite/client.ts` — `SqliteRepository implements Repository`; tạo worker, quản lý request id, map row → `DeckWithStats`.
- `src/db/migrations.ts`, `src/db/schema.sql` — schema version 1; `runMigrations` đọc `meta.schema_version` và chạy migration còn thiếu trong transaction.
- `src/db/repository.ts`, `src/db/types.ts` — thêm `updateDeck`, `deleteDeck(id, 'cascade' | 'promote')`, `parentId` trong input; `updateDeck` chặn cycle; `DeckWithStats.stats` là số liệu gộp.
- `src/db/index.ts` — dùng `SqliteRepository`; memory chỉ còn là test double, không dùng trong app.
- `src/state/decks.ts` — thêm `updateDeckAtom`, `deleteDeckAtom`; giữ `dbVersionAtom` làm invalidation.
- `src/features/decks/DeckDialog.tsx` — mode tạo/sửa, chọn bộ thẻ cha, validate.
- `src/features/decks/DeleteDeckDialog.tsx` — confirm và chọn `cascade` / `promote`.
- `src/features/decks/DecksView.tsx`, `DeckCard.tsx` — hành động sửa/xoá, nhãn bộ thẻ con, số liệu gộp.
- `src/db/queries/deck-stats.sql` — query đệ quy dùng chung cho worker và script kiểm tra.
- `e2e/decks.spec.ts`, `playwright.config.ts` — test create/reload/edit/delete/nesting.
- `scripts/check-deck-stats.sh` — fixture `sqlite3` cho query thống kê đệ quy.

## Code style
- Theo `src/db/memory.ts` cho hình dạng repository, `src/state/decks.ts` cho write atom, `src/features/decks/DeckDialog.tsx` cho dialog native + form.
- TypeScript strict, không `any`; message worker dùng union type; lỗi trả về object, không nuốt lỗi.
- Styled-components transient props; copy tiếng Việt; control mobile ≥44px.

## Test plan
- `npm run build` — typecheck + bundle worker/client.
- `npm run test:e2e` — Playwright: tạo → reload; sửa → reload; tạo con → thống kê cha; xoá cha → promote/cascade; 390px không tràn; không console error.
- `bash scripts/check-deck-stats.sh` — seed notes/cards bằng `sqlite3`, so `newCount`, `dueCount`, `totalNotes` của cha với tổng con.
- Failure path: xoá cha có con mà không chọn strategy bị chặn; chọn cha là chính nó/con của nó bị chặn; tên rỗng hiện lỗi inline; worker/OPFS lỗi hoặc `storage.persist()` bị từ chối hiện cảnh báo, không im lặng rơi về memory.

## Risk
- Rủi ro lớn nhất là sqlite-wasm + OPFS trong Vite worker. Giả định `opfs-sahpool` chạy không cần COOP/COEP; T1 kiểm chứng bằng create → reload trước khi làm UI.

## Acceptance criteria
- [ ] `npm run build` và `npm run test:e2e` xanh.
- [ ] DB mới chạy migration 1; mở lại không chạy lại và `meta.schema_version` vẫn là `1`.
- [ ] Tạo bộ thẻ, reload, dữ liệu còn nguyên.
- [ ] Sửa bộ thẻ, reload, dữ liệu còn nguyên.
- [ ] Xoá bộ thẻ có xác nhận; `cascade` xoá con, `promote` chuyển con lên cha; reload giữ kết quả.
- [ ] Không cho chọn bộ thẻ cha là chính nó hoặc con của nó; lỗi inline.
- [ ] Bộ thẻ cha có `new/due/totalNotes` bằng tổng của nó và các con; `check-deck-stats.sh` xanh.
- [ ] OPFS/worker lỗi hoặc `storage.persist()` bị từ chối → cảnh báo nhìn thấy được, không mất dữ liệu âm thầm.
- [ ] 390px không tràn; dialog đóng bằng Esc; focus trả về trigger.

## Out of scope
- Note/card UI, study, FSRS, import/export, backup, sync, Tauri, media, PWA.
- Per-deck daily limits/retention (SRS-3/4) — để spec study.
- Học gộp bộ thẻ cha (DECK-5 phần study) — chưa có study.
- Media cleanup — chưa có note/media.
- Đổi ngôn ngữ của deck đã có note — note chưa có trong slice này; notes spec xử lý migration.
