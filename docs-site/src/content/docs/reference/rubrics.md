---
title: Rubrics
description: The cartoon and realism critique rubrics, the pass rules, the rubric v2 page types, and how critique.mjs logs and reports scores.
---

A rubric scores a composed page on fixed criteria, each from 1 to 5, with one sentence of evidence that points at something visible. Two rubrics exist, one per track. `scripts/critique.mjs` stores the scores and applies the pass rule. The criteria text is in [`critique-rubric.md`](https://github.com/obelaiquality/concept-forge/blob/main/.claude/skills/concept-forge/references/critique-rubric.md) and [`critique-rubric-realism.md`](https://github.com/obelaiquality/concept-forge/blob/main/.claude/skills/concept-forge/references/critique-rubric-realism.md).

Score the composed pages, not loose sprites or panels: `sheet-<cast>`, `setsheet-<set>`, `board`, `beats` and `level-<id>`. Those pages carry the labels a builder reads.

## Cartoon rubric

Ten criteria. A pass is a mean of 4.0 or more and no criterion under 3.

| Key | Criterion | Score 1 | Score 3 | Score 5 |
|---|---|---|---|---|
| `silhouette` | Silhouette readability | a blob, confusable | role identifiable | named at a glance, unique hook |
| `shape_language` | Shape language fit | random shapes | dominant shape visible | shapes encode personality, hero and threat contrast |
| `proportion` | Proportion and appeal | inconsistent between views | consistent, generic | deliberate head count, charming |
| `line` | Line quality and hierarchy | uniform or jittery | two weights | three clear tiers, confident contour |
| `palette` | Palette discipline | clashing, many hues | cohesive, some strays | locked palette, accent on the focal point |
| `value` | Value structure | muddy in grayscale | some separation | 3 clean value groups, focal contrast |
| `cel_shading` | Cel shading consistency | gradients, mixed light | mostly consistent | one light, clean hard shadows everywhere |
| `layout` | Sheet layout and labels | missing views or labels | core views present | complete, aligned, labelled, tidy |
| `usability` | Production usability | cannot hand off | ambiguous details | a builder could start from it |
| `story` | Story and gameplay read | purpose unclear | mood readable | beat, goal, hazard and flow obvious |

Not every criterion fits every page. On a level map, read `silhouette` as "landmarks and symbols readable" and `cel_shading` as "clean, consistent rendering". Score it anyway, so the rounds compare.

## Realism rubric

Twelve criteria. A pass needs all of these:

- a mean of 4.0 or more
- no criterion under 3
- at most two criteria at 3
- `light_logic` at 4 or more
- `value_structure` at 4 or more

The last two are what separate realism from cartoon work.

| Key | Criterion | Score 1 | Score 3 | Score 5 |
|---|---|---|---|---|
| `silhouette_read` | Silhouette at small size | unreadable or confusable at 64 px | role identifiable, some detail lost | named at icon size, unique, distinct from the cast |
| `value_structure` | Value grouping | mid-grey mud, no groups | 3-5 groups, some floaters | clean 3-5 groups, holds in the squint test, accents deliberate |
| `focal_hierarchy` | Focal point and eye path | no focus, or two that compete | focus found, weak contrast or placement | one focus by contrast, edges and chroma, lines lead to it, no tangents |
| `light_logic` | One light setup | shadows disagree | one key light, vague fill and bounce | key, fill, bounce and cast shadows all explained by named sources |
| `form_rendering` | Form turning | flat shapes or random shading | volumes read, core shadow and bounce uneven | planes turn, with core shadow, bounce, occlusion and cast shadow on every big form |
| `material_fidelity` | Materials | all one plastic | metal and cloth differ | each material reads, with wear |
| `edge_control` | Hard, soft, lost edges | one uniform outline | some variety | hardest edges at the focus, softer with depth |
| `depth_atmosphere` | Planes and atmosphere | background as sharp and saturated as the front | some value separation | contrast, chroma and detail fall off with depth in steps |
| `colour_temperature` | Palette and warm/cool | clashing hues | cohesive, weak warm/cool pair | locked palette, clear warm key and cool fill or the reverse |
| `anatomy_proportion` | Figure structure | wrong or changes between views | plausible, generic | deliberate head count, landmarks right |
| `scale_metrics` | Scale | no scale cue | a 1.8 m figure or scale bar, some numbers off | everything in metres, matches the level metrics |
| `production_usability` | Hand-off | a modeller could not start | ambiguous details or missing views | aligned orthographic views, numbered material callouts, dimensions |

### Review order

Each realism round runs three gates in order.

1. The automatic [image gates](/concept-forge/reference/image-gates/): `node scripts/metrics.mjs concept <dir> --strict`. Fix every failed gate first.
2. A blind critic that sees only the composed page and the rubric scores the criteria, logged with `--by critic`. It never sees the author's scores or the gate numbers.
3. The author fixes the two lowest criteria, rebuilds, and runs the gates again.

A realism review stops at a pass or after round 4. A cartoon review stops at a pass or after round 3.

## Rubric v2 and page types

Rubric v1 scored all 12 criteria on every page. The first realism run showed two faults. The critic marked pages down for things that must not be there: no plane falloff on an orthographic turnaround, no cast shadows on a top-down level map. Then the fixers gamed the score: they painted dimension lines, a materials legend and an orthographic inset into key art to lift `production_usability`, and those dark overlay chips also lifted the near-band contrast, which hid a failed `depth_contrast` gate.

Rubric v2 keeps the 12 criteria and the same bar. A criterion that does not apply to the page type is scored `null` and left out of the mean. The pass rule then applies to the criteria that remain, and `light_logic` and `value_structure` must be 4 or more wherever they apply.

| Page type | Asset name | Scored `null` | Read these criteria as |
|---|---|---|---|
| `cast-sheet` | `sheet-*` | `depth_atmosphere` | `focal_hierarchy`: the turnaround reads first, then the callouts. `light_logic`: one key, fill and bounce, the same on every view. |
| `set-sheet` | `setsheet-*` | none | `production_usability`: the sheet states the light setup, the scale figure and the palette. Do not paint orthographic views or callouts into key art. |
| `board` | `board*` | none | `production_usability`: shot, angle and caption are readable. `scale_metrics`: character and set scale agree from panel to panel. |
| `beats` | `beats*` | `form_rendering`, `material_fidelity`, `edge_control`, `anatomy_proportion` | `light_logic`: each thumbnail is lit in one way. A change of light between beats is the colour script, not a fault. |
| `level` | `level-*` | `light_logic`, `form_rendering`, `depth_atmosphere`, `anatomy_proportion` | `silhouette_read`: landmarks are readable. `scale_metrics`: the metric validator result. `value_structure` still applies. |

## Play rubric

The play rubric scores the whole pack from a player's point of view, not one page. It is logged per persona under `play-newcomer` and `play-genre-fan`, with `--rubric play`. The [review loop](/concept-forge/guides/review-loop/#the-play-review-would-a-player-have-fun) describes the two personas and what each critic sees.

| Key | Criterion | 1 | 3 | 5 |
|---|---|---|---|---|
| `hook` | First minutes | I do not know what to do, or I do not care | I get it, it is fine | I know what to do in a minute and I want to do it again at once |
| `loop_feel` | The core verb on repeat | a chore by the third time | pleasant, same every time | it feels good every time: clear feedback, a rhythm, small variations |
| `choices` | Real decisions | one obvious path | some choices, most do not matter | trade-offs I think about: route, risk, order, timing |
| `challenge` | Difficulty and failure | flat, or unfair and slow to retry | climbs a little, failure is clear | climbs steadily; failure is fair, readable and quick to retry |
| `surprise` | Something new | I have played this many times | one fresh idea | a twist that uses the verb I learned in a way I did not expect |
| `stakes` | Why I care | no reason to act | a goal I understand | I want this outcome, and the story and the loop push the same way |
| `progress` | Reward and change | nothing changes when I succeed | rewards, but they feel small | each success changes the world or my options |
| `replay` | Mastery and return | nothing to improve | could do it faster | room for skill, a better route or a secret |

Pass rule: mean 4.0 or more, no criterion under 3, and `hook` and `loop_feel` at 4 or more. Every score cites a beat, panel, cell or zone, after a first-person first session traced on the level grid. Notes use genre terms only, never the name of a real game.

## How critique.mjs logs

`critique.mjs add` appends one JSON line to `critique.jsonl`. It validates first: the asset, an integer round of 1 or more, `by` as `author` or `critic`, every criterion present as an integer from 1 to 5, and no unknown criterion. The rubric defaults to the concept's `style`. A `realism` entry becomes `realism-v2` unless you pass `--rubric-version 1`. The page type comes from the asset name, or from `--page-type`. The [command line page](/concept-forge/reference/cli/#critiquemjs) lists every flag.

A rubric version starts its own series. The v1 series stays in `critique.jsonl` as the record.

## How critique.mjs reports

`critique.mjs report` groups entries into one series per asset and rubric. Within a series, a later line for the same round number replaces the earlier one. The pass verdict uses the latest round of the series.

| Report element | Meaning |
|---|---|
| `PASS` or `FAIL` | The pass rule of the series' rubric applied to its latest round. |
| `SUPERSEDED` | The asset has a series under another rubric with a more recent entry. For each asset, the series with the most recent timestamp is the current one. The others are kept for the record and left out of the pass count. |
| `improvement` | Latest mean minus first mean, when the series has more than one round. |
| `author vs critic` | Mean of the latest author round minus mean of the latest critic round. A gap of 0.3 or more, in either direction, adds a note: the author score is not evidence, trust the critic. |

The `null` scores of v2 are left out of every mean and minimum. The report ends with `SUMMARY: P/N assets pass` for the pages, then the pass rule of each rubric in use, then a line about the superseded series. Play entries are counted apart, on a `PLAY: P/N player personas pass` line.

The gap flag exists because the first cartoon packs showed it: an author who scored all 8 pages as passing got 2 of 8 from a blind critic. The skill therefore asks for an independent critic before any pass is reported.

## The consistency critic

A critic that sees one page cannot see that a character is off model in another. After the per-page critics, one more critic sees the cast sheets, the set key art and the board together. It lists every place where a design, colour or scale differs between them. Each item is a fault for the owner of the page that differs from the cast sheet. This step is part of the realism procedure. `critique.mjs` has no command for it.
