# Effects expansion v1.3.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ship 14 new bilingual entries (56 total, 4 per category), starting with the home-page particle network ported as «Сеть частиц на canvas 2v» (`#g7k2vd`, bg).

**Architecture:** one `entries/<category>-<name>.js` file per effect via the canonical `registerEntry` flow; `npm run build` validates and regenerates `catalog.json`; four batches with a build+test gate each; ship task adds the CHANGELOG section and the approval-gated release.

**Tech Stack:** zero-dependency vanilla; vendor `anime.js` only for the odometer; canvas 2D for the particle port; CSS otherwise.

**Spec:** `docs/superpowers/specs/2026-12-19-effects-expansion-v130-design.md`

## Global Constraints

- ID: `#` + letter (`3 b c d f g h l m n s t v x`) + 5 chars of `[2-9abcdefhjkmnpqrstuvwxyz]`; unique.
- No hardcoded Cyrillic in `html`; translatable strings via `{{tokens}}` + `demo` (RU) + `i18n.en.demo` (identical key set); descriptions ≤ 2 sentences; tags English, untranslated.
- `i18n.en` with `title` + `description` required on every entry.
- CSS selectors prefixed with the 5-char id code.
- Perf doctrine native-first; `heavy`/`gpu` lazy-mounted — keep this batch css/js only.
- Hygiene: no personal data/paths in tree or commits.
- Gate per batch: `npm run build` (entry count 46/49/52/56) + `npm test` 44/44.
- Release only after explicit user approval (frozen rule).

## Review Focus

- Canvas demo must measure the real stage size: `assets/app.js` mounts js demos only after cards are in the DOM (see `c8227a7`); the ported canvas must read `stage.getBoundingClientRect()`, never `window.innerWidth`.
- Replay/remount must not leak: every listener + rAF must be removed in the returned cleanup (`#g7k2vd`, `#3h7k2m`, `#m4q8tv`, `#t9v3mc`).
- RU⇄EN key parity is build-enforced; a missing `i18n.en.demo` key fails the build, not the eye.
- `:hover`-only effects must still look correct at rest (the v1.2.2 lesson: a static demo that shows nothing reads as a bug).
- Odometer/scramble read demo strings from the injected `d` dict, never hardcoded text, so language switch re-renders correctly.

---

### Task 1: Batch 1 — particle port + 3D parallax + spring button

**Files:**
- Create: `entries/bg-particle-network-2v.js` (`#g7k2vd`, bg, js)
- Create: `entries/3d-parallax-layers.js` (`#3h7k2m`, 3d, **js** — cursor tracking needs a listener; design said css, js is the honest weight)
- Create: `entries/btn-spring-press.js` (`#b2x8mq`, btn, css)

**Interfaces:**
- Consumes: `registerEntry` global (see `entries/_template.js`, any existing entry); vendor not needed.
- Produces: nothing for later tasks.

- [ ] **Step 1: create `entries/bg-particle-network-2v.js`**

Port `startCanvas` from `assets/app.js:375-508` scaled to the card: `N = 120`;
stage `.g7k2vd-stage` (relative, 170px, overflow hidden, `#0e1016`) + absolute
canvas; link distance 70 (alpha `(1-d/70)*.2`, `#ffd166`); inner zone 40
repel `f=(1-d/40)*.15`; outer lean 140 `f=(1-d/140)*.04`; rays 110 `#7dd3fc`
plus cursor dot; drift `±.0004`; wrap at ±20; `resize()` from
`stage.getBoundingClientRect()`; `pointermove`/`pointerleave` on the stage;
cleanup cancels rAF and removes listeners. Title RU «Сеть частиц на canvas
2v», EN «Particle network canvas 2v»; descriptions ≤ 2 sentences each, EN
says "tuned variant of #g6q3zd". No demo dict (no text).

- [ ] **Step 2: create `entries/3d-parallax-layers.js`**

Stage `perspective: 600px`; three absolutely-positioned rounded layers at
different `translateZ`; js `pointermove` on stage sets per-layer
`translate/rotate` proportional to pointer offset × depth factor; cleanup
removes the listener. Tokens: none. Title RU «Параллакс 3D-слоёв за курсором»,
EN «3D layers parallax on cursor».

- [ ] **Step 3: create `entries/btn-spring-press.js`**

Pure CSS: `:active` squashes (`scale(.92)`, fast transition), release uses a
springy `cubic-bezier(.34,1.8,.64,1)` back-transition; demo dict
`{ label }` RU «Нажать» / EN «Press». Title RU «Кнопка с пружинящим нажатием»,
EN «Spring-press button».

- [ ] **Step 4: gate**

Run: `npm run build` → expect `Built catalog.json: 46 entries`, exit 0.
Run: `npm test` → expect 44/44.

