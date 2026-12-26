no new light

# Second check of hunt-walk and hunt-code

I used the 50 minutes in the assignment. Base `origin/realistic-sample` at edb71bce7, compared with `hunt/walk` 4134c615e and `hunt/code` 8c4a3b240. English now has an overlay of its own. I used `VITE_EDITION=en` and `es` explicitly with `npx tsx --import ./tools/edition-hook.mjs tools/real/TOOL.ts`. I took both learners to mean the woman and the man.

## Through the pharmacy wall in Maple Harbor

The guard from 584c63ada still stands in Game.ts. But 890f6a0c6 removed the old ledges when installing the room's own walls. That made `room && ledges` false and bypassed every small step in `moveInside`. The old `walk_rooms.ts` still used the old furniture and always took those steps. It could not catch this.

I repeated `run_rooms.ts 19 300` on the drawn plans with guest circles and Sam, first using the actual unguarded path (`col.resolve(p, 0.38, true)`, also for placement). In 452,938 frames, a step crossed a solid in the bank at (5.046, 2.681) and in the pharmacy at (−4.421, 6.105). One pharmacy run got outside away from the door. 79 shoves exceeded the step by over 12 cm. The sweep mixes ordinary walking and stress at 7.4 m/s.

With an empty set of ledges for the new plan, the existing solver runs without putting back the old furniture. Replaying all 7,800 starts gave 453,152 frames with **zero** solid crossings, escapes or excess shoves. All spawns, named approaches and game spots in that replay passed. Changes in `src/game/Game.ts` (cinematic plan only) and `tools/real/walk_rooms.ts` (match the plan and the game's extra guests). Type check passed. The same sweep in Spanish gave 453,180 clean frames.

## A late game failure spoiled the return visit

In `src/game/real/rooms/inside.ts`, leaving cleared the list of unavailable games, but a pending scene in the cached room could still fail afterwards and add itself to that list. Going straight back then reused the failed visit. The first round's 30 s timeout still runs, but it cannot cure that race.

With the Vite game server, `GAME_PORT=5312 node tools/real/late_scene.mjs` uses the real room manager, replacing each game's factory in turn with a delayed first file and a good second one. Call, leave, reject, return. Before, nothing was released on leaving, the factory was called once and the game stayed unavailable. Now leave removes and cancels just the unfinished scenes. All six (barista, karaoke, billiards, arcade, gym and reading) released once on departure, called the factory twice and were ready on return.

## A failed desert scene survived a second race

`src/game/real/desert/desert.ts` kept the failure of a previous run in the same 15 s cache as a finished scene. After a missing road file, starting a second race right away immediately gave up on the cinematic road. Its sky and rock files also bypassed the idle watch from hunt-code.

I used the existing picture and file loaders and stopped reusing failed entries. A sky or garage that finishes after the other file fails is released. The stage is disposed on a failed compile and a driver finishing after disposal releases the hero. I checked these last ownership paths in the code.

The road test in `late_scene.mjs` makes the first rock request return 404 and the next hang. Before, one request and the second run already marked settled. Now two requests, the second run waits for its own file, and the idle watch aborts it and allows fallback. Confirmed in Chromium with the real loader, simulated clock and a stand-in renderer. Type check passed.

## Stepping off the boat through the English pier railing

`src/game/rides/Rides.ts` chose the closest rectangular deck before beginning the exit animation. At home the English pier boat chose (−19.4, −75) at +30 cm. The visible pier has no floor there, 5 cm clearance and wet sand 41 cm below zero. With the cinematic feet, no input and 20 steps at 20 fps the learner drifted 29.77 cm sideways.

The exit now asks the active look about that one candidate before the animation starts. The optional check passes through `src/game/Game.ts` to `src/game/real/feet.ts`. It needs a floor within a step and the learner's radius free. Waiting until the player lands would still send the animation through the railing. Neither the old deck rectangles nor the boat positions changed.

I replayed `Rides.boatExit` with the actual town, collisions and ride list through Vite's edition overlay. The existing beach fallback now chooses (−17.15, −71.8), 51 cm clearance and zero drift. Without the look, the calculation still returned (−19.4, −75). The other English boat and both Spanish boats gave identical answers with and without the check. Three home car exits per edition also had 51 cm clearance. `walk_edges.ts` now checks that the boards at (−30, −75) are still usable and the English railing is refused. This is a calculation of the animation endpoint, not a visual check of the whole arc.

## One lost window picture stopped the whole street

`src/game/real/town/peek.ts` fetched the pictures for shop windows in series. A silent request left the loader busy forever. A good picture arriving after leaving the town allocated another graphics target and assigned it to the shared window map. I used the existing `fetchFile` watch for stalled lines, discarded late pictures before upload, and freed the window's drawing plane on disposal.

The window check in `late_scene.mjs` advances the idle watch through 30 ticks without bytes, then delivers a real 80 × 30 WebP to a second, disposed loader. Before, still busy, no abort, new target. After, idle, aborted, no target. The test simulates the network and timer. It uses no GPU for the failed upload.

## Feet high at a missing corner in the gravel

At x 126 and z 54.212 / 54.237 in Puerto Colibrí, `walk_heights.ts` reproduced the two points over 3 cm from support even looking 3 cm to either side. The first point was 8.7 cm high. The wall guard in `src/game/real/town/ways.ts` filled the missing 5 cm corner with a height from higher up the slope.

I kept the guard. Only at a missing corner in open ground, with three successive samples continuing the slope, it now takes the midpoint between two actual heights 10 cm each way. Both cells must be clear. A trial that filled arbitrary gaps made other edges worse, so I discarded it. I compared the candidate against triangle intersections at all 16,117 ES and 16,522 EN open seam samples. It changed three in each town, removed four centre errors over 3 cm and added none at that threshold.

The Spanish support is now 24 cm at both points. Repeated the full lines in `walk_heights.ts`. ES 6,670 points, 72 → 70 over 3 cm vertically, 2 → 0 away from an edge. EN 6,626 points, 38 → 38 vertically, zero away from edges. Both `walk_edges.ts` runs still pass. This does not smooth the edges of actual treads or change the light. Type check passed.

## The browser check itself could interrupt a run

The shader check in `tools/real/through.mjs` and `page-play.mjs` called `getShaderSource(null)` if WebGL returned no attached shaders. It threw twice while starting my phone test. I repeated both exact hooks in Chromium with a newly linked empty program. Both threw a TypeError. Now both continue, skip a lost context and include the program log when available. `node --check` passed for both. This was in the test harness. It does not show that a game material failed to link.

## Checks so far

- The walking changes in feet.ts, play.ts, ledges.ts, town/ways.ts, town/solid.ts and climb.ts survived the join. The differences from hunt/walk in those files are the hunt-code timing changes and sliced ledge construction.
- `node tools/real/idle_makers.mjs` counted 526 generator calls in 2,085 files, zero idle.
- The eight seconds in hunt-code have since changed. The game waits up to 9 s in the door fade and uses a picture in the room for up to 20 s (5b3dd2601 and 73afbe8cc).

- `flood.ts` with guests and Sam found no one-way components, including all 26 rooms per edition. ES town 4,019,428 cells on foot plus 20,796 by jump, rooms 1,495,588 plus 7,053. EN town 4,026,598 plus 21,704, rooms 1,521,336 plus zero (the drawn plan has solid furniture and no old jumpable tops). The grid approximates jump reach, not every possible pose.
- `walk_traffic.ts` passed both editions. Four lanes, phone and computer, five minutes each, no displacement and nearest car centre 3.10 m. Forcing a person, a bicycle and a taxi through the learner 2,000 times each gave no crossings or pins and a maximum shove of 5.8 cm.

- `walk_edges.ts` passed both editions after correcting its assumptions about the English map. At (50.68, −69.70) there is a 62 cm obstacle in Maple Harbor. The chair with no landing space is 10 cm west of the Spanish probe. The gravel reload spot there is flat, so EN now tests a reload on the station seat. Kept all three original Spanish checks. The moving jumps, long frames, bandstand, pool exit, pier and trough tests passed unchanged.

- Compared the map signatures computed from `walkmap.ts` with the map each game actually imports. ES 1,379,324 triangles, hash −551351346. EN 1,056,698 triangles, hash 454247039. Both match. The standalone `--check` reads the base file, so I compared the overlay directly.
- `APPROACHES=1` with `walk_town.ts 1 7` reached all three old failures in each town, at 60, 30 and 12 fps. English `walk_town.ts 3000 7` passed the 44 fixed routes in both directions. I ended that run during random routing to give the type check and the other town time. I do not count unfinished random trials.
- Additional rooms in the wall and return-path checks included the salon, clinic, apartments, visitor centre and clothes shop. The indoor replay uses both normal and 20 fps movement. These checks cover walking in the room and reaching its stands. They do not measure where a conversation frames a face.
