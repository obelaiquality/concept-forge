# Critique rubric: play (would a real player have fun?)

The art rubrics ask whether a page is well drawn and usable by a builder. This rubric asks a different question about the whole pack: if a real person played this game for the first time, would they enjoy it, and would they keep playing? A pack can pass every art page and still be a dull game. This is the review that catches that before anyone builds it.

It scores the pack, not a page. It runs after the art loop, once per persona, and it has its own round limit.

## Two personas, two critics

One critic's taste varies a lot from run to run. So every round uses two blind critics, each with one persona, and the report keeps them apart. Treat a change of less than 0.5 in one persona's mean as noise.

| Asset name | Persona | Who they are |
|---|---|---|
| `play-newcomer` | The target player | Someone the pack is made for (read `tone_words` and the logline). Plays a few evenings a week. Picked this up from a store page. Has little patience for long tutorials and will put the game down if the first minutes are confusing or slow. |
| `play-genre-fan` | The jaded fan | Has played many games in this genre. Spots a shallow loop, a fake choice or a twist they have seen before. Wants something they have not done many times already. |

Each critic writes as that person, in the first person, and says what they feel, not what a designer would say.

## What the critic sees

Give each critic only what a player could learn from the pack:

- From `concept.json`: `title`, `logline`, `tone_words`, `pillars`, `core_loop`, `structure`, the cast roles and descriptions, `beats`, the `storyboard` panels, and each level's `verb`, `grid`, `zones`, `beats` and `notes`.
- The pages `board.png`, `beats.png` and `level-<id>.png`.

Never give a critic `critique.jsonl`, `EVIDENCE.md`, any art score, gate number, author note or an earlier round's play notes. In round 2, use fresh critics with the same inputs.

Give the critic only these sections of this file: the persona table, the evidence rule, the criteria table and the pass rule. Do not give it the logging example or the fix rules: an example score line anchors the critic's scores.

## The evidence rule: play the first session

Before any score, the critic writes a short walkthrough of a first session, in the first person, traced on the real level grid and its critical path:

1. **Minute 0 to 1.** What I see, what I think I am supposed to do, what I try first.
2. **The first loop.** One full turn of the core loop, step by step on the grid: where I go, what I press, what the game gives back.
3. **The middle.** Where the level asks something new of me, and where it asks the same thing again.
4. **The quit moment.** The one place I would most likely put the game down, and why. If there is none, say what keeps me going.
5. **The want-more moment.** The one moment I would tell a friend about. If there is none, say so.

Every score must point at something in the pack: a beat, a panel, a cell or zone on the grid, a line of the loop. A score that cites nothing is not valid.

Use genre terms only ("a top-down puzzle game", "an endless runner"). Never name a real game, studio or franchise in a note, a walkthrough or a log entry: the logs are published.

## Criteria (1 / 3 / 5)

| Key | Criterion | 1 | 3 | 5 |
|---|---|---|---|---|
| `hook` | First minutes | I do not know what to do, or I do not care | I get it, it is fine | I know what to do in a minute and I want to do it again at once |
| `loop_feel` | The core verb on repeat | a chore by the third time | pleasant, same every time | it feels good every time: clear feedback, a rhythm, small variations |
| `choices` | Real decisions | one obvious path, nothing to decide | some choices, most do not matter | trade-offs I think about: route, risk, order, timing |
| `challenge` | Difficulty and failure | flat, or unfair and slow to retry | climbs a little, failure is clear | climbs steadily; failure is fair, readable and quick to retry |
| `surprise` | Something new | I have played this many times | one fresh idea | a twist that uses the verb I learned in a way I did not expect |
| `stakes` | Why I care | no reason to act | a goal I understand | I want this outcome, and the story and the loop push the same way |
| `progress` | Reward and change | nothing changes when I succeed | rewards, but they feel small | each success changes the world or my options; I want to see the next part |
| `replay` | Mastery and return | nothing to improve | could do it faster | room for skill, a better route or a secret; I would play it again |

## Pass rule

Mean 4.0 or more, no criterion under 3, and `hook` and `loop_feel` at 4 or more. Fun lives in the first minutes and in the verb you repeat, so those two carry a higher bar.

## Log it

```bash
node FORGE/scripts/critique.mjs add <dir> --asset play-newcomer --round 1 --rubric play --by critic \
  --scores '{"hook":3,"loop_feel":3,"choices":2,"challenge":3,"surprise":3,"stakes":4,"progress":3,"replay":2}' \
  --notes "quit: zone 2 repeats the zone 1 bridge with no new risk; more: the bell ring at the end; lowest: choices, replay"
```

Always log under `play-<persona>`, never under a page name. A play entry under a page name would replace that page's art series in the report, so the command refuses it. The report prints play results on their own `PLAY:` line, apart from the page summary.

## Fix rules

1. Fix the two lowest criteria only, where both critics agree they are low. If the critics disagree, fix the one they share, or say why you chose. When more than two criteria tie for lowest, prefer a gated criterion (`hook`, `loop_feel`), then the one that both critics' fixes target.
2. Fix in data that already exists: the loop wording, the beats, the level grid and zones, the storyboard order and captions. Keep the pack inside its scope (1 hero, 1 threat, at most 2 more; 6 to 12 beats; 1 level). Do not add a new system, a new character or a new set to make the game sound richer.
3. "No change, because ..." is a valid result. A pack whose low scores come from its genre, not from a fault, can stay as it is.
4. After a grid edit, `check.mjs` must still report 0 errors. Then `gen.mjs`, `forge.mjs build`, the gates, and a fresh blind art critic on every page whose PNG changed. A play fix must not break an art page.
5. A beat change that needs a new hand-drawn panel is a decision for the orchestrator, not the fixer.

Stop after 2 rounds. Report both personas, before and after, including the packs that did not move.

## Critic prompt (copy and fill in)

```
You are <persona description from the table>. You are about to play a small game for the first time.
You only know what is in these files: <list the concept fields and page PNGs>. Read them, then:
1. Write your first session in the first person, traced on the level grid (minute 0-1, first loop,
   the middle, the quit moment, the want-more moment).
2. Score the 8 criteria in references/critique-rubric-play.md, 1 to 5, each with one sentence that
   points at a beat, panel, cell or zone.
3. Name the two changes that would most raise your fun, as edits to the loop, beats, grid or
   storyboard. Genre terms only: never name a real game, studio or franchise.
Return JSON: { walkthrough, scores, evidence, quit, want_more, top_fixes }.
```
