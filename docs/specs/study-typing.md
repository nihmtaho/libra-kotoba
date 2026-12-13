---
title: Gõ từ — ô ký tự và gõ tự do
updated: 2026-12-04
---
# Gõ từ — ô ký tự và gõ tự do

## Problem
Flashcard chỉ kiểm tra nhận ra mặt chữ; người học chưa gõ lại được từ nên không luyện được cách viết và cách đọc. PRD yêu cầu hai chế độ gõ (ô ký tự và tự do), và kết quả phải đi vào cùng lịch FSRS với flashcard.

## Use cases
1. Người học chọn Gõ từ → Ô ký tự, thấy nghĩa và câu ví dụ tiếng Việt, gõ romaji; app chuyển sang kana theo thời gian thực, điền từng ô, tự hoàn thành khi khớp và chấm thẻ.
2. Người học bấm gợi ý để mở dần từng ô; nếu bấm Enter khi còn sai, app hiện đáp án đúng dưới các ô sai và chấm Again.
3. Người học chuyển sang Tự do, gõ cả biểu thức bằng kana hoặc kanji trong một ô; Enter khi IME đang ghép chữ không được tính là nộp bài.

## Structure
- `src/lib/typing.ts` — pure: tách đáp án thành ô (ja: kana của `reading`; en: chữ cái của `phrase`, giữ dấu cách/dấu câu), chuyển buffer romaji → kana (wanakana), so khớp từng ô, quy đổi kết quả → rating, mở gợi ý kế tiếp. Có `node:test`.
- `src/state/study.ts` — `typeModeAtom` (`cells` | `free`), mở rộng `GradeInput`/`gradeCardAtom` nhận `mode` (`type_cells` / `type_free`), dùng lại `sessionAtom`/`startSessionAtom`/`SessionSummary`.
- `src/features/study/TypingView.tsx`, `CellsInput.tsx`, `FreeInput.tsx` — màn phiên, ô ký tự, ô tự do, nút gợi ý, hiện đáp án khi sai, nút nghe.
- `src/App.tsx` — route `type` sang `TypingView`; `ComingSoon` chỉ còn `cloze`.
- `e2e/study.spec.ts` — thêm test gõ ô ký tự, tự do, gợi ý/sai; dùng lại helper tạo deck/note và `SessionSummary`.

## Code style
- Theo pattern study/notes: logic thuần ở `src/lib`, atom Jotai cho phiên, styled-components trong file component, không `any`.
- Bắt chước `src/features/study/FlashcardsView.tsx` cho start/progress/summary và `src/features/notes/NoteDialog.tsx` cho input/field.
- Không đặt buffer gõ hay blob vào atom; buffer chỉ trong component.

## Decisions
- Ô ký tự tiếng Nhật đếm theo kana của field `reading` (ví dụ じゅんび = 4 ô); tiếng Anh đếm theo chữ cái của `phrase`, dấu cách/dấu câu điền sẵn và so sánh không phân biệt hoa thường (STUDY-5, STUDY-11).
- Romaji được chuyển bằng `wanakana.toHiragana` trên buffer hiện tại; app so tiền tố với `reading` và tự hoàn thành khi toàn bộ khớp (STUDY-6/7/9). Không tự đoán khi buffer chưa chuyển được.
- Gợi ý mở ô kế tiếp; dùng ít nhất một gợi ý thì lượt đó tối đa Hard (STUDY-10). Enter khi còn sai hiện đáp án dưới ô sai và chấm Again (STUDY-9).
- Tự do chấp nhận gõ đúng `expression` hoặc `reading` (kana/kanji), chuẩn hoá NFKC + trim; Enter khi `isComposing` bị bỏ qua (STUDY-12/13).
- Quy đổi rating dùng chung SRS-5: đúng ngay = Good, đúng sau gợi ý = Hard, sai = Again.
- "Đúng" trong tổng kết = mọi mức trừ Again, áp dụng cho cả flashcard và gõ (một chỗ đếm duy nhất).

## Test plan
- `npm run verify` — unit test bảng romaji→kana (junbi → じゅんび, kya, っ, ん, ー), tách ô ja/en, khớp ô, rating khi có/không gợi ý, đáp án tự do kana/kanji.
- `npm run test:e2e -- --grep "study: type"` — ô ký tự: gõ `junbi`, tự hoàn thành, summary, deck stats đổi; tự do: gõ 準備 + Enter; gợi ý: bấm gợi ý rồi gõ, nhận Hard; sai: Enter hiện đáp án, nhận Again, summary đếm đúng.
- `npm run build`.
- Failure path: Enter trong lúc `isComposing` không chấm; buffer rỗng không chấm.

## Acceptance criteria
- STUDY-5: hiện nghĩa + câu ví dụ Việt; số ô ja = số kana của reading, en = số chữ cái của phrase.
- STUDY-6: gõ romaji chuyển sang hiragana theo thời gian thực và điền ô.
- STUDY-7: mỗi ô có trạng thái khớp (xanh), không khớp (đỏ + rung), đang gõ, trống.
- STUDY-8: âm ghép, phụ cố đôi thành っ, `nn`/`n'`/`n` cuối thành ん, `-` thành ー; gõ kana trực tiếp vẫn được chấm.
- STUDY-9: tự hoàn thành khi mọi ô khớp; Enter khi sai hiện đáp án dưới ô sai.
- STUDY-10: gợi ý mở dần từng ô; lượt có gợi ý tối đa Hard.
- STUDY-11: en mỗi chữ cái một ô, dấu cách/dấu câu điền sẵn, so sánh không phân biệt hoa thường.
- STUDY-12: tự do gõ cả biểu thức; chấp nhận kana hoặc kanji; tô đúng/sai từng ký tự.
- STUDY-13: Enter khi `isComposing` không nộp bài.
- SRS-5: đúng ngay = Good, có gợi ý = Hard, sai = Again; `review_logs` ghi `mode = 'type_cells' | 'type_free'`.

## Out of scope
- Cloze và tình huống → phản hồi (STUDY-14–18), flashcard (đã xong), học gộp deck cha (DECK-5).
- Bàn phím ảo, chuyển kana → romaji, chấm phát âm, IME ngoài trình duyệt.
- Media/audio mới ngoài nút nghe sẵn có.

## Risk
- `wanakana` xử lý âm ghép và `ん` khác nhau theo phiên bản; map sai làm người học không bao giờ khớp. Test rẻ nhất: bảng romaji→kana cố định chạy trước khi làm UI.
- Ô ký tự phụ thuộc thứ tự sự kiện composition của IME; chỉ e2e Chromium mới chứng minh được luồng gõ thường, còn IME thật phải kiểm tra tay.
