# 06 Realism engine probe: what drawing-mcp can do for a higher-realism painted style

Method: read `vendor/drawing-mcp/src/{tools,canvas,procedural,pose,color}.js`, then built six test scenes in `sandbox/realism/` (gitignored), ran each with `node scripts/forge.mjs run <scene> --force`, and viewed every output PNG. Every claim marked "verified" was seen in a rendered image or measured; claims marked "source" come from reading code only. Scene generators are the `gen-*.mjs` files (JSON is the build product, as in the kit). Outputs: `sandbox/realism/out/*.png`.

## 1 Capability table

### Brushes (`select_brush`, and the same args inline on `stroke`)
Real args (the `selectBrush` destructure in tools.js): `brush, size 1-512, opacity, hardness, angle, taper, pressureOpacity, density, roughness, seed`. There is NO `spacing`, `jitter`, `texture` or width-curve arg: unknown args are accepted and silently ignored (verified: `select_brush {spacing, jitter, texture}` returned success and changed nothing). Spacing, scatter, grain, bristles and dry are fixed properties of each named brush.

| Brush | Fixed behaviour (source) | Realism use (verified in probe-sheet) |
|---|---|---|
| pen, pencil, pixel | crisp / aliased | line work only; pixel/pencil are aliased, avoid |
| ink | taper 0.6, swells mid-stroke | hair, thin organic marks, grass, fold hairlines. Good |
| brush | hardness 0.4 soft round | the workhorse for soft form shapes and shadows; hardness 0 = airbrushy, 1 = hard disc (verified) |
| oil | 9 bristles, visible streaks | broad painterly strokes; good for foliage, ground, cloth |
| dry_brush | 14 bristles, `dry` 0.6 breaks up along the stroke | rough stone, bark, worn leather edges, rim highlights. Best texture brush |
| watercolor | wetEdge 0.5, grain 0.15 | washes; reads as watercolour more than oil |
| airbrush | spray 0.45 (speckled, not smooth) | grainy soft shading; speckle is visible, not a clean gradient |
| charcoal, crayon | grain 0.7 / 0.55 | gritty texture; look drawn rather than painted |
| marker, highlighter | translucent, no overlap build-up | glazes (low use) |
| splatter, sparkle, neon, rainbow | spacing/scatter effects | splatter useful for grit and dirt; rest cartoonish |
| smudge, blur | `mode` brushes that mix the layer | dead end: produced blocky square patches at a hard edge (verified). Use `adjust_layer blur` inside a `set_selection` instead |
| eraser, soft_eraser, pixel_eraser | erase=true | `soft_eraser` feathers paint away; works (verified) |

Stroke options that work (verified): per-point pressure `[x,y,p]` drives WIDTH (ink with p 0.1/1/0.2/1 gives a clear swelling profile), `taper` 0-1, `hardness`, `pressureOpacity` (fades opacity with pressure), `smooth` (Catmull-Rom), `curve` quadratic/cubic, `closed`, `shape` (ellipse/rect/arc outlines), `outline`+`outlineWidth`+`join`, `strokes` (several paths per call), `seed` (deterministic bristles), `symmetry`. Width/opacity "curves" are therefore only the per-point pressure plus taper; there is no named curve.

### draw_gradient
Args: `type linear|radial`, `color` (flat), `from/to`, `stops[{offset,color}]` (any count; colour may be `[r,g,b,a]` so a stop can fade to transparent: verified), `x0,y0,x1,y1`, `cx,cy,r,r0`, `opacity`, `layer`, `shape` (rectangle, rounded_rectangle, ellipse, arc, polygon) with shape args. Colour is linear RGBA between stops (1024-entry LUT); no easing/falloff exponent (falloff exists only in `draw_light pool`).
Gotchas found:
- `cx,cy` are shared: for `shape:"ellipse"` they place both the shape and the radial centre, so an off-centre light on an ellipse is impossible. Use `shape:"polygon"` with a dense circle (96 pts) and set `cx,cy` to the light point (verified, this is the key trick for form shading).
- For a horizontal linear gradient give `y1` equal to `y0`. If only `x0,y0,x1` are set, `y1` defaults to the shape's bottom and the gradient goes diagonal (verified, caused a flat-looking torso).
- A polygon with `smooth:true` is a closed spline; give a vertex twice for a sharp corner.

