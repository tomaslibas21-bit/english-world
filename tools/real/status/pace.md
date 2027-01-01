# Keeping the pictures coming on a computer (26 and 27 December)

- (Until 31 December, see the end: the breaks are gone.) **A Mac's graphics chip is held back by a controller of its own.** With something to draw all the time and no gap of about
  0.12 s, it is held at 444 MHz (a third) after 23 seconds: 60 pictures a second become 37 to 45, then the look goes down to
  30. Coarser or slower pictures don't help, an extra load doesn't either. A gap in which the chip has nothing at all to do
  for 0.12 s does; once it is held, only more than half a second. So `pace.ts` (`Beat`, Apple cards on a Mac only) leaves the
  pictures out for that long once in 20.5 seconds, from 10 seconds on as soon as the view stands still or nobody speaks in a
  talk. It counts from when the chip is through with what it had (a fence), and what is being made beside the game waits
  (`turns.ts`, `quiet`): three breaks out of fourteen that fell into such work didn't count. A break in such a moment is
  followed by another after half the time. And if the chip is held all the same (forty-odd pictures a second for two seconds,
  and it isn't through with a picture when the next one is drawn), it gets one long break of 0.65 s, at most twice a minute.
- **One long single step is a standstill.** Rooms are made ahead in slices of 3 ms while one moves (`turns.ts` `bits`), but a
  slice can't stop inside a drawing. Whatever draws for longer than a few ms is a generator (`Draw` in `rooms/set.ts`) and
  yields. The museum's carved stones took 0.74 s in one piece on the M2 Pro.
- **The card makes its own code for a program when that first draws**, some milliseconds to a third of a second, and for each
  kind of picture anew (how many looks at a point, how many bits). So every thing gets a stroke nobody sees
  (`shaders/stroke.ts`), and that has to go into the same kind of picture as the film's: since the film looks once at each point
  (26 December) the strokes had been made for four, and the ruins held up the picture for 0.2 to 0.4 seconds each time they
  first came into it, at about (-12, -17). And one new program a picture (`heavy` in `turns.ts`): thirty strokes sent off within
  3 ms of the page's time took the card 180 ms.
- **When measuring:** nothing else may work on the Mac (`_light/lag/alone2.sh` waits for that). With another chat's films being
  cut beside it the game goes down to 30 pictures a second, rightly.
- **The private page:** one version of it may hold 256 MiB (also halfway through an update) and 512 files. Puerto Colibrí's
  packed pictures therefore travel as one animated WebP each (`strips` in `page-editions.mjs`), taken apart byte for byte by
  `page-shim.js`; the talk films are left out.
- **Hands:** `CLASP` and the finger angles `round` in `hero-move.ts` were found by a search over the two hands' shapes: every
  joint bends until the finger lies on the other hand. If the hands' shapes change, look at `back`, `hold` and `clasp` again.
- **What was seen before of people goes along with them** (27 December, `shaders/movers.ts`, used by `shaders/steady.ts`): up to six people within 9 m, up to 28 pieces on their bones; a point asks for the person first and only then for the pieces, and only
  in the part of the picture where somebody is. Before, everybody who breathed was smeared as with a brush. 0.4 ms a picture on the M2 Pro with somebody's face filling it, less in the street.

## 27 Dec, 6:10: the finished pages once more, and other programs beside them

- **Undisturbed, a minute of running each:** sixty a second in both games, 95 of 100 pictures under 18.3 to 19.6 ms, the chip never held; what one can see are its short breaks (0.15 s every ten to twenty seconds).
- **With another test browser on the same Mac** (another chat's `people_shots.mjs`): 20 to 45 a second, stops of up to 0.75 s, and the chip is held, because its breaks are no breaks when somebody else draws in them; the long break sets it free again.
  Nothing in the game can help while it lasts. What it did wrong was to stay at thirty for up to half a minute afterwards: now it tries sixty again after four seconds (`again`), and more and more seldom only if that fails; a hitch among the few pictures at half the beat no longer sends it back, nor does what is being made; and the points come back two steps at a time.

## 31 December: the stops while driving, the dark behind doors, the brush over moving things

The owner's laptop (M2 Pro, 16 GB) on its battery, with some hundred tabs open beside the game: 13 to 25 pictures a second, a stop of a quarter to two seconds every few seconds, 10 seconds of dark after the café, moving cars smeared.

- **The breaks for the graphics chip are gone** (the first point of this page no longer holds). An even beat does more: sixty a second where that is possible, else forty or exactly thirty, and the number of points goes up again as soon as there is time (`pace.ts`).
  At thirty the chip has pauses enough by itself.
- **Nothing is made while somebody is on their way** (`turns.ts`: `onWay`, `moving`, `Later`, `calm`): the country west of the town, the bay, what one wears in the water. It goes on while they stand, talk or read, or once they are about to come there. Whoever sits in a car is on their way
  even when it waits at a corner. A step of 30 ms took this laptop 0.3 to 1.9 seconds.
- **Only three programs at a time are asked for while pictures are shown** (`shaders/warm.ts`, `most`; eight for the street behind a room, twenty behind the dark): whatever comes into the picture without having been asked for waits behind all of them, up to 2.8 seconds with twenty.
- **A door's dark:** nothing is drawn meanwhile (`Game.behindDark`), the street is made ready while one is still in the room (`cinematic.ts`, `pave`), its shades included: their programs come only by drawing, 1.7 seconds in the first picture. The drawn town's own cars are no longer made (`drawnCars`).
- **Moving cars, and people farther off, keep their own picture** (`shaders/movers.ts`, `WHOLES`): a box round each, wherever it was a moment ago.
- **Painted pictures lay on the card four times as large as meant from 26 December, 20:04 to 31 December, 19:10**: the rule that a copied picture isn't made smaller (`squeeze.ts`, `shared`) also met everything painted on the card, because three.js makes a render target's pictures by copying a pattern.
  1497 MB of pictures before, 944 after, in the town of a computer. How to see it: `tex.mjs` on the owner's Mac (`_light/lag/m`): every picture on the card, its size and who made it, and what was refused. After a change to `squeeze.ts` look there.
- **Memory decides on a full computer.** With 20 GB swapped out by other programs the same build does between 18 and 29 pictures a second, a collection of the page's garbage takes 1.3 seconds instead of 0.2, a program 0.25 instead of 0.03. So measure two versions one right after the other, never against numbers of another hour,
  and note `sysctl vm.swapusage`. What still lies in the page (a snapshot, 4.6 million things, 300 MB of numbers): the townspeople 836 thousand, the list of recordings 482, the notice board's phrases 454, the drawn town with its walkers and people about 100 MB although nobody sees it.

| One after the other on the full laptop, plugged in | this morning's page | now |
|---|---|---|
| driving | 18 to 22 a second, 6 to 27 stops over 0.25 s, worst 1.7 to 2.3 s | 28.6 a second, 95 of 100 within 33 ms, one over 0.25 s (0.27) |
| running | 13 to 26 a second, worst 1.4 to 2.8 s | 28.4 a second, one over 0.25 s (0.30) |
| dark at the first step outside, begun in the café | 10.4 s | 1.4 s |

### The desert road, the same evening

His second picture of the stops was from there, and my tests until then had only driven in town. Whatever is written above holds on the road too, and it had faults of its own:

- **Every 64 m** the land, the canyon's walls, the plants, the things beside the road and, invisibly, the whole OLD road with its gates were built within one picture (0.1 to 1 second on his laptop). Now laying and planting stop in the middle and go on in the next picture (`land.ts`, `rocks.ts`, `flora.ts`:
  generators; `desert.ts`, `until`: 3.5 ms a picture while one drives, 9 when it is late), the coarse land stays until the fine lies there, and the old road has only its places, no shapes (`track.ts`, `setBare`; `gates.ts`, `shape`), unless the new one can't come.
- **Everything is drawn once, unseen, before the drive** (`desert.ts`, `rehearse`; computers only): the driver, the other car, the boost pad, the boards that fade, the lens. A program or shade that first appears in the middle of a drive holds the picture up.
- **The surroundings' picture stays one and the same texture** (`sky.ts`, `surround`: a later one is copied into it). A new one made three.js look through some hundred materials every seven seconds.
- **The next boards are chosen one at a time, 120 ms apart** (`gateAudio.ts`, `betweenPictures` in `mode.ts`), not all three in the picture in which one passes a gate.
- **The dust behind the car** took its picture by its place in the list, so the whole wake changed whenever an old puff went, and the road cut the flat puffs off in straight lines (`dust.ts`: each keeps its own, and thins out towards the ground).
  Behind the car this looked like a fault of the graphics card.
- "How do you want to play?" comes at once now; the drive begins 2.7 s after the answer.

| Desert road on the full laptop | the page of 20:03 | 20:43 (113 s) | 21:23 (47 s) |
|---|---|---|---|
| pictures a second | 25.7 | 29.8 | 29.9 |
| over 60 ms / 100 ms / 250 ms | 61 / 30 / 8 | 9 / 4 / 0 | 0 / 0 / 0 |
| the worst | 1.0 s | 0.25 s | 0.05 s |

(The town once more at 21:26: driving 29.0 a second, 95 of 100 within 33 ms, one over 0.25 s (0.35); running 28.8, none over 0.25 s; dark at the first step outside 1.3 s.)

What looked like a fault while driving, besides the dust:

- **Cactuses far off shone lime green and turned dark green as one came near**: a plant's picture guesses from its colour whether light comes through it, and a cactus is as green as a leaf. `Subject.dull` (`green/pictures.ts`, set in `desert/plants.ts`) says how much less: 1 for cactuses, prickly pears and the brittlebush's flowers.
- **A house mirrored in a car's bonnet had an edge like a staircase**: the look that runs over the map of the town took steps of one to six metres and cut the houses' corners (`town/glass.ts`). The map now also says how far the nearest house is (alpha of `uTrees`, 128 and more outside the houses), and where a corner may lie between two steps
  the look goes there in small ones (cars only; a window's panes hide it).
- **Guard rails flashed white far off**: steel in the desert is duller now (`stuff.ts`).

**Whoever closed the page on the way out by car** began again up to the neck in the road, in the old look: the place saved out there lies outside the new town (`road/entry.ts`, `backInTown`, asked when saving and when beginning). The same code is in the live games.

**Tests on his Mac only when nobody uses it:** `_light/lag/free.sh SECONDS` says "free" when nobody has touched it for so long and no film or music plays (without a touch for ten minutes he may be watching one).

## 1 January: walking from door to door for the first time

His question was whether the dark is short behind every door now and whether the stops are gone. The measurements of 31 December ran the same course again and again, so they hid what happens **the first time** one comes somewhere.
`_light/lag/tour.mjs` on his Mac walks to all 26 doors one after the other, as a player would who sees the town for the first time. That showed up to 17 stops over 0.1 s on one walk, and 3 to 9 seconds of dark behind a door.

**What is made on the way now goes in small steps** (each is a generator; `turns.ts` `bits` gives it a few ms a picture):

- **Rooms** begin as soon as one sets out for their door (`Game.ts` `bound`, `rooms/inside.ts` `hint`), nothing else is made while somebody waits before a door (`turns.ts` `waited`, `hurried`). The game's OWN room (old look, invisible) is no longer built while one walks past; that was 0.15 to 0.4 s in one piece (`warmNearbyRoom`), now it happens in the dark (`enterZone`, `later`).
- **Somebody with a word for the learner** (`street/`): looking for a place for them took up to 0.3 s (`world.ts` `seek`), their invisible old figure up to 0.5 s: one body does for all of them (`body`, `back`, made while loading: `rehearse`).
- **Billboards** (`ads/board.ts` `inSteps`, `work`): laid out and painted bit by bit, shown when finished.
- **Everything new is put on the card before one sees it** (`shaders/stroke.ts` `put`): the friend, neighbours, small life, the pool, the lotería table.
- **People's faces, hair and clothes** are unpacked beside the page (`thrift.ts` `ofPeople`; desktop Chrome): an `<img>` is unpacked on the page's own thread when it goes to the card, 20 to 80 ms each.
- **Large shapes and pictures go to the card piece by piece** (`shaders/pieces.ts`): 256 KB of a shape, 512 KB of a picture at a time, only while pictures are shown. A shape that isn't all there is not drawn (`kinds.ts`).
- **Half the rubbish** (91 to 45 MB a second while walking): `Math.hypot` of the browser makes a box for every number and a list for every call, so `hypot.ts` has our own (first import of `cinematic.ts`); no new lists in `kit.ts` `grid`, `west/plan.ts` `segment`, `life/air-cloth.ts`.

**A clean-up of the page's memory is as long as the Mac's memory is full.** With 22.8 of 23.5 GB swapped out by other programs (three tabs of his own Chrome with more than 4 GB each) one clean-up takes 0.25 to 0.78 s, because the page's memory lies on the disk. On a computer with free memory it is a tenth of that.

**One menu button** (`src/ui/Hud.tsx` `filmMenu`, `src/ui/filmLook.ts`, `real/ui/look.css`): in the realistic look the nine round buttons wait behind one, each with its name. The radio stays out while it plays. Keys as before.

**What it gave on his Mac** (1 January, its memory full the whole time; the same walks one after the other, 31 December against today):

- Dark when going in for the first time: 3.4 to 9.6 s before, now 0.5 to 2.4 s in 21 rooms (once 6.8 s). Going out 0.5 to 2 s as a rule, the longest 4.3 s.
- Stops over 0.1 s while walking are **not** fewer there (about 50 in two minutes before and after). In more than half of that time the page hands nothing to the card: clean-ups, and memory that is read back from the disk. So the next step is a game that needs less memory, not faster code.

**"Take me there" gave up half way in about one of seven walks** ("The way is blocked", the version of 31 December as well): after going round a person it went straight for a far point and ran into the café's tables. `Game.ts`: off the line by more than half a metre it looks for a new way; stuck without a person in front of it for 0.8 s it looks for a way round what is there.

**Memory of the page** (measured in the cloud, the card's part is a stand-in): lists of numbers 679 MB (half of it waits for a clean-up), its own objects 306, canvases 158, sound and the like 130, pictures kept by the browser 89. The two surf riders and their hair were 150 MB for as long as the page was open (`surf/body.ts`, end of `makeBody`): they go as soon as the card has them.

**Less for the page to hold** (evening of 1 January; on his Mac the page needs about 130 MB less than at noon, the card's process 100 to 250 MB less, of 4.6 GB):

- **Faces that change**: three.js writes all changes of a face into one long list when it is first drawn, 30 ms and 9 MB each, 27 faces in 78 seconds of walking. `thrift.ts` `halves` lays them out itself, half as long, and gives the lists back at once (`ArrayBuffer.transfer`; only what lies in one place, `alone`). Same numbers as three.js: `tests/real-faces.test.ts`.
- **The west** keeps nothing any more: its shapes go once the card has them (`west/hook.ts` `slim`), the rock's numbers when all of it stands (`cenote.ts` `forgetRock`): 25 MB to 1.6.
- In smaller steps: what the camera must not go through out west (`view.ts` `View.made`, 130 ms in one go on a slow computer), the rock, the swimmer's skin, a room's desks (`talkers.ts` `flats`).
- Whole clean-ups come as often as before (about every 20 s while walking): the browser sets its limit by what is alive. What is left to gain: the town's people (`folk.ts` `fine`: 57 MB that could go once the card has them), the old town's shapes and sheets (70 MB), the helpers that make people (three, up to 120 MB each while they work).

