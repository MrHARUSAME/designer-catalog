# Designer Promo Catalog — Implementation Plan

**Date:** 2026-12-18
**Project root:** `designer-catalog\` (outside the current workspace; own git repo)
**Goal:** A local, zero-dependency catalog of interactive UI effects. One command (`node server.js`) starts a server on `http://localhost:4173`, opens the browser, and shows cards with live demos. Each card has a copyable short ID (`#` + category letter + 5-char code). The same registry (`catalog.json`) is the single source of truth for the future `designer` agent: the user gives IDs + target elements, the agent decodes them via `catalog.json`.

**Promo scope (approved by user):** 2 demos per category × 14 categories = **28 cards**. If the user likes it, we expand later.

---

## 1. ID Scheme (frozen, approved)

Format: `#` + 1 category letter + exactly 5 code chars.

| Letter | Category | RU label |
|---|---|---|
| `b` | btn | Кнопки и контролы |
| `h` | hover | Ховеры и микро-взаимодействия |
| `t` | txt | Тексты и типографика |
| `c` | card | Карточки и сетки |
| `g` | bg | Фоны |
| `3` | 3d | 3D-сцены (Three.js) |
| `s` | scroll | Скролл-эффекты |
| `x` | transition | Переходы |
| `l` | loader | Загрузчики |
| `f` | form | Формы и инпуты |
| `n` | nav | Навигация и меню |
| `v` | fx | Спецэффекты (глитч, стекло…) |
| `m` | motion | Таймлайны (anime.js/GSAP) |
| `d` | desktop | Десктопные эффекты (веб-эмуляции) |

Code charset **excludes ambiguous chars** `0 o 1 l i`. Allowed: digits `2-9` and letters `a b c d e f h j k m n p q r s t u v w x y z`.

Validation regex (used in `build.js` and tests):

```
ID_RE  = /^#[3bcdfghlmnstvx][2-9abcdefhjkmnpqrstuvwxyz]{5}$/
```

All 28 frozen IDs:

| ID | Category | Title (RU) |
|---|---|---|
| `#b47k2q` | btn | Заливка кнопки при наведении (hover fill) |
| `#b9w3te` | btn | Магнитная кнопка (следует за курсором) |
| `#h5v2kq` | hover | Лайк-кнопка с прыжком иконки |
| `#h8n4wz` | hover | Ripple-эффект по клику |
| `#t2n5kw` | txt | Посимвольное появление заголовка (split reveal) |
| `#t7x4qa` | txt | Эффект печатной машинки |
| `#c5t8hv` | card | 3D-наклон карточки к курсору (tilt) |
| `#c8q3mn` | card | Светящаяся рамка при наведении |
| `#g6q3zd` | bg | Сеть частиц на canvas |
| `#g3z7mk` | bg | Плёночное зерно (film grain) поверх страницы |
| `#35x8kp` | 3d | Вращающийся куб (Three.js) |
| `#38n2vj` | 3d | Полёт сквозь звёзды (Three.js points) |
| `#s7m2wq` | scroll | Появление снизу при скролле (reveal up) |
| `#s4k9nz` | scroll | Параллакс-слой фона |
| `#x4k9nz` | transition | Шторка (curtain wipe) между экранами |
| `#x9d2ft` | transition | Кроссфейд между панелями |
| `#l7v6xr` | loader | Орбитальный спиннер |
| `#l8j3pk` | loader | Морфирующий блоб |
| `#f8h3jd` | form | Плавающая подпись поля (floating label) |
| `#f3v7we` | form | Тряска поля при ошибке (shake) |
| `#n5w2tc` | nav | Подчёркивание, скользящее по пунктам меню |
| `#n9m4kq` | nav | Морфинг бургера в крестик |
| `#v3z7mk` | fx | Глитч-текст |
| `#v8t5hs` | fx | Стеклянная карточка (glassmorphism) |
| `#m9d4xq` | motion | Каскадное появление списка (anime.js stagger) |
| `#m2v7qa` | motion | Таймлайн с прыжками (anime.js sequence) |
| `#d2k8vn` | desktop | Акрильная панель (эмуляция Fluent Acrylic) |
| `#d7n3wt` | desktop | Неоновая тёмная UI-панель |

