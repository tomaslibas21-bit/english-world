# Order: what the photo walk looks for stands in the look

Read `live-README.md` first. Branch `hunt/live-photo-walk`.

**Now**: on the photo walk (`src/game/photowalk/`, Hana at the Visitor Center) the learner is asked to find things in town and photograph them. The game measures the picture against places of its **own** drawing (`photo("…", x, y, z)` in `src/game/world/town.ts` and `maple.ts`; sizes in `photowalk/subjects.ts`). The look's town was built from an older plan. Measured in the look's shapes:

| asked for | the live game has it at | in the look |
|---|---|---|
| lighthouse, lobster truck, bus stop, 5 trash cans, maples | | there, at the same places |
| **fountain** | (30, -30), the middle of the square | nowhere: the bandstand stands in the middle |
| **gazebo** | (44, -22) | the bandstand, at (30, -30): `src/game/real/finder.ts` knows its outline (`GAZEBO_PARTS`), but not its place |
| **mailbox** | (23, -1.5) | at (33.9, -0.25); already known (`PLACES` in `finder.ts`) |
| **hydrants** | (44, -14.5), (-78, 43) are there | (-68, -1.5), (-2, -1.5), (66, 43) are missing |
| **beach umbrellas** | (-80, -67) is there | (-60, -68), (70, -68) are missing; at (40, -67) only something low |
| **pumpkins** (64) | on doorsteps, stalls and hay bales, `maple.ts` | the stalls at (20, -43.9) and (32, -44) have some, the doorsteps on Oak Avenue (z about 45, x -56, -28, 20, 87, 105) none |
| **lobster boats** | (-43.6, -80.5), (76, -92) | another order (`live-harbor`) brings them there |

**Wanted**
1. **The gazebo**: `PLACES` gets its place (the outline is measured from 3.6 m above the ground), and the hint of the camera points there.
2. **The fountain**: build one, as a loose thing (rule 2): a cast-iron fountain of the 1880s, two bowls with a heron or a boy with a boot on top, in a round granite basin some 3 m across, water that runs over the rims and ripples below, coins on the bottom, a wet edge. It needs a free place on the square where one walks round it and sees it from Main Street; look first
   (`town_at.mjs OUT '{"a":[[52,15,-12],[31,0,-31],58]}'`), good candidates lie west of the bandstand. The finder gets that place; one can't walk through it (`R.solids` has its counterpart in the streets: `src/game/real/play.ts` `Ground`; ask the walking map with `tools/real/maple/paths.ts --check` whether it must be made again).
3. **The small ones**: hydrants, umbrellas and pumpkins at the live game's places, as instances, wherever the place is free; pumpkins on doorsteps with a pot of asters beside them.
4. **The seat**: "Prisėsti ant suolelio" is offered at (-48, -17.5) (`VISITOR_BENCH`), a wooden bench stands there: does the learner sit on it, not in it, and get up again?
5. A small check that finds every subject in the look's shapes and ends with an error if one is missing, so that this stays true: `tests/real-photo.test.ts`.

**Your files**: `src/game/real/finder.ts`, new `src/game/real/maple/s9-square.ts` and `s9-small.ts` with one call each, the test.

**How to look**: `["js","window.__ew.game.modes.start('photowalk')",12]` in the game, aim, take pictures; `town_at.mjs` for the things from near and far.

**Done when**: fountain, gazebo and one hydrant were photographed in the game and accepted, on both shapes of screen, and the test passes. First line of the report: `no new light`.
