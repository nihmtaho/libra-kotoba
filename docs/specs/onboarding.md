---
title: Onboarding và bộ thẻ mẫu
updated: 2026-12-13
---
# Onboarding và bộ thẻ mẫu

## Problem
Một cài đặt mới mở ra với 0 bộ thẻ: Today chỉ có "Đến thư viện", Library chỉ có "Tạo bộ thẻ" và form trống. Người học phải tự nghĩ nội dung trước khi thấy giá trị của app, nên thời gian đến thẻ đầu tiên dài và dễ bỏ cuộc. App đã có import deck JSON, note type tiếng Nhật và FSRS; thiếu một bộ thẻ mẫu và một lời mời rõ ràng ở empty state.

## Use cases
1. Người dùng mới mở Library, thấy empty state, bấm "Dùng bộ thẻ mẫu"; deck "Nhập môn giao tiếp" xuất hiện với 12 ghi chú, mở được và học được ngay.
2. Người dùng mới mở Today, thấy empty state, bấm "Dùng bộ thẻ mẫu"; deck được tạo, Today hiện deck và nút "Ôn ngay" để vào phiên đầu tiên.
3. Người dùng không thích nội dung mẫu, xoá deck như deck thường; empty state trở lại và không có dữ liệu mẫu tự sinh lại.

## Structure
- `src/lib/sample-deck.ts` — hằng `SAMPLE_DECK: DeckJson`: deck `ja`, glyph `入`, 12 note chào hỏi/công sở; fields `expression`, `reading`, `furigana`, `meaning`, `example`, `exampleVi`, `cloze`, `jlpt`, `politeness`; tags.
- `src/lib/sample-deck.test.ts` — `validateDeckJson` chấp nhận dữ liệu; đủ 12 note; mọi note có expression/reading/meaning; ít nhất 10 note có cloze; không có media ref.
- `src/state/onboarding.ts` — `addSampleDeckAtom`: gọi `repository.importDeck(SAMPLE_DECK)`, bump `dbVersionAtom`, set `currentDeckIdAtom`; trả `Result<number>`; giữ một promise in-flight để double click không tạo hai deck.
- `src/features/decks/DecksView.tsx` — empty state thêm nút "Dùng bộ thẻ mẫu", trạng thái đang tạo, lỗi inline; danh sách deck tự cập nhật sau import (T1).
- `src/features/today/TodayView.tsx` — empty state thêm nút mẫu là hành động chính, "Đến thư viện" là phụ; copy onboarding; lỗi inline (T2).
- `e2e/onboarding.spec.ts` — DB trắng, sample từ Library và Today, reload, học thẻ đầu, xoá deck.
- `docs/PROJECT.md` — row feature và module map.

## Code style
- Dữ liệu mẫu là hằng TypeScript có type `DeckJson`, không fetch file lúc chạy; không thêm schema hay migration.
- Dùng lại `repository.importDeck` và `validateDeckJson`; atom trả `Result`, không throw; UI dùng `Button`, `EmptyState`, `ErrorText` sẵn có.
- Copy tiếng Việt, câu ngắn; nút "Dùng bộ thẻ mẫu", trạng thái "Đang tạo…"; không dùng dấu chấm than.
- Không thêm modal/tour; onboarding nằm ngay trong empty state.

## Test plan
- `npm run verify` — unit test sample deck hợp lệ, đủ 12 note, required fields, cloze, không media.
- `npm run test:e2e -- --grep "onboarding"` — Library trắng → sample → deck 12 ghi chú/36 mới → reload còn → xoá; Today trắng → sample → Today hiện deck → "Ôn ngay" vào phiên đầu.
- Failure path: `repository.importDeck` lỗi → lỗi inline, nút bật lại; double click chỉ tạo một deck.
- `npm run build`.

## Acceptance criteria
- [ ] `SAMPLE_DECK` qua `validateDeckJson`, language `ja`, 12 note, mọi note có expression/reading/meaning; 36 card (3/note: recognition, recall, cloze; không audio).
- [ ] Library empty state có "Dùng bộ thẻ mẫu"; một click tạo đúng một deck, hiện 12 ghi chú và 36 mới; reload vẫn còn.
- [ ] Today empty state có cùng nút; sau import Today hiện deck và "Ôn ngay"; bấm vào phiên thấy thẻ đầu.
- [ ] Nút disabled khi đang tạo; lỗi import hiện inline; double click không nhân đôi deck.
- [ ] Deck mẫu xoá được như deck thường; empty state trở lại; không auto-seed.
- [ ] Bàn phím dùng được; 390px không tràn.
- [ ] `bash scripts/check-docs.sh` sạch.

## Out of scope
- Auto-seed khi mở app, tour/modal nhiều bước, progress hay "đã xem onboarding".
- Bộ thẻ mẫu tiếng Anh, audio/hình ảnh, media trong sample.
- Nút reset "khôi phục dữ liệu mẫu"; import sample từ file.
- Schema, migration, note type mới; thay đổi FSRS.

## Decisions
- Dùng đường import deck JSON sẵn có thay vì seed DB/migration: sample là deck thường, xoá được, memory adapter dùng lại được, không tăng schema.
- Chỉ hiện CTA khi `decks.length === 0`; không lưu trạng thái onboarding. Người dùng xoá sample sẽ thấy lại CTA, chấp nhận.
- T1 làm Library trước (nơi deck sống); T2 làm Today (màn đầu tiên) để hoàn tất onboarding.

## Risk
- Chất lượng tiếng Nhật/tiếng Việt của 12 note cần review tay. Giảm rủi ro: 5 note đầu lấy từ mockup đã có, 7 note còn lại ngắn và phổ biến; unit test chỉ kiểm cấu trúc, không kiểm nghĩa.
- Double click có thể tạo hai deck nếu atom không dedupe; dùng promise in-flight ở module scope.
- `importDeck` là ghi DB thật; lỗi OPFS phải hiện inline và không làm mất empty state.
- Sample deck 36 card mới có thể vượt giới hạn new/ngày; Today sẽ chỉ hiện theo limit, không phải lỗi.
