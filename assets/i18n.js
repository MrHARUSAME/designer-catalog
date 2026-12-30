'use strict';
// i18n: UI string dictionaries (RU default + EN), active-language state,
// persistence, and entry-translation lookup.
// Loaded as a classic script (window.CatalogI18n) and required in Node tests.
// Adding a language = one UI dictionary object here + per-entry i18n blocks;
// no hardcoded UI text lives anywhere else.
(function (root) {
  const LANGS = ['ru', 'en'];
  const DEFAULT_LANG = 'ru';
  const STORAGE_KEY = 'dc-lang';

  // Count strings are plural arrays: RU has 3 forms [one, few, many],
  // EN has 2 forms [one, many]; t() picks by the active language.
  const UI = {
    ru: {
      docTitle: 'Designer Catalog — каталог эффектов',
      searchPlaceholder: 'Поиск по каталогу: ID, название, тег… + Enter',
      navAll: 'Все эффекты',
      'cat.btn': 'Кнопки и контролы',
      'cat.hover': 'Ховеры и микровзаимодействия',
      'cat.txt': 'Тексты и типографика',
      'cat.card': 'Карточки и сетки',
      'cat.bg': 'Фоны',
      'cat.3d': '3D-сцены',
      'cat.scroll': 'Скролл-эффекты',
      'cat.transition': 'Переходы',
      'cat.loader': 'Загрузчики',
      'cat.form': 'Формы и инпуты',
      'cat.nav': 'Навигация и меню',
      'cat.fx': 'Спецэффекты',
      'cat.motion': 'Таймлайны анимации',
      'cat.desktop': 'Десктопные эффекты',
      effectsCount: ['{n} эффект', '{n} эффекта', '{n} эффектов'],
      allPageSub: '{count} во всех категориях — клик по ID копирует его.',
      catPageSub: '{cat} · {n} демо. Клик по ID копирует его для задачи агенту.',
      copyIdHint: 'Скопировать ID',
      copied: '✓ скопировано',
      replayHint: 'Перезапустить демо',
      relativesHint: 'Показать {n} пропущенных вариантов семейства',
      relativesTitle: 'Пропущенные родственники семейства',
      relativesCount: ['{n} вариант', '{n} варианта', '{n} вариантов'],
      relativesCode: 'код',
      relativesClose: 'Закрыть',
      code: 'код',
      searchResults: 'Результаты поиска',
      searchHint: 'Введи запрос в строку поиска и нажми Enter.',
      searchFound: 'Найдено по запросу «{q}» — {n}.',
      searchEmpty: 'Ничего не найдено по запросу «{q}». Попробуй другой запрос.',
      pagerAria: 'Страницы',
      langGroupAria: 'Язык интерфейса',
      homeSub: 'Живые демо UI-эффектов с короткими ID. Ты даёшь эффект и место — агент сам расшифровывает ID по реестру и применяет готовый код.',
      statDemos: 'живых демо',
      statCats: 'категорий',
      statDeps: 'зависимостей',
      statOffline: 'офлайн',
      about: [
        'Это каталог живых UI-эффектов: каждая карточка — рабочий код, а не картинка.',
        'Наводишь — смотришь, жмёшь «код» — забираешь к себе.',
        'Стек ванильный: HTML, CSS, JavaScript. Без сборщиков и зависимостей.',
        'Ховеры и текстовые эффекты живут на CSS keyframes и transform — дёшево для GPU, 60 FPS.',
        'Фоны и частицы — Canvas 2D: рисуются покадрово и реагируют на курсор.',
        '3D-сцены — Three.js поверх WebGL: кубы, звёздные полёты, пространства.',
        'Сложные анимации — anime.js: каскады, пружины, режиссура кадров.',
        'Скролл-эффекты — IntersectionObserver: блок появляется в кадре — оживает.',
        'У каждого эффекта есть ID вида #b47k2q и честная цена: css, js, gpu или heavy.',
        'Как пользоваться: пишешь агенту ID и место — он читает реестр и вставляет код сам.',
        'Несколько ID на элементе — несколько эффектов подряд.',
        'Каталог офлайн: библиотеки лежат локально, сервер поднимается командой node server.js.',
        'Эта страница — тоже демо: канвас на 500 частиц с дрейфом и интерактивом на курсор.',
        'Ничего не установлено, ничего не оплачено — открой и трогай.',
      ],
      homeCta: 'Открыть каталог',
      loadFail: 'Не удалось загрузить catalog.json: {err}. Выполни: node build.js',
      demoError: 'Ошибка демо: {err}',
      noJs: '// нет — чистый CSS',
      logoTitle: 'На главную',
    },
    en: {
      docTitle: 'Designer Catalog — effects catalog',
      searchPlaceholder: 'Search the catalog: ID, title, tag… + Enter',
      navAll: 'All effects',
      'cat.btn': 'Buttons & controls',
      'cat.hover': 'Hovers & micro-interactions',
      'cat.txt': 'Text & typography',
      'cat.card': 'Cards & grids',
      'cat.bg': 'Backgrounds',
      'cat.3d': '3D scenes',
      'cat.scroll': 'Scroll effects',
      'cat.transition': 'Transitions',
      'cat.loader': 'Loaders',
      'cat.form': 'Forms & inputs',
      'cat.nav': 'Navigation & menus',
      'cat.fx': 'Special effects',
      'cat.motion': 'Animation timelines',
      'cat.desktop': 'Desktop effects',
      effectsCount: ['{n} effect', '{n} effects'],
      allPageSub: '{count} across all categories — click an ID to copy it.',
      catPageSub: '{cat} · {n} demos. Click an ID to copy it for the agent.',
      copyIdHint: 'Copy ID',
      copied: '✓ copied',
      replayHint: 'Replay demo',
      relativesHint: 'Show {n} skipped family variants',
      relativesTitle: 'Skipped family relatives',
      relativesCount: ['{n} variant', '{n} variants'],
      relativesCode: 'code',
      relativesClose: 'Close',
      code: 'code',
      searchResults: 'Search results',
      searchHint: 'Type a query in the search box and press Enter.',
      searchFound: 'Found for “{q}” — {n}.',
      searchEmpty: 'Nothing found for “{q}”. Try another query.',
      pagerAria: 'Pages',
      langGroupAria: 'Interface language',
      homeSub: 'Live demos of UI effects with short IDs. Name the effect and the spot — the agent decodes the ID from the registry and applies the ready code.',
      statDemos: 'live demos',
      statCats: 'categories',
      statDeps: 'dependencies',
      statOffline: 'offline',
      about: [
        'This is a catalog of live UI effects: every card is working code, not a picture.',
        'Hover to watch, press “code” — and take it with you.',
        'Vanilla stack: HTML, CSS, JavaScript. No bundlers, no dependencies.',
        'Hover and text effects run on CSS keyframes and transform — cheap for the GPU, 60 FPS.',
        'Backgrounds and particles are Canvas 2D: drawn per frame, reacting to the cursor.',
        '3D scenes are Three.js on WebGL: cubes, star flights, spaces.',
        'Complex animation is anime.js: cascades, springs, frame direction.',
        'Scroll effects use IntersectionObserver: a block enters the frame — it comes alive.',
        'Every effect has an ID like #b47k2q and an honest price: css, js, gpu or heavy.',
        'How to use: tell the agent the ID and the spot — it reads the registry and inserts the code itself.',
        'Several IDs on one element — several effects in a row.',
        'The catalog works offline: libraries are local, the server starts with node server.js.',
        'This page is a demo too: a 500-particle canvas with drift and cursor interaction.',
        'Nothing installed, nothing paid — open it and touch it.',
      ],
      homeCta: 'Open the catalog',
      loadFail: 'Failed to load catalog.json: {err}. Run: node build.js',
      demoError: 'Demo error: {err}',
      noJs: '// none — pure CSS',
      logoTitle: 'To home',
    },
  };

  let current = DEFAULT_LANG;
  const listeners = [];

  function ruForm(n) {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return 0;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 1;
    return 2;
  }

  function t(key, vars) {
    let value = UI[current][key];
    if (value == null) return key;
    if (Array.isArray(value)) {
      const n = vars && Number(vars.n);
      const idx = Number.isFinite(n) && current === 'ru'
        ? ruForm(n)
        : (n === 1 ? 0 : 1);
      value = value[idx];
    }
    if (vars) {
      value = value.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    }
    return value;
  }

  function lang() {
    return current;
  }

  function getStorage() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch {
      return null;
    }
  }

  function applyDom() {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = current;
      document.title = t('docTitle');
    }
  }

  function setLang(code) {
    if (!LANGS.includes(code) || code === current) return;
    current = code;
    const store = getStorage();
    if (store) {
      try { store.setItem(STORAGE_KEY, code); } catch {}
    }
    applyDom();
    for (const fn of listeners) {
      try { fn(current); } catch {}
    }
  }

  function onLangChange(fn) {
    listeners.push(fn);
  }

  // String lists (e.g. the home "about" block) are NOT plural forms: return
  // the whole array instead of picking a form by n.
  function tList(key) {
    const value = UI[current][key];
    if (Array.isArray(value)) return value;
    return value == null ? [key] : [value];
  }

  function initLang() {
    const store = getStorage();
    if (store) {
      try {
        const saved = store.getItem(STORAGE_KEY);
        if (saved && LANGS.includes(saved)) current = saved;
      } catch {}
    }
    applyDom();
    return current;
  }

  // Demo content: markup holds {{key}} tokens; the strings live in per-language
  // dicts — entry.demo (ru default) + entry.i18n.<lang>.demo. The build
  // enforces key completeness, so adding a language never touches markup.
  function demoTokens(html) {
    const seen = [];
    for (const m of String(html || '').matchAll(/\{\{(\w+)\}\}/g)) {
      if (!seen.includes(m[1])) seen.push(m[1]);
    }
    return seen;
  }

  function demoStrings(entry, langCode) {
    const code = langCode || current;
    const base = (entry && entry.demo) || {};
    const tr = entry && entry.i18n && entry.i18n[code] && entry.i18n[code].demo;
    return Object.assign({}, base, tr || {});
  }

  function htmlWithDemo(entry, langCode) {
    const d = demoStrings(entry, langCode);
    return String((entry && entry.html) || '')
      .replace(/\{\{(\w+)\}\}/g, (m, k) => (k in d ? String(d[k]) : m));
  }

  // Resolves a localized entry field; falls back to the default (top-level)
  // field when the translation is missing, so nothing ever renders blank.
  function entryText(entry, field, langCode) {
    const code = langCode || current;
    const tr = entry && entry.i18n && entry.i18n[code];
    return (tr && tr[field]) || (entry && entry[field]);
  }

  const api = { LANGS, DEFAULT_LANG, STORAGE_KEY, UI, t, tList, lang, setLang, onLangChange, initLang, entryText, demoTokens, demoStrings, htmlWithDemo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CatalogI18n = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);