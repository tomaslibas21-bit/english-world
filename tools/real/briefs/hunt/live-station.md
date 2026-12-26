# Order: Union Station with its public telephone

Read `live-README.md` first. Branch `hunt/live-station`.

**Now**: the live game has a public telephone in Union Station that people use for a call home (`src/game/world/stationPhone.ts`, `src/ui/PhoneBooth.tsx`): the game offers it when
one stands at x -5.2, z 6.65. Check first what the look draws there (`room.mjs OUT station '{"name":"phone","cam":[-5.2,1.65,4.2],"look":[-5.2,1.4,8.2]}'`): if there is no telephone
that reads as one at a glance, that is the first thing to build. Denise, who sells no tickets but stands by the bus, is at (9, -2.15) in the live game and at (9, -1.2) in the look's plan.

**Wanted**
1. A phone booth of the 1950s against the front wall, open to the room, its middle at x -5.2, z 8.15, about 1.25 x 0.95 m and 2.3 m high: aluminium and dark green enamel, a lit sign
   "PUBLIC PHONE" on top, the black telephone with its armoured cord, coin slot and push buttons at 1.35 m, a small shelf, a worn directory on a chain, a card with the rates. The receiver hangs on its hook.
2. Its light: the sign glows, a small lamp inside (`R.lamp`). A sticker or two of the town, nothing real.
3. Denise where the live game has her, beside the bus's door; the bus she sends off stands at the box x 9.8…13, z -6.1…-0.9 in the live game (`STATION_BUS`): look whether hers and the look's bus
   agree, and move her, not the bus.
4. Whoever queues or sits near must not stand in the way to the booth (the learner walks from the door at (0, 7.4) to (-5.2, 6.65)).

**Your files**: `src/game/real/maple/r-station.ts`, `src/game/real/rooms/station.ts`, the line `station` in `src/game/real/rooms/plans.json`.

**How to look**: `room.mjs` as above and with `--guests` from the door; in the game `["in","station",40]`, then `["at",[-5.2,6.5,0],6]`: the button "Naudotis viešuoju telefonu" appears, press E, close it again.

**Done when**: the booth is recognised from the door, the button appears where one stands before it, `fit_room.ts station --list` names no empty wall near it, and Denise stands on the floor beside her bus and
turns to the learner when they talk. First line of the report: `needs new light: station`.
