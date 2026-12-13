---
title: PWA cài được và offline
updated: 2026-12-12
spec: ../specs/pwa.md
plan: ../plans/2026-12-12_pwa.md
---
# PWA cài được và offline

Stopped at: all tasks done (T1–T3). PWA install/offline/update live.

Verified 2026-12-13: `npm run verify` (96 unit), `npm run build` and `npm run test:e2e` (36: 35 + PWA) pass; Chrome CDP installability has no manifest or installability errors; manual preview offline reload and update banner (build A → build B → Cập nhật) pass. Safari macOS/iOS install remains manual.

## Checkpoint — after T1
`npm run build` sinh manifest và sw; `dist/sw.js` có wasm/font và không có `kuromoji/`; manual preview: load một lần, offline, reload vẫn thấy Today.

- [x] **T1 — Manifest, icon và offline shell**
      Done means: `npm run build` pass; `dist/manifest.webmanifest` đủ field và 4 icon; `dist/sw.js` precache wasm/font, không có `kuromoji/`; `npm run test:e2e` 35/35.
      Touches: `package.json`, `package-lock.json`, `vite.config.ts`, `index.html`, `public/icons/`
      Detail: [T1](../plans/2026-12-12_pwa.md#task-1)

## Checkpoint — after T2
`npm run verify` và `npm run build` xanh; manual hai build: banner hiện, Cập nhật tải bản mới, Để sau không reload; 390px không tràn.

- [x] **T2 — Banner cập nhật**
      Done means: bản mới hiện banner "Có bản cập nhật"; bấm Cập nhật tải bản mới, bấm Để sau giữ phiên; banner không đè Dock ở 390px.
      Touches: `vite.config.ts`, `src/vite-env.d.ts`, `src/ui/UpdatePrompt.tsx`, `src/App.tsx`
      Depends on: T1
      Detail: [T2](../plans/2026-12-12_pwa.md#task-2)

## Checkpoint — after T3
`npm run verify`, `npm run build`, `npm run test:e2e` và `bash scripts/check-docs.sh` xanh; 35 test cũ + PWA test pass; `PROJECT.md` row PWA = done.

- [x] **T3 — E2E PWA và docs**
      Done means: `npm run test:e2e` chạy 35 test cũ + PWA test, tất cả xanh; offline reload thấy deck đã tạo; `bash scripts/check-docs.sh` sạch.
      Touches: `package.json`, `playwright.config.ts`, `e2e/pwa.spec.ts`, `docs/PROJECT.md`, `docs/tasks/pwa.md`
      Depends on: T1, T2
      Detail: [T3](../plans/2026-12-12_pwa.md#task-3)
