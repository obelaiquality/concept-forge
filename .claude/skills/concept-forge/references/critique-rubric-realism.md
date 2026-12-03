# Critique rubric: realism track

Use this rubric when `concept.json` has `"style": "realism"`. The cartoon rubric (`critique-rubric.md`) stays for cartoon work. Sources and reasons: `FORGE/research/07-realism-concept-practice.md`, section 6.

## Review order

Every round has three gates, in this order. Do not skip a gate because a later one looks good.

1. **Automatic gates.** `node FORGE/scripts/metrics.mjs concept <dir> --strict`. Fix every failed gate before a person or a critic looks at the image. A gate failure is a fact, not an opinion.
2. **Blind critic.** A critic that sees only the composed page and this file scores the 12 criteria (`--by critic`). The critic never sees the author's scores or the gate numbers.
3. **Author fix.** Fix the two lowest criteria only. Rebuild. Run the gates again: a fix that breaks a gate is not a fix.

Stop at a pass or after round 4. Log every round with `critique.mjs add ... --rubric realism` (the rubric defaults to the concept's style, and new realism entries use rubric v2, below). The round-to-round deltas of the gates and the scores are the evidence of improvement.

## Pass rule

Mean 4.0 or more, no criterion under 3, at most two criteria at 3, and `light_logic` and `value_structure` at 4 or more. These two criteria are what separate realism from cartoon work.

## Criteria (1 / 3 / 5)

| Key | Criterion | 1 | 3 | 5 |
|---|---|---|---|---|
| `silhouette_read` | Silhouette at small size | unreadable or confusable at 64 px | role identifiable, some detail lost | named at icon size, unique, distinct from the rest of the cast |
| `value_structure` | Value grouping | mid-grey mud, no groups | 3-5 groups, some floaters | clean 3-5 groups, holds in the squint test, accents deliberate |
| `focal_hierarchy` | Focal point and eye path | no focus, or two that compete | focus found, contrast or placement weak | one focus by contrast, edges and chroma, lines lead to it, no tangents |
| `light_logic` | One light setup | shadows disagree | one key light, fill and bounce vague | key, fill, bounce and cast shadows all explained by named sources |
| `form_rendering` | Form turning | flat shapes or random shading | volumes read, core shadow and bounce not consistent | planes turn; core shadow, bounce, occlusion and cast shadow on every big form |
| `material_fidelity` | Materials | all one plastic | metal and cloth differ | each material reads (metal tinted and sharp, cloth soft, wet glossy), with wear |
| `edge_control` | Hard, soft, lost edges | one uniform outline | some variety | hardest edges at the focus, softer with depth and away from it |
| `depth_atmosphere` | Planes and atmosphere | background as sharp and saturated as the front | some value separation | contrast, chroma and detail fall off with depth in steps |
| `colour_temperature` | Palette and warm/cool | clashing hues | cohesive, warm/cool pair weak | locked palette, clear warm key and cool fill (or the reverse), accent on the focus |
| `anatomy_proportion` | Figure structure | wrong or changes between views | plausible, generic | deliberate head count, landmarks right, weight shift believable |
| `scale_metrics` | Scale | no scale cue | a 1.8 m figure or scale bar, some numbers off | everything in metres, matches the level metrics |
| `production_usability` | Hand-off | a modeller could not start | ambiguous details or missing views | aligned orthographic views, numbered material callouts, dimensions |

## Page types (rubric v2)

Version 1 of this rubric scored all 12 criteria on every page. The first realism run (Saltline, 4 rounds) showed that this was wrong in two ways:
- The critic marked pages down for things that must not be there. On an orthographic turnaround it wrote "the three views sit side by side at the same sharpness and chroma with no plane falloff". On a top-down level map it wrote "the cover blocks and pools show no consistent cast shadows".
- The fixers then gamed the score. They painted dimension lines, a materials legend and an orthographic inset into the key art to lift `production_usability`. Those dark overlay chips also lifted the near-band contrast, so the overlay hid a failed `depth_contrast` gate.

Version 2 keeps the same 12 criteria and the same bar. A criterion that does not apply to the page type is scored `null` and is not in the mean. `critique.mjs add` takes the page type from the asset name (`sheet-*` cast sheet, `setsheet-*` set sheet, `board`, `beats`, `level-*`), or from `--page-type`.

| Page type | Not applied (`null`) | Read these criteria as |
|---|---|---|
| `cast-sheet` (orthographic turnaround) | `depth_atmosphere` | `focal_hierarchy`: the turnaround reads first, then the callouts. `light_logic`: one key, fill and bounce, the same on every view. `anatomy_proportion`: for a machine, structure and proportions agree between views. |
| `set-sheet` (key art, value study, light card) | none | `production_usability`: the sheet states the light setup, the scale figure and the palette. Orthographic views and material callouts are not expected on key art; do not paint them into the picture. `anatomy_proportion`: figures read as believable at the distance shown. |
| `board` (storyboard) | none | `production_usability`: shot, angle and caption are readable, and staging is clear. `scale_metrics`: character and set scale agree from panel to panel. Characters stay on model with the cast sheets. |
| `beats` (beat chart and colour script) | `form_rendering`, `material_fidelity`, `edge_control`, `anatomy_proportion` | `light_logic`: each thumbnail is lit in one way. A change of light between beats is the colour script, not a fault. |
| `level` (top-down map) | `light_logic`, `form_rendering`, `depth_atmosphere`, `anatomy_proportion` | `silhouette_read`: landmarks are readable. `material_fidelity`: zone and surface notation. `scale_metrics`: the metric validator result. `value_structure` still applies: zones, cover and route must separate in the squint test. |

The pass rule applies to the criteria that remain. `light_logic` and `value_structure` must be 4 or more on every page type where they apply.

Rubric v2 is a change to the tool, not a fifth round: its scores start a new series (`"rubric": "realism-v2"`), and the v1 series stays in `critique.jsonl` as the record. `critique.mjs report` marks the v1 series SUPERSEDED.

## Consistency check

A critic that sees one page cannot see that a character is off model in another page. After the per-page critics, one more critic sees the cast sheets, the set key art and the board together, and lists every place where a design, colour or scale differs between them. Each item is a fault for the owner of the page that differs from the cast sheet.

## Evidence

Each score gets one sentence that points at something visible: "the core shadow on the left pauldron is lighter than the bounce light", not "lighting could be better". Name the problem, not the fix.
