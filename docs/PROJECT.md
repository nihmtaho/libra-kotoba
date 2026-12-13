---
title: Kotoba Deck Studio
updated: 2026-12-13
---
# Kotoba is a local-only PWA for practising conversational Japanese and English with self-made decks, for self-learners and working professionals who keep their study data on their own device.

## Run & verify

The app shell runs on Vite; the data layer is SQLite on OPFS.

- Install: `npm install`
- Dev: `npm run dev` → http://localhost:5173
- Build: `npm run build` (TypeScript + Vite)
- Lint: `npm run lint` (oxlint). Verify: `npm run verify` (lint + typecheck + unit); the pre-commit hook runs it.
- Tests: `npm run test:unit` (note/card logic, media, SRS, romaji/cells, cloze, dialogue, backup, deck IO, Anki mapping) and `npm run test:e2e` (Playwright: 38 flows: 37 dev + 1 PWA offline); the pre-push hook runs e2e.
- CI: every PR runs `npm run verify`, `npm run build` and `npm run test:e2e` on GitHub Actions; `develop` requires the `verify` check and blocks direct pushes.
- Project docs: `bash scripts/check-docs.sh docs/PROJECT.md docs/GIT.md docs/specs/deck-management.md docs/tasks/deck-management.md docs/specs/notes-management.md docs/tasks/notes-management.md` (must print nothing).
- Mockup and styleguide: `open docs/kotoba_deck/index.html` and `open docs/design/styleguide.html` (reference only).
- "Right" on 2026-11-25: `npm run build`, `npm run test:e2e` (5 tests: create/reload, nested decks, edit/delete, persistence warning, storage error) and `bash scripts/check-deck-stats.sh` pass; a production `npm run preview` create → reload keeps the deck. Headless Chrome at 1440×900 and 390×844: deck list, nested parent label, dialogs and banners fit; `scrollWidth` 390; keyboard skip link and dialog flow work. The storage-error test intentionally aborts the worker and logs the expected console error; normal flows are clean. SQLite runs on OPFS; there is no silent memory fallback.
- "Right" on 2026-11-25 (notes T1): `npm run verify`, `npm run build` and `bash scripts/check-notes-schema.sh` pass. Migration 2 seeds two note types (12 ja / 13 en fields, 4 / 5 templates); the worker returns both note types and an empty note list for a new deck. Notes e2e stays red until T3/T4.
- "Right" on 2026-11-25 (agent guards): dialogs render only when needed (no `open` prop, so no prop-driven reset effect); `react/exhaustive-deps` and `react/set-state-in-effect` are errors; deck writes return `Result<_, AppError>` and the dialog renders `error.message` instead of inventing copy; library totals come from `library-totals.sql` through the repository, not from summing deck stats in the UI. `npm run verify`, `npm run build`, `e2e/decks.spec.ts` and `bash scripts/check-deck-stats.sh` pass.
- "Right" on 2026-12-04 (notes T2–T6): `npm run verify` (16 unit tests), `npm run build` and `npm run test:e2e` (11 tests: 5 deck + 6 notes) pass. Notes create/edit/delete, card sync (reviewed cards preserved), search/filter, language guard, offline furigana suggestion and media attach/preview/cleanup are covered. The kuromoji dictionary is copied to `public/kuromoji/` (gitignored) before dev/build and lazy-loaded, so it is not in the main JS chunk. Recording and the 390×844 / 320×720 manual checks are still manual.
- "Right" on 2026-12-04 (study T1–T3): `npm run verify` (26 unit tests), `npm run build`, `npm run test:e2e` (13 tests: 5 deck + 6 notes + 2 study) and the three schema/doc scripts pass. FSRS v5 schedules cards through `ts-fsrs`, review writes card + `review_logs` in one transaction, the flashcard session covers flip/direction/4 grades/interval previews/summary, and per-deck new/review limits + retention persist. Web Speech, real audio playback and reduced-motion are manual checks.
- "Right" on 2026-12-04 (typing T1–T3): `npm run verify` (39 unit tests), `npm run build` and `npm run test:e2e` (17 tests: 5 deck + 6 notes + 6 study) pass. `wanakana` conversion, cell matching (ja kana / en letters), free typing, hint→Hard, wrong-answer reveal→Again, `isComposing` guard and English cells are covered; the shared "Đúng" counter counts every grade except Again. Manual IME and 390×844 checks remain.
- "Right" on 2026-12-04 (cloze T1–T3): `npm run verify` (49 unit tests), `npm run build` and `npm run test:e2e` (20 tests: 5 deck + 6 notes + 9 study) pass. Cloze parsing, kanji/kana matching, the `-cloze` queue filter, typing mode, four-choice mode with distractors from other notes, the disabled-choice hint and speech button are covered. Speech and manual layout checks remain.
- "Right" on 2026-12-04 (dialogue T1–T3): `npm run verify` (55 unit tests), `npm run build` and `npm run test:e2e` (21 tests) pass. Dialogue turns, last-turn reveal, self-grade, optional speech input and the empty-answer guard are covered; the mobile dock was widened to 6 columns. Real microphone and 390px checks remain manual.
- "Right" on 2026-12-05 (DECK-4/5): `npm run verify` (55 unit tests), `npm run build` and `npm run test:e2e` (24 tests: 7 deck + 6 notes + 11 study) pass. Parent decks study their whole subtree, every deck card has Flashcard/Gõ từ/Cloze quick actions that open the session directly, stats refresh after a grade without reload, and the quick row fits 390px. Manual keyboard/mobile checks remain.
- "Right" on 2026-12-05 (DATA backup): `npm run verify` (63 unit tests), `npm run build` and `npm run test:e2e` (27 tests) pass. Export/restore round-trips decks, notes, cards (including the FSRS day fields), review logs and media through JSON+gzip; restore is transactional and confirmed; the 7-day reminder and invalid-file path are covered. Large-media restore and Safari/Firefox remain manual.
- "Right" on 2026-12-05 (DATA deck IO): `npm run verify` (73 unit tests), `npm run build` and `npm run test:e2e` (30 tests) pass. Deck JSON/CSV export and import, header mapping, CSV quoting/newlines, all-or-nothing row errors, invalid JSON and 390px layout are covered; media refs are stripped from shared deck JSON.
- "Right" on 2026-12-05 (DATA `.apkg`): `npm run verify` (84 unit tests), `npm run build` and `npm run test:e2e` (34 tests) pass. A `.apkg` ZIP is read with fflate, the Anki SQLite is deserialized with sqlite-wasm, decks/note types/notes/cards are imported in one transaction, per-model note types render in the notes table, and typing resolves fields by role. `collection.anki21b`, media and Anki HTML fidelity remain out of scope.
- "Right" on 2026-12-09 (STATS): `npm run verify` (93 unit tests), `npm run build` and `npm run test:e2e` (35 tests) pass. Heatmap 365 days, current streak, retention by deck subtree and 30/90/365 days, forecast 30 days and empty states are covered; the 390px stats layout is covered by e2e. Manual keyboard checks remain.
- "Right" on 2026-12-13 (PWA T1–T3): `npm run verify` (96 unit tests), `npm run build` and `npm run test:e2e` (36 tests: 35 dev + 1 PWA offline) pass. Chrome installability has no manifest or installability errors; offline reload, offline deck access and the update banner (build A → build B → Cập nhật) pass. Safari macOS/iOS install remains manual.
- "Right" on 2026-12-13 (ONBOARDING): `npm run verify` (97 unit tests), `npm run build` and `npm run test:e2e` (38 tests: 37 dev + 1 PWA offline) pass. Library and Today sample CTAs create the 12-note/36-card deck, reload and delete work, the first flashcard opens and 390px has no overflow. Sample content review remains manual.

