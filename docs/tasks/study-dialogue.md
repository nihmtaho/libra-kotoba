---
title: Hội thoại — phản hồi lượt cuối
updated: 2026-12-04
spec: ../specs/study-dialogue.md
---
# Hội thoại — phản hồi lượt cuối

Stopped at: all tasks done (T1–T3). Dialogue slice complete; all four study modes now exist. Next feature is DECK-4/5.

Verified 2026-12-04: `npm run verify` (55 unit tests), `npm run build` and `npm run test:e2e` (21 tests: 5 deck + 6 notes + 10 study) pass.

## Checkpoint — after T1
`npm run verify` và `npm run build` xanh. Parse đoạn hội thoại, tách context/lượt cuối, chuẩn hoá khoảng trắng có unit test; chưa có UI/nav.

- [x] **T1 — Logic hội thoại thuần**
      Done means: `npm run verify` pass (unit test `src/lib/dialogue.ts`); `npm run build` pass; đoạn 3 lượt tách đúng 2 dòng context + 1 câu mẫu; dialogue một lượt trả `null` (không đủ ngữ cảnh); dòng trắng bị bỏ; dialogue rỗng trả `null`; chuẩn hoá khoảng trắng cuối dòng.
      Touches: `src/lib/dialogue.ts`, `src/lib/dialogue.test.ts`
      Reads: `docs/specs/study-dialogue.md`
      Depends on: none

- [ ] **T2 — Màn Hội thoại + tự chấm**
      Done means: `npm run test:e2e -- --grep "study: dialogue"` pass; `npm run verify` pass; nav có `Hội thoại`; route mở phiên chỉ gồm card `-dialogue`; hiện các lượt trước, ẩn lượt cuối; gõ câu trả lời, bấm `Hiện lượt cuối` thấy câu mẫu, rồi `Đúng`/`Cần ôn` chấm Good/Again; summary và stats đổi; 390px không tràn.
      Touches: `src/state/ui.ts`, `src/state/study.ts`, `src/ui/navItems.ts`, `src/ui/icons.tsx`, `src/features/study/DialogueView.tsx`, `src/features/study/DialoguePrompt.tsx`, `src/App.tsx`, `e2e/study.spec.ts`
      Depends on: T1

- [x] **T3 — Nói và chặn chấm sớm**
      Done means: `npm run test:e2e -- --grep "study: dialogue"` pass; `npm run verify` pass; nút `Đúng`/`Cần ôn` chỉ hiện sau khi bấm `Hiện lượt cuối`; nút `Nói` chỉ hiện khi trình duyệt hỗ trợ, lỗi quyền hiện inline và vẫn gõ được; Enter/không có nội dung không chấm; regression notes/decks/study xanh.
      Touches: `src/features/study/DialoguePrompt.tsx`, `src/features/study/DialogueView.tsx`, `e2e/study.spec.ts`
      Depends on: T2

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh docs/PROJECT.md docs/specs/study-dialogue.md docs/tasks/study-dialogue.md` xanh. Manual: micro thật (nếu có SpeechRecognition), 390×844, bàn phím.
