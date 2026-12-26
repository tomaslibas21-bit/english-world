no new light

# Puerto Colibrí doors, round 2

I took the assignment's 50 minutes and Puerto Colibrí only over the general brief. Base edb71bce7 (origin/realistic-sample). No tomas.md in the branch. I count the walk from the spawn as the door view and the exit to town as leaving. Ending a conversation is part of leaving. The game still owns its rules for this.

## Checks in progress

- reach.ts passed library, town-hall, pool-hall, sunny-cup, trattoria, threads and pharmacy so far.
- Plain tsx stopped in six.ts before check_camera.ts ran (no import.meta.env in Node). I used esbuild with --bundle --platform=node --format=esm --define:import.meta.env.DEV=false as in the previous room pass.
- Checking the 26 rooms separately with check_room.ts and making door sheets locally with the sample page. Pictures stay out of Git.
