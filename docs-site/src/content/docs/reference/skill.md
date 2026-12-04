---
title: The skill
description: "The concept-forge Claude Code skill: where it lives, when it triggers, its nine workflow steps, its limits, its reference files and its eval cases."
---

concept-forge is a Claude Code skill with a toolchain behind it. The skill tells the agent how to turn a small game idea into a pre-production pack: story, cast, sets, storyboard and levels, in one style. The scripts do the building and checking. This page lists what the skill contains. The full text is in [`SKILL.md`](https://github.com/obelaiquality/concept-forge/blob/main/.claude/skills/concept-forge/SKILL.md).

## Where it lives

```text title="Skill folder"
.claude/skills/concept-forge/
  SKILL.md        the workflow
  references/     nine guides the workflow points to
  evals/          three test cases
```

In `SKILL.md`, `FORGE` means the repository root, three folders up from the file.

## Trigger description

This is the `description` in the frontmatter of `SKILL.md`. Claude Code reads it to decide when the skill applies.

> Pre-production concept design for small games, drawn as cartoon art with the drawing-mcp tools - a story bible, character sheets (turnaround, expressions, silhouette test), set sheets, a storyboard, a beat chart and pacing graph, and a checked top-down level map - all built from one concept.json by a cached build. Use it whenever someone wants to concept, pitch, storyboard or visually design a game idea, characters, environments, levels or story beats before building, even if they only say "sketch out a game idea", "make a character sheet", "storyboard this" or "plan a level". Not for final production art, 3D assets, engine code or a written-only game design document.

## The two tracks

`style` in `concept.json` picks the track. `cartoon` is the default: flat fills, ink outlines and palette cel shadows. `realism` is a painterly semi-realism for grounded games. It changes the cast sheets, the set data, the level metrics, the rubric and the review loop. The skill tells the agent to read `references/realism.md` before the brief for a realism concept, and to use `scripts/lib/kit-real.mjs` for the art.

## The nine steps

The skill asks the agent to copy this checklist into its reply and tick it as it goes.

| Step | Name | What happens |
|---|---|---|
| 1 | Brief | A one-page story bible in `concept.json`: logline, tone, loop, cast, beats. With a one-line idea, the agent invents the rest and lists its choices. |
| 2 | Style lock | A palette of named colours with `_shade` partners, one light direction, line weight. |
| 3 | Check | `node scripts/check.mjs <dir>` passes with 0 errors before any drawing. |
| 4 | Characters | A front view per cast member, then the other views and expressions. |
| 5 | Sets | Key art per set. |
| 6 | Panels | Storyboard panels composed from the character and set PNGs. |
| 7 | Generate and build | `gen.mjs`, then `forge.mjs build`. |
| 8 | Review | `metrics.mjs` gates, read every page, score with `critique.mjs`, fix the two weakest criteria, rebuild. At most 3 rounds, 4 for realism. |
| 9 | Play review | Two blind player critics (a target player and a genre fan) play a first session on the level grid and score the whole pack for fun. Fix the two lowest criteria in the existing data. At most 2 rounds. |
| 10 | Present | List the sheets with one line each and the critique report. State which criteria still score under 4, and what each player persona said would make them quit. |

Step 8 includes one rule that the project learned from its first packs: the author's own scores are not evidence of a pass. Before reporting a pass, the agent runs an independent critic that sees only the page PNGs and the rubric, and logs that round with `--by critic`. When subagents do the fixes, the orchestrator looks at each changed PNG before the critics run. See the [rubrics page](/concept-forge/reference/rubrics/).

## Size rules

The skill keeps packs small.

| Part | Size |
|---|---|
| Cast | 1 hero, 1 threat, at most 2 more. `check.mjs` allows 1 to 4. |
| Beats | 6 to 12 |
| Sets | 1 to 3 |
| Panels | 6 to 12 |
| Levels | 1 for a brief. `check.mjs` requires at least 1. |
| Palette | 6 to 18 named colours |
| Story props | 3 or more |

For a narrow request, such as only a character sheet or only a level plan, the skill sets `scope` to the sections needed. The check and the generators skip the rest. See [concept.json](/concept-forge/reference/concept-json/#scope).

## Limits

- Original ideas only. The skill does not draw existing franchises, their characters or a living artist's signature style, even when asked "in the style of". It offers an original take that keeps the mood.
- No real brands, logos or real people.
- Cartoon concept art is about clarity. Cut detail before you add it.
- Facts about drawing-mcp that bite: `draw_text` `y` is the top of the text. A canvas has at most 32 layers. `fill` without `referenceLayer` floods the canvas.
- Not for final production art, 3D assets, engine code or a written-only game design document.

The realism guide adds an honest limit: drawing-mcp paints a stylised, painterly semi-realism. It is strong on environments, machines, hard surfaces and light, and weak on close-range human anatomy and skin. The skill tells the agent to say so in every pitch.

## Reference files

All are in `.claude/skills/concept-forge/references/`.

| File | What it holds |
|---|---|
| `story.md` | How to pick a structure and tie the story to the core loop, with the hero, environmental storytelling and a one-page check. |
| `characters.md` | Shape language, silhouette, assets planned from the storyboard, files, canvas and baseline, turnaround, expressions, pose, done-when list. |
| `sets.md` | Rules for set key art (mood, planes, landmark, story props), build order, done-when list. |
| `storyboard.md` | Board rules, panel scenes, readability and thumbnails first. |
| `drawing-recipes.md` | The tested layer stack, flat parts, outline, crescent shadow, highlights, faces, hair and leaves, backgrounds, composing, text, pitfalls and a self-check. |
| `level-design.md` | The grid legend, the four-zone teaching structure, gates, paths, risk and landmarks, how to read the solver. |
| `critique-rubric.md` | The 10-criterion cartoon rubric and the scoring protocol. |
| `critique-rubric-realism.md` | The 12-criterion realism rubric, the v2 page types and the consistency check. |
| `realism.md` | The realism track: what the engine can and cannot paint, deliverables, the light setup, recipes, layer budget, pitfalls and the review loop. |

## Eval cases

`evals/` holds three cases. Each has a `case.yaml` (the expected outcome), a `prompt.md` (the user request) and a `graders/` folder of checks. Each prompt allows up to 120 turns and 3600 seconds, and the tools Read, Glob, Grep, Skill, Write, Edit and Bash.

| Case | Prompt asks for | Graders check |
|---|---|---|
| `character-sheet` | A character sheet for a grumpy cactus who runs a desert water shop, saved to `./cactus-keeper`. | Two or more transparent views. Three or more expressions listed in `concept.json`. A generated `sheet-<id>.png`. The front view or neutral expression reads as grumpy, with a distinct silhouette hook. |
| `full-pack-from-one-liner` | A full concept from one line about a lighthouse keeper's cat, saved to `./lighthouse-cat`. | `check.mjs` reports 0 errors. The level has one `S` and one `G` and a critical path. A hero front view and a set key art drawn by scene files. `board.png`, `beats.png` and a `level-*.png` from the build. The hero's flaw or need ties to the loop verb and the twist beat reuses it. `critique.jsonl` has a scored round for at least two assets. |
| `level-plan-only` | The first level of a stealth game about a kid stealing back a pie, saved to `./pie-heist`. | No level errors from `check.mjs`. Four zones with the steps `ki`, `sho`, `ten` and `ketsu`. A generated level sheet with a red critical path and a legend. The notes or zone labels explain how the first zone teaches sneaking safely. |
