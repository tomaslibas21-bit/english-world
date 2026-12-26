# Order: the caves behind Slate Cove, from the door to the Old Oak

Read `live-README.md` first. Branch `hunt/live-caves`.

**Now**: behind the two mouths of Slate Cove (doors at (-121, -65) and (-135, -63)) lies the live game's cave: five halls with fifteen carved stones that speak a phrase, two keepers half a metre tall, Bram and Fern, who let one pass once one has talked with them, and at the end an oak that wakes and turns gold (`src/game/cave/`, `src/game/world/slateCave.ts`). The look draws it since
this week with what the other town's cave was made of (`src/game/real/grotto/`: rock, water, light through the roof, all of it fits this ground plan), in slate, with the live game's runes and an oak. It has been looked at in six pictures; nobody has gone through it.

**Wanted**
1. **Go through it** in the look from the door to the oak and out by the other door, on a computer's and a phone's shape: read three stones in each hall (they are answered by listening: `quest.ts`), talk with Bram (`x06-bram`) and Fern (`x07-fern`), see each gate open, wake the oak (`x08-old-oak`). Does the picture show what the game says: which stone waits (pale blue), speaks (brighter), is lit
   (gold); the small light that points to the stone one looks for; the sparks; the camera when the game shows an opened way (`stoneShot`)?
2. **Repair** what is wrong, the worst first. Known: it is very dark right behind the mouth, a learner over 60 may see nothing there; Bram and Fern are the other town's two clay figures (`grotto/alux.ts`): other clothes and faces are not yours, but their size (0.52 and 0.50 m), their places and that they look at the learner are.
3. **The stone**: `grotto/rock.ts` tints the other cave's limestone blue-grey. Slate lies in thin beds, splits in plates, has veins of white quartz and rusty edges where water runs: bring that into the shader (the beds nearly level, `vW.y`), at most 40 more instructions, and look at all five halls again.
4. **What belongs to the other town**: go through `grotto/dress.ts`, `relics.ts`, `beams.ts`, `water.ts` and the pictures for anything Maya or tropical that is left (ceiba, orchids, a palm hut: Bram's hut has a roof of `hut` in `slateCave.ts`: slate and moss) and make it New England: ferns, moss, oak roots, bracket fungus, a hut of driftwood with a slate roof.

**Your files**: everything in `src/game/real/grotto/`. In `src/game/cave/` nothing.

**How to look**: `node tools/real/grotto/shots.mjs OUT '[{"name":"hall","pos":[-5,1.9,-13],"at":[4,3.4,-34],"fov":64}]' "cells=0&open=1&who=none"` (the page alone, `REAL_PORT`); in the game `["js","window.__ew.game.enterZone('gruta',undefined,false,'in')",40]`, then `["at",[0.3,-2.6,2.2],8]` beside Bram, `["at",[-5.6,-24.2,-1.5],8]` at the first stone.

**Done when**: a way through all five halls is on pictures without a fault on both shapes, the first ten metres are bright enough to see the floor and one's own hands, and nothing of the other town is left in sight. First line of the report: `no new light`.
