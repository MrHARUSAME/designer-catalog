---
name: catalog-work
description: Use when the task is catalog work — наполнение каталога, работа над каталогом, релиз каталога in Designer Catalog (Каталог карточек). Session entry for the repo: pull first, follow the entry → build → test → release loop, respect the hard rules.
---

# Catalog Work

Session entry for working on Designer Catalog («Каталог карточек») — the local
zero-dependency catalog of UI effects living in `__CATALOG_DIR__`. The repo is the
source of truth; this skill orients you and keeps every change on the sanctioned path.

## Workflow

1. **cd to the repo.** Work inside `__CATALOG_DIR__` (the repo path baked in at
   install time). Quote the path in commands if it contains spaces or Cyrillic.
2. **Pull first.** `git pull` before any change — the repo is shared and may have
   moved since your last session.
3. **Green baseline.** Run `npm test` before touching anything; know the starting
   state, and leave it no worse.
4. **Read the backlog.** Open the repo's `AGENTS.md`: orientation, frozen
   decisions, and the current backlog live there. Take the next item from the
   backlog; do not invent scope.
5. **Work loop** — one item at a time:
   - Add or edit an entry: copy `entries/_template.js` →
     `entries/<category>-<name>.js` and fill it in (ID scheme and field rules:
     `AGENTS.md`).
   - `npm run build` — validates the entry and regenerates `catalog.json`.
   - `npm test` — must stay green.
   - `npm run release [minor|patch|major]` — ship it: changelog, tag, GitHub
     Release. New effects → `minor`; text/description fixes → `patch`; breaking
     changes → `major`. Preview with `npm run release -- --dry-run` (writes
     nothing, tags nothing).

## Hard rules

- **Never push `backup-full-history`** — a local-only branch; pushing it leaks
  history that must stay off the remote.
- **No personal data in commits** — the repo is public: no local account names,
  no machine-specific absolute paths, no private notes. Repo paths in installed
  files go through the `__CATALOG_DIR__` token, substituted at install time only.
- **The repo is the source of truth.** Installed copies under `~/.config/opencode`
  are overwritten by `node install.js` (repo = truth); edit sources in the repo,
  never the installed files. Re-install after changing anything under `opencode/`.
- **Details live in `AGENTS.md`** — quickstart, add-effect flow, release flow,
  frozen decisions (ID scheme, `#v3z7mk`, perf doctrine), and hygiene. Read it
  before any non-trivial change; it is the longer form of this skill.

## Report format

- **What** — entry/entries added or changed, IDs included.
- **Where** — files touched (`entries/`, `AGENTS.md`, …).
- **Released** — version and kind, or «not released yet» with the reason.
