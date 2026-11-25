---
title: Quản lý ghi chú, note type và media
updated: 2026-11-25
spec: ../specs/notes-management.md
---
# Quản lý ghi chú, note type và media

Stopped at: tests-first written; T1 implementation next. `src/lib/notes.test.ts`, `e2e/notes.spec.ts` và `scripts/check-notes-schema.sh` đang đỏ có chủ đích vì chưa có `src/lib/notes.ts`, `src/db/notes.sql` và UI ghi chú.

## Checkpoint — after T1
`npm run build` và `bash scripts/check-notes-schema.sh` xanh. DB mới ở version 2, hai note type seed đúng, chạy migration lần hai không nhân bản row.

- [ ] **T1 — Migration 2 + note type + read path**
      Done means: `bash scripts/check-notes-schema.sh` pass; `npm run build` pass; `listNoteTypes` và `listNotes` trả đúng JSON từ worker; mở DB version 1 rồi mở lại chỉ chạy migration 2 một lần.
      Touches: `src/db/notes.sql`, `src/db/migrations.ts`, `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `scripts/check-notes-schema.sh`
      Reads: `src/db/schema.sql`, `src/db/queries/deck-stats.sql`

- [ ] **T2 — Form ghi chú + tạo note + sinh card**
      Done means: `npm run test:e2e -- --grep "notes: add and reload"` pass; `npm run test:unit` pass; `@types/node` có trong devDependencies để `tsc` hiểu `node:test`; note tạo trong browser còn sau reload, cloze tự sinh, stats deck tăng đúng số card (3 mới cho note ja có ví dụ khớp), card trùng bị chặn. Ruby được kiểm ở T3.
      Touches: `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/lib/notes.ts`, `src/lib/notes.test.ts`, `src/state/notes.ts`, `src/features/notes/NotesView.tsx`, `src/features/notes/NoteDialog.tsx`, `src/App.tsx`, `package.json` (`test:unit`), `e2e/notes.spec.ts`
      Depends on: T1

- [ ] **T3 — Bảng ghi chú + tìm kiếm + lọc + furigana**
      Done means: `npm run test:e2e -- --grep "notes: search and filter"` pass; `漢字[よみ]` render `<ruby>` ở bảng; tìm không phân biệt hoa thường/dấu câu; lọc tag bằng `aria-pressed`; lọc trạng thái; `/` focus search; empty copy đúng trường hợp.
      Touches: `src/features/notes/NotesView.tsx`, `src/features/notes/NotesTable.tsx`, `src/ui/Ruby.tsx`, `src/lib/notes.ts`, `src/lib/notes.test.ts`, `src/state/notes.ts`, `e2e/notes.spec.ts`
      Depends on: T2

- [ ] **T4 — Sửa, xoá, card sync, chặn đổi ngôn ngữ**
      Done means: `npm run test:e2e -- --grep "notes: edit and delete|notes: language guard"` pass; sửa → reload giữ giá trị; xoá có confirm và trả stats về 0; card đã ôn không bị reset/xoá; đổi deck ja có note sang en bị chặn với lỗi inline.
      Touches: `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/lib/notes.ts`, `src/lib/notes.test.ts`, `src/state/notes.ts`, `src/features/notes/NotesView.tsx`, `src/features/notes/NoteDialog.tsx`, `src/features/notes/DeleteNoteDialog.tsx`, `src/features/decks/DeckDialog.tsx`, `e2e/notes.spec.ts`
      Depends on: T2, T3

## Checkpoint — after T4
`npm run build`, `npm run test:unit`, `npm run test:e2e`, `bash scripts/check-notes-schema.sh` và `bash scripts/check-deck-stats.sh` xanh. Manual: tạo → reload → sửa → reload → xoá; lọc và `/` vẫn đúng; 390px không tràn.

- [ ] **T5 — Gợi ý cách đọc (kuromoji/kuroshiro)**
      Done means: `npm run test:e2e -- --grep "notes: reading suggestion"` pass; nút chỉ có ở field furigana, disabled khi field có nội dung; lần đầu tải từ điển từ `/kuromoji/`, không gọi mạng ngoài; kết quả đúng cú pháp `漢字[よみ]`; lỗi hiện hint và giữ nhập tay; bundle chính không chứa từ điển.
      Touches: `package.json`, `scripts/copy-kuromoji.mjs`, `.gitignore`, `src/lib/reading.ts`, `src/features/notes/NoteDialog.tsx`, `e2e/notes.spec.ts`
      Depends on: T4

- [ ] **T6 — Media audio và hình ảnh**
      Done means: `npm run test:e2e -- --grep "notes: media"` pass; ảnh đính kèm hiện preview, reload còn; xoá note/deck dọn media; quá giới hạn hoặc từ chối quyền hiện lỗi inline; blob không vào Jotai và object URL được revoke; ghi âm kiểm tra tay.
      Touches: `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/lib/media.ts`, `src/lib/notes.ts`, `src/lib/notes.test.ts`, `src/features/notes/NoteDialog.tsx`, `src/features/notes/MediaField.tsx`, `src/features/notes/DeleteNoteDialog.tsx`, `src/state/notes.ts`, `e2e/notes.spec.ts`
      Depends on: T4

## Checkpoint — after T6
`npm run build`, `npm run test:unit`, `npm run test:e2e`, `bash scripts/check-notes-schema.sh`, `bash scripts/check-deck-stats.sh` và `bash scripts/check-docs.sh docs/PROJECT.md docs/GIT.md docs/specs/notes-management.md docs/tasks/notes-management.md` xanh. Manual: ghi âm micro thật; 390×844 và 320×720; `/`, Esc, focus trả trigger; không console error ở luồng thường.
