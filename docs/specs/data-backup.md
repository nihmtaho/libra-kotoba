---
title: Sao lưu và khôi phục dữ liệu
updated: 2026-12-12
---
# Sao lưu và khôi phục dữ liệu

## Problem
Toàn bộ deck, note, card và lịch sử ôn chỉ nằm trong OPFS của một trình duyệt. Người dùng chưa có cách xuất bản sao, chưa khôi phục được khi đổi máy hoặc trình duyệt dọn dữ liệu; PRD yêu cầu backup/restore và nhắc backup định kỳ.

## Use cases
1. Người học bấm Sao lưu dữ liệu, tải về một file `.json.gz` chứa toàn bộ deck/note/card/review_logs/media và metadata phiên bản.
2. Người học chọn file sao lưu, xác nhận ghi đè, app thay toàn bộ dữ liệu bằng nội dung file rồi tải lại.
3. Người học mở app sau 7 ngày không sao lưu và thấy nhắc backup (khi đã có dữ liệu).

## Structure
- `src/lib/backup.ts` — pure: kiểu `BackupData` (format `kotoba-backup`, version 1, `schemaVersion`, `exportedAt`, decks/noteTypes/notes/cards/reviewLogs/media), `validateBackup`, `shouldRemind(lastBackupAt, now, days = 7)`, `backupFileName(date)`. Có `node:test`.
- `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/{protocol,worker,client}.ts` — `exportBackup(): Promise<BackupData>`, `restoreBackup(data): Promise<Result<void>>`, `getMeta(key)`, `setMeta(key, value)`. Media đi dạng base64 trong JSON; restore giải mã trong worker. Ghi restore trong một transaction sau khi xoá theo thứ tự con → cha.
- `src/features/data/DataSection.tsx` — hai nút `Sao lưu dữ liệu` / `Khôi phục dữ liệu`, input file ẩn, nén/gải nén bằng `CompressionStream('gzip')`/`DecompressionStream('gzip')`, tải file bằng Blob + anchor.
- `src/features/data/RestoreDialog.tsx` — xác nhận ghi đè trước khi restore.
- `src/features/decks/DecksView.tsx` — render `DataSection`; nhắc backup bằng `Notice` khi `shouldRemind` và có deck.
- `e2e/backup.spec.ts` — tải file, tạo dữ liệu mới, khôi phục, kiểm tra trạng thái cũ.

## Code style
- Theo pattern notes/decks: RPC có kiểu, write trả `Result`, transaction, không `any`.
- Bắt chước `NoteDialog` cho dialog xác nhận và `DeckDialog` cho lỗi inline.

## Decisions
- Định dạng backup là **JSON + gzip** (không xuất file SQLite thô) vì OPFS không cho lấy file `.db` ổn định và JSON dễ kiểm tra/phiên bản.
- `schemaVersion` hiện tại là 4; bản 3 vẫn được chấp nhận vì chỉ thiếu `learning_steps` (restore điền mặc định an toàn), các bản khác bị từ chối.
- Restore là **ghi đè toàn bộ**, không merge; luôn xác nhận trước và tải lại trang sau khi xong.
- `meta.last_backup_at` được ghi sau mỗi lần sao lưu/khôi phục thành công; nhắc khi quá 7 ngày hoặc chưa từng sao lưu và đã có deck.
- Media nhúng base64 trong JSON; giới hạn hiện tại (8 MB/file) vẫn áp dụng khi tạo media, backup không nén thêm ảnh/audio.
- Không đưa file backup vào Jotai; chỉ đọc/ghi trong handler.

## Test plan
- `npm run verify` — unit test `validateBackup` (đúng/sai format, version, schemaVersion, mảng thiếu), `shouldRemind` (null, 6 ngày, 8 ngày), `backupFileName`.
- `npm run test:e2e -- --grep "backup"` — tạo deck + note, tải backup, tạo deck thứ hai, khôi phục file, xác nhận, trang tải lại: deck cũ còn, deck mới mất; nút restore không tự chạy khi chưa xác nhận.
- `npm run build`.
- Failure path: file sai định dạng/không gzip hiện lỗi inline, dữ liệu hiện tại không đổi.

## Acceptance criteria
- DATA-3: xuất được file `.json.gz` chứa toàn bộ dữ liệu và media; mở lại thấy `format`, `version`, `schemaVersion`, `exportedAt`.
- DATA-4: chọn file, xác nhận, ghi đè; huỷ thì không đổi dữ liệu; file lỗi hiện lỗi inline.
- DATA-7: sau backup ghi `last_backup_at`; quá 7 ngày hiện nhắc, bấm nhắc mở khu vực sao lưu.
- DATA-8: backup ghi `schemaVersion`; restore từ chối bản không hỗ trợ (hiện nhận 3–4).
- Không mất dữ liệu khi restore lỗi giữa chừng (transaction rollback).
- 390px: hai nút và dialog không tràn.

## Out of scope
- Import CSV/JSON có ánh xạ cột (DATA-5 phần CSV/JSON) và `.apkg` (feature riêng).
- Export một deck (DATA-6), sync file iCloud/Drive (SYNC-4), nén media Opus/WebP.
- Tự động backup theo lịch; chỉ nhắc.

## Risk
- Base64 làm file backup phình ~33%; gzip bù lại nhưng deck nhiều media có thể rất lớn. Đo và ghi lại kích thước thực tế trước khi chốt.
- Restore xoá dữ liệu thật; sai thứ tự xoá/khôi phục có thể vi phạm FK. Dùng transaction và kiểm tra bằng e2e.
- `CompressionStream` không có ở trình duyệt cũ; hiện lỗi rõ ràng thay vì tải file hỏng.
