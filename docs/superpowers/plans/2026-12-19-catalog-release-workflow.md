# Catalog Release Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Designer Catalog shippable as versioned GitHub Releases with automatic changelog versus the previous version, and give every fresh OpenCode session a standard kickoff for continuing catalog work.

**Architecture:** A zero-dep `release.js` computes the semver bump and changelog from the `entries/` diff against the previous git tag, then commits, tags, pushes, and creates the GitHub Release via `gh` (with a print-notes-and-instructions fallback when gh is missing). Session entry is a global `catalog-work` skill installed by a generalized `install.js`, complemented by a repo-local `AGENTS.md`. GitHub access is made durable by moving the portable `gh` binary out of the temp folder.

**Tech Stack:** Node >= 18 (zero deps), git, GitHub CLI (portable exe), PowerShell for machine setup.

**Spec:** `docs/superpowers/specs/2026-12-19-catalog-release-workflow-design.md`

## Global Constraints

- Zero dependencies; Node >= 18; Windows-first; PowerShell-friendly commands.
- Repo = source of truth; portable setup through `install.js`; NO global AGENTS.md (repo-local only, context-leak rule).
- Public-repo hygiene: no personal data, account names, or machine-specific absolute paths in any committed file; docs use `%USERPROFILE%`-style generic paths.
- Frozen: ID scheme `/^#[3bcdfghlmnstvx][2-9abcdefhjkmnpqrstuvwxyz]{5}$/`; user recipe `#v3z7mk`; perf doctrine (native-first, <=150 KB gzip, Lighthouse >=90); catalog schema `version: 1` stays the FORMAT version.
- Content version lives in `package.json` (semver) + git tag `v<version>` + `catalog.json` field `catalogVersion` (embedded by build.js from package.json).
- Never push branch `backup-full-history` (local-only pre-sanitization history).
- Test command is `npm test` (`node --test test/`); baseline before this plan: 17 passing.
- Execution practice: work on `main` without worktree; manual ledger at `.superpowers/sdd/2026-12-19-catalog-release-workflow/progress.md`.

## Review Focus

1. `release.js --dry-run` must not modify package.json or catalog.json, must not commit or tag — pinned by Task 3 Step 6 (dry-run in the real repo, then `git status --porcelain` empty + version unchanged).
2. gh living in a temp folder breaks push/release after cleanup — Task 1 moves gh to `%USERPROFILE%\.local\bin` and re-points the credential helper; release.js falls back to printing notes + manual instructions when gh is unavailable (Task 3 Step 3, item 11).
3. Release notes or new docs leak personal data into the public repo — renderNotes uses only catalog fields (already public); Task 5 Step 3 eyeballs the published notes; hygiene rule written into AGENTS.md (Task 4).
4. A fresh session works on stale state — catalog-work skill body and AGENTS.md both mandate `git pull` before any work; the Task 4 test pins that the skill body contains `git pull`.
5. Push failure mid-release causes a double version bump on re-run — `resolveCandidate` refuses a candidate tag that already exists (unit-tested, Task 3), and push failure prints manual push instructions instead of retrying.
6. catalogVersion drifts from package.json — catalog test pins `catalogVersion === package.json.version` after build (Task 2).

---

### Task 1: Durable GitHub access (machine setup)

**Files:**
- None (machine-level setup; verification-only task).

**Interfaces:**
- Consumes: existing portable gh at `C:\Temp\opencode\gh` (temp); gh auth token in `%APPDATA%` (independent of binary location); repo-local git identity (MrHARUSAME + noreply email, already in `.git/config`).
- Produces: stable gh at `%USERPROFILE%\.local\bin\gh.exe`; git credential helper pointing at it; verified `git ls-remote origin` auth. Task 3's gh discovery checks PATH first, then this stable path.

