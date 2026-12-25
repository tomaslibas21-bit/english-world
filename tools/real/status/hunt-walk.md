no new light

# Walk — checks in progress

## Stuck in a climb by the hotel pool

Jump from (-107.1123, -38.9123), yaw -π/8. At z -38.288 the game took over collision from Feet.move, the only place that advances an assisted climb. After four seconds the timer still read 0.600 s, the learner still airborne. Running from (-106.9123, -39.5123) at π/4 also froze it at 0.457 s. 30 candidate climbs out of 1,831 near boundaries ended off the town controller. real/feet.ts now checks the path of a planned ascent or descent. At a handoff one jumps or falls normally. Both repros land, and walk_edges.ts holds the standing case at both rates. Type check clean.

## An immediate jump could send the learner back across town

Stand at (-10.7123, 44.5877) facing the station seat. Put the learner at (30, -30) as enterZone does, call Feet.stand, jump before walking. Feet planned the climb from the old spot and moved back there on the first frame, over 84 m away. Even without that climb the first jump started under the bandstand. A save holds x, z and heading. The game supplied zero for the height there. At (126.33, 51.2876) the learner appeared 43 cm under the gravel.

In real/feet.ts a placement invalidates the old approach. At the first step or picture it takes the new coordinates, forgets the old speed and restores a clear raised floor. walk_edges repeats the transfer in both update orders. No displacement, the jump now peaks at 1.65 m above sea datum on the 1.15 m platform and lands. First frame on gravel at 0.58 m. Both editions and type check pass.

## Through an indoor wall

Run obliquely along a wall, then catch a piece of furniture or land beside it. In Sunny Cup, for example, x went from -7.27 to -8.005 past the left wall at z -1.11. The second push, out of a ledge, undid the first, out of the wall. 300 trials per room in all 26 rooms per edition, seed 19, gave 218 frames inside solid boxes, 40 runs out of bounds away from the door (23 ES, 17 EN), 298 sudden shoves. In Game.ts the walking branch for cinematic rooms alone now calls ledges.ts moveInside, which takes steps up to 10 cm, checks the wall again, and limits corrections on landing. A player already overlapping the furniture can ease out. This also freed the arrival beside Greg at (-6.1, -5.85) in both offices, where one push put the learner between a table and a chair.

Repeat with `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/run_rooms.ts`, then en. 905,705 frames, zero through, zero outside, zero excess shoves. 20 and 60 fps, with and without jumping, a two-second interruption capped as in Game, speeds of 4.4 and a stress test at 7.4 m/s. All room spawns, conversation and selected game spots clear within 20 idle frames. NavGrid found approaches to the exits and speakers. Type check clean.

## Blocked at the bandstand

In both games, hold forward from (30, -23.6) facing north. The second tread looked like a wall to the brake. The page's slow walker passed the route test, but Game's Gait and Feet stopped at z -24.03 to -24.09, before the first tread, at both 20 and 60 fps. In real/play.ts wallAhead now follows individual step heights. In walk_edges.ts both speeds (4.4 and 7.4 m/s) now reach the 1.15 m platform and cross it at both rates, in both editions. A 2 s pause during a run or jump on the avenue uses the game's 50 ms cap, travels under 39 cm in a frame and lands. Type check clean.

A different approach from (0.2877, 4.0877) at 12 fps in walk_town seed 19 still stopped at (28.46, -24.36). Here the side-step in town/solid.ts missed the first tread when looking for room around the end. Looking from 5 cm out in increments up to 20 cm catches each tread. The route reaches (27.8877, -30.5123) in both games. I added `APPROACHES=1` to walk_town.ts to repeat the actual approaches, since starting at the last printed point passed even before the fix.

## Falling into the mound

Seed 19 reported ten frames through something at (125.56, 52.88). Walk.put(125.6877, 52.4877, 0), then run at yaw 3.28. A 20 cm wall-distance sample gave room but the 5 cm floor was null at the cut edge. The walker fell to 0.152 inside it, with zero clearance. real/town/solid.ts now checks the floor before accepting a move or either slide. The failing run in walk_edges.ts and the full turn in 0.02 rad increments now stay clear at 60, 20 and 10 fps. Type check clean.

The first guard also stopped people at the sandpit (12.51, 50.29 and 8.08, 51.55) and a crack in the gravel at (126.25, 51.46). The sandpit edging has three missing columns between floors of 14 and 15 cm with no wall. In town/ways.ts only completely open cells with a known centre floor now give that height over a seam. walk_edges crosses both edges at 20 and 60 fps without falling back into the mound.

The English seed 7 sweep caught two more seams at (125.09, 56.27) and (126.33, 51.29). The centre cells are clear, with the closest low obstruction 33 or 47 cm away. town/ways.ts now allows the same repair with a full body radius (30 cm) clear of a ledge, still requiring a clear wall sample and a real floor in the cell. Replays from (125.2877, 56.2877) at 60 fps and (135.6877, -56.5123) at 30 fps in APPROACHES both reach their targets in both games. All three replay targets also pass from the last three likely starts at 12, 30 and 60 fps. walk_edges and type check clean.

## A moving neighbour could push someone through a wall

The checks in real/town/solid.ts used to test the far end of an entire shove. In a squeeze a passer-by could push 67 cm in one frame at (-22.095, 82.473), a bicycle 65 cm, a taxi 1.225 m. In walk_traffic.ts I forced each of those through the player at 2,000 places beside obstacles, deliberately ignoring their routes and brakes. 157, 152 and 711 pushes respectively crossed a solid or a missing fine floor column. This measures the response to a squeeze, not the frequency in play. The correction now fits one fine cell and checks the corners before the wall test. Same runs in Spanish and English, zero crossings, biggest move including the wall correction 6.4 cm. After each pass the player could get away. Type check clean.

