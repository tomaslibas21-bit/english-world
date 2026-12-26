# Order: everything the photo walk and the way-askers look for stands in the look

Read `live-README.md` first. Branch `hunt/live-photo-walk`.

**Now**: on the photo walk (`src/game/photowalk/`) the learner is asked to find and photograph things in town: the lighthouse, the lobster truck, the fountain, the gazebo, a mailbox, a hydrant, a trash can, a red maple, a pumpkin, a boat, a beach umbrella, the bus stop. The game measures the picture against places of its **own** drawing
(`photoSpots`: `photo("…", x, y, z)` in `src/game/world/town.ts` and `maple.ts`; sizes in `photowalk/subjects.ts`). The look's town was built from an older plan, so some of these stand elsewhere or don't exist there; one correction is in already (`src/game/real/finder.ts`, `PLACES`). People who are asked the way (`x03-ask-the-way`) send one to such places, too.

**Wanted**
1. A list, made by a small program and not by eye: for every photo spot of the live game what the look draws in its bounds (pieces of the town's kits, `tools/real/walkmap.ts` `shapes()` shows how to get them all). Known suspects: the **fountain** (the look has the bandstand in the middle of the square), the **gazebo** at (44, -22), the **mailbox**
   at (23, -1.5), the pumpkins at (20, -43.9) and (32, -44.1), the umbrellas on the beach.
2. For each that is missing: build it as a loose thing in the look at the live game's place, if the place is free and a town would have it there; else give the finder the look's own place (`PLACES`), so that aiming at the thing one sees counts, and the camera's hint points to it. A cast-iron fountain with a basin of granite and running water would do the square good.
3. Seats: "Prisėsti ant suolelio" is offered at (-48, -17.5) (`VISITOR_BENCH`) and at the town's other benches: a bench must stand there and the learner sit on it, not in it.

**Your files**: `src/game/real/finder.ts`, new `src/game/real/maple/s9-square.ts` (fountain, bench, pumpkins, whatever is missing), one call for it; a check `tools/real/photo_spots.ts` that lists what is missing and ends with an error if something is.

**How to look**: start the walk in the game: `["js","window.__ew.game.modes.start('photowalk')",12]`; aim, take pictures; `town_at.mjs` for the things.

**Done when**: `photo_spots.ts` finds every subject, three different subjects were photographed in the game and accepted, one of them the fountain. First line of the report: `no new light`.
