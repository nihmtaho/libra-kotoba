---
title: Nhập Anki .apkg với note type đầy đủ
updated: 2026-12-05
---
# Nhập Anki .apkg với note type đầy đủ

## Problem
Người dùng có sẵn bộ thẻ Anki nhưng không chuyển được sang Kotoba. PRD yêu cầu import `.apkg`; quyết định 2026-12-05 là hỗ trợ **đầy đủ note type Anki**, không chỉ field cơ bản.

## Use cases
1. Người học chọn file `.apkg`, app tạo các deck tương ứng với deck Anki, kèm note type lấy từ model Anki.
2. Mỗi note Anki giữ field và tag; card được sinh theo template của model, sẵn sàng học ngay.
3. Nếu file có media hoặc template HTML phức tạp, app nhập phần text và báo rõ phần bị bỏ, không làm hỏng dữ liệu hiện có.

## Structure
- `src/lib/apkg.ts` — pure: `stripHtml`, `inferLanguage`, `mapAnkiModel(model, language)`, `mapAnkiDecks(json)`, `mapAnkiNotes(rows, fieldKeys)`, `templateRequirements(front/back)`. Có `node:test` với JSON mẫu lấy từ `col.models`/`col.decks`.
- `src/db/sqlite/worker.ts` — RPC `importApkg(bytes)`: giải nén ZIP (`fflate`), lấy `collection.anki2`/`collection.anki21`, `sqlite3_deserialize` vào DB tạm `:memory:`, đọc `col.models`, `col.decks`, `notes` (`flds` tách bằng `\x1f`), `cards` (`ord`); ghi vào DB chính trong **một transaction**: deck theo cây Anki, note_types theo model, notes, cards.
- `src/db/{types,repository,memory}.ts`, `src/db/sqlite/{protocol,client}.ts` — `importApkg(bytes): Promise<Result<ApkgReport>>`; report gồm decks/notes/cards đã nhập, media bị bỏ, model không hỗ trợ.
- `src/features/decks/DecksView.tsx` — nút `Nhập .apkg` (file input), báo cáo inline, lỗi inline.
- `e2e/apkg.spec.ts` — fixture `.apkg` nhỏ, import, kiểm tra deck/note/card.

## Code style
- Theo pattern data-import: RPC có kiểu, transaction, không `any`; mapping thuần ở `src/lib/apkg.ts`.
- Không render HTML Anki bằng `dangerouslySetInnerHTML` (NOTE: notes spec cấm); template được chuyển thành text + `{{field}}`.

## Decisions
- `.apkg` là ZIP + SQLite; dùng `fflate` để giải nén và `sqlite3_deserialize` có sẵn của sqlite-wasm, không thêm engine SQLite thứ hai.
- Mỗi Anki model → một `note_types` row: field theo thứ tự `flds`, template theo `tmpls` (`front`/`back` = qfmt/afmt đã bỏ HTML, giữ `{{Field}}`); `requires` suy ra từ các `{{Field}}` xuất hiện trong template.
- Ngôn ngữ suy ra từ nội dung field (có kana/kanji → `ja`, còn lại `en`); deck Anki giữ cha-con theo `did`.
- Note giữ field/tag; card dùng `template_idx = ord` của Anki; **không** nhập lịch sử ôn/FSRS, card mới bắt đầu `new`.
- Media trong `.apkg` **chưa nhập** ở slice này; report đếm số file bị bỏ. Template chứa `[sound:...]`/`<img>` giữ text đã bỏ tag, không có media.
- Toàn bộ import một transaction; model không map được thì báo và bỏ model đó, không nhập nửa vời.

## Test plan
- `npm run verify` — unit test strip HTML, infer language, map model fields/templates/requires, tách `flds`, deck cha-con.
- `npm run test:e2e -- --grep "apkg"` — import fixture, thấy deck Anki, note đúng field/tag, card mới trong stats; file hỏng báo lỗi, không tạo gì.
- `npm run build`.
- Failure path: ZIP không có collection → lỗi; model thiếu field bắt buộc → bỏ model, không crash.

## Acceptance criteria
- DATA-5: import `.apkg`; deck/note/card xuất hiện sau reload.
- Note type Anki được tạo với đủ field và template (đã chuyển text), không chỉ field cơ bản.
- Field/tag giữ đúng; card mới có `state = 0`; không nhập lịch sử ôn.
- Media bị bỏ được đếm trong report; lỗi file không làm thay đổi dữ liệu.
- 390px: nút/nhập và báo cáo không tràn.

## Out of scope
- Media Anki, lịch sử `revlog`, HTML/CSS render đầy đủ, cloze Anki phức tạp.
- Sync, import `.colpkg` (dùng chung đường sau nếu cần).
- Note type do người dùng sửa trong UI.

## Risk
- `sqlite3_deserialize` + WASM trong worker có thể lỗi bộ nhớ với file lớn; giới hạn kích thước và báo lỗi rõ.
- Template Anki dùng HTML/conditional/`{{FrontSide}}`; chuyển text có thể mất định dạng. Chấp nhận cho slice này, ghi trong report.
- Model Anki không có field trùng tên field của app; role suy ra theo tên, có thể sai. Ghi rõ field nào không có role.
