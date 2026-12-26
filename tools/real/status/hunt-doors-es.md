no new light

# Puerto Colibrí doors, round 2

I took the assignment's 50 minutes and Puerto Colibrí only over the general brief. Base edb71bce7 (origin/realistic-sample). No tomas.md in the branch. I count the walk from the spawn as the door view and the exit to town as leaving. Ending a conversation is part of leaving. The game still owns its rules for this.

## Loading screen on a slow phone

The first-round limit has since become 20 s plus the game's fade (prepare races 9 s in Game.ts). The current timer in cinematic.ts restarted after every gap over 600 ms. At one frame per second, after 60 seconds of waiting, the clock still read zero. Progress in some other download can keep the separate stall timer alive. At a normal frame rate a second room could inherit the previous wait.

I moved the limit to ui/pause.ts, which already knows if a frame was drawn and which picture to show. The timer belongs to the continuous wait in that place. It retires the overlay and lets Game render its usual room from 20 s until Cinematic is ready. check_door_wait.ts passed at 1 and 50 fps through 30 s, another door and leaving and returning. No changes to the game fade.

## If a room fails to load

Before, the list of failed rooms kept the same door closed to Cinematic even when the line came back. A hint outside could set that flag before one went in. Inside.prepare and both drawing paths in cinematic.ts now keep showing the game's own room while trying again, once after 15 s or when an offline browser comes back online. There is no timer running after leaving. A missing file does not start a fresh build on every frame. A second failure waits for another offline/online change or leaving.

I exercised the actual prepare, failed-room and leave methods with a stub for construction, a controlled clock and browser connectivity. Before, 5,000 offline and 300 online frames made only one attempt and never recovered. After, still one attempt offline, two total after reconnect and the second succeeded. In a separate permanent failure, the delayed attempt failed and the following 6,000 frames made zero extra requests. Leaving a pending build returned false with no stale failure. Returning to a ready room needed zero new builds.

### Broken files

Previously all attempts to decode a room texture used the very same URL. Three responses from a bad cached file meant a missing light (the game draws its own room), missing field (no room lighting on people), or a black view through a window. The photo sheet got just one try and left blue rectangles. I simulated a bad cached success with good bytes under a fresh URL. Before, light and view both returned null, photos failed. Now room.ts opts in to a fresh URL on loadPicture retries in thrift.ts, and photos.ts tries once more within its existing timeout. All three decoded on try two. No changes to the common path on success. check_door_assets.ts checks both loaders and cache reuse without network access.

A server that keeps delivering broken optional pictures still gives the degraded result above. Those pictures are part of the finished room. They won't change until a rebuild. A missing required light takes the reconnect path above. I kept all normal line-stall limits.

## The lens

- The full check_camera.ts sweep showed no travel outside the room. Five warnings, all for a jump in one frame. Airport phone 1.24 m, station phone 1.28 m and computer 1.21 m, museum phone 1.50 m, office computer 1.24 m. The two successive pull-ins on the same frame can take nearly half the difference at 60 fps.
- At Dan's, the nearest camera arm in the sweep was 0.71 m on phone and 0.48 m on computer by the arch around (-2.3, -2). Below 0.74 m the learner fades out. A projected point can be in frame even while the learner is invisible. This also happens near furniture and walls in the office and on the pier.
- I made six local sheets of all 26 thresholds (both learners at 390:844, 844:390 and 16:9). Chromium is very slow here, so these use the built triangles and Follow matrices, flat tints and body markers. These check framing and obstructions, not the finished light or animated faces. All 156 include the learner. Nearest opaque geometry in the view is over 1.5 m away. Wide views crop feet. Where the destination is off axis there is room to walk in and turn. No sheets in the branch.

### Losing the learner at Dan's

The lit phone sample eventually drew both ways round at the door (357,301 and 290,151 triangles). Both showed the full learner, lit room, speakers and a clear aisle. In portrait one speaker was at the left edge. The picture of the floor develops *after* entering.

I reproduced the robot's actual 45-frame warning. Stand at (0.29, 5.44) with the man, yaw 3.61133, Follow pitch −0.26 (game pitch 0.17), 390 by 844. When it steps to the side to show a speaker the lens has only 1.13 m behind the learner. The head projects to x = −1.69. None of the three heights was in frame for the last 84 frames of 100. At (7.43, 2.45), woman, yaw 4.62654 and the same pitch, the camera rose over the shoulder and pointed down, losing all three heights for 100 frames even without a step. Both had full opacity, a separate problem from fading.

