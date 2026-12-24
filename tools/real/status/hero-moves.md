# The main characters' movement (brief: `briefs/hero-moves.md`)

Taken 24 December, 13:20.

Done
- **Running** (`src/game/real/hero-run.ts`): jog, run and sprint are three gaits worked out when somebody is loaded, straight from the
  brief's table (one block of numbers for each speed and person); nothing to download, `hero_moves.py`'s run is no longer used. `hero-move.ts`
  mixes the two nearest by speed. Arms, chest, hips, lean, feet and hands belong to each speed.
- `npx tsx tools/real/gait.ts both`: every line of the table measured from the bones, in two seconds, without a browser; `gait.ts man film …`
  with `gait.py` draws stick figures; `gait.ts man slide …` lists every contact with its sliding.
- His collarbones no longer come through the shirt when an arm is far back (`hero.ts`).

Next: stopping, setting off, standing, jumping, turning, hair and clothes.
