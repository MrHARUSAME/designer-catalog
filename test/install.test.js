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
  for (const ref of ['catalog.md', 'checklist.md', 'anti-patterns.md']) {
    const p = path.join(dest, 'skills', 'web-design', 'references', ref);
    assert.ok(fs.existsSync(p), 'missing installed reference: ' + ref);
  }
  const cat = fs.readFileSync(path.join(dest, 'skills', 'web-design', 'references', 'catalog.md'), 'utf8');
  assert.ok(cat.includes('2-9abcdefhjkmnpqrstuvwxyz'), 'catalog.md: ID alphabet missing');
  const chk = fs.readFileSync(path.join(dest, 'skills', 'web-design', 'references', 'checklist.md'), 'utf8');
  assert.ok(chk.includes('150') && chk.includes('Lighthouse'), 'checklist.md: perf doctrine missing');
  const skillSrc = fs.readFileSync(path.join(dest, 'skills', 'web-design', 'SKILL.md'), 'utf8');
  assert.ok(skillSrc.includes('дизайн') && skillSrc.includes('анимация'), 'SKILL.md: Russian triggers missing');
  const cw = fs.readFileSync(path.join(dest, 'skills', 'catalog-work', 'SKILL.md'), 'utf8');
  assert.ok(!cw.includes('__CATALOG_DIR__'), 'catalog-work: placeholder left');
  assert.ok(cw.includes(REPO) || cw.includes(repoSlash), 'catalog-work: path not substituted');
  assert.ok(cw.includes('Каталог карточек') && cw.includes('Designer Catalog'), 'catalog-work: triggers missing');
  assert.ok(cw.includes('git pull'), 'catalog-work: pull-first rule missing');
  fs.rmSync(dest, { recursive: true, force: true });
});

test('install --verify: exits 1 when nothing is installed', () => {
  assert.ok(fs.existsSync(INSTALL), 'install.js must exist');
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'oc-'));
  const v = run(['--dest', dest, '--verify']);
  assert.equal(v.status, 1, v.stdout + v.stderr);
  fs.rmSync(dest, { recursive: true, force: true });
});

test('install --verify: exits 1 when a placeholder token remains (stale install)', () => {
  assert.ok(fs.existsSync(INSTALL), 'install.js must exist');
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'oc-'));
  const f = path.join(dest, 'skills', 'web-design', 'SKILL.md');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.mkdirSync(path.join(dest, 'agents'), { recursive: true });
  fs.writeFileSync(f, 'body with __CATALOG_DIR__ inside');
  fs.writeFileSync(path.join(dest, 'agents', 'designer.md'), 'agent body');
  const v = run(['--dest', dest, '--verify']);
  assert.equal(v.status, 1, v.stdout + v.stderr);
  fs.rmSync(dest, { recursive: true, force: true });
});