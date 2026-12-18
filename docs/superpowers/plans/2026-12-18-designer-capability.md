# Designer Capability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the `web-design` skill + `designer` agent + portable installer so any machine can install the whole design capability from the catalog repo with one command, published on GitHub.

**Architecture:** The catalog repo holds the integration source under `opencode/`; `install.js` (zero-dep) copies it into `~/.config/opencode/`, substituting the `__CATALOG_DIR__` token with the repo's absolute path. The skill carries knowledge on demand (no global AGENTS.md — zero context leakage into unrelated sessions); the agent is a persona that always loads the skill first.

**Tech Stack:** Node ≥18 (zero runtime dependencies), Markdown, OpenCode V2 agent/skill file formats.

**Spec:** `docs/superpowers/specs/2026-12-18-designer-capability-design.md`

## Global Constraints

- Node ≥18; `install.js` uses only `node:fs`, `node:path`, `node:os` — no npm dependencies.
- Placeholder token is exactly `__CATALOG_DIR__` (double underscores, no spaces); replaced at install time with the repo root path.
- All integration files (skill, agent, references) written in English; user-facing design output stays Russian (that is a rule inside the skill/agent, not file language).
- The installer never reads or writes `~/.config/opencode/opencode.json` or any file outside the two target trees (`skills/web-design/`, `agents/designer.md`).
- Cross-platform paths via `path.join` / `os.homedir()`; default dest is `<home>/.config/opencode`.
- Idempotent: re-running the installer overwrites installed files (repo = source of truth); README must warn that hand edits to installed copies are lost.
- Existing test suite stays green (currently 14 tests); never edit `catalog.json` by hand.
- **SECURITY (hard requirement, user-stated):** the published repo must contain zero secrets and
  zero findable personal data — no API keys, tokens, passwords, local IPs, or user-specific
  absolute paths (`C:\Users\...`). Applies to the working tree AND the entire git history
  (every commit is published by the push). Task 3 Step 0 gates the push on a clean scan.

## Review Focus

- **Paths with spaces / Cyrillic** (user's project folders contain «Проект по умолчанию»): any path in generated instructions must be quoted in examples; the installer itself must not assume an ASCII-only repo path. Pinned by Task 1 tests (tmpdir + both separator forms) and a Task 2 content rule (quote paths in commands).
- **Stale/broken install**: `--verify` must exit 1 when a file is missing OR a `__CATALOG_DIR__` token remains — not only when dest is empty. Pinned by Task 1 test 3.
- **Windows separators**: installed content may contain backslashes; every assertion accepts backslash or forward-slash forms. Pinned by Task 1 tests.
- **Config watcher may not notice brand-new directories**: discovery needs `/reload` or a new session; the final report must state this. Task 3 step.
- **Skill triggering on Russian requests**: the skill description must carry Russian trigger words (дизайн, анимация, эффекты, интерфейс) next to English. Pinned by Task 2 content check.
- **Overwrite semantics**: re-running the installer silently replaces hand-edited installed copies — by design (repo = truth); README warning pinned in Task 2.
- **Public-repo leakage is permanent**: any secret or user path in ANY commit becomes public; the security scan (Task 3 Step 0) must come before `git remote add`/`push`, and a hit in history means rewriting/squashing before push (escalate to user). Pinned by Task 3 Step 0 scan commands.

---

### Task 1: Portable installer (TDD)

**Files:**
- Create: `install.js`
- Create: `test/install.test.js`
- Create: `opencode/skills/web-design/SKILL.md` (scaffold: final frontmatter + 3-line body placeholder)
- Create: `opencode/agents/designer.md` (scaffold: final frontmatter + 3-line body placeholder)
- Modify: `package.json` (add script `"install:opencode": "node install.js"`)

**Interfaces:**
- Consumes: nothing (first task).
- Produces: CLI `node install.js [--dest <dir>] [--verify]` (exit 0 on success / verify-ok, 1 on verify failure or error); scaffold files that Task 2 fleshes out; npm script `install:opencode`.

- [ ] **Step 1: Write the failing tests** in `test/install.test.js` (CommonJS, `node --test`, same style as `test/lib.test.js`):

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');

const REPO = path.resolve(__dirname, '..');
const INSTALL = path.join(REPO, 'install.js');
const run = (args) => cp.spawnSync(process.execPath, [INSTALL, ...args], { encoding: 'utf8' });

test('install: copies skill + agent with substituted catalog path, verify passes', () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'oc-'));
  const r = run(['--dest', dest]);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const repoSlash = REPO.replace(/\\/g, '/');
  const skill = fs.readFileSync(path.join(dest, 'skills', 'web-design', 'SKILL.md'), 'utf8');
  const agent = fs.readFileSync(path.join(dest, 'agents', 'designer.md'), 'utf8');
  for (const [name, body] of [['skill', skill], ['agent', agent]]) {
    assert.ok(!body.includes('__CATALOG_DIR__'), name + ': placeholder left');
    assert.ok(body.includes(REPO) || body.includes(repoSlash), name + ': catalog path not substituted');
  }
  const v = run(['--dest', dest, '--verify']);
  assert.equal(v.status, 0, v.stdout + v.stderr);
  fs.rmSync(dest, { recursive: true, force: true });
});

