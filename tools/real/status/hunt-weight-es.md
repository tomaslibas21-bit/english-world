no new light

# Puerto Colibrí · weight-es · round 2

Base `origin/realistic-sample` at `edb71bce7`. I used the 50 minutes and Spanish game in the assignment. The hour tests use scripted time. This machine has software graphics, so browser timings describe this machine, not an iPhone or a laptop. I count the main picture separately from the sun and personal shadow passes.

## Automatic quality after a pause

On a computer a slow stretch before hiding the tab counted towards the next drop. Four slow seconds, a second hidden with frames still arriving, then 1.25 s at 20 fps took the learner from Middle to Light. In the other direction, eleven fast seconds before a ten-second talk counted towards recovery. Only about a second of fast play after the quiet period put a busy machine back on Middle.

`src/game/real/pace.ts` now discards both runs and the unfinished second on an interruption. Choosing a step starts a fresh measurement too. No step, resolution, drawing or threshold changed. `npx tsx tools/real/check_pace.mts` failed both cases before and passes both now. The two interrupted traces stay at steps 3 and 2. A continuous slowdown still drops a step after five full samples and continuous recovery below the starting estimate still raises it after twelve. A short busy spell alone does nothing. Manual Full holds. A failed trial within three minutes still caps further automatic retries in that session.

The current computer step appears in Graphics when Settings opens (`ui/steps.ts`). There is no popup. On phones `cinematic.ts` has no Pace instance. Below the texture limit it hands pixel ratio back to `Game.adaptResolution` (two-second averages, quarter steps down to 1, three easy samples to go back up, up to 1.75 on High). That automatic pixel ratio is not shown. I left these controls and the first round's startup safeguards alone.

## Opening the café and restaurant

The gap placement for the leaves shading the three café windows did 391,001, 424,082 and 404,171 distance tests. Some batches took 95 ms here even before cutting the sheet. In `src/game/real/rooms/boughs.ts` I kept the order of the holes, the random stream and the exact distance test. A grid with a cell just larger than two maximum radii plus clearance limits the search to nine squares. There are now 20,081, 21,538 and 23,606 tests (95% fewer overall). The larger gaps at the restaurant went from 90,265 to 32,808. This applies to every room using leaves.

`VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/window_times.mjs /tmp/after` against the same run on the base. All four before/after 640 × 420 pictures of the masks compared byte for byte equal. All ordered polygon coordinates hashed equal too (765, 815, 769, 245 gaps). The masks show the apertures before triangulation. Measured totals for the three café masks combined were 825 ms before and 318 ms after, but the slowest new slice still took 143 ms with this machine under load. The work counts are more reliable.

## Walking past closed houses

`src/game/real/squares.ts` was clipping lines against every house even when neither end could reach that far. The new cheap rejection compares the rectangle between eye and target centre against the house in plan, allowing for the parallel-line epsilon in `meets`. The same eight corners must still be hidden by one house. This applies to people, vegetation and material squares. It doesn't skip any frames.

`VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_squares.mts 3600 /tmp/plan.png` on both versions. One numerical hour, 60 Hz, 25 boxes each frame. Only 13.4% of sampled pairs overlap in plan. Exactly 2,928,100 of 5,400,000 boxes hidden, identical bit sequence (SHA-256 `057c2f6fab0f280c4614d45c1888ea9ae5e81ca187ceb015ae0b45c06723e74f`). The 640 × 400 pictures of visibility from the avenue are byte identical. These are diagnostic plans, with grey houses and dark hidden ground.

Separate full walks took 15.7 and 20.9 s here. To control for changing machine load I alternated the order of the two implementations in **one process**, eight pairs of the same 80,000 seeded boxes near walkers on the avenue. All 16 passes hid 34,243 boxes. Median time fell from 408.5 to 242.5 ms, faster in every pair. These are timings of this test alone.
