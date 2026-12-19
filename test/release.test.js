'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  bumpSemver, resolveCandidate, computeChangelog, renderNotes,
  bumpAndRebuild, ghReleaseFailureMessage, changelogSection,
} = require('../release.js');

// Synthetic catalogs for computeChangelog/renderNotes tests (distinct id/title/category/weight/description).
const PREV_CATALOG = {
  version: 1,
  entries: [
    { id: '#b47k2q', slug: 'a', category: 'btn', title: 'Кнопка A', weight: 'css', description: 'описание A' },
    { id: '#h2m4xp', slug: 'b', category: 'hover', title: 'Ховер B', weight: 'js', description: 'описание B' },
  ],
};
const CURR_CATALOG = {
  version: 1,
  entries: [
    { id: '#b47k2q', slug: 'a', category: 'btn', title: 'Кнопка A v2', weight: 'css', description: 'описание A v2' },
    { id: '#h2m4xp', slug: 'b', category: 'hover', title: 'Ховер B', weight: 'js', description: 'описание B' },
    { id: '#t8n5qc', slug: 'c', category: 'txt', title: 'Текст C', weight: 'gpu', description: 'описание C' },
  ],
};

test('bumpSemver + resolveCandidate: bumps, resets, tag guard', () => {
  assert.equal(bumpSemver('0.1.0', 'minor'), '0.2.0');
  assert.equal(bumpSemver('0.1.0', 'patch'), '0.1.1');
  assert.equal(bumpSemver('0.1.0', 'major'), '1.0.0');
  assert.equal(bumpSemver('1.2.3', 'major'), '2.0.0');
  assert.throws(() => bumpSemver('1.0.0', 'nope'), /unknown bump kind/);
  assert.throws(() => resolveCandidate('0.1.0', 'major', ['v1.0.0']), /already tagged/);
  assert.equal(resolveCandidate('0.1.0', 'major', []), '1.0.0');
});

test('computeChangelog: added/modified from currCatalog, removed from prevCatalog', () => {
  const cl = computeChangelog({ added: ['c'], modified: ['a'], removed: ['b'] }, PREV_CATALOG, CURR_CATALOG);
  assert.deepStrictEqual(cl.added.map((e) => e.slug), ['c']);
  assert.deepStrictEqual(cl.modified.map((e) => e.slug), ['a']);
  assert.deepStrictEqual(cl.removed.map((e) => e.slug), ['b']);
  // added = curr's c
  assert.equal(cl.added[0].id, '#t8n5qc');
  assert.equal(cl.added[0].title, 'Текст C');
  // modified = curr's a (not prev's)
  assert.equal(cl.modified[0].title, 'Кнопка A v2');
  assert.equal(cl.modified[0].description, 'описание A v2');
  // removed = PREV's b
  assert.equal(cl.removed[0].title, 'Ховер B');
  assert.equal(cl.removed[0].description, 'описание B');
});

test('computeChangelog: baseline (prevCatalog null) + underscore hygiene', () => {
  const cl = computeChangelog({ added: ['a', 'b', 'c', '_template.js'], modified: [], removed: [] }, null, CURR_CATALOG);
  assert.deepStrictEqual(cl.added.map((e) => e.slug).sort(), ['a', 'b', 'c']);
  assert.deepStrictEqual(cl.modified, []);
  assert.deepStrictEqual(cl.removed, []);
  assert.ok(cl.added.every((e) => CURR_CATALOG.entries.some((c) => c.slug === e.slug && c.id === e.id)));
});

test('renderNotes: normal + baseline formats', () => {
  const cl = computeChangelog({ added: ['c'], modified: ['a'], removed: ['b'] }, PREV_CATALOG, CURR_CATALOG);
  const notes = renderNotes('9.9.9', cl, CURR_CATALOG, false);
  assert.ok(notes.includes('v9.9.9'));
  assert.ok(notes.includes('#t8n5qc'));
  assert.ok(notes.includes('Текст C'));
  assert.ok(notes.includes('Новые эффекты'));
  assert.match(notes, /Всего: 3 эффектов/);

  const baselineCl = computeChangelog({ added: ['a', 'b', 'c'], modified: [], removed: [] }, null, CURR_CATALOG);
  const baseline = renderNotes('9.9.9', baselineCl, CURR_CATALOG, true);
  assert.ok(baseline.includes('Первый публичный релиз'));
  for (const e of CURR_CATALOG.entries) assert.ok(baseline.includes(e.id), `baseline missing ${e.id}`);
  assert.match(baseline, /Всего: 3 эффектов/);
});

test('bumpAndRebuild: build failure restores package.json; success bumps it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rel-'));
  const pkgPath = path.join(dir, 'package.json');
  const original = JSON.stringify({ name: 'x', version: '1.0.0' }, null, 2) + '\n';
  fs.writeFileSync(pkgPath, original);
  assert.throws(
    () => bumpAndRebuild(pkgPath, '1.1.0', () => { throw new Error('boom'); }),
    /package\.json restored.*boom/s,
  );
  assert.equal(fs.readFileSync(pkgPath, 'utf8'), original, 'package.json restored after failure');
  bumpAndRebuild(pkgPath, '1.1.0', () => {});
  assert.equal(JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version, '1.1.0');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('computeChangelog: unknown slug error points at a stale catalog.json', () => {
  assert.throws(
    () => computeChangelog({ added: ['zzz'], modified: [], removed: [] }, null, CURR_CATALOG),
    /run `npm run build` first \(catalog\.json is stale\)/,
  );
});

test('ghReleaseFailureMessage: re-prints the ready-made notes and the manual URL', () => {
  const msg = ghReleaseFailureMessage('1.1.0', 'NOTES-BODY');
  assert.ok(msg.includes('NOTES-BODY'), 'notes re-printed');
  assert.ok(msg.includes('v1.1.0'));
  assert.ok(msg.includes('https://github.com/MrHARUSAME/designer-catalog/releases/new/v1.1.0'));
});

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
