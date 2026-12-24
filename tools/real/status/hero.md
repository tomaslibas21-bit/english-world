# The two main characters

Done
- A studio for people (`real-studio.html`, `src/game/real/sample/studio.ts`, pictures from the shell with
  `tools/real/studio.mjs`): opens in 1 to 2 seconds, shows anybody of ours (main characters, Don Rigo, townspeople) still,
  walking, steered as in the game, on stairs, in the sun or the shade, as single pictures or rows over time.
- Movement (`src/game/real/hero-move.ts`, made from the recordings by `tools/real/moves.py`): a real run (long strides, heel
  up, flight, 2.8 to 2.9 steps a second at 4.4 m/s), feet that stay where they stand, on kerbs and stairs too, steps on the
  spot when turning, a crouch, push, leap and landing for a jump. Measured with `S.check` (`sample/check.ts`): a standing
  foot slides under 1 cm, soles are at most 0.4 cm in the ground, at 20 to 120 pictures a second.

- The flicker at the back of his sneakers (and the spark at her toe in the owner's picture): not two layers, but the one point
  in which the shoe's upper ended at heel and toe. It had no direction, so its light was no number: a black pixel that the
  film's glow turned into a dot with a white ring, now there, now gone. `sheet` in `person.ts` gives such points their
  neighbours' direction, all people's materials and the film's glow refuse numbers that are none.

For whoever moves the learner (`play.ts`, `cinematic.ts`)
- `hero.ground = (x, z) => height`: once, after `makeHero` (page and game do it with `townGround(...).height`). Feet and
  hips find their own way over steps; `root.position.y` may be the eased height as before.
- A jump: before `update`, set `hero.air = { up, vy }` (metres over the ground there, metres a second up or down) and put
  `root.position.y` at the ground's height + `up`; `hero.air = null` when they are down again. For a crouch first, set
  `{ up: 0, vy: 0 }` for 0.1 seconds, then let `vy` begin at about 3 (that is 0.47 m high). Everything else (arms, legs,
  landing, leaping from a run) follows from it. The studio does it: `[0.02, 0, 0, false, true]` in its `keys`.
- On stairs walk at about 0.8 to 0.9 m/s and run at about 1.7: then every foot finds a step (17 cm high, 34 cm deep).

Pictures: `/home/claude/wt/shots/hero/jumps.jpg`, `first-new-movement.jpg`

Next: new bodies (his build, her shorts and legs, sandals), hair that moves, faces, talking, poses.
