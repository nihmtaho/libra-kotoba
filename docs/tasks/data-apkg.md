---
title: Nhập Anki .apkg với note type đầy đủ
updated: 2026-12-05
spec: ../specs/data-apkg.md
---
# Nhập Anki .apkg với note type đầy đủ

Stopped at: all tasks done (T1–T3). Anki `.apkg` import complete; DATA-1–8 now covered.

Verified 2026-12-05: `npm run verify` (84 unit tests), `npm run build` and `npm run test:e2e` (34 tests) pass.

## Checkpoint — after T1
`npm run verify` và `npm run build` xanh. Map model Anki → note type (field/template/requires), tách `flds`, suy ngôn ngữ, strip HTML, deck cha-con có unit test.

- [ ] **T1 — Mapping Anki thuần**
      Done means: `npm run verify` pass (unit test `src/lib/apkg.ts`); `npm run build` pass; model `{flds:[{name:'Front'},{name:'Back'}], tmpls:[{name:'Card 1', qfmt:'{{Front}}', afmt:'{{FrontSide}}<hr>{{Back}}'}]}` → NoteType với 2 field, 1 template, `requires:['front','back']` (key của field); `stripHtml` bỏ tag nhưng giữ text; `inferLanguage` nhận kana/kanji → ja, ASCII → en; tách `flds` theo `\x1f`; deck Anki cha-con giữ `parent_id`; model thiếu field trả lỗi/bỏ.
      Touches: `src/lib/apkg.ts`, `src/lib/apkg.test.ts`
      Reads: `docs/specs/data-apkg.md`, `src/db/notes.sql`, `src/db/types.ts`
      Depends on: none

- [ ] **T2 — Worker đọc ZIP + SQLite và ghi DB**
      Done means: `npm run verify` pass; `npm run build` pass; `importApkg(bytes)` giải nén `.apkg`, deserialize `collection.anki2`, đọc `col.models`/`col.decks`/`notes`/`cards`; ghi deck theo cây, note_types theo model, notes và cards trong một transaction; ZIP thiếu collection trả lỗi, không ghi gì; memory adapter trả report tương ứng.
      Touches: `package.json`, `package-lock.json`, `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`
      Depends on: T1

- [x] **T3 — Nút nhập + báo cáo + e2e fixture**
      Done means: `npm run test:e2e -- --grep "apkg"` pass; `npm run verify` pass; nút `Nhập .apkg` chọn file, sau import thấy deck/note/card mới sau reload; report hiện số deck/note/card và media bị bỏ; file hỏng hiện lỗi inline, dữ liệu không đổi; 390px không tràn.
      Touches: `src/features/decks/DecksView.tsx`, `e2e/apkg.spec.ts`, `e2e/fixtures/` (fixture nhỏ)
      Depends on: T2

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh docs/PROJECT.md docs/specs/data-apkg.md docs/tasks/data-apkg.md` xanh. Manual: `.apkg` thật từ Anki (nhiều model, có media), file lớn, 390×844.
