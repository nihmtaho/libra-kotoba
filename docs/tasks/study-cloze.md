---
title: Cloze — tự gõ và trắc nghiệm
updated: 2026-12-04
spec: ../specs/study-cloze.md
---
# Cloze — tự gõ và trắc nghiệm

Stopped at: all tasks done (T1–T3). Cloze slice complete; next feature is dialogue (STUDY-18).

Verified 2026-12-04: `npm run verify` (49 unit tests), `npm run build` and `npm run test:e2e` (20 tests: 5 deck + 6 notes + 9 study) pass.

## Checkpoint — after T1
`npm run verify` và `npm run build` xanh. Parse/render một `{{c1::...}}`, khớp kanji/kana, tạo 4 lựa chọn ổn định và rating có unit test; chưa có UI.

- [x] **T1 — Logic cloze thuần**
      Done means: `npm run verify` pass (unit test `src/lib/cloze.ts`); `npm run build` pass; parse `旅行の{{c1::準備}}をします。` thành before/answer/after và render câu đầy đủ; gõ `準備` hoặc `じゅんび` đều đúng; en không phân biệt hoa thường; lựa chọn gồm đáp án đúng + tối đa 3 nhiễu khác nhau, ổn định theo `card.id`, loại đáp án đúng và dedupe; thiếu nhiễu trả `null`/cờ để UI tắt Trắc nghiệm; rating đúng = Good, sai = Again; cloze rỗng/không hợp lệ không được chấp nhận.
      Touches: `src/lib/cloze.ts`, `src/lib/cloze.test.ts`
      Reads: `docs/specs/study-cloze.md`, `src/lib/typing.ts`
      Depends on: none

- [x] **T2 — Màn Cloze + tự gõ + lọc queue**
      Done means: `npm run test:e2e -- --grep "study: cloze typing"` pass; `npm run verify` pass; route `cloze` mở phiên chỉ gồm card template `-cloze`; hiện câu có chỗ trống + bản dịch; gõ đáp án (kanji hoặc kana) + Enter chấm; sai hiện đáp án và Again; summary/deck stats đổi; flashcard/typing giữ nguyên số thẻ.
      Touches: `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/worker.ts`, `src/db/sqlite/client.ts`, `src/state/study.ts`, `src/features/study/ClozeView.tsx`, `src/features/study/ClozePrompt.tsx`, `src/App.tsx`, `e2e/study.spec.ts`
      Depends on: T1

- [x] **T3 — Trắc nghiệm 4 lựa chọn + nghe câu**
      Done means: `npm run test:e2e -- --grep "study: cloze choice"` pass; `npm run verify` pass; chuyển Trắc nghiệm thấy đúng 4 phương án, chọn đúng = Good; deck thiếu nhiễu thì nút Trắc nghiệm bị vô hiệu hoá kèm hint; chọn sai hiện đáp án + Again; nút nghe đọc câu đã điền; summary đếm đúng/sai.
      Touches: `src/lib/cloze.ts`, `src/lib/cloze.test.ts`, `src/state/study.ts`, `src/features/study/ClozeView.tsx`, `src/features/study/ClozeChoices.tsx`, `src/features/study/ClozePrompt.tsx`, `e2e/study.spec.ts`
      Depends on: T2

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh docs/PROJECT.md docs/specs/study-cloze.md docs/tasks/study-cloze.md` xanh. Manual: 390×844, Web Speech thật, bàn phím.
