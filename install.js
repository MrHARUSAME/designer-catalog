#!/usr/bin/env node
'use strict';

// Portable installer for the OpenCode designer integration.
// Copies EVERY skill under opencode/skills/* plus opencode/agents/designer.md
// into ~/.config/opencode (or --dest), replacing the __CATALOG_DIR__ token
// with this repo's absolute path. Zero dependencies, Node >= 18.
// Never touches opencode.json or any file outside the two target trees.

const fs = require('fs');
const path = require('path');
const os = require('os');

const REPO = __dirname;
const PLACEHOLDER = '__CATALOG_DIR__';
const DEFAULT_DEST = path.join(os.homedir(), '.config', 'opencode');

const SKILLS_ROOT = path.join(REPO, 'opencode', 'skills');
const AGENT_SRC = path.join(REPO, 'opencode', 'agents', 'designer.md');

// Each immediate subdirectory of opencode/skills/ is one skill.
function listSkills() {
  if (!fs.existsSync(SKILLS_ROOT)) throw new Error('missing source: ' + SKILLS_ROOT);
  return fs
    .readdirSync(SKILLS_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function parseArgs(argv) {
  const opts = { dest: undefined, verify: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--verify') {
      opts.verify = true;
    } else if (arg === '--dest') {
      opts.dest = argv[++i];
      if (opts.dest === undefined) throw new Error('--dest requires a directory argument');
    } else if (arg.startsWith('--dest=')) {
      opts.dest = arg.slice('--dest='.length);
    } else {
      throw new Error('Unknown argument: ' + arg);
    }
  }
  return opts;
}

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out.sort();
}

function substitute(text) {
  // Function replacement avoids special $-patterns in the repo path.
  return text.replaceAll(PLACEHOLDER, () => REPO);
}

function copyTree(srcDir, destDir) {
  let copied = 0;
  for (const src of walkFiles(srcDir)) {
    const rel = path.relative(srcDir, src);
    const target = path.join(destDir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, substitute(fs.readFileSync(src, 'utf8')));
    copied++;
  }
  return copied;
}

function installTo(dest) {
  if (!fs.existsSync(AGENT_SRC)) throw new Error('missing source: ' + AGENT_SRC);
  const skills = listSkills();
  let copied = 0;
  for (const name of skills) {
    copied += copyTree(path.join(SKILLS_ROOT, name), path.join(dest, 'skills', name));
  }
  const agentTarget = path.join(dest, 'agents', 'designer.md');
  fs.mkdirSync(path.dirname(agentTarget), { recursive: true });
  fs.writeFileSync(agentTarget, substitute(fs.readFileSync(AGENT_SRC, 'utf8')));
  copied++;
  return { copied, skills };
}

function verifyInstall(dest) {
  const problems = [];
  const agentFile = path.join(dest, 'agents', 'designer.md');
  if (!fs.existsSync(agentFile)) problems.push('missing: ' + agentFile);
  let skills = [];
  try {
    skills = listSkills();
  } catch (err) {
    problems.push(err.message);
  }
  // Every skill of the source walk must be installed without leftover placeholders.
  for (const name of skills) {
    const skillFile = path.join(dest, 'skills', name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) problems.push('missing: ' + skillFile);
    const skillDir = path.join(dest, 'skills', name);
    if (!fs.existsSync(skillDir)) continue;
    for (const f of walkFiles(skillDir)) {
      if (fs.readFileSync(f, 'utf8').includes(PLACEHOLDER)) problems.push('placeholder left: ' + f);
    }
  }
  if (fs.existsSync(agentFile) && fs.readFileSync(agentFile, 'utf8').includes(PLACEHOLDER)) {
    problems.push('placeholder left: ' + agentFile);
  }
  if (!fs.existsSync(path.join(REPO, 'catalog.json'))) {
    problems.push('catalog.json not found at baked path: ' + path.join(REPO, 'catalog.json'));
  }
  return { ok: problems.length === 0, problems };
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  const dest = opts.dest || DEFAULT_DEST;
  if (opts.verify) {
    const { ok, problems } = verifyInstall(dest);
    if (ok) {
      console.log('OK: install verified at ' + dest);
      process.exit(0);
    }
    console.error('PROBLEMS with install at ' + dest + ':');
    for (const p of problems) console.error('  - ' + p);
    process.exit(1);
  }
  try {
    const { copied, skills } = installTo(dest);
    console.log('Installed ' + copied + ' file(s), ' + skills.length + ' skill(s) into ' + dest);
    console.log('Catalog path baked in: ' + REPO);
    console.log('OpenCode reloads config live — run /reload or start a new session to apply.');
  } catch (err) {
    console.error('Install failed: ' + err.message);
    process.exit(1);
  }
}

main();