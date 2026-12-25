# Cars, taxi rides and the desert road

25 Dec, second look. In the shared realistic garage the driver steps behind the opening door, ducks under the post and
changes grip on the rim. The chrome leaves with the door. Raised seats and the convertible have separate paths. Rigo
gestures between the headrests. The signs keep their lettering when the street loads first.
The tyres turn at different speeds in a bend. The camera follows the bumper and keeps
a tight turn in view on a narrow phone. Computer views use the town's visibility squares and the distant western scenery.

The 15 cars still draw 15,482–22,229 triangles each on phones and 44,744–58,592 on computers at their closest.
The 31 repeated street views peaked at 438,558 and 1,410,375. The computer taxi reached 1,513,838.
Making a warm car took 0.167 and 0.165 ms in Node
without texture drawing. About 4.4 KB more compressed code, no new car files. See `shots/REPORT-cars.md`,
`shots/check-cars.mjs`, `shots/clearance-cars.mjs` and `shots/camera-cars.mjs` in the working copy.

Earlier notes (25 Dec, 1:12). The parts have notes of their own: `garage.md` (the cars), `riders.md` (people in them), `drive.md` (driving, taxi, traffic, the lift at the edge
of town), `desert.md` (the desert road).

Decided
- One garage for every car (`src/game/real/cars/`, `types.ts` says what a car is): shapes modelled by `tools/real/cars.py`. A car's own
  room is the game's (z ahead, x to its left, wheels on y 0), so rides, traffic, taxi and the desert road all draw the same cars.
- In the game's taxi ride YOU drive and Don Rigo sits in the back: so it is his eyes one meets in the mirror. He sits 13 cm nearer the middle (`guest.ts`), so that
  no headrest hides his mouth.
- The police car before the police station's door is one of the game's own parked cars that one can take: it stays where the game has it.

Films: `tools/real/drive.mjs` (`UI=0 EVERY=1 HZ=24`) and `tools/real/desert-game.mjs` (`WAY=phrases` in a copy without the sound lists), then ffmpeg.

Open. Measure long drives on a real phone. Check the last few centimetres of hand and handle contact, hair and the
steps up to high cabs from more starting positions. The bus doors still stay shut at stops.
