# 01 Existing skills and prompts: what to borrow for concept-forge

Sources read directly: anthropics/skills (canvas-design, algorithmic-art, skill-creator, README), the Anthropic skill best-practices doc, three private house-style skills (a game-development workflow, a prop-placement checker and a visual review skill). Community game skills are known from registry listings only (not verified line by line).

## 1. SKILL.md format best practice (checkable rules)
Source: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices ; https://github.com/anthropics/skills
- Frontmatter: `name` (<=64 chars, lowercase/digits/hyphens, no "claude"/"anthropic") and `description` (non-empty, <=1024 chars, no XML tags). `license` and `compatibility` are optional.
- Description is the trigger. Third person. Say what it does AND when to use it, with concrete trigger phrases ("character sheet", "storyboard", "level map", "concept art", "pre-production"). skill-creator advises slightly "pushy" wording because Claude under-triggers; add near-miss negatives ("not for final 3D assets").
- Body under 500 lines, imperative voice, explain the why instead of shouting ALWAYS/NEVER.
- Progressive disclosure, 3 levels: metadata always loaded; SKILL.md on trigger; `references/`, `scripts/`, `assets/` on demand.
- Keep references ONE level deep from SKILL.md (nested links get partial `head` reads). Put a table of contents on any reference over ~100 lines.
- Split references by variant/domain (`references/characters.md`, `sets.md`, `storyboard.md`, `levels.md`) so only one loads.
- Scripts: say explicitly "run X" vs "read X". Scripts must handle errors themselves and have no unexplained magic constants. Verbose validator errors that list valid options let the agent self-fix.
- Descriptive file names, forward slashes only.
- Default plus one escape hatch, not a menu of options.
- Name: gerund or noun-phrase (`concept-forge` is fine, `forging-game-concepts` is the doc's preferred style).
- MCP tools: refer to them fully qualified, `drawing-mcp:<tool>` style, or the agent fails to find them.
- Test with Haiku, Sonnet and Opus; at least 3 evals written before extensive docs; compare against a no-skill baseline.

## 2. What to borrow, by source
**canvas-design** (https://github.com/anthropics/skills/tree/main/skills/canvas-design)
- Two-artifact pattern: a written philosophy (.md) first, then the artwork. Map to: `style-bible.md` (one named visual movement, palette, line weight, shape language) then every sheet.
- Fixed "subtle conceptual reference" step. Map to: one story motif repeated across character, set, panel.
- Mandatory final refinement pass that polishes instead of adding elements. Map to a bounded critique loop (max 2-3 rounds, only fix listed defects).
- Explicit checklist at the end (margins, no overlap/clipping, limited palette, original not copied). Make ours machine-checkable (section 4).
- Ships fonts in `canvas-fonts/`. Bundle 1-2 open fonts for labels.

**algorithmic-art** (https://github.com/anthropics/skills/tree/main/skills/algorithmic-art)
- Fixed template with marked FIXED vs VARIABLE regions, seeded randomness, same seed gives same output. Map to: HTML/SVG sheet templates in `assets/`, seed in every manifest, deterministic re-render.
- Phased workflow: philosophy, seed, implementation, interactive viewer, variations. Map to: brief, style bible, sheets, gallery viewer, variants.

**skill-creator** (https://github.com/anthropics/skills/tree/main/skills/skill-creator)
- `evals/evals.json`, with-skill vs baseline runs, benchmark aggregation, description tuning on ~20 should/should-not trigger queries with a 60/40 train/test split. Reuse as our "iterate" harness and as portfolio evidence.

**Local house style** (read in full)
- Workflow skill: numbered sections, tables for lanes and limits, explicit lock and slot discipline, a `reference/` split, a "BLOCKING" definition for reviews. Borrow: lane table (CPU-light drawing is parallel, exclusive resources are locked), one reviewer per artifact (a reviewer handed a whole chain truncates), batch verification.
- Placement skill: numbered rules, each with a measurable threshold and a "prove it with mutants" clause. Borrow: measure-don't-guess (store each character's proportions, e.g. head-to-body ratio and palette, in a data file; one helper derives positions; audit offline; mutation-test the validator with deliberately bad inputs).
- Visual review skill: every eye read yields (1) the answer and (2) a look pass over the whole frame via a table "Look at / Typical opportunity"; a JSONL register script; priority table; "close the loop only after reading the after frame"; explicit limits (no real brands, no text on models). Borrow: critique table, register of findings with state (open, fixed, verified), before/after pairs, ethics limits.
- Common house features: frontmatter with long, trigger-rich description, tables over prose, short numbered sections, scripts for state, a Limits section.

## 3. Game-design / art skills that exist (registry listings, unverified internals)
- Claude Code Game Studios (49 agents, 75 skills, `/art-bible`, `/team-level`, `design/levels/<name>.md`, hooks, templates, `modes.rigor` minimal/standard/full): https://github.com/Donchitos/Claude-Code-Game-Studios
- game-designer (hands concept art to a separate skill): https://claude-plugins.dev/skills/@edhahn/agent-skills/game-designer
- level-design (blockout, greybox, pacing): https://claudeskills.info/skills/gamedev-skills/awesome-gamedev-agent-skills/level-design/
- game-design-document: https://claudemarketplaces.com/skills/ityes22/game-design-document/game-design-document
- game-world-design: https://claudskills.com/skills/game-world-design/
- Game Designer Toolkit (GDD template, level framework): https://clawhub.ai/skill/game-designer-toolkit
- Aggregators: https://www.skills.sh , https://skillsmp.com , https://tessl.io/registry

Borrow from Game Studios: art-bible-gates-assets idea, a `rigor` dial, per-level doc under a fixed path, a consistency-check across documents (do the character names, palette and props agree across sheets, set and panels?).

## 4. Gaps concept-forge can fill (the portfolio angle)
- No found skill produces visual pre-production artifacts (character turnaround, set sheet, storyboard, level map). Existing game skills output markdown docs only; concept-art is a "hand off elsewhere" boundary.
- None gives a render-and-critique loop: draw, rasterize, look at the image, fix named defects. Canvas-design's refinement is prose-only.
- None binds story to level design (beats mapped to rooms, pacing curve, key/lock graph) in one artifact.
- None has deterministic validators for art (palette count, bounds, label overlap, cross-sheet consistency).
- None ships an eval harness with before/after evidence. We can: evals.json, baseline vs skill, a gallery.

## 5. Proposed concept-forge skill layout
```
concept-forge/skills/concept-forge/
  SKILL.md                 (<150 lines: workflow, checklist, links)
  references/
    style-bible.md  characters.md  sets.md  storyboard.md  level-design.md
    story-beats.md  drawing-mcp-recipes.md  critique-rubric.md
  scripts/
    validate_manifest.py   (schema: names, palette <= N colours, ids)
    check_sheet.py         (bounds, overlap, palette, label legibility on SVG)
    render_preview.py      (SVG to PNG for the visual critique read)
    consistency.py         (cross-sheet: same character colours/proportions)
    register.py            (JSONL findings: open/fixed/verified, like look_register)
  assets/  templates/*.svg  fonts/
  evals/evals.json
```
Description draft (third person, <1024 chars): "Creates cartoon pre-production concept art for small game ideas with the drawing-mcp tools: style bible, character sheets, set sheets, storyboards, level maps with story beats. Use when the user asks to concept, storyboard, design characters, environments or levels, or pitch a game idea visually before building. Not for final 3D assets or engine code."

## 6. Concrete workflow rules to adopt
1. Order: brief (one page) -> style bible -> characters -> sets -> story beats -> storyboard -> level map -> gallery. Gate each step on the style bible existing.
2. Every sheet has a JSON manifest (ids, palette, proportions) next to the SVG; validators read the manifest, not the picture.
3. After each render: run validators, then view the PNG and fill the critique table (silhouette readability at thumbnail size, palette count, shape language consistent, labels legible, nothing clipped, story motif present). Max 3 loops; log each finding in the register.
4. Limits section: no real brands or existing characters, no copying named artists, no text-heavy art, original IP only.
5. Make the checklist copy-pasteable into the response (best-practice doc recommends it for multi-step work).
6. Fixed vs variable template regions (algorithmic-art pattern) so sheets look like one set.
7. Record seed and tool-call log per example so renders are reproducible.
