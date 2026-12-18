# Designer catalog — access & schema

## Resolution order (first hit wins)

1. `__CATALOG_DIR__`/catalog.json — the catalog repo root baked in at install time.
2. `$DESIGNER_CATALOG` environment variable → `<that path>/catalog.json`.
3. `~/designer-catalog/catalog.json`.
4. `http://localhost:4173/catalog.json` — served by `node server.js` in the repo root.

Read the direct file first; use the HTTP fallback only when the server is actually running.

## ID scheme

- Format: `#` + one category letter + exactly 5 code characters.
- Regex: `/^#[3bcdfghlmnstvx][2-9abcdefhjkmnpqrstuvwxyz]{5}$/`
  (the code alphabet excludes the ambiguous `0 o 1 l i`).
- Letter → category map: the `categories` field of `catalog.json` is authoritative.
  Never guess a category from the letter alone.

## catalog.json schema

Generated file — never hand-edit. Built by `npm run build` from `entries/*.js`.

```
{
  "version": ...,
  "generated": "...",              // build timestamp
  "categories": { "<letter>": "<category name>", ... },
  "entries": [
    {
      "id": "#35x8kp",
      "slug": "3d-rotating-cube",
      "category": "3d",
      "title": "...",
      "tags": ["...", "..."],
      "weight": "css | js | heavy | gpu",
      "description": "...",
      "html": "...",
      "css": "...",
      "js": "..."
    }
  ]
}
```

Each entry embeds ready-to-adapt `html`, `css`, `js` strings — apply them, do not re-author.

## Adding an effect

1. Copy `entries/_template.js` → `entries/<category>-<name>.js`
   (files prefixed with `_` are skipped by the build, so the template can live in `entries/`).
2. Fill the fields; the ID must match the regex above; CSS selectors start with the
   5-character code to avoid demo-style collisions.
3. `npm run build` — validates (ID, category, weight) and regenerates `catalog.json`.
4. Refresh the browser page. No server restart needed.

Invalid entry → `build.js` reports file + reason; `catalog.json` is not rebuilt until fixed.

## Frozen spec note

The catalog's own home page is frozen: DESIGNERCATALOG title with gold CATALOG, full-page
particle canvas, film grain `#g3z7mk`, about block `#c8q3mn`, logo → `#home`. The home
canvas deliberately ignores `prefers-reduced-motion`. Do not propose changes to it unless
the user explicitly asks.