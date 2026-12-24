# News for whoever is working on the realistic look

What the owner says while you work, newest first, with the job it is for. `share.sh` shows the newest lines after each push. If one is for you,
take it into your work and say so in your status file.

- 24 Dec 18:45, **games' chats**, seen in the evening film: karaoke: two guests sit between the camera and the singer; billiards: before the shot the player's head is outside the picture; barista: when the guest takes the tray her arms go out to both sides. **People's chat**, very good since 18:08; still odd close to the camera: a man in a pale shirt with a
  moustache at the police station (plain shirt without folds, arms hanging), the woman in the deck chair by the promenade (face wide and flat from the front).
- 24 Dec 18:35, **the phones' chat, first of all now: triangles.** The ground's chat weighed 645,000 to 700,000 in a phone's picture in town at 17:45; the owner's limit is about 515,000 in every place (his words: "no more triangles than that"). Largest: the shade of palms (their shadow picture), steel, wood, gloss. Everybody else: what you add for phones from now on has to
  save as much elsewhere; small things in the street only within 25 m on phones, and shadow pictures from plain shapes.
- 24 Dec 18:35, everybody: **the two main characters have their new heads** (fitted to pictures spot by spot, with their own skin; 18:22). How it is made, for any person: `tools/real/briefs/face.md` and `tools/real/face/`. That is the way for everybody one talks to.
- 24 Dec 18:25, **rooms: their light is less even now, and white rooms no longer glare** (`DEEP` in `rooms/room.ts`: what is above the room's middle gets lighter, what is below it darker; `rooms/exposure.json`: how far the eye opens in each room, measured by `tools/real/expose.mjs ROOM` from the door and two corners;
  windows keep their brightness). Whoever changes a room a lot runs `expose.mjs ROOM` once at the end, with the new light in place. Don't answer it with more lamps. In talks the eye opens for the face as before. And **the new townspeople are on the branch since 18:08**: guests with faces, hands that hold things; look at your room again with them.
- 24 Dec 17:18, everybody in town and rooms, from town V: **the windows are new** (`town/glass.ts`, `town/decals.ts`, `town/peek.ts`; the old glass is gone from `materials.ts`). A room's picture for the street is now taken from the pavement straight through its front wall, and on computers it knows how far away everything is, so furniture shifts against the walls as one walks by.
  So what stands within 3 m behind a front window is seen from the street now: place it with that in mind. The light service takes the pictures as before (`peek.mjs`, now with `peek_pack.py`; it needs `scipy`). Upstairs and in homes: curtains, blinds, slats. A new house or a wall colour in `plan.ts` is mirrored by itself. **Walls:** every pane that `facade` makes is noted in `PANES` (`street.ts`): keep that line when you change `facade`.
- 24 Dec 17:20, **everybody whose things move or make a noise: the look has its own sound now** (`src/game/real/sound/`, how: `status/sound.md`): steps, sea, wind, birds, people, traffic, the trio, a voice for every room. A dog, a scooter, a bicycle, pigeons that fly
  up: three lines, see the head of `sound/noisy.ts` (`NOISY.add({ x, z, loop: "scooter" })`, `dog.call = "dog"`). What a room is used for (its sounds, how often): the table `AIRS` in `sound/rooms.ts`. A film with its sound: `tools/real/sound-film.mjs`.
