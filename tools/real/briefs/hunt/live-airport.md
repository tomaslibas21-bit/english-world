# Order: the airport's coffee stand and the way through

Read `live-README.md` first. Branch `hunt/live-airport`.

**Now**: the airport is the first room a new learner sees after the flight. The look's hall was built from an older plan of the game. The live game has a **coffee stand** there, "Harbor Coffee", whose
barista answers with one line (`says: "airport_coffee"` in `src/game/world/roomPeople.ts`, she stands at 17.8, 8.85). The look has no stand, so at the moment nobody can greet her there.

**Wanted**
1. The stand at x 17.8, z 9.9, its counter towards the front (the hall's concourse): 3.2 x 0.85 m, 1.03 m high, harbour-blue boards with a wooden top, an espresso machine, cups, a glass case with muffins and bagels
   (`maple/in-food.ts` has them), a menu board, a hanging sign "Harbor Coffee". Two small round tables with two chairs each at (12.6, 9.5) and (9.2, 10.0).
2. The barista as a guest who stands behind it at (17.8, 8.85) and faces the counter's front (`rot` 0), an existing townsperson. As soon as the look draws somebody within 0.6 m of that place, the game offers to greet
   her again by itself (`guests` in `Game.ts`, `spawnRoomPeople`).
3. The rest of what the live game added in the hall, where it helps the eye and leaves the ways free: queue barriers before passport control (x -17.3, -15.1, -12.9, -10.7, z -6.1…-3.3) and check-in, luggage carts
   by the west wall, planters beside the door, the town's leaf in the floor at (0, 9.3). `plan_room.ts airport` lists the places, `src/game/world/interiors.ts` (`airport:`) shows them.
4. The ways to Diaz, Priya, Kevin, Grant and Nina stay open (`node --import tsx --import ./tools/edition-hook.mjs tools/real/reach.ts airport`).

**Your files**: `src/game/real/maple/r-airport.ts`, `src/game/real/rooms/airport.ts`, the line `airport` in `src/game/real/rooms/plans.json`.

**How to look**: `room.mjs OUT airport '{"name":"stand","cam":[14,1.7,12.2],"look":[17.8,1.2,9.6]}' '{"name":"door","cam":[0,1.9,12],"look":[2,1.4,0]}' --guests --raw`; in the game `["in","airport",60]`, then `["at",[17.8,11,3.14],6]`.

**Done when**: the stand is seen from the arrivals' way to the door, one can walk round it and up to it and gets the barista's line, `fit_room.ts airport` says less than 3 m2 of either kind, `reach.ts airport` says ok,
and the hall has no more triangles than before by more than 25,000 on phones. First line of the report: `needs new light: airport`.
