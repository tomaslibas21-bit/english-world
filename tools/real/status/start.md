# From "Go" to the first picture (taken 25 Dec 09:00)

Aim: with the title page open for 10 s or more the flight begins 5 s after "Go" on a computer, 3.5 s at a phone's size (now 14 to 15 and 10); pressed at once a third less than now; a phone downloads
at most 7 MB before the flight (now 10.9). Not one point of a picture may change. The shaders are the coordinator's part (materials' program keys, `paintSurfaces`, `warm`, `rehearse`, the environment's pictures, `farShade`).

## Step 1: the town's shapes are made beside the page (25 Dec 10:25)

`town/worker.ts` makes all shapes of the town (`town/shapes.ts`: the builder, the squares phones draw by, the panes, the ripples, the shade under things) while somebody still writes their name; the page only takes
them over (`townMeshes`, no copying). `town/ahead.ts` begins the worker, once: as soon as the title page stands still, or when the look starts without one. Where there is no worker, or it breaks, or it says nothing for 60 s,
the page makes the town itself as before.

| | before | after |
|---|---|---|
| the town on the page, this machine, without a browser (ms) | 6,000 to 8,000 | about 95, the longest piece 60 |
| `createStage`, a phone's start here (s, everything slow here: no graphics card) | 25.1 | 19.5 |
| handed over from the worker (MB, moved, not copied) | | 78 phone, 113 computer |
| code: the look's own file + the worker (KB, packed) | 445 | 420 + 230 (behind the title page) |

Proof that nothing changed: hashes of every array of every mesh, old way against new way: phone 1,175 meshes with 7,330 arrays, computer 1,230 with 7,660, the camera's obstacles, the shade, all lists: the same.
Pictures of six places the same (where people or late windows move, the old version differs from itself by as much). `check_light.mjs`: all five parts right. The first talk begins, also without a worker and with one that breaks.

### What others have to know
- **A new house needs nothing new.** `buildTown` (now `town/build.ts`) and `Kit` work as they did.
- **What the builder notes down for the page (signs, flags, panes, ramps, pots …) lies in `town/lists.ts`**, not in the file that fills it: the worker has its own copy of every file, so a list anywhere else stays empty on the page.
  Files that fill them pass them on (`export { SIGNS } from "./lists"`), so nobody has to look elsewhere. **`node tools/real/check_ahead.mjs`** (45 s, no browser) says "NOT SENT: …" for a list, or any variable of a file, that the page would miss.
- What the worker loads must not need the page: no `document`, no pictures, not the game's store. Lists of materials (`MORE` in `more.ts`), where plants stand (`green/where.ts`) and the pool's rim (`town/pit.ts`) have small files of their own for that.
- Panes are numbered by lot (its place in `LOTS`), because the page's materials don't exist beside it; `byHouse` in `town/glass.ts` translates.
- Tools that build the town in Node: `import { buildTown } from "../../src/game/real/town/build"`, no argument any more.

Measured on the Mac (built, programs known), Go to the flight: phone size 10.0 s, then **7.7**; computer 14.5 s, then **10.3**; the same when one presses at once.

## Step 2: the flight no longer waits for the airport (25 Dec 11:31)

The start used to build the whole airport with everybody in it before the flight began, though the flight shows nothing of it. Now it is made behind the flight: `turns.ts` gives all such work together 4 ms after each
picture, then it waits for the next one. It begins when the townspeople and the small life are there, and stands still while the flight's own nine pictures are got ready. Whoever lands or skips before the room is
whole sees the waiting pictures until it is (`coverLook` in Game.ts), never the old look, never an empty room.

| | here (no graphics card; the Mac is about 5.7 times quicker) |
|---|---|
| longest piece of the airport's own work during the flight | before the cuts 957 ms (all shaders in one go), 812 (what blocks the camera), 602 (meshes); now 84, a wait for one shader |
| pictures it takes until the airport is whole | about 110 when all of it falls into the flight; the flight has some 1,200 |
| downloads that now come after the first picture (phone) | 0.74 MB |

Proof: hashes of all 26 rooms on both tiers (2,564 meshes, 13,558 arrays, what blocks the camera) and of the town: the same as before. Phone and computer: cut short at once, after a second, flown to the end: each time one stands
in the airport in this look and the officer speaks; no error on the page.

