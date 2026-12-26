no new light

# Slate Cove · live-cove-green

Built on the requested mh/live checkout at 818e6b94. All the new work loads with the existing cinematic west hook. The fixed pieces enter the cove kit before `shaded()`. The moving meshes use the same open-air materials and stage clock. The game’s floors, colliders and interactions stay as they were.

- The trail blends into short turf, shingle and moss. Pale scuffs lead round the standing stones and to the stairs and bench. Clover, split slate and seed heads break up the grass, longer in the shelter of the dry wall.
- Bayberry and beach rose with hips grow along the road. Crimson blueberry sits in the headland slate, ferns beside both caves and drifts of asters and goldenrod outside the ring. Orange and grey-green lichen follows the north faces. Virginia creeper climbs the gable.
- Three gulls lift off when the walker approaches within about five metres, circle offshore and return after the walker leaves. A wren watches from the wall. Four bees visit the asters. Spray follows the crest phase and strength from `town/swell.ts`.
- I read “where it is steep” as the existing climb. All other paths have a level walking surface. The wooden treads cap the first three steps and the handrail follows the rise on the east side. The notice outside the north gatepost reads “Please do not climb the stones”. The cedar bench at (−117.5, −45.5) looks northwest. These are scenery only.

## Checks

| Near detail | Before | With planting and wildlife | Added | Budget |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 125,944 | 173,100 | 47,156 | 60,000 |
| Phone | 83,188 | 100,334 | 17,146 | 20,000 |

I summed the draw ranges of all meshes from `makeCove`, excluding alternate levels of detail. The new buffer attributes were finite and matched the vertex counts. The nearest edges of the new plants, slate flakes and furniture were 1.308 m from the trail centre lines on desktop, 1.332 m on phone, and 2.471 m from the cave centres on both. No new freestanding obstacles inside the ring.

Reviewed all five requested views at full size on desktop and phone during development. I checked the gate lettering, tread heights and the view back down to the bench. On the final phone pass at 960 × 540 the five main views ranged from 159,093 to 240,391 triangles, excluding shadow passes. The busiest was the view from the top of the stair. The 1280 × 720 desktop film view at the ring drew 298,272 triangles before shadows. The lettering is readable at both sizes.

The first pass showed dark outlines in distant grass. The new leaf sheet keeps partial coverage separate from colour and clumps now have smaller surrounding shoots. I moved the spray to the seaward edge after a side view showed most of it disappearing inside the cliff. The follow-up views show it clearing the highest edge of that shelf, and the asters growing next to the roadside boulder without poking through its face.

For each gull on each tier I stepped the clock at 60 Hz with the learner far away, near, then far again. I checked the flight path against the rock triangles. The gull from the lowest perch crossed the rocks on the first pass, so it now climbs more sharply and turns back inside the high shelf. All six replays cleared the rock surface, stayed offshore during the approach and ended back on the starting ledge.

TypeScript passed with `npx tsc --noEmit -p .`. The real suite (`npx vitest run tests/real-`) passed all 44 tests in 12 files twice, including a 38.41 s run after the last code change. The first run with two simultaneous software renders had timed out on the 60-second town-collision test.

`VITE_WORLD_STYLES=1 npx vite build` succeeded. After the takeoff adjustment I rebuilt the cinematic bundle with Vite’s JS API, skipping the unchanged public directory. The whole lazy cove chunk is 41.54 kB, 18.50 kB gzip, including the original cove. The cove adds no external assets or runtime dependencies.

## Remaining limit

I could not meet the 40 ms maximum on every generator step on this machine. In Chromium I timed `next()` through the game’s `bits` scheduler with stand-in surface textures, then repeated with both additions bypassed. The original rock construction and the final `View` index already crossed 40 ms. The latter alone took 157 ms on desktop and 78 ms on phone in one baseline run. I kept the two call sites small and left that code alone.

The new planting writes to shared buffers in small batches. The bench, procedural sheets, spray, birds and ledge searches yield separately. A final warm Chromium pass during software rendering measured peak planting and wildlife steps of 11.5 ms and 29.1 ms on desktop, 56.7 ms and 58.5 ms at phone detail. Cold desktop peaks reached 110.9 ms and 59.8 ms. Results varied with machine load. The remaining check is profiling on the target hardware.
