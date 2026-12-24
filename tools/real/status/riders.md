# The people in the cars

Done (`src/game/real/cars/`; how to call each is at the top of its file)
- `riders.ts`, `makeDriver(hero)`: the learner at the wheel. Fingers really bend round the rim (finger bones grown from the hand's own shape,
  `fingers.ts`; a body that comes with its own is used as it is), hands go with the wheel, then one lets go and takes it further on; right
  foot from gas to brake; the body sways a little late; looks into the bend, into the mirrors, over the shoulder when backing (the right arm
  along the other seat); hair and clothes in the wind (`hero.wind`). `me.hop`: over the door and out again, or a step into closed cars.
- `owners.ts`, `makeOwners(folk)`: Valeria, Don Rafa, Marisol and Beto: an arm on the door, a nod to the music, the pair talks, they look up
  and wave when you come, hop out, wave, stand by, walk back, get in, wherever the game has them.
- `crowd.ts`, `makeCrowd(folk, field)`: drivers and passengers for traffic and buses, up to 16 of each of six figures.
- `guest.ts`, `makeGuest(rigo, folk)`: Don Rigo in the taxi's back seat (legs and fingers grown); from further off a light figure sits there.
- Under it all: `puppet.ts` (any body into a pose), `seat.ts` (how one sits), `hop.ts` (the way over the door), `tuck.ts`, `simplify.ts`.
- A page of its own: `real-riders.html`, pictures from the shell with `tools/real/riders.mjs`; a stand-in car of boxes until the real ones are
  there (`newCar` in `sample/riders.ts`). `S.check()` measures what goes through the door and whether hands reach the rim.

For whoever makes the cars
- `CONVERTIBLE.wheel.at` is now [0.4, 0.955, 0.14] (was z 0.2, y 0.945): with 0.2 both of them had to stretch their arms out straight.
- The brake pedal belongs 0.105 m to the left of `gas` (x + 0.105), 1 cm higher and 2 cm nearer; `gas` is where the ball of the foot is.
- Eyes are 1.25 m (he) and 1.21 m (she) over the road: the windscreen's top edge should be at 1.36 or more, the mirror at about 1.32.
- A closed car's door should open for a moment: `me.door` (0 to 1) says how far, `me.side` which one.

Numbers
- Triangles: the learner as before (nothing added); an owner 8,500 to 9,500 near, 1,400 far, 2,100 to 2,300 on phones; the traffic's people
  960 each, on phones 640 (six drawings for all); Don Rigo as before near by, from 7 m on (phones 2.6 m) 1,400 (phones 2,200).
- Nothing more to download. A sitting person's pose: about 0.01 ms; the traffic's six figures are made in 0.1 to 0.3 s, once.
- Over the door: only a foot touches it, 3 cm for a moment (getting out: up to 12 cm of a shoe). Hands leave the rim only at full lock to the
  right, for a moment (he 3 cm, she 5 cm).

Open
- Not yet tried with the real cars and in the game itself (whoever wires them in: the calls are at the top of the files).
- Don Rigo has no way of getting in and out. Passengers beside the learner have no figure of their own. The boat has no riders.
- The townspeople have no moving mouths: an owner who calls out only gestures.