### draw_light
`kind` pool | beam | ring | sparkle | flare. Args: `color, coreColor, intensity 0-2, blend add|screen|normal, cx,cy, radius, innerRadius, falloff 0.5-6 (pool edge softness), x0,y0,x1,y1 / points, coreWidth, taper (beam), rx,ry,thickness,startAngle,endAngle (ring), size, rays, angle, streak`. Verified: pool (smooth radial glow; add/screen/normal looked almost identical on a dark ground), beam (soft shaft with hot core, good for light shafts), ring (thin elliptical halo), flare (small, cartoon-ish). Realism use: pool = bounce/sun glow/specular bloom; beam = god rays (stack 3-4 beams at 0.15-0.4 intensity on a `screen` layer). Not clipped to a surface by itself: put it on a `clipToBelow` layer or use a selection.

### draw_texture
Kinds: clouds, watercolor, grain, wood, marble, foliage, ripples. Args: `color, secondaryColor, scale, octaves 1-6, contrast, threshold, opacity (default 0.75), seed, tileable, shape clip, layer`.
Verified: **`secondaryColor` paints an opaque base fill under the noise.** Without it the texture is alpha-varying colour over what is there. Using it on a big area (clouds with a purple secondary) hid the whole sky below. Use `color` only unless you want a base.
- clouds: soft fbm, the best general "mottle/mist/cloud/stone variation" source.
- grain: salt-and-pepper noise at the pixel scale (scale 2-3); only usable at low opacity in `overlay`/`soft_light`.
- marble: veined, reads as marble not rock; wood: strong parallel bands; ripples: concentric rings; foliage: dappled blobs (needs threshold about 0.3 to show anything); watercolor: wet blotches.

### draw_scatter
Kinds: petals, leaves, snow, rain, sparks, bubbles, stars, bokeh, dust, branch, cloud. Args: `count<=600, seed, color, colors[], size or [min,max], opacity, angle, spread, depthBlur, area{x,y,width,height}, shape clip`, branch: `from,to,forks,jag,depth,taper,glow`. Verified: dust (motes), bokeh (soft discs), branch (usable crack/vein), leaves; sparks read as thin streaks; `cloud` is a flat anime cumulus (cartoon, not for realism, use `draw_texture clouds`).

### set_pose_guide
Args: `preset`, `proportion realistic|anime|chibi`, `x,y,height,yaw,lean,crouch,headYaw,headTilt,flip, leftHand/rightHand/leftFoot/rightFoot (2-bone IK targets), stampLayer, opacity`. Returns exact 2D joints (pelvis, chest, neck, head, shoulders, elbows, hands, hips, knees, feet) and a head oval; overlay appears only in `view_canvas({guides:true})` or on a stamped blue layer. Verified (numbers): with `proportion:"realistic", height:860, y:960` the head oval is 124 px tall and feet-to-head-top is 847 px, so the guide is 6.8 heads, not 7.5; shoulders 198 px wide; arms are in a mild A-pose. Use it for joint positions and relative layout, not as the 7.5-head canon. I did not test `stampLayer` or yaw visually.

### layer_effect
`effect outline | shadow | glow`; args `layer (name or "all"), targetLayer, replace, size, blur 0-128, dx, dy, color, opacity, except[]`. Verified: glow (orange halo, nice for emissive edges) and shadow (soft drop shadow) work; shadow is a drop shadow of the alpha silhouette, so it is a cheap cast shadow only on a flat ground.

