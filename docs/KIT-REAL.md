# Kit (realism): `scripts/lib/kit-real.mjs`

Helpers that emit drawing-mcp steps for the realism recipes in `.claude/skills/concept-forge/references/realism.md`, so art scripts stay short. They sit on `kit.mjs` (`Scene`, `poly`, `fill`, `stroke`, `pyRandom`, `writeJson` are imported, not copied). Every helper returns an array of plain steps; spread them into a list, then write it with a `Scene`. Zero dependencies.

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
`realScene` is a `Scene` with its own 28-layer warning off (merges reset the count, the `LayerBudget` is the guard).

## Layer order the helpers assume (bottom to top)
1. sky or wall, floor, one faint glow (`sky`, `vGradient`)
2. far planes, each followed by its mist band (`plane`, `mist`)
3. cast shadows and occlusion, `multiply` (`castShadow`, `occlusion`)
4. subject form (`litForm`, `litBox`, `metal`), then its clipped layers: planes, bounce (`screen`), texture (`soft_light` or `overlay`)
5. details, rim light (`screen`), specular
6. shafts and dust
7. `merge_layers all`, grain, vignette

Clipped layers (`clipToBelow`) clip to the nearest unclipped layer below, so put bounce, texture and rim directly after the form. `litBox` takes `bounce` as an option so it lands before the bevel layer (a normal layer would become the clip base).

## Budget rule
The engine allows 32 layers and the Background counts as 1. `new LayerBudget(cap = 32)` starts at 1. Pass `budget: b` to any helper; each `add_layer` it emits is charged, and the helper throws `LayerBudget: adding layer "x" would make 33 layers, over the cap of 32` before the step is made. `b.flatten()` returns `[merge_layers all]` and resets the count to 1. Flatten after each finished subject; the lower layers cannot be edited afterwards. `b.count`, `b.remaining` show the state. Typical costs: `litForm` 1, `litBox` 2 to 4, `metal` 1 to 3, `castShadow` 2, `occlusion` 1, `bounce` 1, `paintTexture` 1, `plane` 1, `mist` 1, `human` 4 (+3 with `shadow`).

