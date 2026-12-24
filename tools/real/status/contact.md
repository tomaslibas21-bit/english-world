# What touches the ground, and the sea round posts and boats (`review-15.md` E): done 24 Dec

**Feet** (`soles.ts`): one soft dark patch under every shoe of everybody (learner, whom one talks with, townspeople), in the town and in rooms. It follows
the foot: turns with it, shrinks to the toes when the heel comes up, fades within 17 cm of height. Under the whole person only a weak wide one is left.
Drawn by `folk.ts`; from 17 to 23 m on (phones 8 to 11) only the wide one. `rooms/pads.ts` now only shades whoever sits, chair and all.
A game that draws the shade itself sets `root.userData.shaded` (gym on its mat, billiards while one plays), or two would lie over each other: that was
the oval between his feet in the gym.

**Things** (`touch.ts`): chair legs, table feet, posts, pots, bins, wheels, cabinets up to 1.7 m. Nobody keeps a list: while a room or the town is built, every
piece whose lower edge lies on the ground gets a patch of its size (rooms 130 to 860 patches in 2 to 18 ms, the town 8,400 in 180 ms, drawn in squares of
24 m within 34 m, phones 17). So it is right for every new thing. Pieces with a `part` (put away by games) get none. `under(w, d, reach)` makes one for a thing
that moves: the barista's jugs, tray, saucer, plate. On phones the finished colour is darkened, not the light: there the numbers are about half.

**The sea** (`town/standing.ts`, read by both waters: `town/water.ts` from afar, `surf/water.ts` near by): round each of El Muelle's piles foam that clings and
a torn ring that drifts off, ripples; the deck keeps the sky off the water under it; the water mirrors deck, wall, roof, piles and boats (worked out as five
simple shapes, no second drawing) and lies in the house's shade; `makeWet`: a wet dark band with weed and shells on the piles, soft dark round the
posts in the sand. The deck's own shapes are as they were: no new light needed. If El Muelle's piles or deck move in `town/beach.ts`, the lists at the top
of `standing.ts` have to follow. The four nearest boats lie in the same list (`FLOATS`): ripples, a thin line of foam, their mirror picture. How they rock:
`sea/afloat.ts` (the chat with the cars). Foam at the edge of the sand is lace now instead of a white sheet, and no longer lies on dry sand.

**Grotto**: heel and ball of both feet darken the rock (its own shader: it is too rough for patches). The bright patches on the trousers: a lifted shin took the light
from the hole in the roof as if nothing were over it (`person.ts`, `uFieldSix` 2), and the sun through the leaves was full on (now 62 %).

To look at it: `node tools/real/ground_shots.mjs OUT --sea=1 --list='{"a":[[-43.5,0.75,-78],[-40,0.05,-81],50]}'` (`--sea=1`: the finer sea of the game with its boats).

Open: a real phone's frame rate (no graphics chip here); the water's mirror knows only El Muelle and the boats, not the lighthouse or the promenade.
