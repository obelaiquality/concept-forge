---
title: How it works
description: The concept-forge pipeline from concept.json through validators, drawing scripts, generators, the cached build, image gates, the blind critic and repro.
---

Concept Forge uses a reproducible drawing pipeline and optional living design studies. The pipeline below is the historical full-pack path; narrower creative requests use only relevant parts. Validators, gates and critics are optional, and human creative direction determines acceptance.

## Optional full-pack pipeline

1. **`concept.json`.** The single source of truth for story, cast, palette, beats, storyboard and levels. See the [concept.json reference](/concept-forge/reference/concept-json/).
2. **`check.mjs`.** Validators lint the file against the spec. They check beat order, pacing and the board shot rules. A level solver searches every grid as a state over position and keys. Unreachable goals, keys behind their own locks, skippable gates and hazard-heavy routes fail here, before anything is drawn. It also lists off-palette hex colours in hand-drawn scenes as warnings.
3. **Drawing scripts.** For each character, set and panel, a `build.mjs` written on the kits (`scripts/lib/kit.mjs` for cartoon, `scripts/lib/kit-real.mjs` for realism) writes scene JSON. See [Drawing scripts](/concept-forge/guides/drawing-scripts/).
4. **`gen.mjs`.** Page generators read `concept.json` and write scenes to `gen/*.scene.json`: character sheets, set sheets, the storyboard board, the beat chart and pacing graph, and the level sheet. It writes a file only when its content changed, so cache keys stay stable, and it deletes stale `gen/` scenes that no generator produced.
5. **`forge.mjs build`.** The scene runner and build system. It runs `gen.mjs` first, then:
   - finds the dependency graph: a panel loads character and set PNGs, a board loads panels, and an edge links a scene that loads a PNG to the scene that saves it;
   - orders the scenes by those edges and stops on a dependency cycle;
   - runs independent scenes in parallel (`--jobs N`, default 4);
   - skips a scene when its content hash did not change. The hash covers the scene, its included parts, its input images and the server version (the drawing engine files plus the runner);
   - applies guards (below).
6. **`metrics.mjs`.** Automatic image gates measure every set, panel and sprite. See [Image gates](/concept-forge/reference/image-gates/).
7. **Blind critic and fix rounds.** Each page is scored against a rubric (10 criteria for cartoon, 12 for realism) and logged to `critique.jsonl` by `critique.mjs`. The pass that counts comes from a critic that sees only the page PNG and the rubric. The author fixes the weakest criteria and rebuilds, for at most 3 rounds (realism: 4). See [Rubrics](/concept-forge/reference/rubrics/) and the [review loop](/concept-forge/guides/review-loop/).
8. **`repro.mjs`.** Builds the concept twice from nothing, in two fresh copies, and compares every PNG by hash.

## Guards

The runner fails or warns on faults that would otherwise ship silently.

| Guard | What it does |
|---|---|
| Hidden paint | `move_layer` to the bottom is refused: it would put the layer under the Background. Use `below` with a layer name. |
| Final layer stack | After a scene, any layer under the Background is an error. More than 28 layers is a warning, because the cap is 32. |
| Layer placement | A new layer goes on top, or exactly above or below a named layer. A placement that fails is an error. |
| Placeholders | A `load_image` marked `placeholder: true` with a missing file draws a labelled grey box, so a board can be reviewed early. The run counts and warns about each. |

## Repo layout

```text
.claude/skills/concept-forge/   the skill: SKILL.md, references/, evals/
docs/CONCEPT-SPEC.md            concept.json schema and rules
scripts/forge.mjs               scene runner and build system
scripts/gen.mjs, scripts/gen/   generators: level sheet, beat chart, board, character and set sheets
scripts/check.mjs               story lint and level solver report
scripts/critique.mjs            rubric score log and report (cartoon and realism rubrics)
scripts/metrics.mjs             automatic image gates (scripts/lib/imgmetrics.mjs)
scripts/repro.mjs               two clean builds, PNG hash compare
scripts/gallery.mjs             static portfolio gallery (site/)
scripts/lib/kit.mjs             cartoon drawing helpers
scripts/lib/kit-real.mjs        realism drawing helpers
scripts/lib/level.mjs           grid model, solver and metric checks (metres)
examples/<concept>/             concept packs
vendor/drawing-mcp/             drawing-mcp source (MIT), pinned
research/                       the research notes the skill is built on
```

## One pack on disk

```text
examples/<concept-id>/
  concept.json                 the data
  characters/<id>/*.scene.json hand-drawn character views and expressions
  sets/<id>.scene.json         hand-drawn set key art
  panels/pNN.scene.json        hand-drawn storyboard panels
  gen/*.scene.json             generated by gen.mjs, never edited by hand
  out/                         PNG and SVG build output
  critique.jsonl               rubric scores per review round
```
