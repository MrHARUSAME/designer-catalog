'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { build } = require('./build.js');

const REPO_ROOT = __dirname;
const REPO_URL = 'https://github.com/MrHARUSAME/designer-catalog';
const KINDS = ['minor', 'patch', 'major'];

// ---------------------------------------------------------------------------
// Pure functions (exported for tests)
// ---------------------------------------------------------------------------

function bumpSemver(version, kind) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!m) throw new Error(`bad version "${version}" (expected X.Y.Z)`);
  const [major, minor, patch] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (kind === 'major') return `${major + 1}.0.0`;
  if (kind === 'minor') return `${major}.${minor + 1}.0`;
  if (kind === 'patch') return `${major}.${minor}.${patch + 1}`;
  throw new Error(`unknown bump kind "${kind}" (use: ${KINDS.join('|')})`);
}

function resolveCandidate(current, kind, existingTags) {
  const candidate = bumpSemver(current, kind);
  const tag = `v${candidate}`;
  if (existingTags.includes(tag)) throw new Error(`${tag} already tagged — pick a different version`);
  return candidate;
}

// `entries/x.js` → `x`; bare slugs and `x.js` are accepted too.
function slugFromFile(file) {
  let name = String(file).split(/[\\/]/).pop();
  if (name.endsWith('.js')) name = name.slice(0, -3);
  return name;
}

function computeChangelog(fileDiff, prevCatalog, currCatalog) {
  const bySlug = (catalog) => new Map(((catalog && catalog.entries) || []).map((e) => [e.slug, e]));
  const curr = bySlug(currCatalog);
  const prev = bySlug(prevCatalog);
  const resolve = (files, source) => files
    .map(slugFromFile)
    .filter((slug) => !slug.startsWith('_')) // `_`-prefixed files are local scaffolds, not entries
    .map((slug) => {
      const entry = source.get(slug);
      if (!entry) {
        throw new Error(`computeChangelog: "${slug}" is not in the catalog — run \`npm run build\` first (catalog.json is stale)`);
      }
      return entry;
    });
  return {
    added: resolve(fileDiff.added || [], curr),
    modified: resolve(fileDiff.modified || [], curr),
    removed: resolve(fileDiff.removed || [], prev),
  };
}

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

function renderNotes(version, changelog, currCatalog, isBaseline, summary) {
  const entries = currCatalog.entries || [];
  const categories = new Set(entries.map((e) => e.category)).size;
  const lines = [];
  lines.push(isBaseline ? `# Первый публичный релиз v${version}` : `## Что нового в v${version}`);
  lines.push('');
  if (summary) {
    lines.push(summary);
    lines.push('');
  }
  lines.push(`Всего: ${entries.length} эффектов в ${categories} категориях`);
  const sections = [
    ['Новые эффекты', changelog.added],
    ['Изменённые', changelog.modified],
    ['Удалённые', changelog.removed],
  ];
  for (const [title, list] of sections) {
    if (list.length === 0) continue;
    lines.push('');
    lines.push(`### ${title} (${list.length})`);
    lines.push('');
    for (const e of list) {
      lines.push(`- \`${e.id}\` — **${e.title}** _(${e.category}, ${e.weight})_`);
      lines.push(`  ${e.description}`);
      lines.push('');
    }
  }
  return lines.join('\n').replace(/\n+$/, '\n');
}

// Writes the bumped version into package.json, then rebuilds catalog.json.
// On build failure the original package.json is restored and the error is
// rethrown, so the repo never sits in a half-bumped state (no tag, no commit).
function bumpAndRebuild(pkgPath, candidate, buildFn = build) {
  const original = fs.readFileSync(pkgPath, 'utf8');
  const pkg = JSON.parse(original);
  pkg.version = candidate;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  try {
    buildFn();
  } catch (err) {
    fs.writeFileSync(pkgPath, original);
    throw new Error(`build failed after version bump — package.json restored, nothing tagged. Fix and rerun: ${err.message}`);
  }
}

