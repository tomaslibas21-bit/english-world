# Order: boats, buoys and gear of the working harbour

Read `live-README.md` first. Branch `hunt/live-harbor`.

**Now**: the look has a harbour of its own (`src/game/real/maple/s2-*.ts`, `s4-boatyard.ts`, `town/beach.ts`): two lobster boats and a dinghy at anchor, a gangway, sheds, a boatyard. In the live game the boats lie at (-43.6, -80.5) turned pi and (76, -92) turned 2.0,
and whoever drives the motorboat or paddles is stopped by them (`src/game/rides/Rides.ts`, "the boats lying at anchor"). Where the look's boats lie elsewhere one bumps into nothing, and drives through what one sees. 44 lobster buoys float in the bay between z -79 and -113
(`src/game/world/maple.ts`, `addHarborGear`), traps are stacked at (-38.2, -68.9) and (-23.4, -68.6), a rack with buoys stands at (-42.6, -66.2), an upturned dinghy at (-47.4, -69.2), painted chairs stand in pairs at x 18, 52, -70, 88 (z about -67.5), driftwood lies at x 4, 62, -90.

**Wanted**
1. The two lobster boats lie exactly where the live game has them, turned the same way, and rise and fall with the look's own swell (`sea/`), their mooring lines too. One can photograph them from the beach.
2. The buoys: each lobsterman's in two colours, wooden spindle buoys with a stick, leaning and turning a little in the swell, dark and wet below. As instances, at most 6,000 triangles for all. Places from the live game's own list (same seed: `rand(511)`), so that both games agree.
3. On the sand: compare what stands there in the look with the live game's places (`town_at.mjs` from the promenade, x -50…-20 and along the whole beach). What is missing and helps the picture of a working harbour is added as loose things; nothing stands in the ways to the pier, the boat ramp
   (24, -64), (76, -64), (-86, -64) or the surf school.

**Your files**: `src/game/real/maple/s2-fleet.ts`, new `src/game/real/maple/s9-moorings.ts` and `s9-gear.ts`, one call for them where the sea's things are put into the stage. Not: `town/beach.ts`, `maple/s2-island.ts`, `s2-surf.ts` (others).

**How to look**: `town_at.mjs OUT '{"west":[[-36,2,-63],[-44,1,-80],50],"east":[[80,2.2,-72],[76,1,-92],45],"air":[[-10,14,-62],[-30,0,-95],60]}'`; in the game take the boat at the pier (`["at",[-26.6,-72,3.14],6]`, press E) and drive round both.

**Done when**: driving the boat into a lobster boat stops it where one sees the hull (within 0.3 m), no buoy floats on the sand or in the pier, nothing on the beach hangs in the air. First line of the report: `no new light`.
