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

- Space jumps, on phones a round button at the lower right (page): a short crouch, half a metre high standing, 0.6 m and as far as
  one is fast from a run, gravity as in life, a landing that takes the shock and is heard; pressed just before landing it goes on
  into the next. Up onto benches, low walls, tables without goods and the bandstand's edge (up to 1.05 m), down from everywhere;
  in the air one goes round people and posts. The soft dark patch stays on the ground and fades. `walk_town.ts` tries 100 ledges
  (96 to 98 of them work; the others are tables between chairs and the like).
- On stairs one goes at a pace at which each foot finds its step (0.9 m/s, running 1.8).
- The camera also steps aside when a post, column or trunk hides the learner, not only when it stands before the lens.

For the others
- Whoever stands in a jump: `root.userData.floor` is the height of the ground under them (folk.ts puts the soft patch there).
- `Ground` (play.ts) has new, optional parts: `floor`, `room`, `move`, `near`, `aside`. `height(x, z, y?)` is the floor under feet at `y`.
- Trees are no pieces of the town any more: `green/trunks.ts` has their trunks for the map and the camera (tell it when a kind gets
  another trunk). Bushes are not on the map: one walks through them.
- After moving anything in the town: `npx tsx tools/real/walkmap.ts`, and share `town/ways.json` with it.

Open
- Shapes and light of the stairs, the insides of the arcades, lamps without a cord, the game itself.

Pictures: `/home/claude/wt/shots/walk/`: `stairs-up.jpg` (up the bandstand's stairs, 0.3 s apart), `map.jpg` (the map from above),
`jumps.jpg` (standing, walking, running), `jump-up.jpg` (over the promenade's wall, up onto the bandstand), `arcade.jpg`, `bandstand.jpg`.
