---
title: Thống kê học tập
updated: 2026-12-09
spec: ../specs/stats.md
---
# Thống kê học tập

Stopped at: all tasks done (T1–T4). STATS-1–4 implemented.

Verified 2026-12-09: `npm run verify` (93 unit tests), `npm run build` and `npm run test:e2e` (35 tests) pass.

## Checkpoint — after T1
`npm run verify` và `npm run build` xanh. `getStats` trả đủ bốn số liệu từ SQLite; empty DB trả 0/[] không NaN; unit test ngày local và streak pass.

- [x] **T1 — Query + logic thuần**
      Done means: `npm run verify` pass; `npm run build` pass; `src/lib/stats.test.ts` phủ `currentStreak` (hôm nay có/không có, đứt quãng, rỗng), `heatmapDays` đủ 365 ngày, `forecastDays` đủ 30 ngày; `repository.getStats({deckId:null, retentionDays:90, now})` trên DB rỗng trả `{heatmap:[], retention:{reviews:0,remembered:0}, forecast:[], streak:0}`; memory adapter trả cùng shape.
      Touches: `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts`, `src/db/sqlite/protocol.ts`, `src/db/sqlite/client.ts`, `src/db/sqlite/worker.ts`, `src/db/queries/stats-*.sql`, `src/lib/stats.ts`, `src/lib/stats.test.ts`
      Depends on: none

## Checkpoint — after T2
`npm run build` xanh. Mở mục Thống kê thấy heatmap và streak thật; empty DB có empty state; Dock 7 cột ở 390px.

- [x] **T2 — View + heatmap + streak**
      Done means: `npm run build` pass; Rail/Dock có mục "Thống kê" mở view mới; heatmap 365 ô đọc `getStats`, ô có lượt ôn đậm hơn, `title`/`aria-label` đúng ngày và số lượt; streak hiện số ngày; DB chưa có lượt ôn hiện empty state, không NaN; 390px heatmap cuộn ngang trong khung, Dock 7 cột không tràn.
      Touches: `src/state/stats.ts`, `src/state/ui.ts`, `src/features/stats/StatsView.tsx`, `src/ui/navItems.ts`, `src/ui/Dock.tsx`, `src/ui/icons.tsx`, `src/App.tsx`
      Depends on: T1

## Checkpoint — after T3
`npm run build` xanh. Đổi deck/khoảng thời gian đổi retention; forecast hiện 30 ngày; số liệu cập nhật sau khi chấm thẻ, không reload.

- [x] **T3 — Retention + forecast**
      Done means: `npm run build` pass; chọn "Tất cả" hoặc một deck và 30/90/365 ngày đổi tỉ lệ nhớ + số lượt mẫu; deck không có lượt ôn hiện empty state; forecast 30 cột, tổng khớp thẻ `state != 0` đến hạn, quá hạn dồn hôm nay, thẻ mới không tính; sau khi chấm thẻ trong phiên học, mở lại Thống kê thấy số mới mà không reload.
      Touches: `src/features/stats/StatsView.tsx`, `src/state/stats.ts`
      Depends on: T2

## Checkpoint — after T4
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh docs/PROJECT.md docs/specs/stats.md docs/tasks/stats.md` xanh. Manual: 390×844 và bàn phím.

- [x] **T4 — E2E + responsive + docs**
      Done means: `npm run test:e2e -- --grep "stats"` pass; `npm run verify` pass; `npm run build` pass; e2e ôn thẻ rồi kiểm tra heatmap/streak/retention/forecast, reload giữ số, 390px không tràn; `docs/PROJECT.md` row Stats = done, module map cập nhật, các checkbox trong file này đã tick; `bash scripts/check-docs.sh` sạch.
      Touches: `e2e/stats.spec.ts`, `docs/PROJECT.md`, `docs/tasks/stats.md`
      Depends on: T3
