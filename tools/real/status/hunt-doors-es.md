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