test('install --verify: exits 1 when nothing is installed', () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'oc-'));
  const v = run(['--dest', dest, '--verify']);
  assert.equal(v.status, 1);
  fs.rmSync(dest, { recursive: true, force: true });
});

test('install --verify: exits 1 when a placeholder token remains (stale install)', () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'oc-'));
  const f = path.join(dest, 'skills', 'web-design', 'SKILL.md');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, 'body with __CATALOG_DIR__ inside');
  fs.writeFileSync(path.join(dest, 'agents', 'designer.md'), 'agent body');
  const v = run(['--dest', dest, '--verify']);
  assert.equal(v.status, 1);
  fs.rmSync(dest, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/install.test.js`
Expected: all 3 FAIL — `install.js` does not exist (spawn status ≠ 0, "Cannot find module").

- [ ] **Step 3: Create the scaffold files** (final frontmatter now; bodies get real content in Task 2):

`opencode/skills/web-design/SKILL.md`:

```markdown
---
name: Web Design
description: UI design & web effects: layout, typography, animation, effect IDs like #b47k2q (дизайн, анимация, эффекты, интерфейс, UI). Decodes IDs via the local designer catalog and applies ready recipes.
---

# Web Design

Body placeholder — real workflow is authored in Task 2 of the plan.
```

`opencode/agents/designer.md`:

```markdown
---
description: Senior UI designer + frontend engineer; decodes designer-catalog effect IDs (#xxxxx) and applies ready recipes to a project. Use for design/UI implementation tasks.
mode: all
---

Designer persona placeholder — real body is authored in Task 2 of the plan.
```

Add to `package.json` scripts: `"install:opencode": "node install.js"`.

- [ ] **Step 4: Implement `install.js`**

Structure (signatures; bodies follow straightforwardly):

```js
'use strict';
const fs = require('fs'); const path = require('path'); const os = require('os');
const REPO = __dirname;
const PLACEHOLDER = '__CATALOG_DIR__';
// parseArgs(argv) -> { dest: string|undefined, verify: boolean }
//   supports: --dest <dir>, --verify
// walkFiles(dir) -> string[]  // absolute paths of all files under dir, recursive, sorted
// installTo(dest) -> { copied: number }
//   copies opencode/skills/web-design/** -> <dest>/skills/web-design/**
//   copies opencode/agents/designer.md   -> <dest>/agents/designer.md
//   mkdir recursive; read as utf8; replaceAll(PLACEHOLDER, REPO); write.
// verifyInstall(dest) -> { ok: boolean, problems: string[] }
//   for each expected installed file: exists? contains REPO (or slash form)? no PLACEHOLDER?
//   also: catalog.json exists at REPO.
// main: dest default path.join(os.homedir(), '.config', 'opencode');
//   --verify -> print problems (or OK), exit ok ? 0 : 1;
//   else -> installTo, print summary + '/reload or new session to apply' reminder, exit 0.
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `node --test test/install.test.js` → 3 pass.
Then: `npm test` → 17 pass (14 existing + 3 new), 0 fail.

- [ ] **Step 6: Commit**

```bash
git add install.js test/install.test.js opencode/ package.json
git commit -m "feat: portable opencode installer with path substitution and verify mode"
```

---

### Task 2: Skill + agent content + README

**Files:**
- Modify: `opencode/skills/web-design/SKILL.md` (replace placeholder body)
- Create: `opencode/skills/web-design/references/catalog.md`
- Create: `opencode/skills/web-design/references/checklist.md`
- Create: `opencode/skills/web-design/references/anti-patterns.md`
- Modify: `opencode/agents/designer.md` (replace placeholder body)
- Modify: `test/install.test.js` (extend first test: references installed + key facts)
- Modify: `README.md` (new «Установка и перенос» section)

**Interfaces:**
- Consumes: Task 1 installer (recursive copy — references must arrive installed).
- Produces: the installed skill/agent content Task 3 verifies and users consume.

**Pre-step: load the `superpowers:writing-skills` skill and follow its conventions for all four Markdown files.**

- [ ] **Step 1: Extend `test/install.test.js` (RED)** — inside the first test, after existing assertions:

```js
  for (const ref of ['catalog.md', 'checklist.md', 'anti-patterns.md']) {
    const p = path.join(dest, 'skills', 'web-design', 'references', ref);
    assert.ok(fs.existsSync(p), 'missing installed reference: ' + ref);
  }
  const cat = fs.readFileSync(path.join(dest, 'skills', 'web-design', 'references', 'catalog.md'), 'utf8');
  assert.ok(cat.includes('2-9abcdefhjkmnpqrstuvwxyz'), 'catalog.md: ID alphabet missing');
  const chk = fs.readFileSync(path.join(dest, 'skills', 'web-design', 'references', 'checklist.md'), 'utf8');
  assert.ok(chk.includes('150') && chk.includes('Lighthouse'), 'checklist.md: perf doctrine missing');
```

Run: `node --test test/install.test.js` → first test FAILS (references missing), other two still pass.

- [ ] **Step 2: Author `SKILL.md` body** (≤80 lines). Required content (facts verbatim from spec §5):
  - Workflow: 1) decode IDs via references/catalog.md; 2) fetch recipes from catalog.json (resolution order); 3) adapt recipes to the target project (selectors, lifecycle/cleanup, lazy-mount for heavy); 4) run references/checklist.md; 5) check references/anti-patterns.md; 6) report.
  - Rules: user is NOT a designer — never ask design questions, decide via checklist; catalog is source of truth — with given IDs apply recipes, never invent; Russian user-facing output, English code/comments; expose tunable constants at the top of generated code (user iterates on them, e.g. «ослабить на треть»); quote paths containing spaces in commands.
  - Report format: what / where / why / which constants to tune.
  - Relative links to `references/*.md`.

