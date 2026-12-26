no new light

# Photo walk · Maple Harbor

Working from `mh/live` at `818e6b94` in the requested 50-minute window. I take “one call each” to allow minimal wiring into the cinematic scene. The live game and its other styles stay untouched. The two lobster boats belong to live-harbor.

- The cinematic photo spots now aim at the bandstand at (30, 3.6, −30), using the centre height of the existing outline. The bearing, guide and picture use the same spot. The portrait lens now uses the bandstand's existing 108° limit.
- Surveyed the runtime walking grid alongside the game's photo spots. Geometry, bench check, both shutter runs and regression checks still in progress.
- Made the small models in `maple/s9-small.ts`. Measured the walking grid and the town vertices, then built both tiers in Node and checked the instance bounding spheres. The NS roads in `town/plan.ts` occupy the original Main Street hydrant marks. I took “wherever the place is free” to mean the nearest level pavement on those corners. Door displays also move clear of walls and planters. Oak Avenue keeps all five clusters. Scene wiring follows with the square.
- The truck actually stands at (33.5, −17.118), per `s1-truck.ts` and the steel and chrome in the mesh. The live spot at (11.4, −31) faces the gap between market stands. The beach's western canopy is at (−80, −69.2).
- Placed the fountain at (25.8, −20.4). The initial overhead views show the western market canopy screening sites farther north. The granite rim here is between Main Street and the steps, with iron bowls, a heron, spills, ripples and coins. The two scene calls are in `stage.ts`. I adjusted the unpacked wall distances there, before the guidance grid is constructed, so the loose fountain needs no baked geometry. The extents were 3.14 m across, top y = 3.342. The fountain kit measured 10,700 triangles on phone, 18,344 on PC. Tested 32 radial walks into it and free space at 2.2 m using townGround.
- Reproduced the seat issue in Chromium. Interacting at (−47.55, −16.3) changed the live animation to sit and offered “Atsistoti”, while the cinematic legs went through the seat. The one additional cinematic pose call in `cinematic.ts` recognizes the exact east-seat placement from Game.interact. The pose moves the hips back 40 cm, so it puts the feet that far in front. It leaves the game root and return point unchanged.
- Corrected the small model type import. Photo acceptance/visual checks and regression tests in progress.
