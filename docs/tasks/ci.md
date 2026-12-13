---
title: CI trên pull request
updated: 2026-12-12
spec: ../specs/ci.md
plan: ../plans/2026-12-12_ci.md
---
# CI trên pull request

Stopped at: all tasks done (T1–T3). CI gate live on `develop`.

Verified 2026-12-12: PR #1 `verify` pass 2m18s; `npm run verify` (96 unit tests), `npm run build` and `npm run test:e2e` (35) pass; PR #2 with a failing unit test was `BLOCKED` and closed; direct push was rejected.

## Checkpoint — after T1
Workflow `verify` xanh trên PR #1; `npm run verify`, `npm run build`, `npm run test:e2e` vẫn xanh local.

- [x] **T1 — Workflow verify**
      Done means: PR vào `develop` chạy job `verify` xanh và đã merge; log có đủ lint/typecheck/unit/build/e2e; `npm run test:e2e` local vẫn 35/35.
      Touches: `.github/workflows/ci.yml`, `playwright.config.ts`
      Detail: [T1](../plans/2026-12-12_ci.md#task-1)

## Checkpoint — after T2
`gh api repos/nihmtaho/libra-kotoba/rules/branches/develop` thấy `verify` là required check; push trực tiếp bị từ chối; PR đỏ bị chặn, PR xanh merge được.

- [x] **T2 — Bật cổng trên develop**
      Done means: push trực tiếp vào `develop` bị từ chối; PR có unit test sai ở trạng thái `blocked`; PR xanh merge được với 0 approval.
      Touches: ruleset `develop protection` (remote), `docs/plans/2026-12-12_ci.md`
      Depends on: T1
      Detail: [T2](../plans/2026-12-12_ci.md#task-2)

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh` xanh; `PROJECT.md` và `GIT.md` khớp thực tế.

- [x] **T3 — Docs và verify cuối**
      Done means: `bash scripts/check-docs.sh docs/PROJECT.md docs/GIT.md docs/specs/ci.md docs/tasks/ci.md docs/plans/2026-12-12_ci.md` sạch; `PROJECT.md` row CI = done; `GIT.md` ghi cổng CI.
      Touches: `docs/PROJECT.md`, `docs/GIT.md`, `docs/tasks/ci.md`
      Depends on: T2
      Detail: [T3](../plans/2026-12-12_ci.md#task-3)
