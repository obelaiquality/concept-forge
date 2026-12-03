# Critique rubric: realism track

Use this rubric when `concept.json` has `"style": "realism"`. The cartoon rubric (`critique-rubric.md`) stays for cartoon work. Sources and reasons: `FORGE/research/07-realism-concept-practice.md`, section 6.

## Review order

Every round has three gates, in this order. Do not skip a gate because a later one looks good.

1. **Automatic gates.** `node FORGE/scripts/metrics.mjs concept <dir> --strict`. Fix every failed gate before a person or a critic looks at the image. A gate failure is a fact, not an opinion.
2. **Blind critic.** A critic that sees only the composed page and this file scores the 12 criteria (`--by critic`). The critic never sees the author's scores or the gate numbers.
3. **Author fix.** Fix the two lowest criteria only. Rebuild. Run the gates again: a fix that breaks a gate is not a fix.

Stop at a pass or after round 4. Log every round with `critique.mjs add ... --rubric realism` (the rubric defaults to the concept's style). The round-to-round deltas of the gates and the scores are the evidence of improvement.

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

Read the criteria for the page type. On a level map, `silhouette_read` is "landmarks readable", `material_fidelity` is "zone and surface notation", and `scale_metrics` is the metric validator result. Score every criterion anyway, so rounds compare.

## Evidence

Each score gets one sentence that points at something visible: "the core shadow on the left pauldron is lighter than the bounce light", not "lighting could be better". Name the problem, not the fix.
