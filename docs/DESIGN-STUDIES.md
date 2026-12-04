# Living design documents and studies

Existing concept.json and generated drawing sheets remain compatible. A project may optionally add design.json (version 1), a collection of artefacts with id, section, title, intent, status, variants, preferred, decision and questions. Allowed sections: vision, art-direction, world, narrative, storyboards, characters, levels, mechanics, abilities, ui, audio, decisions. Every variant has id, title and description, with optional project-relative preview, scene and study. Use separate source paths for alternatives. Only a human can accept a direction; record the decision. See examples/saltline/design.json.

## Authoring
- Vision/art direction: explore themes, palette, lighting, silhouettes and materially distinct directions. Draw using native Drawing MCP; retain all variants.
- Narrative/storyboards: compare beat/shot alternatives, preserve the existing viewer, use native animation for animatics.
- Character: description, motivation, relationships, silhouette, expressions, costume, pose and movement; reuse drawing kits.
- Environments/levels: existing illustrated maps plus optional level study referencing a concept.json level ID. The grid viewer interprets a 2D grid as a blockout in metres. Independent declarative multi-storey spatial studies are also supported; neither is a full geometry editor.
- Mechanics: define rules, feedback, trade-offs, questions; use the projectile example for a bounded study. It is not a general-purpose game engine.
- Abilities/effects: native layered motion study plus optional spatial ability shape, height, range, spread, anticipation and horizontal footprint; no general 3D collision physics.
- UI: draw screens, flows and interaction states with the existing drawing tools; record alternatives and intent. A dedicated UI prototype widget is not part of this first increment.
- Audio: direction, sound-event descriptions and timing; no audio renderer in this increment.
- Decisions: record the human decision, alternatives and rationale; no automatic mutation from browser exports.

## Native animation
A scene can contain canvas, animation: {frames, fps}, steps and save: {animation: "out/study.gif", png: "out/last.png"}. Frame numbers start at 1. Use select_frame, next_frame with clearLayers, and native drawing tools. Explicit save_canvas steps can export individual PNGs and are tracked by the build cache. Avoid save_frames directory export for cached builds; it requires a new or empty directory. The existing static scene format is unchanged. Run:
    node scripts/forge.mjs run examples/saltline/studies/pulse.scene.json
    node --test test/design-studies.test.mjs test/animation-scene.test.mjs
    cd docs-site && npm ci && npm run build

## Browser
Existing Astro site and artwork stay intact. DesignDocument renders a project's declared variants and notes. Include it on an example MDX page with id; the Saltline page is the first integration. The docs sync step copies previews into the static site and runs the declared native scene through Forge's content cache, rebuilding when the source or output changes. Three.js is bundled with the docs, loaded on demand, and receives data rather than executable project scripts. Orbit, pan, zoom, top/eye/isometric viewpoints and JSON export are supported. Close releases GPU resources. Static illustration and written design remain usable without WebGL. Exports are proposals; review and apply them to source through the agent.

## Review contract
Verify that the requested artefact communicates design intent, alternatives survive, untouched art stays byte-identical, and parameters have clear units. Technical checks verify integrity and mechanics assumptions; critics, image gates and level solvability checks are optional design aids. Never treat automated scores as creative approval. Do not infer fun from a simulated interaction.

## Creative continuity and contextual studies

Every study can declare a `parameters` object. Controls initialise from the validated source configuration. Reset restores the saved parameters; export includes version, project, artefact, derived_from, complete study configuration and notes. Import checks identity and kind and changes parameters only. It does not overwrite source. To retain an experiment, copy its study configuration into a new independently named variant and record its provenance in the description/decision. Optional `related` lists existing artefact IDs; links are context, not automatic rebuild dependencies.

Projectile studies include a 1.8 m reference mannequin, launch height, adjustable cover and target, distance ticks, apex and first point impact. A dashed curve shows unobstructed free flight. Collisions are analytic intersections with static rectangles in the trajectory plane, not rigid-body physics. The camera refits the trajectory when settings change. Ability studies have adjustable active and recovery times and remain horizontal footprint checks, not volumetric hit tests.

A `spatial` study defines `scene.objects` (box, wall, platform, stairs, ramp, person, prop), optional routes, sightlines and cameras. Positions and sizes use metres, Y is up, positions are bottom-centres, yaw is degrees around Y. Objects have unique IDs, size, position, optional colour and label; stairs require 2–32 steps. Routes and sightlines are labelled point sequences. Cameras have position and target. Layer toggles are visual only. No solver, collision, mesh editing or automatic geometry conversion is implied. See the independent Saltline vertical study.

The renderer uses bounded schemas shared with Node tests. Agent-authored executable browser code is not required. Existing version-1 documents remain compatible.

### Example: add an independently saved study variant

