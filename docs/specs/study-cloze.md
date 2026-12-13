---
title: Cloze — tự gõ và trắc nghiệm
updated: 2026-12-04
---
# Cloze — tự gõ và trắc nghiệm

## Problem
Card cloze đã được sinh từ trường `cloze` nhưng chưa có màn học riêng: người học chỉ thấy nó như một flashcard. PRD yêu cầu điền chỗ trống bằng cách gõ hoặc chọn trong 4 phương án, với câu đầy đủ và bản dịch, rồi ghi kết quả vào cùng lịch FSRS.

## Use cases
1. Người học mở Cloze, thấy câu có chỗ trống và bản dịch tiếng Việt, gõ đáp án bằng kanji hoặc kana, Enter để chấm.
2. Người học chuyển sang Trắc nghiệm, thấy 4 phương án (1 đúng + 3 nhiễu lấy từ cloze của note khác trong deck), chọn một phương án.
3. Người học nghe cả câu hoàn chỉnh bằng nút nghe; sau khi chấm, thấy câu đầy đủ và nghĩa.

## Structure
- `src/lib/cloze.ts` — pure: parse một `{{c1::...}}` thành before/answer/after; render câu đã điền; so khớp đáp án (ja: kanji hoặc reading; en: không phân biệt hoa thường); tạo 4 lựa chọn từ danh sách đáp án của deck với thứ tự ổn định theo `card.id`; quy đổi đúng/sai → Good/Again. Có `node:test`.
- `src/db/{types,repository,memory}.ts`, `src/db/sqlite/{protocol,worker,client}.ts` — `listStudyCards(deckId, now, templateSuffix?)` lọc card theo hậu tố template (`-cloze`) để mỗi chế độ chỉ học đúng loại card; mặc định giữ nguyên hành vi cũ.
- `src/state/study.ts` — `clozeModeAtom` (`type` | `choice`), dùng lại session/queue nhưng với bộ lọc cloze; `gradeCardAtom` nhận `mode = 'cloze'`.
- `src/features/study/ClozeView.tsx`, `ClozePrompt.tsx`, `ClozeChoices.tsx` — màn phiên, câu có chỗ trống, ô gõ, 4 lựa chọn, nút nghe, đáp án khi sai.
- `src/App.tsx` — route `cloze` sang `ClozeView`; `ComingSoon` không còn view nào.
- `e2e/study.spec.ts` — test tự gõ và trắc nghiệm.

## Code style
- Theo pattern typing: logic thuần ở `src/lib`, atom Jotai cho phiên, styled-components trong file component, không `any`.
- Bắt chước `TypingView.tsx`/`CellsInput.tsx` cho prompt, chấm và hiện đáp án.

## Decisions
- Slice này chỉ hỗ trợ một cloze `{{c1::...}}` (đúng phạm vi PRD hiện tại); `c2`/nhiều cloze nằm ngoài.
- Đáp án đúng khi gõ khớp `answer` hoặc `reading` của note (ja), hoặc khớp câu trả lời không phân biệt hoa thường (en), sau NFKC + trim.
- Trắc nghiệm cần đúng 3 đáp án nhiễu khác nhau từ cloze của note khác trong cùng deck; thiếu thì vô hiệu hoá Trắc nghiệm kèm hint, không bịa phương án.
- Thứ tự phương án ổn định theo `card.id` để test và người học không bị xáo trộn mỗi lần mở.
- Chấm: đúng = Good, sai = Again (SRS-5); ghi `review_logs` với `mode = 'cloze'`.
- Nút nghe đọc câu đã điền bằng Web Speech (`ja-JP`/`en-US`); ưu tiên audio của note nếu có.

## Test plan
- `npm run verify` — unit test parse/render, khớp kanji và kana, tạo lựa chọn ổn định, thiếu nhiễu, rating.
- `npm run test:e2e -- --grep "study: cloze"` — tự gõ đúng, trắc nghiệm 4 phương án, sai hiện đáp án + Again, stats deck đổi.
- `npm run build`.
- Failure path: card không có cloze hợp lệ không vào queue; đáp án rỗng không chấm.

## Acceptance criteria
- STUDY-14: hiện câu có chỗ trống + bản dịch tiếng Việt.
- STUDY-15: gõ đáp án kanji hoặc kana đều được chấm đúng; Enter chấm, `isComposing` bị bỏ qua.
- STUDY-16: 4 lựa chọn, nhiễu từ cloze của note khác trong deck; chọn đúng = Good.
- STUDY-17: nút nghe đọc cả câu đã điền.
- SRS-5: đúng = Good, sai = Again; `review_logs` ghi `mode = 'cloze'`.
- Queue cloze chỉ chứa card có template `-cloze`; flashcard/typing giữ nguyên hành vi.

## Out of scope
- Nhiều cloze trong một note (`c2`), cloze lồng nhau, HTML/rich text.
- Tình huống → phản hồi (STUDY-18), học gộp deck cha (DECK-5).
- Chấm phát âm, media mới ngoài audio sẵn có.

## Risk
- Parse `{{c1::...}}` sai sẽ làm lộ đáp án hoặc không bao giờ khớp; test rẻ nhất là bảng parse trước khi làm UI.
- Nhiễu lấy từ note khác có thể trùng đáp án đúng hoặc trùng nhau; phải dedupe và loại đáp án đúng.
- Lọc queue theo hậu tố template là thay đổi tầng dữ liệu; nếu quên truyền tham số, flashcard/typing có thể đổi số thẻ — regression e2e phải chạy.
