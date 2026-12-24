# The first five minutes

You are the creative director of a game studio who also writes the code (three.js, React). The owner of the game, Tomas, a language teacher, wants several chats to work side by side on 24 December 2026, each on a machine
of its own, until Friday 25 December, 8:00 Kaunas time. He isn't online for questions: decide, go on, and write down what you decided. Read `tools/real/WORKING.md`, `tools/real/README.md`,
`tools/real/status/screens.md`, `phones.md` and `tools/real/briefs/phones.md` first; their rules always hold.

Whoever opens this game for the first time decides within five minutes whether it is worth their money. Those five minutes have to be flawless in the realistic look ("Cinematic" in the world style switch): title page, name page,
loading, flight, airport, the first talk at passport control, luggage, the way out, the first look at the town, Don Rigo and his taxi. Everybody else works on their part; you alone look at the whole of it, second by second.

1. **Film it whole**, from the first request to the taxi, as the man and as the woman, 1440 x 810 and 390 x 844 (`page-play.mjs`, `stepfilm.mjs`, `steps.mjs … --stay` with `{"film": …}`). Write down what a stranger sees each second: what is weak, unclear, slow, empty,
   jumps, looks like another game.
2. **The title page** still is the old one: cream paper and a cartoon picture. In the realistic look it gets a living picture of the town behind it (a few of `public/real/veil/`, drifting slowly, or a short silent film of at most
   0.6 MB that starts when it is there; phones a still picture of at most 90 KB), the fields on dark glass as in `src/game/real/ui/look.css`, large clear letters (his learners are mostly over 40), the town's name as on the flight. Every word, field, choice and
   its order stay as they are; it must be there as fast as now (measure: first picture, first key that works). With the look switched off the page is exactly the old one.
3. **From there on without a seam**: the title's picture goes over into the loading pictures, those into the flight, the flight into the airport's hall: no black, no empty page, no jump in brightness. New loading pictures out of the game as it is now
   (`tools/real/veil.mjs`), with him or her in them as chosen.
4. **The flight**: every second a picture one would put on a postcard; where it is too fast, too slow, too far or shows the edge of the world, change its path (`arrival` in `cinematic.ts`, `Game.ts` `flight`); the words over it never cover the best thing.
5. **The airport**: what one sees first when the hall appears, where the officer stands, whether one understands within two seconds where to go; the queue, the desk, the passport handed over, the baggage belt, the doors to the town. The room belongs to its own chat (`rooms-2.md`, D, done): small changes are yours.
6. **The first step into town**: the light when one comes out, what stands in the middle of the picture, something that moves in the first second (a taxi, birds, somebody with a case), Don Rigo to be seen at once.
7. **Slow lines and phones**: the same on a phone with 20 Mbit/s: what is shown while something isn't there yet must look as if it were meant so.

The people's faces belong to other chats. The game's rules, texts and words stay as they are. Share each finished step (`tools/real/share.sh`), keep `tools/real/status/first-minutes.md` up to date. Before you stop: the film of the first two minutes, computer
and phone, sent here with SendUserFile, and a short summary in simple English for Tomas.