In play.ts the shoulder now eases towards the middle when the picture is too narrow for the step. In a tight corner the camera tries one more high position if it gains at least 12 cm, slowing the longest turns. It forgets the previous shoulder correction on a new room shot. Both cases in check_door_frame.ts now have zero missing frames out of 120. A seeded screen of free positions, two heights and three pitches with the speaker adjustment found sustained losses in 5 of 4,441 at Dan's, 9 of 3,749 in the office and 3 of 4,375 on the pier. Rerunning the candidates with those changes found none, though some single frames still miss. This samples places, not every possible walk.

The separate change at cupboards in play.ts reduces the second pull from 25 to 9 per second on top of 15, with the hard outside-wall stop intact. At the station (−12.4, −1.6) the one-frame jump fell to 0.87 m in the phone trial and 0.84 m on computer. At the airport (17.7, −12.4) it fell to 0.87 m on the phone.

I ran the final code through the same 678,800 camera frames using saved room bounds, including the same 200-frame turns and 900-frame walks. All 52 cases passed. In the order of the five warnings above, the new maxima were 1.08, 1.08, 0.84, 1.08 and 0.87 m. No views past a room. Worst step anywhere fell from 1.50 to 1.12 m (bank phone). There are still short movements over 35 cm (937 vs 934 originally), up to 4.9 degrees of turn, and close views. The hair fade is still possible when there really is no space.

## Station bench

Pili sat at (−3.40, 1.02), nine centimetres beyond the end of the wooden bench centred at −5, width 3.02 m. Only 4 of 20 vertical probes over a 24 by 18 cm patch under the hips touched a seat on either tier. I moved just that room spot in rooms/station.ts to x = −3.77, leaving 53 cm to Ana and 25 cm to the armrest. Both tiers now have 20 of 20 hits. Seat surface 0.441 m, floor at shoe positions 0.004 m, no low obstruction ahead.

The old guest measurements are keyed by position. The new spot uses the existing 32 mm allowance for a seat without a measured entry or an explicit action (0.409 + 0.032 = 0.441). No edits to folk or the bench. The new check_door_seats.ts found only Pili below half support in the station before the change and passed all seven positions afterwards.

## Open findings

- Seating survey on the two meshes, 152 non-lying seated guests, seven seated speaker slots, four learner slots. I compared the actual upward faces under each seat with the room plan and measured guest heights. Probes by each leg at 34–52 cm forward and underfoot at 40–60 cm check for obstructions. They cannot prove clearance throughout every animation. I left the cast, guest measurements, moving limbs and fixed furniture alone.
- The four learner positions (office and pier) had 20/20 support on both tiers. The cushion peaks are 0.530 and 0.535 m, 5 cm above the chair references. Clearances above those references to the low table probes were 24.2 and 25.1 cm. The floor samples were at 4 and 14 mm. I didn't shift anyone to the peaks of soft cushions. The seven seated speakers also have support.
- Closest guest cases to watch are Luis and Pili at Sproutly, with oak only 95 mm above their 0.625 m seat and a steel part about 52 cm forward, and Maggie in the pool hall, with oak at 0.822 m vs a 0.769 m seat at that same reach. At the market the three stools have a 0.10 m foot rest under 0.709 m seats. Five airport bench positions near z = 1.02 and 4.02 have a 33 mm difference between the measured guest seat and the higher faces under the patch. No confirmed animated intersection from these probes.
- I verified the Cinematic side of leaving mid-talk with the actual leave and exit methods, a seated state and stubbed dependencies. It ended the film and gestures, released the room lighting, cleared the offset and chair and kept the room. Normal play ends the talk before walking out. A forced Game.exitInterior during a live session does not itself call closeConversation. I didn't change the game's conversation rules or verify that forced sequence live.

### Geometry warnings by room

Every nonzero result below is a finding, not necessarily a visible defect. The counts are pieces / groups from check_room.ts. The last column gives the highest ranked group of each kind that fired, hanging first when present. Positions are x, y, z in metres. The room teams should check these against their current meshes before moving or rebaking fixed objects. A back seen from a random ray can be the inside of a prop. The airport foliage, museum clay display, pharmacy shelf, office frames, Trattoria leaves and visitor-centre lamp head the support warnings.

I used the original checker first, then batched its same room builders and tests with a scratch native ray loop. Library matched the original output byte for byte, including all 39 groups. The table shows which rooms had fewer rays in the time available. Full = original 260,000 trials at 3 cm. Native = same sample and spacing. Short = 26,000 at 3 cm. Quick = 10,000 at 5.5 cm. The smaller runs can miss defects.

