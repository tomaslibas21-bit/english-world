# Cars, taxi rides and the desert road

Done (25 Dec, 1:12). The parts have notes of their own: `garage.md` (the cars), `riders.md` (people in them), `drive.md` (driving, taxi, traffic, the lift at the edge
of town), `desert.md` (the desert road).

Decided
- One garage for every car (`src/game/real/cars/`, `types.ts` says what a car is): shapes modelled by `tools/real/cars.py`. A car's own
  room is the game's (z ahead, x to its left, wheels on y 0), so rides, traffic, taxi and the desert road all draw the same cars.
- In the game's taxi ride YOU drive and Don Rigo sits in the back: so it is his eyes one meets in the mirror. He sits 13 cm nearer the middle (`guest.ts`), so that
  no headrest hides his mouth.
- The police car before the police station's door is one of the game's own parked cars that one can take: it stays where the game has it.

Films: `tools/real/drive.mjs` (`UI=0 EVERY=1 HZ=24`) and `tools/real/desert-game.mjs` (`WAY=phrases` in a copy without the sound lists), then ffmpeg.

Open: speed on a real phone and long drives with the computer's larger models were never measured (no graphics card here); triangles in the avenue on
phones were 629,000 (plan 500,000), most of it the town's; the bus's doors stay shut at its stops.
