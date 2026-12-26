no new light

# Slate Cove · live-cove-green

Built on the requested mh/live checkout at 818e6b94. Only the cove's loose kit and materials are involved. The game’s own floors, colliders and interactions stay as they were.

- The trail blends into short turf, shingle and moss. Pale scuffs lead round the standing stones and to the stairs and bench. Clover, split slate and seed heads break up the grass, longer in the shelter of the dry wall.
- Bayberry and beach rose with hips grow along the road. Crimson blueberry sits in the headland slate, ferns beside both caves and drifts of asters and goldenrod outside the ring. Orange and grey-green lichen follows the north faces. Virginia creeper climbs the gable.
- Three gulls lift off when the walker approaches within about five metres, circle offshore and return after the walker leaves. A wren watches from the wall. Four bees visit the asters. Spray follows the crest phase and strength from `town/swell.ts`.
- I read “where it is steep” as the existing climb. All other paths have a level walking surface. The wooden treads cap the first three steps and the handrail follows the rise on the east side. The notice stands outside the north gatepost and the cedar bench at (−117.5, −45.5) looks northwest. These are scenery only.

## Checks

| Near detail | Before | With planting and wildlife | Added | Budget |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 125,944 | 173,100 | 47,156 | 60,000 |
| Phone | 83,188 | 100,334 | 17,146 | 20,000 |

I summed the draw ranges of all meshes from `makeCove`, excluding alternate levels of detail. Checked the added vertices against the trail segments and cave centres. The nearest new details were over 1.30 m and 2.47 m away respectively. No new freestanding obstacles inside the ring. All buffer attributes were finite and matched their vertex counts.

Reviewed the five named views at desktop and phone proportions, including the gate lettering and tread heights. The first pass showed dark outlines in distant grass. The new leaf sheet keeps partial coverage separate from colour and clumps now have smaller surrounding shoots. The flight check stepped the clock at 60 Hz with the learner far away, near, then far again. The gull stayed away during the approach and returned to the starting position.

The real suite passed all 44 tests in 12 files with the renderers idle. With two simultaneous software renders the first run timed out on the 60-second town-collision test.

The 40 ms limit remains a concern on this CPU. I profiled each generator step with the game's `bits` scheduler in Chromium. With both additions bypassed, I also saw steps over 40 ms in the original rock construction and the final `View` index. I kept the two call sites small and left that code alone. Planting writes to shared buffers in small batches. The bench, procedural sheets, spray, birds and ledge searches yield separately. Final checks on the latest cuts, desktop and phone frames and production output are in progress.