- [ ] **Step 5: commit**

`git add entries/ catalog.json` + `feat: batch 1 — particle network 2v, 3d parallax, spring button`
(identity: `MrHARUSAME` / `mrharusame@users.noreply.github.com`).

---

### Task 2: Batch 2 — fan cards, toast, checkbox, hover overlay

**Files:**
- Create: `entries/card-fan-stack.js` (`#c7t3vd`, card, css)
- Create: `entries/desktop-toast.js` (`#d9m4kx`, desktop, css)
- Create: `entries/form-checkbox-draw.js` (`#f2q7nh`, form, css)
- Create: `entries/hover-image-overlay.js` (`#h3v9kc`, hover, css)

- [ ] **Step 1: create the four files** (mechanisms pinned by the spec table)

  - Fan: 4 stacked rounded rects, stage `:hover` fans them via rotate/translate
    with `transform-origin` bottom center; no text.
  - Toast: keyframed slide-in from corner, hold, slide-out + progress line
    loop; demo dict `{ toastTitle, toastText }` RU/EN.
  - Checkbox: hidden input + SVG path; `:checked` animates `stroke-dashoffset`
    to draw the check; demo dict `{ agree }` RU/EN.
  - Overlay: structured CSS "photo" (reusable gradient scene) + bottom gradient
    overlay; hover raises caption; demo dict `{ caption, sub }` RU/EN.

- [ ] **Step 2: gate** — build → 49 entries; test 44/44.
- [ ] **Step 3: commit** `feat: batch 2 — card fan, toast, checkbox draw, hover overlay`.

---

### Task 3: Batch 3 — progress ring, odometer, submenu, shrinking header

**Files:**
- Create: `entries/loader-progress-ring.js` (`#l7x3mq`, loader, css)
- Create: `entries/motion-odometer.js` (`#m4q8tv`, motion, js)
- Create: `entries/nav-vertical-submenu.js` (`#n8k3xd`, nav, css)
- Create: `entries/scroll-shrinking-header.js` (`#s2m7vh`, scroll, **js** — see Step 1 deviation)

- [ ] **Step 1: create the four files**

  - Ring: SVG circle, `stroke-dasharray` loop + rotate; no text.
  - Odometer: three digit columns (0-9 strips); anime.js animates
    `translateY` to the target digits (0→847) on mount; reads nothing translatable;
    cleanup `anime.pause()` pattern per v1.2.0 ledger (vendor has no `kill()`).
  - Submenu: vertical list, one item expands a nested list on `:hover`
    (max-height/opacity); demo dict `{ m1, m2, m21, m22 }` RU/EN.
  - Shrinking header: inner scrollable demo column with sticky header; **js**
    (design said css; scroll-driven `animation-timeline` is Chromium-only —
    a scroll listener toggling `.shrunk` works everywhere); cleanup removes
    the listener; no text beyond one demo dict `{ header }`.

- [ ] **Step 2: gate** — build → 52 entries; test 44/44.
- [ ] **Step 3: commit** `feat: batch 3 — progress ring, odometer, submenu, shrinking header`.

---

### Task 4: Batch 4 — page flip, scramble, CRT

**Files:**
- Create: `entries/transition-page-flip.js` (`#x7h4kq`, transition, css)
- Create: `entries/txt-scramble.js` (`#t9v3mc`, txt, js)
- Create: `entries/fx-crt-scanlines.js` (`#v2k9qm`, fx, css)

- [ ] **Step 1: create the three files**

  - Flip: checkbox-hack swap between two panes, `rotateY(180deg)` +
    `backface-visibility`; demo dict `{ front, back }` RU/EN.
  - Scramble: on mount and on `pointerenter`, each char cycles random glyphs
    then settles left-to-right; text from `d` dict token `{ word }` RU
    «РАСШИФРОВКА» / EN «DECODED»; cleanup clears the interval.
  - CRT: `repeating-linear-gradient` scanlines overlay + subtle flicker
    keyframes over a dark "screen" block; demo dict `{ screenText }` RU/EN.

- [ ] **Step 2: gate** — build → 56 entries; test 44/44.
- [ ] **Step 3: commit** `feat: batch 4 — page flip, scramble, CRT scanlines`.

---

### Task 5: Ship v1.3.0 (approval-gated)

- [ ] **Step 1:** CHANGELOG `## v1.3.0` section (RU, newest-first), commit docs.
- [ ] **Step 2:** `npm run release minor -- --dry-run`; eyeball notes (56 entries, all 14 ids).
- [ ] **Step 3:** real `npm run release minor` ONLY after explicit user approval in the current session; verify tag + live notes + hygiene 0 hits.