## Waiting for a wave to get past the end of the sand

At x -101, time 60 s, wade north from z -77. The 30 cm body radius hit the end of the fine map at z -79.69 while the water was still only 0.936 m deep. In 4,200 straight walks from the shallows at eight phases of the swell, 18 hit this invisible boundary for the rest of the four-second run. real/feet.ts hands over to the game's seabed at -79.4 instead of -80, keeping the pier. Now all 18 swim. The other 61 stopped on the shore obstacles around x 39, 104 and 109 and could turn back. walk_edges holds two open-water reproductions, both editions and type check pass.

Game.ts lets one wade until depth exceeds 0.95 m and the feet are more than 30 cm below the surface. Then one floats and swims, stopping at 0.80 m on return. Repeating six open lines in each edition with the town's own colliders, boats and rock checks gave first swimming at z -79.0 to -79.8 and wading again at -79.6 to -78.4. The hotel uses 1.18 and 1.09 m where enabled. Its Spanish lesson spot (-106, -28.75) was 1.04 m deep.

## An invisible wall on the sand

In the English run, seed 7 showed a penetration at (50.68, -69.70) stepping off a seat. At the new foot height of -2 cm, the 30 cm step plus 1 cm tolerance came to 28.999999999999996 cm. A seat at 29 cm became a full wall. town/ways.ts allows a rounding error in the comparison. The clearance in walk_edges is now 38 cm. Replaying all three wall phases (3,740 + 3,802 + 3,702 trials) gives zero penetrations. This includes the eleven frames originally flagged at (-82.73, 45.95) in Spanish seed 7 near another missing column. Type check clean.

## Climbing through a chair

At (-61.7123, -2.1123), heading 0, the game planned to climb straight through a chair to the tabletop. Only 3 cm between the body axis and the obstacle. At the station the landing itself left only 18 cm in front of a seat back, then the wall solver shoved the learner away. real/climb.ts now checks along both assisted ascents and descents, and chooses a landing with room for the body. Space still gives a normal jump if the assisted path is blocked.

From open cells by low objects, 16 headings at 4.4 m/s, 14 of 27,031 accepted climbs came within 4.5 cm of an obstruction even at the high end's elevation. Now zero of 26,855. The station test in walk_edges finishes with 30.5 cm clearance. On the same 3,000 ledge approaches from seed 71, this change alone cut ground jolts from 1,165 to 306, with 2,789 successes against 2,801 before. Some former shortcuts through furniture are no longer possible. Type check clean.

## Snapping sideways after a landing

The remaining push off a wall started at over 5 cm per frame even when standing still at 60 fps. It included a fixed amount per frame. In real/play.ts the correction now allows for the step plus 1.2 m/s, and in town/solid.ts an obstacle and a wall share that allowance. Replaying all 9,000 ledge attempts, the ground jolt counts are 31, 19 and 21 (seeds 7, 19, 71), down from over a thousand each. The 6,000 deliberate squeezes still pass in each edition, biggest shove now 5.8 cm at 20 fps. Type check clean.

## Coverage

I used realistic-sample b36f432e5. This revision has a single cinematic town (walkmap --check matches all 1,379,324 triangles). There is no src/editions/en. English uses the base files. I used VITE_EDITION=es then en with `npx tsx --import ./tools/edition-hook.mjs tools/real/flood.ts` so the interiors really do differ. I took the airport exit as the outdoor start and each spawn as the indoor start. Without the optional library shelf, the library uses its recorded plan plus the cinematic furniture. I used Sam where the story offers two partners.

- The new flood joins walkable patches by directed jumps and drops and runs backwards too. Streets with parked vehicles at 10 cm, rooms at 5 cm with the game's own ledges, extra boxes and standing people (walk_rooms.ts). Town in both editions: 4,012,928 cells on foot, 20,400 more with jumps, none reached without a way back. Same verdict in all 26 rooms of each edition. This is a grid screen with generous jump ranges, not proof about every angle or moving obstacle.
- The first 44 stair and platform routes passed. For long walk_town runs I reused the route already found by the reachability check and the search arrays, keeping the same neighbours, costs and order. The repeated shape probes compare squared distances before taking a length. Type check clean.
- Long runs in progress. Spanish 3,000 random destinations per seed, 19 reached 2,983 with 16 off the walking graph and one stall on approach to the bandstand. 71 reached 2,981 with 19 off the graph and no stalls. Of 3,802 and 3,702 runs at obstacles only the mound above showed penetration. The directed tests got onto 2,787 and 2,795 out of 3,000 edges respectively. This includes attempts at rises up to 1.81 m, well past the 1.05 m limit, and places with no flat landing. 1,164 of 1,003,823 and 1,058 of 967,386 body samples closer than 20 cm to a triangle. To investigate those and the abrupt steps, walk_town now counts them separately on the ground, in flight and during a climb, and prints the seeds for the two shorter phases.
- walk_traffic.ts also uses the actual Traffic drivers for five minutes at 20 fps, x 0 and z -5.95, -10, -53.3 and -56.4, phone and computer. No movement, nearest car centre 3.10 m. In about.ts dogs and swinging door leaves have no moving collision body. They can overlap the player visually but cannot shove or pin them. The stationary frames and posts are separate.