### adjust_layer
Ops: `hue, saturation, lightness, brightness, contrast, temperature, blur (0-64 px gaussian), noise (0-100, optional colorNoise), grayscale, invert, posterize 2-32, gradientMap (preset ramp name or colour array), allFrames`. No levels, no curves, no sharpen, no directional/motion blur. A call with every value at 0 errors ("Pass at least one adjustment"). Honours `set_selection` and alphaLock. Verified: blur (the way to soften shadows: draw a hard polygon on a multiply layer then blur 5-25), gradientMap (turns a grey sphere into a graded warm-to-cool one: strong grading/skin tool; presets in color.js include `skin_warm`, `skin_cool`, `stone`, `metal`, `earth`, `forest`, `sunset`, `twilight`), noise not used in final art (global, would also lift flat areas; the `grain` texture in overlay is easier to control).

### Layers and blend modes
`add_layer` / `set_layer`: `name, opacity, blendMode, alphaLock, clipToBelow, visible`. 17 modes: normal, multiply, screen, overlay, add, darken, lighten, color_dodge, color_burn, soft_light, hard_light, difference, exclusion, hue, saturation, color, luminosity. Verified in the swatches: multiply (shadows), screen (bounce, rim, shafts), overlay and soft_light (texture, painterly value strokes), clipToBelow. `clipToBelow` clips to the layer DIRECTLY below, so several clipped layers stacked on one base all clip to that base; if another layer sits between, it clips to that one instead. `set_layer` can change a layer after painting.
Other layer tools: `merge_layers` (`all:true` flattens everything: used as a checkpoint to stay under the cap), `duplicate_layer`, `move_layer` (above/below, forge also accepts `above`/`below` on add_layer), `delete_layer`.

### set_selection and erase
`set_selection`: shape (rectangle, rounded_rectangle, ellipse, polygon), `fromLayer`, `magicWand`, `feather 0-64`, `op replace|add|subtract|intersect`, `invert`, `clear`. Verified: feather 30 gives a soft-edged paint disc, feather 0 a hard one. Good for painting a form's light inside its silhouette without a clip layer. `erase`: `points|strokes|shape|all`, `eraser` (eraser, soft_eraser, pixel_eraser), `size, opacity, hardness`. Verified soft_eraser and a partial-opacity shape erase.

### transform_layer / transform_canvas
transform_layer: `dx, dy, scaleX, scaleY, flipX, flipY, rotate, anchor, wrap, opacity, fromFrame, updates[]`. Strokes are re-rendered with the original brush (crisp, no resampling blur). **No perspective and no skew** (verified: rotate + non-uniform scale gives a sheared-looking result but only affine scale/rotate). transform_canvas: flip, rotate 90s, crop, resize (scale or canvas). A flip is a handy proportion check.

### Limits (verified unless noted)
- Canvas max side 4096 (source `MAX_SIDE`; 5000 rejected).
- **32 layers including the Background layer** (the 32nd `add_layer` fails at "31 added"). `merge_layers {all:true}` mid-scene is the workaround; it flattens everything so only do it when the lower layers are finished.
- `batch` max 250 steps per call (251 rejected). The forge runner sends steps one by one, so scenes are not limited by this.
- Performance (this Mac; `timing-probe.mjs`). Per-op costs at 1024x576 / 2048x1152 / 4096x2304: radial gradient 30/60/175 ms, clouds texture 53/163/452 ms, grain texture 39/120/528 ms, blur 8 170/215/997 ms, blur 64 74/201/873 ms, gradientMap 41/100/370 ms, draw_light pool 82/72/113 ms, layer_effect shadow "all" 80/190/659 ms, save_canvas 115/379/1629 ms. A single stroke costs about 10-30 ms. Nothing is slow; whole scenes of about 600 steps took 8-24 s (run-to-run variance of about 2x on the same scene).
- Unknown args are silently ignored, so typos and invented args (`texture`, `spacing`) fail quietly. Always view the PNG.

## 2 Swatch results

All scenes use the layer recipe: backdrop, floor, cast/occlusion on `multiply` layers, form on a polygon-clipped radial gradient, effects on `screen`/`overlay`/`soft_light` layers. Steps = scene steps; time = forge-reported wall time for the final run.

