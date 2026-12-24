# Movement 5: feet that stay, and the body over them (`review-19.md` A), 24 December, night

`npx tsx tools/real/stay.ts [man|woman|both] [take,take] [--rows=TAKE]` (new, seconds, no browser): how far heel, ball and tip slip while they lie on the ground, how far a foot on its way drags along it, whether one comes up again after landing,
how far apart the feet are, whether the hands keep time with the knees; `--rows`: a take picture by picture.

| | before (he / she) | now |
|---|---|---|
| stopping: a foot goes forward with less than 1 cm of air under it | 16 to 35 / 24 to 42 cm | 2 to 5 / 3 to 8 (its toes leaving) |
| turning right round out of a jog: the feet cross by | 17 cm / nearly touch | never nearer than 7 / 8 cm |
| the same: hips lowest, knee that carries | 14 cm at 153°, 55° | 14 cm at 45 to 105°, 60 to 64° |
| turning, away from the director's table: hips, trunk | 3.8 cm, 3.6° / 2.7, 3.6 | 1.6, 2.1 / 1.7, 1.6 |
| the same: an ankle in 1/30 s | 29 / 23 cm | 20 / 19 |
| jump out of a run: front thigh, knee at the top | 37°, 38° (both legs stood still in the air) | 61°, 78°, then let down to 23°, 26° |
| the same: knee after the touch | 11 to 39°, or 67 | 47 to 64° |

- **Turning right round** (more than 129°, faster than 2.4 m/s): `setRound`, `goRound` in `hero-move.ts`. The outer foot comes down past where the body will come to rest, half turned already, and carries them; the other goes round it and lands on the
  new way; then the gait goes on from there. It has to know how far they still have to turn: `Gait.left` (one new number in `src/game/movement.ts`, the game itself doesn't use it), handed over as `Mover.toTurn`. If they go on faster than thought, the foot lets go (`strained`).
- **On its way a foot has air under it** (`clear`): 4 cm in a run or a stop, 2 walking; and a leg never stretches out behind (`tuck`).
- **Between planned steps and the gait** the turn of a foot goes over in a tenth of a second (`Foot.hold`): no more pop after a landing.
- **Jump out of a run**: `OVER`, thigh and knee by how much of the leap is over; the legs go along with the body now (they lagged 20 to 30 cm behind it).
- **Stopping**: hips lowest at 267 ms, arms swing on until about 400 ms (`goArm`).
- **A hand goes up only at a wall** (`view.ts` `face`): four rays that agree, and the real distance. Before, it was laid on a wall 25 cm too near (the room the camera keeps), so on nothing.

Checked: `studio.mjs` check of all movements (soles at most 0.4 cm in the ground, sliding at most 1.0 in his curves, as before), `walls.ts` (yard, town, game), `curves.ts`, types, the game's movement tests.

Open: while they turn on the ball of the foot its tip goes round by 8 cm, as in life; a third of a turn (115°) still goes by the older way (`pivot`), its trailing foot rides low for a moment; nobody has looked at it in the town itself with a graphics card yet
(the takes of `review-19.md` again); nobody is kept from coming to rest inside a flower bed.
