---
name: concept-forge
description: Pre-production concept design for small games, drawn as cartoon art with the drawing-mcp tools - a story bible, character sheets (turnaround, expressions, silhouette test), set sheets, a storyboard, a beat chart and pacing graph, and a checked top-down level map - all built from one concept.json by a cached build. Use it whenever someone wants to concept, pitch, storyboard or visually design a game idea, characters, environments, levels or story beats before building, even if they only say "sketch out a game idea", "make a character sheet", "storyboard this" or "plan a level". Not for final production art, 3D assets, engine code or a written-only game design document.
---

# concept-forge

Turn a small game idea into a coherent pre-production pack: story, cast, sets, storyboard and levels, in one cartoon style, before anyone builds anything. The pack is data plus drawing scripts, so every image rebuilds the same way, and validators catch story and level design faults that a picture hides.

`FORGE` below is the repository root: three folders up from this file (`<FORGE>/.claude/skills/concept-forge/SKILL.md`).

## Why it works this way

- **Data first.** Story, beats, storyboard and level grids live in `concept.json`. Generators draw the beat chart, board, sheets and level map from it, so one edit updates every page, and `check.mjs` can prove the level is solvable.
- **Draw scripts, not pixels.** Hand-drawn art (characters, sets, panels) is a `*.scene.json` list of drawing-mcp tool calls. It is diffable, it rebuilds the same every time, and a reviewer can point at the step that is wrong.
- **Assets compose.** A character view is drawn once as a transparent PNG. Panels and sheets load it. The build orders scenes by those links and skips what did not change.
- **Look, then fix.** Every render gets read back as an image and scored against a rubric. The score log shows the improvement from round to round.

## Two styles

`concept.json` `"style"` picks the track. **cartoon** (the default) is flat fills, ink outlines and palette cel shadows. **realism** is a painterly semi-realism for grounded games: lit form, materials, atmosphere and measured level metrics. For realism, read `references/realism.md` before the brief: it says what the engine paints well (environments, machines, hard surfaces, light) and what it does not (close-up human anatomy), and it changes the cast sheets, the set data, the level metrics, the rubric (`references/critique-rubric-realism.md`) and the review loop (automatic gates first, then a blind critic, up to 4 rounds). Use `FORGE/scripts/lib/kit-real.mjs` (API in `FORGE/docs/KIT-REAL.md`) for realism art.

## Workflow

Copy this checklist into your reply and tick it as you go.

```
- [ ] 1 Brief: one-page story bible in concept.json (logline, tone, loop, cast, beats)
- [ ] 2 Style lock: palette (6-18 named colours), light direction, line weight
- [ ] 3 Check: node FORGE/scripts/check.mjs <dir> passes with 0 errors
- [ ] 4 Characters: front view per cast member, then other views and expressions
- [ ] 5 Sets: key art per set
- [ ] 6 Panels: storyboard panels composed from character + set PNGs
- [ ] 7 Generate + build: gen.mjs, then forge.mjs build
- [ ] 8 Review: metrics.mjs gates, read every page, score with critique.mjs, fix the two weakest criteria, rebuild (max 3 rounds; realism 4)
- [ ] 9 Play review: two blind player critics score the whole pack for fun; fix the two lowest (max 2 rounds)
- [ ] 10 Present: list the sheets with one line each and the critique report
```

### 1 Brief

Make a folder `examples/<concept-id>/` (or wherever the user wants) with `concept.json`. Read `FORGE/docs/CONCEPT-SPEC.md` for the schema, and `references/story.md` for how to make the story earn its place. Keep it small: 1 hero, 1 threat, at most 2 more; 6-12 beats; 1-3 sets; 6-12 panels; 1 level.

For a narrow request (only a character sheet, only a level plan), set `"scope"` to the sections you need (for example `["cast"]` or `["levels"]`) and fill only those, plus the palette. The check and the generators skip the rest.

The two ideas that make a small game story good:
- The hero's story verb is the core-loop verb. If the hero "shares", the loop rewards sharing.
- The twist beat reuses the verb the player already learned in a new way, and forces the hero's flaw against their need.

If the user gave only a one-line idea, invent the rest, state your choices in one short list, and carry on. Do not stop to ask unless the idea is ambiguous about genre or audience.

### 2 Style lock

Pick the palette by the tone words: name every colour, and give each main colour a `<name>_shade` partner (`moss` and `moss_shade`): hue-shifted, cooler and more saturated, not only darker. Shadows are painted in that exact colour, so the art stays on palette. Include `paper` and `ink` (warm near-black, never `#000000`). 6-18 names. One light direction for all art. This is what makes 30 separate drawings read as one game.

### 3 Check

```bash
node FORGE/scripts/check.mjs examples/<concept-id>
```

Fix every ERROR before you draw. Level errors are design faults (an unreachable goal, a key behind its own lock, a gate the player can skip). Read `references/level-design.md` for the grid legend and the rules.

### 4-6 Draw

Read `references/drawing-recipes.md` before the first scene: it has the tested layer stack, the flat-part, outline and crescent-shadow recipes, faces, and the pitfalls that silently hide layers. Then read the matching guide:

| Drawing | Guide | Output |
|---|---|---|
| Character views, expressions, poses | `references/characters.md` | transparent PNG, one per view |
| Set key art | `references/sets.md` | 1280x720 opaque PNG |
| Storyboard panels | `references/storyboard.md` | 960x540 PNG that loads character and set PNGs |