| Swatch | Scene | Steps | Layers (max) | Time | Rating |
|---|---|---|---|---|---|
| a form-sphere 512x512 | `form-sphere.scene.json` | 21 | 8 | 0.4-0.6 s | 4/5 |
| b materials 1024x512 | `materials.scene.json` | 597 | 32 (flatten x3) | 9-24 s | metal 4, leather 3, stone 2.5, skin 2.5 |
| c atmosphere 1024x576 | `atmosphere.scene.json` | 541 | up to about 30 (one merge) | 8-12 s | 3/5 |
| d figure 512x1024 | `figure.scene.json` | 99 | about 12 | 1.3-1.9 s | 2/5 |
| e texture 512x512 | `texture.scene.json` | 212 | 12 | 2-2.7 s | technique 4/5 |
| capability sheet | `probe-sheet.scene.json` | 73 | 13 | 2.4 s | n/a |

### a. form-sphere (4/5)
Reads as a lit, slightly glossy clay/plastic sphere with a believable light family: light side, halftone, terminator and core shadow, warm bounce at the lower right, tight occlusion at contact, a hard-near/soft-far cast shadow, a soft-edged specular. Weakness: the gradient is circular around the light point, so the terminator is a circle rather than a true ellipse, and the specular and cast shadow are blobs, not physically exact; fine at concept scale.
Recipe (core, the rest is the same pattern):
```json
{"tool":"draw_gradient","layer":"sphere","type":"radial","cx":176,"cy":178,"r":262,"shape":"polygon","points":"<circle 96 pts at 236,250 r150>",
 "stops":[{"offset":0,"color":"#fbeed8"},{"offset":0.18,"color":"#efd6ae"},{"offset":0.40,"color":"#cfa176"},{"offset":0.58,"color":"#9a6a4e"},{"offset":0.70,"color":"#5c3a38"},{"offset":0.80,"color":"#33242e"},{"offset":1,"color":"#34283a"}]}
```
Order of the light family on the radial: highlight 0 / light 0.18 / halftone 0.40-0.58 / terminator 0.70 / core shadow 0.80 (darkest, saturated, cooler) / lift again at 1.0.
- bounce: new layer `blendMode:"screen", clipToBelow:true`; `draw_gradient radial` centred on the rim opposite the light (`cx` = sphere centre +118,+112, `r:125`), stops `[200,120,80,255] -> [150,90,66,120] -> [110,70,66,0]`, polygon-clipped to the circle, `opacity:0.5`. Soft gradient bounce worked; `draw_light pool` as bounce looked like a spot, so avoid it.
- occlusion: `multiply` layer, tight dark ellipse at contact, `adjust_layer blur 7`.
- cast shadow: TWO `multiply` polygons, a wide soft one (`blur 22`) and a tighter darker one near the contact (`blur 6`); this gives hard-near/soft-far.
- specular: small ellipse `#fffaf0` rotated -35, `blur 3`, plus `draw_light pool` radius 46, `innerRadius 4`, intensity 0.5 (add).
- backdrop light: pool radius 520 intensity 0.16 falloff 4; a 0.35 intensity pool at radius 420 showed as a visible hot spot, so keep it very faint.

