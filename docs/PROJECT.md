---
title: Kotoba Deck Studio
updated: 2026-11-25
---
# Kotoba is a local-only PWA for practising conversational Japanese and English with self-made decks, for self-learners and working professionals who keep their study data on their own device.

## Run & verify

The app shell runs on Vite; the data layer is SQLite on OPFS.

- Install: `npm install`
- Dev: `npm run dev` → http://localhost:5173
- Build: `npm run build` (TypeScript + Vite)
- Tests: `npm run test:unit` (note logic; red until T2) and `npm run test:e2e` (Playwright: create/reload, nested decks, edit/delete, persistence warning, storage error).
- Project docs: `bash scripts/check-docs.sh docs/PROJECT.md docs/GIT.md docs/specs/deck-management.md docs/tasks/deck-management.md docs/specs/notes-management.md docs/tasks/notes-management.md` (must print nothing).
- Mockup and styleguide: `open docs/kotoba_deck/index.html` and `open docs/design/styleguide.html` (reference only).
- "Right" on 2026-11-25: `npm run build`, `npm run test:e2e` (5 tests: create/reload, nested decks, edit/delete, persistence warning, storage error) and `bash scripts/check-deck-stats.sh` pass; a production `npm run preview` create → reload keeps the deck. Headless Chrome at 1440×900 and 390×844: deck list, nested parent label, dialogs and banners fit; `scrollWidth` 390; keyboard skip link and dialog flow work. The storage-error test intentionally aborts the worker and logs the expected console error; normal flows are clean. SQLite runs on OPFS; there is no silent memory fallback.

## Module map

| Path | What it does | Where it breaks |
|---|---|---|
| `docs/prd/PRD.md` | Feature contract, data model, stack and acceptance IDs (DECK, NOTE, STUDY, SRS, ...). | §6 open questions still block phase order; code must cite the IDs instead of drifting. |
| `docs/design/DESIGN.md`, `COMPONENTS.md`, `styleguide.*` | Source of truth for UI: design rules, component contracts and live browser styleguide. | Rules are prose; the static styleguide does not enforce them in code, so app components can drift unless checked. |
| `docs/kotoba_deck/*` | Interactive HTML mockup: shell, study loops, mascot. | Reference only: hand-written JS/CSS, `localStorage` and fake FSRS; not the app. |
| `src/ui/`, `src/theme.ts` | Theme tokens, GlobalStyle, app shell, Rail/Dock, form and action primitives. | Static styles; no visual regression tests yet. |
| `src/features/` | Deck list, create/edit/delete dialogs, confirmation and nested parent label; notes and study views are placeholders. | Notes spec is ready but not built, so nonzero aggregate counts are only proven by `check-deck-stats.sh`; study is a placeholder. |
| `src/state/`, `src/db/` | Jotai UI/data atoms, `Repository` interface, SQLite/OPFS worker/client, migrations, schema and stats query. | List/create/edit/delete, nesting, aggregate stats and persistence guardrails are wired; no notes/cards yet. |

## Features

Status is based on `src/`. The app shell is in progress; the rest is planned.

| Feature | Status | Stopped at | Docs |
|---|---|---|---|
| Deck CRUD, nesting, live stats (DECK-1–5) | in progress | deck management slice done (T1–T4); quick-study/parent-study actions pending | [PRD](prd/PRD.md) §2.1 · [spec](specs/deck-management.md) · [tasks](tasks/deck-management.md) |
| Notes, tags, search, furigana, note types (NOTE-1–9) | specced | tests-first written (red); T1 implementation next | [PRD](prd/PRD.md) §2.2 · [spec](specs/notes-management.md) · [tasks](tasks/notes-management.md) |
| Flashcards, two directions, 4-grade review (STUDY-1–4) | planned | not started | `docs/prd/PRD.md` §2.3 |
| Cell typing and free typing (STUDY-5–13) | planned | not started | `docs/prd/PRD.md` §2.3 |
| Cloze and dialogue response (STUDY-14–18) | planned | not started | `docs/prd/PRD.md` §2.3 |
| Session progress, speech, review logging (STUDY-19–21) | planned | not started | `docs/prd/PRD.md` §2.3 |
| FSRS scheduling (SRS-1–5) | planned | not started | `docs/prd/PRD.md` §2.4 |
| Local DB, backup, import/export (DATA-1–8) | planned | not started | `docs/prd/PRD.md` §2.5 |
| PWA install and offline shell (PWA-1–4) | planned | not started | `docs/prd/PRD.md` §2.6 |
| Media compression and storage (MEDIA-1–4) | planned | not started | `docs/prd/PRD.md` §2.7 |
| Stats: heatmap, retention, forecast, streak (STATS-1–4) | planned | not started | `docs/prd/PRD.md` §2.8 |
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
- FSRS through `ts-fsrs`; every study mode maps its result to a rating and writes `review_logs` (SRS-1, STUDY-21). One scheduler for all modes.
- Note fields and card templates are JSON (NOTE-6). Adding a language must not require a schema migration.
- Note types are seeded data, not user-editable in the notes slice; two types cover `ja` and `en`. A deck with notes cannot change language, because field remapping would silently lose meaning (see notes spec).
- Notes generate cards per applicable template; editing a note never resets FSRS fields on a card that has been reviewed (NOTE-7).
- UI copy is Vietnamese; study content is Japanese and English (PRD header). The audience is Vietnamese speakers learning those languages.
- The `docs/kotoba_deck` mockup is a visual and interaction reference only; the app is not built from its hand-written JS/CSS. Its `localStorage` and fake scheduler contradict DATA-1 and SRS-1.
- Git: `main` is release-stable, `develop` is the integration base; `feature/**` branches from `develop` and rebases before merge; only `develop` and `hotfix/**` reach `main`; hotfixes back-merge to `develop` (see `docs/GIT.md`).

## Next

1. Execute `docs/tasks/notes-management.md` at T1: migration 2, seeded note types and the read path.
2. T2 then makes the red unit tests green (pure note logic, create note, card generation), followed by T3–T6.
3. After notes, wire the flashcard study loop to `ts-fsrs`, then typing and cloze.
4. Add deck quick-study actions (DECK-4) and parent-deck merged study (DECK-5) when the study slice exists.
