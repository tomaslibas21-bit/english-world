# Driving in the town, the taxi, the traffic

Files: `src/game/real/drive/` (each file says at its top what it does), hooks in `cinematic.ts`, one line and one getter in `Game.ts`.

- `fleet.ts` all of the game's cars (rides, parked ones one can take, taxi, traffic) at their places, drawn by the garage's models; `stance.ts` how they stand on
  this town's ground (kerbs, topes, sand); `chase.ts` the camera; `talk.ts` the taxi's talks as a film; `effects.ts`, `spray.ts`, `trace.ts` smoke, dust, sparks,
  glass, steam, foam, tyre marks; `walkers.ts` the game's passers-by as townspeople; `marks.ts` the game's marks; `exits.ts` the two streets that leave in the west.
- Pictures: `VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5351`, then `CAR=park DO="n8 e30 w60 wa40 b20 e40" EVERY=10 node tools/real/drive.mjs OUT` (what else
  it can do is told at its top: `t` drives the taxi to its stop, `NEAR=parked` crashes into a car, `BY=` a camera beside the car, `LOSE=n` loses the graphics context).
  A picture takes 1 to 4 s here; the page and its graphics take some 4.5 GB, so only one at a time on this machine.

Done and looked at (mostly as a phone draws it, `PHONE=1`): getting in from both sides (convertible, hatchback, pickup, ambulance, round old car), driving, bends, reversing,
braking, slide, kerbs and topes, crash into a wall, a parked car and a taxi of the traffic, sand, grass, into the sea and back by the game's fade, getting out, walking off, the car home at
its owners' again, out to the desert road and back into this look, a taxi route driven to its end (the talks, stop bay and result were looked at with a jump to the last stop), context
loss, style off. Traffic: no car jumped, appeared or vanished in view over 420 steps along avenida Juárez.

Second round (24 Dec, evening)
- **The lift at the edge of town** (`lift.ts`; pictures: `EXIT=center-south ANSWER=yes WAY=words node tools/real/lift.mjs OUT`): each of the seven ways out has a turnout (`STOPS` in `exits.ts`: gravel, or the
  pavement's edge) and the green sign "Carretera del Desierto". The taxi from the stand comes there past the learner, Don Rigo stands beside it and talks (over the learner's shoulder), after a yes his door opens and both sit in
  it, the learner at the wheel, till the desert is ready: the last picture stays on under the loading card (`road/view.ts`), nothing of the old look in between. After a no he drives off and goes on doing so while one walks back.
  From the desert one comes back in his taxi (`fleet.ts` makes cars the game puts there later).
