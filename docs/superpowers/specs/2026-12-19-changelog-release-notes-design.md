# Design: CHANGELOG-driven release notes

Date: 2026-12-19
Status: approved in chat («да делай 1 вариант»)

## Problem

`release.js` generates GitHub release notes as a header plus an auto-list of
changed catalog entries. There is no place for a summary of *what changed and
why*, so a reader cannot tell one release from another: v1.1.0 shipped with
notes that looked identical to v1.0.0's (same 28-entry list, different header).
The v1.1.0 notes were patched by hand after the fact; the pipeline needs a
structural fix.

## Goals

- Every release's GitHub notes start with a human/agent-written summary
  section («Что нового»).
- The summary lives in a repo file (`CHANGELOG.md`) — versioned, visible to
  agents, history accumulates.
- A release with no summary section for the candidate version is blocked
  (same philosophy as build-time translation validation: enforce, don't
  discover by eye).
- `--dry-run` prints the final notes text, so the summary is reviewed before
  anything is written.

## Non-goals

- Auto-drafting the summary from commits or diffs.
- Changing the auto-generated entries list.
- Backfilling notes beyond seeding v1.0.0 and v1.1.0 in CHANGELOG.md.

## Approaches considered

1. **CHANGELOG.md + release.js inclusion (chosen).** Standard, versioned,
   enforceable at release time; dry-run previews the result.
2. `whatsNew` field in package.json — prose in JSON is awkward and the field
   must be cleared after each release (forgettable).
3. Derive notes from commit messages — commits are atomic technical one-liners
   (`feat:`, `fix:`); the output would be noise, not a readable summary.

## Design

- `CHANGELOG.md` at repo root; sections `## v<version>`, newest first;
  seeded with v1.1.0 (the bullet list already published in its GitHub notes)
  and v1.0.0 (baseline one-liner).
- New pure function in `release.js`: `changelogSection(markdown, version)` —
  returns the trimmed body of `## v<version>` up to the next `## v` heading,
  or `null` when the file/section is missing or the body is empty.
- Notes assembly: the section body goes right under the
  `## Что нового в v<version>` header, above «Всего: N эффектов». If
  `changelogSection` returns `null`, the release fails (dry-run included) with:
  `CHANGELOG.md: no "## v<version>" section — add a summary of changes before releasing`.
- `AGENTS.md`: the Release flow gains the step «add the CHANGELOG.md section
  for the candidate version»; frozen-decisions list gains the rule.
- Tests (`test/release.test.js`): extraction cases (hit, miss, empty body,
  multiple sections, CRLF) and notes-assembly integration.

## Left to the builder

Nothing — all decisions are settled above.
