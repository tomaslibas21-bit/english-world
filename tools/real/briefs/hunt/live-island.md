# Order: the lighthouse island

Read `live-README.md` first. Branch `hunt/live-island`.

**Now**: the lighthouse stands on an island as in the live game (`src/game/world/island.ts`, `lighthouseIsland.ts`, `rides.ts`): rocks (`town/rocks.ts`, `town/faro.ts`), turf, gravel ways, a jetty, the keeper's house, a bench, traps (`maple/s2-island.ts`, `s2-keeper.ts`). One comes by boat or swims,
climbs onto the jetty (x 85…95, z -85…-81.3, 0.78 m high) and walks to the keeper at (110, -85.05). It was built in one morning and has been looked at from outside, not walked.
The look's ledges stand out of the water up to 3.6 m beyond the game's own edge. Swimmers and boats already stop before them: while the look draws, `cinematic.ts` sets `SHORE_ROCKS.reach` (`src/game/world/island.ts`) to 3 m; the jetty's outer end stays free (`tests/real-shore.test.ts`).

**Wanted**
1. **Walk it in the game**: land with the boat at (82.6, -83.1), step onto the jetty, go to the keeper, talk, go round the tower, sit on the bench at (113.9, -84.45), go back, swim away. The learner's feet are on the boards, the gravel, the turf (0.72 m) everywhere; the keeper stands on the ground and not in a
   bush; the camera never looks from inside the rock or under the jetty; the button for the boat appears.
2. **From near**: the turf's edge against the rock, salt-worn boards with silvered grain, weed and barnacles on the jetty's piles at the tide's height, a rope fender, a painted name board "Harbor Light · 1871", laundry or a net on a line, a rain barrel, lobster buoys on the house's wall, sea lavender and beach grass
   (`maple/s2-dunes.ts` `beachGrass`), gulls that sit on the rocks (`life/gull.ts`).
3. **From afar**: from the promenade (x 80, z -61) and the pier the island must read as an island: a light line of foam round it, its colour a little faded by the air, the tower's white clear against the sky. The lantern turns and is seen by day.
4. The windows of the keeper's house show a room, not black (`town/glass.ts` shows how the town does it, one lamp and a curtain are enough).

**Your files**: `src/game/real/maple/s2-island.ts`, `s2-keeper.ts`, new `s9-island.ts` for everything that is loose. **Not** `town/rocks.ts` and `town/faro.ts`: their shapes are baked. If something in them is wrong, say so in the report.

**How to look**: `town_at.mjs OUT '{"jetty":[[83,2.2,-78.5],[95,1,-86],55],"house":[[104.5,2.3,-82.6],[111.7,1.8,-88],55],"far":[[70,1.8,-61],[104,6,-88],40]}'`; the game: `["js","window.__ew.game.player.root.position.set(92,0.78,-83.2)",4]`.

**Done when**: the walk of point 1 is on six pictures without a fault, on a computer's and a phone's shape. First line of the report: `no new light` (loose things only), or the zone `beach` if you had to change what stands fast.
