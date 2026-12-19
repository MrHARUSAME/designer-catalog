# Effects expansion v1.3.0 — design (short)

Date: 2026-12-19. Status: approved by user in chat («давай, делай»).
Supersedes the v1.2.0 batch flow; same canonical entry loop (catalog-work skill).

## Intent

User review after v1.2.2 asked for a new batch of cards. One card is mandatory:
the home-page particle network (the tuned canvas from `assets/app.js`
`startCanvas`) as a new entry in `bg`, titled «Сеть частиц на canvas 2v»,
**next to** the existing simple `#g6q3zd` (old card stays untouched). The rest
of the list is the agent's call; 14 candidates (one per category) were
presented and approved in the same chat.

## Goals

- 56 entries, 4 per category (14 categories × 4).
- `#g`-new particle entry ports the home algorithm scaled to a card stage.
- Every entry bilingual from day one (RU `demo` + `i18n.en`), RU⇄EN.
- Build+test gate (44/44) after each batch; catalog.json committed per batch.

## Non-goals

- No changes to existing entries (incl. `#g6q3zd`, `#v3z7mk`).
- No new categories; no release without explicit user approval (frozen rule).
- No binary assets, no npm deps.

## Constraints (frozen)

- ID: `#` + category letter (`3 b c d f g h l m n s t v x`) + 5 code chars
  from `[2-9abcdefhjkmnpqrstuvwxyz]` (no `g i l o 0 1`).
- No hardcoded Cyrillic in `html`; translatable strings via `{{tokens}}` +
  `demo`/`i18n.en.demo` dicts; descriptions ≤ 2 sentences; tags untranslated.
- Perf doctrine: native-first (CSS > JS > GPU); heavy/gpu lazy-mounted.

## Approaches considered

1. **Scale the home canvas algorithm to the card** (chosen): home runs 500
   nodes full-screen with an O(N²) link loop; a 300px card gets ~120 nodes and
   proportionally smaller radii (links 70px, inner zone 40px, lean 140px,
   rays 110px). Keeps drift, two-zone cursor reaction (repel halo + soft
   lean), blue rays to cursor, wrap-around edges, rAF cleanup.
2. **Upgrade `#g6q3zd` in place** — rejected: user explicitly wants both
   variants side by side (simple + tuned «2v»).
3. **CSS-only particle fake** — rejected: the home effect is canvas/js; a CSS
   approximation would not be «именно эффект с начальной страницы».

## Entries (14)

| id | cat | title RU | weight | mechanism |
|----|-----|----------|--------|-----------|
| `#g7k2vd` | bg | Сеть частиц на canvas 2v | js | home algorithm scaled (drift, 2-zone cursor, rays) |
| `#3h7k2m` | 3d | Параллакс 3D-слоёв за курсором | css | perspective + rotateX/Y layers on pointermove |
| `#b2x8mq` | btn | Кнопка с пружинящим нажатием | css | `:active` squash + spring-back keyframes |
| `#c7t3vd` | card | Веер карточек | css | stacked cards fan out on hover (transform-origin) |
| `#d9m4kx` | desktop | Тост-уведомление | css | corner slide-in, auto-exit, progress line |
| `#f2q7nh` | form | Чекбокс с рисующейся галочкой | css | SVG stroke-dashoffset on `:checked` |
| `#h3v9kc` | hover | Оверлей-подпись на картинке | css | gradient overlay + caption rise on hover |
| `#l7x3mq` | loader | Кольцо прогресса | css | SVG stroke-dashoffset loop |
| `#m4q8tv` | motion | Одометр-счётчик | js | anime.js digit columns roll to value |
| `#n8k3xd` | nav | Вертикальное меню с подпапой | css | max-height/opacity expand on click-free hover |
| `#s2m7vh` | scroll | Сжимающаяся sticky-шапка | css | scroll-driven shrink (inner scroll demo) |
| `#x7h4kq` | transition | Переворот страницы | css | rotateY flip between two panes |
| `#t9v3mc` | txt | Scramble-дешифровка текста | js | per-char randomize→settle on hover |
| `#v2k9qm` | fx | CRT-сканлайны с мерцанием | css | repeating-linear-gradient scanlines + flicker |

Weight mix: 11 css / 2 js / 0 gpu / 0 heavy — native-first, light.

## Batches

- B1: `#g7k2vd`, `#3h7k2m`, `#b2x8mq` (the requested one first)
- B2: `#c7t3vd`, `#d9m4kx`, `#f2q7nh`, `#h3v9kc`
- B3: `#l7x3mq`, `#m4q8tv`, `#n8k3xd`, `#s2m7vh`
- B4: `#x7h4kq`, `#t9v3mc`, `#v2k9qm`

Gate per batch: `npm run build` (46/49/52/56 entries) + `npm test` 44/44.

## Ship

CHANGELOG `## v1.3.0` section; `npm run release minor --dry-run` eyeball;
real release ONLY after explicit user approval (frozen rule).