Weight badges (cost hint shown on each card): `css` (без JS), `js` (лёгкий JS), `gpu` (transform/opacity), `heavy` (WebGL/анимационный движок).

---

## 2. Architecture

```
designer-catalog/
├── server.js          # zero-dep static server + /api/health; opens browser on start
├── build.js           # scans entries/, validates, writes catalog.json (also parameterizable for tests)
├── catalog.json       # GENERATED registry — single source of truth for user UI + designer agent
├── package.json       # scripts: start / build / test (no dependencies)
├── entries/           # one JS file per effect; calls registerEntry({...})
│   ├── btn-hover-fill.js
│   └── ... (28 files)
├── vendor/
│   ├── anime.min.js   # anime.js v3.2.2 UMD (global `anime`)
│   └── three.min.js   # three r149 UMD (global `THREE`)
├── assets/
│   ├── style.css      # catalog UI styling (dark cinematic theme)
│   └── app.js         # renders catalog from catalog.json
├── index.html         # app shell (RU labels)
├── README.md          # RU: how to start, ID cheat sheet
├── test/
│   ├── server.test.js
│   └── catalog.test.js
└── docs/superpowers/plans/2026-12-18-promo-catalog.md  (this file)
```

**Design principles baked in (from approved doctrine):**
- Zero npm dependencies. Node ≥ 18 built-ins only (`node:http`, `node:fs`, `node:test`).
- Catalog UI language: **Russian** (user-facing). Code/identifiers/comments in entries: **English**.
- Every demo CSS class is prefixed with its ID-code (e.g. `.b47k2q-btn`) → no cross-card collisions.
- Cards must degrade gracefully: if a demo's `js` throws, the card shows an error note instead of breaking the page.

---

## 3. Entry Contract

Each file `entries/<slug>.js` is a plain script (NOT an ES module) that calls:

```js
registerEntry({
  id: '#b47k2q',          // must match ID_RE and category letter
  category: 'btn',        // must match the letter in id
  title: 'Заливка кнопки при наведении',   // RU
  tags: ['button', 'hover', 'fill'],       // search helps, RU or EN ok
  weight: 'css',          // one of: css | js | gpu | heavy
  description: '2–3 предложения по-русски: что за эффект, как работает в образце, когда применять.',
  html: '<button class="b47k2q-btn">Наведи на меня</button>',
  css: '.b47k2q-btn { ... }',               // ALL selectors MUST start with the code prefix
  js: null,             // or a string executed in browser with sandbox element bound to `root`
});
```

Browser execution (in `app.js`): mount = clear sandbox → inject `<style>` with `css` → `sandbox.innerHTML = html` → if `js`: `new Function('root', entry.js)(sandbox)`.

`catalog.json` embeds `html`, `css`, `js` verbatim → the designer agent can decode any ID without opening entry files.

---

## 4. Tasks

### Task 1: Scaffold + server (TDD)

**Files:** `package.json`, `server.js`, `test/server.test.js`, `.gitignore`

1. `git init` in `designer-catalog`.
2. Write `package.json`:

```json
{
  "name": "designer-catalog",
  "version": "0.1.0",
  "private": true,
  "description": "Local interactive catalog of UI effects with short IDs",
  "scripts": {
    "start": "node server.js",
    "build": "node build.js",
    "test": "node --test test/"
  }
}
```

3. Write `test/server.test.js` FIRST (red):

```js
const { test } = require('node:test');
const assert = require('node:assert');
const { createServer } = require('../server.js');

test('server: /api/health, /, and path traversal guard', async () => {
  const server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const h = await fetch(`${base}/api/health`);
    assert.equal(h.status, 200);
    assert.deepEqual(await h.json(), { ok: true });

    const i = await fetch(`${base}/`);
    assert.equal(i.status, 200);
    assert.match(i.headers.get('content-type'), /text\/html/);

    const t = await fetch(`${base}/..%2f..%2fwindows%2fwin.ini`);
    assert.ok(t.status === 403 || t.status === 404, `expected guard, got ${t.status}`);
  } finally {
    server.close();
  }
});
```

