# Walking: nobody gets stuck, falls through, or runs against nothing

Both games (`VITE_EDITION=es`, then `en`). Files: `src/game/real/play.ts` (Walk), `walkable.ts`, `climb.ts`, `pace.ts`, `town/ways.json`
(Maple Harbor: `src/editions/en/game/real/town/ways.json`), `src/game/ledges.ts`, `movement.ts`. Notes: `status/walk.md`, `being-there.md`.

1. **Traps.** Everything a player can get to by walking and by jumping (a jump goes half a metre up, a little more from a run; onto what is no higher than `UP`)
   must have a way back. Write a flood over the walking map with jumps as extra steps, from the start of the game: which pockets can be entered and not left
   (behind a counter, between a wall and a parked car, a roof, a fountain's basin, the harbour's edge, rocks, a boat)? Both games, streets and all 26 rooms.
2. **Through and against.** `npx tsx tools/real/walk_town.ts 3000 SEED` with several seeds, both games: every line it prints is a finding. Then the same thought for the
   rooms, for running at an angle along walls, for 20 pictures a second instead of 60 (steps of 0.35 m: does one slip through thin walls, rails, glass?), for a pause of two seconds in the middle of a run or a jump.
3. **Up and down.** Stairs, ramps, kerbs, the pier, the beach, the slope: is the height under the feet the height of what one sees (at most 3 cm off)? Edges where one falls
   and where the fall looks like a jump of the picture. Water: how deep can one walk in, and what happens then?
4. **Moving things.** A car, a cyclist, a passer-by, a dog, a door that opens while one stands there: can they push the learner into a wall or hold them for good? Standing still in the road for five minutes?
5. **Being put down.** After every room, ride, mini-game, conversation, after a reload and on "take me there" from the map: does the learner always stand free, on the ground, looking somewhere sensible, with the lens in the open?
