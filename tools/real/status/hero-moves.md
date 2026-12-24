# The main characters' movement (brief: `briefs/hero-moves.md`)

Taken 24 December, 13:20; done 15:00.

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
- **Standing**: arms hang with soft elbows, breathing follows the effort (0.7 a second after a run, back to 0.25 in some ten seconds:
  `puff`, `breath`), he and she never in time.
- **Jumping**: on the spot a quick crouch with the arms back, stretched toes, arms up unequally, one knee higher, legs down for the landing,
  10 cm of give (`flyLeg`, `share`, `arms`). From a run the steps before it are timed so that one foot is just leaving (`ready`), then a leap in
  the sprint's stride (`aloft`) and on into the run on the other foot.
- **Hair**: every strand a little different in the air, a third of the up and down goes with the head, pushed aside instead of thrown by shoulders
  and arms. Hems lift when one comes down.
- **Gestures**: her hand goes up to the ear and down in front of the shoulder outside her hair; his hand lies on the pocket in line with the arm.
- `GAME_PORT=5311 node tools/real/steps.mjs OUT …`: the game itself, its clock turned by hand, 1/60 s a picture however slow the computer is
  (`--phone` on a small one: the whole town on the computer tier needs more than 8 GB without a graphics card). Seen there: run, stop, set off, leap in the main street.

Numbers (60 pictures a second, all movements in `sample/check.ts`): soles at most 0.8 cm in the ground, floating at most 0.9, sliding at most 0.7, hands
at most 0.4 cm in the clothes. Table of the brief: steps, contact, flight, lean, knees, thighs, elbows and hips are inside it at all three speeds, except:
heel to seat in the jog 37 to 43 cm (asked 25 to 35), knee bent most on the ground 48 to 52 degrees, both legs far apart 45 to 130 ms (asked 40 to 65).

A second reviewer's marks, him / her, before the last corrections: jog 8 / 8, run 7.5 / 8, sprint 8 / 8, stop 6 / 6.5, set off 6.5 / 7, jump 6.5 / 6.5, stand 6 / 4.5.
Its list is worked off since (rear foot peels off heel first, arms come down, arms opposite each other at once when setting off, arms open in the jump, deeper
landing on the balls of the feet, her hand and hair); not marked again.

Open: his front shirt panels don't open of their own when he sets off; faster than 0.9 m/s down stairs a toe still passes through a step's edge for a moment (as before).

For Tomas: The man and the woman now run like real runners: more and shorter steps, knees up, heels to the seat, arms that work with the speed. When you let go of the
keys they stop in two or three heavy steps, and when you press them they lean in and push off at once. SPACE is a real jump now, on the spot and from a run.