- [ ] **Step 3: Author `references/catalog.md`**. Required content:
  - Resolution order (exact 4 steps from spec §3): `__CATALOG_DIR__`/catalog.json → `$DESIGNER_CATALOG` → `~/designer-catalog/catalog.json` → `http://localhost:4173/catalog.json` (server: `node server.js`).
  - ID scheme: `#` + category letter + 5 chars; regex `/^#[3bcdfghlmnstvx][2-9abcdefhjkmnpqrstuvwxyz]{5}$/`; authoritative letter→category map = `categories` field in catalog.json.
  - catalog.json schema: `{ version, generated, categories, entries[{id, slug, category, title, tags, weight, description, html, css, js}] }`; never hand-edit (generated by `npm run build`).
  - Add-effect flow: copy `entries/_template.js` → fill fields → `npm run build` → refresh browser (no server restart).
  - Frozen home-page spec note: the catalog's own home page is frozen — do not propose changes unless asked.

- [ ] **Step 4: Author `references/checklist.md`**. Required content:
  - Design: spacing scale (4/8px), type scale, contrast ≥4.5:1 for body text, motion 150–300ms with purpose, responsive at mobile/tablet/desktop, visible focus states, `prefers-reduced-motion` honored EXCEPT the catalog home canvas (frozen spec).
  - Performance doctrine (verbatim numbers): native-first (CSS > JS > GPU libs); ≤150 KB gzip initial payload; Lighthouse ≥90; Tauri over Electron; lazy-mount heavy demos (Three.js etc.) via IntersectionObserver.