## Module map

| Path | What it does | Where it breaks |
|---|---|---|
| `docs/prd/PRD.md` | Feature contract, data model, stack and acceptance IDs (DECK, NOTE, STUDY, SRS, ...). | §6 open questions still block phase order; code must cite the IDs instead of drifting. |
| `docs/design/DESIGN.md`, `COMPONENTS.md`, `styleguide.*` | Source of truth for UI: design rules, component contracts and live browser styleguide. | Rules are prose; the static styleguide does not enforce them in code, so app components can drift unless checked. |
| `docs/kotoba_deck/*` | Interactive HTML mockup: shell, study loops, mascot. | Reference only: hand-written JS/CSS, `localStorage` and fake FSRS; not the app. |
| `src/ui/`, `src/theme.ts` | Theme tokens, GlobalStyle, app shell, Rail/Dock, form and action primitives. | Static styles; no visual regression tests yet. |
| `src/features/` | Deck list, create/edit/delete dialogs, parent label, quick-study actions; notes table/form/dialogs, furigana and media; flashcard, typing, cloze and dialogue sessions with summary; data backup, deck JSON/CSV and `.apkg` import; stats view (heatmap, retention, forecast, streak). | No PWA/sync views. |
| `src/features/data/`, `src/lib/backup.ts`, `src/lib/deck-io.ts`, `src/lib/apkg.ts` | Versioned JSON+gzip backup/restore, 7-day reminder, deck JSON/CSV export-import, Anki `.apkg` import with per-model note types. | No `.apkg` media/revlog, no `collection.anki21b`, no Anki HTML fidelity, no media in shared deck files. |
| `.github/workflows/ci.yml` | PR/push gate: lint, typecheck, unit, build and Playwright e2e on Node 24. | No deploy/release; the required check context must stay `verify`. |
| `vite.config.ts` (PWA), `public/icons/`, `src/ui/UpdatePrompt.tsx`, `e2e/pwa.spec.ts` | Manifest, service worker, update prompt, install/offline coverage. | kuromoji (17 MB) is runtime-cached, not precached; no push/background sync. |
| `src/lib/sample-deck.ts`, `src/state/onboarding.ts` | Built-in 12-note Japanese sample deck and one-click import atom used by the empty states. | Sample is a normal deck; no auto-seed, no English sample. |
| `src/state/`, `src/db/` | Jotai UI/data atoms, `Repository` interface (writes return `Result`), SQLite/OPFS worker/client, migrations 1–4, schema, deck stats/totals, note CRUD + card sync + media, FSRS scheduling + `review_logs`, stats queries (heatmap/retention/forecast/streak), backup export/restore. | No settings atom (STATE-6) or sync yet. |

