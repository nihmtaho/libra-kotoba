---
title: Kotoba Deck Studio
updated: 2026-11-25
---
# Kotoba is a local-only PWA for practising conversational Japanese and English with self-made decks, for self-learners and working professionals who keep their study data on their own device.

## Run & verify

No app exists yet; the only runnable artifact is the static mockup.

- Mockup: `open docs/kotoba_deck/index.html` (no build step; demo data lives in `localStorage`).
- Design styleguide: `open docs/design/styleguide.html` (static, no build).
- Check: `node --check docs/kotoba_deck/{app,chrome,data,study,typing}.js` passed on 2026-11-25, and every local `src` / `href` in `index.html` resolves. The mockup has not been opened in a browser yet.
- Tests: none.
- Project docs: `bash scripts/check-docs.sh docs/PROJECT.md docs/GIT.md` (must print nothing).
- "Right" today (not yet seen in a browser): the five mockup views render and the flashcard, cell-typing and cloze loops accept input. The real app has no green signal until it is scaffolded.

## Module map

| Path | What it does | Where it breaks |
|---|---|---|
| `docs/prd/PRD.md` | Feature contract, data model, stack and acceptance IDs (DECK, NOTE, STUDY, SRS, ...). | §6 open questions still block phase order; code must cite the IDs instead of drifting. |
| `docs/design/DESIGN.md`, `COMPONENTS.md`, `styleguide.*` | Source of truth for UI: design rules, component contracts and live browser styleguide. | Rules are prose; the static styleguide does not enforce them in code, so app components can drift unless checked. |
| `docs/kotoba_deck/index.html`, `style.css` | Visual reference: paper theme, left rail, five views, dialogs. | Hand-written CSS with CSS variables; the app must rebuild it with styled-components, not paste it. |
| `docs/kotoba_deck/app.js` | Demo deck/note CRUD dialogs, view routing, toasts, speech, `localStorage`. | No SQLite and no FSRS; data is a single JSON blob. |
| `docs/kotoba_deck/typing.js` | Mockup romaji→kana converter and cell/free typing checks. | Custom converter; the app is specified to use wanakana and real IME handling. |
| `docs/kotoba_deck/study.js` | Mockup study sessions and grading for flash, type and cloze. | Ratings are fake, not `ts-fsrs`. |
| `docs/kotoba_deck/chrome.js` | Pixel mascot, command palette, keyboard shortcuts, rail/nav sync. | Relies on globals from `app.js`; decorative, not the app's component layer. |

## Features

All product features are planned; no application code exists. Status comes from the PRD only.

| Feature | Status | Stopped at | Docs |
|---|---|---|---|
| Deck CRUD, nesting, live stats (DECK-1–5) | planned | not started | `docs/prd/PRD.md` §2.1 |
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
| Styled-components UI system (UI-1–8) | planned | not started | `docs/prd/PRD.md` §5.1 |
| Jotai state layer (STATE-1–8) | planned | not started | `docs/prd/PRD.md` §5.2 |

## Decisions

- Local-first: no account, no cloud, no third-party analytics; sync is optional and off by default (PRD §1.2, SYNC-2). Privacy and offline use are the product.
- SQLite WASM on OPFS (`opfs-sahpool`, inside a worker) now, behind a repository interface shared with Tauri's file-backed SQLite (DATA-1, DESK-2/3). One schema, two hosts.
- React + TypeScript + Vite, styled-components v6, Jotai; no third-party UI kit (PRD §5, UI-1). The design is bespoke and must work offline.
- `docs/design/DESIGN.md` is the source of truth for UI; `COMPONENTS.md` and `styleguide.html` are its component contracts and live reference. Tokens mirror `docs/kotoba_deck/style.css` and port to `theme.ts`, so the app follows one design source.
- FSRS through `ts-fsrs`; every study mode maps its result to a rating and writes `review_logs` (SRS-1, STUDY-21). One scheduler for all modes.
- Note fields and card templates are JSON (NOTE-6). Adding a language must not require a schema migration.
- UI copy is Vietnamese; study content is Japanese and English (PRD header). The audience is Vietnamese speakers learning those languages.
- The `docs/kotoba_deck` mockup is a visual and interaction reference only; the app is not built from its hand-written JS/CSS. Its `localStorage` and fake scheduler contradict DATA-1 and SRS-1.
- Git: `main` is release-stable, `develop` is the integration base; `feature/**` branches from `develop` and rebases before merge; only `develop` and `hotfix/**` reach `main`; hotfixes back-merge to `develop` (see `docs/GIT.md`).

## Next

1. Settle the phase order (PRD §6.1) and record it here; the PRD says this must happen before coding.
2. Scaffold Vite + React + TypeScript with styled-components and Jotai on `feature/app-shell`; port `theme.ts`, `GlobalStyle`, `AppShell` and `Rail` from `docs/kotoba_deck/style.css` following `docs/design/DESIGN.md`, with no data layer yet.
3. Start the first feature slice named by that order on a `feature/**` branch from `develop`.
