'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const lib = require('../assets/lib.js');

const ITEMS = Array.from({ length: 61 }, (_, i) => ({ n: i }));

test('pageCount: boundaries', () => {
  assert.equal(lib.pageCount(0), 1);
  assert.equal(lib.pageCount(28), 1);
  assert.equal(lib.pageCount(30), 1);
  assert.equal(lib.pageCount(31), 2);
  assert.equal(lib.pageCount(61), 3);
});

test('pageSlice: slices and clamps', () => {
  assert.equal(lib.pageSlice(ITEMS, 1).length, 30);
  assert.equal(lib.pageSlice(ITEMS, 1)[0].n, 0);
  assert.equal(lib.pageSlice(ITEMS, 2).length, 30);
  assert.equal(lib.pageSlice(ITEMS, 2)[0].n, 30);
  assert.equal(lib.pageSlice(ITEMS, 3).length, 1);
  assert.equal(lib.pageSlice(ITEMS, 3)[0].n, 60);
  assert.equal(lib.pageSlice(ITEMS, 0).length, 30);          // clamp to 1
  assert.equal(lib.pageSlice(ITEMS, 99)[0].n, 60);           // clamp to last
  assert.deepEqual(lib.pageSlice([], 2), []);
});

test('searchAll: substring over title/description/tags/id, case-insensitive', () => {
  const entries = [
    { id: '#g6q3zd', title: 'Сеть частиц на canvas', description: 'Частицы соединяются линиями', tags: ['фон', 'canvas'] },
    { id: '#b47k2q', title: 'Кнопка с заполнением', description: 'fill on hover', tags: ['кнопка'] },
  ];
  assert.deepEqual(lib.searchAll(entries, 'сеть частиц').map((e) => e.id), ['#g6q3zd']);
  assert.equal(lib.searchAll(entries, 'CANVAS').length, 1);            // tags/description, регистр
  assert.equal(lib.searchAll(entries, 'заполнением').length, 1);       // title
  assert.equal(lib.searchAll(entries, '#b47k2q').length, 1);           // id
  assert.deepEqual(lib.searchAll(entries, 'якорь-42'), []);
  assert.deepEqual(lib.searchAll(entries, '   '), []);
  assert.deepEqual(lib.searchAll(entries, ''), []);
});

test('searchAll: loose word-form matching (stems, prefixes, 1-letter diff)', () => {
  const entries = [
    { id: '#m9d4xq', title: 'Каскадное появление списка (anime.js stagger)', description: 'Элементы списка появляются по очереди', tags: ['anime', 'stagger'] },
    { id: '#b47k2q', title: 'Кнопка с заполнением', description: 'fill on hover', tags: ['кнопка'] },
  ];
  // именительный vs родительный: «список» должен находить «спискА»
  assert.deepEqual(lib.searchAll(entries, 'список').map((e) => e.id), ['#m9d4xq']);
  // расхождение в одну букву: «кнопке» находит «кнопка»
  assert.deepEqual(lib.searchAll(entries, 'кнопке').map((e) => e.id), ['#b47k2q']);
  // префикс слова: «появлен» находит «появление»
  assert.deepEqual(lib.searchAll(entries, 'появлен').map((e) => e.id), ['#m9d4xq']);
  // несколько слов: каждый должен совпасть где-то в записи (AND, порядок слов не важен)
  assert.deepEqual(lib.searchAll(entries, 'список кнопка').map((e) => e.id), []);
  assert.deepEqual(lib.searchAll(entries, 'появление списк').map((e) => e.id), ['#m9d4xq']);
  // запрос только из пунктуации — ничего
  assert.deepEqual(lib.searchAll(entries, '—'), []);
});

test('searchAll: pins description and tags matching', () => {
  const entries = [
    { id: '#x1', title: 'Абстракт', description: 'Золотые искры мерцают на тёмном', tags: [] },
    { id: '#x2', title: 'Другое', description: 'Обычный текст', tags: ['мерцание'] },
  ];
  assert.deepEqual(lib.searchAll(entries, 'искры').map((e) => e.id), ['#x1']);    // description only
  assert.deepEqual(lib.searchAll(entries, 'мерцание').map((e) => e.id), ['#x2']); // tags only
});

test('searchAll: optional category labels are searchable', () => {
  const entries = [{ id: '#g6q3zd', title: 'Сеть частиц на canvas', description: '', tags: [], category: 'bg' }];
  assert.deepEqual(lib.searchAll(entries, 'фон'), []);
  assert.deepEqual(lib.searchAll(entries, 'фон', { bg: 'Фоны' }).map((e) => e.id), ['#g6q3zd']);
});

test('searchAll: bilingual haystack — EN i18n copy is searchable alongside RU', () => {
  const entries = [
    {
      id: '#g6q3zd',
      title: 'Сеть частиц на canvas',
      description: 'Живой техно-фон под hero-блок.',
      tags: ['canvas'],
      i18n: { en: { title: 'Particle network canvas', description: 'A living background for hero blocks.' } },
    },
    { id: '#b47k2q', title: 'Кнопка с заполнением', description: 'fill on hover', tags: ['кнопка'] },
  ];
  // English copy from i18n.en is found by an English query…
  assert.deepEqual(lib.searchAll(entries, 'background').map((e) => e.id), ['#g6q3zd']);
  assert.deepEqual(lib.searchAll(entries, 'particle').map((e) => e.id), ['#g6q3zd']);
  // …and the Russian query still finds the Russian copy (no regression).
  assert.deepEqual(lib.searchAll(entries, 'фон').map((e) => e.id), ['#g6q3zd']);
  // Entries without i18n keep working (no crash, no false positives).
  assert.deepEqual(lib.searchAll(entries, 'заполнением').map((e) => e.id), ['#b47k2q']);
});

test('parseRoute: keeps encoded slash inside query intact', () => {
  const known = ['all'];
  assert.deepEqual(lib.parseRoute('#search/UI%2FUX/1', known), { name: 'search', query: 'UI/UX', page: 1 });
  assert.deepEqual(lib.parseRoute('#search/a%2Fb%23c%25/2', known), { name: 'search', query: 'a/b#c%', page: 2 });
});

test('parseRoute: home / catalog / search / clamp / bad encoding', () => {
  const known = ['all', 'bg', 'btn'];
  assert.deepEqual(lib.parseRoute('', known), { name: 'home' });
  assert.deepEqual(lib.parseRoute('#home', known), { name: 'home' });
  assert.deepEqual(lib.parseRoute('#что-то', known), { name: 'home' });
  assert.deepEqual(lib.parseRoute('#bg', known), { name: 'catalog', cat: 'bg', page: 1 });
  assert.deepEqual(lib.parseRoute('#bg/3', known), { name: 'catalog', cat: 'bg', page: 3 });
  assert.deepEqual(lib.parseRoute('#bg/0', known), { name: 'catalog', cat: 'bg', page: 1 });
  assert.deepEqual(lib.parseRoute('#bg/x', known), { name: 'catalog', cat: 'bg', page: 1 });
  assert.deepEqual(lib.parseRoute('#search/сеть%20частиц/2', known),
    { name: 'search', query: 'сеть частиц', page: 2 });
  assert.deepEqual(lib.parseRoute('#search/100%25', known),
    { name: 'search', query: '100%', page: 1 });
  assert.deepEqual(lib.parseRoute('#search/%zz', known),
    { name: 'search', query: '', page: 1 });
  assert.deepEqual(lib.parseRoute('#search/', known),
    { name: 'search', query: '', page: 1 });
});