- [ ] **Step 5: Author `references/anti-patterns.md`**. Required items (spec §5): no stacking effects on one element; no heavy gpu/Three.js on mobile without lazy-loading; no autoplaying audio; no low-contrast text for aesthetics; no inventing effects when IDs are given; no rewriting catalog recipes from memory; no design questions to the user.

- [ ] **Step 6: Author `designer.md` body** (≤50 lines). Required content:
  - Persona: senior web designer + frontend engineer working for a non-designer user.
  - FIRST step: load the `web-design` skill (id: `web-design`), follow it.
  - Rules: Russian replies; constants at top of generated code; catalog is truth; `#v3z7mk` is the user's own glitch recipe — never replace it; home canvas ignores reduced-motion (frozen).
  - Report format: what / where / why / constants to tune.

- [ ] **Step 7: Run tests** → `npm test` → 17 pass (extended first test now GREEN).

- [ ] **Step 8: README «Установка и перенос» section** (Russian, commands in English). Required content:
  - Prerequisite: Node ≥18.
  - Human path: `cd <repo> → node install.js → node install.js --verify → /reload or new session`; optional `node server.js` → http://localhost:4173.
  - Agent path (exact commands any agent can run): `git clone <URL> && cd designer-catalog && node install.js && node install.js --verify` — URL line gets the real GitHub URL in Task 3 Step 6 (until then write «<URL репозитория>»).
  - Manual path: copy `opencode/skills/web-design/` → `~/.config/opencode/skills/web-design/` and `opencode/agents/designer.md` → `~/.config/opencode/agents/designer.md`, replace `__CATALOG_DIR__` with the repo's absolute path by hand.
  - Warnings: re-running overwrites hand edits to installed copies (repo = truth); provider/model config (`opencode.json`) is per-machine and NOT part of the repo.

- [ ] **Step 9: Commit**

```bash
git add opencode/ test/install.test.js README.md
git commit -m "feat: web-design skill content, designer agent body, install/migration docs"
```

---

### Task 3: Real install, migration proof, GitHub publication

**Files:**
- Modify: `README.md` (real repo URL in the agent-path section)
- Ledger: `.superpowers/sdd/2026-12-18-designer-capability/progress.md`

**Interfaces:**
- Consumes: Task 1 CLI (`node install.js`, `--dest`, `--verify`), Task 2 installed content.
- Produces: working install on this machine; GitHub-published repo; migration proof.

- [ ] **Step 0: Security audit — gates everything below (user requirement: no keys, no APIs, no findable personal data)**

Scan the working tree AND every commit in history:

```powershell
# pattern = secret-looking prefixes (sk-, api key, token, secret, password, bearer,
# local IPs 192.168.*) + the machine's local account name, case-insensitive
git grep -I -n -i -E $pattern -- .                      # working tree (tracked files)
git grep -I -n -i -E $pattern @(git rev-list --all)     # full history
```

Handling findings:
- Real secrets (keys/tokens/passwords/local IPs): must NOT reach the remote. If found in history,
  rewrite/squash history (or start a fresh repo) BEFORE push — escalate to the user.
