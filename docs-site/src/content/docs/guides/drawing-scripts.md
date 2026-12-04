---
title: Drawing scripts
description: How the art is made. A build.mjs per character, set and panel writes scene JSON with the cartoon or realism kit, under a 32-layer limit and the forge guards.
---

Every picture in a pack is a scene: a JSON list of drawing-mcp tool calls. Nobody writes hundreds of steps by hand, so a folder keeps one `build.mjs` that regenerates its scene files. The JSON is a build product. The script is the source.

## The scene file

A scene is `{ canvas, steps, save }`. `forge.mjs` runs the steps in order against a drawing-mcp server, then writes the outputs named in `save`.

```json
{
  "canvas": { "width": 512, "height": 640 },
  "steps": [
    { "use": "parts/body.steps.json" },
    { "use": "parts/face-neutral.steps.json" }
  ],
  "save": { "png": "../../out/drizzle-front.png" }
}
```

Each step is one tool call, `{ "tool": "stroke", ... }`. The runner adds these step forms:

| Step | Effect |
|---|---|
| `{ "use": "parts/hero.steps.json", "dx": 0, "dy": 0, "s": 1 }` | Inlines the steps of another file. `dx`, `dy` and `s` move and scale every coordinate in them (points, x and y, shapes, sizes). |
| `{ "use": "...", "prefix": "b-" }` | Also renames the layers of the inlined part, so two copies of a part can live in one scene. |
| `{ "tool": "load_image", "path": "...", "placeholder": true, ... }` | Loads a PNG made by another scene. With `placeholder: true` and a missing file, the runner draws a labelled grey box and warns, so a board can be reviewed early. |
| `{ "tool": "view_canvas", ..., "saveAs": "views/check.png" }` | Keeps a view image for review. |
| `{ "note": "any text" }` | Ignored. A comment. |

A scene that loads a PNG depends on the scene that saves it. The build orders scenes by those edges. See [How it works](/concept-forge/start/how-it-works/).

## Canvas sizes

| Asset | Canvas | Notes |
|---|---|---|
| Character sprite | 512 x 640, transparent | Centre x 256, baseline y 600. No `background`, so the PNG composes onto sets and sheets. |
| Set key art, cartoon | 1280 x 720 | Drawn once. Panels reuse it by framing parts of it. |
| Set key art, realism | 1920 x 1080 | One story beat, one light setup. |
| Storyboard panel | 960 x 540 | Saves to the path in `storyboard.panels[].image`. |

## The cartoon kit

