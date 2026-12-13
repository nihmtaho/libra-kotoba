---
title: Xuất/nhập deck bằng JSON và CSV
updated: 2026-12-05
---
# Xuất/nhập deck bằng JSON và CSV

## Problem
Backup khôi phục toàn bộ máy, nhưng người dùng chưa chia sẻ hoặc chuyển một deck sang máy khác được: PRD yêu cầu import CSV/JSON và export một deck ra CSV/JSON.

## Use cases
1. Người học mở Ghi chú của một deck, bấm `Xuất JSON` để tải deck kèm ghi chú, hoặc `Xuất CSV` để mở bằng bảng tính.
2. Người học nhận file JSON của deck, chọn `Nhập deck` và có một deck mới với các ghi chú đã sinh card.
3. Người học có CSV (header là nhãn field), chọn `Nhập CSV` trong deck hiện tại và thấy các ghi chú được thêm.

## Structure
- `src/lib/deck-io.ts` — pure: `deckToJson(deck, notes)`, `validateDeckJson(value)`, `notesToCsv(noteType, notes)`, `parseCsv(text)`, `mapCsvRows(rows, noteType)`. Có `node:test`.
- `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/{protocol,worker,client}.ts` — `exportDeck(deckId)` (metadata + note fields/tags), `importNotes(deckId, notes)` (bulk, transaction), `importDeck(data)` (tạo deck + note trong một transaction).
- `src/features/notes/NotesView.tsx` — nút `Xuất JSON`, `Xuất CSV`, `Nhập CSV` cho deck hiện tại.
- `src/features/decks/DecksView.tsx` — nút `Nhập deck` (file JSON) cạnh `Tạo bộ thẻ`.
- `e2e/deck-io.spec.ts` — export/import JSON và CSV.

## Code style
- Theo pattern notes/data: logic thuần ở `src/lib`, RPC có kiểu, write trong transaction, không `any`.
- Bắt chước `DataSection.tsx` cho tải file; `NoteDialog` cho lỗi inline.

## Decisions
- JSON deck format: `{ format: 'kotoba-deck', version: 1, deck: { name, language, glyph, description }, notes: [{ fields, tags }] }`; import tạo **deck mới** cùng tên, sinh card theo template (không mang lịch FSRS).
- CSV: header khớp **nhãn field** (không phân biệt hoa thường) hoặc `key`; cột lạ bị bỏ; cột `tags` tuỳ chọn, phân tách bằng `|`. CSV nhập vào **deck hiện tại**; mọi dòng phải hợp lệ (đủ field bắt buộc) nếu không thì từ chối cả file kèm số dòng lỗi.
- Không có media trong JSON/CSV deck (media chỉ đi qua backup toàn máy).
- Import chạy một transaction: lỗi giữa chừng không để lại deck/note dở dang.
- Tên deck trùng được phép; người dùng tự đổi sau.

## Test plan
- `npm run verify` — unit test CSV quote/newline, map theo nhãn/key, tags `|`, JSON round-trip, validate sai format/version/field.
- `npm run test:e2e -- --grep "deck: export and import"` — xuất JSON → nhập → deck mới có ghi chú và card; xuất CSV → nhập CSV vào deck khác; file lỗi hiện lỗi, không tạo gì.
- `npm run build`.
- Failure path: CSV thiếu field bắt buộc → từ chối cả file, số dòng lỗi; JSON sai format → không tạo deck.

## Acceptance criteria
- DATA-6: export một deck ra JSON và CSV; JSON có metadata + notes; CSV mở được bằng bảng tính.
- DATA-5: import JSON tạo deck mới với note + card; import CSV vào deck hiện tại theo ánh xạ nhãn/key.
- Import là transaction; lỗi không để dữ liệu dở dang.
- Không nhân đôi card; note type khớp ngôn ngữ deck.
- 390px: nút xuất/nhập không tràn.

## Out of scope
- `.apkg` (feature riêng), media trong file chia sẻ, sync, ánh xạ cột bằng UI kéo-thả.
- Import deck JSON có note type mới; chỉ hỗ trợ hai note type seed.

## Risk
- CSV dễ vỡ vì dấu phẩy/quote/newline; test parser trước khi làm UI.
- Import JSON tạo deck mới có thể trùng tên; chấp nhận và ghi rõ trong hint.
- Bulk insert sai thứ tự có thể vi phạm FK; dùng transaction và insert deck trước note.
