# Walking: everything in town that looks walkable is walkable

Done
- The map of where one can walk is made from the town's real shapes (`walkable.ts`, `tools/real/walkmap.ts`): floors in 5 cm
  columns, steps up to 30 cm, room for a body all round, what can be jumped on. 53 KB packed (`town/ways.json`), 0.1 to 0.2 s
  to unpack, half a minute to make, no browser needed. `--check` says whether it still fits the shapes.
- The bandstand, the church's, the museum's and the bank's steps, the arcades of the hotel, the town hall and the market, the
  tourist office's porch, El Muelle's boards, terrace and hall, the ten ways down to the beach: all open. One slides along walls
  and rails; steps are climbed smoothly; edges can be stepped off.
- The camera keeps out of walls, roofs, awnings and platforms (`view.ts`, exact, from the shapes) and steps aside from columns
  and trunks. Only thin things (posts, ropes, twigs) are cut open where they stand between it and the learner, no longer walls.
- `walk_town.ts` (a walker with the page's own code): 44 ways over stairs and platforms, both directions; all of the 300 and
  more random places reached; never nearer than 0.28 m to anything solid; nobody gets through anything.

For the others
- `Ground` (play.ts) has new, optional parts: `floor`, `room`, `move`, `near`, `aside`. `height(x, z, y?)` is the floor under feet at `y`.
- Trees are no pieces of the town any more: `green/trunks.ts` has their trunks for the map and the camera (tell it when a kind gets
  another trunk). Bushes are not on the map: one walks through them.
- After moving anything in the town: `npx tsx tools/real/walkmap.ts`, and share `town/ways.json` with it.

Open
- The jump (Space, a button on phones), shapes and light of the stairs, the insides of the arcades, the game itself.

Pictures: `/home/claude/wt/shots/walk/`: `stairs-up.jpg` (up the bandstand's stairs, 0.3 s apart), `map.jpg` (the map from above).
