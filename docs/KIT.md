# Kit: `scripts/lib/kit.mjs`

The helper library that scene generators (`build.mjs` files) are written on. Hundreds of drawing steps are impractical to write by hand, so a folder keeps one `build.mjs` that regenerates its `*.scene.json` and `parts/*.steps.json`; the JSON is a build product, the script is the source. Every helper returns plain drawing-mcp steps. Zero dependencies.

```js
import { P, Scene, part, ellipse, lens, place, lean } from '../../../scripts/lib/kit.mjs';
```


**First line of every build script for a concept other than the pilot:** `usePalette(concept.palette)`. The kit helpers draw ink outlines, paper and gold stars from `P`, which starts as the pilot's palette. Without this call those defaults leak off-palette colours into the scene, and `check.mjs` lists them as warnings.

## Shapes
Shape descriptors are plain objects spread into `draw_gradient` and `erase`.

| Helper | Gives |
|---|---|
| `ellipse(cx,cy,rx,ry,rot?)`, `rrect(x,y,w,h,radius,rot?)` | ellipse, rounded rectangle |
| `poly(points, smooth=false)`, `polyRaw(points)` | polygon (`polyRaw` omits the smooth flag) |
| `smoothPoly(points,{per})` | closed Catmull-Rom curve resampled to dense points, `smooth:false`, so fill and erase match. Repeat a vertex for a sharp corner |
| `catmull(points,{closed,per,digits})`, `curve(ctrl,{n})` | the resampler, and an open curve of about n points |
| `lens(base,tip,w)`, `crescent(cx,cy,rx,ry,dx,dy)`, `teardrop(cx,cy,s,rot)` | leaf, sliver, raindrop |
| `shiftShape(shape,dx,dy)` | the same shape moved (points, centre, corner) |
| `fill(layer,shape,color,extra)`, `erase(layer,shape)`, `stroke(layer,pts,color,size,extra)` | steps |

`erase` sends polygon vertices as `points`. The engine reads `polygon ?? points`, and forge's `use` scaling (`dx dy s`) moves `points` but not `polygon`, so a placed part would otherwise erase in the wrong place.

## part()
`part(name, shapes, opts)` returns the steps for one material, bottom to top:

1. `<name>` layer with every shape filled, `<name>-ink` outline layer below it.
2. `<name>-shade`: `clipToBelow`, normal blend, whole layer filled with a palette `*_shade` colour, then the same shapes erased after moving toward the light (`off`, default `[-10,-10]`). What is left is the crescent.
3. `<name>-hi`: clipped highlight shapes (`hi: {shapes, color}`).

Options: `color`, `shade` (omit for no shade), `off`, `ow` (outline px), `outline:false`, `below`, `fullShade`, `eraseShapes`, `under` (steps drawn first on the layer, such as a stem), `shapeShade`, `shadeBlend:'multiply'`, `shadeOpacity`, `hi`.

## Scene
`new Scene(w, h, {background, save, name})` collects steps (`push`, `layer`, `use`, `part`, `hi`, `fill`), counts layers and warns once past 28. `writeScene(path)` writes `{canvas, steps, save}` as 1-space JSON and returns `false` without touching the file when the text is unchanged. `writeSteps(path,{bare})` writes a parts file. `writeJson(path, data)` is the underlying writer.

## Props and placement
`star` (ink-outlined, reads on light backgrounds), `ribbon`, `vine`, `cloudPuff`, `motionLines`, `speechBubble`, `groundShadow`, `inkOutline`, `brow`.
`place(png,{cx,floorY,scale,layer})` puts a 512x640 character sprite (x centre 256, baseline y 600) so its feet land on `(cx, floorY)`: `x = cx - 256*scale`, `y = floorY - 600*scale`. `lean(layers, deg, anchor, {dx,dy})` rotates layers together with `transform_layer`.
`pyRound` and `pyRandom(seed).randint(a,b)` reproduce Python's `round` and `random` exactly, for layouts first made in Python.

## Example
```js
// characters/sprig/build.mjs
import { P, Scene, part, ellipse, lens, groundShadow, place } from '../../../../scripts/lib/kit.mjs';
const steps = [
  ...groundShadow('ground', { cx: 256, cy: 595, rx: 120, color: P.sand_shade, opacity: 0.35 }),
  ...part('body', [ellipse(256, 460, 120, 110)], { color: P.moss, shade: P.moss_shade, ow: 6, off: [-14, -12],
    hi: { shapes: [ellipse(190, 400, 28, 13, -38)], color: P.leaf } }),
  ...part('leaf', [lens([256, 350], [330, 300], 20)], { color: P.leaf, shade: P.moss, off: [-5, -6], ow: 4 }),
];
new Scene(512, 640, { save: '../../out/sprig.png' }).push(steps).writeScene(new URL('front.scene.json', import.meta.url).pathname);
// in a panel: place('../out/sprig.png', { cx: 420, floorY: 455, scale: 0.47 })
```
Run `node build.mjs`, then `node scripts/forge.mjs build <dir>`.
