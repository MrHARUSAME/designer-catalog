# CHANGELOG-Driven Release Notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every GitHub release must start with a human-written summary section sourced from a versioned `CHANGELOG.md`; releases without it are blocked.

**Architecture:** A pure `changelogSection(markdown, version)` extractor in `release.js` pulls the `## v<version>` body out of `CHANGELOG.md`; `renderNotes` gains an optional summary parameter inserted under the header; `main()` enforces presence (fails dry-run too). `CHANGELOG.md` is seeded with v1.0.0/v1.1.0/v1.1.1 sections; AGENTS.md documents the new release step.

**Tech Stack:** Node.js ≥ 18, zero dependencies (`node:fs`, `node:path` only), `node --test` test runner.

**Spec:** `docs/superpowers/specs/2026-12-19-changelog-release-notes-design.md`

## Global Constraints

- Zero dependencies; only `node:` builtins. Node ≥ 18. Windows-first; files UTF-8 (no BOM), LF endings.
- Public repo: no personal data in any committed file — the hygiene scan
  described in `AGENTS.md` (local account names, machine-specific paths) must
  return 0 hits.
- Commits: `git -c user.name='MrHARUSAME' -c user.email='mrharusame@users.noreply.github.com' commit ...`
- NEVER push `backup-full-history` (local-only branch).
- Catalog server already runs on port 4173 (PID 25104) — never start a second instance.
- `release.js` requires a fully clean working tree; verify dry-runs without `Select-Object -First` (EPIPE) — use `Out-String` or redirect.
- PowerShell console garbles Cyrillic (CP866) — read Cyrillic file content via `node`, not `Get-Content` printing.

## Review Focus

- `CHANGELOG.md` missing from disk → release must fail with the clear "add a summary" message, not an ENOENT crash (guarded by `fs.existsSync` in `main()`; content-level miss pinned by `changelogSection` tests).
- Section header present but body empty/whitespace-only → `null` (release blocked). Pinned in Task 1 test.
- Version prefix confusion: `changelogSection(md, '1.1.1')` must NOT match `## v1.1.10`. Pinned in Task 1 test.
- CRLF line endings (Windows checkout) → extraction still works. Pinned in Task 1 test.
- `renderNotes` without a summary keeps the exact old output (backward compat). Pinned in Task 1 test.
- Baseline releases (`isBaseline`) also carry the summary. Pinned in Task 1 test.

---

### Task 1: `changelogSection` + summary-aware `renderNotes` + enforcement wiring (TDD)

**Files:**
- Modify: `release.js` (new pure function near the other pure functions, ~line 59; `renderNotes` signature line 61; `main()` step 8, ~line 205; `module.exports` line 266)
- Test: `test/release.test.js` (add to the existing destructure import on lines 7–10)

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces:
  - `changelogSection(markdown: string|null, version: string): string|null` — version WITHOUT the `v` prefix (e.g. `'1.1.1'`); returns the trimmed body of `## v<version>` up to the next `## v` heading, or `null` (missing file content, missing section, empty body).
  - `renderNotes(version, changelog, currCatalog, isBaseline, summary?)` — new optional 5th param; when truthy, the summary is inserted between the header and the «Всего:» line (header, blank, summary, blank, …). Omitted → byte-identical old output.
  - `main()` reads `CHANGELOG.md` via `fs.existsSync` + `fs.readFileSync` and `fail()`s when `changelogSection` returns `null`, BEFORE the dry-run return.

- [ ] **Step 1: Write the failing tests**

Add to `test/release.test.js`: extend the require destructure with `changelogSection`, then append:

