'use strict';

const CATEGORY_ORDER = ['btn', 'hover', 'txt', 'card', 'bg', '3d', 'scroll', 'transition', 'loader', 'form', 'nav', 'fx', 'motion', 'desktop'];

const CATEGORY_LABEL = {
  btn: 'Кнопки и контролы',
  hover: 'Ховеры и микровзаимодействия',
  txt: 'Тексты и типографика',
  card: 'Карточки и сетки',
  bg: 'Фоны',
  '3d': '3D-сцены',
  scroll: 'Скролл-эффекты',
  transition: 'Переходы',
  loader: 'Загрузчики',
  form: 'Формы и инпуты',
  nav: 'Навигация и меню',
  fx: 'Спецэффекты',
  motion: 'Таймлайны анимации',
  desktop: 'Десктопные эффекты',
};

const PAGES = [
  { id: 'all', label: 'Все эффекты' },
  ...CATEGORY_ORDER.map((c) => ({ id: c, label: CATEGORY_LABEL[c] })),
];

const sidebar = document.getElementById('sidebar');
const view = document.getElementById('view');
const search = document.getElementById('search');

let catalog = null;
let pageCleanup = null;

/* ---------- routing ---------- */

function route() {
  return CatalogLib.parseRoute(location.hash, PAGES.map((p) => p.id));
}

function navigate(id) {
  location.hash = '#' + id;
}

/* ---------- helpers ---------- */

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    return ok;
  }
}

function mount(card, entry) {
  const stage = card.querySelector('.stage');
  if (stage._style) stage._style.remove();
  if (typeof stage._cleanup === 'function') {
    try { stage._cleanup(); } catch {}
  }
  stage._cleanup = null;
  stage.innerHTML = '';

  const style = document.createElement('style');
  style.textContent = entry.css;
  document.head.appendChild(style);
  stage._style = style;

  stage.innerHTML = entry.html;
  if (entry.js) {
    try {
      const cleanup = new Function('root', entry.js)(stage);
      if (typeof cleanup === 'function') stage._cleanup = cleanup;
    } catch (err) {
      const note = document.createElement('div');
      note.className = 'sandbox-error';
      note.textContent = 'Ошибка демо: ' + err.message;
      stage.appendChild(note);
    }
  }
}

function buildCard(entry) {
  const card = document.createElement('article');
  card.className = 'card';

  card.innerHTML = `
    <div class="card-head">
      <h3></h3>
      <button class="id-chip" title="Скопировать ID"></button>
    </div>
    <div class="stage-wrap">
      <div class="stage"></div>
      <button class="replay" title="Перезапустить демо">&#8635;</button>
    </div>
    <p class="desc"></p>
    <div class="card-foot">
      <span class="badge w-${entry.weight}">${entry.weight}</span>
      <span class="tags"></span>
      <button class="code-toggle">код &#9656;</button>
    </div>
    <pre class="code" hidden></pre>`;

  card.querySelector('h3').textContent = entry.title;
  const chip = card.querySelector('.id-chip');
  chip.textContent = entry.id;
  chip.addEventListener('click', async () => {
    const ok = await copyText(entry.id);
    chip.textContent = ok ? '✓ скопировано' : entry.id;
    setTimeout(() => { chip.textContent = entry.id; }, 1200);
  });

  card.querySelector('.replay').addEventListener('click', () => mount(card, entry));

  const toggle = card.querySelector('.code-toggle');
  const pre = card.querySelector('.code');
  toggle.addEventListener('click', () => {
    pre.hidden = !pre.hidden;
    toggle.innerHTML = pre.hidden ? 'код &#9656;' : 'код &#9662;';
    if (!pre.hidden && !pre.textContent) {
      pre.textContent = `<!-- HTML -->\n${entry.html}\n\n/* CSS */\n${entry.css}\n\n// JS\n${entry.js || '// нет — чистый CSS'}`;
    }
  });

  return card;
}

/* ---------- sidebar ---------- */

function renderSidebar(active) {
  sidebar.innerHTML = '';
  for (const p of PAGES) {
    const btn = document.createElement('button');
    btn.className = 'cat-btn' + (p.id === active ? ' active' : '');
    const label = document.createElement('span');
    label.textContent = p.label;
    btn.appendChild(label);
    if (p.id === 'all') {
      const count = document.createElement('span');
      count.className = 'count';
      count.textContent = String(catalog.entries.length);
      btn.appendChild(count);
    } else if (p.id !== 'home') {
      const count = document.createElement('span');
      count.className = 'count';
      count.textContent = String(catalog.entries.filter((e) => e.category === p.id).length);
      btn.appendChild(count);
    }
    btn.addEventListener('click', () => navigate(p.id));
    sidebar.appendChild(btn);
  }
}

/* ---------- catalog pages ---------- */