4. Write `server.js` (exact code):

```js
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ ok: true }));
    }
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400); return res.end('Bad request');
    }
    let filePath = path.normalize(path.join(ROOT, pathname));
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Forbidden');
    }
    if (pathname === '/' || pathname === '') filePath = path.join(ROOT, 'index.html');
    fs.stat(filePath, (err, st) => {
      if (err || !st.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('404 Not Found');
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, () => {
    const url = `http://localhost:${PORT}`;
    console.log(`Designer catalog: ${url}`);
    if (!process.env.CATALOG_NO_OPEN) {
      try { spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref(); } catch {}
    }
  });
}

module.exports = { createServer, PORT };
```

5. Create a minimal placeholder `index.html` (`<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Designer Catalog</title></head><body>loading…</body></html>`) so the `/` test passes.
6. Run `npm test` → green. **Commit:** `feat: scaffold with zero-dep static server`.

### Task 2: Build registry + entry contract (TDD)

**Files:** `build.js`, `test/catalog.test.js`, `entries/btn-hover-fill.js` (first real entry)

1. Write `test/catalog.test.js` FIRST:

```js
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
  fs.rmSync(out, { force: true });
});

test('build: duplicate id throws', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', html: '<b>', css: 'b{}', weight: 'css' });`);
  fs.writeFileSync(path.join(dir, 'b.js'), `registerEntry({ id: '#b47k2q', category: 'btn', title: 'x', description: 'x', html: '<b>', css: 'b{}', weight: 'css' });`);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /Duplicate id/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('build: bad id throws', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-'));
  fs.writeFileSync(path.join(dir, 'a.js'), `registerEntry({ id: '#BTN.fill!', category: 'btn', title: 'x', description: 'x', html: '<b>', css: 'b{}', weight: 'css' });`);
  assert.throws(() => build(dir, path.join(dir, 'out.json')), /bad id/);
  fs.rmSync(dir, { recursive: true, force: true });
});
```

2. Write `build.js` with `build(entriesDir = path.join(__dirname,'entries'), out = path.join(__dirname,'catalog.json'))` returning `{ entries }`. Logic: read `*.js` sorted → evaluate each via `new Function('registerEntry', src)(capture)` → validate (ID_RE, letter↔category, uniqueness, required fields, weight whitelist) → write JSON `{ version: 1, generated, categories: CATEGORY_LETTER, entries: [...] }` with `js` serialized as string (or null). Exports: `{ build, ID_RE, CATEGORY_LETTER }`. CLI mode: `require.main === module` → run and exit(1) with message on error.

3. Write first real entry `entries/btn-hover-fill.js` (reference implementation — the pattern ALL other entries follow):

```js
registerEntry({
  id: '#b47k2q',
  category: 'btn',
  title: 'Заливка кнопки при наведении',
  tags: ['button', 'hover', 'fill', 'css'],
  weight: 'css',
  description: 'Фон кнопки заполняется цветом слева направо при наведении курсора. Чистый CSS, работает на GPU (transform), почти нулевая стоимость. Примя на главных кнопках действия: «Сканировать», «Купить», «Начать».',
  html: '<button class="b47k2q-btn">Наведи на меня</button>',
  css: [
    '.b47k2q-btn {',
    '  position: relative; overflow: hidden;',
    '  padding: 14px 32px; border: 2px solid #ffd166;',
    '  background: transparent; color: #ffd166;',
    '  font: 600 15px/1 system-ui, sans-serif; letter-spacing: .04em;',
    '  border-radius: 10px; cursor: pointer;',
    '  transition: color .25s ease;',
    '}',
    '.b47k2q-btn::before {',
    '  content: ""; position: absolute; inset: 0; z-index: -1;',
    '  background: #ffd166; transform: translateX(-101%);',
    '  transition: transform .3s cubic-bezier(.22,.61,.36,1);',
    '}',
    '.b47k2q-btn:hover { color: #0b0c10; }',
    '.b47k2q-btn:hover::before { transform: translateX(0); }',
  ].join('\n'),
  js: null,
});
```

4. Run `npm test` → green; `node build.js` → `catalog.json` with 1 entry. **Commit:** `feat: catalog builder + entry contract + first entry #b47k2q`.

