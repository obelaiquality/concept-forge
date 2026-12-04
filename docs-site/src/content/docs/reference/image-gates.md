---
title: Image gates
description: "Every automatic image gate in metrics.mjs: what it measures, which images it applies to, and its cartoon and realism thresholds."
---

The image gates are numbers measured on the PNG files. A failed gate is a fact that a critic's opinion cannot override. `scripts/metrics.mjs` runs them. The measurements live in `scripts/lib/imgmetrics.mjs`. For the commands and flags see the [command line page](/concept-forge/reference/cli/#metricsmjs).

## How the measuring works

Each image is box-downsampled to at most 480 px wide and converted to CIE Lab. Pixels with alpha of 0.5 or less are ignored by the value and palette measures. A transparent sprite is composited over white for the downsample.

The style (`cartoon` or `realism`) comes from `style` in `concept.json` and picks the profile of thresholds. A cartoon image faces three gates. A realism image faces up to twelve.

:::note
The realism thresholds are proposals. The profile in `imgmetrics.mjs` says so: they start from the realism research notes, which mark them as proposals, and they are calibrated on one known good and one known bad synthetic scene in `test/imgmetrics.test.mjs`. Change a number only with a calibration note. The fail levels are looser than the stricter warn levels listed below.
:::

## Image kinds

| Kind | Which file | Notes |
|---|---|---|
| `set` | `set-<id>.png` | Uses that set's `focal` and `depth_bands` from `concept.json`. |
| `keyart` | `keyart-*.png` | Default focal search and depth bands. |
| `panel` | `pNN.png` | Default focal search and depth bands. No palette gate: a panel may carry a deliberate mood grade. |
| `sprite` | `<cast id>-front.png` | A transparent view. No depth or focal gates. |

`set`, `keyart` and `panel` are called pictures: they have depth and a focal point. A fifth kind, `sheet`, exists inside the measuring code and skips the `not_flat` gate. `metrics.mjs` never produces it in concept mode.

## The gates

A blank in a threshold column means the gate does not run for that style. "Warn" levels are realism only. A warn does not fail the image.

| Gate | Measures | Kinds | Cartoon fail | Realism fail | Realism warn |
|---|---|---|---|---|---|
| `value_groups` | Splits the lightness into 3 groups with a multi-level Otsu search. The score is between-group variance over total variance: 1.0 is three flat values, low is a muddy spread. | all | below 0.75 | below 0.8 | none |
| `squint` | The same value score at 48 px wide. | all | below 0.7 | below 0.75 | none |
| `palette` | Share of pixels farther than `dE` from every palette colour. Cartoon uses the palette plus white at `dE` 12. Realism uses `dE` 15 and also accepts any blend of two palette colours. | `set`, `keyart`, `sprite`, and only when the concept has a palette | above 0.08 | above 0.12 | none |
| `depth_contrast` | Lightness contrast (standard deviation) of the near band over that of the far band. Near should be the stronger. | pictures | | below 1.0 | below 1.25 |
| `depth_haze` | Distance of the far band's mean colour from the sky band's, over the same distance for the near band. Far planes should sit nearer the atmosphere colour. | pictures | | above 0.8 | above 0.6 |
| `focal_contrast` | Lightness contrast inside the focal window over that of the whole image. | pictures | | below 1.25 | none |
| `focal_edges` | Mean edge strength inside the focal window over that outside it. Hard edges belong at the focus. | pictures | | below 1.0 | below 1.3 |
| `focal_thirds` | Distance from the centre of the focal window to the nearest rule-of-thirds point, in image fractions. | pictures | | above 0.2 | above 0.12 |
| `value_span` | Lightness span from the 2nd to the 98th percentile, as a fraction of 100. | not `sprite` | | below 0.45 | below 0.6 |
| `clipping` | Share of pixels with lightness below 1 or above 99. | not `sprite` | | above 0.05 | above 0.02 |
| `warm_cool` | The difference in the mean Lab `b*` (yellow-blue) between the lit third and the shadow third of the pixels, each without its outer 5%. A light and shadow of one temperature scores near 0. The gate uses the absolute value. | all | | below 3 | below 6 |
| `silhouette_64px` | Overlap (intersection over union) of the alpha mask with itself after a round trip down to 64 px tall. | `sprite` | | below 0.8 | below 0.88 |
| `not_flat` | Share of pixels in perfectly flat 3 by 3 neighbourhoods, the flat digital fill look. | all except `sheet` | | above 0.45 | none |

So a cartoon set, key art or sprite runs `value_groups`, `squint` and `palette`. A cartoon panel runs the first two. The depth and focal numbers are still measured for cartoon pictures and written to `metrics.json`, but no cartoon gate uses them.

A realism set or key art runs 12 gates: `value_groups`, `squint`, `palette`, `depth_contrast`, `depth_haze`, `focal_contrast`, `focal_edges`, `focal_thirds`, `value_span`, `clipping`, `warm_cool` and `not_flat`. A realism panel runs the same without `palette`. A realism sprite runs `value_groups`, `squint`, `palette`, `warm_cool`, `silhouette_64px` and `not_flat`.

## Output marks

`metrics.mjs` prints each gate as `name=value`. A mark in front of the name shows its state.

| Mark | Meaning |
|---|---|
| `!` | The gate failed its fail level. The image fails. |
| `~` | The gate passed its fail level but missed the stricter warn level. The image can still pass. |
| none | The gate passed with room. |

An image passes when no gate carries `!`. A gate row in `metrics.json` has `name`, `ok`, `got`, `want`, and `warn: true` when the `~` mark applies.

## Depth bands

The depth gates compare three horizontal bands, given as `[y0, y1]` fractions of the image height.

| Band | Default |
|---|---|
| `far` | `[0.25, 0.45]` |
| `near` | `[0.75, 1]` |
| `sky` | `[0, 0.12]` |

The defaults suit an eye-level landscape. A set overrides them with `depth_bands` in `concept.json`. `far` and `near` go together. `sky` is optional and, for a realism set, is the horizon band that gives the atmosphere colour. Key art, panels and sprites always use the defaults in concept mode. In file mode, `--far`, `--near` and `--sky` set the bands for one image.

## Focal window

`focal` in a set is `{ x, y, w, h }` as fractions of the image. The gates `focal_contrast`, `focal_edges` and `focal_thirds` measure that window. Without it, the measure searches the image for the most contrasty window of a quarter of the width and height, and gates that. A realism set must declare both `focal` and `depth_bands` because `check.mjs` refuses it without them: see [concept.json](/concept-forge/reference/concept-json/#set). In file mode, `--focal x,y,w,h` sets it for one image.

## Reading a failure

For each failed gate, concept mode prints a second line with `got` and `want`. Fix the drawing script or the set data, rebuild, and run the gates again. A fix that breaks another gate is not a fix. The [rubrics page](/concept-forge/reference/rubrics/) shows where the gates sit in the review order: gates first, then a blind critic.
