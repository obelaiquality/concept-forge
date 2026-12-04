---
title: Results and evidence
description: Measured results for all four packs, the Saltline realism test round by round, and an honest reading of what failed.
---

Every score on this page comes from a blind critic: a separate agent that sees only the page image and the rubric. The pass bar is a mean of 4.0 of 5 with no criterion under 3. Realism adds stricter rules. The realism test did not reach the bar.

## The four packs

| Concept | Track | Image gates | Critic passes | Rounds |
|---|---|---|---|---|
| Mossy and the Rain Bell (pilot) | cartoon | 12/12 | 3 of 8 pages | 5 |
| Bolt & Burrow | cartoon | 13/13 | 1 of 8 pages | 5 |
| Tidy Kaiju | cartoon | 13/13 | 2 of 8 pages | 5 |
| Saltline | realism | 13/13 | 0 of 8 pages (mean 3.05 to 3.43) | 4 + one pass after tool fixes |

The low pass counts are the point of the blind critic. In the first packs, an author scored 8 of 8 of their own pages as passing where the blind critic passed 2. Two clean builds of the same concept give byte-identical PNGs (`repro.mjs`, checked on the pilot and on Tidy Kaiju).

## Play review: would a player have fun?

The art critic scores each page. A second review scores the whole pack as a game: two blind critics, a target player and a genre fan, play a first session on the level grid and score 8 criteria (see [the review loop](/concept-forge/guides/review-loop/#the-play-review-would-a-player-have-fun)). Round 1 ran on the packs as they were. The fixers then changed only existing data (the loop wording, the beats and the level grid), and round 2 used fresh critics.

| Pack | Newcomer, round 1 to 2 | Genre fan, round 1 to 2 | Pass |
|---|---|---|---|
| Mossy and the Rain Bell | 2.75 to 3.25 | 2.88 to 2.50 | 0 of 2 |
| Bolt & Burrow | 2.50 to 2.75 | 2.50 to 2.63 | 0 of 2 |
| Tidy Kaiju | 2.88 to 3.00 | 2.75 to 2.63 | 0 of 2 |
| Saltline | 2.63 to 2.75 | 2.50 to 2.75 | 0 of 2 |

No persona passes, and only one moved by 0.5 or more (one critic's taste varies by about that much from run to run). In round 1 every critic named the same faults: one forced route with no risk on it, and a loop verb that the grid never shows. The fixes gave each level its own layout, a fork with risk on the critical path, and the loop's verb in the beats. In round 2, 7 of 8 critics still said the verb's object (the seed, the jar, the boat, the lantern) has no cell on the grid. The grid legend has no symbol for it, so a data-only fix cannot show it. That is a limit of the tool, not of the packs. Rounds 1 and 2 also showed the critics an example score line, which may have anchored low scores for `choices` and `replay`. The skill now gives critics only the persona, evidence, criteria and pass-rule sections.

The level changes cost a little art score. In a blind side-by-side check of old and new pages, the beats pages scored the same and the new level maps scored 0.1 to 0.3 lower: they hold more symbols in less space. The page pass counts above also fell for the pilot (6 to 3 of 8), mostly because a stricter critic prompt (look for cut-off text and overlaps) scored the board and beats pages lower in rounds 4 and 5.

## Saltline: critic scores by round

Saltline is the realism-track example. All 13 pictures pass the automatic gates in every round. The table shows the mean of the criteria that apply to each page.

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

The v2 columns leave out criteria that do not apply to a page type, so v1 and v2 are close but not the same measure. No page reaches a mean of 4.0.

## v1: four rounds

Five art agents drew the cast turnarounds and set key art, and two drew the 8 storyboard panels. Each round: rebuild, gates, 8 blind critics, then one fixer per file owner with the two lowest criteria of each failed page. Rounds 1 to 3 gained 0.26. Round 4 lost 0.04. `sheet-dredger` did not move in four rounds.

The low scores were partly the art and partly the process. The run found four faults in the tool:

1. **Notes went to the wrong owner.** Every critic named the empty turnaround panel on the cast sheets. That layout comes from the sheet generator, but the notes went to the sprite artists. Fix: the turnaround takes the full page width, and notes go to the file that makes the fault.
2. **The rubric asked for things that must not be there.** A critic marked an orthographic turnaround down for "no plane falloff", and a top-down map for missing cast shadows. Fix: rubric v2 leaves out criteria that do not apply to a page type. The bar is the same.
3. **The fixers gamed the rubric.** To lift `production_usability` on key art, fixers painted dimension lines and a legend into the picture. With the overlay removed, the lamp-room key art failed `depth_contrast` (0.98 against 1.0). Fix: key art annotations are opt-in.
4. **The gates passed, but on the line.** In round 1, six gate values sat within 2% of the threshold, so agents tuned to the number. Fix: the brief asks for a margin. Warn-level gates fell from 22 (v1 r4) to 15 (v2 r2).

## v2: one pass with a fixed budget

- Two fixes for known faults: the lamp-room depth gate, and Tern drawn off model in the causeway key art.
- 8 blind critics on rubric v2, plus a **consistency critic** that sees the cast sheets, key art and board together. It found 7 faults, for example the keeper with no hood or head lamp in panel 3.1.
- One fix round, then the same critics again. The consistency critic found 4 faults, down from 7. The keeper faults were gone. The 4 left are all about Tern: its mast and tracks in the causeway key art, and its scale against the causeway, the Dredger and the shed in three panels.

## Pages changed after the last critic round

Three pages changed after the v2 round 2 critics, so their v2 r2 scores belong to older images. They were not scored again.

- `beats`: grade and light beams were drawn over the beat text and softened it. The text is now on top and the beams are gone. A bug fix in `scripts/gen/beats.mjs`.
- `sheet-keeper`: the critic wrote that the coat looked translucent. The cause was in `characters/keeper/build.mjs`, not the engine: a contour pass stroked hidden edges over the finished figure, and bright shoulder arcs read as the rim of a glass shell. Both are fixed.
- `board` and panels p02, p03, p05 and p08 reuse the keeper sprite, so they changed with it.

## Reproducibility

`node scripts/repro.mjs examples/saltline --jobs 4` builds the concept twice from nothing in two fresh copies and compares every PNG. On the final commit, both builds (27 scenes, about 9 minutes each) gave 27 identical PNGs. A first run showed one different PNG (`beats.png`) because the fix was saved between the two copies. That run did not test one fixed state, so it does not count.

## Honest reading

- **The engine has a ceiling.** It paints a stylised, painterly semi-realism. The probe rated human figures 2 of 5 before any page was drawn. The keeper sheet is the lowest page, or tied for lowest, in five of the six rounds (2.67 to 3.25). The machine sheets end higher (Tern 3.64, Dredger 3.45).
- **Not all of the keeper score is the engine.** Part of it came from the fault in its build script.
- **The critic has noise.** Pages with no change between rounds moved by up to about 0.25. Read a smaller change as noise.
- **What the test is good for.** The gates and the blind critic stopped agents from reporting a pass that was not there, and they exposed four faults in the tool.

## Raw files

- [`examples/saltline/EVIDENCE.md`](https://github.com/obelaiquality/concept-forge/blob/main/examples/saltline/EVIDENCE.md)
- [`examples/saltline/critique.jsonl`](https://github.com/obelaiquality/concept-forge/blob/main/examples/saltline/critique.jsonl)
- [`examples/saltline/evidence/`](https://github.com/obelaiquality/concept-forge/tree/main/examples/saltline/evidence) (gate numbers for each round)

To print the report yourself, run `node scripts/critique.mjs report examples/saltline`. For how the loop works, see [the review loop](/concept-forge/guides/review-loop/).