// Renders one page of cards (30 per page) plus the pager when needed.
// Shared by category pages and the search results page.
function renderCardsPage(entries, page, hashForPage) {
  const pages = CatalogLib.pageCount(entries.length);
  const current = Math.min(Math.max(1, page), pages);
  const slice = CatalogLib.pageSlice(entries, current);

  const cards = document.createElement('div');
  cards.className = 'cards';
  const built = [];
  for (const e of slice) {
    const card = buildCard(e);
    built.push([card, e]);
    cards.appendChild(card);
  }
  view.appendChild(cards);
  // Mount demos only after the cards are in the DOM: canvas effects measure the
  // stage on init, and getBoundingClientRect() returns 0 for detached nodes
  // (which would size the canvas to 1x1 and stretch it into a solid block).
  for (const [card, e] of built) mount(card, e);

  if (pages > 1) {
    const pager = document.createElement('nav');
    pager.className = 'pager';
    pager.setAttribute('aria-label', 'Страницы');
    renderPager(pager, pages, current, hashForPage);
    view.appendChild(pager);
  }
  if (current > 1) cards.scrollIntoView({ block: 'start' });
}

function renderPager(container, pages, current, hashForPage) {
  const mkButton = (label, target, opts) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (opts && opts.disabled) b.disabled = true;
    else if (opts && opts.active) b.className = 'active';
    else b.addEventListener('click', () => { location.hash = hashForPage(target); });
    return b;
  };

  container.appendChild(mkButton('‹', current - 1, { disabled: current <= 1 }));

  const nums = [];
  if (pages <= 7) {
    for (let n = 1; n <= pages; n++) nums.push(n);
  } else {
    nums.push(1);
    const from = Math.max(2, current - 1);
    const to = Math.min(pages - 1, current + 1);
    if (from > 2) nums.push('gap');
    for (let n = from; n <= to; n++) nums.push(n);
    if (to < pages - 1) nums.push('gap');
    nums.push(pages);
  }
  for (const n of nums) {
    if (n === 'gap') {
      const s = document.createElement('span');
      s.className = 'pager-gap';
      s.textContent = '…';
      container.appendChild(s);
    } else {
      container.appendChild(mkButton(String(n), n, { active: n === current }));
    }
  }

  container.appendChild(mkButton('›', current + 1, { disabled: current >= pages }));
}

function renderCatalog(catId, page) {
  const entries = catId === 'all'
    ? catalog.entries
    : catalog.entries.filter((e) => e.category === catId);

  const head = document.createElement('div');
  head.className = 'page-head';
  const h1 = document.createElement('h1');
  h1.textContent = catId === 'all' ? 'Все эффекты' : CATEGORY_LABEL[catId];
  const sub = document.createElement('p');
  sub.textContent = catId === 'all'
    ? `${entries.length} эффектов во всех категориях — клик по ID копирует его.`
    : `Категория ${CATEGORY_LABEL[catId]} · ${entries.length} демо. Клик по ID копирует его для задачи агенту.`;
  head.append(h1, sub);
  view.appendChild(head);

  renderCardsPage(entries, page, (n) => '#' + catId + '/' + n);
}

function renderSearch(query, page) {
  const results = CatalogLib.searchAll(catalog.entries, query, CATEGORY_LABEL);
  const hasQuery = !!query.trim();

  const head = document.createElement('div');
  head.className = 'page-head';
  const h1 = document.createElement('h1');
  h1.textContent = 'Результаты поиска';
  const sub = document.createElement('p');
  sub.textContent = !hasQuery
    ? 'Введи запрос в строку поиска и нажми Enter.'
    : `Найдено по запросу «${query}» — ${results.length}.`;
  head.append(h1, sub);
  view.appendChild(head);

  if (!hasQuery) return;

  if (results.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-note';
    empty.textContent = `Ничего не найдено по запросу «${query}». Попробуй другой запрос.`;
    view.appendChild(empty);
    return;
  }

  renderCardsPage(results, page, (n) => '#search/' + encodeURIComponent(query) + '/' + n);
}

/* ---------- home poster ---------- */

