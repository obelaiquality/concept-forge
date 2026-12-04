# Living design documents and studies

Existing concept.json and generated drawing sheets remain compatible. A project may optionally add design.json (version 1), a collection of artefacts with id, section, title, intent, status, variants, preferred, decision and questions. Allowed sections: vision, art-direction, world, narrative, storyboards, characters, levels, mechanics, abilities, ui, audio, decisions. Every variant has id, title and description, with optional project-relative preview, scene and study. Use separate source paths for alternatives. Only a human can accept a direction; record the decision. See examples/saltline/design.json.

## Authoring
- Vision/art direction: explore themes, palette, lighting, silhouettes and materially distinct directions. Draw using native Drawing MCP; retain all variants.
- Narrative/storyboards: compare beat/shot alternatives, preserve the existing viewer, use native animation for animatics.
- Character: description, motivation, relationships, silhouette, expressions, costume, pose and movement; reuse drawing kits.
- Environments/levels: existing illustrated maps plus optional level study referencing a concept.json level ID. Current viewer interprets a 2D grid as a blockout, in metres, with wall-height control; no independent multi-storey geometry editor yet.
- Mechanics: define rules, feedback, trade-offs, questions; use the projectile example for a bounded study. It is not a general-purpose game engine.
- Abilities/effects: native layered motion study plus optional spatial ability shape, height, range, spread, anticipation and horizontal footprint; no 3D collision physics.
- UI: draw screens, flows and interaction states with the existing drawing tools; record alternatives and intent. A dedicated UI prototype widget is not part of this first increment.
- Audio: direction, sound-event descriptions and timing; no audio renderer in this increment.
- Decisions: record the human decision, alternatives and rationale; no automatic mutation from browser exports.

## Native animation
A scene can contain canvas, animation: {frames, fps}, steps and save: {animation: "out/study.gif", png: "out/last.png"}. Frame numbers start at 1. Use select_frame, next_frame with clearLayers, and native drawing tools. Explicit save_canvas steps can export individual PNGs and are tracked by the build cache. Avoid save_frames directory export for cached builds; it requires a new or empty directory. The existing static scene format is unchanged. Run:
    node scripts/forge.mjs run examples/saltline/studies/pulse.scene.json
    node --test test/design-studies.test.mjs test/animation-scene.test.mjs
    cd docs-site && npm ci && npm run build

## Browser
Existing Astro site and artwork stay intact. DesignDocument renders a project's declared variants and notes. Include it on an example MDX page with id; the Saltline page is the first integration. The docs sync step copies previews into the static site and renders a declared native scene only when its preview is missing. If a scene is revised, rerun its forge build before publishing. Three.js is bundled with the docs, loaded on demand, and receives data rather than executable project scripts. Orbit, pan, zoom, top/eye/isometric viewpoints and JSON export are supported. Close releases GPU resources. Static illustration and written design remain usable without WebGL. Exports are proposals; review and apply them to source through the agent.

## Review contract
Verify that the requested artefact communicates design intent, alternatives survive, untouched art stays byte-identical, and parameters have clear units. Technical checks verify integrity and mechanics assumptions; critics, image gates and level solvability checks are optional design aids. Never treat automated scores as creative approval. Do not infer fun from a simulated interaction.