### b. materials (metal 4, leather 3, stone 2.5, skin 2.5)
- Brushed metal cylinder (4): the banded horizontal linear gradient with sharp bright/dark bands is what sells metal (stops `#15181d, #6f7882, #e6edf4, #a3adb8, #555e69, #3a414a, #79828d, #2b3138, #58626d, #101216`), plus about 420 one-pixel vertical `pen` strokes of white/black at opacity 0.08-0.36 on an `overlay` `clipToBelow` layer (brushed grain), a lighter elliptical cap with its own gradient and horizontal streaks, a thin hard specular strip (blur 2), a multiply gradient toward the base. About 460 steps for the streaks. Reads clearly as brushed steel.
- Leather (3): dark brown radial form, `draw_texture clouds scale 14` in `overlay` for hide mottling, `grain` in `multiply` for pores, soft multiply fold strokes with `dry_brush` light edges on a `screen` layer, a worn-edge `dry_brush` ring, stitching via `dotted` brush with a shadow copy offset 1.5,2. Reads as stitched leather; the form is flatter than ideal and the grain is uniform, not hide-like.
- Stone (2.5): irregular smooth polygon, lit radial gradient, `soft_light` facet polygons (white / dark, blur 2), `clouds` threshold 0.55 in multiply for pits, low-opacity `grain` and `marble scale 40` in overlay, `dry_brush` strokes, a `draw_scatter branch` crack. Reads as concrete or granite, not as a rough carved boulder. Heavy overlay texture washes out the lit-to-shadow gradient, so keep texture opacities at 0.15-0.45. The first attempt (marble scale 30 + grain at 0.5) looked like a dalmatian. `foliage` moss needs threshold about 0.3.
- Skin (2.5): neck + egg head with radial light, warm red `soft_light` subsurface band (radial with alpha stops), multiply soft planes for sockets/nose/lip/chin (blur 5), cool bounce on the shadow side, `grain` pores and `clouds` mottle in soft_light, soft sheen. Reads as a clay or mannequin head, not skin: no secondary detail, hard feature strokes (ink brows, pen lids) look drawn on.
Lesson for all four: a material reads from (1) the value structure of the base gradient, (2) one or two directional texture cues, (3) the right sheen (hard bands for metal, broad soft for leather, tiny hard for stone, almost none for skin). Noise textures alone do not make a material.

### c. atmosphere (3/5)
Gradient sky (stops navy -> blue-violet -> warm horizon), a large `draw_light pool` sun glow, `clouds` textures (one normal, one `screen` for lit tops), four ridge polygons from a seeded multi-sine ridge function, each filled with a vertical gradient: far planes are light, low-contrast and close to the sky colour; near planes are darker and cooler; a `[243,194,150,0 -> 150 -> 0]` mist gradient band plus faint `clouds` after each of the first three planes; `oil`/`dry_brush` strokes at opacity 0.35 on `clipToBelow` layers for brushwork; thin `screen` rim strokes along each ridge; ink-brush conifer silhouettes (haze-tinted on the mid plane, near-black on the front); four `draw_light beam` shafts from the sun at intensity i*2.2 on a `screen` layer; `draw_scatter dust` motes; final `merge_layers all`, then `grain` overlay (opacity 0.14) and a multiply radial vignette. Depth reads clearly, mood and light are good, shafts read. Weak: planes 2 and 3 are too close in hue, the trees look like cartoon vector shapes, and ridges are smooth (the brushwork layers are subtle). Notes: `secondaryColor` on clouds killed the sky (see above); full-strength grain overlay at 0.35 looked like film noise and muddied the mid values, 0.14 is right.

### d. figure (2/5, honest)
A standing man (shirt, trousers, boots, head) of about 7.5 heads drawn with my own proportions (head 110 px, 868 px hair-to-sole), built from tapered capsule polygons (helper `limb(a,b,ra,rb)`) each filled with a gradient across its axis (offset 0 = lit side), a radial-lit egg head with soft multiply planes, folds as soft multiply strokes, dry_brush light strokes, rim light on the right, merge-all, grain, vignette. 99 steps, 1.5 s. Result: a clean, well-lit mannequin or toy-soldier figure. It reads as a man but not as a realistic one: no anatomy planes (clavicles, ribs, muscle groups), stiff A-pose, neck too long and thin, sleeves and trouser legs are tubes, hands are blobs, the face is a few strokes. The engine has no mesh or path-based anatomy tool, no lasso/clone/liquify, so realistic figures must be painted shape by shape with many form-shadow polygons (about 300+ steps for a believable torso and face). A fix I would try next: build the torso and face from 20-40 overlapping soft polygons on a `multiply` / `screen` pair per body part, use `set_pose_guide` joints (pose.json in the sandbox) for placement and `set_selection fromLayer` to keep shading inside silhouettes.
Bugs I hit: capsule cap direction (arcs drawn through the front, producing concave shoulders), the diagonal-gradient trap above, and `merge_layers all` flattening hides earlier layers from later edits.

