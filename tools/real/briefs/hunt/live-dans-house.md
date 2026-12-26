# Order: Dan and Nora's house as the live game has it

Read `live-README.md` first. Branch `hunt/live-dans-house`.

**Now**: the house stands in the look (`maple/r-dans-house.ts`, `r-dans-house-dinner.ts`, `rooms/casa.ts`), with a dinner table laid for four. In the live game the family eats and plays cards there: the table's middle is (1.5, -1.5),
Dan's chair stands at (0.83, -2.43) turned 0.16, Nora's at (2.17, -2.43) turned -0.16, the learner's at (1.5, -0.54) facing them, a spare one at (-0.19, -1.5). The look has its chairs at (1.5, -0.55), (0.55, -1.5), (1.5, -2.45), (2.45, -1.5):
Dan and Nora would sit beside them, in the air.

**Wanted**
1. The four chairs where the live game has them (`DINING_SEATS` in `src/game/gofish/framing.ts`), seats 0.5 m high, the table 2.6 x 1.2 m with its top at 0.79 m, dinner laid at exactly those places.
2. The dinner things (plates, lasagna, glasses, flowers) in a part of their own that can be hidden when the card game begins: the live game hides its own group `dans-house-dinner-props` then. Offer the same in the look (a name for the group, one line
   that says how to hide it); the order `live-go-fish` will use it.
3. Nora stands at the stove at (4.2, -4.3) turned 0.3 when one comes in, Dan at (-1, 2.8). Both must stand free, and the ways to them, to the table and to the sofa must be open (`reach.ts dans-house`).
4. What else the live game has there and the look may well show, if room is left: `plan_room.ts dans-house` lists it, `src/game/world/interiors.ts` (`"dans-house"`) draws it.

**Your files**: `src/game/real/maple/r-dans-house.ts`, `r-dans-house-dinner.ts`, `src/game/real/rooms/casa.ts`, the line `dans-house` in `src/game/real/rooms/plans.json`.

**How to look**: `room.mjs OUT dans-house '{"name":"table","cam":[1.5,2.4,1.6],"look":[1.5,1.1,-1.5]}' '{"name":"door","cam":[0,1.7,5],"look":[1,1.2,-2]}' --guests --raw`. In the game play the dinner (`["talk",["s85-dinner"],20]`) and look whether both sit on their chairs.

**Done when**: during the dinner everybody sits on a chair, at a plate, with their feet on the floor; `fit_room.ts dans-house --list` names no empty wall. First line of the report: `needs new light: dans-house`.
