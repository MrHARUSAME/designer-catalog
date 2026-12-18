---
name: Web Design
description: Use when the task involves UI design or web effects: layout, typography, animation, effect IDs like #b47k2q (дизайн, анимация, эффекты, интерфейс, UI). Decodes IDs via the local designer catalog and applies ready recipes instead of inventing effects.
---

# Web Design

Turn effect IDs (like `#b47k2q`) and design requests into working UI code, with the local
designer catalog as the single source of truth. The user is not a designer: decide design
questions yourself, never ask the user to pick styles, colors, or effects.

## Workflow

1. **Decode IDs.** Every `#<letter><5 chars>` token maps to exactly one catalog entry.
   ID scheme, regex, and category letters: [references/catalog.md](references/catalog.md).
2. **Fetch recipes.** Read the entry's `html` / `css` / `js` from the catalog registry
   (`__CATALOG_DIR__`/catalog.json; full resolution order in
   [references/catalog.md](references/catalog.md)). Never rewrite a recipe from memory.
3. **Adapt to the project.** Port the recipe into the target project's structure: real
   selectors, lifecycle (mount on load, cleanup on teardown/unmount), and lazy-mount for
   `heavy` / `gpu` weight entries (see checklist).
4. **Design check.** Run every item in [references/checklist.md](references/checklist.md).
5. **Anti-pattern check.** Confirm none of
   [references/anti-patterns.md](references/anti-patterns.md) applies.
6. **Report** — format below.

## Rules

- The catalog is the source of truth. Given IDs: apply the recipes, never invent
  substitutes. If an ID is not in the registry or effects conflict, say so directly and
  propose the closest catalog entry by category.
- User-facing replies in Russian; code, identifiers, and comments in English.
- Expose every tunable parameter (speed, intensity, size, colors) as a named constant at
  the top of the generated code, grouped and commented — the user iterates on these
  («ослабить на треть»), so they must be trivial to find.
- Quote paths containing spaces or Cyrillic in every command you print.
- Respect `weight`: `css` < `js` < `heavy` / `gpu`; heavy effects get lazy-mounted and are
  skipped or degraded on small screens (checklist).

## Report format

- **What** — effect(s) applied, IDs included.
- **Where** — files and sections touched.
- **Why** — one line per effect, tied to the user's goal.
- **Constants to tune** — names + defaults, so the user can adjust without reading code.