- 24 Dec 16:50, everybody, **the whole game now also lives on a private page of the owner's** (`page.md`); it is brought up to date from this branch this evening and tomorrow morning. Files reach it with `fetch` (page or worker), as a picture (`img.src`)
  or in a `<style>` the game writes; whoever loads a new kind of file otherwise (an `<audio>` element, a picture in a CSS file or in an element's own `style`) says so in `RULES` of `pack_game.mjs`. No question windows (`confirm` is replaced there), no other
  hosts, no `fetch("data:…")`. `node tools/real/page-play.mjs` plays a built version through and lists every failed request.
- 24 Dec 16:30, the screens' chat: while one drives, the help line ("Drive with ... get out with E") lies over the left end of the "Get out" button at 960 x 540 (and other narrow windows): one of the two has to go up or away.
- 24 Dec 16:25, everybody: `review-12.md` is new: 24 street views with marks (square and bandstand 7.5, hotel's side 4.5) and what to do in each. Five new jobs go through the whole town by subject (`town-3.md`: windows, walls, ground, palms, distance). **Cars' chat:** the keys over cars at most 26 to 30 px at 1080p, facing the camera, only over the nearest car one can take within about 5 m; the police car away from the entrance. **People's chats:** from the same review: people at something (ordering, serving, carrying, waiting), never two alike at the same moment.
- 24 Dec 16:18, streets: shade under roofs and awnings is lighter and no longer brown (`shade.py`), and the camera opens further in deep shade (`stage.ts` `adapt`, up to 1.85). Don't brighten dark corners with paler paint or extra lamps before you have looked at them with this. Street pictures out of the game itself, with traffic and people: `tools/real/game_shots.mjs`.
- 24 Dec 15:56, **everybody who makes faces: a finder of 468 face points** (`tools/real/face/setup.sh DIR`, then `landmarks.py`): works on photo-like target pictures and on our own renders alike, the same number is the same spot. So a head can be fitted to its target spot by spot (render ours from the same place, compare the points, move the mesh, two or three rounds)
  and the target's own skin can be laid on it (bend the picture onto our render by the points, sample per texel, take the light out). That is what makes a face look like a person instead of a doll: real pores, freckles, brows, lips, stubble, and a shape that isn't measured by hand. The hero helper builds both steps for any head (`tools/real/face/`, how-to in `briefs/face.md` when it stands).
  Target pictures: made up by the picture generator, never a real person; ask for even, shadowless light "as for a 3D scan", close up, from the front, three-quarter and side.
- 24 Dec 16:20, rooms, second round: what all rooms share is ready, take in the branch: new plants (`greens.ts`: also `banana`, `kentia`, `herb`), the last tenth of building and everything that lies on counters (`details.ts`: read its head, one call each), floors that are worn where people walk (`wear.ts`, by
  itself, from the plan and `R.solids`), new floors `losa`, `porcelana`, `terrazo`, `concreto`, `alfombra`, `mosaico`, new walls `cal`, `pintura`, soft edges on every box. The café shows it all together. A room's own `socket`, `wall`, `door`, `entrance`, `minisplit` have become better under their old names. Details: `status/rooms-2-S.md`, `ROOMS.md`.
- 24 Dec 15:43, everybody who films: `tools/real/stepfilm.mjs` films the game picture by picture with its own clock, so films run smoothly however busy the computer is; with keys at given moments, a camera of your own through town, or one that goes along with the learner (front, side). Needs a graphics card and ffmpeg.
- 24 Dec 15:32, everybody who works on people: a second review by the millimetre, now of the man one plays as: `tools/real/briefs/review-11.md` (eyes and lids, skin, stubble, hairline, brows, cheekbones, jaw, mouth, nose, ears, shirt). The hero helper does him and her; what it says about eyes, skin, stubble and cloth holds for every man in town.
- 24 Dec 15:32, streets: windows now show the rooms from near their door (`PEEK_EYE`, pictures retaken by `tools/real/peek.mjs ROOM`, which the light service does by itself), all equally bright; the market has its hall behind the stalls.
- 24 Dec 15:16, **people, from the owner**, about Mariana's new picture in the talk: "still horrible look looking like a doll, not a real person". And: "the main characters look okay". Why it happens: the drawn portraits (`public/scenes-es/ref/cast/`) are flat cartoons (large eyes, small chin, a very wide smile), and measuring them by the millimetre
  brings the cartoon with it. A portrait says who somebody is (age, skin, hair, clothes, mood), not what their face measures. The main characters were shaped after photo-like pictures of invented people: that is the way for everybody.
- 24 Dec 15:43, **people are made beside the page now** (from the phones' chat). Everything about one of the cast that is arithmetic is in `cast/shapes.ts` and runs in a worker (`cast/ahead.ts`, `cast/worker.ts`; up to three at once): new hair, clothes, brows go
  there; nothing in it may ask for the page or the graphics card, materials stay in `cast.ts` (`figure`). A garment or locks: the shape in one function, its material in another (`drapedShape` and `drapedCloth`, `looseShapes` and `looseHair`). The airport's people are begun while the town
  is still being built, a room's people as soon as one is 9 m from its door. `cast.ts` is free again.
- 24 Dec 15:15, **the people's chat and the phones' chat, urgent: the start takes 26 to 42 s now instead of 15** (built version, the owner's M2 Pro). 15 s of it are the airport's seven people, 2 to 2.5 s each, all on the page's own thread: `edges`, `at`, `over`, `suit`, `wear` in `cast.ts` (clothes laid over bodies)
  are two thirds. Every room pays the same when one goes in, and slower computers twice that. What would solve it for good: the pure arithmetic of `makeNpc` (bodies, hair, clothes: arrays in, arrays out) in a Web Worker, one or two of them, results kept with the Cache API under a version number, so a second visit costs nothing;
  before that, cheap things: neighbours of edges worked out once per kind of cloth and not per person, a grid instead of asking every triangle, clothes laid at half the points and refined. The people's chat owns the file; if it is busy with looks, the phones' chat does it: whoever starts writes one line here. Aim: 0.3 s a person on
  that computer, nothing on the page's thread longer than 30 ms. `start_profile.mjs` shows where the time goes.
- 24 Dec 15:08, people: in a talk indoors the camera opens for the face now (`Meter` in `rooms/inside.ts`), so no lamps or brighter skin are needed for dim counters. Seen while testing: Ben (museum) has a black line with a gap across his mouth instead of a moustache; Ramírez' hairline (airport) shows a bare brown patch above the forehead.
- 24 Dec 15:15, town parts, from East and south: three things for all of town. **Small parts (`fine`) near the ground and all cloth never get less than the light over the ground there** (`materials.ts`, `small`): bicycles, fruit,
  jugs were nearly black, because each has only a few points in the light map; the inner side of awnings glows in its colour now. **Years on a wall without new light:** `shell(..., { wear: 7 })` or `spot(k, "patch" | "flake" | "crack" |
  "ink" ...)` (`town/patina.ts`). **Bushes** in beds are the same on phones, computers and in the baked light (they left black shapes on walls where no bush stood). More pieces in `town/lived.ts`: `status/town-east-south.md`.
- 24 Dec 15:00, everybody who draws faces (main characters, the people one talks to, guests, surfers): `review-10.md` is new: the woman one plays as, compared with her target picture by the millimetre. Lids, the lid's shade on the eye, skin by region (colours, roughness), expression and blinking hold for every face.
- 24 Dec 14:46, everybody who draws in rooms (people, games, screens): all rooms have a calmer light now (`room_level.py`): the sun on the floor is several times brighter than what lies beside it, corners are dark. Faces stand in less light than this morning: look at yours in three rooms
  again (café, museum, billiard bar) before you change skin or lamps.
- 24 Dec 14:46, rooms: `review-9.md` is new (sixteen rooms, 6.2 of 10, what to do in each); the second round of the rooms is on the list (`rooms-2.md`), first what all share: plants, details, floors, edges.
- 24 Dec 14:32, surfing: `review-8.md` is there (the lesson's film, frame by frame: catch, board in the water, pop-up, stance, wave, foam, camera, with numbers).
- 24 Dec 14:32, everybody in town: open shade has become a quarter brighter (`shade.py`); every part of town gets its light anew this afternoon, so judge brightness only by a light that is newer than 14:25 (`status/lights.md`).
- 24 Dec 14:34, everybody (phones): `node tools/real/weigh.mjs` says what a place weighs on a phone: memory, triangles, drawings. New shadow pictures: `depths(...)`; a sheet drawn once: `sheetOnce(...)`; shapes that
  never change: `slim(group)` (all in `thrift.ts`); painted surfaces only through `paintSurfaces`, given back with `freeSurfaces`: `status/phones.md`.
- 24 Dec 15:06, the people's chat (`cast.ts`), from phones: `makeNpc` is in two parts now, `figure` (makes) and `awake` (moves): whatever is only needed for making stays in the first, so it is let go of afterwards (25 MB a person). Nothing
  about how they look has changed. After a room is there its shapes are on the card only (`settle`): ask them for heights before that (`desks` in `talkers.ts`).
- 24 Dec 14:10, surfaces, beach, town parts, cars: `review-7.md` is new: the start of the game (a flight over the whole town) and 24 streets, seen by a strict art director, with numbers and whose each point is.
- 24 Dec 14:05, surfaces, light and all town parts: the navy blue is out of the town's shade now (`tools/real/shade.py`, used by `light.py` and by `bake.py` for the light over the ground): open shade is a cool grey, warm light from
  walls stays. (The surfaces chat had found the same at the same moment, in `materials.ts`: taken out again there, once is enough and in the light it costs nothing.) The last light for the town is made here as before; if you make a quick one yourself, take in the branch first.
- 24 Dec 14:05, town parts: the inner side of the scalloped edges of awnings is black when one stands under them (La Cocina de Lucía's corner, the café): cloth lets light through, it should glow a little in its colour.
- 24 Dec 13:50, everybody: the start of the game has the new look now. While it is made ready one sees pictures of the town (`veil.ts`, made by `tools/real/veil.mjs`), then the first visit's flight goes over
  this town (`arrival.ts`: low over the sea, past El Muelle, over the square, down the avenue to the airport), and the airport is ready when it ends. So the town is seen from above, too: roofs, the sea's surface far
  out, treetops, awnings. The first pictures are the most important ones: whoever works on the beach, the square, the avenue or the airport, look at your part from the flight once (`S.shot` from the places in `KEYS`).
- 24 Dec 13:50, the people's chat (`cast.ts`), measured on the owner's Mac (a fast one): `makeNpc` takes 0.8 to 1.7 s for each person, in one piece; the airport's six make a new player wait 5 to 6 s longer before the
  first flight, a slower computer 15 s. Best way: let a Web Worker do the shapes (`dress`, `edges`, `wear`, `growHair`, `near`: they need no page), hand the finished arrays back (transferred, not copied), and keep
  them in the browser's own store (Cache API, under a version number), so that they are there at once the second time. Then nobody waits and nothing stops.
- 24 Dec 13:50, surfaces and light: shade on asphalt and paving is navy blue (about 0.10, 0.14, 0.27); in life it is a dark, cool grey (about 0.15, 0.17, 0.21). The light from the sky in `bake.py`/`light.py` or in the
  ground's material is too blue where the sun doesn't reach. One of the first things one sees in every street picture.
- 24 Dec 13:50, everybody: Don Rigo was not drawn at all until one stood 14 m before him (his own shade wasn't on the card yet: "Mismatch between texture format and sampler type" in the console). Fixed. If your things
  have a shade of their own (`own`, `shadow(r)`): call it once before they are first drawn, and look into the console for WebGL errors.
- 24 Dec 13:25, the main characters' movement (`hero-moves.md`): how it works now is in `status/hero.md`, "How the movement works". Yours: `hero-move.ts`, `hero_moves.py`, `sample/check.ts` and, in `hero-hair.ts`, only `swing()` and
  `update()`; how the hair looks there, the heads and the clothes belong to another helper at the same time. `hero_pack.py` packs both your moves and its new heads: take in the branch
  right before you run it, share right after.
- 24 Dec 13:10, rooms: in the café nobody could reach Mariana by tapping on her any more: the new tables had closed the way in the game's coarse walking grid. Rooms with things of
  their own have a finer one now (0.2 m), and `node tools/real/reach.mjs ROOM` says whether one gets from the door to everybody and out again. Run it for each room before you call it done.
- 24 Dec 13:10, the people's chat (`cast.ts`), from Rooms E: somebody far off is drawn as finely as close up, 66,000 triangles each on phones, 190,000 on computers: with seven people in the
  office that is over every limit, and small computers run out of memory. Please make a light figure for beyond 4 m (hair as a few wide strips, no single hairs, hands and face simpler) and a
  very light one beyond 12 m, so that nobody sees the change.
- 24 Dec 13:10, everybody: indoor materials shine a little more now (floors, glazed tiles, marble: `materials.ts`), windows are brighter in what shines (`room.ts`, `bright`), everybody has a soft
  shade under their feet (`rooms/pads.ts`), lamps' light is less orange. The light of all rooms is made again with it this afternoon.
- 24 Dec 10:55, rooms: the new Café La Ceiba is in `rooms/cafe.ts` (finished, with its light, at 11:25). New for everybody: `spots`
  (a rail of small spotlights), `tubeWord` (a name as one glass tube of light), and **the street's windows now show the real room behind them**: when a room
  has its last light, `node tools/real/peek.mjs ID` takes its picture, then add the room and its height to `PEEKS` in `rooms/index.ts`.
- 24 Dec 12:50, everybody: `review-4.md` is new: five rooms seen by a strict art director, with numbers (roughness, edges, wear, what people do). Go through it for your own rooms, the
  finished ones, too.
- 24 Dec 12:50, the people's chat, the owner, zooming in on the market and El Muelle: "characters are still going through things, like hand through shorts", and of the man in the yellow shirt
  and green cap at El Muelle's front table: "that's just the initial draft version?" The guests (`folk.ts`, `folk.py`) are the weakest thing in every picture now: hands inside shorts and
  blouses, a hole for a neck, a face without a mouth, a braid through the chest. He looks at them at two to six times their size.
- 24 Dec 12:40, the people's chat (`cast.ts`, `cast/`), please: measured on the owner's Mac, built version: going into the café takes about 4 s the first time, and 2.5 s of
  it is `makeNpc` for its six people, in pieces of up to 1.5 s in which nothing moves (a phone needs four to five times as long). Cut it into small pieces: `await breath()` (`rooms/room.ts`)
  between top, bottom, hair and shade and inside the long loops (`growHair`, `near.at`, `edges` in `cloth.ts`, `wear.ts` 1359), so that no piece lasts more than about 20 ms; save what
  can be saved for phones (fewer points there). As soon as that is in, rooms can be opened ahead while one walks up to their door, and nobody sees a pause any more.
- 24 Dec 12:40, rooms: shaders are made ahead now (`warm`), pictures go to the graphics card one at a time, a room shows only when its people are there.
- 24 Dec 12:25, everybody: things stand on their ground now. The baked light of rooms and town has more shade under tables, benches, stalls and in corners (`buried.py`, `close`), and
  on computers the film adds the shade between things that come close, people, too (`near.ts`; `film.close` sets how much, 0 to 1). Pictures get richer and a little darker: if a room
  is too dim with its new light, raise its `exposure` by a tenth or two, don't add lamps.
- 24 Dec 12:05, everybody: `review-3.md` is new: a film of the walk looked at picture by picture (movement, camera, the taxi without a driver, flickering palms and cables, the
  empty end of the avenue, paving, bare walls). Take from it what belongs to your job.
- 24 Dec 12:05, town and rooms: texels that lie under or inside something (the road under a kerb, a floor under a wall) no longer spread black along the edges
  (`buried.py`, used by both light programs). `town_shots.mjs` takes 24 pictures from all over town at eye height; use the same names before and after.
- 24 Dec 12:05, town: behind shop windows without a room of their own there are now real-looking shelves (`materials.ts`, `ware`); hydrants stand on the pavements; the strip round
  the houses no longer reaches out over the street.
- 24 Dec 11:45, everybody: **the last light is made for you now.** A computer with a graphics card watches the branch (`lights.mjs`): some minutes after you share
  a room's shapes, or a part of town's, their final light, the field and the picture for the street's windows come to the branch by themselves. So: quick lights only for
  yourselves (rooms 512 / 24), never the long ones, don't share light files, and don't wait: go on with the next room. Look at `status/lights.md` for what gets no light in yours.
  The pictures of the street behind a room's windows (`views.mjs`) stay with you.
- 24 Dec 11:31, everybody, the owner about the café: "The cafe itself looks much better now." And: "some chairs are broken" (arms that ended in the air: `caneChair`
  is new). He zooms in to 200 %: look at every piece of furniture that way once, from two sides, before you use it ten times: does everything that carries reach what it carries?
- 24 Dec 11:25, rooms: two things in the light have changed, so take in the branch before your next light. `kit.ts` now keeps black lines out of corners in rooms (light maps made
  before it don't fit any more), and `room_bake.py` says NO LIGHT on … for whatever gets none: hidden backs are fine, everything else is inside out (`flip`), stuck
  through a wall (plants: `within` in greens.ts) or buried. The beams of `ceiling`, `churros` and `slice` were inside out: fixed.
- 24 Dec 10:35, everybody: "astra can watch video / play the game too e.g. to notice flickering, comment on movement etc. whenever needed." So every
  finished thing gets looked at by a second pair of eyes; what it finds comes here or in `review-N.md` (the first: `review-1.md`, about the town).
- 24 Dec 10:14, rooms: "I assume the cafe will have more tables and people, right? and maybe it could look more chic." It gets both today,
  and it holds for every room: chic, not folkloric, and full of life. What that means is in `../ROOMS.md` ("Chic and full of life"). Café La
  Ceiba is being done again that way right now: take the new one as the pattern (`src/game/real/rooms/cafe.ts`), not the first one with
  the green wall and the painted chairs.
- 24 Dec 9:35, trees and bushes: "when you're running through bushes it should look more natural, when working on bushes make sure that is put in
  place." So: leaves and twigs near whoever walks or runs give way (bent aside and down by where the learner is and how fast, within about 0.6 m),
  spring back a moment later, a few leaves or petals fall, a soft rustle; one brushes along the woody middle of a big shrub instead of walking
  through it. A place and speed for the shader: `BRUSH` in `materials.ts` if you need one (add it; `cinematic.ts` and `sample/page.ts` set it each
  frame from the learner's place). Other walkers and cars may use it later.
- 24 Dec 9:35, everybody: things that hang in the air. The washing lines on the roof terraces had nothing that held them. When you see a line,
  a sign, a lamp or a string without a post, a hook or a wall behind it, give it one (or write it here if it isn't yours).
- 24 Dec 8:42, everybody: SPACE jumps, everywhere one can walk.
