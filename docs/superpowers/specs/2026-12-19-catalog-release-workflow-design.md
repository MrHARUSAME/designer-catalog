# Catalog Release Workflow + Session Entry — Design

**Date:** 2026-12-19
**Status:** approved by user (verbal, 2026-12-19; trigger wording refined by user same day)

## Intent and why

The user works on the Designer Catalog daily (or every few days), each day in a
fresh OpenCode session. Two gaps block that routine:

1. **GitHub access is fragile.** The `gh` binary lives in a system temp folder,
   and git's credential helper points at that exact path. Temp cleanup breaks
   both `git push` and release creation for every future session.
2. **No standard session kickoff.** A new session has no built-in way to resume
   "filling the catalog": where the repo is, how to check state, what the
   canonical flows are, what comes next.

Additionally, catalog additions must ship as **versioned GitHub Releases** with
an automatic changelog describing changes versus the previous version. Today
there are no tags and no releases at all.

## Goals

- **G1 — Durable GitHub access from any session.** Move portable `gh` to a
  stable per-user location (`%USERPROFILE%\.local\bin`), re-point the git
  credential helper, verify auth + push. Machine-level: every new session
  inherits it. The gh auth token lives in AppData and survives the move.
- **G2 — One-command releases.** `npm run release [minor|patch|major]`:
  clean-tree check → build + tests (abort on failure) → auto-changelog from
  the `entries/` diff against the previous git tag → bump version → commit
  `release: vX.Y.Z` → tag → push → GitHub Release via `gh` with per-effect
  cards (ID, title, category, weight, description). `--dry-run` previews the
  notes without publishing. If `gh` is unavailable: print notes + manual
  upload instructions instead of failing.
- **G3 — Standard session kickoff.** New skill `catalog-work`, triggers:
  «Designer Catalog» in any form, «Каталог карточек», and catalog-fill
  phrasing (user's wording, 2026-12-19). The skill orients any fresh session:
  repo path → `git pull` → state check (`npm test`, backlog) → canonical
  add-effect flow → release flow → frozen decisions → backlog. Complemented by
  a repo-local `AGENTS.md` (tracked) for sessions opened inside the repo.
- **G4 — Baseline + durable state.** First release **v1.0.0** tags the current
  28 effects as the comparison baseline. Project state and backlog live in
  tracked files (AGENTS.md / docs), never only in the local gitignored ledger,
  so any session or machine sees what comes next.

## Non-goals

- No GitHub Actions / CI (local zero-dep script only; CI may layer on later).
- No npm publishing (`package.json` stays `private: true`).
- No catalog content changes in this work — effect expansion is the next,
  separate task once the pipeline exists.
- No card screenshots in release notes — text cards only.

## Anti-goals (failure conditions)

- A release requires hand-editing changelog text.
- Any published artifact (notes, docs, skill) contains personal data — the
  pre-publication audit rule extends to everything new.
- The kickoff skill fails to fire on the user's trigger phrases.

## Constraints

- Zero dependencies, Node ≥ 18, Windows-first, PowerShell-friendly (repo doctrine).
- Repo = source of truth; portable setup via the existing `install.js`.
- No global AGENTS.md (context-leak rule): repo-local AGENTS.md + on-demand
  skills only.
- Public repo hygiene: nothing personal in any new file (generic paths only,
  e.g. `%USERPROFILE%`).
- Frozen: ID scheme `#`+letter+5 chars; `#v3z7mk` user recipe; perf doctrine;
  catalog schema `version: 1` stays the FORMAT version. Content version lives
  in `package.json` + git tag `vX.Y.Z` + a new `catalogVersion` field embedded
  into `catalog.json` by `build.js` (read from package.json).

## Approaches considered

1. **Local zero-dep release script + stable gh + `catalog-work` skill + repo
   AGENTS.md (CHOSEN).** Fits repo doctrine: portable, offline, previewable
   (`--dry-run`), no CI infrastructure. Skill triggers make kickoff work from
   any session regardless of working directory; AGENTS.md covers sessions
   opened inside the repo.
2. **GitHub Actions auto-release on tag.** Rejected for now: YAML/CI infra in
   a repo without CI, no dry-run preview, slower iteration. Can layer later.
3. **Manual GitHub UI releases.** Rejected: error-prone, no auto-changelog,
   contradicts the one-command routine.
4. **AGENTS.md only (no skill).** Rejected as the sole mechanism: does not
   load for sessions opened outside the repo folder. Kept as a complement.

## The how — user decisions

- Skill triggers: «Designer Catalog» in any form + «Каталог карточек»
  (+ catalog-fill phrasing). — user, 2026-12-19
- Version scheme: semver for catalog content — new effects → minor,
  description/typo fixes → patch, breaking changes or effect removals → major.
  First release v1.0.0 = baseline of the current 28 effects. — proposed, accepted
- Release flow: clean tree → build + tests (abort on failure) → changelog from
  `entries/` diff vs previous tag → bump package.json → commit → tag → push →
  `gh release create` with notes; gh missing → print notes + manual steps.
  — proposed, accepted
- `build.js` embeds `catalogVersion` (from package.json) into `catalog.json`.
  — proposed, accepted
- `install.js` generalized to copy ALL skills under `opencode/skills/*`
  (catalog-work joins web-design); tests extended accordingly. — proposed, accepted

## What's left to the builder

- Exact stable gh path handling and PATH notes; changelog rendering details
  (card layout, category grouping); AGENTS.md and skill body wording; test
  coverage for the diff/changelog logic; commit granularity per task.

## Work order

- **A.** Stable gh + credential helper re-point + verify (auth, push test).
- **B.** `release.js` + `build.js` catalogVersion + tests + README section.
- **C.** Repo `AGENTS.md` + `opencode/skills/catalog-work/` + install.js
  generalization + tests.
- **D.** v1.0.0 baseline release through the pipeline; backlog file updated;
  final verification (fresh-clone e2e re-run).