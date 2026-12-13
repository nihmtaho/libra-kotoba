---
title: Hội thoại — phản hồi lượt cuối
updated: 2026-12-04
---
# Hội thoại — phản hồi lượt cuối

## Problem
Note tiếng Anh có trường `dialogue` và template `en-dialogue`, nhưng chưa có màn luyện: người học chưa trả lời được một lượt hội thoại rồi tự chấm. PRD yêu cầu một chế độ riêng cho tình huống → phản hồi, dùng chung lịch FSRS.

## Use cases
1. Người học mở Hội thoại, thấy các lượt trước của đoạn hội thoại, lượt cuối bị ẩn; gõ câu trả lời của mình.
2. Người học bấm hiện lượt cuối để so với đáp án mẫu, rồi tự chấm Đúng hoặc Cần ôn.
3. Nếu trình duyệt hỗ trợ nhận giọng nói, người học bấm Nói và câu trả lời được điền vào ô; không hỗ trợ thì chỉ gõ.

## Structure
- `src/lib/dialogue.ts` — pure: tách `dialogue` thành các lượt; lượt cuối là lượt khuyết; trả context lines, câu mẫu và cờ hợp lệ; chuẩn hoá khoảng trắng. Có `node:test`.
- `src/db/{repository,memory}.ts`, `src/db/sqlite/{protocol,worker,client}.ts` — dùng `templateSuffix = '-dialogue'` đã có ở `listStudyCards` (không thêm RPC).
- `src/state/study.ts` — `dialogueSessionAtom`, owner `'dialogue'`, grade mode `'dialogue'`.
- `src/state/ui.ts` — thêm view `dialogue`; `src/ui/navItems.ts` + `icons.tsx` thêm mục `Hội thoại`.
- `src/features/study/DialogueView.tsx`, `DialoguePrompt.tsx` — màn phiên, context, ô trả lời, nút hiện đáp án, tự chấm, nút Nói (nếu có).
- `src/App.tsx` — route `dialogue`.
- `e2e/study.spec.ts` — test trả lời + tự chấm.

## Code style
- Theo pattern cloze/typing: logic thuần ở `src/lib`, atom Jotai, styled-components trong file component, không `any`.
- Bắt chước `ClozeView.tsx`/`ClozePrompt.tsx` cho queue, prompt và reveal.

## Decisions
- Lượt khuyết là **dòng cuối** của trường `dialogue` (các dòng ngăn bằng newline); các lượt trước hiện làm ngữ cảnh. Không thêm cú pháp đánh dấu mới.
- Không chấm tự động: người học gõ/nói câu trả lời, bấm `Hiện lượt cuối`, rồi tự chọn `Đúng` (Good) hoặc `Cần ôn` (Again) — đúng tinh thần STUDY-18.
- Speech recognition là tuỳ chọn: chỉ hiện nút `Nói` khi `SpeechRecognition`/`webkitSpeechRecognition` tồn tại; lỗi quyền hiện inline, không chặn gõ.
- Queue chỉ gồm template `-dialogue`; hiện tại chỉ note type `en` seed có template này.
- `review_logs.mode = 'dialogue'`.

## Test plan
- `npm run verify` — unit test parse (nhiều lượt, một lượt, rỗng, dòng trắng), context/câu mẫu.
- `npm run test:e2e -- --grep "study: dialogue"` — tạo deck en + note có dialogue 3 lượt, mở Hội thoại, thấy 2 lượt đầu, không thấy lượt cuối, gõ trả lời, hiện đáp án, chấm Đúng, stats đổi.
- `npm run build`.
- Failure path: dialogue rỗng/không có lượt cuối không vào queue; chấm khi chưa hiện đáp án bị chặn.

## Acceptance criteria
- STUDY-18: hiện đoạn hội thoại khuyết một lượt; người học nói hoặc gõ lượt còn thiếu rồi tự chấm.
- Lượt cuối không lộ trước khi bấm `Hiện lượt cuối`.
- `Đúng` = Good, `Cần ôn` = Again; `review_logs` ghi `mode = 'dialogue'`.
- Nút `Nói` chỉ hiện khi trình duyệt hỗ trợ; lỗi quyền hiện inline và vẫn gõ được.
- Queue hội thoại chỉ chứa card template `-dialogue`; các chế độ khác không đổi số thẻ.

## Out of scope
- Chấm nội dung câu trả lời tự động, so khớp ngữ nghĩa, chấm phát âm.
- Nhiều lượt khuyết trong một đoạn, hội thoại tiếng Nhật (note type ja chưa có trường `dialogue`).
- Học gộp deck cha (DECK-5).

## Risk
- `SpeechRecognition` không có ở Firefox/Safari cũ; phải ẩn nút thay vì vỡ màn.
- Ẩn dòng cuối là quy ước; nếu người dùng đặt lượt khuyết ở giữa, app sẽ ẩn sai. Ghi rõ trong hint và nâng lên cú pháp đánh dấu khi có nhu cầu.
- Thêm một view mới chạm nav/rail; phải kiểm tra 390px để thanh điều hướng không tràn.