```js
test('changelogSection: extracts the version body; null when missing or empty', () => {
  const md = [
    '# CHANGELOG',
    '',
    '## v1.1.1',
    '- new thing',
    '',
    '## v1.1.0',
    '- old thing',
  ].join('\n');
  assert.equal(changelogSection(md, '1.1.1'), '- new thing');
  assert.equal(changelogSection(md, '1.1.0'), '- old thing');
  assert.equal(changelogSection(md, '9.9.9'), null);
  assert.equal(changelogSection('', '1.1.1'), null);
  assert.equal(changelogSection('# CHANGELOG\n\n## v1.2.0\n\n   \n', '1.2.0'), null);
  // CRLF + no false match on a longer version number
  const crlf = '## v1.1.1\r\n- a\r\n\r\n## v1.1.10\r\n- b\r\n';
  assert.equal(changelogSection(crlf, '1.1.1'), '- a');
});

test('renderNotes: summary sits under the header; absent summary keeps old output', () => {
  const empty = { added: [], modified: [], removed: [] };
  const notes = renderNotes('1.1.1', empty, CURR_CATALOG, false, '- shipped the thing');
  const lines = notes.split('\n');
  assert.equal(lines[0], '## Что нового в v1.1.1');
  assert.equal(lines[1], '');
  assert.equal(lines[2], '- shipped the thing');
  assert.match(notes, /- shipped the thing\n\nВсего:/);
  const baseline = renderNotes('1.0.0', empty, CURR_CATALOG, true, '- first drop');
  assert.match(baseline, /^# Первый публичный релиз v1\.0\.0\n\n- first drop\n/);
  const old = renderNotes('1.1.1', empty, CURR_CATALOG, false);
  assert.match(old, /^## Что нового в v1\.1\.1\n\nВсего:/);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/release.test.js`
Expected: FAIL — `changelogSection is not a function` (or undefined-is-not-a-function on call).

- [ ] **Step 3: Implement in `release.js`**

Add the pure function after `computeChangelog` (line-based extraction — no regex escaping traps, exact heading equality kills the v1.1.10 partial-match case):