`scripts/lib/kit.mjs` returns plain steps. The full API is in [`docs/KIT.md`](https://github.com/obelaiquality/concept-forge/blob/main/docs/KIT.md).

- **`usePalette(concept.palette)`** is the first line of every build script for a concept other than the pilot. The kit draws outlines, paper and stars from `P`, which starts as the pilot's palette. Without the call, those defaults leak off-palette colours.
- **Shapes:** `ellipse`, `rrect`, `poly`, `smoothPoly`, `lens`, `crescent`, `teardrop` and others, as plain descriptors. Repeat a vertex for a sharp corner.
- **`part(name, shapes, opts)`** builds one material from the bottom up: an ink outline layer, the fill, a clipped shade layer that leaves a crescent when the shape is erased toward the light, and an optional clipped highlight.
- **`Scene(w, h, { background, save, name })`** collects steps and counts layers. It warns once past 28. `writeScene(path)` writes the file only when its text changed, which keeps cache keys stable.
- **Props:** `star`, `ribbon`, `vine`, `cloudPuff`, `motionLines`, `speechBubble`, `groundShadow` and more.
- **`place(png, { cx, floorY, scale, layer })`** puts a 512 x 640 sprite so its feet land on `(cx, floorY)`: `x = cx - 256*scale`, `y = floorY - 600*scale`.

The pilot's Drizzle script shows the pattern. It builds shapes, wraps them in `part()`, writes each body and face to a `parts/*.steps.json` file, then writes scenes that `use` those parts. From `examples/mossy-rain-bell/characters/drizzle/build.mjs`, with lines left out:

```js
import { P, Scene, part, ellipse as E, poly, fill, stroke, addLayer, star } from '../../../../scripts/lib/kit.mjs';

const earPart = (shapes) => part('dz-ears', shapes, { color: P.sky_shade, ow: 7 });

const parts = (file, steps) => new Scene(0, 0, { name: file }).push(steps).writeSteps(join(HERE, 'parts', file + '.steps.json'));
parts('body', body);
const scene = (file, face, png, use = {}, extra = []) => new Scene(512, 640, { name: file, save: `../../out/${png}.png` })
  .use('parts/body.steps.json', use).use(`parts/face-${face}.steps.json`, use).push(extra).writeScene(join(HERE, file));
scene('front.scene.json', 'neutral', 'drizzle-front');
scene('expr-happy.scene.json', 'happy', 'drizzle-happy', { dy: -26 }, spark);   // bounces up
```

Run `node build.mjs` in the folder, then `node scripts/forge.mjs build <dir>`. The happy and scared expressions reuse the same body part with a different `dx`, `dy` and `s`.

A panel script loads the set and character PNGs. This line from `examples/mossy-rain-bell/panels/build.mjs` frames the set, then places a sprite by its feet:

```js
const st = [L('set'), img(S + 'set-sky-garden.png', 'set', -60, -40, 1088, 612), ...shadowE('shadow', cx, fy + 4, 70, 9), L('cast'), place(S + 'mossy-reach.png', { cx, floorY: fy, scale: sc }), L('fx')];
```

## The realism kit

`scripts/lib/kit-real.mjs` sits on the cartoon kit and emits steps for the realism recipes. The full API is in [`docs/KIT-REAL.md`](https://github.com/obelaiquality/concept-forge/blob/main/docs/KIT-REAL.md). Its main parts:

| Helper | Use |
|---|---|
| `LayerBudget` | Charges every `add_layer` against the cap. It throws before the step is made if a layer would pass 32. `flatten()` merges all layers and resets the count. |
| `litForm`, `litBox`, `metal` | Lit forms: a 7-stop gradient clipped to a polygon, a box in 3/4 view with three faces, banded metal with streaks. |
| `castShadow`, `occlusion`, `bounce`, `rimLight`, `specular` | Shadow and light layers that sit on top of a form. |
| `sky`, `plane`, `mist`, `shafts`, `dust` | Atmosphere: far planes each with a mist band, light shafts, dust. |
| `human`, `scaleFigure` | A simple 7.5-head figure for use at one sixth of the frame height or smaller, and a flat 1.8 m silhouette. `human` is not for close-ups. |
| `sidecar` | Turns pixel windows into the fractions that `concept.json` wants for `set.focal` and `set.depth_bands`. |

```js
import * as K from '../../scripts/lib/kit-real.mjs';
const b = new K.LayerBudget();
const steps = [
  ...K.sky({ y1: 520, stops: [{offset:0,color:'#33426e'},{offset:1,color:'#f6c48f'}], budget: b }),
  ...K.litForm({ layer: 'ball', points: K.circlePts(400, 600, 80), light: [100, 300], base: '#c0875c', budget: b }),
  ...b.flatten(), ...K.grain({ budget: b }), ...K.vignette({ budget: b }),
];
K.realScene(1920, 1080, { save: 'out/x.png' }).push(steps).writeScene('x.scene.json');
```

The helpers assume a layer order, bottom to top: sky and floor, far planes with mist, cast shadows, the subject form with its clipped layers, details and rim light, shafts and dust, then a merge, grain and vignette. Clipped layers clip to the nearest unclipped layer below, so put bounce, texture and rim directly after the form.

## The 32-layer limit

The engine allows 32 layers, and the Background counts as one. The guides in the skill set a budget per asset:

| Drawing | Budget |
|---|---|
| Character | 24 layers |
| Set | 28 layers |
| Panel | 20 layers |

A cartoon `part` costs 3 to 4 layers, so put same-colour shapes in one part and draw thin limbs as one `stroke`. The cartoon `Scene` warns past 28 layers. In realism, flatten with `LayerBudget` after each finished subject. You cannot edit the lower layers afterwards.

## Forge guards

The runner stops or warns on faults that would otherwise ship unseen:

- `move_layer` to the bottom is an error, because the layer would sit under the Background. Use `below: "<part layer>"`.
- A layer under the Background after the run is an error.
- More than 28 layers in the final stack is a warning.
- New layers are placed on top, or exactly above or below the layer you name.
- A missing `placeholder` image is drawn as a labelled grey box, and the run warns.

The [image gates](/concept-forge/reference/image-gates/) then measure the finished PNG.
