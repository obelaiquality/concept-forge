# Sets (environments)

A set is a place the story happens. Draw its key art once at 1280x720; panels reuse it by framing parts of it.

## Rules

- **Mood first.** The set's three mood words and its `palette_split` (dominant 70%, secondary 20%, accent 10%) decide the picture. The most saturated colour goes on the focal point only.
- **Shape language carries safety.** Safe places are round and low. Threat places are spiky and tall. The threat's set uses the threat's shape.
- **Three planes, three values.** Far (pale, low contrast, near the sky colour, no outline), middle, near (darkest darks and lightest lights next to the focal point). The set sheet makes a 3-value study automatically: if that study is a muddle, regroup the values.
- **A landmark.** One tall, distinct shape the player can steer by (a bell tower, a tree, a lighthouse). It should be the same landmark as `L` on the level map.
- **Story props.** Each prop in `story_props` for this set is in the picture and readable: who was here, what happened, what changed. A prop tells the story so no caption has to.
- **Leave room.** Keep a clear floor area in the lower middle third where characters will stand in panels.
- **Count the split.** The sky counts toward its colour's share. A frame or border in the accent colour quickly takes more than 10%: keep accents small.
- **Layers.** One part per plane, not per object; see the budget table in `drawing-recipes.md`.

## Build order

1. Sky / back wall as 2-3 flat bands (layer `sky`). No gradient.
2. Far plane shapes (layer `far`): flat, close to the sky colour, thin or no outline, no shade layer. No blur: depth comes from value and line weight.
3. Middle plane: the landmark and the main structures, with outline and one crescent shadow each.
4. Near plane: ground, story props, foliage, with the strongest contrast.
5. Light: one hard-edged light shape (a pale wedge or pool in a palette light colour) that leads the eye to the focal point.
6. `save.png` to `../out/set-<id>.png`.

## Done when

- The mood words are readable without labels.
- The landmark stands out in the 3-value study.
- Every story prop for the set is visible.
- There is floor space for characters.
