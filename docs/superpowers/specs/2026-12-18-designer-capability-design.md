# Designer Capability — Design Doc

Date: 2026-12-18
Status: approved by delegation (user: «сделай правильно!» + portability + GitHub requirements)

## Intent

Give the local model (Qwen4 35B A3B via `fedora-strata`) a reusable design capability so the
same local model produces design-grade UI output. The designer catalog repo is the single
source of truth for effects: the agent decodes effect IDs (`#b47k2q`) into ready html/css/js
recipes instead of inventing effects.

## Constraints (from the user, explicit)

- **C1 — no context leakage**: nothing design-related should be pulled into sessions unrelated
  to design / UI programming. Always-on mechanisms must cost ~zero tokens; heavy knowledge must
  be on-demand only.
- **C2 — portable**: the whole setup must be transferable to another computer or a clean system
  as one unit, with a one-command setup. No manual config surgery on the target machine.
- **C3 — user delegates config**: the user does not manage OpenCode agent/skill config; the
  installer owns everything under `~/.config/opencode/` that this feature touches.
- **C4 — same local model everywhere**: no model pinning in agent definitions; agents inherit
  the session model.
- **C5 — GitHub-distributable**: publish the repo on GitHub («как все делают») so the user can
  hand an agent the repo URL and the agent installs/configures everything from scratch; a human
  must also be able to set it up manually if they know what they're doing.

## Goals

1. `web-design` skill (global): workflow + catalog access + design checklist + anti-patterns +
   performance doctrine, loaded on demand.
2. `designer` agent (global, `mode: all`): persona for design sessions; usable as primary
   (Tab-switch) and dispatchable as subagent.
3. `install.js`: idempotent zero-dep installer that copies the integration into
   `~/.config/opencode/`, substitutes the catalog path placeholder, and can verify an install.
4. README: three documented install paths — agent (from repo URL), human (commands), manual
   (hand-copy + hand-substitute).
5. GitHub publication: public repo `designer-catalog`; after push, a fresh clone installs
   cleanly (end-to-end migration proof).

## Non-goals

- No global `AGENTS.md` (deliberate — C1; can be added later as ≤5 lines if the user ever
  wants always-on work-style rules).
- No changes to catalog entries, UI, or server behavior.
- No migration of provider/model config (`opencode.json` stays per-machine; it contains local
  IPs and keys).
- No automation of GitHub account authentication — the one-time login/authorization is the
  user's step; everything around it is automated.

## Approaches considered

- **A. Global `AGENTS.md` + skill + agent** — rejected: every AGENTS.md line loads into every
  session on every project, violating C1.
- **B. Skill + agent stored in the repo (`opencode/`), copied by `install.js` with path
  placeholder substitution, repo published on GitHub** — chosen: satisfies C1 (only two
  description lines appear in unrelated sessions), C2 (repo is the portable unit; one command
  installs), C3 (installer is re-runnable, idempotent, has `--verify`), C5 (URL → clone →
  install → verify is fully agent-executable).
- **C. Register repo dirs via `skills` array in `opencode.json` + inline agent in config** —
  rejected: the installer would have to rewrite the user's provider config (risky, C3), and
  agents cannot be registered from arbitrary directories.
- **D. OpenCode HTTP skill catalog (GitHub Pages + index.json)** — rejected as over-engineering:
  extra moving parts (Pages, version bumps) for no functional gain over clone+install, which
  also works offline afterwards.

## Context cost accounting (per unrelated session)

| Mechanism | Cost | When body loads |
| --- | --- | --- |
| `web-design` skill | ~2 lines (description in skill list) | only on `skill` tool call |
| `designer` agent | ~1 line (description in subagent catalog) | only when active / dispatched |
| `AGENTS.md` | none (not created) | — |

## Components

### 1. Repo layout (portable unit)

```
designer-catalog/                    ← copy/clone this folder (or git clone from GitHub)
├── opencode/                        ← source of truth for OpenCode integration
│   ├── skills/web-design/
│   │   ├── SKILL.md                 ← workflow + rules (on-demand)
│   │   └── references/
│   │       ├── catalog.md           ← ID scheme, catalog.json schema, access, add-effect flow
│   │       ├── checklist.md         ← design checklist + performance doctrine
│   │       └── anti-patterns.md     ← what not to do
│   └── agents/designer.md           ← persona + workflow (frontmatter: mode all)
├── install.js                       ← zero-dep installer (see §2)
├── catalog.json                     ← generated registry (never hand-edit)
├── entries/  assets/  vendor/  test/  server.js  build.js  README.md
```

Source files contain the token `__CATALOG_DIR__` instead of absolute paths.

### 2. `install.js`

- Zero dependencies, Node ≥18, cross-platform (`os.homedir()`, `path`).
- Copies `opencode/skills/web-design/**` → `<dest>/skills/web-design/**` and
  `opencode/agents/designer.md` → `<dest>/agents/designer.md`, where `<dest>` defaults to
  `~/.config/opencode`.
- In every copied text file, replaces `__CATALOG_DIR__` with the installer's own directory
  (the catalog repo root on this machine).