```js
// Pulls the body of the `## v<version>` section out of CHANGELOG.md text.
// Version carries no `v` prefix. Returns the trimmed body, or null when the
// section is missing or empty — main() blocks the release on null.
function changelogSection(markdown, version) {
  const lines = String(markdown == null ? '' : markdown).replace(/\r\n/g, '\n').split('\n');
  const heading = `## v${version}`;
  const start = lines.findIndex((l) => l.replace(/\s+$/, '') === heading);
  if (start === -1) return null;
  const body = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^## v/.test(lines[i])) break;
    body.push(lines[i]);
  }
  return body.join('\n').trim() || null;
}
```

`renderNotes`: add the 5th parameter and insert after the header push:

```js
function renderNotes(version, changelog, currCatalog, isBaseline, summary) {
  // ... existing lines up to the header push ...
  lines.push(isBaseline ? `# Первый публичный релиз v${version}` : `## Что нового в v${version}`);
  lines.push('');
  if (summary) {
    lines.push(summary);
    lines.push('');
  }
  lines.push(`Всего: ${entries.length} эффектов в ${categories} категориях`);
  // ... rest unchanged ...
```

`main()` — inside step 8, before `computeChangelog`/`renderNotes` (so dry-run fails too):

```js
  const clPath = path.join(REPO_ROOT, 'CHANGELOG.md');
  const summary = fs.existsSync(clPath)
    ? changelogSection(fs.readFileSync(clPath, 'utf8'), candidate)
    : null;
  if (!summary) {
    fail(`CHANGELOG.md: no "## v${candidate}" section — add a summary of changes before releasing`);
  }
```

Export: add `changelogSection` to `module.exports` (line 266).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: 44/44 PASS (42 existing + 2 new; existing renderNotes callers unaffected — summary is optional).

- [ ] **Step 5: Commit**

```bash
git add release.js test/release.test.js
git -c user.name='MrHARUSAME' -c user.email='mrharusame@users.noreply.github.com' commit -m "feat: release notes require a CHANGELOG.md summary section"
```

---

### Task 2: Seed `CHANGELOG.md` + AGENTS.md release step + docs commit + dry-run proof

**Files:**
- Create: `CHANGELOG.md` (repo root)
- Modify: `AGENTS.md` (Release section, lines 46–59)
- Commit together with the already-written spec `docs/superpowers/specs/2026-12-19-changelog-release-notes-design.md`

**Interfaces:**
- Consumes: `changelogSection` from Task 1 (section headings must match `## v<version>` exactly).
- Produces: the repo's change history file; the documented release step.

- [ ] **Step 1: Create `CHANGELOG.md`** with exactly these sections (newest first; v1.1.0 bullets copied verbatim from the published GitHub notes; adjust the test-count line in v1.1.1 if the real count differs from 44):

```markdown
# CHANGELOG

Newest versions first. The release pipeline blocks a release without a
`## v<version>` section here — write the summary before `npm run release`.
The section body becomes the top of the GitHub release notes.

## v1.1.1

- **Резюме изменений теперь часть релиза**: `release.js` читает секцию
  `## v<version>` из CHANGELOG.md и ставит её в начало GitHub-заметок; без
  секции релиз (включая `--dry-run`) не запускается.
- `--dry-run` печатает финальный текст заметок — резюме видно до релиза.
- Тесты: 44 (было 42).

## v1.1.0

- **Полный RU⇄EN**: интерфейс каталога и демо-содержимое карточек переключаются одним тумблером; выбранный язык запоминается.
- **Переводится и содержимое демо**: кнопки, списки, aria-label и сообщения об ошибках библиотек внутри 24 демо рендерятся на текущем языке — разметка языконейтральная (токены `{{key}}`), строки живут в словарях `demo` (RU) и `i18n.en.demo` (EN).
- **Билд валидирует переводы**: кириллица в `html` запрещена, каждый токен обязан иметь строку, наборы ключей RU/EN сверяются — неполный перевод ломает сборку, а не глазами его ищут.
- **Новый язык без переделок**: достаточно UI-словаря и блока `i18n.<lang>` у записей; разметку демо трогать не нужно.
- Превью кода на карточке отдаёт разметку текущего языка — агент копирует готовый вариант.
- Тесты: 42 (было 33) — включая проверки валидации и реального каталога.

## v1.0.0

Первый публичный релиз: 28 эффектов в 14 категориях, портируемый установщик
(`node install.js`), ноль зависимостей, Node ≥ 18, Windows-first.
```

- [ ] **Step 2: Update `AGENTS.md`** in two places —

Release section: insert after the «`--dry-run` previews…» bullet (line 58), before «Re-releasing…»:

```markdown
- Before releasing, add the `## v<version>` section to `CHANGELOG.md`
  (newest first): its body becomes the top of the GitHub notes. The release —
  dry-run included — is blocked without it.
```

Frozen decisions list: append after the last existing bullet:

```markdown
- **Release summary:** every release requires a `## v<version>` section in
  `CHANGELOG.md`; `release.js` blocks the release (dry-run included) without it.
```

- [ ] **Step 3: Full test run + hygiene scan**

Run: `npm test` → Expected: 44/44 PASS.
Run: the repo hygiene scan (personal-data patterns per `AGENTS.md`) → Expected: 0 hits.

- [ ] **Step 4: Commit docs**

```bash
git add CHANGELOG.md AGENTS.md docs/superpowers/specs/2026-12-19-changelog-release-notes-design.md
git -c user.name='MrHARUSAME' -c user.email='mrharusame@users.noreply.github.com' commit -m "docs: CHANGELOG.md seed, release flow step, changelog design spec"
```

- [ ] **Step 5: Dry-run proof (end-to-end check of the mechanism)**

Run: `node release.js patch --dry-run | Out-String` (tree is clean after the commit)
Expected: exit 0; notes start with `## Что нового в v1.1.1` followed by the v1.1.1 bullets, then `Всего: 28 эффектов…`. Nothing written, no tag created.

---

### Task 3: Release v1.1.1 + post-release verification

**Files:** none edited by hand — produced by the pipeline.

**Interfaces:**
- Consumes: Tasks 1–2 (the release dogfoods the new mechanism: its own summary ships in its own notes).

- [ ] **Step 1: Release**

Run: `npm run release patch`
Expected: prints `https://github.com/MrHARUSAME/designer-catalog/releases/tag/v1.1.1`.

- [ ] **Step 2: Verify**

- `git log --oneline -1` → `release: v1.1.1`; `git status --short` → empty.
- `node -p "require('./package.json').version"` → `1.1.1`.
- `git ls-remote --tags origin v1.1.1` → tag present; `git ls-remote origin refs/heads/main` → matches local HEAD.
- `gh release view v1.1.1 --json body -q .body | Select-Object -First 8` → starts with `## Что нового в v1.1.1` + the summary bullets.
- Hygiene scan (personal-data patterns per `AGENTS.md`) at HEAD and tag v1.1.1 → 0 hits.

- [ ] **Step 3: Update the local SDD ledger** (`.superpowers/sdd/2026-12-19-catalog-i18n/progress.md`, gitignored) — one line: CHANGELOG mechanism shipped in v1.1.1.
