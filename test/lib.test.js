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