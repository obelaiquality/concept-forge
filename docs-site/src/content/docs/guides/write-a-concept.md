---
title: Write a concept
description: Write concept.json for a new pack one section at a time, running check.mjs after each part and reading its ERROR, WARN and INFO output.
---

This guide builds a `concept.json` from the smallest valid file up to a full pack. The excerpts come from the pilot, `examples/mossy-rain-bell/concept.json`, and are trimmed to a few keys. The [concept.json reference](/concept-forge/reference/concept-json/) has the full field list.

Make a folder `examples/<concept-id>/`. The `id` in the file must be kebab-case and equal the folder name. Run `node scripts/check.mjs examples/<concept-id>` after every step below.

## Read the output

`check.mjs` prints findings in three levels.

| Level | Meaning |
|---|---|
| `ERROR` | The file breaks a rule. The exit code is 1. Fix it. |
| `WARN` | Legal but probably wrong, such as a cast member with only a front view, or an off-palette colour in a scene. |
| `INFO` | A fact, such as the grid size and critical path length of a level. |

## 1. The smallest valid file

The smallest file that passes narrows `scope` to one section. `scope` lists the sections a concept fills, from `story`, `cast`, `sets`, `storyboard` and `levels`. The check skips the others. The palette, `paper`, `ink` and `light` are always required. With `scope` set to `["cast"]`, one hero with `views.front` and three expressions is enough.

```json
{
  "id": "tiny",
  "title": "Tiny",
  "light": "top-left",
  "scope": ["cast"],
  "palette": { "paper": "#f6eedd", "ink": "#3b2a25", "moss": "#7bbf5a", "moss_shade": "#4f8f62", "leaf": "#c3e27f", "sky": "#a8dcf0" },
  "cast": [{
    "id": "mossy", "name": "Mossy", "role": "hero",
    "want": "...", "need": "...", "flaw": "...",
    "shape": "circle", "contrast_shape": "triangle",
    "head_count": 1.5, "hook": "leaf sprout that droops when sad",
    "colors": ["moss", "moss_shade", "leaf"], "height_px": 300,
    "views": { "front": "out/mossy-front.png" },
    "expressions": { "neutral": "out/a.png", "happy": "out/b.png", "worried": "out/c.png" }
  }]
}
```

A front view alone passes with one warning: the turnaround panel of the sheet would look empty, so add `side` or `back`. Use `scope` for a narrow request, for example a character sheet only. When you drop `scope`, every section is required.

## 2. The top level

A full concept adds the story frame. These keys come from the pilot.

```json
{
  "id": "mossy-rain-bell",
  "title": "Mossy and the Rain Bell",
  "logline": "A tiny moss sprite carries the last raindrops across a sun-baked sky garden to ring the Rain Bell before the Thistle Baron bottles the clouds.",
  "tone_words": ["cozy", "parched", "hopeful"],
  "core_loop": "catch a raindrop -> water a seed so it grows a bridge -> reach higher clouds for more drops",
  "structure": "kishotenketsu",
  "light": "top-left"
}
```

The `logline` is 25 words or fewer and names a hero, a goal and an obstacle. `tone_words` and `pillars` each hold three strings. `core_loop` reads `verb -> reward -> upgrade`. `style` is optional and defaults to `cartoon`; set `realism` for the [realism track](/concept-forge/guides/realism-track/).

## 3. The palette

Name 6 to 18 colours as `#rrggbb`. Include `paper` (the sheet background) and `ink` (the line colour, never pure black). Give every main colour that gets cel shading a `<name>_shade` partner that is hue-shifted, cooler and more saturated, not only darker. Shadows are painted in that exact colour.

```json
"palette": {
  "paper": "#f6eedd", "ink": "#3b2a25",
  "moss": "#7bbf5a", "moss_shade": "#4f8f62",
  "sky": "#a8dcf0", "sky_shade": "#6fa9d6",
  "thistle": "#9a62b3", "thistle_shade": "#634184",
  "gold": "#f2c14e"
}
```

Hand-drawn scenes use only these hex values and `#ffffff`. `check.mjs` lists every other hex as a warning.

## 4. The cast

Give each member a role (`hero`, `foil`, `threat` or `support`), a shape (`circle`, `square` or `triangle`) and a contrasting shape. The hero and the threat must have different shapes. A concept has 1 to 4 members. The pilot's threat:

