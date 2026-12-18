# Design & performance checklist

Run every item before reporting a design task done.

## Design

- [ ] Spacing on a 4/8px scale (4, 8, 12, 16, 24, 32, 48, 64…). No one-off values.
- [ ] One type scale (e.g. 1.25 ratio), max 2 font families, line-height 1.4–1.6 for body.
- [ ] Contrast ≥ 4.5:1 for body text, ≥ 3:1 for large text (WCAG AA).
- [ ] Motion has a purpose (feedback, hierarchy, state change); 150–300ms for UI motion,
      longer only for ambient/decorative loops.
- [ ] Responsive: works at mobile (~360px), tablet (~768px), desktop (≥1200px).
- [ ] Visible focus states on all interactive elements (keyboard users).
- [ ] `prefers-reduced-motion: reduce` honored — animations paused or reduced.
      Exception: the catalog's own home canvas deliberately ignores it (frozen spec).

## Performance doctrine

- [ ] Native-first: CSS > JavaScript > GPU/WebGL libraries. Pick the lightest layer that works.
- [ ] Initial payload ≤ 150 KB gzip.
- [ ] Lighthouse ≥ 90 (Performance) on the touched surface.
- [ ] Desktop app packaging: Tauri over Electron.
- [ ] Heavy demos (Three.js, particle systems, WebGL — `heavy` / `gpu` weights) lazy-mount
      via IntersectionObserver, never on initial load; skip or degrade on mobile unless the
      user explicitly demands it.