# 07 - Realism concept practice (higher-realism track)

Purpose: ground a grounded, semi-realistic concept-design track and a much stricter review cycle for concept-forge. Companion to `02-cartoon-concept-art.md` (cartoon track) and `04-level-design.md`.

Conventions in this file:
- A URL after a claim is the source. Sources are summarised in my own words.
- **[Proposal]** marks a number or formula that I derived or chose. No source gives it. Treat it as a starting default to calibrate, not as an industry rule.
- Honest limit: most public material is tutorials, blogs and course pages. There is no authoritative standards body for concept art or for game metrics. Where sources disagree, I say so.

---

## 1. Deliverables in a realistic pre-production, and what makes each usable

### 1.1 Order of work for environments and keyframes
- Common sequence: many tiny thumbnails, then a few grayscale value comps, then colour keys, then one chosen keyframe paintover. Weak ideas are meant to die early, before polish. https://www.creativebloq.com/how-to/concept-design-tips-for-artists/2 and https://www.pressreader.com/australia/imagine-fx/20140815/283124247039245
- Thumbnails should be bold and simple, focused on silhouette and value structure and not on detail. https://www.proko.com/lesson/how-to-thumbnail-for-concept-art
- Working in grayscale first establishes value and silhouette before colour. https://www.proko.com/lesson/how-to-thumbnail-for-concept-art
- When pitching, offer at least three thumbnail options. https://www.proko.com/lesson/how-to-thumbnail-for-concept-art
- Light direction should be fixed early because it affects continuity across every image that follows (a note from an animation-pipeline source). https://www.pressreader.com/australia/imagine-fx/20190322/281732680811670
- Keyframes sometimes get built from real location photos or a quick 3D pre-lighting pass, so lighting is not invented from a blank page. https://www.pressreader.com/australia/imagine-fx/20190322/281732680811670

Production-usable means, for each stage:

| Deliverable | Usable when | Failure mode |
|---|---|---|
| Thumbnail sheet (12-30 at about 256 px) | each thumb reads in 3-5 values; one clear focal point; light direction implied | all thumbs share one layout; detail instead of value |
| Value comp (grayscale, 1 per chosen thumb) | 3-5 value groups, focal contrast, depth planes separated (fg/mid/bg) | mid-grey mud; values unrelated to depth |
| Colour key (2 per chosen comp) | palette hierarchy (dominant, secondary, accent), key/fill temperature pair, accent on the focal point | rainbow palette; colour fights value |
| Keyframe / mood painting | one story beat, readable at thumbnail size, light logic, material cues, a human-scale cue | pretty but unbuildable; no scale cue |
| Colour / lighting script | one small frame per beat or per light change, ordered along the story, with a written key light and palette per frame | frames unrelated; no arc |

A colour script is a strip of small coloured frames, one per scene or lighting change, mapping palette and light along the story. It then serves lighting and compositing departments as a reference. https://www.studiobinder.com/blog/what-is-a-color-script-definition/ and https://animation.binus.ac.id/2025/12/09/color-scripting-and-emotional-arch/
Hue and saturation shifts track rising and falling tension. Muted beats go with darker moments, brighter beats with happier ones. https://animation.binus.ac.id/2025/12/09/color-scripting-and-emotional-arch/
No source gives numeric targets for value or saturation per beat. **[Proposal]** log mean L*, mean chroma and dominant hue per beat in the script and gate on monotonic intent (see section 6).

### 1.2 Character package
A game-oriented character package, per one industry-facing guide: https://www.innovecsgames.com/?p=19458
- thumbnails (dozens, most discarded);
- two or three silhouette passes, tested at icon size;
- a front view with costume and material callouts;
- a turnaround with front, three-quarter, side and back;
- a model sheet with proportion guides, expressions and prop breakouts shown separately;
- a colour callout, ideally shown against the environments they appear in;
- layered source files with named groups.

Its tests, which are all cheap to automate or script:
- blind description test (someone who has not read the brief describes the character back);
- shrink test (icon size);
- grayscale test (character separates from background; face separates from costume);
- side-by-side test (two characters that look alike at distance are one design);
- brief test.

Checklist items from the same guide: keep the design clean, check proportions against rigging needs (sitting, climbing, two-handed weapons), make every visible feature do work, test colours against the darkest level. https://www.innovecsgames.com/?p=19458

Turnaround purpose: fix every angle before modelling or animation, so every visual aspect is known. Another walkthrough frames a game sheet as everything a 3D modeller might need. https://www.creativebloq.com/animation/character-design-warbot-mkiv-3099125 and https://www.taylorfrancis.com/books/9781315381329/chapters/10.1201/9781315381329-87

**[Proposal] character sheet spec for concept-forge realism track**
- Orthographic front, side, back at the same pixel height with shared horizontal guide lines: top of head, chin, shoulder, nipple line (chest), navel or waist, crotch (mid-height), knee, ankle/floor. Aligned guides are what make a turnaround modeller-ready, and they are measurable.
- A 1.8 m scale bar and a 1.8 m human silhouette beside the character. Character height is stated in metres and in head count.
- Material callouts: numbered leaders, each naming the material, its finish (matte, satin, gloss, metal) and a flat swatch. Mark which parts are metallic vs dielectric (section 2.5).
- Costume layer breakdown: base layer, mid layer, outer layer, gear, each shown separately.
- Silhouette strip: solid black at 3 sizes (for example 256, 128, 64 px tall) plus a two-character side-by-side.
- Prop breakouts with dimensions (next section).
- Expression/pose pair only if the track needs it.

