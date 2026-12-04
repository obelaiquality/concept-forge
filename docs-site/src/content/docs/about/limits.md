---
title: Known limits
description: What concept-forge does not do well, stated plainly - the realism ceiling, critic noise, uncalibrated gates, build time and tool quirks.
---

These limits are known and measured where a measurement exists.

## Realism ceiling

- drawing-mcp paints a stylised, painterly semi-realism. It is not photorealism.
- Human figures are weak at close range. The engine probe rated a standing figure 2 of 5: a well-lit mannequin without anatomy planes. Machines, vehicles, environments and light rate 4 of 5.
- **No realism page passes.** Saltline scores 0 of 8 pages, with the page mean going from 3.05 to 3.43 against a bar of 4.0. See [Results and evidence](/concept-forge/about/results/).
- The cartoon track does better (3 of 8, 1 of 8 and 2 of 8 pages pass), but most pages still fail the blind critic.
- No pack passes the play review. The level grid has no cell type for the object of the loop's verb (a seed, a jar, a boat, a lantern), so a level sheet cannot show the thing the player acts on.

## The critic is noisy

Pages with no change between rounds moved by up to about 0.25. A change smaller than that is noise. The critic is an agent, not an instrument, so a single score is one reading.

## The gates are proposals

The thresholds of the realism image gates started as proposals in the research notes, and were calibrated on a known good and bad pair in the unit tests. They are not universal numbers. A gate pass says the measure is inside the line, not that the picture is good: on Saltline all 13 pictures passed every round while no page passed the critic.

## Build time

Saltline takes about 9 minutes for one clean build of 27 scenes. The build is cached by content hash, so a rebuild after a small change is shorter. `repro.mjs` builds twice from nothing, so a reproducibility check takes about twice that.

## The skill needs the whole repo

The skill lives in `.claude/skills/concept-forge/`, but the scripts (`forge.mjs`, `check.mjs`, `gen.mjs`, `metrics.mjs`, `critique.mjs`) and the kits live in `scripts/`, outside the skill folder. Copying only the skill folder does not work. Open the whole repository.

## The vendored engine

`vendor/drawing-mcp` is a pinned copy of `src/` from drawing-mcp, with one patch to the vector glyphs for `2`, `3` and `?`. See [Credits and licence](/concept-forge/about/credits/). Set `FORGE_DRAWING_MCP` to use another copy.

## drawing-mcp ignores unknown arguments

A tool call with an unknown argument succeeds and changes nothing. The probe confirmed it with `spacing`, `jitter` and `texture` on brushes. A misspelt argument therefore gives no error. Always read the PNG a scene makes.

## Scope

Original ideas only: no existing franchises, real brands or real people. The output is concept art, not final production art, 3D assets or engine code.