- Flags: `--dest <dir>` (custom destination root; used by tests), `--verify` (check an existing
  install: files present, no `__CATALOG_DIR__` leftovers, catalog.json reachable at the baked
  path — exit code 0/1; lets an agent confirm a setup without changing anything).
- Idempotent: re-running overwrites (repo = source of truth). Prints a summary + reminder that
  OpenCode reloads config live (or `/reload`).
- Never touches `opencode.json` or any other existing config.

### 3. Install paths (documented in README)

1. **Agent path (C5)**: user hands the agent the repo URL → agent runs:
   `git clone <URL> && cd designer-catalog && node install.js && node install.js --verify`
   → `/reload` in OpenCode (or new session) → optional `node server.js`.
   README carries these exact commands so any agent can execute them.
2. **Human path**: same commands typed by hand.
3. **Manual path**: copy `opencode/skills/web-design/` and `opencode/agents/designer.md` into
   `~/.config/opencode/`, replace `__CATALOG_DIR__` with the repo's absolute path by hand.

### 4. Catalog resolution order (documented in the skill)

1. `__CATALOG_DIR__` (baked in at install time) → `<that>/catalog.json`
2. `$DESIGNER_CATALOG` env var → `<that>/catalog.json`
3. `~/designer-catalog/catalog.json`
4. `http://localhost:4173/catalog.json` (server: `node server.js` in repo root)

### 5. Skill content outline

- **SKILL.md**: when-to-use; workflow (decode IDs → fetch recipes → adapt to project →
  checklist → report); rules (user is not a designer — never ask design questions; catalog is
  source of truth; Russian user-facing output, English code/comments; expose tunable constants
  at the top of generated code).
- **references/catalog.md**: ID scheme + regex `/^#[3bcdfghlmnstvx][2-9abcdefhjkmnpqrstuvwxyz]{5}$/`;
  category letters (authoritative map = `categories` in catalog.json); catalog.json schema
  (`version, generated, categories, entries[{id, slug, category, title, tags, weight,
  description, html, css, js}]`); resolution order above; add-effect flow (copy
  `entries/_template.js` → fill → `npm run build` → refresh browser); frozen home-page spec note.
- **references/checklist.md**: spacing/type scale, contrast ≥4.5:1, motion purpose + duration
  norms, responsive, focus states, `prefers-reduced-motion` (catalog home canvas excepted —
  frozen spec); performance doctrine: native-first, ≤150 KB gzip start, Lighthouse ≥90,
  Tauri over Electron, lazy-mount heavy demos.
- **references/anti-patterns.md**: no stacking effects; no heavy (gpu/Three.js) on mobile
  without lazy-loading; no autoplaying audio; no low-contrast text for aesthetics; no inventing
  effects when IDs are given; no rewriting catalog recipes from memory; no design questions to
  the user.

### 6. Agent outline (`designer.md`)

- Frontmatter: `description` (what OpenCode shows when choosing an agent), `mode: all`.
  No `model`, no `permissions` (defaults; catalog reads outside the workspace follow global
  defaults — if a prompt appears once, an allow-rule can be added later).
- Body: senior web designer + frontend engineer for a non-designer user; FIRST step always
  load the `web-design` skill; workflow; rules (Russian replies, constants at top, catalog is
  truth, #v3z7mk is the user's own glitch recipe, home canvas ignores reduced-motion);
  report format (what / where / why / which constants to tune).

## Decisions (agent's calls, delegated)

- `mode: all` — Tab-switchable primary and dispatchable subagent.
- No model pinning (C4); no custom permissions.
- Skill autoinvoke: on (description is the trigger; the user must never manage this).
- File language: English config/markdown; user-facing output: Russian.
- Installer overwrites on re-run; repo is the source of truth.
- GitHub repo: **public** (user proposed publishing «как все делают»; public maximizes the
  hand-an-agent-a-link workflow). Recipes are harmless creative content; the user can flip the
  repo to private later without any code change.
- GitHub account authentication is the user's one-time step (create empty repo + URL, or
  `gh auth login`); Git Credential Manager handles the first push via browser OAuth.

## Verification

1. `npm test` — installer test (RED → GREEN) plus existing suite.
2. Real install run: installed files contain the real catalog path, zero `__CATALOG_DIR__`
   leftovers, existing user config untouched; `node install.js --verify` exits 0.
3. Migration proof: `git clone` the repo into a temp dir → `node install.js --dest <tmp>` →
   installed files carry the temp clone's path, `--verify` exits 0.
4. OpenCode discovery: `web-design` skill and `designer` agent visible after config reload
   (live watcher or `/reload`).
5. Smoke: dispatch `designer` with a sample task (apply one effect ID to a scratch file).
6. After GitHub push: `git clone <URL>` fresh → install → verify (end-to-end).

## Migration recipe (goes into README)

1. Copy or clone the `designer-catalog` folder to the new machine (Node ≥18 required).
2. `node install.js` (or `npm run install:opencode`); confirm with `node install.js --verify`.
3. OpenCode: `/reload` or start a new session.
4. Optional: `node server.js` → http://localhost:4173 (catalog browsing + search fallback).