### e. texture (technique 4/5)
Four lit blobs, same base; measured luminance inside an 80 px circle (`stats.mjs`):

| Treatment | mean | std | pixel-to-pixel HF |
|---|---|---|---|
| flat control | 123.5 | 22.1 | 0.47 |
| `grain` texture, overlay, layer opacity 0.3 (texture opacity 0.55) | 123.5 | 23.3 | 8.10 |
| normal-blend colour strokes (oil/dry_brush, 90 strokes, layer 0.5) | 122.6 | 19.4 | 2.50 |
| `soft_light` white/black/grey oil strokes + `clouds` soft_light canvas + `grain` overlay 0.2 | 128.7 | 22.4 | 5.06 |

Conclusions: (1) overlay grain keeps mean and form exactly (std +1.2) and breaks up the flat fill, but HF 8.1 is coarse: use layer opacity 0.12-0.2. (2) Colour strokes in normal blend lower the std (form contrast flattened, 19.4 vs 22.1) and look like blotchy camouflage: muddying. (3) Painterly strokes in grey values on `soft_light` keep std and the lighting, add a visible brush direction, and raise the mean by about 5: compensate with a small brightness drop or use fewer white strokes. (4) The brush textures (`oil`, `dry_brush`) only show well at size 7-16 and when strokes follow the form (tangent direction).

## 3 Recipes that worked (compact)

```json
// polygon-clipped off-centre light (form)
{"tool":"draw_gradient","layer":"form","type":"radial","cx":LX,"cy":LY,"r":R,"shape":"polygon","points":"<dense circle>","stops":"<7-stop light family>"}
// soft shadow / occlusion / cast
{"tool":"add_layer","name":"cast","blendMode":"multiply"}
{"tool":"draw_gradient","layer":"cast","shape":"polygon","points":"<hard polygon>","color":"#4a4658"}
{"tool":"adjust_layer","layer":"cast","blur":22}
// bounce / subsurface with alpha stops (clipped to the form)
{"tool":"add_layer","name":"bounce","blendMode":"screen","clipToBelow":true}
{"tool":"draw_gradient","layer":"bounce","type":"radial","cx":BX,"cy":BY,"r":125,"shape":"polygon","points":"<form outline>","stops":[{"offset":0,"color":[200,120,80,255]},{"offset":0.45,"color":[150,90,66,120]},{"offset":1,"color":[110,70,66,0]}],"opacity":0.5}
// brushed metal streaks
{"tool":"add_layer","name":"brush","blendMode":"overlay","clipToBelow":true}
{"tool":"stroke","layer":"brush","points":[[x,y0],[x,y1]],"brush":"pen","size":1,"color":"#fff","opacity":0.2}   // x 400, random lengths 40-260, white and black
// painterly texture that keeps values
{"tool":"add_layer","name":"paint","blendMode":"soft_light","opacity":0.85}
{"tool":"stroke","layer":"paint","points":[[x,y],[x2,y2]],"brush":"oil","size":10,"color":"#ffffff","opacity":0.35}   // white, black and grey, along the form tangent
{"tool":"add_layer","name":"grain","blendMode":"overlay","opacity":0.14}
{"tool":"draw_texture","layer":"grain","kind":"grain","scale":2,"color":"#000","secondaryColor":"#fff","opacity":0.5}
// atmospheric plane (repeat far to near)
{"tool":"draw_gradient","layer":"p2","type":"linear","y0":TOP,"y1":TOP+110,"shape":"polygon","points":"<ridge>","stops":[{"offset":0,"color":"#9e7f92"},{"offset":1,"color":"#cf9e88"}]}
{"tool":"draw_gradient","layer":"p2-mist","type":"linear","y0":BASE,"y1":BASE+95,"stops":[{"offset":0,"color":[243,194,150,0]},{"offset":0.6,"color":[243,194,150,150]},{"offset":1,"color":[243,194,150,0]}],"opacity":0.45}
// light shaft
{"tool":"draw_light","layer":"shafts","kind":"beam","x0":230,"y0":230,"x1":420,"y1":560,"radius":70,"coreWidth":25,"color":"#ffd49c","intensity":0.5,"blend":"add","taper":0.2}   // layer blendMode screen
// colour grade a value painting
{"tool":"adjust_layer","layer":"form","gradientMap":["#1b1226","#6a2c3c","#c47a52","#f6d9b0"]}
// stay under 32 layers
{"tool":"merge_layers","all":true}
```