### What others have to know
- **`breath()` is the one pause for everything that is made while one plays** (`turns.ts`, passed on by `rooms/room.ts` and `shaders/warm.ts`). It knows whether the flight is on. Please no `setTimeout(ok, 0)` of your own.
- **Long work can be written as a generator** (`function*`, a `yield` wherever it may stop): `await bits(work())` does it bit by bit, `atOnce(work())` in one go. `Kit.making` / `Kit.build` and `Block.fill` are examples.
- `warm` asks for shaders one shape after the other; with its last argument `true` it asks for all before it returns (`foresee` needs that).

## Step 3: what grows is made beside the page too (25 Dec 12:35)

A second worker (the same file, `town/worker.ts`) makes the shapes of all trees, bushes, pots and flowers, beside the first where there are more than four cores, else after it. The page only plants them
(`green/garden.ts`), kind by kind with a pause between them, and draws their two sheets and the pictures for far off. Page's own work here: phone 1,244 ms, now **195**; computer 1,415, now **238**.
18 MB (phone) and 26 MB (computer) are handed over. Proof: 308 meshes with 1,754 arrays (phone), 350 with 1,997 (computer), all places, beds and twigs: the same; pictures of seven places: the same to the point.

With it: what shines looks round **one side a picture** now (`lookRound` and `glancing` in `glance.ts`), the street at the start and every room (eb32f5825).

### A mistake of mine, put right in eb32f5825
From 626d04b52 (11:34) until then the mirrors in the clothes shop and at the hairdresser's were plain on computers: they had put their own `build` over the kit's, and I had moved the work to `making`. My proof had called `build` itself and saw
nothing. It goes through the real way now, and the mirrors' own views were compared as well.

### What others have to know
- **A new plant needs nothing new**, but its shape must not ask the ground, the lawn or what stands beside it: the worker doesn't know them. What depends on the place belongs into `places` (`s`, `lean`, `tint`, `paint`). `node tools/real/check_ahead.mjs` says
  "depends on where it stands" if one does. A kind that is missing beside the page is made on the page: slower, not wrong.
- A kind's shapes are given as ways to make them now: `lods: [() => ({ leaf: …, wood: … })]` (`green/sorts.ts`). Shapes that are ready (as in the west) still work.

## Step 4: the country beyond the town (25 Dec 13:55)

Houses, poles, hotels, church, airfield, roads, the land, the jungle's roof and the hills are made by the second worker, right after the plants (`far/shapes.ts`); `far/surface.ts` holds what they are drawn with, and `makeFar` goes bit by
bit: one painted layer after the other, then the land's picture. The page's own script work for it, measured in Node on this machine (canvases that draw nothing): phone 1,180 ms, now **310**; computer 1,770, now **640**, most of the rest the sheets, one layer a step; 7.5 and 8.7 MB are handed over.
Proof: 200 meshes with 885 lists (phone) and 30 with 174 (computer), wires, cars, order, squares: the same. The land's painted picture: the same to the point on both sizes. Everything that is handed to the graphics card
from the start until the airport is whole, as hashes, old version against new: the same but for poses and lists that also differ between two runs of the old one.

With it, two small things on the way from Go to the flight:
- **`warm` looked for the scene's lights once for every shape** it asked for (since 626d04b52, mine): three.js goes through everything there is each time, 600 shapes times 2,500 things. Now once per go. By the profile two thirds of all
  the asking: some 0.2 to 0.3 s on a phone's size, 0.15 s on a computer (reckoned for the Mac, to be measured).
- **Pauses are short now** (`moment` in `turns.ts`). A timer takes at least 4 ms once a few follow one another, and a start has some 600 of them; most are a message to oneself now, and every 40 ms there is a real rest.

### What others have to know
- **A canvas that is painted with pauses can come out a shade different at a few edges** (the land's picture: 165 of 2.9 million numbers, by 2 of 255, whenever the painting rested between the roads and the plots; I don't know why, the turned rectangles
  after the pause had other edges). So the land is painted in one go and only softened in steps. Whoever cuts another painting: compare the finished sheet with one painted in one go. Signs, wear and beds are the same either way.
- Letters are fitted into signs by trying sizes; a quicker way that finds the same size was tried and taken out again: the browser keeps one font for each hundredth of a point, whichever size comes first, and four words out of 150 had other edges.
- A new house, road or tree out there needs nothing new. `check_ahead.mjs` looks whether it is the same beside the page.

