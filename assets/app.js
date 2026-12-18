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
  { id: 'home', label: 'Плакат' },
  { id: 'all', label: 'Все эффекты' },
  ...CATEGORY_ORDER.map((c) => ({ id: c, label: CATEGORY_LABEL[c] })),
];

const sidebar = document.getElementById('sidebar');
const view = document.getElementById('view');
const search = document.getElementById('search');

let catalog = null;
let pageCleanup = null;
let searchQuery = '';

/* ---------- routing ---------- */

function parseHash() {
  const h = (location.hash || '#home').slice(1);
  return PAGES.some((p) => p.id === h) ? h : 'home';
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
  card.dataset.search = [entry.id, entry.title, entry.description, (entry.tags || []).join(' '), CATEGORY_LABEL[entry.category]]
    .join(' ').toLowerCase();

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

  mount(card, entry);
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

function applyFilter() {
  const q = searchQuery.trim().toLowerCase();
  let any = false;
  for (const card of view.querySelectorAll('.card')) {
    const show = !q || card.dataset.search.includes(q);
    card.style.display = show ? '' : 'none';
    if (show) any = true;
  }
  const empty = view.querySelector('.empty-note');
  if (empty) empty.hidden = any || q === '';
}

function renderCatalog(catId) {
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

  const cards = document.createElement('div');
  cards.className = 'cards';
  for (const e of entries) cards.appendChild(buildCard(e));
  view.appendChild(cards);

  const empty = document.createElement('div');
  empty.className = 'empty-note';
  empty.hidden = true;
  empty.textContent = 'Ничего не найдено. Попробуй другой запрос.';
  view.appendChild(empty);

  applyFilter();
}

/* ---------- home poster ---------- */

function renderHome() {
  const home = document.createElement('div');
  home.className = 'home';

  const canvas = document.createElement('canvas');
  canvas.className = 'home-canvas';
  home.appendChild(canvas);

  const content = document.createElement('div');
  content.className = 'home-content';

  const kicker = document.createElement('p');
  kicker.className = 'home-kicker';
  kicker.textContent = 'интерактивный каталог';

  const title = document.createElement('h1');
  title.className = 'home-title';
  title.textContent = 'DESIGNER CATALOG';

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

  const cats = document.createElement('div');
  cats.className = 'home-cats';
  for (const c of CATEGORY_ORDER) {
    const chip = document.createElement('button');
    chip.className = 'home-cat';
    chip.textContent = CATEGORY_LABEL[c];
    chip.addEventListener('click', () => navigate(c));
    cats.appendChild(chip);
  }

  const cta = document.createElement('button');
  cta.className = 'home-cta';
  cta.textContent = 'Открыть каталог';
  cta.addEventListener('click', () => navigate('all'));

  content.append(kicker, title, sub, stats, cats, cta);
  home.appendChild(content);
  view.appendChild(home);

  pageCleanup = startCanvas(canvas);
}

/* ---------- poster background: ambient particle field, soft cursor attraction ---------- */

function startCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 80;
  const nodes = Array.from({ length: N }, () => ({
    hx: Math.random(),                       // anchor position (canvas fraction)
    hy: Math.random(),
    wa: 5 + Math.random() * 12,              // idle wobble amplitude (px)
    ws: .00022 + Math.random() * .00035,     // idle wobble speed
    wp: Math.random() * Math.PI * 2,         // idle wobble phase
    offx: 0, offy: 0,                        // cursor displacement (px)
    ovx: 0, ovy: 0,
    r: 1.1 + Math.random() * 1.4,
  }));
  const mouse = { x: -1e4, y: -1e4, active: false };
  const pulses = [];
  let W = 0, H = 0, raf = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = canvas.width = Math.max(1, rect.width);
    H = canvas.height = Math.max(1, rect.height);
  }

  function onMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;
    if (reduce) draw(0);
  }
  function onLeave() {
    mouse.active = false;
    mouse.x = -1e4;
    mouse.y = -1e4;
  }
  function onDown(e) {
    const rect = canvas.getBoundingClientRect();
    pulses.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 4, a: .4 });
    if (reduce) draw(0);
  }

  function pos(n, t) {
    return {
      x: n.hx * W + Math.cos(t * n.ws + n.wp) * n.wa + n.offx,
      y: n.hy * H + Math.sin(t * n.ws * 1.31 + n.wp * 2) * n.wa + n.offy,
    };
  }

  function step() {
    for (const n of nodes) {
      const bx = n.hx * W + n.offx;
      const by = n.hy * H + n.offy;
      let ax = 0, ay = 0;
      // gentle attraction to cursor, falls off with distance
      if (mouse.active) {
        const dx = mouse.x - bx;
        const dy = mouse.y - by;
        const d = Math.hypot(dx, dy);
        if (d < 240 && d > 1) {
          const f = 1 - d / 240;
          ax += (dx / d) * f * .35;
          ay += (dy / d) * f * .35;
        }
      }
      // spring back toward the anchor — particles always return home
      ax -= n.offx * .015;
      ay -= n.offy * .015;
      n.ovx = (n.ovx + ax) * .9;
      n.ovy = (n.ovy + ay) * .9;
      n.offx += n.ovx;
      n.offy += n.ovy;
      const l = Math.hypot(n.offx, n.offy);
      if (l > 70) { n.offx = (n.offx / l) * 70; n.offy = (n.offy / l) * 70; }
    }
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.r += 6;
      p.a *= .94;
      if (p.a < .02) pulses.splice(i, 1);
    }
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    const pts = nodes.map((n) => pos(n, t));

    // node-to-node links
    ctx.lineWidth = 1;
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d < 110) {
          ctx.strokeStyle = '#ffd166';
          ctx.globalAlpha = (1 - d / 110) * .2;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }

    // soft field around the cursor
    if (mouse.active) {
      for (let i = 0; i < N; i++) {
        const d = Math.hypot(pts[i].x - mouse.x, pts[i].y - mouse.y);
        if (d < 190) {
          ctx.strokeStyle = '#7dd3fc';
          ctx.globalAlpha = (1 - d / 190) * .4;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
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
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // click pulses
    for (const p of pulses) {
      ctx.globalAlpha = p.a;
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    step();
    draw(now);
    raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);

  if (reduce) {
    draw(0);
  } else {
    raf = requestAnimationFrame(frame);
  }

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.remove();
  };
}

/* ---------- router ---------- */

function render() {
  const page = parseHash();
  document.body.classList.toggle('home', page === 'home');
  if (pageCleanup) {
    try { pageCleanup(); } catch {}
    pageCleanup = null;
  }
  view.innerHTML = '';
  renderSidebar(page);
  if (page === 'home') renderHome();
  else renderCatalog(page);
}

search.addEventListener('input', () => {
  searchQuery = search.value;
  if (parseHash() === 'home') {
    navigate('all'); // home has no cards to filter — jump to catalog
    return;
  }
  applyFilter();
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