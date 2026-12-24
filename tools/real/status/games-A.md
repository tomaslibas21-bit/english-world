# Games A: barista, billiards, arcade

How the small games are drawn: the game tells what goes on (`view()` in its `mode.ts`, handed on by `game:` in `Game.ts`),
a scene in `src/game/real/games/` draws it in the realistic room. `types.ts` says what a scene has to have, `index.ts` which
game has which, `marks.ts` where cup, guest and camera have their places in our rooms, `figure.ts` and `hands.ts` make
hands take, carry, tip and put back things (the learner's and the cast's), `things.ts` makes loose things from the rooms' pieces.

To look at one without the game: `REAL_PORT=5211 node tools/real/games.mjs OUT barista '{"name":"a","do":[["work"],["wait",3],["order"]],"t":5}'`
(`--phone`, `--woman`; `src/game/real/sample/games.ts` explains it).

## Barista (Café La Ceiba): works
Doña Carmen has a face of her own now (`tools/real/cast_mix.py`, mixed from others). Tray, cups of five kinds, coffee, milk
with a pattern, ice, pastries, paper bag, lid; guests walk in, take their tray or cup and bag with them, the next one waits.

## Billiards (La Buchaca): works
Both players walk round the table, bend over the cue, bridge hand on the cloth; balls roll by the game's own physics.

## Arcade: to do
