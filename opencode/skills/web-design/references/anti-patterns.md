# Anti-patterns — hard no's

- Stacking multiple effects on one element. One effect per surface unless the user asks.
- Heavy `gpu` / Three.js effects on mobile without lazy-loading (IntersectionObserver) —
  and not at all if the user didn't ask for something heavy.
- Autoplaying audio, ever.
- Low-contrast text for aesthetics (gray-on-gray, pastel-on-white). Contrast wins over mood.
- Inventing effects when IDs are given. Given IDs = catalog recipes, applied as-is.
- Rewriting catalog recipes from memory. Read `catalog.json`; memory is not the source.
- Asking the user design questions (colors, fonts, «какой стиль хочешь?»). The user is not a
  designer — decide via the checklist and report the constants they can tune.