### 1.3 Prop and weapon sheets
- Sheets may include a breakdown of movable parts when a prop has working components. https://blog.cg-wire.com/character-sheet-animation
- Props are shown separately from the character so accessories and hand-held items can be modelled on their own. https://www.innovecsgames.com/?p=19458
- Dimensions: no published standard format was found. **[Proposal]** orthographic side/top/front views, overall length/width/height in cm, grip height, hand-scale reference (a hand is about as long as a face, section 3), a 1.8 m figure for scale, and a callout for any moving part with its travel range.

### 1.4 Level greybox / blockout map with player metrics
- Metrics are best set during blockout because they are hard to judge on paper and costly to change after art passes. A metrics test "zoo" map (rooms, hallways, floor heights) is walked and tuned before the level. https://book.leveldesignbook.com/process/blockout/metrics
- Anchor every metric to the player, rounded to clean numbers, built from a modular grid (1 m blocks combined into larger chunks). https://coreydelorenzo.squarespace.com/designblog/2019/6/22/level-design-metrics
- Deliver a metrics table, a plan view on a labelled grid, and sections for any height change. Section 5 gives numbers and validation.

### 1.5 Lighting and colour scripts
See 1.1. For a game: one frame per level beat plus the three or four hero locations, each with key light direction, key and fill temperature, dominant palette, and the focal accent.

---

## 2. Light and form theory for painted realism

### 2.1 Light and shadow families
- Treat light and shadow as two families of values. Shadows stay darker than the lit side even when bounce light adds colour. https://www.proko.com/course-lesson/shading-light-and-form-basics and https://www.proko.com/s/tnpN
- Halftones are too light for the shadow family but dark enough to bridge lit shapes. https://www.proko.com/s/tnpN
- Keeping the families separate is what stops muddy middle values.

### 2.2 Form shadow anatomy
Vocabulary agreed by the sources, with one disagreement flagged:
- **Terminator**: where the lit surface turns away from the light into shadow. A harder light gives a more abrupt edge, a softer light a gradual one. https://www.muddycolors.com/?p=66610
- **Core shadow**: the darkest band on the shadow side of a form. One school says it depends on both primary and bounce light, so it moves when the bounce moves, and the terminator depends only on the primary light. Another uses the terms nearly interchangeably. Pick the first for precision. https://proko.com/@lutor and https://www.sessions.edu/notes-on-design/looking-at-light-the-anatomy-of-a-shadow/
- **Reflected (bounce) light**: light coming from nearby surfaces into the shadow side. It must stay darker than the lit side, and notes in circulation say it should not be darker than a cast shadow. It rounds the form. https://www.sessions.edu/notes-on-design/looking-at-light-the-anatomy-of-a-shadow/
- **Occlusion shadow**: the darkest value, in tight crevices and contact points. https://www.proko.com/course-lesson/elements-of-light-and-shadow
- **Cast shadow**: shadow thrown onto another surface. Darkest and sharpest near the object, softer farther out. https://www.proko.com/course-lesson/elements-of-light-and-shadow
- Value order across a lit form: halftone, sharp darkening at core shadow, lift from reflected light, darkening at occlusion, lightening into the cast shadow. https://www.proko.com/course-lesson/elements-of-light-and-shadow

### 2.3 Colour temperature of key and fill
- Shadows are not the absence of light. They are lit by a secondary source. With a warm sun key, the blue sky is the fill. https://jamesgurney.substack.com/p/chromatic-shadows
- Reference colour temperatures: candle about 1500 K, interior about 3200 K, daylight about 5500 K, shade or clear blue sky above 10000 K. Lower K is redder, higher K is bluer. https://jamesgurney.substack.com/p/chromatic-shadows (the numbers are summarised by the search result for that page, so treat as approximate)
- Painting practice: shift hue toward warm for areas facing the light and toward cool for shadow, by mixing neighbouring hues. https://jamesgurney.substack.com/p/chromatic-shadows
- **[Proposal]** rule for the script: key and fill must differ in hue temperature by at least 15 degrees of hue angle or by a stated warm/cool pair, unless the brief says monochrome light.

### 2.4 Atmospheric perspective
- Contrast is strongest in the foreground and compresses progressively with distance. Distant forms look flatter in value. https://drawpaintacademy.com/atmospheric-perspective/
- Distance pushes values toward the atmosphere colour: bluer under clear sky, grey under overcast, orange or yellow near a low sun. https://drawpaintacademy.com/atmospheric-perspective/
- Distance simplifies detail, softens edges and flattens texture. Change is gradual across one surface and larger across a big jump in depth. Fog compresses the same change into a shorter distance. https://drawpaintacademy.com/atmospheric-perspective/
- Distant colours are less vivid and paler. https://human.libretexts.org/Courses/Coalinga_College/Drawing_Perspectives/05%3A_Atmospheric_Perspective/5.03%3A_Visual_Characteristics_of_Atmospheric_Perspective and https://eclecticlight.co/2015/04/23/making-space-4-aerial-perspective/
- Sources differ on whether reducing contrast is the same as blurring. One says they are not the same. Another argues painted distant edges do need softening. https://eclecticlight.co/2015/04/23/making-space-4-aerial-perspective/ and https://human.libretexts.org/Courses/Coalinga_College/Drawing_Perspectives/05%3A_Atmospheric_Perspective/5.03%3A_Visual_Characteristics_of_Atmospheric_Perspective
- Lighter and lower contrast reads as farther. Darker and higher contrast reads as nearer. https://www.sessions.edu/notes-on-design/looking-at-light-value-structures-2/

