---
title: Flashcard review và FSRS
updated: 2026-12-04
---
# Flashcard review và FSRS

## Problem
Ghi chú đã sinh card, nhưng chưa có đường ôn: card chỉ nằm trong bảng, `due`/`state` không bao giờ đổi và `review_logs` rỗng. Người học không có phiên flashcard, không có lịch ôn, nên phần STUDY/SRS của sản phẩm chưa tồn tại.

## Use cases
1. Người học mở Flashcard cho bộ thẻ đang chọn, thấy thẻ mới/đến hạn, lật mặt sau, chấm Again/Hard/Good/Easy; lần mở sau thẻ đã dời lịch và số liệu bộ thẻ đổi theo.
2. Người học đổi chiều trong phiên: ngôn ngữ đích → Việt (mặc định) hoặc Việt → ngôn ngữ đích.
3. Người học hết thẻ trong phiên, thấy tổng kết; bộ thẻ tôn trọng giới hạn thẻ mới/lượt ôn mỗi ngày và retention đã cấu hình.

## Structure
- `src/lib/srs.ts` — pure: map DB card ↔ `ts-fsrs` card, tính 4 khoảng đến lần ôn tới, nhãn khoảng thời gian, chọn thẻ cho phiên từ danh sách card + giới hạn.
- `src/db/migrations.ts`, `src/db/schema.sql` — migration 3 thêm `cards.elapsed_days`, `cards.scheduled_days` (ADR 0002).
- `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/{protocol,worker,client}.ts` — `DeckConfig`, `StudyCard`; `listStudyCards(deckId, now)` trả card + field + template + giới hạn, `reviewCard(input)` ghi card và `review_logs` trong một transaction.
- `src/state/study.ts` — `sessionAtom` (queue, index, phase `ask`/`show`/`done`, direction, correct, again), `currentStudyCardAtom`, `studyProgressAtom`, write atom `gradeCardAtom` tăng `dbVersionAtom`.
- `src/features/study/FlashcardsView.tsx`, `Flashcard.tsx`, `GradeBar.tsx`, `SessionSummary.tsx`, `TemplateText.tsx` — màn hình phiên, thẻ lật, 4 nút chấm kèm khoảng thời gian, tổng kết, render `{{field}}` và media.
- `src/App.tsx` route `flash` sang `FlashcardsView`; `src/features/decks/DeckDialog.tsx` thêm cấu hình thẻ mới/ngày, lượt ôn/ngày, retention.
- `src/lib/notes.ts` — dùng lại `applicableTemplates`/`autoCloze`; thêm `renderTemplate` thuần nếu chưa có.

## Code style
- Theo pattern notes: union RPC có kiểu, write trả `Result<_, AppError>`, mọi write trong transaction, không `any`, logic thuần ở `src/lib` có `node:test`.
- File để bắt chước: `src/db/sqlite/worker.ts` (createNote/updateNote) và `src/features/notes/NoteDialog.tsx` (dialog/field).
- Không đặt card/phiên vào localStorage; SQLite là nguồn gốc, atom chỉ giữ phiên đang chạy.

## Decisions
- `ts-fsrs@^5.4.2`; card lưu thêm `elapsed_days`, `scheduled_days` (ADR 0002).
- Chiều học là toggle trong phiên, mặc định đích → Việt; đảo chiều hoán đổi front/back của cùng card, không tạo card mới (STATE-2 `flashDirectionAtom`).
- Giới hạn/retention lấy từ `decks.config_json`; thiếu thì mặc định 20 thẻ mới/ngày, 100 lượt ôn/ngày, retention 0.9 (SRS-3/4).
- Đếm "thẻ mới hôm nay" = card có `reps = 1` và `last_review` trong ngày; "lượt ôn hôm nay" = số `review_logs` trong ngày. Đây là xấp xỉ đủ cho slice này; nâng lên cột `state` trong log nếu lệch.
- Phạm vi bộ thẻ = đúng deck đang chọn; học gộp deck cha là DECK-5, ngoài slice này.
- Card listening (`{{audio}}`) render nút phát lấy blob qua `getMedia`; không có audio thì hiện nhãn field.

## Test plan
- `npm run verify` — unit test cho `srs.ts` (map card, 4 khoảng tăng dần, chọn thẻ theo giới hạn, `renderTemplate`) và test lỗi: card không tồn tại thì `reviewCard` trả lỗi, không ghi log.
- `npm run test:e2e -- --grep "study:"` — tạo deck + note, mở Flashcard, lật, chấm, kiểm tra số liệu deck và reload; phiên thứ hai không lặp thẻ vừa chấm.
- `npm run build`.
- Failure path: DB write lỗi → không có `review_logs` mồ côi (transaction rollback).

## Acceptance criteria
- STUDY-1: click hoặc Space lật thẻ; animation 3D; `prefers-reduced-motion` tắt animation.
- STUDY-2: toggle chiều đổi front/back trong phiên; giữ nguyên đến khi phiên kết thúc.
- STUDY-3: 4 nút Again/Hard/Good/Easy, phím 1–4, mỗi nút hiện khoảng đến lần ôn tới; chấm ghi card + log; lần mở sau `due`/`state` đổi đúng.
- STUDY-4: mặt sau hiện ví dụ + bản dịch + nút nghe (audio của note nếu có, không thì Web Speech).
- STUDY-19: thanh tiến độ, đếm đúng, màn tổng kết khi hết queue.
- STUDY-20: Web Speech `ja-JP`/`en-US`; ưu tiên audio note.
- STUDY-21: mỗi lần chấm ghi một `review_logs` với `mode = 'flash'`, `rating`, `reviewed_at`, `elapsed_ms`.
- SRS-1: `ts-fsrs` tính lịch; unit test với mốc thời gian cố định.
- SRS-2: đủ `due, stability, difficulty, reps, lapses, state, last_review` + 2 cột bổ sung.
- SRS-3: tổng thẻ nạp vào phiên ≤ thẻ mới/ngày và lượt ôn/ngày của deck.
- SRS-4: retention đọc từ config, mặc định 0.9; đổi retention đổi khoảng ôn.
- SRS-5: flashcard chấm trực tiếp 1–4; quy đổi của chế độ gõ/cloze thuộc slice của chúng.

## Out of scope
- Chế độ gõ ô ký tự, gõ tự do, cloze, tình huống → phản hồi (STUDY-5–18); chúng dùng lại session/review của slice này.
- Học gộp deck cha/con (DECK-5) và nút học nhanh trên card deck (DECK-4).
- Tối ưu trọng số FSRS từ lịch sử ôn, thống kê heatmap/retention, media Opus/WebP (MEDIA, STATS).
- Nghe bằng âm thanh tổng hợp cho câu ví dụ dài; chỉ đọc field đích hoặc audio của note.

## Risk
- Map sai card DB ↔ `ts-fsrs` làm hỏng lịch một cách im lặng. Test rẻ nhất chạy trước: unit test `srs.ts` với ngày cố định, và transaction review có rollback.
- Giới hạn "thẻ mới hôm nay" dựa trên `reps = 1` có thể lệch nếu người dùng chấm lại thẻ cũ trong ngày; chấp nhận cho slice này, ghi `shortcut:` trong code.