| Room | Run | Hanging | Seen from behind | Leading groups |
|---|---|---:|---:|---|
| airport | Native | 5527 / 425 | 245 / 73 | leafy2 (-13.80, 0.63, 2.51) · gloss (-0.85, 3.83, 7.43) |
| apartments | Short | 0 | 29 / 22 | lacquer (-3.43, 1.51, -4.82) |
| bank | Full | 0 | 49 / 26 | lacquer (-2.48, 1.11, 4.84) |
| car-rental | Short | 0 | 26 / 15 | lacquer (-4.45, 2.98, 5.12) |
| clinic | Short | 0 | 21 / 16 | oak (2.77, 0.65, 1.20) |
| dans-house | Short | 0 | 15 / 12 | pintura (-2.30, 1.85, -2.83) |
| gas-station | Quick | 0 | 12 / 8 | lacquer (2.75, 1.18, -4.50) |
| gym | Short | 0 | 6 / 6 | rubber (9.55, 0.50, -3.55) |
| hotel | Full | 0 | 29 / 24 | oak (2.75, 1.02, 6.35) |
| library | Full | 0 | 129 / 39 | lacquer (2.82, 0.71, -4.77) |
| market | Short | 0 | 21 / 18 | corona (1.42, 0.50, 0.85) |
| museum | Full | 1318 / 47 | 90 / 60 | clay (-9.60, 0.83, -3.18) · plaster (5.58, 1.68, -0.35) |
| office | Short | 74 / 5 | 7 / 5 | lacquer (-5.08, 0.72, 4.00) · weave (-2.04, 1.24, 7.05) |
| pharmacy | Full | 39 / 2 | 233 / 100 | lacquer (2.61, 0.32, 5.35) · lacquer (2.82, 0.13, 5.19) |
| police | Short | 0 | 27 / 18 | weave (-5.54, 1.70, 4.24) |
| pool-hall | Full | 0 | 111 / 29 | lacquer (3.30, 2.08, 5.09) |
| post-office | Full | 0 | 93 / 54 | lacquer (6.96, 0.47, -1.20) |
| salon | Full | 0 | 44 / 30 | lacquer (3.14, 0.51, 0.81) |
| sproutly | Quick | 0 | 8 / 7 | oak (6.98, 1.24, -5.92) |
| station | Full | 0 | 65 / 51 | brass (-0.95, 2.95, -8.96) |
| sunny-cup | Full | 0 | 65 / 37 | oak (7.05, 1.26, 2.60) |
| the-pier | Short | 0 | 20 / 19 | palma (0.02, 5.50, 1.13) |
| threads | Full | 0 | 75 / 40 | pic (-2.39, 1.16, 4.64) |
| town-hall | Full | 0 | 75 / 27 | painted (-2.98, 0.77, 0.71) |
| trattoria | Full | 21 / 7 | 51 / 42 | leafy2 (6.82, 3.32, -11.20) · lacquer (8.62, 0.13, -3.94) |
| visitor-center | Full | 1 / 1 | 102 / 50 | glow (-2.00, 2.72, 1.50) · weave (6.93, 2.12, -0.95) |

## What checked out

- reach.ts passed all 26 plans, including every named approach and the exit. A separate four-way flood over the static plan boxes, rounds and added solids at 20 cm spacing with 34 cm clearance covered 91,820 cells connected to spawns. All those cells lead back to within 32 cm of an exit. Another 1,354 grid cells in isolated pockets are excluded, e.g. behind furnishings in the office and apartments. I could not get there from a door in this model. I did not equate that with being trapped. Walking towards the refrigerator at Dan's stopped at z = −4.76 m with or without a dedicated refrigerator box. No new collider needed.
- The first frame outdoors after entry calls rooms.leave even while waiting. A pending build is cancelled. A ready room is kept within 24 m of its door unless another one replaces it. The next prepare for that room returns immediately and reuses the finished scene. An exit before the first build finishes necessarily needs a new build on return. No live timing claim for that case.
- Plain tsx stopped in six.ts before check_camera.ts ran (no import.meta.env in Node). I used esbuild with --bundle --platform=node --format=esm --define:import.meta.env.DEV=false as in the previous room pass. The new door checks give their commands at the top. No fixed shapes, shaders, light maps, pictures or dialogue changed.
- The first project type check passed (heavy.sh npx tsc --noEmit -p . with incremental data in scratch). The follow-up after the camera and network changes was still running at this checkpoint. The last tools and station spot have separate execution checks.