### Decisions
- The worker begins for everybody who has this look and the town chosen, not only for those who have been here: it costs work, but nothing to download except its code. Never where the browser says it should save data. Whoever picks the light mode ends it.
- Once the look has come for the shapes they are its own; the title page can't stop the worker any more.

## The cenote's mirror on phones (25 Dec 16:05)

What the water mirrors is photographed once from afar and once from near, on phones in 48 small goes into a cube of light (floating-point numbers, brighter than white). For that three.js wanted **every material of the west and the hotel a
second time**, without the film's curve and without the screen's way of writing colours: 159 programs in the game (counted from the start of the talk at the hotel pool, a real build), each made while the picture waited: seven pauses, 5.9 s in all on the Mac, while one was already talking.

Now it is drawn with the canvas's own programs: `asLight` (`glance.ts`) tells three.js that the cube is "like the screen", and gives an exposure of -1, at which the curve's hook (`CustomToneMapping`, `light.ts`) returns just what the screen's
writing undoes again. The haze needs a word of its own: three.js hands its colour over in the target's way of writing, so for the look it is handed over as light (without that, far things came out up to 14 % lighter on one line of the picture). And the look only begins once every program of what is round about is there (`ready` in `west/pool.ts`, computers too), asked for side by side.

Proof (`real-west.html?tier=phone`, all six sides read back from the card, 4.7 million numbers): 99.99 % the same to the last bit, the rest apart by one step of the numbers (0.1 %). In the game: 2,520 draws into the cube as before,
and not one program made for it (before: 159). The curve's hook is one line in every phone program, so **both lists of programs were converted with it** (`public/real/shaders*.bin`: that one line exchanged, every other text checked to be the same).

## Step 5: the town stands behind the title page (25 Dec 15:15)

As soon as somebody touches the form (or has been here before) and the game's code is there, a canvas of the game's own kind is made, unseen, and on it the town is put up in small steps, then Don Rigo, then, once "man" or "woman" is
chosen, the learner (`early.ts`, `pair.ts`). Their shader programs are asked for as each is ready, and then **each thing is drawn once with three points into a corner** (`shaders/stroke.ts`): that is when its shape and pictures go to the
card and when the card makes its own code for it. "Go" gives this canvas to the game (`rendererSlot.ts`, one line in Game.ts), and the look goes on from wherever it is. Whoever presses at once waits for the rest at full speed.

