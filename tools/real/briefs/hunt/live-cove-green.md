# Order: what grows and lives at Slate Cove

Read `live-README.md` first. Branch `hunt/live-cove-green`.

**Now**: Slate Cove, west of the hotel, stands: headland, two cave mouths, a ring of seven stones in a dry wall, a stair up to an arch (`src/game/real/west/cove.ts`). Its ground is one plain green, a few tufts of beach grass, no flower, no bush, no bird, no spray. It is an old place by the sea that people walk to for its quiet.

**Wanted**
1. **Turf** that is short, uneven and salt-bitten: worn to earth round the stones and at the foot of the stair, longer in the wall's shelter, clover and moss, small slates lying in it; its edge to the trodden paths soft and grown over.
2. **Plants of the Maine coast in early fall**, each where it would stand: bayberry and beach rose with red hips along the edge by the road, blueberry turned crimson between the rocks of the headland, goldenrod and asters, ferns in the cracks beside the cave mouths, orange and grey-green lichen on the north side of the
   standing stones, ivy or Virginia creeper going red up the gable of the arch. `maple/s3-creeper.ts`, `s2-dunes.ts`, `s5-borders.ts`, `green/` have most of them.
3. **Life**: two or three gulls on the headland that fly off when one comes near, a wren or sparrow on the wall, bees at the asters; when a larger wave breaks, spray rises behind the headland (x -150…-165, z about -73).
4. **The path**: a wooden rail and three steps where it is steep, a small sign at the ring ("Please do not climb the stones"), a bench with a view of the sea at about (-117.5, -45.5), facing north-west.

**Your files**: new `src/game/real/west/cove-green.ts` (and `cove-life.ts`), called from `makeCove` in `west/cove.ts` with one line each. Everything loose, in the cove's own `Kit` light (`open: true`); the shade is worked out by `shaded()` there. Keep the ways free: `COVE_TRAILS` in `src/game/world/slateCovePlan.ts`, 1.3 m to each side,
the doors at (-135, -63) and (-121, -65) with 2.4 m before them, the ring's inside.

**How to look**: `node tools/real/town_at.mjs OUT '{"over":[[-101,9,-50],[-130,1,-58],62],"gate":[[-111.5,1.8,-58.2],[-133,1.4,-61.5],58],"ring":[[-115,1.8,-47.6],[-127,1.5,-51],58],"stair":[[-126.6,1.8,-43.4],[-126,2.6,-56],60],"top":[[-126,5.3,-55.9],[-122,1,-46],60]}' "--q=exits=1&cove=1"`.

**Done when**: a stranger would take the five pictures for a real place, the cove has at most 60,000 triangles more on computers and 20,000 more on phones, and is still made in steps under 40 ms each (`makeCove` is a generator: `yield` between the parts). First line of the report: `no new light`.
