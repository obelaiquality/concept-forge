---
title: Command line
description: Every script in scripts/ with its usage, flags, outputs and exit codes, read from the code.
---

The toolchain is seven Node scripts in `scripts/`. They have no dependencies and need Node 18 or later. Run every command from the repo root. Each script prints a usage line when you run it with no arguments.

| Script | Job |
|---|---|
| [`forge.mjs`](#forgemjs) | Build scenes into PNGs, with a cache and a dependency order |
| [`gen.mjs`](#genmjs) | Write generated scenes from `concept.json` |
| [`check.mjs`](#checkmjs) | Lint `concept.json`, solve the levels, scan scenes for off-palette colours |
| [`metrics.mjs`](#metricsmjs) | Run the automatic [image gates](/concept-forge/reference/image-gates/) |
| [`critique.mjs`](#critiquemjs) | Log and report [rubric](/concept-forge/reference/rubrics/) scores |
| [`repro.mjs`](#repromjs) | Build twice from nothing and compare every PNG |
| [`gallery.mjs`](#gallerymjs) | Build the static portfolio page |

## forge.mjs

A small build system for drawing-mcp scenes. A scene is a JSON file `{ canvas, steps, save }`. Each step is one drawing-mcp tool call. The runner starts the drawing-mcp server over stdio, runs the steps in order and writes the outputs. A scene can load the PNG of another scene (`load_image`), so `build` orders scenes by those links and skips a scene whose content hash has not changed.

```text title="usage"
node scripts/forge.mjs run   <scene.json> [--views] [--force]
node scripts/forge.mjs build <dir>        [--views] [--force] [--jobs N] [--no-gen]
node scripts/forge.mjs lint  <dir|scene.json>
node scripts/forge.mjs tools
```

| Command | What it does |
|---|---|
| `run <scene.json>` | Run one scene. |
| `build <dir>` | Find every `*.scene.json` under `<dir>`, order them by their `load_image` links, run them in parallel. First runs `gen.mjs` for every folder that holds a `concept.json`. |
| `lint <dir\|scene.json>` | Check scenes without drawing: unknown tool names, missing required arguments, unknown arguments (where the tool schema forbids extras), a `batch` step over 250 steps, and dependency cycles. Prints `N scenes, M problems`. |
| `tools` | List the drawing-mcp tools as `name(required, args)`. |

| Flag | Applies to | Effect |
|---|---|---|
| `--views` | `run`, `build` | Save the image that a view tool returns to `.forge/views/<scene>-NN-<tool>.png`. |
| `--force` | `run`, `build` | Ignore the cache and render every scene. |
| `--jobs N` | `build` | Scenes to run at once. Default 4. A missing or non-numeric value gives 4. A value below 1 becomes 1. |
| `--no-gen` | `build` | Skip the `gen.mjs` pass. |

`build` skips directories that start with `.` and the directories `node_modules` and `vendor`.

### Environment

| Variable | Effect |
|---|---|
| `FORGE_DRAWING_MCP` | Path to a drawing-mcp `server.js`. Default: `vendor/drawing-mcp/src/server.js`. |

The runner starts drawing-mcp with these settings in its environment.

| Variable | Value the runner sets |
|---|---|
| `DRAWING_MCP_PREVIEW` | `0`, unless you set it yourself |
| `DRAWING_MCP_AUTO_VIEW` | always `0` |
| `DRAWING_MCP_TEXT_ENGINE` | `vector`, unless you set it yourself |

### Step forms the runner handles

| Step | Meaning |
|---|---|
| `{ "use": "parts/hero.steps.json", "dx": 0, "dy": 0, "s": 1, "prefix": "p_" }` | Inline the steps of another file. `dx`, `dy` and `s` move and scale the coordinates and sizes in the inlined steps. `prefix` renames the layers of the part, so two copies fit in one scene. A cycle of includes is an error. |
| `{ "tool": "view_canvas", "saveAs": "views/check.png" }` | Keep the view image at that path, relative to the scene file. |
| `{ "note": "any text" }` | A comment. Ignored. |
| `{ "tool": "load_image", "path": "...", "placeholder": true }` | If the file is missing, draw a labelled grey box and carry on. The build prints a warning. |
| `{ "tool": "add_layer", "name": "x", "above": "y" }` | The runner puts a new layer on top, or directly above or below the named layer. |

`save` in a scene takes `png`, `svg` and `timelapse` paths, plus `svgOptions` and `timelapseOptions`. The default canvas is 1024 by 768.

### Cache

Each scene writes a stamp to `<scene folder>/.forge/<scene name>.stamp.json` with its key, run time, step count, tool counts, warnings and output paths. The key is a SHA-256 over the scene file, every included part file and every `load_image` input, plus a 12-character hash of the drawing engine files (`tools.js`, `canvas.js`, `text.js`, `svg.js`, `png.js`) and `forge.mjs` itself. A change to any of these rebuilds the scene. A scene is cached when the stamp key matches and every output file exists.

### Guards

The runner fails a scene, instead of writing a wrong image, in these cases.

- A `move_layer` with `to` set to `bottom` or `0`. The layer would hide under the Background.
- At the end of a scene, a layer sits under the Background.
- A `load_image` input that does not exist and has no `placeholder`. The message tells you to build the scene that makes it first.
- A step with no `tool`, or a tool call that returns an error. The message names the step and the first 600 characters of the error.
- A dependency cycle between scenes.

It warns, but does not fail, on a placeholder, on tool output that mentions `spill`, `reached all four` or `warning`, and on more than 28 layers (the cap is 32).

### Output and exit codes

`run` prints `+ <scene>  N steps  M ms`, or `= <scene> (cached)`. `build` prints one such line per scene and a final line `N scenes: B built, C cached, F failed in S s`. A scene that depends on a failed scene is not run.

| Code | Meaning |
|---|---|
| 0 | Success |
| 1 | A scene failed, `lint` found a problem, or the command threw an error |
| 2 | Unknown or missing command or target (usage printed) |

```bash title="Example"
node scripts/forge.mjs build examples/<concept-id> --jobs 4
```

## gen.mjs

Writes the generated scenes (beat chart, board, level maps, cast sheets, set sheets) from `concept.json`. Every module in `scripts/gen/` exports `generate(concept, dir)` and returns a list of `{ file, scene }`. The modules are `beats`, `board`, `level`, `sheets` and `sheets-real`.

```text title="usage"
node scripts/gen.mjs <conceptDir|examplesDir>
```

The argument is a concept folder, or a folder whose subfolders hold a `concept.json`. A file name must match `gen/<name>.scene.json`, and a duplicate name is an error. `gen.mjs` writes a scene only when its content changed, so the forge cache keys stay stable. It deletes any `gen/*.scene.json` that no generator produced. Never edit those files by hand.

| Item | Detail |
|---|---|
| Flags | none |
| Output | One line per concept: `<dir>: N written, M unchanged, K deleted`, then `  + file` and `  - file` lines |
| Exit 0 | Done |
| Exit 1 | No `concept.json` under the target, a bad file name, a duplicate, or a generator error |
| Exit 2 | No argument |

```bash title="Example"
node scripts/gen.mjs examples/<concept-id>
```

## check.mjs

The lint. It checks every `concept.json` against the [format](/concept-forge/reference/concept-json/), solves every level with the [level solver](/concept-forge/reference/level-solver/), and scans each hand-drawn `*.scene.json` for hex colours outside the palette. It skips the folders `gen`, `out` and `node_modules`.

```text title="usage"
node scripts/check.mjs <conceptDir|examplesDir> [--json]
```

| Flag | Effect |
|---|---|
| `--json` | Print the whole result as JSON: `{ concepts: [{ dir, id, findings: [{ level, group, msg }], levels, scenes }], errors, warnings, empty }`. |

Each finding has a level.

| Level | Meaning |
|---|---|
| `ERROR` | A fault. It makes the run exit 1. |
| `WARN` | A likely problem. It does not change the exit code. |
| `INFO` | A fact. One per solved level: grid size, walkable cells, critical path length, optional share. |

The text output groups findings by area (`top`, `palette`, `cast`, `sets`, `story_props`, `beats`, `storyboard`, `level <id>`, `scenes`), then prints `-> E error(s), W warning(s)` per concept and a `SUMMARY` line. The full list of checks is on the [concept.json page](/concept-forge/reference/concept-json/#what-checkmjs-reports).

| Code | Meaning |
|---|---|
| 0 | No errors (warnings allowed) |
| 1 | At least one `ERROR` |
| 2 | No argument, a path that does not exist, or no `concept.json` under the path |

```bash title="Example"
node scripts/check.mjs examples/<concept-id>
```

## metrics.mjs

Measures the art with the automatic [image gates](/concept-forge/reference/image-gates/). A gate failure is a number, not an opinion.

```text title="usage"
node scripts/metrics.mjs concept <conceptDir> [--json] [--strict]
node scripts/metrics.mjs file <png> [--style cartoon|realism] [--kind set|keyart|panel|sprite]
                          [--concept <dir>] [--focal x,y,w,h]
                          [--far y0,y1] [--near y0,y1] [--sky y0,y1] [--json] [--strict]
```

### Concept mode

Reads `style` from `concept.json` (default `cartoon`) and the palette. It measures these files in `<conceptDir>/out/`:

| File | Kind | Extra input from `concept.json` |
|---|---|---|
| `set-<id>.png` for each set | `set` | the set's `focal` and `depth_bands` |
| `keyart-*.png` | `keyart` | none |
| `pNN.png` | `panel` | none |
| `<cast id>-front.png` | `sprite` | none |

It writes `<conceptDir>/out/metrics.json` as `{ style, results }`. Each result holds the file, kind, the raw measurements, the list of gates (`name`, `ok`, `got`, `want`, and `warn: true` where it applies) and `pass`. If `out/` does not exist it measures nothing and writes nothing.

### File mode

Measures one PNG. The defaults are `--style cartoon` and `--kind set`. `--concept <dir>` supplies the palette only. `--focal` takes four fractions of the image. `--far`, `--near` and `--sky` take two fractions of the image height. Without `--concept` there is no palette gate. File mode does not write `metrics.json`.

### Flags

| Flag | Effect |
|---|---|
| `--json` | Print the result as JSON instead of the table. |
| `--strict` | Exit 1 when any image fails a gate. |

### Output marks

The first line in concept mode is `style <style>: P/N images pass`. Each image then gets one row: `PASS` or `FAIL`, the file, the kind, and `name=value` for each gate. A mark in front of a name tells you the state of that gate.

| Mark | Meaning |
|---|---|
| `!` | The gate failed. A line below the row gives `got` and `want`. |
| `~` | The gate passed its fail level but missed the stricter warn level. Realism only. It does not fail the image. |
| none | The gate passed. |

```text title="Row format"
FAIL  <file>  <kind>  value_groups=<n>  squint=<n>  !palette=<n>  ~depth_contrast=<n>
        palette: got <n>, want <= <n>
```

| Code | Meaning |
|---|---|
| 0 | Done. With `--strict`, every image passed |
| 1 | `--strict` and at least one image failed, or an error was thrown |
| 2 | Missing or unknown command or target (usage printed) |

```bash title="Example"
node scripts/metrics.mjs concept examples/<concept-id> --strict
```

## critique.mjs

A score log. Each entry is one JSON line in `<conceptDir>/critique.jsonl`. The [rubrics page](/concept-forge/reference/rubrics/) lists the criteria and the pass rules.

```text title="usage"
node scripts/critique.mjs add <conceptDir> --asset <id> --round <n> --by author|critic
                          --scores '<json>' --notes "<text>"
                          [--rubric cartoon|realism|play] [--rubric-version 1]
                          [--page-type cast-sheet|set-sheet|board|beats|level]
node scripts/critique.mjs report <conceptDir>
```

### add

| Flag | Rule |
|---|---|
| `--asset` | Required. The page name without `.png`, for example `sheet-mossy`. For `--rubric play`, `play-<persona>`, for example `play-newcomer`: a play entry under a page name is refused. |
| `--round` | Required. An integer of 1 or more. |
| `--by` | Required. `author` or `critic`. |
| `--scores` | Required. A JSON object of criterion to integer 1 to 5. Every criterion of the rubric must be present, and no unknown key is allowed. |
| `--notes` | Free text. Default empty. |
| `--rubric` | `cartoon`, `realism` (which means `realism-v2` unless `--rubric-version 1` is set), or `realism-v2`. Default: the concept's `style`, or `cartoon` if it has none. |
| `--rubric-version` | Only the value `1` has an effect: it keeps a `realism` entry on the version 1 rubric. |
| `--page-type` | For `realism-v2` only. Default: taken from the asset name (`sheet-` cast sheet, `setsheet-` set sheet, `board`, `beats`, `level-`). An asset with another name needs this flag. |

For `realism-v2`, a criterion that does not apply to the page type must be `null` or left out. Giving it a number is an error. The entry is stored with `asset`, `round`, `by`, `rubric` (not for cartoon), `page_type` (for `realism-v2`), `scores`, `notes` and an ISO timestamp `at`. On success it prints `logged <asset> round <n> by <by>: mean <m>`.

### report

Reads `critique.jsonl` and prints, per asset and rubric series:

- the header: `PASS`, `FAIL` or `SUPERSEDED`, the latest mean and the lowest criterion
- one line per round: mean, minimum, who scored
- the change from the first round to the latest, when there is more than one round
- the latest notes
- the author versus critic gap, from the latest round of each. A gap of 0.3 or more in either direction adds the note that the author score is not evidence

It ends with `SUMMARY: P/N assets pass`, followed by the pass rule of each rubric in use. Within one series, a later line for the same round number replaces the earlier one, so log the critic under its own round number. The pass verdict uses the latest round's scores, whoever logged them. With no entries it prints `no critique entries`.

| Code | Meaning |
|---|---|
| 0 | Entry logged, or report printed |
| 1 | `--scores` is not valid JSON, an entry failed validation (each fault is printed as `ERROR ...`), or the folder does not exist |
| 2 | Command or folder missing (usage printed) |

```bash title="Example"
node scripts/critique.mjs add examples/<id> --asset sheet-mossy --round 1 --by author \
  --scores '{"silhouette":4,"shape_language":4,"proportion":3,"line":4,"palette":5,"value":3,"cel_shading":4,"layout":4,"usability":3,"story":4}' \
  --notes "side view drifts in height"
node scripts/critique.mjs report examples/<id>
```

## repro.mjs

Checks that a concept builds the same bytes twice. It copies the concept folder two times into temporary folders, leaving out any `.forge`, `out` and `views` folders, runs `forge.mjs build` in each copy, and compares the SHA-256 of every PNG in `out/`. The temporary folders are removed at the end.

```text title="usage"
node scripts/repro.mjs <conceptDir> [--jobs N]
```

| Flag | Effect |
|---|---|
| `--jobs N` | Passed to both builds. |

It prints the last line and run time of each build, then `IDENTICAL: N PNGs, byte for byte` or `DIFFERENT: n of N PNGs: <names>`.

| Code | Meaning |
|---|---|
| 0 | All PNG hashes match |
| 1 | Any PNG differs, or a build failed |
| 2 | No folder given, or it has no `concept.json` |

```bash title="Example"
node scripts/repro.mjs examples/<concept-id> --jobs 4
```

## gallery.mjs

Builds a static portfolio page from every concept under `examples/`. For each concept with at least one composed page, it copies the pages (board, sheets, set sheets, beat chart, level maps), the storyboard panels and the hero front view from `out/` to `<out>/img/<concept>/`. It reads `concept.json` and `critique.jsonl`, solves the levels, and writes `<out>/index.html` from `scripts/gallery/template.html` with the data embedded as JSON. It removes the old `<out>/img` folder first. Cartoon concepts come before realism ones.

```text title="usage"
node scripts/gallery.mjs [examplesDir] [--out <dir>]
```

| Argument | Default |
|---|---|
| `examplesDir` | `examples/` in the repo |
| `--out` | `site/` in the repo |

It prints `gallery: N concepts, M pages -> <path>/index.html`. It exits 0 on success and 1 on an error such as a missing examples folder. It has no usage exit code.

```bash title="Example"
node scripts/gallery.mjs examples --out site
```
