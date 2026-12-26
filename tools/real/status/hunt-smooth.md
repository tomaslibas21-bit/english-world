no new light

# Smooth in Puerto Colibrí and Maple Harbor

Baseline 799e83f9330c928e30c7d5876b25e112067d8492, verified against origin's realistic-sample. I took the owner's 70 minutes over the general second-round 90. No tomas.md in the briefs. Scope is the page thread, including preparation work between pictures. No graphics-card or laptop measurement here.

## How to repeat

For es then en, VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite build --minify false --outDir BUILD. Both built successfully. Keep function names for Chrome's profiler. Run CHROME=/usr/bin/chromium node tools/real/smooth.mjs BUILD OUT.json. The script starts its own loopback server and records Profiler samples and Tracing tasks on the thread with the picture marks. The page is desktop size, the game stage 96 × 54, quality full. Ten seconds to fill in the title page, a fresh visit, no flight skip.

I took the routes as samples at successive waypoints with real movement between resets, so a car crossing the road cannot block the rest of the measurement. The car follows the road next to the pedestrian promenade. The three doors are the café, market and bank, using the game's own transitions. Missing audio excluded as in the brief.

## Stuttering even without loading

At 7.4 m/s down a straight road the camera was advancing at 6.19 to 8.38 m/s. At 4.4 it varied from 3.68 to 4.98. Follow in src/game/real/play.ts eased towards the end of each step, so its steady lag changed with the length of the step. It now accounts for the time over which the target moved, keeping the previous lead at 60 Hz. No change to gait, FOV, obstacle checks or the lens's deliberate rise and fall.

Run `npx tsx tools/real/uneven.ts` (fails on drift). I ran the same check against Follow from 799e83f93 and the repair. From a settled camera and steady speed, 400 steps of 16, 33, 16, 50 ms through frameSeconds, 11.5 s total. Against distance = speed × time, including the 4 mm sine in the camera height, maximum eye error fell from 4.46 cm walking and 7.49 cm running to below 1e-9 m each. Speed stayed within 1e-9 m/s. Street (Game's Gait) and One.stroll at 1.25 m/s on an empty path were already within 1e-9 m. This checks steady travel, not steering, crowds, walls or a suspended tab.

### For the townspeople team

The position advances correctly, but folk.ts:254 passes dt × every to pose for distant people. For every fourth picture a walker can repeatedly get 4 × 50 = 200 ms, or 4 × 16 = 64 ms, in place of 115. After 100 cycles that's 20 or 6.4 seconds of poses for 11.5 s of travel. At every second picture it's 16.6 or 6.4 s. This also feeds One.go at line 98. Accumulating each person's skipped time would fix this. I left folk.ts alone under the README ownership rule.

## The first pilot

The fully drawn Spanish build on this shared host did not reach flight in the pilot timeout. The trace covered 763 refresh marks from Go over 295.9 s, all before lift. Over the whole profiler session (321.8 s, includes waiting for the click), 38.8 s sampled in getProgramParameter via WebGLUniforms on first use, 23.6 in two bufferData stacks, 13.9 in GC and 9.8 in measureText via paintSigns. The town worker fell back to doing townShapes on the main thread (townFor → townShapes → build → atOnce). This is an overloaded machine, with large waits in the software graphics process. I am separating this diagnostic from the runs without rasterization. The trace supplied marks but no RunTask durations on this Chromium.
