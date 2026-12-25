no new light

# Walking in Puerto Colibrí and Maple Harbor

## Stuck in a climb by the hotel pool

Jump from (-107.1123, -38.9123), yaw -π/8. At z -38.288 the game took over collision from Feet.move, the only place that advances an assisted climb. After four seconds the timer still read 0.600 s, the learner still airborne. Running from (-106.9123, -39.5123) at π/4 also froze it at 0.457 s. 30 candidate climbs out of 1,831 near boundaries ended off the town controller. real/feet.ts now checks the path of a planned ascent or descent. At a handoff one jumps or falls normally. Both repros land, and walk_edges.ts holds the standing case at both rates. Type check clean.

## An immediate jump could send the learner back across town

Stand at (-10.7123, 44.5877) facing the station seat. Put the learner at (30, -30) as enterZone does, call Feet.stand, jump before walking. Feet planned the climb from the old spot and moved back there on the first frame, over 84 m away. Even without that climb the first jump started under the bandstand. A save holds x, z and heading. The game supplied zero for the height there. At (126.33, 51.2876) the learner appeared 43 cm under the gravel.

In real/feet.ts a placement invalidates the old approach. At the first step or picture it takes the new coordinates, forgets the old speed and restores a clear raised floor. walk_edges repeats the transfer in both update orders. No displacement, the jump now peaks at 1.65 m on the town height scale on the 1.15 m platform and lands. First frame on gravel at 0.58 m. Both editions and type check pass.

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

## Still open

- **Foot height near edges.** In walk_heights.ts I intersected vertical lines with the non-soft triangles from walkmap, every 2.5 cm along the bandstand, bank, church, museum, hotel, pier, two routes down the beach, a kerb, the west road, a gravel slope and all 27 ramp diagonals. At 72 of 6,670 points the floor differed by over 3 cm vertically. At 70 of those the matching surface was within 3 cm horizontally. Worst at the sharp edge of a 20 cm tread (30, -25.187). The 5 cm columns place the edge slightly early or late. Two gravel samples remained outside both tolerances, x 126 at z 54.212 and 54.237. Both touch the same missing corner of a steep cell, where preventing a fall takes priority. Largest vertical difference on that line 8.7 cm at (126, 54.212). Smoothing across all these edges would turn genuine drops into ramps. This checks support, not the pose of a moving shoe. The body averages ahead and behind on steps and kerbs, the feet query the ground individually.
- **Small contacts and jolts.** The short approaches to arbitrary ledges include targets up to 1.81 m high, backs of chairs, tables behind seats and landings narrower than a body. The limit for climbing is 1.05 m. Neither a miss in two straight approaches nor a close triangle sample proves a trap. Some low edges still miss, and some contacts during a climb are real. I kept the counts and the 20 cm warning threshold. The gravel near (126.23, 51.07) can still give a 10 cm height change in one picture.
- **Getting out of the English boat.** Rides.boatExit at its home berth returns (-19.4, -75), on the old pier rectangle but off the cinematic boards. Feet moves to open wet sand at x -19.10 over five 20 fps frames. All eight directions got away. I left the shared berth and deck definitions alone. The visible boat-to-shore transition deserves a look.
- **Scope.** These are numerical tests and code-path checks, not playthroughs of the lessons. I checked the ordinary arrival heading and camera space. I did not judge facial framing, a manually turned camera, every possible parked pose or moving crowd, or every frame of a mini-game exit. The town flood ends at the map. Beyond it I sampled the game's own navigation and collision at the western speakers, pool, water, rides and shore obstacles. No exhaustive flood of the deep sea, western ruins or cave.

## Coverage and checks

I used realistic-sample b36f432e5. This revision has a single cinematic town (walkmap --check matches all 1,379,324 triangles). There is no src/editions/en. English uses the base files. I used VITE_EDITION=es then en with `npx tsx --import ./tools/edition-hook.mjs tools/real/flood.ts` so the interiors really do differ. I took the airport exit as the outdoor start and each spawn as the indoor start. Without the optional library shelf, the library uses its recorded plan plus the cinematic furniture. I used Sam where the story offers two partners.

### Can one get back?

flood.ts joins connected floors by directed jumps and drops and follows the links backwards too. It uses a 10 cm grid with parked vehicles on the streets and 5 cm in the rooms with the game's own ledges, extra boxes and standing people from walk_rooms.ts. The final town in each edition had 4,019,428 cells connected on foot, 20,796 more by jump and zero reachable without a way back. Across all 26 rooms in each edition, 3,060,052 cells on foot, 13,915 more by jump, zero one-way components. This is a grid screen with generous jump ranges and eight directions. It can miss a tight angle or overestimate a way out.

### Repeating the long runs