- **What it costs the title page**: 8 ms of work after each picture, nothing at all for a third of a second after each key, tap or scroll (`pace`, `hold` in `turns.ts`). `createStage`, signs, wear, beds, lawns, Don Rigo and the learner (her hair above all) pause every few milliseconds for that.
- **What is left after Go** (counted here, a minute on the title page): phone 68 programs and 5 MB of shapes instead of some 230 and 135; computer 93 and 34 instead of 245 and 200 (this machine hadn't got through with everything in that minute).
- **Light mode chosen after all, another kind of canvas wanted, the card gone**: the canvas is let go, everything is as it was. With the look off nothing of it is loaded; no worker, no canvas, no file.

### What the computer's 8.4 s were made of (before this step)
Script work of the page by its profile here, as shares; this machine has no graphics card, so what the card needs is not in it:

| | share | now |
|---|---|---|
| 1. The town's sheets, planting, the land's picture, mirrors, lawns (`createStage`) | 27 % | behind the title page |
| 2. The learner, a third of it her hair | 15 % | behind the title page |
| 3. The airport, begun before the lift although nobody sees it yet | 14 % | in smaller steps; may begin later still |
| 4. The nine pictures of the flight drawn unseen, so that everything is on the card (`rehearse`) | 13 % | to a good part done by the strokes; next |
| 5. Asking for programs 5 %, Don Rigo 5 %, the game's own start 3 % | 13 % | the first two behind the title page |

**`flight.mjs` says it for the real machine now**: a line "ahead" (how long before Go each part was ready) and a line "after Go" (town, the two, built, programs, people, first pictures, lift). They are ordinary marks on the page's clock (`mark` in `turns.ts`, names `look: …`), so Safari's own tools show them too.

### What others have to know
- **Whoever changes three.js itself or the canvas has to do it before the first program**: `thrifty` in `early.ts` is the place; it runs for both ways.
- **A new thing that is always there needs nothing new.** If it belongs to the learner or to Don Rigo and changes their programs, it goes into `pair.ts`, or every program of theirs is made twice.
- Long work on the way needs a `breath()` between its parts, or a `yield` in a generator. **Between two pauses it must leave shared helpers (module-wide vectors and the like) free**: others work in between.
- `warm` gets the programs, `unseen` the stroke after them. What is made during the flight or behind the title page should get both.
- The airport is put together by `steps` (52 small ones) now, `build` runs them all at once: same 38,395 pieces, 402,344 points, same hash.

### Decisions
- The learner is found by reading the form's own buttons (`aria-checked`); nothing in the title page was changed. If it is ever built differently, the learner is simply made after Go, as before.
- A change of mind between man and woman lets the first one go and makes the other.
- The nine unseen pictures stay until the Mac has measured what they cost.

## Step 6: the flight waits only for what it shows (25 Dec 17:00)

Counted at the moment it begins (`needs.mjs` in my folder: the flight's own pictures, one after the other): a computer had made **244 programs, and the first picture needs 102**, the first five seconds 130, the whole flight 159. A phone: 236, of which
85, 105 and 137. The rest was waited for by everybody who comes for the first time.

Now nobody waits any more for
- **the learner** (17 programs; not in the flight at all), **Don Rigo** (8; seen from 16.5 s on) and the **airport** (some 50): they come during the flight, in that order: Don Rigo, the airport, the learner for the street. The airport only
  begins at the lift, or earlier if the page has nothing to do because programs are being made;
- anything that is made on the page while the card makes programs: the town's programs are asked for **as soon as it stands**, and Don Rigo and the learner are made in the meantime (computers: while the town waits for its programs before it looks round for
  the mirrors, `waits` in `stage.ts`). Before, nothing was asked for until all of them were there: two seconds lost at every first start.

One beginning for both ways now (`begin` in `early.ts`): behind the title page or after Go, the same steps.

What I tried and dropped: to reckon from the shapes' places when each is seen first and to ask in that order. Of 171 programs in the town 167 would count as needed at once (large pieces, plants that are drawn wherever one looks). And computers need nearly all of
the town's anyway, for the picture that shining things mirror.

Seven unseen pictures instead of nine (the last two showed Don Rigo); what they didn't show gets its stroke during the flight, a few milliseconds a picture, and shares that time with the airport.

### Files in the order they are needed (25 Dec 17:50)
The title page's quiet loading asked for the same files as the early town, and for the airport before the people in the street. Now: the town, Don Rigo and the learner fetch their own; then the street's people and small life; then the airport with those
who are in it, who are also begun beside the page then. Whoever starts earlier gets the airport while they fly there.

| a phone, packed | before the flight | in the flight |
|---|---|---|
| Go at once | 7.5 MB (at first 10.9) | 0.6 |
| Go after 70 s | 8.2 (all of the airport is there already) | nothing new |

What could still go to reach 7.0 for Go at once: the old town's cars, which this look doesn't draw (`pc-fleet`, 0.16 MB, the game's own start), the second waiting picture (0.19), the list of programs (0.3) where it doesn't help.

Counted on this machine, quiet for once, a visit with 70 s on the title page: the flight begins 10.1 s after Go on a phone's size (19.9 before Don Rigo and the learner were made ahead) and 15.6 s on a computer's (44.4).

## Step 7: everybody and everything else in town is made behind the title page, too (25 Dec 22:20)

After the town, Don Rigo and the learner now come, still behind the title page and in small steps:
- **who and what is about** (`about.ts`, new): the town's map for whoever walks, birds, turnouts, the ways out of town, the bay's boats, everybody in the street with what they hold, riders, the small life, everybody at what they are doing; each part with its
  programs and a stroke of each thing, then the film's own steps, both pictures of the shade, and the shapes of the game's cars. `cinematic.ts` takes all of it as it is, or makes it after Go as before;
- **the game's own town and its passers-by** (`townSlot.ts`, new; three places in Game.ts): this look draws nothing of them, but its walls, doors, seats and ways are in them, and making them was most of the game's own start. `buildTown` is `townInParts`
  gone through at once, `Ambient` got `come` and `settle`: same calls, same order. Their circles are put into the walls only when the game takes them, where it did before (the prepared collision data are checked against the walls as they are then).
  With another look nobody puts anything into the slot, and the game makes its own as ever. The style is fixed for a page's lifetime (the menu loads the page anew), so nothing has to be made up for later;
- **two unseen pictures instead of seven** before the flight, where everything had its stroke: one from its middle and the one it begins with, with the time standing still. The game's cars and what their wheels do to the world come during the flight, with their
  programs and a stroke, after the airport and the learner's shade.

**How long it takes** (this machine has no graphics card and is about 2.4 times slower than the Mac; real times are measured there). Go to the first picture of the flight, title page read until everything is ready:

| | phone size | computer |
|---|---|---|
| this morning, before step 5 | 19.9 s | 44.4 s |
| after step 6 | 5.3 s | 11.1 s |
| now, quiet machine (the passers-by not yet made ahead: 1 s more than now) | 2.4 s | 7.7 s, 5 s of them two pictures drawn without a card |
| of it the page's own work now (its processor time) | 0.84 s | 2.18 s |

With Go at once the same work is still to be done then: 9.1 s of the page's own work at phone size. Longest single pieces on the title page, processor time here (115 ms here are 50 on the Mac): phone size 96 ms, none above the limit; computer 411, 226, 177, 167, 143 and 120 ms,
these six are above it. During the first 8 seconds of the flight: 46 and 36 ms. (`Go` pressed while things are still being made: it goes on from where they are.)

**Put right at 23:10: the learner comes first.** On computers the learner was not ready when everything else behind the title page was: all makers take turns, and hers are the most. The flight waits for the learner, though it doesn't show them. Now everybody else in the street, the small life and all that the flight can do without wait
until the learner is made (`early.ts`, `first`). Computer size, Go after 70 seconds of reading, here: 6.3 s instead of 34.8 (the second at somewhat more load); everything is through after 64 s, the learner after 53. Phone size: 5.1 s, of which 0.9 are the page's own work, also after changing one's mind about who one is.

**Maple Harbor (23:40)** starts the same way (branch `mh/join`). It has no prepared file of its town's walls (`vite.config.ts` makes one for the Spanish edition only), so the game read them on the page after Go, and now that the start is quick the last part of it, a fifth of a second in one piece, fell into the flight. Where there is
no such file the walls are now read with the town that is made ahead (`readTownCollision`, `ledges.ts` `steps`, `townSlot.ts` `walls`); the game's own way through it is as it was, and `tests/es/town-in-parts.test.ts` compares the two.

**No long pieces any more.** Everything made behind the title page and during the flight was looked at piece by piece: the learner (single pieces of up to 657 ms on this machine for the man on a computer, 119 to 241 at phone size), Don Rigo, the tricycle, the
townspeople's hair picture, headlamps, plates, dashboards, the cars' files as they are read since 6687054b3 (108 ms for one car, now at most 15), the sheet with all signs of the game's own town, the far country's plan, and the airport: 640 small
steps instead of 52, the longest 21 ms here the first time it runs (before: 97, and 217 for its curves), about 9 on the Mac. (Cutting the town's shapes into squares on computers, new in 6687054b3: 70 ms in all, in ten steps of at most 17, behind the title
page. Nothing to do there.) What is made during the flight gets a quarter of the time between two pictures (4 ms at sixty pictures a second; a machine that draws fewer gets more for each, up to 12: otherwise it would not be through before the landing).

**The other 25 rooms are put together with pauses, too**, while one walks up to their door: 916 of them, before each statement of a room's `build`. Before, each room was one piece of 125 to 1,000 ms here (reckoned 50 to 400 on the Mac, about three times that on a phone).

Proof that nothing changed: `tools/real/bench_people.mjs` (new) makes the learner and Don Rigo without a browser at both sizes and writes down every array, shader text, drawn sheet and number: 3,590 of them, 0 differ. The airport, the market and the office: the same pieces and
points (one hash over 402,344 points for the airport). The far country's plan, the small vehicles: the same. `tests/es/town-in-parts.test.ts` (new): the game's town made in parts has the same walls, doors, seats, cars and shapes, its passers-by stand and look the same,
at both qualities. `tests/es/harbour.test.ts` (new): the boats made ahead are the game's.
Everything that a built version hands to the graphics card until the flight begins, compared with the shared state before it (8359c77de): 10,403 of 10,527 things the same at phone size, 11,603 of 11,755 on computers. The rest was looked at one by one: bones, places and
numbers of the moment, labels of programs, lists for another distance, the picture squeezer (the flight has begun before it does now) and the effects of the game's cars (during the flight now).

### What others have to know
- **Several makers can stop now and then, and are called with `await bits(…)`**: in the two main characters `garment`, `closeShade`, `sandal`, `sneaker`, `roomUnder`, `foldSheet`, `uncover`, `OpenNeck.lay` and `chain`, `growShort`, `LongHair.grow`; three classes take `later` and are finished by a
  method of their own (`Dome.measure`, `Hang.knot`, `Mover.measure` and `tune`). Shape helpers have both ways: `refine`/`refined`, `geometry`/`shaped`, `thin`/`thinning`, `roots`/`rooted`, `Strands.build`/`built`, `Kit.pack`/`packing`, `palm`/`palmBit` and so on. **Never keep a value in a shared helper
  vector across a `yield`**: others work in between.
- **Whoever works on the two main characters or on Don Rigo**: `node tools/real/bench_people.mjs before.json`, change, again into `after.json`, then `--compare before.json after.json`. Ten seconds. It also says how long the longest single piece is; more than 40 ms there is too long for a phone.
- **A new thing that is always in the street** belongs into `about.ts` (or into the small life, or among the people): then it is made ahead by itself. What is added elsewhere still works, it only comes later.
- **A room's `build` may have pauses: `*build(R) { …; yield; … }`.** Without them it works as ever, only in one piece. `node tools/real/room_steps.mjs FOLDER` puts them into rooms that have none (25 of ours were done with it; since 23:40 it also takes parts of parts and would find 680 more places in our rooms, not done yet; a folder with a `room.ts` of its own has to go through them there,
  see the head of the tool). Tools fill a room with `fill(spec, R)` (`rooms/set.ts`) instead of `spec.build(R)`. A room's `detail` is a generator, too (`rooms/curves.ts`).
- Dry short hair is asked for with `growShort(body, { ...look, cut: "crop" }, …)`; `shortHair`, which did that in one go, is gone.

### What is left
- **Some rooms still have one long step** when one walks up to their door: the shade of leaves on the floor and on the walls (`leafShade`, `bough`) is cut out of a board with hundreds of holes, by three.js's own routine, which cannot stop: 250 to 500 ms here in the hotel, the café, the museum,
  the petrol station, the clinic, the bank and the post office (100 to 200 on the Mac). A copy of that routine with pauses, or doing it beside the page, would put it right.
- **Six pieces on the title page are still too long on computers** (above): the far country's sheets and land, which are painted in one go on purpose, the plants' first pass and the shades and face shapes of the two are the likely ones; nobody has a key answered late by them but whoever begins to
  type in just that moment.
- The game's own town is still made whole, with pictures this look never shows (its signs, its people from afar). Leaving them out would shorten the title page's work, not what comes after Go.

## 27 Dec, 5:00: the very first visit on a computer (no program ever seen by its graphics card)

Measured on the Mac with programs renamed for each run (so that no cache knows them), one presses Go at once: the flight's film showed **422 of its 1155 pictures**, with stops of up to 2.8 s, stood on its last picture for ten seconds,
and one was in the airport after 34 s. The browser plays a film beside the page, but everything on the screen goes through one thread of its graphics process, and that makes the card's own code for some 330 programs meanwhile (10 to 250 ms each),
or waits for one that stands in a line behind three hundred others (up to 8 s in one piece). Even with everything known to the card, a film begun at once stood still for up to 1.2 s, because the town was being put up behind it.

- **The film begins when nothing behind it takes the card long any more** (`FlightFilm.begin`, `needed()` in `shaders/prewarm.ts`): the list of programs says how many are needed up to the airport (`A`, written by `shader_list.mjs`); until then the title page's
  pictures go on, the line grows, and after seven seconds the words under it say that the first time takes a little longer. Never longer than 30 s. The airport itself is put up behind the film (that is the page's work, not the card's).
- **The list begins while one is still reading the title page** (computers only, 0.4 MB); the town's files still wait until somebody touches the form.
- **Never more than twenty programs on their way at a time** (`warm.ts`, `MOST`): what is drawn without having been asked for (the film's own steps, a shade) no longer waits behind the whole town.
- How to measure: `_light/lag/m/film.mjs ADDRESS x --cold --auto --read=10 --touch=15` (seconds reading, seconds with the form) says for every second how many of the film's pictures were shown.
