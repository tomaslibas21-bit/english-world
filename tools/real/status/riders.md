# The people in the cars

Done
- The learner at the wheel, first version (`src/game/real/cars/riders.ts`, `makeDriver`): sits, holds the wheel with fingers that bend round
  the rim (finger bones grown from the hand's own shape, `fingers.ts`), feet on the pedals, sways, looks into the bend.
- Getting in and out over the door (`me.hop`): a hand on the door's top, the front leg up and over, hips, the other leg, down into the seat;
  out again the other way round, landing on both feet. From either side, from before and behind; closed cars: a step in, head down.
- The owners (`owners.ts`, `makeOwners(folk)`): Valeria, Don Rafa, Marisol and Beto, townspeople's figures in clothes of their own with
  sunglasses. An arm on the door, a nod to the music, the pair talks, they look up and wave when you come; out over the door, a wave,
  standing by, back on foot, in again: wherever the game has them. 8,500 to 9,500 triangles each near, 1,400 far, 2,200 on phones.
- The traffic's people (`crowd.ts`, `makeCrowd(folk, field)`): six figures, seated once and for all, one drawing each, up to 16 of each;
  960 triangles a person on computers, 640 on phones, made in 0.1 to 0.3 s when they are first needed (nothing more to download).
- Don Rigo in the taxi's back seat (`guest.ts`, `makeGuest(rigo)`): legs that bend and fingers are grown the first time he sits, he leans in
  while he talks, a hand on the driver's seat, the other one tells the story; his eyes meet yours in the mirror.
- Hair and clothes in the wind of driving (`hero.wind`).
- A page of its own: `real-riders.html`, pictures from the shell with `tools/real/riders.mjs` (a stand-in car of boxes, `stand-in.ts`).

For whoever makes the cars
- `CONVERTIBLE.wheel.at` is now [0.4, 0.955, 0.14] (was z 0.2, y 0.945): with 0.2 both of them had to stretch their arms out straight.
- The brake pedal belongs 0.105 m to the left of `gas` (x + 0.105), 1 cm higher and 2 cm nearer; `gas` is where the ball of the foot is.