I used `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/walk_town.ts 3000 7`, also 19 and 71, then en. Spanish 7 used the bare tsx command for the shared streets. To make the large runs practical, walk_town reuses the computed route and search arrays, keeping neighbours, costs and order, and compares squared distances before taking a length. It now prints replay seeds and separates climbing, flying and ground warnings. Every run passed the 44 named routes (22 in both directions). Each row has 3,000 random targets and 3,000 ledge attempts. “No route” means outside the tool's continuous walking graph. It doesn't attempt a jump to those destinations.

| Sweep | Seed | Reached | No route | Stalls | Wall frames / runs | Ledges reached | Under 20 cm / looks | Jolts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Spanish, initial | 7 | 2982 | 18 | 0 | 11 / 3740 | 2779 | 967 / 990446 | 1329 |
| Spanish, initial | 19 | 2983 | 16 | 1 | 10 / 3802 | 2787 | 1164 / 1003823 | 1173 |
| Spanish, initial | 71 | 2981 | 19 | 0 | 0 / 3702 | 2795 | 1058 / 967386 | 1233 |
| English, after first fixes | 7 | 2980 | 18 | 2 | 1 / 3740 | 2777 | 801 / 990417 | 1316 |
| English, after first fixes | 19 | 2983 | 16 | 1 | 0 / 3802 | 2799 | 1032 / 1004440 | 1145 |
| English, after first fixes | 71 | 2981 | 19 | 0 | 0 / 3702 | 2801 | 743 / 967990 | 1189 |
| Spanish, repeat | 7 | 2982 | 18 | 0 | 0 / 3740 | 2774 | 597 / 990426 | 49 |
| English, repeat | 19 | 2984 | 16 | 0 | 0 / 3802 | 2792 | 640 / 1003314 | 30 |
| English, repeat | 71 | 2981 | 19 | 0 | 0 / 3702 | 2789 | 444 / 966811 | 33 |

The three repeats cover all seeds on the shared street geometry after the street and climbing repairs. They use Walk without vehicles. No stalls on 8,947 routed destinations, no penetrations in 11,244 obstacle runs. Of 1,681 close samples, 1,452 were during assisted climbs, 185 in flight and 44 on foot. Examples worth looking at include (-20.9, 88.0) and (133.3, -51.2). Jolts fell from 3,735 to 112. Two larger sideways corrections remain by the beach seats, 23 cm at (-4.44, -69.85) and 12 cm at (-4.97, -69.30). A trial that skipped a push when already moving away introduced a new one by the pier. I left that trial out. The pace, water and contact tests use the separate in-game Feet path or the collision routines it calls.

### Standing still and arriving

- walk_traffic.ts also uses the actual Traffic drivers for five minutes at 20 fps, x 0 and z -5.95, -10, -53.3 and -56.4, phone and computer. No movement, nearest car centre 3.10 m. In about.ts dogs and swinging door leaves have no moving collision body. They can overlap the player visually but cannot shove or pin them. The stationary frames and posts are separate.
- Real town colliders and NavGrid from the airport found approaches to all 25 Spanish and 24 English doors. The four western Spanish conversation approaches were clear. In a separate sweep of door, taxi, drop-off and outdoor conversation points, 92 Spanish and 85 English starts on the cinematic map settled with room. Ten in each edition straddled a kerb and one a step. Their averaged body level differed from the centre sample by 5 to 6.5 cm. The follow camera at those 354 phone and landscape starts had a minimum head distance of 2.14 m. Short probes through the lens found no surface. In 80 views a longer ray crossed scenery behind the player. Follow.behind moves the near plane for those views.
- I also used the actual ride exit calculations for three cars and two boats per edition, and tried every side and end candidate at their home positions. Car exits and both Spanish boats gave at least 51 cm clearance, as did the English beach boat. The English pier boat is above. Other sampled starts included surf where available, taxi, lotería and the pool. At the Spanish pool steps, talk spot and learner spot the game's colliders left x and z unchanged.
- For indoor arrivals I used the room spawn and speaker approaches, facing the speaker, plus the café, karaoke, gym, billiards and cabinet points. A scratch check used Follow and roomGround with the room camera's reach and cut test on the 75 Spanish and 74 English placements, portrait and landscape. No cut outside the room in 298 views. Nearest head distance 2.21 m. I used the spawn heading at the extra game points.

### Other regression tests

`npx tsc --noEmit -p . 2>&1 | grep -v audio` printed nothing, compiler exit code 0. `npx vitest run --maxWorkers=1 tests/movement.test.ts tests/jump-more.test.ts tests/rides.test.ts tests/camera-recovery.test.ts` passed 235 tests in 9 project files. Both environment settings gave the same result. Vitest selects its own edition projects. All repairs leave fixed shapes and lighting intact.