function renderHome() {
  const home = document.createElement('div');
  home.className = 'home';

  const canvas = document.createElement('canvas');
  canvas.className = 'home-canvas';
  home.appendChild(canvas);

  const grain = document.createElement('div');
  grain.className = 'home-grain';
  home.appendChild(grain);

  const content = document.createElement('div');
  content.className = 'home-content';

  const title = document.createElement('h1');
  title.className = 'home-title';
  title.append('DESIGNER');
  const accent = document.createElement('span');
  accent.textContent = 'CATALOG';
  title.appendChild(accent);

  const sub = document.createElement('p');
  sub.className = 'home-sub';
  sub.textContent = 'Живые демо UI-эффектов с короткими ID. Ты даёшь эффект и место — агент сам расшифровывает ID по реестру и применяет готовый код.';

  const stats = document.createElement('div');
  stats.className = 'home-stats';
  const statData = [
    ['28', 'живых демо'],
    ['14', 'категорий'],
    ['0', 'зависимостей'],
    ['100%', 'офлайн'],
  ];
  for (const [num, label] of statData) {
    const s = document.createElement('span');
    s.className = 'stat';
    const b = document.createElement('b');
    b.textContent = num;
    s.append(b, ' ' + label);
    stats.appendChild(s);
  }

  const about = document.createElement('div');
  about.className = 'home-about';
  const aboutBorder = document.createElement('div');
  aboutBorder.className = 'home-about-border';
  about.appendChild(aboutBorder);
  const aboutInner = document.createElement('div');
  aboutInner.className = 'home-about-inner';
  const aboutLines = [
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
  ];
  for (const line of aboutLines) {
    const p = document.createElement('p');
    p.textContent = line;
    aboutInner.appendChild(p);
  }
  about.appendChild(aboutInner);

  const cta = document.createElement('button');
  cta.className = 'home-cta';
  cta.textContent = 'Открыть каталог';
  cta.addEventListener('click', () => navigate('all'));

  content.append(title, sub, stats, about, cta);
  home.appendChild(content);
  view.appendChild(home);

  pageCleanup = startCanvas(canvas);
}

/* ---------- poster background: full-screen drifting field, cursor rays + light attraction ---------- */

function startCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const N = 500;
  const nodes = Array.from({ length: N }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    // base drift as canvas fraction per frame (reduced by a third)
    bvx: (Math.random() - .5) * .0004,
    bvy: (Math.random() - .5) * .0004,
    vx: 0, vy: 0,
    r: 1.1 + Math.random() * 1.4,
  }));
  const mouse = { x: -1e4, y: -1e4, active: false };
  let W = 0, H = 0, raf = 0;

  function resize() {
    W = canvas.width = Math.max(1, window.innerWidth);
    H = canvas.height = Math.max(1, window.innerHeight);
  }

  function onMove(e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  }
  function onOut(e) {
    if (!e.relatedTarget) {
      mouse.active = false;
      mouse.x = -1e4;
      mouse.y = -1e4;
    }
  }

  function step() {
    for (const n of nodes) {
      // relax back to constant drift
      n.vx += (n.bvx * W - n.vx) * .03;
      n.vy += (n.bvy * H - n.vy) * .03;
      // light cursor interaction: soft lean from afar, halo around the point
      if (mouse.active) {
        const dx = mouse.x - n.x;
        const dy = mouse.y - n.y;
        const d = Math.hypot(dx, dy);
        if (d < 260 && d > 1) {
          if (d < 60) {
            // inner zone: repel — particles orbit the cursor, never pile onto it
            const f = (1 - d / 60) * .15;
            n.vx -= (dx / d) * .8 * f;
            n.vy -= (dy / d) * .8 * f;
          } else {
            // outer zone: very soft lean toward the cursor (reduced by 1/3)
            const f = (1 - d / 260) * .04;
            n.vx += ((dx / d) * .4 - n.vx) * f;
            n.vy += ((dy / d) * .4 - n.vy) * f;
          }
        }
      }
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
      if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // node-to-node links
    ctx.lineWidth = 1;
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < 110) {
          ctx.strokeStyle = '#ffd166';
          ctx.globalAlpha = (1 - d / 110) * .2;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    // cursor rays
    if (mouse.active) {
      for (const n of nodes) {
        const d = Math.hypot(n.x - mouse.x, n.y - mouse.y);
        if (d < 190) {
          ctx.strokeStyle = '#7dd3fc';
          ctx.globalAlpha = (1 - d / 190) * .4;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = .5;
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // nodes
    ctx.globalAlpha = .85;
    ctx.fillStyle = '#ffd166';
    for (const n of nodes) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame() {
    step();
    draw();
    raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onMove);
  document.addEventListener('mouseleave', onOut);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('mouseleave', onOut);
    canvas.remove();
  };
}

/* ---------- router ---------- */

function render() {
  const r = route();
  document.body.classList.toggle('home', r.name === 'home');
  if (pageCleanup) {
    try { pageCleanup(); } catch {}
    pageCleanup = null;
  }
  view.innerHTML = '';
  renderSidebar(r.name === 'catalog' ? r.cat : '');
  if (r.name === 'home') renderHome();
  else if (r.name === 'catalog') renderCatalog(r.cat, r.page);
  else {
    // Keep the search box in sync with the URL so deep links / reloads show
    // the active query and Enter re-searches the same string.
    search.value = r.query;
    renderSearch(r.query, r.page);
  }
}

search.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const q = search.value.trim();
  if (!q) return;
  location.hash = '#search/' + encodeURIComponent(q) + '/1';
});

window.addEventListener('hashchange', render);

(async function init() {
  try {
    const res = await fetch('/catalog.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    catalog = await res.json();
    render();
  } catch (err) {
    const note = document.createElement('div');
    note.style.cssText = 'padding:40px;text-align:center;color:#fb7185';
    note.textContent = 'Не удалось загрузить catalog.json: ' + err.message + '. Выполни: node build.js';
    view.appendChild(note);
  }
})();