## 4 Dead ends and gotchas

- Shared `cx,cy` on ellipse gradients (no off-centre radial in an ellipse): use a polygon circle.
- `y1` defaults to the shape bottom: horizontal gradients need `y1 = y0`.
- `draw_texture secondaryColor` is an opaque fill, not a second tone.
- `grain` texture is pixel noise, not paper tooth: only at low opacity in overlay.
- `smudge` and `blur` brushes produced blocky patches; `airbrush` is speckled. Soften with `adjust_layer blur` in a selection.
- `draw_light` blend modes add/screen/normal look almost the same on a dark ground; `flare` and `scatter cloud` are cartoon.
- No `spacing`, `jitter`, `texture`, curve, levels, curves, sharpen, perspective, lasso, liquify or reference-sampling: invented args pass silently.
- `adjust_layer` rejects an all-zero call.
- `clipToBelow` chains to the layer directly below only; a texture meant for one form needs `set_selection` (polygon) instead when forms share a layer.
- 32-layer cap includes the Background layer; plan flatten points. `merge_layers all` also flattens the background.
- Marble/wood/ripples textures read as their names (stone, wood, water rings), not as generic rough material; for rock use `clouds` pits + `dry_brush`.
- set_pose_guide "realistic" is 6.8 heads at the head-oval measure.

## 5 Recommended realism layer stack (bottom to top)

1. `bg` plain gradient wall/sky + floor, one faint `draw_light pool` (intensity <= 0.2).
2. Far-plane forms, each plane fills with a vertical value gradient; mist band layer after each plane (alpha-stop gradient + faint `clouds`).
3. `cast` (multiply, blurred hard polygon) then `occlusion` (multiply, tight, blur 5-8). Two cast layers for hard-near/soft-far.
4. Subject form layers: one base layer per material using the off-centre radial light family (polygon circle).
5. `<part>-planes` (multiply, clipToBelow): soft polygons for form shadows (sockets, under-chin, folds), blur 3-5.
6. `<part>-sss` or `bounce` (soft_light / screen, clipToBelow, alpha-stop radial).
7. `<part>-tex` (overlay or soft_light, clipToBelow): `clouds` mottle (scale 14-34, opacity 0.3), directional streaks (pen, 1 px) or `dry_brush` strokes; keep opacities 0.15-0.45.
8. `<part>-detail`: stitching, cracks, brows (normal), kept thin.
9. `edge-light` (screen): thin `dry_brush`/`brush` rim along the lit edge, cool rim on the shadow edge.
10. `spec` (normal/add): hard small highlight with `blur 2-3`, size per material; omit on skin and stone.
11. Atmosphere on top: `shafts` (screen beams), `motes` (dust scatter).
12. Finish: `merge_layers all`, then `grain` (overlay 0.12-0.18), `vignette` (multiply radial, opacity 0.6-0.8), optional `gradientMap` on a duplicate at low opacity in `color` or `soft_light` for grade.
Budget: each material costs 5-7 layers, so flatten per finished subject (`merge_layers all`) and keep at most 3-4 live subjects per canvas.
