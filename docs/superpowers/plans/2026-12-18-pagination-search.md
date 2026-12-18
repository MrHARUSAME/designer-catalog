# Pagination + Global Search + Card-Add Ergonomics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Категории и поиск режутся на страницы по 30 карточек с нумерацией без перезагрузки страницы; поиск становится глобальным и выводит результаты на отдельную страницу; добавление нового эффекта сведено к «один файл + `npm run build`».

**Architecture:** Чистая логика (парсинг роута, счётчик страниц, слайс, поиск) выносится в новый модуль `assets/lib.js` (UMD-подобный экспорт: `module.exports` в Node, глобал `CatalogLib` в браузере) и покрыта unit-тестами. `app.js` остаётся тонким DOM-слоем: роутер читает `location.hash` через `CatalogLib.parseRoute`, рендерит слайс карточек + пейджер. Результаты поиска — отдельная страница `#search/<query>/<page>`. Старый «фильтр на месте» (`applyFilter`) удаляется.

**Tech Stack:** Vanilla JS (без зависимостей), Node ≥18 `node:test`, hash-routing, существующий `build.js`/`catalog.json`.

**Spec:** Формального spec-файла нет — дизайн согласован в чате 2026-12-18: 30 карточек/страница во всех категориях и в результатах поиска; нумерация «‹ 1 2 3 ›» появляется автоматически при >30; смена страницы без перезагрузки (hashchange-рендер); поиск глобальный (по названию/описанию/тегам/ID, подстрока без учёта регистра), запускается по Enter, результаты на отдельной странице с заголовком-запросом и empty-state; запрос и номер страницы в адресе; старый on-the-spot фильтр убирается; при смене страницы — скролл к началу блока карточек; плюс эргономика добавления карточек (шаблон + README).

## Global Constraints