### 2.5 Specular vs diffuse by material
- Metals: most light returns as specular reflection, and the base colour tints that reflection. https://docs.unity3d.com/ru/2018.3/Manual/StandardShaderMetallicVsSpecular.html
- Non-metals (dielectrics: skin, cloth, wood, painted surfaces): specular reflections take the colour of the incoming light and are weak when looking straight at the surface. https://docs.unity3d.com/ru/2018.3/Manual/StandardShaderMetallicVsSpecular.html
- Fresnel: reflections strengthen at grazing angles, and this is more visible on smoother surfaces. https://docs.unity3d.com/ru/2018.3/Manual/StandardShaderMetallicVsSpecular.html
- Painter's translation **[Proposal]**: rough cloth and skin get broad soft highlights low in value contrast; polished metal gets small, hard, high-contrast highlights and picks up surrounding colours; wet or glossy dielectrics get hard highlights with white-ish colour; edges facing away from the viewer get the strongest rim reflection on smooth surfaces. The sources above support the physics. The painterly rules are conventions I derived from them.

### 2.6 Edge control
- The eye goes to hard edges, so put the hardest edges at the focal point. https://drawpaintacademy.com/edges/
- Judge each edge against its neighbours, not alone. https://drawpaintacademy.com/edges/
- Soft and lost edges draw less attention, so use them away from the focus. A lost edge is one so soft the viewer infers it. https://artistsnetwork.com/art-techniques/painting-tips-the-value-of-hard-and-soft-edges and https://drawpaintacademy.com/edges/
- Mix hard, soft and lost edges. Uniform edges look mechanical. https://packtpub.com/en-at/product/draw-and-paint-better-with-krita-9781801071765/chapter/chapter-10-enforcing-fundamentals-13/section/finishing-touches-with-edge-control-ch13lvl1sec70
- One painter cautions that edges only support the focus. Composition and value contrast carry more of it. https://www.oilpaintersofamerica.com/2019/03/10363-2/

### 2.7 Value grouping and notan
- Value groups are large areas of light or shadow (oceans), medium shapes of the opposite family inside them (lakes), and halftone links (rivers) that tie shapes together. https://www.proko.com/s/tnpN
- Avoid isolated floaters unless they are meant to grab attention. Make accents deliberate. https://www.proko.com/s/tnpN
- Number of values: sources differ. Many artists use three values for a bold read, others five because it is more forgiving. A beginner exercise uses five (two in shadow, three in light). Advanced work uses seven or more. https://www.pressreader.com/australia/imagine-fx/20181026/282398400407156 and https://www.proko.com/s/tnpN
- Notan is the underlying value structure in its simplest form, for example a three-value pattern of dark, mid and light shapes. https://www.virtualartacademy.com/notan/
- Blend similar values in unimportant areas and raise contrast at the focal points. Squint, convert to black and white, or posterize to check. https://www.sessions.edu/notes-on-design/looking-at-light-value-structures-2/
- Depth planes: foreground, midground, background each get their own value band. https://www.sessions.edu/notes-on-design/looking-at-light-value-structures-2/

### 2.8 Focal point by contrast
- Strong contrast is among the most effective ways to attract attention. Value placement directs the eye. https://www.sessions.edu/notes-on-design/looking-at-light-value-structures-2/
- Emphasis can come from high chroma or dark value. A self-critique should name what is making the focal point. https://www.muddycolors.com/2014/02/10-things-evaluate-your-painting/
- Elements should point toward the focal point and tangents should not distract (sketch checklist). https://www.muddycolors.com/2025/12/master-check-list-for-sketches/

---

## 3. Anatomy and proportion rules for a drawing script

Head-count canons:
- Average adult: about 7.5 heads tall. Idealised figure: 8 heads. Heroic: 8.5 heads, extra length mostly in chest and legs. https://en.wikipedia.org/wiki/Body_proportion
- Another guide says heroic or fashion figures sometimes stretch to 8.5 or 9 heads. https://www.pressreader.com/australia/imagine-fx/20160422/282368333813293 and https://www.creativebloq.com/art/how-to-draw-a-male-figure
- The head unit goes back to ancient Greek canons. One sculptor used 7 heads, a later one 8. https://en.wikipedia.org/wiki/Body_proportion

Landmarks:
- Halfway point of height is at the pubic bone in the 8-head canon, four heads from the top. https://lifedrawing.academy/drawing-lessons/body-proportions
- Legs (floor to crotch) about 3.5 to 4 heads. Arms about 3 heads. Hand about the length of the face. https://en.wikipedia.org/wiki/Body_proportion
- Hip-to-shoulder width ratio: about 1:1.03 for women, about 1:1.18 for men (the source gives these as circumference ratios). https://en.wikipedia.org/wiki/Body_proportion
- Waist-to-height ratio for healthy adults about 0.45 to 0.53. https://en.wikipedia.org/wiki/Body_proportion
- The navel at exactly 0.618 of height is a popular claim. The article reports the classical Vitruvian figure at about 0.604, so do not hard-gate on 0.618. https://en.wikipedia.org/wiki/Body_proportion

