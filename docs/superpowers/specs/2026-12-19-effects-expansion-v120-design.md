# Design: Effects expansion +14 (v1.2.0)

Date: 2026-12-19
Status: approved in chat (candidate list proposed, user: «делай»)

## Why

The catalog ships 28 effects, exactly 2 per category. The backlog (AGENTS.md)
carries a standing expansion item: «+14 effects is a separate pass after
v1.1.0: propose the per-category candidate list to the user for approval,
then add entries via the canonical flow». The list below was proposed and
approved; this doc records the pass.

## Goals

- 42 effects, 3 per category, zero new categories.
- Every entry follows the canonical flow: `entries/<category>-<name>.js`,
  tokenized `html`, RU `demo` dict + `i18n.en.demo` with identical key sets,
  RU+EN title/description (≤ 2 sentences), English technical tags.
- Ship as `minor` → v1.2.0 with a CHANGELOG.md summary section (frozen rule).

## Non-goals

- No new categories, no new vendor libs (anime.js/three.js already global).
- No heavy/gpu additions beyond the single approved gpu entry (blur
  transition); weight mix stays native-first: 9 css / 4 js / 1 gpu.
- No changes to build/app/server code — content-only pass.

## Constraints (frozen, from AGENTS.md)

- ID: `#` + category letter + 5 chars of `[2-9abcdefhjkmnpqrstuvwxyz]`.
- No hardcoded Cyrillic in `html`; translatable strings only via `{{token}}`
  + dicts; build enforces token resolution and RU/EN key-set parity.
- CSS selectors prefixed with the ID code (letter prefix `th` for the 3d
  entry, since its code starts with a digit and CSS identifiers may not).
- Perf doctrine native-first; `#v3z7mk` untouched; public-repo hygiene.

## The approved list

| Category | Effect | Weight | ID | File |
|----------|--------|--------|----|------|
| 3d | 3D-карусель панелей (CSS 3D) | css | #3uvm22 | 3d-carousel.js |
| bg | Анимированный градиент (aurora) | css | #g4r7ah | bg-aurora.js |
| btn | Кнопка со скользящей стрелкой | css | #br69rh | btn-arrow-slide.js |
| card | 3D-переворот карточки | css | #c5x34r | card-flip.js |
| desktop | Snap Layouts: превью раскладки | js | #d8xam9 | desktop-snap-layout.js |
| form | Анимированный toggle-switch | css | #fy7rzj | form-toggle-switch.js |
| fx | Переливающийся градиентный текст | css | #v982bf | fx-gradient-text.js |
| hover | Зум изображения при наведении | css | #h4sb7a | hover-image-zoom.js |
| loader | Skeleton shimmer | css | #l6cwz8 | loader-skeleton.js |
| motion | Счётчик чисел count-up (anime.js) | js | #m9qetu | motion-count-up.js |
| nav | Скользящая pill-подложка | js | #nq43h7 | nav-pill-slide.js |
| scroll | Прогресс-бар чтения | js | #suv8rm | scroll-progress.js |
| transition | Blur-переход между панелями | gpu | #xyqk58 | transition-blur.js |
| txt | Выделение маркером | css | #trrv5u | txt-marker-highlight.js |

IDs verified unique against the 28 existing entries and valid per the ID
regex. Selection principles: one per category, no overlap with existing
effects, native-first, patterns designers paste into real UI.

## How it gets built

- Batches: (A) 8 pure-CSS entries, (B) 3d carousel + blur transition,
  (C) 4 JS entries. Each batch: `npm run build` (validation is the gate) +
  `npm test` green + one commit.
- Release: CHANGELOG.md `## v1.2.0` section first (frozen rule), then
  `npm run release minor`, then post-release verification (tests, hygiene
  scan, remote refs, live notes) and a browser smoke of the new demos.

## Left to the builder

Exact CSS/JS implementation, demo copy (token strings RU/EN), tags wording —
within the mechanics pinned per entry in the plan
(`docs/superpowers/plans/2026-12-19-effects-expansion-v120.md`).