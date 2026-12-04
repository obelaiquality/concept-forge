# 04 Level design pre-production (rules an agent can check)

Sources are secondhand summaries from search; verify primary talks before quoting. Nothing here is copied.

## 1. Kishotenketsu (Ki-Sho-Ten-Ketsu), the 4-step teaching arc
- Four-panel-manga structure, attributed to Miyamoto's comics background; Koichi Hayashida (3D Land/3D World) describes using it per level. https://www.engadget.com/2015/03/17/super-mario-3d-world-design/ , https://www.mcvuk.com/development/video-nintendos-level-design-secrets-in-four-steps (GMTK video summary), https://www.nintendolife.com/news/2012/04/super_mario_3d_land_director_shares_level_design_inspirations
- Steps, one mechanic per level (the "verb"):
  1. Ki, introduce: safe space, failure is impossible or cheap. Player discovers the verb.
  2. Sho, develop: same verb, rising complexity, no new rule.
  3. Ten, twist: verb meets a new context or combination that surprises.
  4. Ketsu, conclude: short payoff that proves mastery, then drop the verb.
- Rules: one core verb per level; each step is a separate map zone; twist must reuse the learned verb (no new rule); show before tell (no text tutorials); a 3D World-style cycle fits about 5 minutes.
- Check: can you name the verb, and point to its four zones on the map?

## 2. Teaching through level design
- Safe-test-then-stakes: introduce with no lethal consequence, then repeat with danger.
- Make the lesson visible: the object is on screen, the player can see how it behaves, then must use it.
- Repeat 2 to 3 times with variation before the twist.
- Never require a skill that has not been taught in an earlier safe space.

## 3. Beat charts and pacing graphs
- Sketch beats first (story and gameplay), place them on the map as landmarks, build around them, then playtest pacing. https://www.gamedeveloper.com/design/my-thoughts-on-level-design
- Beat chart format: ordered list, one row per beat: id | zone | kishotenketsu step | intensity 1-5 | emotion | player verb | duration (s).
- Pacing graph: x = time, y = intensity. Rule: alternate peaks and valleys; a vista or safe room (intensity 1-2) follows every 4-5 beat; never two intensity-5 beats in a row; the last beat is high then a short low "ketsu" cooldown.
- Small-game budget: 6 to 10 beats, 3 to 7 minutes, 1 climax.

## 4. Gating, lock and key
- Gate = literal or figurative lock needing a key (item, ability, switch, knowledge). https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic
- Rules:
  - Every lock has exactly one key, and the key is reachable without passing its own lock (no deadlocks).
  - Show the lock before the key (player sees the goal, then seeks the means).
  - Key location is in a different zone from its lock; gates ordered by dependency graph (draw as a DAG, must be acyclic).
  - Soft gates (hazard, ability check) for small games; hard gates (locked door) at most 3.
  - Provide a recovery path if the key is consumed or lost.
- Check: list lock -> key pairs; run a simple DFS from start; every key and the exit must be reachable.

## 5. Critical path vs optional
- Critical path = shortest route from start to exit. Optional = branches off the critical path ending in a reward or secret.
- Rules: critical path legible by landmark and lighting; optional branches are dead ends or loops back; optional rewards are cosmetic or power-ups, never required; branch count at most 1 per 2 beats; mark both on map (see legend).
- Target: optional content 15 to 30 percent of area.

## 6. Landmarks, sightlines and weenies
- A weenie (Disney term) is a tall, distinctive landmark visible from many points, so players always know where the goal is. https://unity.com/blog/level-design-basics
- Rules:
  - One hero landmark per level (the goal) plus one secondary per zone.
  - Reveal, deny, re-reveal: show the goal early, hide it during the route, show it closer.
  - Funnel eyes with converging lines, light and contrast toward the critical path.
  - Silhouettes must differ between landmarks (shape, height, colour).
  - Draw sightline arrows from key decision points on the map.

## 7. Risk and reward placement
- Reward sits in a hazard; the player chooses. Value of reward scales with risk.
- Rules: risk visible before commitment; reward visible from the safe side; one clear risk per reward; the safe route always exists (critical path); place the big reward near a landmark to attract.
- Annotate each: R-id, hazard, reward, payoff 1-5, danger 1-5; payoff >= danger on optional branches.

