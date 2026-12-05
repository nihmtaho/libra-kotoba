---
title: Sao lưu và khôi phục dữ liệu
updated: 2026-12-05
spec: ../specs/data-backup.md
---
# Sao lưu và khôi phục dữ liệu

Stopped at: all tasks done (T1–T3). Backup/restore slice complete; next is JSON/CSV import-export, then `.apkg`.

Verified 2026-12-05: `npm run verify` (63 unit tests), `npm run build` and `npm run test:e2e` (27 tests: 7 deck + 6 notes + 11 study + 3 backup) pass.

## Checkpoint — after T1
`npm run verify` và `npm run build` xanh. Kiểu `BackupData`, `validateBackup`, `shouldRemind`, `backupFileName` có unit test; chưa có RPC/UI.

- [x] **T1 — Định dạng backup thuần**
      Done means: `npm run verify` pass (unit test `src/lib/backup.ts`); `npm run build` pass; `validateBackup` chấp nhận payload đúng (format `kotoba-backup`, version 1, schemaVersion 3, đủ 5 mảng + media) và từ chối sai format/version/schema/mảng thiếu/field bắt buộc thiếu; `shouldRemind(null, now)` = true, 6 ngày = false, 8 ngày = true; `backupFileName` dạng `kotoba-YYYY-MM-DD.json.gz`.
      Touches: `src/db/types.ts`, `src/lib/backup.ts`, `src/lib/backup.test.ts`
      Reads: `docs/specs/data-backup.md`, `src/db/schema.sql`
      Depends on: none

- [x] **T2 — Export/restore + UI + e2e vòng tròn**
      Done means: `npm run test:e2e -- --grep "backup: export and restore"` pass; `npm run verify` pass; `npm run build` pass; sao lưu tải file `.json.gz`; restore file đó sau khi tạo thêm deck thì dữ liệu trở về trạng thái cũ, deck mới biến mất; huỷ xác nhận không đổi gì; media còn sau restore.
      Touches: `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/lib/backup.ts`, `src/features/data/DataSection.tsx`, `src/features/data/RestoreDialog.tsx`, `src/features/decks/DecksView.tsx`, `e2e/backup.spec.ts`
      Depends on: T1

- [x] **T3 — Nhắc backup + lỗi + 390px**
      Done means: `npm run test:e2e -- --grep "backup: reminder|backup: invalid file"` pass; quá 7 ngày (hoặc chưa từng backup mà đã có deck) hiện `Notice` nhắc và bấm mở khu vực sao lưu; file không phải gzip/JSON sai hiện lỗi inline, dữ liệu không đổi; dialog và hai nút không tràn 390px; regression toàn bộ e2e xanh.
      Touches: `src/lib/backup.ts`, `src/lib/backup.test.ts`, `src/features/data/DataSection.tsx`, `src/features/data/RestoreDialog.tsx`, `src/features/decks/DecksView.tsx`, `e2e/backup.spec.ts`
      Depends on: T2

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh docs/PROJECT.md docs/specs/data-backup.md docs/tasks/data-backup.md` xanh. Manual: file backup thật trên Safari/Firefox, restore khi đang có media lớn, 390×844.