```json
{
  "id": "thistle-baron", "name": "The Thistle Baron", "role": "threat",
  "want": "Bottle every cloud and sell the rain by the jar",
  "need": "To be needed",
  "flaw": "Greed dressed as good manners",
  "shape": "triangle", "contrast_shape": "circle",
  "hook": "spiky thistle crown, tall stovepipe hat and a cloud jar on a chain",
  "colors": ["thistle", "thistle_shade", "gold", "terracotta"],
  "views": { "front": "out/baron-front.png", "side": "out/baron-side.png", "back": "out/baron-back.png" },
  "expressions": { "smug": "out/baron-smug.png", "furious": "out/baron-furious.png", "shocked": "out/baron-shocked.png" }
}
```

`views`, `expressions` and `poses` map a label to a PNG path that a character scene will make. Each member needs `views.front` and at least 3 expressions (cartoon). See the character references in the skill (`characters.md`) for how to choose shapes and hooks.

## 5. Sets and story props

A concept has 1 to 3 sets and 3 or more story props. Each prop says what the player can infer about the past.

```json
"sets": [{
  "id": "sky-garden", "name": "The Dry Sky Garden",
  "mood": ["parched", "airy", "hopeful"], "time": "late afternoon",
  "image": "out/set-sky-garden.png",
  "palette_split": { "dominant": "sand", "secondary": "sky", "accent": "moss" },
  "props": ["cracked-fountain", "rain-bell"]
}],
"story_props": [{
  "id": "rain-bell",
  "prop": "A green bronze bell on a vine tower, its rope cut",
  "implied_past": "Someone cut the rope on purpose",
  "player_infers": "The drought is not natural",
  "set": "sky-garden"
}]
```

## 6. Beats

A concept has 6 to 12 beats. The `step` names come from the `structure`: for `kishotenketsu` they are `ki`, `sho`, `ten` and `ketsu`, in that order, never backwards. `intensity` runs from 1 to 5; two 5s never sit side by side, and the last beat is lower than the peak. `color` is a palette name.

```json
{
  "n": 6, "step": "ten", "title": "Thorn chase",
  "player_does": "Outrun the Baron's thorn vines",
  "learns_feels": "Freed clouds fight back",
  "intensity": 5, "minutes": 2, "color": "terracotta",
  "level": "L1", "zone": "ten"
}
```

Two rules make a small story hold. The hero's story verb is the core-loop verb. The twist beat reuses the verb the player already learned, in a new way. The skill's `story.md` reference goes deeper.

## 7. Storyboard panels

A storyboard holds 6 to 12 panels. Each has a `shot` (`WS`, `FS`, `MS`, `CU`, `ECU`, `OTS` or `POV`) and a `camera_move`. The board needs at least one `WS` and one `CU`, and two panels in a row never share both shot and subject. A `caption` is 12 words or fewer.

```json
{
  "id": "1.2", "beat": 1, "shot": "MS", "angle": "eye",
  "camera_move": "none", "subject_move": "Mossy reaches up",
  "action": "Mossy catches the drop in both arms",
  "caption": "Mossy will not let it go.",
  "color": "rain", "image": "out/p02.png"
}
```

## 8. One level

A level is an ASCII grid. One character is one cell, and every row has the same length. `check.mjs` solves it. The pilot's level, trimmed to its first rows:

```json
{
  "id": "L1", "name": "Terrace Runoff", "verb": "water", "view": "top-down", "cell_m": 2,
  "grid": [
    "########################",
    "#S..T...#.....~~~~....*#",
    "#.......#..1..~~~~...2.#"
  ],
  "zones": [{ "step": "ki", "label": "Learn to water", "x": 1, "y": 1, "w": 7, "h": 5 }],
  "beats": [{ "n": 1, "x": 4, "y": 2 }]
}
```

`S` is the start and `G` the goal, each exactly once. `1`, `2` and `3` are keys, and `A`, `B` and `C` are the locks they open. The solver fails a level when the goal is unreachable, a key sits behind its own lock, or the critical path crosses hazards or enemies more than 3 times. It warns when a lock is skippable. Mark one zone per story step and add a sightline that ends on or next to a landmark `L` or the goal `G`. The [level solver reference](/concept-forge/reference/level-solver/) lists the full legend and rules.

The pilot's check ends like this:

```text
[level L1]
  INFO  grid 24x14, walkable 198, critical path 66 cells, optional share 0.67
clean
-> 0 error(s), 0 warning(s)
```

Once `check.mjs` reports no errors, go on to [Drawing scripts](/concept-forge/guides/drawing-scripts/).
