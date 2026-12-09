---
title: Thống kê học tập
updated: 2026-12-09
---
# Thống kê học tập

## Problem
Người học chỉ thấy số thẻ đến hạn hiện tại, không biết mình đã ôn bao nhiêu, nhớ tốt đến đâu hay thẻ sẽ dồn vào ngày nào. PRD yêu cầu STATS-1–4; dữ liệu `review_logs` và `cards` đã có nhưng chưa có truy vấn hay màn hình nào đọc chúng.

## Use cases
1. Người học mở mục Thống kê, thấy heatmap 12 tháng gần nhất và chuỗi ngày học hiện tại.
2. Người học chọn một deck (hoặc tất cả) và khoảng 30/90/365 ngày, thấy tỉ lệ nhớ thực tế kèm số lượt ôn làm mẫu.
3. Người học xem dự báo 30 ngày tới để biết ngày nào nhiều thẻ đến hạn.

## Structure
- `src/db/queries/stats-*.sql` — bốn truy vấn aggregate: heatmap theo ngày local, retention theo subtree + mốc thời gian, forecast 30 ngày, danh sách ngày có ôn cho streak. Không kéo `review_logs` thô lên UI.
- `src/db/{types,repository,memory}.ts`, `src/db/sqlite/{protocol,client,worker}.ts` — thêm `getStats(input): Promise<StatsSnapshot>`; `input = { deckId: number | null, retentionDays: 30 | 90 | 365, now: number }`, `StatsSnapshot = { now, heatmap: { day, count }[], retention: { reviews, remembered }, forecast: { day, count }[], streak: number }`. Một RPC, một lần đọc DB.
- `src/lib/stats.ts` — thuần: `currentStreak(days, today)`, `heatmapDays(now, days)`, `forecastDays(now, days)`; unit test bằng `node:test`.
- `src/state/stats.ts` — async atom phụ thuộc `dbVersionAtom`, giữ lựa chọn deck/khoảng trong atom UI.
- `src/features/stats/StatsView.tsx` — PageHeader, heatmap, streak, retention, forecast; dùng `Card`, `Pill`, `EmptyState` sẵn có.
- `src/state/ui.ts`, `src/ui/navItems.ts`, `src/ui/Dock.tsx`, `src/ui/icons.tsx`, `src/App.tsx` — view `stats`, mục "Thống kê", icon; Dock 7 cột.
- `e2e/stats.spec.ts` — ôn thẻ rồi kiểm tra cả bốn số liệu.

## Code style
- SQL aggregate trong `src/db/queries/*.sql` như `deck-stats.sql`, tham số `?`, không nối chuỗi.
- Worker trả object đã chuẩn hoá; UI không thấy snake_case hay `SqlValue`.
- Component styled tại chỗ trong file feature, theo `DataSection.tsx`.
- Ngày local: SQL dùng `date(reviewed_at / 1000, 'unixepoch', 'localtime')`; JS dựng ngày bằng `new Date()` local, không `toISOString()`.

## Decisions
- Retention = số lượt chấm Hard/Good/Easy / tổng lượt chấm (Again = quên). Đếm theo lượt ôn, không theo thẻ; gồm mọi mode. Lý do: `review_logs` là nguồn duy nhất có mặt ở cả 5 mode; lọc state review sẽ bỏ phần lớn lượt của typing/cloze/dialogue. Đây là "tỉ lệ nhớ khi ôn", không phải true retention kiểu Anki.
- Deck scope của retention giống `deck-stats.sql`: deck đã chọn + toàn bộ deck con. "Tất cả" = toàn bộ.
- Heatmap = 365 ngày gần nhất tính cả hôm nay, mỗi ô là số lượt ôn trong ngày local.
- Streak = số ngày local liên tiếp có ít nhất một lượt ôn, tính lùi từ hôm nay; nếu hôm nay chưa ôn thì tính từ hôm qua để chuỗi không tụt về 0 trước khi học.
- Forecast = 30 ngày bắt đầu hôm nay; thẻ `state != 0` có `due` trước hôm nay dồn vào cột hôm nay; thẻ mới (`state = 0`) không tính.
- Màn Thống kê là view riêng, thêm vào Rail/Dock; Dock đổi 6 → 7 cột. Không nhét vào DataSection vì đây là màn đọc thường xuyên, không phải thao tác dữ liệu.

## Test plan
- `npm run verify` — unit test `currentStreak` (hôm nay có/không có, đứt quãng, rỗng), dựng đủ 365/30 ngày, biên tháng/năm.
- `npm run test:e2e -- --grep "stats"` — ôn vài thẻ, mở Thống kê thấy heatmap/streak/retention/forecast cập nhật; đổi deck và khoảng thời gian đổi số; reload giữ nguyên; 390px không tràn.
- `npm run build`.
- Failure path: chưa có `review_logs` → màn hình hiện empty state, không NaN/0% giả; deck không có lượt ôn → retention empty.

## Acceptance criteria
- STATS-1: heatmap 365 ngày local, đếm đúng số lượt ôn mỗi ngày; ngày không ôn = 0.
- STATS-2: retention theo deck (gồm deck con) và 30/90/365 ngày; hiện % kèm số lượt mẫu; Again là quên, Hard/Good/Easy là nhớ.
- STATS-3: forecast 30 ngày, tổng khớp số thẻ `state != 0` có `due` trong cửa sổ (quá hạn dồn hôm nay), thẻ mới không tính.
- STATS-4: streak đúng khi hôm nay có/không có lượt ôn, khi đứt quãng và khi rỗng.
- Mọi số liệu đọc từ SQLite, cập nhật sau khi chấm thẻ mà không reload; reload vẫn đúng.
- 390px: heatmap cuộn ngang trong khung, forecast và retention không tràn; bàn phím chọn được deck/khoảng.
- `bash scripts/check-docs.sh` sạch.

## Out of scope
- Thống kê theo từng note/card, thời gian phản hồi (`elapsed_ms`), phân bố grade, true retention theo state.
- Heatmap/streak theo deck; forecast theo deck.
- Biểu đồ theo giờ, export ảnh, so sánh nhiều khoảng thời gian.
- Sync/backup thay đổi gì; stats chỉ đọc dữ liệu hiện có.
- Chỉnh design tokens hay đưa `Heatmap` vào styleguide — làm khi port UI nếu cần.

## Risk
- Định nghĩa retention theo lượt ôn có thể lệch kỳ vọng "tỉ lệ nhớ" kiểu Anki (chỉ thẻ review). Muốn true retention phải lưu state cũ trong `review_logs` — cần migration trước, không sửa truy vấn là đủ.
- `review_logs` chưa có index `reviewed_at`; 12 tháng dữ liệu lớn có thể chậm. Đo trước, chỉ thêm index khi cần.
- Streak/heatmap dùng timezone của worker; đổi múi giờ sẽ dịch lịch sử. Chấp nhận cho app local.