Gesture and contrapposto:
- Contrapposto: weight carried mostly on one leg. The centre of gravity falls over the supporting foot, so the pelvis and shoulders tilt in opposing directions and the whole figure sits a little lower than in an attention pose. https://lifedrawing.academy/drawing-lessons/contrapposto
- One torso side is compressed and the other stretched. The pit of the neck to pubic bone distance is reported equal to the pelvis top to top of the kneecap in that pose. https://lifedrawing.academy/drawing-lessons/contrapposto
- Script implication: a weight-bearing foot placed under the centre-of-mass line, a shoulder line tilted opposite to the hip line, and a visible torso compression on the weight side.

Heroic vs grounded styles **[Proposal built on the sources above]**:

| Property | Grounded (semi-realistic) | Heroic |
|---|---|---|
| Height in heads | 7.5 (7-8 for variety) | 8-8.5 (up to 9 for stylised) |
| Legs, floor to crotch | 3.5 heads | 4 heads |
| Chest / shoulder width | 2.0 heads (male), 1.6 (female) | 2.5 heads male, 1.8 female |
| Head size relative to body | natural | slightly smaller |
| Hands and feet | natural (hand = face length) | up to 1.1x face length for read |
| Pose | weight shift, asymmetric, working posture | wider stance, strong contrapposto |
| Silhouette | gear and costume do the reading | body does the reading |

The shoulder-width numbers in the table are my own working figures, not sourced. Calibrate against reference before gating on them.

Variation: fashion and decorative art lengthen limbs, while comic and lower-status figures are drawn shorter and heavier. https://en.wikipedia.org/wiki/Body_proportion
Use this deliberately for NPC variety: 7 heads for stocky, 7.5 average, 8 for lean or noble.

**[Proposal] script checks** (on the drawing parameters, not the pixels, since the script knows them):
- total height / head height in [7.0, 9.0] and equals the declared head count within 0.1;
- crotch at 0.5 of height within 0.04 for 8 heads (0.47-0.50 for 7.5-head);
- arm length (shoulder to fingertip) about 3 heads within 0.3;
- the same figure height in all turnaround views within 1 percent.

---

## 4. How studios and art directors critique realistic concept art

### 4.1 Criteria agreed across sources
- Readability first. A design should read instantly from a distance. https://www.proko.com/lesson/how-to-thumbnail-for-concept-art
- Silhouette and value before colour. https://www.proko.com/lesson/how-to-thumbnail-for-concept-art
- A single clear focal point and nothing else competing. https://www.sketchbook.com/blog/pro-series-concept-art
- Composition: lines and shapes lead to the focus, tangents checked, crop supports the story. https://www.muddycolors.com/2025/12/master-check-list-for-sketches/
- Production value: does the piece carry the information a builder needs? https://www.pressreader.com/australia/imaginefx/20160329/282342563957934
- Feedback is a normal, iterative part of the work, from art director or peers. https://www.sketchbook.com/blog/pro-series-concept-art
- Process rules for reviews: gather all feedback into one voice, agree the number of revision rounds up front, and name the problem and not the fix. https://www.innovecsgames.com/?p=19458

Self-critique list (value, edges, focal point, colour, shape, rhythm, and so on). https://www.muddycolors.com/2014/02/10-things-evaluate-your-painting/ (I could only read this page's summary, so use it as a prompt for what to check, not as a verbatim list.)

Hand-checkable tests from section 1.2: blind description, shrink, grayscale, side-by-side, brief. https://www.innovecsgames.com/?p=19458
Squint, flip upside down, mirror. https://www.proko.com/s/tnpN

### 4.2 What can be measured from an image

Measurable by script. Formulas are my own unless a source is cited.

1. **Value histogram and grouping.**
   - Convert to luminance. WCAG defines relative luminance with sRGB linearisation and weights of about 0.2126 R, 0.7152 G, 0.0722 B. Contrast ratio is (L1 + 0.05) / (L2 + 0.05). https://www.w3.org/TR/WCAG21/ (page content for the glossary was truncated in my fetch, but the contrast ratio formula fragment and the thresholds 3:1 and 4.5:1 for graphics and text were visible. The luminance weights are the standard Rec. 709 values.)
   - Posterize into N bins (Sessions suggests posterize as the check). Measure the share of pixels in the largest three bins. https://www.sessions.edu/notes-on-design/looking-at-light-value-structures-2/
   - Measure value clipping (fraction at pure black or white). **[Proposal]** under 2 percent.
2. **Focal contrast.** Take the declared focal region. Compare mean luminance and local contrast inside it to its surround. Sources say contrast and value placement drive the focus but give no numbers. https://www.sessions.edu/notes-on-design/looking-at-light-value-structures-2/
3. **Saturation and contrast falloff with depth.** Compare mean chroma and local value range in foreground vs background bands. The rule (contrast and saturation fall with distance) is sourced in 2.4. The ratio is a **[Proposal]**.
4. **Edge density and sharpness.** Variance of the Laplacian on grayscale is a common focus measure. Low variance means few edges. The popular default threshold of 100 is from a tutorial and the author says it must be tuned per dataset. https://pyimagesearch.com/2015/09/07/blur-detection-with-opencv/ and https://forum.opencv.org/t/scoring-the-clarity-of-an-image/16268
   Use it relatively (focal vs periphery ratio, since the rule is hardest edges at the focus, 2.6), not as an absolute.
