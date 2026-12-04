---
title: The review loop
description: How a pack is reviewed - gates first, then a blind critic, then two fixes per round - and why the author's own score is not evidence.
---

A pack is not finished when it builds. It is finished when the automatic gates pass and an independent critic passes every page, or when the round limit is reached. This page describes that loop and the commands behind it.

## The order of a round

1. **Gates.** Run `node scripts/metrics.mjs concept <dir> --strict`. A failed gate is a fact. Fix it before anyone scores the image.
2. **Read the pages.** Review the composed pages, not the loose sprites: `sheet-<cast>.png`, `setsheet-<set>.png`, `board.png`, `beats.png`, `level-<id>.png`. A sprite has no labels by design. The page is what a builder reads.
3. **Blind critic.** A separate agent sees only the page PNG and the rubric. It never sees the author's scores, the gate numbers or earlier rounds. Its scores are logged with `--by critic`.
4. **Fix the two lowest criteria.** Only those two, in the file that makes the fault. Rebuild, read the new image, run the gates again. A fix that breaks a gate is not a fix.
5. **Next round**, until a pass or the round limit.

Fix only what the scores name. A review round that adds new features never converges.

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
| `--rubric` | `cartoon` or `realism`; defaults to the concept's `style` |
| `--page-type` | `cast-sheet`, `set-sheet`, `board`, `beats` or `level`; for realism, taken from the asset name if you leave it out |

The command refuses a missing or unknown criterion and a score outside 1 to 5. New realism entries use rubric v2: criteria that do not apply to the page type are scored `null` and left out of the mean.

```bash
node scripts/critique.mjs report examples/<id>
```

The report prints each page's rounds, its latest mean and lowest criterion, PASS or FAIL, and the author-critic gap. A gap of 0.3 or more is flagged: the author score is not evidence.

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
