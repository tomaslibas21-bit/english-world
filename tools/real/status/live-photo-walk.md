no new light

# Photo walk in Maple Harbor

I used `mh/live` at `818e6b94` and the requested 50-minute window. I took “one call each” to allow the two scene additions in `real/stage.ts` and the seat pose call in `real/cinematic.ts`. All runtime changes stay in the cinematic look.

## What stands

- The camera, bearing and guide use the bandstand at (30, 3.6, −30) and its measured outline. The portrait camera can open to 108° for the roof and steps.
- The heron fountain stands at (25.8, −20.4), southwest of the bandstand and visible from Main Street. Overhead views showed that the western market canopy would screen a site farther north. Twenty granite coping stones form a 3.14 m basin with a wet inner edge and 44 coins. Water runs from the two fluted iron bowls and ripples at the drops. The footprint goes into the unpacked wall distances before the guide builds its routes. The baked town and light maps stay unchanged.
- Added a hydrant, three striped parasols, 58 pumpkins and 18 pots of asters as instances. Six more pumpkin marks use the existing harvest display. All five Oak Avenue groups have flowers. I used the nearest level pavement where a road, wall or planter occupied an old spot. In particular, three hydrant marks landed in the crossings. The phone picture showed that a new hydrant crowded a curb ramp beside an existing one. I checked `town/props.ts` again. The finder now uses the existing pair at (−7.2, −2.3) and (62.6, 43.2) and the new instance at (−62.6, −2.3), across Wharf Street from an older hydrant.
- I followed measured geometry where the brief and this branch differed. The mailbox has 500 steel vertices within 46 cm of (22, −0.75) and none at the old override. The truck is at (33.5, −17.118), the bus shelter at (−10, 44.75) and the existing western umbrella at (−80, −69.2). Maple marks now follow the nearest actual maple on the planting plan.
- I reproduced the Visitor Center bench problem in Chromium. The game offered “Atsistoti” while the cinematic legs went through the planks. The seated pose puts the feet 40 cm ahead of the east seat so the hips rest on it. It keeps the game root and return point intact.

## Checks

- `npx tsc --noEmit -p .` passed without diagnostics. `npx vitest run tests/real- --maxWorkers=2` passed all 46 tests across 13 files. `VITE_WORLD_STYLES=1 npx vite build` passed. These results preceded the last curb adjustment. The repeat build passed and TypeScript printed no diagnostics. The repeat suite flagged two tests in `real-town-in-parts.test.ts` at 129 and 61 seconds, both over their 60-second limit. I stopped at handoff without a further run.
- `tests/real-photo.test.ts` checks all 12 subjects against the game’s photo list, fixed vertices, instance bounds, tree species and two lobster hulls. The lobster boat berths belong to `live-harbor`. The test checks their shapes only.
- The movement test circles at 2.2 m and walks into the rim from 32 directions. `tools/real/maple/paths.ts --check` reported “the map fits the shapes” for 1,094,344 triangles. The fountain alone measures 10,700 triangles on phone and 18,344 on PC. The two new source files total 17,116 bytes before compression.

## In-game photographs

I used returning players in Chromium at 428 × 926 with touch and at 1280 × 720 with desktop controls and the supplied `--light` option. Both use phone-tier rendering on this CPU-only machine. I extended the startup wait in a local copy of `play_at.mjs`, moved the learner to each viewpoint and skipped GPU draws between photographs while the camera settled. The real renderer ran for each shutter. The game decided whether the subject was in frame, asked its quiz and wrote the album and progress.

| Subject | Learner (x, z) | Heading (rad) |
| --- | --- | --- |
| Fountain | (25.8, −10.7) | π |
| Gazebo | (19, −17) | 2.44 |
| Hydrant before curb correction | (−6.4, −5.7) | 0 |
| Hydrant by the newsstand, phone | (44, −9.6) | π |

The phone and desktop games both gave “ready” and saved the fountain and gazebo. Both also accepted the hydrant and stored all three finds. Both sessions loaded before the curb correction. After clearing just the hydrant find in the local phone test profile, I repeated the shutter and quiz on the unchanged hydrant at (44, −14.2). It saved successfully. The revised curb locations have no fresh screenshots. I inspected the full frames and 160 × 120 album crops. The heron, both bowls and streams are clear from Main Street. The bench overlaps part of the near-left basin edge. The gazebo roof, platform and stairs fit. A lamp crosses the left of the roof. The shared game's larger fountain box can still give a partial-frame tip on portrait even with the whole heron in view.

At (−47.55, −16.3) the bench interaction went from “Prisėsti ant suolelio” to “Atsistoti” and back. The game returned to idle at the exact approach point. With the finder paused the phone side view showed the hips on the planks and both shoes on the ground.
