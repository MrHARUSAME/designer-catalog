# Designer Catalog i18n (RU + EN) — v1.1.0 design

Date: 2026-12-19. Status: approved by user (directives below), implemented as v1.1.0.

## User directives (2026-12-19)

1. **Full switch RU⇄EN.** The whole interface switches language, not just cards:
   sidebar, category labels, home page copy, search placeholder, buttons, toasts,
   empty states, document title.
2. **Country flag on the switcher** (🇷🇺 / 🇬) so the active language is obvious
   at a glance.
3. **Exactly one active language, remembered.** Persisted (localStorage); on next
   launch the chosen language is already active. No mixed-language UI ever.
4. **Tags are NOT translated.** They are already English-technical
   (`button · hover · fill · css`) and stay as-is in both languages.
5. **Descriptions become visible and switchable.** The `.desc` block on cards is
   filled (it was an empty placeholder since the first UI commit). Every
   description is rewritten to **max 2 sentences** that reflect the interactive
   action demoed on the card, in RU (default) and EN.
6. **Extensibility.** Adding a future language (DE, FR, …) must NOT require
   rewriting hardcoded text anywhere: UI strings live in keyed dictionaries,
   entry translations in a per-entry per-language map. Adding a language =
   adding one dictionary object + one translation block per entry.

## Architecture

### UI strings — `assets/i18n.js`

New dual-format module (classic script `window.CatalogI18n` + Node `module.exports`,
same pattern as `assets/lib.js` so `npm test` can require it).

- `LANGS = ['ru', 'en']`, `DEFAULT_LANG = 'ru'`, storage key `dc-lang`.
- `UI` dictionary: `UI.ru` / `UI.en` objects with identical key sets
  (~45 keys: nav labels, buttons, toasts, home copy, search hint, empty states,
  pagination, «N эффектов» with `{n}` placeholder).
- `t(key, vars)` — translate with `{n}`-style placeholder interpolation;
  Russian plural forms for `{n}` are handled by a small `pluralRu(n, [one, few, many])`
  helper inside the module (covers the deferred «N эффектов» pluralization minor).
- `lang()` / `setLang(code)` — active-language state; `setLang` persists to
  localStorage, updates `<html lang>` and `<title>`, and fires change listeners.
- `entryText(entry, field, lang)` — resolves `entry.i18n?.[lang]?.[field] ??
  entry[field]`; default language reads the top-level field.

### Entry format — additive `i18n` map

Entries keep top-level `title` / `description` as the DEFAULT language (RU), so
the agent skill, release notes and changelog keep working untouched. An additive
per-language map is added:

```js
i18n: {
  en: {
    title: 'Button fill on hover',
    description: 'Two-sentence EN copy about the demoed interaction.',
  },
},
```

- Catalog schema stays `version: 1` (additive, non-breaking → minor release).
- `build.js` embeds `i18n` verbatim into `catalog.json` and **validates** it:
  every entry must carry `i18n.en.title` and `i18n.en.description` (non-empty
  strings). The required-language list is a named constant (`REQUIRED_I18N`);
  a future language is added there and the build then enforces it everywhere.
- `entries/_template.js` documents the `i18n` block.

### Rendering — `assets/app.js`

- Topbar gets the switcher: `[🇷🇺 RU] [🇬🇧 EN]`, active button highlighted,
  `aria-pressed`, click → `setLang` → full re-render of the current route.
- Every hardcoded string in `app.js` moves to the dictionary (search haystack,
  category labels, home about block, «код ▸», «✓ скопировано», replay tooltip,
  pagination, sidebar counts with pluralization, search page empty state).
- Cards fill `.desc` with `entryText(entry, 'description', lang)` and `.tags`
  with `entry.tags.join(' · ')` (untranslated).
- `assets/lib.js` search haystack includes both languages' titles and
  descriptions, so «фон» and «background» find the same entry.

### Out of scope (v1.1.0)

- The 14 new effects (separate expansion pass after this release).
- English README; translated tags.
- Deferred minors batched in this cycle per AGENTS.md backlog: `build()` guard in
  release.js, re-print notes on `gh release create` failure, `npm run build` hint
  in the computeChangelog guard (the plural-agreement minor is absorbed by the
  i18n plural helper above).

## Release

Preview to the user on `http://localhost:4173`, user «ок», then
`node release.js --dry-run` + eyeball, then `npm run release minor` → v1.1.0.