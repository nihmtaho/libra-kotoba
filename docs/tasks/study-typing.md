---
title: Gõ từ — ô ký tự và gõ tự do
updated: 2026-12-04
spec: ../specs/study-typing.md
---
# Gõ từ — ô ký tự và gõ tự do

Stopped at: all tasks done (T1–T3). Typing slice complete; next feature is cloze (STUDY-14–17).

Verified 2026-12-04: `npm run verify` (39 unit tests), `npm run build` and `npm run test:e2e` (17 tests: 5 deck + 6 notes + 6 study) pass.

## Checkpoint — after T1
`npm run verify` và `npm run build` xanh. Bảng romaji→kana, tách ô ja/en, khớp ô và quy đổi rating có unit test với dữ liệu cố định; chưa có UI.

- [x] **T1 — Logic gõ từ thuần + wanakana**
      Done means: `npm run verify` pass (unit test `src/lib/typing.ts`); `npm run build` pass; `junbi` → `じゅんび`, âm ghép (`kya`), `っ`, `ん` (`nn`, `n'`, `n` cuối), `-` → `ー`; tách ô ja theo reading và en theo phrase (giữ dấu cách/dấu câu); khớp ô trả trạng thái đúng/sai/đang gõ/trống; rating: không gợi ý + đúng = Good, có gợi ý = Hard, sai = Again; tự do chấp nhận expression hoặc reading.
      Touches: `package.json`, `package-lock.json`, `src/lib/typing.ts`, `src/lib/typing.test.ts`
      Reads: `docs/specs/study-typing.md`
      Depends on: none

- [x] **T2 — Màn Gõ từ: ô ký tự và tự do**
      Done means: `npm run test:e2e -- --grep "study: type cells|study: type free"` pass; `npm run verify` pass; route `type` mở phiên; chế độ Ô ký tự gõ `junbi` tự điền 4 ô, tự hoàn thành và chấm Good; chế độ Tự do gõ `準備` + Enter chấm Good; summary và deck stats đổi đúng; nút đổi chế độ giữ trong phiên.
      Touches: `src/state/study.ts`, `src/features/study/TypingView.tsx`, `src/features/study/CellsInput.tsx`, `src/features/study/FreeInput.tsx`, `src/features/study/SessionSummary.tsx`, `src/App.tsx`, `e2e/study.spec.ts`
      Depends on: T1

- [x] **T3 — Gợi ý, đáp án khi sai, tiếng Anh, composition**
      Done means: `npm run test:e2e -- --grep "study: type hints and english"` pass; bấm gợi ý mở ô kế tiếp và lượt đó nhận Hard; Enter khi sai hiện đáp án dưới ô sai và nhận Again; Enter khi `isComposing` không chấm; deck en gõ từng chữ cái, dấu cách điền sẵn, không phân biệt hoa thường; "Đúng" trong tổng kết = mọi mức trừ Again cho cả flashcard và gõ.
      Touches: `src/lib/typing.ts`, `src/lib/typing.test.ts`, `src/state/study.ts`, `src/features/study/TypingView.tsx`, `src/features/study/CellsInput.tsx`, `src/features/study/FreeInput.tsx`, `src/features/study/SessionSummary.tsx`, `e2e/study.spec.ts`
      Depends on: T2

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh docs/PROJECT.md docs/specs/study-typing.md docs/tasks/study-typing.md` xanh. Manual: IME thật (JA/EN), 390×844, `prefers-reduced-motion`, bàn phím.
