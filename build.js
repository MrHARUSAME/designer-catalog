'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { demoTokens } = require('./assets/i18n.js');

const CATEGORY_LETTER = {
  b: 'btn',
  h: 'hover',
  t: 'txt',
  c: 'card',
  g: 'bg',
  '3': '3d',
  s: 'scroll',
  x: 'transition',
  l: 'loader',
  f: 'form',
  n: 'nav',
  v: 'fx',
  m: 'motion',
  d: 'desktop',
};

// Code charset excludes ambiguous chars: 0 o 1 l i
const ID_RE = /^#[3bcdfghlmnstvx][2-9abcdefhjkmnpqrstuvwxyz]{5}$/;
const WEIGHTS = ['css', 'js', 'gpu', 'heavy'];
// Languages every entry must translate into; add a code here to enforce it.
const REQUIRED_I18N = ['en'];

function loadEntry(file) {
  const src = fs.readFileSync(file, 'utf8');
  let entry = null;
  const register = (e) => {
    if (entry) throw new Error(`${path.basename(file)} calls registerEntry() more than once`);
    entry = e;
  };
  try {
    new Function('registerEntry', src)(register);
  } catch (err) {
    throw new Error(`Failed to evaluate ${path.basename(file)}: ${err.message}`);
  }
  if (!entry || typeof entry !== 'object') {
    throw new Error(`${path.basename(file)} did not call registerEntry()`);
  }
  entry.slug = path.basename(file, '.js');
  return entry;
}

function validate(e) {
  const label = e.slug || e.id || '(unknown)';
  if (!ID_RE.test(e.id || '')) throw new Error(`${label}: bad id "${e.id}"`);
  const letter = e.id[1];
  if (CATEGORY_LETTER[letter] !== e.category) {
    throw new Error(`${label}: id letter "${letter}" implies category "${CATEGORY_LETTER[letter]}", got "${e.category}"`);
  }
  if (!WEIGHTS.includes(e.weight)) throw new Error(`${label}: bad weight "${e.weight}" (use: ${WEIGHTS.join(', ')})`);
  for (const field of ['title', 'description', 'html', 'css']) {
    if (typeof e[field] !== 'string' || !e[field].trim()) throw new Error(`${label}: missing or empty "${field}"`);
  }
  if (e.js != null && typeof e.js !== 'string') throw new Error(`${label}: "js" must be a string or null`);
  if (e.tags != null && !Array.isArray(e.tags)) throw new Error(`${label}: "tags" must be an array`);
  for (const lang of REQUIRED_I18N) {
    const tr = e.i18n && e.i18n[lang];
    for (const field of ['title', 'description']) {
      if (!tr || typeof tr[field] !== 'string' || !tr[field].trim()) {
        throw new Error(`${label}: missing or empty "i18n.${lang}.${field}"`);
      }
    }
  }
  // Demo markup is language-neutral: no hardcoded Cyrillic, every {{token}}
  // resolves from the demo dict, and every required language ships the same
  // key set (so a missing translation fails the build, not the eye).
  if (/[А-Яа-яЁё]/.test(e.html)) {
    throw new Error(`${label}: html contains hardcoded Cyrillic — move demo strings into the "demo" dict`);
  }
  const ruDemo = e.demo || {};
  for (const tok of demoTokens(e.html)) {
    if (typeof ruDemo[tok] !== 'string' || !ruDemo[tok].trim()) {
      throw new Error(`${label}: html token {{${tok}}} has no "demo.${tok}" string`);
    }
  }
  if (e.demo != null) {
    const keys = Object.keys(ruDemo);
    for (const lang of REQUIRED_I18N) {
      const trDemo = e.i18n && e.i18n[lang] && e.i18n[lang].demo;
      if (!trDemo || typeof trDemo !== 'object') {
        throw new Error(`${label}: missing "i18n.${lang}.demo"`);
      }
      const trKeys = Object.keys(trDemo);
      if (trKeys.length !== keys.length || keys.some((k) => !(k in trDemo))) {
        throw new Error(`${label}: "i18n.${lang}.demo" key set must match "demo"`);
      }
      for (const k of keys) {
        if (typeof trDemo[k] !== 'string' || !trDemo[k].trim()) {
          throw new Error(`${label}: empty "i18n.${lang}.demo.${k}"`);
        }
      }
    }
  }
}

function build(entriesDir = path.join(__dirname, 'entries'), out = path.join(__dirname, 'catalog.json')) {
  if (!fs.existsSync(entriesDir)) throw new Error(`entries directory not found: ${entriesDir}`);
  // Underscore-prefixed files are local scaffolds (e.g. _template.js), not entries.
  const files = fs.readdirSync(entriesDir).filter((f) => f.endsWith('.js') && !f.startsWith('_')).sort();
  if (files.length === 0) throw new Error(`no entry files in ${entriesDir}`);
  const entries = files.map((f) => loadEntry(path.join(entriesDir, f)));

  const seen = new Set();
  for (const e of entries) {
    validate(e);
    if (seen.has(e.id)) throw new Error(`Duplicate id ${e.id} (${e.slug})`);
    seen.add(e.id);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));

  const catalog = {
    version: 1,
    catalogVersion: pkg.version,
    generated: new Date().toISOString(),
    categories: CATEGORY_LETTER,
    entries: entries.map((e) => ({
      id: e.id,
      slug: e.slug,
      category: e.category,
      title: e.title,
      tags: e.tags || [],
      weight: e.weight,
      description: e.description,
      i18n: e.i18n,
      demo: e.demo != null ? e.demo : undefined,
      html: e.html,
      css: e.css,
      js: typeof e.js === 'string' ? e.js : null,
    })),
  };
  fs.writeFileSync(out, JSON.stringify(catalog, null, 2));
  return { entries, catalog };
}

if (require.main === module) {
  try {
    const { entries } = build();
    console.log(`Built catalog.json: ${entries.length} entries`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

module.exports = { build, ID_RE, CATEGORY_LETTER, WEIGHTS };