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
