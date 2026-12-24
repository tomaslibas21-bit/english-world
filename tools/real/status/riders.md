# The people in the cars

Done
- The learner at the wheel, first version (`src/game/real/cars/riders.ts`, `makeDriver`): sits, holds the wheel with fingers that bend round
  the rim (finger bones grown from the hand's own shape, `fingers.ts`), feet on the pedals, sways, looks into the bend.
- Getting in and out over the door (`me.hop`): a hand on the door's top, the front leg up and over, hips, the other leg, down into the seat;
  out again the other way round, landing on both feet. From either side, from before and behind; closed cars: a step in, head down.
- Hair and clothes in the wind of driving (`hero.wind`).
- A page of its own: `real-riders.html`, pictures from the shell with `tools/real/riders.mjs` (a stand-in car of boxes, `stand-in.ts`).

For whoever makes the cars
- `CONVERTIBLE.wheel.at` is now [0.4, 0.955, 0.14] (was z 0.2, y 0.945): with 0.2 both of them had to stretch their arms out straight.
- The brake pedal belongs 0.105 m to the left of `gas` (x + 0.105), 1 cm higher and 2 cm nearer; `gas` is where the ball of the foot is.
