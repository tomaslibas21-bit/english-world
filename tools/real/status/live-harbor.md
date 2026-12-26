no new light

# Maple Harbor • live-harbor

Base `mh/live` at `818e6b94`. I used the requested 50 minutes and `/workspace/look`.

## Trap buoys

The live loop in `world/maple.ts` makes **44 draws, 35 kept**. I kept its exclusions for the lighthouse island, pier, beach boat and surf lane and used the original loop index for each owner's paint. The cinematic generator `rng(511)` gives the same sequence as `world/util.ts`'s `rand(511)`. Each float has a dark wet foot, a stripe, a rounded shoulder and a wood stick. The five liveries are instanced.

I compared the instance matrices against a separate run of the live generator at 0, 2.38 and 125 seconds. Both tiers gave 35 matching positions and liveries at the sampled sea heights, **4,620 triangles** total.

## Inspection in progress

The live lobster boats have `rideBoat` set. Rides treats each as a movable 3.9 by 1.3 m half-extent box, not the fallback row of circles. The look currently adds generic launches for them as well as an unrelated decorative fleet. The live pier motorboat starts at (-17.15, -75), east of the pier.

The promenade view shows Harbor Kayaks at the buoy rack site. The dining terraces also occupy part of both trap sites. I will keep the baked structures and work around them.
