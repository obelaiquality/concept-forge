---
title: Level solver
description: How the level solver searches a concept.json grid, which errors and warnings it reports, and what the realism metric checks do.
---

The level solver is `scripts/lib/level.mjs`. `check.mjs` runs it on every level in a `concept.json`, and `gen.mjs` uses the same result to draw the level map. It proves a level can be finished and flags design faults that a picture hides. The grid format is on the [concept.json page](/concept-forge/reference/concept-json/#level).

## The search

The solver searches states of three values: the cell `x`, the cell `y` and the set of keys held. It moves in the four straight directions. It runs a cheapest-route search, not a plain shortest-path search.

| Rule | Detail |
|---|---|
| Walkable cells | Every cell marked walkable in the legend. Walls, water, landmarks, void and gaps are not. |
| Step cost | 1 per cell. |
| Risk cost | A hazard `^` or enemy `E` cell costs 6. The route avoids them when a safe detour exists, like a careful player. |
| Keys | Stepping on `1`, `2` or `3` adds that key to the set for the rest of the route. |
| Locks | `A`, `B`, `C` can be entered only when key 1, 2 or 3 is held. |
| Jumps | A straight run of `_` cells between two walkable cells is one move. It costs the number of gap cells plus 1. It is allowed when the run is at most `floor(jump_max_m * jump_safety / cell_m)` cells. A longer run cannot be crossed. |

The jump limit uses the default metrics (`jump_max_m` 3.0, `jump_safety` 0.8) when a level has none, and a `cell_m` of 1 when the level has none. With the defaults, a level without `cell_m` can jump gaps of up to 2 cells.

The route from `S` to `G` is the critical path. All other work builds on it.

## Errors

An error means the level is faulty. `check.mjs` exits 1.

| Error | Meaning |
|---|---|
| `row N has X cells, expected W` | A row is a different length from the first. |
| `unknown cell "x" at X,Y` | A character is not in the legend. |
| `expected exactly one S, found N` | The level has no start or more than one. |
| `expected exactly one G, found N` | The level has no goal or more than one. |
| `G is not reachable from S` | No route exists, with keys opening their locks. |
| `lock A has no key 1` | A lock has no matching key. |
| `key N at X,Y is not reachable without its own lock A` | The key sits behind its own lock. |
| `critical path crosses N hazard/enemy cells (max 3)` | More than 3 risky cells on the route. |
| `reward at X,Y is not reachable` / `secret at X,Y ...` | A `*` or `?` cell cannot be reached. |
| `zone "label" is outside the grid` | A zone rectangle leaves the grid. |
| `no sightline ends on or next to a landmark L or the goal G` | Sightlines exist but none points at a landmark or the goal. |

If the grid has a ragged row, an unknown cell, or the wrong number of `S` or `G`, the solver stops there and reports only those errors. `check.mjs` also reports a zone whose `step` is not a step of the concept's structure.

## Warnings

A warning is a design smell. It does not fail the run.

| Warning | Meaning |
|---|---|
| `key N opens nothing` | A key with no lock of its number. |
| `N walkable cells cannot be reached, e.g. ...` | Dead floor, tested with all keys held. Turn it into walls or connect it. |
| `no sightlines` | The level declares none. |
| `lock X is not on the critical path, so the player can skip it` | The gate teaches nothing. Put it on the route, or put a reward behind it. |
| `critical path crosses no hazard or enemy cell` | The route is one forced line with nothing to weigh. Add a fork: a short way with 1 to 3 risky cells beside a safe way more than about 5 cells longer per risky cell (a risky cell costs the solver 6, a floor cell 1). |
| `only N% of walkable cells are on the critical path: the level may feel aimless` | More than 75% of the walkable cells are off the route. Cut dead floor or add walls that guide. |

## Stats

The solver reports these stats. `check.mjs` prints the first five as one `INFO` line. `--json` includes all of them.

| Stat | Meaning |
|---|---|
| `w`, `h` | Grid width and height in cells. |
| `walkable` | Count of walkable cells. |
| `critical` | Count of distinct cells on the critical path. |
| `optionalShare` | Share of walkable cells off the critical path, to 2 places. |
| `metrics` | Present only when the level has `metrics`. See below. |

For a level with `metrics`, `optionalShare` is measured differently. The road counts as wide: every cell within half of `path_min_m` of the route counts as on the route, and the combat-zone `K` cells are left out of the count, because arenas are open on purpose.

## Realism metric checks

A level opts in with `cell_m` (metres per cell) and a `metrics` object. The defaults are in the table on the [concept.json page](/concept-forge/reference/concept-json/#level-metrics). Every message starts with `metrics:`. The checks run on the critical path, or, when `G` cannot be reached, on the cheapest route with unlimited jumps, so an over-long gap can be named.

| Check | Error | Warning |
|---|---|---|
| Config | `cell_m` is not a positive number. A metric value is not a positive number. `cover_share` is not `[min, max]` with `0 < min <= max`. | `capsule_m` is more than twice `cell_m`. |
| Path width | A critical-path cell narrower than `path_floor_m`. | Narrower than `path_min_m`. |
| Doors | A door narrower than `door_min_m`. | A door not narrower than the corridor beside it. |
| Jumps | A jump longer than `jump_max_m * jump_safety`. | A jump of 90% or more of that limit. |
| Arena cover | An arena with no cover cell. | A cover share outside `cover_share`. Three or more cover cells with identical gaps along rows. |
| Arena size | | A bounding-box side below `arena_min_m`. |
| Flanking | | Fewer than 2 separate routes from `S` into the arena. |
| Sightlines | | A sightline blocked by `#` or `H`. `c` does not block. |

How each is measured:

- **Path width.** For each critical-path cell that is not a door, take the walkable run through it horizontally and vertically, count its cells, and multiply the shorter run by `cell_m`. `D` and `K` cells count as walkable. The message names the narrowest cell and how many cells fall below the limit.
- **Doors.** Connected groups of `D` cells. The width is the longer side of the group's bounding box times `cell_m`. The corridor is the narrowest walkable run across the travel direction on either side.
- **Jumps.** Each `_` run the critical path crosses. Its length is the number of gap cells times `cell_m`. The stats list every jump as `{ length_m, safe }`.
- **Arenas.** Connected groups of `K` cells (4-connected). Cover is every `c` or `H` cell within one cell of an arena cell. Cover cells widen the bounding box. The cover share is cover cells over `K` cells.
- **Flanking.** The solver finds a route from `S` into the arena with all keys held. It blocks those cells and looks for a second route.
- **Sightlines.** The line between the two points is sampled. A `#` or `H` cell on it blocks. The end cells never block.

`stats.metrics` holds `minPathWidth_m`, `doors` (`x`, `y`, `width_m`), `jumps` and `arenas` (`w_m`, `h_m`, `coverShare`).

## Reading check.mjs output for a level

`check.mjs` prints the findings of each level under a heading `[level <id>]`. Each line starts with its level.

```text title="Format of a level block"
  [level L1]
    ERROR <message from the Errors table>
    WARN  <message from the Warnings table>
    INFO  grid WxH, walkable N, critical path N cells, optional share X
```

Work in this order.

1. Fix every `ERROR`. A level with an error is not solvable as drawn, or breaks a rule.
2. Read each `WARN`. A skipped lock, dead floor and an aimless level are fixed in the grid, not in the drawing.
3. Look at the `INFO` line for the critical path length and the optional share. In the generated map, a red route that doubles back a lot usually means the key sits far from its lock: move it closer.

The generated level map is a picture of the same data: change the grid, then run `gen.mjs` and `forge.mjs build`.

## Example grid

This is a made-up example, not one of the repo's levels. It is 11 cells wide and 5 rows tall. Every character is in the legend above. The solver accepts it with no errors and no warnings.

```json title="Example level (made up)"
{
  "id": "L1", "name": "Example", "grid": [
    "###########",
    "#S.T.1.#*.#",
    "#..^...A..#",
    "#.#######G#",
    "###########"
  ],
  "zones": [ { "step": "ki", "label": "Start", "x": 1, "y": 1, "w": 4, "h": 2 } ],
  "sightlines": [ { "from": [1, 1], "to": [9, 3] } ]
}
```

- `S` is at 1,1 and `G` at 9,3. The route runs along the top row, picks up key `1` at 5,1, drops down to row 2, opens lock `A` at 7,2 and walks to `G`.
- The hazard `^` at 3,2 is bypassed along the top row, so the critical path crosses no risky cell.
- The reward `*` at 8,1 is reachable, so it is optional content.
- The sightline ends on `G`, so the sightline rule holds.
- The solver reports `walkable` 19, `critical` 11 and `optionalShare` 0.42 for this grid.
