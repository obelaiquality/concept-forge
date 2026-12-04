---
title: Introduction
description: What concept-forge is, the problem it addresses, its two style tracks, what a pack contains and what the tool is not for.
---

Concept Forge is a scoped game pre-production workspace: native artwork, story, character design, levels, motion, mechanics and interactive studies. A complete pack is optional. It is a Claude Code skill plus a small toolchain with no dependencies. The drawing runs on [drawing-mcp](https://github.com/gogoymh/drawing-mcp), an MCP server that gives an agent a real paint app with layers, brushes, blend modes and SVG export.

## The problem

An agent that draws a concept pack also tends to grade it. In the first packs, the authors scored 8 of 8 pages as passing where a separate blind critic passed 2. A finished picture also hides faults that matter later: a level whose goal cannot be reached, a key behind its own lock, a story whose twist does not reuse what the player learned.

The historical V1 full-pack workflow used the following tools; they remain optional aids:

- **Data first.** Story, beats, storyboard and level grids live in one file, `concept.json`. Generators draw the pages from it, and a validator checks it before any pixel is drawn.
- **Scenes are code.** Every image is a JSON list of drawing-mcp tool calls. It diffs, it reviews and it rebuilds byte for byte.
- **Gates before opinions.** Automatic image gates measure each picture. A failed gate is a fact, and it is fixed before anyone scores the page.
- **A blind critic.** The pass that counts comes from a critic agent that sees only the page PNG and the rubric. The report prints the gap between author and critic scores for each page.

## Two tracks

`concept.json` has a `style` key that picks the track.

| Track | Look | Rubric |
|---|---|---|
| `cartoon` (default) | Flat fills, ink outlines, palette cel shadows | 10 criteria |
| `realism` | Lit form, materials, atmosphere, orthographic hand-off sheets, level metrics in metres | 12 criteria |

The realism track is the harder test, and it did not reach the bar. In the Saltline example no page passes the realism rubric (0 of 8, mean 3.05 to 3.43). The [results page](/concept-forge/about/results/) has the numbers, and the [realism track guide](/concept-forge/guides/realism-track/) explains what the engine cannot do.

## What a pack contains

One folder holds one concept. Its main parts:

| Part | Made by |
|---|---|
| Story bible, beats, cast, palette, storyboard spec, level grids | `concept.json` |
| Character views, expressions and poses | hand-drawn scene scripts |
| Set key art and storyboard panels | hand-drawn scene scripts that compose the character PNGs |
| Character sheets, set sheets, storyboard board, beat chart and pacing graph | generated from `concept.json` |
| One-page level sheet with critical path, zones, beats and legend | generated, after a solver proves the level |
| `critique.jsonl` | the rubric scores per round |

The [examples](/concept-forge/examples/) show four finished packs.

## Who it is for

Use it when you want to concept, pitch, storyboard or visually design a small game before building it: a game idea, characters, environments, levels or story beats. The legacy sample packs are small by design: one hero, one threat and at most two more cast members; 6 to 12 beats; 1 to 3 sets; 6 to 12 panels; one level.

## What it is not

The skill states its limits in its own description. It is not for:

- final production art;
- final production 3D assets (conceptual blockouts are supported);
- engine code;
- production game runtime implementation. Written design is supported as part of creative exploration.

It also does not draw close-up human anatomy well. The [limits page](/concept-forge/about/limits/) lists what the engine cannot do.

## Next

[Quick start](/concept-forge/start/quick-start/) runs the tools on a bundled example. [How it works](/concept-forge/start/how-it-works/) follows the pipeline step by step.
