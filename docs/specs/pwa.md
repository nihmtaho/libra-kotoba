---
title: PWA cài được và offline
updated: 2026-12-12
---
# PWA cài được và offline

## Problem
App tự nhận là local-only PWA nhưng chưa có manifest hay service worker: không cài được lên desktop/home screen, và reload khi mất mạng sẽ mất app dù dữ liệu vẫn nằm trong OPFS. Người học trên điện thoại phải giữ tab trình duyệt và không dùng được khi offline, trái với PWA-1–4 và chỉ số "offline 100%".

## Use cases
1. Người dùng mở app lần đầu, cài từ Chrome/Edge (desktop) hoặc "Thêm vào Home Screen" (Safari iOS/macOS); app mở standalone với icon và tên.
2. Sau lần tải đầu, tắt mạng rồi mở lại; app shell, deck/note hiện có và phiên học vẫn chạy vì dữ liệu ở OPFS.
3. Có bản mới; app hiện banner "Có bản cập nhật"; bấm "Cập nhật" thì tải lại bản mới, bấm "Để sau" thì giữ phiên hiện tại.

## Structure
- `package.json` — devDependency `vite-plugin-pwa` 2.x (peer Vite 8 đã xác nhận) và `workbox-window` nếu peer yêu cầu; thêm `pretest:e2e` để build trước khi Playwright chạy.
- `vite.config.ts` — `VitePWA`: manifest, `registerType: 'prompt'`, Workbox precache app shell + `js/css/html/svg/woff2/wasm/png`, `globIgnores: ['kuromoji/**']`, `navigateFallback: '/index.html'`, runtime cache `/kuromoji/` kiểu CacheFirst.
- `public/icons/` — PNG 192, 512, maskable 512, apple-touch 180 sinh từ `public/favicon.svg`; commit file, không thêm dependency runtime.
- `index.html` — `apple-touch-icon`, meta iOS; manifest do plugin inject.
- `src/vite-env.d.ts` — thêm `vite-plugin-pwa/react` types.
- `src/ui/UpdatePrompt.tsx` — banner dùng `useRegisterSW`; `src/App.tsx` render cạnh `AppShell`.
- `playwright.config.ts` — thêm project `pwa` (testMatch `pwa.spec.ts`, baseURL 4173) và webServer preview; project `chromium` ignore file này.
- `e2e/pwa.spec.ts` — first load, tạo deck, chờ SW ready, reload, offline, reload, mở Library thấy deck; kiểm manifest/icons.
- `docs/PROJECT.md` — trạng thái và module map (T3).

## Code style
- Không viết service worker tay; cấu hình Workbox qua plugin, theo mẫu `vite-plugin-pwa` chính thức.
- Banner styled-components tại chỗ, copy tiếng Việt, dùng `Button` sẵn có; tham chiếu `src/ui/Notice.tsx` cho tone và `src/features/settings/SettingsView.tsx` cho bố cục.
- Test PWA chạy trên `vite preview` (production build), không chạy dev, vì SW tắt ở dev.
- Không thêm UI kit hay state mới; banner là local state.

## Test plan
- `npm run verify` — typecheck virtual module, lint; unit hiện có không đổi.
- `npm run build` — sinh `dist/manifest.webmanifest`, `dist/sw.js`, icon; precache manifest chứa `sqlite3-*.wasm` và font, không chứa `kuromoji/`.
- `npm run test:e2e` — 35 test cũ + test PWA: load, tạo deck, SW ready, reload, offline, reload, Today + deck trong Library; manifest/icons trả 200; không console error.
- Failure path: offline trước lần tải đầu → trình duyệt báo lỗi mạng (hành vi mong đợi); offline khi tra kuromoji lần đầu → gợi ý cách đọc báo lỗi inline, app vẫn dùng được.
- Manual: cài Chrome/Edge; Safari macOS/iOS; build hai lần để thấy banner và bấm cập nhật.

## Acceptance criteria
- [ ] PWA-1: manifest có name/short_name/start_url/scope/display standalone/theme_color/lang vi; icon 192, 512, maskable và apple-touch 180.
- [ ] PWA-2: sau lần tải đầu, offline reload vẫn render app shell; deck tạo trước đó mở được; `sw.js` precache wasm/font, không precache `kuromoji/`.
- [ ] PWA-3: bản mới hiện banner; "Cập nhật" tải bản mới; "Để sau" không reload giữa phiên.
- [ ] PWA-4: cài được trên Chrome/Edge desktop và Safari macOS/iOS (kiểm tay, ghi kết quả vào task).
- [ ] `npm run test:e2e` chạy 35 test cũ + PWA test, tất cả xanh; `npm run verify`, `npm run build` xanh.
- [ ] Banner không đè Dock ở 390px, không tràn ngang.
- [ ] `bash scripts/check-docs.sh` sạch.

## Out of scope
- Push notification, background sync, share target, custom install button (`beforeinstallprompt`), app badge.
- Cache kuromoji lần đầu; offline lần đầu tra từ điển vẫn cần mạng.
- Tự động hoá cài đặt trên iOS/Android; chỉ kiểm tay.
- MEDIA compression, backup changes, sync, Tauri.
- Changelog "có gì mới" trong banner.

## Decisions
- `registerType: 'prompt'` thay vì `autoUpdate`: không reload giữa phiên học; PWA-3 yêu cầu người dùng chọn.
- Precache app shell + wasm + font; loại kuromoji 17 MB khỏi precache, cache theo nhu cầu.
- Một Playwright config, hai webServer (dev 5173, preview 4173) để `npm run test:e2e` vừa kiểm dev vừa kiểm production SW.

## Risk
- iOS Safari có thể evict OPFS/service worker sau 7 ngày không dùng với site chưa cài; PWA đã cài giảm rủi ro nhưng không bảo đảm. Backup reminder hiện có vẫn là lưới an toàn; kiểm tay trên iOS.
- 17 MB kuromoji được cache sau lần dùng đầu; máy ít dung lượng có thể bị evict. Không precache để tránh tải 17 MB cho mọi người.
- SW cũ có thể phục vụ asset cũ: chỉ `skipWaiting` khi người dùng bấm Cập nhật; không auto-reload giữa phiên học.
- Playwright offline/SW dễ flaky: chờ `navigator.serviceWorker.ready` và reload có kiểm soát; CI retry 1.
- Giả định: `vite-plugin-pwa` 2.x chạy với Vite 8 (đã xác nhận peer deps) và Workbox 7.
