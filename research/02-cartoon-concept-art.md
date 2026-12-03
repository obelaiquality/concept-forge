# Cartoon concept art practice for games: rules, checklist, rubric

Source note: web search returned mostly tutorials and course pages. Shape-language associations are conventions (commonly credited to Bancroft's *Character Design Book*, not verified here). Numeric rules below marked (heuristic) are working defaults, not industry law. Target: drawing-mcp SVG output (flat fills, strokes, layers).

## Sources
- Model/turnaround sheet contents: https://www.clipstudio.net/how-to-draw/archives/164740
- Sheet set (turnaround, expression, colour, pose), consistency: https://cmerritthoughton.substack.com/p/a-guide-to-character-design-sheets
- Character development process: https://80.lv/articles/character-design-development-from-concept-to-final-illustration
- Value studies / thumbnails (env): https://design.tutsplus.com/courses/environment-concept-art-for-games/lessons/value-studies , https://design.tutsplus.com/courses/environment-concept-art-for-games/lessons/thumbnail-setup
- Thumbnailing: https://proko.com/920
- Palette 70/20/10 and grayscale checkpoint: https://gamineai.com/blog/environment-concept-art-games-mood-palette-reference
- Colour scripts: https://studio.blender.org/blog/color-scripting/ , https://gamedeveloper.com/art/how-color-scripting-conveyed-the-emotional-arcs-of-beast-breaker
- Env pipeline (gray thumbs -> gray sketch -> colour key -> final): https://sites.google.com/view/kcad-concept-art/2-environment-design

## 1. Core principles (rules an agent can follow)
**Shape language**
- Circle/oval = friendly, safe, soft, comic. Square/rectangle = sturdy, reliable, stubborn. Triangle = sharp, dangerous, fast, clever.
- Give each character ONE dominant shape (>60% of body mass) and at most one contrast shape (an accent, e.g. a round hero with a triangular hat).
- Hero and antagonist must differ in dominant shape. Sidekick often = hero shape, scaled or distorted.
- Environments follow the same code: safe zones round and low, threat zones spiky and vertical.

**Silhouette**
- Fill the figure solid black on white. A stranger should name role and mood from the shape alone.
- Cast test: put all characters side by side in black. No two may be confusable (compare outer contour, head/body ratio, one unique protrusion each).
- Give every character one unmistakable "hook" in the silhouette: hat, tail, ears, tool, cape.
- Test at small size (about 64 px tall); fine detail that vanishes is decoration, not identity.
- Keep limbs separated from the torso in the key pose so arms and weapons read.

**Proportion**
- Head count (heuristic): chibi/mascot 1.5-3 heads; cartoon hero 3-4; standard cartoon adult 5-6; heroic 7-8.
- Smaller head count = cuter, younger, comic. Taller = serious, threatening. Use a deliberate spread across the cast (e.g. hero 3, brute 5, tiny sidekick 2).
- Oversize head, hands and feet, shrink the torso, for readability at small screen size.
- Draw a vertical head-count ruler on the sheet to enforce consistency.

**Line weight hierarchy**
- Three tiers: heavy outer contour (about 2x), medium interior form lines, thin detail lines (folds, texture).
- Thicker lines on the shadow side and where forms overlap; thin or open where light hits.
- Single stroke colour per object (dark tint of the fill, not pure black) is acceptable; keep one convention across the whole project.
- Line weight must scale with canvas: thumbnail, sheet and map each get a defined base weight; do not mix.

**Cel shading (flat toon)**
- Per object: base + one shadow (2 tones); add one highlight at most (3 tones). Never gradients.
- Single global light direction (default top-left, stated on the sheet). Shadow shapes are simple hard-edged blobs following form, not noise.
- Shadow tone = base shifted darker, more saturated, hue nudged toward cool (violet/blue). Highlight = lighter, warmer.

**Limited palettes and colour scripts**
- Character: 3-5 main hues plus neutrals. Environment: 70% dominant family / 20% secondary / 10% accent.
- Reserve the most saturated colour for focal points (hero, goal, pickups, hazards); backgrounds are lower saturation.
- Hazard = consistent colour coding across all assets (e.g. warm red/orange = danger, cool teal = safe/interactive).
- Colour script: one small colour swatch strip or thumbnail per storyboard beat, showing the emotional arc (calm cool -> tense warm -> resolution). Each beat has a dominant hue/value.
- Palette is declared as hex list up front and reused by every asset (palette lock).

**Value grouping**
- Convert to grayscale: the image must still read. Design in 3 value groups (light, mid, dark) before colour.
- Foreground, midground, background each take one value group; the focal point gets the highest local contrast.
- Keep darkest darks and lightest lights for the focal area only.

## 2. Sheet structures (how studios lay them out)
**Character sheet** (model sheet), in reading order:
1. Header: name, role, one-line personality, shape-language note, palette chips with hex, height in heads, light direction.
2. Turnaround: front, 3/4, side, back at same scale on shared baseline and head/shoulder/hip/knee guide lines (a rotation view for 3D handoff).
3. Silhouette strip (black fill) plus small-size test.
4. Expression sheet: neutral, happy, sad, angry, surprised, plus 1-2 character-specific (smug, scared). Face changes only; same head, same guides.
5. Pose sheet: 2-4 key action poses (idle, run, attack/use, hit/react) that sell personality.
6. Costume/prop callouts: detail close-ups, materials, scale-to-hand comparison.
7. Colour variants (alternate palette/team/damage state) when relevant.

**Prop sheet**: each prop front/side/3/4 or in-use, scale reference (hand or character silhouette), function note, variant states (intact/damaged/active), palette chips, silhouette check.

**Set / environment sheet**:
1. Header: location name, mood words, time of day, palette (70/20/10), light direction.
2. Key art: one hero shot with foreground/mid/back layering and a clear focal point.
3. Thumbnails: 6-9 small grayscale compositions picked down to one (see KCAD source: 9 numbered gray thumbs).
4. Value study of chosen thumbnail (3 groups).
5. Modular kit: tileable/hero pieces (platform, wall, door, foliage, hazard) as orthographic elements with scale vs hero.
6. Props and set-dressing callouts; landmarks for navigation.
7. Lighting/colour variants (day/night, safe/alert state).

**Storyboard and level map pairing (linking to the sibling research files)**
- Each storyboard panel: shot type, composition thumbnail, one caption line, beat id, colour-script chip.
- Level map: top-down/side schematic, start/goal, critical path, landmarks, hazards, pickups, readable legend using the same shape/colour codes.

## 3. Process an AI painter should follow
1. Brief -> 3 adjectives + role + silhouette hook.
2. 6-9 grayscale thumbnails (env) or 6+ silhouettes (character). Pick one, note why.
3. Block value groups, then lock palette (hex list).
4. Lineart with 3 weights, then flat fills, then 1 shadow tone (+ optional highlight).
5. Assemble onto sheet template (layers: bg, guides, art, labels).
6. Run checklist and rubric. Record scores; revise lowest criterion first; max 3 iterations.

## 4. Checklist (pass/fail, machine-checkable where possible)
- [ ] Dominant shape declared and visible (>60% mass); contrast shape <= 1.
- [ ] Silhouette fill test exported; cast silhouettes distinct from one another.
- [ ] Head count stated and ruler drawn; proportions match across all views.
- [ ] Turnaround views share baseline and guide lines; same height in each view.
- [ ] Expression sheet has >= 5 expressions with the same head construction.
- [ ] Three line weights used; outer contour thicker than interior.
- [ ] <= 3 tones per object, no gradients; one global light direction.
- [ ] Palette: <= 5 main hues plus neutrals; hex list on sheet; only those colours (+tints) in file (script can scan SVG fills).
- [ ] Grayscale export reads with 3 value groups; focal point has the highest contrast.
- [ ] Focal colour most saturated; hazards use project colour code.
- [ ] Env sheet has key art, thumbnails (>= 6), kit pieces, scale reference.
- [ ] Labels legible at export size; every sheet has title, name, palette chips.
- [ ] No overlapping text, nothing cropped, margins consistent.

## 5. Critique rubric (score 1-5 each; ship at mean >= 4.0 and no criterion < 3)
| # | Criterion | 1 | 3 | 5 |
|---|-----------|---|---|---|
| 1 | Silhouette readability | Blob, confusable with others | Identifiable role | Instantly named at 64 px, unique hook |
| 2 | Shape language fit | Random shapes, mixed message | Dominant shape visible | Shapes encode personality; hero/villain contrast clear |
| 3 | Proportion and appeal | Inconsistent between views | Consistent but generic | Stylised, deliberate head count, charming |
| 4 | Line quality and hierarchy | Uniform or jittery lines | Two weights | Three clear tiers, confident contour |
| 5 | Colour and palette discipline | Clashing, many hues | Cohesive, some strays | Locked palette, accent on focal, readable semantics |
| 6 | Value structure | Flat or muddy in grayscale | Some separation | 3 clean groups, focal contrast dominant |
| 7 | Cel shading consistency | Gradients, mixed light | Mostly consistent | Single light, 2-3 clean tones everywhere |
| 8 | Sheet completeness and layout | Missing views/labels | Core views present | Full structure, aligned guides, labelled, tidy |
| 9 | Production usability | Cannot hand off | Ambiguous details | Orthographic, scale refs, callouts, a builder could start |
| 10 | Story/gameplay communication | Unclear purpose | Mood readable | Beat, goal, hazard and flow obvious at a glance |

Self-review protocol: render PNG, view it, score each criterion with one sentence of evidence, list the two weakest fixes, apply, re-render. Log scores to JSON alongside the asset so the portfolio can show iteration.

## 6. Pitfalls for AI painters
- Over-detailing: cartoon concept art wins on clarity; cut detail before adding.
- Symmetry and sameness across cast; vary head count and shape.
- Turnaround views drifting in scale or features: build from shared guide layer and reuse path groups.
- Colour drift: define palette constants once, reference everywhere.
- Text in SVG fonts renders differently per viewer; keep labels short, converted or checked in render.
