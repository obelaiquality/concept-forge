# Realism track

Use this guide when `concept.json` has `"style": "realism"`. It replaces `drawing-recipes.md` for drawing and adds deliverables. The story, beat, board and level rules stay the same. Sources: `FORGE/research/06-realism-engine-probe.md` (what the engine can do, tested) and `FORGE/research/07-realism-concept-practice.md` (studio practice, rubric, gates).

## What the engine can and cannot do

drawing-mcp paints a stylised, painterly semi-realism. Be honest about this in every pitch.

| Strong (probe 4/5) | Fair (3/5) | Weak (2-2.5/5) |
|---|---|---|
| lit form with the full light family, brushed and painted metal, hard-surface machines, light shafts, value-preserving brush texture | atmosphere and depth, leather and worn cloth | human anatomy at close range, skin, rough carved stone |

So choose subjects that play to the strong column:
- Centre the concept on **environments, machines, vehicles and props**.
- Show **people at middle or far distance**, or as clean silhouettes against light. A close-up face or hand will look like a mannequin.
- If the brief needs a human hero sheet, draw it as an orthographic costume and gear sheet at 7.5 heads, with callouts. Do not claim realistic anatomy.

## Deliverables

| Page | Made by | Notes |
|---|---|---|
| Key art per set (`set-<id>.png`, 1920x1080) | `sets/build.mjs` | the keyframe: one story beat, one light setup, a 1.8 m human for scale |
| Set sheet | generator | key art, value study, colour split |
| Cast sheets | generator | orthographic front, side, back on shared guide lines; 1.8 m scale figure; numbered material callouts |
| Storyboard, beat chart | generator | as for cartoon; panels reuse the key art |
| Level map | generator | with `metrics` (corridor, door, jump, cover, arena checks in metres) |

Each set in `concept.json` declares `focal` and `depth_bands` (with `sky` as the horizon band, the atmosphere colour). `check.mjs` refuses a realism set without them, because the gates measure against them.

## The light setup

Decide it before you draw, and write it in the set's notes:
- **Key light**: direction (the concept's `light`), colour temperature, hardness.
- **Fill**: the sky or the room, the other temperature. With a warm key, the fill is cool, and the reverse.
- **Bounce**: the colour of the ground or the nearest big surface.

Every form uses the same three. The `warm_cool` gate measures the split between lit and shadow mid-tones.

## Recipes (tested in the probe)

**Lit form.** Fill the form's outline as a `polygon` (a dense circle or the real outline), with a `radial` gradient centred on the light point. Use 7 stops in this order: highlight 0, light 0.18, halftone 0.40-0.58, terminator 0.70, core shadow 0.80 (darkest, cooler, more saturated), lift 1.0. Do not use `shape: "ellipse"` for off-centre light, because its `cx, cy` are also the shape centre.

**Shadows.** On a `multiply` layer, draw a hard polygon, then `adjust_layer blur`. Cast shadows use two layers: tight and dark near the contact (blur 6), wide and soft away from it (blur 22). Occlusion is a tight dark shape at contact (blur 5-8).

**Bounce.** A `screen` layer with `clipToBelow`, and a radial gradient with alpha stops from the bounce colour to transparent, at opacity 0.5. Do not use `draw_light pool` for bounce, because it reads as a spot.

**Metal.** Use a banded linear gradient with sharp light and dark bands across the form. Add about 400 one-pixel `pen` strokes along the brushing direction (white and black, opacity 0.08-0.36) on an `overlay` clipped layer. Add a thin hard specular strip (blur 2). For a horizontal gradient set `y1` equal to `y0`, or it turns diagonal.

**Painted texture that keeps values.** Paint grey, white and black `oil` or `dry_brush` strokes (size 7-16, along the form) on a `soft_light` layer. Finish with a `grain` texture on an `overlay` layer at opacity 0.12-0.2. Do not paint colour strokes in normal blend: they flatten the form.

**Atmosphere.** Paint planes far to near. Fill each with a vertical gradient. Far planes are light, low in contrast and close to the horizon colour. Near planes are darker and have the strongest contrast. After each far plane, add a mist band: an alpha-stop gradient in the horizon colour plus faint `clouds`. Put light shafts on a `screen` layer as 3-4 `draw_light beam` calls at intensity 0.15-0.4. Make each plane a different value step: two planes with the same value read as one.

**Grade.** After `merge_layers all`, add grain, then a `multiply` radial vignette (opacity 0.6-0.8). You can add a `gradientMap` on a duplicate layer at low opacity in `color` or `soft_light` blend.

## Layer budget and order

The engine allows 32 layers, and the Background layer counts. One material costs 5-7 layers. Flatten with `merge_layers all` after each finished subject. You cannot edit the lower layers after a flatten, so finish them first. Keep at most 3-4 live subjects. Order, bottom to top:

1. sky or wall, floor, one faint glow
2. far planes, each with its mist band
3. cast shadows and occlusion (multiply)
4. subject form (lit radial), its form planes (multiply, clipped), bounce (screen, clipped), texture (overlay or soft_light, clipped)
5. details, rim light (screen), specular
6. shafts and dust
7. flatten, grain, vignette, grade

## Pitfalls

- Unknown arguments pass silently (`spacing`, `jitter`, `texture` on brushes). Always read the PNG.
- `draw_texture` `secondaryColor` paints an opaque base. Use `color` only.
- `grain` is pixel noise. Above opacity 0.2 it looks like film noise.
- `smudge` and `blur` brushes make blocky patches. Blur a layer or a selection instead.
- Key art is a picture. Do not paint dimension lines, material legends or callout numbers into it: scale, materials and the light setup go on the set sheet and the cast sheets. Overlays also change the gate numbers (dark chips raise the near-band contrast), so they can hide a real depth fault.
- Do not tune to a gate threshold. A value that sits on the line (`focal_contrast=1.25` against 1.25) fails after the next small change; leave a margin, or treat the `~` warn level as the target.
- When you route review notes to fixers, send each note to the owner of the file that makes the fault. A layout fault on a cast sheet belongs to the sheet generator (`scripts/gen/sheets-real.mjs`), not to the artist of the sprite.
- Edges: the hardest edges belong at the focus. Blur the far planes slightly (2-4 px) and keep the focal subject crisp. The `focal_edges` gate measures this.

- After a fix round, look at each changed PNG yourself before the critics run. A fixer can report a fix that the picture does not show, or add a new fault (text under a grade, a figure that reads as see-through).

## Review loop

Follow `critique-rubric-realism.md`: gates (`metrics.mjs --strict`), then a blind critic on the 12 criteria, then fix the two lowest, for up to 4 rounds. Log both the gate numbers and the scores for each round, so the improvement shows in numbers.
