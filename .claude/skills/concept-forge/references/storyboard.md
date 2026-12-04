# Storyboard

## Board rules

- 6-12 panels. Each panel shows one beat, one camera, and one change from the panel before.
- Use at least one WS (wide shot) and one CU (close-up). Two panels in a row never share both the shot type and the subject.
- Numbering is `scene.shot` (`1.1`, `1.2`, `2.1`). Keep a number when you reorder panels.
- Arrows inside the frame show subject movement. Arrows outside the frame show camera movement (the board generator draws those from `camera_move`).
- Captions: 12 words or fewer. If a prop or a face could say it, cut the caption.
- The twist (`ten`) panel breaks the visual pattern of the `sho` panels: a new angle, a new colour, a close-up after wides.
- Colour script: each panel's `color` chip follows the emotional arc (calm and cool, tense and warm, release and green or gold).

Shot types: WS wide/establishing, FS full figure, MS waist up, CU face, ECU a detail (eyes, the drop), OTS over the shoulder, POV what the character sees. Angles: eye, high (looks down: small, weak), low (looks up: big, threatening), side-on (platformer view), top-down.

## Panel scenes

`panels/pNN.scene.json`, canvas 960x540, output `../out/pNN.png` (must match `storyboard.panels[].image`).

1. `load_image` the set PNG on layer `set`, framed for the shot: WS shows most of the set; MS and CU scale it up 1.5-3x and move it with negative `x`/`y` so the camera sits where the action is.
2. `load_image` each character PNG on layer `cast`, scaled to the shot: WS characters about 1/4 of the frame height; MS about the full height (cropped at the waist by placing it low); CU the head fills a third of the frame. Place by the feet: `x = cx - 256*scale`, `y = floorY - 600*scale` (or `kit.place`).
3. A ground shadow under each standing character (not under one in the air).
4. Draw the moment on top, on a layer `fx`: falling drop, motion lines, thorns, light rays, a speech bubble.
5. Optional mood shift for the panel: `adjust_layer` `temperature` or `hue` on the `set` layer only (cooler for calm, warmer for danger), so the characters stay on model.

Panels use expression and pose PNGs. If a panel needs a face that is not on the expression sheet, add the expression to the character first: the board must stay on model.

## Readability

- One focal point per panel: the subject of the panel's `action`. It is the largest, highest-contrast thing, and it is never cropped by the frame edge (crop at the waist in an MS on purpose, never through the face or the prop that matters).
- At most 3 kinds of effect in one panel (for example rain, motion lines, a star). More reads as noise at board size.
- Hazard marks are darker or more saturated than the ground they sit on.
- Text in the panel art only for a sound word, and only if it reads at board size.

## Thumbnails first

Build the board with placeholders (grey boxes) before drawing panels: `gen.mjs` then `forge.mjs build`. Check the panel order, shots and captions on that board, then draw the panels.