Scene file pattern (paths resolve from the scene file's folder):

```json
{
  "canvas": { "width": 512, "height": 640 },
  "steps": [
    { "tool": "add_layer", "name": "body" },
    { "tool": "draw_gradient", "layer": "body", "shape": "ellipse", "cx": 256, "cy": 420, "rx": 150, "ry": 140, "color": "#7bbf5a" },
    { "tool": "view_canvas", "saveAs": "../views/mossy-front.png" }
  ],
  "save": { "png": "../out/mossy-front.png" }
}
```

Run one scene while you draw it, and read the image it makes:

```bash
node FORGE/scripts/forge.mjs run examples/<id>/characters/mossy/front.scene.json --force
```

Real scenes run to hundreds of steps, so do not type them by hand. Write a small `build.mjs` per folder (`characters/<id>/build.mjs`, `sets/build.mjs`, `panels/build.mjs`) that uses `FORGE/scripts/lib/kit.mjs` (API in `FORGE/docs/KIT.md`) to write the scene JSON, then run it. The kit gives you parts with the right layer order and palette crescent shadows, resampled smooth shapes, stars, drops, vines, speech bubbles and sprite placement. The build script is the source; the scene JSON it writes is the reviewable output. Start every build script with `usePalette(concept.palette)`, or the kit's default colours leak into your scenes.

Shared parts can also go in a `*.steps.json` file (`{ "steps": [...] }`) included with `{ "use": "parts/body.steps.json", "dx": 0, "dy": 0, "s": 1 }`; with `s` other than 1, pin the baseline with `dx = 256*(1-s)`, `dy = 600*(1-s)`. Read the runner's header comment for the other step keys (`above`/`below` on `add_layer`, `placeholder` on `load_image`, `saveAs` on `view_canvas`).

### 7 Generate and build

```bash
node FORGE/scripts/gen.mjs examples/<concept-id>
node FORGE/scripts/forge.mjs build examples/<concept-id>
```

`gen.mjs` writes `gen/*.scene.json` (level map, beat chart, board, character sheets, set sheets). Never edit those by hand; change `concept.json` and generate again. `build` runs every scene in dependency order, in parallel, and caches by content hash. A missing asset shows as a labelled grey box, so you can review the board layout early.

### 8 Review loop

First run the automatic gates: `node FORGE/scripts/metrics.mjs concept <dir>` (add `--strict` for realism). They measure value grouping, the squint test, palette fit and, for realism, depth haze, focal contrast and edges, warm/cool split and flat fill. Fix a failed gate before you score. Then score the composed pages, not the loose sprites: `sheet-<cast>.png`, `setsheet-<set>.png`, `board.png`, `beats.png`, `level-<id>.png`. A sprite has no labels by design; the sheet is what a builder reads. Read each page as an image, then score it with the rubric in `references/critique-rubric.md`. Fix faults in the source drawings or in `concept.json`, then rebuild the pages.

```bash
node FORGE/scripts/critique.mjs add examples/<id> --asset sheet-mossy --round 1 --by author \
  --scores '{"silhouette":4,"shape_language":4,"proportion":3,"line":4,"palette":5,"value":3,"cel_shading":4,"layout":4,"usability":3,"story":4}' \
  --notes "side view drifts in height; value groups muddy"
```

Fix the two lowest criteria, rebuild, read the image again, and score the next round. Your own scores guide the fixes, but they are not evidence of a pass: in the first packs, an author who scored 8 of 8 pages as passing got 2 of 8 from a blind critic. Before you report a pass, run an independent critic (a subagent that sees only the page PNGs and the rubric, never your scores) and log its round with `--by critic`. The report shows the author-critic gap per page. Stop at a pass (mean 4.0 or more, no criterion under 3) or after 3 rounds. Fix only what the scores name: a review round that adds new features never converges. Run `check.mjs` again at the end. When subagents do the fixes, the orchestrator looks at each changed PNG before the critics run: a fixer report is not evidence either.

### 9 Play review

The art rubric asks whether each page is well made. The play review asks whether the game would be fun: a pack can pass every page and still be a dull game. Read `references/critique-rubric-play.md` and run two blind critics, one per persona (`play-newcomer`, the target player, and `play-genre-fan`, who has played the genre to death). Each sees only the player-facing fields of `concept.json` and the `board`, `beats` and `level-*` pages, never a score or note. Each writes a first-person first session traced on the level grid, names the moment they would quit and the moment they would want more, then scores 8 criteria (`hook`, `loop_feel`, `choices`, `challenge`, `surprise`, `stakes`, `progress`, `replay`). Log each with `--asset play-<persona> --rubric play --by critic`.

Fix the two lowest criteria that both critics name, in the data that already exists (loop, beats, grid and zones, storyboard), inside the pack's scope. "No change, because ..." is a valid result. A grid or beat change regenerates pages, so run `check.mjs`, the gates and a blind art critic on every changed page again. Stop after 2 rounds.

### 10 Present

Show the user the sheets (character sheets, set sheets, board, beat chart, level map), one line each on what decision it records, and `node FORGE/scripts/critique.mjs report <dir>` (the `PLAY:` line gives the player personas). Say plainly which criteria still score under 4, and what each player persona said would make them quit.

## Limits

- Original ideas only. Do not draw existing franchises, their characters or a living artist's signature style, even when asked "in the style of". Offer an original take that keeps the mood.
- No real brands, logos or real people.
- Cartoon concept art is about clarity. Cut detail before you add it.
- drawing-mcp facts that bite: `draw_text` `y` is the top of the text; at most 32 layers per canvas (put many images on one layer by reusing its name); `fill` without `referenceLayer` floods the canvas.
