# Critique rubric

Score the composed pages (`sheet-*`, `setsheet-*`, `board`, `beats`, `level-*`), not loose sprites or panels: those have no labels by design, and the page is what a builder reads. While you draw, use the same criteria on your sprites informally.

Score every page 1-5 on each criterion, with one sentence of evidence that points at something visible. A pass is a mean of 4.0 or more with no criterion under 3.

| Key | Criterion | 1 | 3 | 5 |
|---|---|---|---|---|
| `silhouette` | Silhouette readability | a blob, confusable | role identifiable | named at a glance, unique hook |
| `shape_language` | Shape language fit | random shapes | dominant shape visible | shapes encode personality; hero and threat contrast |
| `proportion` | Proportion and appeal | inconsistent between views | consistent, generic | deliberate head count, charming |
| `line` | Line quality and hierarchy | uniform or jittery | two weights | three clear tiers, confident contour |
| `palette` | Palette discipline | clashing, many hues | cohesive, some strays | locked palette, accent on the focal point |
| `value` | Value structure | muddy in grayscale | some separation | 3 clean value groups, focal contrast |
| `cel_shading` | Cel shading consistency | gradients, mixed light | mostly consistent | one light, clean hard shadows everywhere |
| `layout` | Sheet layout and labels | missing views or labels | core views present | complete, aligned, labelled, tidy |
| `usability` | Production usability | cannot hand off | ambiguous details | a builder could start from it |
| `story` | Story and gameplay read | purpose unclear | mood readable | beat, goal, hazard and flow obvious |

Not every criterion fits every image. For a level map, read `silhouette` as "landmarks and symbols readable" and `cel_shading` as "clean, consistent rendering". Score it anyway, so rounds compare.

## Protocol

1. Read the PNG as an image. Look at the whole, then the details (faces, labels, edges).
2. Score each criterion with its evidence sentence.
3. Log it: `node FORGE/scripts/critique.mjs add <dir> --asset <png name without .png> --round N --by author --scores '{...}' --notes "..."`.
4. Fix the two lowest criteria only. Rebuild. Read the new image before the next score: a fix you did not see is not a fix.
5. Stop at a pass or after round 3. Report what still scores under 4.

An independent critic (`--by critic`) sees only the image and this rubric, never the author's scores, so its score is a fair check on the author's.
