# Order: the Town Hall's room

Read `live-README.md` first. Branch `hunt/live-town-hall`.

**Now**: the brick Town Hall stands in the realistic street (`maple/s4-civic.ts`, door at 90, 49), but behind its door the game's own simple drawing appears: the only
one of 26 rooms without the look. It is a place everybody comes to: here lies the learner's own passport with the stamps they collect.

**Wanted**: the room in the look, as good as its neighbours (look at `library`, `bank`, `post-office` first). A New England town hall of about 1890: tall
windows with small panes, green painted wainscot, oak boards worn in the middle, the town's round seal with a gilt maple leaf on harbour green, a schoolhouse
clock, two flags, framed town maps and photographs, a notice board with the town meeting's agenda, a long bench, a table with registers, a brass lamp.

**What must stay true** (the game's own room: `src/game/world/interiors.ts`, `passportRoom`; its plan is already `town-hall` in `rooms/plans.json`)
- 9 x 7 m, door in the front wall at x 0. The desk is the box x -1.2…1.2, z -1.87…-0.73, about 0.95 m high.
- On it, open towards whoever comes in: the **passport** (a large open booklet at x 0, z -1.3), a small card "Open passport" behind it, a hand stamp and an
  ink pad to the right. The learner stands at (0, 0.1) when the game offers to open it, so all of this must be seen from there and from the door.
- Nobody stands behind the desk to talk to. A clerk may sit at a second desk to the side as a guest (an existing townsperson), never where one walks.

**Your files**: new `src/game/real/rooms/townhall.ts` (the spec, like `rooms/bank.ts`) and `src/game/real/maple/r-town-hall.ts`; one line in `src/game/real/rooms/index.ts`.
The other town's room of the same name is a good model for how such a room is put together, not for how it looks:
`git fetch origin realistic-sample && git show FETCH_HEAD:src/game/real/rooms/townhall.ts`.

**How to look**: `room.mjs OUT town-hall '{"name":"door","cam":[0,1.7,3],"look":[0,1.1,-1.5]}' --raw`, then from both corners and from (0, 1.6, 0.1).
In the game: `[["in","town-hall",40]]`.

**Done when**: one comes in from the street and stays in the look; the passport can be opened from the desk and closed again; nothing hangs in the air and nothing is
seen from behind (`tools/real/check_room.ts town-hall`); `fit_room.ts town-hall --list` names no empty wall; at most 330,000 triangles on phones. The room's light is
baked after you: first line of the report `needs new light: town-hall`.
