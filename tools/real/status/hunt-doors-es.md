no new light

# Puerto Colibrí doors, round 2

I took the assignment's 50 minutes and Puerto Colibrí only over the general brief. Base edb71bce7 (origin/realistic-sample). No tomas.md in the branch. I count the walk from the spawn as the door view and the exit to town as leaving. Ending a conversation is part of leaving. The game still owns its rules for this.

## Loading screen on a slow phone

The first-round limit has since become 20 s plus the game's fade (prepare races 9 s in Game.ts). The current timer in cinematic.ts restarted after every gap over 600 ms. At one frame per second, after 60 seconds of waiting, the clock still read zero. Progress in some other download can keep the separate stall timer alive. At a normal frame rate a second room could inherit the previous wait.

I moved the limit to ui/pause.ts, which already knows if a frame was drawn and which picture to show. The timer belongs to the continuous wait in that place. It retires the overlay and lets Game render its usual room from 20 s until Cinematic is ready. check_door_wait.ts passed at 1 and 50 fps through 30 s, another door and leaving and returning. No changes to the game fade.

## Checks

- reach.ts passed all 26 plans, all named approaches and the way from spawn to the exit.
- Plain tsx stopped in six.ts before check_camera.ts ran (no import.meta.env in Node). I used esbuild with --bundle --platform=node --format=esm --define:import.meta.env.DEV=false as in the previous room pass.
- Checking the 26 rooms separately with check_room.ts and making door sheets locally with the sample page. Pictures stay out of Git.

## The lens

- The full check_camera.ts sweep showed no travel outside the room. Five warnings, all for a jump in one frame. Airport phone 1.24 m, station phone 1.28 m and computer 1.21 m, museum phone 1.50 m, office computer 1.24 m. The two successive pull-ins on the same frame can take nearly half the difference at 60 fps.
- At Dan's, the nearest camera arm in the sweep was 0.71 m on phone and 0.48 m on computer by the arch around (-2.3, -2). Below 0.74 m the learner fades out. A projected point can be in frame even while the learner is invisible. This also happens near furniture and walls in the office and on the pier.
- I made six local sheets of all 26 thresholds (both learners at 390:844, 844:390 and 16:9). Chromium is very slow here, so these use the built triangles and Follow matrices, flat tints and body markers. These check framing and obstructions, not the finished light or animated faces. All 156 include the learner. Nearest opaque geometry in the view is over 1.5 m away. Wide views crop feet. Where the destination is off axis there is room to walk in and turn. No sheets in the branch.

### Losing the learner at Dan's

The lit phone sample eventually drew both ways round at the door (357,301 and 290,151 triangles). Both showed the full learner, lit room, speakers and a clear aisle. In portrait one speaker was at the left edge. The picture of the floor develops *after* entering.

I reproduced the robot's actual 45-frame warning. Stand at (0.29, 5.44) with the man, yaw 3.61133, Follow pitch −0.26 (game pitch 0.17), 390 by 844. When it steps to the side to show a speaker the lens has only 1.13 m behind the learner. The head projects to x = −1.69. None of the three heights was in frame for the last 84 frames of 100. At (7.43, 2.45), woman, yaw 4.62654 and the same pitch, the camera rose over the shoulder and pointed down, losing all three heights for 100 frames even without a step. Both had full opacity, a separate problem from fading.

In play.ts the shoulder now eases towards the middle when the picture is too narrow for the step. In a tight corner the camera tries one more high position if it gains at least 12 cm, slowing the longest turns. It forgets the previous shoulder correction on a new room shot. Both cases in check_door_frame.ts now have zero missing frames out of 120. A seeded screen of free positions, two heights and three pitches with the speaker adjustment found sustained losses in 5 of 4,441 at Dan's, 9 of 3,749 in the office and 3 of 4,375 on the pier. Rerunning the candidates with those changes found none, though some single frames still miss. This samples places, not every possible walk.

The separate change at cupboards in play.ts reduces the second pull from 25 to 9 per second on top of 15, with the hard outside-wall stop intact. At the station (−12.4, −1.6) the one-frame jump fell to 0.87 m in the phone trial and 0.84 m on computer. At the airport (17.7, −12.4) it fell to 0.87 m on the phone.

## If a room fails to load

Before, the list of failed rooms kept the same door closed to Cinematic even when the line came back. A hint outside could set that flag before one went in. Inside.prepare and both drawing paths in cinematic.ts now keep showing the game's own room while trying again, once after 15 s or when an offline browser comes back online. There is no timer running after leaving. A missing file does not start a fresh build on every frame. A second failure waits for another offline/online change or leaving.

I exercised the actual prepare, failed-room and leave methods with a stub for construction, a controlled clock and browser connectivity. Before, 5,000 offline and 300 online frames made only one attempt and never recovered. After, still one attempt offline, two total after reconnect and the second succeeded. In a separate permanent failure, the delayed attempt failed and the following 6,000 frames made zero extra requests. Leaving a pending build returned false with no stale failure. Returning to a ready room needed zero new builds.

### Broken files

Previously all attempts to decode a room texture used the very same URL. Three responses from a bad cached file meant a missing light (the game draws its own room), missing field (no room lighting on people), or a black view through a window. The photo sheet got just one try and left blue rectangles. I simulated a bad cached success with good bytes under a fresh URL. Before, light and view both returned null, photos failed. Now room.ts opts in to a fresh URL on loadPicture retries in thrift.ts, and photos.ts tries once more within its existing timeout. All three decoded on try two. No changes to the common path on success. check_door_assets.ts checks both loaders and cache reuse without network access.

A server that keeps delivering broken optional pictures still gives the degraded result above. Those pictures are part of the finished room. They won't change until a rebuild. A missing required light takes the reconnect path above. I kept all normal line-stall limits.

## Station bench

Pili sat at (−3.40, 1.02), nine centimetres beyond the end of the wooden bench centred at −5, width 3.02 m. Only 4 of 20 vertical probes over a 24 by 18 cm patch under the hips touched a seat on either tier. I moved just that room spot in rooms/station.ts to x = −3.77, leaving 53 cm to Ana and 25 cm to the armrest. Both tiers now have 20 of 20 hits. Seat surface 0.441 m, floor at shoe positions 0.004 m, no low obstruction ahead.

The old guest measurements are keyed by position. The new spot uses the existing 32 mm allowance for a seat without a measured entry or an explicit action (0.409 + 0.032 = 0.441). No edits to folk or the bench. The new check_door_seats.ts found only Pili below half support in the station before the change and passed all seven positions afterwards.
