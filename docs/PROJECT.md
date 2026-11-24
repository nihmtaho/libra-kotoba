---
title: Kotoba Deck Studio
updated: 2026-11-25
---
# Kotoba is a local-only PWA for practising conversational Japanese and English with self-made decks, for self-learners and working professionals who keep their study data on their own device.

## Run & verify

The app shell runs on Vite; the data layer is a memory adapter.

- Install: `npm install`
- Dev: `npm run dev` → http://localhost:5173
- Build: `npm run build` (TypeScript + Vite)
- Tests: none yet.
- Project docs: `bash scripts/check-docs.sh docs/PROJECT.md docs/GIT.md docs/specs/deck-management.md docs/tasks/deck-management.md` (must print nothing).
- Mockup and styleguide: `open docs/kotoba_deck/index.html` and `open docs/design/styleguide.html` (reference only).
- "Right" on 2026-11-25: `npm run build` passes; headless Chrome at 1440×900 and 390×844 renders the shell, creates a deck, opens the notes placeholder, reports no console errors, and `scrollWidth` equals 390 on mobile. Keyboard: skip link first, Enter opens the create dialog on the name field, Esc closes it. The deck store is in memory and resets on reload.

## Module map

| Path | What it does | Where it breaks |
|---|---|---|
| `docs/prd/PRD.md` | Feature contract, data model, stack and acceptance IDs (DECK, NOTE, STUDY, SRS, ...). | §6 open questions still block phase order; code must cite the IDs instead of drifting. |
| `docs/design/DESIGN.md`, `COMPONENTS.md`, `styleguide.*` | Source of truth for UI: design rules, component contracts and live browser styleguide. | Rules are prose; the static styleguide does not enforce them in code, so app components can drift unless checked. |
| `docs/kotoba_deck/*` | Interactive HTML mockup: shell, study loops, mascot. | Reference only: hand-written JS/CSS, `localStorage` and fake FSRS; not the app. |
| `src/ui/`, `src/theme.ts` | Theme tokens, GlobalStyle, app shell, Rail/Dock, form and action primitives. | Static styles; no visual regression tests yet. |
| `src/features/` | Deck list and create dialog; notes and study views are placeholders. | Only deck creation exists; no notes or study. |
| `src/state/`, `src/db/` | Jotai UI/data atoms, `Repository` interface, memory adapter and target SQLite schema. | Memory only; the SQLite/OPFS worker is not wired, so data resets on reload. |

## Features

Status is based on `src/`. The app shell is in progress; the rest is planned.

| Feature | Status | Stopped at | Docs |
|---|---|---|---|
| Deck CRUD, nesting, live stats (DECK-1–5) | in progress | create only; memory adapter; T1 in progress, T3a done | [PRD](prd/PRD.md) §2.1 · [spec](specs/deck-management.md) · [tasks](tasks/deck-management.md) |
| Notes, tags, search, furigana, note types (NOTE-1–9) | planned | not started | `docs/prd/PRD.md` §2.2 |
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
- The app starts on a memory `Repository` implementation so the shell can be built without OPFS; the SQLite adapter replaces it behind the same interface.
- React + TypeScript + Vite, styled-components v6, Jotai; no third-party UI kit (PRD §5, UI-1). The design is bespoke and must work offline.
- `docs/design/DESIGN.md` is the source of truth for UI; `COMPONENTS.md` and `styleguide.html` are its component contracts and live reference. Tokens mirror `docs/kotoba_deck/style.css` and port to `theme.ts`, so the app follows one design source.
- FSRS through `ts-fsrs`; every study mode maps its result to a rating and writes `review_logs` (SRS-1, STUDY-21). One scheduler for all modes.
- Note fields and card templates are JSON (NOTE-6). Adding a language must not require a schema migration.
- UI copy is Vietnamese; study content is Japanese and English (PRD header). The audience is Vietnamese speakers learning those languages.
- The `docs/kotoba_deck` mockup is a visual and interaction reference only; the app is not built from its hand-written JS/CSS. Its `localStorage` and fake scheduler contradict DATA-1 and SRS-1.
- Git: `main` is release-stable, `develop` is the integration base; `feature/**` branches from `develop` and rebases before merge; only `develop` and `hotfix/**` reach `main`; hotfixes back-merge to `develop` (see `docs/GIT.md`).

## Next

1. Execute `docs/tasks/deck-management.md` starting at T1: SQLite worker + create/reload, then edit/delete, nesting and persistence guardrails.
2. After it ships, write the notes spec (NOTE-1–9) and its task plan.
3. After notes, wire the flashcard study loop to `ts-fsrs`, then typing and cloze.