- [ ] **Step 1: Copy gh to the stable location**

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.local\bin" | Out-Null
Copy-Item "C:\Temp\opencode\gh\bin\gh.exe" "$env:USERPROFILE\.local\bin\gh.exe" -Force
& "$env:USERPROFILE\.local\bin\gh.exe" --version
```

Expected: `gh version 2.108.0` printed.

- [ ] **Step 2: Verify auth survived the move**

Run: `& "$env:USERPROFILE\.local\bin\gh.exe" auth status`
Expected: `Logged in as MrHARUSAME` (token lives in `%APPDATA%\GitHub CLI`, not next to the binary).

- [ ] **Step 3: Re-point the git credential helper**

Run: `& "$env:USERPROFILE\.local\bin\gh.exe" auth setup-git`, then inspect: `git config --get-regexp credential`
Expected: a helper entry referencing `.local\bin\gh.exe`; no reference to `C:\Temp`.

- [ ] **Step 4: Verify git auth through the helper**

Run (in the repo): `git ls-remote --heads origin`
Expected: lists `refs/heads/main`; no credential prompt.

- [ ] **Step 5: Remove the temp copies and re-verify**

```powershell
Remove-Item -Recurse -Force "C:\Temp\opencode\gh", "C:\Temp\opencode\gh.zip"
& "$env:USERPROFILE\.local\bin\gh.exe" auth status
```

Expected: temp folder gone; stable-path `gh auth status` still succeeds.

---

### Task 2: catalogVersion in build output

**Files:**
- Modify: `build.js` (catalog object construction, ~lines 74-90)
- Test: `test/catalog.test.js`

**Interfaces:**
- Consumes: `package.json` field `version` (currently `"0.1.0"`).
- Produces: `build()` output catalog.json gains field `catalogVersion` (string, semver copied from package.json); schema `version: 1` unchanged; exports unchanged (`{ build, ID_RE, CATEGORY_LETTER, WEIGHTS }`). Task 3's release flow depends on build embedding the bumped version after the bump.

- [ ] **Step 1: Write the failing test** — append to `test/catalog.test.js`:

```js
test('build: embeds catalogVersion from package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const out = path.join(os.tmpdir(), `catalog-ver-${Date.now()}.json`);
  build(path.join(ROOT, 'entries'), out);
  const written = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(written.catalogVersion, pkg.version);
  assert.equal(written.version, 1);
  fs.rmSync(out, { force: true });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/catalog.test.js`
Expected: FAIL — `written.catalogVersion` is `undefined`, expected `"0.1.0"`.

- [ ] **Step 3: Implement in `build.js`**

Inside `build()`, before the catalog object: read package.json and take the version:

```js
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
```

Add `catalogVersion: pkg.version,` to the catalog object literal, next to `version: 1`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test`
Expected: 18 pass, 0 fail.

- [ ] **Step 5: Commit**

```powershell
git add build.js test/catalog.test.js; git commit -m "feat: embed catalogVersion from package.json in catalog.json"
```

---

### Task 3: release.js — changelog engine + CLI

**Files:**
- Create: `release.js`
- Test: `test/release.test.js`
- Modify: `package.json` (add script `"release": "node release.js"`)
- Modify: `README.md` (new section «Релизы» + Команды table row + Структура line)

**Interfaces:**
- Consumes: `build.js` `build()` (embeds catalogVersion); `package.json` version; git CLI (status/describe/diff/show/commit/tag/push); gh via PATH or `%USERPROFILE%\.local\bin\gh.exe` (Task 1).
- Produces (used by Task 5): CLI `node release.js [minor|patch|major] [--dry-run]`, default kind `minor`. Test exports from `release.js`:
  - `bumpSemver(version: string, kind: 'minor'|'patch'|'major') -> string`
  - `resolveCandidate(current: string, kind: string, existingTags: string[]) -> string` — throws `/already tagged/` when `v<candidate>` is in existingTags.
  - `computeChangelog(fileDiff: { added: string[], modified: string[], removed: string[] }, prevCatalog: object|null, currCatalog: object) -> { added: Entry[], modified: Entry[], removed: Entry[] }` — filenames are entry slugs (`entries/x.js` → `x`); `_`-prefixed files ignored; removed entries resolved from `prevCatalog` (may be null when there is no previous tag); added/modified resolved from `currCatalog`. Entry = catalog.json entry object (id, slug, category, title, weight, description).
  - `renderNotes(version: string, changelog: ReturnType<typeof computeChangelog>, currCatalog: object, isBaseline: boolean) -> string` — Russian markdown; header «## Что нового в v<version>» (baseline: «# Первый публичный релиз v<version>»); totals line «Всего: N эффектов в M категориях»; sections «### Новые эффекты (N)» / «### Изменённые (N)» / «### Удалённые (N)» (sections with 0 items omitted except in baseline where all are new); each entry rendered as `- \`#id\` — **title** _(category, weight)_` followed by an indented description line.

- [ ] **Step 1: Write the failing tests** — create `test/release.test.js` with exactly 4 tests:
  1. `bumpSemver` + `resolveCandidate`: ('0.1.0','minor')→'0.2.0'; ('0.1.0','patch')→'0.1.1'; ('0.1.0','major')→'1.0.0'; ('1.2.3','major')→'2.0.0'; bumpSemver('1.0.0','nope') throws `/unknown bump kind/`; resolveCandidate('0.1.0','major',['v1.0.0']) throws `/already tagged/` (candidate v1.0.0 already tagged); resolveCandidate('0.1.0','major',[]) → '1.0.0'.
  2. `computeChangelog` resolution: synthetic prevCatalog (slugs a,b) and currCatalog (slugs a,b,c) with distinct id/title/category/weight/description; fileDiff added:['c'], modified:['a'], removed:['b'] → added contains c's currCatalog entry, modified contains a's, removed contains b's PREV catalog entry.
  3. `computeChangelog` baseline + hygiene: fileDiff with all slugs added and prevCatalog null → all resolved from currCatalog; a fileDiff containing '_template.js' produces no entry (underscore filter).
  4. `renderNotes`: normal call contains 'v9.9.9', an added entry's id and title, and 'Новые эффекты'; baseline call (isBaseline true) contains 'Первый публичный релиз' and every entry id; totals line matches «Всего: N эффектов».

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/release.test.js`
Expected: FAIL — cannot find module `release.js`.

- [ ] **Step 3: Implement the pure functions in `release.js`** with `module.exports = { bumpSemver, resolveCandidate, computeChangelog, renderNotes }`. bumpSemver parses `X.Y.Z`, increments per kind, resets lower parts.

- [ ] **Step 4: Implement CLI `main()` in `release.js`** — order pinned (each numbered item is one step of the flow):
  1. Parse argv: kind = first positional (default `'minor'`), `--dry-run` flag; unknown args → error + exit 1.
  2. `git status --porcelain` must be empty → else print «commit or stash first» + exit 1.
  3. current = package.json version; existingTags = `git tag -l` split; candidate = resolveCandidate(current, kind, existingTags) (throws → print + exit 1).
  4. Run `spawnSync(process.execPath, ['--test', 'test/'])` → non-zero status → print failure + exit 1 (release blocked by tests).
  5. prevTag: `git describe --tags --abbrev=0 HEAD` → trim; exit code 128 (no tags) → prevTag = null, isBaseline = true.
  6. fileDiff: prevTag ? `git diff --name-status <prevTag> HEAD -- entries/` (parse A/M/D per line, path → slug, skip `_` prefix) : all current entry files = added.
  7. currCatalog = `require('./catalog.json')` (committed state); prevCatalog = prevTag ? JSON.parse(`git show <prevTag>:catalog.json` stdout) : null.
  8. changelog = computeChangelog(fileDiff, prevCatalog, currCatalog); notes = renderNotes(candidate, changelog, currCatalog, isBaseline).
  9. `--dry-run` → print notes → exit 0. BEFORE any file writes, commit, or tag (Review Focus 1).
  10. Writes: package.json version = candidate (JSON.stringify 2-space indent + trailing `\n`); run build() (embeds new catalogVersion); `git add package.json catalog.json`; commit `release: v<candidate>`; `git tag v<candidate>`.
  11. Push: `git push` then `git push origin v<candidate>`; on failure print «push failed — run: git push && git push --tags» + exit 1 (local commit+tag kept; re-running is blocked by the tag guard).
  12. gh discovery: try `spawnSync('gh', ['auth', 'status'])`; on ENOENT try `%USERPROFILE%\.local\bin\gh.exe`; found → write notes to a temp file, `gh release create v<candidate> --notes-file <tmp>`, delete tmp, print gh's output (contains the release URL). Not found → print full notes + instructions to create the release manually at `https://github.com/MrHARUSAME/designer-catalog/releases/new/v<candidate>` → exit 0.

- [ ] **Step 5: Run unit tests to verify they pass**

Run: `npm test`
Expected: 22 pass, 0 fail (18 previous + 4 release tests).

- [ ] **Step 6: Dry-run smoke in the real repo (Review Focus 1)**

Run: `node release.js --dry-run`, then `git status --porcelain`, then check package.json version.
Expected: baseline notes printed («Первый публичный релиз v0.2.0» — candidate for kind minor from 0.1.0; 28 entries listed); `git status --porcelain` EMPTY; package.json version still `0.1.0`.

- [ ] **Step 7: package.json script + README section**

Add to package.json scripts: `"release": "node release.js"`.
In README.md: add table row `| npm run release | выпустить новую версию: changelog, тег, GitHub Release |`; new section «## Релизы» after «Как добавить эффект» covering: version scheme (новые эффекты → minor, правки описаний → patch, ломающие изменения/удаления → major), `--dry-run` for preview, `npm run release` full flow, and the no-gh fallback (notes printed + manual upload steps). In «Структура» add `release.js  выпуск версий: changelog + тег + GitHub Release`.

- [ ] **Step 8: Commit**

```powershell
git add release.js test/release.test.js package.json README.md; git commit -m "feat: release.js — semver bump, auto-changelog, GitHub Release"
```

---

### Task 4: Session entry — catalog-work skill + repo AGENTS.md + installer generalization

**Files:**
- Create: `opencode/skills/catalog-work/SKILL.md`
- Create: `AGENTS.md` (repo root)
- Modify: `install.js` (generalize single SKILL_SRC to all skills under `opencode/skills/*`)
- Modify: `test/install.test.js` (extend test 1)

**Interfaces:**
- Consumes: install.js token substitution (`__CATALOG_DIR__`), `--dest`/`--verify` semantics; Task 3's release CLI (skill instructions reference `npm run release`).
- Produces (used by Task 5 and by users): installed `skills/catalog-work/SKILL.md` with substituted repo path; `install.js` now copies EVERY directory under `opencode/skills/` and verifies placeholder-freedom across all of them; repo-root `AGENTS.md` (tracked) with project orientation + backlog.

SKILL.md content pinned by the Task 4 test:
- Frontmatter: `name: catalog-work`; description contains verbatim: `Designer Catalog`, `Каталог карточек`, plus Russian fill-phrases (`наполнение каталога`, `работа над каталогом`, `релиз каталога`) and English `catalog work`; "Use when…" form.
- Body contains: `git pull` (Review Focus 4); repo path via `__CATALOG_DIR__` token; workflow — cd to repo → `git pull` → `npm test` → read AGENTS.md backlog → work loop (new entry in `entries/` → `npm run build` → `npm test` → `npm run release`); hard rules — never push `backup-full-history`, no personal data in commits (public repo), repo = source of truth, pointer to repo `AGENTS.md` for details.

- [ ] **Step 1: Write the failing test** — extend test 1 in `test/install.test.js` (after the web-design assertions):

```js
const cw = fs.readFileSync(path.join(dest, 'skills', 'catalog-work', 'SKILL.md'), 'utf8');
assert.ok(!cw.includes('__CATALOG_DIR__'), 'catalog-work: placeholder left');
assert.ok(cw.includes(REPO) || cw.includes(repoSlash), 'catalog-work: path not substituted');
assert.ok(cw.includes('Каталог карточек') && cw.includes('Designer Catalog'), 'catalog-work: triggers missing');
assert.ok(cw.includes('git pull'), 'catalog-work: pull-first rule missing');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/install.test.js`
Expected: FAIL — ENOENT on `skills/catalog-work/SKILL.md`.

- [ ] **Step 3: Generalize `install.js`**

Replace the single `SKILL_SRC` constant with a walk of `opencode/skills/*` (each immediate subdirectory = one skill). `installTo(dest)` copies every skill directory into `dest/skills/<name>/` plus the agent file; returns `{ copied, skills }`. `verifyInstall(dest)` checks placeholder-freedom in every file of every installed skill dir (derived from the same source walk) + the agent + catalog.json reachability. Console summary: `Installed N file(s), M skill(s) into <dest>`. Behavior for web-design and designer.md unchanged (existing tests must stay green).

- [ ] **Step 4: Write `opencode/skills/catalog-work/SKILL.md` and `AGENTS.md`**

SKILL.md: content per the pinned list above (concise, ~60-80 lines).
AGENTS.md (repo root, English, no personal paths): what the repo is (catalog of UI effects + OpenCode integration); quickstart (`git pull` → `npm test` → `npm start` for localhost:4173); add-effect flow (copy `entries/_template.js` → fill → `npm run build` → `npm test`); release flow (`npm run release [minor|patch|major]`, version scheme, `--dry-run`); frozen decisions (ID scheme regex, `#v3z7mk`, perf doctrine, schema `version: 1` vs `catalogVersion`); hygiene (public repo — no personal data; never push `backup-full-history`); backlog section (current state — to be set by Task 5; placeholder line «v1.0.0 baseline pending»).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test`
Expected: 22 pass, 0 fail (install test 1 now asserts catalog-work too; no new test count).

- [ ] **Step 6: Real install + verify**

Run: `node install.js`, then `node install.js --verify`
Expected: summary lists 2 skills; verify exit 0; `%USERPROFILE%\.config\opencode\skills\catalog-work\SKILL.md` exists with the real repo path baked in. (The new skill becomes visible after `/reload` or a new session.)

- [ ] **Step 7: Commit**

```powershell
git add opencode/skills/catalog-work AGENTS.md install.js test/install.test.js; git commit -m "feat: catalog-work session-entry skill, repo AGENTS.md, multi-skill installer"
```

---

### Task 5: Baseline release v1.0.0 + end-to-end verification

**Files:**
- Modify: `AGENTS.md` (backlog state after the release)

**Interfaces:**
- Consumes: everything from Tasks 1-4.
- Produces: git tag `v1.0.0` + first GitHub Release; `catalog.json` with `catalogVersion: "1.0.0"`; package.json at `1.0.0`; verified fresh-clone e2e.

- [ ] **Step 1: Dry-run review**

Run: `node release.js major --dry-run`
Expected: baseline notes — «Первый публичный релиз v1.0.0» (kind major from 0.1.0), all 28 entries listed, totals line «Всего: 28 эффектов в 14 категориях».

- [ ] **Step 2: Publish**

Run: `node release.js major`
Expected: tests pass inside the flow; commit `release: v1.0.0`; tag pushed; gh release created; release URL printed.

- [ ] **Step 3: Verify remote state (Review Focus 3)**

Run: `git ls-remote --tags origin`; `gh release view v1.0.0` (or the stable gh path).
Expected: tag `v1.0.0` on remote; release notes rendered; EYEBALL the notes for any personal data / account-name leakage — must be clean.

- [ ] **Step 4: Fresh-clone end-to-end**

```powershell
git clone --quiet https://github.com/MrHARUSAME/designer-catalog C:\Temp\dc-fresh2
cd C:\Temp\dc-fresh2; npm test
node install.js --dest C:\Temp\dc-fresh2-dest; node install.js --dest C:\Temp\dc-fresh2-dest --verify
```

Expected: npm test all pass FROM THE CLONE; verify exit 0; clone's `catalog.json` has `catalogVersion: "1.0.0"`; then `Remove-Item -Recurse -Force C:\Temp\dc-fresh2, C:\Temp\dc-fresh2-dest`.

- [ ] **Step 5: Update AGENTS.md backlog + push**

Set the backlog section: v1.0.0 released (baseline, 28 effects); next action — propose the effect-expansion list to the user (user chose «предложи сам», expansion pending). Commit `docs: backlog state after v1.0.0` and `git push`.

- [ ] **Step 6: Ledger + final report**

Write ledger lines in `.superpowers/sdd/2026-12-19-catalog-release-workflow/progress.md` (BASE = ba95c9f; rulings: gh stable path choice, trigger wording from user, dry-run-before-writes order). Run final `npm test`. Report to the user in Russian: what works now, the daily ritual (one phrase → pull → work → release), trigger phrases («Designer Catalog», «Каталог карточек»), and that `/reload` or a new session is needed for the catalog-work skill to appear.