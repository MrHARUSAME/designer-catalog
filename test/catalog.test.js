'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { build, ID_RE, CATEGORY_LETTER } = require('../build.js');

const ROOT = path.join(__dirname, '..');

test('build: real project produces valid catalog.json', () => {
  const out = path.join(os.tmpdir(), `catalog-test-${Date.now()}.json`);
  const { entries } = build(path.join(ROOT, 'entries'), out);
  assert.ok(entries.length >= 1);
  for (const e of entries) {
    assert.match(e.id, ID_RE);
    assert.equal(CATEGORY_LETTER[e.id[1]], e.category);
    assert.ok(['css', 'js', 'gpu', 'heavy'].includes(e.weight));
    assert.ok(e.title && e.description && e.html && e.css);
  }
  const written = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(written.entries.length, entries.length);
  fs.rmSync(out, { force: true });
});

test('build: duplicate id throws', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  const body = `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', i18n: { en: { title: 'x', description: 'x' } }, html: '<b>', css: 'b{}', weight: 'css' });`;
  fs.writeFileSync(path.join(dir, 'a.js'), body);
  fs.writeFileSync(path.join(dir, 'b.js'), body);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /Duplicate id/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: bad id throws', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#BTN.fill!', category: 'btn', title: 'x', description: 'x', html: '<b>', css: 'b{}', weight: 'css' });`);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /bad id/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: skips underscore-prefixed files (templates)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', i18n: { en: { title: 'x', description: 'x' } }, html: '<b>', css: 'b{}', weight: 'css' });`);
  fs.writeFileSync(path.join(dir, '_template.js'), `registerEntry({ id: '#PLACEHOLDER', category: 'btn', title: 'x', description: 'x', html: '<b>', css: 'b{}', weight: 'css' });`);
  const { entries } = build(dir, path.join(dir, 'out.json'));
  assert.equal(entries.length, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: category letter mismatch throws', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'txt', title: 'x', description: 'x', html: '<b>', css: 'b{}', weight: 'css' });`);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /implies category/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: embeds catalogVersion from package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const out = path.join(os.tmpdir(), `catalog-ver-${Date.now()}.json`);
  build(path.join(ROOT, 'entries'), out);
  const written = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(written.catalogVersion, pkg.version);
  assert.equal(written.version, 1);
  fs.rmSync(out, { force: true });
});

test('build: entry without i18n.en throws with a named reason', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', html: '<b>', css: 'b{}', weight: 'css' });`);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /missing or empty "i18n\.en\.title"/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: hardcoded Cyrillic in html throws (demo strings belong in the demo dict)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', i18n: { en: { title: 'x', description: 'x' } }, html: '<button>Наведи на меня</button>', css: 'b{}', weight: 'css' });`);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /Cyrillic/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: html token without a demo.ru string throws', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', i18n: { en: { title: 'x', description: 'x' } }, html: '<button>{{cta}}</button>', css: 'b{}', weight: 'css' });`);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /demo\.cta/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: demo dict without i18n.en.demo throws', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', i18n: { en: { title: 'x', description: 'x' } }, demo: { cta: 'Нажми' }, html: '<button>{{cta}}</button>', css: 'b{}', weight: 'css' });`);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /i18n\.en\.demo/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: i18n.en.demo key set must match the ru demo dict', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', i18n: { en: { title: 'x', description: 'x', demo: { a: 'x' } } }, demo: { a: 'а', b: 'б' }, html: '<button>{{a}}</button><i>{{b}}</i>', css: 'b{}', weight: 'css' });`);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /key set/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: tokenized entry with complete demo dicts builds and resolves', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', i18n: { en: { title: 'x', description: 'x', demo: { cta: 'Click' } } }, demo: { cta: 'Нажми' }, html: '<button>{{cta}}</button>', css: 'b{}', weight: 'css' });`);
  const { entries } = build(dir, path.join(dir, 'out.json'));
  assert.equal(entries.length, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: real catalog html contains no hardcoded Cyrillic', () => {
  const out = path.join(os.tmpdir(), `catalog-nocyr-${Date.now()}.json`);
  build(path.join(ROOT, 'entries'), out);
  const written = JSON.parse(fs.readFileSync(out, 'utf8'));
  for (const e of written.entries) {
    assert.ok(!/[А-Яа-яЁё]/.test(e.html), `${e.slug}: html still contains hardcoded Cyrillic`);
  }
  fs.rmSync(out, { force: true });
});

test('build: real catalog entries carry i18n.en in catalog.json', () => {
  const out = path.join(os.tmpdir(), `catalog-i18n-${Date.now()}.json`);
  build(path.join(ROOT, 'entries'), out);
  const written = JSON.parse(fs.readFileSync(out, 'utf8'));
  for (const e of written.entries) {
    assert.ok(e.i18n && e.i18n.en && e.i18n.en.title && e.i18n.en.description,
      `${e.slug}: catalog.json entry missing i18n.en.title/description`);
  }
  fs.rmSync(out, { force: true });
});