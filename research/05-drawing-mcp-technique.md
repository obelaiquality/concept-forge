# drawing-mcp technique notes for concept-forge

Source: `vendor/drawing-mcp` in this repo (README.md, CLAUDE.md, AGENTS.md, src/server.js, src/tools.js, src/text.js, test/client.js, bench/*, examples/examples.json). Upstream: https://github.com/gogoymh/drawing-mcp. Read from source, nothing was executed.

## 1. Transport: how a Node runner drives it

- Server = `node src/server.js`, newline-delimited JSON-RPC 2.0 on stdio. Logs go to stderr, stdout carries only JSON-RPC. Zero npm deps, Node >= 18.
- Handshake (test/client.js, bench/scripted-agent.js): send `initialize` `{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name,version}}`, then notification `{jsonrpc:'2.0',method:'notifications/initialized'}`, then `tools/call` with `{name, arguments}`.
- Minimal runner: spawn `process.execPath [server.js]` with `stdio:['pipe','pipe','inherit']`; readline on stdout; map `id` to a resolver; `call = async (name,args)=> (await rpc('tools/call',{name,arguments:args})).result`.
- Result shape: `result.content[]` of `{type:'text'|'image'}` plus `result.isError`. Check `isError` after every call (the scripted agent throws on it).
- Server may send requests to the client (msg has `method` and `id`); reply `{id, result:{}}` (test client does this).
- Env: `DRAWING_MCP_PREVIEW=0` for headless runs (no browser server). `DRAWING_MCP_RECORD=<dir>` records numbered PNG frames per step. `DRAWING_MCP_AUTO_VIEW=0` stops forced full-view images. `DRAWING_MCP_TEXT_ENGINE=vector` forces pure-JS text.
- Runner design: a JSON list `[{tool,args}...]` per board; call sequentially; abort on `isError`; at the end `save_canvas` + `save_svg`. One server process per sheet (state is one canvas).
- All paths are `resolve()`d against the server cwd. Use absolute paths. save_* does `mkdirSync` recursive for animations; for `save_canvas` pre-create the dir anyway.

## 2. Limits (from source)

- Canvas: `MAX_SIDE` 4096 per side, default 512x512 (`new_canvas` never prompts). Plan 1024x1024 sheets, 1600x900 storyboard panels.
- `batch`: `steps` minItems 1, maxItems 250. Each step is `{tool, ...args}` (flat, not nested under `arguments`). No nested batch. Stops at first error; earlier steps stay applied. Batch reply only returns the first line of each step's text, plus any images.
- Layers: `MAX_LAYERS` 32 per canvas. Undo depth 30. Brush `size` 1..512. draw_text `size` 5..512, `outlineWidth` 0..64. layer_effect `size` 0..256. stroke `outlineWidth` 0.5..32. fill `expand` 0..8, `closeGaps` 0..16.
- Auto-view: after every 8 painting steps without a view, server attaches a full-res image to the reply (batch counts its steps). Expect big replies; headless runner should ignore image content or set `DRAWING_MCP_AUTO_VIEW=0`.
- Text on macOS: `draw_text` shells out to `osascript -l JavaScript` (CoreText), 6 s timeout per call, results cached by (text,size,font,family,align,...). Falls back to pure-JS vector font if unavailable. So: few, short text calls; avoid hundreds of labels per board; expect ~100s of ms each; works in sandbox only if osascript is allowed. Windows uses PowerShell (8 s), Linux needs `rsvg-convert` else vector fallback. Fonts differ by OS, so pass a `fontFamily` that exists on both or use `font:"round"|"bold"`.
- Video/WebP need `ffmpeg`/`img2webp`; not needed for stills.
- `load_image` is PNG only (own decoder; avoid interlaced/16-bit exotic PNGs, re-export if it errors).

## 3. Tool argument shapes with minimal examples

Colors: names (`red`, `skin`...), `#rgb/#rrggbb/#rrggbbaa`, `rgba()`, `hsl()`, `[r,g,b,a]`, or saved swatches. Points are `[x,y]` or `[x,y,pressure 0.05..1]`, origin top-left.

- **new_canvas** `{width,height,subject,background}` (background default transparent; give a paper colour).
  `{"tool":"new_canvas","width":1024,"height":1024,"subject":"fox mechanic character sheet","background":"#f6efe0"}`
- **add_layer** `{name,opacity,blendMode,alphaLock,clipToBelow}`: new layer goes above the ACTIVE layer and becomes active. 17 blend modes (normal, multiply, screen, overlay, add, darken, lighten, color_dodge, color_burn, soft_light, hard_light, difference, exclusion, hue, saturation, color, luminosity).
  `{"tool":"add_layer","name":"shade","clipToBelow":true,"blendMode":"multiply","opacity":0.9}`
- **set_layer** `{layer(name|index, 0=bottom),visible,opacity,name,blendMode,alphaLock,clipToBelow}`.
  `{"tool":"set_layer","layer":"fur","alphaLock":true}`
- **select_layer** `{layer}`; other stroke/fill/gradient calls also accept inline `layer` for one call only (preferred in batches).
- **stroke** points mode or shape mode. Keys: `points`, `strokes` (array of point arrays), `smooth` (bool|tension; repeat a point twice = sharp corner), `closed`, `curve` (catmull|quadratic|cubic), `shape` (rectangle|rounded_rectangle|ellipse|arc) with `x,y,width,height,radius` / `cx,cy,rx,ry,startAngle,endAngle,close`, `rotation`, inline `layer,brush,size,opacity,hardness,taper,color,seed`, `outline` (colour) + `outlineWidth` (default 3) + `join`, `symmetry:false`.
  `{"tool":"stroke","layer":"ink","brush":"ink","size":5,"color":"#2b2118","smooth":true,"closed":true,"points":[[300,300],[420,280],[470,380],[380,460],[290,400]]}`
  Shape: `{"tool":"stroke","layer":"ink","brush":"pen","size":4,"color":"#2b2118","shape":"ellipse","cx":512,"cy":300,"rx":120,"ry":110}`
  Inked lock: `{"tool":"stroke","brush":"ink","size":18,"taper":0,"outline":"#221e1c","outlineWidth":3,"join":true,"points":[[500,200,1],[540,150,0.1]]}`
- **fill** `{x,y,color,tolerance,sampleAll,referenceLayer,expand,closeGaps,opacity,layer}`. Reply warns if paint reached all 4 canvas edges (= leaky outline).
  `{"tool":"fill","x":380,"y":370,"layer":"flats","referenceLayer":"ink","color":"#e8a05a","expand":2,"closeGaps":3}`
- **draw_gradient** flat or gradient; `color` for flat, `from`/`to` or `stops:[{offset,color}]`, `type` linear (`x0,y0,x1,y1`) | radial (`x0,y0,r,r0`... uses `r`,`r0`), `shape` (rectangle|rounded_rectangle|ellipse|arc|polygon) + shape props, `points` for polygon, `smooth` for polygon.
  Flat cel block: `{"tool":"draw_gradient","layer":"flats","shape":"polygon","smooth":true,"color":"#e8a05a","points":[[300,300],[420,280],[420,280],[470,380],[380,460],[290,400]]}`
  Sky: `{"tool":"draw_gradient","layer":"bg","type":"linear","x0":0,"y0":0,"x1":0,"y1":600,"stops":[{"offset":0,"color":"#7fc8f8"},{"offset":1,"color":"#fde7b0"}]}`
- **layer_effect** `{effect:outline|shadow|glow, layer(or "all"), targetLayer, replace, size, blur, dx, dy, color, opacity, except[]}`. Outline: `size` px, `targetLayer` receives the line (place that layer just under the part). `replace:true` to re-run after edits.
  `{"tool":"layer_effect","effect":"outline","layer":"flats","targetLayer":"outline","size":4,"color":"#3a2a20","replace":true}`
  Drop shadow: `{"tool":"layer_effect","effect":"shadow","layer":"all","targetLayer":"ground-shadow","size":6,"blur":10,"dx":6,"dy":10,"color":"rgba(0,0,0,0.25)"}`
- **adjust_layer** `{layer,hue,saturation,lightness,brightness,contrast,temperature,blur(0..64),noise,grayscale,invert,posterize,gradientMap}`.
  `{"tool":"adjust_layer","layer":"bg","blur":6,"saturation":-15}`
- **draw_text** `{text,x,y(top),size,font:sans|round|bold|serif|mono|pixel,fontFamily,align,maxWidth,lineHeight,letterSpacing,angle,color,outlineColor,outlineWidth,opacity,layer}`; x is anchor per `align`.
  `{"tool":"draw_text","layer":"labels","text":"PIP - the mechanic","x":512,"y":40,"size":44,"font":"round","align":"center","color":"#3a2a20"}`
- **set_pose_guide** `{preset:stand|walk|run|jump|sit|wave|action_slash|cast_spell|bow|dance|off, proportion:realistic|anime|chibi, x,y(feet),height, yaw,lean,crouch,headYaw,headTilt,flip, leftHand/rightHand/leftFoot/rightFoot:[x,y], stampLayer, opacity}`. Returns projected joint coordinates (head, neck, chest, pelvis, shoulders, elbows, hands, hips, knees, feet): use them to place shapes. `view_canvas {guides:true}` overlays; `stampLayer` paints a blue sketch layer (delete or hide before export). Chibi = 3.2 heads.
  `{"tool":"set_pose_guide","preset":"wave","proportion":"chibi","x":512,"y":900,"height":720,"yaw":30,"stampLayer":"pose","opacity":0.35}` then `{"tool":"set_pose_guide","preset":"off"}`
- **load_image** `{path(PNG),asCanvas,layer,x,y,width,height,opacity,filter:bilinear|nearest}`. With an existing canvas and no `asCanvas`, it adds a layer (named by `layer`, created if missing) and scales to `width/height` at `x,y`. This is how to compose panels into a board.
  `{"tool":"load_image","path":"/abs/panels/p1.png","layer":"panel-1","x":40,"y":120,"width":560,"height":315}`
- **view_canvas** `{scale 1..16,layer,full,crop:{x,y,width,height},grid(true|step),guides,compare(ref PNG),referenceOnly,frame,sheet,onionSkin}`. Returns a PNG image content.
  `{"tool":"view_canvas","crop":{"x":300,"y":200,"width":300,"height":300},"scale":3,"grid":50}`
- **save_canvas** `{path}` PNG (or .svg by extension). `{"tool":"save_canvas","path":"/abs/out/sheet.png"}`
- **save_svg** `{path,mode:auto|vector|raster,textAsPath,precision 0..4,includeHidden}`. Use `mode:"vector"` for pure vector (no `<image>`), but any `load_image` layer is raster so a composed board needs `auto`. `{"tool":"save_svg","path":"/abs/out/sheet.svg","mode":"vector","textAsPath":true}`
- **save_timelapse** `{path(.gif),duration 1..60 s}` whole process as GIF. `{"tool":"save_timelapse","path":"/abs/out/process.gif","duration":10}`
- Also useful: `draw_scatter {kind:cloud|stars|leaves|snow|rain|bokeh|dust|branch|...}` (cloud with `shape:"polygon"` + points), `draw_light` (pool/beam/ring/sparkle/flare, screen/add blend), `set_symmetry {mode:vertical}` for front views, `set_selection`, `manage_palette {action:"harmony",scheme:"shading"}` for hue-shifted shadow swatches, `transform_canvas`, `merge_layers`, `duplicate_layer`.

## 4. Cartoon recipe (assembled from the server's own 'draw' prompt, items 5b/5c/5e)

1. `new_canvas` with a paper-coloured background. Palette first: 5-8 colours, each with one hue-shifted shadow (shadow is a hue shift, never just darker: e.g. skin `#e5cdab` to `#bb8d73`). Save as swatches via `manage_palette`.
2. Layer stack bottom to top: `bg`, `shadow-ground`, `flats-<part>` (one layer per part: body, hair, clothes, prop), `outline` (just under or over parts, see 4), `cel-shade` (clipToBelow, multiply), `highlight` (clipToBelow, screen), `lines-detail` (top), `labels`.
3. Flats: `draw_gradient` with `shape:"polygon"`, `smooth:true`, flat `color`; double a vertex for sharp corners. Round parts: `shape:"ellipse"`. Or ink closed outline then `fill` with `referenceLayer`, `expand:2`, `closeGaps:3`.
4. Ink: `layer_effect outline` from each flats layer onto a line layer below it (size 3-4 px at 1024), coloured not pure black (e.g. `#3a2a20`); then hand-draw interior lines (eyes, folds, seams) with `brush:"ink"`/`pen`, 2-3 px, on one top line layer. Hair/fur tufts: `ink` brush, `taper:0`, pressure 1 to 0.1, `outline`.
5. Cel shading: `add_layer {clipToBelow:true, blendMode:"multiply"}` (or alphaLock) above each flat; paint ONE hard-edged shadow shape per material from one consistent light direction. No airbrush on big areas (grain). Never lighten/desaturate a warm shadow layer with adjust_layer (goes grey).
6. Highlights: clipToBelow layer, `blendMode:"screen"`, 1-2 small hard shapes. Rim light optional.
7. Background with depth: gradient sky/wall, `draw_scatter cloud`, ground shadow via `layer_effect shadow`; `adjust_layer blur` on the bg layer to push it back.
8. Critique loop: `view_canvas` full, then crops with `scale:3` on faces/hands; list faults; fix; `view_canvas` again. Judge colour on small crop (scale 8).
9. Export `save_canvas` PNG + `save_svg`, optional `save_timelapse` for the portfolio.

## 5. Pitfalls and rules an agent can check

- `fill` into an open outline floods the canvas: check the reply for the "reached all four canvas edges" warning; retry with larger `closeGaps` (up to 16) or close the stroke (`closed:true`, repeated corner points).
- Without `referenceLayer`/`sampleAll`, fill sees only the target layer, so lines on another layer are ignored. Always pass `referenceLayer:<ink layer>`.
- `add_layer` inserts above the ACTIVE layer, not top. Use `move_layer` or `select_layer` first; name layers uniquely (duplicate names are rejected/ambiguous); max 32 layers, so merge or reuse per-part layers on a crowded sheet.
- `clipToBelow` clips to the layer directly below it: order must be flat, then shade, then highlight each directly above its base (or merge each pair).
- Outline `targetLayer` must exist first (add_layer) and be positioned under the part; run with `replace:true` after any change to the part, otherwise lines double.
- Prompt says "never rigid clipart shapes": use smooth polygons and ink strokes, not stacked plain rectangles.
- batch replies hide detail (first line per step) and halt at first error with earlier steps applied: keep batches in coherent chunks (~20-80 steps), view after each chunk, and make steps idempotent where possible (names, `replace:true`).
- Coordinates: pixels, origin top-left, y down; pose guide `y` is the feet baseline. Keep a per-sheet scale factor; scripted-agent scales all sizes by `min(W,H)/256`.
- `set_pose_guide stampLayer` leaves a blue underdrawing in the export unless hidden (`set_layer visible:false`) or deleted.
- `save_svg` mode vector cannot keep `load_image` rasters; a composed board is PNG-first.
- `draw_text`: macOS osascript path is slow and 6 s capped; wrap long text with `maxWidth`; keep labels short; set `outlineColor` for legibility on busy art.
- Undo is only 30 deep and batch steps each count: do not rely on undo for large rollbacks; rebuild from the JSON call list instead (the list is the source of truth, which suits the build-system angle).
- CLAUDE.md in the vendor repo (Korean) says art and video for that repo must be made with drawing-mcp only; AGENTS.md defers to it. Applies to upstream development, not to our use, but keep our outputs made through the server for consistency.
- Determinism: pass `seed` for scribble/scatter/texture so reruns are reproducible; the call list plus seeds gives a reproducible build.

## 6. Composing a storyboard board (suggested)

- Render each panel as its own canvas to `/abs/out/panels/pN.png` (one server session or sequential `new_canvas`), then `new_canvas` the board (e.g. 1920x1080 cream), `load_image` each panel with `x,y,width,height`, draw frames with `stroke shape:"rectangle"` or `rounded_rectangle`, `draw_text` captions/numbers, `save_canvas`. Panel loads create one layer each (counts toward the 32-layer cap), so for more than ~28 panels merge or flatten between sheets.
- A level map reads best as top-down flat polygons plus `dashed`/`dotted` brush path lines and `draw_text` legends.