5. **Palette adherence.** Distance of pixels to the locked palette in a perceptual space (CIE Lab). Source rule is "palette hierarchy, not unlimited colour". https://www.creativebloq.com/digital-art/how-give-your-art-cinematic-look-31619492 (the search summary only; **[Proposal]** thresholds).
6. **Silhouette at thumbnail size.** Shrink to icon size and judge. https://www.innovecsgames.com/?p=19458 Measure by binarising the alpha or the figure mask at 64 px and comparing to the full-size mask, and by comparing two characters with intersection over union.
7. **Focal placement.** Rule of thirds is a grid of nine parts with key subjects placed on lines or intersections (the power points), mainly to discourage centring. https://en.wikipedia.org/wiki/Rule_of_thirds
   One course presentation scores placement near power points and lines using saliency maps, with weights of roughly 75 percent for thirds and 25 percent for diagonals. It is a summary, not a spec. https://stuff.mit.edu/afs/sipb/user/biyeun/Public/6.815/presentation/buczyk_mbennie_composition.pdf
   Golden-ratio variants differ slightly (about 3/8 : 5/8). https://www.dpreview.com/articles/6426089447/compositional-rules/2
8. **Grayscale separation.** From the grayscale test: luminance contrast ratio between character mean and its background ring (use the 3:1 non-text contrast figure as a floor). https://www.w3.org/TR/WCAG21/