// Ready-made fallback message when `gh release create` fails: the notes are
// re-printed so they can be pasted into the manual release form.
function ghReleaseFailureMessage(version, notes) {
  return [
    notes,
    '',
    `gh release create failed — create it manually: ${REPO_URL}/releases/new/v${version}`,
    '(paste the notes above into the release form)',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function run(cmd, args) {
  return spawnSync(cmd, args, { cwd: REPO_ROOT, encoding: 'utf8' });
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function main(argv = process.argv.slice(2)) {
  // 1. Parse argv: kind (default minor) + --dry-run; anything else is an error.
  let kind = 'minor';
  let dryRun = false;
  let kindGiven = false;
  for (const arg of argv) {
    if (arg === '--dry-run') { dryRun = true; continue; }
    if (KINDS.includes(arg) && !kindGiven) { kind = arg; kindGiven = true; continue; }
    fail(`unknown argument "${arg}" — usage: node release.js [minor|patch|major] [--dry-run]`);
  }

  // 2. Working tree must be clean.
  const status = run('git', ['status', '--porcelain']);
  if (status.status !== 0) fail(`git status failed: ${(status.stderr || '').trim()}`);
  if (status.stdout.trim() !== '') fail('commit or stash first');

  // 3. Candidate version, guarded against existing tags.
  const pkgPath = path.join(REPO_ROOT, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const tags = run('git', ['tag', '-l']);
  if (tags.status !== 0) fail(`git tag failed: ${(tags.stderr || '').trim()}`);
  const existingTags = tags.stdout.split('\n').map((s) => s.trim()).filter(Boolean);
  let candidate;
  try {
    candidate = resolveCandidate(pkg.version, kind, existingTags);
  } catch (err) {
    fail(err.message);
  }

  // 4. Tests gate the release.
  const tests = spawnSync(process.execPath, ['--test', 'test/'], { cwd: REPO_ROOT, encoding: 'utf8' });
  if (tests.status !== 0) {
    if (tests.stdout) process.stderr.write(tests.stdout);
    if (tests.stderr) process.stderr.write(tests.stderr);
    fail('tests failed — release blocked');
  }

  // 5. Previous tag (exit 128 = no tags → baseline release).
  const describe = run('git', ['describe', '--tags', '--abbrev=0', 'HEAD']);
  let prevTag = null;
  let isBaseline = false;
  if (describe.status === 0) {
    prevTag = describe.stdout.trim();
  } else if (describe.status === 128) {
    isBaseline = true;
  } else {
    fail(`git describe failed: ${(describe.stderr || '').trim()}`);
  }

  // 6. Entry file diff since prevTag (baseline: every current entry is new).
  const fileDiff = { added: [], modified: [], removed: [] };
  if (prevTag) {
    const diff = run('git', ['diff', '--name-status', prevTag, 'HEAD', '--', 'entries/']);
    if (diff.status !== 0) fail(`git diff failed: ${(diff.stderr || '').trim()}`);
    for (const line of diff.stdout.split('\n')) {
      if (!line.trim()) continue;
      const parts = line.split('\t');
      const st = parts[0][0]; // A/M/D (R/C → treat the new path as modified)
      const file = parts[parts.length - 1];
      if (st === 'A') fileDiff.added.push(file);
      else if (st === 'M' || st === 'R' || st === 'C') fileDiff.modified.push(file);
      else if (st === 'D') fileDiff.removed.push(file);
    }
  } else {
    for (const f of fs.readdirSync(path.join(REPO_ROOT, 'entries'))) {
      if (f.endsWith('.js') && !f.startsWith('_')) fileDiff.added.push(`entries/${f}`);
    }
  }

  // 7. Catalogs: committed catalog.json + the one at prevTag (if any).
  const currCatalog = require('./catalog.json');
  let prevCatalog = null;
  if (prevTag) {
    const show = run('git', ['show', `${prevTag}:catalog.json`]);
    if (show.status !== 0) fail(`git show failed: ${(show.stderr || '').trim()}`);
    prevCatalog = JSON.parse(show.stdout);
  }

  // 8. Changelog + release notes. The CHANGELOG.md summary section for the
  // candidate version is mandatory — it becomes the top of the notes, and a
  // release without it is blocked (dry-run included).
  const clPath = path.join(REPO_ROOT, 'CHANGELOG.md');
  const summary = fs.existsSync(clPath)
    ? changelogSection(fs.readFileSync(clPath, 'utf8'), candidate)
    : null;
  if (!summary) {
    fail(`CHANGELOG.md: no "## v${candidate}" section — add a summary of changes before releasing`);
  }
  const changelog = computeChangelog(fileDiff, prevCatalog, currCatalog);
  const notes = renderNotes(candidate, changelog, currCatalog, isBaseline, summary);

  // 9. Dry run stops here — no writes, no commit, no tag.
  if (dryRun) {
    console.log(notes);
    return;
  }

  // 10. Bump version, rebuild catalog, commit + tag.
  try {
    bumpAndRebuild(pkgPath, candidate);
  } catch (err) {
    fail(err.message);
  }
  const add = run('git', ['add', 'package.json', 'catalog.json']);
  if (add.status !== 0) fail(`git add failed: ${(add.stderr || '').trim()}`);
  const commit = run('git', ['commit', '-m', `release: v${candidate}`]);
  if (commit.status !== 0) fail(`git commit failed: ${(commit.stderr || '').trim()}`);
  const tag = run('git', ['tag', `v${candidate}`]);
  if (tag.status !== 0) fail(`git tag failed: ${(tag.stderr || '').trim()}`);

  // 11. Push commits + tag; local state is kept on failure.
  const push = run('git', ['push']);
  if (push.status !== 0) fail(`push failed — run: git push && git push --tags\n${(push.stderr || '').trim()}`);
  const pushTag = run('git', ['push', 'origin', `v${candidate}`]);
  if (pushTag.status !== 0) fail(`push failed — run: git push && git push --tags\n${(pushTag.stderr || '').trim()}`);

  // 12. GitHub Release via gh (PATH, else %USERPROFILE%\.local\bin\gh.exe).
  let ghCmd = 'gh';
  let probe = run('gh', ['auth', 'status']);
  if (probe.error && probe.error.code === 'ENOENT') {
    ghCmd = path.join(process.env.USERPROFILE || os.homedir(), '.local', 'bin', 'gh.exe');
    probe = run(ghCmd, ['auth', 'status']);
    if (probe.error && probe.error.code === 'ENOENT') {
      console.log(notes);
      console.log('');
      console.log('gh CLI not found — create the GitHub Release manually:');
      console.log(`  1. Open ${REPO_URL}/releases/new/v${candidate}`);
      console.log(`  2. Tag: v${candidate}, title: v${candidate}`);
      console.log('  3. Paste the notes printed above and publish.');
      return;
    }
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-notes-'));
  const notesFile = path.join(tmpDir, 'notes.md');
  fs.writeFileSync(notesFile, notes, 'utf8');
  const release = run(ghCmd, ['release', 'create', `v${candidate}`, '--notes-file', notesFile]);
  fs.rmSync(tmpDir, { recursive: true, force: true });
  if (release.stdout) console.log(release.stdout);
  if (release.status !== 0) {
    if (release.stderr) console.error(release.stderr);
    console.log('');
    console.log(ghReleaseFailureMessage(candidate, notes));
    process.exit(1);
  }
}

if (require.main === module) main();

module.exports = { bumpSemver, resolveCandidate, computeChangelog, renderNotes, bumpAndRebuild, ghReleaseFailureMessage, changelogSection };
