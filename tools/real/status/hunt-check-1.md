no new light

# Second check of hunt-walk and hunt-code

I used the 50 minutes in the assignment. Base `origin/realistic-sample` at edb71bce7, compared with `hunt/walk` 4134c615e and `hunt/code` 8c4a3b240. English now has an overlay of its own. I used `VITE_EDITION=en` and `es` explicitly with `npx tsx --import ./tools/edition-hook.mjs tools/real/TOOL.ts`. I took both learners to mean the woman and the man.

## Through the pharmacy wall in Maple Harbor

The guard from 584c63ada still stands in Game.ts. But 890f6a0c6 removed the old ledges when installing the room's own walls. That made `room && ledges` false and bypassed every small step in `moveInside`. The old `walk_rooms.ts` still used the old furniture and always took those steps. It could not catch this.

I repeated `run_rooms.ts 19 300` on the drawn plans with guest circles and Sam, first using the actual unguarded path (`col.resolve(p, 0.38, true)`, also for placement). In 452,938 frames, a step crossed a solid in the bank at (5.046, 2.681) and in the pharmacy at (−4.421, 6.105). One pharmacy run got outside away from the door. 79 shoves exceeded the step by over 12 cm. The sweep mixes ordinary walking and stress at 7.4 m/s.

With an empty set of ledges for the new plan, the existing solver runs without putting back the old furniture. Replaying all 7,800 starts gave 453,152 frames with **zero** solid crossings, escapes or excess shoves. All spawns, named approaches and game spots in that replay passed. Changes in `src/game/Game.ts` (cinematic plan only) and `tools/real/walk_rooms.ts` (match the plan and the game's extra guests). Type check queued.

## Checks so far

- The walking changes in feet.ts, play.ts, ledges.ts, town/ways.ts, town/solid.ts and climb.ts survived the join. The differences from hunt/walk in those files are the hunt-code timing changes and sliced ledge construction.
- `node tools/real/idle_makers.mjs` counted 526 generator calls in 2,085 files, zero idle.
- The eight seconds in hunt-code have since changed. The game waits up to 9 s in the door fade and uses a picture in the room for up to 20 s (5b3dd2601 and 73afbe8cc).
