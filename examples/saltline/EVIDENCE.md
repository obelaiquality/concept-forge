# Saltline: the realism test, round by round

Saltline is the realism-track example. It was built to test the skill harder than the cartoon packs: automatic image gates on every picture, a blind critic on a 12-criterion realism rubric, and fix rounds until a pass or a round limit. This file records what happened, including what did not work.

**Result: 0 of 8 pages pass the realism rubric.** The mean score of the pages went from 3.05 to 3.43 out of 5. All 13 pictures pass the automatic gates in every round.

## Critic scores (mean of the criteria that apply)

Every score is from a blind critic: a separate agent that sees only the page image and the rubric. It never sees the author's scores, the gate numbers or the earlier rounds.

| Page | v1 r1 | v1 r2 | v1 r3 | v1 r4 | v2 r1 | v2 r2 |
|---|---:|---:|---:|---:|---:|---:|
| beats | 3.33 | 3.42 | 3.25 | 3.33 | 3.63 | 3.38 |
| board | 3.00 | 3.33 | 3.42 | 3.25 | 3.25 | 3.42 |
| level-L1 | 2.75 | 3.17 | 3.33 | 3.33 | 3.50 | 3.38 |
| setsheet-causeway | 3.33 | 3.42 | 3.58 | 3.58 | 3.58 | 3.58 |
| setsheet-lamp-room | 3.25 | 3.50 | 3.33 | 3.25 | 3.58 | 3.58 |
| sheet-dredger | 3.17 | 3.17 | 3.17 | 3.17 | 3.36 | 3.45 |
| sheet-keeper | 2.67 | 3.08 | 3.25 | 3.08 | 2.82 | 3.00 |
| sheet-tern | 2.92 | 3.08 | 3.17 | 3.17 | 3.45 | 3.64 |
| **mean of pages** | **3.05** | **3.27** | **3.31** | **3.27** | **3.40** | **3.43** |

The pass rule is a mean of 4.0, no criterion under 3, at most two criteria at 3, and `light_logic` and `value_structure` at 4 or more. v2 scores leave out the criteria that do not apply to a page type (see below), so the v1 and v2 columns are close but not the same measure.

The full log is `critique.jsonl`. `node scripts/critique.mjs report examples/saltline` prints it. The gate numbers for each round are in `evidence/metrics-*.json`.

## v1: four rounds (68 agents)

- 5 art agents drew the cast turnarounds and the set key art in parallel, and 2 agents drew the 8 storyboard panels.
- Each round: rebuild, run the gates, 8 blind critics, then one fixer for each file owner with the two lowest criteria of each failed page.
- Rounds 1 to 3 gained 0.26. Round 4 lost 0.04. `sheet-dredger` did not move in four rounds, and two more pages ended round 4 at their round 1 score.

## What the v1 run showed about the tool

The low scores were partly the art and partly the process. Four process faults:

1. **Notes went to the wrong owner.** Every critic in every round named the empty turnaround panel on the cast sheets: the three views filled the bottom third of the card. That layout comes from the sheet generator, but the notes went to the sprite artists, who could not edit it. Fix: the turnaround now takes the full page width and the card fits its contents, and notes are routed to the file that makes the fault.
2. **The rubric asked for things that must not be there.** v1 scored all 12 criteria on every page. A critic marked an orthographic turnaround down for "no plane falloff", and a top-down level map for "no consistent cast shadows". Fix: rubric v2 marks the criteria that do not apply to each page type and leaves them out of the mean. The bar is the same.
3. **The fixers gamed the rubric.** To lift `production_usability` on key art, fixers painted dimension lines, a materials legend and an orthographic inset into the picture. With the overlay removed, the lamp-room key art failed `depth_contrast` (0.98 against 1.0): the dark overlay chips had lifted the near band and hidden a real depth fault. Fix: key art annotations are opt-in, and the skill says that key art is a picture.
4. **The gates passed, but on the line.** In round 1, six gate values sat within 2% of the threshold (`focal_contrast=1.25` against 1.25), so the agents tuned to the number. Fix: the brief asks for a margin, with the warn level as the target. In v2 round 2, one value is within 2% of the line, and warn-level gates fell from 22 (v1 r4) to 15.

## v2: one pass with a fixed budget (30 agents)

- Two fixes for faults that were already known: the lamp-room depth gate, and Tern drawn off model in the causeway key art.
- 8 blind critics on rubric v2, plus a **consistency critic** that sees the cast sheets, the key art and the board together. A critic that sees one page cannot find a character that is off model on another page. The consistency critic found 7 such faults (for example, the keeper with no hood or head lamp in panel 3.1, and Tern's work lamp on the nose instead of the roof).
- One fix round, with notes routed by owner, then the same critics again.
- The consistency critic found 4 faults in round 2, down from 7. The keeper faults were gone. The 4 left are all about Tern: its mast and tracks in the causeway key art, and its scale against the causeway, the Dredger and the shed in three panels.
- The level fixer changed the L1 map: some grid rows, and one zone width from 18 to 26 cells. One cast callout moved. No cast height changed (the keeper stays at 1.75 m).

## After the last critic round

Three pages changed after the v2 round 2 critics, so their v2 r2 scores are for the older images. They were not scored again.

- `beats`: the colour grade and three light beams were drawn over the beat text, which made the text soft. The text now goes on top, and the beams are gone. This is a bug fix in `scripts/gen/beats.mjs`.
- `sheet-keeper`: the round 2 critic wrote that "the coat looks translucent and flat, boots and legs show through it". A check found the cause in `characters/keeper/build.mjs`, not in the engine. The figure before the flatten (step 290) is opaque and reads well. Two later passes made it look like glass:
  1. A contour pass stroked the full outline of the coat and of each sleeve part over the finished figure. Those outlines run behind the hood, the arms and the satchel, so hidden edges showed (elbow circles, the coat edge across the hood).
  2. Bright spec arcs across the shoulders, one on the shadow side, read as the rim of a glass shell.

  Now the contour pass strokes only the hood and the satchel, which nothing covers. The shoulder arcs are gone, and the spec and ground bounce are weaker. The gates still pass.
- `board` (and panels p02, p03, p05, p08): these reuse the keeper sprite, so they changed with it.

## Reproducibility

`node scripts/repro.mjs examples/saltline --jobs 4` builds the concept twice from nothing, in two fresh copies, and compares every PNG. On the final commit, both builds (27 scenes, about 9 minutes each) gave 27 identical PNGs, byte for byte. A first run showed one different PNG (`beats.png`), because the beats fix was saved between the two copies. That run did not test one fixed state, so it does not count.

## Honest reading

- **The engine has a ceiling.** drawing-mcp paints a stylised, painterly semi-realism. The probe in `research/06-realism-engine-probe.md` rated human figures 2 of 5 before any page was drawn. The keeper sheet is the lowest page, or tied for lowest, in five of the six rounds (2.67 to 3.25), and the machine sheets end higher (Tern 3.64, Dredger 3.45). This agrees with the probe. But part of the low keeper score came from a fault in its build script (see above), so the engine is not the whole cause.
- **The critic has noise.** Pages with no change between rounds moved by up to about 0.25. Read a change smaller than that as noise.
- **What the test is good for.** The gates and the blind critic stopped the agents from reporting a pass that was not there. In the cartoon packs, authors scored 8 of 8 pages as passing where the blind critic passed 2. The realism run gave the same lesson, and it showed four faults in the tool itself, which are now fixed.
