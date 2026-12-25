# Designer Catalog

[Русский](README.md)

A local catalog of interactive UI effects with short IDs. Live demos, the code
of each effect, and a single registry `catalog.json` — for you and for a
design agent.

## Run

```
node server.js
```

The server starts on **http://localhost:4173** and opens your browser
automatically. Change the port: `$env:PORT = 5000; node server.js`
(PowerShell). Keep the browser closed: `$env:CATALOG_NO_OPEN = 1`.

No dependencies — only Node (≥18). The libraries (anime.js, three.js) live in
`vendor/`, the catalog works fully offline.

The **Source code (zip/tar.gz)** archives from the Releases page run the same
way: unpack and `node server.js`. The archive already contains a ready
`catalog.json` and `vendor/` — `npm install` and `npm run build` are not
needed.

## Commands

| Command | What it does |
|---|---|
| `npm start` | start the server |
| `npm run build` | rebuild `catalog.json` from the `entries/` folder |
| `npm test` | run the tests |
| `npm run install:opencode` | install the skill and the agent into OpenCode (`~/.config/opencode`) |
| npm run release | cut a new version: changelog, tag, GitHub Release |

## OpenCode integration

The repository ships a `web-design` skill and a `designer` agent for OpenCode.
One command installs them (Node ≥18 required):

```
node install.js            # or: npm run install:opencode
node install.js --verify   # verify the installation
```

The installer copies `opencode/skills/web-design/` and
`opencode/agents/designer.md` into `~/.config/opencode/`, replacing the
`__CATALOG_DIR__` placeholder with the absolute path to this repository on the
current machine. Other configs are untouched: `opencode.json` (providers,
model, keys) stays on the machine and is not part of the repository.

After installing, run `/reload` in OpenCode (or open a new session) — configs
usually reload automatically, but a brand-new folder may be missed by the
watcher.

### Via an agent (from the GitHub link)

Give the agent the repository link — it will run:

```
git clone https://github.com/MrHARUSAME/designer-catalog && cd designer-catalog && node install.js && node install.js --verify
```

then `/reload` in OpenCode. Optionally for the browser catalog:
`node server.js` → http://localhost:4173.

### Manually (without the installer)

1. Copy `opencode/skills/web-design/` → `~/.config/opencode/skills/web-design/`.
2. Copy `opencode/agents/designer.md` → `~/.config/opencode/agents/designer.md`.
3. In the copied files, replace `__CATALOG_DIR__` with the absolute path to
   this repository.

### Notes

- Re-running `node install.js` overwrites the installed copies — the repository
  is the source of truth; manual edits to installed files will be lost.
- Moving to another computer = copy/clone the repository → `node install.js`.
- Quote paths that contain spaces or non-ASCII characters.

## ID format

`#` + category letter + 5 code characters (no ambiguous `0 o 1 l i`).

| Character | Category |
|---|---|
| `#b` | Buttons & controls |
| `#h` | Hovers & micro-interactions |
| `#t` | Text & typography |
| `#c` | Cards & grids |
| `#g` | Backgrounds |
| `#3` | 3D scenes |
| `#s` | Scroll effects |
| `#x` | Transitions |
| `#l` | Loaders |
| `#f` | Forms & inputs |
| `#n` | Navigation & menus |
| `#v` | Special effects |
| `#m` | Animation timelines |
| `#d` | Desktop effects |

## Giving tasks to the agent

You write only IDs and the placement — the agent decodes them via
`catalog.json` (code, instructions, performance notes) and applies them to the
specified elements.

> «Build a landing page. The "Scan" button in the header — #b47k2q #b9w3te.
> The background under the content — #g6q3zd. Feature cards — #c5t8hv, reveal
> on scroll — #s7m2wq».

Several IDs on one element — several effects in a row. If an ID is missing
from the registry or the effects conflict, the agent will say so directly and
suggest an alternative.

## Adding an effect

One effect = one file. The catalog code (`app.js`, `server.js`) does not need
to be touched — pagination, search and numbering pick up the new effect
automatically.

1. Copy `entries/_template.js` → `entries/<category>-<name>.js` (e.g.
   `btn-shine.js`). Files with a `_` prefix are excluded from the build — the
   template can live in `entries/` forever.
2. Fill in the fields: ID (category letter + 5 code characters, see "ID format"
   above), title, description for the agent, tags, weight, demo
   markup/styles/logic. Start CSS selectors with the 5-character ID code so
   demo styles do not collide.
3. `npm run build` — validation (ID, category, weight) and rebuild of
   `catalog.json`.
4. Refresh the catalog page in the browser. The server does not need a restart.

Broken template? `build.js` will point at the file and the reason — the
catalog does not rebuild while invalid effects exist.

## Releases

Cutting a new version is one command:

```
npm run release                # minor (default)
npm run release patch          # patch
npm run release major          # major
npm run release -- --dry-run   # preview notes: writes nothing, creates no tag
```

Which kind to pick:

- **minor** — new effects added;
- **patch** — description and text fixes to existing effects;
- **major** — breaking changes or effect removals.

Full flow: clean working tree check → tests → version bump in `package.json` →
rebuild of `catalog.json` → `release: v<version>` commit and `v<version>` tag →
push → GitHub Release via the `gh` CLI. Notes (changelog) are built
automatically from the diff of the `entries/` folder between the previous tag
and HEAD; the first release is marked as the first public one. The same
version cannot be released twice — the tag guard stops the script.

If `gh` is not found (neither in PATH nor in `%USERPROFILE%\.local\bin\`), the
script prints ready-made notes and a link for a manual release:
`https://github.com/MrHARUSAME/designer-catalog/releases/new/v<version>`. Open
it, pick the tag `v<version>`, paste the notes and press «Publish release».

## Structure

```
entries/      one file per effect (live code + description + ID)
vendor/       anime.min.js, three.min.js (offline)
catalog.json  registry: ID → code + description + weight (single source of truth)
assets/       catalog UI
server.js     static server + /api/health
build.js      validation and build of catalog.json
release.js    version releases: changelog + tag + GitHub Release
install.js    installs the skill and the agent into OpenCode
opencode/     integration sources: skills/web-design/ + agents/designer.md
test/         tests for the server, the registry and the installer
```