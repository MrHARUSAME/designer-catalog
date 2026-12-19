# AGENTS.md

Orientation for agents (and humans) working on this repository. The README is the
user-facing guide; this file is the working map: conventions, frozen decisions,
hygiene rules, and the backlog.

## What this repo is

Designer Catalog («Каталог карточек») — a local, zero-dependency catalog of
interactive UI effects with short IDs (`#b47k2q`), live demos, and one registry,
`catalog.json`. It also ships the OpenCode integration: skills and an agent under
`opencode/`, installed into `~/.config/opencode` by `install.js`.

- Node.js >= 18, zero npm dependencies; vendor libs (anime.js, three.js) in `vendor/`.
- `catalog.json` is generated — never hand-edit. `npm run build` regenerates it
  from `entries/*.js`.
- This is a public repository: everything committed is public.

## Quickstart

```
git pull        # sync first, always
npm test        # green baseline before any change
npm start       # catalog server on http://localhost:4173 (opens the browser)
```

## Add an effect

1. Copy `entries/_template.js` → `entries/<category>-<name>.js` (files prefixed
   `_` are skipped by the build, so the template can live in `entries/`).
2. Fill the fields: ID, title, agent-facing description, tags, weight, demo
   html/css/js. CSS selectors start with the 5-character ID code to avoid
   demo-style collisions. Demo markup is language-neutral: translatable
   strings live in `{{tokens}}` and their texts in the `demo` dict (RU
   default); hardcoded Cyrillic in `html` is forbidden by the build, and
   demo strings used in `js` are read from the injected `d` dict (the
   resolved demo dict of the active language). Every entry also carries
   English translations in the additive `i18n: { en: { title, description,
   demo } }` map (required by the build, which also checks the `demo` key
   set); descriptions stay ≤ 2 sentences about the demoed interaction, tags
   are not translated.
3. `npm run build` — validates (ID, category, weight) and rebuilds `catalog.json`.
   An invalid entry blocks the rebuild; the error names file and reason.
4. `npm test` — must stay green.

## Release

```
npm run release [minor|patch|major] [-- --dry-run]
```

- Kind: `minor` — new effects; `patch` — text/description fixes to existing
  effects; `major` — breaking changes or removals.
- The script: checks a clean working tree → runs tests → bumps the version in
  `package.json` → rebuilds `catalog.json` → commits `release: v<version>` and
  tags it → pushes → publishes a GitHub Release via `gh`. If `gh` is missing it
  prints ready-made release notes and a manual release URL instead.
- `--dry-run` previews the notes without writing, tagging, or pushing.
- Before releasing, add the `## v<version>` section to `CHANGELOG.md`
  (newest first): its body becomes the top of the GitHub notes. The release —
  dry-run included — is blocked without it.
- Re-releasing the same version is blocked by the tag guard.

## Frozen decisions

Do not revisit these without an explicit user request:

- **ID scheme:** `#` + one category letter + exactly 5 code characters.
  Regex: `/^#[3bcdfghlmnstvx][2-9abcdefhjkmnpqrstuvwxyz]{5}$/` — the code
  alphabet excludes the ambiguous `0 o 1 l i`. The `categories` field of
  `catalog.json` is the authoritative letter → category map.
- **`#v3z7mk`** is the user's own glitch recipe (`entries/fx-glitch-text.js`) —
  never replace, "improve", or re-author it.
- **Perf doctrine:** native-first (CSS > JavaScript > GPU/WebGL); initial payload
  <= 150 KB gzip; Lighthouse >= 90 (Performance); heavy demos (`heavy` / `gpu`
  weights) lazy-mount and are never loaded on initial load. Full checklist:
  `opencode/skills/web-design/references/checklist.md`.
- **Schema versions:** `catalog.json` carries two version fields. `version: 1`
  is the registry FORMAT version (frozen; bump only on a real schema change),
  while `catalogVersion` is the product version embedded from `package.json` by
  the build. They move independently.
- **Release summary:** every release requires a `## v<version>` section in
  `CHANGELOG.md`; `release.js` blocks the release (dry-run included) without it.
