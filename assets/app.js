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

const sidebar = document.getElementById('sidebar');
const grid = document.getElementById('grid');
const search = document.getElementById('search');
const emptyState = document.getElementById('empty');

let catalog = null;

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
  stage.querySelector('.sandbox-error')?.remove();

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

function render() {
  for (const cat of CATEGORY_ORDER) {
    const items = catalog.entries.filter((e) => e.category === cat);
    if (items.length === 0) continue;

    const btn = document.createElement('button');
    btn.className = 'cat-btn';
    const label = document.createElement('span');
    label.textContent = CATEGORY_LABEL[cat];
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = String(items.length);
    btn.append(label, count);
    btn.addEventListener('click', () => {
      document.getElementById('sec-' + cat)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    sidebar.appendChild(btn);

    const sec = document.createElement('section');
    sec.className = 'cat-section';
    sec.id = 'sec-' + cat;
    const h2 = document.createElement('h2');
    h2.textContent = CATEGORY_LABEL[cat];
    sec.appendChild(h2);
    const cards = document.createElement('div');
    cards.className = 'cards';
    for (const e of items) cards.appendChild(buildCard(e));
    sec.appendChild(cards);
    grid.appendChild(sec);
  }
}

search.addEventListener('input', () => {
  const q = search.value.trim().toLowerCase();
  let anyVisible = false;
  for (const sec of grid.querySelectorAll('.cat-section')) {
    let secVisible = false;
    for (const card of sec.querySelectorAll('.card')) {
      const show = !q || card.dataset.search.includes(q);
      card.style.display = show ? '' : 'none';
      if (show) secVisible = true;
    }
    sec.style.display = secVisible ? '' : 'none';
    if (secVisible) anyVisible = true;
  }
  emptyState.hidden = anyVisible;
});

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
    grid.appendChild(note);
  }
})();