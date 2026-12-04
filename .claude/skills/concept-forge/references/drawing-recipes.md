# Drawing recipes for cartoon concept art (drawing-mcp)

Tested with drawing-mcp at upstream commit 5979a2d through `scripts/forge.mjs`.

Contents: 1 Layer stack · 2 Flat parts · 3 Ink outline · 4 Crescent cel shadow · 5 Highlights · 6 Faces · 7 Hair, leaves, tufts · 8 Backgrounds · 9 Composing assets · 10 Text · 11 Pitfalls · 12 Self-check

## 1 Layer stack

Build each part bottom to top. The runner puts every new layer on top, or exactly where you say with `"above"` / `"below"`.

| Layer | Settings | Holds |
|---|---|---|
| `<part>-ink` | `"below": "<part>"` | outline made by `layer_effect` |
| `<part>` | normal | flat colour shapes |
| `<part>-shade` | `clipToBelow: true`, normal blend | one hard shadow shape in the palette's `<colour>_shade` |
| `<part>-hi` | `clipToBelow: true`, `blendMode: "screen"` | one or two small highlights |
| `lines` | normal, top | interior lines: eyes, mouth, seams, folds |

A `clipToBelow` layer clips to the layer directly under it, so `shade` must sit on its part and `hi` on `shade` (they chain to the same base). One part per material keeps shadow colours right: a green body and a blue drop need separate parts.

A canvas holds at most 32 layers, and a part costs 3-4. Budget before you draw:

| Drawing | Budget | How to stay inside it |
|---|---|---|
| Character | 24 layers | Put same-colour shapes in one part. Draw thin limbs as one `stroke` with `outline` (1 layer, no separate ink). Skip the highlight layer on matte parts. |
| Set | 28 layers | One part per plane, not per object: all far shapes on `far`, all props of one colour together. Far plane: no shade layer. |
| Panel | 20 layers | All loaded images of one kind on one layer (`set`, `cast`). Effects share one `fx` layer. |

`scripts/lib/kit.mjs` builds parts in this order for you and warns past 28 layers (see `docs/KIT.md`).

## 2 Flat parts

Round forms: `draw_gradient` with a shape and one flat `color`.

```json
{ "tool": "draw_gradient", "layer": "body", "shape": "ellipse", "cx": 256, "cy": 420, "rx": 150, "ry": 140, "color": "#7bbf5a" }
```

Organic forms: a smooth polygon. Give a point twice in a row where you want a sharp corner (a leaf tip, a hat brim, a claw).

```json
{ "tool": "draw_gradient", "layer": "leaf", "shape": "polygon", "smooth": true, "color": "#c3e27f",
  "points": [[256,250],[220,200],[230,150],[256,120],[256,120],[285,150],[292,200]] }
```

Boxy forms: `rounded_rectangle` with `radius` (a robot body, a crate, a door). Plain rectangles read as clip art; give every box some radius or a tilt (`rotation`).

## 3 Ink outline

Draw the line from the part's shape, so the line always matches the fill:

```json
{ "tool": "add_layer", "name": "body-ink", "below": "body" },
{ "tool": "layer_effect", "effect": "outline", "layer": "body", "targetLayer": "body-ink", "size": 5, "color": "#3b2a25" }
```

Line weight tiers (at a 512 px character): outer contour 5-6 px, interior lines 3 px, small details 2 px. Scale with the canvas. Use the palette `ink`, never pure black. Run the outline again with `"replace": true` after you change the part.

## 4 Crescent cel shadow

The cleanest cartoon shadow: fill the clipped shade layer with the part's palette shadow colour, then erase the same shape moved toward the light. What stays is a crescent on the side away from the light.

```json
{ "tool": "add_layer", "name": "body-shade", "clipToBelow": true, "above": "body" },
{ "tool": "draw_gradient", "layer": "body-shade", "color": "#4f8f62" },
{ "tool": "erase", "layer": "body-shade", "shape": "ellipse", "cx": 240, "cy": 404, "rx": 152, "ry": 142 }
```

- Use the palette's `<colour>_shade` (hue-shifted: cooler and more saturated than the base) on a NORMAL-blend layer. This keeps every pixel on the palette. Multiply tints drift off-palette and turn grey or muddy over other hues.
- Light top-left: erase shape moved left and up. Light top-right: right and up. Move it by 8-15% of the part's size: 10 px shows nothing on a 400 px tower.
- For a polygon part, erase with `shape: "polygon"` and the shifted vertices in `points` (the same key as draw_gradient). Give it the same dense point list as the fill: `kit.mjs` resamples smooth outlines for you, so fill and erase match.
- One shadow shape per part. No airbrush: it leaves grain.

## 5 Highlights

On a `screen` layer clipped above the shade layer: one small ellipse near the light, rotated along the form.

```json
{ "tool": "add_layer", "name": "body-hi", "clipToBelow": true, "blendMode": "screen" },
{ "tool": "draw_gradient", "layer": "body-hi", "shape": "ellipse", "cx": 190, "cy": 340, "rx": 26, "ry": 14, "rotation": -30, "color": "#6b6b4a" }
```

On screen, a dark-ish colour gives a soft lift; white gives a hot shine. Use white only for glossy things (eyes, water, metal). A palette light colour (`leaf` on `moss`) at normal blend also works and stays on palette.

## 6 Faces

Cartoon faces carry the expression sheet, so build them from few shapes you can move.