## Geometry
| Helper | Gives |
|---|---|
| `circlePts(cx,cy,r,n=96)`, `ellipsePts(cx,cy,rx,ry,n,rot)` | dense outline (never use `shape:'ellipse'` for an off-centre light) |
| `roundedBoxPts(x,y,w,h,r)` | rounded rectangle outline |
| `capsulePts(a,b,ra,rb)` | tapered capsule between two cap centres |
| `extrudedBox({x,baseY,w,h,d:[dx,dy],taper})` | `{front, side, top, outline}`: a box in 3/4 view as 3 polygons; `taper` insets the top (a tower); `dx<0` shows the left face |
| `shadowHull(footprint, [vx,vy])` | convex hull of a footprint and the same swept by a vector: a prism's ground shadow |
| `bbox`, `pointInPoly`, `scalePts`, `shiftPts`, `rand(seed)` | small utilities (`rand` is a float source on kit's `pyRandom`) |

Colour: `mix(a,b,t)`, `lighten`, `darken`, `hex`. Gradients: `hGradient({layer,x0,x1,y,stops,points})` sets `y1 = y0` (otherwise a horizontal gradient turns diagonal); `vGradient({layer,y0,y1,stops,points})`.

## Forms
```js
K.litForm({ layer:'ball', points: K.circlePts(400,600,80), light:[100,300], base:'#c0875c', key:'#ffe2bd', fill:'#4a5a86' })
```
`litForm` is the 7-stop polygon-clipped gradient: highlight 0, light .18, halftone .40-.58, terminator .70, core .80 (darkest, cooler, more saturated), lift 1.0. Give `base` and the rest is derived from `key` (light colour) and `fill` (shadow-side colour), or pass `shade`, `highlight`, `core`. `mode`: `'radial'` (default for round forms), `'linear'` (cylinders, limbs: axis along the light direction), `'auto'` (linear when aspect > 2.2). With `local:true` the light point is moved to 0.75 R from the form toward the scene light, so a small form far from the sun still gets a full ramp. `create:false` draws into an existing layer.

```js
K.litBox({ layer:'hull', box:{x:842,baseY:800,w:106,h:50,d:[150,98],taper:6}, light:[260,500], base:'#9a9c7a',
  streaks:180, seed:12, bounce:{ at:[900,810], r:150, color:'#c98a64' } })
```
`litBox` fills the three faces, each with a flat-ish gradient by its angle to the light (top lightest, the face turned from the light darkest), optional brushed `streaks`, optional `bounce`, and bevel highlight strokes on the lit edges (`bevel:false` to skip).

```js
K.metal({ layer:'barrel', points: K.capsulePts([0,0],[80,-50],6), axis:'v', base:'#7c8290', streaks:400, seed:3 })
```
Banded linear gradient (`bands`: stops, `[offset,color]` pairs, colours, or a count) + 1 px pen streaks on a clipped `overlay` layer + a hard spec strip. `axis:'h'` bands vary across x with `y1 = y0`, streaks run vertically.

```js
K.castShadow({ points: K.shadowHull(foot,[215,52]), contact:[900,800], name:'veh-cast' })   // far blur 22 below, near blur 6 above
K.occlusion({ points: K.ellipsePts(900,800,60,8,24), blur: 6 })
K.bounce({ layer:'b', points, at:[900,810], r:120, color:'#c87850', opacity:0.5 })      // screen, clipToBelow, alpha-stop radial
K.specular({ at:[300,260], rx:12, ry:6 })
K.rimLight({ layer:'rim', points, side:'left', color:'#ffd9a8' })                     // strokes the edges facing 'left'|'right'|'top'|'bottom'|[dx,dy]
```

## Texture and finish
```js
K.paintTexture({ layer:'paint', region: points, strokes:120, seed:1, sizes:[7,16], angle:-0.58 })  // grey oil/dry_brush on soft_light, along angle (radians)
K.grain({ opacity: 0.15 })        // overlay grain; above 0.2 it is film noise
K.vignette({ opacity: 0.7, w:1920, h:1080 })   // multiply radial
```

## Atmosphere
```js
K.sky({ y1: 520, stops, glow:{ at:[260,500], r:700 } })
K.plane({ name:'far', points: K.ridge({ y:492, amp:16, seed:1, width:1920 }), top:'#d7a9a4', bottom:'#ecc19b', blur:3, rim:{color:'#ffd9a8'} })
K.mist({ name:'far-mist', y:486, h:90, color:'#f3c296', opacity:0.5 })
K.shafts({ from:[300,470], to:[[1000,20],[1100,1000]], intensity:0.4, radius:[150,200], blur:14 })
K.dust({ area:{x:400,y:560,width:900,height:420}, count:110 })
```
Far planes are light, low in contrast and close to the horizon colour; give each plane its own value step. `ridge` is seeded, so the same call gives the same polygon.

## People
```js
K.human({ cx:660, floorY:892, height_px:142, pose:'walk', hood:false, light:[260,500],
  palette:{ coat:'#7d5c42', trousers:'#2b303c', skin:'#c3926f' }, shadow:{ dir:[0.97,0.22], len:1.2 } })
K.scaleFigure({ x:200, floorY:900, px_per_m:80 })   // flat 1.8 m silhouette, one layer
```
`human` is a simple 7.5-head figure (head = height / 7.5) of lit capsules on 4 layers (`-legs`, `-coat`, `-skin`, `-top`), plus 3 shadow layers with `shadow`. Use it at 1/6 of frame height or smaller; it is not for close-ups.

## Sidecar
`K.sidecar({ focal:[x,y,w,h], depth_bands:{far:[y0,y1], near:[y0,y1], sky:[y0,y1]}, w, h })` turns pixel windows into the fractions `concept.json` wants (`set.focal`, `set.depth_bands`; `sky` is the horizon band, the atmosphere colour). Print it from the build script and paste it.

## Proof
`sandbox/kit-real/demo.mjs` (gitignored) builds a 1920x1080 dusk causeway from these helpers alone: `node sandbox/kit-real/demo.mjs && node scripts/forge.mjs run sandbox/kit-real/demo.scene.json --force`.
