---
title: Onboarding và bộ thẻ mẫu
updated: 2026-12-13
spec: ../specs/onboarding.md
---
# Onboarding và bộ thẻ mẫu

## Goal
Người dùng mới có một deck học được ngay trong một click, và biết đường tự tạo deck nếu muốn. Sample deck là deck thường, xoá được, không có schema mới.

## Architecture
`SAMPLE_DECK` là một `DeckJson` 12 note tiếng Nhật. `addSampleDeckAtom` gọi `repository.importDeck`, bump `dbVersionAtom` để danh sách deck tự cập nhật, set `currentDeckIdAtom` để Today chọn deck mới, và giữ một promise in-flight để double click không tạo hai deck. Library empty state là nơi sample sống (T1); Today empty state là lối vào đầu tiên (T2). Không auto-seed, không lưu trạng thái onboarding.

## Tech Stack
React 19, Jotai, styled-components, SQLite/OPFS repository, Playwright, `node:test`.

## Spec
[Onboarding và bộ thẻ mẫu](../specs/onboarding.md)

## Global Constraints
- Sample deck 12 note `ja`, 36 card (3/note: recognition, recall, cloze; không audio).
- Dùng `repository.importDeck` và `validateDeckJson`; không migration, không seed DB.
- Không auto-seed; CTA chỉ hiện khi chưa có deck; sample xoá được.
- Atom trả `Result`, không throw; UI có loading, disabled và lỗi inline.
- 390px không tràn; keyboard dùng được; CI `verify` phải xanh.

## Review Focus
- Double click "Dùng bộ thẻ mẫu" tạo đúng một deck.
- Deck mẫu hiện 12 ghi chú và 36 mới; reload còn; xoá được.
- Today sau import hiện deck và "Ôn ngay"; phiên đầu có thẻ.
- Lỗi import hiện inline và nút bật lại.
- `npm run verify` (97 unit), `npm run build`, `npm run test:e2e` (38) xanh.

## File Structure
- `src/lib/sample-deck.ts` (mới)
- `src/lib/sample-deck.test.ts` (mới)
- `src/state/onboarding.ts` (mới)
- `src/features/decks/DecksView.tsx`
- `src/features/today/TodayView.tsx`
- `e2e/onboarding.spec.ts` (mới)
- `docs/PROJECT.md`, `docs/tasks/onboarding.md`

<a id="task-1"></a>
### Task 1: Sample deck và Library CTA
**Interfaces**
- Consumes: `DeckJson`, `validateDeckJson`, `repository.importDeck`, `dbVersionAtom`, `currentDeckIdAtom`.
- Produces: `SAMPLE_DECK`, `addSampleDeckAtom`, nút "Dùng bộ thẻ mẫu" ở Library empty state.

**Steps**
1. Tạo `src/lib/sample-deck.ts` với 12 note tiếng Nhật (chào hỏi, nhờ vả, công sở), fields đúng note type ja; 5 note đầu lấy từ mockup, 7 note còn lại ngắn và phổ biến.
2. Viết `src/lib/sample-deck.test.ts`: `validateDeckJson(SAMPLE_DECK)` khác null; 12 note; required fields; ít nhất 10 cloze; không media.
3. Tạo `src/state/onboarding.ts`: `addSampleDeckAtom` dedupe in-flight, import, bump `dbVersionAtom`, set `currentDeckIdAtom`, trả `Result<number>`.
4. Sửa `DecksView` empty state: nút mẫu, `sampleState`, `sampleError`, gọi atom; `ErrorText role="alert"` khi lỗi; nút disabled khi đang tạo.
5. Viết `e2e/onboarding.spec.ts` test `onboarding: sample deck from library`: DB trắng → Library → bấm mẫu → deck "Nhập môn giao tiếp" hiện 12 ghi chú/36 mới → reload còn → xoá deck → empty state trở lại.
6. Chạy `npm run verify`, `npm run build`, `npm run test:e2e -- --grep "onboarding"`.

<a id="task-2"></a>
### Task 2: Today onboarding
**Interfaces**
- Consumes: `addSampleDeckAtom`, `decksAtom`, `currentDeckIdAtom`.
- Produces: Today empty state có nút mẫu là hành động chính, "Đến thư viện" là phụ, copy onboarding.

**Steps**
1. Sửa `TodayView` empty state: thêm nút "Dùng bộ thẻ mẫu" (primary) trước "Đến thư viện" (secondary); copy "Bắt đầu với 12 câu giao tiếp có sẵn, hoặc tự tạo bộ thẻ."
2. Thêm loading/disabled và lỗi inline; sau import Today tự hiện deck nhờ `decksAtom` và `currentDeckIdAtom`.
3. Mở rộng `e2e/onboarding.spec.ts` test `onboarding: sample deck from today`: DB trắng → Today → bấm mẫu → deck hiện → "Ôn ngay" → thấy thẻ đầu; 390px không tràn.
4. Chạy `npm run test:e2e -- --grep "onboarding"` và `npm run verify`.

<a id="task-3"></a>
### Task 3: E2E cuối và docs
**Interfaces**
- Consumes: sample deck, hai empty state, e2e.
- Produces: `PROJECT.md` row done, task file ticked, full suite xanh.

**Steps**
1. Chạy `npm run verify`, `npm run build`, `npm run test:e2e` (38 test).
2. Cập nhật `docs/PROJECT.md` row Onboarding + sample deck = done, module map, `## Next` (bỏ onboarding, còn JMdict).
3. Tick T1–T3 trong `docs/tasks/onboarding.md`, ghi kết quả verify/build/e2e và manual 390px.
4. Chạy `bash scripts/check-docs.sh docs/PROJECT.md docs/specs/onboarding.md docs/tasks/onboarding.md docs/plans/2026-12-13_onboarding.md`; sửa mọi FAIL.
5. Push nhánh, mở PR, chờ `verify` xanh, merge bằng PR flow.
