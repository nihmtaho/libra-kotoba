---
title: CI trên pull request
updated: 2026-12-12
---
# CI trên pull request

## Problem
`develop` đã có ruleset chặn push trực tiếp và yêu cầu PR, nhưng không có check nào chạy trên PR. Cổng duy nhất là pre-push trên máy tác giả: chỉ chạy e2e, không chạy lint/typecheck/unit/build, và bypass được bằng `--no-verify`. Một PR đỏ vẫn merge được, nên quy tắc bảo vệ hiện chỉ là hình thức.

## Use cases
1. Người làm mở PR vào `develop`; GitHub Actions tự chạy job `verify` và hiện kết quả trên PR.
2. Job đỏ; nút merge bị chặn và log chỉ rõ bước hỏng (lint, typecheck, unit, build hay e2e).
3. Sửa và push thêm commit; workflow chạy lại, check cũ bị thay; xanh thì merge được. Sau khi merge, push vào `develop` chạy lại cùng job.

## Structure
- `.github/workflows/ci.yml` — workflow `CI`, job `verify`: checkout, Node 24 + npm cache, `npm ci`, `npm run verify`, `npm run build`, cài Chromium cho Playwright, `npm run test:e2e`; upload `test-results/` khi đỏ. Trigger `pull_request` và `push` cho `develop` (và `main` khi `main` được push).
- `playwright.config.ts` — thêm `retries: process.env.CI ? 1 : 0`; không đổi test nào.
- Ruleset `develop protection` (remote, không phải file) — thêm required status check `verify`, hạ approval về 0, bỏ bypass; xoá classic branch protection để chỉ còn một nguồn chính sách. Payload và lệnh `gh api` nằm trong plan T2.
- `docs/GIT.md` — ghi cổng CI và việc `develop` không nhận push trực tiếp (T3).

## Code style
- YAML 2 space, `runs-on: ubuntu-latest`, pin major hiện hành (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-artifact@v7`), dùng `npm ci` thay vì `npm install`.
- Không secret, không deploy; chỉ dùng `${{ github.* }}` có sẵn.
- Tên job `verify` là check context; đổi tên phải đổi ruleset cùng lúc.
- Workflow tối giản, không matrix, không composite action, theo mẫu GitHub Actions chính thức.

## Test plan
- `npm run verify`, `npm run build`, `npm run test:e2e` — vẫn xanh trên máy trước khi bật cổng.
- Trên GitHub: mở PR với một unit test cố tình sai → `verify` đỏ, merge bị chặn; sửa lại → xanh, merge được.
- `git push origin HEAD:develop` và `git push --force` → bị từ chối.
- Failure path: job đỏ phải upload `test-results/` (trace Playwright) để đọc được lỗi trên CI.

## Acceptance criteria
- [ ] PR vào `develop` tự chạy job `verify`; check hiện trong PR.
- [ ] `verify` chạy đủ lint, typecheck, unit (96 test), build và e2e (35 test) trên Node 24.
- [ ] `verify` đỏ chặn merge; `verify` xanh cho merge với 0 approval.
- [ ] Push trực tiếp, force push và xoá `develop` bị từ chối kể cả với admin.
- [ ] Classic branch protection đã xoá; chỉ còn ruleset `develop protection`.
- [ ] Job đỏ upload `test-results/`.
- [ ] `bash scripts/check-docs.sh` sạch.

## Out of scope
- Deploy, release, tag, publish; CI chỉ kiểm.
- Matrix OS/browser, coverage, visual regression, Lighthouse.
- Chạy `check-docs.sh` trong CI; docs vẫn kiểm ở pre-commit/pre-push.
- Cache Playwright browser, Dependabot, auto-merge, PR template, required signatures.
- Bảo vệ `main` khi `main` chưa được push.

## Decisions
- Một ruleset thay vì classic protection + ruleset: hai lớp chính sách dễ lệch; ruleset hỗ trợ required check và bypass list. Classic bị xoá.
- 0 approval, không bypass: GitHub không cho tự approve PR; approval 1 chỉ là hình thức. Cổng thật là `verify`.
- Không path filter: required check phải luôn báo, nếu không PR chỉ sửa docs sẽ treo.

## Risk
- E2E trên runner chậm và dễ flaky hơn máy local; `retries: 1` và trace giảm nhiễu, nhưng retry có thể che flake. Nếu flake lặp lại, tách e2e khỏi required check thay vì bỏ CI.
- Bật required check trước khi workflow xanh lần đầu sẽ khoá mọi merge; thứ tự bắt buộc: T1 xanh trên PR, rồi T2 mới bật cổng.
- "0 approval, không bypass" khiến admin không push trực tiếp được; sửa khẩn cấp phải mở PR hoặc sửa ruleset. Chấp nhận vì repo solo, không có on-call.
