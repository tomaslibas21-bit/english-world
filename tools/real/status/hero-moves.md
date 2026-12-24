# The main characters' movement (brief: `briefs/hero-moves.md`)

Taken 24 December, 13:20.

Done
- **Running** (`src/game/real/hero-run.ts`): jog, run and sprint are three gaits worked out when somebody is loaded, straight from the
  brief's table (one block of numbers for each speed and person); nothing to download, `hero_moves.py`'s run is no longer used. `hero-move.ts`
  mixes the two nearest by speed. Arms, chest, hips, lean, feet and hands belong to each speed.
- `npx tsx tools/real/gait.ts both`: every line of the table measured from the bones, in two seconds, without a browser; `gait.ts man film …`
  with `gait.py` draws stick figures; `gait.ts man slide …` lists every contact with its sliding.
- His collarbones no longer come through the shirt when an arm is far back (`hero.ts`).

- **Stopping**: the game says when the keys are let go and how quickly it brakes (`Gait.braking` → `Mover.stop`; `Pace` in `play.ts`), so all
  steps are planned in the first picture (`braking`, `setOut`, `plan` in `hero-move.ts`): from a sprint one foot 25 cm ahead, a shorter step, the
  first foot catches up; from a jog a step and a half. Hips 8 to 12 cm down, body back, arms apart, hips and chest swing over and come back (`Spring`).
  They end with one foot 18 to 21 cm before the other, the weight on the one behind. From a sprint the game's way to a stop is 1.4 m instead of
  1.05 (`Gait.soft`, 1 only while this look draws).
- **Setting off** (`burst`): in the second picture hips down 4 to 6 cm, the run's arms and lean at once, 20 degrees of lean, a short first step.
- The figure gets the game's own speed at once now (before: smoothed, 70 ms late).
- Measured with `studio.mjs '{"check":true,"game":true}'`, all movements: soles at most 0.35 cm in the ground, floating at most 0.9, sliding at most 0.8.

Next: standing, jumping, turning, hair and clothes, stairs, other picture rates, in the game itself.