- Ноль зависимостей: только Node ≥18 stdlib и vanilla browser JS; тесты — `node --test test/` (`npm test`).
- UI-тексты каталога — на русском; код и комментарии — на английском.
- Палитра каталога не меняется: тёмный фон, золото `#ffd166` (ориентир — существующие стили `.cat-btn` в `assets/style.css`).
- Схема ID заморожена (`#` + буква категории + 5 кодовых символов); валидацию в `build.js` не ослаблять.
- Размер страницы фиксирован: 30 карточек (константа `PER_PAGE` в `lib.js`).
- Никаких перезагрузок страницы: только `location.hash` + `hashchange`.
- Демо-карточки монтируются строго после вставки в DOM (существующий фикс #g6q3zd не ломать).
- Сервер уже запущен на `http://localhost:4173` — вторую копию не поднимать; браузерная проверка через уже открытую сессию.
- Each task: RED → GREEN → commit (отдельный коммит на задачу).

## Review Focus

- Запрос с процентами/решётками/слешами/кириллицей в hash: `encodeURIComponent`/`decodeURIComponent` roundtrip; кривой `%zz` не должен ронять рендер (ожидаем query = ''). — тест `parseRoute` (Task 1).
- Устаревшая ссылка `#bg/99` после удаления эффектов: страница клампится к последней, пустого списка не показываем. — тесты `parseRoute`/`pageSlice` (Task 1).
- Пустой/пробельный запрос: `searchAll` возвращает `[]`, страница поиска показывает подсказку, без карточек и без ошибок. — тесты (Task 1) + браузерная проверка (Task 2).
- `build.js` не должен подхватывать `_template.js` с заглушками ID и ломать сборку у всех. — RED→GREEN тест в `catalog.test.js` (Task 3).
- После пейджинга демо текущей страницы монтируются и рисуются корректно (canvas меряет сцену). — браузерная проверка #bg и #all (Task 2).

---

### Task 1: Чистый модуль маршрутов/пагинации/поиска

**Files:**
- Create: `assets/lib.js`
- Create: `test/lib.test.js`

**Interfaces:**
- Consumes: ничего (первая задача).
- Produces: модуль `assets/lib.js`, экспортирующий (в Node — `module.exports`, в браузере — `window.CatalogLib`):
  - `PER_PAGE` — число `30`;
  - `parseRoute(hash, knownPages)` — `hash`: сырая строка `location.hash` (с `#`), `knownPages`: массив строк-категорий. Возвращает `{ name: 'home' }` | `{ name: 'catalog', cat: string, page: number }` | `{ name: 'search', query: string, page: number }`. `page` всегда ≥ 1 (/clamp), `query` декодирован (при невалидном `%`-序列 — пустая строка).
  - `pageCount(total)` — число ≥ 1;
  - `pageSlice(list, page)` — слайс ≤30 элементов, `page` клампится в `[1, pageCount(list.length)]`;
  - `searchAll(entries, query)` — массив entry, у которых подстрока `query.trim().toLowerCase()` встречается в `[id, title, description, ...tags].join(' ').toLowerCase()`; пустой/пробельный query → `[]`.

- [ ] **Step 1: Write failing tests** — создать `test/lib.test.js` (стиль как в `test/catalog.test.js`: `node:test` + `node:assert`). Тесты:

```js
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/lib.test.js`
Expected: FAIL — `Cannot find module '../assets/lib.js'` (модуль отсутствует — это и есть RED).

- [ ] **Step 3: Implement `assets/lib.js`**

UMD-подобная обёртка:

```js
'use strict';
(function (root) {
  const PER_PAGE = 30;
  // parseRoute / pageCount / pageSlice / searchAll — по сигнатурам из Interfaces.
  // decodeURIComponent обёрнуть в try/catch → '' при невалидной последовательности.
  const lib = { PER_PAGE, parseRoute, pageCount, pageSlice, searchAll };
  if (typeof module !== 'undefined' && module.exports) module.exports = lib;
  else root.CatalogLib = lib;
})(typeof globalThis !== 'undefined' ? globalThis : this);
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/lib.test.js` и затем полная сюита `npm test`
Expected: все тесты lib PASS; существующие 5 тестов не задеты (PASS).

- [ ] **Step 5: Commit**

```bash
git add assets/lib.js test/lib.test.js .gitignore
git commit -m "feat: pure routing/pagination/search module with unit tests"
```

(В тот же коммит добавить `.superpowers/` в `.gitignore` — рабочий каталог ledger.)

---

### Task 2: Роутер каталога — пагинация, страница поиска, удаление старого фильтра

**Files:**
- Modify: `index.html` (подключить `assets/lib.js` перед `assets/app.js`, оба `defer`)
- Modify: `assets/app.js` (роутер, `renderCatalog`, новый `renderSearch`, `renderPager`, обработчик Enter в поиске; удалить `searchQuery`, `applyFilter`, старый `input`-листener, `empty-note` в `renderCatalog`)
- Modify: `assets/style.css` (стили `.pager`)
- Test: браузерная проверка на работающем сервере `http://localhost:4173`

**Interfaces:**
- Consumes: `CatalogLib.parseRoute(hash, knownPages)`, `CatalogLib.pageCount`, `CatalogLib.pageSlice`, `CatalogLib.searchAll`, `CatalogLib.PER_PAGE` из Task 1.
- Produces: формат роутов `#<cat>` / `#<cat>/<page>` / `#search/<encodeURIComponent(query)>/<page>`; DOM-классы `.pager`, `.pager button`, `.pager button.active`; страница поиска с классом `.empty-note` (переиспользовать существующий стиль).

- [ ] **Step 1: Подключить lib.js** — в `index.html` добавить `<script src="assets/lib.js" defer></script>` строго перед `<script src="assets/app.js" defer>`.

- [ ] **Step 2: Роутер** — заменить `parseHash()` на функцию `route()` = `CatalogLib.parseRoute(location.hash, PAGES.map((p) => p.id))`. `render()` ветвится по `route().name`: `home` → `renderHome()` (+ `body.home`), `catalog` → `renderCatalog(route.cat, route.page)`, `search` → `renderSearch(route.query, route.page)`. `renderSidebar` активен только на `catalog`-странице.

- [ ] **Step 3: `renderCatalog(catId, page)`** — отфильтровать entries по категории; `pages = pageCount(entries.length)`; `page = clamp(page, 1, pages)`; `slice = pageSlice(entries, page)`; собрать карточки слайса существующим паттерном (build → append → mount после вставки в DOM); если `pages > 1` — показать пейджер, клик по которому ставит `location.hash = '#' + catId + '/' + n`; если `page > 1` — после монтирования `cardsEl.scrollIntoView({ block: 'start' })`. Удалить `empty-note` и вызов `applyFilter()`.

- [ ] **Step 4: `renderSearch(query, page)`** — `results = searchAll(catalog.entries, query)`; заголовок «Результаты поиска»; подзаголовок: пустой query → «Введи запрос в строку поиска и нажми Enter.»; иначе «Найдено по запросу «query» — N». Карточки рендерятся так же, как в категории (тот же build/mount-паттерн); при `results.length === 0` — блок `.empty-note` «Ничего не найдено по запросу «query». Попробуй другой запрос.» (для пустого query — без кавычек и без «Попробуй»). пейджер при `pageCount(results.length) > 1` ведёт на `#search/<encoded query>/<n>`; `page > 1` → scrollIntoView карточек.

- [ ] **Step 5: `renderPager(container, pages, current, onGo)`** — кнопки: «‹» (disabled на 1), номера страниц, «›» (disabled на pages). Окно номеров: если `pages ≤ 7` — все; иначе `1 … current-1 current current+1 … pages` с пропусками «…» (некликабельные span). Активная — класс `active`. Стили `.pager` в `style.css` под существующую палитру (бордер как у `.cat-btn`, активный — золото `#ffd166`).

- [ ] **Step 6: Поиск по Enter** — заменить `input`-листener на `keydown`: при `Enter` взять `search.value.trim()`; пусто — ничего; иначе `location.hash = '#search/' + encodeURIComponent(q) + '/1'`. Удалить переменную `searchQuery` и функцию `applyFilter`.

- [ ] **Step 7: Тесты**

Run: `npm test`
Expected: PASS (10 тестов: 5 существующих + 5 lib).

- [ ] **Step 8: Браузерная проверка** (сервер уже на :4173; открыть/перезапустить вкладку)

Проверить и зафиксировать результатами:
1. `#bg` — карточка #g6q3zd рисуется при первой загрузке (регресс #g6q3zd), пейджера нет (2 ≤ 30);
2. `#all` — 28 карточек, все демо смонтированы, пейджера нет; ошибок в консоли нет;
3. ввести «сеть частиц» + Enter → hash `#search/...`, страница «Результаты поиска», ровно 1 карточка «Сеть частиц на canvas»;
4. ввести бессмыслицу «якорь-42» + Enter → empty-state, 0 карточек;
5. прямой хэш `#search/%zz` → подсказка про пустой запрос, без ошибок консоли;
6. `#bg/99` → clamp на последнюю страницу (для #bg это страница 1, карточка видна).

- [ ] **Step 9: Commit**

```bash
git add index.html assets/app.js assets/style.css
git commit -m "feat: hash routing with pagination and global search page"
```

---

### Task 3: Эргономика добавления карточек — шаблон, skip-правило сборки, README

**Files:**
- Modify: `test/catalog.test.js` (новый тест)
- Modify: `build.js` (skip файлов с префикс `_`)
- Create: `entries/_template.js`
- Modify: `README.md` (раздел «Как добавить эффект»)

**Interfaces:**
- Consumes: ничего из Task 1–2 (независимая задача; делает сборку дружелюбной к шаблону).
- Produces: правило сборки «файлы `entries/_*.js` игнорируются»; файл-шаблон `entries/_template.js`.

- [ ] **Step 1: Write failing test** — добавить в `test/catalog.test.js`:

```js
test('build: skips underscore-prefixed files (templates)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', html: '<b>', css: 'b{}', weight: 'css' });`);
  fs.writeFileSync(path.join(dir, '_template.js'), `registerEntry({ id: '#PLACEHOLDER', category: 'btn', title: 'x', description: 'x', html: '<b>', css: 'b{}', weight: 'css' });`);
  const { entries } = build(dir, path.join(dir, 'out.json'));
  assert.equal(entries.length, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/catalog.test.js`
Expected: FAIL — `bad id "#PLACEHOLDER"` (сборка пытается загрузить шаблон).

- [ ] **Step 3: Implement skip** — в `build.js` строка фильтра: `fs.readdirSync(entriesDir).filter((f) => f.endsWith('.js') && !f.startsWith('_')).sort()`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (11 тестов).

- [ ] **Step 5: Создать `entries/_template.js`** — комментарии на русском (это документация для человека), поля-заглушки; ID-заглушка намеренно невалидна (файл всё равно пропускается).

- [ ] **Step 6: README** — раздел «## Как добавить эффект»: скопировать `_template.js` → `entries/<категория>-<имя>.js`, заполнить поля, `npm run build`, обновить страницу в браузере (сервер перезапускать не нужно). One файл = one эффект; код каталога (`app.js`, `server.js`) не трогаем.

- [ ] **Step 7: Commit**

```bash
git add build.js test/catalog.test.js entries/_template.js README.md
git commit -m "feat: entry template + build skip rule for card-add ergonomics"
```