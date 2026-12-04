---
title: The realism track
description: What the engine can and cannot paint, which subjects to choose, the light setup, tested recipes, the layer budget and the pitfalls.
---

Set `"style": "realism"` in `concept.json` to use this track. It aims at a painterly semi-realism for grounded games: lit form, materials, atmosphere and measured level metrics. Read it with the [honest results](/concept-forge/about/results/): the one realism pack, Saltline, passes 0 of 8 pages.

## What the engine can and cannot do

drawing-mcp paints a stylised, painterly semi-realism. Say so in every pitch. The ratings come from a probe, which drew test scenes and read every output image.

| Strong (probe 4 of 5) | Fair (3 of 5) | Weak (2 to 2.5 of 5) |
|---|---|---|
| lit form with the full light family, brushed and painted metal, hard-surface machines, light shafts, value-preserving brush texture | atmosphere and depth, leather and worn cloth | human anatomy at close range, skin, rough carved stone |

The probe drew a standing man as a clean, well-lit mannequin: no anatomy planes, stiff pose, tube limbs, blob hands, a face of a few strokes.

## Choose subjects that fit

- Centre the concept on environments, machines, vehicles and props.
- Show people at middle or far distance, or as clean silhouettes against light. A close-up face or hand looks like a mannequin.
- If the brief needs a human hero sheet, draw an orthographic costume and gear sheet at 7.5 heads, with callouts. Do not claim realistic anatomy.

## Deliverables

| Page | Made by | Notes |
|---|---|---|
| Key art per set (`set-<id>.png`, 1920x1080) | `sets/build.mjs` | one story beat, one light setup, a 1.8 m human for scale |
| Set sheet | generator | key art, value study, focal and depth-band overlay, gates table, light setup |
| Cast sheets | generator | orthographic front, side and back on shared guide lines; 1.8 m figure; metres ruler; numbered material callouts |
| Storyboard, beat chart | generator | as for cartoon; panels reuse the key art |
| Level map | generator | with `metrics`: corridor, door, jump, cover and arena checks in metres |

Each set in `concept.json` declares `focal` and `depth_bands`, with `sky` as the horizon band and atmosphere colour. `check.mjs` refuses a realism set without them, because the gates measure against them.

## The light setup

Decide it before you draw, and write it in the set's notes.

- **Key light:** direction (the concept's `light`), colour temperature, hardness.
- **Fill:** the sky or the room, in the other temperature. A warm key gets a cool fill, and the reverse.
- **Bounce:** the colour of the ground or the nearest big surface.

Every form uses the same three. The `warm_cool` gate measures the split between lit and shadow mid-tones.

## Tested recipes

**Lit form.** Fill the outline as a `polygon` (a dense circle or the real outline) with a `radial` gradient centred on the light point. Use 7 stops: highlight 0, light 0.18, halftone 0.40 to 0.58, terminator 0.70, core shadow 0.80 (darkest, cooler, more saturated), lift 1.0. Do not use `shape: "ellipse"` for off-centre light: its `cx, cy` are also the shape centre.

**Shadows.** On a `multiply` layer, draw a hard polygon, then `adjust_layer blur`. Cast shadows use two layers: tight and dark near the contact (blur 6), wide and soft away from it (blur 22). Occlusion is a tight dark shape at contact (blur 5 to 8).

**Bounce.** A `screen` layer with `clipToBelow` and a radial gradient with alpha stops from the bounce colour to transparent, at opacity 0.5. Do not use `draw_light pool`: it reads as a spot.

**Metal.** A banded linear gradient with sharp light and dark bands across the form. Add about 400 one-pixel `pen` strokes along the brushing direction (white and black, opacity 0.08 to 0.36) on a clipped `overlay` layer, and a thin hard specular strip (blur 2). For a horizontal gradient set `y1` equal to `y0`, or it turns diagonal.

**Painted texture that keeps values.** Paint grey, white and black `oil` or `dry_brush` strokes (size 7 to 16, along the form) on a `soft_light` layer. Finish with a `grain` texture on an `overlay` layer at opacity 0.12 to 0.2. Colour strokes in normal blend flatten the form.

**Atmosphere.** Paint planes far to near, each with a vertical gradient. Far planes are light, low in contrast and close to the horizon colour. Near planes are darker with the strongest contrast. After each far plane, add a mist band: an alpha-stop gradient in the horizon colour plus faint `clouds`. Put light shafts on a `screen` layer as 3 to 4 `draw_light beam` calls at intensity 0.15 to 0.4. Give each plane a different value step: two planes with the same value read as one.

**Grade.** After `merge_layers all`, add grain, then a `multiply` radial vignette (opacity 0.6 to 0.8). You can add a `gradientMap` on a duplicate layer at low opacity in `color` or `soft_light` blend.

## Layer budget and order

The engine allows 32 layers, and the Background layer counts. One material costs 5 to 7 layers. Flatten with `merge_layers all` after each finished subject. You cannot edit the lower layers after a flatten, so finish them first. Keep at most 3 to 4 live subjects. Bottom to top:

1. sky or wall, floor, one faint glow
2. far planes, each with its mist band
3. cast shadows and occlusion (multiply)
4. subject form (lit radial), form planes (multiply, clipped), bounce (screen, clipped), texture (overlay or soft_light, clipped)
5. details, rim light (screen), specular
6. shafts and dust
7. flatten, grain, vignette, grade

## Pitfalls

- Unknown arguments pass silently (`spacing`, `jitter`, `texture` on brushes). Always read the PNG.
- `draw_texture` `secondaryColor` paints an opaque base. Use `color` only.
- `grain` is pixel noise. Above opacity 0.2 it looks like film noise.
- `smudge` and `blur` brushes make blocky patches. Blur a layer or a selection instead.
- Key art is a picture. Do not paint dimension lines, material legends or callout numbers into it. Scale, materials and the light setup go on the set sheet and cast sheets.
- Do not tune to a gate threshold. Leave a margin, or treat the warn level as the target.
- Send each review note to the owner of the file that makes the fault.
- The hardest edges belong at the focus. Blur far planes slightly (2 to 4 px) and keep the focal subject crisp. The `focal_edges` gate measures this.
- After a fix round, look at each changed PNG before the critics run.

Review follows the [review loop](/concept-forge/guides/review-loop/): gates, a blind critic on 12 criteria, then the two lowest fixed, for up to 4 rounds.
