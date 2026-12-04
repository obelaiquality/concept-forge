# Level design

The level is an ASCII grid in `concept.json` (`levels[].grid`). `check.mjs` solves it; `gen.mjs` draws it as a one-page level sheet with the critical path, zones, beats and a legend. Change the grid, not the drawing.

## Grid legend

| Char | Meaning | Walkable |
|---|---|---|
| `#` | wall | no |
| `.` | floor | yes |
| `S` / `G` | start / goal (exactly one each) | yes |
| `~` | water or pit | no |
| `^` | hazard | yes, risky |
| `E` | enemy | yes, risky |
| `*` / `?` | reward / secret | yes |
| `!` | checkpoint | yes |
| `T` | teaching spot | yes |
| `L` | landmark (tall, seen from far) | no |
| `1` `2` `3` | keys | yes |
| `A` `B` `C` | locks opened by key 1, 2, 3 | with its key |
| space | outside the level | no |

One cell is `cell_m` metres (2 m = about one character height). Corridors are at least 2 cells wide where combat or hazards happen.

## Teach one verb in four zones

1. **Ki (introduce):** safe. The verb's object is on screen and failure costs nothing. Put a `T` here. No hazard near the first use.
2. **Sho (develop):** the same verb, harder: a timer, a chain, a gap. No new rules.
3. **Ten (twist):** the verb in a new context that surprises. It reuses the verb.
4. **Ketsu (conclude):** a short proof of mastery, then a calm cooldown to the goal.

Mark the four zones in `levels[].zones` with the concept's step names. Place `levels[].beats` markers where each story beat happens: the map then shows story and play in one picture.

## Gates

- Every lock has a key, and the key is reachable without passing its own lock (the solver checks).
- Show the lock before the key: the player sees the goal, then looks for the means.
- A lock the critical path does not cross is a gate the player can skip (the solver warns). Either put it on the path or put a reward behind it.
- At most 3 hard gates in a small level.

## Paths, risk and landmarks

- The critical path is the cheapest route from S to G; the solver avoids hazards where a safe detour exists, like a careful player. It crosses at most 3 risky cells.
- Give the player a decision. In the develop or twist zone, make one fork where a short route crosses 1 to 3 risky cells and a safe route is visibly longer. A risky cell costs the solver 6 and a floor cell costs 1, so the short route is on the critical path only when the safe detour is more than about 5 extra cells per risky cell. A critical path with no risk and no fork is one forced line: players call it a chore.
- Put the verb's object on the grid. If the core loop says "relight a lantern", the notes say which cells are the lanterns (keys, locks or checkpoints). A loop that the grid cannot show reads as a caption, not as play.
- Draw each level from its own world. Do not start from another pack's grid: packs that share one layout play the same.
- Optional branches end in a reward or a secret, or loop back. Rewards are never required.
- Each reward behind a hazard is visible from the safe side.
- One landmark `L` near the goal, visible from the start: add a sightline from a decision point to it. Reveal it, hide it on the route, reveal it again closer.
- Pacing: a calm cell area (a vista, a checkpoint) after every hard stretch.

## Read the solver

```bash
node FORGE/scripts/check.mjs examples/<id>
```

- ERROR lines are faults. Fix the grid.
- `only N% of walkable cells are on the critical path` means the level sprawls. Cut dead floor or add walls that guide.
- `lock X is not on the critical path` means a skippable gate.
- `critical path crosses no hazard or enemy cell` means the player has nothing to weigh. Add a fork: a short way with 1 to 3 risky cells beside a longer safe way.
- `walkable cells cannot be reached` means dead floor: turn it into walls or connect it.

## Level sheet checklist (look at the generated map)

1. Name the verb, and point to its four zones.
2. The red critical path runs from S to G without odd back-and-forth (if it doubles back a lot, move the key closer to its lock).
3. The goal landmark is visible from at least 2 decision points.
4. Rewards sit beside visible risk.
5. Beat markers follow the path in order.
