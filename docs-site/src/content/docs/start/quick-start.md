---
title: Quick start
description: Clone the repo, run the tests, check and build a bundled example, read the gates and the critique report, and use the skill in Claude Code.
---

This page takes you from a fresh clone to a built example and shows how to use the skill. Every command runs from the repo root.

## Requirements

- Node 18 or later for the toolchain.
- No `npm install`. The toolchain has no dependencies.
- macOS, Linux or Windows. Text uses drawing-mcp's vector engine, so the output is the same on every OS.

## Run an example

1. Clone the repo.

   ```bash
   git clone https://github.com/obelaiquality/concept-forge.git
   cd concept-forge
   ```

2. Run the unit and mutation tests.

   ```bash
   node --test test/*.test.mjs
   ```

3. Check the story and solve the level. `check.mjs` prints `ERROR`, `WARN` and `INFO` lines and exits with code 1 when any `ERROR` is found.

   ```bash
   node scripts/check.mjs examples/mossy-rain-bell
   ```

4. Write the generated scenes (sheets, board, beat chart, level sheet) from `concept.json`.

   ```bash
   node scripts/gen.mjs examples/mossy-rain-bell
   ```

5. Build every scene. The build is cached and runs scenes in parallel. It also runs `gen.mjs` first, so step 4 is optional here. A second run skips scenes whose content did not change. Add `--force` to rebuild all, or `--jobs N` to set the parallel count (default 4).

   ```bash
   node scripts/forge.mjs build examples/mossy-rain-bell
   ```

   The PNG and SVG output lands in `examples/mossy-rain-bell/out/`.

6. Run the automatic image gates. With `--strict` the exit code is 1 when any gate fails.

   ```bash
   node scripts/metrics.mjs concept examples/saltline --strict
   ```

   A `!` marks a failed gate. A `~` marks a gate that passes its fail level but misses the stricter warn level. The gates are listed on the [image gates page](/concept-forge/reference/image-gates/).

7. Read the critique report. It shows each page's score by round, the pass or fail verdict and the author-critic gap.

   ```bash
   node scripts/critique.mjs report examples/mossy-rain-bell
   ```

8. Check that a build is reproducible. `repro.mjs` builds the concept twice from nothing, in two fresh copies, and compares every PNG by hash.

   ```bash
   node scripts/repro.mjs examples/tidy-kaiju
   ```

9. Regenerate the portfolio gallery. It writes `site/index.html`.

   ```bash
   node scripts/gallery.mjs
   ```

The [CLI reference](/concept-forge/reference/cli/) lists every command and flag.

## Use the skill in Claude Code

Open the repo folder in Claude Code. The skill sits at `.claude/skills/concept-forge/`. Ask for a game concept, a character sheet, a storyboard or a level plan, and the skill runs the workflow: brief, style lock, check, characters, sets, panels, build, review. For a narrow request, such as a character sheet only, the skill sets `scope` in `concept.json` so the rest is skipped. See the [skill reference](/concept-forge/reference/skill/).

## Build this documentation site

The docs site lives in `docs-site/` and needs Node 22.23.4 or later (`engines` in `docs-site/package.json`). From inside `docs-site/`:

```bash
npm ci && npm run build
```
