'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const i18n = require('../assets/i18n.js');

function sortedKeys(obj) {
  return Object.keys(obj).sort();
}

test('i18n: ru/en dictionaries have identical key sets and non-empty values', () => {
  assert.deepStrictEqual(sortedKeys(i18n.UI.en), sortedKeys(i18n.UI.ru));
  for (const dict of [i18n.UI.ru, i18n.UI.en]) {
    for (const [k, v] of Object.entries(dict)) {
      if (Array.isArray(v)) {
        assert.ok(v.length >= 2, `${k}: plural forms missing`);
        for (const form of v) assert.ok(typeof form === 'string' && form.trim(), `${k}: empty form`);
      } else {
        assert.ok(typeof v === 'string' && v.trim(), `${k}: empty value`);
      }
    }
  }
});

test('i18n: t interpolates {vars} and picks RU plural forms', () => {
  i18n.setLang('ru');
  assert.equal(i18n.t('effectsCount', { n: 1 }), '1 эффект');
  assert.equal(i18n.t('effectsCount', { n: 3 }), '3 эффекта');
  assert.equal(i18n.t('effectsCount', { n: 21 }), '21 эффект'); // numbers ending in 1 take the singular
  assert.equal(i18n.t('effectsCount', { n: 25 }), '25 эффектов');
  assert.equal(
    i18n.t('catPageSub', { cat: 'Фоны', n: 2 }),
    'Категория Фоны · 2 демо. Клик по ID копирует его для задачи агенту.'
  );
});

test('i18n: setLang ignores unknown codes; lang() and EN plurals reflect active', () => {
  i18n.setLang('en');
  assert.equal(i18n.lang(), 'en');
  assert.equal(i18n.t('effectsCount', { n: 1 }), '1 effect');
  i18n.setLang('de');
  assert.equal(i18n.lang(), 'en');
  i18n.setLang('ru');
  assert.equal(i18n.lang(), 'ru');
});

test('i18n: entryText falls back to default language', () => {
  const e = { title: 'Рус', description: 'Оп', i18n: { en: { title: 'Eng', description: 'Desc' } } };
  assert.equal(i18n.entryText(e, 'title'), 'Рус');
  assert.equal(i18n.entryText(e, 'title', 'en'), 'Eng');
  assert.equal(i18n.entryText({ title: 'a', description: 'b' }, 'title', 'en'), 'a');
});

test('i18n: demoTokens lists unique {{keys}} in first-seen order', () => {
  assert.deepStrictEqual(i18n.demoTokens('<b>{{a}}</b><i>{{b}}</i>{{a}}'), ['a', 'b']);
  assert.deepStrictEqual(i18n.demoTokens('<b>plain</b>'), []);
});

test('i18n: demoStrings merges the ru demo dict with the active language demo', () => {
  const e = { demo: { cta: 'Нажми', phrase: 'Фраза' }, i18n: { en: { demo: { cta: 'Click' } } } };
  assert.deepStrictEqual(i18n.demoStrings(e, 'ru'), { cta: 'Нажми', phrase: 'Фраза' });
  assert.deepStrictEqual(i18n.demoStrings(e, 'en'), { cta: 'Click', phrase: 'Фраза' }); // per-key fallback
  assert.deepStrictEqual(i18n.demoStrings({ demo: { a: '1' } }, 'en'), { a: '1' });
  assert.deepStrictEqual(i18n.demoStrings({}, 'en'), {});
});

test('i18n: htmlWithDemo substitutes {{tokens}} and keeps markup intact', () => {
  const e = {
    html: '<button class="x">{{cta}}</button>',
    demo: { cta: 'Наведи' },
    i18n: { en: { demo: { cta: 'Hover' } } },
  };
  assert.equal(i18n.htmlWithDemo(e, 'ru'), '<button class="x">Наведи</button>');
  assert.equal(i18n.htmlWithDemo(e, 'en'), '<button class="x">Hover</button>');
  assert.equal(i18n.htmlWithDemo({ html: '<b>plain</b>' }, 'en'), '<b>plain</b>');
});

test('i18n: tList returns the whole string list, not a plural form', () => {
  i18n.setLang('ru');
  const ru = i18n.tList('about');
  assert.ok(Array.isArray(ru) && ru.length >= 10, 'RU about list');
  for (const line of ru) assert.ok(typeof line === 'string' && line.trim());
  i18n.setLang('en');
  const en = i18n.tList('about');
  assert.equal(en.length, ru.length, 'RU/EN about lists have the same length');
  i18n.setLang('ru');
});