no new light

# Maple Harbor • live-harbor

Base `origin/mh/live` at `818e6b94`. I followed the 50-minute order and used `/workspace/look`.

## Trap buoys

The live loop in `world/maple.ts` makes **44 draws, 35 kept**. I kept its exclusions for the lighthouse island, pier, beach boat and surf lane and used the original loop index for each owner's paint. The cinematic generator `rng(511)` gives the same sequence as `world/util.ts`'s `rand(511)`. Each float has a dark wet foot, a stripe, a rounded shoulder and a wood stick. The five liveries are instanced.

I compared the instance matrices against a separate run of the live generator at 0, 2.38 and 125 seconds. Both tiers gave 35 matching positions and liveries at the sampled sea heights, **4,620 triangles** total. Against the pier footprint the nearest centre was 8.15 m away, against the island jetty 6.92 m. The southernmost float was at z -81.75, over 9 m out from z -72.4. The shallowest seabed under a float was 1.19 m below mean water level. None lay on the island or inside either lobster hull.

## Reading the live layout

The live lobster boats have `rideBoat` set. Rides uses movable boxes with half length 3.9 m and half beam 1.3 m. The original look added generic launches for them as well as an unrelated decorative fleet. The live pier motorboat starts at (-17.15, -75), east of the pier.

The promenade view shows Harbor Kayaks at the buoy rack site. The dining terraces also occupy part of both trap sites. I kept the baked structures and worked around them.

## Boats

The sample now places just the two working boats, ivory with red trim at (-43.6, -80.5, π) and green with ivory trim at (76, -92, 2). In the game the lobster hull replaces the generic launch on the ride's own moving frame. The mooring ball floats independently and the pennant follows the bow until the boat leaves. The buoys use the finer water when it is on. The lobster boats now use the same weathered paint, wet edge and finish as the motorboat.

Measured the rendered mesh coordinates on both tiers. Forward extent 3.973 m on PC and 3.958 m on phone, aft 3.825 m and amidships half beam 1.309 m against the live 3.9/3.9/1.3. Verified the pennant endpoints against the cleat and the ball every 0.2 s for 60 s and checked that moving one boat away leaves just one pennant. The visible motorboat nose originally reached 2.81 m from centre, 61 cm beyond the stop. In the cinematic fleet I shortened the forward half to 2.206 m on PC and 2.204 m on phone, keeping the driver, tiller and outboard in place.

## Driving

The given (-26.6, -72) missed the live pier launch. At (-17.15, -71.7) the live game offered the pier boat. I boarded in the phone game and used its driveBoat for seven straight runs from 9 m away, both ends and a side of the west boat and all four sides of the east one. Final centre distances 6.099 m end on, 3.499 m abeam, speed effectively zero. I also ran the same Rides collision code on open water from all eight directions and raycast the stationary meshes at 36 cm above datum. Stop errors at the lobster hulls were 5 to 18 cm. These are scripted tests with reset approaches.

I repeated the eight approaches with the moving cinematic Fleet and the actual motorboat bow on both tiers. For each stop I sampled the bow's projection along the approach against the visible lobster hull at y = 0.36, every 125 ms for 20 s using the town swell. Across 2,560 samples the extremes were 1.5 cm overlap and 20.0 cm gap, within the 30 cm target. I checked that shared motorboat geometry gets shortened only once and that returning a lobster boat to its berth restores the line.

I also approached five degrees either side of each axis. A narrow bow left too much air on these approaches, so I filled out the forward sections. On both tiers I repeated the straight tests above and checked the nearest distance from the launch bow vertices to the lobster mesh at first contact from 6.28 m away. Across the 32 slight-angle runs the largest sampled gap was 28.3 cm. Starting the west stern test close avoids hitting the shallows behind the launch.

## The sand

Compared six views with `town_at.mjs` before building. The look already has drying nets, a rental shed with kayaks and a dory, chairs under umbrellas, and a few pots far out on the pier. I kept all the baked shapes. The new gear uses its own Kit with open ground lighting and no light map. The only stage change adds it beside the water and shore.

- Both trap stacks sit on the sand at their live x, z -68.15, in a single rank against the terrace slats. A second rank at the live z would run into the diners. There are coils of line alongside and a stack of fish crates east of the pier walk.
- The rack stands on the stone cap at (-42.6, -66.12) in front of Harbor Kayaks, clear of the vests. The blue skiff rests on two blocks at (-47.68, -69.42), clear of the counter.
- Paired painted chairs and stump tables near x -70, 18, 52 and 88, branches near -90, 4 and 62. Small shifts leave space for the baked grass, umbrellas and net. No new gear on the pier path, the three car landings or the surf school approach.

Checked the bounds of 2,267 new patches against 25,397 patches from `buildBeach`. No overlaps. Flooding occupied cells from the sand and the stone cap at 1.5 cm resolution found no detached pieces. The loose gear has soft shadows on the sand in one extra draw call. Including these the gear before culling is 15,744 triangles on phones and 15,772 on computers.

## Pictures

The supplied west camera looks into the tour booth, so I also used (-49, 2, -74) toward (-43.6, 1, -80.5) to see the boat.

I reviewed fourteen phone-tier landscape pictures from the rack west of the pier through the gear and along the beach, including both lobster boats from the sand. The pier entrance was clear. The highest count in this pass was 308,259 triangles. This pass led me to add the contact shadows beneath the chairs, pots, line, skiff, crates and logs.

I reviewed the rack and west traps at 1280 × 720 on the PC tier and the chairs, both boats, rack, skiff, spindle buoy and driftwood at 428 × 926 on the phone tier, using the sample with a single shot per viewpoint. The PC views peaked at 356,316 triangles and these portrait views at 277,719. These street views precede the final change to the bow. I then inspected both final hulls at 1280 × 720 in an isolated PC render with neutral materials and a flat water plane. I used the recorded abeam stop west of the pier and bow-on stop in the east. Each lobster ride showed just its own hull.

## Verification and limits

- `npx tsc --noEmit -p .` passed without diagnostics.
- `npx vitest run tests/real-` passed all 44 tests in 12 files, including on the final code.
- `VITE_WORLD_STYLES=1 npx vite build` succeeded before the final bow adjustment. The final code also bundled successfully in memory with the same flag, skipping the copy of unchanged public files. Vite reported the existing static and dynamic imports of `life/wheel-kit.ts` and a timing notice.
- The three harbor modules together are 24,461 source bytes, up from 8,511. No new asset, package, light map or live gameplay change.

The game returned the driving measurements before its first cinematic capture. I stopped that capture after a seven-minute stall waiting for the rendered scene. The beach pictures come from the sample renderer. Contact distances were checked with the ride code and moving meshes as described above. Wider glancing angles and a continuous manual trip between the boats remain unverified.
