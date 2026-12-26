# Order: walk everywhere, and be taken everywhere

Read `live-README.md` first. Branch `hunt/live-walk`.

**Now**: in the look one walks by the look's own walking map (`src/game/real/town/ways.json`, made by `tools/real/maple/paths.ts`), in Slate Cove, on the island and in the sea by the game's own walls (`src/game/real/feet.ts`), and in rooms by the look's plan (`plans.json`, since this week). "Nuvesk mane" (Take me there) leads the learner to any task by the game's or the look's ways.

**Wanted**
1. **The seams**: walk back and forth over every line where one kind of ground hands over to the other: x -109.5 at Harbor Road, at the promenade and at the cove's gap (z -61.5…-56.5); the waterline along the beach; the jetty; every door. Nobody may be lifted, dropped, turned back or caught there. `tools/real/steps.mjs` walks 1/60 s a picture however slow the machine is.
2. **Take me there**: from ten places all over town to every place of the task list (32, with the surf school, the lighthouse, the caves, the Town Hall): does one arrive, how long is the way against the straight line, does one get stuck, does one walk through anything? A small program that does it without pictures, and pictures only where it fails. The lighthouse is an island: what does the
   game say then?
3. **In rooms**: from the door to everybody one can talk to and out again, all 25 rooms (`tools/real/reach.ts`), and `tools/real/fit_room.ts` for all: name the ten worst places where a wall and a thing disagree and repair them in `plans.json` or with `R.solids`.
4. **At random**: `node tools/real/robot.mjs OUT 20 NUMBER --phone --only=stroll,place,room` with three numbers on a built version. Everything it writes down is looked at.

**Your files**: `src/game/real/feet.ts`, `play.ts`, `src/game/real/town/ways.ts`, `src/game/real/rooms/plans.json` (single boxes; whole rooms belong to the rooms' orders), a tool of your own in `tools/real/`.

**Done when**: 300 ways of point 2 arrive (the island excepted), no seam moves the learner by more than 5 cm in a picture, the robot's three runs end without "stuck". First line of the report: `no new light`.