### Task 3: Catalog UI

**Files:** `index.html` (replace placeholder), `assets/style.css`, `assets/app.js`

1. `index.html` — RU shell: topbar (title `DESIGNER CATALOG` + search input `#search`), layout = `#sidebar` (category list with counts) + `#grid` (sections per category). Scripts: `vendor/anime.min.js`, `vendor/three.min.js`, `assets/app.js` (all `defer`).
2. `assets/style.css` — dark cinematic theme: bg `#0b0c10`, surface `#14161c`, text `#e8eaf0`, muted `#9aa0ae`, accent `#ffd166`. Cards: rounded 14px, 1px border `#23262e`, hover lifts border to accent. Sandbox area: min-height 140px, centered content, subtle checkerboard-free dark stage. ID chip: monospace, click → copy → shows `✓`. Weight badge colors: css=`#4ade80`, js=`#7dd3fc`, gpu=`#c084fc`, heavy=`#fb7185`.
3. `assets/app.js` (~150 lines):
   - `fetch('/catalog.json')` → group entries by category (order = table in plan §1).
   - Sidebar: «Все» + each category (RU label + count); click scrolls to its section.
   - Cards per entry: header (title + ID chip w/ copy-to-clipboard + fallback), `.sandbox` (mount logic per §3, wrapped in try/catch → on error show `.sandbox-error` note), replay button `↻` (remount), description, footer (weight badge, tags, `код ▸` toggle revealing `<pre>` with html/css/js).
   - Search: filters cards by substring across id/title/tags/description (case-insensitive); empty state message.
   - Remount must remove the previous `<style>` to avoid leaks.
4. Verify: `node build.js && node server.js` with `CATALOG_NO_OPEN=1`, then `curl` checks: `/` 200, `/catalog.json` 200, `/assets/app.js` 200. Then open in browser (browser tool or manual) and screenshot. **Commit:** `feat: catalog UI with search, copy-ID, replay, code view`.

### Task 4: Vendor libraries

1. Download to `vendor/`:
   - anime.js: `https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.min.js`
   - three.js r149 UMD: `https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js`
   Use `curl.exe -L -o vendor\<file> <url>`.
2. Verify: files exist, size > 10 KB (anime) / > 400 KB (three); `Select-String -Pattern "anime" vendor\anime.min.js` matches.
3. **Commit:** `feat: vendor anime.js 3.2.2 + three.js r149 (offline)`.

### Task 5: Entries batch 1 — btn, hover, txt, card (8 entries)

Write entry files per spec table (§1), following the `btn-hover-fill.js` pattern exactly. Rules:
- All CSS selectors prefixed with the entry code (`h5v2kq-...` etc.).
- `js` uses `root` only (never global queries outside sandbox).
- RU descriptions: что за эффект + как работает + когда применять + ценовая заметка.
- `js` demos must clean up on remount where practical (store timers/handlers on `root._cleanup`, call it at start of `js` if present).

Entries: `#b9w3te` (js: pointermove → translate toward cursor, spring back on leave), `#h5v2kq` (js: click toggles `.on` + pop animation via CSS), `#h8n4wz` (js: click spawns span.ripple at click coords, CSS scale+fade, remove on animationend), `#t2n5kw` (js: split text into spans, staggered CSS animation-delay — no library needed), `#t7x4qa` (js: interval typing + caret blink CSS), `#c5t8hv` (js: pointermove → rotateX/rotateY via perspective), `#c8q3mn` (css: ::before conic-gradient spinning border, masked).

Verify: `node build.js && npm test` green; open catalog, check 8 cards render and demos run. **Commit:** `feat: entries batch 1 (btn, hover, txt, card)`.

### Task 6: Entries batch 2 — bg, 3d, scroll, transition (8 entries)

