---
title: Git workflow
updated: 2026-12-12
---
# Git workflow

## Branches

| Branch | Base | Merges into | Purpose |
|---|---|---|---|
| `main` | — | — | Stable, release-ready. No direct commits. |
| `develop` | `main` | `main` | Integration base; every feature starts here. |
| `feature/<slug>` | `develop` | `develop` | New behaviour. Commit type `feat`. |
| `fix/<slug>` | `develop` | `develop` | Non-urgent bug fix. |
| `hotfix/<slug>` | `main` | `main`, then `develop` | Urgent fix for a released state. |
| `release/<version>` | `develop` | `develop` | Release stabilization. |

Rules:
- `main` accepts merges only from `develop` and `hotfix/**`.
- A hotfix merged into `main` must be merged back into `develop`.
- `develop` is always the base for `feature/**`.
- `release/**` never merges into `main` directly; it stabilizes, merges back into `develop`, and `develop` then moves to `main`. Tag `main` after that merge.

## Merge policy

1. Rebase the feature or fix branch onto the latest `develop`.
2. Resolve every conflict on that branch, not on `develop`.
3. Run the checks on the rebased branch.
4. Merge into `develop` with `--no-ff` so the feature stays one revertable unit.

`hotfix/**` merges into `main` first, then back into `develop` the same way.

## Commits

`type(scope): description`

- One line only: no body, no footer.
- Imperative, lower-case after the colon, at most 72 characters, no trailing period.
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- Examples: `feat(decks): add nested deck tree`, `fix(typing): ignore Enter while composing`.
- No AI co-author trailer and no "Generated with ..." line. `.githooks/commit-msg` rejects both.

## Checks

- Every commit runs `.githooks/pre-commit` → `npm run verify`: `oxlint`, `tsc --noEmit` and `node --test src/lib/*.test.ts`. A red check blocks the commit.
- Every PR runs the same `npm run verify`, `npm run build` and `npm run test:e2e` on GitHub Actions. `develop` requires the `verify` check and does not accept direct pushes.
- Every push runs `.githooks/pre-push` → `npm run test:e2e`. E2E stays out of pre-commit because it starts Vite and a browser; run it at task checkpoints and before merge.
- `git commit --no-verify` and `git push --no-verify` bypass once. Do not use them to land red code.
- TypeScript is 7.x, so `typescript-eslint` (peer `<6.1`) is not usable yet; lint uses `oxlint` with React hooks rules.

## Versions

SemVer tags on `main`: `vMAJOR.MINOR.PATCH`, starting at `v0.1.0`. The version will live in `package.json` once the app is scaffolded. A breaking change bumps MAJOR, a feature MINOR, a fix PATCH.

## Setup after clone

```sh
git config core.hooksPath .githooks
git config user.name "nihmtaho"
git config user.email "43067475+nihmtaho@users.noreply.github.com"
```

<!-- libra:allow-direct-commit -->
