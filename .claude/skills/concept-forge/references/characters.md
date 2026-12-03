# Characters

## Design rules

**Shape language.** Circle = friendly, soft, safe. Square = sturdy, stubborn, dependable. Triangle = sharp, fast, dangerous, clever.
- One dominant shape for more than half the body mass, plus at most one contrast shape (a round hero with a pointed hat).
- Hero and threat use different dominant shapes. A sidekick often echoes the hero's shape at a smaller size.

**Silhouette.** Filled black, the shape alone names the role and the mood.
- Give each character one hook that sticks out of the outline: a sprout, a tail, a hat, a tool.
- No two cast members may share an outline. Vary height, width and the hook.
- Keep arms and props clear of the body in the main pose so they read.
- Detail that vanishes in the silhouette is decoration, not identity.

**Proportion (heads tall).** Mascot or chibi 1.5-3, cartoon hero 3-4, cartoon adult 5-6. Fewer heads = younger, cuter, funnier. Spread the cast on purpose (hero 1.5, threat 3, support 1). Oversize the head, hands and feet; shrink the torso.

**Flaw made visible.** The flaw from the story bible shows in the design: a hero who will not let go holds the drop in both arms; a greedy baron wears price tags.

## Plan the assets from the storyboard

Before you draw, read every storyboard panel's `action` and list the pose or expression each one needs (catch, pour, run, tap a jar). Add those to `cast[].poses` / `expressions` in `concept.json`. A panel without a fitting sprite gets faked, and faked poses go off model.

- Draw a held prop (the drop, a lantern, a jar) as its own part, so a no-prop variant costs one line. The story often needs the moment before the character holds it.
- Do not bake the ground shadow into the sprite. Sheets and panels add it under the feet (`kit.place` does), so a jumping or flying sprite carries no stray shadow.

## Value

A character separates from both the paper and its set: at least one dark value (the shade colour or ink) on every main part. A pale character (a cloud, a ghost) needs a darker shade tier and a full ink line. Feet and body are different values.

## Files

```
characters/<id>/
  parts/body.steps.json      the body at the canonical position (shared by every view and expression)
  parts/face-<expr>.steps.json
  front.scene.json           -> ../../out/<id>-front.png
  side.scene.json            -> ../../out/<id>-side.png
  back.scene.json            -> ../../out/<id>-back.png
  expr-<name>.scene.json     body + face-<name>  -> ../../out/<id>-<name>.png
  pose-<name>.scene.json     -> ../../out/<id>-<name>.png
```

The paths in `concept.json` (`cast[].views`, `expressions`, `poses`) must match the `save.png` of these scenes.

## Canvas and baseline

- Canvas 512 wide x 640 tall, no `background` (transparent), so the PNG composes onto sets and sheets.
- Feet (or the bottom of the body) on the baseline y = 600 in every view. Character height = `height_px` in `concept.json` (for example 300), measured from the baseline to the top of the silhouette including the hook (sprout, hat) and excluding the outline. The top is at y = 600 - height_px. Centre on x = 256.
- The sheet generator scales every view by the same factor and draws the head-count ruler from `height_px` and `head_count`. A view that drifts in height shows up at once.

## Turnaround on a budget

Cartoon characters built from ellipses and smooth polygons turn well:
- **Front:** symmetric. Give mirrored shapes mirrored coordinates around x = 256. (`set_symmetry` mirrors only `stroke` and `erase`, not `draw_gradient` shapes; turn it off with `mode: "off"`.)
- **Side:** keep the same heights (head top, eye line, hand, foot). Squash width to about 60-70%, move the face to the facing side, show one eye, one arm in front.
- **Back:** front silhouette, no face; show the hook from behind (the sprout, the hat brim, the tail).
- **3/4** is optional: shift the face 15-20% toward one side and show the far arm smaller.

Draw the front first, run it, read it, fix it. Copy its parts for the other views.

## Expressions

Make at least 3, from the face table in `drawing-recipes.md` section 6. Same head and body construction; the face changes, plus one body cue per expression (the sprout droops, the arms rise, the body leans or shrinks). Give each expression a visible cause where you can (a sweat drop, a Z, a little spark). One scene per expression, each including the same body parts.

## Pose

One action pose that sells the core verb (carry, swing, dash). Lean the whole body in the direction of motion. Add a ground shadow and 2-3 motion lines.

## Done when

- The front reads as the character at a glance, and its hook is visible.
- Silhouette distinct from the rest of the cast.
- Views share the baseline and the height marks within 3%.
- Expressions differ clearly when viewed small.
- Only palette colours; one light direction; outline thicker than interior lines.
