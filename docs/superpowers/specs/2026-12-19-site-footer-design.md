# Site footer: developer + version — Design (2026-12-19)

## Goal

Global footer at the end of every route showing:

1. **Developer** label + nickname «Mr. HARUSAME» → clickable link to
   `https://github.com/MrHARUSAME` (opens in the default browser).
2. **Version** «DESIGNER CATALOG - v<version>» → clickable link to
   `https://github.com/MrHARUSAME/designer-catalog`.

User-approved decisions:

- Placement: footer bar at the end of the page (after `.layout`), all routes.
- **All text in English** (no i18n keys — user explicitly chose English-only).
- Nickname displayed as «Mr. HARUSAME» (link target remains `MrHARUSAME`).
- Font smaller than body (12px, muted color).
- Version is dynamic: taken from `catalog.catalogVersion` at runtime, so it
  updates automatically on every release without code changes.
- Links: `target="_blank" rel="noopener"` — open in the default browser tab.

## Implementation

- `index.html`: `<footer id="site-footer">` after the `.layout` div; version
  link starts without a version suffix (filled by JS after catalog load;
  fallback text «DESIGNER CATALOG» is safe if the fetch fails).
- `assets/app.js`: in `init()`, after `catalog = await res.json()`, build the
  version string and run it through a scramble decode (port of `#t9v3mc`):
  random glyphs settle into the letters left-to-right. Runs on load and again
  on `pointerenter` over the version link; the interval is cleared on each
  re-run and when decoding finishes. The «Developer:» label and nickname link
  stay static (the nickname is a nested link, so scrambling it would destroy it).
- `assets/style.css`: `#site-footer` — flex row, space-between, thin
  border-top, 12px muted text; links muted → accent on hover.

## Hygiene

«MrHARUSAME» (no trailing «e») and the repo URL are already public in the
repo (commit author, release URL, git remote); the hygiene scan pattern
(trailing-letter username variants plus the local home-dir path) does not
match them. Scan stays at 0 hits.

## Non-goals

- No pinning to the viewport; no changes to entries or catalog data.
- No i18n (English-only by user request).

## Verification

- `npm run build` (regression: catalog untouched) + `npm test` 44/44.
- Browser smoke on :4173: footer visible on home + a category route; both
  links have correct href/target; version text scrambles on load and on
  hover, then settles to «DESIGNER CATALOG - v1.3.0»; zero console errors.

## Revision 2 (user feedback: «футер сломан в каталоге»)

- **Sticky footer**: body is a `min-height: 100vh` flex column; the footer
  gets `margin-top: auto` so it pins to the bottom of the *document*
  (not `position: fixed` to the monitor). Short catalog pages no longer
  leave dead space under a floating footer. Footer height is constant
  (44px; auto below 560px).
- **Centered single line**: «Developer: Mr. HARUSAME | DESIGNER CATALOG -
  v1.3.0», separator «|» with ~3mm (12px) air on each side.
- **Scramble covers the whole footer** (was version-only): every
  `[data-scramble]` element (label, nickname link, version link) decodes
  in sync; the «|» stays static. Runs on load, on `pointerenter` anywhere
  over the footer, and loops every 30 s.