- The ways out in the west lie on top of the meadow now (they were half under it), no bushes in them; `far/plan.ts`: juarez and puerto go on where the game's traffic drives.
- Taxi: the way round a corner is a lane of light with chevrons from the street one is in into the right one (help, right, wrong): readable from behind the car, on bright paving too.
- The passers-by's dogs (`walkers.ts` `dogs`, drawn by `life/pets.ts`), startled people throw up their hands (`folk.ts` `start`), nobody stands in a car's bonnet, traffic signals two seconds before a bend.
- Traffic that goes by behind while one gets in or stands: the camera rises over it (`chase.ts` `over`), it no longer comes up to the car.
- Weight, phone picture, avenida Juarez at 8 m/s (`WEIGH=30` in `drive.mjs` names the heaviest things): 787 calls and 781,000 triangles before, 774 and 629,000 now; a picture in which the still shadows are drawn again 1,117 and
  1,279,000 before, about 230,000 less now. What did it: shapes that only throw a shade are left out of the picture itself (`ShadeOnly` in `thrift.ts`, helps on foot too), far things in their simpler form sooner and small parts nearer
  by while one goes fast (`stage.hurry`), no loose hairs from behind, small things in smaller squares.
  What the rest is: the town itself 298,000 (428 calls; thatch and wood of El Muelle 28,000 from 75 m off, small things on the square 32,000 in one square of 22 m), people 57,000, cars 75,000 (one's own 25,000), the country beyond 39,000 (71 calls),
  the learner 38,000 and 16,000 for their own shade, plants and grass 42,000.

Numbers (phone picture, avenida Juárez): 466 calls and 704,000 triangles in all, of that 35 calls and 49,000 triangles for cars and people in them.
Also driven: into the sea until it stalls and is put back; into a parked car with the page's graphics lost and back on the way; the style off. The desert drive in the game as it is now has only boosts, no ramps or cones.
Tests: rides, taxi, traffic, crash, car, road: 479 pass; the three `road.test.ts` need the sound lists (`public/audio-*/manifest.json`), which are not in this copy.

Open
- Computers' larger models: long drives there broke off, because this machine has too little memory for them.
- Speed on a real phone; 500,000 triangles in the avenue: what is left is mostly the town's own.
- Put back on the road after stalling in the sea (seen at x 33, z -63, upright phone): a beach umbrella's roof stands between the camera and the car and hides a quarter of the picture.
- The bus's doors do not open. No mirror picture while driving (left out on purpose: it would hide the road). Don Rigo gets in and out between two pictures, not in one.
- For the words of the desert drive in a copy like this one: `git show HEAD:public/audio-es/manifest.json > public/audio-es/manifest.json` (a rebase takes it away again).

Third round (review 18 A, 24 Dec 22:21): the forces
- **Springs** (`stance.ts` `felt`): the game speeds up at 3 and brakes at 5 m/s2, so small pushes count for more now and hard ones for no more than a car can lean. Setting off: nose up 1.8 degrees, back down 3.6 to 5 cm; braking: nose down 2.6, then 2.2 degrees (5 to 7 cm in front), once
  back and at rest half a second after the stop; a bend: 2.0 to 2.6 degrees outwards at 4.4 m/s2, more when harder. Numbers without a browser: `springs.ts go|stop|bend|bump`, `A=3.2` (how hard). Whoever gets in weighs something (`Stance.load`): the car sinks 1.5 cm on their side.
- **Steering wheel** (`garage.ts`): 0.48 s from the middle to the stop, 0.65 s back, 2.25 radians (`TURNS`); front wheels go with it. Tyres' scuffs, letters and valve are easier to see (`paint.ts`).
- **Driver** (`seat.ts`): hands at 9 and 3, elbows 107 to 130 degrees, shoulders 1 cm lower; a hand lets go before its arm has to stretch or both meet at the top (a fifth of 0.46 s to let go, a fifth to take hold). Setting off the chest goes 3 cm back, braking 7 cm forward (head); the head
  comes 90 ms after the car over a bump; eyes go to where the car will go, before the hands.
- **Her hair** in the open car: at 30 km/h tips 10 cm back, 3 to 4 cm to and fro, each part with its own slow sway and a finer flutter (before: 2 cm, hardly moving). `window.__hair.points` for measuring (building only).
- Driven through in the game on the phone's size: in, setting off, tope, two bends, braking. The computer's size needs more memory than this machine has.
- Open: hard to the right her left arm is straight for a moment (3 cm short of the rim); his open shirt collar in the wind.

Driving 2 (24 Dec, 22:00 to 23:30, `review-18.md` B)
- **Over the door** (`cars/hop.ts`, `Way.step`): 1.5 s (`OVER` in `riders.ts`; the game waits: `HOPS` in `rides/Rides.ts`, set in `drive/index.ts`, 0.55 s as ever without this look). A step up to the door while turning along the
  car, both hands on it, the inner leg behind the standing one up and over, hips onto the door's top while the outer foot still stands on its toes, that leg over, down into the seat; out: the same back. Into closed cars (1.15 s) by the
  same way over the sill, under the roof, the door opens and shuts. Owners 1.3 to 1.5 s, the pair one after the other; the learner waits 0.8 s for them. `S.check()` (riders page): limbs up to 2 cm into the door, she 5 to 10 cm of a thigh's round.
- **People who turned into dots**: see NEWS 22:50 (`ownValue`, `sendAgain` in `see.ts`; measured: two meshes of one material were drawn with 51 and 51, now 51 and 204). Riders and machines go out of the way together (`folk.ts`).
- **Camera** (`chase.ts`): `overCars`: never through a car, also on its way from the walker's place; `look`: a trunk or a post before more than a quarter of the car: 12, 24 or 36 degrees round, back when it is free again.
- **Brake lamps**: on in 75 ms, out in 115, at least 160 ms, no flashing; deep red with a bright heart. **Smoke**: only from tyres that have slid for 0.12 s, flat rags close to the ground (`tyre` in `spray.ts`).
- Looked at in the game (phone's pictures at 640x360): getting in, setting off, bend, braking, a kerb, a trunk right behind the car. Not looked at: a long slide with its smoke, the way out of the car in the game, computers' pictures while driving (too little memory here).
