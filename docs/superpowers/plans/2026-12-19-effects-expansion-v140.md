# Plan: Effects expansion v1.4.0 (+14 cards, one per category)

Spec: `docs/superpowers/specs/2026-12-19-effects-expansion-v140-design.md` (approved).
Ledger: `.superpowers/sdd/2026-12-19-effects-expansion-v140/progress.md` (gitignored).
Loop per batch: write entries → `npm run build` (count gate) → `npm test` 44/44 →
commit `feat: batch N — …` → ledger line. Final: browser smoke all 14 + hygiene.
Release ONLY after explicit user approval (CHANGELOG `## v1.4.0` + dry-run first).

Base: 56 entries (v1.3.0). Target: 70.

## Task 1 — batch 1 (4 entries, build → 60)

- `entries/3d-book-cover.js` — #3k7d4m, 3d, css. Book: perspective scene,
  cover hinged left (`transform-origin: left center`), `:hover` →
  `rotateY(-160deg)`, inner page revealed. Tokens {cover},{page}.
- `entries/btn-rotating-border.js` — #bq4s8m, btn, css. Button with
  `::before` conic-gradient (accent→transparent→accent) spinning via
  `@keyframes` rotate; inner span masks the center leaving a 2px ring;
  `:hover` speeds the spin. Token {label}.
- `entries/card-slide-panel.js` — #cq7m4v, card, css. Card body + absolutely
  positioned details panel `translateY(100%)` → `:hover` → `translateY(0)`,
  easing cubic-bezier(.2,.7,.3,1). Tokens {title},{detail}.
- `entries/desktop-magnify-dock.js` — #dk8w3p, desktop, js. Dock of 6 css
  «app» tiles; `pointermove` on stage sets per-icon
  `scale = 1 + 0.9 * exp(-(dist/σ)^2)` (px distance, σ ≈ 48),
  `transform-origin: bottom`; `pointerleave` resets. Cleanup removes listener.
  No demo dict (no text).

## Task 2 — batch 2 (4 entries, build → 64)

- `entries/form-password-meter.js` — #fm3k7q, form, js. Input + bar under it;
  score = length/4 + digits + symbols → width 25/50/75/100% and color
  (rose/amber/lime/accent) via class swap. `input` listener, cleanup removes.
  Token {label}.
- `entries/bg-layered-waves.js` — #gw5k8n, bg, css. Stage overflow:hidden;
  three oversized `border-radius: 42%` layers at bottom, slow rotate
  keyframes (8s/12s/16s), translucent blues; crest highlight via box-shadow.
  No demo dict.
- `entries/fx-cursor-spotlight.js` — #vq7s2m, fx, js. Dark stage; hidden layer
  (colorful gradient + grid); `mask-image: radial-gradient(circle 90px at
  var(--sx) var(--sy), #000 40%, transparent 70%)`; pointermove sets vars on
  the element; pointerleave hides mask. Token {hint} shown until first move.
- `entries/hover-clip-wipe.js` — #hv4k8m, hover, css. Figure with two stacked
  layers: color «photo» (layered gradients) under a grayscale twin;
  `:hover` → top layer `clip-path: inset(100% 0 0 0) → inset(0 0 0 0)`… i.e.
  gray layer wipes away upward revealing color. Token {title}.

## Task 3 — batch 3 (3 entries, build → 67)

- `entries/loader-dots-wave.js` — #l6k3qw, loader, css. Three dots,
  `translateY` bounce keyframes, delays 0/.15/.3s, loop. No demo dict.
- `entries/motion-stat-bars.js` — #mk4w7q, motion, css. Three rows: label-less
  bars growing 0 → 72/45/90% on mount (`animation: grow 1.2s forwards` with
  delays, `width` keyframes + `--w` custom prop per row), accent/soft colors.
  Percent numbers hardcoded (language-neutral). No demo dict.
- `entries/nav-scrollspy.js` — #ns7k4v, nav, js. Left TOC (3 items) + inner
  scroll area with 3 tall sections; scroll listener picks the section whose
  top is nearest under the scrollport top, toggles `.active`. Cleanup removes.
  Tokens {s1},{s2},{s3}.

## Task 4 — batch 4 (3 entries, build → 70)

- `entries/scroll-sticky-stack.js` — #sk3m7v, scroll, css. Inner scroll area;
  three full-size panels `position: sticky`, `top: 0/14px/28px`, different
  backgrounds + border-radius; natural stacking on scroll. Tokens {p1},{p2},{p3}.
- `entries/transition-slices.js` — #ts6k4q, transition, css. Checkbox hack:
  stage with panel A under 6 vertical strips showing panel B slice per strip
  (background-position trick: each strip shows its own 1/6 of B via
  `background: url()`-less gradient? — implement strips as `overflow:hidden`
  wrappers each holding a full copy of B shifted by `--i * -100%/6`);
  `:checked` → strips `translateY(±110%)` staggered via nth-child delays.
  Tokens {front},{back}.
- `entries/txt-mask-reveal.js` — #tm8k3v, txt, css. Headline with
  `clip-path: inset(0 0 100% 0)` animating to `inset(0 0 0 0)` on mount
  (`animation: reveal 1s ease forwards`), plus a soft translateY. Token {word}.

## Task 5 — smoke + report

- Browser smoke on :4173 (server already running, refresh after builds):
  each of the 14 mounts, its interaction fires (hover/click/scroll/move),
  RU→EN switch re-renders demo strings, remount cleanup leaves no listeners
  (check console errors = 0).
- Hygiene scan 0 hits. Report to user in Russian (what/where/released).
- No release without explicit approval.