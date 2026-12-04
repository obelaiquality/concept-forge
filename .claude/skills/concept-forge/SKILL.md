---
name: concept-forge
description: Agentic game pre-production and creative iteration. Use for game ideation, art direction, narrative, storyboards, characters, environments, levels, mechanics, abilities, animation, VFX, UI and design documents, using native Drawing MCP art and optional browser studies.
---

# Concept Forge

Create or refine the requested creative artefact. The living design document is the presentation and discussion surface; Drawing MCP is the artistic engine. Three.js is an optional medium for spatial or interactive questions, never a replacement for artwork. Do not build production gameplay, force a full pack, or treat critic scores as approval.

FORGE is the repository root. Preserve existing concept.json, scenes, artwork, and user-approved decisions. Read the target project and its current design.json (if present) before writing. Read [character-motion-ui](references/character-motion-ui.md) for pose consistency, effects and illustrated interface studies. Read [art-direction](references/art-direction.md) for perspective, materials, lighting and character construction. Read [creative-iteration](references/creative-iteration.md) and the relevant specialist guide. For visual development, read [creative-studio](references/creative-studio.md).

## Workflow

1. Identify the requested scope, creative intent and unresolved question. If the request is narrow, change only that artefact.
2. Explore genuinely distinct directions when asked or useful. Prefer rough silhouette/value/composition studies before investing in detailed art; do not confuse colour swaps with design alternatives. Keep each alternative under a stable artefact/variant ID, with its own source, preview and notes. Do not overwrite a preferred variant. Only the human selects an accepted direction.
3. Choose the appropriate medium: native Drawing MCP for concept art, characters, environments, visual UI and storyboards; native frame animation for motion/VFX; structured text and diagrams for narrative/systems; optional Three.js for level geometry and isolated mechanics/ability studies. Use real dimensions, scale references, contextual obstacles and labelled camera viewpoints; use declarative spatial scenes for verticality. State the assumptions of each study. Do not substitute generic SVG for requested illustration.
4. Generate or modify only affected sources. Use the existing kit and scene runner; for a narrow scene run `node FORGE/scripts/forge.mjs run <scene>`. Inspect the actual rendered images. For full packs the existing check/gen/build commands remain available.
5. Record intent, alternatives, open questions, evidence and human decisions in design.json; update the existing Astro document. Do not invent accepted decisions. A parameter export is a proposal, not an automatic source edit. Validate project/artefact/derived_from identity, retain the parent variant, and store the revised study under a new variant ID. Add related artefact links and flag downstream implications rather than automatically rewriting them.
6. Present actual visuals, source links, alternatives, trade-offs and targeted next questions. Run technical validation appropriate to the artefact; use image gates, level solver and specialist critics only when useful or explicitly requested. Never block exploratory work on subjective scores. Clearly distinguish an untested hypothesis, simulated result, and actual playtest.

## Existing drawing standards

For cartoon and realism, retain the project palette, shape language, light direction and layered rendering recipes. For realism read references/realism.md and use kit-real.mjs. For a full concept pack see docs/CONCEPT-SPEC.md; use scope for partial legacy packs. For an exploratory document use docs/DESIGN-STUDIES.md; not every section needs concept.json or a generated sheet.

### 4-6 Draw

Read `references/drawing-recipes.md` before the first scene: it has the tested layer stack, the flat-part, outline and crescent-shadow recipes, faces, and the pitfalls that silently hide layers. Then read the matching guide:

| Drawing | Guide | Output |
|---|---|---|
| Character views, expressions, poses | `references/characters.md` | transparent PNG, one per view |
| Set key art | `references/sets.md` | 1280x720 opaque PNG |
| Storyboard panels | `references/storyboard.md` | 960x540 PNG that loads character and set PNGs |

Scene file pattern (paths resolve from the scene file's folder):

```json
{
  "canvas": { "width": 512, "height": 640 },
  "steps": [
    { "tool": "add_layer", "name": "body" },
    { "tool": "draw_gradient", "layer": "body", "shape": "ellipse", "cx": 256, "cy": 420, "rx": 150, "ry": 140, "color": "#7bbf5a" },
    { "tool": "view_canvas", "saveAs": "../views/mossy-front.png" }
  ],
  "save": { "png": "../out/mossy-front.png" }
}
```

Run one scene while you draw it, and read the image it makes:

```bash
node FORGE/scripts/forge.mjs run examples/<id>/characters/mossy/front.scene.json --force
```

Real scenes run to hundreds of steps, so do not type them by hand. Write a small `build.mjs` per folder (`characters/<id>/build.mjs`, `sets/build.mjs`, `panels/build.mjs`) that uses `FORGE/scripts/lib/kit.mjs` (API in `FORGE/docs/KIT.md`) to write the scene JSON, then run it. The kit gives you parts with the right layer order and palette crescent shadows, resampled smooth shapes, stars, drops, vines, speech bubbles and sprite placement. The build script is the source; the scene JSON it writes is the reviewable output. Start every build script with `usePalette(concept.palette)`, or the kit's default colours leak into your scenes.

Shared parts can also go in a `*.steps.json` file (`{ "steps": [...] }`) included with `{ "use": "parts/body.steps.json", "dx": 0, "dy": 0, "s": 1 }`; with `s` other than 1, pin the baseline with `dx = 256*(1-s)`, `dy = 600*(1-s)`. Read the runner's header comment for the other step keys (`above`/`below` on `add_layer`, `placeholder` on `load_image`, `saveAs` on `view_canvas`).

### 7 Generate and build

```bash
node FORGE/scripts/gen.mjs examples/<concept-id>
node FORGE/scripts/forge.mjs build examples/<concept-id>
```

`gen.mjs` writes `gen/*.scene.json` (level map, beat chart, board, character sheets, set sheets). Never edit those by hand; change `concept.json` and generate again. `build` runs every scene in dependency order, in parallel, and caches by content hash. A missing asset shows as a labelled grey box, so you can review the board layout early.



## Specialist references

- Story and narrative: references/story.md; storyboard: references/storyboard.md; branching dialogue, quests and systems: references/narrative-systems.md
- Drawing: references/drawing-recipes.md, references/characters.md, references/sets.md, references/realism.md
- Level planning: references/level-design.md; spatial studies: docs/DESIGN-STUDIES.md
- Motion, mechanics, abilities and UI: docs/DESIGN-STUDIES.md
- Optional critiques: references/critique-rubric.md, references/critique-rubric-realism.md, references/critique-rubric-play.md