## Features

Status is based on `src/`. The interactive study core, import/export, stats, backups, PWA, CI and onboarding are done; next is offline dictionary, then sync and desktop.

| Feature | Status | Stopped at | Docs |
|---|---|---|---|
| Deck CRUD, nesting, live stats, quick study (DECK-1–5) | done | DECK-1–5 complete (notes T1–T4, study-deck-actions T1–T3) | [spec](specs/study-deck-actions.md) · [tasks](tasks/study-deck-actions.md) · [PRD](prd/PRD.md) §2.1 |
| Notes, tags, search, furigana, note types, media (NOTE-1–9) | done | notes slice done (T1–T6); next is the study loop | [PRD](prd/PRD.md) §2.2 · [spec](specs/notes-management.md) · [tasks](tasks/notes-management.md) |
| Flashcard review, two directions, 4-grade review (STUDY-1–4) | done | flashcard slice done (T1–T3); typing next | [spec](specs/study-flashcards.md) · [tasks](tasks/study-flashcards.md) · [PRD](prd/PRD.md) §2.3 |
| Cell typing and free typing (STUDY-5–13) | done | typing slice done (T1–T3); cloze next | [spec](specs/study-typing.md) · [tasks](tasks/study-typing.md) · [PRD](prd/PRD.md) §2.3 |
| Cloze (STUDY-14–17) | done | cloze slice done (T1–T3) | [spec](specs/study-cloze.md) · [tasks](tasks/study-cloze.md) · [PRD](prd/PRD.md) §2.3 |
| Tình huống → phản hồi (STUDY-18) | done | dialogue slice done (T1–T3) | [spec](specs/study-dialogue.md) · [tasks](tasks/study-dialogue.md) · [PRD](prd/PRD.md) §2.3 |
| Session progress, speech, review logging (STUDY-19–21) | done | same slice as flashcard (T2–T3) | [spec](specs/study-flashcards.md) · [tasks](tasks/study-flashcards.md) |
| FSRS scheduling (SRS-1–5) | done | T1–T3 | [ADR](adr/0002-study-scheduler.md) · [spec](specs/study-flashcards.md) · [tasks](tasks/study-flashcards.md) · [PRD](prd/PRD.md) §2.4 |
| Backup/restore + reminder (DATA-3/4/7) | done | JSON+gzip backup slice done (T1–T3) | [spec](specs/data-backup.md) · [tasks](tasks/data-backup.md) · [PRD](prd/PRD.md) §2.5 |
| Import/export deck JSON/CSV (DATA-5/6) | done | JSON/CSV slice done (T1–T3) | [spec](specs/data-deck-io.md) · [tasks](tasks/data-deck-io.md) · [PRD](prd/PRD.md) §2.5 |
| Anki `.apkg` import (DATA-5) | done | `.apkg` slice done (T1–T3); `collection.anki21b` not supported | [spec](specs/data-apkg.md) · [tasks](tasks/data-apkg.md) · [PRD](prd/PRD.md) §2.5 |
| CI on PR + protected `develop` | done | T1–T3 complete; `verify` is required and direct pushes are blocked | [spec](specs/ci.md) · [tasks](tasks/ci.md) |
| PWA install and offline shell (PWA-1–4) | done | T1–T3 complete; offline shell and update prompt live; Safari/iOS install manual | [spec](specs/pwa.md) · [tasks](tasks/pwa.md) |
| Onboarding + sample deck | done | T1–T3 complete; sample deck CTA in Library and Today; 12 notes/36 cards | [spec](specs/onboarding.md) · [tasks](tasks/onboarding.md) |
| Media compression and storage (MEDIA-1–4) | planned | not started | `docs/prd/PRD.md` §2.7 |
| Stats: heatmap, retention, forecast, streak (STATS-1–4) | done | STATS-1–4 complete (T1–T4) | [spec](specs/stats.md) · [tasks](tasks/stats.md) · [PRD](prd/PRD.md) §2.8 |
| Optional self-hosted Go sync (SYNC-1–4) | planned | not started | `docs/prd/PRD.md` §2.9 |
| Tauri desktop build (DESK-1–3) | planned | not started | `docs/prd/PRD.md` §2.10 |
| Offline JMdict lookup (DICT-1–3) | planned | not started | `docs/prd/PRD.md` §2.11 |
| Styled-components UI system (UI-1–8) | in progress | shell + base primitives; no study components yet | `docs/prd/PRD.md` §5.1 |
| Jotai state layer (STATE-1–8) | in progress | UI atoms + async decks; no SQLite/query atoms yet | `docs/prd/PRD.md` §5.2 |

