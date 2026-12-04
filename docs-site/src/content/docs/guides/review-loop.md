---
title: The review loop
description: How a pack is reviewed - gates first, then a blind critic, then two fixes per round - and why the author's own score is not evidence.
---

This is the optional V1 rubric-based review procedure, available when a designer requests structured critique or a full-pack quality audit. It is not the default creative workflow. Human creative direction determines acceptance; technical gates and agent scores are evidence, not approval. The thresholds below describe the historical evaluation protocol.

## The order of a round

1. **Gates.** Run `node scripts/metrics.mjs concept <dir> --strict`. A failed gate is a fact. Fix it before anyone scores the image.
2. **Read the pages.** Review the composed pages, not the loose sprites: `sheet-<cast>.png`, `setsheet-<set>.png`, `board.png`, `beats.png`, `level-<id>.png`. A sprite has no labels by design. The page is what a builder reads.
3. **Blind critic.** A separate agent sees only the page PNG and the rubric. It never sees the author's scores, the gate numbers or earlier rounds. Its scores are logged with `--by critic`.
4. **Fix the two lowest criteria.** Only those two, in the file that makes the fault. Rebuild, read the new image, run the gates again. A fix that breaks a gate is not a fix.
5. **Next round**, until a pass or the round limit.

For a bounded rubric audit, fix the named faults; for creative exploration, follow the designer's requested direction and retain alternatives.

## Round limits

| Track | Rubric | Round limit | Pass rule |
|---|---|---|---|
| cartoon | 10 criteria | 3 | mean 4.0 or more, no criterion under 3 |
| realism | 12 criteria | 4 | mean 4.0 or more, none under 3, at most two at 3, and `light_logic` and `value_structure` at 4 or more |

The criteria and their 1, 3 and 5 anchors are in [Rubrics](/concept-forge/reference/rubrics/).

## Log a score

```bash
node scripts/critique.mjs add examples/<id> --asset sheet-mossy --round 1 --by critic \
  --scores '{"silhouette":4,"shape_language":4,"proportion":3,"line":4,"palette":5,"value":3,"cel_shading":4,"layout":4,"usability":3,"story":4}' \
  --notes "side view drifts in height; value groups muddy"
```

| Flag | Meaning |
|---|---|
| `--asset` | the page name without `.png` |
| `--round` | integer 1 or more |
| `--by` | `author` or `critic` |
| `--scores` | JSON with every criterion of the rubric, each an integer 1 to 5 |
| `--notes` | one sentence of evidence per weak criterion |
| `--rubric` | `cartoon`, `realism` or `play`; defaults to the concept's `style` |
| `--page-type` | `cast-sheet`, `set-sheet`, `board`, `beats` or `level`; for realism, taken from the asset name if you leave it out |

The command refuses a missing or unknown criterion and a score outside 1 to 5. New realism entries use rubric v2: criteria that do not apply to the page type are scored `null` and left out of the mean.

```bash
node scripts/critique.mjs report examples/<id>
```

The report prints each page's rounds, its latest mean and lowest criterion, PASS or FAIL, and the author-critic gap. A gap of 0.3 or more is flagged: the author score is not evidence.

## The play review: would a player have fun?

The art critics ask whether each page is well made. They do not ask whether the game would be fun, and a pack can pass every page and still be a dull game. So after the art loop, two more blind critics play the pack in their heads, each as one persona:

| Asset | Persona |
|---|---|
| `play-newcomer` | The target player: plays a few evenings a week, picked the game up from a store page, puts it down if the first minutes are slow or confusing. |
| `play-genre-fan` | Has played many games in the genre, and spots a shallow loop, a fake choice or a twist they have seen before. |

Each critic sees only what a player could know: the logline, loop, beats, storyboard and level grid from `concept.json`, and the `board`, `beats` and `level-*` pages. Before any score, it writes a first session in the first person, traced on the real grid, and names the moment it would quit and the moment it would want more. Then it scores 8 criteria: `hook`, `loop_feel`, `choices`, `challenge`, `surprise`, `stakes`, `progress` and `replay`. A pass is a mean of 4.0 or more, no criterion under 3, and `hook` and `loop_feel` at 4 or more.

```bash
node scripts/critique.mjs add examples/<id> --asset play-newcomer --round 1 --rubric play --by critic \
  --scores '{"hook":3,"loop_feel":3,"choices":2,"challenge":3,"surprise":3,"stakes":4,"progress":3,"replay":2}' \
  --notes "quit: ...; more: ..."
```

Play entries are logged under `play-<persona>`, never under a page name, so they cannot replace a page's art series in the report. The report prints them on their own `PLAY:` line.

Fixes follow the same discipline as the art loop: the two lowest criteria that both critics name, as edits to the loop, beats, grid or storyboard that already exist, inside the pack's scope. "No change, because ..." is a valid result. A changed grid or beat regenerates pages, so the gates and a blind art critic run again on every changed page. One critic's taste varies from run to run, so a change of less than 0.5 in one persona's mean is noise. The play review stops after 2 rounds.

## Why the author's score is not evidence

Your own scores guide the fixes. They do not count as a pass. In the first cartoon packs, one team scored 8 of 8 pages as passing. The blind critic passed 2 of 8. Before you report a pass, run a critic that has never seen your scores, and log its round with `--by critic`.

## Orchestrator checks

When subagents do the fixes, the orchestrator opens every changed PNG before the critics run. A fixer can report a fix that the picture does not show, or add a new fault: text under a grade, or a figure that reads as see-through. A fixer's report is not evidence either.

## Route notes to the file owner

Send each note to the owner of the file that makes the fault. In the Saltline run, every critic named the empty turnaround panel on the cast sheets, but the notes went to the sprite artists. The layout comes from the sheet generator (`scripts/gen/sheets-real.mjs`), which they could not edit.

## The consistency critic

A critic that sees one page cannot see a character that is off model on another page. In the realism track, one more critic sees the cast sheets, the set key art and the board together, and lists every place where a design, colour or scale differs. Each item is a fault for the owner of the page that differs from the cast sheet. On Saltline it found 7 such faults, then 4 after one fix round.

## Do not tune to the gate

A value that sits on a threshold (`focal_contrast=1.25` against 1.25) fails after the next small change. Leave a margin, or treat the warn level (`~`) as the target. Do not paint annotations into key art to lift a score: overlays change the gate numbers and can hide a real depth fault. See [Results and evidence](/concept-forge/about/results/) for the Saltline case.