- **Release approval:** the agent prepares entries, the CHANGELOG section and
  may run `release.js --dry-run`; the real `npm run release` (version bump,
  tag, push, GitHub Release) runs ONLY after explicit user approval in the
  current session — patch releases included. The dry-run notes are the approval
  request, not a green light.

## Hygiene (public repo)

- No personal data in commits: no local account names, no machine-specific
  absolute paths, no private notes. Repo paths in installed files go through the
  `__CATALOG_DIR__` token, substituted at install time only.
- Never push the `backup-full-history` branch — it is local-only.
- Quote paths containing spaces or Cyrillic in every command you print.

## Backlog

- v1.0.0 released (2026-12-19) — baseline: 28 effects, 14 categories, shipped
  through the release pipeline itself (tag `v1.0.0` + GitHub Release with the
  auto-generated changelog).
- v1.1.0 released (2026-12-19) — full RU⇄EN: interface + demo content switch
  with the language (tokenized `html` + `demo`/`i18n.en.demo` dicts, build
  enforces key completeness); 42 tests. v1.1.1 (2026-12-19) — release notes
  now require a `CHANGELOG.md` summary section (see Release + Frozen
  decisions); 44 tests.
- v1.2.0 released (2026-12-19) — +14 effects (42 total, 3 per category):
  weight mix 9 css / 4 js / 1 gpu, all bilingual from day one; candidate list
  approved by the user, built via the canonical flow in four batches with a
  build+test gate per batch. Spec:
  `docs/superpowers/specs/2026-12-19-effects-expansion-v120-design.md`, plan:
  `docs/superpowers/plans/2026-12-19-effects-expansion-v120.md`. 44 tests
  (unchanged — content-only pass).
- v1.2.1 released (2026-12-19) — post-release smoke fixes: root wrappers for
  the snap-layout and blur-transition demos (they collapsed inside the flex
  `.stage`), home stat count now live from catalog.json. 44 tests.
- v1.2.2 released (2026-12-19) — readability fixes after user review:
  `#h4sb7a` placeholder got structure (sun + two mountain silhouettes via
  layered radial/conic gradients) and stronger zoom 1.12; language switcher
  flags are inline SVG (Windows lacks flag-emoji fonts, they degraded to
  letters); `#d2k8vn` acrylic got a colorful backdrop so the blur reads plus
  a real feTurbulence noise layer as its description promises. 44 tests.
- Bilingual design
  ruling v2 (2026-12-19, user directives, supersedes the `titleEn`/`descriptionEn`
  suffix ruling): full-interface RU⇄EN switch with country flags (🇷🇺/🇬🇧),
  exactly one active language persisted in localStorage; UI strings in keyed
  dictionaries (`assets/i18n.js`), entry translations in an additive per-entry
  `i18n: { en: { title, description } }` map — adding a future language must not
  require rewriting hardcoded text; catalog format stays `version: 1` (additive →
  minor); build enforces `i18n.en` on every entry (28 backfills); card
  descriptions become visible (were empty placeholders since the first UI commit)
  and are rewritten to max 2 sentences reflecting the demoed interaction, RU+EN;
  tags are NOT translated (already English-technical); search haystack covers
  both languages. Spec: `docs/superpowers/specs/2026-12-19-catalog-i18n-design.md`.
  Expansion (+14 effects) shipped as v1.2.0 (2026-12-19): the per-category
  candidate list was proposed and approved by the user, then the entries went
  in via the canonical flow. README English version = later candidate.
- Deferred improvements (minor, from the v1.0.0 final review; non-blocking —
  batch into the v1.1.0 cycle): guard `build()` after the package.json rewrite
  in release.js (try/catch + friendly message); re-print the notes when
  `gh release create` fails; Russian plural agreement in «N эффектов» for
  N=1; append «run `npm run build` first (catalog.json is stale)» to the
  computeChangelog unknown-slug guard. Also parked — do not touch without
  coordinated plan+test edits: rename onto a `_`-prefixed name vanishes from
  the changelog; empty diff proceeds to a release; README row backticks;
  test-file trailing newlines (plan-pinned strings / pre-existing style).
- Standing action for the next release: the incremental (prevTag-based)
  release path has only unit coverage — run `node release.js --dry-run` and
  eyeball the notes before the first real post-v1.0.0 release.
