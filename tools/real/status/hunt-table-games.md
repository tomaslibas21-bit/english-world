no new light

# Table games, second round

Baseline `origin/realistic-sample` at edb71bce7. I use the requested 50 minutes, both learner models (man and woman), phone and computer, and the modes actually offered by each edition. I count the back key as Escape in the game and check the browser route separately. No owner note in the hunt folder.

## Repairs

* Billiards stalled indefinitely on the opponent's stroke if the model failed or missed the room's 15 s deadline. `Inside.play` proceeds, `BilliardsMode.advanceShot` waits for `SHOT_VIEW.ready`, but only an existing player could set `drawn`. In `tools/real/check-stroke.mjs` I withheld the cast entry past that deadline. After 8 s Memo's cue ball was still at the starting point and the full 0.17 s windup remained. `real/games/billiards.ts` now releases that wait when the shooter is absent. On the same check the ball moved after 4 frames at 15 fps and 12 at 60. Re-entering with both players still gave a normal break (45 and 167 frames), balls stopped, Escape cleared the hook. Tina passed too (4 and 12 frames without her model, 42 and 163 on the normal break). This keeps the match playable even if the missing player remains invisible.

* Maple Harbor's fifth order requires `blueberry_muffin`. The pastry tray in `real/games/barista-things.ts` only makes croissant, donut, concha and cookie. The tongs in `barista.ts` call `pieceAt.get(x)!.clone()` and `Order.eat` clones the same missing pastry. Cinnamon roll is also selectable and had no model. Both lookups now use the same four pastries as the active menu. On the same path I used the edition's chocolate ID (Aaron got coffee), added the missing milk and drink colours (skim with cappuccino gave an invalid gradient stop) and used the Sunny Cup name on its cups. No changes to prices or answers.
  * The sample driver exposes its menu to `tools/real/check-tray.mjs`. Headless Chromium, woman, phone, English, verified the fifth order in its bag, each of the four pastries individually on the tray, 8 × 4 drink and milk combinations and leaving the counter. Spanish also passed (donut bag, four pastries, 7 × 4 combinations). The driver supplies the menu because a direct URL for the base content bypassed the edition overlay in the first Spanish check. Type check passed for the scene changes.

* English photo walk. The first shot was aimed at Puerto Colibrí's pillar (33.9, −0.25), 11.91 m from the blue box (22, −0.75). The food truck had moved 26.1 m from (11.4, −31). Learners could be guided to empty pavement and label it. The English overlay `src/editions/en/game/real/finder.ts` follows the blue box and its rounded outline, truck, gazebo, bus shelter, hydrants, umbrellas, red maples from the planting list and three pumpkin sites. Checked against Maple Harbor's town/props, square, beach and maple/street, main, s1-truck, s4-station and planting. Shared `photowalk/subjects.ts` exports the shapes for this override. `real/finder.ts` and `real/cinematic.ts` give original spots and outlines back at teardown, including in Spanish. Boats retain their getters.
  * `tools/real/check-finder.ts` via the edition hook, 96 English and 12 Spanish checks, 390×844, 844×390 and 1280×720, two eye heights, 15/60 fps. All eight changed English kinds and both first mailboxes match the stated sites. The real guide and lens put each centre inside the crop, the mailbox has an outline, moving lowers the lens and teardown restores the inputs. These are geometry tests with clear sight lines, not street collision tests. Verified Vite serves the English overlay to cinematic.ts.

* Gym. A choice made while the trainer or scene loaded was skipped by the first update, which took the current beat as already played. In the Spanish phone sample a woman choosing squats before the first frame had two idle figures after half a second at 15 and 60 fps. Also `real/games/marks.ts` silenced the game's foot and hand contacts upon entering the room even if no trainer was available. Only the trainer sends contacts in the new scene. `real/games/gym.ts` takes over contacts when the trainer arrives and releases them on exit. The first frame plays an outstanding right answer or retry. Repeated the test both ways, both rates. Both squat when correct, while on a retry the learner squats and the trainer demonstrates lunges. Verified the fallback flag with the trainer held back and again on leaving.
  * Across the eight exercises with both figures present, ten mat contacts per run at each rate, no lost exercise and no palm reach deficit in 90 and 360 samples at over 95% hand weight. Ball of foot no lower than the mat within rounding. Maximum lateral movement over an interval with the ball of the foot below 8 mm was 2.9 cm, including rolling into and out of steps.

* Karaoke. Back during the applause left café guests permanently empty-handed. Their last pose hid four items, then exit removed their pose callback before they could lower their hands. The singer camera still held three seconds of zoom time. `real/games/karaoke.ts` returns the props and clears the listening and camera timers on departure. Spanish phone, man, through picker, lead-in, singing, pause, listening, clapping and end. Before, 4 of 4 items still hidden after exit at both rates. After, 0 of 4, timer zero, learner's things on, pose callback off.

## Open

* **Fountain**. Maple Harbor still calls for a fountain at (30, −30). Its cinematic `town/square.ts` builds an octagonal bandstand there (the gazebo, previously targeted at 44, −22). I could not find a rendered outdoor fountain. Both clues still point to the square. A fixed town landmark and its light belong with the square team. I did not change the lesson or falsely mark it complete.
* I matched the pumpkin clue to visible examples instead of assuming every ordinary-game doorway still has one. Other sites and sight lines need a street pass.

## Scope

* `createLoteriaMode` in `game/loteria/mode.ts` returns null for English and `Game.ts` only creates the cinema for Spanish. I found no separate English bingo mode. I treat those as edition choices and leave the lesson catalogue alone.

## Checks

* Using the actual rack, shoot, stepBalls and respot functions with random seed 6937, 120 racks × 15 shots, power 0.055 to 1, all 1,800 stopped within 3.567 s. No live ball crossed a cushion bound at any 1/360 s step and the maximum resting overlap was zero. Both frame rates use that same fixed step.
