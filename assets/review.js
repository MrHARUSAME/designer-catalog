'use strict';
// Пропущенные «родственники» — локальный инструмент личной проверки (2026-12-30).
// Загружает /.superpowers/review/relatives.json (gitignored) и рисует кнопку в шапке
// карточки + попап со зацикленными демо, описаниями и кодом вариантов семейства.
// Без relatives.json (проде файла нет) кнопок нет — публичное поведение не меняется.
// Данные: .superpowers/sdd/plan/gen-review-data.js (карты семейств синхронизированы
// с gen-skipped-registry.js; источник истины — ledgers).
(function (root) {
  const DATA_URL = '/.superpowers/review/relatives.json';
  const DEMO_CLASSES = ['word', 'circle', 'surface', 'image', 'card'];
  // Скорость демо-анимаций по карточкам (2026-12-30, решение пользователя по
  // скриншотам): большинство просмотренных демо слишком быстрые — длительность
  // ×1.5 («на треть»); три карточки с быстрым прилётом — ×2 («на половину»).
  // Остальные карточки — как есть (×1).
  const SPEED = {
    '#h8m2vw': 1.5, '#h9k4ms': 1.5, '#b8k5rm': 1.5, '#b7k4ms': 1.5, '#bp8m4x': 1.5,
    '#t4k8vm': 1.5, '#c7m2kw': 1.5, '#s8k4ms': 1.5, '#s6k4vn': 1.5, '#x4k8ms': 1.5,
    '#x7m4ks': 1.5, '#l4k8vn': 1.5, '#l7v4mk': 1.5, '#n5k9vm': 1.5, '#m7k4vn': 1.5,
    '#n8k4ms': 2, '#n9k4ms': 2, '#m6k2vw': 2
  };

  // Замедление shorthand-строки animation: масштабирует все временные значения
  // (длительность и задержку); числа внутри cubic-bezier/iteration-count без
  // единиц не трогаются.
  function slowAnim(anim, f) {
    if (!f || f === 1) return anim;
    return String(anim).replace(/(\d*\.?\d+)(ms|s)\b/g, (m, num, unit) => {
      const sec = (unit === 'ms' ? parseFloat(num) / 1000 : parseFloat(num)) * f;
      return (Math.round(sec * 1000) / 1000) + 's';
    });
  }
  let data = null;      // relatives.json или null
  let overlay = null;   // открытая модалка
  let styleEl = null;   // <style> с keyframes открытого попапа

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function I() {
    return root.CatalogI18n || null;
  }

  async function load() {
    try {
      const res = await fetch(DATA_URL, { cache: 'no-store' });
      if (!res.ok) return false;
      const json = await res.json();
      if (!json || typeof json !== 'object' || !json.cards) return false;
      data = json;
      return true;
    } catch {
      return false;
    }
  }

  function has(id) {
    return !!(data && data.cards && data.cards[id] && data.cards[id].variants.length);
  }

  const SOURCE_LABEL = { 'animista': 'animista.net', 'animate.css': 'animate.style', 'magic.css': 'magic.css' };

  // CSS карточки: классы селекторов с объявлением animation (в порядке CSS).
  // У всех 45 карточек не более одного animating-класса — первое совпадение надёжно.
  function animatedClasses(css) {
    const out = [];
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(String(css || '')))) {
      const sel = m[1].trim();
      if (sel.startsWith('@')) continue; // @keyframes и прочие at-блоки
      if (!/(^|[\s;])animation(-name)?\s*:/.test(m[2])) continue;
      const parts = sel.split(/[\s>+~]+/);
      const cls = parts[parts.length - 1].replace(/::?[a-z-]+(\([^)]*\))?/g, '');
      const mm = cls.match(/\.([\w-]+)/);
      if (mm && !out.includes(mm[1])) out.push(mm[1]);
    }
    return out;
  }

  // Цель для анимации родственника внутри сцены карточки:
  // 1) класс анимируемого селектора из CSS карточки (если он в разметке);
  // 2) интерактивный элемент — карточки с hover/JS-эффектами (b7k4ms, b8k5rm);
  // 3) корень сцены.
  function findTargetSel(entry, html) {
    for (const c of animatedClasses(entry && entry.css)) {
      if (new RegExp('class="[^"]*\\b' + c + '\\b').test(html)) return '.' + c;
    }
    if (/<\s*(button|a|input)\b/i.test(html)) return 'button, a, input';
    return null;
  }

  function injectStyles(variants, entry) {
    removeStyles();
    styleEl = document.createElement('style');
    // CSS карточки (объект выглядит как на карточке) + keyframes родственников.
    styleEl.textContent = (entry && entry.css ? entry.css + '\n' : '') +
      variants.map((v) => v.code).join('\n');
    document.head.appendChild(styleEl);
  }

  function removeStyles() {
    if (styleEl) { styleEl.remove(); styleEl = null; }
  }

  // Строка попапа: имя + описание + демо + код.
  // Демо — собственный объект карточки (sceneHtml); анимация родственника
  // навешивается на его анимируемый элемент после вставки в документ.
  // Фолбэк (нет entry/html) — прежняя generic-демо-классы.
  function rowHtml(v, sceneHtml, factor) {
    let stageInner;
    if (sceneHtml) {
      stageInner = `<div class="rv-scene">${sceneHtml}</div>`;
    } else {
      const cls = 'rv-demo-' + (DEMO_CLASSES.includes(v.demo) ? v.demo : 'box');
      const inner = v.demo === 'word' ? 'Демо' : '';
      stageInner = `<div class="${cls}" style="animation: ${esc(slowAnim(v.anim, factor))}">${inner}</div>`;
    }
    return `
      <div class="rv-row">
        <div class="rv-info">
          <div class="rv-name">${esc(v.name)}${v.link ? ` <a href="${esc(v.link)}" target="_blank" rel="noopener">↗</a>` : ''}</div>
          <div class="rv-desc">${esc(v.desc)}</div>
          <details class="rv-code">
            <summary>${esc(I() ? I().t('relativesCode') : 'код')}</summary>
            <pre><code>${esc(v.code)}</code></pre>
          </details>
        </div>
        <div class="rv-stage">${stageInner}</div>
      </div>`;
  }

  function close() {
    if (!overlay) return;
    overlay.remove();
    overlay = null;
    removeStyles();
    document.removeEventListener('keydown', onKey);
  }

  function onKey(e) {
    if (e.key === 'Escape') close();
  }

  function open(id, entry) {
    if (!has(id)) return;
    close();
    const i18n = I();
    const info = data.cards[id];
    const title = entry && i18n ? i18n.entryText(entry, 'title') : id;
    const count = info.variants.length;
    const factor = SPEED[id] || 1; // замедление демо этой карточки
    injectStyles(info.variants, entry);

    // Собственная разметка карточки с подставленными демо-строками.
    const sceneHtml = entry && entry.html && i18n ? i18n.htmlWithDemo(entry) : '';
    const targetSel = sceneHtml ? findTargetSel(entry, sceneHtml) : null;

    overlay = document.createElement('div');
    overlay.className = 'rv-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
      <div class="rv-panel">
        <div class="rv-head">
          <div>
            <h3>${esc(title)}</h3>
            <div class="rv-sub">
              ${esc(i18n ? i18n.t('relativesTitle') : 'Пропущенные родственники семейства')}
              · ${esc(info.family)} · ${esc(SOURCE_LABEL[info.source] || info.source)} · ${esc(info.base)}
              ${i18n ? '· ' + esc(i18n.t('relativesCount', { n: count })) : ''}
            </div>
          </div>
          <button class="rv-close" aria-label="${esc(i18n ? i18n.t('relativesClose') : 'Закрыть')}">✕</button>
        </div>
        <div class="rv-body">${info.variants.map((v) => rowHtml(v, sceneHtml, factor)).join('')}</div>
      </div>`;
    document.body.appendChild(overlay);

    // Подгонка сцены под окно попапа + анимация родственника на объект карточки.
    // Демонстрируемый элемент (цель + её предки-компоненты, но НЕ полноэкранная
    // подложка) центрируется по обеим осям ВСЕГДА и укладывается в полосу 50–80%
    // окна: мелочь дотягивается до 50%, крупное ужимается до 80%, среднее (уже в
    // полосе) — натуральный размер. transform-origin — центр элемента: после
    // scale он остаётся в центре. Замер с остановленными анимациями
    // (rv-measuring): transform базовой анимации исказил бы габариты.
    const targetsOf = (stage) => {
      const scene = stage.querySelector('.rv-scene');
      if (!scene) return null;
      const t = targetSel ? [...stage.querySelectorAll(targetSel)] : [];
      return { scene, targets: t.length ? t : (scene.firstElementChild ? [scene.firstElementChild] : []) };
    };
    overlay.classList.add('rv-measuring');
    const stages = [...overlay.querySelectorAll('.rv-stage')];
    const fits = stages.map(targetsOf);
    const fit = fits.map((f, i) => {
      if (!f || !f.targets.length) return null;
      const { scene, targets } = f;
      const sr = scene.getBoundingClientRect();
      const st = stages[i];
      const winW = st.clientWidth, winH = st.clientHeight; // окно демо = 100%
      // Демонстрируемый элемент = цели + их предки-«компоненты» (кнопка, внутри
      // которой ♥), но НЕ полноэкранная подложка: идём вверх, пока предок не
      // займёт всю сцену (≥90%×90%) — это фон, в элемент он не входит.
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      const add = (r) => {
        x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top);
        x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom);
      };
      for (const t of targets) add(t.getBoundingClientRect());
      let node = targets[0].parentElement;
      while (node && node !== scene) {
        const r = node.getBoundingClientRect();
        if (r.width >= sr.width * 0.9 && r.height >= sr.height * 0.9) break; // полноэкранный фон — стоп
        add(r);
        node = node.parentElement;
      }
      const uw = Math.max(1, x1 - x0), uh = Math.max(1, y1 - y0);
      // Исключение: элемент сам заполняет окно (≥90%×90%) — полноэкранная фоновая
      // подложка (bg-pan и т.п.), её не трогаем.
      if (uw >= winW * 0.9 && uh >= winH * 0.9) return { scene, exempt: true, targets };
      // Полоса 50–80% от окна: элемент меньше половины — увеличиваем до 50%,
      // больше 80% — уменьшаем до 80%. fill — покрытие самой длинной оси элемента.
      const fill = Math.max(uw / winW, uh / winH);
      const k = fill < 0.5 ? 0.5 / fill : fill > 0.8 ? 0.8 / fill : 1;
      return { scene, k, ox: (x0 + x1) / 2 - sr.left, oy: (y0 + y1) / 2 - sr.top, w: sr.width, h: sr.height, targets };
    });
    overlay.classList.remove('rv-measuring');
    info.variants.forEach((v, i) => {
      const f = fits[i];
      if (!f) return; // фолбэк-строка: анимация уже инлайн
      const sc = fit[i];
      // Центрируем элемент по горизонтали и вертикали ВСЕГДА (не только при scale):
      // масштаб вокруг центра элемента + translate центра элемента в центр окна.
      if (sc && !sc.exempt) {
        const dx = sc.w / 2 - sc.ox, dy = sc.h / 2 - sc.oy;
        f.scene.style.transformOrigin = sc.ox.toFixed(1) + 'px ' + sc.oy.toFixed(1) + 'px';
        f.scene.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + sc.k.toFixed(3) + ')';
      }
      for (const t of f.targets) {
        t.classList.add('rv-target');
        t.style.animation = slowAnim(v.anim, factor);
      }
    });

    overlay.querySelector('.rv-close').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey);
    overlay.querySelector('.rv-close').focus();
  }

  // Кнопка в шапке карточки; no-op для карточек без родственников.
  function attach(cardEl, entry) {
    const id = entry && entry.id;
    if (!id || !has(id)) return;
    const head = cardEl.querySelector('.card-head');
    if (!head) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'relatives-btn';
    const info = data.cards[id];
    btn.textContent = '+' + info.variants.length;
    const i18n = I();
    btn.title = i18n
      ? i18n.t('relativesHint', { n: info.variants.length })
      : info.variants.length + ' пропущенных вариантов семейства';
    btn.addEventListener('click', () => open(id, entry));
    const chip = head.querySelector('.id-chip');
    if (chip) head.insertBefore(btn, chip);
    else head.appendChild(btn);
  }

  root.CatalogReview = { load, has, attach };
})(typeof window !== 'undefined' ? window : globalThis);
