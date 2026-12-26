no new light

# Smooth in Puerto Colibrí and Maple Harbor

Baseline 799e83f9330c928e30c7d5876b25e112067d8492, verified against origin's realistic-sample. I took the owner's 70 minutes over the general second-round 90. No tomas.md in the briefs. Scope is the page thread, including preparation work between pictures. No graphics-card or laptop measurement here.

## How to repeat

For es then en, VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite build --minify false --outDir BUILD. Both built successfully. Keep function names for Chrome's profiler. Run CHROME=/usr/bin/chromium node tools/real/smooth.mjs BUILD OUT.json. The script starts its own loopback server and records Profiler samples and Tracing marks on the page thread. The page is desktop size, the game stage 96 × 54, quality full. Ten seconds to fill in the title page, a fresh visit, no flight skip.

I took the routes as samples at successive waypoints with real movement between resets, so a car crossing the road cannot block the rest of the measurement. The car follows the road next to the pedestrian promenade. The three doors are the café, market and bank, using the game's own transitions. Missing audio excluded as in the brief.

## Stuttering even without loading

At 7.4 m/s down a straight road the camera was advancing at 6.19 to 8.38 m/s. At 4.4 it varied from 3.68 to 4.98. Follow in src/game/real/play.ts eased towards the end of each step, so its steady lag changed with the length of the step. It now accounts for the time over which the target moved, keeping the previous lead at 60 Hz. No change to gait, FOV, obstacle checks or the lens's deliberate rise and fall.

Run `npx tsx tools/real/uneven.ts` (fails on drift). I ran the same check against Follow from 799e83f93 and the repair. From a settled camera and steady speed, 400 steps of 16, 33, 16, 50 ms through frameSeconds, 11.5 s total. Against distance = speed × time, including the 4 mm sine in the camera height, maximum eye error fell from 4.46 cm walking and 7.49 cm running to below 1e-9 m each. Speed stayed within 1e-9 m/s. Street (Game's Gait) and One.stroll at 1.25 m/s on an empty path were already within 1e-9 m. This checks steady travel, not steering, crowds, walls or a suspended tab.

### For the townspeople team

The position advances correctly, but folk.ts:254 passes dt × every to pose for distant people. For every fourth picture a walker can repeatedly get 4 × 50 = 200 ms, or 4 × 16 = 64 ms, in place of 115. After 100 cycles that's 20 or 6.4 seconds of poses for 11.5 s of travel. At every second picture it's 16.6 or 6.4 s. This also feeds One.go at line 98. Accumulating each person's skipped time would fix this. I left folk.ts alone under the README ownership rule.

## The first pilot

The fully drawn Spanish build on this shared host did not reach flight in the pilot timeout. The trace covered 763 refresh marks from Go over 295.9 s, all before lift. Over the whole profiler session (321.8 s, includes waiting for the click), 38.8 s sampled in getProgramParameter via WebGLUniforms on first use, 23.6 in two bufferData stacks, 13.9 in GC and 9.8 in measureText via paintSigns. The town worker fell back to doing townShapes on the main thread (townFor → townShapes → build → atOnce). This is an overloaded machine, with large waits in the software graphics process. I am separating this diagnostic from the runs without rasterization. The trace supplied marks but no RunTask durations on this Chromium.

## Reading the numbers

For CPU runs add `--cpu` to smooth.mjs. As in frame.mjs, suppress rasterizing the geometry, here including the array and full-screen draws, and turn off multi-draw. Still run Three, culling, shaders, buffers, uniforms and texture transfers. This does not measure a GPU, visual output or first-use costs inside actual draws. It is also sensitive to software GL synchronization, VM scheduling and instrumentation. The stage reported 96 × 54 in Puerto Colibrí. The flight played through to the hall without a skip.

`node tools/real/smooth-list.mjs OUT.json --detail` prints both lists. Match CPU samples with rAF marks in Chrome's monotonic clock. Count from the first callback of each refresh to the next, including intervening work, excluding samples in (idle). Start 0 is the click. These are elapsed milliseconds in non-idle samples, including waits inside native calls. The browser column includes (program), where Chrome gave no JS stack. I use the median for an ordinary picture and the mean of the middle half, sorted on total, for its breakdown. One category per sample, so the columns need no subtraction. The two leading categories on a long picture have their own milliseconds, followed by the top named functions. These are sampled attributions, not proof of what held up an opaque browser call. Use --top --of=flight for the hottest call paths.

For scale I used 2.4 as a rough ratio, from the CPU work recorded in status/start.md (115/50 and 21/9 rounded, also the stated 2.4). This assumes the Mac there is representative of the owner's M2. Divide by 2.4, i.e. 28.8 ms here for a 12 ms target. The two counts show both raw and scaled thresholds. This host has five virtual Xeon Platinum 8573C cores, four cores of quota and substantial stolen time (top showed about 50%). I have no direct M2 timing, and did not inflate the factor to erase stalls.

## Testing every house for each moving view

In src/game/real/squares.ts, choose tested the centre of each square against every house before even checking the distance cutoff. A moving eye invalidates the previous answers each frame. Plants and people also use behind. Now the distance test goes first (still before changing detail history), and the house offsets are sorted by side of the eye once per position. A westbound ray cannot reach a house wholly east of its origin. Keep boundaries in both lists. Omit houses containing the eye in plan as before. Reuse the centre ray's three reciprocals. The eight corner tests still use the same numbers.

`git show 799e83f93:src/game/real/squares.ts > tools/real/before-squares.ts`, then `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/hidden.ts ./before-squares.ts` and en. 300 views × 512 boxes, including house edges. Zero changed results in either town. Hidden counts 60,416 ES and 61,643 EN. Five alternating timings per version, median for 153,600 calls on this busy machine, ES 1367 → 488 ms, EN 502 → 259 ms. ES was especially noisy (old 356–1595 ms). These isolate occlusion, not a whole frame. Type check clean here and after the camera repair.

## Several jobs spent the same time allowance

The airport, people and shader preparation can overlap. In turns.ts each bits() generator began a fresh slice and stopped only once over budget. Timers for the same refresh could start another full slice if the previous one had used enough time. The canvas queue also set the start of its allowance to the time it finished.

`npx tsx tools/real/budget.ts` runs three concurrent builders with 12 pieces of 1 ms each, one 3 ms allowance and a clock stepping 16 ms. Before, 12, 12, 12 ms of work, despite the 3 ms limit. Now 3 ms in each of twelve pictures, all 36 pieces finished. Builders check the shared start before advancing, and timers use the rAF timestamp to recognize a turn already taken. Keep a little more headroom at 60 Hz (about 3 ms) but still allow up to 12 on a very slow display. When no such pacing is on but the game is drawing, a room builder yields to the browser every 3 ms instead of 10. Type check clean.

A yield can only interrupt work between pieces, and several tasks can still fit between browser paints. This test proves the scheduler fix, not a 3 ms ceiling on real calls.