- Eyes: a tall dark ellipse (`ink`), plus one big white catch-light upper-left and one tiny one lower-right. Big eyes low on the head read as young and cute.
- Brows carry most of the emotion: a short tapered `ink` stroke (`brush: "ink"`, pressure 0.4 -> 1 -> 0.4).
- Mouth: one smooth stroke. Happy = a U; worried = a small wavy line; determined = a flat line with one corner down; surprised = a small filled ellipse.
- Cheeks: a blush ellipse. On a warm base, 30-40% opacity works. On a cool base (blue, green) a translucent pink turns grey: use a palette warm colour at 0.85 opacity or solid.

| Expression | Brows | Eyes | Mouth |
|---|---|---|---|
| neutral | flat | round | short curve |
| happy | raised arcs | upper half closed (arc) | open U, small tongue |
| sad / worried | inner ends up | look down, lower lids up | small wavy line |
| angry / determined | inner ends down, steep | narrowed (cut the top with a lid shape) | flat, corner down, or gritted |
| surprised | high, far apart | small pupils, white shown | small O |
| smug | one up, one down | half lids | one-sided smirk |

Put the face on its own layers (`face`, `face-lines`) in a parts file, so expressions swap the face. Keep the head shape identical across expressions, but give each expression one body cue too (the sprout droops, the arms rise, the body leans, Drizzle shrinks): an expression that changes only the eyes reads as a duplicate on the sheet. The front view uses the neutral face, so the neutral expression must not be a pixel copy of it: give it a different arm or prop position, or leave `neutral` out of `expressions`.

## 7 Hair, leaves, tufts

A tapered lock that grows out of the shape and gets its own outline:

```json
{ "tool": "stroke", "layer": "body", "brush": "ink", "size": 22, "taper": 0, "color": "#7bbf5a",
  "outline": "#3b2a25", "outlineWidth": 4, "join": true, "points": [[250,290,1],[262,250,0.6],[280,226,0.1]] }
```

`join: true` leaves the line out where the lock overlaps the body, so it reads as one shape.

## 8 Backgrounds

Backgrounds follow the same cel rules as characters: flat shapes, hard edges, palette colours. Soft gradients and blur next to hard-edged characters break the style (the pilot critic marked every soft sky down).

- Sky: 2-3 flat horizontal bands of palette colours (light at the horizon), or one flat colour. No gradient, no blur.
- Clouds: flat shapes (a few overlapping ellipses on one layer) with a thin outline or none; one flat shade band on their underside.
- Depth in 3 planes, by value and outline weight, not blur: far (close to the sky colour, low contrast, no outline or a 1-2 px outline, no shade layer), middle (2-3 px outline, crescent shade), near (full outline, strongest contrast, the focal point). Each plane is one value group.
- Ground contact: a flat dark ellipse under each character, 25-35% opacity.
- Cast shadows: on a shade layer clipped to the ground, the object's shape squashed and moved away from the light.
- Light: hard-edged light shapes (a flat pale wedge for a sun shaft) beat soft glows. Use `draw_light` only for a magic glow or a lamp, and sparingly. On a light background `sparkle` and `ring` vanish: draw an ink-outlined star polygon instead.

## 9 Composing assets

Load a PNG made by another scene. Put all images of one kind on one layer to save layers.

```json
{ "tool": "load_image", "path": "../out/set-sky-garden.png", "layer": "set", "x": -120, "y": -60, "width": 1200, "height": 675 },
{ "tool": "load_image", "path": "../out/mossy-front.png", "layer": "cast", "x": 380, "y": 210, "width": 240, "height": 300 }
```

- Frame a panel like a camera: load the set larger than the canvas and move it with negative `x`/`y`. A close-up is the same set scaled up (past about 1.5x it goes soft: for a close-up, draw a simple flat backdrop instead).
- Place a character sprite by its feet. Sprites follow the character convention (512x640 canvas, centre x 256, baseline y 600), so for a sprite at `scale` standing at (`cx`, `floorY`): `x = cx - 256*scale`, `y = floorY - 600*scale`, `width = 512*scale`, `height = 640*scale`. `kit.place()` does this.
- Lean or tilt a loaded sprite with `transform_layer` `rotate` and an `anchor` at its feet (it works on loaded images).
- Keep aspect ratio: width/height in the same ratio as the source PNG.
- A mirrored pose is its own scene: `load_image` with `asCanvas: true`, then `transform_canvas` `flip: "horizontal"`, then save. Do not try to flip a loaded image in place.
- Draw on top for the moment: motion lines (`brush: "pen"`, 3 px, short parallel strokes behind the mover), effect shapes, a speech bubble (white rounded rectangle, ink outline, a small triangle tail).

## 10 Text

Text uses the built-in vector engine, so it renders the same on every OS. `y` is the top of the text. Fonts: `sans`, `round`, `bold`, `serif`, `mono`, `pixel`. Use `maxWidth` to wrap. Keep text off character art: labels belong on sheets.

## 11 Pitfalls

- `move_layer` with `to: "bottom"` puts the layer under the Background, where it never shows. The runner refuses it. Use `below`.
- `fill` sees only its own layer unless you pass `referenceLayer`. Without it, the bucket floods the canvas. Prefer `draw_gradient` shapes for flats.
- Duplicate layer names fail. Prefix part layers (`hero-body`, `hero-face`).
- A `set_pose_guide` stamp layer shows in the export. Delete it or hide it.
- `batch` hides detail and stops at the first error. Use plain steps in scenes: the runner names the failing step.
- Big canvases are slow to view. Check details with `view_canvas` `crop` and `scale: 2`.

## 12 Self-check before you call a drawing done

1. Fill-in-black test: would the silhouette alone tell you who this is?
2. One light direction on every part?
3. Every shadow is one hard shape, hue-shifted, inside its part?
4. Outer line thicker than inner lines? Line colour from `ink`?
5. Only palette colours?
6. Squint test: in the full image, at a glance, does the focal point still pop? The sheet generators add a silhouette strip and a value study for this.