- User-specific paths (`C:\Users\...` containing the account name): the account-name pattern
  catches them; replace with `<repo>` / relative wording in tracked docs (likely hits:
  docs/superpowers plans), then rewrite history so old blobs are clean too.
- Confirm `.gitignore` covers `.superpowers/` and `node_modules/`; confirm nothing tracked matches
  `git ls-files | Select-String "node_modules|opencode\.json|\.env"` → empty.
- Git author/committer metadata is sanitized before push: name = the public GitHub handle,
  email = GitHub noreply form (local account name must not become public). The original
  history is kept on a local-only backup branch, never pushed.

- [ ] **Step 1: Real install + verify**

Run: `node install.js` then `node install.js --verify`
Expected: summary printed; verify exits 0.

- [ ] **Step 2: Prove user config untouched**

Capture `Get-Item ~/.config/opencode/opencode.json | Select LastWriteTime` (or file hash) before/after Step 1 — identical; directory now additionally contains `skills/web-design/` and `agents/designer.md`.

- [ ] **Step 3: Migration proof via local clone**

```powershell
git clone . C:\Temp\dc-clone-test
node C:\Temp\dc-clone-test\install.js --dest C:\Temp\dc-dest-test
node C:\Temp\dc-clone-test\install.js --dest C:\Temp\dc-dest-test --verify
```

Expected: verify exits 0; `C:\Temp\dc-dest-test\skills\web-design\SKILL.md` contains `C:\Temp\dc-clone-test` path and zero `__CATALOG_DIR__`. Then remove both temp dirs.

- [ ] **Step 4: Discovery check**

Try loading skill id `web-design` (skill tool). If not yet visible, note that `/reload` or a new session is required (watcher may miss brand-new dirs). The `designer` subagent smoke test requires a NEW session (current session's subagent list is fixed) — include both notes in the final report; propose the smoke task to the user («применить #b47k2q к…»).

- [ ] **Step 5: GitHub publication (USER STEP — one action)**

Target: repo `designer-catalog` under the user's profile https://github.com/MrHARUSAME.
Ask the user to pick ONE:
- **(a, recommended)** create an empty PUBLIC repo `designer-catalog` on github.com
  (New repository → Public → no README/.gitignore) → URL https://github.com/MrHARUSAME/designer-catalog.
  Then I run `git remote add origin <URL>` + `git push -u origin main`; on the first push Git
  Credential Manager opens a browser window for GitHub login — the user authorizes once.
- **(b)** the user runs `gh auth login` themselves; then I create the repo and push via `gh`.

Push happens ONLY after Step 0 scan is clean.

- [ ] **Step 6: README real URL + final commit**

Replace «<URL репозитория>» in the agent-path section with the real URL; commit `docs: real repo URL in install instructions`.

- [ ] **Step 7: Fresh-clone end-to-end verification**

`git clone <URL> C:\Temp\dc-fresh` → `node install.js --dest C:\Temp\dc-fresh-dest` → `--verify` exits 0 → remove temp dirs.

- [ ] **Step 8: Final suite + ledger + report**

`npm test` → 17 pass. Append ledger lines (rulings: public repo per user proposal — reversible; GitHub auth = user's one-time step; native continuous execution per established practice). Report to user in Russian: what was built, `/reload` instruction, smoke-test proposal, migration recipe summary.

---

## Self-review notes

- Spec coverage: skill/agent/installer/README/GitHub/migration-proof/verification — each maps to a task step above.
- Review Focus pins: spaces/Cyrillic (Task 1 tests + Task 2 Step 2 rule), stale verify (Task 1 test 3), separators (Task 1 tests), watcher//reload (Task 3 Steps 4/8), Russian triggers (Task 1 Step 3 pinned description), overwrite warning (Task 2 Step 8).
- Names consistent across tasks: `__CATALOG_DIR__`, `--dest`, `--verify`, `skills/web-design/SKILL.md`, `agents/designer.md`, skill id `web-design`, agent id `designer`.