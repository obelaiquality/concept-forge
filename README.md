# concept-forge

**Agent-drawn pre-production for small games: story, cast, sets, storyboard and levels from one data file, through a cached build.**

**Documentation:** https://obelaiquality.github.io/concept-forge/ (guides, reference, every example page and the storyboard panels).

concept-forge is a Claude Code skill plus a small zero-dependency toolchain around [drawing-mcp](https://github.com/gogoymh/drawing-mcp), an MCP server that gives an agent a real paint app (layers, brushes, blend modes, SVG export). The skill turns a one-line game idea into a concept pack before anyone opens an engine. It has two style tracks: **cartoon** (flat cel shading, bold outlines) and **realism** (lit form, materials, atmosphere, orthographic hand-off sheets), each with its own rubric and automatic image gates.

| Output | Made by |
|---|---|
| Story bible, beats, cast, palette, storyboard spec, level grids | `concept.json` (the single source of truth) |
| Character views, expressions, poses | hand-drawn scene scripts (`*.scene.json`) |
| Set key art, storyboard panels | hand-drawn scene scripts that compose the character PNGs |
| Character sheets (turnaround, silhouette test, expressions) | generated from `concept.json` |
| Set sheets (key art, automatic 3-value study, 70/20/10 palette, story props) | generated |
| Storyboard board (shots, camera arrows, colour script) | generated |
| Beat chart and pacing graph | generated |
| One-page level sheet (critical path, zones, beats, legend) | generated, after a solver proves the level |
| Realism cast sheets (front, side, back on shared guides, metres ruler, 1.8 m figure, material callouts) | generated, `style: realism` |
| Realism set sheets (key art, value study, focal and depth-band overlay, gates table, light setup) | generated, `style: realism` |

## Living design documents

Concept Forge now supports scoped creative exploration, alternatives and native animation, plus optional embedded spatial and ability/mechanics studies. The artwork and source scene files remain authoritative. Review scores and level checks are optional aids rather than creative approval gates. See [the design studies specification](docs/DESIGN-STUDIES.md). Existing concept packs and CLI commands remain available.

## Why it is built like a build system

- **Scenes are code.** Every image is a JSON list of drawing-mcp tool calls. It diffs, it reviews, it rebuilds byte-for-byte.
- **A dependency graph.** A panel loads character and set PNGs; a board loads panels. `forge.mjs build` finds those edges, orders the scenes, runs them in parallel and skips any scene whose content hash (scene, included parts, input images, server version) did not change.
- **Validators before pixels.** `check.mjs` lints the story (beat order, pacing, board shot rules) and solves every level grid as a state search over position and keys: unreachable goals, keys behind their own locks, skippable gates and hazard-heavy routes fail the check before anything is drawn.
- **Guards for silent faults.** The runner refuses layer moves that hide paint under the background, checks the final layer stack, places new layers predictably, and draws labelled placeholders for missing assets so a board can be reviewed early.
- **Image gates before opinions.** `metrics.mjs` measures every set, panel and sprite: value grouping (multi-Otsu), a squint test, palette fit, depth contrast and haze between declared depth bands, focal contrast and edge sharpness, rule-of-thirds distance, value span and clipping, the warm/cool split between lit and shadow tones, and silhouette survival at 64 px. A failed gate is a fact; it is fixed before anyone scores the image.
- **A blind critic, not self-grading.** Each page is scored against a rubric (10 criteria for cartoon, 12 for realism) and logged to `critique.jsonl`. The pass that counts comes from a critic agent that sees only the page PNG and the rubric. The report prints the author-critic gap for each page: in the first packs, authors scored 8 of 8 pages as passing where the blind critic passed 2.
- **Reproducible.** `repro.mjs` builds a concept twice from nothing in two fresh copies and compares every PNG by hash.

## Results, as measured

Every page below was scored by a blind critic: a separate agent that sees only the page image and the rubric. The pass bar is a mean of 4.0 of 5 with no criterion under 3 (realism adds stricter rules). The open site, `site/index.html`, shows every page and its score history.

| Concept | Track | Image gates | Critic passes | Rounds |
|---|---|---|---|---|
| Mossy and the Rain Bell (pilot) | cartoon | 12/12 | 3 of 8 pages | 5 |
| Bolt & Burrow | cartoon | 13/13 | 1 of 8 pages | 5 |
| Tidy Kaiju | cartoon | 13/13 | 2 of 8 pages | 5 |
| Saltline | realism | 13/13 | 0 of 8 pages (mean 3.05 -> 3.43) | 4 + one pass after tool fixes |

The low pass counts are the point of the blind critic. The authors of the two later cartoon packs scored their own pages much higher (one team reported 8 of 8). The realism test is written up in [`examples/saltline/EVIDENCE.md`](examples/saltline/EVIDENCE.md): what the engine cannot do (human figures), and four faults it found in the tool itself (review notes sent to the wrong owner, rubric criteria that did not fit the page type, fixers that painted annotations into key art to lift a score, and pictures tuned to sit exactly on a gate threshold). All four are fixed.

**Play review.** Two blind player critics (a target player and a genre fan) also score each pack as a game. 0 of 8 personas pass in both rounds; the means moved from about 2.6 to 2.8 after data-only fixes. The main finding is a tool limit: the grid has no cell type for the object of the loop's verb. See [the results page](https://obelaiquality.github.io/concept-forge/about/results/).

Two clean builds of the same concept give byte-identical PNGs (`repro.mjs`, checked on the pilot and on Tidy Kaiju).

## Quick start

```bash
node scripts/check.mjs examples/mossy-rain-bell      # lint story + solve levels
node scripts/gen.mjs examples/mossy-rain-bell        # write generated scenes
node scripts/forge.mjs build examples                # build every scene, cached, in parallel
node scripts/metrics.mjs concept examples/saltline --strict   # automatic image gates
node scripts/critique.mjs report examples/mossy-rain-bell     # rubric rounds, author vs critic
node scripts/repro.mjs examples/tidy-kaiju           # build twice from nothing, compare PNG hashes
node scripts/gallery.mjs                             # write site/index.html, the portfolio gallery
node --test test/*.test.mjs                          # unit and mutation tests
```

Node 18 or later. No npm install. Works on macOS, Linux and Windows (text uses drawing-mcp's vector engine, so output is the same on every OS).

To use the skill in Claude Code, open this folder (the skill is at `.claude/skills/concept-forge/`), and ask for a game concept, a character sheet, a storyboard or a level plan.

## Layout

```
.claude/skills/concept-forge/   the skill: SKILL.md, references/, evals/
docs/CONCEPT-SPEC.md            concept.json schema and rules
scripts/forge.mjs               scene runner and build system
scripts/gen.mjs, scripts/gen/   generators: level sheet, beat chart, board, character and set sheets
scripts/check.mjs               story lint and level solver report
scripts/critique.mjs            rubric score log and report (cartoon and realism rubrics)
scripts/metrics.mjs             automatic image gates (scripts/lib/imgmetrics.mjs)
scripts/repro.mjs               two clean builds, PNG hash compare
scripts/gallery.mjs             static portfolio gallery (site/)
scripts/lib/kit.mjs             cartoon drawing helpers; scripts/lib/kit-real.mjs realism helpers
scripts/lib/level.mjs           grid model, solver and metric checks (metres)
examples/<concept>/             concept packs
vendor/drawing-mcp/             drawing-mcp source (MIT), pinned
research/                       the research notes the skill is built on
docs-site/                      the documentation site (Astro Starlight, GitHub Pages)
```

## drawing-mcp

`vendor/drawing-mcp` is the `src/` of [gogoymh/drawing-mcp](https://github.com/gogoymh/drawing-mcp) at commit `5979a2d` (MIT, © 2026 gogoymh; see `vendor/drawing-mcp/LICENSE`). Its examples and tests are left out. Set `FORGE_DRAWING_MCP=/path/to/server.js` to use another copy.

## Licence

MIT, see [LICENSE](LICENSE). The vendored drawing-mcp keeps its own MIT licence.
