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

- Shapes (24 Dec 11:30, the light has to be worked out again for all five parts and the ground: the coordinator does it):
  the bandstand anew (stairs whose steps lie in nothing else, so no dark gap; one floor; the little drum on its roof; rafters; the lamp
  on a cord), the same stairs at the church, the museum and the bank; the hotel's, the market's and the town hall's arcades have
  their front walls from inside; El Muelle's hall has walls, posts and beams that carry the thatch, and lamps; the promenade's wall is
  closed at its ends and its steps begin right at the pavement; the bell gable has thickness, Brotecito's roof and the filling
  station's lamps can be seen from below; washing lines have posts, lamps cords, hats and bananas strings, the bunting is tied to the
  drum on the kiosk; the old trunks (`green/ghosts.ts`) are gone; big faces that lay in one plane are apart.
- `check_hang.ts` (nothing hangs in the air any more, of 64,756 pieces) and `check_back.ts` (0.13 % of 400,000 looks end on the
  back of something, nearly all from inside the thatch) say so from the shapes.
- The light over the ground now reaches El Muelle (z -88) and leaves out houses' insides (`walkmap.ts --open`, `bake.py`).

- In the game (`/?style=cinematic`, 24 Dec): one goes by this town's walls, steps and floors there too (`feet.ts`): up the bandstand and the
  museum's steps, along the arcades, over benches and the promenade's wall; Space always jumps (E talks and goes in). All 45 doors
  and people are reached by the game's own walking, the boats, the cars, El Muelle's deck to its end and the sea as before. The game keeps its own rules in the
  hotel's pool, the deep sea, west of the town (x < -109.5), on rides, in the grotto and wherever the look does not draw; without the look nothing is different.
- The camera (review 3): it turned hard at crossings and straight back because the game's old, invisible walls and cars pushed it aside. Now it
  turns by itself (`Follow` in `play.ts`, page and game): after the way one has been going for a third of a second, starting, stopping and
  changing sides softly (0.25 s, at most 92 degrees a second; a corner at a run: 68). The mouse has the say at once; the setting "camera follows" counts as before.

For the others
- Whoever stands in a jump: `root.userData.floor` is the height of the ground under them (folk.ts puts the soft patch there).
- The game asks `Cinematic.feet(p)` each frame where the learner may go (`Feet`): `out` says that the town is drawn, `life` that a jump is as in life
  (rooms too). A new place with a floor of its own only has to be in the walk map.
- `Follow.by(rig, still)` and then `rig.yaw = follow.yaw` after `update` give a room or the grotto the same soft turning (they still take the game's).
- `Ground` (play.ts) has new, optional parts: `floor`, `room`, `move`, `near`, `aside`. `height(x, z, y?)` is the floor under feet at `y`.
- Trees are no pieces of the town any more: `green/trunks.ts` has their trunks for the map and the camera (tell it when a kind gets
  another trunk). Bushes are not on the map: one walks through them.
- After moving anything in the town: `npx tsx tools/real/walkmap.ts`, and share `town/ways.json` with it.

Open
- What is mine of `briefs/review-1.md` (supports, things in the way): next, all in one go because of the light.
- The hotel's pool: the learner walks on its water in the look.

Pictures: `/home/claude/wt/shots/walk/`: `stairs-up.jpg` (up the bandstand's stairs, 0.3 s apart), `map.jpg` (the map from above),
`jumps.jpg` (standing, walking, running), `jump-up.jpg` (over the promenade's wall, up onto the bandstand), `arcade.jpg`, `bandstand.jpg`.
