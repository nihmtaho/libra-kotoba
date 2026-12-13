---
title: Học nhanh và gộp deck cha
updated: 2026-12-05
---
# Học nhanh và gộp deck cha

## Problem
Mỗi deck đã có số liệu nhưng muốn học phải mở Ghi chú hoặc đổi deck trong màn Study; deck cha còn bỏ sót thẻ của deck con. PRD yêu cầu nút học nhanh trên từng deck (DECK-4) và học deck cha thì gộp deck con (DECK-5).

## Use cases
1. Người học bấm Flashcard / Gõ từ / Cloze ngay trên card của deck và vào phiên luôn, không qua màn bắt đầu.
2. Người học tạo deck con, thêm ghi chú vào deck con, rồi học deck cha: phiên có cả thẻ của deck con.
3. Người học chấm một thẻ rồi quay về danh sách deck: số mới/đến hạn đổi ngay, không cần reload.

## Structure
- `src/db/sqlite/worker.ts` — `listStudyCards` mở rộng phạm vi deck thành cây con bằng CTE đệ quy (như `deck-stats.sql`), giữ nguyên giới hạn ngày và thứ tự due/new.
- `src/db/memory.ts` — cùng quy tắc cây con cho test double.
- `src/features/decks/DeckCard.tsx` — thêm nhóm nút `Học nhanh Flashcard/Gõ từ/Cloze` với accessible name kèm tên deck.
- `src/features/decks/DecksView.tsx` — handler đặt `currentDeckId`, gọi `startSessionAtom` với owner tương ứng, rồi `setView`.
- `e2e/study.spec.ts` / `e2e/decks.spec.ts` — test gộp deck cha, học nhanh, stats cập nhật ngay.
- Không thêm RPC hay cột DB; dùng queue và review hiện có.

## Code style
- Theo pattern decks: styled-components trong file component, transient props, nút dùng `Button`/`IconButton` sẵn có.
- Không `any`; không đổi chữ ký `listStudyCards` nếu không cần.

## Decisions
- Học một deck luôn gộp toàn bộ deck con (DECK-5); không có toggle "chỉ deck này" trong slice này.
- Quick action khởi động phiên ngay: set deck → `startSession(owner)` → `setView`, nên màn Study không hiện nút `Bắt đầu học`.
- Chỉ 3 nút theo PRD DECK-4 (Flashcard, Gõ từ, Cloze); Hội thoại vẫn vào từ nav.
- Deck rỗng hoặc không có thẻ vẫn hiện nút; màn Study tự hiện empty state.
- Stats sau khi chấm đã tự cập nhật qua `dbVersionAtom`; slice này chỉ thêm e2e chứng minh.

## Test plan
- `npm run verify`, `npm run build`.
- `npm run test:e2e -- --grep "study: parent deck merges children|deck: quick study"` — deck cha + con, note ở con, học cha thấy thẻ; quick action vào thẳng phiên; chấm xong stats đổi ngay.
- Regression toàn bộ `npm run test:e2e`.
- Failure path: deck không có thẻ → phiên rỗng, không lỗi; deck con vẫn chỉ học thẻ của mình.

## Acceptance criteria
- DECK-4: mỗi card deck có nút Flashcard, Gõ từ, Cloze; bấm vào là mở phiên của đúng deck, không qua start panel.
- DECK-5: `listStudyCards(deck cha)` trả thẻ của mọi deck con; `listStudyCards(deck con)` chỉ trả thẻ của con.
- DECK-3: sau khi chấm một thẻ, số mới/đến hạn trên danh sách deck đổi ngay khi quay lại.
- Queue/giới hạn ngày vẫn đúng khi gộp; không nhân đôi thẻ.
- 390px: nhóm nút không tràn ngang.

## Out of scope
- Sync, import/export, stats heatmap.
- Toggle chọn deck con khi học; học gộp nhiều deck không có quan hệ cha-con.
- Quick action Hội thoại.

## Risk
- CTE cây con có thể lặp nếu `parent_id` tạo chu trình; dùng `UNION` (không `ALL`) như `deck-stats.sql` để dừng.
- Đặt deck + start + view trong cùng một event có thể race với async atom; e2e quick-study phải chứng minh phiên mở đúng deck, không phải deck trước đó.
- Nút mới trên card deck có thể làm vỡ layout 390px; kiểm tra bằng e2e + mắt.