Not reliably measurable (needs the critic's eyes): anatomy correctness, light logic (does one light source explain every shadow), material believability, storytelling, costume design merit. The critic reads these against the rubric.

---

## 5. Level design metrics for a grounded third-person game

### 5.1 Collected numbers
There is no authoritative standard. Numbers differ by project. A level-design reference says to treat metrics as team conventions and to deviate on purpose and consistently. https://book.leveldesignbook.com/process/blockout/metrics

| Metric | Value | Source |
|---|---|---|
| Player capsule (Unreal default) | about 60 cm wide, 176 cm tall (half-height 88 cm) | https://book.leveldesignbook.com/process/blockout/metrics |
| Player capsule (Unity convention) | 1.0 x 1.8 m (or 2.0 m) | same |
| Eye height | 1.5-1.7 m (Unity); 152 cm (Unreal) | same |
| Capsule example | 1.8 m standing, 1.2 m squat, 0.4 m diameter | https://docs.google.com/presentation/d/1OBbnOi_TtGL0vd9onQw2mEldtg6GxWKP/htmlpresent |
| Min hallway width | at least double player width; Unreal table 150 cm; Unity 2.0 m | https://book.leveldesignbook.com/process/blockout/metrics |
| Door | Unreal table 110 x 220 cm; Unity 1.25 x 2.5 m; narrower than hallway | same |
| Stair step | 15 cm rise x 25 cm run (Unreal); real-life 7 in x 11 in | same |
| Stair slope | 30-35 degrees | same |
| Stair landing | every 12-16 steps | same |
| Interior wall height | 3.0 m | same |
| Walkable slope | Character Movement default about 45 degrees (Walkable Floor Z is the cosine of the angle) | https://forums.unrealengine.com/t/question-change-slope-for-character-movement/277151 |
| Third-person passage width | capsule plus two camera arms plus a margin, since players do not walk dead centre | https://sites.google.com/carthage.edu/game-design/lessons/level-design-iii |
| Hallway lesson | 5 units felt too tight, 12 worked, in a third-person project | https://coreydelorenzo.squarespace.com/designblog/2019/6/22/level-design-metrics |
| Cover height (one project) | 0.85 m cover, 0.65 m crouch, 0.75 m crawl, 1.5 m camera height | same |
| Cover height bands | high at least 1.75 m (head height); low 1.0-1.25 m (waist); knee height 0.5 m or less is not cover | https://book.leveldesignbook.com/process/combat/cover |
| Cover heights (second project) | low 1 m, high 2 m; high cover blocks line of sight | https://gamedeveloper.com/design/engaging-level-design-for-combat---pt-3 |
| Cover buffer / lane clearance | 2 m used, author would push to 3 m | same |
| Combat arena example | 30 m x 30 m | same |
| Min cover vs threats | cover must be at least as high as the weapon position on the tallest threat | https://gamedev.net/forums/topic/614769-is-it-possible-to-make-a-cover-system-without-it-being-obvious/ (summary only) |
| Jump distance (stylised third-person) | 5 m | https://coreydelorenzo.squarespace.com/designblog/2019/6/22/level-design-metrics |
| Max walk / run slope | 45 / 30 degrees | same |
| Fall height | 25 m threshold used for damage; designers test it because players try to jump off ledges | same |
| First-person reference stats | step height 8-12 units, jump height 76-99 units, crouch height 42 units, with about 10 units to a foot | https://nikon.bungie.org/misc/hek_tutorial/references/general/halo_player_stats.html |
| Detection / sight example | enemy detection 10-20 m | https://coreydelorenzo.squarespace.com/designblog/2019/6/22/level-design-metrics |
| Weapon range bands (a team shooter's own units) | close 256, medium 1024, long 2048 units; drops of 256 units avoided damage | https://book.leveldesignbook.com/process/blockout/metrics |

Derived by me from the table above:
- Halo-style numbers convert at about 1.2 inches a unit (source), so step about 0.25-0.37 m and jump height about 2.0-2.5 m. These are for a fast arcade first-person game and are too high for a grounded game. Use them only to see the spread.
- Grounded jump length **[Proposal]**: horizontal range of a ballistic jump = v x 2 x sqrt(2h/g). A 0.5 m apex at run speed 4-5 m/s gives a horizontal jump of about 2.5-3 m. Gate gaps at 80 percent of the configured max, not 100.
- Grounded step height **[Proposal]**: auto-step 0.35-0.45 m; vault 0.9-1.3 m; mantle up to 2.0 m. Conflicts with the 45 cm figure in one forum thread (a tuning discussion, not a recommendation). https://forums.unrealengine.com/t/character-with-small-capsule-radius-cant-walk-over-small-objects-or-steep-slopes/267404

Qualitative rules that a validator can still encode:
- Show route options early and use a narrower entrance to make the player face the right way. Keep path widths and angles consistent, since narrow steep approaches look uninviting. https://www.gamedeveloper.com/game-platforms/feature-anatomy-of-a-combat-zone
- A combat zone needs both a kill zone (area exposed with no cover) and defensive cover. Without a kill zone cover is pointless. https://www.gamedeveloper.com/game-platforms/feature-anatomy-of-a-combat-zone
- Less cover is often better, because cover hides threats. Evenly spaced repeated cover boxes feel artificial. Use sharp corners that protect. https://book.leveldesignbook.com/process/combat/cover
- Fights by genre: close and continuous, long and erratic, or mid-range and rhythmic. https://book.leveldesignbook.com/process/combat
- Raising a floor by 1 m breaks line of sight and traversal. https://gamedeveloper.com/design/engaging-level-design-for-combat---pt-3
- Light and effects can pull attention toward the path. https://www.gamedeveloper.com/game-platforms/feature-anatomy-of-a-combat-zone

Gaps in the literature: I found no sourced numbers for corridor-to-arena ratios, sightline lengths, flank-route length, or encounter spacing. Those validator defaults below are my own.

### 5.2 Validator on a grid map
Assume cells of 0.5 m (so a 0.6 m capsule fits one cell and a 2.0 m corridor is 4 cells). Each cell holds: floor height, walkable flag, cover height, tag (path, cover, hazard, door, stair, gap, kill zone). Config file holds the metrics, so a project can override them.

| Check | Method | Default threshold |
|---|---|---|
| Main path clear width | Euclidean distance transform on walkable cells; width along the main route is twice the local distance | at least 2.0 m main path, 1.5 m hard floor; cover lanes at least 2.0 m (buffer 2-3 m) |
| Door width / height | width of door cells; height tag | at least 1.1 m wide, 2.2 m high; narrower than adjoining corridor |
| Capsule clearance | headroom per cell vs 1.8 m (+0.2 m margin) | at least 2.0 m; crawl space at least 0.75 m tagged |
| Step height | max floor delta between adjacent walkable cells on the route | at most 0.45 m for auto-step; 0.15-0.2 m rise on stairs |
| Slope | rise over run between neighbours | at most 45 degrees walkable; run slope 30 degrees; stairs 30-35 degrees |
| Stair landings | count consecutive stair cells | landing every 12-16 steps |
| Jump gap | width of a gap tag along the shortest crossing | at most 80 percent of max jump (about 2.4 m if max is 3 m) |
| Fall height | floor delta at a ledge | warn at over 3 m; block above the damage threshold on the main path |
| Cover heights | classify each cover cell by height | low 1.0-1.25 m, high 1.75 m or more; flag anything between 0.5 and 1.0 m as ambiguous; none under 0.5 m counted |
| Cover density | share of combat cells within 2 cells of cover | **[Proposal]** 10-25 percent; flag evenly spaced repeated cover (std of spacing near zero) |
| Sightlines | cast rays (Bresenham, with height) between cell pairs | **[Proposal]** per-arena longest clear line under a configured max (for example 30 m for a 30 x 30 m arena); every kill zone has at least one cover cell within sprint reach |
| Combat space size | flood fill of cells tagged combat | an arena of at least 20 x 20 m (30 x 30 m is a documented example) |
| Flank routes | count node-disjoint paths from entry to each arena side | at least 2 for each arena |
| Reachability | BFS from start; every key item and exit reachable | 100 percent; no dead-end without a reward or story tag |
| Connectivity of path | main route continuous across floors | all stair and door tags join walkable cells |
| Metric consistency | all pieces on the grid and in clean multiples of 0.5 m | zero off-grid pieces |

Output: a JSON with pass/fail per check, offending cell coordinates, and a plan view with violations overlaid, so the critic and the builder see the same thing.

---

## 6. Proposed realism rubric and automatic gates

### 6.1 Twelve criteria
Score each page 1-5 with one sentence of visible evidence. Use the same protocol as the cartoon rubric: pass = mean 4.0 or more with no score under 3. For a realism track **[Proposal]** use a stricter rule: no criterion under 3, no more than two criteria at 3, and the two criteria `light_logic` and `value_structure` need 4 or more, since these are what separate realistic from cartoon work.

Anchors (1 / 3 / 5):

1. `silhouette_read` - Silhouette and shape at small size.
   1: unreadable or confusable at 64 px. 3: role identifiable; some interior detail lost. 5: instantly named at icon size, unique hook, distinct from every other character.
2. `value_structure` - Value grouping and key.
   1: mid-grey mud, no groups. 3: 3-5 groups visible but some floaters. 5: clean 3-5 value groups, notan holds in squint test, accents deliberate.
3. `focal_hierarchy` - Focal point and eye path.
   1: no clear focus or competing foci. 3: focus found but contrast or placement weak. 5: one focus by contrast, edges and chroma, on a deliberate placement, lines lead to it, no distracting tangents.
4. `light_logic` - One coherent light setup.
   1: shadows disagree. 3: one key evident, fill and bounce vague. 5: key, fill, bounce and cast shadows all explainable by named sources, with terminator, core shadow and occlusion in right order.
5. `form_rendering` - Form turning and volume.
   1: flat shapes or unrelated shading. 3: volumes read, core shadow and bounce inconsistent. 5: planes turn convincingly; core shadow, reflected light, occlusion and cast shadow consistent on every major form.
6. `material_fidelity` - Specular vs diffuse and surface read.
   1: everything looks like one plastic. 3: metals and cloth differ. 5: each material in the callout reads right (metal tinted reflection, rough cloth soft, wet glossy), with believable wear.
7. `edge_control` - Hard, soft and lost edges.
   1: uniform outline or edges everywhere. 3: some variety. 5: hardest edges at focus, softer and lost elsewhere and with depth, edge variety guides the eye.
8. `depth_atmosphere` - Planes and atmospheric perspective.
   1: flat; background as sharp and saturated as foreground. 3: some value separation. 5: contrast, saturation and detail fall off with depth in measurable steps; overlap and scale cues agree.
9. `colour_temperature` - Palette and key/fill temperature.
   1: clashing, unrelated hues. 3: cohesive palette; temperature pair weak. 5: locked palette hierarchy, warm/cool key and fill pair, accent on the focus, colour supports mood.
10. `anatomy_proportion` - Figure and creature structure.
    1: wrong or inconsistent between views. 3: plausible, generic. 5: deliberate head count, landmarks right, weight shift and gesture believable, hands and feet right, consistent across views.
11. `scale_metrics` - Scale and measurable consistency.
    1: no scale cue; metrics broken. 3: scale bar or human reference present; some numbers off. 5: everything stated in metres, 1.8 m reference present, door/step/cover/corridor values match the metrics table and validate.
12. `production_usability` - Handoff quality.
    1: modeller could not start. 3: ambiguous details or missing views. 5: orthographic views aligned on guides, numbered callouts for material and costume, prop dimensions, labelled, blind-description test passes.

Notes for application:
- For level maps read `silhouette_read` as landmarks readable, `material_fidelity` as surface/zone notation, and `scale_metrics` as validator result. Score them anyway so rounds compare (same idea as the cartoon rubric).
- Review order **[Proposal]**: automatic gates first (cheap), then the independent critic with image and rubric only, then the author fixes the two lowest criteria, repeating up to round 4 for realism. Compare section 4.1 of this file for feedback discipline (one voice, name the problem, not the fix).

### 6.2 Automatic image gates
Every threshold below is a **[Proposal]** to calibrate on a sample of the track's own output, because no source gives universal numbers for these. The cited sources justify the measure, not the number. Gates return pass, warn or fail with the measured value, so the critic can see them.

| Gate | Measure | Fail if | Warn if | Basis |
|---|---|---|---|---|
| G1 value range | luminance 2nd and 98th percentile (0-1) | span under 0.45 | span under 0.6 | squint and value-structure advice, https://www.sessions.edu/notes-on-design/looking-at-light-value-structures-2/ |
| G2 value clipping | share of pixels at pure black or white | over 5% | over 2% | avoid crushed tonal range |
| G3 value grouping | posterize luminance to 5 bins; share held by the 3 largest bins | under 70% | under 80% | https://www.proko.com/s/tnpN and https://www.sessions.edu/notes-on-design/looking-at-light-value-structures-2/ |
| G4 floater count | connected regions under 0.5% of area, with a value in a different group than their neighbours, outside the focal box | over 12 | over 6 | floaters guidance, https://www.proko.com/s/tnpN |
| G5 focal contrast | luminance contrast ratio (WCAG form) between focal box and its surround ring | under 1.5:1 | under 2:1 | https://www.w3.org/TR/WCAG21/ for the formula, thresholds mine |
| G6 focal edge hierarchy | mean gradient magnitude (or Laplacian variance) in the focal box divided by the same measure over the rest | under 1.0 | under 1.3 | hard edges at the focus, https://drawpaintacademy.com/edges/ |
| G7 focal placement | distance of focal box centre to nearest of the four thirds points, divided by shorter image side | over 0.20 | over 0.12 | https://en.wikipedia.org/wiki/Rule_of_thirds ; exempt a declared symmetrical composition |
| G8 centre trap | focal centre within 0.05 of image centre | for portrait or sheet pages: skip | warn | thirds rule discourages centring |
| G9 depth contrast falloff | luminance standard deviation in the background band divided by that in the foreground band | over 1.0 | over 0.8 | https://drawpaintacademy.com/atmospheric-perspective/ |
| G10 depth saturation falloff | mean chroma (CIE Lab C*) in background band divided by foreground | over 1.0 | over 0.85 | https://human.libretexts.org/Courses/Coalinga_College/Drawing_Perspectives/05%3A_Atmospheric_Perspective/5.03%3A_Visual_Characteristics_of_Atmospheric_Perspective |
| G11 depth lightness / blue shift | background mean L* minus foreground mean L*, and hue shift toward the atmosphere colour | background darker and warmer than foreground with no fog or sunset tag | - | https://drawpaintacademy.com/atmospheric-perspective/ |
| G12 palette adherence | share of pixels within CIEDE2000 12 of the nearest palette colour (palette plus its tints and shades) | under 85% | under 92% | locked palette idea in the cartoon rubric; thresholds mine |
| G13 palette size | number of Lab clusters holding over 2% of pixels | over 10 | over 7 | cohesion |
| G14 key/fill temperature | mean hue-temperature difference (for example b* in Lab) between lit mid-tones and shadow mid-tones | difference under 3 on a colour image | under 6 | https://jamesgurney.substack.com/p/chromatic-shadows |
| G15 silhouette at small size | binarise the figure mask at 64 px tall, upscale and compare to the full mask by IoU | IoU under 0.80 | under 0.88 | shrink test, https://www.innovecsgames.com/?p=19458 |
| G16 silhouette distinctness | pairwise IoU of normalised silhouettes (cast line-up) | over 0.75 | over 0.6 | side-by-side test, same source |
| G17 grayscale separation | WCAG contrast ratio of figure mean luminance vs background ring | under 2:1 | under 3:1 | grayscale test, same source; 3:1 floor from https://www.w3.org/TR/WCAG21/ |
| G18 sharpness floor | variance of Laplacian of the whole page, relative to the track's own baseline | under 50% of baseline | under 70% | https://pyimagesearch.com/2015/09/07/blur-detection-with-opencv/ (absolute 100 is not portable) |
| G19 turnaround alignment | detected top of head, ankle line and widest point per view | heights differ by over 2% across views | over 1% | turnaround purpose, 1.2 |
| G20 proportion read-back | measured height / head height from the figure mask vs declared | off by over 0.5 head | over 0.25 | section 3 |
| G21 colour script arc | per beat mean L* and chroma vs the written intent (up or down) | sign disagrees on over 1 of 3 beats | on 1 | https://animation.binus.ac.id/2025/12/09/color-scripting-and-emotional-arch/ |
| G22 level validator | section 5.2 checks | any hard check fails | any soft check fails | section 5 |

How to find the focal box and depth bands: the script that draws the image already knows both (it placed the hero and the background). Have it write a sidecar JSON with `focal_box`, `bands` (fg/mid/bg rectangles or masks), `palette`, `figure_mask` and `declared_head_count`. This avoids unreliable saliency models. Where a model is needed, a saliency map is the method the composition research uses. https://stuff.mit.edu/afs/sipb/user/biyeun/Public/6.815/presentation/buczyk_mbennie_composition.pdf

Calibration plan **[Proposal]**: run the gates on 10 to 20 reference images (own good and bad outputs), set warn at the 25th percentile of the good set and fail past the worst good image, and store thresholds in one config file with a version. Re-run gates after every critic round, so a fix that hurt another measure is caught.

---

## 7. Suggested impact on concept-forge

1. Add a `realism` track flag next to the cartoon track, with its own rubric file (`critique-rubric-realism.md`) built from section 6.1, and a gates script producing the table in 6.2.
2. Drawing scripts take head count, style (grounded or heroic), key light direction, key/fill temperature pair and palette as explicit parameters, and write the sidecar JSON.
3. Sheets add the scale bar, callout leaders and aligned guide lines (section 1.2).
4. The level map keeps its grid and gains the metrics config and the validator of 5.2.
5. Keep the cartoon rubric untouched. Realism needs an extra critic round and stricter pass rule.

## 8. Source list (grouped)

Process and deliverables: https://www.creativebloq.com/how-to/concept-design-tips-for-artists/2 , https://www.pressreader.com/australia/imagine-fx/20140815/283124247039245 , https://www.innovecsgames.com/?p=19458 , https://www.studiobinder.com/blog/what-is-a-color-script-definition/ , https://animation.binus.ac.id/2025/12/09/color-scripting-and-emotional-arch/ , https://www.proko.com/lesson/how-to-thumbnail-for-concept-art , https://www.sketchbook.com/blog/pro-series-concept-art
Light and form: https://www.proko.com/course-lesson/elements-of-light-and-shadow , https://www.sessions.edu/notes-on-design/looking-at-light-the-anatomy-of-a-shadow/ , https://www.muddycolors.com/?p=66610 , https://jamesgurney.substack.com/p/chromatic-shadows , https://drawpaintacademy.com/atmospheric-perspective/ , https://drawpaintacademy.com/edges/ , https://docs.unity3d.com/ru/2018.3/Manual/StandardShaderMetallicVsSpecular.html , https://www.proko.com/s/tnpN , https://www.sessions.edu/notes-on-design/looking-at-light-value-structures-2/ , https://www.virtualartacademy.com/notan/
Anatomy: https://en.wikipedia.org/wiki/Body_proportion , https://lifedrawing.academy/drawing-lessons/body-proportions , https://lifedrawing.academy/drawing-lessons/contrapposto
Critique and measurement: https://www.muddycolors.com/2014/02/10-things-evaluate-your-painting/ , https://www.muddycolors.com/2025/12/master-check-list-for-sketches/ , https://pyimagesearch.com/2015/09/07/blur-detection-with-opencv/ , https://www.w3.org/TR/WCAG21/ , https://en.wikipedia.org/wiki/Rule_of_thirds , https://stuff.mit.edu/afs/sipb/user/biyeun/Public/6.815/presentation/buczyk_mbennie_composition.pdf
Level design: https://book.leveldesignbook.com/process/blockout/metrics , https://book.leveldesignbook.com/process/combat/cover , https://book.leveldesignbook.com/process/combat , https://coreydelorenzo.squarespace.com/designblog/2019/6/22/level-design-metrics , https://gamedeveloper.com/design/engaging-level-design-for-combat---pt-3 , https://www.gamedeveloper.com/game-platforms/feature-anatomy-of-a-combat-zone , https://nikon.bungie.org/misc/hek_tutorial/references/general/halo_player_stats.html , https://sites.google.com/carthage.edu/game-design/lessons/level-design-iii
