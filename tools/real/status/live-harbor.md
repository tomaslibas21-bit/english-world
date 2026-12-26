no new light

# Maple Harbor • live-harbor

Base `mh/live` at `818e6b94`. I used the requested 50 minutes and `/workspace/look`.

## Trap buoys

The live loop in `world/maple.ts` makes **44 draws, 35 kept**. I kept its exclusions for the lighthouse island, pier, beach boat and surf lane and used the original loop index for each owner's paint. The cinematic generator `rng(511)` gives the same sequence as `world/util.ts`'s `rand(511)`. Each float has a dark wet foot, a stripe, a rounded shoulder and a wood stick. The five liveries are instanced.

I compared the instance matrices against a separate run of the live generator at 0, 2.38 and 125 seconds. Both tiers gave 35 matching positions and liveries at the sampled sea heights, **4,620 triangles** total.

## Inspection in progress

The live lobster boats have `rideBoat` set. Rides treats each as a movable 3.9 by 1.3 m half-extent box, not the fallback row of circles. The look currently adds generic launches for them as well as an unrelated decorative fleet. The live pier motorboat starts at (-17.15, -75), east of the pier.

The promenade view shows Harbor Kayaks at the buoy rack site. The dining terraces also occupy part of both trap sites. I will keep the baked structures and work around them.

## Boats

The sample now places just the two working boats, ivory with red trim at (-43.6, -80.5, π) and green with ivory trim at (76, -92, 2). In the game the lobster hull replaces the generic launch on the ride's own moving frame. The mooring ball floats independently and the pennant follows the bow until the boat leaves. The buoys use the finer water when it is on.

Measured the rendered mesh coordinates on both tiers. Forward extent 3.919 m, aft 3.825 m and amidships half beam 1.309 m against the live 3.9/3.9/1.3. Verified the pennant endpoints against the cleat and the ball every 0.2 s for 60 s and checked that moving one boat away leaves just one pennant. Type check clean. Game and picture checks underway.