```json
{
  "id": "low-arc",
  "title": "Low arc alternative",
  "description": "Derived from ballistic; compare low cover clearance.",
  "study": {
    "kind": "projectile",
    "parameters": {
      "speed": 10,
      "angle": 10,
      "gravity": 9.81,
      "launchHeight": 1.4,
      "coverHeight": 1.5,
      "coverDistance": 4,
      "targetDistance": 10,
      "playback": "1"
    }
  }
}
```

The initial Saltline experiments use a 10° arc and 40° arc with equal speed. The low arc hits cover at 3.825 m; the high arc clears it by at least 1.886 m and first intersects the target at 9.7 m. This is a design experiment, not a proposed Saltline combat mechanic.

CI runs the native Node suite, the Astro build and a headless Chromium smoke test (isolated Playwright installation). The browser test checks saved variants, first-impact readouts, proposal export/import, reset, camera presets and layer controls; screenshots are uploaded as a workflow artefact.

## Creative Studio: ordered multimedia

A project may consist of only design.json and native scenes. Full-pack concept.json is not necessary. A variant retains its legacy preview/scene/study fields, or contains ordered blocks: text, image, gallery, motion and study. Image blocks use path and alt; gallery images use the same fields. Motion frames use path, durationMs and label, with an optional native GIF. Each visual block or frame may declare a project-relative scene path; the publishing script builds only the referenced native scenes and their dependency closure. Paths and block limits are validated. Motion previews are inspection tools, not a full animation editor.

See examples/creative-studio for three merchant forms, independent silhouette studies, material swatches, an authored seven-frame gesture, three observatory compositions and two animatic orders. All are exploratory and have no accepted direction. To regenerate the checked-in scene sources:

    node examples/creative-studio/build.mjs
    node scripts/forge.mjs build examples/creative-studio --no-gen
    cd docs-site && npm ci && npm run build

The scene generators are the authoritative drawing instructions; the scene JSON is committed for review and reproducibility. PNG/GIF output is generated by the native Drawing MCP runner. CI publishes creative renders and browser screenshots as downloadable workflow artefacts. This is not a claim of production-quality concept art.

## Art direction and composition references

A spatial viewer can export a PNG of the current view or a versioned composition JSON containing the camera, viewport, geometry, parameter values and layer visibility. The PNG is a visual reference; the JSON is reproducible source data. The browser never edits repository files. For a native perspective construction guide run `node scripts/composition-guide.mjs reference.json guide.scene.json`, then `node scripts/forge.mjs run guide.scene.json`. The guide supports convex primitive faces with near-plane and viewport clipping; persons are boxes and painter ordering is approximate, not depth-buffer rendering. The guide is for composition, not final art. Develop a separate native Drawing MCP scene and retain the reference and earlier variants. See examples/art-direction.

## Character, motion and illustrated UI studies

Use scripts/lib/pose-study.mjs for a lightweight side-view proportion construction, with fixed limb lengths and authored joint angles. It does not solve anatomy, contact, rigging or production animation. Draw the character over the guide in native Drawing MCP, preserve costume anchors and compare key poses. Reuse the motion block for environmental effects and gestures. An optional ui media block contains initial and states; each state has id, label, PNG path, optional scene and actions. Each action has id, label, rect [x,y,w,h] in normalised image coordinates and target (or disabled:true without target). The native drawing supplies all screen artwork; the browser provides accessible clickable hotspots and local state transitions, plus reset. There is no game logic, executable project code or repository mutation. See examples/workshop-studies.

## Branching narrative and systems sketches

A `choice` block defines a small local interaction with `resources` (id, label, initial, max), `initial` node ID and `nodes` (id, title, text, optional speaker/objective/image/scene, choices). Choices have id, label, target, optional requires (minimum resource values), delta (integer changes) and feedback. A node with no choices is an ending. Zero-resource dialogue is supported. The viewer shows objectives, current resources, unavailable choice explanations, history, undo, reset and JSON trace export. Transitions are atomic and bounded; no arbitrary code or backend. The topology validator rejects dangling targets and unreachable nodes, not all resource-dependent deadlocks. Explicitly document assumptions; retain variants and use static native diagrams where interactivity adds no value. See examples/canal-courier.

## Obel Studio hand-off

Export an explicit existing design variant with `node scripts/studio-handoff.mjs PROJECT ARTEFACT VARIANT OUTPUT.json`. It validates the original design document, records its hash, checkout commit/cleanliness, chosen variant, decision status and referenced media/source hashes. Missing generated previews are pending; missing declared scene sources fail. It never promotes a creative choice or production asset. This is a local transfer document, not a new GDD or public-site upload. Do not place private game assets or evidence in this public repo. The renderer cache now hashes the runtime tree, runner and package metadata; CI compares vendored and pinned enhanced Drawing MCP using the existing tests and site/browser checks. Vendor source is not replaced until compatibility is demonstrated.