## 8. One-page design docs
- Stone Librande (GDC 2010 One-Page Designs; 2013 SimCity follow-up): a design is exactly one page, mixing diagrams, flowcharts, storyboards and matrices; most readers read only page one. https://gdcvault.com/play/1012785/One-Page , https://www.gamedeveloper.com/design/video-one-page-designs , https://www.gamedeveloper.com/design/pushing-the-limits-in-simulating-a-city-one-page-at-a-time
- Dan Taylor (level design lead) style: a concise level doc with overview, goals, beats, map and asset list; I did not retrieve a primary source, so treat as convention.
- Rule for the forge: the level doc is one page (one A3/A4 sheet): map left, beat chart + pacing graph right, text under 150 words.

## 9. Top-down paper maps and legend conventions
- Paper map conventions: orthographic top-down, grid, north arrow, scale bar, start and exit marked, numbered beats, legend always on sheet. Draw critical path as a bold line; optional as dashed.
- Blockout: map shapes are simple primitives (boxes, ramps, cylinders) at correct scale first; no detail until beats pass critique. https://gamedeveloper.com/design/level-design-first-blocks-part-2-level-design-theory
- Metric: one grid cell = 1 player-height (about 2 m); jumps, gaps and corridors in whole cells; corridor width at least 2 cells.

## 10. Top-down map legend (SVG-safe, fixed)
Colours (hex) and shapes; never change between maps.
| Element | Symbol | Colour |
|---|---|---|
| Floor/walkable | filled square cell | #F2E8CF (cream) |
| Wall/solid | filled dark block | #3D3D3D |
| Water/pit hazard | wavy-hatched square | #5AA9E6 / pit #1B1B1B |
| Start | filled circle with S | #2E9E4F (green) |
| Exit/goal | star with G | #F2B705 (gold) |
| Critical path | solid 4px line with arrowheads | #E63946 (red) |
| Optional path | dashed 2px line | #8E8E8E (grey) |
| Landmark (weenie) | triangle with L | #7B2CBF (purple) |
| Enemy | filled diamond | #D00000 |
| Checkpoint | flag | #2E9E4F outline |
| Key | key-shaped glyph K1, K2... | #F2B705 |
| Lock/gate | square with bar, matching L1... | #8D5524 (brown) |
| Reward/pickup | small circle with + | #FF8FAB |
| Secret | circle with ? | #00B4D8 |
| Teaching spot (Ki) | numbered tag "T" | #FFD166 |
| Sightline | thin dotted arrow | #7B2CBF |
| Beat marker | numbered circle B1.. | #000 on white |
- Draw order (layers in drawing-mcp): 1 grid, 2 floor/walls, 3 hazards, 4 paths, 5 objects (keys, locks, enemies), 6 landmarks and sightlines, 7 beat numbers and labels, 8 legend and scale bar.
- Fixed label font; max 24 characters per label; legend appears bottom-left.

## 11. Level doc template (Markdown)
```
# <Level name> | <1-line pitch>
Verb: <core mechanic>    Length: <min>    Mood: <palette/emotion>
Kishotenketsu: Ki <zone> | Sho <zone> | Ten <zone> | Ketsu <zone>
Goal / Landmark: <weenie>
Beat chart: id | zone | step | intensity | emotion | verb | secs
Pacing graph: <attach>
Gates: L1 <lock> <- K1 <key> (zone)
Critical path: <ordered zones>   Optional: <branches + reward>
Risk/Reward: R1 hazard -> reward (payoff/danger)
Sightlines: <from> -> <to>
Map: <svg file>   Legend: standard
Asset list: <props, enemies>
Open questions: <max 3>
```

## 12. Level critique checklist (pass/fail, agent-checkable)
1. One verb named; four kishotenketsu zones identifiable on the map.
2. Ki zone safe: no hazard within first 2 cells of the verb.
3. Twist reuses the verb; no new rule introduced.
4. Beat chart has 6 to 10 beats; intensity alternates; no two 5s adjacent; ends with cooldown.
5. Critical path continuous from S to G on the map, drawn in red.
6. Every lock has one reachable key; DAG acyclic; at most 3 hard gates.
7. Goal landmark visible from at least 2 decision points; sightline arrows present.
8. Optional branches are 15 to 30 percent of area and none block the critical path.
9. Each reward has a visible risk and payoff >= danger.
10. No dead end on the critical path; no unreachable walkable cell.
11. Corridors at least 2 cells; scale bar and north arrow present.
12. Legend colours match section 10 exactly; layers in specified order.
13. Doc fits one page; text under 150 words.
14. Blockout stage only: no detail art in the map.
