---
title: Onboarding và bộ thẻ mẫu
updated: 2026-12-13
spec: ../specs/onboarding.md
plan: ../plans/2026-12-13_onboarding.md
---
# Onboarding và bộ thẻ mẫu

Stopped at: all tasks done (T1–T3). Onboarding + sample deck live.

Verified 2026-12-13: `npm run verify` (97 unit), `npm run build` and `npm run test:e2e` (38) pass; Library and Today sample tests pass; 12 ghi chú/36 mới, reload/delete, first flashcard and 390px covered.

## Checkpoint — after T1
`npm run verify` (97 unit), `npm run build` và `npm run test:e2e -- --grep "onboarding"` xanh. Library trắng → bấm mẫu → deck 12 ghi chú/36 mới; reload còn; xoá được.

- [x] **T1 — Sample deck và Library CTA**
      Done means: `npm run verify` pass; Library empty state có nút mẫu; một click tạo đúng một deck "Nhập môn giao tiếp" với 12 ghi chú/36 mới; reload còn; xoá deck đưa empty state trở lại.
      Touches: `src/lib/sample-deck.ts`, `src/lib/sample-deck.test.ts`, `src/state/onboarding.ts`, `src/features/decks/DecksView.tsx`, `e2e/onboarding.spec.ts`
      Detail: [T1](../plans/2026-12-13_onboarding.md#task-1)

## Checkpoint — after T2
`npm run verify` và `npm run test:e2e -- --grep "onboarding"` xanh. Today trắng → bấm mẫu → deck hiện → "Ôn ngay" vào phiên đầu; 390px không tràn.

- [x] **T2 — Today onboarding**
      Done means: Today empty state có nút mẫu là hành động chính; sau import Today hiện deck và "Ôn ngay"; phiên flashcard mở thẻ đầu; nút disabled khi đang tạo; 390px không tràn.
      Touches: `src/features/today/TodayView.tsx`, `e2e/onboarding.spec.ts`
      Depends on: T1
      Detail: [T2](../plans/2026-12-13_onboarding.md#task-2)

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` (38) và `bash scripts/check-docs.sh` xanh; `PROJECT.md` row Onboarding = done.

- [x] **T3 — E2E cuối và docs**
      Done means: `npm run test:e2e` 38/38; `bash scripts/check-docs.sh` sạch; `PROJECT.md` row Onboarding + sample deck = done; `Next` chỉ còn JMdict.
      Touches: `e2e/onboarding.spec.ts`, `docs/PROJECT.md`, `docs/tasks/onboarding.md`
      Depends on: T1, T2
      Detail: [T3](../plans/2026-12-13_onboarding.md#task-3)
