no new light

# Table games, second round

Baseline `origin/realistic-sample` at edb71bce7. I use the requested 50 minutes, both learner models (man and woman), phone and computer, and the modes actually offered by each edition. I count the back key as Escape in the game and check the browser route separately. No owner note in the hunt folder.

## Repairs

* Billiards stalled indefinitely on the opponent's stroke if the model failed or missed the room's 15 s deadline. `Inside.play` proceeds, `BilliardsMode.advanceShot` waits for `SHOT_VIEW.ready`, but only an existing player could set `drawn`. In `tools/real/check-stroke.mjs` I withheld the cast entry past that deadline. After 8 s Memo's cue ball was still at the starting point and the full 0.17 s windup remained. `real/games/billiards.ts` now releases that wait when the shooter is absent. On the same check the ball moved after 4 frames at 15 fps and 12 at 60. Re-entering with both players still gave a normal break (45 and 167 frames), balls stopped, Escape cleared the hook. This keeps the match playable even if the missing player remains invisible.

* Maple Harbor's fifth order requires `blueberry_muffin`. The pastry tray in `real/games/barista-things.ts` only makes croissant, donut, concha and cookie. The tongs in `barista.ts` call `pieceAt.get(x)!.clone()` and `Order.eat` clones the same missing pastry. Cinnamon roll is also selectable and had no model. Both lookups now use the same four pastries as the active menu. On the same path I used the edition's chocolate ID (Aaron got coffee), added the missing milk and drink colours (skim with cappuccino gave an invalid gradient stop) and used the Sunny Cup name on its cups. No changes to prices or answers.
  * The sample driver exposes its menu to `tools/real/check-tray.mjs`. Headless Chromium, woman, phone, English, verified the fifth order in its bag, each of the four pastries individually on the tray, 8 × 4 drink and milk combinations and leaving the counter. Spanish also passed (donut bag, four pastries, 7 × 4 combinations). The driver supplies the menu because a direct URL for the base content bypassed the edition overlay in the first Spanish check. Type check passed for the scene changes.

## Scope

* `createLoteriaMode` in `game/loteria/mode.ts` returns null for English and `Game.ts` only creates the cinema for Spanish. I found no separate English bingo mode. I treat those as edition choices and leave the lesson catalogue alone.

## Checks

* Using the actual rack, shoot, stepBalls and respot functions with random seed 6937, 120 racks × 15 shots, power 0.055 to 1, all 1,800 stopped within 3.567 s. No live ball crossed a cushion bound at any 1/360 s step and the maximum resting overlap was zero. Both frame rates use that same fixed step.
