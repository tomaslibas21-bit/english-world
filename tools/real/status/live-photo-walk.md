no new light

# Photo walk in Maple Harbor

I used `mh/live` at `818e6b94` and the requested 50-minute window. I took “one call each” to allow the two scene additions in `real/stage.ts` and the seat pose call in `real/cinematic.ts`. All runtime changes stay in the cinematic look.

## What stands

- The camera, bearing and guide use the bandstand at (30, 3.6, −30) and its measured outline. The portrait camera can open to 108° for the roof and steps.
- The heron fountain stands at (25.8, −20.4), southwest of the bandstand and visible from Main Street. Overhead views showed that the western market canopy would screen a site farther north. Twenty granite coping stones form a 3.14 m basin with a wet inner edge and 44 coins. Water runs from the two fluted iron bowls and ripples at the drops. The footprint goes into the unpacked wall distances before the guide builds its routes. The baked town and light maps stay unchanged.
- Added three hydrants, three striped parasols, 58 pumpkins and 18 pots of asters as instances. Six more pumpkin marks use the existing harvest display. All five Oak Avenue groups have flowers. I used the nearest level pavement where a road, wall or planter occupied an old spot. In particular, three hydrant marks landed in the crossings. The new hydrants are at (−65.2, −0.7), (−6.4, −1.1) and (65.4, 44.9).
- I followed measured geometry where the brief and this branch differed. The mailbox has 500 steel vertices within 46 cm of (22, −0.75) and none at the old override. The truck is at (33.5, −17.118), the bus shelter at (−10, 44.75) and the existing western umbrella at (−80, −69.2). Maple marks now follow the nearest actual maple on the planting plan.
- I reproduced the Visitor Center bench problem in Chromium. The game offered “Atsistoti” while the cinematic legs went through the planks. The seated pose puts the feet 40 cm ahead of the east seat so the hips rest on it. It keeps the game root and return point intact.

## Checks

- `npx tsc --noEmit -p .` passed without diagnostics. `npx vitest run tests/real- --maxWorkers=2` passed all 46 tests across 13 files. `VITE_WORLD_STYLES=1 npx vite build` passed.
- `tests/real-photo.test.ts` checks all 12 subjects against the game’s photo list, fixed vertices, instance bounds, tree species and two lobster hulls. The lobster boat berths belong to `live-harbor`. The test checks their shapes only.
- The movement test circles at 2.2 m and walks into the rim from 32 directions. `tools/real/maple/paths.ts --check` reported “the map fits the shapes” for 1,094,344 triangles. The fountain alone measures 10,700 triangles on phone and 18,344 on PC. The two new source files total 17,012 bytes before compression.

Both screen shapes are loading in Chromium for the in-game album and bench checks.
