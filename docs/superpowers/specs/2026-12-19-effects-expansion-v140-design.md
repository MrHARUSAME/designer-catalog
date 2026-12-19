# Effects expansion v1.4.0 — +14 cards (one per category) — Design (2026-12-19)

## Intent

User request (2026-12-19, after v1.3.0): «подбери еще по 1 карточке в каждую
катерию». The selection below was proposed by the agent and approved by the
user («понятно. делай!»). Goal: 56 → 70 entries, 5 per category, every new
card bilingual from day one, no overlap with existing mechanics, perf doctrine
kept (native-first, nothing heavy on initial load).

## Goals / non-goals

- Goals: 14 new entries (one per category), build+test gate per batch,
  browser smoke at the end; IDs per the frozen scheme; RU⇄EN demo dicts.
- Non-goals: no changes to existing entries (`#v3z7mk`, `#g6q3zd` frozen);
  no gpu/heavy weights this round; no release without explicit approval
  (the local footer commit `270fe6a` stays unpushed until then).

## Constraints (frozen, from AGENTS.md)

- ID: `#` + category letter `[3bcdfghlmnstvx]` + 5 code chars from
  `[2-9abcdefhjkmnpqrstuvwxyzw]` (excludes `0 1 o l i`), unique.
- CSS selectors start with the 5-char ID code; demo strings only in `demo`
  dict + `i18n.en.demo`; no hardcoded Cyrillic in `html`; descriptions ≤2
  sentences; tags not translated.
- js entries: throw with `d.errLib` when a lib is missing; return a cleanup.
- Perf: css > js > gpu; no heavy/gpu weights in this batch.

## Approaches

- Selected list (approved): one new mechanic per category, mix 10 css / 4 js /
  0 gpu / 0 heavy. Rejected alternatives: coverflow in 3d (too close to the
  existing CSS carousel), marquee in motion (belongs to scroll/txt visually),
  any three.js card (gpu weight needs lazy-mount, doctrine prefers native).
- Batching: 4 / 4 / 3 / 3 with a build+test gate and a commit per batch,
  then one browser smoke pass over all 14 (same loop as v1.3.0).

## The 14 entries

| ID | File | Cat | Weight | Title RU / EN | Mechanic | Demo dict RU / EN |
|----|------|-----|--------|---------------|----------|-------------------|
| #3k7d4m | 3d-book-cover.js | 3d | css | 3D-книга / 3D book | hover: cover rotateY(-160deg) on spine hinge, perspective | {cover: Обложка / Cover, page: Страница / Page} |
| #bq4s8m | btn-rotating-border.js | btn | css | Кнопка с вращающейся обводкой / Button with rotating border | rotating conic-gradient pseudo under an inner mask | {label: Кликните / Click me} |
| #cq7m4v | card-slide-panel.js | card | css | Карточка с выезжающей панелью / Card with slide-up panel | hover: details panel translateY(100%)→0 | {title: Отчёт / Report, detail: Готов к скачиванию / Ready to download} |
| #dk8w3p | desktop-magnify-dock.js | desktop | js | Док с лупой / Magnifying dock | pointermove → per-icon scale by distance, origin bottom | none |
| #fm3k7q | form-password-meter.js | form | js | Метр силы пароля / Password strength meter | input → bar width+color by length/digits/symbols | {label: Пароль / Password} |
| #gw5k8n | bg-layered-waves.js | bg | css | Слоистые волны / Layered waves | 3 rotating border-radius layers in overflow:hidden | none |
| #vq7s2m | fx-cursor-spotlight.js | fx | js | Прожектор за курсором / Cursor spotlight | pointermove → CSS vars, radial-gradient mask reveals layer | {hint: Проведите курсором / Move your cursor} |
| #hv4k8m | hover-clip-wipe.js | hover | css | Клип-вор: ч/б → цвет / Clip wipe: B&W to color | hover: clip-path inset curtain strips gray layer | {title: Горы / Mountains} |
| #l6k3qw | loader-dots-wave.js | loader | css | Волна из точек / Bouncing dots wave | 3 dots, staggered bounce via animation-delay | none |
| #mk4w7q | motion-stat-bars.js | motion | css | Бар-чарт статистики / Stat bar chart | bars grow to % on mount, CSS animation + delays | none |
| #ns7k4v | nav-scrollspy.js | nav | js | Scrollspy-оглавление / Scrollspy TOC | scroll listener → active TOC item by section visibility | {s1: Введение / Intro, s2: Установка / Setup, s3: Использование / Usage} |
| #sk3m7v | scroll-sticky-stack.js | scroll | css | Стопка секций на sticky / Sticky card stack | sticky panels with different top stack on inner scroll | {p1: Первая / First, p2: Вторая / Second, p3: Третья / Third} |
| #xc8m4q | transition-slices.js | transition | css | Разрез-полосы / Slice transition | checkbox: 6 strips slide out staggered | {front: Панель А / Panel A, back: Панель Б / Panel B} |
| #tm8k3v | txt-mask-reveal.js | txt | css | Mask-reveal заголовка / Mask-reveal headline | mount: vertical clip-path curtain rises | {word: ЗАГОЛОВОК / HEADLINE} |

Class prefixes: the 5-char ID code (`.k7d4m-…` etc.; all codes start with a
letter, so no `t`-prefix workaround needed even in 3d).

## Verification

- Per batch: `npm run build` (60 / 64 / 67 / 70 entries) + `npm test` 44/44.
- Final: browser smoke on :4173 over all 14 (mount, hover/click/scroll
  behavior, language switch re-renders demo strings, cleanup on remount),
  hygiene scan 0 hits.
- Release (only with explicit approval): CHANGELOG `## v1.4.0`, dry-run,
  then real `npm run release minor`.