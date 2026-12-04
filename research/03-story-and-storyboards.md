# 03 - Story design and storyboard practice for concept-forge

Scope: compact story structure for small games, and storyboard conventions, as rules an agent can fill and lint.
Source quality note: game-specific storyboard guidance is thin; most sources are press, tutorials and theses. Items marked (kb) are standard craft knowledge, not fetched this run.

## 1. Compact story structures (pick ONE per project)

- **Kishotenketsu (default for small games).** Four beats: Ki (intro), Sho (develop), Ten (twist), Ketsu (reconcile). Nintendo-style levels are described as intro, development, twist, conclusion; a mechanic is taught, developed, twisted, then retired in about five minutes. The first beat is safe space where failure is hard. Treat "no conflict needed" claims with caution (uncited on Wikipedia).
  - https://www.wikipedia.org/wiki/Kishotenketsu
  - https://www.mcvuk.com/development/video-nintendos-level-design-secrets-in-four-steps
  - https://gamedeveloper.com/design/lessons-from-suzy-cube-level-design-breakdown
  - Rule: the Ten beat must recontextualise the SAME verb/object from Ki (not add a new one).
- **Dan Harmon story circle (8 steps) (kb).** You, Need, Go, Search, Find, Take, Return, Change. Good for a character-driven 8-panel board. Rule: step 5 (Find) and 6 (Take) must cost the hero something visible.
- **3-act (kb).** Setup / confrontation / resolution with ~25/50/25 split. Use for 10-12 panel boards.
- **Core loop meets narrative.** Write the core loop as one sentence (verb -> reward -> upgrade). Each story beat must change a loop parameter (new verb, new risk, new meaning of the reward). If a beat changes nothing in play, cut it.
- Choice rule: <=6 panels => kishotenketsu; 8 => story circle; 10-12 => 3-act.

## 2. Environmental storytelling and ludonarrative harmony

- Environmental storytelling = narrative carried by space, props and level flow; some argue for "ludic storytelling" (visual + cinematic + environmental methods combined with interaction).
  - https://gamedeveloper.com/design/stories-in-space
  - https://scholar.smu.edu/guildhall_leveldesign_etds/38
- Harmony framework from a thesis: judge by agency, feedback, fidelity. https://polen.itu.edu.tr/bitstreams/1051cd50-8dff-40a2-80d5-493c4e88957b/download
- Misalignment (dissonance) risk when story says one thing and mechanics reward another. https://sol.sbc.org.br/index.php/sbgames/article/download/45370/45131/
- Checkable rules for agents:
  1. Every set sheet lists >=3 "story props" (object + implied past event + what the player infers).
  2. Each prop answers: who was here, what happened, what changed. Max one line each.
  3. Harmony check: the hero's story verb equals the core-loop verb (a "pacifist" hero must not have kill-count rewards).
  4. Tone check: palette, character shapes and prop wear all match the stated tone word.
  5. No exposition in captions that a prop could show.

## 3. Character: want / need / flaw

- Want = outer goal (what they chase). Need = inner truth they lack. Flaw = habit that blocks the need. Lie = false belief behind the flaw (kb).
- Rules: flaw must be visible in the silhouette or a signature prop; want and need must conflict; the Ten/twist beat forces a flaw-vs-need choice; ending shows the need met or refused.
- Limit: 1 hero, 1 foil, 1 world-threat, <=2 support. Cartoon sheets need 3 expressions + 1 action pose per cast member.

## 4. One-page narrative pitch and beat sheet

- One page = logline (<=25 words), pillars (3), core loop (1 sentence), hero want/need/flaw, setting in 3 adjectives, structure choice, 6-12 beats, 3 environmental story props, one "memorable image".
- Beat sheet line format: `N. [beat] - what the player DOES - what the player LEARNS/FEELS - loop change`.
- Lint: logline names a hero, a goal and an obstacle; every beat has a player verb; no beat is cutscene-only.

## 5. Storyboard conventions

- Shot types: establishing/wide (WS), full, medium (MS), close-up (CU), extreme CU, over-the-shoulder (OTS), POV, high/low angle (kb). https://dev.to/uni66_064216e14f6c022c6d9/storyboard-shot-types-reference-ws-ms-cu-ots-pov-explained-4neh
- Numbering: scene then shot, e.g. `1.4`; keep numbers stable when panels are reordered. https://vpl.ca/guide/storyboarding-conventions
- Arrows: outside frame = camera move (pan, tilt, zoom, dolly, truck, pedestal), inside frame = subject move. https://www.videomaker.com/article/f2/15415-how-to-make-a-storyboard-storyboard-lingo-techniques/ and https://design.tutsplus.com/tutorials/storyboarding-part-2-lingo-camera-shots-techniques--cms-31171
- Layout: grid of frames with a notes/dialogue strip under each; caption = one line max. https://www.studiobinder.com/blog/storyboard-rules
- Side-scroller note: camera is fixed side-on, so vary composition by scale, depth layers and framing, not angle (from a game storyboard analysis in the search results).
- Process: thumbnails first (tiny, rough, 6-12 panels, silhouette and composition only), review, then finish selected panels. Never finish before the beat order is approved.
- Board size: 6-12 panels; each panel states one beat, one camera, one change in state.
- Lints: consecutive panels differ in shot type or subject; at least one WS and one CU per board; arrow type matches inside/outside rule; hero appears on-model in every panel that names them; Ten panel visually breaks the pattern of Sho.

## 6. Template A - Story bible one-pager (fill in)

```yaml
title: ""
logline: ""            # <=25 words: hero + goal + obstacle
tone_words: [ , , ]    # 3 words, drive palette and shapes
pillars: [ , , ]
core_loop: "verb -> reward -> upgrade"
structure: kishotenketsu | story_circle | three_act
hero:
  name: ""
  want: ""
  need: ""
  flaw: ""
  lie: ""
  silhouette_hook: ""  # shape/prop that shows the flaw
foil: {name: "", contrast: ""}
threat: {name: "", what_it_wants: ""}
world:
  setting: ""
  palette: [ "#hex", "#hex", "#hex", "#hex", "#hex" ]
  story_props:         # >=3
    - {prop: "", implied_past: "", player_infers: ""}
beats:                 # 6-12
  - {n: 1, beat: "ki", player_does: "", learns_feels: "", loop_change: ""}
ending: {need_met: true, image: ""}
memorable_image: ""
levels:                # link to level maps
  - {id: L1, beat_ref: 1, teaches: "", twist: ""}
```

## 7. Template B - Storyboard panel spec (fill in, one block per panel)

```yaml
board: {title: "", format: "16:9", panels: 8, stage: thumbnail | final}
panels:
  - id: "1.1"
    beat_ref: 1
    shot: WS | FS | MS | CU | ECU | OTS | POV
    angle: eye | high | low | top-down | side-on
    camera_move: none | pan_left | pan_right | tilt_up | tilt_down | zoom_in | zoom_out | dolly_in | truck_left
    subject_move: "arrow description, inside frame"
    composition: "foreground / midground / background, focal point"
    characters: [hero]
    expression_or_pose: ""
    environment: "set name + story prop shown"
    action: "one sentence, present tense"
    caption: ""        # <=12 words, optional
    sfx_or_dialogue: ""
    duration_s: 2
    lint: {state_change: "what is different from the previous panel"}
```