## Decisions

- Local-first: no account, no cloud, no third-party analytics; sync is optional and off by default (PRD §1.2, SYNC-2). Privacy and offline use are the product.
- SQLite WASM on OPFS (`opfs-sahpool`, inside a worker) now, behind a repository interface shared with Tauri's file-backed SQLite (DATA-1, DESK-2/3). One schema, two hosts.
- The app uses the SQLite/OPFS `Repository`; the memory adapter is a test double only. T1 proved the worker path with a create → reload e2e test.
- OPFS/worker failure fails visibly with a retry and never falls back to memory; a silent fallback would look healthy while losing writes on reload (DATA-2).
- React + TypeScript + Vite, styled-components v6, Jotai; no third-party UI kit (PRD §5, UI-1). The design is bespoke and must work offline.
- `docs/design/DESIGN.md` is the source of truth for UI; `COMPONENTS.md` and `styleguide.html` are its component contracts and live reference. Tokens mirror `docs/kotoba_deck/style.css` and port to `theme.ts`, so the app follows one design source.
- FSRS through `ts-fsrs` v5; every study mode maps its result to a rating and writes `review_logs` (SRS-1, STUDY-21). One scheduler for all modes; see ADR 0002 for the version and the two extra card columns.
- Flashcard grades map directly to FSRS 1–4; typing/cloze map correct-after-hint to Hard, wrong to Again (SRS-5) when those modes land.
- Note fields and card templates are JSON (NOTE-6). Adding a language must not require a schema migration.
- Note types are seeded data, not user-editable in the notes slice; two types cover `ja` and `en`. A deck with notes cannot change language, because field remapping would silently lose meaning (see notes spec).
- Notes generate cards per applicable template; editing a note never resets FSRS fields on a card that has been reviewed (NOTE-7).
- UI copy is Vietnamese; study content is Japanese and English (PRD header). The audience is Vietnamese speakers learning those languages.
- The `docs/kotoba_deck` mockup is a visual and interaction reference only; the app is not built from its hand-written JS/CSS. Its `localStorage` and fake scheduler contradict DATA-1 and SRS-1.
- Git: `main` is release-stable, `develop` is the integration base; `feature/**` branches from `develop` and rebases before merge; only `develop` and `hotfix/**` reach `main`; hotfixes back-merge to `develop` (see `docs/GIT.md`).
- Import `.apkg` supports full Anki note types (fields, templates and card generation), not just basic fields. Decided 2026-12-05 for DATA-5.
- Sync primary path is a backup file on iCloud Drive / Google Drive (SYNC-4); the self-hosted Go server (SYNC-1) is optional and deferred until requested. Decided 2026-12-05.
- Media caps and user pronunciation recording are deferred; the temporary 60 s / 8 MB / 20 MB note limits stay until MEDIA-1/2 and the recording decision land.
- Backup is a versioned JSON document compressed with gzip, not a raw SQLite file; restore overwrites all data and reloads. `.apkg` import is a separate slice with full Anki note types. Decided 2026-12-05 for DATA-3/4/5.
- CI is the merge gate on `develop`: PR required, 0 approvals (solo), required check `verify`, no bypass; classic branch protection is removed so one ruleset owns the policy. Decided 2026-12-12 for the CI slice.
- PWA updates are user-prompted, not auto-reload, so a study session is never interrupted; kuromoji is runtime-cached while the app shell, wasm and fonts are precached. Decided 2026-12-12 for the PWA slice.
- Onboarding is an empty-state CTA that imports a normal 12-note sample deck through the existing deck JSON path; no auto-seed, no schema, and the sample is deletable. Decided 2026-12-13 for the onboarding slice.

## Next

1. Offline JMdict (DICT-1–3) sau khi chốt nguồn nghĩa tiếng Việt.
2. Sync, Tauri và media compression chỉ làm khi có nhu cầu thật.