- `#g6q3zd`: canvas particle network, vanilla JS (points + link lines < 120px, mouse repel), `weight: 'js'`, ~40 particles, `requestAnimationFrame`, cleanup on remount (cancelAnimationFrame).
- `#g3z7mk`: film grain — SVG feTurbulence data-URI overlay, `weight: 'css'`, subtle opacity animation.
- `#35x8kp`: Three.js rotating cube (BoxGeometry + wireframe edge overlay), `weight: 'heavy'`, `js` guards `if (!window.THREE) throw`.
- `#38n2vj`: Three.js starfield flight (Points, z-loop), `weight: 'heavy'`.
- `#s7m2wq`: IntersectionObserver adds `.in` → translateY+opacity transition; demo box is scrollable inside sandbox (`overflow:auto; height:260px`) so it works in a card.
- `#s4k9nz`: scroll container with two layers moving at different rates via scroll listener + transform.
- `#x4k9nz`: two panels + full-screen overlay wipe (CSS keyframes), replay resets.
- `#x9d2ft`: crossfade between two stacked panels (CSS opacity transition, JS toggles on click).

Verify: build + test + visual check. **Commit:** `feat: entries batch 2 (bg, 3d, scroll, transition)`.

### Task 7: Entries batch 3 — loader, form, nav, fx (8 entries)

- `#l7v6xr`: orbit dots (CSS: 3 dots rotating around center, staggered delays).
- `#l8j3pk`: morph blob (CSS border-radius keyframe morph + rotate).
- `#f8h3jd`: floating label (CSS :focus/:not(:placeholder-shown) translate label).
- `#f3v7we`: shake on error (CSS keyframes, demo button triggers `.error` class).
- `#n5w2tc`: nav underline slides between items (js measures item offsets → moves a `.bar`; pure JS+CSS).
- `#n9m4kq`: burger→X morph (CSS transforms on 3 spans, checkbox or class toggle).
- `#v3z7mk`: glitch text (CSS clip-path/translate keyframes + ::before/::after colored copies).
- `#v8t5hs`: glassmorphism card (backdrop-filter blur + translucent border over a colorful backdrop inside sandbox).

Verify: build + test + visual check. **Commit:** `feat: entries batch 3 (loader, form, nav, fx)`.

### Task 8: Entries batch 4 — motion, desktop (4 entries) + full visual pass

- `#m9d4xq`: anime.js stagger list (guard `window.anime`), items slide+fade in sequence.
- `#m2v7qa`: anime.js timeline (bounce sequence: scale/translate/rotate chain via `anime.timeline()`).
- `#d2k8vn`: acrylic emulation — backdrop-filter blur+saturate over noisy colorful stage + 1px light border (RU description notes native equivalent: PyQt-Fluent-Widgets / WinUI Mica).
- `#d7n3wt`: neon dark panel — glowing borders/shadows, dark bg (notes: Electron/Tauri CSS works as-is).

Then **full visual pass**: open `http://localhost:4173`, scroll all 28 cards, check browser console for errors (browser tool), fix anything broken. **Commit:** `feat: entries batch 4 (motion, desktop) + visual pass`.

### Task 9: README + final verify

1. `README.md` (RU): как запустить (`node server.js` → откроется браузер; порт 4173, `PORT=xxxx` для смены), таблица букв категорий, пример запроса к агенту («Кнопка "Сканировать" в шапке — #b47k2q #b9w3te. Фон — #g6q3zd»), как пересобрать (`node build.js`), как протестировать (`npm test`).
2. Final: `npm test` green, `node build.js` reports 28 entries, catalog page shows all 28 cards.
3. **Commit:** `docs: README with ID cheat sheet`.
4. Report to user: how to start, what's inside, what to check.

---

## 5. Test Commands

```
npm test          # node --test test/  (server + catalog builder)
node build.js     # rebuild catalog.json
node server.js    # start catalog on http://localhost:4173 (opens browser)
```

## 6. Out of Scope (later, after user approval)

- Full Animista / Animate.style / Magic.css catalogs (~150–200 entries)
- GSAP, Lottie, tsParticles entries
- igloo.inc / makemepulse style analysis → taste-profile references
- `web-design` skill, `designer` agent, global AGENTS.md (separate task after promo approval)