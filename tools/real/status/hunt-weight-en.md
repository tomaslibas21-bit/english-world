no new light

# Maple Harbor performance · weight-en

Round two, starting at `edb71bce7` on `origin/realistic-sample`. I used the fifty-minute limit and Maple Harbor only. I took an hour to mean an hour on the game clock, with sampled drawings on this CPU-only machine. The sample server needs `REAL_EDITION=en`, the game `VITE_EDITION=en VITE_WORLD_STYLES=1`. I measured in Chromium. No physical phone or laptop was available.

## Repairs

### Automatic graphics could get stuck on Light

On a laptop that had just tried Full automatically, selecting Middle and returning to Automatic left the old trial running. After ten seconds at 30 fps it mistook Middle for a failed trial and capped the rest of the session at Light, even after 40 seconds at 60 fps. Two shorter periods of load separated by a hidden tab could also cause a premature drop. I reproduced both with the Iris Xe clock in `tools/real/check_pace.mts`. Both ended at step 2 instead of 3.

In the shared cinematic controller `src/game/real/pace.ts`, a choice now cancels the previous trial, a step clears its partial second and hidden frames break the streak. Both simulations now end at Middle, including recovery 16 s after stepping down. Run `node --import tsx tools/real/check_pace.mts` for the assertions. No rendering settings or shaders changed at any given step.

## Other checks

- A sustained 35 fps gave Middle → Light at 10 s including the startup grace. At 60 fps it climbed back. A genuine failed attempt at Full settled at Middle. A minute in a talk at 20 fps left the step alone. The computer's Graphics row in `real/ui/steps.ts` reports the current name and lets the learner choose. The three internal Light scales have one label.
- On phones `cinematic.ts` leaves the ratio to `Game.adaptResolution` except for the texture-size cap. It can drop by 0.25 per two seconds averaging over 22 ms to a floor of 1, and recover after six seconds below 17 ms, up to 1.75 on High. No automatic step label there.
